import ProfileAvatar from '../common/ProfileAvatar.jsx';
import formatValue from '../../utils/formatValue.js';

export default function AppLayout({ session, page, sections, onNavigate, onLogout, notice, children, assetUrl }) {
  const currentLabel = sections.find(([key]) => key === page)?.[1] || 'Espace';
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand-lockup"><span className="brand-mark">IE</span><div><strong>Immobilier</strong><small>ERP GESTION</small></div></div><div className="workspace-label">ESPACE DE TRAVAIL</div><nav className="nav">{sections.map(([key, label]) => <button key={key} className={page === key ? 'active' : ''} onClick={() => onNavigate(key)}>{label}</button>)}</nav><div className="sidebar-footer"><span className="status-dot" /> Service opérationnel <button className="logout" onClick={onLogout}>Quitter</button></div></aside>
    <main className="main"><header className="topbar"><div><p className="eyebrow">PILOTAGE IMMOBILIER</p><h1>{currentLabel}</h1></div><div className="user-chip"><ProfileAvatar user={session} assetUrl={assetUrl} /><span><strong>{session.firstName || 'Administrateur'}</strong><small>{formatValue(session.role)}</small></span></div></header>{notice && <div className={`notice ${notice.type}`}>{notice.message}</div>}{children}</main>
  </div>;
}
