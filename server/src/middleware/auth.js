import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';

export const COOKIE_NAME = 'hatc_admin';
const MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours

export function setAuthCookie(res, admin) {
  const token = jwt.sign({ sub: admin.id }, config.jwtSecret, { expiresIn: '8h' });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProd,
    maxAge: MAX_AGE_MS,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/', sameSite: 'strict', secure: config.isProd, httpOnly: true });
}

/** Protects admin routes. Adds req.admin = { id, username, must_change_password }. */
export async function requireAdmin(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: 'Please log in.' });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const rows = await query('SELECT id, username, must_change_password FROM admins WHERE id = ?', [payload.sub]);
    if (!rows.length) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Please log in.' });
    }
    req.admin = rows[0];
    next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Your session expired. Please log in again.' });
  }
}

/** Admin routes that need the default password to be changed first. */
export const requireReadyAdmin = [
  requireAdmin,
  (req, res, next) => {
    if (req.admin.must_change_password) {
      return res.status(403).json({ error: 'Please change the default password first.', mustChangePassword: true });
    }
    next();
  },
];
