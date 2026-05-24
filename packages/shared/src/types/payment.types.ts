export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED'
  | 'IN_ESCROW'
  | 'RELEASED_FROM_ESCROW'
  | 'DISPUTED'

export type PaymentMethod =
  | 'WALLET'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'USSD'
  | 'PAYSTACK'
  | 'FLUTTERWAVE'

export type TransactionType =
  | 'BOOKING_PAYMENT'
  | 'ESCROW_HOLD'
  | 'ESCROW_RELEASE'
  | 'DRIVER_EARNING'
  | 'COMMISSION_DEDUCTION'
  | 'WITHDRAWAL'
  | 'DEPOSIT'
  | 'REFUND'
  | 'REFERRAL_BONUS'
  | 'PENALTY'
  | 'ADJUSTMENT'

export interface WalletBalance {
  balanceKobo: number
  ledgerBalanceKobo: number
  currency: string
}

export interface Transaction {
  id: string
  type: TransactionType
  amountKobo: number
  balanceAfterKobo: number
  reference: string
  description: string
  createdAt: string
}

export interface InitiatePaymentDto {
  deliveryId: string
  method: PaymentMethod
  callbackUrl?: string
}

export interface PaymentInitResponse {
  paymentId: string
  authorizationUrl?: string  // for card payments
  reference: string
  method: PaymentMethod
  amountKobo: number
}

export interface WithdrawalDto {
  amountKobo: number
  bankCode: string
  accountNumber: string
  accountName: string
}
