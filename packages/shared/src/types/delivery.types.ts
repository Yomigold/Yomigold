import type { VehicleType } from './user.types'

export type DeliveryType =
  | 'BIKE_DELIVERY'
  | 'VAN_DELIVERY'
  | 'TRUCK_LOGISTICS'
  | 'SAME_DAY'
  | 'SCHEDULED'
  | 'INTERSTATE'
  | 'BULK_MOVEMENT'
  | 'FURNITURE'
  | 'WHOLESALE'

export type DeliveryStatus =
  | 'DRAFT'
  | 'PENDING_PRICE'
  | 'NEGOTIATING'
  | 'CONFIRMED'
  | 'DRIVER_ASSIGNED'
  | 'PICKUP_IN_PROGRESS'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'APPROACHING_DEST'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'DISPUTED'
  | 'CANCELLED'
  | 'REFUNDED'

export interface LocationPoint {
  address: string
  landmark?: string
  latitude: number
  longitude: number
  contactName: string
  contactPhone: string
}

export interface CargoDetails {
  description: string
  weightKg: number
  volumeM3?: number
  valueKobo?: number
  isFragile: boolean
  requiresRefrigeration: boolean
  requiresTailgate: boolean
  specialInstructions?: string
  photoUrls?: string[]
}

export interface CreateDeliveryDto {
  deliveryType: DeliveryType
  vehicleType: VehicleType
  pickup: LocationPoint
  destination: LocationPoint
  cargo: CargoDetails
  isScheduled: boolean
  scheduledPickupAt?: string
}

export interface DeliveryQuote {
  deliveryId: string
  floorPriceKobo: number
  suggestedPriceKobo: number
  breakdowns: PriceBreakdown
  distanceMeters: number
  estimatedDurationSecs: number
  surgeFactor: number
  expiresAt: string
}

export interface PriceBreakdown {
  baseFareKobo: number
  distanceFareKobo: number
  weightFareKobo: number
  volumeFareKobo: number
  dwellTimeKobo: number
  surgeKobo: number
  totalKobo: number
}

export interface DeliveryWithDetails {
  id: string
  referenceCode: string
  deliveryType: DeliveryType
  status: DeliveryStatus
  pickup: LocationPoint
  destination: LocationPoint
  cargo: CargoDetails
  floorPriceKobo: number
  agreedPriceKobo?: number
  distanceMeters?: number
  estimatedDurationSecs?: number
  isScheduled: boolean
  scheduledPickupAt?: string
  driver?: {
    id: string
    firstName: string
    lastName: string
    avatarUrl?: string
    phone: string
    rating: number
    vehicleType: VehicleType
    vehicle?: { make: string; model: string; plateNumber: string; color: string }
    currentLatitude?: number
    currentLongitude?: number
  }
  proofOfDeliveryUrls?: string[]
  createdAt: string
  updatedAt: string
}
