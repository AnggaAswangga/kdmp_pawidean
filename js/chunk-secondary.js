// ============================================================================
// LAZY CHUNK: Secondary Pages (#/tentang, #/b2b, #/galeri, #/artikel, #/kontak)
// ============================================================================
import {
  state, persistState, ASSETS, GALLERY_ITEMS, ITEMS_PER_PAGE, escapeHtml, getUnit,
  getActivePartnerships, paginateList, showToast, supabaseApi
} from './store-supabase.js';

export function renderAbout() {
  const unit = getUnit('pawidean');
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <!-- BANNER TENTANG KDMP (GPU ParallaxSection) -->
      <div data-parallax-section data-parallax-speed="0.22" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
        <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
          <picture class="block w-full h-full">
            <source media="(max-width: 767px)" srcset="${ASSETS.heroMobile}" type="image/webp" />
            <img src="${ASSETS.hero}" alt="Profil Lembaga KDMP Desa Pawidean" width="1200" height="675" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
          </picture>
        </div>
        <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/75"></div>
        <div data-reveal="fade-up" class="relative p-6 sm:p-8 max-w-3xl space-y-2">
          <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
            <span>Profil Lembaga</span>
            <span class="text-white/40" aria-hidden="true">·</span>
            <span>Legalitas Badan Hukum</span>
          </div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-white">Tentang KDMP Desa Pawidean, Kecamatan Jatibarang</h1>
        </div>
      </div>

      <section data-reveal="fade-up" class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
              <span>Bagian A</span>
              <span class="text-slate-300" aria-hidden="true">·</span>
              <span>Kelembagaan Resmi</span>
            </div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-kdmp-ink">Koperasi Desa Merah Putih (KDMP) Desa Pawidean</h2>
          </div>
          <button type="button" data-open-sk-modal="${escapeHtml(unit.slug)}" class="px-4 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center gap-2 transition">
            <i data-lucide="file-check-2" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
            Lihat SK Kemenkum
          </button>
        </div>
        <p class="text-sm sm:text-base text-kdmp-muted leading-relaxed">
          <strong>KDMP (Koperasi Desa Merah Putih) Desa Pawidean</strong> merupakan bagian dari program koperasi nasional (mengacu pada <strong>Inpres No. 9 Tahun 2025</strong>) yang dibentuk di <strong>Desa Pawidean, Kecamatan Jatibarang, Kabupaten Indramayu</strong> untuk memperkuat ekonomi desa secara mandiri, transparan, dan berpihak kepada warga.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 class="text-sm font-extrabold text-kdmp-ink uppercase tracking-wider">Legalitas Badan Hukum Resmi</h3>
              <span class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0"></span>
                <span>Sah Berbadan Hukum</span>
              </span>
            </div>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">Nama Badan Hukum</dt><dd class="font-bold text-right">${escapeHtml(unit.legalEntityName)}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">NIK Koperasi</dt><dd class="font-mono font-bold text-right">${escapeHtml(unit.nikKoperasi)}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">NIB (OSS)</dt><dd class="font-mono font-bold text-right">${escapeHtml(unit.legalNib)}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">NPWP (DJP)</dt><dd class="font-mono font-bold text-right">${escapeHtml(unit.legalNpwp)}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">SK Kemenkum RI</dt><dd class="font-bold text-kdmp-primary text-right font-mono text-xs sm:text-sm">${escapeHtml(unit.legalSkAhu)} (${escapeHtml(unit.legalSkDate)})</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">Akta Pendirian</dt><dd class="font-bold text-right">${escapeHtml(unit.legalAkta)}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-kdmp-muted">Notaris</dt><dd class="font-bold text-right">${escapeHtml(unit.legalNotary)}</dd></div>
            </dl>
            <div class="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-2">
              <button type="button" data-open-sk-modal="${escapeHtml(unit.slug)}" class="flex-1 py-2 px-4 rounded-xl border border-kdmp-primary text-kdmp-primary hover:bg-red-50 text-xs font-bold inline-flex items-center justify-center gap-2 transition">
                <i data-lucide="file-text" class="w-4 h-4" aria-hidden="true"></i> Pratinjau Salinan SK (PDF)
              </button>
              <a href="/unit/pawidean" class="py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition">
                Profil &amp; Dokumen Lengkap
              </a>
            </div>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 class="text-sm font-extrabold text-kdmp-ink uppercase tracking-wider mb-4">Pembentukan, Lokasi &amp; Sistem</h3>
            <ul class="space-y-2 text-sm">
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Forum &amp; Waktu</span><span class="font-bold text-right">Musdesus • Mei 2025</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Lokasi Operasional</span><span class="font-bold text-right">Area Lapangan Bola Desa Pawidean</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Kuwu Desa Pawidean</span><span class="font-bold text-right">H. Warsono</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Camat Jatibarang</span><span class="font-bold text-right">Rory Firmansyah</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Unsur Pendampingan</span><span class="font-bold text-right">Unsur Koramil</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Platform Digital</span><span class="font-bold text-kdmp-primary text-right">Terintegrasi Simkopdes</span></li>
              <li class="flex justify-between gap-2"><span class="text-kdmp-muted">Pembiayaan (6%/Th)</span><span class="font-bold text-emerald-800 text-right">Bank Himbara (BRI, BNI, Mandiri, BSI)</span></li>
            </ul>
          </div>
        </div>
      </section>

      <!-- BANNER KOMODITAS MANGGA GEDONG GINCU (GPU ParallaxSection) -->
      <section data-parallax-section data-parallax-speed="0.26" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
        <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
          <img src="${ASSETS.buah}" alt="Hasil Panen Usaha Tani & Mangga Gedong Gincu Indramayu" width="800" height="600" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
        </div>
        <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/80"></div>
        <div data-reveal="fade-up" class="relative p-6 sm:p-8 space-y-6">
          <div class="space-y-2">
            <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
              <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
              <span>Bagian B</span>
              <span class="text-white/40" aria-hidden="true">·</span>
              <span>Komoditas Unggulan &amp; UMKM</span>
            </div>
            <h2 class="text-xl sm:text-2xl font-extrabold text-white">Usaha Tani, Produk UMKM Lokal &amp; Sinergi Mangga Gedong Gincu</h2>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <img src="${ASSETS.buah}" alt="Hasil Panen Usaha Tani & Mangga Gedong Gincu Indramayu" width="800" height="600" loading="lazy" decoding="async" class="rounded-2xl w-full aspect-[4/3] object-cover border border-white/20" />
            <div class="lg:col-span-2 space-y-4 text-sm sm:text-base text-red-50 leading-relaxed">
              <p>
                KDMP Desa Pawidean berfokus pada <strong>simpan pinjam</strong>, <strong>usaha tani (pengelolaan hasil panen)</strong>, <strong>penyediaan kebutuhan pokok murah tanpa tengkulak</strong>, serta <strong>pengelolaan produk UMKM lokal</strong>.
              </p>
              <p>
                Dalam ekosistem agribisnis Kabupaten Indramayu, KDMP mendukung pemasaran <strong>Mangga Gedong Gincu Indramayu</strong> bersertifikat <strong>Indikasi Geografis (IG) nomor <code class="text-amber-200">ID G 000000205</code></strong> (DJKI Kemenkum RI, 6 Agustus 2025).
              </p>
              <div class="pt-2 flex flex-wrap gap-3">
                <a href="/katalog" class="min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#991B1B] text-xs font-bold hover:bg-red-50 inline-flex items-center">Belanja Katalog KDMP Pawidean</a>
                <a href="https://websitemanggagincuindramayu.vercel.app" target="_blank" rel="noopener noreferrer" class="min-h-[44px] px-4 py-2 rounded-xl border border-amber-300/60 text-amber-200 hover:bg-white/10 text-xs font-bold inline-flex items-center gap-2">
                  Buka Portal Mangga Gedong Gincu <i data-lucide="external-link" class="w-3.5 h-3.5" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function renderB2B() {
  const partners = getActivePartnerships();
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <!-- BANNER KEMITRAAN B2B (GPU ParallaxSection) -->
      <div data-parallax-section data-parallax-speed="0.24" class="relative rounded-2xl overflow-hidden bg-slate-900 text-white border border-slate-200">
        <div data-parallax-bg class="parallax-layer pointer-events-none absolute inset-0">
          <img src="${ASSETS.olahan}" alt="Kemitraan B2B, Grosir & Ekspor KDMP Desa Pawidean" width="800" height="600" loading="lazy" decoding="async" class="w-full h-full object-cover opacity-30" />
        </div>
        <div class="absolute inset-0 bg-gradient-to-r from-[#7F1D1D]/95 via-[#991B1B]/85 to-slate-900/75"></div>
        <div data-reveal="fade-up" class="relative p-6 sm:p-8 max-w-3xl space-y-2">
          <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0"></span>
            <span>Kemitraan Pemasaran &amp; Distribusi KDMP Desa Pawidean</span>
          </div>
          <h1 class="text-3xl sm:text-4xl font-extrabold text-white">Kemitraan Grosir, Ekspor &amp; Penyerapan Hasil Panen (B2B)</h1>
          <p class="text-sm sm:text-base text-red-100 mt-2">
            Terbuka bagi pembeli grosir hasil usaha tani Desa Pawidean, mitra Mangga Gedong Gincu Indramayu (IG ID G 000000205), distributor sembako tanpa tengkulak, serta mitra penyerapan produk UMKM lokal.
          </p>
        </div>
      </div>
      ${partners.length ? `
        <section class="space-y-4">
          <div data-reveal="fade-up" class="flex items-center justify-between gap-2">
            <h2 class="text-lg sm:text-xl font-extrabold text-kdmp-ink">Daftar Mitra &amp; Jejaring Resmi (${partners.length})</h2>
            <span class="text-[11px] font-semibold text-kdmp-muted">Dikelola langsung melalui Dashboard Admin CMS</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${partners.map((p, idx) => `
              <article data-reveal="stagger" style="--reveal-delay:${Math.min(idx * 70, 350)}ms" class="bg-white rounded-2xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-sm transition flex flex-col justify-between gap-4">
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
                  <p class="text-xs text-kdmp-muted leading-relaxed pt-2">${escapeHtml(p.description)}</p>
                </div>
                ${p.websiteUrl ? `
                  <a href="${escapeHtml(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="text-xs font-bold text-[#991B1B] hover:underline inline-flex items-center gap-2 pt-2 border-t border-slate-200/80">
                    Kunjungi Tautan Mitra <i data-lucide="external-link" class="w-4 h-4" aria-hidden="true"></i>
                  </a>
                ` : ''}
              </article>
            `).join('')}
          </div>
        </section>
      ` : ''}
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div class="lg:col-span-2 space-y-4">
          <div class="bg-white rounded-2xl p-4 border border-slate-200">
            <h2 class="text-base font-extrabold text-kdmp-ink mb-4">Spesifikasi Pasokan Grosir &amp; Kemitraan</h2>
            <ul class="space-y-2 text-sm text-kdmp-muted">
              <li class="flex items-start gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-kdmp-primary shrink-0 mt-0.5" aria-hidden="true"></i><span><strong>Usaha Tani &amp; Hasil Panen:</strong> Mangga Segar Grade A berlabel QR Traceability &amp; hasil panen petani Desa Pawidean.</span></li>
              <li class="flex items-start gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-kdmp-primary shrink-0 mt-0.5" aria-hidden="true"></i><span><strong>Produk UMKM Lokal:</strong> Olahan pangan UMKM Desa Pawidean, Grade C jus, dan produk siap edar.</span></li>
              <li class="flex items-start gap-2"><i data-lucide="check-circle-2" class="w-4 h-4 text-kdmp-primary shrink-0 mt-0.5" aria-hidden="true"></i><span><strong>Distributor Sembako:</strong> Kemitraan distributor resmi kebutuhan pokok tanpa tengkulak.</span></li>
            </ul>
          </div>
          <div class="bg-white rounded-2xl p-4 border border-slate-200/80 text-xs text-kdmp-muted leading-relaxed flex items-start gap-2">
            <i data-lucide="info" class="w-4 h-4 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
            <span><strong class="text-kdmp-ink">Transparansi &amp; Privasi:</strong> Pengajuan RFQ disimpan ke tabel <code>inquiries</code> Supabase dan kotak masuk pengurus KDMP Desa Pawidean.</span>
          </div>
        </div>
        <form id="rfq-form" class="lg:col-span-3 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 class="text-lg font-extrabold text-kdmp-ink">Formulir Request for Quotation (RFQ)</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label for="rfq-name" class="block text-xs font-bold text-kdmp-ink mb-1">Nama PIC</label><input id="rfq-name" required type="text" placeholder="Nama lengkap penanggung jawab" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
            <div><label for="rfq-org" class="block text-xs font-bold text-kdmp-ink mb-1">Perusahaan / Instansi</label><input id="rfq-org" required type="text" placeholder="Nama perusahaan / distributor" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label for="rfq-contact" class="block text-xs font-bold text-kdmp-ink mb-1">WhatsApp / Email Bisnis</label><input id="rfq-contact" required type="text" placeholder="Nomor WA atau email resmi" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
            <div><label for="rfq-volume" class="block text-xs font-bold text-kdmp-ink mb-1">Estimasi Volume</label><input id="rfq-volume" required type="text" placeholder="Contoh: 1 ton / minggu" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
          </div>
          <div>
            <label for="rfq-commodity" class="block text-xs font-bold text-kdmp-ink mb-1">Komoditas / Kebutuhan</label>
            <select id="rfq-commodity" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="kemitraan_ekspor">Mangga Gedong Gincu Segar (Grade A / Ekspor)</option>
              <option value="olahan_horeca">Mangga Bahan Jus / Frozen Puree / Olahan UMKM</option>
              <option value="bibit_unggul">Bibit Okulasi Mangga Bersertifikat</option>
              <option value="sembako_saprotan">Kemitraan Distribusi Sembako / Penyerapan Panen</option>
            </select>
          </div>
          <div><label for="rfq-msg" class="block text-xs font-bold text-kdmp-ink mb-1">Rincian Spesifikasi &amp; Jadwal</label><textarea id="rfq-msg" rows="3" required placeholder="Tuliskan syarat grading, kemasan, atau tujuan pengiriman..." class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"></textarea></div>
          <button type="submit" class="w-full py-2 px-6 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold text-sm transition">Kirim Permintaan Penawaran (RFQ)</button>
        </form>
      </div>
    </div>
  `;
}

export function renderGallery() {
  const cats = ['Semua', 'Musdesus & Kelembagaan', 'Usaha Tani & Panen', 'UMKM Lokal', 'Sembako & Operasional'];
  const items = state.galleryFilter === 'Semua' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((g) => g.cat === state.galleryFilter);
  const page = paginateList(items, state.galleryPage, ITEMS_PER_PAGE);
  state.galleryPage = page.currentPage;
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div data-reveal="fade-up" class="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div class="space-y-2">
          <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
            <span>Dokumentasi Kegiatan Desa Pawidean</span>
          </div>
          <h1 class="text-3xl font-extrabold text-kdmp-ink">Galeri Kegiatan KDMP Desa Pawidean</h1>
        </div>
        <span class="text-xs text-kdmp-muted">Menampilkan <strong class="text-kdmp-ink">${page.startIndex}–${page.endIndex}</strong> dari <strong class="text-kdmp-ink">${page.totalItems}</strong> foto (${ITEMS_PER_PAGE}/halaman)</span>
      </div>
      <div class="flex flex-wrap gap-2">
        ${cats.map((c) => `
          <button type="button" data-gal-cat="${escapeHtml(c)}" class="min-h-[40px] px-4 py-2 rounded-full text-xs font-bold border transition ${state.galleryFilter === c ? 'bg-kdmp-primary text-white border-kdmp-primary' : 'bg-white text-kdmp-ink border-slate-300 hover:border-kdmp-primary'}">
            ${escapeHtml(c)}
          </button>
        `).join('')}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${page.items.map((g, idx) => `
          <figure data-reveal="stagger" style="--reveal-delay:${Math.min(idx * 70, 350)}ms" class="bg-white rounded-2xl border border-slate-200 overflow-hidden group">
            <button type="button" data-open-lightbox="${g.id}" class="block w-full text-left" aria-label="Perbesar foto ${escapeHtml(g.title)}">
              <div class="aspect-[4/3] overflow-hidden bg-slate-100">
                <img src="${g.img}" alt="${escapeHtml(g.title)}" width="800" height="600" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
              </div>
              <figcaption class="p-4">
                <span class="text-[11px] font-bold text-kdmp-primary">${escapeHtml(g.cat)} • ${escapeHtml(g.date)}</span>
                <div class="text-sm font-extrabold text-kdmp-ink mt-1">${escapeHtml(g.title)}</div>
                <p class="text-xs text-kdmp-muted mt-1 line-clamp-2">${escapeHtml(g.caption)}</p>
              </figcaption>
            </button>
          </figure>
        `).join('')}
      </div>
      ${page.totalPages > 1 ? `
        <nav aria-label="Navigasi Halaman Galeri" class="pt-4 flex flex-wrap items-center justify-center gap-2">
          <button type="button" data-gal-page="${page.currentPage - 1}" ${page.currentPage <= 1 ? 'disabled' : ''} class="min-w-[44px] min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-kdmp-ink hover:border-kdmp-primary disabled:opacity-40 transition">Sebelumnya</button>
          ${Array.from({ length: page.totalPages }, (_, i) => i + 1).map((pNum) => `
            <button type="button" data-gal-page="${pNum}" aria-current="${pNum === page.currentPage ? 'page' : 'false'}" class="min-w-[44px] min-h-[44px] px-4 rounded-xl text-xs font-bold border transition ${pNum === page.currentPage ? 'bg-kdmp-primary text-white border-kdmp-primary shadow-xs' : 'bg-white text-kdmp-ink border-slate-300 hover:border-kdmp-primary'}">${pNum}</button>
          `).join('')}
          <button type="button" data-gal-page="${page.currentPage + 1}" ${page.currentPage >= page.totalPages ? 'disabled' : ''} class="min-w-[44px] min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-xs font-bold text-kdmp-ink hover:border-kdmp-primary disabled:opacity-40 transition">Berikutnya</button>
        </nav>
      ` : ''}
    </div>
  `;
}

export function renderArticles() {
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 fade-in">
      <div class="space-y-2">
        <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
          <span>Informasi Resmi KDMP Desa Pawidean</span>
        </div>
        <h1 class="text-3xl font-extrabold text-kdmp-ink">Berita &amp; Pengumuman KDMP Desa Pawidean</h1>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        ${state.articles.map((art) => `
          <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col">
            <img src="${art.image}" alt="${escapeHtml(art.title)}" width="800" height="600" loading="lazy" decoding="async" class="w-full aspect-[4/3] object-cover" />
            <div class="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div class="text-xs font-bold text-kdmp-primary">${escapeHtml(art.category)} • ${escapeHtml(art.date)}</div>
                <h2 class="text-base font-extrabold text-kdmp-ink mt-2 leading-snug">${escapeHtml(art.title)}</h2>
                <p class="text-xs text-kdmp-muted mt-2 leading-relaxed">${escapeHtml(art.summary)}</p>
              </div>
              <button type="button" data-read-article="${art.id}" class="mt-4 text-xs font-extrabold text-kdmp-primary hover:underline text-left inline-flex items-center gap-1">
                Baca Artikel Lengkap <i data-lucide="arrow-right" class="w-3.5 h-3.5" aria-hidden="true"></i>
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

export function renderContact() {
  return `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 fade-in">
      <div class="max-w-3xl space-y-2">
        <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B] shrink-0"></span>
          <span>Layanan Sekretariat &amp; Keanggotaan</span>
        </div>
        <h1 class="text-3xl font-extrabold text-kdmp-ink">Kontak &amp; Formulir Minat Gabung Anggota KDMP Desa Pawidean</h1>
        <p class="text-sm text-kdmp-muted mt-2">
          Demi keamanan privasi data publik, formulir online ini tidak mengumpulkan NIK atau dokumen keuangan pribadi. Verifikasi berkas anggota maupun pengajuan Simpan Pinjam Bank Himbara (6%/tahun) dilakukan langsung di gerai operasional KDMP Desa Pawidean.
        </p>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div class="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 class="text-base font-extrabold text-kdmp-ink">Lokasi Operasional &amp; Contact Person</h2>
          <div class="space-y-4 text-sm text-kdmp-muted">
            <p><strong class="text-kdmp-ink block">Contact Person (Ketua KDMP):</strong> Pak Yahya S.Tp &middot; <a href="https://wa.me/6285951672870?text=Halo%20Pak%20Yahya%20(Ketua%20KDMP%20Desa%20Pawidean)%2C%20saya%20ingin%20bertanya%20mengenai%20layanan%20koperasi." target="_blank" rel="noopener noreferrer" class="font-mono font-bold text-emerald-700 hover:underline">+62 859-5167-2870</a></p>
            <p><strong class="text-kdmp-ink block">Lokasi Gerai &amp; Soft Opening:</strong> Blok Desa RT. 014 RW. 004 (Sekitar Area Lapangan Bola Desa Pawidean), Kec. Jatibarang, Kab. Indramayu 45273</p>
            <p><strong class="text-kdmp-ink block">Jam Layanan:</strong> Senin–Sabtu, 08.00–16.00 WIB</p>
            <p><strong class="text-kdmp-ink block">Rekening Resmi:</strong> Bank Mandiri 1340031434763 A.N. KOPERASI DESA MERAH PUTIH PAWIDEAN</p>
            <p><strong class="text-kdmp-ink block">Sistem &amp; Pembiayaan:</strong> Terintegrasi Simkopdes • Bank Himbara (BRI, BNI, Mandiri, BSI) bunga 6%/tahun</p>
          </div>
          <a href="https://wa.me/6285951672870?text=Halo%20Pak%20Yahya%20(Ketua%20KDMP%20Desa%20Pawidean)%2C%20saya%20ingin%20berkomunikasi%20mengenai%20pendaftaran%20anggota%20atau%20layanan%20koperasi." target="_blank" rel="noopener noreferrer" class="w-full min-h-[44px] py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition">
            <i data-lucide="message-circle" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
            Chat WhatsApp Pak Yahya (+62 859-5167-2870)
          </a>
        </div>
        <form id="contact-form" class="lg:col-span-3 bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <h2 class="text-lg font-extrabold text-kdmp-ink">Kirim Minat Pendaftaran Anggota / Layanan</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label for="c-type" class="block text-xs font-bold text-kdmp-ink mb-1">Jenis Pengajuan</label>
              <select id="c-type" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                <option value="pendaftaran_anggota">Minat Pendaftaran Anggota Baru</option>
                <option value="simpan_pinjam">Konsultasi Simpan Pinjam (Himbara 6%/Th)</option>
                <option value="sembako_saprotan">Pendaftaran Produk UMKM / Hasil Tani</option>
                <option value="buah_segar">Pertanyaan Katalog &amp; Layanan</option>
              </select>
            </div>
            <div>
              <label for="c-village" class="block text-xs font-bold text-kdmp-ink mb-1">Asal Domisili</label>
              <select id="c-village" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                <option>Warga Desa Pawidean (Kec. Jatibarang)</option>
                <option>Pelaku UMKM Desa Pawidean</option>
                <option>Kelompok Tani Desa Pawidean</option>
                <option>Mitra / Pembeli Luar Desa Pawidean</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label for="c-name" class="block text-xs font-bold text-kdmp-ink mb-1">Nama Lengkap</label><input id="c-name" required type="text" placeholder="Nama lengkap Anda" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
            <div><label for="c-contact" class="block text-xs font-bold text-kdmp-ink mb-1">Kontak WhatsApp</label><input id="c-contact" required type="text" placeholder="Contoh: 0812xxxxxxxx" class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm" /></div>
          </div>
          <div><label for="c-msg" class="block text-xs font-bold text-kdmp-ink mb-1">Pesan / Kebutuhan Layanan</label><textarea id="c-msg" rows="3" required placeholder="Sampaikan layanan KDMP Desa Pawidean yang diminati..." class="w-full px-4 py-2 rounded-xl border border-slate-300 text-sm"></textarea></div>
          <button type="submit" class="w-full py-2 px-6 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold text-sm transition">Kirim ke Pengurus KDMP Desa Pawidean</button>
        </form>
      </div>
    </div>
  `;
}

export function bindSecondaryEvents(renderApp) {
  const rfqForm = document.getElementById('rfq-form');
  if (rfqForm) {
    rfqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const unit = getUnit('pawidean');
      const topic = document.getElementById('rfq-commodity').value;
      const entry = {
        id: 'rfq-' + Date.now(), type: topic, isExportRfq: topic === 'kemitraan_ekspor',
        sender: document.getElementById('rfq-name').value.trim(),
        org: document.getElementById('rfq-org').value.trim(),
        contact: document.getElementById('rfq-contact').value.trim(),
        topic, volume: document.getElementById('rfq-volume').value.trim(),
        message: document.getElementById('rfq-msg').value.trim(),
        status: 'new', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
      };
      state.inbox.unshift(entry);
      persistState();
      await supabaseApi.submitInquiry(unit, entry).catch(() => {});
      rfqForm.reset();
      showToast('Permintaan penawaran (RFQ) berhasil dikirim ke Pengurus KDMP!', 'success');
    });
  }

  document.querySelectorAll('[data-gal-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.galleryFilter = btn.dataset.galCat;
      state.galleryPage = 1;
      renderApp(true);
    });
  });

  document.querySelectorAll('[data-gal-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.galleryPage = Math.max(1, parseInt(btn.dataset.galPage, 10) || 1);
      renderApp(false);
    });
  });

  document.querySelectorAll('[data-open-lightbox]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = GALLERY_ITEMS.find((g) => g.id === btn.dataset.openLightbox);
      const mod = await import('./chunk-cart-modals.js');
      mod.openLightboxModal(item);
    });
  });

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const unit = getUnit('pawidean');
      const topic = document.getElementById('c-type').value;
      const entry = {
        id: 'cnt-' + Date.now(), type: topic, isExportRfq: false,
        sender: document.getElementById('c-name').value.trim(),
        org: document.getElementById('c-village').value,
        contact: document.getElementById('c-contact').value.trim(),
        topic, volume: '', message: document.getElementById('c-msg').value.trim(),
        status: 'new', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
      };
      state.inbox.unshift(entry);
      persistState();
      await supabaseApi.submitInquiry(unit, entry).catch(() => {});
      contactForm.reset();
      showToast('Formulir Anda telah diterima oleh Pengurus KDMP Desa Pawidean!', 'success');
    });
  }
}
