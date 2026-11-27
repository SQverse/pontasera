const express = require('express');
const pool = require('../db');
const { ah, badRequest } = require('../middleware');

const router = express.Router();

function parsePrice(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 1000000) throw badRequest('Harga per kg harus bilangan bulat 0 sampai 1.000.000.');
  return n;
}

// GET /api/materials?all=1  -> jenis sampah (default hanya yang aktif)
router.get('/', ah(async (req, res) => {
  const all = req.query.all === '1';
  const [rows] = await pool.query(
    `SELECT id, name, price_per_kg, is_active FROM materials
      ${all ? '' : 'WHERE is_active = 1'}
      ORDER BY sort_order, name`
  );
  res.json({ materials: rows.map((r) => ({ ...r, is_active: !!r.is_active })) });
}));

// POST /api/materials  { name, price_per_kg }
router.post('/', ah(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name || name.length > 50) throw badRequest('Nama jenis sampah wajib diisi (maksimal 50 karakter).');
  const price = parsePrice(req.body?.price_per_kg);
  try {
    const [[{ next }]] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM materials');
    const [r] = await pool.query(
      'INSERT INTO materials (name, price_per_kg, sort_order) VALUES (?, ?, ?)',
      [name, price, next]
    );
    res.status(201).json({ material: { id: r.insertId, name, price_per_kg: price, is_active: true } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw badRequest(`Jenis "${name}" sudah ada.`);
    throw err;
  }
}));

// PUT /api/materials/:id  { price_per_kg?, is_active?, name? }
// Mengubah harga TIDAK mengubah setoran lama (harga disimpan per transaksi).
router.put('/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw badRequest('ID tidak valid.');

  const fields = [];
  const values = [];
  if (req.body?.price_per_kg !== undefined) { fields.push('price_per_kg = ?'); values.push(parsePrice(req.body.price_per_kg)); }
  if (req.body?.is_active !== undefined)    { fields.push('is_active = ?');    values.push(req.body.is_active ? 1 : 0); }
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 50) throw badRequest('Nama jenis sampah tidak valid.');
    fields.push('name = ?'); values.push(name);
  }
  if (!fields.length) throw badRequest('Tidak ada yang diubah.');

  const [r] = await pool.query(`UPDATE materials SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Jenis sampah tidak ditemukan.' });
  const [[row]] = await pool.query('SELECT id, name, price_per_kg, is_active FROM materials WHERE id = ?', [id]);
  res.json({ material: { ...row, is_active: !!row.is_active } });
}));

module.exports = router;
