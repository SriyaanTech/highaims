import mysql from 'mysql2/promise';
import { config } from './config.js';

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: true, // return DATE/DATETIME as plain strings
});

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function checkDb() {
  try {
    await pool.query('SELECT 1 FROM admins LIMIT 1');
    console.log(`✓ Connected to MySQL database "${config.db.database}"`);
  } catch (err) {
    console.error('✗ Database problem:', err.code || err.message);
    if (err.code === 'ER_NO_SUCH_TABLE') {
      console.error('  → Import database/schema.sql in phpMyAdmin first.');
    } else if (err.code === 'ER_BAD_DB_ERROR') {
      console.error(`  → Create the database "${config.db.database}" in phpMyAdmin, then import database/schema.sql.`);
    } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('  → Check DB_USER / DB_PASSWORD in server/.env.');
    } else if (err.code === 'ECONNREFUSED') {
      console.error('  → MySQL is not running. Start it (e.g. XAMPP → MySQL → Start).');
    }
  }
}
