// ============================================================================
// CORE CRITICAL BUNDLE: Router + Dynamic Code Splitting + Home/Services/Catalog
// Non-critical routes & modals are lazy-loaded via native dynamic import().
// ============================================================================
import {
  state, persistState, ASSETS, TESTIMONIALS, ITEMS_PER_PAGE, t, escapeHtml, formatRp,
  getUnit, getActiveServices, getActiveCatalog, getActivePartnerships, paginateList,
  updateCartBadge, closeModal, openModal, supabaseApi
} from './store-supabase.js';

let activeTraceModule = null;
let activeUnitModule = null;

export function renderProductCard(item) {
  const unit = getUnit(item.unitSlug);
  return `
    <article class="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-slate-300 transition flex flex-col">
      <div class="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <img src="${item.image}" alt="${escapeHtml(item.name)}" width="800" height="600" loading="lazy" decoding="async" class="w-full h-full object-cover" />
      </div>
      <div class="p-4 flex-1 flex flex-col justify-between gap-4">
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
            <span>${escapeHtml(item.category)}</span>
            ${item.isMangoIG ? '<span class="text-slate-300" aria-hidden="true">·</span><span class="text-[#991B1B]">IG Mangga</span>' : ''}
          </div>
          <h3 class="text-sm font-extrabold text-kdmp-ink leading-snug">${escapeHtml(item.name)}</h3>
          <a href="#/unit/${unit.slug}" class="text-[11px] font-medium text-slate-500 hover:text-[#991B1B] transition block">${escapeHtml(unit.name)}</a>
          <p class="text-xs text-kdmp-muted line-clamp-2">${escapeHtml(item.desc)}</p>
        </div>
        <div class="pt-4 border-t border-slate-200/80 space-y-2">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-base font-extrabold text-kdmp-primary">${formatRp(item.price)}</span>
            <span class="text-[11px] font-semibold text-slate-500">/ ${escapeHtml(item.unitLabel)} · Stok ${item.stock}</span>
          </div>
          <button type="button" data-add-cart="${item.id}" class="w-full min-h-[44px] py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition">
            <i data-lucide="plus-circle" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
            Tambah ke Keranjang
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderHome() {
  const activeCatalog = getActiveCatalog();
  const activeServices = getActiveServices();
  const activePartners = getActivePartnerships();
  const previewCatalog = activeCatalog.slice(0, 4);
  return `
    <div class="fade-in space-y-6 sm:space-y-8">
      <!-- HERO (LCP Priority | 8-16-24 Scale) -->
      <section class="relative bg-slate-900 text-white overflow-hidden">
        <img src="${ASSETS.hero}" alt="Operasional Koperasi Desa Merah Putih (KDMP) Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu" width="1200" height="675" fetchpriority="high" decoding="async" class="absolute inset-0 w-full h-full object-cover opacity-35" />
        <div class="absolute inset-0 bg-gradient-to-r from-red-950/95 via-red-900/80 to-slate-900/65"></div>
        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div class="max-w-3xl space-y-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-200">${escapeHtml(t('hero_badge'))}</p>
            <h1 class="text-[clamp(1.75rem,4.5vw,3rem)] font-extrabold tracking-tight leading-tight text-white">${escapeHtml(t('hero_title'))}</h1>
            <p class="text-base sm:text-lg text-slate-100 leading-relaxed">${escapeHtml(t('hero_desc'))}</p>
            <div class="pt-2 flex flex-wrap gap-2 sm:gap-4">
              <a href="#/layanan" class="min-h-[44px] px-4 py-2 rounded-xl bg-kdmp-accent hover:bg-red-700 text-white font-bold text-sm shadow-xs transition inline-flex items-center gap-2">
                <i data-lucide="grid-2x2" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> ${escapeHtml(t('btn_services'))}
              </a>
              <a href="#/katalog" class="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-kdmp-primary font-bold text-sm shadow-xs transition inline-flex items-center gap-2">
                <i data-lucide="shopping-bag" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> ${escapeHtml(t('btn_catalog'))}
              </a>
              <a href="#/unit/pawidean" class="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-white/30 text-white font-bold text-sm transition inline-flex items-center gap-2">
                <i data-lucide="map-pin" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Profil &amp; Dokumen Pawidean
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- KPI STRIP (One Margin px-4 | 16px grid gap | Equal Padding p-4) -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary">Mei 2025</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Pembentukan via Musdesus</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary">6% / Th</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Pembiayaan Bank Himbara</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2"><div class="text-xl sm:text-2xl font-extrabold text-amber-700 leading-snug">Simkopdes</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Platform Digital Terintegrasi</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary">${activeCatalog.length} SKU</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Tani, UMKM &amp; Sembako</div></div>
        </div>
      </section>

      <!-- INFORMASI UMUM KDMP PAWIDEAN -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-2">
              <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <i data-lucide="info" class="w-4 h-4 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                <span>Informasi Umum KDMP Desa Pawidean</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">Profil Singkat Koperasi Desa Merah Putih Pawidean</h2>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" data-open-sk-modal="pawidean" class="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-bold text-[#991B1B] inline-flex items-center gap-2 transition">
                <i data-lucide="file-check-2" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Lihat SK Kemenkum
              </button>
              <a href="#/tentang" class="min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">
                Baca Profil Lengkap <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
              </a>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition flex items-start gap-4">
              <i data-lucide="users" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
              <div class="space-y-2"><div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Musdesus Mei 2025</div><h3 class="text-sm font-extrabold text-kdmp-ink">Pembentukan Koperasi</h3><p class="text-xs sm:text-sm text-kdmp-muted leading-relaxed">Dibentuk melalui <strong>Musyawarah Desa Khusus (Musdesus) pada Mei 2025</strong> yang dihadiri oleh Kuwu Desa Pawidean (<strong>H. Warsono</strong>), Camat Jatibarang (<strong>Rory Firmansyah</strong>), serta unsur <strong>Koramil</strong>.</p></div>
            </div>
            <div class="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition flex items-start gap-4">
              <i data-lucide="map-pin" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
              <div class="space-y-2"><div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Area Lapangan Bola</div><h3 class="text-sm font-extrabold text-kdmp-ink">Lokasi Operasional &amp; Soft Opening</h3><p class="text-xs sm:text-sm text-kdmp-muted leading-relaxed">Berlokasi di <strong>Blok Desa RT. 014 RW. 004 (sekitar area Lapangan Bola Desa Pawidean)</strong>, Kecamatan Jatibarang, Kabupaten Indramayu 45273.</p></div>
            </div>
            <div class="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition flex items-start gap-4">
              <i data-lucide="briefcase" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
              <div class="space-y-2"><div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">4 Sektor Utama</div><h3 class="text-sm font-extrabold text-kdmp-ink">Bidang Usaha &amp; Layanan</h3><p class="text-xs sm:text-sm text-kdmp-muted leading-relaxed">Bergerak di sektor <strong>simpan pinjam</strong>, <strong>usaha tani (pengelolaan hasil panen)</strong>, <strong>penyediaan kebutuhan pokok murah tanpa tengkulak</strong>, serta <strong>pengelolaan produk UMKM lokal</strong>.</p></div>
            </div>
            <div class="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition flex items-start gap-4">
              <i data-lucide="landmark" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
              <div class="space-y-2"><div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Simkopdes <span class="text-slate-300">·</span> Himbara 6%/Th</div><h3 class="text-sm font-extrabold text-kdmp-ink">Akses Pembiayaan &amp; Sistem Digital</h3><p class="text-xs sm:text-sm text-kdmp-muted leading-relaxed">Terintegrasi <strong>Simkopdes</strong> dengan pembiayaan <strong>Bank Himbara (BRI, BNI, Mandiri, BSI)</strong> bunga <strong>6% per tahun</strong> serta Rekening Resmi Bank Mandiri <code>1340031434763</code>.</p></div>
            </div>
          </div>
        </div>
      </section>

      <!-- 6 LAYANAN RESMI -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
              <span>Program Koperasi Nasional</span>
              <span class="text-slate-300" aria-hidden="true">·</span>
              <span>Desa Pawidean</span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">6 Layanan Resmi KDMP Desa Pawidean</h2>
          </div>
          <a href="#/layanan" class="min-h-[44px] text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">Lihat Detail &amp; Persyaratan <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${activeServices.map((svc, idx) => `
            <article class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
              <div class="space-y-2">
                <div class="flex items-center gap-2">
                  <i data-lucide="${svc.icon}" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                  <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(svc.badge)}</span>
                </div>
                <h3 class="text-base sm:text-lg font-extrabold text-kdmp-ink">${idx + 1}. ${escapeHtml(svc.title)}</h3>
                <p class="text-sm text-kdmp-muted leading-relaxed">${escapeHtml(svc.short)}</p>
              </div>
              <div class="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                <span class="text-slate-500 font-medium">${escapeHtml(svc.hours)}</span>
                <a href="#/layanan" class="font-bold text-[#991B1B] hover:underline py-2 px-2">Detail</a>
              </div>
            </article>
          `).join('')}
        </div>
      </section>

      <!-- PREVIEW KATALOG -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
              <span>Gerai Area Lapangan Bola Desa Pawidean</span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">Katalog Usaha Tani, UMKM Lokal &amp; Sembako Murah</h2>
          </div>
          <a href="#/katalog" class="min-h-[44px] text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">Buka Semua ${activeCatalog.length} Produk <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${previewCatalog.map((item) => renderProductCard(item)).join('')}
        </div>
      </section>

      <!-- DAFTAR KEMITRAAN AKTIF (CMS Real-Time) -->
      ${activePartners.length ? `
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-2">
              <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
                <span>Jejaring &amp; Ekosistem Resmi</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">Mitra Strategis KDMP Desa Pawidean</h2>
            </div>
            <a href="#/b2b" class="min-h-[44px] text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">Lihat Kemitraan &amp; RFQ B2B <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${activePartners.slice(0, 4).map((p) => `
              <article class="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
                    <span>${escapeHtml(p.category)}</span>
                  </div>
                  <div class="flex items-center gap-4">
                    <img src="${escapeHtml(p.logoUrl || ASSETS.logo)}" alt="${escapeHtml(p.name)}" width="44" height="44" loading="lazy" decoding="async" class="w-11 h-11 rounded-xl object-cover border border-slate-200/80 bg-white shrink-0" />
                    <h3 class="text-sm font-extrabold text-kdmp-ink leading-snug">${escapeHtml(p.name)}</h3>
                  </div>
                </div>
                <p class="text-xs text-kdmp-muted line-clamp-2 leading-relaxed">${escapeHtml(p.description)}</p>
              </article>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- BERITA + TESTIMONI + MITRA -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-xl font-extrabold text-kdmp-ink">Berita &amp; Pengumuman Terbaru</h2>
            <a href="#/artikel" class="text-xs font-bold text-kdmp-primary hover:underline py-2 px-2">Semua Artikel</a>
          </div>
          <div class="divide-y divide-slate-200/70">
            ${state.articles.slice(0, 3).map((art) => `
              <article class="py-4 first:pt-0 last:pb-0 flex gap-4 items-start">
                <img src="${art.image}" alt="${escapeHtml(art.title)}" width="120" height="90" loading="lazy" decoding="async" class="w-24 h-18 object-cover rounded-xl shrink-0" />
                <div class="min-w-0 space-y-2">
                  <div class="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
                    <span>${escapeHtml(art.category)}</span>
                    <span class="text-slate-300" aria-hidden="true">·</span>
                    <span>${escapeHtml(art.date)}</span>
                  </div>
                  <h3 class="text-sm font-bold text-kdmp-ink leading-snug">${escapeHtml(art.title)}</h3>
                  <button type="button" data-read-article="${art.id}" class="text-xs font-bold text-kdmp-primary hover:underline inline-flex items-center">Baca selengkapnya</button>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
        <div class="space-y-6">
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-lg font-extrabold text-kdmp-ink">Suara Warga &amp; Anggota</h2>
              <span role="img" aria-label="Penilaian 5 dari 5 bintang" class="text-amber-500 text-sm font-bold">★★★★★</span>
            </div>
            <p class="text-sm text-kdmp-muted italic leading-relaxed">"${escapeHtml(TESTIMONIALS[0].quote)}"</p>
            <div class="text-xs font-bold text-kdmp-ink">${escapeHtml(TESTIMONIALS[0].role)}</div>
            <button type="button" id="btn-open-testimonials" class="w-full min-h-[44px] py-2 px-4 rounded-xl border border-slate-200 hover:border-slate-300 text-xs font-bold text-kdmp-ink hover:bg-slate-50 transition">Lihat Semua Testimoni (${TESTIMONIALS.length})</button>
          </div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-4">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
              <span>Sinergi Ekosistem Indramayu</span>
            </div>
            <h2 class="text-lg font-extrabold text-kdmp-ink">Portal Mangga Gedong Gincu Indramayu</h2>
            <p class="text-xs text-kdmp-muted leading-relaxed">Sinergi komoditas unggulan Mangga Gedong Gincu Indramayu (IG ID G 000000205) untuk memperluas pasar petani dan UMKM desa.</p>
            <a href="https://websitemanggagincuindramayu.vercel.app" target="_blank" rel="noopener noreferrer" class="w-full min-h-[44px] py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition">
              Kunjungi Portal Induk Mangga <i data-lucide="external-link" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderServices() {
  const activeServices = getActiveServices();
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 fade-in">
      <div class="max-w-3xl space-y-2">
        <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
          <span>Bidang Usaha &amp; Pembiayaan Resmi KDMP Desa Pawidean</span>
        </div>
        <h1 class="text-3xl sm:text-4xl font-extrabold text-kdmp-ink">Layanan Resmi KDMP Desa Pawidean</h1>
        <p class="text-sm sm:text-base text-kdmp-muted">
          Operasional berpusat di Blok Desa RT. 014 RW. 004 (area Lapangan Bola Desa Pawidean), terintegrasi platform digital <strong>Simkopdes</strong> dan dukungan pembiayaan <strong>Bank Himbara (BRI, BNI, Mandiri, BSI)</strong> bunga <strong>6% per tahun</strong>.
        </p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        ${activeServices.map((svc, idx) => `
          <article class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
            <div class="space-y-4">
              <div class="space-y-2">
                <div class="flex items-center gap-2">
                  <i data-lucide="${svc.icon}" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                  <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Layanan #${idx + 1} <span class="text-slate-300">·</span> ${escapeHtml(svc.badge)}</span>
                </div>
                <h2 class="text-lg font-extrabold text-kdmp-ink">${escapeHtml(svc.title)}</h2>
              </div>
              <p class="text-sm text-kdmp-ink leading-relaxed">${escapeHtml(svc.short)}</p>
              <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
                <div><strong class="text-kdmp-ink">Persyaratan:</strong> <span class="text-kdmp-muted">${escapeHtml(svc.requirements)}</span></div>
                <div><strong class="text-kdmp-ink">Jam Operasional:</strong> <span class="text-kdmp-muted">${escapeHtml(svc.hours)}</span></div>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <a href="#/kontak" class="flex-1 min-h-[44px] py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center justify-center text-center transition">Ajukan / Daftar Layanan</a>
              <a href="https://wa.me/${escapeHtml(svc.contactWa || '6280000000001')}?text=${encodeURIComponent(svc.waText || `Halo KDMP Pawidean, info ${svc.title}`)}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] py-2 px-4 rounded-xl border border-emerald-600 text-emerald-800 hover:bg-emerald-50 text-xs font-bold inline-flex items-center justify-center gap-2 transition"><i data-lucide="message-circle" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Tanya WA</a>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function renderCatalog() {
  const activeCatalog = getActiveCatalog();
  const categories = ['Semua', 'Bibit & Usaha Tani', 'Buah & Hasil Panen', 'Produk UMKM Lokal', 'Sembako Murah', 'Pupuk & Saprotan', 'Apotek Desa'];
  const counts = {};
  categories.forEach((cat) => { counts[cat] = cat === 'Semua' ? activeCatalog.length : activeCatalog.filter((i) => i.category === cat).length; });
  const q = state.catalogFilter.query.trim().toLowerCase();
  const filtered = activeCatalog.filter((item) => {
    const matchCat = state.catalogFilter.cat === 'Semua' || item.category === state.catalogFilter.cat;
    const matchQ = !q || item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const page = paginateList(filtered, state.catalogPage, ITEMS_PER_PAGE);
  state.catalogPage = page.currentPage;

  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 fade-in">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div class="space-y-2">
          <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
            <span>Gerai Sekitar Area Lapangan Bola Desa Pawidean</span>
          </div>
          <h1 class="text-3xl font-extrabold text-kdmp-ink">Katalog Usaha Tani, UMKM Lokal &amp; Sembako Murah</h1>
        </div>
        <input id="catalog-search" type="search" value="${escapeHtml(state.catalogFilter.query)}" placeholder="Cari hasil panen, produk UMKM, sembako..." aria-label="Cari produk katalog" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-kdmp-primary" />
      </div>
      <div class="space-y-4">
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2" role="tablist" aria-label="Filter kategori produk">
          ${categories.map((cat) => {
            const active = state.catalogFilter.cat === cat;
            return `<button type="button" role="tab" aria-selected="${active}" data-cat-filter="${escapeHtml(cat)}" class="shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs font-bold border transition ${active ? 'bg-kdmp-primary text-white border-kdmp-primary shadow-xs' : 'bg-white text-kdmp-ink border-slate-300 hover:border-kdmp-primary'}">${escapeHtml(cat)} (${counts[cat]})</button>`;
          }).join('')}
        </div>
        <div class="flex items-center justify-between text-xs text-kdmp-muted">
          <span>Menampilkan <strong class="text-kdmp-ink">${page.startIndex}–${page.endIndex}</strong> dari <strong class="text-kdmp-ink">${page.totalItems}</strong> produk (${ITEMS_PER_PAGE} item/halaman)</span>
          <span>Halaman ${page.currentPage} / ${page.totalPages}</span>
        </div>
      </div>
      ${page.items.length === 0 ? `
        <div class="bg-white rounded-2xl p-8 text-center border border-slate-200 space-y-4">
          <p class="font-bold text-kdmp-ink">Produk tidak ditemukan</p>
          <button type="button" id="btn-reset-catalog" class="min-h-[44px] px-4 py-2 rounded-xl bg-kdmp-primary text-white text-xs font-bold">Reset Filter</button>
        </div>
      ` : `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">${page.items.map((item) => renderProductCard(item)).join('')}</div>
        ${page.totalPages > 1 ? `
          <nav aria-label="Navigasi Halaman Katalog" class="pt-4 flex flex-wrap items-center justify-center gap-2">
            <button type="button" data-cat-page="${page.currentPage - 1}" ${page.currentPage <= 1 ? 'disabled' : ''} class="min-w-[44px] min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-kdmp-ink hover:border-kdmp-primary disabled:opacity-40 transition">Sebelumnya</button>
            ${Array.from({ length: page.totalPages }, (_, i) => i + 1).map((pNum) => `
              <button type="button" data-cat-page="${pNum}" aria-current="${pNum === page.currentPage ? 'page' : 'false'}" class="min-w-[44px] min-h-[44px] px-4 rounded-xl text-xs font-bold border transition ${pNum === page.currentPage ? 'bg-kdmp-primary text-white border-kdmp-primary shadow-xs' : 'bg-white text-kdmp-ink border-slate-300 hover:border-kdmp-primary'}">${pNum}</button>
            `).join('')}
            <button type="button" data-cat-page="${page.currentPage + 1}" ${page.currentPage >= page.totalPages ? 'disabled' : ''} class="min-w-[44px] min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-kdmp-ink hover:border-kdmp-primary disabled:opacity-40 transition">Berikutnya</button>
          </nav>
        ` : ''}
      `}
    </div>
  `;
}

// ============================================================================
// ROUTER WITH DYNAMIC IMPORT() CODE SPLITTING
// ============================================================================
export function navigate(path) {
  if (activeTraceModule) activeTraceModule.stopCameraStream();
  if (activeUnitModule) activeUnitModule.destroyUnitMap();
  const target = path.startsWith('/') ? path : '/' + path;
  if (window.location.hash !== '#' + target) window.location.hash = '#' + target;
  else renderApp(false);
}

function updateNavHighlights(path) {
  const base = path.startsWith('/unit/') ? '/unit' : path;
  document.querySelectorAll('.nav-link').forEach((a) => {
    const active = a.dataset.nav === base;
    a.classList.toggle('bg-red-50', active);
    a.classList.toggle('text-kdmp-primary', active);
  });
  document.querySelectorAll('.mnav-link').forEach((a) => {
    const active = a.dataset.mnav === base;
    const isTrace = a.classList.contains('mnav-trace');
    if (isTrace) {
      a.classList.toggle('ring-2', active);
      a.classList.toggle('ring-white', active);
      a.classList.toggle('bg-[#DC2626]', true);
      a.classList.toggle('text-white', true);
    } else {
      a.classList.toggle('bg-[#DC2626]', active);
      a.classList.toggle('text-white', active);
      a.classList.toggle('text-slate-200', !active);
    }
  });
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const langLbl = document.getElementById('lang-label');
  if (langLbl) langLbl.textContent = state.lang.toUpperCase();
}

export async function renderApp(preserveScroll = false) {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  state.route = raw;
  const main = document.getElementById('main-content');
  if (!main) return;

  if (activeTraceModule && raw !== '/trace') activeTraceModule.stopCameraStream();
  if (activeUnitModule && !raw.startsWith('/unit/')) activeUnitModule.destroyUnitMap();

  if (raw === '/' || raw === '') {
    main.innerHTML = renderHome();
  } else if (raw === '/layanan') {
    main.innerHTML = renderServices();
  } else if (raw === '/katalog') {
    main.innerHTML = renderCatalog();
  } else if (raw.startsWith('/unit/')) {
    const mod = await import('./chunk-unit.js');
    activeUnitModule = mod;
    main.innerHTML = mod.renderUnitStorefront(raw.split('/')[2] || 'pawidean', renderProductCard);
    updateNavHighlights(raw);
    updateCartBadge();
    bindCommonEvents();
    await mod.bindUnitEvents(renderApp);
    if (window.lucide) lucide.createIcons();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (raw === '/trace') {
    const mod = await import('./chunk-trace.js');
    activeTraceModule = mod;
    main.innerHTML = mod.renderTrace();
    updateNavHighlights(raw);
    updateCartBadge();
    bindCommonEvents();
    mod.bindTraceEvents();
    if (window.lucide) lucide.createIcons();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (raw === '/anggota' || raw === '/login' || raw === '/admin') {
    const mod = await import('./chunk-admin-members.js');
    main.innerHTML = raw === '/anggota' ? mod.renderAnggota() : raw === '/login' ? mod.renderLogin(navigate) : mod.renderAdmin(navigate);
    updateNavHighlights(raw);
    updateCartBadge();
    bindCommonEvents();
    mod.bindAdminAndMemberEvents(renderApp, navigate);
    if (window.lucide) lucide.createIcons();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (['/tentang', '/b2b', '/galeri', '/artikel', '/kontak'].includes(raw)) {
    const mod = await import('./chunk-secondary.js');
    main.innerHTML = raw === '/tentang' ? mod.renderAbout()
      : raw === '/b2b' ? mod.renderB2B()
      : raw === '/galeri' ? mod.renderGallery()
      : raw === '/artikel' ? mod.renderArticles()
      : mod.renderContact();
    updateNavHighlights(raw);
    updateCartBadge();
    bindCommonEvents();
    mod.bindSecondaryEvents(renderApp);
    if (window.lucide) lucide.createIcons();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else {
    main.innerHTML = renderHome();
  }

  updateNavHighlights(raw);
  updateCartBadge();
  bindCommonEvents();
  if (window.lucide) lucide.createIcons();
  if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
}

function bindCommonEvents() {
  document.querySelectorAll('[data-add-cart]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-cart-modals.js');
      mod.addToCart(btn.dataset.addCart);
    });
  });

  document.querySelectorAll('[data-open-sk-modal]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-cart-modals.js');
      mod.openSkModal(btn.dataset.openSkModal);
    });
  });

  document.querySelectorAll('[data-open-doc-pdf]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-cart-modals.js');
      mod.openSkModal('pawidean', btn.dataset.docTitle, btn.dataset.openDocPdf, btn.dataset.docNumber, btn.dataset.docDate, btn.dataset.docNote);
    });
  });

  document.querySelectorAll('[data-read-article]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const art = state.articles.find((a) => a.id === btn.dataset.readArticle);
      const mod = await import('./chunk-cart-modals.js');
      mod.openArticleModal(art);
    });
  });

  document.getElementById('btn-open-testimonials')?.addEventListener('click', async () => {
    const mod = await import('./chunk-cart-modals.js');
    mod.openTestimonialsModal();
  });

  document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => { state.catalogFilter.cat = btn.dataset.catFilter; state.catalogPage = 1; renderApp(true); });
  });
  document.querySelectorAll('[data-cat-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.catalogPage = Math.max(1, parseInt(btn.dataset.catPage, 10) || 1);
      renderApp(false);
    });
  });
  document.getElementById('catalog-search')?.addEventListener('input', (e) => {
    state.catalogFilter.query = e.target.value;
    state.catalogPage = 1;
    renderApp(true);
    const ref = document.getElementById('catalog-search');
    if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
  });
  document.getElementById('btn-reset-catalog')?.addEventListener('click', () => {
    state.catalogFilter = { cat: 'Semua', unit: 'Semua', query: '' };
    state.catalogPage = 1;
    renderApp(true);
  });
}

// ============================================================================
// SHELL INIT & PWA INSTALL UX
// ============================================================================
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredInstallPrompt = e;
});

let isKeyboardOrInputFocused = false;
let baselineViewportHeight = window.innerHeight || 0;

function syncFloatingNavVisibility() {
  const nav = document.getElementById('mobile-floating-nav');
  const waBtn = document.getElementById('floating-wa-btn');
  if (!nav) return;

  const hasOpenOverlay = ['more-sheet', 'cart-drawer', 'app-modal'].some((id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });

  const shouldHideNav = hasOpenOverlay || isKeyboardOrInputFocused;
  nav.classList.toggle('floating-nav-hidden', shouldHideNav);
  nav.setAttribute('aria-hidden', shouldHideNav ? 'true' : 'false');

  if (waBtn) {
    waBtn.classList.toggle('floating-wa-hidden', hasOpenOverlay || isKeyboardOrInputFocused);
  }
}

function initFloatingNavObservers() {
  // 1) Sembunyi otomatis saat modal atau drawer dibuka/ditutup
  ['more-sheet', 'cart-drawer', 'app-modal'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || typeof MutationObserver === 'undefined') return;
    new MutationObserver(syncFloatingNavVisibility).observe(el, {
      attributes: true,
      attributeFilter: ['class']
    });
  });

  // 2) Sembunyi otomatis saat input form fokus (keyboard HP terbuka)
  const isTextInput = (el) => {
    if (!el) return false;
    const tag = (el.tagName || '').toLowerCase();
    if (tag === 'textarea' || tag === 'select' || el.isContentEditable) return true;
    if (tag === 'input') {
      const t = (el.type || 'text').toLowerCase();
      return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color'].includes(t);
    }
    return false;
  };

  document.addEventListener('focusin', (e) => {
    if (isTextInput(e.target)) {
      isKeyboardOrInputFocused = true;
      syncFloatingNavVisibility();
    }
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      isKeyboardOrInputFocused = isTextInput(document.activeElement);
      syncFloatingNavVisibility();
    }, 80);
  });

  // 3) Deteksi tambahan via VisualViewport API saat soft-keyboard mobile terbuka
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      const vh = window.visualViewport.height;
      if (vh > baselineViewportHeight) baselineViewportHeight = vh;
      const keyboardLikelyOpen = baselineViewportHeight - vh > 140;
      isKeyboardOrInputFocused = keyboardLikelyOpen || isTextInput(document.activeElement);
      syncFloatingNavVisibility();
    });
  }
}

function initShell() {
  initFloatingNavObservers();
  document.getElementById('btn-lang-toggle')?.addEventListener('click', () => {
    state.lang = state.lang === 'id' ? 'en' : 'id';
    persistState();
    renderApp(true);
  });
  document.getElementById('btn-more-lang')?.addEventListener('click', () => {
    state.lang = state.lang === 'id' ? 'en' : 'id';
    persistState();
    document.getElementById('more-sheet').classList.add('hidden');
    renderApp(true);
  });
  document.getElementById('btn-mobile-search')?.addEventListener('click', () => {
    navigate('/katalog');
    setTimeout(() => document.getElementById('catalog-search')?.focus(), 80);
  });
  document.getElementById('btn-open-cart')?.addEventListener('click', async () => {
    const mod = await import('./chunk-cart-modals.js');
    mod.renderCartDrawer(navigate);
    document.getElementById('cart-drawer').classList.remove('hidden');
  });
  document.getElementById('btn-close-cart')?.addEventListener('click', () => document.getElementById('cart-drawer').classList.add('hidden'));
  document.getElementById('cart-drawer')?.addEventListener('click', (e) => { if (e.target.id === 'cart-drawer') e.currentTarget.classList.add('hidden'); });

  const openMore = () => document.getElementById('more-sheet').classList.remove('hidden');
  const closeMore = () => document.getElementById('more-sheet').classList.add('hidden');
  document.getElementById('btn-mobile-more')?.addEventListener('click', openMore);
  document.getElementById('btn-tablet-more')?.addEventListener('click', openMore);
  document.getElementById('btn-close-more')?.addEventListener('click', closeMore);
  document.getElementById('more-sheet')?.addEventListener('click', (e) => { if (e.target.id === 'more-sheet') closeMore(); });
  document.querySelectorAll('.more-link').forEach((l) => l.addEventListener('click', closeMore));

  document.getElementById('btn-close-modal')?.addEventListener('click', closeModal);
  document.getElementById('app-modal')?.addEventListener('click', (e) => { if (e.target.id === 'app-modal') closeModal(); });

  // Tutup modal/drawer aktif dengan tombol Escape (WCAG keyboard accessibility)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const modal = document.getElementById('app-modal');
    const cart = document.getElementById('cart-drawer');
    const more = document.getElementById('more-sheet');
    if (modal && !modal.classList.contains('hidden')) { closeModal(); return; }
    if (cart && !cart.classList.contains('hidden')) { cart.classList.add('hidden'); document.getElementById('btn-open-cart')?.focus(); return; }
    if (more && !more.classList.contains('hidden')) { more.classList.add('hidden'); document.getElementById('btn-mobile-more')?.focus(); }
  });

  document.getElementById('btn-install-pwa')?.addEventListener('click', async () => {
    if (state.deferredInstallPrompt) {
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
    } else {
      openModal('Pasang Aplikasi KDMP di Perangkat Anda', '<div class="space-y-4 text-sm text-kdmp-muted"><p>Pada domain produksi HTTPS (Vercel), klik <strong>Pasang Aplikasi</strong> di bilah alamat browser atau menu titik tiga Android.</p></div>');
    }
  });
  document.getElementById('btn-ios-guide')?.addEventListener('click', () => {
    openModal('Panduan Pasang PWA di iOS Safari', '<ol class="list-decimal pl-6 space-y-2 text-sm text-kdmp-ink"><li>Buka portal di <strong>Safari</strong>.</li><li>Ketuk <strong>Bagikan (Share)</strong>.</li><li>Pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> lalu ketuk <strong>Tambah</strong>.</li></ol>');
  });
  document.getElementById('btn-dismiss-pwa')?.addEventListener('click', () => document.getElementById('pwa-install-bar').classList.add('hidden'));

  document.getElementById('btn-open-privacy')?.addEventListener('click', () => {
    openModal('Kebijakan Privasi KDMP Desa Pawidean', '<div class="space-y-2 text-sm text-kdmp-muted leading-relaxed"><p>Portal publik KDMP Desa Pawidean menjaga kerahasiaan data pribadi anggota. Tabel <code>members</code> dilindungi Supabase RLS khusus pengurus terautentikasi.</p></div>');
  });
  document.getElementById('btn-open-terms')?.addEventListener('click', () => {
    openModal('Syarat Layanan KDMP Desa Pawidean', '<div class="space-y-2 text-sm text-kdmp-muted leading-relaxed"><p>Transaksi katalog mengikuti aturan 1 transaksi = 1 unit desa KDMP dengan pembayaran melalui QRIS resmi unit atau Bank Mandiri 1340031434763 A.N. KOPERASI DESA MERAH PUTIH PAWIDEAN.</p></div>');
  });

  window.addEventListener('hashchange', () => renderApp(false));
  renderApp(false);
  supabaseApi.syncUnitFromSupabase('pawidean').then((ok) => { if (ok) renderApp(true); });
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initShell);
else initShell();
