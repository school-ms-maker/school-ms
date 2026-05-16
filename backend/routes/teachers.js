const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/teachers
router.get('/', async (req, res) => {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const [rows] = await db.query(
      `SELECT * FROM teachers WHERE name LIKE ? OR subject LIKE ? OR phone LIKE ? ORDER BY created_at DESC`,
      [search, search, search]
    );
    res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch teachers' });
  }
});

// GET /api/teachers/:id
router.get('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [rows] = await db.query('SELECT * FROM teachers WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Teacher not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch teacher' });
  }
});

// POST /api/teachers
router.post('/', [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
  body('subject').trim().notEmpty().withMessage('Subject is required').isLength({ max: 100 }),
  body('phone').trim().notEmpty().withMessage('Phone is required').matches(/^[0-9+\-() ]{7,20}$/).withMessage('Invalid phone number'),
  body('salary').isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  const { name, subject, phone, salary } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO teachers (name, subject, phone, salary) VALUES (?, ?, ?, ?)',
      [name, subject, phone, salary]
    );
    const [row] = await db.query('SELECT * FROM teachers WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Teacher added successfully', data: row[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to add teacher' });
  }
});

// PUT /api/teachers/:id
router.put('/:id', [
  param('id').isInt(),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required').matches(/^[0-9+\-() ]{7,20}$/).withMessage('Invalid phone number'),
  body('salary').isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  const { name, subject, phone, salary } = req.body;
  try {
    const [check] = await db.query('SELECT id FROM teachers WHERE id = ?', [req.params.id]);
    if (!check.length) return res.status(404).json({ success: false, message: 'Teacher not found' });
    await db.query('UPDATE teachers SET name=?, subject=?, phone=?, salary=? WHERE id=?', [name, subject, phone, salary, req.params.id]);
    const [row] = await db.query('SELECT * FROM teachers WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Teacher updated successfully', data: row[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update teacher' });
  }
});

// DELETE /api/teachers/:id
router.delete('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [check] = await db.query('SELECT id FROM teachers WHERE id = ?', [req.params.id]);
    if (!check.length) return res.status(404).json({ success: false, message: 'Teacher not found' });
    await db.query('DELETE FROM teachers WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Teacher deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete teacher' });
  }
});

module.exports = router;
