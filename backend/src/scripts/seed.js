import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { db, query } from '../db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const schemaPath = path.join(__dirname, '..', '..', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);

  const adminHash = await bcrypt.hash('admin123', 10);
  const teacherHash = await bcrypt.hash('teacher123', 10);

  await query(
    "INSERT INTO users(username, password_hash, role) VALUES(?,?,?) ON CONFLICT(username) DO NOTHING",
    ['admin', adminHash, 'admin']
  );
  await query(
    "INSERT INTO users(username, password_hash, role) VALUES(?,?,?) ON CONFLICT(username) DO NOTHING",
    ['teacher', teacherHash, 'teacher']
  );

  console.log('Database schema applied and default users seeded.');
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });


