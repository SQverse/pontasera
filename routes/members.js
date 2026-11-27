const express = require('express');
const pool = require('../db');
const { ah, badRequest } = require('../middleware');

const router = express.Router();

// GET /api/members?q=  -> daftar nasabah + total setoran
router.get('/', ah(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const like = `%${q}%`;
  const [rows] = await pool.query(
    `SELECT m.id, m.member_number, m.name, m.phone,
            COUNT(DISTINCT d.id)            AS deposit_count,
            COALESCE(SUM(di.weight_kg), 0)  AS total_kg,
            COALESCE(SUM(di.value), 0)      AS total_value,
            MAX(d.deposit_date)             AS last_deposit
       FROM members m
       LEFT JOIN deposits d       ON d.member_id = m.id
       LEFT JOIN deposit_items di ON di.deposit_id = d.id
      WHERE (? = '' OR m.name LIKE ? OR m.member_number LIKE ?)
      GROUP BY m.id
      ORDER BY m.member_number`,
    [q, like, like]
  );
  res.json({ members: rows });
}));

// POST /api/members  { name, phone?, member_number? }
router.post('/', ah(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const phone = String(req.body?.phone || '').trim();
  let memberNumber = String(req.body?.member_number || '').trim();

  if (!name || name.length > 100) throw badRequest('Nama nasabah wajib diisi (maksimal 100 karakter).');
  if (phone && !/^[0-9+\-\s]{8,20}$/.test(phone)) throw badRequest('Nomor HP tidak valid.');
  if (memberNumber && !/^[A-Za-z0-9-]{1,10}$/.test(memberNumber)) throw badRequest('Nomor nasabah maksimal 10 huruf/angka.');

  if (!memberNumber) {
    // Nomor otomatis: angka terbesar + 1, 3 digit (001, 002, ...)
    const [[row]] = await pool.query(
      "SELECT COALESCE(MAX(CAST(member_number AS UNSIGNED)), 0) + 1 AS next FROM members WHERE member_number REGEXP '^[0-9]+$'"
    );
    memberNumber = String(row.next).padStart(3, '0');
  }

  try {
    const [r] = await pool.query(
      'INSERT INTO members (member_number, name, phone) VALUES (?, ?, ?)',
      [memberNumber, name, phone || null]
    );
    res.status(201).json({ member: { id: r.insertId, member_number: memberNumber, name, phone: phone || null } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw badRequest(`Nomor nasabah ${memberNumber} sudah dipakai.`);
    throw err;
  }
}));

// GET /api/members/:id/history -> riwayat setoran satu nasabah
router.get('/:id/history', ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw badRequest('ID nasabah tidak valid.');

  const [[member]] = await pool.query('SELECT id, member_number, name, phone FROM members WHERE id = ?', [id]);
  if (!member) return res.status(404).json({ error: 'Nasabah tidak ditemukan.' });

  const [rows] = await pool.query(
    `SELECT d.id AS deposit_id, d.deposit_date, u.name AS officer,
            mt.name AS material, di.weight_kg, di.price_per_kg_at_time, di.value
       FROM deposits d
       JOIN users u          ON u.id = d.officer_id
       JOIN deposit_items di ON di.deposit_id = d.id
       JOIN materials mt     ON mt.id = di.material_id
      WHERE d.member_id = ?
      ORDER BY d.deposit_date DESC, d.id DESC, di.id`,
    [id]
  );

  // Kelompokkan baris per setoran
  const deposits = [];
  const byId = new Map();
  let totalKg = 0, totalValue = 0;
  for (const r of rows) {
    if (!byId.has(r.deposit_id)) {
      const dep = { id: r.deposit_id, deposit_date: r.deposit_date, officer: r.officer, items: [], total_kg: 0, total_value: 0 };
      byId.set(r.deposit_id, dep);
      deposits.push(dep);
    }
    const dep = byId.get(r.deposit_id);
    dep.items.push({ material: r.material, weight_kg: r.weight_kg, price_per_kg: r.price_per_kg_at_time, value: r.value });
    dep.total_kg = Math.round((dep.total_kg + r.weight_kg) * 100) / 100;
    dep.total_value += r.value;
    totalKg += r.weight_kg;
    totalValue += r.value;
  }

  res.json({
    member,
    deposits,
    totals: { deposit_count: deposits.length, total_kg: Math.round(totalKg * 100) / 100, total_value: totalValue }
  });
}));

module.exports = router;
