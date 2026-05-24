import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [totalUsers, totalDrivers, activeDeliveries, totalRevenue, fraudAlerts] = await Promise.all([
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.user.count({ where: { role: { in: ['DRIVER', 'DISPATCH_RIDER', 'TRUCK_OWNER'] } } }),
      this.prisma.delivery.count({ where: { status: { in: ['DRIVER_ASSIGNED', 'PICKUP_IN_PROGRESS', 'PICKED_UP', 'IN_TRANSIT'] } } }),
      this.prisma.payment.aggregate({ where: { status: { in: ['COMPLETED', 'RELEASED_FROM_ESCROW'] } }, _sum: { amountKobo: true } }),
      this.prisma.fraudLog.count({ where: { riskLevel: { in: ['HIGH', 'CRITICAL'] }, reviewedAt: null } }),
    ])

    return {
      totalUsers,
      totalDrivers,
      activeDeliveries,
      totalRevenueKobo: Number(totalRevenue._sum.amountKobo || 0),
      pendingFraudAlerts: fraudAlerts,
    }
  }

  async listUsers(page = 1, limit = 20, search?: string, role?: string, status?: string) {
    const where: any = {}
    if (role) where.role = role
    if (status) where.status = status
    if (search) where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search } },
    ]

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: { id: true, firstName: true, lastName: true, phone: true, email: true, role: true, status: true, createdAt: true, fraudScore: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ])

    return { data: users, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  }

  async suspendUser(adminId: string, targetUserId: string, reason: string) {
    const user = await this.prisma.user.findUnique({ where: { id: targetUserId } })
    if (!user) throw new NotFoundException('User not found')

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { status: 'SUSPENDED' } })
      await tx.adminLog.create({
        data: {
          adminId,
          targetUserId,
          action: 'SUSPEND_USER',
          entityType: 'user',
          entityId: targetUserId,
          before: { status: user.status },
          after: { status: 'SUSPENDED' },
        },
      })
    })

    return { success: true }
  }

  async activateUser(adminId: string, targetUserId: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: targetUserId }, data: { status: 'ACTIVE' } })
      await tx.adminLog.create({
        data: { adminId, targetUserId, action: 'ACTIVATE_USER', entityType: 'user', entityId: targetUserId },
      })
    })
    return { success: true }
  }

  async getFraudAlerts(page = 1, limit = 20, riskLevel?: string) {
    const where: any = riskLevel ? { riskLevel } : {}
    const [logs, total] = await Promise.all([
      this.prisma.fraudLog.findMany({
        where,
        include: { user: { select: { id: true, firstName: true, lastName: true, phone: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.fraudLog.count({ where }),
    ])
    return { data: logs, meta: { page, limit, total } }
  }

  async getDeliveries(page = 1, limit = 20, status?: string) {
    const where: any = status ? { status } : {}
    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        include: {
          customer: { select: { firstName: true, lastName: true, phone: true } },
          driver: { include: { user: { select: { firstName: true, lastName: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.delivery.count({ where }),
    ])
    return {
      data: deliveries.map(d => ({ ...d, floorPriceKobo: Number(d.floorPriceKobo), agreedPriceKobo: d.agreedPriceKobo ? Number(d.agreedPriceKobo) : null })),
      meta: { page, limit, total },
    }
  }
}
