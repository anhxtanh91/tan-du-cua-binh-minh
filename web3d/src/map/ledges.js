// Khấc giữa hai cốt đất: chỗ đổi cốt là vách đứng chia từng tầng đồi (như mép giữa đồi một tầng và đồi hai tầng), chỉ đường cái và lối vào khu mới là dốc vát.
// highland.js gọi một lần, sau khi nặn xong hình thế chung êm và trước khi terraces.js nâng các mặt bằng.
import { clamp, hash, nearest, noise, soft } from './field.js';
import { H, STEP, W, X0, Z0 } from './relief.js';

const N = W * H, near = (on) => nearest(on, W, H, STEP);
/** Mỗi bên của mép: thềm trải rộng nhất và hẹp nhất chừng này mét; RAMP: nửa chiều dài dốc lên một bậc, STEEP: dốc nhất bao nhiêu bậc mỗi ô; mảnh đất nhỏ hơn SCRAP ô thì nhập vào cốt quanh nó. */
export const TIGHT = 3.6;
const WIDE = 17, RAMP = 13, SCRAP = 60, STEEP = 0.24;

/**
 * Các tầng của một khấc cách nhau bao xa: chỗ trống thì thềm trải rộng, sát nhà, đường, nước, mép khác thì khép lại, đổi từ từ dọc theo mép.
 * src(k): ô mép gần nhất, d(k): cách mép (m), on(k): ô thuộc bên này, tight(k): vướng thì trả về số mét còn được dùng, không vướng thì 99. Trả về hàm k => bề rộng (m).
 */
export function room(src, d, on, tight) {
  const A = new Float32Array(N).fill(WIDE), put = (r, v) => { if (v < A[r]) A[r] = Math.max(TIGHT, v); }, gap = (a, b) => Math.hypot((a % W) - (b % W), Math.floor(a / W) - Math.floor(b / W)) * STEP;
  for (let k = 0; k < N - W; k++) {
    const r = src(k); if (r < 0 || d(k) > WIDE + 6 || !on(k)) continue;
    const t = tight(k); if (t < 90) put(r, t);
    for (const o of [1, W]) { const n = k + o, q = src(n); if (q >= 0 && on(n) && gap(r, q) > 1.5 * d(k) + 8) { put(r, d(k) - 2); put(q, d(n) - 2); } }      // giữa hai mép quay lưng vào nhau
  }
  for (const s of [1, -1]) for (let q = s > 0 ? W + 1 : N - W - 2; q > W && q < N - W; q += s) A[q] = Math.min(A[q], A[q - s] + 0.8, A[q - s * W] + 0.8, A[q - s * (W + 1)] + 1.13, A[q - s * (W - 1)] + 1.13);
  return (k) => { const x = X0 + (k % W) * STEP, z = Z0 + Math.floor(k / W) * STEP; return Math.max(TIGHT, A[src(k)] * (0.5 + 0.3 * soft(0.25, 0.75, noise(x, z, 46, 91)) + 0.2 * noise(x, z, 15, 92))); };
}
/** Mép thềm bo tròn từng múi như đá xếp: dời mép ra vào chừng này mét, w: bề rộng của thềm ở đó. */
export function lobe(k, w) {
  const x = (k % W) * STEP / 15, z = Math.floor(k / W) * STEP / 15, i = Math.floor(x), j = Math.floor(z); let m = 9;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) m = Math.min(m, Math.hypot(i + a + 0.2 + 0.6 * hash(i + a, j + b, 93) - x, j + b + 0.2 + 0.6 * hash(i + a, j + b, 94) - z));
  return (0.5 - m) * 9 * soft(TIGHT, 9, w);
}
/** Bậc (0..1) ở cách mép s mét khi bên trên rộng hi, bên dưới rộng lo. */
export const climb = (s, lo, hi) => clamp(0.5 + s / (2 * (s > 0 ? hi : lo)), 0, 1);
/** Số E của khấc ở đó (relief.js): thềm càng rộng thì vách phải càng mỏng so với bậc; ramp: 1 là dốc. */
export const grain = (s, lo, hi, ramp) => 0.5 + (0.5 + ((s > 0 ? hi : lo) / TIGHT - 1) / 4) * (1 - ramp);

/**
 * out: bậc của từng ô, còn đổi êm (sửa tại chỗ). hold(k): ô đã định cốt (nhà, làng, biển, nước), loose(k): ô nằm giữa hai cốt mà không được xén (sông xuôi dốc, cầu, đường đua, đồng cỏ),
 * keep(k): chỗ người, quái đứng, way(k): ô đường, lanes: khe vào khu {x, z}. Trả về S: cách khấc gần nhất (m, dương ở trên, -99: ở xa), E: kiểu vách (relief.js), R: thềm bên ấy rộng bao nhiêu.
 */
export function ledges(out, { hold, loose, keep, way, lanes }) {
  const base = Float32Array.from(out), fix = Uint8Array.from({ length: N }, (_, k) => (hold(k) ? 1 : 0)), four = [1, -1, W, -W], ok = (n) => n >= 0 && n < N;
  const blur = (t) => { const g = new Float32Array(N); for (let q = 0; q < t; q++) for (const o of [1, W]) { g.set(base); for (let k = W; k < N - W; k++) if (!fix[k]) base[k] = (g[k - o] + 2 * g[k] + g[k + o]) / 4; } };
  blur(8);
  const clumps = (same) => { const id = new Uint8Array(N), all = []; for (let k = 0; k < N; k++) if (!id[k] && same(k, k)) { const l = [k]; id[k] = 1; for (let q = 0; q < l.length; q++) for (const o of four) { const n = l[q] + o; if (ok(n) && !id[n] && same(l[q], n)) { id[n] = 1; l.push(n); } } all.push(l); } return all; };
  // chỗ người, quái đứng nằm trọn trên một cốt
  for (const l of clumps((a, n) => keep(n) && !fix[n])) if (l.length < 150) { const h = Math.round(l.reduce((s, k) => s + base[k], 0) / l.length); for (const k of l) { base[k] = h; fix[k] = 1; } }
  blur(3);
  // mảnh lẻ nhập vào cốt bên cạnh
  const lev = Int8Array.from(base, Math.round);
  for (let q = 0; q < 2; q++) for (const l of clumps((a, n) => lev[a] === lev[n])) if (l.length < SCRAP && !l.some((k) => fix[k])) {
    const by = new Map(); for (const k of l) for (const o of four) if (ok(k + o) && lev[k + o] !== lev[k]) by.set(lev[k + o], (by.get(lev[k + o]) ?? 0) + 1);
    const to = [...by].sort((a, b) => b[1] - a[1])[0]?.[0]; if (to !== undefined) for (const k of l) { lev[k] = to; base[k] = to; }
  }
  // khoảng cách có dấu tới khấc: đếm theo ô cho chắc, chỉnh theo độ nghiêng của hình thế cho mép lượn mượt
  const rim = near((k) => four.some((o) => ok(k + o) && lev[k + o] !== lev[k])), S = new Float32Array(N).fill(-99), E = new Float32Array(N).fill(0.5), R = new Float32Array(N);
  const lane = near(way).d, gate = new Float32Array(N).fill(99), line = Float32Array.from(lane);
  for (const q of lanes) {      // khe vào khu: dốc đi thẳng góc với khấc
    const c = clamp(Math.round((q.z - Z0) / STEP), 1, H - 2) * W + clamp(Math.round((q.x - X0) / STEP), 1, W - 2), k = rim.src[c];
    if (rim.d[c] > 26) continue;
    let gx = base[k + 1] - base[k - 1], gz = base[k + W] - base[k - W]; const e = Math.hypot(gx, gz) || 1, x = X0 + (k % W) * STEP, z = Z0 + Math.floor(k / W) * STEP; gx /= e; gz /= e;
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const n = k + j * W + i, u = i * STEP, v = j * STEP; if (ok(n)) gate[n] = Math.min(gate[n], Math.hypot(u, v) > 36 ? 99 : Math.abs(u * gz - v * gx)); }
  }
  for (let k = 0; k < N; k++) line[k] = Math.min(lane[k], gate[k]);
  const free = near(loose).d, solid = (k) => (hold(k) || keep(k) ? rim.d[k] - 2 : lane[k] < 3 && lane[rim.src[k]] > 9 ? rim.d[k] - 5 : 99), high = new Uint8Array(N);
  for (let k = W; k < N - W; k++) if (rim.d[k] < 24) { const r = rim.src[k]; high[k] = four.some((o) => ok(r + o) && lev[r + o] < lev[k]) ? 1 : 0; }
  const src = (k) => rim.src[k], dist = (k) => rim.d[k], over = room(src, dist, (k) => high[k], solid), under = room(src, dist, (k) => !high[k], solid);
  for (let k = W; k < N - W; k++) {
    const d = rim.d[k], r = rim.src[k], m = 1 - soft(8, 20, free[k]); let y = lev[k];
    if (r >= 0 && d < 24) {
      let other = lev[k]; for (const o of [...four, 0]) if (lev[r + o] !== lev[k]) { other = lev[r + o]; break; }
      const up = lev[k] > other ? 1 : -1, mid = (lev[k] + other) / 2, g = Math.max(0.01, Math.hypot(base[k + 1] - base[k - 1], base[k + W] - base[k - W]) / (2 * STEP));
      S[k] = up * clamp((up * (base[k] - mid)) / g, Math.max(0.2, d - 1), d + 3);
      if (Math.abs(lev[k] - other) > 1) S[k] = up * (d + 2);
      const w = soft(0.25, 0.6, 1 - soft(3, 9, Math.min(line[k], line[r]))), a = under(k), b = over(k), lo = Math.max(a, RAMP * w), hi = Math.max(b, RAMP * w), s = S[k] + lobe(k, Math.min(a, b)) * (1 - w);
      y = Math.min(lev[k], other) + climb(s, lo, hi) * Math.abs(lev[k] - other); E[k] = grain(s, lo, hi, Math.max(w, m)); R[k] = up > 0 ? hi : lo;
    }
    out[k] = y + (out[k] - y) * m;
  }
  // đường leo liền mấy khấc sát nhau: chia đều độ cao dọc theo dốc
  const slopes = []; for (let k = W; k < N - W; k++) if (S[k] > -98 && E[k] < 0.62) slopes.push(k);
  const on = new Uint8Array(N); for (const k of slopes) on[k] = hold(k) ? 1 : 2;
  for (let q = 0; q < 160; q++) { let more = false; for (const k of slopes) for (const o of [1, W]) { const n = k + o; if (!on[n] || on[k] + on[n] < 3) continue; const v = out[n] - out[k], x = Math.abs(v) - STEEP; if (x <= 0) continue; more = true; const t = Math.sign(v) * x / (on[k] + on[n] - 2); if (on[k] > 1) out[k] += t; if (on[n] > 1) out[n] -= t; } if (!more) break; }
  return { S, E, R, lev };
}
