import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { config } from '../config.js';
import { requireReadyAdmin } from '../middleware/auth.js';
import { coverUrl, saveBlogCover, deleteBlogCover, slugify, UserError } from '../util.js';

const router = Router();
router.use(requireReadyAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 1 },
});

const toDto = (p) => ({ ...p, cover: coverUrl(p.cover) });

/** Makes a slug unique by adding -2, -3 … if needed. */
async function uniqueSlug(base, exceptId = 0) {
  let slug = base;
  for (let i = 2; ; i++) {
    const [row] = await query('SELECT id FROM posts WHERE slug = ? AND id <> ?', [slug, exceptId]);
    if (!row) return slug;
    slug = `${base}-${i}`.slice(0, 220);
  }
}

function readBody(body) {
  const title = String(body.title ?? '').trim();
  const content = String(body.content ?? '').trim();
  const excerpt = String(body.excerpt ?? '').trim().slice(0, 400) || null;
  const status = body.status === 'published' ? 'published' : 'draft';
  if (!title || title.length > 200) throw new UserError('Enter a title (max 200 characters).');
  if (!content) throw new UserError('Write some content for the post.');
  const slugIn = String(body.slug ?? '').trim();
  return { title, content, excerpt, status, slugBase: slugify(slugIn || title) };
}

router.get('/', async (req, res) => {
  const where = ['draft', 'published'].includes(req.query.status) ? ' WHERE status = ?' : '';
  const rows = await query(
    `SELECT id, title, slug, excerpt, cover, status, published_at, created_at, updated_at FROM posts${where}
     ORDER BY COALESCE(published_at, created_at) DESC, id DESC`,
    where ? [req.query.status] : []
  );
  res.json({ posts: rows.map(toDto) });
});

router.get('/:id', async (req, res) => {
  const [p] = await query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  if (!p) return res.status(404).json({ error: 'Post not found.' });
  res.json({ post: toDto(p) });
});

router.post('/', upload.single('cover'), async (req, res) => {
  const b = readBody(req.body);
  const slug = await uniqueSlug(b.slugBase);
  const cover = req.file ? await saveBlogCover(req.file.buffer) : null;
  const r = await query(
    'INSERT INTO posts (title, slug, excerpt, content, cover, status, published_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [b.title, slug, b.excerpt, b.content, cover, b.status, b.status === 'published' ? new Date() : null]
  );
  res.status(201).json({ id: r.insertId, slug });
});

router.put('/:id', upload.single('cover'), async (req, res) => {
  const [existing] = await query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Post not found.' });
  const b = readBody(req.body);
  const slug = await uniqueSlug(b.slugBase, existing.id);
  let cover = existing.cover;
  if (req.file) cover = await saveBlogCover(req.file.buffer);
  else if (req.body.remove_cover === '1') cover = null;
  // keep the original publish date; set it the first time a post is published
  const publishedAt = b.status === 'published' ? existing.published_at || new Date() : existing.published_at;
  await query(
    'UPDATE posts SET title = ?, slug = ?, excerpt = ?, content = ?, cover = ?, status = ?, published_at = ? WHERE id = ?',
    [b.title, slug, b.excerpt, b.content, cover, b.status, publishedAt, existing.id]
  );
  if (existing.cover && existing.cover !== cover) await deleteBlogCover(existing.cover);
  res.json({ ok: true, slug });
});

router.patch('/:id/status', async (req, res) => {
  const [p] = await query('SELECT status, published_at FROM posts WHERE id = ?', [req.params.id]);
  if (!p) return res.status(404).json({ error: 'Post not found.' });
  const status = p.status === 'published' ? 'draft' : 'published';
  await query('UPDATE posts SET status = ?, published_at = ? WHERE id = ?', [
    status, status === 'published' ? p.published_at || new Date() : p.published_at, req.params.id,
  ]);
  res.json({ status });
});

router.delete('/:id', async (req, res) => {
  const [p] = await query('SELECT cover FROM posts WHERE id = ?', [req.params.id]);
  if (!p) return res.status(404).json({ error: 'Post not found.' });
  await query('DELETE FROM posts WHERE id = ?', [req.params.id]);
  await deleteBlogCover(p.cover);
  res.json({ ok: true });
});

export default router;
