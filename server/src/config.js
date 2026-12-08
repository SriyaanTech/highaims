import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(__dirname, '..');
export const UPLOAD_DIR = path.join(ROOT, 'uploads', 'students');
export const BLOG_UPLOAD_DIR = path.join(ROOT, 'uploads', 'blog');
export const CLIENT_DIST = path.resolve(ROOT, '..', 'client', 'dist');

export const config = {
  port: Number(process.env.PORT) || 5000,
  isProd: process.env.NODE_ENV === 'production',
  jwtSecret: process.env.JWT_SECRET || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'highaims',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''), // Gmail app passwords are shown with spaces
    notify: process.env.NOTIFY_EMAIL || '',
    from: process.env.MAIL_FROM || process.env.SMTP_USER || '',
  },
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 3,
};

if (!config.jwtSecret || config.jwtSecret.startsWith('change-this')) {
  if (config.isProd) {
    console.error('JWT_SECRET is not set in .env. Refusing to start in production.');
    process.exit(1);
  }
  config.jwtSecret = 'dev-only-secret-do-not-use-in-production';
  console.warn('⚠  JWT_SECRET not set: using a development secret. Set it in .env before going live.');
}

/* Courses and MMD centres (must match client/src/data/courses.js) */
export const COURSES = {
  'preparing-meo-class-1': 'MEO Class 1 Preparation',
  'preparing-meo-class-2': 'MEO Class 2 Preparation',
  'preparing-meo-class-4': 'MEO Class 4 Preparation',
  'eto-coaching-classes': 'ETO Coaching Classes',
  'uk-preparatory-coaching': 'UK Preparatory Coaching',
};
export const MMD_CENTRES = ['Mumbai', 'Noida', 'Chennai', 'Kochi', 'Kolkata', 'Delhi'];
