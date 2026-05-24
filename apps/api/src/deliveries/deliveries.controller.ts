import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { DeliveriesService } from './deliveries.service'
import { CurrentUser } from '../common/decorators/user.decorator'
import { ConfigService } from '@nestjs/config'

@ApiTags('deliveries')
@ApiBearerAuth()
@Controller('deliveries')
export class DeliveriesController {
  constructor(private deliveriesService: DeliveriesService, private config: ConfigService) {}

  @Post()
  async createDelivery(@Body() body: any, @CurrentUser('sub') userId: string) {
    const apiKey = this.config.get<string>('GOOGLE_MAPS_API_KEY')!
    const routeData = await this.deliveriesService.getRouteFromGoogleMaps(
      body.pickup.latitude, body.pickup.longitude,
      body.destination.latitude, body.destination.longitude,
      apiKey,
    )
    return this.deliveriesService.createDelivery(userId, body, routeData)
  }

  @Get('my')
  async myDeliveries(@CurrentUser('sub') userId: string, @Query('status') status?: string) {
    return this.deliveriesService.listCustomerDeliveries(userId, status)
  }

  @Get(':id')
  async getDelivery(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.deliveriesService.getDelivery(id, userId)
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; proof?: { photoUrls?: string[]; note?: string } },
    @CurrentUser('sub') userId: string,
  ) {
    return this.deliveriesService.updateDeliveryStatus(id, body.status, userId, body.proof)
  }

  @Post(':id/cancel')
  async cancel(@Param('id') id: string, @Body() body: { reason: string }, @CurrentUser('sub') userId: string) {
    return this.deliveriesService.cancelDelivery(id, userId, body.reason)
  }
}
