import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatNaira, formatDate, generateRef, todayStr } from '../utils/format'

const CATEGORIES = [
  'Transport', 'Staff Wages', 'Marketing', 'Office',
  'Packaging', 'Repairs', 'Utilities', 'Miscellaneous',
]

const EMPTY = { category: CATEGORIES[0], description: '', amount: '', date: todayStr() }

export default function Expenses() {
  const [rows, setRows]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState(EMPTY)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false })
    setRows(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const validate = () => {
    const e = {}
    if (!form.description.trim()) e.description = 'Required'
    if (!form.amount)             e.amount      = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      const { error } = await supabase.from('expenses').insert({
        ref:         generateRef('EXP'),
        category:    form.category,
        description: form.description.trim(),
        amount:      parseFloat(form.amount),
        date:        form.date,
      })
      if (error) throw error
      setForm(EMPTY)
      setShowForm(false)
      load()
    } catch (err) {
      alert('Save failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (ref) => {
    if (!confirm(`Delete expense ${ref}?`)) return
    await supabase.from('expenses').delete().eq('ref', ref)
    load()
  }

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  // Category breakdown
  const breakdown = CATEGORIES.map(cat => ({
    cat,
    total: rows.filter(r => r.category === cat).reduce((s, r) => s + (parseFloat(r.amount) || 0), 0),
  })).filter(b => b.total > 0)

  const grandTotal = rows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">Operating Costs</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => { setShowForm(s => !s); setErrors({}) }}
          >
            {showForm ? '✕ Cancel' : '+ Log Expense'}
          </button>
          <button className="btn btn-ghost" onClick={load}>↻</button>
        </div>
      </div>

      {showForm && (
        <div className="form-panel">
          <div className="form-panel-title">Log Expense</div>
          <div className="form-grid fg-2">
            <div className="form-group">
              <label>Category *</label>
              <select value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={e => set('date', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Description *</label>
              <input
                value={form.description}
                onChange={e => set('description', e.target.value)}
                placeholder="What was this expense for?"
                className={errors.description ? 'input-error' : ''}
              />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>
            <div className="form-group">
              <label>Amount (₦) *</label>
              <input
                type="number"
                value={form.amount}
                onChange={e => set('amount', e.target.value)}
                placeholder="0"
                className={errors.amount ? 'input-error' : ''}
              />
              {errors.amount && <span className="field-error">{errors.amount}</span>}
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Log Expense'}
            </button>
            <button className="btn btn-ghost" onClick={() => { setShowForm(false); setForm(EMPTY); setErrors({}) }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Category breakdown stat cards */}
      {breakdown.length > 0 && (
        <div className="stats-row stats-4 mb-24">
          {breakdown.map(b => (
            <div className="stat-card" key={b.cat}>
              <div className="stat-label">{b.cat}</div>
              <div className="stat-value c-red">{formatNaira(b.total)}</div>
            </div>
          ))}
        </div>
      )}

      <div className="table-card">
        <div className="table-card-header">
          <span className="table-card-title">All Expenses</span>
          <span className="c-muted text-xs">{rows.length} records</span>
        </div>
        {loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : rows.length === 0 ? (
          <div className="empty-state"><p>No expenses logged yet</p></div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>REF</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.ref}>
                    <td><span className="ref">{r.ref}</span></td>
                    <td>
                      <span className="badge badge-gold">{r.category}</span>
                    </td>
                    <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.description}
                    </td>
                    <td className="c-red">{formatNaira(r.amount)}</td>
                    <td className="c-muted">{formatDate(r.date)}</td>
                    <td>
                      <button className="btn-icon-delete" onClick={() => handleDelete(r.ref)}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="totals-row">
              <div className="total-item">
                <div className="total-label">Total Expenses</div>
                <div className="total-val c-red">{formatNaira(grandTotal)}</div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
