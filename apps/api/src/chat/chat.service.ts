import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'
import { RealtimeGateway } from '../realtime/realtime.gateway'

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService, private gateway: RealtimeGateway) {}

  async sendMessage(deliveryId: string, senderId: string, content: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId }, include: { driver: true } })
    if (!delivery) throw new NotFoundException()

    const isParty = delivery.customerId === senderId || delivery.driver?.userId === senderId
    if (!isParty) throw new ForbiddenException()

    let thread = await this.prisma.chatThread.findUnique({ where: { deliveryId } })
    if (!thread) {
      thread = await this.prisma.chatThread.create({ data: { deliveryId } })
    }

    const message = await this.prisma.chatMessage.create({
      data: { threadId: thread.id, senderId, content },
      include: { sender: { select: { firstName: true, lastName: true, avatarUrl: true } } },
    })

    this.gateway.emitToDelivery(deliveryId, 'chat:message', message)
    return message
  }

  async getMessages(deliveryId: string, requestingUserId: string) {
    const delivery = await this.prisma.delivery.findUnique({ where: { id: deliveryId }, include: { driver: true } })
    if (!delivery) throw new NotFoundException()

    const isParty = delivery.customerId === requestingUserId || delivery.driver?.userId === requestingUserId
    if (!isParty) throw new ForbiddenException()

    const thread = await this.prisma.chatThread.findUnique({ where: { deliveryId } })
    if (!thread) return []

    return this.prisma.chatMessage.findMany({
      where: { threadId: thread.id },
      include: { sender: { select: { firstName: true, lastName: true, avatarUrl: true } } },
      orderBy: { createdAt: 'asc' },
    })
  }
}
