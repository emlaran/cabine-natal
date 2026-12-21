/* Cabine de Natal da Família — @dramanulara
   Tudo roda no navegador: nenhuma foto é enviada a servidores. */
(() => {
'use strict';

/* ============================================================
   CONFIGURAÇÃO
   ============================================================ */
const BW = 900, BH = 2700;               // tamanho-base da tira (proporção 1:3)
const EXPORT_SCALE = 2;                  // arquivo final: 1800 x 5400 px
const YEAR_LABEL = 'Natal 2026';

const pad2 = n => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; };

/* Papéis: cada arquivo é usado exatamente como enviado.
   inner = área onde as fotos entram; text = área reservada ao texto. */
const PLAIN = { inner: { x0: 90, y0: 100, x1: 810, y1: 2300 }, text: { x: 190, y: 2350, w: 520, h: 250 }, plate: true };
const PAPERS = [
  { id: 'guirlandas', name: 'Guirlandas', src: 'assets/papeis/guirlandas.png',
    inner: { x0: 140, y0: 350, x1: 760, y1: 2290 }, text: { x: 170, y: 2318, w: 560, h: 205 }, plate: true },
  { id: 'lacos', name: 'Laços', src: 'assets/papeis/lacos.png', ...PLAIN },
  { id: 'listras', name: 'Listras', src: 'assets/papeis/listras.png', ...PLAIN },
  { id: 'tartan', name: 'Tartan', src: 'assets/papeis/tartan.png', ...PLAIN },
  { id: 'xadrez', name: 'Xadrez verde', src: 'assets/papeis/xadrez-verde.png', ...PLAIN },
  { id: 'arvore', name: 'Árvore', src: 'assets/papeis/arvore.png',
    inner: { x0: 400, y0: 340, x1: 860, y1: 2040 }, text: { x: 110, y: 60, w: 680, h: 235 }, plate: false,
    valign: 'top', ink: '#2f4a38' },
];

const EFFECTS = [
  { id: 'original', name: 'Original' }, { id: 'vintage', name: 'Vintage' }, { id: 'retro', name: 'Retrô' },
  { id: 'bw', name: 'Preto e branco' }, { id: 'warm', name: 'Quente' }, { id: 'cold', name: 'Frio' }, { id: 'soft', name: 'Suave' },
];

const FONTS = [
  { id: 'serif',   name: 'Serifada',  family: 'Cormorant Garamond', weight: 600, k: 1.08 },
  { id: 'cursive', name: 'Cursiva',   family: 'Great Vibes',        weight: 400, k: 1.3 },
  { id: 'hand',    name: 'Manuscrita',family: 'Caveat',             weight: 600, k: 1.25 },
  { id: 'type',    name: 'Máquina',   family: 'Special Elite',      weight: 400, k: 0.8 },
  { id: 'pixel',   name: 'Pixelada',  family: 'Press Start 2P',     weight: 400, k: 0.5 },
  { id: 'classic', name: 'Clássica',  family: 'Playfair Display',   weight: 600, k: 0.88 },
];
const SUGGESTIONS = ['Natal da Família', 'Feliz Natal!', 'Natal dos Silva', 'Nossa família', 'Noite especial', 'Nosso Natal 2026'];

const STICKERS = [
  ['estrela', 'Estrela'], ['coracao', 'Coração'], ['laco', 'Laço'], ['bolinha', 'Bolinha'], ['gorro', 'Gorro'],
  ['rena', 'Rena'], ['frutinhas', 'Frutinhas'], ['doce', 'Doce'], ['biscoito', 'Biscoito'], ['presente', 'Presente'],
  ['floco', 'Floco'], ['pinheiro', 'Pinheiro'], ['vela', 'Vela'],
].map(([id, name]) => ({ id, name, src: `assets/carimbos/${id}.png` }));

/* ============================================================
   UTILIDADES
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Falha ao carregar ' + src)); i.src = src; });
const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

let toastTimer;
function toast(msg, ms = 3800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ============================================================
   SONS (sintetizados — sem arquivos externos)
   ============================================================ */
let soundOn = true;
try { soundOn = localStorage.getItem('cabine-som') !== 'off'; } catch (e) {}
let ac = null;
function audio() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { return null; }
  return ac;
}
function tone(freq, dur = .12, type = 'sine', vol = .18, delay = 0) {
  if (!soundOn) return; const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const sfx = {
  click: () => tone(660, .07, 'triangle', .12),
  tick: () => tone(880, .1, 'sine', .22),
  go: () => { tone(1318, .18, 'sine', .22); tone(1760, .25, 'sine', .15, .06); },
  shutter() {
    if (!soundOn) return; const a = audio(); if (!a) return;
    const len = a.sampleRate * .16, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = .5;
    s.connect(f).connect(g).connect(a.destination); s.start();
  },
  chime: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .5, 'sine', .16, i * .11)),
  place: () => { tone(520, .08, 'triangle', .14); tone(780, .12, 'triangle', .12, .05); },
};
/* Som de impressora: motor + "zzzt" a cada avanço do papel */
function printSound(steps, dt) {
  if (!soundOn) return; const a = audio(); if (!a) return;
  const t0 = a.currentTime + .05, total = steps * dt;
  const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(64, t0); o.frequency.linearRampToValueAtTime(78, t0 + total);
  lp.type = 'lowpass'; lp.frequency.value = 340;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.06, t0 + .2); g.gain.setValueAtTime(.06, t0 + total - .1); g.gain.linearRampToValueAtTime(0, t0 + total + .2);
  o.connect(lp).connect(g).connect(a.destination); o.start(t0); o.stop(t0 + total + .3);
  tone(170, .14, 'square', .1, .02);                                 // "clac" de início
  const len = Math.floor(a.sampleRate * dt * .74), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) { const gate = Math.sin(2 * Math.PI * 120 * i / a.sampleRate) > -.2 ? 1 : .15; const env = Math.min(1, i / 400) * Math.min(1, (len - i) / 1500); d[i] = (Math.random() * 2 - 1) * gate * env; }
  for (let i = 0; i < steps; i++) {
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), gg = a.createGain();
    src.buffer = buf; src.playbackRate.value = .92 + Math.random() * .22;
    bp.type = 'bandpass'; bp.frequency.value = 1900 + Math.random() * 900; bp.Q.value = 1.1; gg.gain.value = .3;
    src.connect(bp).connect(gg).connect(a.destination); src.start(t0 + .2 + i * dt);
  }
  tone(1318, .3, 'sine', .14, total + .25); tone(1760, .4, 'sine', .12, total + .33);   // "ding" ao terminar
}
const ICONS = {
  on: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  off: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
};
function paintSoundBtn() {
  const b = $('#btnSound'); b.innerHTML = soundOn ? ICONS.on : ICONS.off; b.setAttribute('aria-pressed', String(soundOn));
}

/* ============================================================
   EFEITOS FOTOGRÁFICOS (pixel a pixel — funcionam em Safari e Chrome)
   ============================================================ */
const hash = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

function applyEffect(src, fx) {
  if (fx === 'original') return src;
  const w = src.width, h = src.height, out = newCanvas(w, h), ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  if (fx === 'soft') {                       // brilho suave: mistura com versão desfocada
    const small = newCanvas(w / 7, h / 7), sc = small.getContext('2d');
    sc.imageSmoothingQuality = 'high'; sc.drawImage(src, 0, 0, small.width, small.height);
    ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = .55; ctx.drawImage(small, 0, 0, w, h); ctx.globalAlpha = 1;
  }
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const cx = w / 2, cy = h / 2, maxD = Math.hypot(cx, cy);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const x = p % w, y = (p / w) | 0;
    let vig = 0, grain = 0;
    const L = () => .299 * r + .587 * g + .114 * b;
    const sat = s => { const l = L(); r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; };
    const con = c => { r = (r - 128) * c + 128; g = (g - 128) * c + 128; b = (b - 128) * c + 128; };
    switch (fx) {
      case 'vintage': {
        const l = L(); r = r * .55 + (l * 1.07) * .45; g = g * .55 + (l * .93) * .45; b = b * .55 + (l * .72) * .45;
        con(.88); r += 20; g += 14; b += 4; vig = .38; grain = 11; break;
      }
      case 'retro': {
        sat(1.35); r = 255 * Math.pow(clamp(r, 0, 255) / 255, .9) + 6; b = 255 * Math.pow(clamp(b, 0, 255) / 255, 1.12);
        const l = L(); if (l < 130) { g += 6; b += 12; } else { r += 8; g += 2; }
        con(1.06); vig = .24; grain = 7; break;
      }
      case 'bw': {
        const l = L(); r = g = b = l; con(1.18); r += 3; g += 3; b += 3; vig = .18; grain = 9; break;
      }
      case 'warm': r = r * 1.07 + 9; g = g * 1.0 + 3; b = b * .86; sat(1.1); break;
      case 'cold': r = r * .9; g = g * .99 + 2; b = b * 1.1 + 9; sat(.93); break;
      case 'soft': con(.92); r += 9; g += 8; b += 9; sat(1.05); break;
    }
    if (vig) { const dd = Math.hypot(x - cx, y - cy) / maxD, v = 1 - vig * dd * dd * 1.6; r *= v; g *= v; b *= v; }
    if (grain) { const n = (hash(p) - .5) * 2 * grain; r += n; g += n; b += n; }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r; d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g; d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/* ============================================================
   ESTADO
   ============================================================ */
const assets = { papers: {}, stickers: {} };
let photos = [];                 // [{full: canvas 4:3, work: canvas ~960x720}]
let photoCount = 4;
const fxCache = new Map();
const freshState = () => ({ paper: 0, fx: 'original', msg: 'Natal da Família', font: 'serif', align: 'center', showDate: true, showSig: true, stickers: [] });
let S = freshState();
let history = [];
let selId = null, armedKey = null, nextId = 1, hover = null;
let currentScreen = 'cover';

const snapshot = () => JSON.stringify(S);
function pushHistory() { history.push(snapshot()); if (history.length > 80) history.shift(); $('#btnUndo').disabled = false; }

function getPhotoCanvas(i, full) {
  const p = photos[i]; if (!p) return null;
  const key = `${p.id}|${S.fx}|${full ? 'F' : 'W'}`;
  if (!fxCache.has(key)) fxCache.set(key, applyEffect(full ? p.full : p.work, S.fx));
  return fxCache.get(key);
}

/* ============================================================
   DESENHO DA TIRA (usado na prévia, miniaturas e arquivo final)
   ============================================================ */
function layoutSlots(paper, n) {
  const { x0, y0, x1, y1 } = paper.inner, gap = 28;
  const availH = y1 - y0, W0 = x1 - x0;
  let h = (availH - (n - 1) * gap) / n, w = W0;
  if (w / h > 4 / 3) w = h * 4 / 3; else if (w / h < 1.15) h = w / 1.15;
  const total = n * h + (n - 1) * gap;
  const y = paper.valign === 'top' ? y0 : y0 + (availH - total) / 2;
  const cx = (x0 + x1) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: cx - w / 2, y: y + i * (h + gap), w, h }));
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawCover(ctx, src, r) {      // recorte "cover" centralizado
  const sa = src.width / src.height, da = r.w / r.h; let sx = 0, sy = 0, sw = src.width, sh = src.height;
  if (sa > da) { sw = src.height * da; sx = (src.width - sw) / 2; } else { sh = src.width / da; sy = (src.height - sh) / 2; }
  ctx.drawImage(src, sx, sy, sw, sh, r.x, r.y, r.w, r.h);
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur); return lines;
}

function drawTextBlock(ctx, paper) {
  const b = paper.text, f = FONTS.find(x => x.id === S.font) || FONTS[0], ink = paper.ink || '#27412f';
  if (paper.plate) {
    ctx.save(); rrect(ctx, b.x - 26, b.y - 10, b.w + 52, b.h + 20, 26);
    ctx.fillStyle = 'rgba(252,247,235,.95)'; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(163,38,42,.6)'; ctx.stroke();
    rrect(ctx, b.x - 16, b.y, b.w + 32, b.h, 18); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(36,66,49,.35)'; ctx.stroke(); ctx.restore();
  }
  const sigH = S.showSig ? 38 : 0, dateH = S.showDate ? 54 : 0, msg = S.msg.trim();
  const msgH = Math.max(40, b.h - sigH - dateH - 10);
  ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = S.align; ctx.fillStyle = ink;
  const X = S.align === 'left' ? b.x : S.align === 'right' ? b.x + b.w : b.x + b.w / 2;
  let lines = [], size = 0, lh = 0;
  if (msg) {
    for (size = 150 * f.k; size > 12; size -= 3) {
      ctx.font = `${f.weight} ${size}px "${f.family}"`; lines = wrapLines(ctx, msg, b.w); lh = size * 1.18;
      if (lines.length <= 2 && lines.length * lh <= msgH && lines.every(l => ctx.measureText(l).width <= b.w)) break;
    }
  }
  const blockH = (msg ? lines.length * lh : 0) + dateH + sigH;
  let y = b.y + (b.h - blockH) / 2;
  if (msg) {
    ctx.font = `${f.weight} ${size}px "${f.family}"`;
    lines.forEach(l => { ctx.fillText(l, X, y + lh / 2); y += lh; });
  }
  if (S.showDate) { ctx.font = '400 34px "Courier Prime", monospace'; ctx.fillStyle = '#8e2b2e'; ctx.fillText(todayStr(), X, y + dateH / 2); y += dateH; }
  if (S.showSig) { ctx.font = '400 25px "Courier Prime", monospace'; ctx.globalAlpha = .7; ctx.fillStyle = ink; ctx.fillText('@dramanulara', X, y + sigH / 2); }
  ctx.restore();
}

/* opts: { full, light, overlay, cssToBase, ghost } */
function compose(ctx, scale, opts = {}) {
  const paper = PAPERS[S.paper], n = photos.length || photoCount;
  ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, BW, BH);
  const bg = assets.papers[paper.id]; if (bg) ctx.drawImage(bg, 0, 0, BW, BH);

  const slots = layoutSlots(paper, n), fr = 12;
  slots.forEach((s, i) => {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.32)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fff'; ctx.fillRect(s.x, s.y, s.w, s.h); ctx.restore();
    const src = getPhotoCanvas(i, !!opts.full);
    const r = { x: s.x + fr, y: s.y + fr, w: s.w - fr * 2, h: s.h - fr * 2 };
    if (src) drawCover(ctx, src, r); else { ctx.fillStyle = '#d9d2c2'; ctx.fillRect(r.x, r.y, r.w, r.h); }
  });
  if (!opts.light) {
    drawTextBlock(ctx, paper);
    S.stickers.forEach(st => drawSticker(ctx, st));
    if (opts.ghost && armedKey) drawSticker(ctx, { key: armedKey, x: opts.ghost.x, y: opts.ghost.y, size: 190 }, .55);
    if (opts.overlay) drawSelection(ctx, opts.cssToBase || 4);
  }
  ctx.restore();
}

function stickerBox(st) {
  const im = assets.stickers[st.key], ar = im ? im.width / im.height : 1;
  const w = ar >= 1 ? st.size : st.size * ar, h = ar >= 1 ? st.size / ar : st.size;
  return { x: st.x - w / 2, y: st.y - h / 2, w, h };
}
function drawSticker(ctx, st, alpha = 1) {
  const im = assets.stickers[st.key]; if (!im) return; const b = stickerBox(st);
  ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.drawImage(im, b.x, b.y, b.w, b.h); ctx.restore();
}
function handles(st, k) {
  const b = stickerBox(st), r = 11 * k;
  return { b, r, del: { x: b.x + b.w, y: b.y, r }, size: { x: b.x + b.w, y: b.y + b.h, r } };
}
function drawSelection(ctx, k) {
  const st = S.stickers.find(s => s.id === selId); if (!st) return; const H = handles(st, k);
  ctx.save(); ctx.lineWidth = 1.6 * k; ctx.setLineDash([6 * k, 4 * k]); ctx.strokeStyle = '#a3262a'; ctx.strokeRect(H.b.x, H.b.y, H.b.w, H.b.h); ctx.setLineDash([]);
  const dot = (p, color, draw) => { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 1.5 * k; ctx.strokeStyle = '#fff'; ctx.stroke(); draw(p); };
  dot(H.del, '#a3262a', p => { ctx.beginPath(); const q = p.r * .42; ctx.moveTo(p.x - q, p.y - q); ctx.lineTo(p.x + q, p.y + q); ctx.moveTo(p.x + q, p.y - q); ctx.lineTo(p.x - q, p.y + q); ctx.lineWidth = 2 * k; ctx.strokeStyle = '#fff'; ctx.stroke(); });
  dot(H.size, '#244231', p => { ctx.beginPath(); const q = p.r * .4; ctx.moveTo(p.x - q, p.y + q); ctx.lineTo(p.x + q, p.y - q); ctx.moveTo(p.x, p.y + q); ctx.lineTo(p.x + q, p.y + q); ctx.lineTo(p.x + q, p.y); ctx.lineWidth = 1.8 * k; ctx.strokeStyle = '#fff'; ctx.stroke(); });
  ctx.restore();
}

/* ============================================================
   PRÉVIA E MINIATURAS
   ============================================================ */
const preview = $('#preview'), pctx = preview.getContext('2d');
let rafId = 0;
function sizePreview() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = preview.clientWidth, h = preview.clientHeight;
  if (!w || !h) return false;
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (preview.width !== W || preview.height !== H) { preview.width = W; preview.height = H; }
  return true;
}
function renderPreview() {
  if (currentScreen !== 'editor' || !sizePreview()) return;
  pctx.clearRect(0, 0, preview.width, preview.height);
  compose(pctx, preview.width / BW, { overlay: true, cssToBase: BW / preview.clientWidth, ghost: hover });
}
function requestRender() { if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; renderPreview(); }); }

function renderThumbs() {
  $$('#paperGrid canvas').forEach((c, i) => {
    const prev = S.paper; S.paper = i;
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    compose(ctx, c.width / BW, { light: true });
    S.paper = prev;
  });
}
function renderFxThumbs() {
  const p = photos[0]; if (!p) return;
  const small = newCanvas(200, 150); small.getContext('2d').drawImage(p.work, 0, 0, 200, 150);
  $$('#fxGrid canvas').forEach((c, i) => {
    const ctx = c.getContext('2d'); ctx.drawImage(applyEffect(small, EFFECTS[i].id), 0, 0, c.width, c.height);
  });
}

/* ============================================================
   NAVEGAÇÃO ENTRE TELAS
   ============================================================ */
function show(name) {
  currentScreen = name;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
  if (name === 'editor') setTimeout(() => { renderPreview(); }, 50);
}

/* ============================================================
   CÂMERA
   ============================================================ */
const video = $('#video');
let stream = null, camReady = false, runToken = 0, running = false;

function stopCamera() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; camReady = false; video.srcObject = null;
}
function camMessage(html) { const m = $('#camMsg'); m.innerHTML = html || ''; m.classList.toggle('hidden', !html); }

async function startCamera() {
  stopCamera(); $('#btnStart').disabled = true;
  camMessage('<div class="spin"></div><p>Aguardando permissão da câmera…<br>Clique em <b>Permitir</b> na janela do navegador.</p>');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    camMessage(`<h3>Câmera indisponível</h3><p>O navegador só libera a câmera em páginas seguras. Abra o site por <b>HTTPS</b> (endereço começando com https://) ou por <b>localhost</b>.</p>`); return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    video.srcObject = stream; await video.play();
    camReady = true; camMessage(''); $('#btnStart').disabled = false;
  } catch (err) {
    const name = err && err.name;
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      camMessage(`<h3>Precisamos da sua câmera</h3>
        <p>O acesso foi bloqueado. Para liberar:</p>
        <ul><li><b>Safari:</b> menu Safari › Ajustes › Sites › Câmera › escolha <b>Permitir</b> para este site.</li>
        <li><b>Chrome:</b> clique no ícone de cadeado ao lado do endereço › Câmera › <b>Permitir</b>.</li>
        <li>Se o Mac bloqueou o navegador: Ajustes do Sistema › Privacidade e Segurança › Câmera.</li></ul>
        <button class="btn primary" id="btnRetryCam">Tentar novamente</button>`);
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      camMessage(`<h3>Nenhuma câmera encontrada</h3><p>Verifique se a câmera do computador está ativa e tente novamente.</p><button class="btn primary" id="btnRetryCam">Tentar novamente</button>`);
    } else {
      camMessage(`<h3>Não foi possível abrir a câmera</h3><p>Ela pode estar sendo usada por outro aplicativo (Zoom, FaceTime…). Feche-o e tente novamente.</p><button class="btn primary" id="btnRetryCam">Tentar novamente</button>`);
    }
  }
}

function captureFrame() {
  const vw = video.videoWidth, vh = video.videoHeight; let cw = vw, ch = vh;
  if (vw / vh > 4 / 3) cw = vh * 4 / 3; else ch = vw * 3 / 4;       // recorte central 4:3
  const full = newCanvas(Math.min(cw, 1600), Math.min(cw, 1600) * 3 / 4), ctx = full.getContext('2d');
  ctx.translate(full.width, 0); ctx.scale(-1, 1);                    // espelhado, como na prévia
  ctx.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, full.width, full.height);
  const work = newCanvas(960, 720); work.getContext('2d').drawImage(full, 0, 0, 960, 720);
  return { id: nextId++, full, work };
}

function buildThumbs() {
  const box = $('#thumbs'); box.innerHTML = '';
  for (let i = 0; i < photoCount; i++) { const d = document.createElement('div'); d.className = 'thumb'; box.appendChild(d); }
}

async function runSession() {
  if (!camReady || running) return;
  running = true; const token = ++runToken; audio();
  photos = []; fxCache.clear(); buildThumbs();
  $('#camControls').classList.add('hidden'); $('#camRunning').classList.remove('hidden'); $('#camBack').classList.add('hidden');
  const cd = $('#countdown'), counter = $('#counter'), n = photoCount;
  counter.classList.remove('hidden'); counter.textContent = `0/${n}`;
  const say = (txt, big) => { cd.className = big ? '' : 'txt'; cd.innerHTML = `<span class="pop">${txt}</span>`; };
  const alive = () => token === runToken;

  try {
    for (let i = 0; i < n; i++) {
      $('#camHint').textContent = i === 0 ? 'Prepare-se!' : 'Prepare-se para a próxima!';
      say(i === 0 ? 'Prepare-se!' : 'Próxima…', false);
      await sleep(i === 0 ? 1500 : 1300); if (!alive()) return;
      for (let c = 3; c >= 1; c--) { say(c, true); sfx.tick(); await sleep(1000); if (!alive()) return; }
      say('Fotografia!', false); sfx.go(); await sleep(260); if (!alive()) return;
      const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); sfx.shutter();
      const shot = captureFrame(); photos.push(shot);
      const th = $$('.thumb')[i]; th.classList.add('filled'); const tc = newCanvas(240, 180); tc.getContext('2d').drawImage(shot.work, 0, 0, 240, 180); th.appendChild(tc);
      counter.textContent = `${i + 1}/${n}`; cd.innerHTML = '';
      await sleep(i === n - 1 ? 500 : 900); if (!alive()) return;
    }
    stopCamera(); $('#counter').classList.add('hidden');
    await playPrinter();
  } finally {
    if (alive()) { running = false; cd.innerHTML = ''; }
  }
}
async function playPrinter() {
  S = freshState(); selId = null;
  const c = $('#printStrip'), machine = $('#machine'), msg = $('#printMsg');
  c.width = 450; c.height = 1350; compose(c.getContext('2d'), .5, {});
  c.style.transition = 'none'; c.style.transform = 'translateY(-101%)';
  msg.textContent = 'Imprimindo suas lembranças…'; machine.classList.add('printing');
  show('print'); await sleep(900);
  const steps = 17, dt = 340; printSound(steps, dt / 1000);
  for (let i = 1; i <= steps; i++) {
    const jx = i === steps ? 0 : (Math.random() - .5) * 3;
    c.style.transition = `transform ${Math.round(dt * .72)}ms cubic-bezier(.35,.9,.4,1)`;
    c.style.transform = `translate(${jx}px, ${-101 * (1 - i / steps)}%)`;
    await sleep(dt);
  }
  machine.classList.remove('printing');
  msg.textContent = 'Suas lembranças estão prontas!';
  await sleep(2300);
  enterEditor();
}
function cancelSession() {
  runToken++; running = false; $('#countdown').innerHTML = ''; $('#counter').classList.add('hidden'); $('#readyMsg').classList.add('hidden');
  $('#camControls').classList.remove('hidden'); $('#camRunning').classList.add('hidden'); $('#camBack').classList.remove('hidden');
  $('#camHint').textContent = 'Escolha a quantidade de fotos e prepare seu melhor sorriso!'; buildThumbs(); photos = [];
}
function enterCamera() {
  cancelSession(); show('camera'); buildThumbs(); startCamera();
}

/* ============================================================
   EDITOR
   ============================================================ */
function enterEditor() {
  S = freshState(); history = []; selId = null; armedKey = null; $('#btnUndo').disabled = true;
  $('#readyMsg').classList.add('hidden'); $('#counter').classList.add('hidden');
  $('#camControls').classList.remove('hidden'); $('#camRunning').classList.add('hidden'); $('#camBack').classList.remove('hidden');
  fxCache.clear(); syncUI(); renderFxThumbs(); show('editor'); setTimeout(() => { renderThumbs(); renderPreview(); }, 80);
  $('#camHint').textContent = 'Escolha a quantidade de fotos e prepare seu melhor sorriso!';
}

function mutate(fn) { pushHistory(); fn(); syncUI(); requestRender(); }

function syncUI() {
  $$('.paper-item').forEach((el, i) => el.classList.toggle('active', i === S.paper));
  $$('.fx-item').forEach((el, i) => el.classList.toggle('active', EFFECTS[i].id === S.fx));
  const inp = $('#msgInput'); if (document.activeElement !== inp) inp.value = S.msg;
  $$('.chip').forEach(c => c.classList.toggle('active', c.textContent === S.msg));
  $$('.font-item').forEach((el, i) => el.classList.toggle('active', FONTS[i].id === S.font));
  $$('#alignSeg button').forEach(b => b.classList.toggle('active', b.dataset.a === S.align));
  $('#chkDate').checked = S.showDate; $('#chkSig').checked = S.showSig;
  $$('.st-item').forEach(el => el.classList.toggle('active', el.dataset.key === armedKey));
  const sel = S.stickers.find(s => s.id === selId);
  $('#sizeRange').disabled = !sel; $('#btnRemoveSel').disabled = !sel; if (sel) $('#sizeRange').value = sel.size;
  $('#btnUndo').disabled = history.length === 0;
  $('#stickerHint').textContent = armedKey ? 'Agora clique na tira para colocar o carimbo.' :
    sel ? 'Arraste para mover · puxe o canto verde para ajustar o tamanho · × remove.' : 'Clique em um carimbo e depois na tira para colocá-lo.';
  $('#preview').classList.toggle('armed', !!armedKey);
}

function buildPanel() {
  // papéis
  const pg = $('#paperGrid');
  PAPERS.forEach((p, i) => {
    const b = document.createElement('button'); b.className = 'paper-item'; b.title = p.name;
    const c = document.createElement('canvas'); c.width = 150; c.height = 450; b.appendChild(c);
    const s = document.createElement('span'); s.textContent = p.name; b.appendChild(s);
    b.onclick = () => { sfx.click(); if (S.paper !== i) mutate(() => { S.paper = i; }); };
    pg.appendChild(b);
  });
  // efeitos
  const fg = $('#fxGrid');
  EFFECTS.forEach(e => {
    const b = document.createElement('button'); b.className = 'fx-item';
    const c = document.createElement('canvas'); c.width = 200; c.height = 150; b.appendChild(c);
    const s = document.createElement('span'); s.textContent = e.name; b.appendChild(s);
    b.onclick = () => { sfx.click(); if (S.fx !== e.id) mutate(() => { S.fx = e.id; }); renderThumbsSoon(); };
    fg.appendChild(b);
  });
  // sugestões e fontes
  const ch = $('#chips');
  SUGGESTIONS.forEach(t => {
    const b = document.createElement('button'); b.className = 'chip'; b.textContent = t;
    b.onclick = () => { sfx.click(); mutate(() => { S.msg = t; }); $('#msgInput').value = t; };
    ch.appendChild(b);
  });
  const fo = $('#fontGrid');
  FONTS.forEach(f => {
    const b = document.createElement('button'); b.className = 'font-item';
    b.innerHTML = `<span class="sample" style="font-family:'${f.family}';font-weight:${f.weight};${f.id === 'pixel' ? 'font-size:11px' : ''}">Feliz Natal</span><small>${f.name}</small>`;
    b.onclick = () => { sfx.click(); mutate(() => { S.font = f.id; }); };
    fo.appendChild(b);
  });
  $('#alignSeg button[data-a=left]').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/></svg>';
  $('#alignSeg button[data-a=center]').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M5 18h14"/></svg>';
  $('#alignSeg button[data-a=right]').innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 6h16M10 12h10M6 18h14"/></svg>';
  $('#dateLabel').textContent = todayStr();
  // carimbos
  const sg = $('#stickerGrid');
  STICKERS.forEach(s => {
    const b = document.createElement('button'); b.className = 'st-item'; b.dataset.key = s.id; b.title = s.name;
    b.innerHTML = `<img src="${s.src}" alt="${s.name}"><span>${s.name}</span>`;
    b.onclick = () => { sfx.click(); armedKey = armedKey === s.id ? null : s.id; selId = null; syncUI(); requestRender(); };
    sg.appendChild(b);
  });
}
let thumbTimer;
function renderThumbsSoon() { clearTimeout(thumbTimer); thumbTimer = setTimeout(renderThumbs, 30); }

/* --- eventos do editor --- */
$$('.tab').forEach(t => t.onclick = () => {
  sfx.click();
  $$('.tab').forEach(x => x.classList.toggle('active', x === t));
  $$('.tabpane').forEach(p => p.classList.toggle('active', p.id === 'pane-' + t.dataset.tab));
  if (t.dataset.tab !== 'carimbo') { armedKey = null; syncUI(); requestRender(); }
});

let textTimer = null;
$('#msgInput').addEventListener('input', e => {
  if (!textTimer) pushHistory(); clearTimeout(textTimer); textTimer = setTimeout(() => { textTimer = null; }, 900);
  S.msg = e.target.value; $$('.chip').forEach(c => c.classList.toggle('active', c.textContent === S.msg)); $('#btnUndo').disabled = false; requestRender();
});
$$('#alignSeg button').forEach(b => b.onclick = () => { sfx.click(); mutate(() => { S.align = b.dataset.a; }); });
$('#chkDate').onchange = e => mutate(() => { S.showDate = e.target.checked; });
$('#chkSig').onchange = e => mutate(() => { S.showSig = e.target.checked; });
$('#sizeRange').addEventListener('input', e => {
  const st = S.stickers.find(s => s.id === selId); if (!st) return;
  if (!st._sz) { pushHistory(); st._sz = true; } st.size = +e.target.value; requestRender();
});
$('#sizeRange').addEventListener('change', () => { S.stickers.forEach(s => delete s._sz); });
$('#btnRemoveSel').onclick = removeSelected;

function removeSelected() {
  if (!selId) return; sfx.click(); mutate(() => { S.stickers = S.stickers.filter(s => s.id !== selId); selId = null; });
}
$('#btnUndo').onclick = () => {
  if (!history.length) return; sfx.click(); S = JSON.parse(history.pop()); selId = null; armedKey = null;
  syncUI(); renderThumbsSoon(); requestRender();
};
$('#btnClear').onclick = () => {
  if (!S.stickers.length) { toast('Não há carimbos para limpar.', 2200); return; }
  sfx.click(); mutate(() => { S.stickers = []; selId = null; armedKey = null; });
};
$('#btnRetake').onclick = () => { sfx.click(); enterCamera(); };
document.addEventListener('keydown', e => {
  if (currentScreen !== 'editor' || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && selId) { e.preventDefault(); removeSelected(); }
  if (e.key === 'Escape') { armedKey = null; selId = null; syncUI(); requestRender(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('#btnUndo').click(); }
});

/* --- interação com a tira: colocar, arrastar, redimensionar, remover --- */
let drag = null;
const toBase = e => { const r = preview.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * BW, y: (e.clientY - r.top) / r.height * BH }; };
const hitCircle = (p, c) => Math.hypot(p.x - c.x, p.y - c.y) <= c.r * 1.35;
const inBox = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

preview.addEventListener('pointerdown', e => {
  const p = toBase(e), k = BW / preview.clientWidth;
  const sel = S.stickers.find(s => s.id === selId);
  if (sel) {
    const H = handles(sel, k);
    if (hitCircle(p, H.del)) { removeSelected(); return; }
    if (hitCircle(p, H.size)) { pushHistory(); drag = { type: 'size', id: sel.id }; preview.setPointerCapture(e.pointerId); return; }
  }
  for (let i = S.stickers.length - 1; i >= 0; i--) {
    const st = S.stickers[i];
    if (inBox(p, stickerBox(st))) {
      pushHistory(); selId = st.id; armedKey = null; S.stickers.push(S.stickers.splice(i, 1)[0]);
      drag = { type: 'move', id: st.id, dx: st.x - p.x, dy: st.y - p.y }; preview.setPointerCapture(e.pointerId); syncUI(); requestRender(); return;
    }
  }
  if (armedKey) {
    pushHistory(); const st = { id: nextId++, key: armedKey, x: clamp(p.x, 40, BW - 40), y: clamp(p.y, 40, BH - 40), size: 190 };
    S.stickers.push(st); selId = st.id; armedKey = null; sfx.place();
    drag = { type: 'move', id: st.id, dx: 0, dy: 0 }; preview.setPointerCapture(e.pointerId);
    syncUI(); requestRender(); return;
  }
  if (selId) { selId = null; syncUI(); requestRender(); }
});
preview.addEventListener('pointermove', e => {
  const p = toBase(e);
  if (drag) {
    const st = S.stickers.find(s => s.id === drag.id); if (!st) return;
    if (drag.type === 'move') { st.x = clamp(p.x + drag.dx, 0, BW); st.y = clamp(p.y + drag.dy, 0, BH); }
    else { st.size = clamp(Math.max(Math.abs(p.x - st.x), Math.abs(p.y - st.y)) * 2, 60, 520); $('#sizeRange').value = st.size; }
    requestRender(); return;
  }
  hover = armedKey ? p : null;
  preview.classList.toggle('over', !armedKey && S.stickers.some(s => inBox(p, stickerBox(s))));
  if (armedKey) requestRender();
});
const endDrag = () => { drag = null; };
preview.addEventListener('pointerup', endDrag); preview.addEventListener('pointercancel', endDrag);
preview.addEventListener('pointerleave', () => { if (hover) { hover = null; requestRender(); } });

/* ============================================================
   SALVAR · COMPARTILHAR · IMPRIMIR
   ============================================================ */
async function ensureFonts() {
  const loads = FONTS.map(f => document.fonts.load(`${f.weight} 40px "${f.family}"`, 'Natal da Família'));
  loads.push(document.fonts.load('400 30px "Courier Prime"', '0123456789.@'));
  try { await Promise.all(loads); } catch (e) {}
}
async function renderFinal(scale = EXPORT_SCALE) {
  await ensureFonts();
  const c = newCanvas(BW * scale, BH * scale), ctx = c.getContext('2d');
  const prevSel = selId; selId = null;
  compose(ctx, scale, { full: true });
  selId = prevSel; return c;
}
const toBlob = (c, type = 'image/png', q = .95) => new Promise(res => c.toBlob(res, type, q));
function fileName(ext = 'png') {
  const slug = (S.msg || 'Familia').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1)).join('-') || 'Familia';
  return `Natal-2026-${slug}.${ext}`;
}
let lastBlob = null, lastName = '';
async function makeFile(jpeg = false) {
  const c = await renderFinal(); const blob = jpeg ? await toBlob(c, 'image/jpeg', .93) : await toBlob(c);
  return { blob, name: fileName(jpeg ? 'jpg' : 'png'), canvas: c };
}
function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}
async function busy(btn, fn) {
  const old = btn.textContent; btn.disabled = true; btn.textContent = 'Aguarde…';
  try { return await fn(); } finally { btn.disabled = false; btn.textContent = old; }
}
$('#btnSave').onclick = () => busy($('#btnSave'), async () => {
  sfx.click(); const { blob, name } = await makeFile(); download(blob, name); sfx.chime();
  const url = URL.createObjectURL(blob); $('#savedImg').src = url; $('#savedName').textContent = name; $('#saved').classList.remove('hidden');
});
async function doShare(btn) {
  await busy(btn, async () => {
    sfx.click(); const { blob, name } = await makeFile(true); const file = new File([blob], name, { type: 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Natal da Família', text: 'Nossa lembrança de Natal ' + todayStr() }); }
      catch (e) { if (e.name !== 'AbortError') toast('Não foi possível abrir o compartilhamento.'); }
    } else {
      download(blob, name);
      toast('Este navegador não abre o compartilhamento direto. A imagem foi salva — para o AirDrop, abra-a no Finder, clique com o botão direito › Compartilhar › AirDrop.', 8000);
    }
  });
}
$('#btnShare').onclick = () => doShare($('#btnShare'));
$('#mShare').onclick = () => doShare($('#mShare'));
async function doPrint(btn) {
  await busy(btn, async () => {
    sfx.click(); const c = await renderFinal(1.5), img = $('#printImg');
    await new Promise(res => { img.onload = res; img.src = c.toDataURL('image/png'); });
    window.print();
  });
}
$('#btnPrint').onclick = () => doPrint($('#btnPrint'));
$('#mPrint').onclick = () => doPrint($('#mPrint'));
$('#mClose').onclick = () => $('#saved').classList.add('hidden');
$('#mNew').onclick = () => { $('#saved').classList.add('hidden'); enterCamera(); };

/* ============================================================
   CAPA, CABEÇALHO E GERAIS
   ============================================================ */
$('#treeBtn').onclick = () => { audio(); sfx.chime(); enterCamera(); };
$('#camBack').onclick = () => { sfx.click(); cancelSession(); stopCamera(); show('cover'); };
$('#btnCancel').onclick = () => { sfx.click(); cancelSession(); };
$('#btnStart').onclick = () => runSession();
$('#camStage').addEventListener('click', e => { if (e.target.id === 'btnRetryCam') startCamera(); });
$$('.choice-btn').forEach(b => b.onclick = () => {
  sfx.click(); photoCount = +b.dataset.n;
  $$('.choice-btn').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', String(x === b)); }); buildThumbs();
});
$('#btnSound').onclick = () => {
  soundOn = !soundOn; try { localStorage.setItem('cabine-som', soundOn ? 'on' : 'off'); } catch (e) {} paintSoundBtn(); if (soundOn) sfx.click();
};
$('#btnFull').innerHTML = ICONS.full;
$('#btnFull').onclick = () => {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
};
if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) $('#btnFull').classList.add('hidden');

// imagens opcionais do cabeçalho (basta colocar os arquivos em assets/)
[['#cornerL'], ['#cornerR']].forEach(([s]) => { const i = $(s); const t = new Image(); t.onload = () => i.classList.remove('hidden'); t.src = i.getAttribute('src'); });
{ const i = $('#natalImg'), t = new Image(); t.onload = () => { i.classList.remove('hidden'); $('#natalTag').classList.add('hidden'); }; t.src = i.getAttribute('src'); }

window.addEventListener('pagehide', stopCamera);
document.addEventListener('visibilitychange', () => { if (document.hidden && currentScreen === 'camera' && !running) stopCamera(); });
new ResizeObserver(() => requestRender()).observe($('#previewCol'));
window.addEventListener('resize', requestRender);

/* ============================================================
   INICIALIZAÇÃO
   ============================================================ */
(async function init() {
  paintSoundBtn(); buildPanel(); buildThumbs();
  const jobs = [
    ...PAPERS.map(p => loadImg(p.src).then(i => { assets.papers[p.id] = i; })),
    ...STICKERS.map(s => loadImg(s.src).then(i => { assets.stickers[s.id] = i; })),
  ];
  try { await Promise.all(jobs); } catch (e) { console.error(e); toast('Alguns arquivos de imagem não foram encontrados.'); }
  await ensureFonts();
  window.__cabine = { get S() { return S; }, get photos() { return photos; }, enterEditor, renderPreview, renderFinal };
})();
})();
