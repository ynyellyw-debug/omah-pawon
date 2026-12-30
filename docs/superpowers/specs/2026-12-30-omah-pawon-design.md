# Desain Sistem & Arsitektur Web Pemesanan — Omah Pawon

Tanggal: 2026-12-30  
Status: Diperbarui ke **Opsi C (100% Vercel)** — siap direncanakan & diimplementasikan

## 1. Tujuan & Alasan
Membangun web pemesanan makanan sederhana bernama **Omah Pawon** yang menggabungkan:
- **Gaya pengalaman & tata letak ala McDonald's Indonesia** (navbar rapi, hero banner dengan pencarian cepat, filter kategori pill, grid kartu menu visual yang bersih, alur pesan cepat)
- **Design system, token warna, tipografi, dan alur layar dari Figma** (`PROTOTYPE-PEMESANAN-MAKANAN`: `https://www.figma.com/design/jxVy0Zimuj1J24HHANd5Yi/PROTOTYPE-PEMESANAN-MAKANAN?node-id=6-3`, brand asal *Dapur Nusantara* di-rebrand menjadi **Omah Pawon**). Bagian 5–7 dokumen ini menjadi sumber kebenaran implementasi v1.
- **Arsitektur 100% Vercel (Opsi C)**: frontend **Svelte 5 (Vite) + Tailwind CSS v4** ringan kaya animasi, backend **Vercel Serverless Functions (TypeScript/Node.js)**, database **libSQL / Turso** (kompatibel SQLite lokal saat dev dan Turso cloud saat deploy di Vercel), serta pembaruan status otomatis via **polling ringan tiap 3 detik**.
- **Tanpa login pelanggan**: pelanggan langsung memilih nomor meja (atau mode *Pesan Antar* / *Ambil Sendiri*) di awal.
- **Panel Admin (`/admin`)**: terlindungi PIN admin, memproses ACC pesanan & konfirmasi pembayaran secara manual, lalu menggeser progres dapur.

## 2. Tujuan, Non-Tujuan, dan Anti-Tujuan

### Tujuan
- Pelanggan dapat masuk tanpa login, memilih meja (atau layanan lain), menjelajahi 20 menu Nusantara, melakukan kustomisasi item, menerapkan kode promo (`MERDEKA17`), memilih metode bayar (QRIS / E-Wallet / Transfer Bank), menekan **Saya Sudah Bayar**, dan melihat status dapur terupdate otomatis tanpa refresh manual.
- Admin dapat masuk ke `/admin` dengan PIN admin, menerima pesanan baru otomatis, menekan **ACC & Terima** atau **Tolak**, lalu memperbarui tahap dapur (`Diterima → Dimasak → Disajikan → Selesai`).
- Seluruh warna, tipografi, grid 4px/8px, radius kartu, dan komponen UI mengikuti Figma design system.
- Satu repo, satu deploy di Vercel (same-origin `/api/*`, bebas masalah CORS).

### Non-Tujuan (di luar lingkup versi pertama)
- Registrasi/login pelanggan, akun loyalty, riwayat pesanan lintas perangkat.
- Integrasi payment gateway otomatis (Midtrans/Xendit) — pembayaran diverifikasi manual oleh admin.
- Upload file foto bukti transfer.
- Dashboard CRUD manajemen menu / edit harga di `/admin`, laporan keuangan lanjutan, atau ekspor CSV.
- Integrasi data menu McDonald's (`mcdonalds.co.id` tidak menampilkan harga Rupiah dan bukan menu Omah Pawon).

### Anti-Tujuan
- Aplikasi terasa berat atau animasi patah-patah karena library UI/motion berlebihan.
- Pelanggan harus melewati form login/email sebelum melihat menu.
- Admin tidak bisa membedakan pesanan yang belum di-ACC dengan pesanan yang sudah lunas dan sedang dimasak.

## 3. Batasan & Lingkungan
- Workspace: `d:\Web Project\Omah Pawon` (sebelumnya kosong; `git` tidak tersedia di PATH).
- Toolchain terverifikasi: `node v26.14.0`, `npm`.
- Foto hidangan asli dari Figma merujuk Google Drive eksternal yang belum tersedia secara lokal; untuk v1 digunakan visual SVG/ilustrasi bertema Nusantara yang rapi dan konsisten *(mudah diganti foto asli di `public/images/` kapan saja)*.

## 4. Pendekatan yang Dipertimbangkan
1. **Opsi A — Rust (`axum`) + Svelte 5 + SQLite lokal + SSE** — *(Tidak dipilih)* butuh server container/VPS terpisah (Railway/Fly.io/Render), tidak bisa full di Vercel.
2. **Opsi B — Rust (`axum`) + Vercel frontend + Turso/Postgres** — *(Tidak dipilih)* tetap butuh dua tempat hosting.
3. **Opsi C — 100% Vercel: Svelte 5 (Vite) + Tailwind v4 + Vercel Functions (TS) + Turso/libSQL + Polling 3 detik** — *(Dipilih pengguna)*
   - Bundle frontend sangat ringan (~20–30 KB gzipped), animasi bawaan `svelte/transition`, `svelte/animate` (`flip`), `svelte/motion` (`spring`).
   - Database `@libsql/client` menggunakan **file SQLite lokal (`file:./data/omah_pawon.db`)** saat development dan **Turso Cloud (`libsql://...`)** di Vercel hanya dengan mengubah env variable (`DATABASE_URL`, `DATABASE_AUTH_TOKEN`).
   - Same-origin `/api/*` di Vercel membuat cookie sesi admin `HttpOnly; SameSite=Lax` langsung bekerja aman tanpa CORS lintas domain.
   - Polling 3 detik saat tab aktif (berhenti otomatis saat tab tersembunyi via `document.visibilityState` dan saat status sudah final `completed`/`rejected`) sangat hemat kuota serverless.

## 5. Design System (Dari Figma `PROTOTYPE-PEMESANAN-MAKANAN`)

### Brand & Rebranding
- Nama brand: **Omah Pawon** (monogram badge navbar: `OP`).
- Tagline: *"Cita Rasa Nusantara di Ujung Jari Anda"*.

### Palet Warna (CSS Custom Properties)
| Token | Nilai | Penggunaan |
|---|---|---|
| `--color-primary` | `#5C3D2E` | Kayu Jati — heading aksen, elemen navbar gelap, badge sekunder |
| `--color-primary-dark` | `#3E271D` | Border/hover kayu jati, hero overlay |
| `--color-cta` | `#C0392B` | Merah Cabai — tombol utama, CTA keranjang, error |
| `--color-cta-hover` | `#A93226` | Hover tombol utama |
| `--color-cta-soft` | `#FDEDEC` | Background error / toast gagal / status ditolak |
| `--color-secondary` | `#D4A017` | Kuning Kunyit — bintang rating, badge promo, aksen |
| `--color-secondary-light` | `#F9E79F` | Highlight kunyit |
| `--color-secondary-soft` | `#FEF5D4` | Background chip aktif/info |
| `--color-bg` | `#FDF6E3` | Krem — background halaman |
| `--color-card` | `#FFFDF7` | Krem gading — permukaan kartu & modal |
| `--color-ink` | `#2C1810` | Teks utama |
| `--color-success` | `#27AE60` | Daun Pisang — status lunas, toast sukses, promo valid |
| `--color-success-soft` | `#D4EFDF` | Background toast sukses / badge lunas |

### Tipografi
- Heading H1: `Playfair Display`, 40px, Bold (700)
- Heading H2: `Playfair Display`, 28px, Bold (700)
- Subheading: `Poppins`, 18px, SemiBold (600)
- Body Regular: `Poppins`, 14px, Regular (400)
- Caption: `Poppins`, 12px, Medium (500)
- Dimuat via Google Fonts dengan fallback sistem yang aman.

### Grid, Spacing & Auto Layout
- Skala spacing (`4px/8px`): `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`.
- Navbar: tinggi `76px`, horizontal space-between, sticky dengan backdrop blur saat scroll.
- Grid menu: 4 kolom di desktop (responsif 2 kolom tablet, 1 kolom mobile), gap `24px`.
- Kartu menu: vertikal, padding `16px`, gap `8px`, radius `18px`.
- Tombol: horizontal, padding `12px 24px`, gap `8px`, varian `Primary`, `Secondary`, `Disabled`.
- Input field: vertikal, gap `6px`, state `Default`, `Focus`, `Error`.
- Category pill: state `Default` & `Active`.

## 6. Alur Pengguna & Rute Halaman

### Sisi Pelanggan (`/`, tanpa login)
1. **Layar Pilih Meja / Layanan** (menggantikan layar login Figma)
   - Banner Omah Pawon di kiri + kartu pilih layanan di kanan.
   - Pilihan tipe layanan: `Makan di Meja (Gratis)`, `Pesan Antar (Rp 10.000)`, `Ambil Sendiri (Gratis)`.
   - Jika *Makan di Meja*: chip cepat `Meja 1`, `Meja 2`, `Meja 5`, `Meja 8` + input angka nomor meja (validasi angka bulat positif 1–99).
   - Disimpan di `localStorage` supaya refresh tidak mengulang pemilihan (tetap bisa diubah via badge `Meja X ✎` di navbar).
2. **Menu Dashboard**
   - Hero banner Omah Pawon + search bar real-time (cari nama menu, asal daerah, atau deskripsi).
   - Category pill beranimasi: `Semua Menu (20)`, `Sarapan (3)`, `Makan Siang (6)`, `Makan Malam (5)`, `Minuman (6)`.
   - Grid kartu menu: ilustrasi/foto, badge (`Terlaris`, `Favorit`, dll.), rating, `ASAL · KATEGORI`, nama, deskripsi singkat, harga Rupiah, tombol `+ Pesan` (animasi *spring* pada badge keranjang + toast sukses).
   - Klik kartu membuka modal Detail Menu.
3. **Detail Menu** (modal dengan transisi halus)
   - Info asal daerah, kalori/porsi, rating pelanggan.
   - Makanan: selector tingkat kepedasan (`Tidak Pedas`, `Sedang`, `Pedas Mantap`, `Ekstra Pedas`).
   - Minuman: selector suhu/es (`Es Normal`, `Sedikit Es`, `Hangat`).
   - Checkbox pelengkap (add-on): `+ Nasi Putih Pulen (+ Rp 5.000)`, `Tempe Mendoan Banyumas (3 pcs) (+ Rp 6.000)`, `Kerupuk Udang Renyah (+ Rp 4.000)`.
   - Catatan khusus dapur, qty stepper, tombol `+ Keranjang` dan `Pesan Sekarang`.
4. **Keranjang Pesanan (`/keranjang`)**
   - Daftar item dengan kustomisasi & qty stepper (hapus otomatis saat qty 0).
   - Upsell minuman khas Nusantara (`Es Teler Istimewa`, `Teh Tarik Rempah`, `Wedang Uwuh Kraton`).
   - Input kode promo (`MERDEKA17` → diskon **17% dari subtotal**; jika salah tampil state error sesuai Figma).
   - Ringkasan harga dihitung ulang dari server (`/api/quote`): `Subtotal`, `Pajak Restoran (10% dari subtotal)`, `Biaya Layanan` (`Gratis` untuk Makan di Meja / Ambil Sendiri, `Rp 10.000` untuk Pesan Antar), `Diskon Promo`, `Total Bayar`.
   - Contoh Figma: `Subtotal Rp 53.000 + Pajak 10% (Rp 5.300) - Diskon 17% (Rp 9.010) = Rp 49.290`.
5. **Transaksi & Pembayaran (`/pembayaran`)**
   - Konfirmasi tipe layanan, form Nama Pemesan (wajib), Nomor WhatsApp (wajib untuk Pesan Antar, opsional lainnya), Lokasi/Meja/Alamat (wajib sesuai tipe layanan).
   - Pilih metode pembayaran (instruksi dari config/env placeholder untuk v1):
     - `QRIS Nasional (GPN)` — kartu QRIS (simulasi SVG default atau gambar dari env `QRIS_IMAGE_URL`).
     - `E-Wallet (GoPay / OVO / DANA)` — nomor tujuan dari env `MERCHANT_EWALLET_INFO`.
     - `Transfer Bank / VA (BCA / Mandiri / BRI)` — rekening/VA dari env `MERCHANT_BANK_INFO`.
   - Tombol **`Saya Sudah Bayar`** memanggil `POST /api/orders`, langsung menyimpan order berstatus `awaiting_acc` dengan `order_code` + `payment_ref` unik dari server (tanpa `pending_payment` terpisah agar tidak ada order sampah), lalu mengarahkan ke halaman status pesanan.
6. **Status Pesanan & Struk Digital (`/pesanan/:orderCode`)**
   - Polling ringan tiap 3 detik ke `GET /api/orders/:orderCode` (otomatis pause saat tab tersembunyi atau status sudah `completed`/`rejected`).
   - Saat `awaiting_acc`: banner kuning kunyit *"Menunggu Konfirmasi Pembayaran oleh Admin"* dengan denyut halus.
   - Saat `rejected`: banner merah cabai dengan alasan penolakan + tombol pesan ulang.
   - Saat `received` / `cooking` / `serving` / `completed`: tracker 4 tahap sesuai Figma (`1. Diterima`, `2. Dimasak`, `3. Disajikan`, `4. Selesai`) dengan animasi progres, plus struk digital, tombol **Cetak Struk** (`window.print()` dengan `@media print` bersih) dan **Pesan Menu Lagi**.

### Sisi Admin (`/admin`)
- **Login Admin**: form input PIN (divalidasi server terhadap env `ADMIN_PIN`, default dev `123456` dengan peringatan console saat startup jika default dipakai). Token sesi di DB (`admin_sessions`) dan dikirim sebagai cookie `HttpOnly; SameSite=Lax` (`Secure` otomatis di production Vercel).
- **Dashboard Antrean (Polling otomatis 3 detik)**:
  - Ringkasan hari ini: total order, jumlah menunggu ACC, omzet terkonfirmasi (hanya `received` s.d. `completed`).
  - Filter tab dengan hitungan badge: `Menunggu ACC`, `Diproses Dapur`, `Selesai`, `Ditolak`.
  - Kartu pesanan: nomor order (`#OP-2026-XXXX`), waktu masuk, badge layanan & **Nomor Meja** (atau alamat), nama & WA, rincian item (qty, pedas/suhu, add-on, catatan dapur), metode pembayaran + `payment_ref`, rincian harga & total.
  - Aksi satu klik sesuai status:
    - `awaiting_acc`: **`ACC & Terima (Lunas)`** (→ `received`) atau **`Tolak`** (alasan opsional → `rejected`).
    - `received`: **`Mulai Masak`** (→ `cooking`).
    - `cooking`: **`Siap Disajikan`** (→ `serving`).
    - `serving`: **`Selesai`** (→ `completed`).
  - Indikator update terakhir + toggle suara notifikasi ringan (Web Audio API) saat order baru `awaiting_acc` bertambah.
  - Tombol **Logout Admin**.

## 7. Data Menu (20 Hidangan Nusantara)
13 nama menu diambil dari Figma (*12 kartu dashboard + 1 upsell*), 7 tambahan ditentukan sebagai default saya agar pas dengan hitungan kategori Figma (`Sarapan: 3`, `Makan Siang: 6`, `Makan Malam: 5`, `Minuman: 6`):
- **Sarapan (3)**: *Nasi Uduk Betawi Komplit* (Rp 20.000, Figma), *Bubur Ayam Cianjur* (Rp 18.000), *Lontong Sayur Padang* (Rp 19.000).
- **Makan Siang (6)**: *Rendang Daging Sapi Minang* (Rp 32.000, Figma), *Gulai Ayam Kentang Padang* (Rp 28.000, Figma), *Rawon Daging Surabaya* (Rp 26.000, Figma), *Ayam Bakar Taliwang Lombok* (Rp 28.000, Figma), *Papeda & Ikan Kuah Kuning* (Rp 35.000, Figma), *Soto Betawi Kuah Susu* (Rp 27.000).
- **Makan Malam (5)**: *Sate Maranggi Purwakarta* (Rp 30.000, Figma), *Nasi Bebek Madura Bumbu Hitam* (Rp 32.000, Figma), *Gurame Pesmol Bumbu Sunda* (Rp 38.000, Figma), *Iga Bakar Sambal Matah* (Rp 42.000), *Nasi Goreng Kampung Kecombrang* (Rp 24.000).
- **Minuman (6)**: *Es Teler Istimewa* (Rp 15.000, Figma), *Es Pisang Ijo Makassar* (Rp 16.000, Figma), *Wedang Uwuh Kraton* (Rp 12.000, Figma), *Teh Tarik Rempah* (Rp 12.000, Figma), *Es Dawet Ayu Banjarnegara* (Rp 13.000), *Kopi Tubruk Gula Aren* (Rp 14.000).

Add-on pelengkap (dari Figma Detail Menu):
- `Nasi Putih Pulen` (+ Rp 5.000)
- `Tempe Mendoan Banyumas (3 pcs)` (+ Rp 6.000)
- `Kerupuk Udang Renyah` (+ Rp 4.000)

## 8. Arsitektur Proyek & API (100% Vercel)

### Struktur Proyek
```text
d:\Web Project\Omah Pawon\
├── package.json              # Svelte 5, Vite, Tailwind v4, @libsql/client, tsx/vitest
├── vite.config.ts            # Vite + plugin Dev API middleware agar /api/* jalan lokal tanpa vercel login
├── vercel.json               # Konfigurasi routing /api/* + SPA fallback
├── tsconfig.json
├── index.html                # Google Fonts (Playfair Display, Poppins)
├── .env.example              # DATABASE_URL, DATABASE_AUTH_TOKEN, ADMIN_PIN, merchant config
├── api/
│   ├── _lib/
│   │   ├── db.ts             # koneksi @libsql/client (lokal SQLite / Turso), migrasi & auto-seed idempoten
│   │   ├── domain.ts         # kalkulasi harga/pajak/promo MERDEKA17, validasi transisi status, seed data
│   │   ├── auth.ts           # hash & constant-time PIN check, cookie HttpOnly sesi admin di DB
│   │   └── http.ts           # helper parse JSON, response JSON, cookie parser
│   ├── menu.ts               # GET /api/menu?category=&q=
│   ├── quote.ts              # POST /api/quote
│   ├── orders/
│   │   ├── index.ts          # POST /api/orders
│   │   └── [code].ts         # GET /api/orders/:code
│   └── admin/
│       ├── login.ts          # POST /api/admin/login
│       ├── logout.ts         # POST /api/admin/logout
│       ├── me.ts             # GET /api/admin/me
│       └── orders/
│           ├── index.ts      # GET /api/admin/orders?status=
│           └── [code]/
│               └── action.ts # POST /api/admin/orders/:code/action
├── src/
│   ├── main.ts
│   ├── app.css               # Design tokens Figma + @media print + animasi halus
│   ├── App.svelte            # Router ringan History API (/, /keranjang, /pembayaran, /pesanan/:code, /admin)
│   ├── lib/
│   │   ├── api.ts            # Fetch wrapper terketik
│   │   ├── types.ts          # Tipe TypeScript bersama
│   │   ├── cart.svelte.ts    # Svelte 5 runes state keranjang & meja (sync localStorage)
│   │   ├── format.ts         # Format Rupiah & tanggal Indonesia
│   │   └── visuals.ts        # Ilustrasi SVG bertema Nusantara untuk 20 hidangan
│   ├── components/
│   │   ├── Navbar.svelte
│   │   ├── MenuCard.svelte
│   │   ├── CategoryPills.svelte
│   │   ├── DetailModal.svelte
│   │   ├── OrderTracker.svelte
│   │   └── Toast.svelte
│   └── pages/
│       ├── TableEntry.svelte
│       ├── MenuDashboard.svelte
│       ├── Cart.svelte
│       ├── Checkout.svelte
│       ├── OrderStatus.svelte
│       └── Admin.svelte
├── tests/
│   └── domain.test.ts        # Unit test kalkulasi harga, promo, dan transisi status + smoke API
└── data/                     # omah_pawon.db (otomatis dibuat saat dev lokal)
```

### Skema Database (`libSQL` / SQLite)
- `menu_items`: `id`, `slug` (UNIQUE), `name`, `region`, `category`, `description`, `price`, `calories`, `rating`, `badge`, `is_upsell`, `is_available`.
- `addons`: `id`, `slug` (UNIQUE), `name`, `price`.
- `orders`: `id`, `order_code` (UNIQUE, mis. `OP-2026-0001`), `service_type` (`dine_in|delivery|pickup`), `table_number`, `customer_name`, `customer_wa`, `location_note`, `payment_method` (`qris|ewallet|va`), `payment_ref`, `promo_code`, `subtotal`, `tax_amount`, `service_fee`, `discount_amount`, `total_amount`, `status` (`awaiting_acc|received|cooking|serving|completed|rejected`), `reject_reason`, `created_at`, `updated_at`, `paid_confirmed_at`.
- `order_items`: `id`, `order_id` (FK), `menu_item_id` (FK), `item_name_snapshot`, `unit_price_snapshot`, `spice_or_temp`, `addons_json`, `addons_total`, `note`, `qty`, `line_total`.
- `admin_sessions`: `token_hash` (PK), `created_at`, `expires_at`.

*Catatan keamanan:*
- Semua uang dihitung integer Rupiah di server (`api/_lib/domain.ts`), tidak mempercayai harga dari klien.
- Perbandingan PIN memakai `crypto.timingSafeEqual` (via hash SHA-256) dan token sesi disimpan sebagai SHA-256 hash di DB.
- Transisi status ilegal mengembalikan `409 Conflict`.
- `prefers-reduced-motion` dihormati pada semua animasi UI.

## 9. Strategi Animasi Ringan (60fps)
- **Transisi halaman & modal**: `svelte/transition` (`fly`, `fade`, `scale`) berbasis `transform` & `opacity`.
- **Filter kategori & pencarian**: `svelte/animate` (`flip`) pada grid kartu + indikator aktif halus pada pill kategori.
- **Interaksi kartu**: hover elevate lembut, gambar zoom ringan, klik `+ Pesan` memicu *spring bounce* pada badge keranjang + toast naik dari bawah.
- **Status pesanan**: transisi progres 4 tahap + denyut lembut pada status `Menunggu ACC`.
- **Admin**: kartu pesanan baru meluncur masuk otomatis dan badge tab terupdate.

## 10. Pengujian & Verifikasi
- Unit test (`npm test`): kalkulasi subtotal/pajak/diskon `MERDEKA17`/biaya layanan, penolakan promo salah, validasi transisi status (`awaiting_acc → received → cooking → serving → completed`, tolak lompatan ilegal), validasi form order.
- Build check (`npm run build` + `npx tsc --noEmit`).
- Verifikasi end-to-end di browser lokal: pilih meja → tambah menu + kustomisasi → promo `MERDEKA17` → klik `Saya Sudah Bayar` → login `/admin` (`123456`) → klik `ACC & Terima` → verifikasi layar pelanggan ikut terupdate otomatis tanpa refresh manual → lanjutkan tahap dapur sampai `Selesai`.
