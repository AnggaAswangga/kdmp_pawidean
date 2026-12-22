// ============================================================================
// LAZY CHUNK: Cart Drawer + Kalkulator Ongkir + Modals (Dokumen, Testimoni,
// Klasifikasi, Lightbox, Legal, Confirm Delete)
// Loaded on-demand via dynamic import() to keep initial PageSpeed bundle minimal.
// ============================================================================
import {
  state, persistState, escapeHtml, formatRp, getUnit, getCartUnitSlug,
  showToast, openModal, closeModal, updateCartBadge, renderQrisSvg,
  TESTIMONIALS, supabaseApi
} from './store-supabase.js';

const SHIPPING_ZONES = [
  { id: 'indramayu', label: 'Kab. Indramayu / Kec. Jatibarang (Kurir Lokal)', rate: 10000 },
  { id: 'ciayumajakuning', label: 'Cirebon / Majalengka / Kuningan', rate: 22000 },
  { id: 'jabar_jabodetabek', label: 'Bandung / Jabodetabek', rate: 35000 },
  { id: 'luar_jabar', label: 'Jawa Tengah / Jawa Timur / Luar Jabar', rate: 55000 }
];
const WOOD_CRATE_FEE = 25000;

export function openConfirmDeleteModal(title, message, onConfirm) {
  openModal(title, `
    <div class="space-y-4">
      <div class="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 text-kdmp-ink text-xs sm:text-sm leading-relaxed flex items-start gap-4">
        <i data-lucide="alert-triangle" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
        <span>${escapeHtml(message)}</span>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" id="btn-confirm-cancel" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-kdmp-ink hover:bg-slate-100">Batal</button>
        <button type="button" id="btn-confirm-ok" class="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold">Ya, Hapus</button>
      </div>
    </div>
  `);
  document.getElementById('btn-confirm-cancel').addEventListener('click', closeModal);
  document.getElementById('btn-confirm-ok').addEventListener('click', async () => {
    closeModal();
    await onConfirm();
  });
}

export function openSkModal(unitSlug, customTitle, customUrl, customNumber, customDate, customNote) {
  const unit = getUnit(unitSlug || 'pawidean');
  const pdfUrl = customUrl || unit.legalSkPdfUrl || '/dokumen/sk-ahu-kdmp-pawidean.pdf';
  const pdfFile = customUrl ? customUrl.split('/').pop() : (unit.legalSkPdfFilename || 'sk-ahu-kdmp-pawidean.pdf');
  const title = customTitle ? `${customTitle} — ${unit.name}` : `Salinan Resmi SK Kemenkum RI — ${unit.name}`;
  const skDisplay = customNumber || `${unit.legalSkAhu}${unit.legalSkDate ? ` (${unit.legalSkDate})` : ''}`;

  openModal(title, `
    <div class="space-y-4">
      <div class="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div><span class="text-slate-500 block">Nomor Dokumen / SK</span><strong class="text-kdmp-ink font-mono">${escapeHtml(skDisplay)}</strong></div>
        <div><span class="text-slate-500 block">Akta Pendirian</span><strong class="text-kdmp-ink">${escapeHtml(unit.legalAkta)}</strong></div>
        <div><span class="text-slate-500 block">Notaris / Keterangan</span><strong class="text-kdmp-ink">${escapeHtml(customNote || unit.legalNotary)}</strong></div>
        <div><span class="text-slate-500 block">NIK / NIB / NPWP</span><strong class="text-kdmp-ink font-mono">${escapeHtml(unit.nikKoperasi)} / ${escapeHtml(unit.legalNib)} / ${escapeHtml(unit.legalNpwp || '-')}</strong></div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-slate-100 overflow-hidden">
        <iframe src="${pdfUrl}#view=FitH" title="Pratinjau ${escapeHtml(pdfFile)}" loading="lazy" class="w-full h-[58vh] min-h-[360px] bg-white"></iframe>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p class="text-[11px] text-kdmp-muted">Dokumen PDF dimuat <em>on-demand</em> saat tombol diklik agar halaman utama tetap ringan.</p>
        <div class="flex flex-wrap gap-2">
          <a href="${pdfUrl}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-kdmp-ink hover:bg-slate-100 inline-flex items-center gap-2">
            <i data-lucide="external-link" class="w-3.5 h-3.5" aria-hidden="true"></i> Buka di Tab Baru
          </a>
          <a href="${pdfUrl}" download="${escapeHtml(pdfFile)}" class="px-4 py-2 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white text-xs font-bold inline-flex items-center gap-2">
            <i data-lucide="download" class="w-3.5 h-3.5" aria-hidden="true"></i> Unduh PDF
          </a>
        </div>
      </div>
    </div>
  `, { wide: true });
}

export function openKlasifikasiModal(unitSlug) {
  const unit = getUnit(unitSlug || 'pawidean');
  openModal('Klasifikasi & Legalitas KDMP Pawidean', `
    <div class="space-y-4">
      <div class="w-full py-2 px-4 rounded-xl bg-gradient-to-r from-[#92400E] via-[#D97706] to-[#92400E] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm">
        <i data-lucide="check-circle-2" class="w-4 h-4" aria-hidden="true"></i>
        Status: Berbadan Hukum (SK Kemenkum RI)
      </div>
      <ul class="text-xs sm:text-sm text-kdmp-muted space-y-2 pt-1">
        <li><strong class="text-kdmp-ink">Dasar Program:</strong> Inpres No. 9 Tahun 2025</li>
        <li><strong class="text-kdmp-ink">NIK Koperasi:</strong> <span class="font-mono font-bold text-kdmp-ink">${escapeHtml(unit.nikKoperasi)}</span></li>
        <li><strong class="text-kdmp-ink">NIB:</strong> <span class="font-mono font-bold text-kdmp-ink">${escapeHtml(unit.legalNib)}</span></li>
        <li><strong class="text-kdmp-ink">NPWP:</strong> <span class="font-mono font-bold text-kdmp-ink">${escapeHtml(unit.legalNpwp || '-')}</span></li>
        <li><strong class="text-kdmp-ink">Nomor SK AHU:</strong> <span class="font-mono font-bold text-kdmp-primary">${escapeHtml(unit.legalSkAhu)}</span></li>
        <li><strong class="text-kdmp-ink">Akta &amp; Notaris:</strong> ${escapeHtml(unit.legalAkta)} — ${escapeHtml(unit.legalNotary)}</li>
      </ul>
    </div>
  `);
}

export function openTestimonialsModal() {
  openModal('Testimoni Anggota & Mitra KDMP', `
    <div class="space-y-4">
      ${TESTIMONIALS.map((item) => `
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div role="img" aria-label="Penilaian ${item.rating} dari 5 bintang" class="text-amber-500 text-sm font-bold mb-1">★★★★★</div>
          <p class="text-sm text-kdmp-ink italic mb-2">"${escapeHtml(item.quote)}"</p>
          <div class="text-xs font-bold text-kdmp-muted">${escapeHtml(item.role)}</div>
        </div>
      `).join('')}
    </div>
  `);
}

export function openArticleModal(art) {
  if (!art) return;
  openModal(art.title, `
    <div class="space-y-4">
      <img src="${art.image}" alt="${escapeHtml(art.title)}" width="800" height="600" loading="lazy" decoding="async" class="w-full aspect-[4/3] object-cover rounded-xl" />
      <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><span class="w-1.5 h-1.5 rounded-full bg-[#991B1B]"></span><span>${escapeHtml(art.category)}</span><span class="text-slate-300">·</span><span>${escapeHtml(art.date)}</span></div>
      <p class="text-sm text-kdmp-ink leading-relaxed">${escapeHtml(art.body)}</p>
    </div>
  `);
}

export function openLightboxModal(item) {
  if (!item) return;
  openModal(item.title, `
    <div class="space-y-4">
      <img src="${item.img}" alt="${escapeHtml(item.title)}" width="800" height="600" loading="lazy" decoding="async" class="w-full aspect-[4/3] object-cover rounded-xl" />
      <div class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><span class="w-1.5 h-1.5 rounded-full bg-[#991B1B]"></span><span>${escapeHtml(item.cat)}</span><span class="text-slate-300">·</span><span>${escapeHtml(item.date)}</span></div>
      <p class="text-sm text-kdmp-muted">${escapeHtml(item.caption)}</p>
    </div>
  `);
}

export function openStrukturZoomModal(src) {
  openModal('Struktur Pengawas & Pengurus KDMP Desa Pawidean', `
    <div class="space-y-4">
      <img src="${src}" alt="Struktur Pengawas dan Pengurus Koperasi Desa Merah Putih Pawidean" width="883" height="900" decoding="async" class="w-full h-auto rounded-xl border border-slate-200 bg-white" />
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-kdmp-muted">
        <span>Bagan resmi Struktur Pengawas &amp; Pengurus Koperasi Desa Merah Putih Pawidean.</span>
        <a href="${src}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-lg bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold inline-flex items-center gap-2">
          <i data-lucide="external-link" class="w-3.5 h-3.5" aria-hidden="true"></i> Buka Gambar Penuh
        </a>
      </div>
    </div>
  `, { wide: true });
}

// ============================================================================
// CART DRAWER + KALKULATOR ONGKIR (ON-DEMAND)
// ============================================================================
export function addToCart(itemId) {
  const product = state.catalog.find((p) => p.id === itemId);
  if (!product) return;

  const currentUnitSlug = getCartUnitSlug();
  if (currentUnitSlug && currentUnitSlug !== product.unitSlug) {
    const curUnit = getUnit(currentUnitSlug);
    const newUnit = getUnit(product.unitSlug);
    openModal('Aturan 1 Transaksi = 1 Unit KDMP', `
      <div class="space-y-4">
        <div class="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 text-kdmp-ink text-xs sm:text-sm leading-relaxed flex items-start gap-4">
          <i data-lucide="info" class="w-5 h-5 text-[#991B1B] stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
          <span>Keranjang Anda saat ini berisi produk dari <strong>${escapeHtml(curUnit.name)}</strong>. Satu transaksi hanya boleh memuat produk dari <strong>1 unit desa</strong>.</span>
        </div>
        <div class="flex flex-col sm:flex-row gap-2 justify-end pt-2">
          <button type="button" id="btn-keep-cart" class="px-4 py-2 rounded-xl border border-slate-300 font-semibold text-sm text-kdmp-ink hover:bg-slate-100">Tetap</button>
          <button type="button" id="btn-switch-unit" class="px-4 py-2 rounded-xl bg-kdmp-primary text-white font-bold text-sm hover:bg-kdmp-secondary">Ganti ke ${escapeHtml(newUnit.name)}</button>
        </div>
      </div>
    `);
    document.getElementById('btn-keep-cart').addEventListener('click', closeModal);
    document.getElementById('btn-switch-unit').addEventListener('click', () => {
      state.cart = [{ id: product.id, qty: 1 }];
      persistState();
      updateCartBadge();
      closeModal();
      showToast(`Keranjang diganti ke ${newUnit.name}`, 'success');
    });
    return;
  }

  const existing = state.cart.find((c) => c.id === itemId);
  if (existing) existing.qty += 1;
  else state.cart.push({ id: itemId, qty: 1 });
  persistState();
  updateCartBadge();
  showToast(`"${product.name}" ditambahkan ke keranjang`, 'success');
}

function updateCartQty(itemId, delta, navigateFn) {
  const idx = state.cart.findIndex((c) => c.id === itemId);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  persistState();
  updateCartBadge();
  renderCartDrawer(navigateFn);
}

export function renderCartDrawer(navigateFn) {
  const body = document.getElementById('cart-body');
  const footer = document.getElementById('cart-footer');
  const unitIndicator = document.getElementById('cart-unit-indicator');

  if (state.cart.length === 0) {
    unitIndicator.textContent = 'Transaksi Resmi KDMP Desa Pawidean';
    body.innerHTML = `
      <div class="text-center py-12 px-4 space-y-4">
        <i data-lucide="shopping-cart" class="w-10 h-10 text-slate-400 stroke-[1.5] mx-auto" aria-hidden="true"></i>
        <div class="space-y-2">
          <p class="font-bold text-kdmp-ink">Keranjang masih kosong</p>
          <p class="text-xs text-kdmp-muted">Pilih produk usaha tani, hasil panen, UMKM lokal Desa Pawidean, sembako murah, atau saprotan dari katalog.</p>
        </div>
        <button type="button" id="btn-cart-browse" class="px-4 py-2 rounded-xl bg-kdmp-primary text-white text-xs font-bold hover:bg-kdmp-secondary">Lihat Katalog</button>
      </div>
    `;
    footer.innerHTML = '';
    document.getElementById('btn-cart-browse').addEventListener('click', () => {
      document.getElementById('cart-drawer').classList.add('hidden');
      if (navigateFn) navigateFn('/katalog');
    });
    if (window.lucide) lucide.createIcons();
    return;
  }

  const unit = getUnit(getCartUnitSlug());
  unitIndicator.textContent = `Unit Transaksi Aktif: ${unit.name}`;

  let subtotal = 0;
  const rowsHtml = state.cart.map((entry) => {
    const prod = state.catalog.find((p) => p.id === entry.id);
    if (!prod) return '';
    const lineTotal = prod.price * entry.qty;
    subtotal += lineTotal;
    return `
      <div class="flex gap-4 p-4 rounded-xl border border-slate-200 bg-white">
        <img src="${prod.image}" alt="${escapeHtml(prod.name)}" width="64" height="48" loading="lazy" decoding="async" class="w-16 h-12 object-cover rounded-lg shrink-0" />
        <div class="flex-1 min-w-0">
          <div class="text-xs font-bold text-kdmp-ink leading-snug line-clamp-2">${escapeHtml(prod.name)}</div>
          <div class="text-xs font-semibold text-kdmp-primary mt-0.5">${formatRp(prod.price)} / ${escapeHtml(prod.unitLabel)}</div>
          <div class="flex items-center justify-between mt-2">
            <div class="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
              <button type="button" data-cart-dec="${prod.id}" class="px-2 py-0.5 text-xs font-bold hover:bg-slate-100" aria-label="Kurangi jumlah">-</button>
              <span class="px-2 py-0.5 text-xs font-bold bg-slate-50">${entry.qty}</span>
              <button type="button" data-cart-inc="${prod.id}" class="px-2 py-0.5 text-xs font-bold hover:bg-slate-100" aria-label="Tambah jumlah">+</button>
            </div>
            <span class="text-xs font-extrabold text-kdmp-ink">${formatRp(lineTotal)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const zone = SHIPPING_ZONES.find((z) => z.id === state.shippingZone) || SHIPPING_ZONES[0];
  const shippingFee = zone.rate;
  const packingFee = state.needsWoodCrate ? WOOD_CRATE_FEE : 0;
  const grandTotal = subtotal + shippingFee + packingFee;

  body.innerHTML = `
    <div class="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 text-xs text-kdmp-ink font-medium flex items-center gap-2">
      <i data-lucide="store" class="w-4 h-4 text-[#991B1B] stroke-[1.75] shrink-0" aria-hidden="true"></i>
      <span><strong>${escapeHtml(unit.name)}</strong> <span class="text-slate-300">·</span> Bank Mandiri 1340031434763</span>
    </div>
    ${rowsHtml}
    <!-- Kalkulator Ongkir On-Demand -->
    <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
      <div class="font-extrabold text-kdmp-ink flex items-center gap-2">
        <i data-lucide="truck" class="w-4 h-4 text-kdmp-primary" aria-hidden="true"></i>
        Kalkulator Estimasi Ongkir
      </div>
      <label for="cart-ship-zone" class="sr-only">Tujuan Pengiriman</label>
      <select id="cart-ship-zone" class="w-full px-2 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold">
        ${SHIPPING_ZONES.map((z) => `<option value="${z.id}" ${z.id === zone.id ? 'selected' : ''}>${escapeHtml(z.label)} (${formatRp(z.rate)})</option>`).join('')}
      </select>
      <label class="flex items-center gap-2 cursor-pointer">
        <input id="cart-wood-crate" type="checkbox" ${state.needsWoodCrate ? 'checked' : ''} class="rounded text-kdmp-primary" />
        <span class="text-kdmp-muted">Tambah Peti Kayu Mangga / Bibit (+${formatRp(WOOD_CRATE_FEE)})</span>
      </label>
    </div>
    ${renderQrisSvg(unit.name, unit.qrisLabel)}
    <div class="space-y-2 pt-1">
      <label class="block text-xs font-bold text-kdmp-ink" for="checkout-name">Nama Pemesan</label>
      <input id="checkout-name" type="text" placeholder="Nama lengkap pemesan" class="w-full px-4 py-2 text-xs rounded-lg border border-slate-300" />
      <label class="block text-xs font-bold text-kdmp-ink" for="checkout-wa">Nomor WhatsApp Aktif</label>
      <input id="checkout-wa" type="tel" placeholder="Contoh: 0812xxxxxxxx" class="w-full px-4 py-2 text-xs rounded-lg border border-slate-300" />
    </div>
  `;

  footer.innerHTML = `
    <div class="space-y-1 text-xs">
      <div class="flex justify-between text-kdmp-muted"><span>Subtotal Produk</span><span>${formatRp(subtotal)}</span></div>
      <div class="flex justify-between text-kdmp-muted"><span>Estimasi Ongkir + Packing</span><span>${formatRp(shippingFee + packingFee)}</span></div>
      <div class="flex items-center justify-between text-sm pt-1 border-t border-slate-200">
        <span class="font-bold text-kdmp-ink">Total Estimasi</span>
        <span class="text-base font-extrabold text-kdmp-primary">${formatRp(grandTotal)}</span>
      </div>
    </div>
    <button type="button" id="btn-checkout-wa" class="w-full py-2 px-4 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition">
      <i data-lucide="message-circle" class="w-4 h-4" aria-hidden="true"></i>
      Checkout via WhatsApp &amp; Catat Pesanan
    </button>
  `;

  body.querySelectorAll('[data-cart-dec]').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.cartDec, -1, navigateFn)));
  body.querySelectorAll('[data-cart-inc]').forEach((b) => b.addEventListener('click', () => updateCartQty(b.dataset.cartInc, 1, navigateFn)));
  document.getElementById('cart-ship-zone').addEventListener('change', (e) => {
    state.shippingZone = e.target.value;
    renderCartDrawer(navigateFn);
  });
  document.getElementById('cart-wood-crate').addEventListener('change', (e) => {
    state.needsWoodCrate = e.target.checked;
    renderCartDrawer(navigateFn);
  });
  document.getElementById('btn-checkout-wa').addEventListener('click', () => handleCheckout(unit, subtotal, shippingFee, packingFee, grandTotal, zone.label));
  if (window.lucide) lucide.createIcons();
}

async function handleCheckout(unit, subtotal, shippingFee, packingFee, grandTotal, destinationCity) {
  const customerName = (document.getElementById('checkout-name')?.value || '').trim();
  const customerWa = (document.getElementById('checkout-wa')?.value || '').trim();
  if (!customerName || !customerWa) {
    showToast('Lengkapi Nama Pemesan dan Nomor WhatsApp terlebih dahulu.', 'error');
    return;
  }

  const orderItems = state.cart.map((entry) => {
    const p = state.catalog.find((c) => c.id === entry.id);
    return p ? { productId: p.id, name: p.name, unitLabel: p.unitLabel, price: p.price, qty: entry.qty } : null;
  }).filter(Boolean);

  const itemsList = orderItems.map((it) => `${it.name} x${it.qty} (${formatRp(it.price * it.qty)})`);
  const orderCode = 'ORD-PAWIDEAN-' + String(Date.now()).slice(-6);
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const orderPayload = {
    orderCode, unitSlug: unit.slug, customerName, customerWa, destinationCity,
    needsWoodCrate: state.needsWoodCrate, subtotal, shippingFee, packingFee,
    itemsSummary: itemsList.join('; '), total: grandTotal, status: 'pending_payment', createdAt: nowStr
  };
  state.orders.unshift(orderPayload);
  await supabaseApi.createOrder(unit, orderPayload, orderItems).catch(() => {});

  const waMessage = [
    `Halo Admin ${unit.name},`,
    `Konfirmasi pesanan *${orderCode}*:`,
    ...itemsList.map((line) => `- ${line}`),
    `Tujuan: ${destinationCity} (Ongkir+Packing: ${formatRp(shippingFee + packingFee)})`,
    `Total: *${formatRp(grandTotal)}*`,
    `Pemesan: ${customerName} (${customerWa})`,
    `Pembayaran: Bank Mandiri 1340031434763 A.N. KOPERASI DESA MERAH PUTIH PAWIDEAN / QRIS Resmi`
  ].join('\n');

  state.cart = [];
  persistState();
  updateCartBadge();
  document.getElementById('cart-drawer').classList.add('hidden');

  openModal(`Pesanan ${orderCode} Tercatat`, `
    <div class="space-y-4">
      <div class="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 text-kdmp-ink text-xs sm:text-sm flex items-start gap-4">
        <i data-lucide="check-circle-2" class="w-5 h-5 text-emerald-700 stroke-[1.75] shrink-0 mt-0.5" aria-hidden="true"></i>
        <span>Pesanan Anda untuk <strong>${escapeHtml(unit.name)}</strong> telah dicatat dengan status <strong>pending_payment</strong>.</span>
      </div>
      <textarea id="wa-msg-preview" rows="7" readonly class="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-kdmp-ink">${escapeHtml(waMessage)}</textarea>
      <div class="flex flex-wrap gap-2 justify-end">
        <button type="button" id="btn-copy-wa" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-kdmp-ink hover:bg-slate-100">Salin Pesan</button>
        <a href="https://wa.me/${unit.waDigits}?text=${encodeURIComponent(waMessage)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-2">
          Buka WhatsApp Unit <i data-lucide="external-link" class="w-3.5 h-3.5" aria-hidden="true"></i>
        </a>
      </div>
    </div>
  `);
  document.getElementById('btn-copy-wa').addEventListener('click', () => {
    const ta = document.getElementById('wa-msg-preview');
    navigator.clipboard?.writeText(ta.value).then(() => showToast('Format pesanan disalin!', 'success')).catch(() => {
      ta.select(); document.execCommand('copy'); showToast('Format pesanan disalin!', 'success');
    });
  });
}
