import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context';
import { LogoMark } from './Logo';

export const Logo = ({ to = '/' }) => <Link to={to} className="logo"><LogoMark size={40} /><span className="wm">ROAMDINE</span></Link>;
export const Modal = ({ title, onClose, wide, children }) => (
  <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div className={'box' + (wide ? ' wide' : '')}><div className="row between"><h3>{title}</h3><button className="btn sm" onClick={onClose}>✕</button></div>{children}</div>
  </div>
);
export const Field = ({ label, children }) => <div className="field"><label>{label}</label>{children}</div>;
export const Stat = ({ label, value, icon }) => <div className="card stat"><span>{icon} {label}</span><b>{value ?? '–'}</b></div>;
export const Badge = ({ s }) => <span className={'badge ' + s}>{s}</span>;
export const Msg = ({ m }) => (m ? <div className={'alert ' + (m.t || 'bad')}>{m.text || m}</div> : null);

export function Protected({ role }) {
  const { user, ready } = useAuth(), loc = useLocation();
  if (!ready) return <div className="wrap section">Loading…</div>;
  if (!user) return <Navigate to={role === 'admin' ? '/admin/login' : role === 'owner' ? '/owner/login' : '/login'} state={{ from: loc.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function FormModal({ title, fields, initial = {}, onSave, onClose }) {
  const [v, setV] = useState(initial), [m, setM] = useState(null);
  const save = async () => { try { await onSave(v); onClose(); } catch (e) { setM(e.response?.data?.message || e.message); } };
  return (
    <Modal title={title} onClose={onClose}>
      {fields.map((f) => (
        <Field key={f.k} label={f.l}>
          {f.options ? <select value={v[f.k] ?? ''} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
            : f.type === 'textarea' ? <textarea rows={3} value={v[f.k] ?? ''} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />
            : <input type={f.type || 'text'} value={v[f.k] ?? ''} onChange={(e) => setV({ ...v, [f.k]: f.type === 'number' ? +e.target.value : e.target.value })} />}
        </Field>
      ))}
      <Msg m={m} /><button className="btn dark" onClick={save}>Save</button>
    </Modal>
  );
}

// Sidebar + topbar shell used by both Owner and Admin dashboards
export function Panel({ base, items, search, children }) {
  const { user, logout } = useAuth(), nav = useNavigate(), [open, setOpen] = useState(false), loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const out = () => { logout(); nav(base === '/admin' ? '/admin/login' : '/owner/login'); };
  return (
    <div className="panel">
      <aside className={'side ' + (open ? 'open' : '')}>
        <Logo to={base} />
        {items.map(([to, label, ic]) => <NavLink key={to} to={base + to} end={to === ''}>{ic} {label}</NavLink>)}
        <button onClick={out}>🚪 Logout</button>
      </aside>
      <div className="main">
        <div className="top">
          <button className="btn sm burger" onClick={() => setOpen(!open)}>☰</button>
          
          {/* {search && <input className="search" placeholder="Search users, restaurants, bookings…" onKeyDown={(e) => e.key === 'Enter' && nav(`${base}/${e.target.value.match(/^RD/i) ? 'bookings' : 'restaurants'}?q=${encodeURIComponent(e.target.value)}`)} />} */}
          <span className="grow" />
          {search && <span title="Notifications" style={{ fontSize: '1.3rem', position: 'relative' }}>🔔<i style={{ position: 'absolute', right: -2, top: 0, width: 9, height: 9, background: 'var(--bad)', borderRadius: '50%' }} /></span>}
          <Link to={base + '/profile'} className="row"><b>{user?.name}</b><span className="badge">{user?.role}</span></Link>
        </div>
        {children || <Outlet />}
      </div>
    </div>
  );
}
