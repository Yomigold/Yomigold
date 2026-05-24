import { Controller, Post, Body, HttpCode, HttpStatus, Ip, Headers, Get, Req } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { AuthService } from './auth.service'
import { Public } from '../common/decorators/public.decorator'
import { CurrentUser, JwtPayload } from '../common/decorators/user.decorator'
import { RegisterCustomerDto, RegisterDriverDto, LoginDto, RefreshTokenDto, VerifyOtpDto } from './dtos/auth.dto'
import { Throttle } from '@nestjs/throttler'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @Post('register/customer')
  @ApiOperation({ summary: 'Register a new customer' })
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  async registerCustomer(
    @Body() dto: RegisterCustomerDto,
    @Ip() ip: string,
  ) {
    return this.authService.registerCustomer(dto, ip)
  }

  @Public()
  @Post('register/driver')
  @ApiOperation({ summary: 'Register a new driver/dispatch rider' })
  @Throttle({ default: { ttl: 60000, limit: 5 } })
  async registerDriver(
    @Body() dto: RegisterDriverDto,
    @Ip() ip: string,
  ) {
    return this.authService.registerDriver(dto, ip)
  }

  @Public()
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify phone OTP' })
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto)
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with phone + password' })
  @Throttle({ default: { ttl: 60000, limit: 10 } })
  async login(
    @Body() dto: LoginDto,
    @Ip() ip: string,
    @Headers('x-device-id') deviceId?: string,
  ) {
    return this.authService.login(dto, ip, deviceId ? { deviceId } : undefined)
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token' })
  async refresh(@Body() dto: RefreshTokenDto, @Ip() ip: string) {
    return this.authService.refreshToken(dto.refreshToken, ip)
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout current session' })
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken)
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout all sessions' })
  async logoutAll(@CurrentUser('sub') userId: string) {
    await this.authService.logoutAll(userId)
  }
}
