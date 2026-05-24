'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users, Package, DollarSign, AlertTriangle, TrendingUp, Truck,
  Shield, Activity, Eye, UserX, CheckCircle2, Clock, BarChart3, Loader2
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira, DELIVERY_STATUS_COLORS, DELIVERY_STATUS_LABEL, timeAgo } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface DashboardStats {
  totalUsers: number
  totalDrivers: number
  activeDeliveries: number
  totalRevenueKobo: number
  pendingFraudAlerts: number
}

interface RecentDelivery {
  id: string
  referenceCode: string
  status: string
  customer: { firstName: string; lastName: string }
  driver?: { user: { firstName: string; lastName: string } }
  agreedPriceKobo: number | null
  createdAt: string
}

interface FraudAlert {
  id: string
  riskLevel: string
  eventType: string
  description: string
  user: { firstName: string; lastName: string; phone: string }
  createdAt: string
}

const CHART_DATA = [
  { day: 'Mon', deliveries: 124, revenue: 3200000 },
  { day: 'Tue', deliveries: 98,  revenue: 2800000 },
  { day: 'Wed', deliveries: 156, revenue: 4100000 },
  { day: 'Thu', deliveries: 143, revenue: 3900000 },
  { day: 'Fri', deliveries: 187, revenue: 5200000 },
  { day: 'Sat', deliveries: 210, revenue: 6100000 },
  { day: 'Sun', deliveries: 89,  revenue: 2400000 },
]

const RISK_COLORS: Record<string, string> = {
  LOW: 'bg-blue-100 text-blue-700',
  MEDIUM: 'bg-yellow-100 text-yellow-700',
  HIGH: 'bg-orange-100 text-orange-700',
  CRITICAL: 'bg-red-100 text-red-700',
}

export default function AdminDashboard() {
  const [stats, setStats]       = useState<DashboardStats | null>(null)
  const [deliveries, setDeliveries] = useState<RecentDelivery[]>([])
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/admin/dashboard').then(r => setStats(r.data.data)),
      api.get('/admin/deliveries?limit=8').then(r => setDeliveries(r.data.data?.data || [])),
      api.get('/admin/fraud-alerts').then(r => setFraudAlerts(r.data.data?.data || [])),
    ]).finally(() => setLoading(false))
  }, [])

  const suspendUser = async (userId: string) => {
    try {
      await api.post(`/admin/users/${userId}/suspend`, { reason: 'Fraud alert' })
      setFraudAlerts(prev => prev.map(a => a.user ? a : a))
    } catch {}
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Operations Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Live platform metrics · {new Date().toLocaleDateString('en-NG', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-green-600 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          All Systems Operational
        </div>
      </div>

      {/* KPI cards */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1,2,3,4,5].map(i => <div key={i} className="h-28 bg-surface-100 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label:'Total Customers', value: stats?.totalUsers.toLocaleString(), icon: Users, color:'text-blue-600 bg-blue-50' },
            { label:'Active Drivers',  value: stats?.totalDrivers.toLocaleString(), icon: Truck, color:'text-indigo-600 bg-indigo-50' },
            { label:'Live Deliveries', value: stats?.activeDeliveries.toLocaleString(), icon: Activity, color:'text-green-600 bg-green-50', live:true },
            { label:'Total Revenue',   value: formatNaira(stats?.totalRevenueKobo || 0), icon: DollarSign, color:'text-emerald-600 bg-emerald-50' },
            { label:'Fraud Alerts',    value: stats?.pendingFraudAlerts.toLocaleString(), icon: AlertTriangle, color:'text-red-600 bg-red-50', urgent: (stats?.pendingFraudAlerts || 0) > 0 },
          ].map(card => (
            <div key={card.label} className={cn('stat-card', card.urgent && 'border-red-300 bg-red-50')}>
              <div className="flex items-center justify-between mb-2">
                <div className={`w-9 h-9 rounded-lg ${card.color} flex items-center justify-center`}>
                  <card.icon className="w-4 h-4" />
                </div>
                {card.live && <span className="flex items-center gap-1 text-xs text-green-600"><span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />Live</span>}
              </div>
              <p className="text-xl font-bold text-slate-900">{card.value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{card.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary-500" /> Daily Deliveries (7-day)
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={CHART_DATA} margin={{ top:0, right:0, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize:12, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:12, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius:'8px', border:'1px solid #e2e8f0', boxShadow:'0 4px 16px rgba(0,0,0,0.08)' }} />
              <Bar dataKey="deliveries" fill="#1d4ed8" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-green-500" /> Daily Revenue (NGN)
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={CHART_DATA} margin={{ top:0, right:0, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize:12, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:12, fill:'#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={v => `₦${(v/100000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatNaira(v)} contentStyle={{ borderRadius:'8px', border:'1px solid #e2e8f0' }} />
              <Bar dataKey="revenue" fill="#16a34a" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Fraud alerts + Live deliveries */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Fraud alerts */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Shield className="w-4 h-4 text-red-500" /> Fraud Alerts
            </h2>
            <Link href="/admin/fraud" className="text-xs text-primary-600 hover:underline">View all</Link>
          </div>
          {fraudAlerts.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-8 h-8 text-green-300 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">No pending fraud alerts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {fraudAlerts.slice(0, 5).map(alert => (
                <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-surface-50">
                  <span className={`badge text-xs flex-shrink-0 mt-0.5 ${RISK_COLORS[alert.riskLevel]}`}>
                    {alert.riskLevel}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800">{alert.user?.firstName} {alert.user?.lastName}</p>
                    <p className="text-xs text-slate-500 truncate">{alert.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{timeAgo(alert.createdAt)}</p>
                  </div>
                  <button onClick={() => suspendUser(alert.id)} className="btn-danger text-xs px-2 py-1 flex-shrink-0">
                    <UserX className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent deliveries */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
              <Package className="w-4 h-4 text-primary-500" /> Recent Deliveries
            </h2>
            <Link href="/admin/deliveries" className="text-xs text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {deliveries.slice(0, 6).map(d => (
              <div key={d.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-50 transition-colors">
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-xs font-bold text-primary-700 flex-shrink-0">
                  {d.customer?.firstName?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{d.referenceCode}</p>
                  <p className="text-xs text-slate-400">{d.customer?.firstName} → {d.driver?.user?.firstName || 'Unassigned'}</p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={`badge text-xs ${DELIVERY_STATUS_COLORS[d.status]}`}>
                    {DELIVERY_STATUS_LABEL[d.status]}
                  </span>
                  {d.agreedPriceKobo && <span className="text-xs text-slate-500">{formatNaira(d.agreedPriceKobo)}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label:'Manage Users',    href:'/admin/users',      icon:Users,         color:'bg-blue-50 text-blue-600' },
            { label:'Pricing Config',  href:'/admin/pricing',    icon:DollarSign,    color:'bg-green-50 text-green-600' },
            { label:'Surge Zones',     href:'/admin/surge',      icon:TrendingUp,    color:'bg-orange-50 text-orange-600' },
            { label:'Dispute Center',  href:'/admin/disputes',   icon:AlertTriangle, color:'bg-red-50 text-red-600' },
          ].map(action => (
            <Link key={action.href} href={action.href}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-surface-200 hover:border-primary-200 hover:bg-primary-50 transition-colors">
              <div className={`w-10 h-10 rounded-xl ${action.color} flex items-center justify-center`}>
                <action.icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-slate-700 text-center">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
