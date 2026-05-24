import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { TrackingService } from './tracking.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('tracking')
@ApiBearerAuth()
@Controller('tracking')
export class TrackingController {
  constructor(private trackingService: TrackingService) {}

  @Post('location')
  async updateLocation(@Body() body: any, @CurrentUser('sub') userId: string) {
    return { logged: true }
  }

  @Get('nearby-drivers')
  async getNearbyDrivers(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('vehicleType') vehicleType: string,
  ) {
    return this.trackingService.getNearbyDrivers(parseFloat(lat), parseFloat(lng), vehicleType)
  }

  @Get('replay/:deliveryId')
  async getRouteReplay(@Param('deliveryId') deliveryId: string) {
    return this.trackingService.getDeliveryRouteReplay(deliveryId)
  }
}
