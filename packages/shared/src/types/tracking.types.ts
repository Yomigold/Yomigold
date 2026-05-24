export interface GpsPoint {
  latitude: number
  longitude: number
  accuracy?: number
  speed?: number
  bearing?: number
  altitude?: number
  recordedAt: string
}

export interface DriverLocation {
  driverProfileId: string
  latitude: number
  longitude: number
  bearing?: number
  speed?: number
  updatedAt: string
}

export interface LiveTrackingState {
  deliveryId: string
  status: string
  driverLocation?: DriverLocation
  estimatedArrivalSecs?: number
  routePolyline?: string
  lastUpdated: string
}

export interface LocationUpdatePayload {
  latitude: number
  longitude: number
  accuracy: number
  speed?: number
  bearing?: number
  altitude?: number
  deviceTimestamp: number // Unix ms — compared to server time for spoof detection
}

export interface GpsSpoofIndicators {
  jumpDistanceMeters: number    // teleport detection
  impossibleSpeedKmh: number    // > 200 km/h for bikes = suspicious
  serverClientTimeDiffMs: number // large diff = possible mock GPS
  mockLocationDetected: boolean  // Android "Allow mock locations"
}
