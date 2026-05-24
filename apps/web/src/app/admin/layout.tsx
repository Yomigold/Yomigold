'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard, Users, Package, DollarSign, AlertTriangle,
  Shield, Settings, LogOut, Truck, Menu, BarChart3, MessageSquare
} from 'lucide-react'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { cn } from '@/lib/utils'

const NAV = [
  { href:'/admin',           label:'Dashboard',    icon:LayoutDashboard },
  { href:'/admin/deliveries',label:'Deliveries',   icon:Package },
  { href:'/admin/users',     label:'Users',        icon:Users },
  { href:'/admin/drivers',   label:'Drivers',      icon:Truck },
  { href:'/admin/fraud',     label:'Fraud Alerts', icon:AlertTriangle },
  { href:'/admin/disputes',  label:'Disputes',     icon:MessageSquare },
  { href:'/admin/pricing',   label:'Pricing',      icon:DollarSign },
  { href:'/admin/analytics', label:'Analytics',    icon:BarChart3 },
  { href:'/admin/settings',  label:'Settings',     icon:Settings },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const { user, isAuthenticated, logout, fetchMe } = useAuthStore()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) router.push('/auth/login')
    else if (!user) fetchMe()
  }, [isAuthenticated])

  const handleLogout = async () => { await logout(); router.push('/') }

  return (
    <div className="min-h-screen bg-slate-950 flex">
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={cn(
        'fixed inset-y-0 left-0 z-50 w-60 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full', 'lg:relative lg:translate-x-0'
      )}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-800">
          <div className="w-8 h-8 gradient-brand rounded-lg flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-bold text-white">SURF <span className="text-accent-400">ADMIN</span></span>
        </div>

        <div className="px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary-800 flex items-center justify-center text-sm font-bold text-primary-300">
              {user?.firstName?.[0]}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.firstName}</p>
              <p className="text-xs text-slate-500 truncate">{user?.role}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className={cn(
              'flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors',
              pathname === href
                ? 'bg-primary-600 text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            )}>
              <Icon className="w-4 h-4 flex-shrink-0" />{label}
            </Link>
          ))}
        </nav>

        <div className="px-2 py-3 border-t border-slate-800">
          <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors w-full">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 bg-surface-50">
        <header className="h-16 bg-white border-b border-surface-200 flex items-center px-4 lg:px-6">
          <button onClick={() => setOpen(true)} className="lg:hidden btn-ghost p-2">
            <Menu className="w-5 h-5" />
          </button>
        </header>
        <main className="flex-1 overflow-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
