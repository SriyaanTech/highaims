import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { COURSES, config } from '../config.js';
import { requireReadyAdmin } from '../middleware/auth.js';
import { toStudentDto, saveStudentPhoto, deleteStudentPhoto, UserError } from '../util.js';

const router = Router();
router.use(requireReadyAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 20 },
});

/* ---------- Dashboard ---------- */
router.get('/stats', async (req, res) => {
  const [[s], [h], [e], [u], [p]] = await Promise.all([
    query('SELECT COUNT(*) AS n FROM students'),
    query('SELECT COUNT(*) AS n FROM students WHERE show_home = 1'),
    query('SELECT COUNT(*) AS n FROM enquiries'),
    query('SELECT COUNT(*) AS n FROM enquiries WHERE is_read = 0'),
    query("SELECT COUNT(*) AS n FROM posts WHERE status = 'published'"),
  ]);
  const latestEnquiries = await query('SELECT id, source, name, phone, course, is_read, created_at FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 6');
  const latestStudents = await query('SELECT * FROM students WHERE photo IS NOT NULL ORDER BY created_at DESC, id DESC LIMIT 8');
  res.json({
    students: s.n, onHome: h.n, enquiries: e.n, unread: u.n, posts: p.n,
    latestEnquiries: latestEnquiries.map((r) => ({ ...r, is_read: !!r.is_read })),
    latestStudents: latestStudents.map(toStudentDto),
  });
});

/* ---------- Passed students (image only) ---------- */
const isOn = (v) => ['1', 'true', 'on', true, 1].includes(v);

router.get('/students', async (req, res) => {
  const where = req.query.home === '1' ? ' WHERE show_home = 1' : req.query.home === '0' ? ' WHERE show_home = 0' : '';
  const rows = await query(`SELECT * FROM students${where} ORDER BY created_at DESC, id DESC`);
  res.json({ students: rows.map(toStudentDto) });
});

router.get('/students/:id', async (req, res) => {
  const [row] = await query('SELECT * FROM students WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Not found.' });
  res.json({ student: toStudentDto(row) });
});

/* Upload one or more images at once (field name "photos"). Each image becomes one entry. */
router.post('/students', upload.array('photos', 20), async (req, res) => {
  if (!req.files?.length) throw new UserError('Choose at least one image.');
  const showHome = req.body.show_home === undefined ? 1 : isOn(req.body.show_home) ? 1 : 0;
  // save the good images, skip (and report) any that aren't real images
  const saved = [];
  const skipped = [];
  for (const f of req.files) {
    try {
      saved.push(await saveStudentPhoto(f.buffer));
    } catch (err) {
      if (!(err instanceof UserError)) throw err;
      skipped.push(f.originalname);
    }
  }
  if (!saved.length) throw new UserError('None of the files are valid images (JPG, PNG or WEBP).');
  for (const photo of saved) {
    await query('INSERT INTO students (photo, show_home) VALUES (?, ?)', [photo, showHome]);
  }
  res.status(201).json({ added: saved.length, skipped });
});

/* Replace the image and/or change home-page visibility */
router.put('/students/:id', upload.single('photo'), async (req, res) => {
  const [existing] = await query('SELECT * FROM students WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Not found.' });
  const photo = req.file ? await saveStudentPhoto(req.file.buffer) : existing.photo;
  const showHome = req.body.show_home === undefined ? existing.show_home : isOn(req.body.show_home) ? 1 : 0;
  await query('UPDATE students SET photo = ?, show_home = ? WHERE id = ?', [photo, showHome, existing.id]);
  if (existing.photo && existing.photo !== photo) await deleteStudentPhoto(existing.photo);
  res.json({ ok: true });
});

router.patch('/students/:id/home', async (req, res) => {
  const r = await query('UPDATE students SET show_home = 1 - show_home WHERE id = ?', [req.params.id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Not found.' });
  const [row] = await query('SELECT show_home FROM students WHERE id = ?', [req.params.id]);
  res.json({ show_home: !!row.show_home });
});

router.delete('/students/:id', async (req, res) => {
  const [row] = await query('SELECT photo FROM students WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Not found.' });
  await query('DELETE FROM students WHERE id = ?', [req.params.id]);
  await deleteStudentPhoto(row.photo);
  res.json({ ok: true });
});

/* ---------- Enquiries ---------- */
function enquiryFilter(qs) {
  const where = [];
  const args = [];
  if (['hero', 'contact'].includes(qs.source)) { where.push('source = ?'); args.push(qs.source); }
  if (qs.status === 'unread') where.push('is_read = 0');
  if (qs.status === 'read') where.push('is_read = 1');
  const q = String(qs.q ?? '').trim();
  if (q) { where.push('(name LIKE ? OR phone LIKE ? OR email LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  return { sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', args };
}

router.get('/enquiries', async (req, res) => {
  const { sql, args } = enquiryFilter(req.query);
  const perPage = 30;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [{ total }] = await query(`SELECT COUNT(*) AS total FROM enquiries${sql}`, args);
  const rows = await query(
    `SELECT * FROM enquiries${sql} ORDER BY created_at DESC, id DESC LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`,
    args
  );
  res.json({
    enquiries: rows.map(({ ip, ...r }) => ({ ...r, is_read: !!r.is_read, course_name: COURSES[r.course] || r.course })),
    total, page, pages: Math.max(1, Math.ceil(total / perPage)),
  });
});

router.patch('/enquiries/:id', async (req, res) => {
  const isRead = req.body?.is_read ? 1 : 0;
  await query('UPDATE enquiries SET is_read = ? WHERE id = ?', [isRead, req.params.id]);
  res.json({ ok: true });
});

router.post('/enquiries/read-all', async (req, res) => {
  await query('UPDATE enquiries SET is_read = 1 WHERE is_read = 0');
  res.json({ ok: true });
});

router.delete('/enquiries/:id', async (req, res) => {
  await query('DELETE FROM enquiries WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/enquiries/export.csv', async (req, res) => {
  const { sql, args } = enquiryFilter(req.query);
  const rows = await query(`SELECT * FROM enquiries${sql} ORDER BY created_at DESC`, args);
  const cell = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ['Date', 'Form', 'Name', 'Phone', 'Email', 'Course', 'MMD centre', 'Mode', 'Message', 'Status'];
  const lines = rows.map((r) =>
    [r.created_at, r.source, r.name, r.phone, r.email, COURSES[r.course] || r.course, r.centre, r.mode, r.message, r.is_read ? 'Read' : 'New']
      .map(cell).join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('﻿' + [header.map(cell).join(','), ...lines].join('\r\n'));
});

export default router;
