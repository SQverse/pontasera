const express = require('express');
const pool = require('../db');
const { ah, badRequest, isISODate } = require('../middleware');

const router = express.Router();

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// GET /api/reports/recap?from=YYYY-MM-DD&to=YYYY-MM-DD
// Total berat dan nilai per jenis sampah dalam satu periode
// (= total sampah terkelola, angka yang selama ini direkap manual).
router.get('/recap', ah(async (req, res) => {
  const { from, to } = req.query;
  if (!isISODate(from) || !isISODate(to)) throw badRequest('Tanggal periode tidak valid.');
  if (from > to) throw badRequest('Tanggal awal harus sebelum tanggal akhir.');

  const [materials] = await pool.query(
    `SELECT m.id, m.name,
            COALESCE(x.total_kg, 0)    AS total_kg,
            COALESCE(x.total_value, 0) AS total_value,
            COALESCE(x.line_count, 0)  AS line_count
       FROM materials m
       LEFT JOIN (
         SELECT di.material_id,
                SUM(di.weight_kg) AS total_kg,
                SUM(di.value)     AS total_value,
                COUNT(*)          AS line_count
           FROM deposit_items di
           JOIN deposits d ON d.id = di.deposit_id
          WHERE d.deposit_date BETWEEN ? AND ?
          GROUP BY di.material_id
       ) x ON x.material_id = m.id
      WHERE m.is_active = 1 OR x.total_kg IS NOT NULL
      ORDER BY total_kg DESC, m.sort_order`,
    [from, to]
  );

  const [[counts]] = await pool.query(
    `SELECT COUNT(*) AS deposit_count, COUNT(DISTINCT member_id) AS member_count
       FROM deposits WHERE deposit_date BETWEEN ? AND ?`,
    [from, to]
  );

  const totalKg = materials.reduce((s, m) => s + m.total_kg, 0);
  const totalValue = materials.reduce((s, m) => s + m.total_value, 0);

  res.json({
    period: { from, to },
    materials,
    totals: {
      total_kg: Math.round(totalKg * 100) / 100,
      total_value: totalValue,
      deposit_count: counts.deposit_count,
      member_count: counts.member_count
    }
  });
}));

// GET /api/reports/summary -> ringkasan hari ini dan bulan ini untuk beranda
router.get('/summary', ah(async (req, res) => {
  const today = todayISO();
  const monthStart = today.slice(0, 8) + '01';

  const sumQuery = `
    SELECT COUNT(DISTINCT d.id)           AS deposit_count,
           COALESCE(SUM(di.weight_kg), 0) AS total_kg,
           COALESCE(SUM(di.value), 0)     AS total_value
      FROM deposits d
      JOIN deposit_items di ON di.deposit_id = d.id
     WHERE d.deposit_date BETWEEN ? AND ?`;

  const [[todayRow]] = await pool.query(sumQuery, [today, today]);
  const [[monthRow]] = await pool.query(sumQuery, [monthStart, today]);

  const [recent] = await pool.query(
    `SELECT d.id, d.deposit_date, m.id AS member_id, m.member_number, m.name AS member_name,
            SUM(di.weight_kg) AS total_kg, SUM(di.value) AS total_value
       FROM deposits d
       JOIN members m        ON m.id = d.member_id
       JOIN deposit_items di ON di.deposit_id = d.id
      GROUP BY d.id, d.deposit_date, m.id, m.member_number, m.name
      ORDER BY d.deposit_date DESC, d.id DESC
      LIMIT 6`
  );

  res.json({ today, today_summary: todayRow, month_summary: monthRow, recent });
}));

module.exports = router;
