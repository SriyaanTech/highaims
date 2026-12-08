import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, formatDate } from '../api.js';
import { AdminPage } from './AdminLayout.jsx';
import { useAdmin } from './AdminContext.jsx';

const MAX_MB = 3;
const MAX_FILES = 20;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/* Passed students = images only. Upload many at once, switch each on/off for the home page. */
export default function Students() {
  const { notify } = useAdmin();
  const [params, setParams] = useSearchParams();
  const filter = params.get('home') ?? '';
  const [rows, setRows] = useState(null);
  const [queue, setQueue] = useState([]); // [{ file, url, error }]
  const [showHome, setShowHome] = useState(true);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const picker = useRef(null);
  const replacer = useRef(null);
  const replaceId = useRef(null);

  const load = () =>
    api(`/admin/students${filter ? `?home=${filter}` : ''}`).then((d) => setRows(d.students)).catch((e) => notify('error', e.message));
  useEffect(() => { load(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => queue.forEach((q) => URL.revokeObjectURL(q.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  const addFiles = (fileList) => {
    const files = [...fileList];
    setQueue((q) => {
      const next = [...q];
      for (const f of files) {
        if (next.length >= MAX_FILES) break;
        let error = '';
        if (!TYPES.includes(f.type)) error = 'Not a JPG, PNG or WEBP image';
        else if (f.size > MAX_MB * 1024 * 1024) error = `Larger than ${MAX_MB} MB`;
        next.push({ file: f, url: URL.createObjectURL(f), error });
      }
      return next;
    });
  };

  const removeFromQueue = (k) =>
    setQueue((q) => {
      URL.revokeObjectURL(q[k].url);
      return q.filter((_, i) => i !== k);
    });

  const upload = async () => {
    const good = queue.filter((q) => !q.error);
    if (!good.length) return;
    const fd = new FormData();
    good.forEach((q) => fd.append('photos', q.file));
    fd.append('show_home', showHome ? '1' : '0');
    setBusy(true);
    try {
      const r = await api('/admin/students', { method: 'POST', form: fd });
      queue.forEach((q) => URL.revokeObjectURL(q.url));
      setQueue([]);
      const skippedMsg = r.skipped?.length ? ` Skipped ${r.skipped.length} file${r.skipped.length === 1 ? '' : 's'} that ${r.skipped.length === 1 ? "isn't a real image" : "aren't real images"}: ${r.skipped.join(', ')}.` : '';
      notify(r.skipped?.length ? 'error' : 'success', `${r.added} image${r.added === 1 ? '' : 's'} added${showHome ? ' and shown on the home page' : ''}.${skippedMsg}`);
      load();
    } catch (e) {
      notify('error', e.message);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (s) => {
    try {
      const r = await api(`/admin/students/${s.id}/home`, { method: 'PATCH' });
      setRows((rs) => rs.map((x) => (x.id === s.id ? { ...x, show_home: r.show_home } : x)));
    } catch (e) { notify('error', e.message); }
  };

  const remove = async (s) => {
    if (!window.confirm('Delete this image? This cannot be undone.')) return;
    try {
      await api(`/admin/students/${s.id}`, { method: 'DELETE' });
      setRows((rs) => rs.filter((x) => x.id !== s.id));
      notify('success', 'Image deleted.');
    } catch (e) { notify('error', e.message); }
  };

  const startReplace = (s) => {
    replaceId.current = s.id;
    replacer.current?.click();
  };
  const doReplace = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !replaceId.current) return;
    if (f.size > MAX_MB * 1024 * 1024) return notify('error', `That image is larger than ${MAX_MB} MB.`);
    const fd = new FormData();
    fd.append('photo', f);
    try {
      await api(`/admin/students/${replaceId.current}`, { method: 'PUT', form: fd });
      notify('success', 'Image replaced.');
      load();
    } catch (err) { notify('error', err.message); }
  };

  const goodCount = queue.filter((q) => !q.error).length;

  return (
    <AdminPage title="Passed Students">
      {/* ---------- Upload ---------- */}
      <section className="card">
        <div
          className={`dropzone${drag ? ' is-drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
          onClick={() => picker.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && picker.current?.click()}
        >
          <span className="dropzone__icon">⬆</span>
          <strong>Click to choose images, or drag them here</strong>
          <small className="muted">JPG, PNG or WEBP · up to {MAX_MB} MB each · up to {MAX_FILES} at a time. Images keep their original shape.</small>
          <input ref={picker} type="file" accept={TYPES.join(',')} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
        </div>

        {queue.length > 0 && (
          <>
            <div className="thumb-grid thumb-grid--queue">
              {queue.map((q, k) => (
                <div key={q.url} className={`thumb${q.error ? ' thumb--error' : ''}`}>
                  <img src={q.url} alt="" />
                  {q.error && <span className="thumb__err">{q.error}</span>}
                  <button className="thumb__x" onClick={() => removeFromQueue(k)} aria-label="Remove">×</button>
                </div>
              ))}
            </div>
            <div className="upload-bar">
              <label className="check"><input type="checkbox" checked={showHome} onChange={(e) => setShowHome(e.target.checked)} /> Show on the home page</label>
              <div className="actions">
                <button className="btn btn--ghost" onClick={() => { queue.forEach((q) => URL.revokeObjectURL(q.url)); setQueue([]); }} disabled={busy}>Clear</button>
                <button className="btn btn--primary" onClick={upload} disabled={busy || !goodCount}>
                  {busy ? 'Uploading…' : `Upload ${goodCount} image${goodCount === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* ---------- Existing ---------- */}
      <div className="toolbar" style={{ marginTop: '1.6rem' }}>
        <div className="seg">
          <button type="button" className={!filter ? 'active' : ''} onClick={() => setParams({})}>All</button>
          <button type="button" className={filter === '1' ? 'active' : ''} onClick={() => setParams({ home: '1' })}>On home page</button>
          <button type="button" className={filter === '0' ? 'active' : ''} onClick={() => setParams({ home: '0' })}>Hidden</button>
        </div>
        {rows && <span className="muted">{rows.length} image{rows.length === 1 ? '' : 's'}</span>}
      </div>

      <input ref={replacer} type="file" accept={TYPES.join(',')} hidden onChange={doReplace} />

      {rows === null ? (
        <div className="card empty-state"><p>Loading…</p></div>
      ) : rows.length ? (
        <div className="thumb-grid">
          {rows.map((s) => (
            <div key={s.id} className={`thumb thumb--card${s.show_home ? '' : ' thumb--off'}`}>
              {s.photo ? (
                <a href={s.photo} target="_blank" rel="noreferrer">
                  <img src={s.photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.replaceWith(Object.assign(document.createElement('div'), { className: 'thumb__none', textContent: 'Image unavailable' })); }} />
                </a>
              ) : <div className="thumb__none">No image</div>}
              <div className="thumb__bar">
                <label className="thumb__home" title="Show on home page">
                  <button className={`switch${s.show_home ? ' on' : ''}`} aria-pressed={s.show_home} onClick={() => toggle(s)}><span /></button>
                  <small>{s.show_home ? 'Home' : 'Hidden'}</small>
                </label>
                <div className="thumb__actions">
                  <button className="btn btn--sm" onClick={() => startReplace(s)} title="Replace image">Replace</button>
                  <button className="btn btn--sm btn--danger" onClick={() => remove(s)}>Delete</button>
                </div>
              </div>
              {s.created_at && <small className="thumb__date muted">Added {formatDate(s.created_at, { day: '2-digit', month: 'short', year: 'numeric' })}</small>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty-state"><p>No images yet. Upload your first passed-student image above.</p></div>
      )}
      <p className="muted small">Images switched to “Home” appear in the <strong>Our Achievers</strong> slider on the home page (latest 12). All images appear on the Achievers page, newest first.</p>
    </AdminPage>
  );
}
