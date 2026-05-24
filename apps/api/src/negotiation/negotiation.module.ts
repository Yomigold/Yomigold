import { Module } from '@nestjs/common'
import { NegotiationService } from './negotiation.service'
import { NegotiationController } from './negotiation.controller'
import { RealtimeModule } from '../realtime/realtime.module'

@Module({
  imports: [RealtimeModule],
  providers: [NegotiationService],
  controllers: [NegotiationController],
  exports: [NegotiationService],
})
export class NegotiationModule {}
