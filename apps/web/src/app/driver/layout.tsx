'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, Package, Wallet, User, LogOut, Truck, Menu } from 'lucide-react'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/driver',         label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/driver/trips',   label: 'My Trips',   icon: Package },
  { href: '/driver/wallet',  label: 'Earnings',   icon: Wallet },
  { href: '/driver/profile', label: 'Profile',    icon: User },
]

export default function DriverLayout({ children }: { children: React.ReactNode }) {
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
    <div className="min-h-screen bg-surface-50 flex">
      {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-surface-200 flex flex-col transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full', 'lg:relative lg:translate-x-0'
      )}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-surface-200">
          <div className="w-8 h-8 gradient-brand rounded-lg flex items-center justify-center">
            <Truck className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-bold text-slate-900">SURF <span className="text-primary-600">DRIVER</span></span>
        </div>

        <div className="px-5 py-4 border-b border-surface-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-accent-100 flex items-center justify-center text-sm font-bold text-accent-700">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-slate-400 truncate">Driver</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              className={pathname === href ? 'nav-item-active' : 'nav-item'}>
              <Icon className="w-4 h-4 flex-shrink-0" />{label}
            </Link>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-surface-100">
          <button onClick={handleLogout} className="nav-item w-full text-red-500 hover:bg-red-50 hover:text-red-600">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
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
