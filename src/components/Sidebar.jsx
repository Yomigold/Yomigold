const ICONS = {
  dashboard:    '◈',
  transactions: '⇄',
  pickups:      '◎',
  sellers:      '◆',
  buyers:       '◇',
  expenses:     '△',
  pnl:          '◉',
}

export default function Sidebar({ modules, activeModule, onNavigate, onSignOut }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">Ledgr</div>
        <div className="sidebar-subtitle">SGD Accounting</div>
      </div>

      <nav className="sidebar-nav">
        {modules.map(mod => (
          <div
            key={mod.id}
            className={`nav-item ${activeModule === mod.id ? 'active' : ''}`}
            onClick={() => onNavigate(mod.id)}
          >
            <span className="nav-icon">{ICONS[mod.id]}</span>
            <span>{mod.label}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="btn-signout" onClick={onSignOut}>
          <span>↩</span>
          <span>Sign Out</span>
        </button>
        <div className="sidebar-tagline">Structure First Scale Second</div>
      </div>
    </aside>
  )
}
