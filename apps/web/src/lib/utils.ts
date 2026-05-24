import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format kobo amount to Nigerian Naira string */
export function formatNaira(kobo: number): string {
  return `₦${(kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** Format distance in meters to readable string */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters}m`
  return `${(meters / 1000).toFixed(1)}km`
}

/** Format seconds to readable duration */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}min`
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

/** Relative time (e.g. "2 min ago") */
export function timeAgo(date: string | Date): string {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

export const DELIVERY_STATUS_COLORS: Record<string, string> = {
  DRAFT:              'bg-slate-100 text-slate-600',
  PENDING_PRICE:      'bg-yellow-100 text-yellow-700',
  NEGOTIATING:        'bg-blue-100 text-blue-700',
  CONFIRMED:          'bg-indigo-100 text-indigo-700',
  DRIVER_ASSIGNED:    'bg-cyan-100 text-cyan-700',
  PICKUP_IN_PROGRESS: 'bg-orange-100 text-orange-700',
  PICKED_UP:          'bg-orange-100 text-orange-700',
  IN_TRANSIT:         'bg-purple-100 text-purple-700',
  APPROACHING_DEST:   'bg-purple-100 text-purple-700',
  DELIVERED:          'bg-green-100 text-green-700',
  DELIVERY_FAILED:    'bg-red-100 text-red-700',
  DISPUTED:           'bg-red-100 text-red-700',
  CANCELLED:          'bg-slate-100 text-slate-500',
  REFUNDED:           'bg-slate-100 text-slate-500',
}

export const DELIVERY_STATUS_LABEL: Record<string, string> = {
  DRAFT:              'Draft',
  PENDING_PRICE:      'Getting Quotes',
  NEGOTIATING:        'Negotiating',
  CONFIRMED:          'Confirmed',
  DRIVER_ASSIGNED:    'Driver Assigned',
  PICKUP_IN_PROGRESS: 'On the Way',
  PICKED_UP:          'Picked Up',
  IN_TRANSIT:         'In Transit',
  APPROACHING_DEST:   'Almost There',
  DELIVERED:          'Delivered',
  DELIVERY_FAILED:    'Failed',
  DISPUTED:           'Disputed',
  CANCELLED:          'Cancelled',
  REFUNDED:           'Refunded',
}
