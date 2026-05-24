'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, Plus, Clock, TrendingUp, Star, ChevronRight, Truck, MapPin, Bike } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { formatNaira, formatDistance, DELIVERY_STATUS_COLORS, DELIVERY_STATUS_LABEL, timeAgo } from '@/lib/utils'

interface Delivery {
  id: string
  referenceCode: string
  deliveryType: string
  status: string
  pickupAddress: string
  destinationAddress: string
  agreedPriceKobo: number | null
  floorPriceKobo: number
  distanceMeters: number | null
  createdAt: string
}

interface WalletBalance { balanceKobo: number }

export default function CustomerDashboard() {
  const { user } = useAuthStore()
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [wallet, setWallet] = useState<WalletBalance | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/deliveries/my?limit=5').then(r => setDeliveries(r.data.data?.data || [])),
      api.get('/wallets/balance').then(r => setWallet(r.data.data)),
    ]).finally(() => setLoading(false))
  }, [])

  const activeDelivery = deliveries.find(d =>
    ['NEGOTIATING', 'CONFIRMED', 'DRIVER_ASSIGNED', 'PICKUP_IN_PROGRESS', 'PICKED_UP', 'IN_TRANSIT', 'APPROACHING_DEST'].includes(d.status)
  )

  const completedCount  = deliveries.filter(d => d.status === 'DELIVERED').length
  const totalSpentKobo  = deliveries.filter(d => d.agreedPriceKobo).reduce((s, d) => s + (d.agreedPriceKobo || 0), 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Good {getTimeGreeting()}, {user?.firstName} 👋
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">What are you moving today?</p>
        </div>
        <Link href="/customer/book" className="btn-primary hidden sm:flex">
          <Plus className="w-4 h-4" /> Book Delivery
        </Link>
      </div>

      {/* Active delivery banner */}
      {activeDelivery && (
        <Link href={`/track/${activeDelivery.id}`} className="block">
          <div className="card p-4 border-l-4 border-primary-600 bg-primary-50 hover:shadow-elevated transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-primary-600 animate-pulse-soft" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-primary-800">Active Delivery</p>
                  <p className="text-xs text-primary-600">{activeDelivery.referenceCode} · {DELIVERY_STATUS_LABEL[activeDelivery.status]}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-primary-600">
                <span className="text-sm font-medium">Track Live</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </Link>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Wallet Balance</p>
          <p className="text-xl font-bold text-slate-900">{wallet ? formatNaira(wallet.balanceKobo) : '—'}</p>
          <Link href="/customer/wallet" className="text-xs text-primary-600 hover:underline mt-1 inline-block">Top up →</Link>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total Orders</p>
          <p className="text-xl font-bold text-slate-900">{deliveries.length}</p>
          <p className="text-xs text-slate-400 mt-1">{completedCount} delivered</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total Spent</p>
          <p className="text-xl font-bold text-slate-900">{formatNaira(totalSpentKobo)}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-400 uppercase tracking-wide">Rating Given</p>
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
            <p className="text-xl font-bold text-slate-900">5.0</p>
          </div>
        </div>
      </div>

      {/* Quick book */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Quick Book</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Bike', icon: Bike, color: 'bg-orange-50 text-orange-600', type: 'BIKE_DELIVERY' },
            { label: 'Van', icon: Truck, color: 'bg-blue-50 text-blue-600', type: 'VAN_DELIVERY' },
            { label: 'Truck', icon: Truck, color: 'bg-indigo-50 text-indigo-600', type: 'TRUCK_LOGISTICS' },
          ].map(item => (
            <Link
              key={item.type}
              href={`/customer/book?type=${item.type}`}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-surface-200 hover:border-primary-200 hover:bg-primary-50 transition-colors"
            >
              <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center`}>
                <item.icon className="w-6 h-6" />
              </div>
              <span className="text-sm font-medium text-slate-700">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent orders */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Orders</h2>
          <Link href="/customer/orders" className="text-sm text-primary-600 hover:underline">View all</Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-surface-100 rounded-lg animate-pulse" />)}
          </div>
        ) : deliveries.length === 0 ? (
          <div className="text-center py-10">
            <Package className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No deliveries yet</p>
            <Link href="/customer/book" className="btn-primary mt-3 text-sm">Book your first delivery</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {deliveries.slice(0, 5).map(d => (
              <Link key={d.id} href={`/customer/orders/${d.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-surface-50 transition-colors group">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-surface-100 flex items-center justify-center flex-shrink-0">
                    <Package className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{d.referenceCode}</p>
                    <p className="text-xs text-slate-400 truncate">{d.pickupAddress} → {d.destinationAddress}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0 ml-2">
                  <span className={`badge text-xs ${DELIVERY_STATUS_COLORS[d.status]}`}>
                    {DELIVERY_STATUS_LABEL[d.status]}
                  </span>
                  <span className="text-xs text-slate-400">{timeAgo(d.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function getTimeGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
