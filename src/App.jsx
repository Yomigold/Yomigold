import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import Login from './components/Login'
import Sidebar from './components/Sidebar'
import Dashboard from './modules/Dashboard'
import Transactions from './modules/Transactions'
import PickupTracker from './modules/PickupTracker'
import Sellers from './modules/Sellers'
import Buyers from './modules/Buyers'
import Expenses from './modules/Expenses'
import ProfitLoss from './modules/ProfitLoss'

const ALL_MODULES = [
  { id: 'dashboard',    label: 'Dashboard',       ownerOnly: false },
  { id: 'transactions', label: 'Transactions',    ownerOnly: false },
  { id: 'pickups',      label: 'Pickup Tracker',  ownerOnly: false },
  { id: 'sellers',      label: 'Sellers',         ownerOnly: false },
  { id: 'buyers',       label: 'Buyers',          ownerOnly: false },
  { id: 'expenses',     label: 'Expenses',        ownerOnly: false },
  { id: 'pnl',          label: 'P&L Report',      ownerOnly: true  },
]

export default function App() {
  const [dbStatus, setDbStatus] = useState('loading')
  const [dbError, setDbError]   = useState('')
  const [user, setUser]         = useState(null)
  const [activeModule, setActiveModule] = useState('dashboard')

  useEffect(() => {
    const saved = sessionStorage.getItem('ledgr_user')
    if (saved) {
      try { setUser(JSON.parse(saved)) } catch {}
    }
    testConnection()
  }, [])

  const testConnection = async () => {
    setDbStatus('loading')
    try {
      const { error } = await supabase.from('settings').select('key').limit(1)
      if (error) throw error
      setDbStatus('ok')
    } catch (err) {
      setDbStatus('error')
      setDbError(err.message || 'Could not connect to database.')
    }
  }

  const handleLogin = (role) => {
    const u = { role }
    setUser(u)
    sessionStorage.setItem('ledgr_user', JSON.stringify(u))
  }

  const handleSignOut = () => {
    setUser(null)
    sessionStorage.removeItem('ledgr_user')
    setActiveModule('dashboard')
  }

  if (dbStatus === 'loading') {
    return (
      <div className="fullscreen-center">
        <div className="page-rim" />
        <div className="screen-logo">Ledgr</div>
        <div className="screen-sub">Connecting to database</div>
      </div>
    )
  }

  if (dbStatus === 'error') {
    return (
      <div className="fullscreen-center">
        <div className="page-rim" />
        <div className="screen-logo">Ledgr</div>
        <div className="screen-error">{dbError}</div>
        <div className="screen-hint">Check your Supabase environment variables</div>
        <button className="btn-retry" onClick={testConnection}>Retry Connection</button>
      </div>
    )
  }

  if (!user) return <Login onLogin={handleLogin} />

  const modules = ALL_MODULES.filter(m => !m.ownerOnly || user.role === 'owner')
  const mod = (activeModule === 'pnl' && user.role !== 'owner') ? 'dashboard' : activeModule

  const ModuleMap = {
    dashboard:    <Dashboard />,
    transactions: <Transactions />,
    pickups:      <PickupTracker />,
    sellers:      <Sellers />,
    buyers:       <Buyers />,
    expenses:     <Expenses />,
    pnl:          <ProfitLoss />,
  }

  return (
    <div className="app-shell">
      <div className="page-rim" />
      <Sidebar
        modules={modules}
        activeModule={mod}
        onNavigate={setActiveModule}
        onSignOut={handleSignOut}
        userRole={user.role}
      />
      <main className="main-content">
        {ModuleMap[mod] || <Dashboard />}
      </main>
    </div>
  )
}
