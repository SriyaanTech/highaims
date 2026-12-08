import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { config, UPLOAD_DIR, BLOG_UPLOAD_DIR, CLIENT_DIST } from './config.js';
import { checkDb } from './db.js';
import { verifyMail } from './mailer.js';
import { UserError } from './util.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import blogAdminRoutes from './routes/blog-admin.js';

const app = express();
app.set('trust proxy', 1); // correct client IPs behind Nginx / cPanel proxy

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://images.unsplash.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

/* ---------- API ---------- */
app.use('/api/auth', authRoutes);
app.use('/api/admin/posts', blogAdminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

/* ---------- Uploaded photos ---------- */
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(BLOG_UPLOAD_DIR, { recursive: true });
app.use('/uploads/students', express.static(UPLOAD_DIR, { maxAge: '30d', index: false, dotfiles: 'deny' }));
app.use('/uploads/blog', express.static(BLOG_UPLOAD_DIR, { maxAge: '30d', index: false, dotfiles: 'deny' }));

/* ---------- React app (production build) ---------- */
if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
  app.use(express.static(CLIENT_DIST, { index: false, maxAge: '7d' }));
  app.get('/{*splat}', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('/', (req, res) =>
    res.send('API is running. In development, open the React app at http://localhost:5173 (run "npm run dev" in client/).')
  );
}

/* ---------- Errors ---------- */
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof UserError) return res.status(err.status).json({ error: err.message });
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `Photo is larger than ${config.maxUploadMb} MB.` : 'Upload failed.';
    return res.status(400).json({ error: msg });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(config.port, async () => {
  console.log(`HATC server running on http://localhost:${config.port}`);
  await checkDb();
  await verifyMail();
});
