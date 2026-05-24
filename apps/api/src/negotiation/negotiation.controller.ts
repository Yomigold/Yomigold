import { Controller, Get, Post, Body, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { NegotiationService } from './negotiation.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('negotiation')
@ApiBearerAuth()
@Controller('negotiation')
export class NegotiationController {
  constructor(private negotiationService: NegotiationService) {}

  @Get(':deliveryId')
  async getState(@Param('deliveryId') deliveryId: string, @CurrentUser('sub') userId: string) {
    return this.negotiationService.getNegotiationState(deliveryId, userId)
  }

  @Post('offer')
  async submitOffer(@Body() body: { deliveryId: string; priceKobo: number; message?: string }, @CurrentUser('sub') userId: string) {
    return this.negotiationService.driverSubmitOffer(userId, body)
  }

  @Post('accept/:offerId')
  async acceptOffer(@Param('offerId') offerId: string, @CurrentUser('sub') userId: string) {
    return this.negotiationService.customerAcceptOffer(userId, offerId)
  }

  @Post('counter')
  async counterOffer(@Body() body: { offerId: string; counterPriceKobo: number; message?: string }, @CurrentUser('sub') userId: string) {
    return this.negotiationService.customerCounter(userId, body)
  }
}
