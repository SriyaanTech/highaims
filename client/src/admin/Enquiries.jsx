import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { AdminPage } from './AdminLayout.jsx';
import { useAdmin } from './AdminContext.jsx';

export default function Enquiries() {
  const { notify, setUnread } = useAdmin();
  const [params, setParams] = useSearchParams();
  const source = params.get('source') ?? '';
  const status = params.get('status') ?? '';
  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [data, setData] = useState(null);

  const qs = (over = {}) => {
    const p = { source, status, q: params.get('q') ?? '', ...over };
    return new URLSearchParams(Object.entries(p).filter(([, v]) => v));
  };
  const setFilter = (over) => setParams(qs({ page: '', ...over }));

  const load = () => {
    api(`/admin/enquiries?${qs({ page: String(page) })}`).then(setData).catch((e) => notify('error', e.message));
  };
  useEffect(load, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshUnread = () => api('/admin/stats').then((s) => setUnread(s.unread)).catch(() => {});

  const setRead = async (r, isRead) => {
    try {
      await api(`/admin/enquiries/${r.id}`, { method: 'PATCH', body: { is_read: isRead } });
      setData((d) => ({ ...d, enquiries: d.enquiries.map((x) => (x.id === r.id ? { ...x, is_read: isRead } : x)) }));
      refreshUnread();
    } catch (e) { notify('error', e.message); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete this enquiry from ${r.name}?`)) return;
    try {
      await api(`/admin/enquiries/${r.id}`, { method: 'DELETE' });
      notify('success', 'Enquiry deleted.');
      load();
      refreshUnread();
    } catch (e) { notify('error', e.message); }
  };

  const readAll = async () => {
    await api('/admin/enquiries/read-all', { method: 'POST' });
    notify('success', 'All enquiries marked as read.');
    load();
    refreshUnread();
  };

  const seg = (key, val, label, cur) => (
    <button type="button" className={cur === val ? 'active' : ''} onClick={() => setFilter({ [key]: val })}>{label}</button>
  );

  return (
    <AdminPage
      title="Enquiries"
      actions={<>
        <a className="btn btn--ghost" href={`/api/admin/enquiries/export.csv?${qs()}`}>⬇ Export CSV</a>
        <button className="btn" onClick={readAll}>Mark all read</button>
      </>}
    >
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); setFilter({ q: q.trim() }); }}>
        <div className="seg">{seg('source', '', 'All forms', source)}{seg('source', 'hero', 'Hero form', source)}{seg('source', 'contact', 'Contact form', source)}</div>
        <div className="seg">{seg('status', '', 'Any', status)}{seg('status', 'unread', 'New', status)}{seg('status', 'read', 'Read', status)}</div>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone or email…" />
        <button className="btn">Search</button>
      </form>

      {data === null ? (
        <div className="card empty-state"><p>Loading…</p></div>
      ) : data.enquiries.length ? (
        <>
          <div className="enq-list">
            {data.enquiries.map((r) => (
              <details key={r.id} className={`enq${r.is_read ? '' : ' enq--new'}`} onToggle={(e) => e.currentTarget.open && !r.is_read && setRead(r, true)}>
                <summary>
                  <span className="enq__dot" aria-hidden="true" />
                  <span className="enq__name"><strong>{r.name}</strong><small>{r.course_name}</small></span>
                  <span className={`tag tag--${r.source}`}>{r.source === 'hero' ? 'Hero form' : 'Contact form'}</span>
                  <span className="enq__phone">{r.phone}</span>
                  <span className="enq__date muted">{formatDate(r.created_at, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </summary>
                <div className="enq__body">
                  <dl>
                    <dt>Phone</dt><dd><a href={`tel:${r.phone}`}>{r.phone}</a> · <a href={`https://wa.me/${r.phone.replace(/\D+/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a></dd>
                    <dt>Email</dt><dd>{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : '—'}</dd>
                    <dt>Course</dt><dd>{r.course_name}</dd>
                    <dt>MMD centre</dt><dd>{r.centre || '—'}</dd>
                    <dt>Mode</dt><dd>{r.mode || '—'}</dd>
                    <dt>Message</dt><dd className="pre">{r.message || '—'}</dd>
                  </dl>
                  <div className="actions">
                    <button className="btn btn--sm" onClick={() => setRead(r, !r.is_read)}>{r.is_read ? 'Mark as new' : 'Mark as read'}</button>
                    <button className="btn btn--sm btn--danger" onClick={() => remove(r)}>Delete</button>
                  </div>
                </div>
              </details>
            ))}
          </div>
          {data.pages > 1 && (
            <nav className="pager">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                <a key={n} href="#" className={n === page ? 'active' : ''} onClick={(e) => { e.preventDefault(); setParams(qs({ page: String(n) })); }}>{n}</a>
              ))}
            </nav>
          )}
        </>
      ) : (
        <div className="card empty-state"><p>No enquiries match.</p></div>
      )}
    </AdminPage>
  );
}
