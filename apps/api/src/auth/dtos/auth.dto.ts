import { IsString, IsEmail, IsOptional, IsPhoneNumber, MinLength, IsEnum } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class RegisterCustomerDto {
  @ApiProperty({ example: '+2348012345678' })
  @IsString()
  @IsPhoneNumber('NG')
  phone: string

  @ApiProperty({ example: 'Chukwuemeka' })
  @IsString()
  @MinLength(2)
  firstName: string

  @ApiProperty({ example: 'Okafor' })
  @IsString()
  @MinLength(2)
  lastName: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  referralCode?: string
}

export class RegisterDriverDto extends RegisterCustomerDto {
  @ApiProperty({ enum: ['MOTORCYCLE', 'TRICYCLE', 'VAN', 'PICKUP_TRUCK', 'SMALL_TRUCK', 'MEDIUM_TRUCK', 'LARGE_TRUCK', 'ARTICULATED'] })
  @IsEnum(['MOTORCYCLE', 'TRICYCLE', 'VAN', 'PICKUP_TRUCK', 'SMALL_TRUCK', 'MEDIUM_TRUCK', 'LARGE_TRUCK', 'ARTICULATED'])
  vehicleType: string
}

export class LoginDto {
  @ApiProperty()
  @IsString()
  @IsPhoneNumber('NG')
  phone: string

  @ApiProperty()
  @IsString()
  password: string
}

export class VerifyOtpDto {
  @ApiProperty()
  @IsString()
  @IsPhoneNumber('NG')
  phone: string

  @ApiProperty()
  @IsString()
  code: string

  @ApiProperty({ enum: ['PHONE_VERIFY', 'LOGIN', 'RESET_PASSWORD'] })
  @IsEnum(['PHONE_VERIFY', 'LOGIN', 'RESET_PASSWORD'])
  purpose: 'PHONE_VERIFY' | 'LOGIN' | 'RESET_PASSWORD'
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken: string
}
