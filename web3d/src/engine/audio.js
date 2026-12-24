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
