import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  if (req.user.role === 'teacher') {
    const result = await query(
      'SELECT id, name, description, teacher, created_at FROM classes WHERE teacher=? ORDER BY created_at DESC',
      [req.user.username]
    );
    return res.json(result.rows);
  }
  const result = await query('SELECT id, name, description, teacher, created_at FROM classes ORDER BY created_at DESC');
  res.json(result.rows);
});

router.post(
  '/',
  body('name').isString().trim().isLength({ min: 1 }),
  body('description').optional().isString().trim(),
  body('teacher').optional().isString().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    let { name, description, teacher } = req.body;
    if (req.user.role === 'teacher') {
      teacher = req.user.username; // force ownership
    }
    const ins = await query(
      'INSERT INTO classes(name, description, teacher) VALUES(?,?,?)',
      [name, description || null, teacher || null]
    );
    const row = await query('SELECT id, name, description, teacher, created_at FROM classes WHERE id=?', [ins.lastID]);
    res.status(201).json(row.rows[0]);
  }
);

router.put(
  '/:id',
  param('id').isInt(),
  body('name').isString().trim().isLength({ min: 1 }),
  body('description').optional().isString().trim(),
  body('teacher').optional().isString().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { id } = req.params;
    const { name, description, teacher } = req.body;
    if (req.user.role === 'teacher') {
      const owner = await query('SELECT id FROM classes WHERE id=? AND teacher=?', [id, req.user.username]);
      if (!owner.rowCount) return res.status(403).json({ error: 'Forbidden' });
    }
    await query('UPDATE classes SET name=?, description=?, teacher=? WHERE id=?', [name, description || null, teacher || null, id]);
    const row = await query('SELECT id, name, description, teacher, created_at FROM classes WHERE id=?', [id]);
    if (!row.rowCount) return res.status(404).json({ error: 'Not found' });
    res.json(row.rows[0]);
  }
);

router.delete('/:id', param('id').isInt(), async (req, res) => {
  const { id } = req.params;
  if (req.user.role === 'teacher') {
    const owner = await query('SELECT id FROM classes WHERE id=? AND teacher=?', [id, req.user.username]);
    if (!owner.rowCount) return res.status(403).json({ error: 'Forbidden' });
  }
  await query('DELETE FROM classes WHERE id=?', [id]);
  res.status(204).end();
});

export default router;


