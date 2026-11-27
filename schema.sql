-- Struktur database PONTASERA
-- PERHATIAN: file ini MENGHAPUS tabel lama beserta isinya (dipakai oleh "npm run setup").

DROP TABLE IF EXISTS deposit_items;
DROP TABLE IF EXISTS deposits;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS members;
DROP TABLE IF EXISTS users;

-- Petugas / admin bank sampah
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Nasabah. Sengaja TIDAK menyimpan NIK.
CREATE TABLE members (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  member_number VARCHAR(10)  NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  phone         VARCHAR(20)  NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Jenis sampah dan harga per kg yang berlaku sekarang
CREATE TABLE materials (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(50) NOT NULL UNIQUE,
  price_per_kg INT NOT NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  sort_order   INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Satu setoran = satu nasabah pada satu tanggal
CREATE TABLE deposits (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  member_id    INT  NOT NULL,
  officer_id   INT  NOT NULL,
  deposit_date DATE NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_deposit_date (deposit_date),
  FOREIGN KEY (member_id)  REFERENCES members(id),
  FOREIGN KEY (officer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Rincian setoran per jenis sampah.
-- price_per_kg_at_time menyimpan harga saat transaksi, jadi perubahan harga
-- di kemudian hari tidak mengubah nilai setoran lama.
CREATE TABLE deposit_items (
  id                   INT AUTO_INCREMENT PRIMARY KEY,
  deposit_id           INT NOT NULL,
  material_id          INT NOT NULL,
  weight_kg            DECIMAL(7,2) NOT NULL,
  price_per_kg_at_time INT NOT NULL,
  value                INT NOT NULL,
  FOREIGN KEY (deposit_id)  REFERENCES deposits(id) ON DELETE CASCADE,
  FOREIGN KEY (material_id) REFERENCES materials(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
