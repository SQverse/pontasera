# PONTASERA

**Pontianak Tata Kelola Sampah Terpadu**: aplikasi web untuk mencatat setoran bank sampah (langsung di HP atau lewat slip kertas) dan membuat rekap per jenis sampah secara otomatis.

Tim **Panti Jomblo Al-Amin**, STACK 2026 (GDGoC ITB), Case 2: Stronger Communities and Everyday Services.

> **Status: prototype semifinal.** Semua nama nasabah, harga, dan transaksi di database demo adalah **data contoh (simulasi)**, bukan data bank sampah mana pun.

## Fitur

| Fitur | Status |
|---|---|
| Login petugas (password di-hash dengan bcrypt, sesi server) | Selesai |
| Data nasabah: daftar, cari, tambah (tanpa NIK) | Selesai |
| Jenis & harga sampah per kg: tambah, ubah harga, aktif/nonaktif | Selesai |
| **Input Setoran**: langsung di HP saat menimbang (tampilan kartu) atau salin banyak baris dari slip sekaligus; nilai rupiah dihitung otomatis | Selesai |
| Harga disimpan per transaksi (perubahan harga tidak mengubah setoran lama) | Selesai |
| Riwayat setoran per nasabah | Selesai |
| **Rekap per jenis sampah** untuk periode tertentu (total sampah terkelola) + cetak | Selesai |
| Slip setoran kosong siap cetak | Selesai |
| Ekspor rekap ke PDF/Excel | Direncanakan |
| Bukti setoran lewat WhatsApp | Direncanakan |
| Saldo dan penarikan nasabah | Direncanakan (Final Day) |
| Penjualan ke pengepul dan stok | Direncanakan (Final Day) |
| Deploy online | Direncanakan |

## Teknologi

- Front end: HTML, CSS, JavaScript (tanpa framework, mobile-first)
- Back end: Node.js, Express.js, express-session, bcryptjs
- Database: MySQL / MariaDB (diuji dengan MariaDB 10.4 dari XAMPP)

## Cara menjalankan (lokal)

Kebutuhan: Node.js 18+ dan MySQL/MariaDB yang sedang berjalan (misalnya lewat XAMPP Control Panel → Start MySQL).

```bash
npm install
copy .env.example .env      # Windows (macOS/Linux: cp .env.example .env), lalu sesuaikan isinya
npm run setup               # MEMBUAT ULANG database + data contoh (data lama terhapus)
npm start
```

Buka http://localhost:3000/login.html lalu masuk dengan akun demo dari `.env` (bawaan: `petugas` / `pontasera123`).

- `npm run setup -- --empty`: database tanpa contoh setoran (nasabah & harga contoh tetap dibuat).
- `npm run dev`: server otomatis restart saat file diubah.

## Struktur

```
server.js            Express: API + file statis
db.js                koneksi MySQL (pool)
middleware.js        helper: requireLogin, validasi, error
schema.sql           struktur tabel
seed.sql             data contoh: jenis sampah, nasabah fiktif
scripts/setup.js     membuat database, akun demo, contoh setoran
routes/              auth, members, materials, deposits, reports
public/              halaman web (login, beranda, input setoran, nasabah, rekap, harga, slip)
```

## API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/login`, `/api/logout` · GET `/api/me` | Autentikasi |
| GET / POST | `/api/members` | Daftar (`?q=`) dan tambah nasabah |
| GET | `/api/members/:id/history` | Riwayat setoran satu nasabah |
| GET / POST / PUT | `/api/materials`, `/api/materials/:id` | Jenis & harga sampah |
| POST | `/api/deposits/batch` | Simpan banyak baris setoran sekaligus (satu transaksi database) |
| GET | `/api/reports/recap?from=&to=` | Rekap per jenis sampah |
| GET | `/api/reports/summary` | Ringkasan beranda |

## Batasan yang diketahui

- Sesi disimpan di memori server: semua petugas harus login ulang setiap kali server di-restart. Untuk produksi perlu session store (misalnya MySQL).
- Belum ada pembatasan percobaan login (rate limiting) dan belum ada peran admin/petugas yang berbeda.
- Setoran yang sudah tersimpan belum bisa diedit atau dibatalkan dari aplikasi.
- Belum diuji oleh petugas bank sampah (uji coba direncanakan 12–15 Desember 2026).

## Sumber pihak ketiga & bantuan AI

- Library: express, express-session, mysql2, bcryptjs, dotenv (versi dan lisensi: lihat `package.json` dan proposal Bagian 7.1). Database: MariaDB 10.4 (XAMPP).
- **Bantuan AI (sama dengan proposal Bagian 7.2):**
  - **Claude (Anthropic):** menyarankan pertanyaan survei, menganalisis jawaban survei, meriset produk pembanding, menyusun draf proposal, dan membuat kode awal prototype (server, skema database, halaman). Tim memverifikasi semua angka survei dengan jawaban asli, menyunting teks, serta meninjau dan menguji kode.
  - **Google Antigravity:** membuat Apps Script untuk formulir survei lanjutan. Tim meninjau formulir dan menjalankan script-nya.

## Anggota & kontribusi

- **Abid Syauqi Rabbani (ketua):** desain survei dan komunikasi dengan bank sampah, analisis survei, abstrak, proposal.
- **Bagas Aryasatya Pratama:** meninjau dan menguji skema database, REST API, dan script setup; bertanggung jawab atas back end dan deployment.
- **Salman Alfarisy:** meninjau dan menguji halaman dan tampilan HP; naskah dan rekaman video; bertanggung jawab atas front end.
