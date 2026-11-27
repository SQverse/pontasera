require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const { requireLogin } = require('./middleware');

const app = express();
const PORT = Number(process.env.PORT || 3000);

if (!process.env.SESSION_SECRET) {
  console.warn('[PERINGATAN] SESSION_SECRET belum diisi di .env, memakai nilai sementara (hanya untuk lokal).');
}

app.use(express.json({ limit: '100kb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret-ganti-di-env',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 } // 8 jam
}));

// API
app.use('/api', require('./routes/auth'));                       // /api/login, /api/logout, /api/me
app.use('/api/members', requireLogin, require('./routes/members'));
app.use('/api/materials', requireLogin, require('./routes/materials'));
app.use('/api/deposits', requireLogin, require('./routes/deposits'));
app.use('/api/reports', requireLogin, require('./routes/reports'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

// Halaman web (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// Error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Format data tidak valid.' });
  }
  if (!err.expose) console.error(err);
  res.status(err.status || 500).json({
    error: err.expose ? err.message : 'Terjadi kesalahan pada server.',
    ...(err.extra || {})
  });
});

app.listen(PORT, () => {
  console.log(`PONTASERA berjalan di http://localhost:${PORT}`);
});
