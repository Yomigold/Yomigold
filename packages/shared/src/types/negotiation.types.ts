export type NegotiationStatus =
  | 'OPEN'
  | 'COUNTERED_BY_DRIVER'
  | 'COUNTERED_BY_CUSTOMER'
  | 'ACCEPTED_BY_CUSTOMER'
  | 'ACCEPTED_BY_DRIVER'
  | 'EXPIRED'
  | 'CANCELLED'

export type OfferDirection =
  | 'CUSTOMER_TO_DRIVERS'
  | 'DRIVER_COUNTER'
  | 'CUSTOMER_COUNTER'
  | 'FINAL_ACCEPTANCE'

export interface NegotiationOffer {
  id: string
  direction: OfferDirection
  fromUserId: string
  fromUserName: string
  fromUserAvatar?: string
  driverProfileId?: string
  priceKobo: number
  message?: string
  isActive: boolean
  createdAt: string
  expiresAt?: string
}

export interface NegotiationState {
  id: string
  deliveryId: string
  status: NegotiationStatus
  floorPriceKobo: number
  offers: NegotiationOffer[]
  expiresAt: string
  createdAt: string
  updatedAt: string
}

export interface SubmitOfferDto {
  deliveryId: string
  priceKobo: number
  message?: string
}

export interface RespondToOfferDto {
  offerId: string
  action: 'ACCEPT' | 'COUNTER'
  counterPriceKobo?: number
  message?: string
}

// Real-time events emitted via Socket.io
export interface NegotiationEvent {
  type:
    | 'NEW_OFFER'
    | 'OFFER_ACCEPTED'
    | 'OFFER_COUNTERED'
    | 'NEGOTIATION_EXPIRED'
    | 'DRIVER_JOINED'
    | 'DRIVER_LEFT'
  deliveryId: string
  negotiationId: string
  offer?: NegotiationOffer
  timestamp: string
}
