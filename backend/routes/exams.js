const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

const GRADES = (pct) => {
  if (pct >= 80) return 'A';
  if (pct >= 60) return 'B';
  if (pct >= 40) return 'C';
  return 'F';
};

// GET /api/exams — list exams, optional ?class=&type=
router.get('/', async (req, res) => {
  try {
    const { class: cls, type } = req.query;
    let q = 'SELECT * FROM exams WHERE 1=1';
    const p = [];
    if (cls)  { q += ' AND class=?';    p.push(cls); }
    if (type) { q += ' AND type=?';     p.push(type); }
    q += ' ORDER BY exam_date DESC';
    const [rows] = await db.query(q, p);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch exams' });
  }
});

// GET /api/exams/:id
router.get('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [rows] = await db.query('SELECT * FROM exams WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Exam not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch exam' });
  }
});

// POST /api/exams
router.post('/', [
  body('title').trim().notEmpty().withMessage('Title required').isLength({ max: 200 }),
  body('type').isIn(['Midterm','Final','Monthly Test','Quiz','Annual']).withMessage('Invalid exam type'),
  body('class').trim().notEmpty().withMessage('Class required'),
  body('total_marks').isInt({ min: 1 }).withMessage('Total marks must be positive'),
  body('exam_date').isDate().withMessage('Valid date required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { title, type, class: cls, total_marks, exam_date } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO exams (title, type, class, total_marks, exam_date) VALUES (?,?,?,?,?)',
      [title, type, cls, total_marks, exam_date]
    );
    const [row] = await db.query('SELECT * FROM exams WHERE id=?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Exam created', data: row[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create exam' });
  }
});

// PUT /api/exams/:id
router.put('/:id', [
  param('id').isInt(),
  body('title').trim().notEmpty(),
  body('type').isIn(['Midterm','Final','Monthly Test','Quiz','Annual']),
  body('class').trim().notEmpty(),
  body('total_marks').isInt({ min: 1 }),
  body('exam_date').isDate(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { title, type, class: cls, total_marks, exam_date } = req.body;
  try {
    const [check] = await db.query('SELECT id FROM exams WHERE id=?', [req.params.id]);
    if (!check.length) return res.status(404).json({ success: false, message: 'Exam not found' });
    await db.query(
      'UPDATE exams SET title=?, type=?, class=?, total_marks=?, exam_date=? WHERE id=?',
      [title, type, cls, total_marks, exam_date, req.params.id]
    );
    const [row] = await db.query('SELECT * FROM exams WHERE id=?', [req.params.id]);
    res.json({ success: true, message: 'Exam updated', data: row[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update exam' });
  }
});

// DELETE /api/exams/:id
router.delete('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [check] = await db.query('SELECT id FROM exams WHERE id=?', [req.params.id]);
    if (!check.length) return res.status(404).json({ success: false, message: 'Exam not found' });
    await db.query('DELETE FROM exams WHERE id=?', [req.params.id]);
    res.json({ success: true, message: 'Exam deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete exam' });
  }
});

// GET /api/exams/:id/results — get all results for exam
router.get('/:id/results', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [exam] = await db.query('SELECT * FROM exams WHERE id=?', [req.params.id]);
    if (!exam.length) return res.status(404).json({ success: false, message: 'Exam not found' });

    const [results] = await db.query(`
      SELECT r.*, s.name AS student_name, s.father_name, s.class
      FROM results r
      JOIN students s ON s.id = r.student_id
      WHERE r.exam_id = ?
      ORDER BY s.name, r.subject`, [req.params.id]);

    res.json({ success: true, exam: exam[0], data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch results' });
  }
});

// GET /api/exams/student/:id/history — full result history for one student
router.get('/student/:id/history', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    const [rows] = await db.query(`
      SELECT r.*, e.title AS exam_title, e.type AS exam_type, e.exam_date, e.class
      FROM results r
      JOIN exams e ON e.id = r.exam_id
      WHERE r.student_id = ?
      ORDER BY e.exam_date DESC, r.subject`, [req.params.id]);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch history' });
  }
});

// POST /api/exams/:id/results — save/update bulk results
// Body: { results: [{ student_id, subject, marks_obtained, total_marks }] }
router.post('/:id/results', param('id').isInt(), [
  body('results').isArray({ min: 1 }),
  body('results.*.student_id').isInt(),
  body('results.*.subject').trim().notEmpty(),
  body('results.*.marks_obtained').isInt({ min: 0 }),
  body('results.*.total_marks').isInt({ min: 1 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const examId = req.params.id;
  const { results } = req.body;
  try {
    const [examCheck] = await db.query('SELECT id FROM exams WHERE id=?', [examId]);
    if (!examCheck.length) return res.status(404).json({ success: false, message: 'Exam not found' });

    for (const r of results) {
      const marks = Math.min(r.marks_obtained, r.total_marks);
      const pct = parseFloat(((marks / r.total_marks) * 100).toFixed(2));
      const grade = GRADES(pct);
      await db.query(`
        INSERT INTO results (exam_id, student_id, subject, marks_obtained, total_marks, grade, percentage)
        VALUES (?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE
          marks_obtained=VALUES(marks_obtained),
          total_marks=VALUES(total_marks),
          grade=VALUES(grade),
          percentage=VALUES(percentage)`,
        [examId, r.student_id, r.subject, marks, r.total_marks, grade, pct]
      );
    }
    res.json({ success: true, message: `Results saved for ${results.length} entries` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to save results' });
  }
});

// GET /api/exams/stats/overview — for dashboard
router.get('/stats/overview', async (req, res) => {
  try {
    const [[{ totalExams }]] = await db.query('SELECT COUNT(*) as totalExams FROM exams');
    const [[{ totalResults }]] = await db.query('SELECT COUNT(DISTINCT exam_id) as totalResults FROM results');
    const [[{ avgPct }]] = await db.query('SELECT COALESCE(AVG(percentage),0) as avgPct FROM results');
    res.json({ success: true, data: { totalExams, totalResults, avgPercentage: parseFloat(avgPct).toFixed(1) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to get exam stats' });
  }
});

module.exports = router;
