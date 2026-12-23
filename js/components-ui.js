// ============================================================================
// REUSABLE UI PRIMITIVES:
// 1. AnimatedCounter (IntersectionObserver once:true threshold:0.2 + rAF easeOutExpo)
// 2. ParallaxSection (GPU translate3d + passive scroll + rAF + reduced-motion safe)
// ============================================================================

const counterLastValues = new Map();
let adminCounterObserver = null;

function easeOutExpo(t) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function formatCounterValue(val, prefix, suffix) {
  const rounded = Math.round(val);
  const formatted = rounded >= 1000 ? rounded.toLocaleString('id-ID') : String(rounded);
  return `${prefix}${formatted}${suffix}`;
}

export function renderAnimatedCounter({
  key,
  value,
  duration = 850,
  prefix = '',
  suffix = '',
  className = ''
}) {
  const num = Number(value) || 0;
  const safeKey = String(key || '').replace(/"/g, '&quot;');
  const safePrefix = String(prefix).replace(/"/g, '&quot;');
  const safeSuffix = String(suffix).replace(/"/g, '&quot;');
  const prevVal = counterLastValues.has(key) ? counterLastValues.get(key) : null;
  const initialDisplay = prevVal !== null ? formatCounterValue(prevVal, prefix, suffix) : formatCounterValue(num, prefix, suffix);
  return `<span class="tabular-nums ${className}" data-animated-counter="${num}" data-counter-key="${safeKey}" data-counter-duration="${duration}" data-counter-prefix="${safePrefix}" data-counter-suffix="${safeSuffix}">${initialDisplay}</span>`;
}

export function animateCounterElement(el, fromVal, toVal, duration = 850) {
  const prefix = el.dataset.counterPrefix || '';
  const suffix = el.dataset.counterSuffix || '';
  const key = el.dataset.counterKey || '';
  const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (prefersReduced || fromVal === toVal) {
    el.textContent = formatCounterValue(toVal, prefix, suffix);
    if (key) counterLastValues.set(key, toVal);
    return;
  }

  const start = performance.now();
  const delta = toVal - fromVal;

  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const current = fromVal + delta * easeOutExpo(progress);
    el.textContent = formatCounterValue(current, prefix, suffix);
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = formatCounterValue(toVal, prefix, suffix);
      if (key) counterLastValues.set(key, toVal);
    }
  };
  requestAnimationFrame(step);
}

export function initAnimatedCounters(root = document) {
  if (adminCounterObserver) {
    adminCounterObserver.disconnect();
    adminCounterObserver = null;
  }
  const nodes = root.querySelectorAll('[data-animated-counter]');
  if (!nodes.length) return;

  const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    nodes.forEach((el) => {
      const target = Number(el.dataset.animatedCounter) || 0;
      const key = el.dataset.counterKey || '';
      el.textContent = formatCounterValue(target, el.dataset.counterPrefix || '', el.dataset.counterSuffix || '');
      if (key) counterLastValues.set(key, target);
    });
    return;
  }

  adminCounterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.animatedCounter) || 0;
      const duration = Number(el.dataset.counterDuration) || 850;
      const key = el.dataset.counterKey || '';
      const hasPrev = key && counterLastValues.has(key);
      const fromVal = hasPrev ? counterLastValues.get(key) : 0;
      animateCounterElement(el, fromVal, target, duration);
      observer.unobserve(el);
    });
  }, { threshold: 0.2 });

  nodes.forEach((el) => {
    const key = el.dataset.counterKey || '';
    const target = Number(el.dataset.animatedCounter) || 0;
    // Jika nilai berubah secara real-time saat sudah terlihat, langsung transisikan halus dari nilai lama
    if (key && counterLastValues.has(key) && counterLastValues.get(key) !== target) {
      const fromVal = counterLastValues.get(key);
      animateCounterElement(el, fromVal, target, Number(el.dataset.counterDuration) || 850);
    } else {
      adminCounterObserver.observe(el);
    }
  });
}

export function resetAnimatedCounterMemory() {
  counterLastValues.clear();
}

// ============================================================================
// PARALLAX SECTION CONTROLLER (GPU translate3d | Passive Scroll | Zero CLS)
// ============================================================================
let parallaxActive = false;
let parallaxRafId = null;
let parallaxListenerBound = false;

function computeParallaxPositions() {
  parallaxRafId = null;
  const sections = document.querySelectorAll('[data-parallax-section]');
  if (!sections.length) return;

  const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const vw = window.innerWidth || 1024;
  const vh = window.innerHeight || 800;
  const isMobile = vw < 768;

  sections.forEach((sec) => {
    const layer = sec.querySelector('[data-parallax-bg]');
    if (!layer) return;

    if (prefersReduced) {
      layer.style.transform = 'scale(1) translate3d(0, 0, 0)';
      return;
    }

    const rect = sec.getBoundingClientRect();
    if (rect.bottom < -120 || rect.top > vh + 120) return;

    const desktopSpeed = Math.min(Math.max(Number(sec.dataset.parallaxSpeed) || 0.24, 0.1), 0.32);
    const speed = isMobile ? Math.min(Math.max(desktopSpeed * 0.58, 0.12), 0.16) : Math.min(Math.max(desktopSpeed, 0.22), 0.30);

    // Hitung offset relatif terhadap pusat viewport (layer inset:0 + scale(1.12) agar zero CLS & zero edge gap)
    const sectionCenter = rect.top + rect.height / 2;
    const viewportCenter = vh / 2;
    const rawOffset = (viewportCenter - sectionCenter) * speed;
    const maxOffset = isMobile ? 20 : 32;
    const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, rawOffset));

    layer.style.transform = `scale(1.12) translate3d(0, ${clampedOffset.toFixed(2)}px, 0)`;
  });
}

function scheduleParallaxFrame() {
  if (!parallaxActive || parallaxRafId !== null) return;
  parallaxRafId = requestAnimationFrame(computeParallaxPositions);
}

export function initParallaxSections() {
  const sections = document.querySelectorAll('[data-parallax-section]');
  parallaxActive = sections.length > 0;

  if (!parallaxListenerBound) {
    parallaxListenerBound = true;
    window.addEventListener('scroll', scheduleParallaxFrame, { passive: true });
    window.addEventListener('resize', scheduleParallaxFrame, { passive: true });
  }

  if (parallaxActive) {
    scheduleParallaxFrame();
  }
}
