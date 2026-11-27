const express = require('express');
const pool = require('../db');
const { ah, badRequest, isISODate } = require('../middleware');

const router = express.Router();

const MAX_ROWS = 200;
const MAX_WEIGHT_KG = 1000;

// POST /api/deposits/batch
// Body: { deposit_date: 'YYYY-MM-DD', rows: [{ member_id, material_id, weight_kg }, ...] }
//
// Dipakai untuk "Input Sekaligus" (menyalin slip/buku di akhir hari) maupun satu setoran.
// Baris milik nasabah yang sama digabung menjadi satu setoran.
// Nilai rupiah dihitung di server dari harga yang berlaku, lalu harga itu disimpan per baris.
// Semua baris tersimpan bersama atau tidak sama sekali (transaksi database).
router.post('/batch', ah(async (req, res) => {
  const { deposit_date: depositDate, rows } = req.body || {};

  if (!isISODate(depositDate)) throw badRequest('Tanggal setoran tidak valid.');
  if (!Array.isArray(rows) || rows.length === 0) throw badRequest('Isi minimal satu baris setoran.');
  if (rows.length > MAX_ROWS) throw badRequest(`Maksimal ${MAX_ROWS} baris sekali simpan.`);

  const clean = rows.map((r, i) => {
    const memberId = Number(r?.member_id);
    const materialId = Number(r?.material_id);
    const weight = Math.round(Number(r?.weight_kg) * 100) / 100;
    if (!Number.isInteger(memberId)) throw badRequest(`Baris ${i + 1}: pilih nasabah.`, { row: i });
    if (!Number.isInteger(materialId)) throw badRequest(`Baris ${i + 1}: pilih jenis sampah.`, { row: i });
    if (!Number.isFinite(weight) || weight <= 0 || weight > MAX_WEIGHT_KG) {
      throw badRequest(`Baris ${i + 1}: berat harus lebih dari 0 dan maksimal ${MAX_WEIGHT_KG} kg.`, { row: i });
    }
    return { index: i, memberId, materialId, weight };
  });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const memberIds = [...new Set(clean.map((r) => r.memberId))];
    const materialIds = [...new Set(clean.map((r) => r.materialId))];

    const [memberRows] = await conn.query('SELECT id FROM members WHERE id IN (?)', [memberIds]);
    const validMembers = new Set(memberRows.map((m) => m.id));
    const [materialRows] = await conn.query(
      'SELECT id, price_per_kg FROM materials WHERE is_active = 1 AND id IN (?)',
      [materialIds]
    );
    const priceOf = new Map(materialRows.map((m) => [m.id, m.price_per_kg]));

    for (const r of clean) {
      if (!validMembers.has(r.memberId)) throw badRequest(`Baris ${r.index + 1}: nasabah tidak ditemukan.`, { row: r.index });
      if (!priceOf.has(r.materialId)) throw badRequest(`Baris ${r.index + 1}: jenis sampah tidak aktif atau tidak ditemukan.`, { row: r.index });
    }

    // Gabungkan per nasabah (urutan pertama kali muncul dipertahankan)
    const groups = new Map();
    for (const r of clean) {
      if (!groups.has(r.memberId)) groups.set(r.memberId, []);
      groups.get(r.memberId).push(r);
    }

    let totalValue = 0, totalKg = 0, itemCount = 0;
    for (const [memberId, items] of groups) {
      const [d] = await conn.query(
        'INSERT INTO deposits (member_id, officer_id, deposit_date) VALUES (?, ?, ?)',
        [memberId, req.session.user.id, depositDate]
      );
      for (const it of items) {
        const price = priceOf.get(it.materialId);
        const value = Math.round(it.weight * price);
        await conn.query(
          'INSERT INTO deposit_items (deposit_id, material_id, weight_kg, price_per_kg_at_time, value) VALUES (?, ?, ?, ?, ?)',
          [d.insertId, it.materialId, it.weight, price, value]
        );
        totalValue += value;
        totalKg += it.weight;
        itemCount++;
      }
    }

    await conn.commit();
    res.status(201).json({
      saved: {
        deposits: groups.size,
        items: itemCount,
        total_kg: Math.round(totalKg * 100) / 100,
        total_value: totalValue
      }
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

module.exports = router;
