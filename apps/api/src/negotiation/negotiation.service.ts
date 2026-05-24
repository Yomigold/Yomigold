import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'
import { RealtimeGateway } from '../realtime/realtime.gateway'
import { PRICING } from '@surf/shared'
import type { SubmitOfferDto, RespondToOfferDto } from '@surf/shared'

/**
 * NEGOTIATION ENGINE
 *
 * State machine:
 *   OPEN → COUNTERED_BY_DRIVER (driver submits offer)
 *        → COUNTERED_BY_CUSTOMER (customer counters)
 *        → ACCEPTED_BY_CUSTOMER (customer picks a driver offer)
 *        → ACCEPTED_BY_DRIVER (driver accepts customer counter)
 *        → EXPIRED (TTL passed)
 *        → CANCELLED
 *
 * Anti-race-to-zero: all offers must be >= floor_price.
 * Anti-oligopoly: any number of drivers can submit offers simultaneously.
 * Customer sees all active offers and picks the best one.
 */
@Injectable()
export class NegotiationService {
  private readonly logger = new Logger(NegotiationService.name)
  private readonly NEGOTIATION_TTL_MS = PRICING.NEGOTIATION_TTL_MINUTES * 60 * 1000

  constructor(
    private prisma: PrismaService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  async createNegotiation(deliveryId: string, floorPriceKobo: bigint) {
    const existing = await this.prisma.negotiation.findUnique({ where: { deliveryId } })
    if (existing) throw new ConflictException('Negotiation already exists for this delivery')

    const negotiation = await this.prisma.negotiation.create({
      data: {
        deliveryId,
        floorPriceKobo,
        status: 'OPEN',
        expiresAt: new Date(Date.now() + this.NEGOTIATION_TTL_MS),
      },
    })

    await this.prisma.delivery.update({
      where: { id: deliveryId },
      data: { status: 'NEGOTIATING' },
    })

    return negotiation
  }

  async driverSubmitOffer(driverUserId: string, dto: SubmitOfferDto) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { userId: driverUserId },
    })
    if (!driver) throw new ForbiddenException('Driver profile not found')
    if (!driver.isOnline || !driver.isAvailable) {
      throw new BadRequestException('Driver must be online and available to submit offers')
    }
    if (driver.kycStatus !== 'APPROVED') {
      throw new ForbiddenException('KYC verification required before accepting jobs')
    }

    const negotiation = await this.getNegotiationForDelivery(dto.deliveryId)
    this.assertNegotiationOpen(negotiation)

    const floorPrice = Number(negotiation.floorPriceKobo)

    if (dto.priceKobo < floorPrice) {
      throw new BadRequestException(
        `Offer must be at least ₦${(floorPrice / 100).toFixed(2)} (floor price)`,
      )
    }

    if (dto.priceKobo > floorPrice * PRICING.NEGOTIATION_ABOVE_FLOOR_MAX_MULTIPLIER) {
      throw new BadRequestException('Offer exceeds maximum negotiable price')
    }

    // Deactivate previous offer from this driver (can revise)
    await this.prisma.negotiationOffer.updateMany({
      where: { negotiationId: negotiation.id, driverProfileId: driver.id, isActive: true },
      data: { isActive: false },
    })

    const offer = await this.prisma.negotiationOffer.create({
      data: {
        negotiationId: negotiation.id,
        direction: 'DRIVER_COUNTER',
        fromUserId: driverUserId,
        driverProfileId: driver.id,
        priceKobo: dto.priceKobo,
        message: dto.message,
        isActive: true,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // individual offer expires in 5m
      },
    })

    await this.prisma.negotiation.update({
      where: { id: negotiation.id },
      data: { status: 'COUNTERED_BY_DRIVER' },
    })

    // Broadcast to customer's room in real-time
    this.realtimeGateway.emitToDelivery(dto.deliveryId, 'negotiation:new_offer', {
      type: 'NEW_OFFER',
      deliveryId: dto.deliveryId,
      negotiationId: negotiation.id,
      offer: { ...offer, priceKobo: Number(offer.priceKobo) },
      timestamp: new Date().toISOString(),
    })

    return offer
  }

  async customerAcceptOffer(customerUserId: string, offerId: string) {
    const offer = await this.prisma.negotiationOffer.findUnique({
      where: { id: offerId },
      include: { negotiation: { include: { delivery: true } } },
    })

    if (!offer) throw new NotFoundException('Offer not found')
    if (!offer.isActive) throw new BadRequestException('Offer is no longer active')
    if (offer.expiresAt && offer.expiresAt < new Date()) {
      throw new BadRequestException('Offer has expired')
    }

    const delivery = offer.negotiation.delivery
    if (delivery.customerId !== customerUserId) {
      throw new ForbiddenException('Not your delivery')
    }

    this.assertNegotiationOpen(offer.negotiation)

    // Lock in the deal
    await this.prisma.$transaction(async (tx) => {
      // Mark negotiation complete
      await tx.negotiation.update({
        where: { id: offer.negotiationId },
        data: { status: 'ACCEPTED_BY_CUSTOMER', acceptedOfferId: offer.id },
      })

      // Deactivate all other offers
      await tx.negotiationOffer.updateMany({
        where: { negotiationId: offer.negotiationId, id: { not: offer.id } },
        data: { isActive: false },
      })

      // Mark this offer as responded
      await tx.negotiationOffer.update({
        where: { id: offer.id },
        data: { respondedAt: new Date() },
      })

      // Assign driver & lock price on delivery
      await tx.delivery.update({
        where: { id: delivery.id },
        data: {
          status: 'CONFIRMED',
          agreedPriceKobo: offer.priceKobo,
          driverProfileId: offer.driverProfileId,
        },
      })
    })

    // Notify the winning driver
    this.realtimeGateway.emitToDriver(offer.driverProfileId!, 'negotiation:accepted', {
      type: 'OFFER_ACCEPTED',
      deliveryId: delivery.id,
      negotiationId: offer.negotiationId,
      priceKobo: Number(offer.priceKobo),
      timestamp: new Date().toISOString(),
    })

    // Notify other drivers their offer was not selected
    const otherOffers = await this.prisma.negotiationOffer.findMany({
      where: {
        negotiationId: offer.negotiationId,
        driverProfileId: { not: offer.driverProfileId },
        direction: 'DRIVER_COUNTER',
      },
      distinct: ['driverProfileId'],
    })

    for (const other of otherOffers) {
      if (other.driverProfileId) {
        this.realtimeGateway.emitToDriver(other.driverProfileId, 'negotiation:not_selected', {
          deliveryId: delivery.id,
          timestamp: new Date().toISOString(),
        })
      }
    }

    return { success: true, deliveryId: delivery.id, agreedPriceKobo: Number(offer.priceKobo) }
  }

  async customerCounter(customerUserId: string, dto: RespondToOfferDto) {
    const offer = await this.prisma.negotiationOffer.findUnique({
      where: { id: dto.offerId },
      include: { negotiation: { include: { delivery: true } } },
    })

    if (!offer) throw new NotFoundException('Offer not found')

    const delivery = offer.negotiation.delivery
    if (delivery.customerId !== customerUserId) throw new ForbiddenException()

    this.assertNegotiationOpen(offer.negotiation)

    if (!dto.counterPriceKobo) throw new BadRequestException('Counter price required')

    const floorPrice = Number(offer.negotiation.floorPriceKobo)
    if (dto.counterPriceKobo < floorPrice) {
      throw new BadRequestException(`Counter offer must be >= floor price of ₦${(floorPrice / 100).toFixed(2)}`)
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.negotiationOffer.update({ where: { id: offer.id }, data: { isActive: false } })
      await tx.negotiationOffer.create({
        data: {
          negotiationId: offer.negotiationId,
          direction: 'CUSTOMER_COUNTER',
          fromUserId: customerUserId,
          driverProfileId: offer.driverProfileId,
          priceKobo: dto.counterPriceKobo!,
          message: dto.message,
          isActive: true,
          expiresAt: new Date(Date.now() + 3 * 60 * 1000),
        },
      })
      await tx.negotiation.update({
        where: { id: offer.negotiationId },
        data: { status: 'COUNTERED_BY_CUSTOMER' },
      })
    })

    this.realtimeGateway.emitToDriver(offer.driverProfileId!, 'negotiation:counter', {
      type: 'OFFER_COUNTERED',
      deliveryId: delivery.id,
      counterPriceKobo: dto.counterPriceKobo,
      message: dto.message,
      timestamp: new Date().toISOString(),
    })

    return { success: true }
  }

  async getNegotiationState(deliveryId: string, requestingUserId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId } })
    if (!delivery) throw new NotFoundException('Delivery not found')

    // Customers only see aggregate; drivers see only their own offers (privacy)
    const isCustomer = delivery.customerId === requestingUserId

    const negotiation = await this.prisma.negotiation.findUnique({
      where: { deliveryId },
      include: {
        offers: {
          where: isCustomer
            ? { isActive: true }
            : { isActive: true, fromUserId: requestingUserId },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!negotiation) throw new NotFoundException('No active negotiation')

    return {
      ...negotiation,
      floorPriceKobo: Number(negotiation.floorPriceKobo),
      offers: negotiation.offers.map((o) => ({ ...o, priceKobo: Number(o.priceKobo) })),
    }
  }

  private async getNegotiationForDelivery(deliveryId: string) {
    const negotiation = await this.prisma.negotiation.findUnique({
      where: { deliveryId },
    })
    if (!negotiation) throw new NotFoundException('No active negotiation for this delivery')
    return negotiation
  }

  private assertNegotiationOpen(negotiation: { status: string; expiresAt: Date }) {
    if (negotiation.expiresAt < new Date()) {
      throw new BadRequestException('Negotiation window has expired')
    }
    if (negotiation.status === 'ACCEPTED_BY_CUSTOMER' || negotiation.status === 'ACCEPTED_BY_DRIVER') {
      throw new ConflictException('Negotiation already completed')
    }
    if (negotiation.status === 'CANCELLED' || negotiation.status === 'EXPIRED') {
      throw new BadRequestException('Negotiation is no longer active')
    }
  }
}
