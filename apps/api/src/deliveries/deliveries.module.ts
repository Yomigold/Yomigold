import { Module } from '@nestjs/common'
import { DeliveriesService } from './deliveries.service'
import { DeliveriesController } from './deliveries.controller'
import { PricingModule } from '../pricing/pricing.module'
import { NegotiationModule } from '../negotiation/negotiation.module'

@Module({
  imports: [PricingModule, NegotiationModule],
  providers: [DeliveriesService],
  controllers: [DeliveriesController],
  exports: [DeliveriesService],
})
export class DeliveriesModule {}
