-- Omah Pawon — Skema & Seed Data untuk Supabase Postgres
-- Jalankan file ini sekali di Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS menu_items (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('sarapan', 'makan_siang', 'makan_malam', 'minuman')),
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  calories INTEGER NOT NULL,
  rating REAL NOT NULL,
  badge TEXT,
  is_upsell INTEGER NOT NULL DEFAULT 0,
  is_available INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS addons (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('dine_in', 'delivery', 'pickup')),
  table_number INTEGER,
  customer_name TEXT NOT NULL,
  customer_wa TEXT NOT NULL DEFAULT '',
  location_note TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('qris', 'ewallet', 'va')),
  payment_ref TEXT NOT NULL,
  promo_code TEXT,
  subtotal INTEGER NOT NULL,
  tax_amount INTEGER NOT NULL,
  service_fee INTEGER NOT NULL,
  discount_amount INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('awaiting_acc', 'received', 'cooking', 'serving', 'completed', 'rejected')),
  reject_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  paid_confirmed_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
  item_name_snapshot TEXT NOT NULL,
  unit_price_snapshot INTEGER NOT NULL,
  spice_or_temp TEXT NOT NULL,
  addons_json TEXT NOT NULL,
  addons_total INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  qty INTEGER NOT NULL,
  line_total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

INSERT INTO addons (id, slug, name, price) VALUES
  (1, 'nasi-putih-pulen', 'Nasi Putih Pulen', 5000),
  (2, 'tempe-mendoan-banyumas', 'Tempe Mendoan Banyumas (3 pcs)', 6000),
  (3, 'kerupuk-udang-renyah', 'Kerupuk Udang Renyah', 4000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO menu_items (id, slug, name, region, category, description, price, calories, rating, badge, is_upsell, is_available) VALUES
  (1, 'nasi-uduk-betawi', 'Nasi Uduk Betawi Komplit', 'DKI Jakarta', 'sarapan', 'Nasi santan harum pandan dengan telur balado, bihun goreng, tempe orek, dan sambal kacang khas Betawi.', 20000, 510, 4.9, 'Sarapan', 0, 1),
  (2, 'bubur-ayam-cianjur', 'Bubur Ayam Cianjur', 'Jawa Barat', 'sarapan', 'Bubur beras pulen hangat dengan suwiran ayam kampung, cakwe renyah, ati ampela, dan kaldu rempah gurih.', 18000, 380, 4.8, 'Hangat', 0, 1),
  (3, 'lontong-sayur-padang', 'Lontong Sayur Padang', 'Sumatera Barat', 'sarapan', 'Ketupat lembut disiram gulai nangka muda dan kacang panjang berempah lengkap dengan telur pindang dan kerupuk merah.', 19000, 440, 4.8, NULL, 0, 1),
  (4, 'rendang-sapi-minang', 'Rendang Daging Sapi Minang', 'Sumatera Barat', 'makan_siang', 'Daging sapi pilihan dimasak perlahan bersama santan kental, lengkuas, serai, daun jeruk, dan racikan rempah otentik Minangkabau.', 32000, 620, 4.9, 'Terlaris', 0, 1),
  (5, 'gulai-ayam-padang', 'Gulai Ayam Kentang Padang', 'Sumatera Barat', 'makan_siang', 'Potongan ayam empuk dan kentang dalam kuah gulai kunyit santan kaya rempah dengan aroma daun ruku-ruku.', 28000, 560, 4.8, 'Favorit', 0, 1),
  (6, 'rawon-surabaya', 'Rawon Daging Surabaya', 'Jawa Timur', 'makan_siang', 'Sup daging sapi kuah hitam kluwek khas Jawa Timur dengan tauge pendek segar, telur asin, dan sambal terasi.', 26000, 490, 4.9, 'Kluwek Asli', 0, 1),
  (7, 'ayam-bakar-taliwang', 'Ayam Bakar Taliwang Lombok', 'Nusa Tenggara Barat', 'makan_siang', 'Ayam muda bakar bumbu merah terasi khas Lombok yang pedas gurih, disajikan bersama plecing kangkung segar.', 28000, 530, 4.8, 'Pedas', 0, 1),
  (8, 'papeda-ikan-kuah-kuning', 'Papeda & Ikan Kuah Kuning', 'Papua & Maluku', 'makan_siang', 'Bubur sagu papeda otentik disajikan bersama ikan tongkol segar dalam kuah kuning kunyit kemangi yang harum.', 35000, 450, 4.9, 'Khas Timur', 0, 1),
  (9, 'soto-betawi-kuah-susu', 'Soto Betawi Kuah Susu', 'DKI Jakarta', 'makan_siang', 'Potongan daging sapi lembut dalam kuah susu santan gurih berempah kayu manis, dilengkapi emping dan acar segar.', 27000, 515, 4.8, NULL, 0, 1),
  (10, 'sate-maranggi-purwakarta', 'Sate Maranggi Purwakarta', 'Jawa Barat', 'makan_malam', 'Sate daging sapi marinasi ketumbar manis dibakar arang hingga karamel, disajikan dengan sambal tomat segar.', 30000, 540, 4.9, 'Terlaris', 0, 1),
  (11, 'bebek-madura-hitam', 'Nasi Bebek Madura Bumbu Hitam', 'Jawa Timur', 'makan_malam', 'Bebek goreng empuk berbalut bumbu hitam rempah khas Bangkalan yang gurih pedas, lengkap dengan sambal pencit.', 32000, 660, 4.9, 'Spesial', 0, 1),
  (12, 'gurame-pesmol-sunda', 'Gurame Pesmol Bumbu Sunda', 'Jawa Barat', 'makan_malam', 'Ikan gurame utuh goreng renyah disiram bumbu pesmol kuning asam pedas manis dengan kemangi dan cabai rawit.', 38000, 580, 4.9, 'Menu Raja', 0, 1),
  (13, 'iga-bakar-sambal-matah', 'Iga Bakar Sambal Matah', 'Bali', 'makan_malam', 'Iga sapi empuk panggang madu kecap dengan taburan sambal matah serai kecombrang segar khas Pulau Dewata.', 42000, 710, 4.9, 'Favorit', 0, 1),
  (14, 'nasi-goreng-kecombrang', 'Nasi Goreng Kampung Kecombrang', 'Jawa Tengah', 'makan_malam', 'Nasi goreng bumbu terasi kampung beraroma bunga kecombrang wangi dengan ayam suwir, telur mata sapi, dan acar.', 24000, 525, 4.7, NULL, 0, 1),
  (15, 'es-teler-istimewa', 'Es Teler Istimewa', 'Indonesia', 'minuman', 'Alpukat mentega lembut, potongan nangka harum, kelapa muda, dan mutiara pandan dengan sirup santan manis segar.', 15000, 290, 4.9, 'Terlaris', 1, 1),
  (16, 'es-pisang-ijo-makassar', 'Es Pisang Ijo Makassar', 'Sulawesi Selatan', 'minuman', 'Pisang raja berbalut adonan pandan lembut dengan bubur sumsum gurih dan siraman sirup cocopandan khas Makassar.', 16000, 320, 4.9, 'Favorit', 0, 1),
  (17, 'wedang-uwuh-kraton', 'Wedang Uwuh Kraton', 'Yogyakarta', 'minuman', 'Minuman rempah warisan keraton: kayu secang merah alami, jahe bakar, cengkeh, kayu manis, dan gula batu.', 12000, 95, 4.8, 'Herbal', 1, 1),
  (18, 'teh-tarik-rempah', 'Teh Tarik Rempah', 'Aceh & Melayu', 'minuman', 'Seduhan teh hitam pekat ditarik lembut bersama susu kental manis, kapulaga, dan sentuhan kayu manis harum.', 12000, 165, 4.8, 'Segar', 1, 1),
  (19, 'es-dawet-ayu', 'Es Dawet Ayu Banjarnegara', 'Jawa Tengah', 'minuman', 'Cendol tepung beras hijau daun suji berpadu santan segar gurih dan siraman gula aren asli Banjarnegara.', 13000, 240, 4.8, NULL, 0, 1),
  (20, 'kopi-tubruk-gula-aren', 'Kopi Tubruk Gula Aren', 'Nusantara', 'minuman', 'Biji kopi robusta pilihan diseduh klasik bersama gula aren organik yang menghasilkan aroma karamel mantap.', 14000, 110, 4.8, NULL, 0, 1)
ON CONFLICT (id) DO NOTHING;

-- Catatan keamanan Supabase: jika nanti mengaktifkan RLS, backend Node/Vercel memakai koneksi pooler Postgres langsung (role postgres).
