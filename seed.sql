-- DATA CONTOH (SIMULATED DATA) untuk demo.
-- Nama nasabah fiktif dan harga hanya contoh, bukan data bank sampah mana pun.
-- Akun petugas demo dan contoh setoran dibuat oleh scripts/setup.js.

INSERT INTO materials (name, price_per_kg, sort_order) VALUES
  ('Plastik PET bening',   3000, 1),
  ('Plastik PET berwarna', 1500, 2),
  ('Gelas plastik',        2500, 3),
  ('Plastik campur',        800, 4),
  ('Kardus',               1500, 5),
  ('Kertas arsip/HVS',     2000, 6),
  ('Koran/majalah',        1200, 7),
  ('Kaleng aluminium',     9000, 8),
  ('Logam campur',         3000, 9),
  ('Botol kaca',            300, 10);

INSERT INTO members (member_number, name, phone) VALUES
  ('001', 'Siti Rahmawati',  NULL),
  ('002', 'Ahmad Fauzi',     NULL),
  ('003', 'Nurhayati',       NULL),
  ('004', 'Rudi Hartono',    NULL),
  ('005', 'Dewi Lestari',    NULL),
  ('006', 'Hendra Saputra',  NULL),
  ('007', 'Yuliana',         NULL),
  ('008', 'Bambang Irawan',  NULL),
  ('009', 'Rina Marlina',    NULL),
  ('010', 'Agus Salim',      NULL),
  ('011', 'Fitriani',        NULL),
  ('012', 'Joko Susilo',     NULL),
  ('013', 'Maya Sari',       NULL),
  ('014', 'Eko Prasetyo',    NULL),
  ('015', 'Lina Marliana',   NULL);
