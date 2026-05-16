const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const db = require('../config/db');
const auth = require('../middleware/auth');

router.use(auth);

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// GET /api/timetable?class=
router.get('/', async (req, res) => {
  try {
    const { class: cls } = req.query;
    if (!cls) return res.status(400).json({ success: false, message: 'Class is required' });

    const [rows] = await db.query(`
      SELECT t.*, te.name AS teacher_name, te.subject AS teacher_subject
      FROM timetable t
      LEFT JOIN teachers te ON te.id = t.teacher_id
      WHERE t.class = ?
      ORDER BY FIELD(t.day,${DAYS.map(()=>'?').join(',')}), t.period`,
      [cls, ...DAYS]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to fetch timetable' });
  }
});

// GET /api/timetable/classes — distinct classes
router.get('/classes', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT DISTINCT class FROM students ORDER BY class');
    res.json({ success: true, data: rows.map(r => r.class) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch classes' });
  }
});

// POST /api/timetable — add/update single slot
router.post('/', [
  body('class').trim().notEmpty(),
  body('day').isIn(DAYS).withMessage('Invalid day'),
  body('period').isInt({ min: 1, max: 8 }),
  body('subject').trim().notEmpty(),
  body('start_time').matches(/^\d{2}:\d{2}$/).withMessage('Time format HH:MM'),
  body('end_time').matches(/^\d{2}:\d{2}$/).withMessage('Time format HH:MM'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { class: cls, day, period, subject, teacher_id, start_time, end_time } = req.body;
  try {
    await db.query(`
      INSERT INTO timetable (class, day, period, subject, teacher_id, start_time, end_time)
      VALUES (?,?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE
        subject=VALUES(subject),
        teacher_id=VALUES(teacher_id),
        start_time=VALUES(start_time),
        end_time=VALUES(end_time)`,
      [cls, day, period, subject, teacher_id || null, start_time, end_time]
    );
    res.json({ success: true, message: 'Timetable slot saved' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Failed to save timetable slot' });
  }
});

// DELETE /api/timetable/:id
router.delete('/:id', param('id').isInt(), async (req, res) => {
  if (!validationResult(req).isEmpty()) return res.status(400).json({ success: false, message: 'Invalid ID' });
  try {
    await db.query('DELETE FROM timetable WHERE id=?', [req.params.id]);
    res.json({ success: true, message: 'Slot deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete slot' });
  }
});

module.exports = router;
