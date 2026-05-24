import { Controller, Get, Patch, Body, Post } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { UsersService } from './users.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser('sub') userId: string) {
    return this.usersService.getProfile(userId)
  }

  @Patch('me')
  async updateProfile(@CurrentUser('sub') userId: string, @Body() body: { firstName?: string; lastName?: string; email?: string }) {
    return this.usersService.updateProfile(userId, body)
  }

  @Get('me/addresses')
  async getAddresses(@CurrentUser('sub') userId: string) {
    return this.usersService.getSavedAddresses(userId)
  }

  @Post('me/addresses')
  async saveAddress(@CurrentUser('sub') userId: string, @Body() body: any) {
    return this.usersService.saveAddress(userId, body)
  }
}
