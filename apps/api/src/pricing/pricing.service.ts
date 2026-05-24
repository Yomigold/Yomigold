import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'
import type { PriceCalculationInput, PriceCalculationResult } from '@surf/shared'
import { GPS, PRICING } from '@surf/shared'

/**
 * SURF LOGISTICS FREIGHT PRICING ENGINE
 *
 * Pricing formula:
 *   floor_price = base_fare + (distance_km × per_km_rate)
 *               + weight_bracket_fee
 *               + volume_bracket_fee
 *               + dwell_time_fee
 *               × surge_multiplier
 *
 * Race-to-zero protection: drivers can only bid ABOVE floor_price.
 * Surge is applied to the entire computed price.
 * All values in KOBO (NGN × 100) to avoid floating-point errors.
 */
@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name)

  constructor(private prisma: PrismaService) {}

  async calculateFloorPrice(input: PriceCalculationInput): Promise<PriceCalculationResult> {
    const config = await this.prisma.priceConfig.findUnique({
      where: { vehicleType: input.vehicleType as any },
      include: { weightBrackets: true, volumeBrackets: true },
    })

    if (!config) {
      throw new NotFoundException(`No pricing config for vehicle type: ${input.vehicleType}`)
    }

    const distanceKm = input.distanceMeters / 1000

    // Base fare
    const baseFareKobo = Number(config.baseFareKobo)

    // Distance component
    const distanceFareKobo = Math.round(distanceKm * Number(config.perKmKobo))

    // Weight bracket
    const weightFareKobo = this.calculateWeightFare(
      input.weightKg,
      config.weightBrackets,
      Number(config.perKgKobo),
    )

    // Volume bracket
    const volumeFareKobo = input.volumeM3
      ? this.calculateVolumeFare(input.volumeM3, config.volumeBrackets)
      : 0

    // Dwell time (if estimated > 30 mins, charge waiting time)
    const dwellTimeKobo = input.durationSecs && input.durationSecs > 1800
      ? Math.round(((input.durationSecs - 1800) / 60) * Number(config.perMinuteKobo))
      : 0

    // Surge multiplier
    const surgeMultiplier = await this.getSurgeMultiplier(
      input.pickupLatitude,
      input.pickupLongitude,
      input.isScheduled,
      input.scheduledAt,
    )

    // Raw total before surge
    const rawTotal = baseFareKobo + distanceFareKobo + weightFareKobo + volumeFareKobo + dwellTimeKobo

    // Apply surge
    const surgeKobo = Math.round(rawTotal * (surgeMultiplier - 1))
    const totalKobo = Math.max(
      Math.round(rawTotal * surgeMultiplier),
      Number(config.minimumFareKobo),
    )

    // Suggested price (add 10% buffer above floor to give negotiation room)
    const suggestedPriceKobo = Math.round(totalKobo * 1.10)

    return {
      floorPriceKobo: totalKobo,
      suggestedPriceKobo,
      baseFareKobo,
      distanceFareKobo,
      weightFareKobo,
      volumeFareKobo,
      surgeMultiplier,
      surgeKobo,
      totalKobo,
      breakdown: this.formatBreakdown({
        baseFareKobo,
        distanceFareKobo,
        weightFareKobo,
        volumeFareKobo,
        dwellTimeKobo,
        surgeMultiplier,
        surgeKobo,
        totalKobo,
      }),
    }
  }

  private calculateWeightFare(
    weightKg: number,
    brackets: Array<{ minKg: any; maxKg: any; pricePerKgKobo: any; flatFeeKobo: any }>,
    defaultPerKgKobo: number,
  ): number {
    if (!brackets || brackets.length === 0) {
      return Math.round(weightKg * defaultPerKgKobo)
    }

    const sorted = brackets.sort((a, b) => Number(a.minKg) - Number(b.minKg))
    const bracket = sorted.find((b) => {
      const min = Number(b.minKg)
      const max = b.maxKg !== null ? Number(b.maxKg) : Infinity
      return weightKg >= min && weightKg < max
    })

    if (!bracket) return Math.round(weightKg * defaultPerKgKobo)
    return Number(bracket.flatFeeKobo) + Math.round(weightKg * Number(bracket.pricePerKgKobo))
  }

  private calculateVolumeFare(
    volumeM3: number,
    brackets: Array<{ minM3: any; maxM3: any; pricePerM3Kobo: any; flatFeeKobo: any }>,
  ): number {
    if (!brackets || brackets.length === 0) return 0

    const sorted = brackets.sort((a, b) => Number(a.minM3) - Number(b.minM3))
    const bracket = sorted.find((b) => {
      const min = Number(b.minM3)
      const max = b.maxM3 !== null ? Number(b.maxM3) : Infinity
      return volumeM3 >= min && volumeM3 < max
    })

    if (!bracket) return 0
    return Number(bracket.flatFeeKobo) + Math.round(volumeM3 * Number(bracket.pricePerM3Kobo))
  }

  private async getSurgeMultiplier(
    latitude: number,
    longitude: number,
    isScheduled: boolean,
    scheduledAt?: Date,
  ): Promise<number> {
    if (isScheduled && scheduledAt && scheduledAt > new Date(Date.now() + 2 * 60 * 60 * 1000)) {
      return 1.0 // No surge for future-scheduled deliveries
    }

    const now = new Date()
    const surgeZones = await this.prisma.surgeZone.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { startAt: null },
          { startAt: { lte: now } },
        ],
        AND: [
          { OR: [{ endAt: null }, { endAt: { gte: now } }] },
        ],
      },
    })

    if (surgeZones.length === 0) return 1.0

    // Point-in-polygon check for each active surge zone
    for (const zone of surgeZones) {
      if (this.isPointInPolygon(latitude, longitude, zone.polygonGeoJson as any)) {
        const multiplier = Math.min(Number(zone.multiplier), PRICING.SURGE_THRESHOLD_MULTIPLIER)
        this.logger.debug(`Surge zone "${zone.name}" active: ${multiplier}x`)
        return multiplier
      }
    }

    return 1.0
  }

  private isPointInPolygon(lat: number, lng: number, geoJson: { coordinates: number[][][] }): boolean {
    if (!geoJson?.coordinates?.[0]) return false

    const polygon = geoJson.coordinates[0]
    let inside = false

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i]
      const [xj, yj] = polygon[j]

      const intersect =
        yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
      if (intersect) inside = !inside
    }

    return inside
  }

  private formatBreakdown(data: {
    baseFareKobo: number
    distanceFareKobo: number
    weightFareKobo: number
    volumeFareKobo: number
    dwellTimeKobo: number
    surgeMultiplier: number
    surgeKobo: number
    totalKobo: number
  }): string {
    const fmt = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
    return [
      `Base fare: ${fmt(data.baseFareKobo)}`,
      `Distance: ${fmt(data.distanceFareKobo)}`,
      `Weight: ${fmt(data.weightFareKobo)}`,
      data.volumeFareKobo ? `Volume: ${fmt(data.volumeFareKobo)}` : null,
      data.dwellTimeKobo ? `Dwell time: ${fmt(data.dwellTimeKobo)}` : null,
      data.surgeMultiplier > 1 ? `Surge (${data.surgeMultiplier}x): ${fmt(data.surgeKobo)}` : null,
      `Total: ${fmt(data.totalKobo)}`,
    ]
      .filter(Boolean)
      .join(' | ')
  }

  async seedDefaultPricing() {
    const defaults = [
      {
        vehicleType: 'MOTORCYCLE',
        baseFareKobo: 80000,        // ₦800
        perKmKobo: 15000,           // ₦150/km
        perKgKobo: 5000,            // ₦50/kg
        perMinuteKobo: 500,
        minimumFareKobo: 100000,    // ₦1,000
        platformCommissionPct: 15,
      },
      {
        vehicleType: 'VAN',
        baseFareKobo: 200000,       // ₦2,000
        perKmKobo: 25000,           // ₦250/km
        perKgKobo: 3000,
        perMinuteKobo: 1000,
        minimumFareKobo: 350000,    // ₦3,500
        platformCommissionPct: 15,
      },
      {
        vehicleType: 'SMALL_TRUCK',
        baseFareKobo: 500000,       // ₦5,000
        perKmKobo: 40000,           // ₦400/km
        perKgKobo: 2000,
        perMinuteKobo: 2000,
        minimumFareKobo: 800000,    // ₦8,000
        platformCommissionPct: 12,
      },
      {
        vehicleType: 'MEDIUM_TRUCK',
        baseFareKobo: 1000000,      // ₦10,000
        perKmKobo: 60000,           // ₦600/km
        perKgKobo: 1500,
        perMinuteKobo: 3000,
        minimumFareKobo: 1500000,   // ₦15,000
        platformCommissionPct: 12,
      },
      {
        vehicleType: 'LARGE_TRUCK',
        baseFareKobo: 2000000,      // ₦20,000
        perKmKobo: 80000,           // ₦800/km
        perKgKobo: 1000,
        perMinuteKobo: 5000,
        minimumFareKobo: 3000000,   // ₦30,000
        platformCommissionPct: 10,
      },
      {
        vehicleType: 'ARTICULATED',
        baseFareKobo: 5000000,      // ₦50,000
        perKmKobo: 120000,          // ₦1,200/km
        perKgKobo: 500,
        perMinuteKobo: 8000,
        minimumFareKobo: 8000000,   // ₦80,000
        platformCommissionPct: 8,
      },
    ]

    for (const d of defaults) {
      await this.prisma.priceConfig.upsert({
        where: { vehicleType: d.vehicleType as any },
        create: d as any,
        update: d as any,
      })
    }

    this.logger.log('Default pricing seeded')
  }
}
