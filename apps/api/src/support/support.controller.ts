import { Controller, Get, Post, Body, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { SupportService } from './support.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('support')
@ApiBearerAuth()
@Controller('support')
export class SupportController {
  constructor(private supportService: SupportService) {}

  @Post('tickets')
  async createTicket(@CurrentUser('sub') userId: string, @Body() body: { subject: string; description: string; deliveryId?: string }) {
    return this.supportService.createTicket(userId, body)
  }

  @Get('tickets')
  async getTickets(@CurrentUser('sub') userId: string) {
    return this.supportService.getUserTickets(userId)
  }

  @Post('tickets/:id/reply')
  async reply(@Param('id') ticketId: string, @CurrentUser('sub') userId: string, @Body() body: { content: string }) {
    return this.supportService.replyToTicket(ticketId, userId, body.content)
  }
}
