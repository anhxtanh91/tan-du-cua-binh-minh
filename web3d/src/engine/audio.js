// Âm thanh bằng WebAudio: tải trước file wav/ogg, phát một lần hoặc lặp, chỉnh âm lượng (dB) và cao độ.
import { BASE } from '../materials.js';

// luồng tính nền (map/planWorker.js) cũng nạp tới file này mà không có âm thanh
const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext, ctx = Ctx ? new Ctx() : null;
const master = ctx?.createGain();
master?.connect(ctx.destination);
const buffers = new Map();

// Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím / chuột lần đầu.
const resume = () => { if (ctx.state !== 'running') ctx.resume(); };
addEventListener('keydown', resume);
addEventListener('mousedown', resume);
for (const t of ['touchstart', 'touchend', 'pointerup']) addEventListener(t, resume, true);      // điện thoại chỉ cho phát tiếng lúc nhấc ngón tay; iOS còn tắt tiếng khi chuyển qua ứng dụng khác

const dbToGain = (db) => Math.pow(10, db / 20);

/** Âm lượng chung 0..1. */
export function setVolume(v) { master.gain.value = v; }

export async function loadSounds(paths) {
  await Promise.all(paths.map(async (p) => {
    if (buffers.has(p)) return;
    try {
      const r = await fetch(BASE + p);
      const b = await ctx.decodeAudioData(await r.arrayBuffer());
      buffers.set(p, b);
    } catch (e) { console.warn('không tải được âm thanh', p, e); }
  }));
}

export function play(path, db = 0, pitch = 1) {
  const b = buffers.get(path);
  if (!b) return null;
  const src = ctx.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = pitch;
  const g = ctx.createGain();
  g.gain.value = dbToGain(db);
  src.connect(g).connect(master);
  src.start();
  return src;
}

/** Âm thanh lặp có thể dừng / đổi cao độ / mờ dần. */
export class Loop {
  constructor(path, db = 0) { this.path = path; this.db = db; this.src = null; this.gain = null; }
  play() {
    if (this.src) return;
    const b = buffers.get(this.path);
    if (!b) return;
    this.src = ctx.createBufferSource();
    this.src.buffer = b;
    this.src.loop = true;
    this.gain = ctx.createGain();
    this.gain.gain.value = dbToGain(this.db);
    this.src.connect(this.gain).connect(master);
    this.src.start();
  }
  set pitch(p) { if (this.src) this.src.playbackRate.value = p; }
  volume(db, fade = 0.5) {
    this.db = db;
    if (this.gain) this.gain.gain.linearRampToValueAtTime(dbToGain(db), ctx.currentTime + fade);
  }
  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* đã dừng */ } this.src = null; } }
}

let swish;
/** Tiếng lá bị phạt: tiếng ồn ngắn lọc cao, hai nhịp sột soạt. */
export function rustle(k = 1) {
  if (ctx.state !== 'running') return;
  if (!swish) {
    const n = Math.floor(ctx.sampleRate * 0.32), d = (swish = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / n, crackle = Math.random() < 0.02 ? 1.6 : 0.7;
      d[i] = (Math.random() * 2 - 1) * crackle * (Math.exp(-((t - 0.12) ** 2) / 0.006) + 0.55 * Math.exp(-((t - 0.45) ** 2) / 0.02));
    }
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = swish; src.playbackRate.value = 0.9 + Math.random() * 0.3;
  f.type = 'bandpass'; f.frequency.value = 3600; f.Q.value = 0.6;
  g.gain.value = 0.32 * k;
  src.connect(f).connect(g).connect(master);
  src.start();
}

/** Tiếng mưa: tiếng ồn lặp, thêm tiếng lộp bộp; k 0..1 độ nặng hạt, inside: nghe qua mái nhà. */
export class RainSound {
  set(k, inside = false) {
    if (ctx.state !== 'running') return;
    if (!this.src) {
      if (k < 0.01) return;
      const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      let drop = 0;
      for (let i = 0; i < n; i++) { if (Math.random() < 0.0016) drop = 0.5 + Math.random() * 0.5; drop *= 0.985; d[i] = (Math.random() * 2 - 1) * (0.24 + drop * 0.6); }
      for (let i = 0, m = ctx.sampleRate / 5; i < m; i++) d[i] = d[i] * (i / m) + d[n - 1 - i] * (1 - i / m);   // nối vòng êm
      this.src = ctx.createBufferSource(); this.src.buffer = b; this.src.loop = true;
      this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 6000;
      this.hp = ctx.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 350;
      this.gain = ctx.createGain(); this.gain.gain.value = 0;
      this.src.connect(this.lp).connect(this.hp).connect(this.gain).connect(master);
      this.src.start();
    }
    this.gain.gain.setTargetAtTime(k * (inside ? 0.12 : 0.26), ctx.currentTime, 0.4);
    this.lp.frequency.setTargetAtTime(inside ? 700 : 3500 + 3500 * k, ctx.currentTime, 0.3);
    if (k < 0.01 && (this.quiet = (this.quiet ?? 0) + 1) > 240) this.stop(); else if (k >= 0.01) this.quiet = 0;
  }
  stop() { if (this.src) { this.src.stop(); this.src.disconnect(); this.gain.disconnect(); this.src = null; this.quiet = 0; } }
}

/** Tiếng sóng biển: tiếng ồn trầm phập phồng theo nhịp sóng (beat 0..1). */
export class SurfSound {
  set(k, beat) {
    if (ctx.state !== 'running') return;
    if (!this.src) {
      if (k < 0.01) return;
      const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      let low = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.08; d[i] = low * 2.2 + w * 0.16; }
      for (let i = 0, m = ctx.sampleRate / 4; i < m; i++) d[i] = d[i] * (i / m) + d[n - 1 - i] * (1 - i / m);
      this.src = ctx.createBufferSource(); this.src.buffer = b; this.src.loop = true;
      this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900;
      this.gain = ctx.createGain(); this.gain.gain.value = 0;
      this.src.connect(this.lp).connect(this.gain).connect(master);
      this.src.start();
    }
    if (k < 0.01) { this.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3); if ((this.quiet = (this.quiet ?? 0) + 1) > 240) this.stop(); return; }
    this.quiet = 0;
    this.gain.gain.setTargetAtTime(k * k * (0.10 + 0.24 * beat), ctx.currentTime, 0.25);
    this.lp.frequency.setTargetAtTime(600 + 2600 * beat * beat, ctx.currentTime, 0.25);
  }
  stop() { if (this.src) { this.src.stop(); this.src.disconnect(); this.gain.disconnect(); this.src = null; this.quiet = 0; } }
}

/** Sấm: near 1 là nổ ngay cạnh (tiếng rách rồi rền), 0 là ầm ì từ xa. */
export function thunder(near = 0, vol = 1) {
  if (ctx.state !== 'running') return;
  const T = 2.6 + Math.random() * 1.8, n = Math.floor(ctx.sampleRate * T), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  const rolls = Array.from({ length: 5 }, (_, i) => [i * 0.42 + Math.random() * 0.3, 0.35 + Math.random() * 0.65]);
  let low = 0;
  for (let i = 0; i < n; i++) {
    const t = i / ctx.sampleRate, w = Math.random() * 2 - 1;
    low += (w - low) * 0.022;                                   // phần rền trầm
    let e = 0;
    for (const [a, v] of rolls) if (t > a) e += v * Math.min(1, (t - a) * 14) * Math.exp(-(t - a) * 2.6);
    const crack = near * Math.exp(-t * 9) * (Math.random() < 0.35 ? 1 : 0.25);
    d[i] = (low * 5.5 * e + w * crack * 0.8) * Math.min(1, (T - t) * 2);
  }
  const src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  src.buffer = b;
  f.type = 'lowpass'; f.frequency.value = 500 + near * 6500;
  g.gain.value = (0.35 + near * 0.45) * vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

const shots = {};
/** Tiếng ngắn của hải chiến. kind: 'gun' đại bác, 'hit' đạn vỡ ván, 'splash' đạn rơi xuống nước; vol 0..1. */
export function seaShot(kind, vol = 1) {
  if (ctx.state !== 'running' || vol < 0.02) return;
  const [T, make] = { gun: [1.5, (t, w, l) => l * 9 * Math.exp(-t * 4.2) + w * 0.9 * Math.exp(-t * 38) + Math.sin(2 * Math.PI * (58 - 16 * t) * t) * 0.7 * Math.exp(-t * 7)], hit: [0.9, (t, w, l) => (Math.random() < 0.2 ? w : 0) * Math.exp(-t * 7) + w * 0.6 * Math.exp(-t * 30) + l * 5 * Math.exp(-t * 9)], splash: [1, (t, w) => w * 0.4 * Math.min(1, t * 18) * Math.exp(-t * 5)],
    // hải âu: ba tiếng kêu tuột giọng
    gull: [1.3, (t) => { const n = Math.floor(t / 0.42), q = t - n * 0.42, f = (1500 - n * 130) * q - 900 * q * q; return n > 2 || q > 0.34 ? 0 : (Math.sin(2 * Math.PI * f) + 0.5 * Math.sin(2 * Math.PI * 2 * f) + 0.3 * Math.sin(2 * Math.PI * 3 * f)) * 0.3 * Math.min(1, q * 25) * Math.min(1, (0.34 - q) * 9); }] }[kind];
  if (!shots[kind]) {
    const n = Math.floor(ctx.sampleRate * T), d = (shots[kind] = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0);
    let low = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.03; d[i] = make(i / ctx.sampleRate, w, low); }
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = shots[kind]; src.playbackRate.value = 0.85 + Math.random() * 0.3;
  f.type = 'lowpass'; f.frequency.value = kind === 'gull' ? 5200 : kind === 'splash' ? 2600 : 1400 + 5000 * vol;
  g.gain.value = 0.5 * vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

const horse = {};
/** Tiếng của ngựa và trường đua. kind: 'hoof' một nhịp vó, 'neigh' hí, 'snort' phì, 'whistle' huýt sáo gọi, 'crowd' khán đài reo, 'beep' đếm ngược, 'go' xuất phát. */
export function horseSound(kind, vol = 1, pitch = 1) {
  if (ctx.state !== 'running' || vol < 0.02) return;
  const saw = (p) => 2 * (p - Math.floor(p + 0.5)), PI2 = 2 * Math.PI;
  const [T, make, cut] = {
    hoof: [0.13, (t, w, l) => l * 7 * Math.exp(-t * 34) + Math.sin(PI2 * (120 - 380 * t) * t) * 0.8 * Math.exp(-t * 42) + w * 0.14 * Math.exp(-t * 70), 1300],
    // hí: giọng cao rung, tuột dần
    neigh: [1.25, (t, w, l, s) => { const f = (930 - 430 * t + 120 * Math.sin(t * 5)) * (1 + 0.07 * Math.sin(PI2 * 13 * t)); s.p += f / ctx.sampleRate; return (saw(s.p) * 0.42 + Math.sin(PI2 * s.p * 2) * 0.24 + w * 0.12) * (0.62 + 0.38 * Math.sin(PI2 * 13 * t)) * Math.min(1, t * 16) * Math.min(1, (1.25 - t) * 2.6); }, 3000],
    snort: [0.5, (t, w) => w * (0.5 + 0.5 * Math.sin(PI2 * 27 * t)) * Math.min(1, t * 30) * Math.exp(-t * 6) * 0.8, 1500],
    whistle: [0.75, (t, w, l, s) => { const q = t < 0.3 ? t / 0.3 : (t - 0.36) / 0.39, f = t < 0.3 ? 1500 + 700 * q : 2300 - 500 * Math.abs(q - 0.4); s.p += f / ctx.sampleRate; return t > 0.3 && t < 0.36 ? 0 : (Math.sin(PI2 * s.p) * 0.5 + w * 0.04) * Math.min(1, Math.min(q, 1 - q) * 9); }, 6000],
    crowd: [2.8, (t, w, l, s) => { s.b = (s.b ?? 0) + (w - (s.b ?? 0)) * 0.22; return (s.b * 1.7 + l * 1.5) * (0.62 + 0.24 * Math.sin(t * 9) * Math.sin(t * 5.3)) * Math.min(1, t * 2.6) * Math.min(1, (2.8 - t) * 0.9); }, 2300],
    beep: [0.22, (t) => Math.sign(Math.sin(PI2 * 523 * t)) * 0.2 * Math.exp(-t * 9), 3500], go: [0.6, (t) => Math.sign(Math.sin(PI2 * 1046 * t)) * 0.2 * Math.exp(-t * 4), 4500],
  }[kind];
  if (!horse[kind]) {
    const n = Math.floor(ctx.sampleRate * T), d = (horse[kind] = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0), s = { p: 0 };
    let low = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.05; d[i] = make(i / ctx.sampleRate, w, low, s); }
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = horse[kind]; src.playbackRate.value = pitch * (kind === 'hoof' ? 0.85 + Math.random() * 0.3 : 1);
  f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = 0.45 * vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

const foley = {};
/** Âm thanh diễn cảnh Chương 3 (WebAudio tổng hợp): chop, treeFall, stone, slap, bowDraw, arrow, ember, blood, cloth, paper, chime, woodSlam, memory, thud, step, hornWave. */
export function filmSound(kind, vol = 1, pitch = 1) {
  if (!ctx || ctx.state !== 'running' || vol < 0.02) return;
  const PI2 = 2 * Math.PI;
  const spec = {
    chop: [0.22, (t, w, l) => (Math.sin(PI2 * (145 - 95 * t) * t) * 0.75 * Math.exp(-t * 28) + w * 0.65 * Math.exp(-t * 44) + l * 3.2 * Math.exp(-t * 22)), 2400],
    treeFall: [1.9, (t, w, l) => { const crack = t < 0.55 ? w * 0.65 * Math.exp(-((t - 0.12) ** 2) / 0.004) + Math.sin(PI2 * (90 - 40 * t) * t) * 0.35 * Math.exp(-t * 5) : 0; const crash = t > 0.62 ? (l * 7 * Math.exp(-(t - 0.62) * 3.4) + w * 0.45 * Math.exp(-(t - 0.62) * 8) + Math.sin(PI2 * 44 * (t - 0.62)) * 0.8 * Math.exp(-(t - 0.62) * 4.5)) : 0; return crack + crash; }, 1600],
    stone: [0.22, (t, w, l) => w * 0.9 * Math.exp(-t * 45) + l * 4 * Math.exp(-t * 24) + Math.sin(PI2 * (230 - 150 * t) * t) * 0.5 * Math.exp(-t * 32), 3200],
    slap: [0.16, (t, w) => (w * 0.95 * Math.exp(-t * 58) + Math.sin(PI2 * (380 - 240 * t) * t) * 0.35 * Math.exp(-t * 40)), 4800],
    bowDraw: [0.46, (t, w) => (Math.sin(PI2 * (135 + 65 * t) * t + 0.6 * Math.sin(PI2 * 18 * t)) * 0.18 + w * 0.16 * (0.5 + 0.5 * Math.sin(PI2 * 22 * t))) * Math.min(1, t * 14) * Math.min(1, (0.46 - t) * 5), 2100],
    arrow: [0.3, (t, w) => (Math.sin(PI2 * (460 - 280 * t) * t) * 0.35 * Math.exp(-t * 16) + w * 0.7 * Math.min(1, t * 26) * Math.exp(-t * 14)), 5400],
    ember: [0.55, (t, w) => (w * (0.28 + 0.32 * (Math.random() < 0.03 ? 1.8 : 0.7)) * Math.min(1, t * 16) * Math.exp(-t * 4.6) + Math.sin(PI2 * (520 + 210 * t) * t) * 0.09 * Math.exp(-t * 6)), 4200],
    blood: [0.28, (t, w, l) => l * 2.5 * Math.exp(-t * 18) + w * 0.5 * Math.exp(-t * 30) + Math.sin(PI2 * (180 + 260 * t) * t) * 0.14 * Math.exp(-t * 16), 2200],
    cloth: [0.32, (t, w) => w * 0.42 * Math.sin(Math.PI * Math.min(1, t / 0.32)) * (0.65 + 0.35 * Math.sin(PI2 * 9 * t)), 1600],
    paper: [0.34, (t, w) => w * 0.48 * (Math.exp(-((t - 0.08) ** 2) / 0.004) + 0.7 * Math.exp(-((t - 0.22) ** 2) / 0.006)), 4800],
    chime: [1.8, (t) => (Math.sin(PI2 * 659 * t) * 0.32 + Math.sin(PI2 * 988 * t) * 0.2 + Math.sin(PI2 * 1318 * t) * 0.14) * Math.min(1, t * 35) * Math.exp(-t * 2.1), 6200],
    woodSlam: [0.42, (t, w, l) => l * 9.5 * Math.exp(-t * 12) + Math.sin(PI2 * (92 - 48 * t) * t) * 0.9 * Math.exp(-t * 16) + w * 0.45 * Math.exp(-t * 26), 1200],
    memory: [2.2, (t, w) => (Math.sin(PI2 * 392 * t) * 0.22 + Math.sin(PI2 * 587 * t) * 0.16 + Math.sin(PI2 * 784 * t) * 0.12 + w * 0.06) * Math.min(1, t * 2.2) * Math.exp(-t * 1.15), 3400],
    thud: [0.28, (t, w, l) => l * 7.2 * Math.exp(-t * 22) + Math.sin(PI2 * (76 - 38 * t) * t) * 0.85 * Math.exp(-t * 26) + w * 0.25 * Math.exp(-t * 48), 900],
    step: [0.11, (t, w, l) => l * 3.8 * Math.exp(-t * 36) + w * 0.22 * Math.exp(-t * 50), 950],
    hornWave: [2.0, (t, w) => { const f = 146 - 14 * t + 3 * Math.sin(PI2 * 3.5 * t); return (Math.sin(PI2 * f * t) * 0.42 + Math.sin(PI2 * f * 2 * t) * 0.25 + Math.sin(PI2 * f * 3 * t) * 0.14 + w * 0.05) * Math.min(1, t * 5) * Math.min(1, (2.0 - t) * 1.2); }, 1100],
  }[kind];
  if (!spec) return;
  const [T, make, cut] = spec;
  if (!foley[kind]) {
    const n = Math.floor(ctx.sampleRate * T), d = (foley[kind] = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0);
    let low = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.04; d[i] = Math.max(-1, Math.min(1, make(i / ctx.sampleRate, w, low))); }
  }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = foley[kind];
  src.playbackRate.value = pitch * (kind === 'step' || kind === 'chop' ? 0.9 + Math.random() * 0.2 : 1);
  f.type = 'lowpass'; f.frequency.value = cut;
  g.gain.value = 0.42 * vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}
