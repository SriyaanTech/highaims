import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { AdminPage } from './AdminLayout.jsx';
import { useAdmin } from './AdminContext.jsx';

export default function BlogAdmin() {
  const { notify } = useAdmin();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const [rows, setRows] = useState(null);

  const load = () => api(`/admin/posts${status ? `?status=${status}` : ''}`).then((d) => setRows(d.posts)).catch((e) => notify('error', e.message));
  useEffect(() => { load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePublish = async (p) => {
    try {
      const r = await api(`/admin/posts/${p.id}/status`, { method: 'PATCH' });
      notify('success', r.status === 'published' ? `“${p.title}” is now live.` : `“${p.title}” moved to drafts.`);
      load();
    } catch (e) { notify('error', e.message); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.title}”? This cannot be undone.`)) return;
    try {
      await api(`/admin/posts/${p.id}`, { method: 'DELETE' });
      notify('success', 'Post deleted.');
      load();
    } catch (e) { notify('error', e.message); }
  };

  return (
    <AdminPage title="Blog" actions={<Link className="btn btn--primary" to="/admin/blog/new">+ New post</Link>}>
      <div className="toolbar">
        <div className="seg">
          <button type="button" className={!status ? 'active' : ''} onClick={() => setParams({})}>All</button>
          <button type="button" className={status === 'published' ? 'active' : ''} onClick={() => setParams({ status: 'published' })}>Published</button>
          <button type="button" className={status === 'draft' ? 'active' : ''} onClick={() => setParams({ status: 'draft' })}>Drafts</button>
        </div>
      </div>

      <div className="card card--flush">
        {rows === null ? (
          <div className="empty-state"><p>Loading…</p></div>
        ) : rows.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Post</th><th>Status</th><th>Date</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="person">
                        {p.cover ? <img src={p.cover} alt="" className="post-thumb" /> : <span className="avatar post-thumb">✎</span>}
                        <div>
                          <strong>{p.title}</strong><br />
                          <small className="muted clip">/blog/{p.slug}</small>
                        </div>
                      </div>
                    </td>
                    <td data-label="Status">{p.status === 'published' ? <span className="tag tag--ok">Published</span> : <span className="tag">Draft</span>}</td>
                    <td data-label="Date">{formatDate(p.published_at || p.created_at, { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="right nowrap">
                      {p.status === 'published' && <a className="btn btn--sm btn--ghost" href={`/blog/${p.slug}`} target="_blank" rel="noreferrer">View</a>}{' '}
                      <Link className="btn btn--sm" to={`/admin/blog/${p.id}`}>Edit</Link>{' '}
                      <button className="btn btn--sm" onClick={() => togglePublish(p)}>{p.status === 'published' ? 'Unpublish' : 'Publish'}</button>{' '}
                      <button className="btn btn--sm btn--danger" onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No posts yet.</p>
            <Link className="btn btn--primary" to="/admin/blog/new">+ Write your first post</Link>
          </div>
        )}
      </div>
    </AdminPage>
  );
}
