import { Controller, Get, Post, Body, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { ChatService } from './chat.service'
import { CurrentUser } from '../common/decorators/user.decorator'

@ApiTags('chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Post(':deliveryId/messages')
  async sendMessage(@Param('deliveryId') deliveryId: string, @CurrentUser('sub') userId: string, @Body() body: { content: string }) {
    return this.chatService.sendMessage(deliveryId, userId, body.content)
  }

  @Get(':deliveryId/messages')
  async getMessages(@Param('deliveryId') deliveryId: string, @CurrentUser('sub') userId: string) {
    return this.chatService.getMessages(deliveryId, userId)
  }
}
