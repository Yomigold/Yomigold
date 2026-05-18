import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatNaira, formatDate, generateRef, todayStr } from '../utils/format'

const EMPTY = { name: '', phone: '', area: '', outstanding: '0', date: todayStr() }

export default function Buyers() {
  const [rows, setRows]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState(EMPTY)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('buyers')
      .select('*')
      .order('created_at', { ascending: false })
    setRows(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      const { error } = await supabase.from('buyers').insert({
        ref:         generateRef('BYR'),
        name:        form.name.trim(),
        phone:       form.phone.trim()       || null,
        area:        form.area.trim()        || null,
        outstanding: parseFloat(form.outstanding) || 0,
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
    if (!confirm(`Delete buyer ${ref}?`)) return
    await supabase.from('buyers').delete().eq('ref', ref)
    load()
  }

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Buyers</h1>
          <p className="page-subtitle">Customer Directory</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => { setShowForm(s => !s); setErrors({}) }}
          >
            {showForm ? '✕ Cancel' : '+ Add Buyer'}
          </button>
          <button className="btn btn-ghost" onClick={load}>↻</button>
        </div>
      </div>

      {showForm && (
        <div className="form-panel">
          <div className="form-panel-title">Add Buyer</div>
          <div className="form-grid fg-2">
            <div className="form-group">
              <label>Name *</label>
              <input
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder="Full name"
                className={errors.name ? 'input-error' : ''}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input
                value={form.phone}
                onChange={e => set('phone', e.target.value)}
                placeholder="08012345678"
              />
            </div>
            <div className="form-group">
              <label>Area / Location</label>
              <input
                value={form.area}
                onChange={e => set('area', e.target.value)}
                placeholder="e.g. Ikeja, Surulere"
              />
            </div>
            <div className="form-group">
              <label>Outstanding Balance (₦)</label>
              <input
                type="number"
                value={form.outstanding}
                onChange={e => set('outstanding', e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="form-group">
              <label>Date Joined</label>
              <input
                type="date"
                value={form.date}
                onChange={e => set('date', e.target.value)}
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Add Buyer'}
            </button>
            <button className="btn btn-ghost" onClick={() => { setShowForm(false); setForm(EMPTY); setErrors({}) }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="table-card">
        <div className="table-card-header">
          <span className="table-card-title">All Buyers</span>
          <span className="c-muted text-xs">{rows.length} records</span>
        </div>
        {loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : rows.length === 0 ? (
          <div className="empty-state"><p>No buyers yet</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>REF</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Area</th>
                <th>Outstanding Balance</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const bal = parseFloat(r.outstanding) || 0
                return (
                  <tr key={r.ref}>
                    <td><span className="ref">{r.ref}</span></td>
                    <td className="c-white fw-600">{r.name}</td>
                    <td className="c-muted">{r.phone || '—'}</td>
                    <td className="c-muted">{r.area  || '—'}</td>
                    <td>
                      {bal > 0 ? (
                        <span className="badge badge-red">{formatNaira(bal)}</span>
                      ) : (
                        <span className="badge badge-green">Cleared</span>
                      )}
                    </td>
                    <td className="c-muted">{formatDate(r.date)}</td>
                    <td>
                      <button className="btn-icon-delete" onClick={() => handleDelete(r.ref)}>✕</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
