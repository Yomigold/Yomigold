import { Controller, Get, Patch, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { NotificationsService } from './notifications.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async getNotifications(@CurrentUser('sub') userId: string, @Query('page') page?: string) {
    return this.notificationsService.getUserNotifications(userId, page ? parseInt(page) : 1)
  }

  @Patch(':id/read')
  async markRead(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.notificationsService.markAsRead(userId, id)
  }

  @Patch('read-all')
  async markAllRead(@CurrentUser('sub') userId: string) {
    return this.notificationsService.markAllAsRead(userId)
  }
}
