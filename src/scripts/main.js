// Client interactions: live clock, canvas dot-terrain hero, typing teletype,
// scroll progress + timeline fill, ticker, scroll reveal, CMYK glitch, Q plates,
// intro loader. Respects prefers-reduced-motion.

import { DATA } from '../content/cv.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Scroll reveal ────────────────────────────────────────────
function setupReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  if (reduceMotion) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  els.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 80}ms`;
    io.observe(el);
  });
}

// ── Live clock (Tbilisi) ─────────────────────────────────────
function tickClock() {
  const el = document.querySelector('[data-clock]');
  if (!el) return;
  const d = new Date();
  try {
    const date = d.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const time = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Tbilisi' });
    el.textContent = `${date} · ${time} TBS`;
  } catch (e) {
    el.textContent = d.toLocaleString();
  }
}

// ── Scroll progress ──────────────────────────────────────────
function updateScrollProgress() {
  const bar = document.querySelector('[data-progress]');
  if (!bar) return;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
}

// ── Timeline fill ────────────────────────────────────────────
function updateTimelineFill() {
  const tl = document.querySelector('[data-timeline]');
  const fill = document.querySelector('[data-timeline-fill]');
  if (!tl || !fill) return;
  const r = tl.getBoundingClientRect();
  fill.style.height =
    Math.max(0, Math.min(r.height - 8, innerHeight * 0.62 - r.top)) + 'px';
}

// ── CMYK glitch on hover and name parallax ───────────────────
function setupGlitch() {
  const nameEl = document.querySelector('[data-name]');
  const canvasEl = document.querySelector('[data-canvas]');

  if (!reduceMotion) {
    addEventListener('mousemove', (e) => {
      if (nameEl && !nameEl._g) {
        const dx = e.clientX / innerWidth - 0.5;
        const dy = e.clientY / innerHeight - 0.5;
        nameEl.style.textShadow =
          `${(-dx * 16).toFixed(1)}px ${(-dy * 9).toFixed(1)}px rgba(76,201,240,.7),` +
          `${(dx * 16).toFixed(1)}px ${(dy * 9).toFixed(1)}px rgba(247,37,133,.6),` +
          `${(dy * 7).toFixed(1)}px ${(dx * 7 + 2).toFixed(1)}px rgba(114,9,183,.6)`;
      }
    });
  }

  const doGlitch = (el, force = false) => {
    if (!el || el._g || reduceMotion) return;
    el._g = 1;
    const kf = [];
    for (let i = 0; i < 9; i++) {
      const a = (Math.random() * 12 - 6).toFixed(1);
      const b = (Math.random() * 6 - 3).toFixed(1);
      const top = (Math.random() * 60) | 0;
      const bot = (Math.random() * (90 - top)) | 0;
      kf.push({
        textShadow:
          `${a}px ${b}px rgba(76,201,240,.9),` +
          `${-a}px ${-b}px rgba(247,37,133,.85),` +
          `0 ${Math.abs(b) + 2}px rgba(114,9,183,.85)`,
        transform: `translateX(${(Math.random() * 8 - 4).toFixed(1)}px) skewX(${(Math.random() * 12 - 6).toFixed(1)}deg)`,
        clipPath: i % 3 === 1 ? `inset(${top}% 0 ${bot}% 0)` : 'inset(0 0 0 0)',
      });
    }
    kf.push({
      textShadow: el.style.textShadow || 'none',
      transform: 'none',
      clipPath: 'inset(0 0 0 0)',
    });
    const an = el.animate(kf, { duration: force ? 560 : 420, easing: 'linear' });
    an.onfinish = () => {
      el._g = 0;
    };
  };

  document.addEventListener('mouseover', (e) => {
    const g = e.target.closest && e.target.closest('[data-glitch]');
    if (g) doGlitch(g);
  });

  if (!reduceMotion) {
    setInterval(() => {
      if (nameEl && Math.random() < 0.6) doGlitch(nameEl, true);
      state.boost = Math.max(state.boost, 0.6);
    }, 4200);
  }

  if (canvasEl) {
    canvasEl.addEventListener('click', () => {
      state.boost = 1.4;
    });
  }
}

// ── Typing teletype ──────────────────────────────────────────
function startTyping() {
  const el = document.querySelector('[data-term]');
  if (!el) return;
  const lines = DATA.term;

  if (reduceMotion) {
    el.innerHTML = '';
    lines.forEach((L) => {
      const row = document.createElement('div');
      const p = document.createElement('span');
      p.textContent = '› ';
      p.style.color = '#3A0CA3';
      const cmd = document.createElement('span');
      cmd.textContent = L.c;
      row.append(p, cmd);
      el.appendChild(row);
      const out = document.createElement('div');
      out.textContent = L.o;
      out.className = 'teletype-out';
      el.appendChild(out);
    });
    return;
  }

  const tok = ++state.typeTok;
  el.innerHTML = '';
  const caret = document.createElement('span');
  caret.className = 'teletype-caret';
  state.caret = caret;
  let li = 0;

  const typeLine = () => {
    if (tok !== state.typeTok || !el.isConnected) return;
    if (li >= lines.length) {
      setTimeout(() => {
        if (tok === state.typeTok) startTyping();
      }, 9000);
      return;
    }
    const L = lines[li];
    const row = document.createElement('div');
    const p = document.createElement('span');
    const cmd = document.createElement('span');
    p.textContent = '› ';
    p.style.color = '#3A0CA3';
    row.append(p, cmd, caret);
    el.appendChild(row);
    let i = 0;
    const tick = () => {
      if (tok !== state.typeTok) return;
      if (i < L.c.length) {
        cmd.textContent += L.c[i++];
        setTimeout(tick, 55 + Math.random() * 70);
      } else {
        setTimeout(() => {
          if (tok !== state.typeTok) return;
          const out = document.createElement('div');
          out.textContent = L.o;
          out.className = 'teletype-out';
          el.appendChild(out);
          out.appendChild(caret);
          li++;
          setTimeout(typeLine, 500);
        }, 280);
      }
    };
    tick();
  };

  setTimeout(typeLine, state.introDone || !state.hasIntro ? 300 : 2800);
}

// ── Ticker marquee ───────────────────────────────────────────
function tickerFrame(dt) {
  const el = document.querySelector('[data-ticker]');
  if (!el || reduceMotion) return;
  state.tickCur += (state.tickSpeed - state.tickCur) * 0.06;
  const half = el.scrollWidth / 2;
  state.tx -= dt * 0.07 * state.tickCur;
  if (half > 0 && -state.tx > half) state.tx += half;
  el.style.transform = `translateX(${state.tx.toFixed(1)}px)`;
}

function setupTicker() {
  const wrap = document.querySelector('[data-ticker-wrap]');
  if (!wrap) return;
  wrap.addEventListener('mouseenter', () => {
    state.tickSpeed = 0.15;
  });
  wrap.addEventListener('mouseleave', () => {
    state.tickSpeed = 1;
  });
}

// ── Q project plates: rotating city names ────────────────────
const GEO = 'QALAQOBANA';
function qFrame(t) {
  const plates = document.querySelectorAll('[data-q-plate]');
  if (!plates.length || reduceMotion) return;
  const ch = GEO[Math.floor(t / 900) % GEO.length];
  const o = [
    [-1, -0.5],
    [1, 0.4],
    [0.3, 1],
    [0, 0],
  ];
  const amp = 4 + Math.max(0, Math.sin(t / 450)) * 10;
  plates.forEach((s, i) => {
    if (s.textContent !== ch) s.textContent = ch;
    const off = o[i] || [0, 0];
    s.style.transform = `translate(${(off[0] * amp).toFixed(1)}px, ${(off[1] * amp).toFixed(1)}px)`;
  });
}

// ── Canvas: dot terrain hero ─────────────────────────────────
const C1 = 'rgb(76,201,240)',
  M1 = 'rgb(247,37,133)',
  Y1 = 'rgb(114,9,183)',
  K1 = 'rgb(58,12,163)';
const PLATES = [
  { c: C1, ox: -1, oy: -0.6, a: 0.8 },
  { c: M1, ox: 1, oy: 0.45, a: 0.75 },
  { c: Y1, ox: 0.25, oy: 1, a: 0.8 },
  { c: K1, ox: 0, oy: 0, a: 0.9, k: 1 },
];

function drawTerrain(ctx, w, h, d, t, k, mx, my) {
  const cols = 84,
    rows = 34,
    f = h * 0.8,
    y0 = h * 0.42,
    H = 1.5,
    R = 170 * d;
  const K = [],
    Cy = [],
    Mg = [];
  for (let r = rows - 1; r >= 0; r--) {
    const Z = 1.6 + r * 0.38;
    for (let c = 0; c < cols; c++) {
      const X = (c / (cols - 1) - 0.5) * 30;
      const sx = w / 2 + (X / Z) * f * 0.5;
      if (sx < -20 || sx > w + 20) continue;
      const base = y0 + (H / Z) * f * 0.5;
      const dd = Math.hypot(sx - mx, base - my);
      const bump = Math.exp(-(dd * dd) / (R * R)) * 1.3;
      const yw =
        0.55 *
          Math.sin(X * 0.32 + t * 0.0012 + state.smx) *
          Math.cos(Z * 0.55 - t * 0.0009) +
        bump;
      const sy = y0 + ((H - yw) / Z) * f * 0.5;
      const rr = Math.max(0.5 * d, Math.min(5 * d, 2.6 * d * 3 / Z));
      K.push([sx, sy, rr]);
      if (yw > 0.25) Cy.push([sx, sy, rr * Math.min(1.4, yw)]);
      if (bump > 0.08) Mg.push([sx, sy, rr * (0.6 + bump)]);
    }
  }
  const pass = (arr, col, a, ox, oy) => {
    ctx.fillStyle = col;
    ctx.globalAlpha = a;
    ctx.beginPath();
    for (const p of arr) {
      ctx.moveTo(p[0] + ox + p[2], p[1] + oy);
      ctx.arc(p[0] + ox, p[1] + oy, p[2], 0, 7);
    }
    ctx.fill();
  };
  pass(Cy, C1, 0.85, -k * 1.2, -k * 0.6);
  pass(Mg, M1, 0.85, k * 1.1, k * 0.4);
  pass(Cy, Y1, 0.6, k * 0.3, k);
  pass(K, K1, 0.75, 0, 0);
}

function canvasFrame(t) {
  const c = document.querySelector('[data-canvas]');
  if (!c || !c.isConnected || reduceMotion) return;
  const r = c.getBoundingClientRect();
  const d = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(r.width * d);
  const h = Math.round(r.height * d);
  if (!w || !h) return;
  if (r.bottom < 0 || r.top > innerHeight) return;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'multiply';
  const mx = (state.mx - r.left) * d;
  const my = (state.my - r.top) * d;
  const k = (2.6 + state.boost * 16) * d;
  drawTerrain(ctx, w, h, d, t, k, mx, my);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// ── Caret blink ──────────────────────────────────────────────
function tickCaret(t) {
  if (state.caret) state.caret.style.opacity = t % 1000 < 550 ? 1 : 0;
}

// ── Intro loader ─────────────────────────────────────────────
function runIntro() {
  const loader = document.querySelector('[data-loader]');
  const countEl = document.querySelector('[data-count]');
  if (!loader) {
    state.introDone = true;
    return;
  }
  if (reduceMotion) {
    loader.remove();
    state.introDone = true;
    return;
  }
  const t0 = performance.now();
  const D = 1700;
  const offs = [[-70, -30], [60, 24], [14, 60], [0, 0]];
  const plates = loader.querySelectorAll('[data-lp]');
  const step = (now) => {
    const p = Math.min(1, (now - t0) / D);
    const e = 1 - Math.pow(1 - p, 3);
    if (countEl) countEl.textContent = String(Math.round(e * 100)).padStart(3, '0');
    plates.forEach((s, i) => {
      const j = (1 - e) * (Math.random() * 6 - 3);
      s.style.transform = `translate(${(offs[i][0] * (1 - e) + j).toFixed(1)}px,${(offs[i][1] * (1 - e)).toFixed(1)}px)`;
      if (i === 3) s.style.opacity = Math.max(0, (e - 0.6) / 0.4);
    });
    if (p < 1) requestAnimationFrame(step);
    else
      setTimeout(() => {
        loader.classList.add('is-done');
        loader.addEventListener(
          'transitionend',
          () => {
            loader.remove();
            state.introDone = true;
          },
          { once: true }
        );
      }, 250);
  };
  requestAnimationFrame(step);
}

// ── State and main loop ──────────────────────────────────────
const state = {
  mx: -999,
  my: -999,
  smx: 0,
  smy: 0,
  boost: 0,
  tickSpeed: 1,
  tickCur: 1,
  tx: 0,
  caret: null,
  typeTok: 0,
  introDone: false,
  hasIntro: true,
  last: 0,
};

function mainLoop(t) {
  requestAnimationFrame(mainLoop);
  const dt = Math.min(64, t - (state.last || t));
  state.last = t;
  const nx = state.mx < 0 ? 0 : (state.mx / innerWidth - 0.5) * 2;
  const ny = state.my < 0 ? 0 : (state.my / innerHeight - 0.5) * 2;
  state.smx += (nx - state.smx) * 0.05;
  state.smy += (ny - state.smy) * 0.05;
  state.boost *= 0.93;

  updateScrollProgress();
  updateTimelineFill();
  tickerFrame(dt);
  qFrame(t);
  canvasFrame(t);
  tickCaret(t);
}

// ── Init ─────────────────────────────────────────────────────
function init() {
  addEventListener('mousemove', (e) => {
    state.mx = e.clientX;
    state.my = e.clientY;
  });
  setupReveal();
  setupGlitch();
  setupTicker();
  tickClock();
  setInterval(tickClock, 1000);
  runIntro();
  startTyping();
  requestAnimationFrame(mainLoop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
