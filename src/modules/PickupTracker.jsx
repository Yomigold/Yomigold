import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { formatDate, todayStr } from '../utils/format'

export default function PickupTracker() {
  const [pending,   setPending]   = useState([])
  const [completed, setCompleted] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [marking,   setMarking]   = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('pickups')
      .select('*')
      .order('created_at', { ascending: false })
    const all = data || []
    setPending(all.filter(p => p.status === 'pending'))
    setCompleted(all.filter(p => p.status === 'completed'))
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const markDone = async (pickup) => {
    setMarking(pickup.ref)
    try {
      const today = todayStr()
      await supabase.from('pickups').update({
        status:         'completed',
        completed_date: today,
      }).eq('ref', pickup.ref)

      if (pickup.txn_ref) {
        await supabase.from('transactions').update({
          status: 'completed',
        }).eq('ref', pickup.txn_ref)
      }
      load()
    } catch (err) {
      alert('Error: ' + err.message)
    } finally {
      setMarking(null)
    }
  }

  const handleDelete = async (ref) => {
    if (!confirm(`Delete pickup ${ref}?`)) return
    await supabase.from('pickups').delete().eq('ref', ref)
    load()
  }

  if (loading) return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Pickup Tracker</h1></div>
      </div>
      <div className="empty-state"><p>Loading…</p></div>
    </div>
  )

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pickup Tracker</h1>
          <p className="page-subtitle">Item Collection Status</p>
        </div>
        <button className="btn btn-ghost" onClick={load}>↻ Refresh</button>
      </div>

      {/* Pending pickups */}
      <div className="section-div">
        <span className="section-div-label c-orange">
          Pending Pickups ({pending.length})
        </span>
        <div className="section-div-line" />
      </div>

      <div className="table-card mb-24">
        {pending.length === 0 ? (
          <div className="empty-state"><p>No pending pickups — all clear ✓</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>REF</th>
                <th>Item</th>
                <th>Txn REF</th>
                <th>Buyer</th>
                <th>Date</th>
                <th>Action</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map(p => (
                <tr key={p.ref}>
                  <td><span className="ref">{p.ref}</span></td>
                  <td>{p.item}</td>
                  <td><span className="ref c-muted">{p.txn_ref || '—'}</span></td>
                  <td><span className="ref c-muted">{p.buyer_ref || '—'}</span></td>
                  <td className="c-muted">{formatDate(p.date)}</td>
                  <td>
                    <button
                      className="btn btn-gold-sm"
                      onClick={() => markDone(p)}
                      disabled={marking === p.ref}
                    >
                      {marking === p.ref ? 'Updating…' : '✓ Mark Picked Up & Inspected'}
                    </button>
                  </td>
                  <td>
                    <button className="btn-icon-delete" onClick={() => handleDelete(p.ref)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Completed pickups */}
      <div className="section-div">
        <span className="section-div-label c-green">
          Completed Pickups ({completed.length})
        </span>
        <div className="section-div-line" />
      </div>

      <div className="table-card">
        {completed.length === 0 ? (
          <div className="empty-state"><p>No completed pickups yet</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>REF</th>
                <th>Item</th>
                <th>Txn REF</th>
                <th>Buyer</th>
                <th>Listed</th>
                <th>Completed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {completed.map(p => (
                <tr key={p.ref}>
                  <td><span className="ref">{p.ref}</span></td>
                  <td>{p.item}</td>
                  <td><span className="ref c-muted">{p.txn_ref || '—'}</span></td>
                  <td><span className="ref c-muted">{p.buyer_ref || '—'}</span></td>
                  <td className="c-muted">{formatDate(p.date)}</td>
                  <td>
                    <span className="badge badge-green">{formatDate(p.completed_date)}</span>
                  </td>
                  <td>
                    <button className="btn-icon-delete" onClick={() => handleDelete(p.ref)}>✕</button>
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
