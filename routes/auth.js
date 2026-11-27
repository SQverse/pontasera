const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { ah, badRequest } = require('../middleware');

const router = express.Router();

// POST /api/login  { username, password }
router.post('/login', ah(async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw badRequest('Username dan password wajib diisi.');

  const [rows] = await pool.query(
    'SELECT id, name, username, password_hash FROM users WHERE username = ?',
    [String(username).trim()]
  );
  const user = rows[0];
  const ok = user && (await bcrypt.compare(String(password), user.password_hash));
  if (!ok) return res.status(401).json({ error: 'Username atau password salah.' });

  // Buat sesi baru setelah login (mencegah session fixation)
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Gagal membuat sesi.' });
    req.session.user = { id: user.id, name: user.name, username: user.username };
    res.json({ user: req.session.user });
  });
}));

// POST /api/logout
router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// GET /api/me
router.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Belum masuk.' });
  res.json({ user: req.session.user });
});

module.exports = router;
