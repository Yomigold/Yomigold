export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  message?: string
  errors?: ApiError[]
  meta?: PaginationMeta
}

export interface ApiError {
  field?: string
  code: string
  message: string
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PaginationQuery {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  search?: string
}

// WebSocket event types
export interface WsEvent<T = unknown> {
  event: string
  data: T
  timestamp: string
}

export type WsRoom =
  | `delivery:${string}`
  | `driver:${string}`
  | `admin:monitoring`
  | `user:${string}`
