// Âm thanh bằng WebAudio: tải trước file wav/ogg, phát một lần hoặc lặp, chỉnh âm lượng (dB) và cao độ.
import { BASE } from '../materials.js';

const ctx = new (window.AudioContext || window.webkitAudioContext)();
const master = ctx.createGain();
master.connect(ctx.destination);
const buffers = new Map();

// Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm phím / chuột lần đầu.
const resume = () => { if (ctx.state !== 'running') ctx.resume(); };
addEventListener('keydown', resume);
addEventListener('mousedown', resume);
addEventListener('touchstart', resume);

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
