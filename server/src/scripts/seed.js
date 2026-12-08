/* Loads the sample data (example passed-student images, enquiries and blog posts).
   Usage:  npm run seed      (same as importing the files in phpMyAdmin)
   Safe to run more than once: it only adds what is missing. */
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config, ROOT } from '../config.js';

const dbDir = path.resolve(ROOT, '..', 'database');
const read = (f) => fs.readFileSync(path.join(dbDir, f), 'utf8');
let conn;
try {
  conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
} catch (err) {
  console.error('✗ Could not connect to MySQL:', err.code || err.message);
  console.error('  → Check that MySQL is running and DB_USER / DB_PASSWORD / DB_NAME in server/.env are correct.');
  process.exit(1);
}

try {
  const [[{ n: students }]] = await conn.query("SELECT COUNT(*) AS n FROM students WHERE photo LIKE 'https://images.unsplash.com/%'");
  if (students === 0) {
    await conn.query(read('sample-data.sql'));
    console.log('✓ Sample data added: 12 passed-student images, 6 enquiries and 3 blog posts.');
  } else {
    const [[{ n: posts }]] = await conn.query("SELECT COUNT(*) AS n FROM posts WHERE slug LIKE 'sample-%'");
    if (posts === 0) {
      await conn.query(read('sample-blog.sql'));
      console.log('✓ Sample blog posts added (3).');
    } else {
      console.log('Sample data is already loaded. Nothing to do.');
    }
  }
  console.log('  Remember to delete the sample items before the site goes live.');
} catch (err) {
  if (err.code === 'ER_NO_SUCH_TABLE') {
    console.error('✗ A table is missing. Import database/update-2026-12-blog.sql (existing database) or schema.sql (new database) first.');
  } else {
    console.error('✗', err.message);
  }
  process.exitCode = 1;
} finally {
  await conn.end();
}
