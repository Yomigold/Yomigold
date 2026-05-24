'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Clock, Star, CheckCircle2, MessageSquare, TrendingDown,
  RefreshCw, Loader2, ArrowRight, Shield, AlertCircle, Zap
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira, timeAgo } from '@/lib/utils'
import { getSocket, watchDelivery } from '@/lib/socket'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

interface Offer {
  id: string
  priceKobo: number
  message?: string
  driverProfileId: string
  fromUserName?: string
  driverRating?: number
  driverTrips?: number
  createdAt: string
  isActive: boolean
}

interface Negotiation {
  id: string
  status: string
  floorPriceKobo: number
  expiresAt: string
  offers: Offer[]
}

export default function NegotiationPage() {
  const { id: deliveryId } = useParams<{ id: string }>()
  const router = useRouter()
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null)
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState<string | null>(null)
  const [counterMode, setCounterMode] = useState<string | null>(null)
  const [counterPrice, setCounterPrice] = useState('')
  const [timeLeft, setTimeLeft] = useState<number>(0)

  const fetchNegotiation = useCallback(async () => {
    try {
      const { data } = await api.get(`/negotiation/${deliveryId}`)
      setNegotiation(data.data)
    } catch {
      toast.error('Failed to load negotiation')
    } finally {
      setLoading(false)
    }
  }, [deliveryId])

  // Countdown timer
  useEffect(() => {
    if (!negotiation?.expiresAt) return
    const interval = setInterval(() => {
      const remaining = Math.max(0, new Date(negotiation.expiresAt).getTime() - Date.now())
      setTimeLeft(Math.floor(remaining / 1000))
      if (remaining <= 0) clearInterval(interval)
    }, 1000)
    return () => clearInterval(interval)
  }, [negotiation?.expiresAt])

  // Real-time updates via Socket.io
  useEffect(() => {
    fetchNegotiation()
    const socket = getSocket()
    watchDelivery(deliveryId)

    socket.on('negotiation:new_offer', (event: { deliveryId: string }) => {
      if (event.deliveryId === deliveryId) {
        fetchNegotiation()
        toast.success('New offer received!', { icon: '🎯' })
      }
    })

    socket.on('negotiation:expired', () => {
      toast.error('Negotiation expired — no drivers accepted')
    })

    return () => {
      socket.off('negotiation:new_offer')
      socket.off('negotiation:expired')
    }
  }, [deliveryId, fetchNegotiation])

  const acceptOffer = async (offerId: string, priceKobo: number) => {
    setAccepting(offerId)
    try {
      await api.post(`/negotiation/accept/${offerId}`)
      toast.success(`Deal confirmed at ${formatNaira(priceKobo)}!`)
      router.push(`/customer/pay/${deliveryId}`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to accept offer')
    } finally {
      setAccepting(null)
    }
  }

  const submitCounter = async (offerId: string) => {
    const price = parseFloat(counterPrice) * 100
    if (!price || price < (negotiation?.floorPriceKobo || 0)) {
      return toast.error(`Minimum counter is ${formatNaira(negotiation?.floorPriceKobo || 0)}`)
    }
    try {
      await api.post('/negotiation/counter', { offerId, counterPriceKobo: price })
      toast.success('Counter offer sent!')
      setCounterMode(null)
      setCounterPrice('')
      fetchNegotiation()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to send counter')
    }
  }

  const activeOffers = negotiation?.offers.filter(o => o.isActive) || []
  const sortedOffers = [...activeOffers].sort((a, b) => a.priceKobo - b.priceKobo)
  const bestOffer = sortedOffers[0]

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  if (loading) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin mx-auto mb-4" />
        <p className="text-slate-500">Loading offers…</p>
      </div>
    )
  }

  if (!negotiation) return null

  const isExpired = negotiation.status === 'EXPIRED' || timeLeft === 0
  const isComplete = ['ACCEPTED_BY_CUSTOMER', 'ACCEPTED_BY_DRIVER'].includes(negotiation.status)

  return (
    <div className="max-w-lg mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Live Offers</h1>
        <p className="text-slate-500 text-sm mt-0.5">Drivers are bidding for your job. Pick the best deal.</p>
      </div>

      {/* Price info card */}
      <div className="card p-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Floor Price (minimum)</p>
          <p className="text-2xl font-bold text-slate-900">{formatNaira(negotiation.floorPriceKobo)}</p>
          <p className="text-xs text-slate-400 mt-0.5">All offers must be at or above this</p>
        </div>
        <div className="text-right">
          <div className={cn(
            'flex items-center gap-1.5 text-sm font-semibold',
            timeLeft < 60 ? 'text-red-500' : 'text-slate-600'
          )}>
            <Clock className="w-4 h-4" />
            {isExpired ? 'Expired' : formatTime(timeLeft)}
          </div>
          <button onClick={fetchNegotiation} className="btn-ghost mt-1 p-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Security badge */}
      <div className="flex items-center gap-2 text-xs text-slate-500 bg-green-50 rounded-lg px-3 py-2 border border-green-200">
        <Shield className="w-4 h-4 text-green-500 flex-shrink-0" />
        Your payment is held in escrow and only released after confirmed delivery.
      </div>

      {/* Offers */}
      {isExpired ? (
        <div className="card p-8 text-center">
          <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-lg font-semibold text-slate-700">No drivers accepted this job</p>
          <p className="text-slate-500 text-sm mt-1">Try increasing the budget or adjusting the route.</p>
          <button onClick={() => router.push('/customer/book')} className="btn-primary mt-5">
            Book Again
          </button>
        </div>
      ) : isComplete ? (
        <div className="card p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <p className="text-lg font-semibold text-slate-900">Deal Confirmed!</p>
          <p className="text-slate-500 text-sm mt-1">Redirecting to payment…</p>
        </div>
      ) : sortedOffers.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
            <Zap className="w-7 h-7 text-blue-500 animate-pulse-soft" />
          </div>
          <p className="text-lg font-semibold text-slate-800">Waiting for drivers…</p>
          <p className="text-slate-500 text-sm mt-1">Nearby drivers have been notified. Offers will appear here in real-time.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500 font-medium">{sortedOffers.length} offer{sortedOffers.length !== 1 ? 's' : ''} received</p>

          {sortedOffers.map((offer, i) => (
            <div key={offer.id} className={cn(
              'card p-4 transition-all',
              i === 0 && 'border-green-400 border-2 bg-green-50/30',
            )}>
              {i === 0 && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-green-700 mb-2">
                  <TrendingDown className="w-3.5 h-3.5" /> Lowest Offer
                </div>
              )}

              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-700 text-sm">
                    {offer.fromUserName?.[0] || 'D'}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{offer.fromUserName || 'Driver'}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="flex items-center gap-0.5">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        {offer.driverRating?.toFixed(1) || '5.0'}
                      </span>
                      <span>·</span>
                      <span>{offer.driverTrips || 0} trips</span>
                      <span>·</span>
                      <span>{timeAgo(offer.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-900">{formatNaira(offer.priceKobo)}</p>
                  <p className="text-xs text-slate-400">
                    {offer.priceKobo > negotiation.floorPriceKobo
                      ? `+${formatNaira(offer.priceKobo - negotiation.floorPriceKobo)} above floor`
                      : 'At floor price'}
                  </p>
                </div>
              </div>

              {offer.message && (
                <div className="flex items-start gap-2 p-2.5 bg-white rounded-lg border border-surface-200 text-xs text-slate-600 mb-3">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                  {offer.message}
                </div>
              )}

              {counterMode === offer.id ? (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">₦</span>
                    <input
                      type="number"
                      value={counterPrice}
                      onChange={e => setCounterPrice(e.target.value)}
                      placeholder={(negotiation.floorPriceKobo / 100).toFixed(0)}
                      className="input pl-7 text-sm"
                    />
                  </div>
                  <button onClick={() => submitCounter(offer.id)} className="btn-accent text-sm px-4">Send</button>
                  <button onClick={() => setCounterMode(null)} className="btn-secondary text-sm px-3">Cancel</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => acceptOffer(offer.id, offer.priceKobo)}
                    disabled={!!accepting}
                    className="btn-primary flex-1 text-sm py-2.5"
                  >
                    {accepting === offer.id ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                      <><CheckCircle2 className="w-4 h-4" /> Accept</>
                    )}
                  </button>
                  <button
                    onClick={() => { setCounterMode(offer.id); setCounterPrice((offer.priceKobo / 100 * 0.95).toFixed(0)) }}
                    className="btn-secondary text-sm px-4"
                  >
                    Counter
                  </button>
                </div>
              )}
            </div>
          ))}

          {bestOffer && (
            <button
              onClick={() => acceptOffer(bestOffer.id, bestOffer.priceKobo)}
              disabled={!!accepting}
              className="btn-accent w-full py-3 mt-2"
            >
              Accept Best Offer ({formatNaira(bestOffer.priceKobo)}) <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
