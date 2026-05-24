import { Controller, Post, Body, Param, RawBodyRequest, Req, Headers, HttpCode } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PaymentsService } from './payments.service'
import { CurrentUser } from '../common/decorators/user.decorator'
import { Public } from '../common/decorators/public.decorator'
import { Request } from 'express'

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @Post('initiate')
  async initiatePayment(
    @Body() body: { deliveryId: string; method: string; callbackUrl?: string },
    @CurrentUser('sub') userId: string,
  ) {
    return this.paymentsService.initiatePayment(userId, body.deliveryId, body.method, body.callbackUrl)
  }

  @Public()
  @Post('webhook/paystack')
  @HttpCode(200)
  async paystackWebhook(@Req() req: Request, @Headers('x-paystack-signature') sig: string) {
    const raw = JSON.stringify(req.body)
    return this.paymentsService.handlePaystackWebhook(raw, sig)
  }
}
