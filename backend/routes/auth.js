const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const authMiddleware = require('../middleware/auth');
require('dotenv').config();

// POST /api/auth/login
router.post('/login', [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

  const { username, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM admins WHERE username = ?', [username]);
    if (!rows.length) return res.status(401).json({ success: false, message: 'Invalid username or password' });

    const admin = rows[0];
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid username or password' });

    const token = jwt.sign(
      { id: admin.id, username: admin.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    res.json({
      success: true, message: 'Login successful', token,
      admin: { id: admin.id, username: admin.username },
      pinSet: !!admin.pin_set
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
});

// GET /api/auth/verify
router.get('/verify', authMiddleware, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

// POST /api/auth/pin/set — set or update PIN
router.post('/pin/set', authMiddleware, [
  body('pin').isLength({ min: 4, max: 4 }).isNumeric().withMessage('PIN must be exactly 4 digits'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  try {
    const hash = await bcrypt.hash(req.body.pin, 10);
    await db.query('UPDATE admins SET pin_hash=?, pin_set=1 WHERE id=?', [hash, req.admin.id]);
    res.json({ success: true, message: 'PIN set successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to set PIN' });
  }
});

// POST /api/auth/pin/verify — verify PIN
router.post('/pin/verify', authMiddleware, [
  body('pin').isLength({ min: 4, max: 4 }).isNumeric().withMessage('PIN must be exactly 4 digits'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });

  try {
    const [rows] = await db.query('SELECT pin_hash, pin_set FROM admins WHERE id=?', [req.admin.id]);
    if (!rows.length || !rows[0].pin_set) return res.status(400).json({ success: false, message: 'No PIN set for this account' });

    const match = await bcrypt.compare(req.body.pin, rows[0].pin_hash);
    if (!match) return res.status(401).json({ success: false, message: 'Incorrect PIN' });

    res.json({ success: true, message: 'PIN verified' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to verify PIN' });
  }
});

// GET /api/auth/pin/status
router.get('/pin/status', authMiddleware, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT pin_set FROM admins WHERE id=?', [req.admin.id]);
    res.json({ success: true, pinSet: !!(rows[0]?.pin_set) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error' });
  }
});

module.exports = router;
