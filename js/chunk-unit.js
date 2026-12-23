// ============================================================================
// LAZY CHUNK: Unit Profile (#/unit/pawidean) + Lazy-Loaded Leaflet Map +
// 4 Dokumen Resmi + Akun Bank Mandiri + 6 Layanan & Gerai + Bagan Struktur
// ============================================================================
import {
  state, ASSETS, DOC_CATEGORIES, escapeHtml, getUnit, copyText,
  formatIndoDate, renderQrisSvg, showToast
} from './store-supabase.js';

let leafletMap = null;
let leafletTileLayer = null;
let isSatellite = false;
let leafletLoaderPromise = null;

function loadLeafletOnDemand() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoaderPromise) return leafletLoaderPromise;
  leafletLoaderPromise = new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-lazy-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-lazy-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return leafletLoaderPromise;
}

export function destroyUnitMap() {
  if (leafletMap) {
    try { leafletMap.remove(); } catch (_) { /* ignore */ }
    leafletMap = null;
    leafletTileLayer = null;
  }
}

export function renderUnitStorefront(slug, renderProductCard) {
  const unit = getUnit(slug);
  const unitItems = state.catalog.filter((i) => i.unitSlug === unit.slug);
  const isAdmin = Boolean(state.session);
  const addr = unit.addressDetail;
  const coords = unit.coords || { lat: -6.43667, lng: 108.29250 };
  const coordsStr = `${coords.lat},${coords.lng}`;
  const pengurus = unit.pengurus || [];
  const pengawas = unit.pengawas || [];
  const bankAccounts = unit.bankAccounts || [];
  const primaryBank = bankAccounts.find((b) => b.utama) || bankAccounts[0];
  const activeMain = state.unitMainTab || 'profil';
  const activeDocKey = DOC_CATEGORIES.some((d) => d.id === state.unitDocTab) ? state.unitDocTab : 'akta_pendirian';
  const activeDocMeta = DOC_CATEGORIES.find((d) => d.id === activeDocKey) || DOC_CATEGORIES[0];
  const activeDocRows = (unit.documents && unit.documents[activeDocKey]) || [];

  const mainTabs = [
    { id: 'profil', label: 'Profil' },
    { id: 'dokumen', label: 'Dokumen Koperasi (4)' },
    { id: 'bank', label: 'Akun Bank' },
    { id: 'gerai', label: '6 Layanan & Gerai' },
    { id: 'potensi', label: 'Potensi Desa & KBLI' }
  ];

  let tabBodyHtml = '';
  if (activeMain === 'profil') {
    tabBodyHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside class="lg:col-span-4 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div class="relative h-36 bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-slate-900">
            <picture class="block w-full h-full">
              <source media="(max-width: 767px)" srcset="${ASSETS.heroMobile}" type="image/webp" />
              <img src="${ASSETS.hero}" alt="Banner ${escapeHtml(unit.name)}" width="1200" height="675" fetchpriority="high" decoding="async" class="w-full h-full object-cover opacity-35" />
            </picture>
            <div class="absolute -bottom-8 left-5 w-16 h-16 rounded-full bg-white p-2 shadow-md border border-slate-200 flex items-center justify-center">
              <img src="${ASSETS.logo}" alt="Logo ${escapeHtml(unit.name)}" width="688" height="512" decoding="async" class="w-full h-full object-contain" />
            </div>
          </div>

          <div class="pt-12 px-6 pb-6 space-y-4">
            <div>
              <h1 class="text-lg font-extrabold text-[#0F172A] leading-snug">${escapeHtml(unit.name)}</h1>
              <p class="text-xs font-medium text-[#475569] mt-0.5">Unit Desa Resmi • Kecamatan Jatibarang, Indramayu</p>
            </div>

            <dl class="space-y-2 text-xs border-t border-slate-100 pt-4">
              <div class="flex justify-between gap-2"><dt class="text-[#475569]">NIK Koperasi:</dt><dd class="font-mono font-bold text-[#0F172A]">${escapeHtml(unit.nikKoperasi)}</dd></div>
              <div class="flex justify-between gap-2"><dt class="text-[#475569]">NIB:</dt><dd class="font-mono font-bold text-[#0F172A]">${escapeHtml(unit.legalNib)}</dd></div>
              <div class="flex justify-between gap-2"><dt class="text-[#475569]">NPWP:</dt><dd class="font-mono font-bold text-[#0F172A]">${escapeHtml(unit.legalNpwp)}</dd></div>
              <div class="pt-1"><dt class="text-[#475569]">SK Pembentukan (AHU):</dt><dd class="font-mono font-bold text-[#0F172A] mt-0.5 break-all">${escapeHtml(unit.legalSkAhu)}</dd></div>
              ${primaryBank ? `
                <div class="pt-2 mt-2 border-t border-slate-100 flex justify-between gap-2">
                  <dt class="text-[#475569]">Rekening Utama:</dt>
                  <dd class="font-mono font-bold text-[#991B1B] text-right">${escapeHtml(primaryBank.bank.replace(/^Bank\s+/i, ''))} ${escapeHtml(primaryBank.nomor)}</dd>
                </div>
              ` : ''}
              <div class="pt-2 mt-2 border-t border-slate-100 flex justify-between gap-2">
                <dt class="text-[#475569]">Contact Person:</dt>
                <dd class="text-right"><a href="https://wa.me/${escapeHtml(unit.waDigits)}?text=${encodeURIComponent('Halo Pak Yahya (Ketua KDMP Desa Pawidean), saya ingin menanyakan informasi unit koperasi.')}" target="_blank" rel="noopener noreferrer" class="font-mono font-bold text-emerald-700 hover:underline">+62 859-5167-2870</a><span class="block text-[10.5px] text-[#475569]">Pak Yahya (Ketua)</span></dd>
              </div>
            </dl>

            <div class="space-y-2 pt-1">
              <button type="button" id="btn-lihat-klasifikasi" data-unit-slug="${escapeHtml(unit.slug)}" class="w-full py-2 px-4 rounded-xl border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] text-xs font-bold text-[#0F172A] transition">Lihat Klasifikasi</button>
              <div class="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-[#92400E] via-[#D97706] to-[#92400E] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm">
                <i data-lucide="check-circle-2" class="w-4 h-4" aria-hidden="true"></i> Berbadan Hukum
              </div>
              <button type="button" data-open-sk-modal="${escapeHtml(unit.slug)}" class="w-full py-2 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-[#991B1B] text-xs font-bold flex items-center justify-center gap-2 transition">
                <i data-lucide="file-check-2" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i> Lihat SK Kemenkum (PDF)
              </button>
              <a href="/anggota" class="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition">
                <i data-lucide="users" class="w-4 h-4 text-amber-300" aria-hidden="true"></i> Kelola Data Anggota (Pengurus)
              </a>
            </div>
          </div>
        </aside>

        <div class="lg:col-span-8 space-y-6">
          <div data-reveal="fade-up" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-2">
            <h2 class="text-base font-extrabold text-[#0F172A]">Tentang Koperasi</h2>
            <p class="text-sm text-[#475569] leading-relaxed">${escapeHtml(unit.about)}</p>
            <p class="text-xs text-[#475569] leading-relaxed">${escapeHtml(unit.formation)} • ${escapeHtml(unit.digitalSystem)} • ${escapeHtml(unit.financing)}.</p>
          </div>

          <div data-reveal="fade-up" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 class="text-base font-extrabold text-[#0F172A]">Kedudukan</h2>
              <div class="flex items-center gap-2">
                <button type="button" id="btn-map-recenter" class="px-2 py-1 rounded-lg border border-slate-200 hover:border-[#991B1B] text-[11px] font-bold text-[#0F172A]">Pusatkan</button>
                <button type="button" id="btn-map-layer" class="px-2 py-1 rounded-lg border border-slate-200 hover:border-[#991B1B] text-[11px] font-bold text-[#0F172A]">Satelit / Jalan</button>
                <span class="text-[11px] font-mono text-[#475569] bg-slate-100 px-2 py-1 rounded-lg">${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}</span>
              </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              <div class="flex flex-col justify-between gap-4">
                <div class="grid grid-cols-2 gap-2 text-xs">
                  <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Provinsi</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.provinsi)}</strong></div>
                  <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Kabupaten/Kota</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.kabupaten)}</strong></div>
                  <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Kecamatan</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.kecamatan)}</strong></div>
                  <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Kelurahan/Desa</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.desa)}</strong></div>
                  <div class="col-span-2 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Kode Pos / Kemendagri</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.kodePos)} • ${escapeHtml(unit.kemendagriCode || '32.12.13.2008')}</strong></div>
                  <div class="col-span-2 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><span class="block text-[11px] text-[#475569]">Alamat Lengkap</span><strong class="text-[#0F172A] mt-0.5 block">${escapeHtml(addr.lengkap)}, Desa Pawidean (Area Lapangan Bola Desa Pawidean)</strong></div>
                </div>
                <button type="button" id="btn-copy-unit-address" data-address-text="${escapeHtml(`${unit.name}, ${addr.lengkap}, Desa ${addr.desa}, Kec. ${addr.kecamatan}, ${addr.kabupaten}, ${addr.provinsi} ${addr.kodePos}`)}" class="w-full py-2 px-4 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold flex items-center justify-center gap-2 transition">
                  <i data-lucide="copy" class="w-4 h-4" aria-hidden="true"></i> <span>Salin Alamat</span>
                </button>
              </div>

              <!-- Peta Kedudukan: Lazy-Loaded Leaflet On-Demand (Fallback Google Maps Lazy Iframe) -->
              <div class="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[250px] flex flex-col">
                <div id="unit-leaflet-map" class="w-full flex-1 min-h-[210px] bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                  Memuat peta interaktif Desa Pawidean...
                </div>
                <a href="https://www.google.com/maps/search/?api=1&query=${coordsStr}" target="_blank" rel="noopener noreferrer" class="py-2 px-4 bg-white border-t border-slate-200 text-xs font-bold text-[#991B1B] hover:bg-red-50 flex items-center justify-center gap-2">
                  <i data-lucide="map-pin" class="w-3.5 h-3.5" aria-hidden="true"></i>
                  Buka di Google Maps (${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)})
                  <i data-lucide="external-link" class="w-3 h-3" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>

          <div data-reveal="fade-up" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-6">
            <div>
              <h2 class="text-base font-extrabold text-[#0F172A] mb-4">Pengurus (${pengurus.length})</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                ${pengurus.map((person) => `
                  <div class="flex items-center gap-4 p-4 rounded-xl bg-white border border-slate-200/80 hover:border-slate-300 transition">
                    <span class="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-[#991B1B] font-extrabold text-xs flex items-center justify-center shrink-0">${escapeHtml(person.name.slice(0, 2).toUpperCase())}</span>
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-[#0F172A] truncate">${escapeHtml(person.name)}</div>
                      <div class="text-[11px] font-medium text-[#475569] leading-tight">${escapeHtml(person.role)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="pt-4 border-t border-slate-200/80">
              <h2 class="text-base font-extrabold text-[#0F172A] mb-4">Pengawas (${pengawas.length})</h2>
              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                ${pengawas.map((person) => `
                  <div class="flex items-center gap-4 p-4 rounded-xl bg-white border border-slate-200/80 hover:border-slate-300 transition">
                    <span class="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center shrink-0">${escapeHtml(person.name.slice(0, 2).toUpperCase())}</span>
                    <div class="min-w-0">
                      <div class="text-xs font-extrabold text-[#0F172A] truncate">${escapeHtml(person.name)}</div>
                      <div class="text-[11px] font-medium text-[#475569] leading-tight">${escapeHtml(person.role)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="pt-4 border-t border-slate-100 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 class="text-base font-extrabold text-[#0F172A]">Bagan Struktur Pengawas &amp; Pengurus</h2>
                  <p class="text-xs text-[#475569]">Bagan resmi struktur organisasi ${escapeHtml(unit.name)}.</p>
                </div>
                <button type="button" data-zoom-struktur="${ASSETS.struktur}" class="px-4 py-2 rounded-xl border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] text-xs font-bold text-[#0F172A] inline-flex items-center gap-2 transition">
                  <i data-lucide="zoom-in" class="w-3.5 h-3.5" aria-hidden="true"></i> Perbesar Bagan
                </button>
              </div>
              <figure class="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 overflow-hidden">
                <button type="button" data-zoom-struktur="${ASSETS.struktur}" class="block w-full max-w-2xl mx-auto group cursor-zoom-in" aria-label="Perbesar bagan struktur pengawas dan pengurus KDMP Desa Pawidean">
                  <img src="${ASSETS.struktur}" alt="Struktur Pengawas dan Pengurus Koperasi Desa Merah Putih Pawidean" width="883" height="900" loading="lazy" decoding="async" class="w-full h-auto rounded-xl shadow-xs border border-slate-200 bg-white group-hover:opacity-95 transition" />
                </button>
                <figcaption class="text-center text-[11px] text-[#475569] mt-2">Klik gambar untuk memperbesar bagan Struktur Pengawas &amp; Pengurus KDMP Desa Pawidean.</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (activeMain === 'dokumen') {
    tabBodyHtml = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="text-xl font-extrabold text-[#0F172A]">Dokumen Koperasi (4 Dokumen Resmi)</h2>
            <p class="text-xs sm:text-sm text-[#475569] mt-1">
              Akta Pendirian, NIB, NPWP, dan SK AHU Kemenkumham ${escapeHtml(unit.name)} — tersinkron ke tabel Supabase <code>unit_documents</code>.
            </p>
          </div>
          <div class="flex gap-2">
            ${isAdmin ? `
              <button type="button" data-add-doc="${activeDocKey}" class="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition">
                <i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Perubahan
              </button>
            ` : `
              <a href="/login" class="px-4 py-2 rounded-xl border border-slate-300 hover:border-[#991B1B] text-[#0F172A] text-xs font-bold inline-flex items-center gap-2 transition">
                <i data-lucide="shield-check" class="w-4 h-4 text-[#991B1B]" aria-hidden="true"></i> Login Pengurus untuk Ubah
              </a>
            `}
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${DOC_CATEGORIES.map((dc) => {
            const list = (unit.documents && unit.documents[dc.id]) || [];
            const latest = list[0];
            const isEmpty = !latest || !latest.number;
            const active = dc.id === activeDocKey;
            return `
              <button type="button" data-unit-doctab="${dc.id}" class="text-left p-4 rounded-2xl border transition space-y-2 bg-white ${active ? 'border-[#991B1B] ring-1 ring-[#991B1B]/15' : 'border-slate-200/80 hover:border-slate-300'}">
                <div class="flex items-center justify-between gap-2">
                  <i data-lucide="${dc.icon}" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                  <span class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span class="w-1.5 h-1.5 rounded-full ${isEmpty ? 'bg-amber-500' : 'bg-emerald-600'}"></span>
                    ${isEmpty ? 'Belum Diisi' : 'Tersedia'}
                  </span>
                </div>
                <p class="text-xs font-extrabold text-[#0F172A] leading-snug">${escapeHtml(dc.label)}</p>
                <p class="text-[11px] font-mono text-[#475569] truncate">${escapeHtml(isEmpty ? 'Diisi melalui Panel Admin' : latest.number)}</p>
              </button>
            `;
          }).join('')}
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${DOC_CATEGORIES.map((sub) => {
            const isActive = activeDocKey === sub.id;
            const cnt = ((unit.documents && unit.documents[sub.id]) || []).length;
            return `
              <button type="button" data-unit-doctab="${sub.id}" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition bg-white ${isActive ? 'border-[#991B1B] text-[#991B1B]' : 'border-slate-200 text-[#475569] hover:border-slate-300'}">
                <span class="w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#991B1B]' : 'bg-slate-400'}"></span>
                <span>${escapeHtml(sub.label)}</span>
                <span class="text-slate-300" aria-hidden="true">·</span>
                <span class="text-[11px] font-mono text-slate-500">${cnt}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="flex items-start gap-4 p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80">
          <i data-lucide="${activeDocMeta.icon}" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
          <div class="space-y-1">
            <h3 class="text-sm font-extrabold text-[#0F172A]">${escapeHtml(activeDocMeta.label)}</h3>
            <p class="text-xs text-[#475569]">${escapeHtml(activeDocMeta.desc)}</p>
          </div>
        </div>

        <div>
          <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-4">
            <i data-lucide="history" class="w-4 h-4 text-[#991B1B] stroke-[1.75]" aria-hidden="true"></i>
            <span>Riwayat Perubahan Dokumen</span>
            <span class="text-slate-300" aria-hidden="true">·</span>
            <span class="text-[#0F172A] font-bold">${activeDocRows.length}</span>
          </div>

          <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-[#991B1B] text-white">
                <tr>
                  <th class="py-2 px-4 font-bold">No.</th>
                  <th class="py-2 px-4 font-bold">Nama Tertera pada Dokumen</th>
                  <th class="py-2 px-4 font-bold">Nomor</th>
                  <th class="py-2 px-4 font-bold">Tanggal Berlaku</th>
                  <th class="py-2 px-4 font-bold">Keterangan</th>
                  <th class="py-2 px-4 font-bold text-center">File</th>
                  ${isAdmin ? '<th class="py-2 px-4 font-bold text-right">Aksi</th>' : ''}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 bg-white">
                ${activeDocRows.map((row, rIdx) => `
                  <tr class="hover:bg-slate-50">
                    <td class="py-2 px-4 font-bold">${rIdx + 1}</td>
                    <td class="py-2 px-4">
                      <div class="font-extrabold text-[#0F172A]">${escapeHtml(row.entityName)}</div>
                      <div class="flex gap-2 mt-1">
                        ${row.isCurrent ? '<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">Terkini</span>' : ''}
                        <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">${escapeHtml(row.tag || 'DOKUMEN')}</span>
                      </div>
                    </td>
                    <td class="py-2 px-4 font-mono font-bold ${row.number ? 'text-[#0F172A]' : 'text-amber-700 italic font-sans'}">${escapeHtml(row.number || 'Belum diisi')}</td>
                    <td class="py-2 px-4 font-semibold whitespace-nowrap">${escapeHtml(formatIndoDate(row.effectiveDate))}</td>
                    <td class="py-2 px-4 text-[#475569]">${escapeHtml(row.note || '-')}</td>
                    <td class="py-2 px-4 text-center">
                      ${row.fileUrl ? `
                        <button type="button" data-open-doc-pdf="${escapeHtml(row.fileUrl)}" data-doc-title="${escapeHtml(activeDocMeta.label)}" data-doc-number="${escapeHtml(row.number)}" data-doc-date="${escapeHtml(formatIndoDate(row.effectiveDate))}" data-doc-note="${escapeHtml(row.note)}" class="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] font-bold transition">
                          <i data-lucide="file-text" class="w-3.5 h-3.5" aria-hidden="true"></i> Lihat File
                        </button>
                      ` : '<span class="text-[11px] text-slate-400 italic">Belum ada file</span>'}
                    </td>
                    ${isAdmin ? `
                      <td class="py-2 px-4 text-right whitespace-nowrap">
                        <button type="button" data-edit-doc="${activeDocKey}:${rIdx}" class="px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-white font-bold inline-flex items-center gap-1">
                          <i data-lucide="pencil" class="w-3 h-3" aria-hidden="true"></i> Ubah
                        </button>
                      </td>
                    ` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div class="md:hidden space-y-4">
            ${activeDocRows.map((row, rIdx) => `
              <div class="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">${row.isCurrent ? 'Terkini • ' : ''}${escapeHtml(row.tag || 'DOKUMEN')}</span>
                  <span class="font-semibold text-[#475569]">${escapeHtml(formatIndoDate(row.effectiveDate))}</span>
                </div>
                <div class="font-extrabold text-[#0F172A]">${escapeHtml(row.entityName)}</div>
                <div class="font-mono font-bold text-[#991B1B] break-all">No: ${escapeHtml(row.number || 'Belum diisi')}</div>
                <p class="text-[#475569]">${escapeHtml(row.note || '-')}</p>
                <div class="flex flex-wrap gap-2 pt-1">
                  ${row.fileUrl ? `<button type="button" data-open-doc-pdf="${escapeHtml(row.fileUrl)}" data-doc-title="${escapeHtml(activeDocMeta.label)}" data-doc-number="${escapeHtml(row.number)}" data-doc-date="${escapeHtml(formatIndoDate(row.effectiveDate))}" data-doc-note="${escapeHtml(row.note)}" class="flex-1 py-2 px-4 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-white font-bold flex items-center justify-center gap-2"><i data-lucide="file-text" class="w-3.5 h-3.5" aria-hidden="true"></i> Lihat File</button>` : ''}
                  ${isAdmin ? `<button type="button" data-edit-doc="${activeDocKey}:${rIdx}" class="px-4 py-2 rounded-lg border border-[#991B1B] text-[#991B1B] font-bold">Ubah</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  } else if (activeMain === 'bank') {
    tabBodyHtml = `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 class="text-xl font-extrabold text-[#0F172A]">Akun Bank Resmi Koperasi</h2>
            <p class="text-xs sm:text-sm text-[#475569] mt-1">Rekening resmi ${escapeHtml(unit.name)} — tersinkron ke tabel Supabase <code>unit_bank_accounts</code>.</p>
          </div>
          ${isAdmin ? `
            <button type="button" data-add-bank="${escapeHtml(unit.slug)}" class="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs transition">
              <i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Rekening Bank
            </button>
          ` : `
            <a href="/login" class="px-4 py-2 rounded-xl border border-slate-300 hover:border-[#991B1B] text-[#0F172A] text-xs font-bold inline-flex items-center gap-2 transition">
              <i data-lucide="shield-check" class="w-4 h-4 text-[#991B1B]" aria-hidden="true"></i> Kelola di Panel Admin
            </a>
          `}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          ${bankAccounts.map((b, bIdx) => `
            <div class="${b.utama ? 'bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#B91C1C] text-white shadow-xs' : 'bg-white text-[#0F172A] border border-slate-200/80'} rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-4">
              <div class="flex items-start justify-between gap-4">
                <div class="space-y-1">
                  ${b.utama ? '<div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200"><span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span><span>Rekening Utama</span></div>' : ''}
                  <div class="text-base font-extrabold tracking-tight">${escapeHtml(b.bank)}</div>
                  <p class="text-xs ${b.utama ? 'text-red-100' : 'text-[#475569]'}">${escapeHtml(b.cabang || 'Rekening Koperasi')}</p>
                </div>
                <i data-lucide="landmark" class="w-5 h-5 ${b.utama ? 'text-amber-300' : 'text-[#991B1B]'} stroke-[1.75] shrink-0 mt-1" aria-hidden="true"></i>
              </div>
              <div class="space-y-1">
                <p class="text-[10.5px] uppercase tracking-wider ${b.utama ? 'text-red-200' : 'text-slate-400'}">Nomor Rekening</p>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <p class="text-xl sm:text-2xl font-mono font-extrabold tracking-wider">${escapeHtml(b.nomor)}</p>
                  <button type="button" data-copy-bank-num="${escapeHtml(b.nomor)}" data-copy-bank-name="${escapeHtml(b.bank)}" class="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg ${b.utama ? 'bg-white text-[#991B1B] hover:bg-red-50' : 'bg-[#991B1B] text-white hover:bg-[#B91C1C]'} transition shrink-0">
                    <i data-lucide="copy" class="w-3.5 h-3.5" aria-hidden="true"></i> Salin No. Rekening
                  </button>
                </div>
                <p class="text-xs font-bold tracking-wide pt-1 ${b.utama ? 'text-amber-200' : 'text-[#991B1B]'}">A.N. ${escapeHtml(b.atasNama)}</p>
              </div>
              ${isAdmin ? `
                <div class="pt-4 border-t ${b.utama ? 'border-white/15' : 'border-slate-200'} flex items-center justify-end gap-4 text-xs">
                  <button type="button" data-edit-bank="${bIdx}" class="font-bold hover:underline ${b.utama ? 'text-white' : 'text-[#991B1B]'}">Edit</button>
                  ${bankAccounts.length > 1 ? `<button type="button" data-del-bank="${bIdx}" class="font-bold hover:underline ${b.utama ? 'text-red-200' : 'text-rose-700'}">Hapus</button>` : ''}
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (activeMain === 'gerai') {
    tabBodyHtml = `
      <div class="space-y-8">
        <div class="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div class="lg:col-span-2 space-y-4">
            <div class="flex items-start gap-4">
              <i data-lucide="store" class="w-6 h-6 text-[#991B1B] stroke-[1.75] shrink-0 mt-1" aria-hidden="true"></i>
              <div class="space-y-2">
                <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Gerai Resmi KDMP</div>
                <h2 class="text-xl font-extrabold text-[#0F172A]">6 Layanan Resmi &amp; Gerai KDMP Pawidean</h2>
                <p class="text-xs sm:text-sm text-[#475569]">Lokasi operasional: ${escapeHtml(unit.address)} • ${escapeHtml(unit.hours)}</p>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${state.services.filter((s) => s.isActive !== false).map((svc, i) => `
                <div data-reveal="stagger" style="--reveal-delay:${Math.min(i * 70, 350)}ms" class="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                  <div class="flex items-center gap-2">
                    <i data-lucide="${svc.icon || 'grid-2x2'}" class="w-4 h-4 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                    <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(svc.badge || `Layanan #${i + 1}`)}</span>
                  </div>
                  <div class="text-sm font-extrabold text-[#0F172A]">${i + 1}. ${escapeHtml(svc.title)}</div>
                  <p class="text-xs text-[#475569] leading-relaxed">${escapeHtml(svc.short)}</p>
                </div>
              `).join('')}
            </div>
          </div>
          <div>${renderQrisSvg(unit.name, unit.qrisLabel)}</div>
        </div>
        <section>
          <h2 data-reveal="fade-up" class="text-xl font-extrabold text-kdmp-ink mb-4">Katalog Produk ${escapeHtml(unit.name)} (${unitItems.length} Produk)</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${unitItems.map((item, idx) => renderProductCard(item, idx)).join('')}</div>
        </section>
      </div>
    `;
  } else if (activeMain === 'potensi') {
    tabBodyHtml = `
      <div class="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
        <div class="flex items-start gap-4">
          <i data-lucide="sprout" class="w-6 h-6 text-[#991B1B] stroke-[1.75] shrink-0 mt-1" aria-hidden="true"></i>
          <div class="space-y-2">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Potensi &amp; KBLI Desa</div>
            <h2 class="text-xl font-extrabold text-[#0F172A]">Potensi Desa Pawidean &amp; Bidang Usaha (KBLI)</h2>
            <p class="text-sm text-[#475569] leading-relaxed">
              Perdagangan kebutuhan pokok tanpa tengkulak, usaha tani &amp; penyerapan hasil bumi termasuk Mangga Gedong Gincu Indramayu (IG ID G 000000205), produk UMKM lokal, dan simpan pinjam terintegrasi Simkopdes dengan pembiayaan Bank Himbara bunga 6% per tahun.
            </p>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><strong class="text-sm text-[#0F172A] block mb-1">Perdagangan &amp; Sembako Murah</strong><p class="text-[#475569] leading-relaxed">Distribusi langsung kebutuhan pokok tanpa tengkulak di Blok Desa / area Lapangan Bola Pawidean.</p></div>
          <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><strong class="text-sm text-[#0F172A] block mb-1">Usaha Tani &amp; Mangga IG</strong><p class="text-[#475569] leading-relaxed">Pengelolaan hasil panen petani, bibit unggul, pupuk HET, dan Mangga Gedong Gincu Indramayu (ID G 000000205).</p></div>
          <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200"><strong class="text-sm text-[#0F172A] block mb-1">UMKM Lokal &amp; Simpan Pinjam</strong><p class="text-[#475569] leading-relaxed">Kurasi produk UMKM warga didukung kredit modal usaha Bank Himbara bunga 6%/tahun.</p></div>
        </div>
        <div class="flex flex-wrap gap-4 pt-1">
          <a href="/katalog" class="px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold transition">Jelajahi Katalog Produk</a>
          <a href="/b2b" class="px-4 py-2 rounded-xl border border-slate-300 hover:border-[#991B1B] text-[#0F172A] text-xs font-bold transition">Ajukan Kemitraan B2B / Grosir</a>
        </div>
      </div>
    `;
  }

  return `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-[#0F172A] fade-in">
      <div role="tablist" aria-label="Navigasi Profil KDMP Pawidean" class="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200 mb-6 pb-px">
        ${mainTabs.map((tab) => {
          const isActive = activeMain === tab.id;
          return `<button type="button" role="tab" aria-selected="${isActive}" data-unit-maintab="${tab.id}" class="shrink-0 px-4 py-2 text-sm font-bold border-b-2 transition ${isActive ? 'border-[#991B1B] text-[#991B1B]' : 'border-transparent text-[#475569] hover:text-[#0F172A]'}">${escapeHtml(tab.label)}</button>`;
        }).join('')}
      </div>
      ${tabBodyHtml}
    </section>
  `;
}

export async function bindUnitEvents(renderApp) {
  document.querySelectorAll('[data-unit-maintab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.unitMainTab = btn.dataset.unitMaintab;
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-unit-doctab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.unitDocTab = btn.dataset.unitDoctab;
      renderApp(true);
    });
  });

  const btnKlas = document.getElementById('btn-lihat-klasifikasi');
  if (btnKlas) {
    btnKlas.addEventListener('click', async () => {
      const mod = await import('./chunk-cart-modals.js');
      mod.openKlasifikasiModal(btnKlas.dataset.unitSlug);
    });
  }

  document.querySelectorAll('[data-zoom-struktur]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-cart-modals.js');
      mod.openStrukturZoomModal(btn.dataset.zoomStruktur || ASSETS.struktur);
    });
  });

  const btnCopyAddr = document.getElementById('btn-copy-unit-address');
  if (btnCopyAddr) {
    btnCopyAddr.addEventListener('click', async () => {
      await copyText(btnCopyAddr.dataset.addressText || '', 'Alamat KDMP Desa Pawidean disalin ke clipboard!');
      const span = btnCopyAddr.querySelector('span');
      if (span) {
        span.textContent = 'Alamat Tersalin';
        setTimeout(() => { span.textContent = 'Salin Alamat'; }, 2400);
      }
    });
  }

  document.querySelectorAll('[data-copy-bank-num]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copyBankNum, `No. Rekening ${btn.dataset.copyBankName} (${btn.dataset.copyBankNum}) disalin!`));
  });

  // Admin inline doc/bank controls (lazy load admin module only when clicked)
  document.querySelectorAll('[data-add-doc]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-admin-members.js');
      mod.openDocModal('pawidean', btn.dataset.addDoc, -1, renderApp);
    });
  });
  document.querySelectorAll('[data-edit-doc]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [docType, idxStr] = btn.dataset.editDoc.split(':');
      const mod = await import('./chunk-admin-members.js');
      mod.openDocModal('pawidean', docType, parseInt(idxStr, 10), renderApp);
    });
  });
  document.querySelectorAll('[data-add-bank]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-admin-members.js');
      mod.openBankModal(btn.dataset.addBank, -1, renderApp);
    });
  });
  document.querySelectorAll('[data-edit-bank]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-admin-members.js');
      mod.openBankModal('pawidean', parseInt(btn.dataset.editBank, 10), renderApp);
    });
  });
  document.querySelectorAll('[data-del-bank]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mod = await import('./chunk-admin-members.js');
      mod.confirmDeleteBank('pawidean', parseInt(btn.dataset.delBank, 10), renderApp);
    });
  });

  // Lazy-initialize Leaflet Map ONLY when Profil tab is visible
  const mapEl = document.getElementById('unit-leaflet-map');
  if (mapEl) {
    destroyUnitMap();
    const unit = getUnit('pawidean');
    const c = [unit.coords.lat, unit.coords.lng];
    try {
      const L = await loadLeafletOnDemand();
      if (!document.getElementById('unit-leaflet-map')) return;
      mapEl.innerHTML = '';
      leafletMap = L.map('unit-leaflet-map', { center: c, zoom: 15, zoomControl: true });
      const streetUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
      isSatellite = false;
      leafletTileLayer = L.tileLayer(streetUrl, { maxZoom: 19, attribution: '&copy; Esri' }).addTo(leafletMap);
      const pinIcon = L.divIcon({
        className: '',
        html: '<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 0C6.716 0 0 6.716 0 15c0 10.5 15 25 15 25s15-14.5 15-25C30 6.716 23.284 0 15 0z" fill="#991B1B" stroke="#ffffff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#FDE68A"/></svg>',
        iconSize: [30, 40], iconAnchor: [15, 40], popupAnchor: [0, -36]
      });
      L.marker(c, { icon: pinIcon }).addTo(leafletMap).bindPopup(`<strong>${escapeHtml(unit.name)}</strong><br>${escapeHtml(unit.addressDetail.lengkap)}, Desa Pawidean`);

      document.getElementById('btn-map-recenter')?.addEventListener('click', () => {
        if (leafletMap) { leafletMap.setView(c, 15, { animate: true }); showToast('Peta dipusatkan ke Desa Pawidean'); }
      });
      document.getElementById('btn-map-layer')?.addEventListener('click', () => {
        if (!leafletMap || !leafletTileLayer) return;
        leafletMap.removeLayer(leafletTileLayer);
        isSatellite = !isSatellite;
        const url = isSatellite
          ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
          : streetUrl;
        leafletTileLayer = L.tileLayer(url, { maxZoom: 19, attribution: '&copy; Esri' }).addTo(leafletMap);
        showToast(isSatellite ? 'Tampilan Satelit aktif' : 'Tampilan Peta Jalan aktif');
      });
    } catch (_) {
      // Fallback to lazy Google Maps iframe if Leaflet CDN fails/offline
      mapEl.innerHTML = `<iframe title="Peta Lokasi KDMP Desa Pawidean" src="https://www.google.com/maps?q=${c[0]},${c[1]}&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="w-full h-full min-h-[210px] border-0"></iframe>`;
    }
  }
}
