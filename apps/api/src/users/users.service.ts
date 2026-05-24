import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma/prisma.service'

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { wallet: true, driverProfile: true },
    })
    if (!user) throw new NotFoundException('User not found')
    const { passwordHash, ...safe } = user
    return safe
  }

  async updateProfile(userId: string, data: { firstName?: string; lastName?: string; email?: string; avatarUrl?: string }) {
    return this.prisma.user.update({ where: { id: userId }, data, select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } })
  }

  async getSavedAddresses(userId: string) {
    return this.prisma.savedAddress.findMany({ where: { userId }, orderBy: { isDefault: 'desc' } })
  }

  async saveAddress(userId: string, data: { label: string; address: string; landmark?: string; latitude: number; longitude: number; isDefault?: boolean }) {
    if (data.isDefault) {
      await this.prisma.savedAddress.updateMany({ where: { userId }, data: { isDefault: false } })
    }
    return this.prisma.savedAddress.create({ data: { ...data, userId } })
  }
}
