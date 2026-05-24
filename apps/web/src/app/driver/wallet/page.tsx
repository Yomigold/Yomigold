'use client'

import { useEffect, useState } from 'react'
import { DollarSign, TrendingUp, ArrowUpRight, Loader2, CreditCard } from 'lucide-react'
import { api } from '@/lib/api'
import { formatNaira, timeAgo } from '@/lib/utils'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import { useForm } from 'react-hook-form'

export default function DriverWalletPage() {
  const [wallet, setWallet] = useState<{ balanceKobo: number; ledgerBalanceKobo: number } | null>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<{
    amountKobo: number; bankCode: string; accountNumber: string; accountName: string
  }>()

  useEffect(() => {
    Promise.all([
      api.get('/wallets/balance').then(r => setWallet(r.data.data)),
      api.get('/wallets/transactions').then(r => setTransactions(r.data.data?.data || [])),
    ]).finally(() => setLoading(false))
  }, [])

  const onWithdraw = async (data: any) => {
    setWithdrawing(true)
    try {
      await api.post('/wallets/withdraw', { ...data, amountKobo: parseFloat(data.amountKobo) * 100 })
      toast.success('Withdrawal initiated — arrives in 1–2 business days')
      setShowWithdraw(false)
      reset()
      api.get('/wallets/balance').then(r => setWallet(r.data.data))
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Withdrawal failed')
    } finally {
      setWithdrawing(false)
    }
  }

  const earningsTransactions = transactions.filter(t => t.type === 'DRIVER_EARNING')
  const totalEarned = earningsTransactions.reduce((s: number, t: any) => s + Math.abs(t.amountKobo), 0)

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Earnings & Wallet</h1>
        <p className="text-slate-500 text-sm mt-0.5">Track your income and withdraw anytime</p>
      </div>

      {/* Balance card */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-primary-900 text-white p-6 shadow-elevated">
        <div className="flex items-center gap-2 text-white/60 text-sm mb-3">
          <DollarSign className="w-4 h-4" /> Available to Withdraw
        </div>
        <p className="text-4xl font-bold">{loading ? '…' : formatNaira(wallet?.balanceKobo || 0)}</p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setShowWithdraw(true)}
            className="flex items-center gap-2 bg-accent-500 hover:bg-accent-600 text-white font-semibold text-sm px-5 py-2.5 rounded-lg transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" /> Withdraw
          </button>
        </div>
      </div>

      {/* Total earned stat */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
          <TrendingUp className="w-6 h-6 text-green-600" />
        </div>
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wide">Total Earned (All Time)</p>
          <p className="text-2xl font-bold text-green-700">{formatNaira(totalEarned)}</p>
        </div>
      </div>

      {/* Withdraw form */}
      {showWithdraw && (
        <div className="card p-5 border-2 border-primary-200">
          <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-4 h-4" /> Withdraw to Bank
          </h3>
          <form onSubmit={handleSubmit(onWithdraw)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount (₦)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">₦</span>
                <input {...register('amountKobo', { required: true })} type="number" step="100" placeholder="5000" className="input pl-8" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Bank Code</label>
              <input {...register('bankCode', { required: true })} placeholder="058 (GTBank)" className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Account Number</label>
              <input {...register('accountNumber', { required: true, minLength: 10 })} placeholder="0123456789" className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Account Name</label>
              <input {...register('accountName', { required: true })} placeholder="John Doe" className="input" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowWithdraw(false)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={withdrawing} className="btn-primary flex-1">
                {withdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Withdraw'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction history */}
      <div className="card p-5">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Transaction History</h2>
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-14 bg-surface-100 rounded-lg animate-pulse" />)}</div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-slate-400 py-8 text-sm">No transactions yet — complete your first delivery!</p>
        ) : (
          <div className="space-y-1">
            {transactions.map((tx: any) => {
              const credit = tx.amountKobo > 0
              return (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-50">
                  <div className={cn('w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0', credit ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600')}>
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{tx.description}</p>
                    <p className="text-xs text-slate-400">{timeAgo(tx.createdAt)}</p>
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
