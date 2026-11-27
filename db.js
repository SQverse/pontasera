// Koneksi MySQL/MariaDB bersama (connection pool)
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'pontasera',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,     // kolom DATE dikembalikan sebagai 'YYYY-MM-DD', bukan objek Date
  decimalNumbers: true   // kolom DECIMAL/SUM dikembalikan sebagai angka
});

module.exports = pool;
