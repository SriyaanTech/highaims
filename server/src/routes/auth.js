import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { requireAdmin, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// 5 failed login attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many failed attempts. Please wait 15 minutes and try again.' },
});

router.post('/login', loginLimiter, async (req, res) => {
  const username = String(req.body?.username ?? '').trim();
  const password = String(req.body?.password ?? '');
  if (!username || !password) return res.status(400).json({ error: 'Enter your username and password.' });

  const rows = await query('SELECT * FROM admins WHERE username = ?', [username]);
  const admin = rows[0];
  // compare even when the user does not exist, so timing doesn't reveal valid usernames
  const ok = await bcrypt.compare(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !ok) return res.status(401).json({ error: 'Wrong username or password.' });

  setAuthCookie(res, admin);
  res.json({ admin: { id: admin.id, username: admin.username, must_change_password: !!admin.must_change_password } });
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ admin: { ...req.admin, must_change_password: !!req.admin.must_change_password } });
});

router.post('/password', requireAdmin, async (req, res) => {
  const current = String(req.body?.current ?? '');
  const next = String(req.body?.next ?? '');
  if (next.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  if (next === 'Admin@12345') return res.status(400).json({ error: 'Please choose a password different from the default one.' });

  const [row] = await query('SELECT password_hash FROM admins WHERE id = ?', [req.admin.id]);
  if (!row || !(await bcrypt.compare(current, row.password_hash))) {
    return res.status(400).json({ error: 'Current password is wrong.' });
  }
  const hash = await bcrypt.hash(next, 12);
  await query('UPDATE admins SET password_hash = ?, must_change_password = 0 WHERE id = ?', [hash, req.admin.id]);
  setAuthCookie(res, req.admin); // fresh token
  res.json({ ok: true });
});

export default router;
