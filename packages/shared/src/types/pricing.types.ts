import type { VehicleType } from './user.types'

export interface PriceConfigPublic {
  vehicleType: VehicleType
  baseFareKobo: number
  perKmKobo: number
  perKgKobo: number
  minimumFareKobo: number
}

export interface PriceCalculationInput {
  vehicleType: VehicleType
  distanceMeters: number
  weightKg: number
  volumeM3?: number
  durationSecs?: number
  pickupLatitude: number
  pickupLongitude: number
  isScheduled: boolean
  scheduledAt?: Date
}

export interface PriceCalculationResult {
  floorPriceKobo: number
  suggestedPriceKobo: number
  baseFareKobo: number
  distanceFareKobo: number
  weightFareKobo: number
  volumeFareKobo: number
  surgeMultiplier: number
  surgeKobo: number
  totalKobo: number
  breakdown: string
}

export interface SurgeZonePublic {
  id: string
  name: string
  multiplier: number
  reason?: string
  endAt?: string
}
