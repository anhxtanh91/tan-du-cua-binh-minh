// Nhà ở, cửa hiệu, dinh thự của thành Aethelport. Mỗi mẫu dựng một lần rồi lặp lại khắp phố (city/batch.js).
// Mặt trước quay về +z, gốc ở giữa chân nhà. Mép trên cửa đi luôn ngang mép trên cửa sổ tầng trệt.
import * as THREE from 'three';
import { GOLD, IRON, townFn } from '../map/town.js';

const PI = Math.PI, HALF = PI / 2;
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Biển hiệu gỗ có chữ gắn trước mặt nhà; w rộng, chữ đọc được từ máy quay. */
export function sign(k, text, x, y, z, w = 2.6, h = w / 3) { k.box('beam', x, y - 0.05, z, w + 0.16, h + 0.1, 0.08, { grain: 1, t: 1.1 }); k.card('biển:' + text, x, y, z + 0.05, w, h); for (const s of [-1, 1]) k.box(IRON, x + s * w * 0.32, y + h, z - 0.02, 0.05, 0.28, 0.05); }
/** Mái hiên vải trên cửa hiệu. */
export function awning(k, x, y, z, w, mat = 'stripered', fr = 'fringered', d = 1.1) {
  const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * Math.max(1, Math.round(w / 2)));
  g.rotateX(-HALF + 0.42); k.add(mat, g.translate(x, y, z + d * 0.46)); k.card(fr, x, y - d * 0.21 - 0.3, z + d * 0.915, w, 0.3, { rep: Math.max(1, Math.round(w / 1.2)) });
  for (const s of [-1, 1]) k.bar('beam', [x + s * (w / 2 - 0.05), y - 0.62, z], [x + s * (w / 2 - 0.05), y - d * 0.2, z + d * 0.9], 0.025);
}
/** Quầy kính bày hàng ở tầng trệt. top: mép trên. */
export function showcase(k, x, top, z, w, mat) { const h = top - 0.62; k.box('plank', x, 0.2, z + 0.03, w + 0.12, 0.42, 0.16, { grain: 1, t: 0.85 }); k.card(mat, x, 0.62, z + 0.03, w, h); for (const q of [-w / 2, 0, w / 2]) k.box('beam', x + q, 0.62, z + 0.06, 0.09, h, 0.1, { grain: 1 }); k.box('beam', x, top - 0.02, z + 0.07, w + 0.2, 0.12, 0.16, { grain: 1 }); k.box('beam', x, 0.58, z + 0.1, w + 0.2, 0.08, 0.24, { grain: 1, t: 1.15 }); }
export function balcony(k, x, y, z, w, iron = true) { k.box(iron ? 'pale' : 'beam', x, y - 0.12, z + 0.32, w, 0.12, 0.66, { t: 0.95 }); for (const s of [-1, 1]) k.box(iron ? 'pale' : 'beam', x + s * (w / 2 - 0.15), y - 0.34, z + 0.16, 0.12, 0.24, 0.3); k.box(iron ? IRON : 'beam', x, y + 0.62, z + 0.62, w, 0.06, 0.06); const n = Math.round(w / 0.17); for (let i = 0; i <= n; i++) k.box(iron ? IRON : 'beam', x - w / 2 + (i * w) / n, y, z + 0.62, 0.035, 0.64, 0.035); for (const s of [-1, 1]) k.box(iron ? IRON : 'beam', x + s * w / 2, y + 0.62, z + 0.32, 0.05, 0.06, 0.62); }
/** Khung gỗ lộ ngoài tường vữa của một tầng: cột, xà, thanh chéo. */
function timbers(k, w, y, h, z, seed, holes = []) {
  const b = (x, yy, ww, hh, o = {}) => k.box('beam', x, yy, z + 0.02, ww, hh, 0.09, { grain: 1, ...o });
  b(0, y - 0.06, w + 0.1, 0.17); b(0, y + h - 0.12, w + 0.1, 0.15);
  const n = Math.max(2, Math.round(w / 1.05)), s = (w - 0.16) / n;
  for (let i = 0; i <= n; i++) { const x = -w / 2 + 0.08 + i * s; if (!holes.some((q) => Math.abs(q - x) < 0.42)) b(x, y, 0.14, h); }
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.08 + (i + 0.5) * s; if (holes.some((q) => Math.abs(q - x) < s * 0.62)) continue; const L = Math.hypot(s, h) * 0.9, a = Math.atan2(h, s); k.box('beam', x, y + h / 2 - 0.06, z + 0.01, L, 0.12, 0.07, { rz: (rnd(seed + i) < 0.5 ? 1 : -1) * a, grain: 1, t: 0.95 }); }
}
/**
 * Nhà phố theo thông số. w, d; floors: chiều cao từng tầng; ground, upper: vân tường; timber: khung gỗ từ tầng hai;
 * ridge: 'x' mái dốc ra phố, 'z' đầu hồi ra phố, 'hip' mái bốn dốc; roof: vân mái; pitch: cao mái; door: vị trí cửa (-1..1);
 * jet: tầng trên nhô ra; dorm: số cửa sổ mái; shop: {goods, sign, awn, fr}; balc: tầng có ban công; shut, boxes, frame, glass.
 */
export function house(k, o) {
  const { w, d, floors, ground = 'ashlar', upper = 'wash', timber = false, ridge = 'x', roof = 'roof', pitch = 2.1, door = -0.5, jet = 0, dorm = 0, shop = null, balc = 0, shut = null, boxes = 0, frame = 'pale', glass = 'blue', arch = 0.36, chim = 1, seed = 1, quoin = null, wide = 0.68, step = 0.14, lamp = true } = o;
  const f = d / 2, dh = Math.min(1.45, floors[0] - 1.05 - arch), top = step + dh + arch, dx = door * (w / 2 - 0.85);
  let y = 0;
  floors.forEach((h, i) => {
    const e = i ? jet : 0, F = f + e;
    k.box(i ? upper : ground, 0, y, e / 2, w + (i ? jet * 0.6 : 0), h, d + e);
    if (!i) {
      k.box('rock', 0, 0, 0, w + 0.14, 0.32, d + 0.14, { t: 0.86 });
      k.door(dx, f, { mat: shop || timber ? 'doorwood' : 'door', frame: frame === 'beam' ? 'quoin' : frame, w: 0.95, h: dh, arch });
      // hai khoảng tường hai bên cửa; cửa hiệu dùng khoảng rộng hơn làm quầy kính
      const gaps = [[-w / 2 + 0.28, dx - 1.02], [dx + 1.02, w / 2 - 0.28]].map(([a, b]) => [(a + b) / 2, b - a]).filter(([, l]) => l > 0.95).sort((a, b) => b[1] - a[1]);
      if (shop) {
        const [cx, span] = gaps[0];
        showcase(k, cx, top, f, span - 0.1, shop.goods);
        if (shop.awn) awning(k, cx, top + 0.42, f, span + 0.1, shop.awn, shop.fr);
        if (shop.sign) sign(k, shop.sign, shop.awn ? cx : 0, top + (shop.awn ? 0.62 : 0.34), F + 0.12 + jet, Math.min(3.2, w * 0.56));
      } else for (const [cx, span] of gaps) {
        const n = Math.max(1, Math.floor(span / 1.45));
        for (let q = 0; q < n; q++) k.window(cx - span / 2 + ((q + 0.5) * span) / n, top - 0.92, f, { frame, glass: q % 2 ? glass : 'warm', w: wide, h: 0.92, shut: span / n > 1.45 ? shut : null, box: boxes > 0 && q === 0 });
      }
      if (lamp) k.lantern(dx + (door < 0 ? 0.86 : -0.86), top - 0.55, f + 0.02);
    } else {
      const n = Math.max(2, Math.round(w / 1.65)), wh = Math.min(1.05, h - 1.05), xs = Array.from({ length: n }, (_, q) => (q - (n - 1) / 2) * (w / n));
      if (timber) timbers(k, w + jet * 0.6, y, h, F, seed * 7 + i, xs);
      else k.box(frame === 'beam' ? 'beam' : 'pale', 0, y - 0.09, e / 2, w + 0.18, 0.15, d + e + 0.18, { t: 0.94 });
      for (let q = 0; q < n; q++) { const x = xs[q]; k.window(x, y + 0.62, F, { frame, glass: rnd(seed * 3 + q + i * 5) < 0.45 ? 'warm' : glass, w: Math.min(wide, 0.62), h: wh, shut, box: boxes > i - 1 && (q + i) % 2 === 0, ped: o.ped && i === 1 }); }
      if (balc === i) balcony(k, xs[Math.floor(n / 2)], y + 0.4, F, Math.min(2, w / n + 0.6), frame !== 'beam');
      if (jet && i === 1) for (let q = 0; q < Math.round(w / 0.7); q++) k.box('beam', -w / 2 + 0.3 + q * 0.7, y - 0.24, f + 0.06, 0.16, 0.18, 0.34, { grain: 1 });
    }
    y += h;
  });
  if (quoin) k.quoins(quoin, w, d, 0.3, floors[0]);
  const F = f + (floors.length > 1 ? jet : 0), W = w + (floors.length > 1 ? jet * 0.6 : 0), D = d + (floors.length > 1 ? jet : 0), z0 = (floors.length > 1 ? jet : 0) / 2, wall = floors.length > 1 ? upper : ground;
  if (ridge === 'x') {
    k.gable(roof, 0, y, z0, D, W, pitch, { over: 0.32, ends: 0.16, trim: timber ? 'beam' : 'pale' });
    for (const s of [-1, 1]) k.at(s * (W / 2 - 0.06), y, z0, HALF, () => k.slab(wall, [[-D / 2, 0], [D / 2, 0], [0, pitch - 0.08]], -0.06, 0.12));
    for (let i = 0; i < dorm; i++) k.dormer((i - (dorm - 1) / 2) * (W / dorm), y + pitch * 0.18, F - D * 0.12, wall, roof, 1);
  } else if (ridge === 'z') {
    k.slab(wall, [[-W / 2, y], [W / 2, y], [0, y + pitch - 0.08]], F - 0.14, 0.12); k.slab(wall, [[-W / 2, y], [W / 2, y], [0, y + pitch - 0.08]], z0 - D / 2 + 0.02, 0.12);
    k.at(0, y, z0, HALF, () => k.gable(roof, 0, 0, 0, W, D, pitch, { over: 0.34, ends: 0.26, trim: timber ? 'beam' : 'pale' }));
    if (timber) { k.box('beam', 0, y, F, 0.15, pitch - 0.5, 0.09, { grain: 1 }); k.box('beam', 0, y + pitch * 0.42, F, W * 0.56, 0.13, 0.09, { grain: 1 }); }
    k.window(0, y + 0.42, F, { frame, glass: 'warm', w: 0.5, h: 0.62, shut: W > 4.4 ? shut : null });
  } else hip(k, roof, 0, y, z0, W + 0.5, D + 0.5, pitch);
  for (let i = 0; i < chim; i++) k.chimney((i ? -1 : 1) * (W / 2 - 0.75), y + pitch * 0.42, z0 - D * 0.18, pitch * 0.62 + 0.5);
}
/** Mái bốn dốc. */
export function hip(k, mat, x, y, z, w, d, h, flat = 0) {
  const a = Math.min(w, d) / 2 - flat, P = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]], T = P.map(([q, r]) => [q - Math.sign(q) * a, r - Math.sign(r) * a]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, A = P[i], B = P[j], C = T[j], D = T[i], L = Math.hypot(h, a), pos = [], uv = [], along = (q) => (i % 2 ? q[1] : q[0]) / 2;
    for (const [q, t] of [[A, 0], [B, 0], [C, 1], [A, 0], [C, 1], [D, 1]]) { pos.push(q[0], t * h, q[1]); uv.push(along(q), (t * L) / 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); k.add(mat, g.translate(x, y + 0.06, z));
  }
  k.box('pale', x, y - 0.1, z, w, 0.17, d, { t: 0.9 });
  if (flat) k.box(mat, x, y + h, z, w - a * 2, 0.08, d - a * 2, { t: 0.85 }); else if (w > d) k.box(mat, x, y + h - 0.02, z, w - d + 0.2, 0.16, 0.24, { t: 0.75 });
}

// ------------------------------------------------------------------ khu ổ chuột: ván xám, tôn vá, vách nghiêng
function shack(o) {
  return (k) => {
    const { w, d, h, wall, roof, lean = 0.02, seed, door = 0.5, patch = false } = o, f = d / 2;
    k.turn(lean, () => {
      k.box(wall, 0, 0, 0, w, h, d, { t: 0.8 });
      for (const s of [-1, 1]) for (const q of [-1, 1]) k.box('driftwood', s * (w / 2), -0.1, q * f, 0.16, h + 0.3, 0.16, { grain: 1, t: 0.85 });
      // mái một dốc ra phố, lợp vá, chặn đá
      const a = 0.32, L = d / Math.cos(a) + 0.7, y = h + Math.tan(a) * f;
      k.box(roof, 0, y - 0.02, 0.05, w + 0.6, 0.11, L, { rx: a, t: 0.62 });
      if (patch) k.box('patch', -w * 0.18, y + 0.06, 0.2, w * 0.5, 0.06, L * 0.55, { rx: a, t: 0.7 });
      for (const s of [-1, 1]) k.at(s * (w / 2 - 0.04), h, 0, HALF, () => k.slab(wall, [[-f, 0], [f, 0], [s > 0 ? f : -f, Math.tan(a) * d]], -0.04, 0.08));
      k.box(wall, 0, h, -f + 0.04, w, Math.tan(a) * d, 0.08);
      for (let i = 0; i < 3; i++) k.lump('rock', (rnd(seed + i) - 0.5) * w * 0.9, y + 0.13 + (rnd(seed + i) - 0.5) * 0.1, (rnd(seed + i + 4) - 0.5) * 0.7, 0.15, 0.1, 0.13, { rough: 0.5, seed: i });
      const x = door * (w / 2 - 0.6), top = 1.62; k.doorAt = x;
      k.box('dark', x, 0, f + 0.01, 0.8, top, 0.03);
      k.at(x - 0.38, 0, f + 0.04, -0.35, () => k.box('greyplank', 0.36, 0.05, 0, 0.72, top - 0.1, 0.06, { t: 0.8 }));
      k.box('driftwood', x, top, f + 0.05, 1.05, 0.12, 0.1, { grain: 1 });
      const wx = -door * (w / 2 - 0.65); k.card('warm', wx, top - 0.62, f + 0.02, 0.55, 0.62); for (const q of [-0.3, 0.3]) k.box('driftwood', wx + q, top - 0.68, f + 0.05, 0.08, 0.76, 0.08, { grain: 1 }); k.box('driftwood', wx, top - 0.3, f + 0.06, 0.62, 0.08, 0.05, { rz: 0.15, grain: 1 });
      for (let i = 0; i < 3; i++) k.box('greyplank', (rnd(seed + i * 3) - 0.5) * w * 0.8, 0.25 + rnd(seed + i) * 0.6, f + 0.03, 0.22, 0.95, 0.04, { rz: (rnd(seed + i * 5) - 0.5) * 0.5, grain: 1, t: 1.1 });
    });
  };
}
/** Nhà trọ xập xệ hai ba tầng chồng nhau, thang ngoài, dây phơi. */
function tenement(o) {
  return (k) => {
    const { w, d, n, seed } = o, f = d / 2;
    let y = 0;
    for (let i = 0; i < n; i++) {
      const h = 2.15, off = (rnd(seed + i) - 0.5) * 0.35, W = w + (i ? 0.25 : 0), mat = ['mudwall', 'greyplank', 'driftwood'][(i + seed) % 3];
      k.at(off, y, 0, (rnd(seed + i * 2) - 0.5) * 0.04, () => {
        k.box(mat, 0, 0, i * 0.08, W, h, d + i * 0.16);
        for (const q of [0, h - 0.12]) k.box('driftwood', 0, q, f + i * 0.16 + 0.03, W + 0.15, 0.14, 0.12, { grain: 1, t: 0.85 });
        for (const x of [-W / 2, W / 2]) k.box('driftwood', x, 0, f + i * 0.16, 0.15, h, 0.15, { grain: 1, t: 0.8 });
        const m = Math.max(2, Math.round(w / 1.5));
        for (let q = 0; q < m; q++) { const x = (q - (m - 1) / 2) * (w / m), z = f + i * 0.16 + 0.02; if (!i && q === 0) { k.doorAt = x; k.box('dark', x, 0, z, 0.8, 1.6, 0.03); k.at(x + 0.4, 0, z + 0.03, 0.4, () => k.box('greyplank', -0.36, 0.05, 0, 0.72, 1.5, 0.06, { t: 0.85 })); k.box('driftwood', x, 1.6, z + 0.03, 1, 0.12, 0.1, { grain: 1 }); } else { k.card(rnd(seed + q + i * 4) < 0.7 ? 'warm' : 'dark', x, 0.9, z, 0.55, 0.7); k.box('driftwood', x, 0.82, z + 0.05, 0.75, 0.08, 0.14); k.box('driftwood', x, 1.58, z + 0.03, 0.75, 0.09, 0.09); if (rnd(seed + q) < 0.5) k.box('greyplank', x - 0.42, 0.88, z + 0.05, 0.32, 0.74, 0.05, { rz: 0.06 }); } }
      });
      y += h;
    }
    const a = 0.3; k.box('greyplank', 0.05, y + 0.62, 0.15, w + 0.9, 0.12, d + 1.1, { rx: a, t: 0.55 }); k.box('patch', 0.6, y + 0.68, 0.3, w * 0.5, 0.08, d * 0.7, { rx: a, t: 0.7 });
    for (const s of [-1, 1]) k.at(s * (w / 2), y, 0, HALF, () => k.slab('greyplank', [[-f, 0], [f, 0], [s > 0 ? f : -f, d * 0.31]], -0.04, 0.08, { t: 0.8 })); k.box('greyplank', 0, y, -f, w, d * 0.31, 0.08);
    // thang ngoài và chiếu nghỉ
    if (n > 1) { const x = w / 2 + 0.55; for (let i = 0; i < 9; i++) k.box('driftwood', x, 0.2 + i * 0.24, f - 0.15 - i * 0.3, 0.85, 0.07, 0.28, { t: 0.95 }); for (const s of [-1, 1]) k.bar('driftwood', [x + s * 0.42, 0.1, f + 0.05], [x + s * 0.42, 2.3, -f + 0.5], 0.05); k.bar('driftwood', [x + 0.42, 0.95, f + 0.05], [x + 0.42, 3.15, -f + 0.5], 0.035); }
    k.bar('#6d5a3c', [-w / 2, 3.4, f + 0.45], [w / 2, 3.35, f + 0.45], 0.015, { n: 4 }); k.card('laundry', -0.1, 2.55, f + 0.46, w * 0.8, 0.85);
  };
}
function mudHut(k) {
  const w = 3.2, d = 3, f = d / 2;
  k.box('mudwall', 0, 0, 0, w, 1.95, d); for (const x of [-w / 2, w / 2]) k.box('driftwood', x, 0, f, 0.14, 1.95, 0.14, { grain: 1 });
  k.at(0, 1.95, 0, 0, () => k.gable('thatch', 0, 0, 0, d, w, 1.35, { over: 0.45, ends: 0.35, trim: 'driftwood' }));
  for (const s of [-1, 1]) k.at(s * (w / 2 - 0.05), 1.95, 0, HALF, () => k.slab('mudwall', [[-f, 0], [f, 0], [0, 1.28]], -0.05, 0.1));
  k.doorAt = 0.7; k.box('dark', 0.7, 0, f + 0.01, 0.8, 1.6, 0.03); k.box('driftwood', 0.7, 1.6, f + 0.04, 1.05, 0.12, 0.12, { grain: 1 }); k.card('patch', 0.7, 0.05, f + 0.04, 0.78, 1.55);
  k.card('warm', -0.75, 1, f + 0.02, 0.5, 0.6); k.box('driftwood', -0.75, 0.92, f + 0.05, 0.7, 0.08, 0.12); k.box('driftwood', -0.75, 1.6, f + 0.04, 0.7, 0.1, 0.1);
}

// ------------------------------------------------------------------ dinh thự quý tộc: đá trắng, cột, mái xanh
export function colonnade(k, x0, x1, z, y, h, n, r = 0.2, mat = 'white') { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1); k.box(mat, x, y, z, r * 2.6, 0.2, r * 2.6, { t: 0.95 }); k.rod(mat, x, y + 0.2, z, r, h - 0.45, { top: r * 0.85, n: 10 }); k.box(mat, x, y + h - 0.25, z, r * 2.7, 0.25, r * 2.7); } }
export function pediment(k, w, y, z, h, d, mat = 'white', crest = 'crest') { k.box(mat, 0, y, z, w + 0.4, 0.3, d + 0.3); k.slab(mat, [[-w / 2 - 0.1, y + 0.3], [w / 2 + 0.1, y + 0.3], [0, y + 0.3 + h]], z - d / 2, d); for (const s of [-1, 1]) k.box(mat, s * w / 4, y + 0.3 + h / 2 - 0.04, z + 0.05, Math.hypot(w / 2, h) + 0.35, 0.18, d + 0.4, { rz: -s * Math.atan2(h, w / 2), t: 1.05 }); if (crest) k.card(crest, 0, y + 0.42, z + d / 2 + 0.03, h * 0.72, h * 0.78); }
function mansion(o) {
  return (k) => {
    const { w, d, wing = 0, tower = false, wall = 'white', flag = 'crownflag' } = o, f = d / 2, F1 = 3, F2 = 2.7, H = F1 + F2, top = 2.15;
    k.box(wall, 0, 0, 0, w, H, d); k.box('ashlar', 0, 0, 0, w + 0.24, 0.5, d + 0.24);
    k.cornice('pale', F1 - 0.05, w, d, 0.2, 0.12); k.cornice('pale', H - 0.1, w, d, 0.26, 0.28);
    hip(k, 'slates', 0, H + 0.2, 0, w + 0.7, d + 0.7, 2.5, 0.8);
    k.box(IRON, 0, H + 2.95, 0, w - d + 2.2, 0.05, 0.05);
    const n = Math.round((w - 3.4) / 2 / 1.7);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = s * (2.35 + i * 1.7); k.window(x, top - 1.25, f, { glass: 'arched', w: 0.75, h: 1.25, ped: true }); k.window(x, F1 + 0.65, f, { glass: i % 2 ? 'warm' : 'blue', w: 0.75, h: 1.2, box: i % 2 === 0 }); k.dormer(x, H + 0.55, f - 0.35, wall, 'slates', 1); }
    for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) k.box('pale', x, 0.5, f + 0.04, 0.4, H - 0.6, 0.14);
    // sảnh cột có trán tam giác, bậc thềm
    for (let i = 0; i < 3; i++) k.box('ashlar', 0, 0, f + 0.7, 3.9 + i * 0.5, 0.45 - i * 0.15, 1.4 + i * 0.5, { t: 1.05 });
    colonnade(k, -1.65, 1.65, f + 1.15, 0.45, F1 + 0.2, 4); k.box('white', 0, F1 + 0.6, f + 0.65, 4, 0.25, 1.5); pediment(k, 3.8, F1 + 0.8, f + 0.65, 1.1, 1.4);
    k.at(0, 0.32, 0, 0, () => k.door(0, f + 0.02, { frame: 'white', w: 1.2, h: 1.7, arch: 0.5 })); for (const s of [-1, 1]) k.lantern(s * 1.05, 1.7, f + 0.02);
    for (const s of [-1, 1]) { k.chimney(s * (w / 2 - 1.4), H + 1.3, -0.8, 1.9); k.card(flag, s * (w / 2 - 0.72), F1 - 0.7, f + 0.16, 0.8, 2.3); }
    if (wing) for (const s of [-1, 1]) k.at(s * (w / 2 + wing / 2 - 0.3), 0, 0.9, 0, () => { k.box(wall, 0, 0, 0, wing, F1 + 0.6, d - 0.6); k.cornice('pale', F1 + 0.5, wing, d - 0.6, 0.2, 0.2); hip(k, 'slates', 0, F1 + 0.7, 0, wing + 0.5, d - 0.1, 1.8); for (const q of [-1, 1]) k.window(q * wing * 0.23, top - 1.25, (d - 0.6) / 2, { glass: 'archwarm', w: 0.75, h: 1.25, ped: true }); });
    if (tower) k.at(w / 2 - 0.6, 0, f - 0.4, 0, () => { k.lathe(wall, 0, 0, 0, [[1.75, 0], [1.7, H + 1.6], [1.95, H + 1.9], [1.95, H + 2.1], [0, H + 2.1]], { n: 14 }); k.lathe('slates', 0, H + 2.1, 0, [[2.1, 0], [1.2, 1.6], [0.08, 4], [0, 4]], { n: 14, t: 1 }); k.rod(GOLD, 0, H + 6, 0, 0.05, 0.9); k.lump(GOLD, 0, H + 6.3, 0, 0.15); for (const y of [0.9, F1 + 0.7, H + 0.4]) for (const a of [-0.7, 0.35]) k.at(0, y, 0, a, () => k.window(0, 0, 1.68, { glass: 'archwarm', w: 0.5, h: 1.05 })); });
  };
}

const T = '#4a8f98', R = '#9a4a38', G = '#5a7f4a', B = '#4a6a96';
/** [rộng, sâu, hàm dựng, sức chứa]. Tường 'wash' và mái 'roof'/'slates' nhuộm màu riêng cho từng căn. */
export const HOMES = {
  // ổ chuột
  'lều ván 1': [3.2, 2.9, shack({ w: 3, d: 2.7, h: 1.95, wall: 'greyplank', roof: 'driftwood', seed: 1, lean: 0.02, patch: true })],
  'lều ván 2': [2.8, 2.9, shack({ w: 2.6, d: 2.7, h: 2.05, wall: 'driftwood', roof: 'greyplank', seed: 5, lean: -0.035, door: -0.5 })],
  'lều ván 3': [3.7, 2.9, shack({ w: 3.5, d: 2.7, h: 1.9, wall: 'mudwall', roof: 'greyplank', seed: 9, lean: 0.012, door: -0.6, patch: true })],
  'nhà vách đất': [3.4, 3.1, mudHut],
  'nhà chồng 1': [4.6, 3.3, tenement({ w: 3.7, d: 3, n: 2, seed: 2 })],
  'nhà chồng 2': [5.4, 3.3, tenement({ w: 4.4, d: 3, n: 3, seed: 6 })],
  // nhà thợ thuyền
  'nhà thợ 1': [4.4, 4.5, (k) => house(k, { w: 4.3, d: 4.4, floors: [2.75], ground: 'rock', pitch: 2.3, frame: 'beam', seed: 1, shut: R })],
  'nhà thợ 2': [4.1, 4.5, (k) => house(k, { w: 4, d: 4.3, floors: [2.75, 2.1], ground: 'rock', upper: 'clap', ridge: 'z', pitch: 2, frame: 'beam', door: 0.6, seed: 2 })],
  'nhà thợ 3': [4.9, 4.5, (k) => house(k, { w: 4.8, d: 4.3, floors: [2.75, 2.2], ground: 'brick', upper: 'wash', timber: true, pitch: 1.9, frame: 'beam', seed: 3, jet: 0.25 })],
  'nhà thợ 4': [4.4, 4.5, (k) => house(k, { w: 4.3, d: 4.4, floors: [2.75, 2.1], ground: 'wash', upper: 'wash', pitch: 1.8, frame: 'beam', door: 0.6, seed: 4, shut: G, boxes: 1 })],
  'nhà thợ 5': [5.4, 4.5, (k) => house(k, { w: 5.3, d: 4.2, floors: [2.8], ground: 'clap', pitch: 2.5, frame: 'beam', seed: 5, dorm: 2 })],
  // nhà phố trung lưu
  'phố 1': [4.8, 5, (k) => house(k, { w: 4.8, d: 4.7, floors: [2.85, 2.4, 2.3], ground: 'ashlar', pitch: 2.1, roof: 'slates', dorm: 2, balc: 1, boxes: 2, seed: 11 })],
  'phố 2': [5.4, 5, (k) => house(k, { w: 5.4, d: 4.6, floors: [2.85, 2.4], ground: 'stone', timber: true, pitch: 2.2, frame: 'beam', dorm: 2, jet: 0.3, shut: T, boxes: 1, seed: 12 })],
  'phố 3': [4.4, 5, (k) => house(k, { w: 4.4, d: 4.7, floors: [2.85, 2.4, 2.1], ground: 'ashlar', timber: true, ridge: 'z', pitch: 2.5, frame: 'beam', door: 0.6, jet: 0.25, shut: R, boxes: 1, seed: 13 })],
  'phố 4': [5.2, 5, (k) => house(k, { w: 5.2, d: 4.7, floors: [2.85, 2.5, 2.3], ground: 'sandstone', upper: 'sandstone', pitch: 1.9, roof: 'roof', dorm: 1, balc: 2, ped: true, quoin: 'pale', seed: 14, door: 0.5 })],
  'phố 5': [4.6, 5, (k) => house(k, { w: 4.6, d: 4.7, floors: [2.85, 2.5], ground: 'brick', upper: 'brick', ridge: 'z', pitch: 2.4, roof: 'slates', quoin: 'pale', shut: B, boxes: 2, seed: 15, chim: 2 })],
  'phố 6': [6, 5, (k) => house(k, { w: 6, d: 4.6, floors: [2.85, 2.4, 2.3], ground: 'stone', pitch: 1.9, balc: 1, boxes: 2, dorm: 3, seed: 16, shut: G, chim: 2 })],
  'phố 7': [4.4, 5, townFn('nhà đá')], 'phố 8': [5, 5, townFn('nhà gạch')], 'phố 9': [4.2, 5, townFn('nhà hồi gỗ')],
  // dinh thự
  'dinh thự 1': [13, 8.6, mansion({ w: 12, d: 6.2 })],
  'dinh thự 2': [17, 8.6, mansion({ w: 10.6, d: 6, wing: 3.4, wall: 'sandstone', flag: 'anchorflag' })],
  'dinh thự 3': [13.6, 8.6, mansion({ w: 12, d: 6.2, tower: true })],
};
/** Cửa hiệu: nhà phố có quầy kính và biển chữ. */
const shopOf = (sg, goods, o = {}) => [o.w ?? 5.4, 5, (k) => house(k, { w: o.w ?? 5.4, d: 4.7, floors: o.floors ?? [2.95, 2.4], ground: o.ground ?? 'ashlar', upper: o.upper ?? 'wash', timber: o.timber ?? true, ridge: o.ridge ?? 'x', pitch: o.pitch ?? 2.2, frame: o.timber === false ? 'pale' : 'beam', roof: o.roof ?? 'roof', dorm: o.dorm ?? 1, jet: o.jet ?? 0.25, seed: o.seed ?? 21, door: o.door ?? -0.6, shut: o.shut ?? null, boxes: 1, shop: { goods, sign: sg, awn: o.awn, fr: o.fr } })];
export const SHOPS = {
  'tiệm thuốc': shopOf('Tiệm Thuốc|& Ma Thuật', 'potions', { ridge: 'z', shut: B, seed: 22 }),
  'tiệm bánh': shopOf('Lò Bánh|Bà Marta', 'breadshelf', { awn: 'stripered', fr: 'fringered', seed: 23 }),
  'tiệm may': shopOf('Tiệm May|Kim Bạc', 'books', { awn: 'stripeblue', fr: 'fringeblue', door: 0.6, seed: 24, roof: 'slates' }),
  'hiệu sách': shopOf('Hiệu Sách|Cú Đêm', 'books', { ground: 'brick', ridge: 'z', seed: 25, floors: [2.95, 2.4, 2.1], w: 4.8 }),
  'kim hoàn': shopOf('Kim Hoàn|Aurel', 'jewels', { ground: 'sandstone', upper: 'sandstone', timber: false, jet: 0, roof: 'slates', seed: 26, dorm: 2 }),
  'tạp hoá': shopOf('Tạp Hoá', 'wares', { awn: 'awning', fr: 'fringe', ground: 'rock', seed: 27 }),
  'hương liệu': shopOf('Hương Liệu|Phương Nam', 'potions', { awn: 'stripered', fr: 'fringered', door: 0.6, seed: 28, shut: G }),
  'đồ biển': shopOf('Đồ Đi Biển', 'wares', { ground: 'clap', ridge: 'z', seed: 29, shut: B }),
  'cầm đồ': shopOf('Tiệm Cầm Đồ', 'jewels', { ground: 'mudwall', seed: 30, floors: [2.95, 2.1], roof: 'roof', dorm: 0 }),
};
