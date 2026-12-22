# DESIGN.md — KDMP Desa Pawidean Design System Tokens

> **Sumber Token:** Diekstrak langsung dari konfigurasi live proyek (`index.html` Tailwind config & stylesheet) sebagai arah desain resmi KDMP Desa Pawidean. Belum menggunakan ekstraksi screenshot eksternal `/antislop-pixel` (karena belum ada screenshot referensi yang dilampirkan).

## 1. `:root` CSS Custom Properties

```css
:root {
  /* Brand & Semantic Palette (WCAG 2.2 AA verified) */
  --kdmp-primary: #991B1B;        /* 8.31:1 on #FFFFFF (AAA) */
  --kdmp-secondary: #B91C1C;      /* 6.47:1 on #FFFFFF (AA) */
  --kdmp-accent: #DC2626;         /* 4.83:1 on #FFFFFF (AA) */
  --kdmp-amber-strong: #92400E;   /* 7.06:1 on #FFFFFF (AA normal text) */
  --kdmp-amber-accent: #D97706;   /* 3.19:1 on #FFFFFF (large text / icons only) */
  --kdmp-surface: #F8FAFC;        /* Page background */
  --kdmp-card: #FFFFFF;           /* Card surface */
  --kdmp-border: rgba(226, 232, 240, 0.8); /* border-slate-200/80 */
  --kdmp-border-input: #64748B;   /* 4.76:1 on #FFFFFF (WCAG 1.4.11 >= 3:1) */
  --kdmp-ink: #0F172A;            /* 17.85:1 on #FFFFFF */
  --kdmp-muted: #475569;          /* 7.58:1 on #FFFFFF, 7.24:1 on #F8FAFC */
  --kdmp-eyebrow: #64748B;        /* 4.76:1 on #FFFFFF, 4.55:1 on #F8FAFC */

  /* Typography */
  --kdmp-font-sans: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --kdmp-h1-size: clamp(1.75rem, 4.5vw, 3rem);

  /* One Spacing Scale (8 > 16 > 24 px) */
  --kdmp-space-tight: 8px;        /* gap-2 / space-y-2 / p-2 */
  --kdmp-space-base: 16px;        /* gap-4 / space-y-4 / p-4 / px-4 */
  --kdmp-space-section: 24px;     /* gap-6 / space-y-6 / p-6 */
  --kdmp-thumb-min: 44px;         /* Minimum interactive target */
  --kdmp-thumb-ideal: 48px;       /* Floating pill & WA button */

  /* Radii & Elevation Caps */
  --kdmp-radius-control: 12px;    /* rounded-xl */
  --kdmp-radius-card: 16px;       /* rounded-2xl */
  --kdmp-radius-pill: 9999px;     /* Floating pill nav & WA button only */
}
```

## 2. Breakpoint & Navigation Contract

| Breakpoint | Top Bar | Bottom Nav | Grid Columns | Side Margin |
| :--- | :--- | :--- | :--- | :--- |
| Mobile (`< 768px`) | Slim `56px` (Logo + Cari + Keranjang) | Floating Pill 5 slot (`44×48px`, `bottom: calc(16px + env(safe-area-inset-bottom))`) | `1` kolom (KPI `2` kolom) | `16px` (`px-4`) |
| Tablet (`768px–1023px`) | Top Nav ringkas + Keranjang + Anggota/Admin | Nonaktif | `2` kolom | `24px` (`sm:px-6`) |
| Desktop (`>= 1024px`) | Top Nav penuh + CTA Gabung / Kemitraan | Nonaktif | `3–4` kolom | `32px` (`lg:px-8`) |

## 3. Aturan Visual Anti-Slop
- Tanpa pill/badge dekoratif berlatar warna pada label seksi atau kategori kartu; gunakan eyebrow teks polos (`11px`, uppercase, `tracking-wider`, `text-slate-500`) dan pemisah `·` (`text-slate-300`).
- Tanpa kotak background berwarna di belakang ikon kartu; tampilkan ikon garis tipis (`stroke-width: 1.75`) langsung berwarna `#991B1B`.
- Dot warna hanya untuk status nyata (Realtime aktif, Supabase terhubung, Aktif/Non-Aktif), tanpa `animate-pulse` tak terbatas.
- Tanpa em dash (`—`) pada teks UI dan copywriting.
