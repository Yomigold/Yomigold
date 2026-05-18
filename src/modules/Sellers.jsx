import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatDate, generateRef, todayStr } from '../utils/format'

const EMPTY = { name: '', phone: '', area: '', notes: '', date: todayStr() }

export default function Sellers() {
  const [rows, setRows]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState(EMPTY)
  const [errors, setErrors]     = useState({})
  const [saving, setSaving]     = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('sellers')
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
      const { error } = await supabase.from('sellers').insert({
        ref:   generateRef('SLR'),
        name:  form.name.trim(),
        phone: form.phone.trim() || null,
        area:  form.area.trim()  || null,
        notes: form.notes.trim() || null,
        date:  form.date,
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
    if (!confirm(`Delete seller ${ref}?`)) return
    await supabase.from('sellers').delete().eq('ref', ref)
    load()
  }

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sellers</h1>
          <p className="page-subtitle">Consignor Directory</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => { setShowForm(s => !s); setErrors({}) }}
          >
            {showForm ? '✕ Cancel' : '+ Add Seller'}
          </button>
          <button className="btn btn-ghost" onClick={load}>↻</button>
        </div>
      </div>

      {showForm && (
        <div className="form-panel">
          <div className="form-panel-title">Add Seller</div>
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
                placeholder="e.g. Lekki, VI"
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
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label>Notes</label>
              <textarea
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Optional notes…"
              />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Add Seller'}
            </button>
            <button className="btn btn-ghost" onClick={() => { setShowForm(false); setForm(EMPTY); setErrors({}) }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="table-card">
        <div className="table-card-header">
          <span className="table-card-title">All Sellers</span>
          <span className="c-muted text-xs">{rows.length} records</span>
        </div>
        {loading ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : rows.length === 0 ? (
          <div className="empty-state"><p>No sellers yet</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>REF</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Area</th>
                <th>Notes</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.ref}>
                  <td><span className="ref">{r.ref}</span></td>
                  <td className="c-white fw-600">{r.name}</td>
                  <td className="c-muted">{r.phone || '—'}</td>
                  <td className="c-muted">{r.area  || '—'}</td>
                  <td className="c-muted text-sm" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.notes || '—'}
                  </td>
                  <td className="c-muted">{formatDate(r.date)}</td>
                  <td>
                    <button className="btn-icon-delete" onClick={() => handleDelete(r.ref)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
