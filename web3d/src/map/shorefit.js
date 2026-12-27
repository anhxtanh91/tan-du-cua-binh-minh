// Làng đứng trên mặt biển (Bến Thuyền Gió) mang theo bờ của nó. Ở chỗ mặc định bờ có sẵn đã khớp, chỉ rải thêm cát; dời đi nơi khác thì khoét vịnh, đắp bãi ngay chỗ đó.
import { BARE, CELL, WATER, coat, cover } from './terrain.js';
import { LAND } from './frontier.js';
import { BEACH, FAR, SEA, seaBed, shapeSea } from './sea.js';

const SAND = 3, RIM = 5;
/** Vùng đất, biển làng chiếm. Trong lòng (d = 0) thì khoét lại; vành RIM mét quanh nó chỉ rải cát, biển ở đó là của người chơi hay của bờ có sẵn. */
export const inBay = ({ edge }, t, x, z, d = RIM) => edge(t.x - x, z - t.z) < d;

/** T: địa hình; t: {x, z, tâm làng}; plan: {A, B, edge, shore, sand}; home: đang ở chỗ mặc định. */
export function fitShore(T, t, { A, B, edge, shore, sand, QUAY }, home) {
  if (QUAY && home) return;                 // bờ có sẵn đã uốn theo bến (south.js)
  const r = RIM + 1, box = [t.x - A - r, t.z - B - r, t.x + A + r, t.z + B + r].map((v) => Math.round(v / CELL)), full = BARE.map((_, i) => (i === SAND ? 1 : 0));
  for (let iz = box[1]; iz <= box[3]; iz++) for (let ix = box[0]; ix <= box[2]; ix++) {
    // mặt bằng của làng lật trái phải so với toạ độ bản đồ (townsite.js)
    const x = t.x - ix * CELL, z = iz * CELL - t.z, e = edge(x, z);
    if (e > r - 1 || ix * CELL < LAND.x0) continue;
    const s = shore(x, z), v = T.get(ix, iz), sea = v?.q !== undefined;
    if (!home && e < 0 && s > 0) { const q = Math.min(FAR, s); T.set(ix, iz, { d: -seaBed(q), b: 0, w: q > BEACH + 0.01, s: SEA, q, p: full }); continue; }
    if ((sea && (home || e >= 0)) || QUAY) continue;
    // cát thu hẹp dần về mép làng cho khớp bãi cũ
    const wide = 1.2 + (sand(x, z) - 1.2) * Math.min(1, Math.max(0, (r - 1 - e) / 14)), c = Math.min(1, cover(Math.max(0, -s), wide));
    if (sea) T.set(ix, iz, { d: 0, b: 0, w: false, s: WATER, p: coat(BARE, SAND, c) });
    else if (!(v?.d || v?.w)) {
      const had = v?.p[SAND] ?? 0;      // nạp lại bản đồ đã lưu thì cát có sẵn, không rải chồng
      if (c > had + 0.04) T.set(ix, iz, { ...(v ?? { d: 0, b: 0, w: false, s: WATER }), p: coat(v?.p ?? BARE, SAND, (c - had) / (1 - had)) });
    }
  }
  if (!home && !QUAY) softRim(T, box, full);
  if (!home) shapeSea(T, box, CELL, (ix) => ix * CELL < LAND.x0);
  // chân bến đá: nước sâu ngay, không có bãi thoải
  if (QUAY) for (let iz = box[1]; iz <= box[3]; iz++) for (let ix = box[0]; ix <= box[2]; ix++) { const x = t.x - ix * CELL, z = iz * CELL - t.z; if (x < QUAY.x + 0.8 && Math.abs(z) <= QUAY.z && edge(x, z) < 0) T.set(ix, iz, { d: -seaBed(FAR), b: 0, w: true, s: SEA, q: FAR, p: full }); }
  T.flush();
}

/** Vịnh vừa khoét cụt ngang vào đất liền ở mép vùng của làng: nước sâu đứng sát đất thành vách. Kéo chỗ đó về mép nước nông cho shapeSea nặn thành bãi thoải, đất sát đó rải cát. */
function softRim(T, box, full) {
  const near = [[1, 0], [-1, 0], [0, 1], [0, -1]], r = 6 / CELL, steep = [], sand = new Map();
  const dry = (x, z) => { const e = T.get(x, z); return e ? e.q === undefined && !e.w && !e.b && e.d > -0.3 : x * CELL > LAND.x0 && T.origin(x, z, 0).w === null; };
  for (let z = box[1]; z <= box[3]; z++) for (let x = box[0]; x <= box[2]; x++) if (T.get(x, z)?.q > 0.9 && near.some(([a, b]) => dry(x + a, z + b))) steep.push([x, z]);
  for (const [x, z] of steep) {
    T.set(x, z, { ...T.get(x, z), q: 0.25, d: -seaBed(0.25), w: false });
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const c = cover(Math.hypot(a, b) * CELL, 4.6), k = `${x + a},${z + b}`; if (c > (sand.get(k)?.[2] ?? 0.02)) sand.set(k, [x + a, z + b, c]); }
  }
  for (const [x, z, c] of sand.values()) if (dry(x, z)) { const e = T.get(x, z) ?? { d: 0, b: 0, w: false, s: WATER, p: BARE }; T.set(x, z, { ...e, p: coat(e.p, SAND, c) }); }
}
