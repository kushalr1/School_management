import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { body, param, validationResult } from 'express-validator';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, unique + ext);
  },
});

const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'image/jpg'];
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Invalid file type'));
  },
});

router.get('/:studentId', param('studentId').isInt(), async (req, res) => {
  const { studentId } = req.params;
  if (req.user.role === 'teacher') {
    const own = await query('SELECT s.id FROM students s JOIN classes c ON s.class_id=c.id WHERE s.id=? AND c.teacher=?', [studentId, req.user.username]);
    if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
  }
  const result = await query('SELECT id, student_id, name, type, description, size, uploaded_by, upload_date, file_path FROM documents WHERE student_id=? ORDER BY upload_date DESC', [studentId]);
  res.json(result.rows);
});

router.post(
  '/:studentId',
  param('studentId').isInt(),
  upload.array('files', 10),
  body('type').isString().trim(),
  body('description').optional().isString().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { studentId } = req.params;
    const { type, description } = req.body;
    const uploaded_by = req.user.username;
    if (req.user.role === 'teacher') {
      const own = await query('SELECT s.id FROM students s JOIN classes c ON s.class_id=c.id WHERE s.id=? AND c.teacher=?', [studentId, req.user.username]);
      if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
    }

    if (!req.files || !req.files.length) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const results = [];
    for (const file of req.files) {
      const ins = await query(
        'INSERT INTO documents(student_id, name, type, description, size, uploaded_by, file_path) VALUES(?,?,?,?,?,?,?)',
        [studentId, file.originalname, type, description || null, file.size, uploaded_by, path.join('uploads', path.basename(file.path))]
      );
      const row = await query('SELECT id, student_id, name, type, description, size, uploaded_by, upload_date, file_path FROM documents WHERE id=?', [ins.lastID]);
      results.push(row.rows[0]);
    }

    res.status(201).json(results);
  }
);

router.delete('/:id', param('id').isInt(), async (req, res) => {
  const { id } = req.params;
  // Ensure teacher owns the student's class
  if (req.user.role === 'teacher') {
    const own = await query('SELECT d.id FROM documents d JOIN students s ON d.student_id=s.id JOIN classes c ON s.class_id=c.id WHERE d.id=? AND c.teacher=?', [id, req.user.username]);
    if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
  }
  const fileRow = await query('SELECT file_path FROM documents WHERE id=?', [id]);
  await query('DELETE FROM documents WHERE id=?', [id]);
  const fp = fileRow.rows[0]?.file_path;
  if (fp) {
    const filePath = path.join(__dirname, '..', fp);
    fs.unlink(filePath, () => {});
  }
  res.status(204).end();
});

export default router;


