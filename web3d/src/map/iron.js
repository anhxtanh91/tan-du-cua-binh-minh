// Dãy Iron-Soul: sống núi chạy bắc nam giữa kinh đô Aurelia và vùng cảng Aethelport, hai đầu để trống cho người đi qua.
// Chỉ sinh các nét cọ núi [x, z, bán kính, độ cao, đất gốc]; nét nào rồi cũng nằm trong JSON bản đồ nên sửa, xoá được bằng F2.
import { curve } from './turn.js';

const SPINE = curve([[1700, -1690], [1770, -1450], [1660, -1180], [1735, -900], [1655, -640], [1725, -400], [1690, -190]]);
export function ironSoul() {
  let s = 1912; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, out = [];
  const put = (x, z, r, h) => out.push(+x.toFixed(1), +z.toFixed(1), +r.toFixed(1), +Math.min(39, h).toFixed(1), 0);
  let run = 0, arm = 60, side = 1;
  const at = [0]; SPINE.forEach((p, i) => { if (i) at.push(at[i - 1] + Math.hypot(p[0] - SPINE[i - 1][0], p[1] - SPINE[i - 1][1])); });
  const L = at.at(-1);
  for (let i = 1; i + 1 < SPINE.length; i++) {
    if (at[i] < run) continue;
    run = at[i] + 14;
    const [x, z] = SPINE[i], a = SPINE[i - 1], b = SPINE[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    const k = Math.min(1, 0.3 + Math.min(at[i], L - at[i]) / 150) * (0.78 + 0.2 * Math.sin(at[i] * 0.017) + 0.12 * Math.sin(at[i] * 0.049 + 1)), w = (o) => o * (0.7 + 0.3 * k);
    put(x + (rnd() - 0.5) * 16, z + (rnd() - 0.5) * 8, 38 + rnd() * 12, 39 * k * (0.7 + 0.3 * rnd()));
    for (const e of [-1, 1]) for (const [o, h, r] of [[27, 26, 32], [55, 16, 30], [84, 9, 27]]) { const q = e * w(o + (rnd() - 0.5) * 24), t = (rnd() - 0.5) * 16; put(x + nx * q - nz * t, z + nz * q + nx * t, r + rnd() * 6, h * k * (0.6 + rnd() * 0.7)); }
    // nhánh núi toả ra hai bên, gốc rộng rồi thon và thấp dần, cuối nhánh là đồi đá thấp
    if (at[i] > arm && L - at[i] > 90) {
      arm = at[i] + 70 + rnd() * 130; side = rnd() < 0.72 ? -side : side;
      const far = 90 + rnd() * 130, bend = (rnd() - 0.5) * 1.3, high = 18 + rnd() * 12;
      for (let o = 50; o < far + 50; o += 15) { const t = 1 - (o - 50) / far, v = bend * (o - 50) + 9 * Math.sin(o * 0.06 + i); if (t < 0.12) break; for (const e of [-1, 1]) put(x + nx * side * o - nz * (v + e * 15 * t * rnd()), z + nz * side * o + nx * (v + e * 15 * t * rnd()), 24 + 20 * t + rnd() * 6, (5 + high * t) * k * (0.75 + rnd() * 0.5)); }
    }
    // đồi đá rải rác dưới chân
    if (rnd() < 0.3) { const e = rnd() < 0.5 ? -1 : 1, o = 115 + rnd() * 75, r = 16 + rnd() * 18; for (let n = 0; n < 3; n++) put(x + nx * e * o + (rnd() - 0.5) * r * 1.6, z + nz * e * o + (rnd() - 0.5) * r * 1.6, r, 4 + rnd() * 7); }
  }
  return out;
}
