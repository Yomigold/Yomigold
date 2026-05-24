'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  Phone, MessageSquare, Star, ChevronLeft, Package,
  MapPin, Clock, Navigation, CheckCircle2, Loader2
} from 'lucide-react'
import { api } from '@/lib/api'
import { getSocket, watchDelivery, unwatchDelivery } from '@/lib/socket'
import { formatNaira, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_COLORS } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface DeliveryWithDriver {
  id: string
  referenceCode: string
  status: string
  pickupAddress: string
  destinationAddress: string
  agreedPriceKobo: number
  distanceMeters: number
  estimatedDurationSecs: number
  driver?: {
    firstName: string
    lastName: string
    phone: string
    avatarUrl?: string
    rating: number
    vehicleType: string
    vehicle?: { make: string; model: string; plateNumber: string; color: string }
    currentLatitude?: number
    currentLongitude?: number
  }
  pickedUpAt?: string
  deliveredAt?: string
}

interface DriverLocation {
  latitude: number
  longitude: number
  bearing?: number
  speed?: number
}

const STATUS_STEPS = [
  { key: 'DRIVER_ASSIGNED',    label: 'Driver assigned' },
  { key: 'PICKUP_IN_PROGRESS', label: 'Driver en route to pickup' },
  { key: 'PICKED_UP',          label: 'Item picked up' },
  { key: 'IN_TRANSIT',         label: 'In transit' },
  { key: 'APPROACHING_DEST',   label: 'Almost there' },
  { key: 'DELIVERED',          label: 'Delivered' },
]

export default function TrackingPage() {
  const { id: deliveryId } = useParams<{ id: string }>()
  const [delivery, setDelivery] = useState<DeliveryWithDriver | null>(null)
  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null)
  const [loading, setLoading] = useState(true)
  const mapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api.get(`/deliveries/${deliveryId}`).then(r => setDelivery(r.data.data)).finally(() => setLoading(false))

    const socket = getSocket()
    watchDelivery(deliveryId)

    socket.on('tracking:location', (loc: DriverLocation) => {
      setDriverLocation(loc)
    })

    socket.on('delivery:status', (event: { status: string }) => {
      setDelivery(prev => prev ? { ...prev, status: event.status } : prev)
    })

    return () => {
      unwatchDelivery(deliveryId)
      socket.off('tracking:location')
      socket.off('delivery:status')
    }
  }, [deliveryId])

  const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === delivery?.status)

  if (loading) return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
    </div>
  )

  if (!delivery) return (
    <div className="min-h-screen bg-surface-50 flex items-center justify-center">
      <p className="text-slate-500">Delivery not found</p>
    </div>
  )

  const isDelivered = delivery.status === 'DELIVERED'

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-white/95 backdrop-blur border-b border-surface-200 px-4 py-3 flex items-center gap-3 z-10">
        <Link href="/customer" className="p-1.5 rounded-lg hover:bg-surface-100 transition-colors">
          <ChevronLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{delivery.referenceCode}</p>
          <span className={`badge text-xs ${DELIVERY_STATUS_COLORS[delivery.status]}`}>
            {DELIVERY_STATUS_LABEL[delivery.status]}
          </span>
        </div>
        {delivery.driver && (
          <a href={`tel:${delivery.driver.phone}`} className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors">
            <Phone className="w-4 h-4" />
          </a>
        )}
        <Link href={`/customer/chat/${deliveryId}`} className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors">
          <MessageSquare className="w-4 h-4" />
        </Link>
      </div>

      {/* Map placeholder */}
      <div ref={mapRef} className="flex-1 relative bg-slate-800 min-h-[45vh] flex items-center justify-center">
        <div className="text-center text-white/40">
          <Navigation className="w-12 h-12 mx-auto mb-3" />
          <p className="text-sm">Live map powered by Google Maps</p>
          {driverLocation && (
            <p className="text-xs mt-1 text-white/60">
              Driver at {driverLocation.latitude.toFixed(4)}, {driverLocation.longitude.toFixed(4)}
            </p>
          )}
        </div>

        {/* Live indicator */}
        {!isDelivered && (
          <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/60 rounded-full px-3 py-1.5">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-white text-xs font-medium">LIVE</span>
          </div>
        )}

        {delivery.estimatedDurationSecs && !isDelivered && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full px-4 py-2 shadow-elevated flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary-600" />
            <span className="text-sm font-semibold text-slate-900">
              ~{Math.round(delivery.estimatedDurationSecs / 60)} min remaining
            </span>
          </div>
        )}
      </div>

      {/* Bottom sheet */}
      <div className="bg-white rounded-t-3xl -mt-6 z-10 flex flex-col max-h-[55vh] overflow-y-auto">
        <div className="w-12 h-1 bg-surface-200 rounded-full mx-auto mt-3 mb-4" />

        {/* Driver card */}
        {delivery.driver && (
          <div className="px-5 pb-4 border-b border-surface-100">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center text-xl font-bold text-primary-700 flex-shrink-0">
                {delivery.driver.firstName[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900">{delivery.driver.firstName} {delivery.driver.lastName}</p>
                <div className="flex items-center gap-2 text-sm text-slate-400 mt-0.5">
                  <Star className="w-3.5 h-3.5 text-yellow-500 fill-yellow-500" />
                  <span>{delivery.driver.rating.toFixed(1)}</span>
                  {delivery.driver.vehicle && (
                    <>
                      <span>·</span>
                      <span>{delivery.driver.vehicle.color} {delivery.driver.vehicle.make} {delivery.driver.vehicle.model}</span>
                      <span>·</span>
                      <span className="font-mono">{delivery.driver.vehicle.plateNumber}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-900">{formatNaira(delivery.agreedPriceKobo)}</p>
                <p className="text-xs text-slate-400">Agreed price</p>
              </div>
            </div>
          </div>
        )}

        {/* Progress steps */}
        <div className="px-5 py-4">
          <p className="text-sm font-semibold text-slate-700 mb-4">Delivery Progress</p>
          <div className="space-y-0">
            {STATUS_STEPS.map((step, i) => {
              const done = i < currentStepIndex || delivery.status === 'DELIVERED'
              const active = i === currentStepIndex
              return (
                <div key={step.key} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0',
                      done ? 'bg-green-500' : active ? 'bg-primary-600' : 'bg-surface-200'
                    )}>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      ) : active ? (
                        <div className="w-3 h-3 bg-white rounded-full animate-pulse-soft" />
                      ) : (
                        <div className="w-2.5 h-2.5 bg-surface-300 rounded-full" />
                      )}
                    </div>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={cn('w-0.5 h-6 mt-1', done ? 'bg-green-400' : 'bg-surface-200')} />
                    )}
                  </div>
                  <div className="pb-5 pt-1">
                    <p className={cn('text-sm font-medium', active ? 'text-primary-700' : done ? 'text-green-700' : 'text-slate-400')}>
                      {step.label}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Route */}
        <div className="px-5 pb-6 space-y-2">
          <div className="flex items-start gap-3 text-sm">
            <MapPin className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-slate-600">{delivery.pickupAddress}</p>
          </div>
          <div className="flex items-start gap-3 text-sm">
            <MapPin className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-slate-600">{delivery.destinationAddress}</p>
          </div>
        </div>

        {/* Post-delivery actions */}
        {isDelivered && (
          <div className="px-5 pb-6">
            <div className="card p-4 bg-green-50 border-green-200 text-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <p className="font-semibold text-green-800">Delivery Confirmed!</p>
              <p className="text-xs text-green-600 mt-0.5">Payment released to driver</p>
            </div>
            <Link href={`/customer/rate/${deliveryId}`} className="btn-primary w-full">
              Rate Your Driver
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
