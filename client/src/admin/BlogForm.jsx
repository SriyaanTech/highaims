import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { AdminPage } from './AdminLayout.jsx';
import { useAdmin } from './AdminContext.jsx';
import Markdown from '../components/Markdown.jsx';

const MAX_MB = 3;
const blank = { title: '', slug: '', excerpt: '', content: '', status: 'draft', cover: null };

const slugify = (t) =>
  t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 200);

export default function BlogForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useAdmin();
  const [v, setV] = useState(blank);
  const [slugTouched, setSlugTouched] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [tab, setTab] = useState('write');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const editor = useRef(null);

  useEffect(() => {
    if (!isEdit) return;
    api(`/admin/posts/${id}`)
      .then((d) => { setV({ ...blank, ...d.post, excerpt: d.post.excerpt ?? '' }); setSlugTouched(true); })
      .catch((e) => { notify('error', e.message); navigate('/admin/blog'); })
      .finally(() => setLoading(false));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const set = (k) => (e) => {
    const val = e.target.value;
    setV((s) => ({ ...s, [k]: val, ...(k === 'title' && !slugTouched ? { slug: slugify(val) } : {}) }));
  };

  const pickCover = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) return setError(`Cover image is larger than ${MAX_MB} MB.`);
    setError('');
    setFile(f);
    setRemoveCover(false);
    setPreview(URL.createObjectURL(f));
  };

  /* Toolbar: wraps the selected text, or inserts at the start of the line */
  const format = (kind) => {
    const ta = editor.current;
    if (!ta) return;
    const { selectionStart: a, selectionEnd: b, value } = ta;
    const sel = value.slice(a, b);
    let insert = sel;
    let lineStart = value.lastIndexOf('\n', a - 1) + 1;
    let next = value;
    let cursor = b;
    if (kind === 'bold' || kind === 'italic') {
      const mark = kind === 'bold' ? '**' : '*';
      insert = `${mark}${sel || (kind === 'bold' ? 'bold text' : 'italic text')}${mark}`;
      next = value.slice(0, a) + insert + value.slice(b);
      cursor = a + insert.length;
    } else if (kind === 'link') {
      const url = window.prompt('Link address (e.g. https://… or /contact):', 'https://');
      if (!url) return;
      insert = `[${sel || 'link text'}](${url.trim()})`;
      next = value.slice(0, a) + insert + value.slice(b);
      cursor = a + insert.length;
    } else {
      const prefix = { h2: '## ', h3: '### ', ul: '- ', ol: '1. ', quote: '> ' }[kind];
      next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
      cursor = b + prefix.length;
    }
    setV((s) => ({ ...s, content: next }));
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(cursor, cursor); });
  };

  const save = async (status) => {
    setError('');
    if (!v.title.trim()) return setError('Enter a title.');
    if (!v.content.trim()) return setError('Write some content for the post.');
    const fd = new FormData();
    fd.append('title', v.title.trim());
    fd.append('slug', v.slug.trim());
    fd.append('excerpt', v.excerpt.trim());
    fd.append('content', v.content);
    fd.append('status', status);
    if (file) fd.append('cover', file);
    if (removeCover) fd.append('remove_cover', '1');
    setBusy(true);
    try {
      if (isEdit) await api(`/admin/posts/${id}`, { method: 'PUT', form: fd });
      else await api('/admin/posts', { method: 'POST', form: fd });
      notify('success', status === 'published' ? `“${v.title}” is published.` : `“${v.title}” saved as a draft.`);
      navigate('/admin/blog');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const shownCover = preview || (!removeCover && v.cover);

  return (
    <AdminPage title={isEdit ? 'Edit post' : 'New post'} actions={<Link className="btn btn--ghost" to="/admin/blog">← All posts</Link>}>
      {error && <div className="alert alert--error">{error}</div>}
      {loading ? <div className="card"><p className="muted">Loading…</p></div> : (
        <div className="blog-form">
          <div className="card stack">
            <label>Title *<input value={v.title} onChange={set('title')} maxLength={200} placeholder="e.g. 5 habits that help you clear your CoC orals" /></label>
            <label>Web address
              <div className="slug-field"><span>/blog/</span><input value={v.slug} onChange={(e) => { setSlugTouched(true); setV((s) => ({ ...s, slug: slugify(e.target.value) })); }} placeholder="made-from-the-title" /></div>
            </label>
            <label>Short summary (shown on the blog cards)
              <textarea rows={2} maxLength={400} value={v.excerpt} onChange={set('excerpt')} placeholder="One or two sentences about the post." />
            </label>

            <div className="editor">
              <div className="editor__bar">
                <div className="seg">
                  <button type="button" className={tab === 'write' ? 'active' : ''} onClick={() => setTab('write')}>Write</button>
                  <button type="button" className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Preview</button>
                </div>
                {tab === 'write' && (
                  <div className="editor__tools">
                    <button type="button" onClick={() => format('h2')} title="Heading">H2</button>
                    <button type="button" onClick={() => format('h3')} title="Small heading">H3</button>
                    <button type="button" onClick={() => format('bold')} title="Bold"><b>B</b></button>
                    <button type="button" onClick={() => format('italic')} title="Italic"><i>I</i></button>
                    <button type="button" onClick={() => format('ul')} title="Bullet list">• List</button>
                    <button type="button" onClick={() => format('ol')} title="Numbered list">1. List</button>
                    <button type="button" onClick={() => format('quote')} title="Quote">❝</button>
                    <button type="button" onClick={() => format('link')} title="Link">🔗 Link</button>
                  </div>
                )}
              </div>
              {tab === 'write' ? (
                <textarea
                  ref={editor}
                  className="editor__area"
                  rows={18}
                  value={v.content}
                  onChange={set('content')}
                  placeholder={'Write your post here.\n\n## A heading\n\nA paragraph with **bold** text.\n\n- A bullet point\n- Another one'}
                />
              ) : (
                <div className="editor__preview site">{v.content.trim() ? <Markdown text={v.content} /> : <p className="muted">Nothing to preview yet.</p>}</div>
              )}
              <small className="muted">Tip: leave an empty line between paragraphs.</small>
            </div>
          </div>

          <aside className="stack">
            <div className="card stack">
              <h3 className="side-title">Publish</h3>
              <p className="muted small" style={{ marginTop: 0 }}>Status: <strong>{v.status === 'published' ? 'Published' : 'Draft'}</strong></p>
              <button className="btn btn--primary btn--block" disabled={busy} onClick={() => save('published')}>{busy ? 'Saving…' : v.status === 'published' ? 'Update post' : 'Publish now'}</button>
              <button className="btn btn--block" disabled={busy} onClick={() => save('draft')}>{v.status === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
            </div>
            <div className="card stack">
              <h3 className="side-title">Cover image</h3>
              <div className="cover-preview">{shownCover ? <img src={shownCover} alt="" /> : <span>No cover image</span>}</div>
              <label className="btn btn--ghost btn--block">
                {shownCover ? 'Change image' : 'Upload image'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickCover} />
              </label>
              {v.cover && !file && <label className="check"><input type="checkbox" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} /> Remove cover</label>}
              <small className="muted">Wide images work best (e.g. 1600 × 900). Up to {MAX_MB} MB.</small>
            </div>
          </aside>
        </div>
      )}
    </AdminPage>
  );
}
