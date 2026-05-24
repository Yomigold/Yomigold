'use client'

import { useEffect, useState } from 'react'
import { Wallet, TrendingUp, TrendingDown, Plus, ArrowUpRight, ArrowDownLeft, Loader2 } from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira, timeAgo } from '@/lib/utils'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface Transaction {
  id: string
  type: string
  amountKobo: number
  balanceAfterKobo: number
  description: string
  createdAt: string
  reference: string
}

interface WalletData {
  balanceKobo: number
  ledgerBalanceKobo: number
  currency: string
}

const TX_ICONS: Record<string, typeof TrendingUp> = {
  DEPOSIT: TrendingUp, DRIVER_EARNING: TrendingUp, REFUND: TrendingUp, REFERRAL_BONUS: TrendingUp,
  BOOKING_PAYMENT: TrendingDown, COMMISSION_DEDUCTION: TrendingDown, WITHDRAWAL: TrendingDown,
}

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [showFund, setShowFund] = useState(false)
  const [fundAmount, setFundAmount] = useState('')
  const [funding, setFunding] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/wallets/balance').then(r => setWallet(r.data.data)),
      api.get('/wallets/transactions').then(r => setTransactions(r.data.data?.data || [])),
    ]).finally(() => setLoading(false))
  }, [])

  const isCredit = (type: string) => ['DEPOSIT','DRIVER_EARNING','REFUND','REFERRAL_BONUS','ESCROW_RELEASE'].includes(type)

  const handleFundWallet = async () => {
    const amount = parseFloat(fundAmount)
    if (!amount || amount < 100) return toast.error('Minimum top-up is ₦100')
    setFunding(true)
    try {
      const { data } = await api.post('/payments/initiate', {
        deliveryId: 'wallet-topup',
        method: 'PAYSTACK',
        callbackUrl: window.location.href,
      })
      if (data.data?.authorizationUrl) {
        window.location.href = data.data.authorizationUrl
      }
    } catch {
      toast.error('Failed to initiate top-up')
    } finally {
      setFunding(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Wallet</h1>
        <p className="text-slate-500 text-sm mt-0.5">Manage your balance and transactions</p>
      </div>

      {/* Balance card */}
      <div className="rounded-2xl gradient-brand text-white p-6 shadow-elevated relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative">
          <div className="flex items-center gap-2 text-white/70 text-sm mb-3">
            <Wallet className="w-4 h-4" /> Available Balance
          </div>
          <p className="text-4xl font-bold">
            {loading ? '...' : formatNaira(wallet?.balanceKobo || 0)}
          </p>
          {wallet && wallet.ledgerBalanceKobo !== wallet.balanceKobo && (
            <p className="text-white/60 text-sm mt-1">
              Ledger: {formatNaira(wallet.ledgerBalanceKobo)} (includes escrow)
            </p>
          )}
          <div className="flex gap-3 mt-6">
            <button onClick={() => setShowFund(true)} className="flex items-center gap-2 bg-white text-primary-700 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-white/90 transition-colors">
              <Plus className="w-4 h-4" /> Add Money
            </button>
            <button className="flex items-center gap-2 bg-white/10 border border-white/20 text-white font-semibold text-sm px-4 py-2 rounded-lg hover:bg-white/20 transition-colors">
              <ArrowUpRight className="w-4 h-4" /> Withdraw
            </button>
          </div>
        </div>
      </div>

      {/* Fund modal */}
      {showFund && (
        <div className="card p-5 border-2 border-primary-200">
          <h3 className="font-semibold text-slate-900 mb-3">Add Money to Wallet</h3>
          <div className="flex gap-2 mb-3 flex-wrap">
            {[1000, 2000, 5000, 10000].map(amt => (
              <button key={amt} onClick={() => setFundAmount(String(amt))} className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                fundAmount === String(amt) ? 'bg-primary-600 text-white border-primary-600' : 'bg-surface-50 text-slate-600 border-surface-200 hover:border-primary-300'
              )}>
                ₦{amt.toLocaleString()}
              </button>
            ))}
          </div>
          <div className="relative mb-4">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₦</span>
            <input
              type="number"
              value={fundAmount}
              onChange={e => setFundAmount(e.target.value)}
              placeholder="Custom amount"
              className="input pl-8"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowFund(false)} className="btn-secondary flex-1">Cancel</button>
            <button onClick={handleFundWallet} disabled={funding} className="btn-primary flex-1">
              {funding ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Pay via Paystack'}
            </button>
          </div>
        </div>
      )}

      {/* Transactions */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Transaction History</h2>
        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4].map(i => <div key={i} className="h-14 bg-surface-100 rounded-lg animate-pulse" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-8">
            <Wallet className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No transactions yet</p>
          </div>
        ) : (
          <div className="space-y-1">
            {transactions.map(tx => {
              const credit = isCredit(tx.type)
              const Icon = TX_ICONS[tx.type] || (credit ? ArrowDownLeft : ArrowUpRight)
              return (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-50 transition-colors">
                  <div className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0',
                    credit ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                  )}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{tx.description}</p>
                    <p className="text-xs text-slate-400">{timeAgo(tx.createdAt)} · {tx.reference.slice(0,12)}…</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={cn('text-sm font-semibold', credit ? 'text-green-600' : 'text-red-600')}>
                      {credit ? '+' : '-'}{formatNaira(Math.abs(tx.amountKobo))}
                    </p>
                    <p className="text-xs text-slate-400">{formatNaira(tx.balanceAfterKobo)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
