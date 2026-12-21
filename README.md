# Portal PWA Mandiri — KDMP Kecamatan Jatibarang, Kabupaten Indramayu

Paket sumber siap deploy (Vercel / Cloudflare Pages / Netlify) sesuai dokumen `prd-pwa-kdmp-jatibarang.md` v1.1.

## Struktur Paket
- `index.html` — Aplikasi PWA lengkap semua rute (`#/`, `#/tentang`, `#/layanan`, `#/katalog`, `#/unit/[slug]`, `#/trace`, `#/b2b`, `#/galeri`, `#/artikel`, `#/kontak`, `#/login`, `#/admin`).
- `manifest.webmanifest` — Manifest PWA (`display: standalone`, `theme_color: #991B1B`, ikon 192/512/maskable).
- `sw.js` — Service Worker (*Cache-First* aset statis, *Network-First* data/API, fallback `/offline.html`).
- `offline.html` — Halaman offline khusus identitas & kontak sekretariat KDMP.
- `assets/*.webp` — Aset gambar WebP teroptimasi (`hero.webp`, `bibit.webp`, `buah.webp`, `olahan.webp`, `sembako.webp`).
- `icons/*.png` — Ikon PWA 192x192, 512x512, dan maskable 512x512.
- `supabase/schema.sql` — Skema PostgreSQL mandiri + Multi-Tenant RBAC RLS (`super_admin` & `unit_admin`) + Trigger aturan `1 transaksi = 1 unit KDMP`.
- `apps-script/sync.gs` — Sinkronisasi dua arah Google Sheets (Pull, Push upsert `payments` via `order_code + stage`, webhook `doPost`, trigger 10 menit).

## Langkah Deploy Cepat
1. **Supabase:** Buat project baru, jalankan `supabase/schema.sql` di SQL Editor, lalu masukkan data legalitas & QRIS resmi masing-masing unit desa.
2. **Hosting HTTPS (Vercel):** Upload direktori ini ke repository Git atau jalankan `vercel --prod`. Pastikan `manifest.webmanifest`, `sw.js`, dan `offline.html` disajikan di root `/`.
3. **Google Sheets Sync:** Buka Google Sheet log KDMP → **Extensions → Apps Script**, tempel `apps-script/sync.gs`, isi Script Properties (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `WEBHOOK_SECRET`), lalu jalankan menu **KDMP Sync**.
4. **Integrasi Ekosistem:** Tautkan domain produksi dari halaman **Kelompok Mitra** Portal Mangga Gedong Gincu Indramayu (`https://websitemanggagincuindramayu.vercel.app`) menggunakan `target="_blank" rel="noopener noreferrer"`.
