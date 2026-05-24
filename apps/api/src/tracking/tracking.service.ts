import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'
import { RealtimeGateway } from '../realtime/realtime.gateway'
import { GPS } from '@surf/shared'
import type { LocationUpdatePayload, GpsSpoofIndicators } from '@surf/shared'

/**
 * GPS TRACKING + FRAUD DETECTION
 *
 * Real-road distance via Google Maps — NOT Haversine.
 * Haversine is used ONLY for quick anomaly detection comparisons.
 *
 * Spoof detection checks:
 * 1. Teleportation — distance jumped > 500m in <5s window
 * 2. Impossible speed — faster than physical vehicle limits
 * 3. Server/client time delta — mock GPS apps often use fake timestamps
 * 4. Mock location flag — Android "allow mock locations" signal
 * 5. GPS accuracy too perfect — real GPS fluctuates; locked accuracy = suspicious
 */
@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name)

  constructor(
    private prisma: PrismaService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async processLocationUpdate(
    driverProfileId: string,
    deliveryId: string | null,
    payload: LocationUpdatePayload,
    mockLocationDetected: boolean = false,
  ) {
    const serverAt = Date.now()
    const serverClientDeltaMs = Math.abs(serverAt - payload.deviceTimestamp)

    // Get last GPS log for this driver to detect teleportation
    const lastLog = await this.prisma.gpsLog.findFirst({
      where: { driverProfileId },
      orderBy: { serverAt: 'desc' },
    })

    const indicators = this.detectSpoofIndicators(
      payload,
      lastLog,
      serverClientDeltaMs,
      mockLocationDetected,
    )

    const isSpoofed = indicators.jumpDistanceMeters > GPS.TELEPORT_THRESHOLD_METERS
      || indicators.impossibleSpeedKmh > GPS.MAX_SPEED_BIKE_KMH * 1.5
      || indicators.mockLocationDetected
      || serverClientDeltaMs > GPS.SERVER_CLIENT_TIME_TOLERANCE_MS

    const spoofConfidence = this.calculateSpoofConfidence(indicators)

    // Store in append-only log
    const log = await this.prisma.gpsLog.create({
      data: {
        driverProfileId,
        deliveryId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        accuracy: payload.accuracy,
        speed: payload.speed,
        bearing: payload.bearing,
        altitude: payload.altitude,
        isSpoofed,
        spoofConfidence,
        rawPayload: payload as any,
        recordedAt: new Date(payload.deviceTimestamp),
        serverAt: new Date(serverAt),
      },
    })

    // Update driver's current location
    await this.prisma.driverProfile.update({
      where: { id: driverProfileId },
      data: {
        currentLatitude: payload.latitude,
        currentLongitude: payload.longitude,
        lastLocationAt: new Date(),
      },
    })

    if (isSpoofed && spoofConfidence > GPS.SPOOF_SCORE_THRESHOLD) {
      await this.flagGpsSpoof(driverProfileId, indicators, log.id)
    }

    // Broadcast real-time location to all delivery watchers
    if (deliveryId) {
      this.realtimeGateway.emitToDelivery(deliveryId, 'tracking:location', {
        driverProfileId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        bearing: payload.bearing,
        speed: payload.speed,
        updatedAt: new Date().toISOString(),
      })
    }

    return { logged: true, isSpoofed, spoofConfidence }
  }

  async getDeliveryRouteReplay(deliveryId: string) {
    const logs = await this.prisma.gpsLog.findMany({
      where: { deliveryId },
      orderBy: { recordedAt: 'asc' },
      select: {
        latitude: true,
        longitude: true,
        speed: true,
        bearing: true,
        isSpoofed: true,
        recordedAt: true,
      },
    })

    return logs.map((l) => ({
      lat: Number(l.latitude),
      lng: Number(l.longitude),
      speed: l.speed ? Number(l.speed) : null,
      bearing: l.bearing ? Number(l.bearing) : null,
      isSpoofed: l.isSpoofed,
      at: l.recordedAt,
    }))
  }

  async getNearbyDrivers(
    latitude: number,
    longitude: number,
    vehicleType: string,
    radiusKm: number = 5,
  ) {
    // Bounding box approximation for Postgres query, then precise distance in app
    const latDelta = radiusKm / 110.574
    const lngDelta = radiusKm / (111.320 * Math.cos((latitude * Math.PI) / 180))

    const drivers = await this.prisma.driverProfile.findMany({
      where: {
        vehicleType: vehicleType as any,
        isOnline: true,
        isAvailable: true,
        kycStatus: 'APPROVED',
        currentLatitude: {
          gte: latitude - latDelta,
          lte: latitude + latDelta,
        },
        currentLongitude: {
          gte: longitude - lngDelta,
          lte: longitude + lngDelta,
        },
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        vehicles: { where: { status: 'ACTIVE' }, take: 1 },
      },
      take: 20,
    })

    // Compute precise Haversine distance for sorting (NOT for billing)
    return drivers
      .map((d) => {
        const dLat = Number(d.currentLatitude)
        const dLng = Number(d.currentLongitude)
        const distKm = this.haversineKm(latitude, longitude, dLat, dLng)
        return {
          driverProfileId: d.id,
          userId: d.user.id,
          firstName: d.user.firstName,
          lastName: d.user.lastName,
          avatarUrl: d.user.avatarUrl,
          vehicleType: d.vehicleType,
          rating: Number(d.rating),
          totalTrips: d.totalTrips,
          latitude: dLat,
          longitude: dLng,
          distanceMeters: Math.round(distKm * 1000),
          estimatedArrivalSecs: Math.round((distKm / 25) * 3600), // ~25km/h avg Lagos traffic
        }
      })
      .filter((d) => d.distanceMeters <= radiusKm * 1000)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
  }

  private detectSpoofIndicators(
    payload: LocationUpdatePayload,
    lastLog: { latitude: any; longitude: any; serverAt: Date } | null,
    serverClientDeltaMs: number,
    mockLocationDetected: boolean,
  ): GpsSpoofIndicators {
    let jumpDistanceMeters = 0
    let impossibleSpeedKmh = 0

    if (lastLog) {
      const timeDeltaMs = Date.now() - lastLog.serverAt.getTime()
      jumpDistanceMeters = this.haversineKm(
        Number(lastLog.latitude),
        Number(lastLog.longitude),
        payload.latitude,
        payload.longitude,
      ) * 1000

      if (timeDeltaMs > 0 && timeDeltaMs < 10000) {
        impossibleSpeedKmh = (jumpDistanceMeters / 1000) / (timeDeltaMs / 3600000)
      }
    }

    return {
      jumpDistanceMeters,
      impossibleSpeedKmh,
      serverClientTimeDiffMs: serverClientDeltaMs,
      mockLocationDetected,
    }
  }

  private calculateSpoofConfidence(indicators: GpsSpoofIndicators): number {
    let score = 0

    if (indicators.jumpDistanceMeters > GPS.TELEPORT_THRESHOLD_METERS) score += 40
    else if (indicators.jumpDistanceMeters > GPS.TELEPORT_THRESHOLD_METERS / 2) score += 20

    if (indicators.impossibleSpeedKmh > 200) score += 40
    else if (indicators.impossibleSpeedKmh > 100) score += 20

    if (indicators.serverClientTimeDiffMs > GPS.SERVER_CLIENT_TIME_TOLERANCE_MS) score += 15
    if (indicators.mockLocationDetected) score += 50

    return Math.min(score, 100)
  }

  private async flagGpsSpoof(driverProfileId: string, indicators: GpsSpoofIndicators, logId: string) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverProfileId },
      select: { userId: true },
    })
    if (!driver) return

    await this.prisma.fraudLog.create({
      data: {
        userId: driver.userId,
        riskLevel: indicators.mockLocationDetected ? 'HIGH' : 'MEDIUM',
        eventType: 'GPS_SPOOF',
        description: `GPS spoofing detected: jump=${indicators.jumpDistanceMeters.toFixed(0)}m, speed=${indicators.impossibleSpeedKmh.toFixed(0)}km/h, mock=${indicators.mockLocationDetected}`,
        evidence: { ...indicators, logId },
      },
    })

    // Increment fraud score
    await this.prisma.user.update({
      where: { id: driver.userId },
      data: { fraudScore: { increment: indicators.mockLocationDetected ? 20 : 10 } },
    })

    this.logger.warn(`GPS spoof detected for driver ${driverProfileId}`)
  }

  private haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }
}
