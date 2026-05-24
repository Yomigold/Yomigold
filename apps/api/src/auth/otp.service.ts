import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../common/prisma/prisma.service'
import type { VerifyOtpDto } from '@surf/shared'

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name)

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async sendOtp(phone: string, purpose: string, userId?: string): Promise<void> {
    // Invalidate previous unused codes for same purpose
    await this.prisma.otpCode.updateMany({
      where: { phone, purpose, isUsed: false },
      data: { isUsed: true },
    })

    const code = this.generateCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    await this.prisma.otpCode.create({
      data: { phone, code, purpose, userId, expiresAt },
    })

    await this.dispatchSms(phone, `Your SURF LOGISTICS code is: ${code}. Valid for 10 minutes.`)
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ valid: boolean; reason?: string }> {
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: { phone: dto.phone, purpose: dto.purpose, isUsed: false },
      orderBy: { createdAt: 'desc' },
    })

    if (!otpRecord) return { valid: false, reason: 'No OTP found. Please request a new one.' }
    if (otpRecord.expiresAt < new Date()) return { valid: false, reason: 'OTP expired' }
    if (otpRecord.attempts >= 3) return { valid: false, reason: 'Too many attempts. Request a new OTP.' }

    if (otpRecord.code !== dto.code) {
      await this.prisma.otpCode.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      })
      return { valid: false, reason: 'Invalid OTP' }
    }

    await this.prisma.otpCode.update({ where: { id: otpRecord.id }, data: { isUsed: true } })
    return { valid: true }
  }

  private generateCode(): string {
    // 6-digit code
    return Math.floor(100000 + Math.random() * 900000).toString()
  }

  private async dispatchSms(phone: string, message: string): Promise<void> {
    const apiKey = this.config.get<string>('TERMII_API_KEY')
    const env = this.config.get<string>('NODE_ENV')

    if (env === 'development') {
      this.logger.debug(`[DEV SMS] To: ${phone} | ${message}`)
      return
    }

    if (!apiKey) {
      this.logger.warn('TERMII_API_KEY not configured — SMS not sent')
      return
    }

    try {
      const { default: axios } = await import('axios')
      await axios.post('https://api.ng.termii.com/api/sms/send', {
        to: phone,
        from: 'SURF',
        sms: message,
        type: 'plain',
        channel: 'generic',
        api_key: apiKey,
      })
    } catch (err) {
      this.logger.error(`SMS send failed: ${err instanceof Error ? err.message : err}`)
    }
  }
}
