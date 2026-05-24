import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'

@Injectable()
export class SupportService {
  constructor(private prisma: PrismaService) {}

  async createTicket(userId: string, data: { subject: string; description: string; deliveryId?: string }) {
    return this.prisma.supportTicket.create({ data: { ...data, userId } })
  }

  async getUserTickets(userId: string) {
    return this.prisma.supportTicket.findMany({ where: { userId }, include: { replies: true }, orderBy: { createdAt: 'desc' } })
  }

  async replyToTicket(ticketId: string, senderId: string, content: string) {
    return this.prisma.supportReply.create({ data: { ticketId, senderId, content } })
  }
}
