import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { UPLOAD_DIR, BLOG_UPLOAD_DIR } from './config.js';

/** Public URL for a stored image. Full https links (stock photos) are passed through. */
function fileUrl(file, folder) {
  if (!file) return null;
  if (/^https:\/\//.test(file)) return file;
  return `/uploads/${folder}/${encodeURIComponent(file)}`;
}
export const photoUrl = (file) => fileUrl(file, 'students');
export const coverUrl = (file) => fileUrl(file, 'blog');

export function toStudentDto(s) {
  return {
    id: s.id,
    name: s.name,
    course: s.course,
    centre: s.centre,
    passed_on: s.passed_on,
    photo: photoUrl(s.photo),
    quote: s.quote,
    ...(s.show_home !== undefined ? { show_home: !!s.show_home } : {}),
    ...(s.created_at ? { created_at: s.created_at } : {}),
  };
}

/**
 * Validate an uploaded image and save it as a JPG that keeps its original shape
 * (no cropping), scaled down to fit maxW x maxH. Returns the file name.
 */
async function saveImage(buffer, dir, maxW, maxH) {
  let meta;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw new UserError('That file is not a valid image.');
  }
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) {
    throw new UserError('Image must be a JPG, PNG or WEBP file.');
  }
  await fs.mkdir(dir, { recursive: true });
  const name = `${crypto.randomBytes(12).toString('hex')}.jpg`;
  await sharp(buffer)
    .rotate() // respect phone camera orientation
    .resize(maxW, maxH, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(dir, name));
  return name;
}

export const saveStudentPhoto = (buffer) => saveImage(buffer, UPLOAD_DIR, 1400, 1800);
export const saveBlogCover = (buffer) => saveImage(buffer, BLOG_UPLOAD_DIR, 1800, 1200);

async function deleteFile(dir, file) {
  if (file && /^[a-f0-9]{24}\.jpg$/.test(file)) {
    await fs.unlink(path.join(dir, file)).catch(() => {});
  }
}
export const deleteStudentPhoto = (file) => deleteFile(UPLOAD_DIR, file);
export const deleteBlogCover = (file) => deleteFile(BLOG_UPLOAD_DIR, file);

/** "MEO Class 1: Top 10 Oral Questions!" -> "meo-class-1-top-10-oral-questions" */
export function slugify(text) {
  return (
    String(text)
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 200) || 'post'
  );
}

/** Errors whose message is safe to show to the user. */
export class UserError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
