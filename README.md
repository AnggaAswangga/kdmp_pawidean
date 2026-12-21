# Portal PWA Mandiri — KDMP Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu

Portal resmi **Koperasi Desa Merah Putih (KDMP) Desa Pawidean**, Kecamatan Jatibarang, Kabupaten Indramayu — siap deploy (Vercel / Cloudflare Pages / Netlify).

## Profil Singkat KDMP Desa Pawidean
- **Pembentukan:** Dibentuk melalui Musyawarah Desa Khusus (Musdesus) pada **Mei 2025**, dihadiri oleh Kuwu Desa Pawidean (**H. Warsono**), Camat Jatibarang (**Rory Firmansyah**), serta unsur **Koramil**.
- **Lokasi Operasional:** Sekitar area **Lapangan Bola Desa Pawidean**, Kecamatan Jatibarang, Kabupaten Indramayu.
- **Bidang Usaha & Layanan:** Simpan pinjam, usaha tani (pengelolaan hasil panen), penyediaan kebutuhan pokok murah tanpa tengkulak, pengelolaan produk UMKM lokal, serta layanan pendukung program nasional KDMP.
- **Akses Pembiayaan & Sistem:** Terintegrasi dengan platform digital **Simkopdes** dan didukung pembiayaan melalui **Bank Himbara (BRI, BNI, Mandiri, BSI)** dengan bunga **6% per tahun**.

## Struktur Paket
- `index.html` — Aplikasi PWA lengkap semua rute (`#/`, `#/tentang`, `#/layanan`, `#/katalog`, `#/unit/pawidean`, `#/trace`, `#/b2b`, `#/galeri`, `#/artikel`, `#/kontak`, `#/login`, `#/admin`).
- `manifest.webmanifest` — Manifest PWA (`display: standalone`, `theme_color: #991B1B`, ikon 192/512/maskable).
- `sw.js` — Service Worker (*Cache-First* aset statis, *Network-First* data/API, fallback `/offline.html`).
- `offline.html` — Halaman offline khusus identitas & kontak sekretariat KDMP Desa Pawidean.
- `assets/*.webp` — Aset gambar WebP teroptimasi (`hero.webp`, `bibit.webp`, `buah.webp`, `olahan.webp`, `sembako.webp`).
- `icons/*.png` — Ikon PWA 192x192, 512x512, dan maskable 512x512.
- `supabase/schema.sql` — Skema PostgreSQL mandiri + RBAC RLS (`super_admin` & `unit_admin`) + Trigger aturan transaksi + Seed awal KDMP Desa Pawidean.
- `apps-script/sync.gs` — Sinkronisasi dua arah Google Sheets (Pull, Push upsert `payments` via `order_code + stage`, webhook `doPost`, trigger 10 menit).

## Langkah Deploy Cepat
1. **Supabase:** Buat project baru, jalankan `supabase/schema.sql` di SQL Editor, lalu lengkapi nomor legalitas (Akta/NIB), nomor WhatsApp, dan gambar QRIS resmi KDMP Desa Pawidean.
2. **Hosting HTTPS (Vercel):** Upload direktori ini ke repository Git atau jalankan `vercel --prod`. Pastikan `manifest.webmanifest`, `sw.js`, dan `offline.html` disajikan di root `/`.
3. **Google Sheets Sync:** Buka Google Sheet log KDMP → **Extensions → Apps Script**, tempel `apps-script/sync.gs`, isi Script Properties (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `WEBHOOK_SECRET`), lalu jalankan menu **KDMP Sync**.
4. **Integrasi Ekosistem:** Tautkan domain produksi dengan portal ekosistem Mangga Gedong Gincu Indramayu (`https://websitemanggagincuindramayu.vercel.app`) dan sistem pelaporan **Simkopdes**.
