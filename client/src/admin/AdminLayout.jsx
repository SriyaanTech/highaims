import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from './AdminContext.jsx';
import { api } from '../api.js';
import { SITE } from '../data/site.js';

const MENU = [
  ['/admin', 'Dashboard', '◧', true],
  ['/admin/students', 'Passed Students', '🎓'],
  ['/admin/blog', 'Blog', '✎'],
  ['/admin/enquiries', 'Enquiries', '✉'],
  ['/admin/password', 'Change Password', '🔑'],
];

/** Page header used by every admin screen. */
export function AdminPage({ title, actions, children }) {
  useEffect(() => { document.title = `${title} · ${SITE.short} Admin`; }, [title]);
  return (
    <>
      <header className="topbar">
        <button className="menu-btn" aria-label="Menu" onClick={() => window.dispatchEvent(new Event('hatc:menu'))}>☰</button>
        <h1>{title}</h1>
        <div className="topbar__actions">{actions}</div>
      </header>
      <div className="content">
        <Flash />
        {children}
      </div>
    </>
  );
}

function Flash() {
  const { flash, setFlash } = useAdmin();
  const { pathname } = useLocation();
  const [shownOn, setShownOn] = useState(pathname);
  useEffect(() => { if (flash) setShownOn(pathname); }, [flash]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 5000);
    return () => clearTimeout(t);
  }, [flash, setFlash]);
  if (!flash || shownOn !== pathname) return null;
  return <div className={`alert alert--${flash.type}`} role="status">{flash.msg}</div>;
}

export default function AdminLayout() {
  const { admin, logout, unread, setUnread } = useAdmin();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const t = () => setMenuOpen((o) => !o);
    window.addEventListener('hatc:menu', t);
    return () => window.removeEventListener('hatc:menu', t);
  }, []);
  useEffect(() => {
    if (admin && !admin.must_change_password) {
      api('/admin/stats').then((s) => setUnread(s.unread)).catch(() => {});
    }
  }, [admin, pathname, setUnread]);

  if (admin === undefined) return <div className="admin"><div className="auth"><p style={{ color: '#fff' }}>Loading…</p></div></div>;
  if (admin === null) return <Navigate to="/admin/login" replace state={{ from: pathname }} />;
  if (admin.must_change_password && pathname !== '/admin/password') return <Navigate to="/admin/password" replace />;

  return (
    <div className="admin">
      <div className="layout">
        <aside className={`sidebar${menuOpen ? ' open' : ''}`}>
          <Link to="/admin" className="sidebar__brand">
            <img src="/logo.png" alt="" />
            <span><strong>{SITE.short}</strong> Admin</span>
          </Link>
          <nav>
            {MENU.map(([to, label, icon, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive || (to !== '/admin' && pathname.startsWith(to)) ? 'active' : '')}>
                <span className="ico">{icon}</span>{label}
                {to === '/admin/enquiries' && unread > 0 && <span className="badge">{unread}</span>}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__foot">
            <a href="/" target="_blank" rel="noreferrer">↗ View website</a>
            <button onClick={async () => { await logout(); navigate('/admin/login'); }}>⎋ Log out ({admin.username})</button>
          </div>
        </aside>
        <div className="main" onClick={() => menuOpen && setMenuOpen(false)}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
