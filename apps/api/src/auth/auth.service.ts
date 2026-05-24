import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../common/prisma/prisma.service'
import { OtpService } from './otp.service'
import * as bcrypt from 'bcrypt'
import { randomBytes } from 'crypto'
import type { RegisterCustomerDto, RegisterDriverDto, LoginDto, VerifyOtpDto } from '@surf/shared'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private config: ConfigService,
    private otpService: OtpService,
  ) {}

  async registerCustomer(dto: RegisterCustomerDto, ipAddress: string) {
    const existing = await this.prisma.user.findUnique({ where: { phone: dto.phone } })
    if (existing) throw new ConflictException('Phone number already registered')

    const passwordHash = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        passwordHash,
        role: 'CUSTOMER',
        status: 'PENDING_VERIFICATION',
        lastKnownIp: ipAddress,
        wallet: { create: { currency: 'NGN' } },
      },
    })

    // Send OTP
    await this.otpService.sendOtp(dto.phone, 'PHONE_VERIFY', user.id)

    return { userId: user.id, message: 'OTP sent to your phone number' }
  }

  async registerDriver(dto: RegisterDriverDto, ipAddress: string) {
    const existing = await this.prisma.user.findUnique({ where: { phone: dto.phone } })
    if (existing) throw new ConflictException('Phone number already registered')

    const passwordHash = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        phone: dto.phone,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        passwordHash,
        role: 'DRIVER',
        status: 'PENDING_VERIFICATION',
        lastKnownIp: ipAddress,
        wallet: { create: { currency: 'NGN' } },
        driverProfile: {
          create: {
            vehicleType: dto.vehicleType as any,
            kycStatus: 'NOT_STARTED',
          },
        },
      },
    })

    await this.otpService.sendOtp(dto.phone, 'PHONE_VERIFY', user.id)

    return { userId: user.id, message: 'OTP sent to your phone number' }
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const result = await this.otpService.verifyOtp(dto)
    if (!result.valid) throw new BadRequestException(result.reason)

    const user = await this.prisma.user.findUnique({ where: { phone: dto.phone } })
    if (!user) throw new UnauthorizedException()

    if (dto.purpose === 'PHONE_VERIFY') {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isPhoneVerified: true, status: 'ACTIVE' },
      })
    }

    return { verified: true, userId: user.id }
  }

  async login(dto: LoginDto, ipAddress: string, deviceInfo?: Record<string, unknown>) {
    const user = await this.prisma.user.findUnique({ where: { phone: dto.phone } })
    if (!user || !user.passwordHash) {
      // constant time comparison to prevent timing attacks
      await bcrypt.compare('dummy', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj3oAc1VW2uC')
      throw new UnauthorizedException('Invalid credentials')
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash)
    if (!passwordMatch) throw new UnauthorizedException('Invalid credentials')

    if (user.status === 'BANNED') throw new UnauthorizedException('Account banned')
    if (user.status === 'SUSPENDED') throw new UnauthorizedException('Account suspended')
    if (!user.isPhoneVerified) {
      await this.otpService.sendOtp(user.phone, 'PHONE_VERIFY', user.id)
      throw new UnauthorizedException('Phone not verified. OTP resent.')
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastKnownIp: ipAddress, lastActiveAt: new Date() },
    })

    return this.generateTokens(user.id, user.phone, user.role, ipAddress, deviceInfo)
  }

  async refreshToken(refreshToken: string, ipAddress: string) {
    const session = await this.prisma.userSession.findUnique({
      where: { refreshToken },
      include: { user: true },
    })

    if (!session || !session.isActive || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }

    const { user } = session

    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      await this.prisma.userSession.update({
        where: { id: session.id },
        data: { isActive: false },
      })
      throw new UnauthorizedException('Account access revoked')
    }

    // Rotate refresh token — old one becomes invalid immediately
    await this.prisma.userSession.update({
      where: { id: session.id },
      data: { isActive: false },
    })

    return this.generateTokens(user.id, user.phone, user.role, ipAddress)
  }

  async logout(refreshToken: string) {
    await this.prisma.userSession.updateMany({
      where: { refreshToken },
      data: { isActive: false },
    })
  }

  async logoutAll(userId: string) {
    await this.prisma.userSession.updateMany({
      where: { userId },
      data: { isActive: false },
    })
  }

  private async generateTokens(
    userId: string,
    phone: string,
    role: string,
    ipAddress: string,
    deviceInfo?: Record<string, unknown>,
  ) {
    const sessionId = randomBytes(16).toString('hex')

    const [accessToken, newRefreshToken] = await Promise.all([
      this.jwtService.signAsync({ sub: userId, phone, role, sessionId }),
      this.generateRefreshToken(),
    ])

    const refreshTTL = 30 * 24 * 60 * 60 * 1000 // 30 days
    await this.prisma.userSession.create({
      data: {
        userId,
        refreshToken: newRefreshToken,
        ipAddress,
        deviceInfo: deviceInfo ?? {},
        isActive: true,
        expiresAt: new Date(Date.now() + refreshTTL),
      },
    })

    return {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: 900, // 15 minutes in seconds
    }
  }

  private generateRefreshToken(): string {
    return randomBytes(64).toString('hex')
  }
}
