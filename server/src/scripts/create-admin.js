/* Create a new admin or reset an admin's password.
   Usage:  npm run create-admin -- <username> <password>               */
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 8) {
  console.log('Usage: npm run create-admin -- <username> <password (min 8 chars)>');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
await pool.execute(
  `INSERT INTO admins (username, password_hash, must_change_password) VALUES (?, ?, 0)
   ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), must_change_password = 0`,
  [username, hash]
);
console.log(`✓ Admin "${username}" saved. You can log in now.`);
await pool.end();
