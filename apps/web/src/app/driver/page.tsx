'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import {
  Truck, ToggleLeft, ToggleRight, Star, Package, Wallet,
  MapPin, Clock, ChevronRight, AlertTriangle, Loader2, Navigation, DollarSign
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { formatNaira, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_COLORS, timeAgo } from '@/lib/utils'
import { getSocket, registerDriver } from '@/lib/socket'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

interface DriverProfile {
  id: string
  vehicleType: string
  kycStatus: string
  isOnline: boolean
  isAvailable: boolean
  rating: number
  totalTrips: number
  completionRate: number
  acceptanceRate: number
  totalEarningsKobo: number
}

interface ActiveJob {
  id: string
  referenceCode: string
  status: string
  pickupAddress: string
  destinationAddress: string
  agreedPriceKobo: number
  distanceMeters: number
}

interface PendingOffer {
  negotiationId: string
  deliveryId: string
  floorPriceKobo: number
  pickupAddress: string
  destinationAddress: string
  distanceMeters: number
  cargoDescription: string
  cargoWeightKg: number
  expiresAt: string
}

export default function DriverDashboard() {
  const { user } = useAuthStore()
  const [profile, setProfile]       = useState<DriverProfile | null>(null)
  const [activeJob, setActiveJob]   = useState<ActiveJob | null>(null)
  const [wallet, setWallet]         = useState<{ balanceKobo: number } | null>(null)
  const [toggling, setToggling]     = useState(false)
  const [loading, setLoading]       = useState(true)
  const [pendingOffers, setPendingOffers] = useState<PendingOffer[]>([])
  const [myOffer, setMyOffer]       = useState<{ deliveryId: string; priceKobo: number } | null>(null)

  const fetchData = useCallback(async () => {
    try {
      const [profileRes, tripsRes, walletRes] = await Promise.all([
        api.get('/drivers/profile'),
        api.get('/drivers/trips?limit=5'),
        api.get('/wallets/balance'),
      ])
      setProfile(profileRes.data.data)
      setWallet(walletRes.data.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Register driver with Socket.io for real-time job broadcasts
  useEffect(() => {
    if (!profile?.id) return
    const socket = getSocket()
    registerDriver(profile.id)

    socket.on('negotiation:new_job', (job: PendingOffer) => {
      setPendingOffers(prev => [job, ...prev.filter(p => p.deliveryId !== job.deliveryId)])
      toast('New job available! 🎯', { icon: '📦' })
    })

    socket.on('negotiation:not_selected', ({ deliveryId }: { deliveryId: string }) => {
      setPendingOffers(prev => prev.filter(p => p.deliveryId !== deliveryId))
      if (myOffer?.deliveryId === deliveryId) {
        toast.error('Another driver was selected')
        setMyOffer(null)
      }
    })

    socket.on('negotiation:accepted', (event: { deliveryId: string }) => {
      if (myOffer?.deliveryId === event.deliveryId) {
        toast.success('Your offer was accepted! 🎉')
        fetchData()
      }
    })

    return () => {
      socket.off('negotiation:new_job')
      socket.off('negotiation:not_selected')
      socket.off('negotiation:accepted')
    }
  }, [profile?.id, myOffer, fetchData])

  const toggleAvailability = async () => {
    if (!profile) return
    setToggling(true)
    try {
      await api.patch('/drivers/availability', { isOnline: !profile.isOnline })
      setProfile(prev => prev ? { ...prev, isOnline: !prev.isOnline, isAvailable: !prev.isOnline } : prev)
      toast.success(!profile.isOnline ? 'You are now online' : 'You are now offline')
    } catch {
      toast.error('Failed to update status')
    } finally {
      setToggling(false)
    }
  }

  const submitOffer = async (deliveryId: string, priceKobo: number) => {
    try {
      await api.post('/negotiation/offer', { deliveryId, priceKobo })
      setMyOffer({ deliveryId, priceKobo })
      toast.success(`Offer of ${formatNaira(priceKobo)} submitted!`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit offer')
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
    </div>
  )

  const kycApproved = profile?.kycStatus === 'APPROVED'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Driver Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Good {getTimeGreeting()}, {user?.firstName}</p>
        </div>
        {/* Online toggle */}
        <button
          onClick={toggleAvailability}
          disabled={toggling || !kycApproved}
          className={cn(
            'flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all',
            profile?.isOnline
              ? 'bg-green-500 text-white hover:bg-green-600'
              : 'bg-surface-200 text-slate-600 hover:bg-surface-300'
          )}
        >
          {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> :
            profile?.isOnline ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
          {profile?.isOnline ? 'Online' : 'Offline'}
        </button>
      </div>

      {/* KYC alert */}
      {!kycApproved && (
        <div className="card p-4 border-l-4 border-yellow-500 bg-yellow-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-yellow-800">KYC Verification Required</p>
              <p className="text-xs text-yellow-700 mt-0.5">
                Complete your identity and vehicle verification to start accepting jobs.
              </p>
              <Link href="/driver/kyc" className="inline-flex items-center gap-1 text-yellow-700 text-xs font-medium mt-2 hover:underline">
                Complete KYC <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Wallet</p>
          <p className="text-xl font-bold text-slate-900">{wallet ? formatNaira(wallet.balanceKobo) : '₦0'}</p>
          <Link href="/driver/wallet" className="text-xs text-primary-600 mt-1 inline-block hover:underline">Withdraw →</Link>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total Trips</p>
          <p className="text-xl font-bold text-slate-900">{profile?.totalTrips || 0}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Rating</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <p className="text-xl font-bold text-slate-900">{profile?.rating.toFixed(1) || '—'}</p>
          </div>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Completion</p>
          <p className="text-xl font-bold text-slate-900">{profile?.completionRate.toFixed(0) || 100}%</p>
        </div>
      </div>

      {/* Total earnings */}
      {profile && profile.totalEarningsKobo > 0 && (
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
            <DollarSign className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Total Lifetime Earnings</p>
            <p className="text-2xl font-bold text-green-700">{formatNaira(profile.totalEarningsKobo)}</p>
          </div>
        </div>
      )}

      {/* Pending jobs (broadcast from server) */}
      {pendingOffers.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Available Jobs</h2>
          {pendingOffers.map(job => (
            <JobCard
              key={job.deliveryId}
              job={job}
              myOffer={myOffer?.deliveryId === job.deliveryId ? myOffer.priceKobo : null}
              onSubmitOffer={submitOffer}
              floorPriceKobo={job.floorPriceKobo}
            />
          ))}
        </div>
      )}

      {/* Active job */}
      {activeJob && (
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Active Job</h2>
          <Link href={`/driver/job/${activeJob.id}`} className="card p-4 flex items-center gap-4 hover:shadow-elevated transition-shadow block">
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
              <Truck className="w-5 h-5 text-primary-600 animate-pulse-soft" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900">{activeJob.referenceCode}</p>
              <p className="text-xs text-slate-400 truncate">{activeJob.pickupAddress} → {activeJob.destinationAddress}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <span className={`badge text-xs ${DELIVERY_STATUS_COLORS[activeJob.status]}`}>
                {DELIVERY_STATUS_LABEL[activeJob.status]}
              </span>
              <p className="text-sm font-bold text-slate-900 mt-1">{formatNaira(activeJob.agreedPriceKobo)}</p>
            </div>
          </Link>
        </div>
      )}
    </div>
  )
}

function JobCard({ job, myOffer, onSubmitOffer, floorPriceKobo }: {
  job: PendingOffer
  myOffer: number | null
  onSubmitOffer: (id: string, price: number) => void
  floorPriceKobo: number
}) {
  const [offer, setOffer] = useState(String(Math.ceil(floorPriceKobo / 100)))
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    const price = parseFloat(offer) * 100
    if (price < floorPriceKobo) return toast.error('Offer must be at or above floor price')
    setSubmitting(true)
    await onSubmitOffer(job.deliveryId, price)
    setSubmitting(false)
  }

  return (
    <div className="card p-4 border-l-4 border-accent-500">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="badge bg-accent-100 text-accent-700 text-xs">New Job</span>
            <span className="text-xs text-slate-400">{Math.round(job.distanceMeters / 1000)}km</span>
          </div>
          <p className="text-sm text-slate-600 truncate">{job.pickupAddress}</p>
          <p className="text-sm text-slate-600 truncate">→ {job.destinationAddress}</p>
          <p className="text-xs text-slate-400 mt-1">{job.cargoDescription} · {job.cargoWeightKg}kg</p>
        </div>
        <div className="text-right flex-shrink-0 ml-3">
          <p className="text-xs text-slate-400">Floor price</p>
          <p className="text-lg font-bold text-slate-900">{formatNaira(floorPriceKobo)}</p>
        </div>
      </div>

      {myOffer ? (
        <div className="p-3 bg-blue-50 rounded-lg text-center text-sm text-blue-700">
          Offer sent: {formatNaira(myOffer)} — waiting for customer response
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">₦</span>
            <input
              type="number"
              value={offer}
              onChange={e => setOffer(e.target.value)}
              className="input pl-7 text-sm"
            />
          </div>
          <button onClick={submit} disabled={submitting} className="btn-accent text-sm px-5">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Offer'}
          </button>
        </div>
      )}
    </div>
  )
}

function getTimeGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
