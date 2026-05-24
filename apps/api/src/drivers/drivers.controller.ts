import { Controller, Get, Post, Patch, Body } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { DriversService } from './drivers.service'
import { CurrentUser } from '../common/decorators/user.decorator'
import { Roles } from '../common/decorators/roles.decorator'

@ApiTags('drivers')
@ApiBearerAuth()
@Controller('drivers')
export class DriversController {
  constructor(private driversService: DriversService) {}

  @Get('profile')
  @Roles('DRIVER', 'DISPATCH_RIDER', 'TRUCK_OWNER')
  async getProfile(@CurrentUser('sub') userId: string) {
    return this.driversService.getDriverProfile(userId)
  }

  @Patch('availability')
  @Roles('DRIVER', 'DISPATCH_RIDER', 'TRUCK_OWNER')
  async toggleAvailability(@CurrentUser('sub') userId: string, @Body() body: { isOnline: boolean }) {
    return this.driversService.toggleAvailability(userId, body.isOnline)
  }

  @Get('trips')
  @Roles('DRIVER', 'DISPATCH_RIDER', 'TRUCK_OWNER')
  async getTrips(@CurrentUser('sub') userId: string) {
    return this.driversService.getDriverTrips(userId)
  }

  @Post('vehicle')
  @Roles('DRIVER', 'DISPATCH_RIDER', 'TRUCK_OWNER')
  async addVehicle(@CurrentUser('sub') userId: string, @Body() body: any) {
    return this.driversService.addVehicle(userId, body)
  }
}
