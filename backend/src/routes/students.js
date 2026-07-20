import { Router } from 'express';
import { body, param, query as q, validationResult } from 'express-validator';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

// List with pagination and search
router.get(
  '/',
  q('page').optional().isInt({ min: 1 }),
  q('pageSize').optional().isInt({ min: 1, max: 100 }),
  q('search').optional().isString().trim(),
  q('classId').optional().isInt(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 20);
    const search = req.query.search || '';
    const classId = req.query.classId || null;

    const where = [];
    const params = [];
    if (search) {
      params.push(`%${search}%`);
      where.push('(student_name LIKE ? OR student_id LIKE ?)');
      params.push(`%${search}%`);
    }
    if (classId) {
      params.push(classId);
      where.push('class_id = ?');
    }
    if (req.user.role === 'teacher') {
      params.push(req.user.username);
      where.push('class_id IN (SELECT id FROM classes WHERE teacher = ?)');
    }
    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const offset = (page - 1) * pageSize;
    const listSql = `SELECT id, student_name, student_id, class_id, created_by, created_at FROM students ${whereClause} ORDER BY created_at DESC LIMIT ${pageSize} OFFSET ${offset}`;
    const countSql = `SELECT COUNT(*) as cnt FROM students ${whereClause}`;

    const [listRes, countRes] = await Promise.all([
      query(listSql, params),
      query(countSql, params),
    ]);

    res.json({
      data: listRes.rows,
      page,
      pageSize,
      total: Number(countRes.rows[0]?.cnt || 0),
    });
  }
);

router.post(
  '/',
  body('student_name').isString().trim().isLength({ min: 1 }),
  body('student_id').isString().trim().isLength({ min: 1 }),
  body('class_id').isInt(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { student_name, student_id, class_id } = req.body;
    if (req.user.role === 'teacher') {
      const own = await query('SELECT id FROM classes WHERE id=? AND teacher=?', [class_id, req.user.username]);
      if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
    }
    const created_by = req.user.username;
    const ins = await query(
      'INSERT INTO students(student_name, student_id, class_id, created_by) VALUES(?,?,?,?)',
      [student_name, student_id, class_id, created_by]
    );
    const row = await query('SELECT id, student_name, student_id, class_id, created_by, created_at FROM students WHERE id=?', [ins.lastID]);
    res.status(201).json(row.rows[0]);
  }
);

router.put(
  '/:id',
  param('id').isInt(),
  body('student_name').isString().trim().isLength({ min: 1 }),
  body('student_id').isString().trim().isLength({ min: 1 }),
  body('class_id').isInt(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id } = req.params;
    const { student_name, student_id, class_id } = req.body;
    if (req.user.role === 'teacher') {
      const own = await query('SELECT id FROM classes WHERE id=? AND teacher=?', [class_id, req.user.username]);
      if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
    }
    await query('UPDATE students SET student_name=?, student_id=?, class_id=? WHERE id=?', [student_name, student_id, class_id, id]);
    const row = await query('SELECT id, student_name, student_id, class_id, created_by, created_at FROM students WHERE id=?', [id]);
    if (!row.rowCount) return res.status(404).json({ error: 'Not found' });
    res.json(row.rows[0]);
  }
);

router.delete('/:id', param('id').isInt(), async (req, res) => {
  const { id } = req.params;
  if (req.user.role === 'teacher') {
    const own = await query('SELECT s.id FROM students s JOIN classes c ON s.class_id=c.id WHERE s.id=? AND c.teacher=?', [id, req.user.username]);
    if (!own.rowCount) return res.status(403).json({ error: 'Forbidden' });
  }
  await query('DELETE FROM students WHERE id=?', [id]);
  res.status(204).end();
});

export default router;


