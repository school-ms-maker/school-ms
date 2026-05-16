const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// GET /api/fees?month=&year=&status=&search=
router.get('/', async (req, res) => {
  try {
    const { month, year, status, search } = req.query;
    let query = `
      SELECT f.*, s.name AS student_name, s.class, s.father_name
      FROM fees f
      JOIN students s ON s.id = f.student_id
      WHERE 1=1
    `;
    const params = [];
    if (month)  { query += ' AND f.month = ?';  params.push(month); }
    if (year)   { query += ' AND f.year = ?';   params.push(year); }
    if (status) { query += ' AND f.status = ?'; params.push(status); }
    if (search) {
      query += ' AND (s.name LIKE ? OR s.class LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY f.year DESC, FIELD(f.month, ' + MONTHS.map(() => '?').join(',') + '), s.name ASC';
    params.push(...MONTHS);

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch fees' });
  }
});

// GET /api/fees/student/:id — all fees for a student
router.get('/student/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [fees] = await db.query(
      `SELECT f.*, s.name AS student_name, s.class
       FROM fees f JOIN students s ON s.id = f.student_id
       WHERE f.student_id = ?
       ORDER BY f.year DESC, FIELD(f.month, ${MONTHS.map(() => '?').join(',')})`,
      [req.params.id, ...MONTHS]
    );
    const [payments] = await db.query(
      'SELECT * FROM payments WHERE student_id = ? ORDER BY payment_date DESC',
      [req.params.id]
    );
    res.json({ success: true, data: { fees, payments } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch student fees' });
  }
});

// POST /api/fees — create fee record(s)
// Can generate for all students in a class for a month, or single
router.post('/', [
  body('month').notEmpty().isIn(MONTHS).withMessage('Valid month required'),
  body('year').isInt({ min: 2000, max: 2100 }).withMessage('Valid year required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be positive'),
  body('student_ids').isArray({ min: 1 }).withMessage('At least one student required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { month, year, amount, student_ids } = req.body;
  try {
    let created = 0, skipped = 0;
    for (const sid of student_ids) {
      try {
        await db.query(
          'INSERT INTO fees (student_id, amount, month, year, status) VALUES (?, ?, ?, ?, "Unpaid")',
          [sid, amount, month, year]
        );
        created++;
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') skipped++;
        else throw e;
      }
    }
    res.status(201).json({
      success: true,
      message: `Created ${created} fee record(s). ${skipped ? skipped + ' already existed (skipped).' : ''}`
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to create fees' });
  }
});

// PUT /api/fees/:id/pay — mark fee as paid and record payment
router.put('/:id/pay', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [rows] = await db.query('SELECT * FROM fees WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Fee record not found' });
    const fee = rows[0];
    if (fee.status === 'Paid') return res.status(400).json({ success: false, message: 'Fee already marked as paid' });

    const payDate = new Date().toISOString().split('T')[0];
    await db.query('UPDATE fees SET status="Paid" WHERE id=?', [req.params.id]);
    await db.query(
      'INSERT INTO payments (fee_id, student_id, amount, payment_date) VALUES (?, ?, ?, ?)',
      [fee.id, fee.student_id, fee.amount, payDate]
    );
    res.json({ success: true, message: 'Fee marked as paid' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to mark fee as paid' });
  }
});

// PUT /api/fees/:id/unpay — revert fee to unpaid
router.put('/:id/unpay', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [rows] = await db.query('SELECT * FROM fees WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Fee record not found' });
    await db.query('UPDATE fees SET status="Unpaid" WHERE id=?', [req.params.id]);
    await db.query('DELETE FROM payments WHERE fee_id=?', [req.params.id]);
    res.json({ success: true, message: 'Fee reverted to unpaid' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to revert fee' });
  }
});

// DELETE /api/fees/:id
router.delete('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [check] = await db.query('SELECT id FROM fees WHERE id = ?', [req.params.id]);
    if (!check.length) return res.status(404).json({ success: false, message: 'Fee not found' });
    await db.query('DELETE FROM fees WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Fee record deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete fee' });
  }
});

// GET /api/fees/students-list — students dropdown for fee assignment
router.get('/students-list', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name, class FROM students ORDER BY class, name');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch students' });
  }
});

module.exports = router;
