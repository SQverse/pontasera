// Menyiapkan database PONTASERA: membuat database, tabel, data contoh,
// akun petugas demo, dan contoh setoran (SIMULATED DATA).
// PERHATIAN: menghapus semua data lama di database DB_NAME.
//
// Pakai: npm run setup            -> dengan contoh setoran
//        npm run setup -- --empty -> tanpa contoh setoran
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const DB_NAME = process.env.DB_NAME || 'pontasera';
const WITH_SAMPLE_DEPOSITS = !process.argv.includes('--empty');

// Generator acak dengan seed tetap, agar data contoh selalu sama
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDate(d) {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

async function main() {
  if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) throw new Error('DB_NAME hanya boleh huruf, angka, dan _');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  console.log(`Menyiapkan database "${DB_NAME}"...`);
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${DB_NAME}\``);

  const root = path.join(__dirname, '..');
  await conn.query(fs.readFileSync(path.join(root, 'schema.sql'), 'utf8'));
  await conn.query(fs.readFileSync(path.join(root, 'seed.sql'), 'utf8'));
  console.log('Tabel dan data contoh (nasabah, harga) dibuat.');

  const username = process.env.DEMO_USERNAME || 'petugas';
  const password = process.env.DEMO_PASSWORD || 'pontasera123';
  const hash = await bcrypt.hash(password, 10);
  const [u] = await conn.query(
    'INSERT INTO users (name, username, password_hash) VALUES (?, ?, ?)',
    ['Petugas Demo', username, hash]
  );
  console.log(`Akun petugas demo: ${username} / ${password}`);

  if (WITH_SAMPLE_DEPOSITS) {
    const rand = mulberry32(2026);
    const [members] = await conn.query('SELECT id FROM members');
    const [materials] = await conn.query('SELECT id, price_per_kg FROM materials');

    // Contoh setoran selama 45 hari terakhir sampai kemarin
    const today = new Date();
    let depositCount = 0;
    for (let back = 45; back >= 1; back--) {
      const day = new Date(today);
      day.setDate(today.getDate() - back);
      if (day.getDay() === 0) continue; // Minggu libur
      const perDay = 3 + Math.floor(rand() * 6); // 3-8 setoran per hari
      const shuffled = [...members].sort(() => rand() - 0.5).slice(0, perDay);
      for (const m of shuffled) {
        const [d] = await conn.query(
          'INSERT INTO deposits (member_id, officer_id, deposit_date) VALUES (?, ?, ?)',
          [m.id, u.insertId, isoDate(day)]
        );
        const nItems = 1 + Math.floor(rand() * 3); // 1-3 jenis sampah
        const picked = [...materials].sort(() => rand() - 0.5).slice(0, nItems);
        for (const mat of picked) {
          const weight = Math.round((0.5 + rand() * 5.5) * 10) / 10; // 0,5-6,0 kg
          await conn.query(
            'INSERT INTO deposit_items (deposit_id, material_id, weight_kg, price_per_kg_at_time, value) VALUES (?, ?, ?, ?, ?)',
            [d.insertId, mat.id, weight, mat.price_per_kg, Math.round(weight * mat.price_per_kg)]
          );
        }
        depositCount++;
      }
    }
    console.log(`${depositCount} contoh setoran dibuat (data simulasi).`);
  }

  await conn.end();
  console.log('Selesai. Jalankan: npm start');
}

main().catch((err) => {
  console.error('Setup gagal:', err.message);
  console.error('Pastikan MySQL/MariaDB (misalnya lewat XAMPP) sudah berjalan dan isi .env sudah benar.');
  process.exit(1);
});
