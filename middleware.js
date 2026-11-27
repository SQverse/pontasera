// Helper kecil yang dipakai semua route

// Menangkap error dari fungsi async agar diteruskan ke error handler Express
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Menolak request API jika petugas belum login
function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
  }
  next();
}

// Error yang pesannya aman ditampilkan ke pengguna
function badRequest(message, extra = {}) {
  const err = new Error(message);
  err.status = 400;
  err.expose = true;
  Object.assign(err, { extra });
  return err;
}

// Validasi tanggal format YYYY-MM-DD
function isISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

module.exports = { ah, requireLogin, badRequest, isISODate };
