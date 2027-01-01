// Nền của thành phố: trong tường thì phẳng lì trên một cốt, ra ngoài tường thì vuốt êm về mặt đất sẵn có. Không thì khấc của đất cắt ngang phố, lề đường và góc bến, đồ đạc nửa chìm nửa nổi.
// Chỉ đặt vào lúc trải độ cao (relief.js), bản đồ lưu không đổi; dời thành phố đi thì đất chỗ cũ trở lại như trước.
import { FINE, X0, Z0, relief } from './relief.js';
import { CELL } from './terrain.js';

const IN = 1.5, RING = 14;      // phẳng tới ngoài mép thành chừng này mét, rồi vuốt trong RING mét
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Nền của một thành phố: x, z chỗ đứng; A, B nửa rộng, nửa sâu; edge: cách mép thành. T: địa hình. null nếu đất ở đó đã phẳng sẵn. */
function plate({ x: X, z: Z, A, B, edge }, T) {
  const R = IN + RING + FINE, box = [X - A - R, Z - B - R, X + A + R, Z + B + R], town = [], ring = [], deep = [];
  for (let j = Math.ceil((box[1] - Z0) / FINE); j <= (box[3] - Z0) / FINE; j++) for (let i = Math.ceil((box[0] - X0) / FINE); i <= (box[2] - X0) / FINE; i++) {
    const x = X0 + i * FINE, z = Z0 + j * FINE, e = edge(X - x, z - Z);
    if (e > IN + RING || T.get(Math.round(x / CELL), Math.round(z / CELL))?.q !== undefined) continue;      // biển thì để yên
    const q = [i, j, relief.raw(x, z), (e - IN) / RING];
    (e > IN ? ring : town).push(q);
    if (e < -4) deep.push(q);
  }
  if (!deep.length) return null;
  const mid = deep.sort((a, b) => a[2] - b[2])[deep.length >> 1], at = mid[2], odd = town.filter((q) => Math.abs(q[2] - at) > 0.03);
  if (!odd.length) return null;
  // ngoài tường chỉ đổi độ cao của đất ngay cạnh chỗ vừa san
  const nodes = town.map(([i, j]) => [i, j, 0, at]);
  for (const [i, j, y, w] of ring) {
    let d = 1e9;
    for (const o of odd) { const q = (o[0] - i) ** 2 + (o[1] - j) ** 2; if (q < d) d = q; }
    nodes.push([i, j, smooth(w), at + (y - at) * smooth(Math.max(w, (Math.sqrt(d) * FINE - 2) / (RING * 1.3)))]);
  }
  // các ô 8 m có đất bị đổi: thảm cỏ phải trải dày ở đó (relief.rough)
  const moved = new Set();
  for (const [i, j, , y] of nodes) if (Math.abs(y - relief.raw(X0 + i * FINE, Z0 + j * FINE)) > 0.03) moved.add((j >> 2) * 65536 + (i >> 2));
  return { box, mid: [mid[0], mid[1]], nodes, moved };
}

/** Kê lại nền cho mọi thành phố sau khi nạp bản đồ hay dời phố. */
export function bed(towns, T) {
  if (!relief.f) return;
  const on = relief.at[1];
  relief.at[1] = 1;      // Kael đang trong nhà thì độ cao tạm tắt
  const old = relief.plates, now = towns.map((t) => plate(t, T)).filter(Boolean);
  relief.at[1] = on;
  relief.plates = now;
  for (const { box } of [...old, ...now]) relief.bake(box);
}
