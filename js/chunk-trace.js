// ============================================================================
// LAZY CHUNK: QR Traceability Batch Verifier & Camera Scanner (#/trace)
// ============================================================================
import { state, escapeHtml, getUnit } from './store-supabase.js';

let activeCameraStream = null;

export function stopCameraStream() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach((tr) => tr.stop());
    activeCameraStream = null;
  }
}

export function renderTrace() {
  return `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 fade-in">
      <div>
        <span class="text-xs font-extrabold uppercase tracking-wider text-kdmp-primary">Verifikasi Keaslian &amp; Rantai Pasok</span>
        <h1 class="text-3xl font-extrabold text-kdmp-ink mt-1">QR Traceability Batch KDMP Desa Pawidean</h1>
        <p class="text-sm text-kdmp-muted mt-1.5">
          Masukkan kode batch dari label kemasan produk usaha tani, produk UMKM lokal Desa Pawidean (<code>BB-PWD</code>, <code>BH-PWD</code>, <code>UMKM-PWD</code>), maupun distribusi sembako &amp; saprotan (<code>SB-PWD</code>, <code>HP-PWD</code>, <code>SP-PWD</code>), atau pindai QR dengan kamera.
        </p>
      </div>

      <div class="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
        <form id="trace-form" class="flex flex-col sm:flex-row gap-2.5">
          <label for="trace-input" class="sr-only">Kode Batch QR</label>
          <input id="trace-input" type="text" placeholder="Contoh: BH-PWD-2026-014" class="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-kdmp-primary" />
          <button type="submit" class="px-5 py-3 rounded-xl bg-kdmp-primary hover:bg-kdmp-secondary text-white font-bold text-sm inline-flex items-center justify-center gap-2">
            <i data-lucide="search" class="w-4 h-4" aria-hidden="true"></i> Verifikasi Kode
          </button>
          <button type="button" id="btn-scan-camera" class="px-4 py-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-kdmp-ink font-bold text-sm inline-flex items-center justify-center gap-2">
            <i data-lucide="camera" class="w-4 h-4 text-kdmp-primary" aria-hidden="true"></i> Scan Kamera
          </button>
        </form>

        <div>
          <div class="text-xs font-bold text-kdmp-muted mb-2">Contoh Kode Batch Terdaftar (klik untuk uji):</div>
          <div class="flex flex-wrap gap-1.5">
            ${state.qrBatches.map((b) => `
              <button type="button" data-sample-qr="${escapeHtml(b.code)}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-kdmp-primary text-xs font-mono font-bold text-kdmp-ink border border-slate-200 transition">
                ${escapeHtml(b.code)}
              </button>
            `).join('')}
          </div>
        </div>

        <div id="camera-box" class="hidden rounded-xl border border-slate-200 bg-slate-900 p-4 text-center text-white space-y-3">
          <video id="qr-video" autoplay playsinline class="w-full max-h-64 rounded-lg mx-auto bg-black"></video>
          <p id="camera-status" class="text-xs text-slate-300">Arahkan kamera ke kode QR pada kemasan...</p>
          <button type="button" id="btn-stop-camera" class="px-4 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold">Tutup Kamera</button>
        </div>
      </div>

      <div id="trace-result"></div>
    </div>
  `;
}

function renderTraceResult(code) {
  const box = document.getElementById('trace-result');
  if (!box) return;
  const clean = (code || '').trim().toUpperCase();
  const found = state.qrBatches.find((b) => b.code.toUpperCase() === clean);
  if (!found) {
    box.innerHTML = `
      <div class="bg-red-50 border border-red-200 rounded-2xl p-5 text-sm text-red-900">
        <strong>Kode batch "${escapeHtml(clean)}" tidak ditemukan.</strong> Pastikan penulisan kode sesuai label atau hubungi pengurus KDMP Desa Pawidean.
      </div>
    `;
    return;
  }
  const unit = getUnit(found.unitSlug);
  box.innerHTML = `
    <article class="bg-white rounded-2xl p-6 border-2 border-emerald-500 shadow-sm space-y-4 fade-in">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
          <i data-lucide="badge-check" class="w-4 h-4" aria-hidden="true"></i> Terverifikasi Resmi KDMP
        </div>
        <span class="font-mono text-sm font-extrabold text-kdmp-primary">${escapeHtml(found.code)}</span>
      </div>
      <div>
        <h2 class="text-xl font-extrabold text-kdmp-ink">${escapeHtml(found.productName)}</h2>
        <p class="text-xs font-bold text-amber-800 mt-0.5">${escapeHtml(found.ig)}</p>
      </div>
      <dl class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><dt class="text-kdmp-muted">Unit Asal</dt><dd class="font-bold text-kdmp-ink mt-0.5">${escapeHtml(unit.name)}</dd></div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><dt class="text-kdmp-muted">Tanggal Rilis / Panen</dt><dd class="font-bold text-kdmp-ink mt-0.5">${escapeHtml(found.date)}</dd></div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200"><dt class="text-kdmp-muted">Mutu / Standar</dt><dd class="font-bold text-kdmp-ink mt-0.5">${escapeHtml(found.grade)}</dd></div>
      </dl>
      <div>
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-kdmp-muted mb-2">Jejak Rantai Pasok</h3>
        <ol class="space-y-2 border-l-2 border-emerald-500 pl-4 text-sm text-kdmp-ink">
          ${found.steps.map((step, i) => `<li><span class="font-bold text-emerald-800">Tahap ${i + 1}:</span> ${escapeHtml(step)}</li>`).join('')}
        </ol>
      </div>
    </article>
  `;
  if (window.lucide) lucide.createIcons();
}

export function bindTraceEvents() {
  const traceForm = document.getElementById('trace-form');
  if (traceForm) {
    traceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      renderTraceResult(document.getElementById('trace-input').value);
    });
  }
  document.querySelectorAll('[data-sample-qr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById('trace-input');
      if (inp) inp.value = btn.dataset.sampleQr;
      renderTraceResult(btn.dataset.sampleQr);
    });
  });
  const btnCam = document.getElementById('btn-scan-camera');
  if (btnCam) {
    btnCam.addEventListener('click', async () => {
      const camBox = document.getElementById('camera-box');
      const status = document.getElementById('camera-status');
      camBox.classList.remove('hidden');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        status.textContent = 'Kamera tidak tersedia pada browser ini. Silakan masukkan kode batch secara manual.';
        return;
      }
      try {
        activeCameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const video = document.getElementById('qr-video');
        video.srcObject = activeCameraStream;
        if ('BarcodeDetector' in window) {
          const detector = new BarcodeDetector({ formats: ['qr_code'] });
          status.textContent = 'Kamera aktif — arahkan ke QR Code kemasan...';
          const scanLoop = async () => {
            if (!activeCameraStream) return;
            try {
              const codes = await detector.detect(video);
              if (codes.length > 0) {
                const val = codes[0].rawValue;
                document.getElementById('trace-input').value = val;
                stopCameraStream();
                camBox.classList.add('hidden');
                renderTraceResult(val);
                return;
              }
            } catch (_) { /* continue */ }
            requestAnimationFrame(scanLoop);
          };
          requestAnimationFrame(scanLoop);
        } else {
          status.textContent = 'Kamera aktif. Silakan ketik kode batch yang terlihat pada kemasan.';
        }
      } catch (_) {
        status.textContent = 'Izin kamera tidak diberikan. Gunakan input manual atau contoh kode batch.';
      }
    });
  }
  const btnStopCam = document.getElementById('btn-stop-camera');
  if (btnStopCam) {
    btnStopCam.addEventListener('click', () => {
      stopCameraStream();
      document.getElementById('camera-box').classList.add('hidden');
    });
  }
}
