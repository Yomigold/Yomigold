import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async getDriverProfile(userId: string) {
    return this.prisma.driverProfile.findUnique({
      where: { userId },
      include: { vehicles: true, user: { select: { firstName: true, lastName: true, phone: true, email: true } } },
    })
  }

  async toggleAvailability(userId: string, isOnline: boolean) {
    const profile = await this.prisma.driverProfile.findUnique({ where: { userId } })
    if (!profile) throw new NotFoundException('Driver profile not found')
    return this.prisma.driverProfile.update({
      where: { userId },
      data: { isOnline, isAvailable: isOnline },
    })
  }

  async getDriverTrips(userId: string, page = 1, limit = 20) {
    const profile = await this.prisma.driverProfile.findUnique({ where: { userId } })
    if (!profile) throw new NotFoundException()

    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where: { driverProfileId: profile.id, status: { in: ['DELIVERED', 'DELIVERY_FAILED', 'CANCELLED'] } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.delivery.count({ where: { driverProfileId: profile.id } }),
    ])

    return { data: deliveries, meta: { page, limit, total } }
  }

  async addVehicle(userId: string, data: any) {
    const profile = await this.prisma.driverProfile.findUnique({ where: { userId } })
    if (!profile) throw new NotFoundException()
    return this.prisma.vehicle.create({ data: { ...data, driverProfileId: profile.id } })
  }
}
