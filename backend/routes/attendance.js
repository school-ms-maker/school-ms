const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

// GET /api/attendance?date=YYYY-MM-DD&class=ClassName
// Returns students with their attendance status for the given date
router.get('/', async (req, res) => {
  try {
    const { date, class: cls } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'Date is required' });

    let query = `
      SELECT s.id, s.name, s.class,
             COALESCE(a.status, 'Not Marked') AS status,
             a.id AS attendance_id
      FROM students s
      LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
    `;
    const params = [date];

    if (cls && cls !== 'all') {
      query += ' WHERE s.class = ?';
      params.push(cls);
    }
    query += ' ORDER BY s.name ASC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
  }
});

// GET /api/attendance/history?student_id=&from=&to=
router.get('/history', async (req, res) => {
  try {
    const { student_id, from, to, class: cls } = req.query;
    let query = `
      SELECT a.*, s.name AS student_name, s.class
      FROM attendance a
      JOIN students s ON s.id = a.student_id
      WHERE 1=1
    `;
    const params = [];

    if (student_id) { query += ' AND a.student_id = ?'; params.push(student_id); }
    if (from)       { query += ' AND a.date >= ?';       params.push(from); }
    if (to)         { query += ' AND a.date <= ?';       params.push(to); }
    if (cls && cls !== 'all') { query += ' AND s.class = ?'; params.push(cls); }

    query += ' ORDER BY a.date DESC, s.name ASC LIMIT 500';

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch attendance history' });
  }
});

// POST /api/attendance — save/update bulk attendance for a date
// Body: { date, records: [{ student_id, status }] }
router.post('/', [
  body('date').isDate().withMessage('Valid date is required'),
  body('records').isArray({ min: 1 }).withMessage('Records array required'),
  body('records.*.student_id').isInt().withMessage('Invalid student_id'),
  body('records.*.status').isIn(['Present', 'Absent']).withMessage('Status must be Present or Absent'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { date, records } = req.body;
  try {
    // Use INSERT ... ON DUPLICATE KEY UPDATE for upsert
    const values = records.map(r => [r.student_id, date, r.status]);
    await db.query(
      `INSERT INTO attendance (student_id, date, status)
       VALUES ?
       ON DUPLICATE KEY UPDATE status = VALUES(status)`,
      [values]
    );
    res.json({ success: true, message: `Attendance saved for ${records.length} students on ${date}` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to save attendance' });
  }
});

// GET /api/attendance/classes — get distinct classes for dropdown
router.get('/classes', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT DISTINCT class FROM students ORDER BY class ASC');
    res.json({ success: true, data: rows.map(r => r.class) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch classes' });
  }
});

module.exports = router;
