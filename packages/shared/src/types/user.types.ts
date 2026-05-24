export type UserRole =
  | 'CUSTOMER'
  | 'DRIVER'
  | 'DISPATCH_RIDER'
  | 'TRUCK_OWNER'
  | 'FLEET_MANAGER'
  | 'ADMIN'
  | 'SUPER_ADMIN'
  | 'SUPPORT_STAFF'

export type UserStatus =
  | 'PENDING_VERIFICATION'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'BANNED'
  | 'DEACTIVATED'

export type KycStatus =
  | 'NOT_STARTED'
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXPIRED'

export interface UserProfile {
  id: string
  phone: string
  email?: string
  firstName: string
  lastName: string
  avatarUrl?: string
  role: UserRole
  status: UserStatus
  isPhoneVerified: boolean
  isEmailVerified: boolean
  referralCode: string
  createdAt: string
}

export interface DriverProfileSummary {
  id: string
  userId: string
  vehicleType: VehicleType
  kycStatus: KycStatus
  isOnline: boolean
  isAvailable: boolean
  rating: number
  totalTrips: number
  completionRate: number
  operatingZones: string[]
}

export type VehicleType =
  | 'BICYCLE'
  | 'MOTORCYCLE'
  | 'TRICYCLE'
  | 'VAN'
  | 'PICKUP_TRUCK'
  | 'SMALL_TRUCK'
  | 'MEDIUM_TRUCK'
  | 'LARGE_TRUCK'
  | 'ARTICULATED'

export interface NearbyDriver {
  driverProfileId: string
  userId: string
  firstName: string
  lastName: string
  avatarUrl?: string
  vehicleType: VehicleType
  rating: number
  totalTrips: number
  latitude: number
  longitude: number
  distanceMeters: number
  estimatedArrivalSecs: number
}

export interface RegisterCustomerDto {
  phone: string
  firstName: string
  lastName: string
  email?: string
  password: string
  referralCode?: string
}

export interface RegisterDriverDto extends RegisterCustomerDto {
  vehicleType: VehicleType
}

export interface LoginDto {
  phone: string
  password: string
}

export interface VerifyOtpDto {
  phone: string
  code: string
  purpose: 'PHONE_VERIFY' | 'LOGIN' | 'RESET_PASSWORD'
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}
