// Platform constants — single source of truth

export const PLATFORM = {
  NAME: 'Surf Logistics',
  TAGLINE: 'Move Anything. Anywhere.',
  SUPPORT_EMAIL: 'support@surflogistics.ng',
  SUPPORT_PHONE: '+234-800-SURF-LOG',
  CURRENCY: 'NGN',
  CURRENCY_SYMBOL: '₦',
  KOBO_MULTIPLIER: 100, // 1 Naira = 100 Kobo
} as const

export const JWT = {
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL: '30d',
  OTP_TTL_MINUTES: 10,
  MAX_OTP_ATTEMPTS: 3,
} as const

export const PRICING = {
  SURGE_THRESHOLD_MULTIPLIER: 2.5, // max surge
  NEGOTIATION_ABOVE_FLOOR_MAX_MULTIPLIER: 3.0, // can't negotiate more than 3x floor
  NEGOTIATION_TTL_MINUTES: 10,
  ESCROW_RELEASE_DELAY_HOURS: 2, // after delivery confirmed
  PLATFORM_COMMISSION_DEFAULT_PCT: 15,
} as const

export const GPS = {
  UPDATE_INTERVAL_MS: 5000,           // driver sends location every 5s
  MAX_SPEED_BIKE_KMH: 80,
  MAX_SPEED_VAN_KMH: 120,
  MAX_SPEED_TRUCK_KMH: 100,
  TELEPORT_THRESHOLD_METERS: 500,     // impossible in <5s = spoof flag
  SERVER_CLIENT_TIME_TOLERANCE_MS: 30000, // 30s tolerance
  SPOOF_SCORE_THRESHOLD: 70,          // flag for review above this score
} as const

export const FRAUD = {
  SCORE_THRESHOLD_SUSPEND: 80,
  SCORE_THRESHOLD_REVIEW: 50,
  MAX_FAILED_PAYMENTS_PER_DAY: 5,
  MAX_CANCELLATIONS_PER_WEEK: 10,
} as const

export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const

export const NIGERIAN_STATES = [
  'Lagos', 'Abuja', 'Kano', 'Rivers', 'Oyo', 'Delta',
  'Anambra', 'Edo', 'Imo', 'Ogun', 'Enugu', 'Kaduna',
  'Plateau', 'Borno', 'Abia', 'Akwa Ibom', 'Cross River',
  'Bayelsa', 'Sokoto', 'Katsina', 'Zamfara', 'Kebbi',
  'Niger', 'Kwara', 'Osun', 'Ekiti', 'Ondo', 'Kogi',
  'Benue', 'Nasarawa', 'Taraba', 'Adamawa', 'Gombe',
  'Bauchi', 'Jigawa', 'Yobe', 'Ebonyi',
] as const

export const VEHICLE_TYPE_LABELS: Record<string, string> = {
  BICYCLE: 'Bicycle',
  MOTORCYCLE: 'Motorcycle (Okada)',
  TRICYCLE: 'Tricycle (Keke)',
  VAN: 'Van',
  PICKUP_TRUCK: 'Pickup Truck',
  SMALL_TRUCK: 'Small Truck (1-2 tons)',
  MEDIUM_TRUCK: 'Medium Truck (3-5 tons)',
  LARGE_TRUCK: 'Large Truck (6-10 tons)',
  ARTICULATED: 'Articulated Truck (18-Wheeler)',
}

export const DELIVERY_TYPE_LABELS: Record<string, string> = {
  BIKE_DELIVERY: 'Bike Delivery',
  VAN_DELIVERY: 'Van Delivery',
  TRUCK_LOGISTICS: 'Truck Logistics',
  SAME_DAY: 'Same-Day Delivery',
  SCHEDULED: 'Scheduled Delivery',
  INTERSTATE: 'Interstate Freight',
  BULK_MOVEMENT: 'Bulk Movement',
  FURNITURE: 'Furniture Delivery',
  WHOLESALE: 'Wholesale Distribution',
}
