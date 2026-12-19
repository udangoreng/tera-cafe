const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { validate } = require('../middleware/validate');
const { requireAuth, signToken } = require('../middleware/auth');
const S = require('../validators/schemas');
const { AppError, asyncH } = require('../lib');

const r = express.Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMITED', message: 'Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.' },
  skip: () => process.env.NODE_ENV === 'test',
});

r.post('/login', limiter, validate(S.login), asyncH(async (req, res) => {
  const user = await db.one('SELECT * FROM staff_users WHERE username=$1', [req.body.username]);
  // pesan sama untuk username/kata sandi salah
  if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
    throw new AppError(401, 'Username atau kata sandi salah.', 'INVALID_CREDENTIALS');
  }
  res.json({ success: true, data: { token: signToken(user), user: { username: user.username, role: user.role } } });
}));

r.get('/me', requireAuth(), (req, res) => res.json({ success: true, data: req.user }));

module.exports = r;
