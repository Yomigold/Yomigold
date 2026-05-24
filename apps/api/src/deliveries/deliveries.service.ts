import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'
import { PricingService } from '../pricing/pricing.service'
import { NegotiationService } from '../negotiation/negotiation.service'
import type { CreateDeliveryDto } from '@surf/shared'

@Injectable()
export class DeliveriesService {
  private readonly logger = new Logger(DeliveriesService.name)

  constructor(
    private prisma: PrismaService,
    private pricingService: PricingService,
    private negotiationService: NegotiationService,
  ) {}

  async createDelivery(customerId: string, dto: CreateDeliveryDto, routeData: RouteData) {
    // Server-side pricing — never trust client
    const priceResult = await this.pricingService.calculateFloorPrice({
      vehicleType: dto.vehicleType,
      distanceMeters: routeData.distanceMeters,
      weightKg: dto.cargo.weightKg,
      volumeM3: dto.cargo.volumeM3,
      durationSecs: routeData.durationSecs,
      pickupLatitude: dto.pickup.latitude,
      pickupLongitude: dto.pickup.longitude,
      isScheduled: dto.isScheduled,
      scheduledAt: dto.scheduledPickupAt ? new Date(dto.scheduledPickupAt) : undefined,
    })

    const referenceCode = generateReference()

    const delivery = await this.prisma.delivery.create({
      data: {
        referenceCode,
        customerId,
        deliveryType: dto.deliveryType as any,
        status: 'PENDING_PRICE',
        pickupAddress: dto.pickup.address,
        pickupLandmark: dto.pickup.landmark,
        pickupLatitude: dto.pickup.latitude,
        pickupLongitude: dto.pickup.longitude,
        pickupContactName: dto.pickup.contactName,
        pickupContactPhone: dto.pickup.contactPhone,
        destinationAddress: dto.destination.address,
        destinationLandmark: dto.destination.landmark,
        destinationLatitude: dto.destination.latitude,
        destinationLongitude: dto.destination.longitude,
        destinationContactName: dto.destination.contactName,
        destinationContactPhone: dto.destination.contactPhone,
        distanceMeters: routeData.distanceMeters,
        estimatedDurationSecs: routeData.durationSecs,
        routePolyline: routeData.polyline,
        cargoDescription: dto.cargo.description,
        cargoWeightKg: dto.cargo.weightKg,
        cargoVolumeM3: dto.cargo.volumeM3,
        cargoValueKobo: dto.cargo.valueKobo,
        isFragile: dto.cargo.isFragile,
        requiresRefrigeration: dto.cargo.requiresRefrigeration,
        requiresTailgate: dto.cargo.requiresTailgate,
        specialInstructions: dto.cargo.specialInstructions,
        photoUrls: dto.cargo.photoUrls || [],
        floorPriceKobo: priceResult.floorPriceKobo,
        baseFareKobo: priceResult.baseFareKobo,
        distanceFareKobo: priceResult.distanceFareKobo,
        weightFareKobo: priceResult.weightFareKobo,
        surgeMultiplier: priceResult.surgeMultiplier,
        isScheduled: dto.isScheduled,
        scheduledPickupAt: dto.scheduledPickupAt ? new Date(dto.scheduledPickupAt) : null,
      },
    })

    // Create negotiation session
    await this.negotiationService.createNegotiation(delivery.id, BigInt(priceResult.floorPriceKobo))

    // Record status history
    await this.prisma.deliveryStatusHistory.create({
      data: { deliveryId: delivery.id, status: 'PENDING_PRICE', changedById: customerId },
    })

    return {
      delivery: { ...delivery, floorPriceKobo: priceResult.floorPriceKobo },
      pricing: priceResult,
    }
  }

  async getDelivery(id: string, requestingUserId: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: {
        driver: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, phone: true } },
            vehicles: { where: { status: 'ACTIVE' }, take: 1 },
          },
        },
        payment: true,
        negotiation: true,
        chatThread: true,
      },
    })

    if (!delivery) throw new NotFoundException('Delivery not found')

    // Verify access
    const isCustomer = delivery.customerId === requestingUserId
    const isDriver = delivery.driver?.userId === requestingUserId
    const isAdmin = await this.isAdmin(requestingUserId)

    if (!isCustomer && !isDriver && !isAdmin) {
      throw new ForbiddenException('Access denied')
    }

    return this.serializeDelivery(delivery)
  }

  async listCustomerDeliveries(customerId: string, status?: string, page = 1, limit = 20) {
    const where: Record<string, unknown> = { customerId }
    if (status) where.status = status

    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        include: {
          driver: { include: { user: { select: { firstName: true, lastName: true, avatarUrl: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.delivery.count({ where }),
    ])

    return {
      data: deliveries.map(this.serializeDelivery),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    }
  }

  async updateDeliveryStatus(
    deliveryId: string,
    newStatus: string,
    driverUserId: string,
    proof?: { photoUrls?: string[]; note?: string },
  ) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: { driver: true },
    })

    if (!delivery) throw new NotFoundException()
    if (delivery.driver?.userId !== driverUserId) throw new ForbiddenException()

    const allowedTransitions: Record<string, string[]> = {
      DRIVER_ASSIGNED: ['PICKUP_IN_PROGRESS'],
      PICKUP_IN_PROGRESS: ['PICKED_UP'],
      PICKED_UP: ['IN_TRANSIT'],
      IN_TRANSIT: ['APPROACHING_DEST', 'DELIVERED', 'DELIVERY_FAILED'],
      APPROACHING_DEST: ['DELIVERED', 'DELIVERY_FAILED'],
    }

    if (!allowedTransitions[delivery.status]?.includes(newStatus)) {
      throw new BadRequestException(`Cannot transition from ${delivery.status} to ${newStatus}`)
    }

    const updateData: Record<string, unknown> = { status: newStatus }

    if (newStatus === 'PICKED_UP') updateData.pickedUpAt = new Date()
    if (newStatus === 'DELIVERED') {
      updateData.deliveredAt = new Date()
      if (proof?.photoUrls) updateData.proofOfDeliveryUrls = proof.photoUrls
      if (proof?.note) updateData.proofOfDeliveryNote = proof.note
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.delivery.update({ where: { id: deliveryId }, data: updateData })
      await tx.deliveryStatusHistory.create({
        data: { deliveryId, status: newStatus as any, changedById: driverUserId, note: proof?.note },
      })
    })

    return { success: true, status: newStatus }
  }

  async cancelDelivery(deliveryId: string, userId: string, reason: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } })
    if (!delivery) throw new NotFoundException()

    const isCustomer = delivery.customerId === userId
    const isDriver = delivery.driverProfileId !== null

    if (!isCustomer && !isDriver) throw new ForbiddenException()

    const cancellableStatuses = ['DRAFT', 'PENDING_PRICE', 'NEGOTIATING', 'CONFIRMED']
    if (!cancellableStatuses.includes(delivery.status)) {
      throw new BadRequestException('Delivery cannot be cancelled at this stage')
    }

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'CANCELLED', cancelledById: userId, cancellationReason: reason },
    })

    return { success: true }
  }

  async getRouteFromGoogleMaps(
    pickupLat: number,
    pickupLng: number,
    destLat: number,
    destLng: number,
    apiKey: string,
  ): Promise<RouteData> {
    const response = await import('axios').then((m) =>
      m.default.get('https://maps.googleapis.com/maps/api/distancematrix/json', {
        params: {
          origins: `${pickupLat},${pickupLng}`,
          destinations: `${destLat},${destLng}`,
          mode: 'driving',
          departure_time: 'now',
          traffic_model: 'best_guess',
          key: apiKey,
        },
      }),
    )

    const element = response.data?.rows?.[0]?.elements?.[0]
    if (!element || element.status !== 'OK') {
      // Fallback to Haversine estimate if Maps API fails
      const R = 6371000
      const dLat = ((destLat - pickupLat) * Math.PI) / 180
      const dLng = ((destLng - pickupLng) * Math.PI) / 180
      const a = Math.sin(dLat / 2) ** 2 + Math.cos((pickupLat * Math.PI) / 180) * Math.cos((destLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
      const distanceMeters = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.3) // 30% road factor

      return { distanceMeters, durationSecs: Math.round(distanceMeters / 8), polyline: null }
    }

    return {
      distanceMeters: element.distance.value,
      durationSecs: element.duration_in_traffic?.value || element.duration.value,
      polyline: null,
    }
  }

  private serializeDelivery(delivery: any) {
    return {
      ...delivery,
      floorPriceKobo: delivery.floorPriceKobo ? Number(delivery.floorPriceKobo) : null,
      agreedPriceKobo: delivery.agreedPriceKobo ? Number(delivery.agreedPriceKobo) : null,
    }
  }

  private async isAdmin(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } })
    return ['ADMIN', 'SUPER_ADMIN', 'SUPPORT_STAFF'].includes(user?.role || '')
  }
}

interface RouteData {
  distanceMeters: number
  durationSecs: number
  polyline: string | null
}

function generateReference(): string {
  const now = new Date()
  const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
  const random = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `SL-${yyyymm}-${random}`
}
