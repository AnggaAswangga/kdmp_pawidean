// ============================================================================
// LAZY CHUNK: Protected Members (#/anggota), Login (#/login) & Admin CMS (#/admin)
// Full CRUD + sort_order + is_active + Supabase Realtime + 2-Way Google Sheets Sync
// ============================================================================
import {
  state, persistState, safeSave, ASSETS, DOC_CATEGORIES, INITIAL_UNITS, CATEGORY_TO_DB,
  escapeHtml, formatRp, formatIndoDate, formatPhoneDisplay, getUnit,
  showToast, copyText, openModal, closeModal, supabaseApi
} from './store-supabase.js';
import { openConfirmDeleteModal } from './chunk-cart-modals.js';
import { renderAnimatedCounter, initAnimatedCounters, resetAnimatedCounterMemory } from './components-ui.js';

let pendingMfaAuth = null;

let realtimeClient = null;
let realtimeChannel = null;
let realtimeDebounce = null;

async function ensureAdminRealtime(renderApp) {
  if (!state.session || !supabaseApi.isConfigured() || realtimeChannel) return;
  state.realtimeStatus = 'connecting';
  try {
    const mod = await import('https://esm.sh/@supabase/supabase-js@2');
    realtimeClient = mod.createClient(state.supabaseConfig.url, state.supabaseConfig.anonKey, {
      realtime: { params: { eventsPerSecond: 5 } }
    });
    if (state.session.accessToken) {
      realtimeClient.realtime.setAuth(state.session.accessToken);
    }
    const tables = ['products', 'unit_services', 'partnerships', 'members', 'orders', 'sync_logs'];
    let ch = realtimeClient.channel('kdmp-admin-cms-realtime');
    tables.forEach((tbl) => {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: tbl }, (payload) => {
        clearTimeout(realtimeDebounce);
        realtimeDebounce = setTimeout(async () => {
          await supabaseApi.syncUnitFromSupabase('pawidean');
          showToast(`Realtime: pembaruan pada tabel ${payload.table} (${payload.eventType})`, 'info');
          renderApp(true);
        }, 280);
      });
    });
    realtimeChannel = ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        state.realtimeStatus = 'connected';
        const badge = document.getElementById('realtime-status-badge');
        if (badge) {
          badge.className = 'inline-flex items-center gap-2 text-emerald-700';
          badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Realtime Aktif (2-Arah)';
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        state.realtimeStatus = 'offline';
      }
    });
  } catch (_) {
    state.realtimeStatus = 'offline';
  }
}

function stopAdminRealtime() {
  if (realtimeClient && realtimeChannel) {
    try { realtimeClient.removeChannel(realtimeChannel); } catch (_) { /* ignore */ }
  }
  realtimeChannel = null;
  realtimeClient = null;
  state.realtimeStatus = 'offline';
}

function openProductModal(unit, existing, renderApp) {
  const cats = [
    { db: 'bibit', label: 'Bibit & Usaha Tani' },
    { db: 'buah', label: 'Buah & Hasil Panen' },
    { db: 'olahan', label: 'Produk UMKM Lokal' },
    { db: 'sembako', label: 'Sembako Murah' },
    { db: 'pupuk_saprotan', label: 'Pupuk & Saprotan' },
    { db: 'apotek', label: 'Apotek Desa' }
  ];
  openModal(existing ? 'Ubah Produk Katalog' : 'Tambah Produk Katalog Baru', `
    <form id="modal-product-form" class="space-y-4 text-xs">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-prod-sku" class="block font-bold text-kdmp-ink mb-1">Kode SKU <span class="text-red-600">*</span></label><input id="m-prod-sku" required type="text" placeholder="BH-PWD-01" value="${escapeHtml(existing ? existing.sku : 'PWD-' + String(Date.now()).slice(-4))}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono uppercase" /></div>
        <div><label for="m-prod-cat" class="block font-bold text-kdmp-ink mb-1">Kategori <span class="text-red-600">*</span></label>
          <select id="m-prod-cat" class="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            ${cats.map((c) => `<option value="${c.label}" ${existing && (existing.category === c.label || existing.dbCategory === c.db) ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div><label for="m-prod-name" class="block font-bold text-kdmp-ink mb-1">Nama Produk <span class="text-red-600">*</span></label><input id="m-prod-name" required type="text" value="${escapeHtml(existing ? existing.name : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><label for="m-prod-price" class="block font-bold text-kdmp-ink mb-1">Harga (Rp) <span class="text-red-600">*</span></label><input id="m-prod-price" required type="number" min="0" value="${existing ? existing.price : 25000}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
        <div><label for="m-prod-unit" class="block font-bold text-kdmp-ink mb-1">Satuan <span class="text-red-600">*</span></label><input id="m-prod-unit" required type="text" placeholder="kg / box / paket" value="${escapeHtml(existing ? existing.unitLabel : 'paket')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-prod-stock" class="block font-bold text-kdmp-ink mb-1">Stok</label><input id="m-prod-stock" required type="number" min="0" value="${existing ? existing.stock : 50}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="sm:col-span-2"><label for="m-prod-img" class="block font-bold text-kdmp-ink mb-1">Foto WebP URL</label><input id="m-prod-img" type="text" value="${escapeHtml(existing ? existing.image : ASSETS.buah)}" placeholder="assets/buah.webp atau https://..." class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
        <div><label for="m-prod-order" class="block font-bold text-kdmp-ink mb-1">Urutan (<code>sort_order</code>)</label><input id="m-prod-order" type="number" value="${existing ? (existing.sortOrder || 0) : state.catalog.length + 1}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      </div>
      <div><label for="m-prod-desc" class="block font-bold text-kdmp-ink mb-1">Deskripsi Produk</label><textarea id="m-prod-desc" rows="2" class="w-full px-4 py-2 rounded-lg border border-slate-300">${escapeHtml(existing ? existing.desc : '')}</textarea></div>
      <label class="inline-flex items-center gap-2 cursor-pointer">
        <input id="m-prod-active" type="checkbox" ${!existing || existing.isActive !== false ? 'checked' : ''} class="rounded text-kdmp-primary" />
        <span class="font-bold text-kdmp-ink">Tampilkan di Website Publik (<code>is_active</code>)</span>
      </label>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-prod-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan &amp; Sync Sheets</button>
      </div>
    </form>
  `);
  document.getElementById('m-prod-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const catLabel = document.getElementById('m-prod-cat').value;
    const dbCat = CATEGORY_TO_DB[catLabel] || 'buah';
    const item = {
      id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : 'sku-' + Date.now()),
      sku: document.getElementById('m-prod-sku').value.trim().toUpperCase(),
      unitSlug: unit.slug,
      name: document.getElementById('m-prod-name').value.trim(),
      category: catLabel,
      dbCategory: dbCat,
      isMangoIG: ['bibit', 'buah', 'olahan'].includes(dbCat),
      price: Number(document.getElementById('m-prod-price').value) || 0,
      unitLabel: document.getElementById('m-prod-unit').value.trim() || 'paket',
      stock: Number(document.getElementById('m-prod-stock').value) || 0,
      image: document.getElementById('m-prod-img').value.trim() || ASSETS.buah,
      desc: document.getElementById('m-prod-desc').value.trim(),
      sortOrder: Number(document.getElementById('m-prod-order').value) || 0,
      isActive: document.getElementById('m-prod-active').checked,
      syncSource: 'admin'
    };
    if (existing) {
      const idx = state.catalog.findIndex((c) => String(c.id) === String(existing.id));
      if (idx >= 0) state.catalog[idx] = item;
    } else {
      state.catalog.push(item);
    }
    state.catalog.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    persistState();
    await supabaseApi.saveProduct(unit, item, !existing).catch((err) => showToast('Supabase: ' + err.message, 'error'));
    closeModal();
    showToast(existing ? 'Produk diperbarui & disinkronkan!' : 'Produk baru ditambahkan & disinkronkan!', 'success');
    renderApp(true);
  });
}

function openServiceModal(unit, existing, renderApp) {
  const icons = ['landmark', 'shopping-basket', 'pill', 'stethoscope', 'truck', 'sprout', 'store', 'shield-check', 'briefcase', 'heart-handshake'];
  openModal(existing ? 'Ubah Layanan KDMP' : 'Tambah Layanan KDMP', `
    <form id="modal-service-form" class="space-y-4 text-xs">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-svc-title" class="block font-bold text-kdmp-ink mb-1">Judul Layanan <span class="text-red-600">*</span></label><input id="m-svc-title" required type="text" value="${escapeHtml(existing ? existing.title : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-svc-icon" class="block font-bold text-kdmp-ink mb-1">Ikon (Lucide)</label>
          <select id="m-svc-icon" class="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            ${icons.map((ic) => `<option value="${ic}" ${existing && existing.icon === ic ? 'selected' : ''}>${ic}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-svc-badge" class="block font-bold text-kdmp-ink mb-1">Label Badge</label><input id="m-svc-badge" type="text" placeholder="Contoh: BRI • BNI • Mandiri • BSI" value="${escapeHtml(existing ? existing.badge : 'Layanan Resmi')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-svc-order" class="block font-bold text-kdmp-ink mb-1">Urutan (<code>sort_order</code>)</label><input id="m-svc-order" type="number" value="${existing ? (existing.sortOrder || 0) : state.services.length + 1}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      </div>
      <div><label for="m-svc-desc" class="block font-bold text-kdmp-ink mb-1">Deskripsi Layanan <span class="text-red-600">*</span></label><textarea id="m-svc-desc" required rows="2" class="w-full px-4 py-2 rounded-lg border border-slate-300">${escapeHtml(existing ? existing.short : '')}</textarea></div>
      <div><label for="m-svc-req" class="block font-bold text-kdmp-ink mb-1">Persyaratan</label><textarea id="m-svc-req" rows="2" class="w-full px-4 py-2 rounded-lg border border-slate-300">${escapeHtml(existing ? existing.requirements : '')}</textarea></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-svc-hours" class="block font-bold text-kdmp-ink mb-1">Jam Operasional</label><input id="m-svc-hours" type="text" value="${escapeHtml(existing ? existing.hours : 'Senin–Sabtu, 08.00–16.00 WIB')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-svc-wa" class="block font-bold text-kdmp-ink mb-1">Kontak WhatsApp (628...)</label><input id="m-svc-wa" type="text" value="${escapeHtml(existing ? (existing.contactWa || '6285951672870') : '6285951672870')}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      </div>
      <label class="inline-flex items-center gap-2 cursor-pointer">
        <input id="m-svc-active" type="checkbox" ${!existing || existing.isActive !== false ? 'checked' : ''} class="rounded text-kdmp-primary" />
        <span class="font-bold text-kdmp-ink">Tampilkan di Website Publik (<code>is_active</code>)</span>
      </label>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-svc-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan &amp; Sync Sheets</button>
      </div>
    </form>
  `);
  document.getElementById('m-svc-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-service-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('m-svc-title').value.trim();
    const svc = {
      id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : 'svc-' + Date.now()),
      slug: existing ? existing.slug : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title,
      icon: document.getElementById('m-svc-icon').value,
      badge: document.getElementById('m-svc-badge').value.trim() || 'Layanan Resmi',
      short: document.getElementById('m-svc-desc').value.trim(),
      requirements: document.getElementById('m-svc-req').value.trim() || 'Terbuka bagi anggota dan warga Desa Pawidean.',
      hours: document.getElementById('m-svc-hours').value.trim() || 'Senin–Sabtu, 08.00–16.00 WIB',
      contactWa: document.getElementById('m-svc-wa').value.trim() || '6285951672870',
      waText: `Halo Pengurus KDMP Desa Pawidean, mohon informasi layanan ${title}.`,
      sortOrder: Number(document.getElementById('m-svc-order').value) || 0,
      isActive: document.getElementById('m-svc-active').checked,
      syncSource: 'admin'
    };
    if (existing) {
      const idx = state.services.findIndex((s) => String(s.id) === String(existing.id));
      if (idx >= 0) state.services[idx] = svc;
    } else {
      state.services.push(svc);
    }
    state.services.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    persistState();
    await supabaseApi.saveService(unit, svc, !existing).catch((err) => showToast('Supabase: ' + err.message, 'error'));
    closeModal();
    showToast(existing ? 'Layanan diperbarui & disinkronkan!' : 'Layanan baru ditambahkan & disinkronkan!', 'success');
    renderApp(true);
  });
}

function openPartnershipModal(unit, existing, renderApp) {
  const cats = ['B2B', 'Ekspor', 'Pemasok', 'Komunitas'];
  openModal(existing ? 'Ubah Data Mitra' : 'Tambah Mitra / Kemitraan Baru', `
    <form id="modal-partner-form" class="space-y-4 text-xs">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-prt-name" class="block font-bold text-kdmp-ink mb-1">Nama Mitra / Lembaga <span class="text-red-600">*</span></label><input id="m-prt-name" required type="text" value="${escapeHtml(existing ? existing.name : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-prt-cat" class="block font-bold text-kdmp-ink mb-1">Kategori Kemitraan</label>
          <select id="m-prt-cat" class="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            ${cats.map((c) => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="sm:col-span-2"><label for="m-prt-logo" class="block font-bold text-kdmp-ink mb-1">Logo URL (WebP / PNG)</label><input id="m-prt-logo" type="text" value="${escapeHtml(existing ? existing.logoUrl : ASSETS.logo)}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
        <div><label for="m-prt-order" class="block font-bold text-kdmp-ink mb-1">Urutan (<code>sort_order</code>)</label><input id="m-prt-order" type="number" value="${existing ? (existing.sortOrder || 0) : state.partnerships.length + 1}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      </div>
      <div><label for="m-prt-url" class="block font-bold text-kdmp-ink mb-1">Tautan Website (opsional)</label><input id="m-prt-url" type="url" placeholder="https://..." value="${escapeHtml(existing ? (existing.websiteUrl || '') : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      <div><label for="m-prt-desc" class="block font-bold text-kdmp-ink mb-1">Deskripsi Singkat <span class="text-red-600">*</span></label><textarea id="m-prt-desc" required rows="2" class="w-full px-4 py-2 rounded-lg border border-slate-300">${escapeHtml(existing ? existing.description : '')}</textarea></div>
      <label class="inline-flex items-center gap-2 cursor-pointer">
        <input id="m-prt-active" type="checkbox" ${!existing || existing.isActive !== false ? 'checked' : ''} class="rounded text-kdmp-primary" />
        <span class="font-bold text-kdmp-ink">Tampilkan di Website Publik (<code>is_active</code>)</span>
      </label>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-prt-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan &amp; Sync Sheets</button>
      </div>
    </form>
  `);
  document.getElementById('m-prt-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-partner-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const partner = {
      id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : 'prt-' + Date.now()),
      unitSlug: unit.slug,
      name: document.getElementById('m-prt-name').value.trim(),
      category: document.getElementById('m-prt-cat').value,
      logoUrl: document.getElementById('m-prt-logo').value.trim() || ASSETS.logo,
      websiteUrl: document.getElementById('m-prt-url').value.trim(),
      description: document.getElementById('m-prt-desc').value.trim(),
      sortOrder: Number(document.getElementById('m-prt-order').value) || 0,
      isActive: document.getElementById('m-prt-active').checked,
      syncSource: 'admin'
    };
    if (existing) {
      const idx = state.partnerships.findIndex((p) => String(p.id) === String(existing.id));
      if (idx >= 0) state.partnerships[idx] = partner;
    } else {
      state.partnerships.push(partner);
    }
    state.partnerships.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    persistState();
    await supabaseApi.savePartnership(unit, partner, !existing).catch((err) => showToast('Supabase: ' + err.message, 'error'));
    closeModal();
    showToast(existing ? 'Data mitra diperbarui & disinkronkan!' : 'Mitra baru ditambahkan & disinkronkan!', 'success');
    renderApp(true);
  });
}

export function openDocModal(unitSlug, docTypeId, idx, renderApp) {
  if (!state.session) {
    showToast('Masuk sebagai pengurus/admin untuk mengubah dokumen.', 'error');
    return;
  }
  const unit = getUnit(unitSlug || 'pawidean');
  const cat = DOC_CATEGORIES.find((d) => d.id === docTypeId) || DOC_CATEGORIES[0];
  const list = (unit.documents && unit.documents[docTypeId]) || [];
  const isEdit = idx >= 0 && idx < list.length;
  const item = isEdit ? list[idx] : null;

  openModal(`${isEdit ? 'Ubah' : 'Tambah Perubahan'} ${cat.label}`, `
    <form id="modal-doc-form" class="space-y-4 text-xs">
      <div>
        <label for="m-doc-nama" class="block font-bold text-kdmp-ink mb-1">Nama Tertera pada Dokumen</label>
        <input id="m-doc-nama" required type="text" value="${escapeHtml(item ? item.entityName : unit.legalEntityName)}" class="w-full px-4 py-2 rounded-lg border border-slate-300" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="m-doc-nomor" class="block font-bold text-kdmp-ink mb-1">Nomor Dokumen</label>
          <input id="m-doc-nomor" required type="text" placeholder="Masukkan nomor resmi" value="${escapeHtml(item ? item.number : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" />
        </div>
        <div>
          <label for="m-doc-tag" class="block font-bold text-kdmp-ink mb-1">Tag / Kategori</label>
          <input id="m-doc-tag" type="text" value="${escapeHtml(item ? item.tag : 'PERUBAHAN')}" class="w-full px-4 py-2 rounded-lg border border-slate-300 uppercase" />
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="m-doc-tgl1" class="block font-bold text-kdmp-ink mb-1">Tanggal Berlaku (YYYY-MM-DD)</label>
          <input id="m-doc-tgl1" type="date" value="${escapeHtml(item && /^\d{4}-\d{2}-\d{2}$/.test(item.effectiveDate || '') ? item.effectiveDate : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" />
        </div>
        <div>
          <label for="m-doc-tgl2" class="block font-bold text-kdmp-ink mb-1">Tanggal Berakhir (opsional)</label>
          <input id="m-doc-tgl2" type="date" value="${escapeHtml(item && /^\d{4}-\d{2}-\d{2}$/.test(item.expiryDate || '') ? item.expiryDate : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" />
        </div>
      </div>
      <div>
        <label for="m-doc-ket" class="block font-bold text-kdmp-ink mb-1">Keterangan / Instansi Penerbit</label>
        <input id="m-doc-ket" type="text" value="${escapeHtml(item ? item.note : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" />
      </div>
      <div>
        <label for="m-doc-file" class="block font-bold text-kdmp-ink mb-1">Unggah Lampiran (PDF / Gambar — opsional)</label>
        <input id="m-doc-file" type="file" accept=".pdf,image/*" class="w-full text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-red-50 file:text-kdmp-primary hover:file:bg-red-100" />
        <p class="text-[11px] text-kdmp-muted mt-1">${item && item.fileName ? `File saat ini: ${escapeHtml(item.fileName)}` : 'Belum ada lampiran file'}</p>
      </div>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-doc-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan Dokumen</button>
      </div>
    </form>
  `);
  document.getElementById('m-doc-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-doc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const picked = document.getElementById('m-doc-file').files?.[0];
    const entry = {
      id: isEdit ? item.id : `doc-${docTypeId}-${Date.now()}`,
      entityName: document.getElementById('m-doc-nama').value.trim(),
      number: document.getElementById('m-doc-nomor').value.trim(),
      tag: document.getElementById('m-doc-tag').value.trim().toUpperCase() || 'TERKINI',
      effectiveDate: document.getElementById('m-doc-tgl1').value || '',
      expiryDate: document.getElementById('m-doc-tgl2').value || '',
      note: document.getElementById('m-doc-ket').value.trim() || '-',
      fileName: picked ? picked.name : (item ? item.fileName : ''),
      fileUrl: picked ? URL.createObjectURL(picked) : (item ? item.fileUrl : ''),
      isCurrent: true
    };
    if (!unit.documents[docTypeId]) unit.documents[docTypeId] = [];
    if (isEdit) unit.documents[docTypeId][idx] = entry;
    else {
      unit.documents[docTypeId].forEach((d) => { d.isCurrent = false; });
      unit.documents[docTypeId].unshift(entry);
    }
    if (docTypeId === 'nib' && entry.number) unit.legalNib = entry.number;
    if (docTypeId === 'npwp' && entry.number) unit.legalNpwp = entry.number;
    if (docTypeId === 'sk_ahu' && entry.number) unit.legalSkAhu = entry.number;
    if (docTypeId === 'akta_pendirian' && entry.number) unit.deedNumber = entry.number;
    try {
      await supabaseApi.saveDocument(unit, docTypeId, entry, !isEdit);
      await supabaseApi.saveUnitMeta(unit);
    } catch (err) {
      showToast('Tersimpan lokal (Supabase: ' + err.message + ')', 'error');
    }
    closeModal();
    showToast(`${cat.label} berhasil disimpan!`, 'success');
    renderApp(true);
  });
}

export function openBankModal(unitSlug, idx, renderApp) {
  if (!state.session) return;
  const unit = getUnit(unitSlug || 'pawidean');
  const list = unit.bankAccounts || [];
  const isEdit = idx >= 0 && idx < list.length;
  const acc = isEdit ? list[idx] : null;
  openModal(isEdit ? 'Ubah Rekening Bank' : 'Tambah Rekening Bank', `
    <form id="modal-bank-form" class="space-y-4 text-xs">
      <div><label for="m-bank-name" class="block font-bold text-kdmp-ink mb-1">Nama Bank</label><input id="m-bank-name" required type="text" placeholder="Bank Mandiri" value="${escapeHtml(acc ? acc.bank : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      <div><label for="m-bank-num" class="block font-bold text-kdmp-ink mb-1">Nomor Rekening</label><input id="m-bank-num" required type="text" placeholder="1340031434763" value="${escapeHtml(acc ? acc.nomor : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
      <div><label for="m-bank-holder" class="block font-bold text-kdmp-ink mb-1">Atas Nama</label><input id="m-bank-holder" required type="text" value="${escapeHtml(acc ? acc.atasNama : unit.legalEntityName)}" class="w-full px-4 py-2 rounded-lg border border-slate-300 uppercase" /></div>
      <div><label for="m-bank-branch" class="block font-bold text-kdmp-ink mb-1">Cabang / Keterangan</label><input id="m-bank-branch" type="text" value="${escapeHtml(acc ? acc.cabang : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      <label class="inline-flex items-center gap-2 cursor-pointer pt-1">
        <input id="m-bank-primary" type="checkbox" ${acc ? (acc.utama ? 'checked' : '') : (list.length === 0 ? 'checked' : '')} class="rounded border-slate-300 text-kdmp-primary" />
        <span class="font-semibold text-kdmp-ink">Jadikan Rekening Utama</span>
      </label>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-bank-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan Rekening</button>
      </div>
    </form>
  `);
  document.getElementById('m-bank-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-bank-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const isPrimary = document.getElementById('m-bank-primary').checked;
    const payload = {
      id: isEdit ? acc.id : `bank-${Date.now()}`,
      bank: document.getElementById('m-bank-name').value.trim(),
      nomor: document.getElementById('m-bank-num').value.trim(),
      atasNama: document.getElementById('m-bank-holder').value.trim().toUpperCase(),
      cabang: document.getElementById('m-bank-branch').value.trim() || 'Rekening Resmi Koperasi',
      utama: isPrimary, isActive: true
    };
    if (isPrimary) list.forEach((b) => { b.utama = false; });
    if (isEdit) list[idx] = payload;
    else list.push(payload);
    if (!list.some((b) => b.utama) && list.length) list[0].utama = true;
    await supabaseApi.saveBankAccount(unit, payload, !isEdit).catch(() => {});
    closeModal();
    showToast(isEdit ? 'Rekening bank diperbarui!' : 'Rekening bank ditambahkan!', 'success');
    renderApp(true);
  });
}

export function confirmDeleteBank(unitSlug, idx, renderApp) {
  const unit = getUnit(unitSlug || 'pawidean');
  const b = unit.bankAccounts[idx];
  if (!b) return;
  openConfirmDeleteModal('Hapus Rekening Bank?', `Hapus rekening ${b.bank} (${b.nomor})?`, async () => {
    unit.bankAccounts.splice(idx, 1);
    if (unit.bankAccounts.length && !unit.bankAccounts.some((x) => x.utama)) unit.bankAccounts[0].utama = true;
    await supabaseApi.deleteBankAccount(b.id).catch(() => {});
    showToast('Rekening bank dihapus.', 'info');
    renderApp(true);
  });
}

function openAnggotaModal(unitSlug, memberId, renderApp) {
  if (!state.session) return;
  const unit = getUnit(unitSlug || 'pawidean');
  const existing = memberId ? unit.members.find((m) => String(m.id) === String(memberId)) : null;
  const customFields = (unit.memberSettings && unit.memberSettings.customFields) || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  openModal(existing ? 'Edit Data Anggota' : 'Tambah Anggota Baru', `
    <form id="modal-anggota-form" class="space-y-4 text-xs">
      <div><label for="m-mem-nama" class="block font-bold text-kdmp-ink mb-1">Nama Lengkap <span class="text-red-600">*</span></label><input id="m-mem-nama" required type="text" placeholder="Masukkan nama lengkap anggota" value="${escapeHtml(existing ? existing.nama : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-mem-tgl" class="block font-bold text-kdmp-ink mb-1">Tanggal Terdaftar <span class="text-red-600">*</span></label><input id="m-mem-tgl" required type="date" value="${escapeHtml(existing ? existing.tanggalTerdaftar : todayIso)}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-mem-gender" class="block font-bold text-kdmp-ink mb-1">Jenis Kelamin <span class="text-red-600">*</span></label>
          <select id="m-mem-gender" required class="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            <option value="Laki-laki" ${!existing || existing.jenisKelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
            <option value="Perempuan" ${existing && existing.jenisKelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-mem-hp" class="block font-bold text-kdmp-ink mb-1">No. HP / WhatsApp <span class="text-red-600">*</span></label><input id="m-mem-hp" required type="tel" placeholder="Contoh: 081234567890" value="${escapeHtml(existing && existing.noHp !== 'Belum diisi' ? existing.noHp : '')}" class="w-full px-4 py-2 rounded-lg border border-slate-300 font-mono" /></div>
        <div><label for="m-mem-status" class="block font-bold text-kdmp-ink mb-1">Status Keanggotaan</label>
          <select id="m-mem-status" class="w-full px-4 py-2 rounded-lg border border-slate-300 bg-white">
            <option value="Aktif" ${!existing || existing.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
            <option value="Non-Aktif" ${existing && existing.status === 'Non-Aktif' ? 'selected' : ''}>Non-Aktif</option>
          </select>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label for="m-mem-peran" class="block font-bold text-kdmp-ink mb-1">Peran / Keterangan</label><input id="m-mem-peran" type="text" value="${escapeHtml(existing ? existing.peran : 'Anggota')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
        <div><label for="m-mem-alamat" class="block font-bold text-kdmp-ink mb-1">Alamat / Blok</label><input id="m-mem-alamat" type="text" value="${escapeHtml(existing ? existing.alamat : 'Blok Desa Pawidean')}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
      </div>
      ${customFields.length ? `
        <div class="pt-4 border-t border-slate-200 space-y-2">
          <p class="font-extrabold text-kdmp-primary uppercase text-[11px]">Field Identitas Kustom (JSONB <code>custom_fields</code>)</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${customFields.map((cf) => `
              <div><label for="m-cf-${escapeHtml(cf.id)}" class="block font-bold text-kdmp-ink mb-1">${escapeHtml(cf.label)}</label><input id="m-cf-${escapeHtml(cf.id)}" data-custom-field-id="${escapeHtml(cf.id)}" type="text" value="${escapeHtml((existing && existing.custom && existing.custom[cf.id]) || '')}" placeholder="Isi ${escapeHtml(cf.label)}" class="w-full px-4 py-2 rounded-lg border border-slate-300" /></div>
            `).join('')}
          </div>
        </div>
      ` : ''}
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <button type="button" id="m-mem-cancel" class="px-4 py-2 rounded-xl border border-slate-300 font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="submit" class="px-6 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold">Simpan Anggota</button>
      </div>
    </form>
  `);
  document.getElementById('m-mem-cancel').addEventListener('click', closeModal);
  document.getElementById('modal-anggota-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const customVals = {};
    document.querySelectorAll('#modal-anggota-form input[data-custom-field-id]').forEach((inp) => {
      customVals[inp.dataset.customFieldId] = inp.value.trim();
    });
    const payload = {
      id: existing ? existing.id : `mem-${Date.now()}`,
      nama: document.getElementById('m-mem-nama').value.trim(),
      tanggalTerdaftar: document.getElementById('m-mem-tgl').value,
      jenisKelamin: document.getElementById('m-mem-gender').value,
      noHp: document.getElementById('m-mem-hp').value.trim() || 'Belum diisi',
      status: document.getElementById('m-mem-status').value,
      peran: document.getElementById('m-mem-peran').value.trim() || 'Anggota',
      alamat: document.getElementById('m-mem-alamat').value.trim() || 'Blok Desa Pawidean',
      custom: customVals
    };
    if (existing) {
      const i = unit.members.findIndex((m) => String(m.id) === String(existing.id));
      if (i >= 0) unit.members[i] = payload;
    } else unit.members.unshift(payload);
    try {
      await supabaseApi.saveMember(unit, payload, !existing);
    } catch (err) {
      showToast('Tersimpan lokal (Supabase: ' + err.message + ')', 'error');
    }
    closeModal();
    showToast(existing ? 'Data anggota berhasil diperbarui!' : 'Anggota baru berhasil ditambahkan!', 'success');
    renderApp(true);
  });
}

function openCustomizeAnggotaModal(unitSlug, renderApp) {
  if (!state.session) return;
  const unit = getUnit(unitSlug || 'pawidean');
  const settings = unit.memberSettings;
  const cols = settings.visibleColumns;
  const customFields = settings.customFields || [];
  const standardCols = [
    { key: 'nama', label: 'Nama Lengkap', locked: true },
    { key: 'tanggalTerdaftar', label: 'Tanggal Terdaftar' },
    { key: 'jenisKelamin', label: 'Jenis Kelamin' },
    { key: 'noHp', label: 'No. HP / WhatsApp' },
    { key: 'peran', label: 'Peran / Keterangan' },
    { key: 'alamat', label: 'Alamat / Blok' },
    { key: 'status', label: 'Status Keanggotaan' }
  ];

  openModal('Kustomisasi Tabel & Field Identitas Anggota', `
    <div class="space-y-4 text-xs">
      <div>
        <p class="font-extrabold text-kdmp-ink mb-2">Tampilkan / Sembunyikan Kolom</p>
        <div class="space-y-2">
          ${standardCols.map((c) => `
            <label class="flex items-center justify-between px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <span class="font-semibold text-kdmp-ink">${escapeHtml(c.label)}</span>
              <input type="checkbox" data-col-toggle="${c.key}" ${cols[c.key] !== false ? 'checked' : ''} ${c.locked ? 'disabled' : ''} class="rounded text-kdmp-primary" />
            </label>
          `).join('')}
        </div>
      </div>

      <div class="pt-4 border-t border-slate-200 space-y-2">
        <p class="font-extrabold text-kdmp-ink">Tambah Field Identitas Kustom Baru (<code>custom_fields</code>)</p>
        <p class="text-[11px] text-kdmp-muted">Contoh: No. Anggota, RT/RW, Komoditas Utama, Simpanan Pokok.</p>
        <div class="flex gap-2">
          <input id="new-cf-input" type="text" placeholder="Nama field identitas baru..." class="flex-1 px-4 py-2 rounded-lg border border-slate-300 text-xs" />
          <button type="button" id="btn-add-cf" class="px-4 py-2 rounded-lg bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold shrink-0">Tambah</button>
        </div>
        <div class="space-y-2 pt-1">
          ${customFields.length === 0 ? '<p class="text-[11px] text-slate-400 italic">Belum ada field kustom tambahan.</p>' : customFields.map((cf) => `
            <div class="flex items-center justify-between px-4 py-2 rounded-lg bg-slate-50 border border-slate-200/80">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" data-cf-toggle="${escapeHtml(cf.id)}" ${cols['cf_' + cf.id] !== false ? 'checked' : ''} class="rounded text-kdmp-primary" />
                <span class="font-bold text-kdmp-ink">${escapeHtml(cf.label)}</span>
              </label>
              <button type="button" data-del-cf="${escapeHtml(cf.id)}" class="text-rose-700 hover:underline font-bold text-[11px]">Hapus</button>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="flex justify-end pt-2 border-t border-slate-100">
        <button type="button" id="btn-done-cust" class="px-4 py-2 rounded-xl bg-kdmp-primary text-white font-bold">Selesai</button>
      </div>
    </div>
  `);

  document.querySelectorAll('[data-col-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => { settings.visibleColumns[cb.dataset.colToggle] = cb.checked; renderApp(true); });
  });
  document.querySelectorAll('[data-cf-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => { settings.visibleColumns['cf_' + cb.dataset.cfToggle] = cb.checked; renderApp(true); });
  });
  document.querySelectorAll('[data-del-cf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cfId = btn.dataset.delCf;
      settings.customFields = settings.customFields.filter((x) => x.id !== cfId);
      delete settings.visibleColumns['cf_' + cfId];
      showToast('Field kustom dihapus.', 'info');
      openCustomizeAnggotaModal(unit.slug, renderApp);
      renderApp(true);
    });
  });
  document.getElementById('btn-add-cf').addEventListener('click', () => {
    const label = document.getElementById('new-cf-input').value.trim();
    if (!label) return;
    const id = 'field_' + Date.now();
    settings.customFields.push({ id, label });
    settings.visibleColumns['cf_' + id] = true;
    showToast(`Field "${label}" ditambahkan!`, 'success');
    openCustomizeAnggotaModal(unit.slug, renderApp);
    renderApp(true);
  });
  document.getElementById('btn-done-cust').addEventListener('click', closeModal);
}

function exportAnggotaCsv(unitSlug) {
  const unit = getUnit(unitSlug || 'pawidean');
  const customFields = (unit.memberSettings && unit.memberSettings.customFields) || [];
  const headers = ['No', 'Nama', 'Tanggal Terdaftar', 'Jenis Kelamin', 'No HP', 'Status', 'Peran', 'Alamat'].concat(customFields.map((cf) => cf.label));
  const rows = (unit.members || []).map((a, i) => {
    const base = [i + 1, a.nama, a.tanggalTerdaftar, a.jenisKelamin, a.noHp, a.status, a.peran || '', a.alamat || ''];
    const extras = customFields.map((cf) => (a.custom && a.custom[cf.id]) ? a.custom[cf.id] : '');
    return base.concat(extras).map((v) => '"' + String(v || '').replace(/"/g, '""') + '"').join(',');
  });
  const blob = new Blob([[headers.join(',')].concat(rows).join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Data_Anggota_KDMP_Pawidean.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast('Data anggota berhasil diekspor ke CSV!', 'success');
}

function renderAnggotaWorkspace(unit) {
  const members = unit.members || [];
  const settings = unit.memberSettings || INITIAL_UNITS[0].memberSettings;
  const cols = settings.visibleColumns || {};
  const customFields = settings.customFields || [];
  const f = state.memberFilter;
  const q = (f.query || '').trim().toLowerCase();

  let filtered = members.filter((a) => {
    if (f.gender !== 'ALL' && a.jenisKelamin !== f.gender) return false;
    if (f.status !== 'ALL' && a.status !== f.status) return false;
    if (q) {
      const customVals = a.custom ? Object.values(a.custom).join(' ') : '';
      const hay = [a.nama, a.noHp, a.peran, a.alamat, a.tanggalTerdaftar, customVals].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  filtered.sort((a, b) => {
    if (f.sort === 'date_desc') return String(b.tanggalTerdaftar || '').localeCompare(String(a.tanggalTerdaftar || ''));
    if (f.sort === 'date_asc') return String(a.tanggalTerdaftar || '').localeCompare(String(b.tanggalTerdaftar || ''));
    if (f.sort === 'name_asc') return String(a.nama || '').localeCompare(String(b.nama || ''));
    if (f.sort === 'name_desc') return String(b.nama || '').localeCompare(String(a.nama || ''));
    return 0;
  });

  const total = members.length;
  const laki = members.filter((a) => a.jenisKelamin === 'Laki-laki').length;
  const perempuan = members.filter((a) => a.jenisKelamin === 'Perempuan').length;
  const aktif = members.filter((a) => a.status === 'Aktif').length;
  const lakiPct = total ? Math.round((laki / total) * 100) : 0;
  const perPct = total ? Math.round((perempuan / total) * 100) : 0;

  const renderMemberCards = (gridCls) => `
    <div class="${gridCls}">
      ${filtered.map((a) => {
        const isFemale = a.jenisKelamin === 'Perempuan';
        const hpDisp = formatPhoneDisplay(a.noHp, settings.maskHp);
        return `
          <div class="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 bg-white border border-slate-200 ${isFemale ? 'text-rose-700' : 'text-[#991B1B]'}">${escapeHtml((a.nama || 'A').charAt(0).toUpperCase())}</div>
                <div class="min-w-0"><p class="text-sm font-extrabold text-[#0F172A] truncate">${escapeHtml(a.nama)}</p><p class="text-[11px] text-[#475569] truncate">${escapeHtml(a.peran || 'Anggota Koperasi')}</p></div>
              </div>
              <span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full shrink-0 ${a.status === 'Aktif' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}">${escapeHtml(a.status)}</span>
            </div>
            <div class="bg-white rounded-xl border border-slate-200/80 p-3 space-y-2 text-xs">
              <div class="flex justify-between gap-2"><span class="text-slate-500">Tanggal Terdaftar</span><span class="font-semibold text-[#0F172A]">${escapeHtml(formatIndoDate(a.tanggalTerdaftar))}</span></div>
              <div class="flex justify-between gap-2"><span class="text-slate-500">Jenis Kelamin</span><span class="font-semibold text-[#0F172A]">${escapeHtml(a.jenisKelamin)}</span></div>
              <div class="flex justify-between gap-2"><span class="text-slate-500">No. HP</span><span class="font-mono font-semibold text-[#0F172A]">${escapeHtml(hpDisp)}</span></div>
              ${cols.alamat ? `<div class="flex justify-between gap-2"><span class="text-slate-500">Alamat</span><span class="font-semibold text-[#0F172A] text-right">${escapeHtml(a.alamat || '-')}</span></div>` : ''}
              ${customFields.filter((cf) => cols['cf_' + cf.id] !== false && a.custom && a.custom[cf.id]).map((cf) => `<div class="flex justify-between gap-2"><span class="text-slate-500">${escapeHtml(cf.label)}</span><span class="font-semibold text-[#0F172A] text-right">${escapeHtml(a.custom[cf.id])}</span></div>`).join('')}
            </div>
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button type="button" data-edit-member="${escapeHtml(a.id)}" class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-white border border-slate-300 text-[#991B1B] hover:bg-red-50 transition">Edit</button>
              <button type="button" data-del-member="${escapeHtml(a.id)}" class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold bg-white border border-slate-300 text-rose-700 hover:bg-rose-50 transition">Hapus</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  const listHtml = filtered.length === 0 ? `
    <div class="text-center py-8 px-4 border border-dashed border-slate-300 rounded-2xl bg-[#F8FAFC]">
      <p class="text-sm font-extrabold text-[#0F172A]">Tidak ada anggota yang cocok</p>
      <p class="text-xs text-[#475569] mt-1">Ubah kata kunci pencarian/filter atau tambahkan anggota baru.</p>
    </div>
  ` : settings.viewMode === 'cards' ? renderMemberCards('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4') : `
    <div class="md:hidden">${renderMemberCards('grid grid-cols-1 gap-3')}</div>
    <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
      <table class="w-full text-left text-xs border-collapse">
        <thead class="bg-[#991B1B] text-white">
          <tr>
            <th class="py-3 px-4 font-bold w-10">No</th>
            ${cols.nama !== false ? '<th class="py-3 px-4 font-bold">Nama</th>' : ''}
            ${cols.tanggalTerdaftar !== false ? '<th class="py-3 px-4 font-bold whitespace-nowrap">Tanggal Terdaftar</th>' : ''}
            ${cols.jenisKelamin !== false ? '<th class="py-3 px-4 font-bold whitespace-nowrap">Jenis Kelamin</th>' : ''}
            ${cols.noHp !== false ? '<th class="py-3 px-4 font-bold whitespace-nowrap">No. HP</th>' : ''}
            ${cols.peran ? '<th class="py-3 px-4 font-bold">Peran</th>' : ''}
            ${cols.alamat ? '<th class="py-3 px-4 font-bold">Alamat / Blok</th>' : ''}
            ${cols.status ? '<th class="py-3 px-4 font-bold">Status</th>' : ''}
            ${customFields.filter((cf) => cols['cf_' + cf.id] !== false).map((cf) => `<th class="py-3 px-4 font-bold whitespace-nowrap">${escapeHtml(cf.label)}</th>`).join('')}
            <th class="py-3 px-4 font-bold text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 bg-white">
          ${filtered.map((a, idx) => {
            const hpDisp = formatPhoneDisplay(a.noHp, settings.maskHp);
            const hasRealHp = a.noHp && a.noHp.toLowerCase() !== 'belum diisi';
            return `
              <tr class="hover:bg-slate-50">
                <td class="py-3 px-4 text-slate-500 font-semibold">${idx + 1}</td>
                ${cols.nama !== false ? `<td class="py-3 px-4 font-extrabold text-[#0F172A]">${escapeHtml(a.nama)}</td>` : ''}
                ${cols.tanggalTerdaftar !== false ? `<td class="py-3 px-4 text-[#475569] whitespace-nowrap">${escapeHtml(formatIndoDate(a.tanggalTerdaftar))}</td>` : ''}
                ${cols.jenisKelamin !== false ? `<td class="py-3 px-4 whitespace-nowrap text-[#475569] font-semibold">${escapeHtml(a.jenisKelamin)}</td>` : ''}
                ${cols.noHp !== false ? `<td class="py-3 px-4 whitespace-nowrap font-mono ${hasRealHp ? 'text-[#0F172A]' : 'text-slate-400 italic font-sans'}"><div class="flex items-center gap-2"><span>${escapeHtml(hpDisp)}</span>${hasRealHp ? `<button type="button" data-copy-member-hp="${escapeHtml(a.noHp)}" title="Salin No HP" class="text-slate-400 hover:text-[#991B1B]"><i data-lucide="copy" class="w-3.5 h-3.5" aria-hidden="true"></i></button>` : ''}</div></td>` : ''}
                ${cols.peran ? `<td class="py-3 px-4 text-[#475569]">${escapeHtml(a.peran || '-')}</td>` : ''}
                ${cols.alamat ? `<td class="py-3 px-4 text-[#475569]">${escapeHtml(a.alamat || '-')}</td>` : ''}
                ${cols.status ? `<td class="py-3 px-4 whitespace-nowrap"><span class="text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${a.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}">${escapeHtml(a.status)}</span></td>` : ''}
                ${customFields.filter((cf) => cols['cf_' + cf.id] !== false).map((cf) => `<td class="py-3 px-4 text-[#475569]">${escapeHtml((a.custom && a.custom[cf.id]) || '-')}</td>`).join('')}
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <button type="button" data-edit-member="${escapeHtml(a.id)}" class="text-[#991B1B] hover:underline font-bold mr-4">Edit</button>
                  <button type="button" data-del-member="${escapeHtml(a.id)}" class="text-rose-700 hover:underline font-bold">Hapus</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  return `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B]"></span>
            <span>Tabel Supabase: members (RLS Privat)</span>
            <span class="text-slate-300" aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-2 ${state.supabaseConnected ? 'text-emerald-700' : 'text-amber-800'}">
              <span class="w-1.5 h-1.5 rounded-full ${state.supabaseConnected ? 'bg-emerald-600' : 'bg-amber-600'}"></span>
              ${state.supabaseConnected ? 'Supabase Live Terhubung' : 'Mode Sinkronisasi Standby'}
            </span>
          </div>
          <h2 class="text-xl font-extrabold text-[#0F172A]">Manajemen Data Anggota: ${escapeHtml(unit.name)}</h2>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="btn-export-members-csv" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0F172A] inline-flex items-center gap-2"><i data-lucide="download" class="w-4 h-4 text-[#991B1B]" aria-hidden="true"></i> Ekspor CSV</button>
          <button type="button" id="btn-customize-members" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0F172A] inline-flex items-center gap-2"><i data-lucide="sliders-horizontal" class="w-4 h-4 text-[#991B1B]" aria-hidden="true"></i> Kustomisasi</button>
          <button type="button" id="btn-add-member" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs"><i data-lucide="user-plus" class="w-4 h-4" aria-hidden="true"></i> Tambah Anggota</button>
        </div>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"><div class="text-xs font-semibold text-[#475569]">Total Anggota</div><div class="text-2xl font-extrabold text-[#991B1B] mt-1">${renderAnimatedCounter({ key: 'mem_total', value: total })}</div></div>
        <div class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"><div class="text-xs font-semibold text-[#475569]">Laki-laki</div><div class="text-2xl font-extrabold text-[#0F172A] mt-1">${renderAnimatedCounter({ key: 'mem_male', value: laki })} <span class="text-xs font-semibold text-slate-500">(${lakiPct}%)</span></div></div>
        <div class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"><div class="text-xs font-semibold text-[#475569]">Perempuan</div><div class="text-2xl font-extrabold text-[#0F172A] mt-1">${renderAnimatedCounter({ key: 'mem_female', value: perempuan })} <span class="text-xs font-semibold text-slate-500">(${perPct}%)</span></div></div>
        <div class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200"><div class="text-xs font-semibold text-[#475569]">Anggota Aktif</div><div class="text-2xl font-extrabold text-emerald-700 mt-1">${renderAnimatedCounter({ key: 'mem_active', value: aktif })}</div></div>
      </div>

      <div class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2">
        <input id="mem-search" type="search" value="${escapeHtml(f.query)}" placeholder="Cari nama, No. HP, peran, alamat..." aria-label="Cari anggota" class="min-h-[44px] sm:col-span-2 lg:flex-1 lg:min-w-[200px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#991B1B]/30" />
        <select id="mem-gender" aria-label="Filter jenis kelamin" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
          <option value="ALL" ${f.gender === 'ALL' ? 'selected' : ''}>Semua Gender</option>
          <option value="Laki-laki" ${f.gender === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
          <option value="Perempuan" ${f.gender === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
        </select>
        <select id="mem-status" aria-label="Filter status keanggotaan" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
          <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>Semua Status</option>
          <option value="Aktif" ${f.status === 'Aktif' ? 'selected' : ''}>Aktif</option>
          <option value="Non-Aktif" ${f.status === 'Non-Aktif' ? 'selected' : ''}>Non-Aktif</option>
        </select>
        <select id="mem-sort" aria-label="Urutkan anggota" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
          <option value="date_desc" ${f.sort === 'date_desc' ? 'selected' : ''}>Terbaru Terdaftar</option>
          <option value="date_asc" ${f.sort === 'date_asc' ? 'selected' : ''}>Terlama Terdaftar</option>
          <option value="name_asc" ${f.sort === 'name_asc' ? 'selected' : ''}>Nama A–Z</option>
          <option value="name_desc" ${f.sort === 'name_desc' ? 'selected' : ''}>Nama Z–A</option>
        </select>
        <button type="button" id="btn-toggle-mask-hp" class="min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition ${settings.maskHp ? 'bg-amber-100 border-amber-300 text-amber-900' : 'bg-white border-slate-300 text-[#0F172A] hover:bg-slate-50'}">
          <i data-lucide="${settings.maskHp ? 'eye-off' : 'eye'}" class="w-4 h-4" aria-hidden="true"></i> Privasi HP: ${settings.maskHp ? 'On' : 'Off'}
        </button>
        <div class="hidden md:inline-flex rounded-xl border border-slate-300 bg-white p-0.5">
          <button type="button" data-mem-view="table" class="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${settings.viewMode !== 'cards' ? 'bg-[#991B1B] text-white' : 'text-slate-600 hover:text-[#991B1B]'}"><i data-lucide="table" class="w-3.5 h-3.5" aria-hidden="true"></i> Tabel</button>
          <button type="button" data-mem-view="cards" class="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${settings.viewMode === 'cards' ? 'bg-[#991B1B] text-white' : 'text-slate-600 hover:text-[#991B1B]'}"><i data-lucide="layout-grid" class="w-3.5 h-3.5" aria-hidden="true"></i> Kartu</button>
        </div>
      </div>

      ${listHtml}
    </div>
  `;
}

export function renderAnggota() {
  if (!state.session || !state.session.accessToken) {
    return `
      <div class="max-w-lg mx-auto px-4 py-12">
        <div class="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 text-center space-y-4">
          <i data-lucide="lock" class="w-8 h-8 text-[#991B1B] stroke-[1.75] mx-auto" aria-hidden="true"></i>
          <h1 class="text-xl sm:text-2xl font-extrabold text-[#0F172A]">Halaman Data Anggota Dilindungi</h1>
          <p class="text-xs sm:text-sm text-[#475569] leading-relaxed">
            Sesuai kebijakan RLS tabel <code>members</code>, data pribadi anggota (Nama, Tanggal Terdaftar, Jenis Kelamin, No. HP) hanya dapat diakses oleh <strong>unit_admin</strong> atau <strong>super_admin</strong> yang telah masuk via Supabase Auth.
          </p>
          <div class="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" id="btn-login-to-anggota" class="min-h-[44px] px-6 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2"><i data-lucide="shield-check" class="w-4 h-4" aria-hidden="true"></i> Masuk Pengurus / Admin</button>
            <a href="/unit/pawidean" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#0F172A] hover:bg-slate-50 inline-flex items-center">Kembali ke Profil Unit</a>
          </div>
        </div>
      </div>
    `;
  }
  const unit = getUnit(state.session.unitSlug || 'pawidean');
  return `<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"><div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200">${renderAnggotaWorkspace(unit)}</div></div>`;
}

export function renderLogin(navigate) {
  if (state.session && state.session.accessToken && ['super_admin', 'unit_admin'].includes(state.session.role)) {
    const dest = state.pendingRedirect || '/admin';
    state.pendingRedirect = null;
    setTimeout(() => navigate(dest), 0);
    return '';
  }
  const hasSb = supabaseApi.isConfigured();
  return `
    <div class="min-h-[72vh] bg-[#F8FAFC] flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 space-y-6">
        <div class="space-y-4 text-center">
          <img src="${ASSETS.logo}" alt="Logo Koperasi Desa Merah Putih" width="688" height="512" decoding="async" class="h-14 w-auto object-contain mx-auto" />
          <div class="space-y-2">
            <div class="inline-flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span class="w-1.5 h-1.5 rounded-full bg-[#991B1B]"></span>
              <span>Supabase Auth</span>
              <span class="text-slate-300" aria-hidden="true">·</span>
              <span>Akses Pengurus Terdaftar</span>
            </div>
            <h1 class="text-2xl font-extrabold text-[#0F172A] tracking-tight">Masuk Admin KDMP</h1>
            <p class="text-xs text-[#475569] leading-relaxed">
              Pendaftaran akun publik dinonaktifkan. Hanya akun pengurus aktif dengan peran <code>super_admin</code> atau <code>unit_admin</code> di database koperasi yang dapat masuk.
            </p>
          </div>
        </div>

        <div id="login-error-alert" role="alert" aria-live="assertive" class="hidden p-4 rounded-xl bg-white border border-[#991B1B] text-xs font-semibold text-[#991B1B] flex items-start gap-2">
          <i data-lucide="alert-circle" class="w-4 h-4 shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true"></i>
          <span id="login-error-text"></span>
        </div>

        ${pendingMfaAuth ? `
          <form id="supabase-mfa-form" class="space-y-4" novalidate>
            <div class="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569] space-y-1">
              <div class="font-bold text-[#0F172A]">Verifikasi 2-Langkah (MFA / 2FA)</div>
              <p>Masukkan 6 digit kode dari aplikasi Authenticator Anda untuk menyelesaikan login admin.</p>
            </div>
            <div class="space-y-2">
              <label for="sb-mfa-code" class="block text-xs font-bold text-[#0F172A]">Kode 6 Digit Authenticator</label>
              <input id="sb-mfa-code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required placeholder="000000" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-center font-mono text-lg tracking-widest text-[#0F172A] bg-white focus:border-[#991B1B] focus:outline-none" />
            </div>
            <div class="flex gap-2">
              <button type="button" id="btn-cancel-mfa" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#0F172A] hover:bg-slate-50">Batal</button>
              <button type="submit" id="btn-sb-mfa-submit" class="flex-1 min-h-[44px] py-2 px-4 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white font-bold text-sm transition">Verifikasi &amp; Masuk</button>
            </div>
          </form>
        ` : `
          <form id="supabase-login-form" class="space-y-4" novalidate>
            <div class="space-y-2">
              <label for="sb-email" class="block text-xs font-bold text-[#0F172A]">Email Admin</label>
              <input id="sb-email" name="email" type="email" autocomplete="username" required placeholder="nama@domain.com" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm text-[#0F172A] placeholder:text-slate-400 bg-white focus:border-[#991B1B] focus:outline-none" />
            </div>
            <div class="space-y-2">
              <label for="sb-pass" class="block text-xs font-bold text-[#0F172A]">Kata Sandi</label>
              <div class="relative flex items-center">
                <input id="sb-pass" name="password" type="password" autocomplete="current-password" required placeholder="Masukkan kata sandi" class="w-full min-h-[44px] pl-4 pr-12 py-2 rounded-xl border border-slate-300 text-sm text-[#0F172A] placeholder:text-slate-400 bg-white focus:border-[#991B1B] focus:outline-none" />
                <button type="button" id="btn-toggle-sb-pass" aria-label="Tampilkan kata sandi" aria-pressed="false" class="absolute right-0 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-[#0F172A]">
                  <i data-lucide="eye" class="w-4 h-4 stroke-[1.75]" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <button type="submit" id="btn-sb-login-submit" class="w-full min-h-[44px] py-2 px-4 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-bold text-sm transition">
              Masuk Dashboard Admin
            </button>
          </form>
        `}

        ${!hasSb ? `
          <details class="border-t border-slate-200 pt-4 text-xs">
            <summary class="font-bold text-[#0F172A] cursor-pointer select-none flex items-center justify-between gap-2">
              <span>Pengaturan Koneksi Supabase (Mode Lokal)</span>
              <i data-lucide="chevron-down" class="w-4 h-4 text-slate-500" aria-hidden="true"></i>
            </summary>
            <form id="login-sb-config-form" class="mt-4 space-y-3">
              <p class="text-[11px] text-[#475569] leading-relaxed">
                Pada Vercel produksi, URL &amp; Anon Key dibaca otomatis dari Environment Variables. Untuk uji lokal, isi URL proyek &amp; Public Anon Key (jangan pernah masukkan Service Role Key).
              </p>
              <div class="space-y-1">
                <label for="login-cfg-url" class="block font-bold text-[#0F172A]">Supabase Project URL</label>
                <input id="login-cfg-url" type="url" required placeholder="https://xxxx.supabase.co" value="${escapeHtml(state.supabaseConfig.url || '')}" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs bg-white" />
              </div>
              <div class="space-y-1">
                <label for="login-cfg-key" class="block font-bold text-[#0F172A]">Supabase Public Anon Key</label>
                <input id="login-cfg-key" type="password" required placeholder="eyJhbGciOi..." value="${escapeHtml(state.supabaseConfig.anonKey || '')}" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs bg-white" />
              </div>
              <button type="submit" class="w-full min-h-[44px] py-2 px-4 rounded-xl border border-[#991B1B] text-[#991B1B] hover:bg-red-50 font-bold text-xs transition">Simpan Koneksi Supabase</button>
            </form>
          </details>
        ` : `
          <div class="border-t border-slate-200 pt-4 flex items-center justify-between text-[11px] text-[#475569]">
            <span class="inline-flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>Supabase Auth Terhubung</span>
            <a href="/" class="font-bold text-[#991B1B] hover:underline">Kembali ke Beranda</a>
          </div>
        `}
      </div>
    </div>
  `;
}

export function renderAdmin(navigate) {
  if (!state.session || !state.session.accessToken || !['super_admin', 'unit_admin'].includes(state.session.role)) {
    state.pendingRedirect = state.route || '/admin';
    setTimeout(() => navigate('/login'), 0);
    return '';
  }

  const isSuper = state.session.role === 'super_admin';
  const roleLabel = state.session.roleLabel || (isSuper ? 'Super Admin Kecamatan' : 'Admin Unit Desa Pawidean');
  const targetUnit = getUnit(state.session.unitSlug || 'pawidean');
  const membersList = targetUnit.members || [];
  const activeMembersCount = membersList.filter((m) => m.status === 'Aktif').length;
  const scopedCatalog = isSuper ? state.catalog : state.catalog.filter((c) => c.unitSlug === state.session.unitSlug);
  const activeCatalogCount = scopedCatalog.filter((c) => c.isActive !== false).length;
  const activeServicesCount = state.services.filter((s) => s.isActive !== false).length;
  const activePartnersCount = state.partnerships.filter((p) => p.isActive !== false).length;
  const scopedOrders = isSuper ? state.orders : state.orders.filter((o) => o.unitSlug === state.session.unitSlug);
  const scopedQr = isSuper ? state.qrBatches : state.qrBatches.filter((q) => q.unitSlug === state.session.unitSlug);
  const syncSuccessCount = (state.syncLogs || []).filter((l) => l.status === 'success').length;
  const qSearch = (state.adminQuickSearch || '').trim().toLowerCase();

  const navItems = [
    { id: 'overview', label: 'Ringkasan KPI', icon: 'layout-dashboard', count: null },
    { id: 'anggota', label: 'Anggota', icon: 'users', count: membersList.length },
    { id: 'catalog', label: 'Katalog Produk', icon: 'shopping-bag', count: scopedCatalog.length },
    { id: 'services', label: '6 Layanan KDMP', icon: 'grid-2x2', count: state.services.length },
    { id: 'partnerships', label: 'Daftar Kemitraan', icon: 'handshake', count: state.partnerships.length },
    { id: 'dokumen', label: '4 Dokumen Legalitas', icon: 'file-check-2', count: 4 },
    { id: 'bank', label: 'Akun Bank Mandiri', icon: 'landmark', count: (targetUnit.bankAccounts || []).length },
    { id: 'orders', label: 'Pesanan & Bayar', icon: 'receipt', count: scopedOrders.length },
    { id: 'sync', label: 'Log Sync Sheets', icon: 'refresh-cw', count: (state.syncLogs || []).length },
    { id: 'qr', label: 'QR Batch', icon: 'qr-code', count: scopedQr.length },
    ...(isSuper ? [{ id: 'inbox', label: 'Inquiries B2B', icon: 'inbox', count: state.inbox.length }] : []),
    { id: 'legal', label: 'Profil & Legalitas', icon: 'building-2', count: null },
    { id: 'profile', label: 'Profil & Sandi', icon: 'shield-check', count: null }
  ];

  if (!navItems.some((n) => n.id === state.adminTab)) state.adminTab = 'overview';
  const currentNav = navItems.find((n) => n.id === state.adminTab) || navItems[0];

  const kpiCardsHtml = `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-[#475569]">Total Anggota Aktif</span>
          <i data-lucide="users" class="w-4 h-4 text-[#991B1B] stroke-[1.75]" aria-hidden="true"></i>
        </div>
        <div class="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">${renderAnimatedCounter({ key: 'kpi_members', value: activeMembersCount })}</div>
        <div class="text-[11px] text-slate-500">dari ${membersList.length} terdaftar</div>
      </div>
      <div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-[#475569]">Produk Katalog</span>
          <i data-lucide="shopping-bag" class="w-4 h-4 text-[#991B1B] stroke-[1.75]" aria-hidden="true"></i>
        </div>
        <div class="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">${renderAnimatedCounter({ key: 'kpi_catalog', value: activeCatalogCount, suffix: ' SKU' })}</div>
        <div class="text-[11px] text-slate-500">tampil di etalase publik</div>
      </div>
      <div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-[#475569]">Layanan Aktif</span>
          <i data-lucide="grid-2x2" class="w-4 h-4 text-[#991B1B] stroke-[1.75]" aria-hidden="true"></i>
        </div>
        <div class="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">${renderAnimatedCounter({ key: 'kpi_services', value: activeServicesCount })}</div>
        <div class="text-[11px] text-slate-500">layanan resmi KDMP</div>
      </div>
      <div class="bg-white rounded-2xl p-4 border border-slate-200 space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-[#475569]">Mitra &amp; Pesanan</span>
          <i data-lucide="handshake" class="w-4 h-4 text-[#991B1B] stroke-[1.75]" aria-hidden="true"></i>
        </div>
        <div class="text-2xl sm:text-3xl font-extrabold text-[#991B1B]">${renderAnimatedCounter({ key: 'kpi_partners', value: activePartnersCount })} <span class="text-sm font-bold text-slate-400">/</span> ${renderAnimatedCounter({ key: 'kpi_orders', value: scopedOrders.length })}</div>
        <div class="text-[11px] text-slate-500">${renderAnimatedCounter({ key: 'kpi_sync_ok', value: syncSuccessCount })} log sync sukses</div>
      </div>
    </div>
  `;

  let panelHtml = '';
  if (state.adminTab === 'overview') {
    panelHtml = `
      <div class="space-y-6">
        ${kpiCardsHtml}

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div class="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-base font-extrabold text-[#0F172A]">Aksi Cepat Pengurus</h2>
              <span class="text-[11px] text-slate-500 font-semibold">${escapeHtml(targetUnit.name)}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button type="button" id="btn-quick-add-member" class="min-h-[48px] p-4 rounded-xl border border-slate-200 hover:border-[#991B1B] text-left flex items-center gap-3 transition">
                <i data-lucide="user-plus" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                <div><div class="text-xs font-extrabold text-[#0F172A]">Tambah Anggota Baru</div><div class="text-[11px] text-slate-500">Catat ke tabel Supabase members</div></div>
              </button>
              <button type="button" id="btn-quick-add-product" class="min-h-[48px] p-4 rounded-xl border border-slate-200 hover:border-[#991B1B] text-left flex items-center gap-3 transition">
                <i data-lucide="package-plus" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                <div><div class="text-xs font-extrabold text-[#0F172A]">Tambah Produk Katalog</div><div class="text-[11px] text-slate-500">Tampil langsung &amp; sync Sheets</div></div>
              </button>
              <button type="button" id="btn-quick-add-service" class="min-h-[48px] p-4 rounded-xl border border-slate-200 hover:border-[#991B1B] text-left flex items-center gap-3 transition">
                <i data-lucide="grid-2x2" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                <div><div class="text-xs font-extrabold text-[#0F172A]">Kelola 6 Layanan KDMP</div><div class="text-[11px] text-slate-500">Jam operasional, WA &amp; status</div></div>
              </button>
              <button type="button" id="btn-quick-add-partner" class="min-h-[48px] p-4 rounded-xl border border-slate-200 hover:border-[#991B1B] text-left flex items-center gap-3 transition">
                <i data-lucide="handshake" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
                <div><div class="text-xs font-extrabold text-[#0F172A]">Tambah Mitra Strategis</div><div class="text-[11px] text-slate-500">B2B, Ekspor, Pemasok, Komunitas</div></div>
              </button>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 space-y-4">
            <h2 class="text-base font-extrabold text-[#0F172A]">Status Sistem &amp; Keamanan</h2>
            <dl class="space-y-3 text-xs">
              <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <dt class="text-slate-500">Database Primary</dt>
                <dd class="font-bold ${state.supabaseConnected ? 'text-emerald-700' : 'text-amber-700'}">${state.supabaseConnected ? 'Supabase Live' : 'Standby'}</dd>
              </div>
              <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <dt class="text-slate-500">Realtime Channel</dt>
                <dd id="realtime-status-badge" class="font-bold inline-flex items-center gap-1.5 ${state.realtimeStatus === 'connected' ? 'text-emerald-700' : 'text-slate-600'}"><span class="w-1.5 h-1.5 rounded-full ${state.realtimeStatus === 'connected' ? 'bg-emerald-600' : 'bg-slate-400'}"></span>${state.realtimeStatus === 'connected' ? 'Aktif (2-Arah)' : 'Standby'}</dd>
              </div>
              <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <dt class="text-slate-500">Google Sheets Sync</dt>
                <dd class="font-bold text-[#0F172A]">${renderAnimatedCounter({ key: 'kpi_sync_total', value: (state.syncLogs || []).length, suffix: ' riwayat' })}</dd>
              </div>
              <div class="flex items-center justify-between gap-2">
                <dt class="text-slate-500">Keamanan Akun</dt>
                <dd><button type="button" data-admin-tab="profile" class="font-bold text-[#991B1B] hover:underline">Ubah Sandi / 2FA</button></dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'anggota') {
    panelHtml = renderAnggotaWorkspace(targetUnit);
  } else if (state.adminTab === 'dokumen') {
    const activeDocKey = DOC_CATEGORIES.some((d) => d.id === state.adminDocTab) ? state.adminDocTab : 'akta_pendirian';
    const activeDocMeta = DOC_CATEGORIES.find((d) => d.id === activeDocKey) || DOC_CATEGORIES[0];
    const rows = (targetUnit.documents && targetUnit.documents[activeDocKey]) || [];
    panelHtml = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-[#0F172A]">4 Dokumen Legalitas — ${escapeHtml(targetUnit.name)}</h2>
            <p class="text-xs text-[#475569]">Tersinkron ke tabel Supabase <code>unit_documents</code> (Akta Pendirian, NIB, NPWP, SK AHU).</p>
          </div>
          <button type="button" data-add-doc="${activeDocKey}" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2"><i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Perubahan</button>
        </div>
        <div class="flex flex-wrap gap-2">
          ${DOC_CATEGORIES.map((dc) => {
            const act = dc.id === activeDocKey;
            const cnt = ((targetUnit.documents && targetUnit.documents[dc.id]) || []).length;
            return `<button type="button" data-admin-doctab="${dc.id}" class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold border transition bg-white ${act ? 'border-[#991B1B] text-[#991B1B]' : 'border-slate-200 text-[#475569] hover:border-slate-300'}">${escapeHtml(dc.label)} (${cnt})</button>`;
          }).join('')}
        </div>

        <div class="md:hidden space-y-3">
          ${rows.map((r, rIdx) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-[#991B1B] uppercase text-[11px]">${escapeHtml(r.tag || 'TERKINI')}</span>
                <span class="text-slate-500 font-semibold">${escapeHtml(formatIndoDate(r.effectiveDate))}</span>
              </div>
              <div class="font-extrabold text-[#0F172A]">${escapeHtml(r.entityName)}</div>
              <div class="font-mono font-bold text-[#0F172A] break-all">No: ${escapeHtml(r.number || 'Belum diisi')}</div>
              <p class="text-[#475569]">${escapeHtml(r.note || '-')}</p>
              <div class="grid grid-cols-2 gap-2 pt-2">
                ${r.fileUrl ? `<button type="button" data-open-doc-pdf="${escapeHtml(r.fileUrl)}" data-doc-title="${escapeHtml(activeDocMeta.label)}" data-doc-number="${escapeHtml(r.number)}" data-doc-date="${escapeHtml(formatIndoDate(r.effectiveDate))}" data-doc-note="${escapeHtml(r.note)}" class="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-[#0F172A]">Lihat File</button>` : '<span class="min-h-[44px] flex items-center justify-center text-slate-400">Tanpa file</span>'}
                <button type="button" data-edit-doc="${activeDocKey}:${rIdx}" class="min-h-[44px] px-3 py-2 rounded-xl bg-[#991B1B] text-white font-bold">Ubah</button>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-[#991B1B] text-white"><tr><th class="py-3 px-4">No</th><th class="py-3 px-4">Nama Tertera</th><th class="py-3 px-4">Nomor</th><th class="py-3 px-4">Berlaku</th><th class="py-3 px-4">Keterangan</th><th class="py-3 px-4 text-right">Aksi</th></tr></thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${rows.map((r, rIdx) => `
                <tr class="hover:bg-slate-50">
                  <td class="py-3 px-4 font-bold">${rIdx + 1}</td>
                  <td class="py-3 px-4 font-bold text-[#0F172A]">${escapeHtml(r.entityName)} <span class="text-[11px] font-semibold text-slate-500">· ${escapeHtml(r.tag)}</span></td>
                  <td class="py-3 px-4 font-mono font-bold">${escapeHtml(r.number || 'Belum diisi')}</td>
                  <td class="py-3 px-4">${escapeHtml(formatIndoDate(r.effectiveDate))}</td>
                  <td class="py-3 px-4 text-[#475569]">${escapeHtml(r.note || '-')}</td>
                  <td class="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    ${r.fileUrl ? `<button type="button" data-open-doc-pdf="${escapeHtml(r.fileUrl)}" data-doc-title="${escapeHtml(activeDocMeta.label)}" data-doc-number="${escapeHtml(r.number)}" data-doc-date="${escapeHtml(formatIndoDate(r.effectiveDate))}" data-doc-note="${escapeHtml(r.note)}" class="text-[#0F172A] hover:underline font-bold">Lihat File</button>` : ''}
                    <button type="button" data-edit-doc="${activeDocKey}:${rIdx}" class="px-3 py-1.5 rounded-lg bg-[#991B1B] text-white font-bold">Ubah</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'bank') {
    const bankList = targetUnit.bankAccounts || [];
    panelHtml = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div><h2 class="text-base font-extrabold text-[#0F172A]">Rekening Bank Resmi — ${escapeHtml(targetUnit.name)}</h2><p class="text-xs text-[#475569]">Tersinkron ke tabel Supabase <code>unit_bank_accounts</code>.</p></div>
          <button type="button" data-add-bank="${escapeHtml(targetUnit.slug)}" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2"><i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Rekening Bank</button>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          ${bankList.map((b, bIdx) => `
            <div class="${b.utama ? 'bg-gradient-to-br from-[#7F1D1D] via-[#991B1B] to-[#B91C1C] text-white' : 'bg-white text-[#0F172A] border border-slate-200'} rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-4">
              <div class="space-y-1">${b.utama ? '<div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-200"><span class="w-1.5 h-1.5 rounded-full bg-amber-300"></span><span>Rekening Utama</span></div>' : ''}<div class="text-base font-extrabold">${escapeHtml(b.bank)}</div><div class="text-xs ${b.utama ? 'text-red-100' : 'text-[#475569]'}">${escapeHtml(b.cabang || '')}</div></div>
              <div class="space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2"><span class="text-xl font-mono font-extrabold tracking-wider">${escapeHtml(b.nomor)}</span><button type="button" data-copy-bank-num="${escapeHtml(b.nomor)}" data-copy-bank-name="${escapeHtml(b.bank)}" class="min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold ${b.utama ? 'bg-white text-[#991B1B]' : 'bg-[#991B1B] text-white'}">Salin</button></div>
                <div class="text-xs font-bold ${b.utama ? 'text-amber-200' : 'text-[#991B1B]'}">A.N. ${escapeHtml(b.atasNama)}</div>
              </div>
              <div class="pt-4 border-t ${b.utama ? 'border-white/15' : 'border-slate-200'} flex justify-end gap-4 text-xs">
                <button type="button" data-edit-bank="${bIdx}" class="min-h-[44px] px-3 font-bold hover:underline">Edit</button>
                ${bankList.length > 1 ? `<button type="button" data-del-bank="${bIdx}" class="min-h-[44px] px-3 font-bold hover:underline ${b.utama ? 'text-red-200' : 'text-rose-700'}">Hapus</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (state.adminTab === 'legal') {
    panelHtml = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div><h2 class="text-base font-extrabold text-[#0F172A]">Ubah Profil &amp; Legalitas Unit — ${escapeHtml(targetUnit.name)}</h2><p class="text-xs text-[#475569]">Kolom tabel Supabase <code>units</code>: <code>nik</code>, <code>nib</code>, <code>npwp</code>, <code>sk_ahu_number</code>, <code>deed_number</code>, <code>postal_code</code>.</p></div>
          <button type="button" data-open-sk-modal="${escapeHtml(targetUnit.slug)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-[#991B1B] text-[#991B1B] hover:bg-red-50 text-xs font-bold inline-flex items-center gap-2"><i data-lucide="file-check-2" class="w-4 h-4" aria-hidden="true"></i> Lihat SK Kemenkum</button>
        </div>
        <form id="admin-legal-form" data-unit-slug="${escapeHtml(targetUnit.slug)}" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200">
          <div><label for="leg-nik" class="block text-xs font-bold text-[#0F172A] mb-1">NIK Koperasi (<code>nik</code>)</label><input id="leg-nik" required type="text" value="${escapeHtml(targetUnit.nikKoperasi)}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div><label for="leg-nib" class="block text-xs font-bold text-[#0F172A] mb-1">NIB OSS (<code>nib</code>)</label><input id="leg-nib" required type="text" value="${escapeHtml(targetUnit.legalNib)}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div><label for="leg-npwp" class="block text-xs font-bold text-[#0F172A] mb-1">NPWP Badan (<code>npwp</code>)</label><input id="leg-npwp" type="text" value="${escapeHtml(targetUnit.legalNpwp || '')}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div><label for="leg-sk" class="block text-xs font-bold text-[#0F172A] mb-1">SK Kemenkum RI (<code>sk_ahu_number</code>)</label><input id="leg-sk" required type="text" value="${escapeHtml(targetUnit.legalSkAhu)}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div><label for="leg-akta" class="block text-xs font-bold text-[#0F172A] mb-1">No. Akta (<code>deed_number</code>)</label><input id="leg-akta" required type="text" value="${escapeHtml(targetUnit.deedNumber || '18')}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div><label for="leg-postal" class="block text-xs font-bold text-[#0F172A] mb-1">Kode Pos (<code>postal_code</code>)</label><input id="leg-postal" required type="text" value="${escapeHtml(targetUnit.addressDetail.kodePos)}" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono" /></div>
          <div class="md:col-span-2 lg:col-span-3 flex justify-end"><button type="submit" class="min-h-[44px] px-6 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold">Simpan Perubahan Legalitas</button></div>
        </form>
      </div>
    `;
  } else if (state.adminTab === 'catalog') {
    const orderedCatalog = scopedCatalog
      .filter((item) => !qSearch || `${item.name} ${item.sku} ${item.category}`.toLowerCase().includes(qSearch))
      .slice()
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    panelHtml = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-[#0F172A]">CMS Katalog Produk (<code>products</code> ↔ <code>catalog_items</code>)</h2>
            <p class="text-xs text-[#475569]">Perubahan langsung tampil di halaman publik, direplikasi ke Supabase, dan di-push asinkron ke Google Sheets.</p>
          </div>
          <button type="button" id="btn-cms-add-product" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2">
            <i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Produk
          </button>
        </div>

        <div class="md:hidden space-y-3">
          ${orderedCatalog.map((item) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-3 text-xs ${item.isActive === false ? 'opacity-70' : ''}">
              <div class="flex items-start gap-3">
                <img src="${escapeHtml(item.image || ASSETS.buah)}" alt="${escapeHtml(item.name)}" width="56" height="42" loading="lazy" decoding="async" class="w-14 aspect-[4/3] rounded-lg object-cover border border-slate-200 shrink-0" />
                <div class="min-w-0 flex-1 space-y-1">
                  <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(item.category)} · ${escapeHtml(item.sku)}</div>
                  <div class="font-extrabold text-[#0F172A] leading-snug">${escapeHtml(item.name)}</div>
                  <div class="font-extrabold text-[#991B1B]">${formatRp(item.price)} <span class="font-normal text-slate-500">/ ${escapeHtml(item.unitLabel)} · Stok ${item.stock}</span></div>
                </div>
              </div>
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button type="button" data-toggle-prod="${escapeHtml(item.id)}" class="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border ${item.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-white text-slate-600 border-slate-300'}">${item.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                <div class="flex gap-2">
                  <button type="button" data-edit-prod="${escapeHtml(item.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-[#991B1B] font-bold">Edit</button>
                  <button type="button" data-del-sku="${escapeHtml(item.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-rose-700 font-bold">Hapus</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-[#991B1B] text-white">
              <tr>
                <th class="py-3 px-4">Urutan</th>
                <th class="py-3 px-4">Produk &amp; SKU</th>
                <th class="py-3 px-4">Kategori</th>
                <th class="py-3 px-4 text-right">Harga / Satuan</th>
                <th class="py-3 px-4 text-center">Stok</th>
                <th class="py-3 px-4 text-center">Tampil</th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${orderedCatalog.map((item, idx) => `
                <tr class="${item.isActive === false ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50'}">
                  <td class="py-3 px-4 whitespace-nowrap">
                    <div class="inline-flex items-center gap-1">
                      <span class="font-mono font-bold text-slate-600 w-5">${item.sortOrder || idx + 1}</span>
                      <button type="button" data-move-prod="${escapeHtml(item.id)}:-1" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Naik">↑</button>
                      <button type="button" data-move-prod="${escapeHtml(item.id)}:1" ${idx === orderedCatalog.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Turun">↓</button>
                    </div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <img src="${escapeHtml(item.image || ASSETS.buah)}" alt="${escapeHtml(item.name)}" width="40" height="30" loading="lazy" decoding="async" class="w-10 h-8 rounded object-cover border border-slate-200 shrink-0" />
                      <div>
                        <div class="font-bold text-[#0F172A]">${escapeHtml(item.name)}</div>
                        <div class="font-mono text-[10.5px] text-[#475569]">${escapeHtml(item.sku)} · src: ${escapeHtml(item.syncSource || 'admin')}</div>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-4">${escapeHtml(item.category)}</td>
                  <td class="py-3 px-4 text-right font-bold whitespace-nowrap">${formatRp(item.price)} <span class="font-normal text-[#475569]">/ ${escapeHtml(item.unitLabel)}</span></td>
                  <td class="py-3 px-4 text-center font-mono font-bold">${item.stock}</td>
                  <td class="py-3 px-4 text-center">
                    <button type="button" data-toggle-prod="${escapeHtml(item.id)}" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${item.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-300'}">${item.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                  </td>
                  <td class="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button type="button" data-edit-prod="${escapeHtml(item.id)}" class="text-[#991B1B] hover:underline font-bold">Edit</button>
                    <button type="button" data-del-sku="${escapeHtml(item.id)}" class="text-rose-700 hover:underline font-bold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'services') {
    const orderedSvc = state.services
      .filter((s) => !qSearch || `${s.title} ${s.short} ${s.badge}`.toLowerCase().includes(qSearch))
      .slice()
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    panelHtml = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-[#0F172A]">CMS 6 Layanan KDMP (<code>unit_services</code> ↔ <code>services</code>)</h2>
            <p class="text-xs text-[#475569]">Kelola judul, ikon, deskripsi, persyaratan, jam operasional, kontak WA, urutan tampil, dan status aktif.</p>
          </div>
          <button type="button" id="btn-cms-add-service" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2">
            <i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Layanan
          </button>
        </div>

        <div class="md:hidden space-y-3">
          ${orderedSvc.map((svc) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-xs ${svc.isActive === false ? 'opacity-70' : ''}">
              <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(svc.badge || 'Layanan Resmi')}</div>
              <div class="font-extrabold text-[#0F172A] text-sm">${escapeHtml(svc.title)}</div>
              <p class="text-[#475569] line-clamp-2">${escapeHtml(svc.short)}</p>
              <div class="text-[11px] text-slate-500">${escapeHtml(svc.hours || '-')} · WA: ${escapeHtml(svc.contactWa || '-')}</div>
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button type="button" data-toggle-svc="${escapeHtml(svc.id)}" class="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border ${svc.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-white text-slate-600 border-slate-300'}">${svc.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                <div class="flex gap-2">
                  <button type="button" data-edit-svc="${escapeHtml(svc.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-[#991B1B] font-bold">Edit</button>
                  <button type="button" data-del-svc="${escapeHtml(svc.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-rose-700 font-bold">Hapus</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-[#991B1B] text-white">
              <tr>
                <th class="py-3 px-4">Urutan</th>
                <th class="py-3 px-4">Layanan &amp; Ikon</th>
                <th class="py-3 px-4">Jam Operasional &amp; WA</th>
                <th class="py-3 px-4 text-center">Tampil</th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${orderedSvc.map((svc, idx) => `
                <tr class="${svc.isActive === false ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50'}">
                  <td class="py-3 px-4 whitespace-nowrap">
                    <div class="inline-flex items-center gap-1">
                      <span class="font-mono font-bold text-slate-600 w-5">${svc.sortOrder || idx + 1}</span>
                      <button type="button" data-move-svc="${escapeHtml(svc.id)}:-1" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Naik">↑</button>
                      <button type="button" data-move-svc="${escapeHtml(svc.id)}:1" ${idx === orderedSvc.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Turun">↓</button>
                    </div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-extrabold text-[#0F172A]">${escapeHtml(svc.title)} <span class="text-[11px] font-mono text-slate-500">(${escapeHtml(svc.icon || 'grid-2x2')})</span></div>
                    <div class="text-[#475569] line-clamp-1 max-w-md mt-0.5">${escapeHtml(svc.short)}</div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="font-semibold text-[#0F172A]">${escapeHtml(svc.hours || '-')}</div>
                    <div class="font-mono text-[10.5px] text-[#475569]">WA: ${escapeHtml(svc.contactWa || '-')}</div>
                  </td>
                  <td class="py-3 px-4 text-center">
                    <button type="button" data-toggle-svc="${escapeHtml(svc.id)}" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${svc.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-300'}">${svc.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                  </td>
                  <td class="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button type="button" data-edit-svc="${escapeHtml(svc.id)}" class="text-[#991B1B] hover:underline font-bold">Edit</button>
                    <button type="button" data-del-svc="${escapeHtml(svc.id)}" class="text-rose-700 hover:underline font-bold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'partnerships') {
    const orderedPrt = state.partnerships
      .filter((p) => !qSearch || `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(qSearch))
      .slice()
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    panelHtml = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 class="text-base font-extrabold text-[#0F172A]">CMS Daftar Kemitraan (<code>partnerships</code>)</h2>
            <p class="text-xs text-[#475569]">Kelola mitra B2B, Ekspor, Pemasok, dan Komunitas — langsung tampil di Beranda &amp; halaman B2B.</p>
          </div>
          <button type="button" id="btn-cms-add-partner" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2">
            <i data-lucide="plus-circle" class="w-4 h-4" aria-hidden="true"></i> Tambah Mitra
          </button>
        </div>

        <div class="md:hidden space-y-3">
          ${orderedPrt.map((p) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-3 text-xs ${p.isActive === false ? 'opacity-70' : ''}">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  <img src="${escapeHtml(p.logoUrl || ASSETS.logo)}" alt="${escapeHtml(p.name)}" width="44" height="44" loading="lazy" decoding="async" class="w-full h-full ${/(logo|icon|\.svg$|\.png$)/i.test(p.logoUrl || ASSETS.logo) ? 'object-contain p-1' : 'object-cover'}" />
                </div>
                <div class="min-w-0">
                  <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(p.category)}</div>
                  <div class="font-extrabold text-[#0F172A] leading-snug">${escapeHtml(p.name)}</div>
                </div>
              </div>
              <p class="text-[#475569] line-clamp-2">${escapeHtml(p.description)}</p>
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button type="button" data-toggle-prt="${escapeHtml(p.id)}" class="min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border ${p.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-white text-slate-600 border-slate-300'}">${p.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                <div class="flex gap-2">
                  <button type="button" data-edit-prt="${escapeHtml(p.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-[#991B1B] font-bold">Edit</button>
                  <button type="button" data-del-prt="${escapeHtml(p.id)}" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-rose-700 font-bold">Hapus</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs border-collapse">
            <thead class="bg-[#991B1B] text-white">
              <tr>
                <th class="py-3 px-4">Urutan</th>
                <th class="py-3 px-4">Mitra / Lembaga</th>
                <th class="py-3 px-4">Kategori</th>
                <th class="py-3 px-4">Website</th>
                <th class="py-3 px-4 text-center">Tampil</th>
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${orderedPrt.map((p, idx) => `
                <tr class="${p.isActive === false ? 'bg-slate-50 opacity-70' : 'hover:bg-slate-50'}">
                  <td class="py-3 px-4 whitespace-nowrap">
                    <div class="inline-flex items-center gap-1">
                      <span class="font-mono font-bold text-slate-600 w-5">${p.sortOrder || idx + 1}</span>
                      <button type="button" data-move-prt="${escapeHtml(p.id)}:-1" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Naik">↑</button>
                      <button type="button" data-move-prt="${escapeHtml(p.id)}:1" ${idx === orderedPrt.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 disabled:opacity-30" title="Turun">↓</button>
                    </div>
                  </td>
                  <td class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <div class="w-10 h-10 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                        <img src="${escapeHtml(p.logoUrl || ASSETS.logo)}" alt="${escapeHtml(p.name)}" width="40" height="40" loading="lazy" decoding="async" class="w-full h-full ${/(logo|icon|\.svg$|\.png$)/i.test(p.logoUrl || ASSETS.logo) ? 'object-contain p-1' : 'object-cover'}" />
                      </div>
                      <div>
                        <div class="font-extrabold text-[#0F172A]">${escapeHtml(p.name)}</div>
                        <div class="text-[#475569] line-clamp-1 max-w-md">${escapeHtml(p.description)}</div>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-4"><span class="text-[11px] font-semibold uppercase tracking-wider text-slate-600">${escapeHtml(p.category)}</span></td>
                  <td class="py-3 px-4">${p.websiteUrl ? `<a href="${escapeHtml(p.websiteUrl)}" target="_blank" rel="noopener noreferrer" class="text-[#991B1B] hover:underline truncate max-w-[160px] inline-block">${escapeHtml(p.websiteUrl)}</a>` : '<span class="text-slate-400">-</span>'}</td>
                  <td class="py-3 px-4 text-center">
                    <button type="button" data-toggle-prt="${escapeHtml(p.id)}" class="px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${p.isActive !== false ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-300'}">${p.isActive !== false ? 'Aktif' : 'Disembunyikan'}</button>
                  </td>
                  <td class="py-3 px-4 text-right whitespace-nowrap space-x-3">
                    <button type="button" data-edit-prt="${escapeHtml(p.id)}" class="text-[#991B1B] hover:underline font-bold">Edit</button>
                    <button type="button" data-del-prt="${escapeHtml(p.id)}" class="text-rose-700 hover:underline font-bold">Hapus</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'orders') {
    const statuses = ['pending_payment', 'awaiting_verification', 'processing', 'packing', 'shipped', 'completed', 'cancelled'];
    panelHtml = scopedOrders.length === 0 ? `
      <div class="p-6 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
        <p class="text-sm font-bold text-[#0F172A]">Belum ada pesanan masuk</p>
        <p class="text-xs text-[#475569]">Pesanan dari halaman Katalog akan otomatis muncul di sini dan tersinkron ke Google Sheets tab <code>orders</code>.</p>
      </div>
    ` : `
      <div class="md:hidden space-y-3">
        ${scopedOrders.map((ord) => `
          <div class="p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] space-y-2 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono font-bold text-[#991B1B]">${escapeHtml(ord.orderCode)}</span>
              <span class="text-slate-500">${escapeHtml(ord.createdAt)}</span>
            </div>
            <div class="font-extrabold text-[#0F172A]">${escapeHtml(ord.customerName)}</div>
            <p class="text-[#475569]">${escapeHtml(ord.itemsSummary)}</p>
            <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <span class="font-extrabold text-sm text-[#0F172A]">${formatRp(ord.total)}</span>
              <select data-order-status="${ord.orderCode}" aria-label="Status pesanan ${escapeHtml(ord.orderCode)}" class="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-xs">${statuses.map((st) => `<option value="${st}" ${ord.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
        <table class="w-full text-left text-xs border-collapse">
          <thead class="bg-[#991B1B] text-white"><tr><th class="py-3 px-4">Kode</th><th class="py-3 px-4">Pemesan &amp; Item</th><th class="py-3 px-4 text-right">Total</th><th class="py-3 px-4">Status (<code>order_status</code>)</th></tr></thead>
          <tbody class="divide-y divide-slate-200 bg-white">
            ${scopedOrders.map((ord) => `
              <tr class="hover:bg-slate-50">
                <td class="py-3 px-4 font-mono font-bold">${escapeHtml(ord.orderCode)}<div class="text-[11px] text-[#475569] font-sans">${escapeHtml(ord.createdAt)}</div></td>
                <td class="py-3 px-4"><strong>${escapeHtml(ord.customerName)}</strong><div class="text-[#475569]">${escapeHtml(ord.itemsSummary)}</div></td>
                <td class="py-3 px-4 text-right font-bold">${formatRp(ord.total)}</td>
                <td class="py-3 px-4"><select data-order-status="${ord.orderCode}" aria-label="Status pesanan ${escapeHtml(ord.orderCode)}" class="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold text-xs">${statuses.map((st) => `<option value="${st}" ${ord.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (state.adminTab === 'qr') {
    panelHtml = `
      <div class="space-y-4">
        <form id="admin-add-qr" class="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input id="qr-new-code" required placeholder="Kode (mis. BH-PWD-2026-099)" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase bg-white" />
          <input id="qr-new-name" required placeholder="Nama Produk Batch" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs bg-white md:col-span-2" />
          <button type="submit" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] text-white text-xs font-bold hover:bg-[#B91C1C]">+ Terbitkan Batch</button>
        </form>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${scopedQr.map((b) => `<div class="p-4 rounded-2xl border border-slate-200 bg-white text-xs space-y-1"><div class="flex justify-between font-mono font-bold text-[#991B1B]"><span>${escapeHtml(b.code)}</span><span>${escapeHtml(b.date)}</span></div><div class="font-bold text-[#0F172A]">${escapeHtml(b.productName)}</div><div class="text-[#475569]">${escapeHtml(b.grade)}</div></div>`).join('')}
        </div>
      </div>
    `;
  } else if (state.adminTab === 'inbox') {
    panelHtml = state.inbox.length === 0 ? `
      <div class="p-6 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
        <p class="text-sm font-bold text-[#0F172A]">Kotak masuk inquiries masih kosong</p>
        <p class="text-xs text-[#475569]">Permintaan RFQ B2B dan minat anggota dari halaman Kontak akan muncul di sini.</p>
      </div>
    ` : `<div class="space-y-3">${state.inbox.map((m) => `<div class="p-4 rounded-2xl border border-slate-200 bg-white text-xs space-y-2"><div class="flex items-center justify-between gap-2"><span class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">${escapeHtml(m.type)}</span><span class="text-slate-500">${escapeHtml(m.createdAt)}</span></div><div class="font-bold text-[#0F172A] text-sm">${escapeHtml(m.sender)} ${m.org ? `(${escapeHtml(m.org)})` : ''}</div><div class="text-[#475569]">Kontak: ${escapeHtml(m.contact)} · Topik: <strong>${escapeHtml(m.topic)}</strong></div><p class="text-[#0F172A] pt-1">${escapeHtml(m.message)}</p></div>`).join('')}</div>`;
  } else if (state.adminTab === 'sync') {
    panelHtml = `
      <div class="space-y-6">
        <div class="p-4 sm:p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-extrabold text-[#0F172A]">Sinkronisasi 2-Arah Real-Time Google Sheets</h2>
              <p class="text-xs text-[#475569]">Primary DB: PostgreSQL Supabase · Mirror 2-arah: <code>catalog_items</code>, <code>services</code>, <code>partnerships</code>, <code>members</code>, <code>orders</code>, <code>sync_logs</code>.</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${state.supabaseConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">${state.supabaseConnected ? 'Supabase Live Terhubung' : 'Mode Standby'}</span>
          </div>
          <div class="p-4 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
            <div class="font-bold text-[#0F172A]">Google Apps Script Web App Terdaftar:</div>
            <div class="font-mono text-[11px] text-[#475569] break-all">https://script.google.com/macros/s/AKfycbx1piGcZ4R-j6VvOS3ZLpzeoLNrTDSu9tFdGl2Xv6J4KR_bNiCy_e7DB181sPZpkbCXhQ/exec</div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="btn-push-all-sheets" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-2">
              <i data-lucide="refresh-cw" class="w-4 h-4" aria-hidden="true"></i> Push Katalog, Layanan &amp; Kemitraan ke Sheets
            </button>
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-[#0F172A]">Riwayat Sinkronisasi (<code>sync_logs</code>)</h3>
            <span class="text-[11px] text-slate-500">Anti Infinite-Loop: <code>sync_source</code> &amp; <code>updated_at</code></span>
          </div>
          <div class="md:hidden space-y-2">
            ${(state.syncLogs || []).slice(0, 20).map((l) => {
              const badgeCls = l.status === 'success' ? 'bg-emerald-100 text-emerald-800' : l.status === 'failed' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900';
              return `<div class="p-4 rounded-xl border border-slate-200 bg-white text-xs space-y-1"><div class="flex items-center justify-between gap-2"><span class="font-bold text-[#0F172A]">${escapeHtml(l.table || '-')}</span><span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold ${badgeCls}">${escapeHtml(l.status || 'info')}</span></div><div class="font-mono text-[11px] text-slate-500">${escapeHtml(l.time || '-')} · ${escapeHtml(l.direction || '-')}</div><p class="text-[#475569]">${escapeHtml(l.note || '-')}</p></div>`;
            }).join('')}
          </div>
          <div class="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-left text-xs border-collapse">
              <thead class="bg-slate-800 text-white"><tr><th class="py-3 px-4">Waktu</th><th class="py-3 px-4">Arah</th><th class="py-3 px-4">Tab Sheet</th><th class="py-3 px-4">Aksi</th><th class="py-3 px-4">Status</th><th class="py-3 px-4">Catatan</th></tr></thead>
              <tbody class="divide-y divide-slate-200 bg-white">
                ${(state.syncLogs || []).slice(0, 25).map((l) => {
                  const badgeCls = l.status === 'success' ? 'bg-emerald-100 text-emerald-800' : l.status === 'failed' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900';
                  return `<tr><td class="py-3 px-4 font-mono whitespace-nowrap text-[11px]">${escapeHtml(l.time || '-')}</td><td class="py-3 px-4 font-mono text-[11px]">${escapeHtml(l.direction || '-')}</td><td class="py-3 px-4 font-bold">${escapeHtml(l.table || '-')}</td><td class="py-3 px-4 font-mono">${escapeHtml(l.action || 'upsert')}</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold ${badgeCls}">${escapeHtml(l.status || 'info')}</span></td><td class="py-3 px-4 text-[#475569]">${escapeHtml(l.note || '-')}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  } else if (state.adminTab === 'profile') {
    panelHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-[#F8FAFC] rounded-2xl p-4 sm:p-6 border border-slate-200 space-y-4">
          <div class="space-y-1">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Profil Pengurus Aktif</div>
            <h2 class="text-lg font-extrabold text-[#0F172A]">${escapeHtml(state.session.label || 'Admin KDMP')}</h2>
          </div>
          <dl class="space-y-3 text-xs bg-white p-4 rounded-xl border border-slate-200">
            <div class="flex justify-between gap-2"><dt class="text-slate-500">Email Terdaftar</dt><dd class="font-mono font-bold text-[#0F172A]">${escapeHtml(state.session.email || '-')}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-500">Peran Akses</dt><dd class="font-bold text-[#991B1B]">${escapeHtml(roleLabel)}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-500">Kode Role Database</dt><dd class="font-mono font-bold text-[#0F172A]">${escapeHtml(state.session.role)}</dd></div>
            <div class="flex justify-between gap-2"><dt class="text-slate-500">Status 2FA / MFA</dt><dd class="font-bold ${state.session.mfaEnabled ? 'text-emerald-700' : 'text-slate-600'}">${state.session.mfaEnabled ? 'Aktif (TOTP)' : 'Belum Diaktifkan'}</dd></div>
          </dl>

          <div class="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-extrabold text-[#0F172A]">Autentikasi 2-Faktor (MFA / 2FA)</h3>
                <p class="text-[11px] text-[#475569]">Gunakan Google Authenticator / Authy untuk keamanan ekstra akun admin.</p>
              </div>
            </div>
            <button type="button" id="btn-enroll-mfa" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 hover:border-[#991B1B] hover:text-[#991B1B] text-xs font-bold text-[#0F172A] transition">
              ${state.session.mfaEnabled ? 'Tambah Perangkat Authenticator Baru' : 'Aktifkan MFA / 2FA (TOTP)'}
            </button>
            <div id="mfa-enroll-box" class="hidden space-y-3 pt-2 border-t border-slate-200 text-xs"></div>
          </div>
        </div>

        <form id="admin-change-password-form" class="bg-[#F8FAFC] rounded-2xl p-4 sm:p-6 border border-slate-200 space-y-4">
          <div class="space-y-1">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Keamanan Supabase Auth</div>
            <h2 class="text-lg font-extrabold text-[#0F172A]">Ubah Kata Sandi Admin</h2>
            <p class="text-xs text-[#475569]">Disarankan segera mengganti kata sandi sementara dengan kombinasi huruf besar, huruf kecil, dan angka (minimal 8 karakter).</p>
          </div>
          <div class="space-y-2">
            <label for="new-admin-pass" class="block text-xs font-bold text-[#0F172A]">Kata Sandi Baru</label>
            <input id="new-admin-pass" type="password" autocomplete="new-password" required minlength="8" placeholder="Minimal 8 karakter kuat" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
          </div>
          <div class="space-y-2">
            <label for="confirm-admin-pass" class="block text-xs font-bold text-[#0F172A]">Konfirmasi Kata Sandi Baru</label>
            <input id="confirm-admin-pass" type="password" autocomplete="new-password" required minlength="8" placeholder="Ulangi kata sandi baru" class="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm" />
          </div>
          <button type="submit" id="btn-save-password" class="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white text-xs font-bold transition">
            Simpan Kata Sandi Baru
          </button>
        </form>
      </div>
    `;
  }

  const sidebarDesktopW = state.adminSidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64';
  const sidebarTabletW = state.adminRailExpanded ? 'md:w-60' : 'md:w-[72px]';
  const showDesktopLabels = !state.adminSidebarCollapsed;
  const showTabletLabels = state.adminRailExpanded;

  const renderSidebarNavItems = (isDrawer = false) => navItems.map((item) => {
    const active = state.adminTab === item.id;
    const labelVisibility = isDrawer
      ? 'inline'
      : `${showTabletLabels ? 'md:inline' : 'md:hidden'} ${showDesktopLabels ? 'lg:inline' : 'lg:hidden'}`;
    const countVisibility = isDrawer
      ? 'inline-flex'
      : `${showTabletLabels ? 'md:inline-flex' : 'md:hidden'} ${showDesktopLabels ? 'lg:inline-flex' : 'lg:hidden'}`;
    return `
      <button
        type="button"
        data-admin-tab="${item.id}"
        title="${escapeHtml(item.label)}"
        class="w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition ${active ? 'bg-[#991B1B] text-white' : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'}"
      >
        <span class="flex items-center gap-3 min-w-0">
          <i data-lucide="${item.icon}" class="w-4 h-4 shrink-0 stroke-[1.8]" aria-hidden="true"></i>
          <span class="truncate ${labelVisibility}">${escapeHtml(item.label)}</span>
        </span>
        ${item.count !== null ? `<span class="text-[10.5px] font-mono px-1.5 py-0.5 rounded-md shrink-0 ${countVisibility} ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${item.count}</span>` : ''}
      </button>
    `;
  }).join('');

  return `
    <div class="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] overflow-x-clip">
      <!-- MOBILE SLIM ADMIN TOP BAR (<768px | 56px) -->
      <div class="md:hidden sticky top-14 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-2">
        <button type="button" id="btn-open-admin-drawer" aria-label="Buka menu navigasi admin" class="min-w-[44px] min-h-[44px] -ml-2 inline-flex items-center justify-center rounded-xl text-[#0F172A] hover:bg-slate-100">
          <i data-lucide="menu" class="w-5 h-5" aria-hidden="true"></i>
        </button>
        <div class="min-w-0 flex-1">
          <div class="text-xs font-extrabold text-[#0F172A] truncate">${escapeHtml(currentNav.label)}</div>
          <div class="text-[10.5px] text-slate-500 truncate">${escapeHtml(roleLabel)}</div>
        </div>
        <button type="button" id="btn-mobile-quick-add" class="min-h-[44px] px-3 py-2 rounded-xl bg-[#991B1B] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
          <i data-lucide="plus" class="w-4 h-4" aria-hidden="true"></i> Tambah
        </button>
      </div>

      <!-- MOBILE SLIDE-OVER ADMIN DRAWER (<768px) -->
      <div id="admin-mobile-drawer" class="hidden md:hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex">
        <aside role="dialog" aria-modal="true" aria-label="Menu Dashboard Admin" class="w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 shadow-2xl">
          <div class="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-sm font-extrabold text-[#0F172A] truncate">${escapeHtml(state.session.label || 'Admin KDMP')}</div>
              <div class="text-[11px] font-semibold text-[#991B1B] truncate">${escapeHtml(roleLabel)}</div>
            </div>
            <button type="button" id="btn-close-admin-drawer" aria-label="Tutup menu admin" class="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100">
              <i data-lucide="x" class="w-5 h-5" aria-hidden="true"></i>
            </button>
          </div>
          <nav class="flex-1 overflow-y-auto p-3 space-y-1">${renderSidebarNavItems(true)}</nav>
          <div class="p-3 border-t border-slate-200 space-y-2">
            <a href="/" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0F172A] flex items-center gap-2 hover:bg-slate-50"><i data-lucide="globe" class="w-4 h-4 text-[#991B1B]" aria-hidden="true"></i> Lihat Website Publik</a>
            <button type="button" data-admin-logout="1" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#991B1B] flex items-center justify-center gap-2 hover:bg-red-50"><i data-lucide="log-out" class="w-4 h-4" aria-hidden="true"></i> Keluar</button>
          </div>
        </aside>
        <div id="admin-drawer-backdrop" class="flex-1"></div>
      </div>

      <!-- DESKTOP (256px collapsible) + TABLET/iPAD (72px expandable icon rail) WORKSPACE -->
      <div class="max-w-[1440px] mx-auto flex items-stretch min-h-[calc(100vh-4rem)]">
        <aside class="hidden md:flex flex-col shrink-0 bg-white border-r border-slate-200 transition-all duration-200 ${sidebarTabletW} ${sidebarDesktopW}">
          <div class="p-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-[#0F172A] truncate px-1 ${showTabletLabels ? 'md:inline' : 'md:hidden'} ${showDesktopLabels ? 'lg:inline' : 'lg:hidden'}">Admin KDMP</span>
            <button type="button" id="btn-toggle-tablet-rail" title="Perluas / ringkas menu tablet" aria-label="Perluas atau ringkas sidebar tablet" class="hidden md:inline-flex lg:hidden min-w-[44px] min-h-[44px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 mx-auto">
              <i data-lucide="${state.adminRailExpanded ? 'panel-left-close' : 'panel-left-open'}" class="w-4 h-4" aria-hidden="true"></i>
            </button>
            <button type="button" id="btn-toggle-desktop-sidebar" title="Ringkas / perluas sidebar" aria-label="Ringkas atau perluas sidebar desktop" class="hidden lg:inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100">
              <i data-lucide="${state.adminSidebarCollapsed ? 'panel-left-open' : 'panel-left-close'}" class="w-4 h-4" aria-hidden="true"></i>
            </button>
          </div>
          <nav aria-label="Navigasi Dashboard Admin" class="flex-1 overflow-y-auto p-2.5 space-y-1">
            ${renderSidebarNavItems(false)}
          </nav>
          <div class="p-2.5 border-t border-slate-200">
            <button type="button" data-admin-logout="1" title="Keluar" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:border-[#991B1B] text-xs font-bold text-[#991B1B] flex items-center justify-center gap-2 transition">
              <i data-lucide="log-out" class="w-4 h-4 shrink-0" aria-hidden="true"></i>
              <span class="${showTabletLabels ? 'md:inline' : 'md:hidden'} ${showDesktopLabels ? 'lg:inline' : 'lg:hidden'}">Keluar</span>
            </button>
          </div>
        </aside>

        <div class="flex-1 min-w-0 flex flex-col">
          <!-- DESKTOP / TABLET TOP ADMIN HEADER -->
          <header class="hidden md:flex items-center justify-between gap-4 px-6 py-3 bg-white border-b border-slate-200">
            <div class="flex items-center gap-4 flex-1 max-w-md">
              <div class="relative flex-1">
                <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true"></i>
                <input id="admin-quick-search" type="search" value="${escapeHtml(state.adminQuickSearch || '')}" placeholder="Cari produk, layanan, atau mitra..." aria-label="Pencarian cepat dashboard admin" class="w-full min-h-[44px] pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs focus:bg-white focus:border-[#991B1B] focus:outline-none" />
              </div>
            </div>
            <div class="flex items-center gap-4 shrink-0">
              <div class="inline-flex items-center gap-2 text-xs font-semibold text-[#475569]">
                <span class="w-2 h-2 rounded-full ${state.realtimeStatus === 'connected' ? 'bg-emerald-600' : 'bg-amber-500'}"></span>
                <span class="hidden xl:inline">Sheets Sync: ${state.realtimeStatus === 'connected' ? 'Realtime Aktif' : 'Siap'}</span>
              </div>
              <div class="h-6 w-px bg-slate-200"></div>
              <button type="button" data-admin-tab="profile" class="text-right hover:opacity-80 transition">
                <div class="text-xs font-extrabold text-[#0F172A]">${escapeHtml(state.session.label || 'Admin KDMP')}</div>
                <div class="text-[11px] font-semibold text-[#991B1B]">${escapeHtml(roleLabel)}</div>
              </button>
              <button type="button" id="btn-logout" data-admin-logout="1" class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-[#0F172A] hover:bg-slate-100 transition">Keluar</button>
            </div>
          </header>

          <!-- MAIN WORKSPACE PANEL -->
          <div class="p-4 sm:p-6 space-y-6 flex-1 min-w-0">
            <div class="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 min-w-0">
              ${panelHtml}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function bindAdminAndMemberEvents(renderApp, navigate) {
  initAnimatedCounters(document.getElementById('main-content') || document);

  document.getElementById('btn-login-to-anggota')?.addEventListener('click', () => {
    state.pendingRedirect = '/anggota';
    navigate('/login');
  });

  document.getElementById('btn-toggle-sb-pass')?.addEventListener('click', (e) => {
    const inp = document.getElementById('sb-pass');
    if (!inp) return;
    const isHidden = inp.type === 'password';
    inp.type = isHidden ? 'text' : 'password';
    e.currentTarget.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
    e.currentTarget.setAttribute('aria-label', isHidden ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  });

  document.getElementById('login-sb-config-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.supabaseConfig.url = document.getElementById('login-cfg-url').value.trim();
    state.supabaseConfig.anonKey = document.getElementById('login-cfg-key').value.trim();
    safeSave('kdmp_sb_url', state.supabaseConfig.url);
    safeSave('kdmp_sb_key', state.supabaseConfig.anonKey);
    showToast('Koneksi Supabase disimpan. Silakan masuk dengan akun admin.', 'success');
    renderApp(true);
  });

  document.getElementById('supabase-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('login-error-alert');
    const errText = document.getElementById('login-error-text');
    const submitBtn = document.getElementById('btn-sb-login-submit');
    const emailEl = document.getElementById('sb-email');
    const passEl = document.getElementById('sb-pass');
    const email = (emailEl?.value || '').trim();
    const pass = passEl?.value || '';
    if (!email || !pass) {
      if (errBox && errText) {
        errText.textContent = 'Email admin dan kata sandi wajib diisi.';
        errBox.classList.remove('hidden');
      }
      if (!email && emailEl) emailEl.focus();
      else if (passEl) passEl.focus();
      return;
    }
    if (errBox) errBox.classList.add('hidden');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Memverifikasi hak akses...'; }
    try {
      const authData = await supabaseApi.signIn(email, pass);
      if (authData.mfaRequired) {
        pendingMfaAuth = authData;
        renderApp(true);
        return;
      }
      resetAnimatedCounterMemory();
      state.session = {
        role: authData.profile.role,
        roleLabel: authData.roleLabel,
        unitSlug: 'pawidean',
        label: authData.profile.full_name || authData.user.email,
        email: authData.profile.email || authData.user.email,
        accessToken: authData.accessToken,
        mfaEnabled: Array.isArray(authData.user.factors) && authData.user.factors.some((f) => f.status === 'verified')
      };
      state.lastSessionVerifiedAt = Date.now();
      persistState();
      await supabaseApi.syncUnitFromSupabase('pawidean');
      showToast(`Selamat datang, ${state.session.label} (${state.session.roleLabel})`, 'success');
      const dest = state.pendingRedirect || '/admin';
      state.pendingRedirect = null;
      navigate(dest);
    } catch (err) {
      const msg = err && err.message ? err.message : 'Autentikasi gagal. Periksa email & kata sandi Anda.';
      if (errBox && errText) {
        errText.textContent = msg;
        errBox.classList.remove('hidden');
      }
      showToast(msg, 'error');
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Masuk Dashboard Admin'; }
    }
  });

  document.getElementById('btn-cancel-mfa')?.addEventListener('click', async () => {
    if (pendingMfaAuth && pendingMfaAuth.accessToken) {
      await supabaseApi.signOut(pendingMfaAuth.accessToken);
    }
    pendingMfaAuth = null;
    renderApp(true);
  });

  document.getElementById('supabase-mfa-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingMfaAuth) return;
    const code = (document.getElementById('sb-mfa-code')?.value || '').trim();
    const errBox = document.getElementById('login-error-alert');
    const errText = document.getElementById('login-error-text');
    try {
      const verified = await supabaseApi.verifyMfaChallenge(
        pendingMfaAuth.accessToken,
        pendingMfaAuth.factorId,
        pendingMfaAuth.challengeId,
        code
      );
      const profile = pendingMfaAuth.profile;
      resetAnimatedCounterMemory();
      state.session = {
        role: profile.role,
        roleLabel: profile.role === 'super_admin' ? 'Super Admin Kecamatan' : 'Admin Unit Desa Pawidean',
        unitSlug: 'pawidean',
        label: profile.full_name || pendingMfaAuth.user.email,
        email: profile.email || pendingMfaAuth.user.email,
        accessToken: verified.accessToken,
        mfaEnabled: true
      };
      pendingMfaAuth = null;
      state.lastSessionVerifiedAt = Date.now();
      persistState();
      await supabaseApi.syncUnitFromSupabase('pawidean');
      showToast('Verifikasi 2FA berhasil!', 'success');
      const dest = state.pendingRedirect || '/admin';
      state.pendingRedirect = null;
      navigate(dest);
    } catch (err) {
      if (errBox && errText) {
        errText.textContent = err.message || 'Kode 2FA tidak valid.';
        errBox.classList.remove('hidden');
      }
    }
  });

  document.querySelectorAll('[data-admin-logout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      stopAdminRealtime();
      resetAnimatedCounterMemory();
      await supabaseApi.signOut();
      showToast('Anda telah keluar dari Dashboard Admin.', 'info');
      navigate('/login');
    });
  });

  // Mobile Admin Slide-Over Drawer + Sidebar Collapse/Expand Controls
  const adminDrawer = document.getElementById('admin-mobile-drawer');
  const closeAdminDrawer = () => adminDrawer && adminDrawer.classList.add('hidden');
  document.getElementById('btn-open-admin-drawer')?.addEventListener('click', () => adminDrawer && adminDrawer.classList.remove('hidden'));
  document.getElementById('btn-close-admin-drawer')?.addEventListener('click', closeAdminDrawer);
  document.getElementById('admin-drawer-backdrop')?.addEventListener('click', closeAdminDrawer);
  document.getElementById('btn-toggle-desktop-sidebar')?.addEventListener('click', () => {
    state.adminSidebarCollapsed = !state.adminSidebarCollapsed;
    renderApp(true);
  });
  document.getElementById('btn-toggle-tablet-rail')?.addEventListener('click', () => {
    state.adminRailExpanded = !state.adminRailExpanded;
    renderApp(true);
  });

  document.getElementById('admin-quick-search')?.addEventListener('input', (e) => {
    state.adminQuickSearch = e.target.value;
    if (state.adminTab === 'overview') state.adminTab = 'catalog';
    renderApp(true);
    const ref = document.getElementById('admin-quick-search');
    if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
  });

  // Quick Add Buttons (Mobile Slim Bar + Overview Cards)
  const activeUnit = getUnit((state.session && state.session.unitSlug) || 'pawidean');
  document.getElementById('btn-mobile-quick-add')?.addEventListener('click', () => {
    if (state.adminTab === 'anggota') openAnggotaModal(activeUnit.slug, null, renderApp);
    else if (state.adminTab === 'services') openServiceModal(activeUnit, null, renderApp);
    else if (state.adminTab === 'partnerships') openPartnershipModal(activeUnit, null, renderApp);
    else if (state.adminTab === 'dokumen') openDocModal(activeUnit.slug, state.adminDocTab || 'akta_pendirian', -1, renderApp);
    else if (state.adminTab === 'bank') openBankModal(activeUnit.slug, -1, renderApp);
    else openProductModal(activeUnit, null, renderApp);
  });
  document.getElementById('btn-quick-add-member')?.addEventListener('click', () => openAnggotaModal(activeUnit.slug, null, renderApp));
  document.getElementById('btn-quick-add-product')?.addEventListener('click', () => openProductModal(activeUnit, null, renderApp));
  document.getElementById('btn-quick-add-service')?.addEventListener('click', () => { state.adminTab = 'services'; renderApp(true); });
  document.getElementById('btn-quick-add-partner')?.addEventListener('click', () => openPartnershipModal(activeUnit, null, renderApp));

  // Change Password (Supabase Auth PUT /auth/v1/user)
  document.getElementById('admin-change-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p1 = document.getElementById('new-admin-pass')?.value || '';
    const p2 = document.getElementById('confirm-admin-pass')?.value || '';
    const btn = document.getElementById('btn-save-password');
    if (p1.length < 8) { showToast('Kata sandi baru minimal 8 karakter.', 'error'); return; }
    if (p1 !== p2) { showToast('Konfirmasi kata sandi tidak cocok.', 'error'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan kata sandi...'; }
    try {
      await supabaseApi.updatePassword(p1);
      e.target.reset();
      showToast('Kata sandi admin berhasil diperbarui di Supabase Auth!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui kata sandi.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan Kata Sandi Baru'; }
    }
  });

  // Enroll TOTP MFA / 2FA
  document.getElementById('btn-enroll-mfa')?.addEventListener('click', async () => {
    const box = document.getElementById('mfa-enroll-box');
    if (!box) return;
    try {
      const data = await supabaseApi.enrollTotpMfa();
      const qrSvg = data.totp && data.totp.qr_code ? data.totp.qr_code : '';
      const secret = data.totp && data.totp.secret ? data.totp.secret : '';
      box.classList.remove('hidden');
      box.innerHTML = `
        <p class="text-[#475569]">Pindai QR Code ini di Google Authenticator / Authy atau masukkan kunci rahasia:</p>
        ${qrSvg ? `<div class="w-40 h-40 mx-auto bg-white p-2 rounded-xl border border-slate-200"><img src="${qrSvg}" alt="QR Code MFA 2FA" class="w-full h-full object-contain" /></div>` : ''}
        ${secret ? `<div class="p-2 rounded-lg bg-[#F8FAFC] border border-slate-200 font-mono text-[11px] text-center break-all">${escapeHtml(secret)}</div>` : ''}
        <form id="mfa-verify-enroll-form" class="flex gap-2">
          <input id="mfa-enroll-code" required maxlength="6" inputmode="numeric" placeholder="Kode 6 digit" class="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 font-mono text-center" />
          <button type="submit" class="min-h-[44px] px-4 py-2 rounded-xl bg-[#991B1B] text-white font-bold">Aktifkan</button>
        </form>
      `;
      document.getElementById('mfa-verify-enroll-form')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const code = document.getElementById('mfa-enroll-code').value.trim();
        try {
          const base = state.supabaseConfig.url.replace(/\/+$/, '');
          const chalRes = await fetch(`${base}/auth/v1/factors/${encodeURIComponent(data.id)}/challenge`, {
            method: 'POST', headers: supabaseApi.headers()
          });
          const chal = await chalRes.json();
          await supabaseApi.verifyMfaChallenge(state.session.accessToken, data.id, chal.id, code);
          state.session.mfaEnabled = true;
          persistState();
          showToast('MFA / 2FA berhasil diaktifkan!', 'success');
          renderApp(true);
        } catch (err) {
          showToast(err.message || 'Kode 2FA tidak valid.', 'error');
        }
      });
    } catch (err) {
      showToast(err.message || 'Gagal menyiapkan MFA 2FA.', 'error');
    }
  });

  // Aktifkan Supabase Realtime di Dashboard Admin jika terhubung
  if (state.session && state.route.startsWith('/admin') && supabaseApi.isConfigured()) {
    ensureAdminRealtime(renderApp);
  }

  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adminTab = btn.dataset.adminTab;
      closeAdminDrawer();
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-admin-doctab]').forEach((btn) => {
    btn.addEventListener('click', () => { state.adminDocTab = btn.dataset.adminDoctab; renderApp(true); });
  });
  document.querySelectorAll('[data-add-doc]').forEach((btn) => {
    btn.addEventListener('click', () => openDocModal('pawidean', btn.dataset.addDoc, -1, renderApp));
  });
  document.querySelectorAll('[data-edit-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [docType, idxStr] = btn.dataset.editDoc.split(':');
      openDocModal('pawidean', docType, parseInt(idxStr, 10), renderApp);
    });
  });
  document.querySelectorAll('[data-add-bank]').forEach((btn) => {
    btn.addEventListener('click', () => openBankModal(btn.dataset.addBank, -1, renderApp));
  });
  document.querySelectorAll('[data-edit-bank]').forEach((btn) => {
    btn.addEventListener('click', () => openBankModal('pawidean', parseInt(btn.dataset.editBank, 10), renderApp));
  });
  document.querySelectorAll('[data-del-bank]').forEach((btn) => {
    btn.addEventListener('click', () => confirmDeleteBank('pawidean', parseInt(btn.dataset.delBank, 10), renderApp));
  });
  document.querySelectorAll('[data-copy-bank-num]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copyBankNum, `No. Rekening ${btn.dataset.copyBankName} disalin!`));
  });

  // Member workspace bindings
  document.getElementById('btn-add-member')?.addEventListener('click', () => openAnggotaModal(activeUnit.slug, null, renderApp));
  document.getElementById('btn-customize-members')?.addEventListener('click', () => openCustomizeAnggotaModal(activeUnit.slug, renderApp));
  document.getElementById('btn-export-members-csv')?.addEventListener('click', () => exportAnggotaCsv(activeUnit.slug));
  document.getElementById('btn-toggle-mask-hp')?.addEventListener('click', () => {
    activeUnit.memberSettings.maskHp = !activeUnit.memberSettings.maskHp;
    showToast(activeUnit.memberSettings.maskHp ? 'Privasi No. HP aktif' : 'Privasi No. HP nonaktif', 'info');
    renderApp(true);
  });
  document.querySelectorAll('[data-mem-view]').forEach((btn) => {
    btn.addEventListener('click', () => { activeUnit.memberSettings.viewMode = btn.dataset.memView; renderApp(true); });
  });
  document.getElementById('mem-search')?.addEventListener('input', (e) => {
    state.memberFilter.query = e.target.value;
    renderApp(true);
    const ref = document.getElementById('mem-search');
    if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
  });
  document.getElementById('mem-gender')?.addEventListener('change', (e) => { state.memberFilter.gender = e.target.value; renderApp(true); });
  document.getElementById('mem-status')?.addEventListener('change', (e) => { state.memberFilter.status = e.target.value; renderApp(true); });
  document.getElementById('mem-sort')?.addEventListener('change', (e) => { state.memberFilter.sort = e.target.value; renderApp(true); });

  document.querySelectorAll('[data-edit-member]').forEach((btn) => {
    btn.addEventListener('click', () => openAnggotaModal(activeUnit.slug, btn.dataset.editMember, renderApp));
  });
  document.querySelectorAll('[data-del-member]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delMember;
      const mem = (activeUnit.members || []).find((m) => String(m.id) === String(id));
      if (!mem) return;
      openConfirmDeleteModal('Hapus Data Anggota?', `Hapus "${mem.nama}" dari tabel members?`, async () => {
        activeUnit.members = activeUnit.members.filter((m) => String(m.id) !== String(id));
        await supabaseApi.deleteMember(mem.id).catch(() => {});
        showToast(`Anggota "${mem.nama}" dihapus.`, 'info');
        renderApp(true);
      });
    });
  });
  document.querySelectorAll('[data-copy-member-hp]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copyMemberHp, 'No. HP anggota disalin!'));
  });

  document.getElementById('admin-legal-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const unit = getUnit(e.currentTarget.dataset.unitSlug || 'pawidean');
    unit.nikKoperasi = document.getElementById('leg-nik').value.trim();
    unit.legalNib = document.getElementById('leg-nib').value.trim();
    unit.legalNpwp = document.getElementById('leg-npwp').value.trim();
    unit.legalSkAhu = document.getElementById('leg-sk').value.trim();
    unit.deedNumber = document.getElementById('leg-akta').value.trim();
    unit.addressDetail.kodePos = document.getElementById('leg-postal').value.trim() || '45273';
    if (unit.documents.sk_ahu?.[0]) unit.documents.sk_ahu[0].number = unit.legalSkAhu;
    if (unit.documents.nib?.[0]) unit.documents.nib[0].number = unit.legalNib;
    if (unit.documents.npwp?.[0]) unit.documents.npwp[0].number = unit.legalNpwp;
    await supabaseApi.saveUnitMeta(unit).catch(() => {});
    showToast(`Informasi & legalitas ${unit.name} diperbarui!`, 'success');
    renderApp(true);
  });

  // CMS Katalog Produk (CRUD + sort_order + is_active + push Sheets)
  document.getElementById('btn-cms-add-product')?.addEventListener('click', () => openProductModal(activeUnit, null, renderApp));
  document.querySelectorAll('[data-edit-prod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.catalog.find((c) => String(c.id) === String(btn.dataset.editProd));
      if (found) openProductModal(activeUnit, found, renderApp);
    });
  });
  document.querySelectorAll('[data-toggle-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const found = state.catalog.find((c) => String(c.id) === String(btn.dataset.toggleProd));
      if (!found) return;
      found.isActive = found.isActive === false;
      persistState();
      await supabaseApi.saveProduct(activeUnit, found, false).catch(() => {});
      showToast(`${found.name}: ${found.isActive ? 'Ditampilkan' : 'Disembunyikan'}`, 'info');
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-move-prod]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [id, dirStr] = btn.dataset.moveProd.split(':');
      const dir = parseInt(dirStr, 10);
      const list = state.catalog.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      const idx = list.findIndex((c) => String(c.id) === String(id));
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
      [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
      list.forEach((item, i) => { item.sortOrder = i + 1; });
      state.catalog = list;
      persistState();
      await Promise.all([
        supabaseApi.saveProduct(activeUnit, list[idx], false).catch(() => {}),
        supabaseApi.saveProduct(activeUnit, list[targetIdx], false).catch(() => {})
      ]);
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-del-sku]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.catalog.find((c) => String(c.id) === String(btn.dataset.delSku));
      if (!found) return;
      openConfirmDeleteModal('Hapus Produk?', `Hapus "${found.name}" dari katalog & sinkronkan ke Sheets?`, async () => {
        state.catalog = state.catalog.filter((c) => String(c.id) !== String(found.id));
        persistState();
        await supabaseApi.deleteProduct(found).catch(() => {});
        showToast('Produk dihapus & disinkronkan.', 'info');
        renderApp(true);
      });
    });
  });

  // CMS Layanan KDMP (CRUD + sort_order + is_active + push Sheets)
  document.getElementById('btn-cms-add-service')?.addEventListener('click', () => openServiceModal(activeUnit, null, renderApp));
  document.querySelectorAll('[data-edit-svc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.services.find((s) => String(s.id) === String(btn.dataset.editSvc));
      if (found) openServiceModal(activeUnit, found, renderApp);
    });
  });
  document.querySelectorAll('[data-toggle-svc]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const found = state.services.find((s) => String(s.id) === String(btn.dataset.toggleSvc));
      if (!found) return;
      found.isActive = found.isActive === false;
      persistState();
      await supabaseApi.saveService(activeUnit, found, false).catch(() => {});
      showToast(`${found.title}: ${found.isActive ? 'Ditampilkan' : 'Disembunyikan'}`, 'info');
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-move-svc]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [id, dirStr] = btn.dataset.moveSvc.split(':');
      const dir = parseInt(dirStr, 10);
      const list = state.services.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      const idx = list.findIndex((s) => String(s.id) === String(id));
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
      [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
      list.forEach((item, i) => { item.sortOrder = i + 1; });
      state.services = list;
      persistState();
      await Promise.all([
        supabaseApi.saveService(activeUnit, list[idx], false).catch(() => {}),
        supabaseApi.saveService(activeUnit, list[targetIdx], false).catch(() => {})
      ]);
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-del-svc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.services.find((s) => String(s.id) === String(btn.dataset.delSvc));
      if (!found) return;
      openConfirmDeleteModal('Hapus Layanan?', `Hapus layanan "${found.title}"?`, async () => {
        state.services = state.services.filter((s) => String(s.id) !== String(found.id));
        persistState();
        await supabaseApi.deleteService(found).catch(() => {});
        showToast('Layanan dihapus & disinkronkan.', 'info');
        renderApp(true);
      });
    });
  });

  // CMS Daftar Kemitraan (CRUD + sort_order + is_active + push Sheets)
  document.getElementById('btn-cms-add-partner')?.addEventListener('click', () => openPartnershipModal(activeUnit, null, renderApp));
  document.querySelectorAll('[data-edit-prt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.partnerships.find((p) => String(p.id) === String(btn.dataset.editPrt));
      if (found) openPartnershipModal(activeUnit, found, renderApp);
    });
  });
  document.querySelectorAll('[data-toggle-prt]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const found = state.partnerships.find((p) => String(p.id) === String(btn.dataset.togglePrt));
      if (!found) return;
      found.isActive = found.isActive === false;
      persistState();
      await supabaseApi.savePartnership(activeUnit, found, false).catch(() => {});
      showToast(`${found.name}: ${found.isActive ? 'Ditampilkan' : 'Disembunyikan'}`, 'info');
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-move-prt]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [id, dirStr] = btn.dataset.movePrt.split(':');
      const dir = parseInt(dirStr, 10);
      const list = state.partnerships.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      const idx = list.findIndex((p) => String(p.id) === String(id));
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
      [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
      list.forEach((item, i) => { item.sortOrder = i + 1; });
      state.partnerships = list;
      persistState();
      await Promise.all([
        supabaseApi.savePartnership(activeUnit, list[idx], false).catch(() => {}),
        supabaseApi.savePartnership(activeUnit, list[targetIdx], false).catch(() => {})
      ]);
      renderApp(true);
    });
  });
  document.querySelectorAll('[data-del-prt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = state.partnerships.find((p) => String(p.id) === String(btn.dataset.delPrt));
      if (!found) return;
      openConfirmDeleteModal('Hapus Kemitraan?', `Hapus mitra "${found.name}" dari daftar kemitraan?`, async () => {
        state.partnerships = state.partnerships.filter((p) => String(p.id) !== String(found.id));
        persistState();
        await supabaseApi.deletePartnership(found).catch(() => {});
        showToast('Mitra dihapus & disinkronkan.', 'info');
        renderApp(true);
      });
    });
  });

  document.getElementById('btn-push-all-sheets')?.addEventListener('click', async () => {
    showToast('Mengirim sinkronisasi Katalog, Layanan & Kemitraan ke Google Sheets...', 'info');
    state.catalog.forEach((c) => supabaseApi.pushToGoogleSheetsAsync('catalog_items', 'upsert', {
      id: c.id, sku: c.sku, name: c.name, category: c.dbCategory || CATEGORY_TO_DB[c.category] || 'buah',
      price: c.price, unit_label: c.unitLabel, stock_qty: c.stock, image_url: c.image,
      sort_order: c.sortOrder || 0, is_active: c.isActive !== false
    }));
    state.services.forEach((s) => supabaseApi.pushToGoogleSheetsAsync('services', 'upsert', {
      id: s.id, slug: s.slug, title: s.title, icon: s.icon, badge: s.badge, description: s.short,
      requirements: s.requirements, service_hours: s.hours, contact_wa: s.contactWa,
      sort_order: s.sortOrder || 0, is_active: s.isActive !== false
    }));
    state.partnerships.forEach((p) => supabaseApi.pushToGoogleSheetsAsync('partnerships', 'upsert', {
      id: p.id, name: p.name, category: p.category, logo_url: p.logoUrl, description: p.description,
      website_url: p.websiteUrl, sort_order: p.sortOrder || 0, is_active: p.isActive !== false
    }));
    setTimeout(() => renderApp(true), 600);
  });

  document.querySelectorAll('[data-order-status]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const ord = state.orders.find((o) => o.orderCode === sel.dataset.orderStatus);
      if (ord) {
        ord.status = sel.value;
        persistState();
        supabaseApi.pushToGoogleSheetsAsync('orders', 'update', {
          id: ord.id || ord.orderCode, order_code: ord.orderCode, customer_name: ord.customerName,
          total_amount: ord.total, order_status: ord.status
        });
        showToast(`Status ${ord.orderCode} diperbarui`, 'success');
      }
    });
  });
  document.getElementById('admin-add-qr')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('qr-new-code').value.trim().toUpperCase();
    state.qrBatches.unshift({
      code, unitSlug: 'pawidean', commodity: 'Komoditas KDMP Desa Pawidean',
      productName: document.getElementById('qr-new-name').value.trim(),
      date: new Date().toISOString().slice(0, 10), grade: 'Terverifikasi Pengurus KDMP Pawidean',
      ig: 'KDMP Desa Pawidean • Kec. Jatibarang', steps: ['Tercatat di sistem Traceability Supabase KDMP']
    });
    persistState();
    showToast(`Batch QR ${code} diterbitkan!`, 'success');
    renderApp(true);
  });

  document.getElementById('admin-supabase-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.supabaseConfig.url = document.getElementById('sb-cfg-url').value.trim();
    state.supabaseConfig.anonKey = document.getElementById('sb-cfg-key').value.trim();
    safeSave('kdmp_sb_url', state.supabaseConfig.url);
    safeSave('kdmp_sb_key', state.supabaseConfig.anonKey);
    stopAdminRealtime();
    const ok = await supabaseApi.syncUnitFromSupabase('pawidean');
    if (ok) ensureAdminRealtime(renderApp);
    showToast(ok ? 'Terhubung & Supabase Realtime aktif!' : 'Konfigurasi disimpan, koneksi Supabase belum merespons.', ok ? 'success' : 'error');
    renderApp(true);
  });
}
