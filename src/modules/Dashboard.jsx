import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatNaira, formatDate, todayStr } from '../utils/format'

export default function Dashboard() {
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [txns, pickups, sellers, buyers, expenses, settings, recentTxns] = await Promise.all([
        supabase.from('transactions').select('collected, seller_payout, margin, date'),
        supabase.from('pickups').select('status'),
        supabase.from('sellers').select('ref', { count: 'exact' }),
        supabase.from('buyers').select('ref', { count: 'exact' }),
        supabase.from('expenses').select('amount'),
        supabase.from('settings').select('value').eq('key', 'cash_on_hand').single(),
        supabase.from('transactions').select('item, date, margin').order('created_at', { ascending: false }).limit(4),
      ])

      const today = todayStr()
      const allTxns = txns.data || []
      const allExp  = expenses.data || []

      const totalCollected  = allTxns.reduce((s, r) => s + (parseFloat(r.collected) || 0), 0)
      const totalPayouts    = allTxns.reduce((s, r) => s + (parseFloat(r.seller_payout) || 0), 0)
      const grossMargin     = allTxns.reduce((s, r) => s + (parseFloat(r.margin) || 0), 0)
      const totalExpenses   = allExp.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
      const netProfit       = grossMargin - totalExpenses
      const todayMargin     = allTxns.filter(r => r.date === today).reduce((s, r) => s + (parseFloat(r.margin) || 0), 0)

      const allPickups     = pickups.data || []
      const pendingPickups = allPickups.filter(p => p.status === 'pending').length
      const cashOnHand     = parseFloat(settings.data?.value || 0)

      setData({
        totalCollected, totalPayouts, grossMargin, totalExpenses, netProfit, todayMargin,
        cashOnHand, pendingPickups,
        sellerCount: sellers.count || 0,
        buyerCount:  buyers.count || 0,
        recentTxns:  recentTxns.data || [],
      })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (loading) return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Business Overview</p>
        </div>
      </div>
      <div className="empty-state"><p>Loading data…</p></div>
    </div>
  )

  const d = data

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Business Overview · SGD</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
        </div>
      </div>

      {/* Row 1 — 6 stat cards */}
      <div className="stats-row stats-6">
        <div className="stat-card">
          <div className="stat-label">Total Collected</div>
          <div className="stat-value">{formatNaira(d.totalCollected)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Seller Payouts</div>
          <div className="stat-value c-red">{formatNaira(d.totalPayouts)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Gross Margins</div>
          <div className="stat-value c-gold">{formatNaira(d.grossMargin)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value c-red">{formatNaira(d.totalExpenses)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Net Profit</div>
          <div className={`stat-value ${d.netProfit >= 0 ? 'c-green' : 'c-red'}`}>
            {formatNaira(d.netProfit)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Today's Margin</div>
          <div className={`stat-value ${d.todayMargin >= 0 ? 'c-gold' : 'c-red'}`}>
            {formatNaira(d.todayMargin)}
          </div>
        </div>
      </div>

      {/* Row 2 — 4 info cards */}
      <div className="stats-row stats-4">
        <div className="stat-card">
          <div className="stat-label">Cash On Hand</div>
          <div className="stat-value c-gold">{formatNaira(d.cashOnHand)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Pickups</div>
          <div className={`stat-value ${d.pendingPickups > 0 ? 'c-orange' : ''}`}>
            {d.pendingPickups}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Sellers</div>
          <div className="stat-value">{d.sellerCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Buyers</div>
          <div className="stat-value">{d.buyerCount}</div>
        </div>
      </div>

      {/* Recent transactions feed */}
      <div className="table-card">
        <div className="table-card-header">
          <span className="table-card-title">Recent Transactions</span>
        </div>
        {d.recentTxns.length === 0 ? (
          <div className="empty-state"><p>No transactions yet</p></div>
        ) : (
          <div className="recent-feed">
            {d.recentTxns.map((t, i) => (
              <div className="recent-item" key={i}>
                <div className="recent-item-info">
                  <div className="recent-item-name">{t.item}</div>
                  <div className="recent-item-date">{formatDate(t.date)}</div>
                </div>
                <div className={`recent-item-margin ${parseFloat(t.margin) < 0 ? 'c-red' : ''}`}>
                  {formatNaira(t.margin)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
