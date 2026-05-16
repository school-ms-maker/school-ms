const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');

// All student routes are protected
router.use(authMiddleware);

// ─── GET /api/students ───────────────────────────────────
// Get all students (with optional search)
router.get('/', async (req, res) => {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';

    const [rows] = await db.query(
      `SELECT * FROM students
       WHERE name LIKE ? OR father_name LIKE ? OR phone LIKE ? OR class LIKE ?
       ORDER BY created_at DESC`,
      [search, search, search, search]
    );

    res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    console.error('Get students error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
});

// ─── GET /api/students/:id ────────────────────────────────
// Get single student
router.get('/:id', param('id').isInt(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });

  try {
    const [rows] = await db.query('SELECT * FROM students WHERE id = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Get student error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch student' });
  }
});

// ─── POST /api/students ───────────────────────────────────
// Add new student
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
    body('father_name').trim().notEmpty().withMessage('Father name is required').isLength({ max: 150 }),
    body('phone')
      .trim()
      .notEmpty()
      .withMessage('Phone is required')
      .matches(/^[0-9+\-() ]{7,20}$/)
      .withMessage('Invalid phone number'),
    body('class').trim().notEmpty().withMessage('Class is required').isLength({ max: 50 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, father_name, phone, class: studentClass } = req.body;

    try {
      const [result] = await db.query(
        'INSERT INTO students (name, father_name, phone, class) VALUES (?, ?, ?, ?)',
        [name, father_name, phone, studentClass]
      );

      const [newStudent] = await db.query('SELECT * FROM students WHERE id = ?', [result.insertId]);

      res.status(201).json({
        success: true,
        message: 'Student added successfully',
        data: newStudent[0],
      });
    } catch (err) {
      console.error('Add student error:', err);
      res.status(500).json({ success: false, message: 'Failed to add student' });
    }
  }
);

// ─── PUT /api/students/:id ────────────────────────────────
// Update student
router.put(
  '/:id',
  [
    param('id').isInt(),
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 150 }),
    body('father_name').trim().notEmpty().withMessage('Father name is required').isLength({ max: 150 }),
    body('phone')
      .trim()
      .notEmpty()
      .withMessage('Phone is required')
      .matches(/^[0-9+\-() ]{7,20}$/)
      .withMessage('Invalid phone number'),
    body('class').trim().notEmpty().withMessage('Class is required').isLength({ max: 50 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, father_name, phone, class: studentClass } = req.body;

    try {
      const [check] = await db.query('SELECT id FROM students WHERE id = ?', [req.params.id]);
      if (check.length === 0) {
        return res.status(404).json({ success: false, message: 'Student not found' });
      }

      await db.query(
        'UPDATE students SET name = ?, father_name = ?, phone = ?, class = ? WHERE id = ?',
        [name, father_name, phone, studentClass, req.params.id]
      );

      const [updated] = await db.query('SELECT * FROM students WHERE id = ?', [req.params.id]);

      res.json({
        success: true,
        message: 'Student updated successfully',
        data: updated[0],
      });
    } catch (err) {
      console.error('Update student error:', err);
      res.status(500).json({ success: false, message: 'Failed to update student' });
    }
  }
);

// ─── DELETE /api/students/:id ─────────────────────────────
// Delete student
router.delete('/:id', param('id').isInt(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });

  try {
    const [check] = await db.query('SELECT id FROM students WHERE id = ?', [req.params.id]);
    if (check.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);

    res.json({ success: true, message: 'Student deleted successfully' });
  } catch (err) {
    console.error('Delete student error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete student' });
  }
});

// ─── GET /api/students/stats/summary ─────────────────────
router.get('/stats/summary', async (req, res) => {
  try {
    const [[{ totalStudents }]]  = await db.query('SELECT COUNT(*) as totalStudents FROM students');
    const [[{ totalTeachers }]]  = await db.query('SELECT COUNT(*) as totalTeachers FROM teachers');
    const [[{ totalCollected }]] = await db.query("SELECT COALESCE(SUM(amount),0) as totalCollected FROM fees WHERE status='Paid'");
    const [[{ totalPending }]]   = await db.query("SELECT COALESCE(SUM(amount),0) as totalPending FROM fees WHERE status='Unpaid'");
    const [[{ totalExams }]]     = await db.query('SELECT COUNT(*) as totalExams FROM exams');
    const [[{ todayPresent }]]   = await db.query("SELECT COUNT(*) as todayPresent FROM attendance WHERE date=CURDATE() AND status='Present'");
    const [[{ todayTotal }]]     = await db.query("SELECT COUNT(*) as todayTotal FROM attendance WHERE date=CURDATE()");
    const attendancePct = todayTotal > 0 ? Math.round((todayPresent / todayTotal) * 100) : null;
    res.json({
      success: true,
      data: { totalStudents, totalTeachers, totalCollected, totalPending, totalExams, attendancePct }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to get stats' });
  }
});

module.exports = router;
