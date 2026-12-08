import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { COURSES, MMD_CENTRES } from '../config.js';
import { notifyEnquiry } from '../mailer.js';
import { toStudentDto, coverUrl } from '../util.js';

const router = Router();

/* ---------- Passed students (public) ----------
   GET /api/students?home=1&limit=12
   GET /api/students?course=slug&q=name&page=1                         */
router.get('/students', async (req, res) => {
  const where = ['photo IS NOT NULL'];
  const args = [];
  const course = String(req.query.course ?? '');
  const q = String(req.query.q ?? '').trim().slice(0, 80);
  if (req.query.home === '1') where.push('show_home = 1');
  if (COURSES[course]) { where.push('course = ?'); args.push(course); }
  if (q) { where.push('name LIKE ?'); args.push(`%${q}%`); }
  const sqlWhere = where.length ? ` WHERE ${where.join(' AND ')}` : '';

  const perPage = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 48);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const offset = (page - 1) * perPage;

  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM students${sqlWhere}`, args);
  // LIMIT/OFFSET are validated integers, safe to inline
  const rows = await query(
    `SELECT id, name, course, centre, passed_on, photo, quote FROM students${sqlWhere}
     ORDER BY created_at DESC, id DESC LIMIT ${perPage} OFFSET ${offset}`,
    args
  );
  res.json({ students: rows.map(toStudentDto), total, page, pages: Math.max(1, Math.ceil(total / perPage)) });
});

/* ---------- Enquiry forms (hero + contact) ---------- */
const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { ok: false, message: 'Too many enquiries from your connection. Please call us instead.' },
});

router.post('/enquiries', enquiryLimiter, async (req, res) => {
  const b = req.body ?? {};
  // honeypot: bots fill the hidden "website" field
  if (b.website) return res.json({ ok: true, message: 'Thank you! We will call you shortly.' });

  const source = b.source === 'hero' ? 'hero' : 'contact';
  const name = String(b.name ?? '').trim();
  const phone = String(b.phone ?? '').trim();
  const email = String(b.email ?? '').trim();
  const course = String(b.course ?? '');
  const centre = MMD_CENTRES.includes(b.centre) ? b.centre : null;
  const mode = ['Online', 'In person'].includes(b.mode) ? b.mode : null;
  const message = String(b.message ?? '').trim().slice(0, 2000) || null;

  const errors = {};
  if (!name || name.length > 120) errors.name = 'Enter your name.';
  if (!/^[0-9+\s-]{10,20}$/.test(phone)) errors.phone = 'Enter a valid phone number.';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email.';
  if (!COURSES[course]) errors.course = 'Choose a course.';
  if (Object.keys(errors).length) {
    return res.status(422).json({ ok: false, message: 'Please check the highlighted fields.', errors });
  }

  await query(
    `INSERT INTO enquiries (source, name, phone, email, course, centre, mode, message, ip)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [source, name, phone, email || null, course, centre, mode, message, req.ip]
  );
  notifyEnquiry({ source, name, phone, email, course: COURSES[course], centre, mode, message }).catch((e) =>
    console.warn('Email alert failed:', e.message)
  );

  res.json({ ok: true, message: `Thank you, ${name.split(' ')[0]}! Our team will call you shortly about ${COURSES[course]}.` });
});

/* ---------- Blog (published posts only) ---------- */
const postSummary = (p) => ({
  id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt, cover: coverUrl(p.cover), published_at: p.published_at,
});

router.get('/posts', async (req, res) => {
  const perPage = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 30);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [{ total }] = await query("SELECT COUNT(*) AS total FROM posts WHERE status = 'published'");
  const rows = await query(
    `SELECT id, title, slug, excerpt, cover, published_at FROM posts WHERE status = 'published'
     ORDER BY published_at DESC, id DESC LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`
  );
  res.json({ posts: rows.map(postSummary), total, page, pages: Math.max(1, Math.ceil(total / perPage)) });
});

router.get('/posts/:slug', async (req, res) => {
  const [p] = await query("SELECT * FROM posts WHERE slug = ? AND status = 'published'", [String(req.params.slug)]);
  if (!p) return res.status(404).json({ error: 'Post not found.' });
  const more = await query(
    "SELECT id, title, slug, excerpt, cover, published_at FROM posts WHERE status = 'published' AND id <> ? ORDER BY published_at DESC LIMIT 3",
    [p.id]
  );
  res.json({ post: { ...postSummary(p), content: p.content, updated_at: p.updated_at }, more: more.map(postSummary) });
});

export default router;
