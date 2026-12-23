// ============================================================================
// CORE CRITICAL BUNDLE: Router + Dynamic Code Splitting + Home/Services/Catalog
// Non-critical routes & modals are lazy-loaded via native dynamic import().
// ============================================================================
import {
  state, persistState, ASSETS, TESTIMONIALS, ITEMS_PER_PAGE, t, escapeHtml, formatRp,
  getUnit, getActiveServices, getActiveCatalog, getActivePartnerships, paginateList,
  updateCartBadge, closeModal, openModal, supabaseApi
} from './store-supabase.js';
import { initParallaxSections } from './components-ui.js';

let activeTraceModule = null;
let activeUnitModule = null;

export function renderProductCard(item, staggerIdx = 0) {
  const unit = getUnit(item.unitSlug);
  const delayMs = Math.min(Math.max(0, staggerIdx) * 70, 350);
  return `
    <article data-reveal="stagger" style="--reveal-delay:${delayMs}ms" class="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-slate-300 transition flex flex-col">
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
          <a href="/unit/${unit.slug}" class="text-[11px] font-medium text-slate-500 hover:text-[#991B1B] transition block">${escapeHtml(unit.name)}</a>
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

function renderHomeBelowFold() {
  const activeCatalog = getActiveCatalog();
  const activeServices = getActiveServices();
  const activePartners = getActivePartnerships();
  const previewCatalog = activeCatalog.slice(0, 4);
  return `
      <!-- INFORMASI UMUM KDMP PAWIDEAN (Fade Up) -->
      <section data-reveal="fade-up" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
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
              <a href="/tentang" class="min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">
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

      <!-- 6 LAYANAN RESMI (Latar Transisi Parallax Ringan + Header Fade Up + Cards Stagger) -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div data-parallax-section data-parallax-speed="0.22" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
          <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
            <img src="${ASSETS.sembako}" alt="Layanan Sembako Murah & Koperasi KDMP Desa Pawidean" width="662" height="496" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
          </div>
          <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/75"></div>
          <div data-reveal="fade-up" class="relative p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-2 max-w-2xl">
              <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
                <span>Program Koperasi Nasional</span>
                <span class="text-white/40" aria-hidden="true">·</span>
                <span>Desa Pawidean</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-white">6 Layanan Resmi KDMP Desa Pawidean</h2>
              <p class="text-xs sm:text-sm text-red-100 leading-relaxed">Terhubung Simkopdes dan dukungan Bank Himbara 6%/tahun di gerai sekitar area Lapangan Bola Desa Pawidean.</p>
            </div>
            <a href="/layanan" class="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-red-50 text-[#991B1B] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0 transition">Lihat Detail &amp; Persyaratan <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${activeServices.map((svc, idx) => `
            <article data-reveal="stagger" style="--reveal-delay:${Math.min(idx * 70, 350)}ms" class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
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
                <a href="/layanan" class="font-bold text-[#991B1B] hover:underline py-2 px-2">Detail</a>
              </div>
            </article>
          `).join('')}
        </div>
      </section>

      <!-- PREVIEW KATALOG (Header Fade Up + Cards Stagger 70ms max 350ms) -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div data-reveal="fade-up" class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
              <span>Gerai Area Lapangan Bola Desa Pawidean</span>
            </div>
            <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">Katalog Usaha Tani, UMKM Lokal &amp; Sembako Murah</h2>
          </div>
          <a href="/katalog" class="min-h-[44px] text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">Buka Semua ${activeCatalog.length} Produk <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${previewCatalog.map((item, idx) => renderProductCard(item, idx)).join('')}
        </div>
      </section>

      <!-- DAFTAR KEMITRAAN AKTIF (Header Fade Up + Cards Stagger 70ms max 350ms) -->
      ${activePartners.length ? `
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
          <div data-reveal="fade-up" class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-2">
              <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
                <span>Jejaring &amp; Ekosistem Resmi</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-kdmp-ink">Mitra Strategis KDMP Desa Pawidean</h2>
            </div>
            <a href="/b2b" class="min-h-[44px] text-sm font-bold text-kdmp-primary hover:text-kdmp-secondary inline-flex items-center gap-2">Lihat Kemitraan &amp; RFQ B2B <i data-lucide="arrow-right" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i></a>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${activePartners.slice(0, 4).map((p, idx) => `
              <article data-reveal="stagger" style="--reveal-delay:${Math.min(idx * 70, 350)}ms" class="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
                <div class="space-y-2">
                  <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
                    <span>${escapeHtml(p.category)}</span>
                  </div>
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-xl border border-slate-200/80 bg-white overflow-hidden flex items-center justify-center shrink-0">
                      <img src="${escapeHtml(p.logoUrl || ASSETS.logo)}" alt="${escapeHtml(p.name)}" width="48" height="48" loading="lazy" decoding="async" class="w-full h-full ${/(logo|icon|\.svg$|\.png$)/i.test(p.logoUrl || ASSETS.logo) ? 'object-contain p-1.5' : 'object-cover'}" />
                    </div>
                    <h3 class="text-sm font-extrabold text-kdmp-ink leading-snug">${escapeHtml(p.name)}</h3>
                  </div>
                </div>
                <p class="text-xs text-kdmp-muted line-clamp-2 leading-relaxed">${escapeHtml(p.description)}</p>
              </article>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- BERITA + TESTIMONI + MITRA CTA (Fade Up) -->
      <section data-reveal="fade-up" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-xl font-extrabold text-kdmp-ink">Berita &amp; Pengumuman Terbaru</h2>
            <a href="/artikel" class="text-xs font-bold text-kdmp-primary hover:underline py-2 px-2">Semua Artikel</a>
          </div>
          <div class="divide-y divide-slate-200/70">
            ${state.articles.slice(0, 3).map((art) => `
              <article class="py-4 first:pt-0 last:pb-0 flex gap-4 items-start">
                <img src="${art.image}" alt="${escapeHtml(art.title)}" width="120" height="90" loading="lazy" decoding="async" class="w-24 aspect-[4/3] object-cover rounded-xl shrink-0" />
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

      <!-- CTA PENUTUP (GPU ParallaxSection) -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div data-parallax-section data-parallax-speed="0.24" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
          <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
            <img src="${ASSETS.buah}" alt="Komoditas Unggulan Mangga Gedong Gincu & Usaha Tani KDMP Desa Pawidean" width="800" height="600" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
          </div>
          <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/80"></div>
          <div data-reveal="fade-up" class="relative p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-2 max-w-2xl">
              <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
                <span>Bersama Membangun Ekonomi Desa Pawidean</span>
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold text-white">Bergabung Menjadi Anggota atau Mitra Distribusi KDMP</h2>
              <p class="text-xs sm:text-sm text-red-100 leading-relaxed">Hubungi langsung Ketua KDMP Desa Pawidean (Pak Yahya) atau ajukan permintaan pasokan grosir Mangga Gedong Gincu IG ID G 000000205 &amp; produk UMKM lokal.</p>
            </div>
            <div class="flex flex-wrap gap-3 shrink-0">
              <a href="/kontak" class="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-red-50 text-[#991B1B] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition">Daftar Anggota / Layanan</a>
              <a href="/b2b" class="min-h-[44px] px-5 py-2.5 rounded-xl border border-white/40 hover:bg-white/10 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition">Kemitraan B2B &amp; RFQ</a>
            </div>
          </div>
        </div>
      </section>
  `;
}

function renderHome() {
  const activeCatalog = getActiveCatalog();
  return `
    <div class="space-y-6 sm:space-y-8">
      <!-- HERO (LCP Priority — locked min-h, instant opacity: 1 + GPU ParallaxSection) -->
      <section data-parallax-section data-parallax-speed="0.24" class="relative bg-slate-900 text-white overflow-hidden min-h-[440px] sm:min-h-[470px] lg:min-h-[510px] flex items-center">
        <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
          <picture class="block w-full h-full">
            <source media="(max-width: 767px)" srcset="${ASSETS.heroMobile}" type="image/webp" />
            <img
              src="${ASSETS.hero}"
              alt="Operasional Koperasi Desa Merah Putih (KDMP) Desa Pawidean, Kecamatan Jatibarang"
              width="1200"
              height="675"
              fetchpriority="high"
              decoding="sync"
              class="w-full h-full object-cover opacity-35"
            />
          </picture>
        </div>
        <div class="absolute inset-0 bg-gradient-to-r from-red-950/95 via-red-900/80 to-slate-900/65"></div>
        <div class="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div class="max-w-3xl space-y-4">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-200">${escapeHtml(t('hero_badge'))}</p>
            <h1 class="text-[clamp(1.75rem,4.5vw,3rem)] font-extrabold tracking-tight leading-tight text-white">${escapeHtml(t('hero_title'))}</h1>
            <p class="text-base sm:text-lg text-slate-100 leading-relaxed">${escapeHtml(t('hero_desc'))}</p>
            <div class="pt-2 flex flex-wrap gap-2 sm:gap-4">
              <a href="/layanan" class="min-h-[44px] px-4 py-2 rounded-xl bg-kdmp-accent hover:bg-red-700 text-white font-bold text-sm shadow-xs transition inline-flex items-center gap-2">
                <i data-lucide="grid-2x2" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> ${escapeHtml(t('btn_services'))}
              </a>
              <a href="/katalog" class="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-kdmp-primary font-bold text-sm shadow-xs transition inline-flex items-center gap-2">
                <i data-lucide="shopping-bag" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> ${escapeHtml(t('btn_catalog'))}
              </a>
              <a href="/unit/pawidean" class="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-white/30 text-white font-bold text-sm transition inline-flex items-center gap-2">
                <i data-lucide="map-pin" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Profil &amp; Dokumen Pawidean
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- KPI STRIP (Locked min-h -> ZERO vertical shift) -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10 min-h-[224px] lg:min-h-[124px]">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2 min-h-[104px] sm:min-h-[124px] flex flex-col justify-center"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary tabular-nums" data-counter-target="2025" data-counter-prefix="Mei ">Mei 2025</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Pembentukan via Musdesus</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2 min-h-[104px] sm:min-h-[124px] flex flex-col justify-center"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary tabular-nums" data-counter-target="6" data-counter-suffix="% / Th">6% / Th</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Pembiayaan Bank Himbara</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2 min-h-[104px] sm:min-h-[124px] flex flex-col justify-center"><div class="text-xl sm:text-2xl font-extrabold text-amber-700 leading-snug">Simkopdes</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Platform Digital Terintegrasi</div></div>
          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-2 min-h-[104px] sm:min-h-[124px] flex flex-col justify-center"><div class="text-2xl sm:text-3xl font-extrabold text-kdmp-primary tabular-nums" data-counter-target="${activeCatalog.length}" data-counter-suffix=" SKU">${activeCatalog.length} SKU</div><div class="text-xs sm:text-sm font-semibold text-kdmp-muted">Tani, UMKM &amp; Sembako</div></div>
        </div>
      </section>

      ${renderHomeBelowFold()}
    </div>
  `;
}

function renderServices() {
  const activeServices = getActiveServices();
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div data-parallax-section data-parallax-speed="0.22" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
        <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
          <img src="${ASSETS.sembako}" alt="Layanan Resmi Koperasi Desa Merah Putih Desa Pawidean" width="662" height="496" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
        </div>
        <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/75"></div>
        <div data-reveal="fade-up" class="relative p-6 sm:p-8 max-w-3xl space-y-2">
          <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
            <span>Bidang Usaha &amp; Pembiayaan Resmi KDMP Desa Pawidean</span>
          </div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-white">Layanan Resmi KDMP Desa Pawidean</h1>
          <p class="text-sm sm:text-base text-red-100">
            Operasional berpusat di Blok Desa RT. 014 RW. 004 (area Lapangan Bola Desa Pawidean), terintegrasi platform digital <strong>Simkopdes</strong> dan dukungan pembiayaan <strong>Bank Himbara (BRI, BNI, Mandiri, BSI)</strong> bunga <strong>6% per tahun</strong>.
          </p>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        ${activeServices.map((svc, idx) => `
          <article data-reveal="stagger" style="--reveal-delay:${Math.min(idx * 70, 350)}ms" class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 hover:border-slate-300 transition flex flex-col justify-between gap-4">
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
              <a href="/kontak" class="flex-1 min-h-[44px] py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center justify-center text-center transition">Ajukan / Daftar Layanan</a>
              <a href="https://wa.me/${escapeHtml(svc.contactWa || '6285951672870')}?text=${encodeURIComponent(svc.waText || `Halo Pak Yahya (Ketua KDMP Pawidean), info ${svc.title}`)}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] py-2 px-4 rounded-xl border border-emerald-600 text-emerald-800 hover:bg-emerald-50 text-xs font-bold inline-flex items-center justify-center gap-2 transition"><i data-lucide="message-circle" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Tanya WA</a>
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
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div data-reveal="fade-up" class="flex flex-col md:flex-row md:items-end justify-between gap-4">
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
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">${page.items.map((item, idx) => renderProductCard(item, idx)).join('')}</div>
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
// SYNCHRONIZED SCROLL ANIMATIONS (IntersectionObserver + pure CSS transform/opacity)
// 1. Fade Up (450ms)  2. Stagger (70ms, cap 350ms)  3. Counter (900ms)
// ============================================================================
let revealObserver = null;

function animateCounter(el) {
  const target = Number(el.dataset.counterTarget);
  if (!Number.isFinite(target)) return;
  const prefix = el.dataset.counterPrefix || '';
  const suffix = el.dataset.counterSuffix || '';
  const duration = 900;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    el.textContent = `${prefix}${current}${suffix}`;
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = `${prefix}${target}${suffix}`;
  };
  el.textContent = `${prefix}0${suffix}`;
  requestAnimationFrame(tick);
}

export function initScrollAnimations() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  const reveals = document.querySelectorAll('#main-content [data-reveal]');
  const counters = document.querySelectorAll('#main-content [data-counter-target]');
  if (!reveals.length && !counters.length) return;

  const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    reveals.forEach((el) => el.classList.add('is-visible'));
    counters.forEach((el) => {
      el.textContent = `${el.dataset.counterPrefix || ''}${el.dataset.counterTarget || ''}${el.dataset.counterSuffix || ''}`;
    });
    return;
  }

  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      if (el.hasAttribute('data-reveal')) {
        el.classList.add('is-visible');
      }
      if (el.hasAttribute('data-counter-target') && !el.dataset.counterDone) {
        el.dataset.counterDone = '1';
        animateCounter(el);
      }
      observer.unobserve(el);
    });
  }, { threshold: 0.15 });

  reveals.forEach((el) => revealObserver.observe(el));
  counters.forEach((el) => revealObserver.observe(el));
}

// ============================================================================
// BROWSER ROUTER (CLEAN URLs + PER-ROUTE SEO + DYNAMIC IMPORT CODE SPLITTING)
// ============================================================================
const SITE_ORIGIN = 'https://kdmppawidean.vercel.app';
const ROUTE_SEO = {
  '/': {
    title: 'KDMP Desa Pawidean | Koperasi Desa Merah Putih Kec. Jatibarang, Indramayu',
    desc: 'Koperasi Desa Merah Putih (KDMP) Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu. Melayani simpan pinjam Bank Himbara 6% per tahun, usaha tani, sembako murah tanpa tengkulak, produk UMKM lokal, dan integrasi Simkopdes.'
  },
  '/layanan': {
    title: '6 Layanan Resmi | KDMP Desa Pawidean, Jatibarang',
    desc: 'Daftar 6 layanan resmi Koperasi Desa Merah Putih Desa Pawidean: Simpan Pinjam Himbara 6%/tahun, Sembako Murah, Apotek Desa, Klinik Kesehatan, Logistik Panen, dan Pupuk Saprotan HET.'
  },
  '/katalog': {
    title: 'Katalog Produk Tani, UMKM & Sembako | KDMP Desa Pawidean',
    desc: 'Belanja bibit dan buah segar Mangga Gedong Gincu Indramayu (IG ID G 000000205), olahan UMKM lokal Desa Pawidean, paket sembako murah tanpa tengkulak, dan pupuk saprotan.'
  },
  '/tentang': {
    title: 'Profil & Legalitas Resmi | KDMP Desa Pawidean',
    desc: 'Profil kelembagaan dan legalitas resmi KDMP Desa Pawidean: SK Kemenkum RI AHU-0068189.AH.01.29.TAHUN 2025, Akta No. 18 (16 Juni 2025), NIB 1507250125545, dan NPWP.'
  },
  '/unit/pawidean': {
    title: 'Gerai, Dokumen & Rekening Resmi | KDMP Desa Pawidean',
    desc: 'Profil lengkap unit Desa Pawidean: peta lokasi Blok Desa RT. 014 RW. 004, struktur pengurus dan pengawas, 4 dokumen legalitas resmi, serta rekening Bank Mandiri 1340031434763.'
  },
  '/trace': {
    title: 'Cek QR Traceability Batch | KDMP Desa Pawidean',
    desc: 'Verifikasi keaslian kode batch produk usaha tani, Mangga Gedong Gincu IG ID G 000000205, produk UMKM lokal, dan distribusi sembako KDMP Desa Pawidean.'
  },
  '/b2b': {
    title: 'Kemitraan B2B, Grosir & RFQ | KDMP Desa Pawidean',
    desc: 'Jejaring kemitraan strategis dan formulir Request for Quotation (RFQ) pasokan hasil panen, Mangga Gedong Gincu Indramayu, dan produk UMKM Desa Pawidean.'
  },
  '/galeri': {
    title: 'Galeri Kegiatan | KDMP Desa Pawidean',
    desc: 'Dokumentasi Musdesus Mei 2025, pengelolaan hasil panen, kurasi UMKM lokal, dan operasional gerai sembako murah KDMP Desa Pawidean.'
  },
  '/artikel': {
    title: 'Berita & Pengumuman | KDMP Desa Pawidean',
    desc: 'Informasi terbaru seputar kelembagaan, integrasi Simkopdes, pembiayaan Bank Himbara 6% per tahun, dan kegiatan KDMP Desa Pawidean.'
  },
  '/kontak': {
    title: 'Kontak & Daftar Anggota | KDMP Desa Pawidean',
    desc: 'Hubungi pengurus dan kirim minat pendaftaran anggota atau layanan KDMP Desa Pawidean di area Lapangan Bola Desa Pawidean, Kecamatan Jatibarang.'
  },
  '/anggota': {
    title: 'Manajemen Anggota (Khusus Pengurus) | KDMP Desa Pawidean',
    desc: 'Halaman pengelolaan data anggota Koperasi Desa Merah Putih Pawidean yang dilindungi autentikasi pengurus dan Supabase RLS.'
  },
  '/login': {
    title: 'Masuk Pengurus & Admin | KDMP Desa Pawidean',
    desc: 'Halaman masuk resmi pengurus dan admin Dashboard CMS Koperasi Desa Merah Putih Pawidean.'
  },
  '/admin': {
    title: 'Dashboard Admin CMS | KDMP Desa Pawidean',
    desc: 'Dashboard Admin CMS Koperasi Desa Merah Putih Pawidean terintegrasi Supabase Realtime dan sinkronisasi 2-arah Google Sheets.'
  }
};

function normalizePath(path) {
  const clean = String(path || '/').split('?')[0].split('#')[0].replace(/\/+$/, '');
  if (!clean || clean === '/index.html') return '/';
  return clean.startsWith('/') ? clean : '/' + clean;
}

function getCurrentRoute() {
  return normalizePath(window.location.pathname);
}

function updateRouteSeo(path) {
  const seo = ROUTE_SEO[path] || (path.startsWith('/unit/') ? ROUTE_SEO['/unit/pawidean'] : ROUTE_SEO['/']);
  document.title = seo.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', seo.desc);
  const canonicalUrl = `${SITE_ORIGIN}${path === '/' ? '/' : path}`;
  const canonicalEl = document.getElementById('canonical-link') || document.querySelector('link[rel="canonical"]');
  if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', seo.title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', seo.desc);
}

export function navigate(path) {
  if (activeTraceModule) activeTraceModule.stopCameraStream();
  if (activeUnitModule) activeUnitModule.destroyUnitMap();
  const target = normalizePath(path);
  if (getCurrentRoute() !== target) {
    window.history.pushState({ path: target }, '', target);
  }
  renderApp(false);
}

const MOBILE_TAB_ROUTES = ['/', '/layanan', '/katalog', '/trace'];

function updateNavHighlights(path) {
  const base = path.startsWith('/unit/') ? '/unit' : path;
  document.querySelectorAll('.nav-link').forEach((a) => {
    const active = a.dataset.nav === base;
    a.classList.toggle('bg-red-50', active);
    a.classList.toggle('text-kdmp-primary', active);
  });

  // Slide Liquid Notch SVG via GPU transform (--active-tab 0..4)
  const mobileNav = document.getElementById('mobile-floating-nav');
  const routeIdx = MOBILE_TAB_ROUTES.indexOf(path);
  const activeTabIdx = routeIdx >= 0 ? routeIdx : 4;
  if (mobileNav) {
    mobileNav.style.setProperty('--active-tab', String(activeTabIdx));
  }
  document.querySelectorAll('.mnav-link').forEach((el) => {
    const idx = Number(el.dataset.mtabIndex);
    const active = idx === activeTabIdx;
    el.classList.toggle('is-active', active);
    if (el.tagName === 'A') {
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const langLbl = document.getElementById('lang-label');
  if (langLbl) langLbl.textContent = state.lang.toUpperCase();
}

function isAdminRoute(path) {
  return path === '/admin' || path.startsWith('/admin/');
}

function hasValidAdminSession() {
  return Boolean(
    state.session &&
    (state.session.role === 'super_admin' || state.session.role === 'unit_admin') &&
    (state.session.authMode === 'cookie' || Boolean(state.session.accessToken))
  );
}

export async function renderApp(preserveScroll = false) {
  const raw = getCurrentRoute();
  state.route = raw;
  updateRouteSeo(isAdminRoute(raw) ? '/admin' : raw);
  const main = document.getElementById('main-content');
  if (!main) return;

  // Route Guard /admin/** — cek sesi lokal atau HttpOnly Cookie (/api/admin/session)
  if (isAdminRoute(raw) || raw === '/anggota') {
    if (!hasValidAdminSession()) {
      await supabaseApi.verifySession(true);
    }
    if (isAdminRoute(raw)) {
      if (!hasValidAdminSession()) {
        state.pendingRedirect = raw;
        if (getCurrentRoute() !== '/login') {
          window.history.replaceState({ path: '/login' }, '', '/login');
        }
        state.route = '/login';
      } else {
        const subTab = raw.split('/')[2];
        if (subTab) state.adminTab = subTab;
        supabaseApi.verifySession(false).then((ok) => {
          if (!ok && isAdminRoute(getCurrentRoute())) {
            navigate('/login');
          }
        });
      }
    }
  }

  const activeRoute = state.route;
  document.body.classList.toggle('is-admin-view', isAdminRoute(activeRoute));
  syncFloatingNavVisibility();

  if (activeTraceModule && activeRoute !== '/trace') activeTraceModule.stopCameraStream();
  if (activeUnitModule && !activeRoute.startsWith('/unit/')) activeUnitModule.destroyUnitMap();

  if (activeRoute === '/' || activeRoute === '') {
    const ssrBelow = document.getElementById('home-below-fold');
    if (main.dataset.ssrHome === '1' && ssrBelow && state.lang === 'id') {
      // Zero-CLS Hydration: pertahankan Hero & KPI SSR utuh di DOM, hanya isi bagian below-the-fold
      ssrBelow.innerHTML = renderHomeBelowFold();
      const skuEl = document.getElementById('ssr-sku-count');
      if (skuEl) {
        const len = getActiveCatalog().length;
        skuEl.dataset.counterTarget = String(len);
        skuEl.textContent = `${len} SKU`;
      }
    } else {
      delete main.dataset.ssrHome;
      main.innerHTML = renderHome();
    }
  } else if (activeRoute === '/layanan') {
    delete main.dataset.ssrHome;
    main.innerHTML = renderServices();
  } else if (activeRoute === '/katalog') {
    delete main.dataset.ssrHome;
    main.innerHTML = renderCatalog();
  } else if (activeRoute.startsWith('/unit/')) {
    delete main.dataset.ssrHome;
    const mod = await import('./chunk-unit.js');
    activeUnitModule = mod;
    main.innerHTML = mod.renderUnitStorefront(activeRoute.split('/')[2] || 'pawidean', renderProductCard);
    updateNavHighlights(activeRoute);
    updateCartBadge();
    bindCommonEvents();
    await mod.bindUnitEvents(renderApp);
    if (window.lucide) lucide.createIcons();
    initScrollAnimations();
    initParallaxSections();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (activeRoute === '/trace') {
    delete main.dataset.ssrHome;
    const mod = await import('./chunk-trace.js');
    activeTraceModule = mod;
    main.innerHTML = mod.renderTrace();
    updateNavHighlights(activeRoute);
    updateCartBadge();
    bindCommonEvents();
    mod.bindTraceEvents();
    if (window.lucide) lucide.createIcons();
    initScrollAnimations();
    initParallaxSections();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (activeRoute === '/anggota' || activeRoute === '/login' || isAdminRoute(activeRoute)) {
    delete main.dataset.ssrHome;
    await supabaseApi.loadRuntimeConfig();
    const mod = await import('./chunk-admin-members.js');
    main.innerHTML = activeRoute === '/anggota' ? mod.renderAnggota() : activeRoute === '/login' ? mod.renderLogin(navigate) : mod.renderAdmin(navigate);
    updateNavHighlights(activeRoute);
    updateCartBadge();
    bindCommonEvents();
    mod.bindAdminAndMemberEvents(renderApp, navigate);
    if (window.lucide) lucide.createIcons();
    initScrollAnimations();
    initParallaxSections();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else if (['/tentang', '/b2b', '/galeri', '/artikel', '/kontak'].includes(activeRoute)) {
    delete main.dataset.ssrHome;
    const mod = await import('./chunk-secondary.js');
    main.innerHTML = activeRoute === '/tentang' ? mod.renderAbout()
      : activeRoute === '/b2b' ? mod.renderB2B()
      : activeRoute === '/galeri' ? mod.renderGallery()
      : activeRoute === '/artikel' ? mod.renderArticles()
      : mod.renderContact();
    updateNavHighlights(activeRoute);
    updateCartBadge();
    bindCommonEvents();
    mod.bindSecondaryEvents(renderApp);
    if (window.lucide) lucide.createIcons();
    initScrollAnimations();
    initParallaxSections();
    if (!preserveScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  } else {
    delete main.dataset.ssrHome;
    main.innerHTML = renderHome();
  }

  updateNavHighlights(activeRoute);
  updateCartBadge();
  bindCommonEvents();
  if (window.lucide) lucide.createIcons();
  initScrollAnimations();
  initParallaxSections();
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
  const pwaBar = document.getElementById('pwa-install-bar');

  const hasOpenOverlay = ['more-sheet', 'cart-drawer', 'app-modal'].some((id) => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });

  const isAdminView = document.body.classList.contains('is-admin-view');
  const shouldHideNav = hasOpenOverlay || isKeyboardOrInputFocused || isAdminView;
  if (nav) {
    nav.classList.toggle('floating-nav-hidden', shouldHideNav);
    nav.setAttribute('aria-hidden', shouldHideNav ? 'true' : 'false');
  }
  if (waBtn) {
    waBtn.classList.toggle('floating-wa-hidden', shouldHideNav);
  }
  if (pwaBar && !pwaBar.classList.contains('hidden')) {
    pwaBar.classList.toggle('floating-wa-hidden', shouldHideNav);
  }
}

function initPwaFloatingToast() {
  const bar = document.getElementById('pwa-install-bar');
  if (!bar) return;
  const isStandalone = Boolean(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (isStandalone) return;
  try {
    if (sessionStorage.getItem('kdmp_pwa_dismissed') === '1') return;
  } catch (_) { /* ignore */ }

  let revealed = false;
  let idleTimer = null;
  const revealBar = () => {
    if (revealed) return;
    try {
      if (sessionStorage.getItem('kdmp_pwa_dismissed') === '1') return;
    } catch (_) { /* ignore */ }
    revealed = true;
    bar.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
    syncFloatingNavVisibility();
    window.removeEventListener('scroll', onScrollReveal);
    if (idleTimer) clearTimeout(idleTimer);
  };

  const onScrollReveal = () => {
    if (window.scrollY > 220) revealBar();
  };

  const armReveal = () => {
    window.addEventListener('scroll', onScrollReveal, { passive: true });
    idleTimer = setTimeout(revealBar, 5000);
  };

  if (document.readyState === 'complete') armReveal();
  else window.addEventListener('load', armReveal, { once: true });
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

  const openMore = () => {
    document.getElementById('more-sheet').classList.remove('hidden');
    document.getElementById('btn-mobile-more')?.setAttribute('aria-expanded', 'true');
  };
  const closeMore = () => {
    document.getElementById('more-sheet').classList.add('hidden');
    document.getElementById('btn-mobile-more')?.setAttribute('aria-expanded', 'false');
  };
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
  document.getElementById('btn-dismiss-pwa')?.addEventListener('click', () => {
    document.getElementById('pwa-install-bar').classList.add('hidden');
    try { sessionStorage.setItem('kdmp_pwa_dismissed', '1'); } catch (_) { /* ignore */ }
  });

  document.getElementById('btn-open-privacy')?.addEventListener('click', () => {
    openModal('Kebijakan Privasi KDMP Desa Pawidean', '<div class="space-y-2 text-sm text-kdmp-muted leading-relaxed"><p>Portal publik KDMP Desa Pawidean menjaga kerahasiaan data pribadi anggota. Tabel <code>members</code> dilindungi Supabase RLS khusus pengurus terautentikasi.</p></div>');
  });
  document.getElementById('btn-open-terms')?.addEventListener('click', () => {
    openModal('Syarat Layanan KDMP Desa Pawidean', '<div class="space-y-2 text-sm text-kdmp-muted leading-relaxed"><p>Transaksi katalog mengikuti aturan 1 transaksi = 1 unit desa KDMP dengan pembayaran melalui QRIS resmi unit atau Bank Mandiri 1340031434763 A.N. KOPERASI DESA MERAH PUTIH PAWIDEAN.</p></div>');
  });

  // Auto-upgrade legacy #/path URLs to clean BrowserRouter URLs
  if (window.location.hash && window.location.hash.startsWith('#/')) {
    const cleanFromHash = normalizePath(window.location.hash.slice(1));
    window.history.replaceState({ path: cleanFromHash }, '', cleanFromHash);
  }

  // Global SPA link interception for clean BrowserRouter URLs
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;
    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;
    let url;
    try { url = new URL(anchor.href, window.location.origin); } catch (_) { return; }
    if (url.origin !== window.location.origin) return;
    if (url.pathname.startsWith('/dokumen/') || url.pathname.startsWith('/api/') || /\.(pdf|webp|png|jpe?g|svg|xml|txt|webmanifest)$/i.test(url.pathname)) return;
    e.preventDefault();
    navigate(url.pathname);
  });

  window.addEventListener('popstate', () => renderApp(false));
  renderApp(false);
  initPwaFloatingToast();

  // Defer Supabase background sync until after initial render so Hero LCP is untouched
  const runDeferredSync = () => {
    supabaseApi.syncUnitFromSupabase('pawidean').then((ok) => { if (ok) renderApp(true); });
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(runDeferredSync, { timeout: 2000 });
  else setTimeout(runDeferredSync, 120);
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initShell);
else initShell();
