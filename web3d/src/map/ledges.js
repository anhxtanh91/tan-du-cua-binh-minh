// Khấc giữa hai cốt đất: chỗ đổi cốt là vách đứng chia từng tầng đồi (như mép giữa đồi một tầng và đồi hai tầng), chỉ đường cái và lối vào khu mới là dốc vát.
// highland.js gọi một lần, sau khi nặn xong hình thế chung êm và trước khi terraces.js nâng các mặt bằng.
import { clamp, nearest, soft } from './field.js';
import { H, STEP, W, X0, Z0 } from './relief.js';

const N = W * H, near = (on) => nearest(on, W, H, STEP);
/** Bề ngang của khấc ba tầng và của dốc lên một bậc (m); mảnh đất nhỏ hơn chừng này ô thì nhập vào cốt quanh nó. */
export const NOTCH = 7.2;
const SLOPE = 26, SCRAP = 60;

/**
 * out: bậc của từng ô, còn đổi êm (sửa tại chỗ). hold(k): ô đã định cốt (nhà, làng, biển, nước), loose(k): ô nằm giữa hai cốt mà không được xén (sông xuôi dốc, cầu, đường đua, đồng cỏ),
 * keep(k): chỗ người, quái đứng, way(k): ô đường, lanes: khe vào khu {x, z}. Trả về S: cách khấc gần nhất (m, dương ở trên, -99: ở xa) và ramp: 0 khấc, 1 dốc.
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
  const rim = near((k) => four.some((o) => ok(k + o) && lev[k + o] !== lev[k])), S = new Float32Array(N).fill(-99), to = new Int8Array(N), ramp = new Float32Array(N);
  const lane = near(way).d, gate = new Float32Array(N).fill(99), line = Float32Array.from(lane);
  for (const q of lanes) {      // khe vào khu: dốc đi thẳng góc với khấc
    const c = clamp(Math.round((q.z - Z0) / STEP), 1, H - 2) * W + clamp(Math.round((q.x - X0) / STEP), 1, W - 2), k = rim.src[c];
    if (rim.d[c] > 26) continue;
    let gx = base[k + 1] - base[k - 1], gz = base[k + W] - base[k - W]; const e = Math.hypot(gx, gz) || 1, x = X0 + (k % W) * STEP, z = Z0 + Math.floor(k / W) * STEP; gx /= e; gz /= e;
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const n = k + j * W + i, u = i * STEP, v = j * STEP; if (ok(n)) gate[n] = Math.min(gate[n], Math.hypot(u, v) > 36 ? 99 : Math.abs(u * gz - v * gx)); }
  }
  for (let k = 0; k < N; k++) line[k] = Math.min(lane[k], gate[k]);
  const free = near(loose).d;
  for (let k = W; k < N - W; k++) {
    const d = rim.d[k], r = rim.src[k], m = 1 - soft(8, 20, free[k]); let y = lev[k];
    if (r >= 0 && d < 24) {
      let other = lev[k]; for (const o of [...four, 0]) if (lev[r + o] !== lev[k]) { other = lev[r + o]; break; }
      const up = lev[k] > other ? 1 : -1, mid = (lev[k] + other) / 2, g = Math.max(0.01, Math.hypot(base[k + 1] - base[k - 1], base[k + W] - base[k - W]) / (2 * STEP));
      S[k] = up * clamp((up * (base[k] - mid)) / g, Math.max(0.2, d - 1), d + 3);
      if (Math.abs(lev[k] - other) > 1) S[k] = up * (d + 2);
      const w = (ramp[k] = soft(0.25, 0.6, 1 - soft(3, 9, Math.min(line[k], line[r])))), long = NOTCH + (SLOPE - NOTCH) * w;
      y = mid + up * Math.min(Math.abs(lev[k] - other) / 2, (Math.abs(S[k]) * Math.abs(lev[k] - other)) / long);
    }
    out[k] = y + (out[k] - y) * m; ramp[k] = Math.max(ramp[k], m);
  }
  return { S, ramp, lev };
}
