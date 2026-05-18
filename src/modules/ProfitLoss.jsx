import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatNaira, formatDate, todayStr } from '../utils/format'

const CATEGORIES = [
  'Transport', 'Staff Wages', 'Marketing', 'Office',
  'Packaging', 'Repairs', 'Utilities', 'Miscellaneous',
]

export default function ProfitLoss() {
  const [data, setData]         = useState(null)
  const [loading, setLoading]   = useState(true)
  const [cash, setCash]         = useState('')
  const [savingCash, setSavingCash] = useState(false)
  const [copied, setCopied]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [txns, expenses, pickups, sellers, buyers, settings] = await Promise.all([
        supabase.from('transactions').select('collected, seller_payout, margin'),
        supabase.from('expenses').select('category, amount'),
        supabase.from('pickups').select('status'),
        supabase.from('sellers').select('ref', { count: 'exact' }),
        supabase.from('buyers').select('ref, outstanding', { count: 'exact' }),
        supabase.from('settings').select('value').eq('key', 'cash_on_hand').single(),
      ])

      const allTxns = txns.data || []
      const allExp  = expenses.data || []
      const allPkp  = pickups.data || []
      const allBuy  = buyers.data || []

      const totalCollected = allTxns.reduce((s, r) => s + (parseFloat(r.collected) || 0), 0)
      const totalPayouts   = allTxns.reduce((s, r) => s + (parseFloat(r.seller_payout) || 0), 0)
      const grossMargin    = allTxns.reduce((s, r) => s + (parseFloat(r.margin) || 0), 0)
      const totalExpenses  = allExp.reduce((s, r)  => s + (parseFloat(r.amount) || 0), 0)
      const netProfit      = grossMargin - totalExpenses

      const catBreakdown = CATEGORIES.map(cat => ({
        cat,
        total: allExp.filter(e => e.category === cat).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0),
      })).filter(b => b.total > 0)

      const pendingPickups   = allPkp.filter(p => p.status === 'pending').length
      const completedPickups = allPkp.filter(p => p.status === 'completed').length
      const buyersWithOustanding = allBuy.filter(b => (parseFloat(b.outstanding) || 0) > 0).length

      const cashOnHand = parseFloat(settings.data?.value || 0)
      setCash(String(cashOnHand))

      setData({
        totalCollected, totalPayouts, grossMargin, totalExpenses, netProfit,
        catBreakdown, cashOnHand,
        txnCount:      allTxns.length,
        pendingPickups, completedPickups,
        sellerCount:   sellers.count || 0,
        buyerCount:    buyers.count  || 0,
        buyersWithOustanding,
      })
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSetCash = async () => {
    const val = parseFloat(cash)
    if (isNaN(val)) return
    setSavingCash(true)
    await supabase.from('settings').upsert({ key: 'cash_on_hand', value: String(val) })
    setSavingCash(false)
    load()
  }

  const buildWhatsApp = (d) => {
    const today = new Date()
    const day   = today.getDate().toString().padStart(2, '0')
    const mon   = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][today.getMonth()]
    const yr    = today.getFullYear().toString().slice(2)
    return `*SGD DAILY REPORT — ${day} ${mon} ${yr}*

💰 Total Collected: ${formatNaira(d.totalCollected)}
👤 Seller Payouts: ${formatNaira(d.totalPayouts)}
📊 Gross Margin: ${formatNaira(d.grossMargin)}
💸 Total Expenses: ${formatNaira(d.totalExpenses)}
${d.netProfit >= 0 ? '✅' : '🔴'} Net Profit: ${formatNaira(d.netProfit)}

🏦 Cash On Hand: ${formatNaira(d.cashOnHand)}
📦 Pending Pickups: ${d.pendingPickups}
📋 Transactions: ${d.txnCount}
👥 Sellers: ${d.sellerCount} | Buyers: ${d.buyerCount}

_Sufficient Grace Declutter_`
  }

  const handleCopy = () => {
    if (!data) return
    navigator.clipboard.writeText(buildWhatsApp(data)).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (loading) return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">P&L Report</h1></div>
      </div>
      <div className="empty-state"><p>Loading…</p></div>
    </div>
  )

  const d = data

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">P&L Report</h1>
          <p className="page-subtitle">Profit & Loss Statement · Owner View</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      <div className="pnl-layout">
        {/* Left column */}
        <div>
          {/* P&L Statement */}
          <div className="pnl-card">
            <div className="pnl-card-title">Profit & Loss Statement</div>

            <div className="pnl-line">
              <span className="pnl-line-lbl">Total Collected</span>
              <span className="pnl-line-val">{formatNaira(d.totalCollected)}</span>
            </div>
            <div className="pnl-line">
              <span className="pnl-line-lbl">Less: Seller Payouts</span>
              <span className="pnl-line-val c-red">({formatNaira(d.totalPayouts)})</span>
            </div>
            <div className="pnl-line" style={{ borderBottom: '1px solid #2A2A2A', paddingBottom: 12, marginBottom: 4 }}>
              <span className="pnl-line-lbl" style={{ fontWeight: 600, color: 'var(--warm-white)' }}>Gross Margin</span>
              <span className="pnl-line-val c-gold">{formatNaira(d.grossMargin)}</span>
            </div>

            {d.catBreakdown.length > 0 && (
              <>
                <div style={{ padding: '8px 0 4px', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-ghost)' }}>
                  Expenses Breakdown
                </div>
                {d.catBreakdown.map(b => (
                  <div className="pnl-line" key={b.cat}>
                    <span className="pnl-line-lbl indent">{b.cat}</span>
                    <span className="pnl-line-val c-red" style={{ fontSize: 16 }}>
                      ({formatNaira(b.total)})
                    </span>
                  </div>
                ))}
              </>
            )}

            <div className="pnl-line" style={{ marginTop: 8 }}>
              <span className="pnl-line-lbl" style={{ fontWeight: 600, color: 'var(--warm-white)' }}>Total Expenses</span>
              <span className="pnl-line-val c-red">({formatNaira(d.totalExpenses)})</span>
            </div>

            <div className="pnl-net">
              <div className="pnl-net-label">Net Profit</div>
              <div className={`pnl-net-val ${d.netProfit >= 0 ? 'c-green' : 'c-red'}`}>
                {formatNaira(d.netProfit)}
              </div>
            </div>
          </div>

          {/* WhatsApp Report */}
          <div className="pnl-card">
            <div className="pnl-card-title">WhatsApp Daily Report</div>
            <div className="wa-card">
              <pre className="wa-text">{buildWhatsApp(d)}</pre>
            </div>
            <button className="btn-copy" onClick={handleCopy}>
              {copied ? '✓ Copied!' : '⎘ Copy Report'}
            </button>
          </div>
        </div>

        {/* Right column */}
        <div>
          {/* Business Metrics */}
          <div className="pnl-card mb-16">
            <div className="pnl-card-title">Business Metrics</div>
            <ul className="metrics-list">
              <li>
                <span className="metric-lbl">Total Transactions</span>
                <span className="metric-val">{d.txnCount}</span>
              </li>
              <li>
                <span className="metric-lbl">Completed Pickups</span>
                <span className="metric-val c-green">{d.completedPickups}</span>
              </li>
              <li>
                <span className="metric-lbl">Pending Pickups</span>
                <span className={`metric-val ${d.pendingPickups > 0 ? 'c-orange' : ''}`}>
                  {d.pendingPickups}
                </span>
              </li>
              <li>
                <span className="metric-lbl">Total Sellers</span>
                <span className="metric-val">{d.sellerCount}</span>
              </li>
              <li>
                <span className="metric-lbl">Total Buyers</span>
                <span className="metric-val">{d.buyerCount}</span>
              </li>
              <li>
                <span className="metric-lbl">Buyers w/ Outstanding</span>
                <span className={`metric-val ${d.buyersWithOustanding > 0 ? 'c-red' : 'c-green'}`}>
                  {d.buyersWithOustanding}
                </span>
              </li>
            </ul>
          </div>

          {/* Cash On Hand */}
          <div className="pnl-card">
            <div className="pnl-card-title">Cash On Hand</div>
            <div className="cash-display">
              <div className="cash-amount">{formatNaira(d.cashOnHand)}</div>
              <div className="cash-input-row">
                <input
                  type="number"
                  value={cash}
                  onChange={e => setCash(e.target.value)}
                  placeholder="Enter amount"
                />
                <button
                  className="btn btn-primary"
                  onClick={handleSetCash}
                  disabled={savingCash}
                >
                  {savingCash ? '…' : 'Set'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
