import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../common/prisma/prisma.service'
import { createHmac } from 'crypto'
import axios from 'axios'

/**
 * PAYMENTS SERVICE
 *
 * Flow:
 *   1. Customer initiates payment → funds go to escrow (Paystack transfer to virtual account)
 *   2. Delivery confirmed by customer → escrow released to driver wallet
 *   3. If disputed → held until admin resolves
 *
 * Security:
 *   - Webhook HMAC validation (Paystack signs payloads)
 *   - All amounts validated server-side — never trust client amounts
 *   - Idempotent operations using Paystack reference as key
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name)
  private readonly paystackBase = 'https://api.paystack.co'

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async initiatePayment(customerId: string, deliveryId: string, method: string, callbackUrl?: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: { customer: true },
    })

    if (!delivery) throw new NotFoundException('Delivery not found')
    if (delivery.customerId !== customerId) throw new BadRequestException('Not your delivery')
    if (!delivery.agreedPriceKobo) throw new BadRequestException('Price not yet agreed')
    if (delivery.status !== 'CONFIRMED') throw new BadRequestException('Delivery not in confirmed state')

    const amountKobo = Number(delivery.agreedPriceKobo)
    const commissionPct = 15 // from config ideally
    const commissionKobo = Math.round(amountKobo * (commissionPct / 100))
    const driverEarningsKobo = amountKobo - commissionKobo

    // Wallet payment — deduct directly
    if (method === 'WALLET') {
      return this.processWalletPayment(customerId, deliveryId, amountKobo, commissionKobo, driverEarningsKobo)
    }

    // Card/bank payment via Paystack
    const reference = `SL-${Date.now()}-${deliveryId.slice(-8)}`
    const amountInKobo = amountKobo

    const paystackPayload = {
      email: delivery.customer.email || `${delivery.customer.phone.replace('+', '')}@surf.ng`,
      amount: amountInKobo, // Paystack accepts kobo
      reference,
      callback_url: callbackUrl,
      metadata: {
        deliveryId,
        customerId,
        custom_fields: [
          { display_name: 'Delivery Reference', variable_name: 'delivery_ref', value: delivery.referenceCode },
        ],
      },
    }

    const response = await this.paystackRequest('POST', '/transaction/initialize', paystackPayload)

    // Create pending payment record
    await this.prisma.payment.create({
      data: {
        deliveryId,
        customerId,
        amountKobo,
        commissionKobo,
        driverEarningsKobo,
        method: method as any,
        status: 'PENDING',
        paystackReference: reference,
      },
    })

    return {
      paymentId: reference,
      authorizationUrl: response.data.authorization_url,
      reference,
      method,
      amountKobo,
    }
  }

  async handlePaystackWebhook(rawBody: string, signature: string) {
    // Verify HMAC signature — never trust payload without this
    const secret = this.config.get<string>('PAYSTACK_SECRET_KEY')!
    const expectedSig = createHmac('sha512', secret).update(rawBody).digest('hex')

    if (expectedSig !== signature) {
      this.logger.warn('Paystack webhook signature mismatch — possible forgery attempt')
      throw new UnprocessableEntityException('Invalid webhook signature')
    }

    const event = JSON.parse(rawBody)
    this.logger.log(`Paystack webhook: ${event.event}`)

    switch (event.event) {
      case 'charge.success':
        await this.handleChargeSuccess(event.data)
        break
      case 'charge.failed':
        await this.handleChargeFailed(event.data)
        break
      case 'transfer.success':
        await this.handleTransferSuccess(event.data)
        break
      case 'transfer.failed':
        await this.handleTransferFailed(event.data)
        break
      default:
        this.logger.debug(`Unhandled Paystack event: ${event.event}`)
    }
  }

  async releaseEscrow(deliveryId: string, adminId?: string) {
    const payment = await this.prisma.payment.findUnique({ where: { deliveryId } })
    if (!payment) throw new NotFoundException('Payment not found')
    if (payment.status !== 'IN_ESCROW') throw new BadRequestException('Payment not in escrow')

    await this.prisma.$transaction(async (tx) => {
      // Credit driver wallet
      const driver = await tx.driverProfile.findFirst({
        where: { deliveries: { some: { id: deliveryId } } },
        select: { userId: true },
      })

      if (driver) {
        const driverWallet = await tx.wallet.findUnique({ where: { userId: driver.userId } })
        if (driverWallet) {
          const newBalance = Number(driverWallet.balanceKobo) + Number(payment.driverEarningsKobo)
          await tx.wallet.update({
            where: { id: driverWallet.id },
            data: { balanceKobo: newBalance },
          })
          await tx.transaction.create({
            data: {
              walletId: driverWallet.id,
              type: 'DRIVER_EARNING',
              amountKobo: payment.driverEarningsKobo,
              balanceAfterKobo: newBalance,
              description: `Earnings from delivery ${deliveryId}`,
              paymentId: payment.id,
            },
          })
        }
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'RELEASED_FROM_ESCROW', escrowReleasedAt: new Date() },
      })
    })

    this.logger.log(`Escrow released for delivery ${deliveryId}`)
  }

  private async processWalletPayment(
    customerId: string,
    deliveryId: string,
    amountKobo: number,
    commissionKobo: number,
    driverEarningsKobo: number,
  ) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId: customerId } })
    if (!wallet) throw new NotFoundException('Wallet not found')
    if (Number(wallet.balanceKobo) < amountKobo) {
      throw new BadRequestException('Insufficient wallet balance')
    }

    await this.prisma.$transaction(async (tx) => {
      const newBalance = Number(wallet.balanceKobo) - amountKobo
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceKobo: newBalance },
      })

      await tx.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'BOOKING_PAYMENT',
          amountKobo: -amountKobo,
          balanceAfterKobo: newBalance,
          description: `Payment for delivery ${deliveryId}`,
        },
      })

      await tx.payment.create({
        data: {
          deliveryId,
          customerId,
          amountKobo,
          commissionKobo,
          driverEarningsKobo,
          method: 'WALLET',
          status: 'IN_ESCROW', // immediately in escrow
        },
      })

      await tx.delivery.update({
        where: { id: deliveryId },
        data: { status: 'DRIVER_ASSIGNED' },
      })
    })

    return { paymentId: `WALLET-${deliveryId}`, method: 'WALLET', amountKobo, status: 'IN_ESCROW' }
  }

  private async handleChargeSuccess(data: Record<string, unknown>) {
    const reference = data.reference as string
    const payment = await this.prisma.payment.findFirst({
      where: { paystackReference: reference },
    })

    if (!payment) {
      this.logger.warn(`Payment not found for reference: ${reference}`)
      return
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'IN_ESCROW', metadata: data as any },
      })

      await tx.delivery.update({
        where: { id: payment.deliveryId },
        data: { status: 'DRIVER_ASSIGNED' },
      })
    })

    this.logger.log(`Payment ${reference} confirmed — in escrow`)
  }

  private async handleChargeFailed(data: Record<string, unknown>) {
    const reference = data.reference as string
    await this.prisma.payment.updateMany({
      where: { paystackReference: reference },
      data: { status: 'FAILED', failureReason: data.gateway_response as string },
    })
  }

  private async handleTransferSuccess(data: Record<string, unknown>) {
    this.logger.log(`Transfer success: ${data.reference}`)
  }

  private async handleTransferFailed(data: Record<string, unknown>) {
    this.logger.warn(`Transfer failed: ${data.reference} — ${data.reason}`)
  }

  private async paystackRequest(method: 'GET' | 'POST', path: string, data?: unknown) {
    const secret = this.config.get<string>('PAYSTACK_SECRET_KEY')
    const response = await axios({
      method,
      url: `${this.paystackBase}${path}`,
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      data,
    })
    return response.data
  }
}
