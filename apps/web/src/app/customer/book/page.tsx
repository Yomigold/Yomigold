'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  MapPin, Package, Truck, ChevronRight, ChevronLeft,
  Scale, Info, Loader2, Calendar, AlertCircle
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira } from '@/lib/utils'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

const VEHICLE_OPTIONS = [
  { value: 'MOTORCYCLE', label: 'Motorcycle', sublabel: 'Up to 10kg · Documents, food', emoji: '🏍️' },
  { value: 'VAN',        label: 'Van',        sublabel: 'Up to 1 ton · Furniture, appliances', emoji: '🚐' },
  { value: 'SMALL_TRUCK',label: 'Small Truck', sublabel: '1–2 tons · Bulk goods', emoji: '🚛' },
  { value: 'MEDIUM_TRUCK',label: 'Medium Truck',sublabel: '3–5 tons · Wholesale', emoji: '🚚' },
  { value: 'LARGE_TRUCK', label: 'Large Truck', sublabel: '6–10 tons · Heavy freight', emoji: '🚛' },
  { value: 'ARTICULATED', label: 'Articulated', sublabel: '18-Wheeler · Interstate', emoji: '🚜' },
]

const DELIVERY_TYPES = [
  'BIKE_DELIVERY','VAN_DELIVERY','TRUCK_LOGISTICS','SAME_DAY',
  'SCHEDULED','INTERSTATE','BULK_MOVEMENT','FURNITURE','WHOLESALE'
]

const schema = z.object({
  vehicleType:      z.string().min(1, 'Select a vehicle'),
  deliveryType:     z.string().min(1, 'Select delivery type'),
  pickupAddress:    z.string().min(5, 'Enter pickup address'),
  pickupLandmark:   z.string().optional(),
  pickupLat:        z.number(),
  pickupLng:        z.number(),
  pickupContact:    z.string().min(2),
  pickupPhone:      z.string().min(11),
  destAddress:      z.string().min(5),
  destLandmark:     z.string().optional(),
  destLat:          z.number(),
  destLng:          z.number(),
  destContact:      z.string().min(2),
  destPhone:        z.string().min(11),
  cargoDesc:        z.string().min(5),
  cargoWeightKg:    z.number().positive(),
  cargoVolumeM3:    z.number().optional(),
  isFragile:        z.boolean().default(false),
  requiresRefrig:   z.boolean().default(false),
  isScheduled:      z.boolean().default(false),
  scheduledAt:      z.string().optional(),
})
type FormData = z.infer<typeof schema>

type Step = 'vehicle' | 'route' | 'cargo' | 'review'
const STEPS: Step[] = ['vehicle', 'route', 'cargo', 'review']

export default function BookDeliveryPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<Step>('vehicle')
  const [submitting, setSubmitting] = useState(false)
  const [priceEstimate, setPriceEstimate] = useState<{floorPriceKobo:number,suggestedPriceKobo:number} | null>(null)

  const { register, handleSubmit, watch, setValue, getValues, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { isFragile: false, requiresRefrig: false, isScheduled: false },
  })

  const selectedVehicle = watch('vehicleType')
  const stepIndex = STEPS.indexOf(currentStep)

  const next = () => setCurrentStep(STEPS[stepIndex + 1])
  const back = () => setCurrentStep(STEPS[stepIndex - 1])

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      const payload = {
        deliveryType: data.deliveryType,
        vehicleType:  data.vehicleType,
        pickup: {
          address: data.pickupAddress,
          landmark: data.pickupLandmark,
          latitude: data.pickupLat || 6.5244,    // Lagos default
          longitude: data.pickupLng || 3.3792,
          contactName: data.pickupContact,
          contactPhone: data.pickupPhone,
        },
        destination: {
          address: data.destAddress,
          landmark: data.destLandmark,
          latitude: data.destLat || 6.4281,
          longitude: data.destLng || 3.4219,
          contactName: data.destContact,
          contactPhone: data.destPhone,
        },
        cargo: {
          description: data.cargoDesc,
          weightKg: data.cargoWeightKg,
          volumeM3: data.cargoVolumeM3,
          isFragile: data.isFragile,
          requiresRefrigeration: data.requiresRefrig,
          requiresTailgate: false,
        },
        isScheduled: data.isScheduled,
        scheduledPickupAt: data.scheduledAt,
      }
      const res = await api.post('/deliveries', payload)
      const deliveryId = res.data.data.delivery.id
      toast.success('Delivery created! Finding drivers…')
      router.push(`/customer/negotiate/${deliveryId}`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create delivery')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">New Delivery</h1>
        <p className="text-slate-500 text-sm mt-0.5">Fill in the details below to get instant pricing</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors',
              i < stepIndex ? 'bg-green-500 text-white' :
              i === stepIndex ? 'bg-primary-600 text-white' :
              'bg-surface-200 text-slate-400'
            )}>
              {i < stepIndex ? '✓' : i + 1}
            </div>
            <span className={cn('text-xs font-medium capitalize hidden sm:block',
              i === stepIndex ? 'text-primary-600' : 'text-slate-400'
            )}>
              {s === 'vehicle' ? 'Vehicle' : s === 'route' ? 'Route' : s === 'cargo' ? 'Cargo' : 'Review'}
            </span>
            {i < STEPS.length - 1 && <div className={cn('flex-1 h-0.5', i < stepIndex ? 'bg-green-400' : 'bg-surface-200')} />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Step 1: Vehicle */}
        {currentStep === 'vehicle' && (
          <div className="card p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Choose Vehicle Type</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {VEHICLE_OPTIONS.map(v => (
                <button
                  key={v.value}
                  type="button"
                  onClick={() => setValue('vehicleType', v.value)}
                  className={cn(
                    'flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all',
                    selectedVehicle === v.value
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-surface-200 hover:border-slate-300 bg-white'
                  )}
                >
                  <span className="text-2xl">{v.emoji}</span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{v.label}</p>
                    <p className="text-xs text-slate-400">{v.sublabel}</p>
                  </div>
                </button>
              ))}
            </div>
            {errors.vehicleType && <p className="text-red-500 text-xs">{errors.vehicleType.message}</p>}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Delivery Type</label>
              <select {...register('deliveryType')} className="input">
                <option value="">Select type…</option>
                {DELIVERY_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g,' ')}</option>)}
              </select>
            </div>

            <button type="button" onClick={next} disabled={!selectedVehicle} className="btn-primary w-full py-3">
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Step 2: Route */}
        {currentStep === 'route' && (
          <div className="card p-6 space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Pickup & Destination</h2>

            <div className="space-y-3 p-4 bg-green-50 rounded-xl border border-green-200">
              <div className="flex items-center gap-2 text-green-700 text-sm font-medium">
                <MapPin className="w-4 h-4" /> Pickup Location
              </div>
              <input {...register('pickupAddress')} placeholder="Pickup address" className="input" />
              <input {...register('pickupLandmark')} placeholder="Landmark (optional)" className="input" />
              <div className="grid grid-cols-2 gap-2">
                <input {...register('pickupContact')} placeholder="Contact name" className="input" />
                <input {...register('pickupPhone')} type="tel" placeholder="Phone number" className="input" />
              </div>
              {/* Hidden lat/lng — in production, populated by Google Places autocomplete */}
              <input type="hidden" {...register('pickupLat', { valueAsNumber: true })} />
              <input type="hidden" {...register('pickupLng', { valueAsNumber: true })} />
            </div>

            <div className="space-y-3 p-4 bg-red-50 rounded-xl border border-red-200">
              <div className="flex items-center gap-2 text-red-700 text-sm font-medium">
                <MapPin className="w-4 h-4" /> Destination
              </div>
              <input {...register('destAddress')} placeholder="Destination address" className="input" />
              <input {...register('destLandmark')} placeholder="Landmark (optional)" className="input" />
              <div className="grid grid-cols-2 gap-2">
                <input {...register('destContact')} placeholder="Contact name" className="input" />
                <input {...register('destPhone')} type="tel" placeholder="Phone number" className="input" />
              </div>
              <input type="hidden" {...register('destLat', { valueAsNumber: true })} />
              <input type="hidden" {...register('destLng', { valueAsNumber: true })} />
            </div>

            <div className="flex items-center gap-2">
              <input type="checkbox" id="scheduled" {...register('isScheduled')} className="w-4 h-4 rounded border-slate-300" />
              <label htmlFor="scheduled" className="text-sm text-slate-700">Schedule for later</label>
            </div>
            {watch('isScheduled') && (
              <input type="datetime-local" {...register('scheduledAt')} className="input" min={new Date().toISOString().slice(0,16)} />
            )}

            <div className="flex gap-3">
              <button type="button" onClick={back} className="btn-secondary flex-1 py-3">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button type="button" onClick={next} className="btn-primary flex-1 py-3">
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Cargo */}
        {currentStep === 'cargo' && (
          <div className="card p-6 space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Cargo Details</h2>
            <div className="p-3 bg-blue-50 rounded-lg flex gap-2 text-sm text-blue-700">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              Accurate cargo details ensure fair pricing and the right vehicle assignment.
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Cargo Description</label>
              <textarea {...register('cargoDesc')} rows={2} placeholder="e.g. 3-seater sofa, wrapped in plastic" className="input resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Weight (kg)</label>
                <div className="relative">
                  <Scale className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input {...register('cargoWeightKg', { valueAsNumber: true })} type="number" step="0.1" placeholder="e.g. 50" className="input pl-10" />
                </div>
                {errors.cargoWeightKg && <p className="text-red-500 text-xs mt-1">{errors.cargoWeightKg.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Volume m³ <span className="text-slate-400">(opt.)</span></label>
                <input {...register('cargoVolumeM3', { valueAsNumber: true })} type="number" step="0.01" placeholder="e.g. 0.5" className="input" />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {[
                { id:'isFragile', label:'Fragile cargo (handle with care)' },
                { id:'requiresRefrig', label:'Requires refrigeration / cold chain' },
              ].map(item => (
                <div key={item.id} className="flex items-center gap-2">
                  <input type="checkbox" id={item.id} {...register(item.id as keyof FormData)} className="w-4 h-4 rounded" />
                  <label htmlFor={item.id} className="text-sm text-slate-700">{item.label}</label>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={back} className="btn-secondary flex-1 py-3">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button type="button" onClick={next} className="btn-primary flex-1 py-3">
                Get Quote <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {currentStep === 'review' && (
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Review & Confirm</h2>

              <div className="space-y-3 text-sm">
                <Row label="Vehicle" value={VEHICLE_OPTIONS.find(v=>v.value===watch('vehicleType'))?.label || ''} />
                <Row label="Pickup" value={watch('pickupAddress')} />
                <Row label="Destination" value={watch('destAddress')} />
                <Row label="Cargo" value={`${watch('cargoDesc')} · ${watch('cargoWeightKg')}kg`} />
                {watch('isScheduled') && <Row label="Scheduled" value={watch('scheduledAt') || ''} />}
              </div>
            </div>

            <div className="card p-5 border-2 border-primary-200 bg-primary-50">
              <p className="text-sm text-primary-700 mb-2 font-medium">How pricing works</p>
              <p className="text-xs text-primary-600 leading-relaxed">
                Our algorithm will calculate a minimum floor price based on distance, weight, and vehicle.
                You'll then see live offers from nearby drivers — all above that floor. You choose the best deal.
              </p>
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={back} className="btn-secondary flex-1 py-3">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button type="submit" disabled={submitting} className="btn-accent flex-1 py-3">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Book & Get Quotes'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-slate-400 w-24 flex-shrink-0">{label}</span>
      <span className="text-slate-900 font-medium">{value}</span>
    </div>
  )
}
