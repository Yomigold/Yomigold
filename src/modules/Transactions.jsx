import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatNaira, formatDate, generateRef, todayStr } from '../utils/format'

const EMPTY_FORM = {
  item: '', seller_ref: '', buyer_ref: '',
  collected: '', seller_payout: '', notes: '', date: todayStr(),
}

export default function Transactions() {
  const [rows, setRows]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
    setRows(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const margin = (() => {
    const c = parseFloat(form.collected) || 0
    const p = parseFloat(form.seller_payout) || 0
    return c - p
  })()

  const validate = () => {
    const e = {}
    if (!form.item.trim())         e.item         = 'Required'
    if (!form.collected)           e.collected    = 'Required'
    if (!form.seller_payout && form.seller_payout !== '0') e.seller_payout = 'Required'
    if (!form.date)                e.date         = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      const ref = generateRef('TXN')
      const pkpRef = generateRef('PKP')
      const m = margin

      const { error: txnErr } = await supabase.from('transactions').insert({
        ref,
        item:          form.item.trim(),
        seller_ref:    form.seller_ref.trim() || null,
        buyer_ref:     form.buyer_ref.trim() || null,
        collected:     parseFloat(form.collected),
        seller_payout: parseFloat(form.seller_payout),
        margin:        m,
        notes:         form.notes.trim() || null,
        status:        'pending_pickup',
        date:          form.date,
      })
      if (txnErr) throw txnErr

      // Auto-create linked pickup
      await supabase.from('pickups').insert({
        ref:       pkpRef,
        txn_ref:   ref,
        item:      form.item.trim(),
        buyer_ref: form.buyer_ref.trim() || null,
        status:    'pending',
        date:      form.date,
      })

      setForm(EMPTY_FORM)
      setShowForm(false)
      load()
    } catch (err) {
      alert('Save failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (ref) => {
    if (!confirm(`Delete transaction ${ref}?`)) return
    await supabase.from('transactions').delete().eq('ref', ref)
    await supabase.from('pickups').delete().eq('txn_ref', ref)
    load()
  }

  const totalCollected = rows.reduce((s, r) => s + (parseFloat(r.collected) || 0), 0)
  const totalPayout    = rows.reduce((s, r) => s + (parseFloat(r.seller_payout) || 0), 0)
  const totalMargin    = rows.reduce((s, r) => s + (parseFloat(r.margin) || 0), 0)

  const f = form
  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Sales & Revenue Records</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => { setShowForm(s => !s); setErrors({}) }}
          >
            {showForm ? '✕ Cancel' : '+ New Sale'}
          </button>
          <button className="btn btn-ghost" onClick={load}>↻</button>
        </div>
      </div>

      {showForm && (
        <div className="form-panel">
          <div className="form-panel-title">New Sale</div>
          <div className="form-grid fg-2">
            <div className="form-group">
              <label>Item Description *</label>
              <input
                value={f.item}
                onChange={e => set('item', e.target.value)}
                placeholder="e.g. Black leather handbag"
                className={errors.item ? 'input-error' : ''}
              />
              {errors.item && <span className="field-error">{errors.item}</span>}
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                value={f.date}
                onChange={e => set('date', e.target.value)}
                className={errors.date ? 'input-error' : ''}
              />
              {errors.date && <span className="field-error">{errors.date}</span>}
            </div>
            <div className="form-group">
              <label>Seller REF or Name</label>
              <input
                value={f.seller_ref}
                onChange={e => set('seller_ref', e.target.value)}
                placeholder="SLRxxxxx or name"
              />
            </div>
            <div className="form-group">
              <label>Buyer REF or Name</label>
              <input
                value={f.buyer_ref}
                onChange={e => set('buyer_ref', e.target.value)}
                placeholder="BYRxxxxx or name"
              />
            </div>
            <div className="form-group">
              <label>Amount Collected (₦) *</label>
              <input
                type="number"
                value={f.collected}
                onChange={e => set('collected', e.target.value)}
                placeholder="0"
                className={errors.collected ? 'input-error' : ''}
              />
              {errors.collected && <span className="field-error">{errors.collected}</span>}
            </div>
            <div className="form-group">
              <label>Seller Payout (₦) *</label>
              <input
                type="number"
                value={f.seller_payout}
                onChange={e => set('seller_payout', e.target.value)}
                placeholder="0"
                className={errors.seller_payout ? 'input-error' : ''}
              />
              {errors.seller_payout && <span className="field-error">{errors.seller_payout}</span>}
            </div>
          </div>

          <div className="margin-preview mt-16 mb-16">
            <span className="margin-preview-label">SGD Margin</span>
            <span className={`margin-preview-val ${margin >= 0 ? 'c-gold' : 'c-red'}`}>
              {formatNaira(margin)}
            </span>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea
              value={f.notes}
              onChange={e => set('notes', e.target.value)}
              placeholder="Optional notes…"
            />
          </div>

          <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save Transaction'}
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setErrors({}) }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="table-card">
        <div className="table-card-header">
          <span className="table-card-title">All Transactions</span>
          <span className="c-muted text-xs">{rows.length} records</span>
        </div>

        {loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : rows.length === 0 ? (
          <div className="empty-state"><p>No transactions yet</p></div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>REF</th>
                  <th>Item</th>
                  <th>Seller</th>
                  <th>Buyer</th>
                  <th>Collected</th>
                  <th>Payout</th>
                  <th>Margin</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.ref}>
                    <td><span className="ref">{r.ref}</span></td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.item}</td>
                    <td><span className="ref c-muted">{r.seller_ref || '—'}</span></td>
                    <td><span className="ref c-muted">{r.buyer_ref || '—'}</span></td>
                    <td>{formatNaira(r.collected)}</td>
                    <td className="c-red">{formatNaira(r.seller_payout)}</td>
                    <td className={parseFloat(r.margin) >= 0 ? 'c-gold' : 'c-red'}>
                      {formatNaira(r.margin)}
                    </td>
                    <td>
                      {r.status === 'pending_pickup' ? (
                        <span className="badge badge-orange">Pending Pickup</span>
                      ) : (
                        <span className="badge badge-green">Done</span>
                      )}
                    </td>
                    <td className="c-muted">{formatDate(r.date)}</td>
                    <td>
                      <button className="btn-icon-delete" onClick={() => handleDelete(r.ref)} title="Delete">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="totals-row">
              <div className="total-item">
                <div className="total-label">Total Collected</div>
                <div className="total-val">{formatNaira(totalCollected)}</div>
              </div>
              <div className="total-item">
                <div className="total-label">Total Payouts</div>
                <div className="total-val c-red">{formatNaira(totalPayout)}</div>
              </div>
              <div className="total-item">
                <div className="total-label">Total Margin</div>
                <div className={`total-val ${totalMargin >= 0 ? 'c-gold' : 'c-red'}`}>
                  {formatNaira(totalMargin)}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
