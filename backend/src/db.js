import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'data.sqlite');
export const db = new Database(dbPath);

export async function query(text, params = []) {
  // very small SQL mapper for SELECT vs run
  const trimmed = text.trim().toUpperCase();
  const stmt = db.prepare(text);
  if (trimmed.startsWith('SELECT')) {
    const rows = stmt.all(params);
    return { rows, rowCount: rows.length };
  }
  const info = stmt.run(params);
  return { rows: [], rowCount: info.changes, lastID: info.lastInsertRowid };
}


