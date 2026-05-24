'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, Search, Filter, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira, DELIVERY_STATUS_COLORS, DELIVERY_STATUS_LABEL, timeAgo } from '@/lib/utils'
import { cn } from '@/lib/utils'

const STATUS_FILTERS = [
  { label: 'All',       value: '' },
  { label: 'Active',    value: 'IN_TRANSIT' },
  { label: 'Delivered', value: 'DELIVERED' },
  { label: 'Cancelled', value: 'CANCELLED' },
]

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    api.get(`/deliveries/my${filter ? `?status=${filter}` : ''}`)
      .then(r => setOrders(r.data.data?.data || []))
      .finally(() => setLoading(false))
  }, [filter])

  const filtered = orders.filter(o =>
    !search ||
    o.referenceCode.toLowerCase().includes(search.toLowerCase()) ||
    o.pickupAddress.toLowerCase().includes(search.toLowerCase()) ||
    o.destinationAddress.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
        <p className="text-slate-500 text-sm mt-0.5">All your delivery history</p>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by reference, address…"
            className="input pl-10"
          />
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
              filter === f.value
                ? 'bg-primary-600 text-white'
                : 'bg-white text-slate-600 border border-surface-200 hover:border-primary-300'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Orders list */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => <div key={i} className="h-24 bg-surface-100 rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-16 text-center">
          <Package className="w-12 h-12 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No orders found</p>
          <p className="text-slate-400 text-sm mt-1">
            {search ? 'Try a different search' : 'Book your first delivery to get started'}
          </p>
          {!search && (
            <Link href="/customer/book" className="btn-primary mt-4">Book Delivery</Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => (
            <Link key={order.id} href={`/customer/orders/${order.id}`} className="card p-4 flex items-center gap-4 hover:shadow-elevated transition-shadow">
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                order.status === 'DELIVERED' ? 'bg-green-100' : 'bg-primary-100'
              )}>
                <Package className={cn('w-5 h-5', order.status === 'DELIVERED' ? 'text-green-600' : 'text-primary-600')} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold text-slate-900">{order.referenceCode}</p>
                  <span className={`badge text-xs ${DELIVERY_STATUS_COLORS[order.status]}`}>
                    {DELIVERY_STATUS_LABEL[order.status]}
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">{order.pickupAddress}</p>
                <p className="text-xs text-slate-500 truncate">→ {order.destinationAddress}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold text-slate-900">
                  {order.agreedPriceKobo ? formatNaira(order.agreedPriceKobo) : '—'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{timeAgo(order.createdAt)}</p>
                <ChevronRight className="w-4 h-4 text-slate-300 ml-auto mt-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
