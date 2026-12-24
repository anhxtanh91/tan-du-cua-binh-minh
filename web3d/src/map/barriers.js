// Vật chắn đường cho chế độ xây dựng: đá tảng, đống đất đá sạt lở, hố sụp, cây đổ. Người chơi không đi qua, không trèo lên được.
// Mỗi hàm nhận bộ dựng k (Props trong props.js); gốc toạ độ ở giữa chân, chắn theo chiều x.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const PI = Math.PI;
export const TALL = 3;         // khối va chạm cao hẳn, để không nhảy hay bước lên được
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const step = THREE.MathUtils.smoothstep;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Nhiễu mượt 0..1. */
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = (m, n) => rnd((i + m) * 17.3 + (j + n) * 59.1);
  return (p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - v) + (p(0, 1) * (1 - u) + p(1, 1) * u) * v;
}
/** Vân đá, đất chiếu theo mặt nào hướng ra nhiều nhất, để không bị kéo giãn trên sườn dốc. */
function project(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A);
    const n = B.cross(C), x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    for (let q = i; q < i + 3; q++) uv.set(y >= x && y >= z ? [p.getX(q) / 2, p.getZ(q) / 2] : x > z ? [p.getZ(q) / 2, p.getY(q) / 2] : [p.getX(q) / 2, p.getY(q) / 2], q * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const GREY = [1, 0.98, 0.95], MOSS = [0.5, 0.86, 0.2], MUD = [0.62, 0.47, 0.34];
/** Đá tảng: khối cầu bị nhiều mặt phẳng cắt vát, cạnh bo tròn; chân tối, đỉnh phủ rêu. o: {seed, moss: 0..1, mud: lấm đất tới độ cao này, n: độ mịn, ry, rz, turf: tảng đất cỏ thay cho đá} */
export function boulder(k, x, y, z, rx, ry, rz, o = {}) {
  const seed = o.seed ?? 1, moss = o.moss ?? 0.5, mud = o.mud ?? 0.12;
  let g = new THREE.IcosahedronGeometry(1, o.n ?? (Math.max(rx, ry, rz) > 0.8 ? 10 : 5));
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const cuts = [];
  for (let i = 0; i < 13; i++) { const a = (i + rnd(seed * 3 + i)) * 2.4, h = 1 - (2 * (i + 0.5)) / 13, r = Math.sqrt(1 - h * h); cuts.push([Math.cos(a) * r, h, Math.sin(a) * r, 0.68 + rnd(seed * 7 + i) * 0.26]); }
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    let s = 0;                       // cực tiểu mềm của khoảng cách tới các mặt cắt
    for (const [u, v, w, h] of cuts) { const d = a * u + b * v + c * w; if (d > 0.05) s += (d / h) ** 14; }
    const r = Math.min(1.12, s ** (-1 / 14)) * (1 + (noise(a * 5 + seed * 9, b * 5 + c * 4) - 0.5) * 0.07);
    const foot = o.turf ? 1 : 1 + 0.42 * step(-b, 0.05, 0.75);      // chân xoè ra, đá ngồi vững trên đất
    p.setXYZ(i, a * r * rx * foot, b * r * ry, c * r * rz * foot);
  }
  g.computeVertexNormals();
  g = project(g.toNonIndexed());
  const tint = (px, py, pz, nx, ny) => {
    if (o.turf) return ny > 0.35 && nx * nx < 0.8 ? [0.75, 2.5, 0.5].map((v) => v * (0.8 + noise(px * 6, pz * 6) * 0.5)) : [1.2, 1, 0.85];
    const low = step(py - y, -0.1, ry * 0.9), n = noise(px * 2.3 + seed, pz * 2.3 + py), m = moss * step(ny + (n - 0.5) * 0.7, 0.45, 0.85), t = 0.6 + 0.5 * low + (n - 0.5) * 0.16;
    return mix(mix(GREY, MOSS, m), MUD, step(mud + 0.2 - py, 0, 0.3) * 0.8).map((v) => v * t);
  };
  g.rotateZ(o.rz ?? 0).rotateY(o.ry ?? 0).translate(x, y, z);
  k.add(o.turf ? 'soil' : 'boulder', g, tint);
}
/** Đá vụn rải quanh, trong khung w x d. */
function rubble(k, n, w, d, seed = 1, s = 1) { for (let i = 0; i < n; i++) { const r = (0.07 + rnd(seed + i) ** 2 * 0.17) * s; boulder(k, (rnd(seed + i * 3) - 0.5) * w, r * 0.35, (rnd(seed + i * 5) - 0.5) * d, r * 1.2, r * 0.85, r, { seed: seed + i, moss: 0.2, n: 2, ry: i }); } }
/** Bụi cỏ nhỏ mọc ở chân đá. */
export function tuft(k, x, z, s = 1, y = 0) { k.at(x, y, z, rnd(x * 9 + z) * PI, () => { for (const a of [0, PI / 2]) k.at(0, 0, 0, a, () => k.card('greens', 0, -0.03, 0, 0.6 * s, 0.26 * s)); }); }

const one = (moss) => (k) => {
  boulder(k, 0, 0.75, 0, 1.45, 1.35, 1.2, { seed: 4, moss });
  boulder(k, 1.25, 0.22, 0.6, 0.5, 0.42, 0.45, { seed: 9, moss }); boulder(k, -1.2, 0.16, 0.75, 0.36, 0.32, 0.34, { seed: 12, moss });
  rubble(k, 7, 3.6, 2.8, 5); tuft(k, -0.7, 1.15); tuft(k, 1.5, 0.15, 0.8);
  k.solid(0, 0, 0, 2.5, TALL, 2); k.solid(1.25, 0, 0.55, 0.8, TALL, 0.75);
};
/** Dãy đá chắn ngang dài len; các đoạn đặt nối đầu nhau được. */
const row = (len, seed) => (k) => {
  k.span = len;
  const n = Math.round(len / 1.55), w = len / n;
  for (let i = 0; i < n; i++) {
    const r = (q) => rnd(seed + i * 7 + q), big = i % 2 === seed % 2, R = big ? 1.15 + r(1) * 0.2 : 0.9 + r(1) * 0.18, x = -len / 2 + (i + 0.5) * w;
    boulder(k, x, R * 0.5, (r(2) - 0.5) * 0.35, R * 1.02, R * (0.95 + r(3) * 0.3), R * 0.88, { seed: seed + i * 3, moss: 0.35 + r(4) * 0.45, ry: r(5) * 6 });
    if (r(6) > 0.3) boulder(k, x + w * 0.45, 0.2, 0.85 + r(7) * 0.3, 0.42, 0.36, 0.38, { seed: seed + i + 40, ry: i });
    if (r(8) > 0.45) boulder(k, x + w * 0.4, R * 1.25, -0.1, 0.55, 0.45, 0.5, { seed: seed + i + 60, ry: i * 2, mud: -9 });
    if (i % 2) tuft(k, x - 0.4, 1.05, 0.9);
  }
  rubble(k, len * 3, len, 3, seed); k.solid(0, 0, 0, len, TALL, 1.7);
};
function pile(k) {
  boulder(k, -1.35, 0.7, 0, 1.3, 1.2, 1.15, { seed: 21, moss: 0.6 }); boulder(k, 1.3, 0.62, 0.1, 1.2, 1.05, 1.1, { seed: 26, moss: 0.4, ry: 1 }); boulder(k, 0.05, 0.6, 0.75, 0.95, 0.85, 0.8, { seed: 31, ry: 2 });
  boulder(k, 0, 1.75, -0.2, 1.1, 0.9, 0.95, { seed: 36, moss: 0.8, mud: -9 }); boulder(k, 1.9, 0.24, 1.05, 0.5, 0.42, 0.42, { seed: 41 }); boulder(k, -2.2, 0.26, 0.85, 0.46, 0.42, 0.42, { seed: 46 });
  rubble(k, 10, 5.4, 3.4, 17); tuft(k, -1, 1.2); tuft(k, 1.2, 1.35, 0.8); tuft(k, -2.4, 0.3);
  k.solid(0, 0, 0, 4.7, TALL, 2.2);
}

/** Mặt đất gồ lên theo hàm cao(x, z); chỗ cao <= 0 thì bỏ. */
export function mound(k, w, d, high, tint, cell = 0.18) {
  const nx = Math.ceil(w / cell), nz = Math.ceil(d / cell), pos = [], idx = [], H = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * w, z = (j / nz - 0.5) * d, h = high(x, z); H.push(h); pos.push(x, Math.max(h, -0.06), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; if (Math.max(H[a], H[b], H[c], H[e]) > 0) idx.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  k.add('soil', project(g.toNonIndexed()), tint);
}
/** Gốc, thân cây gãy vùi trong đất. */
export function snag(k, a, b, r) {
  k.bar('log', a, b, r, { top: r * 0.72, n: 9 }); const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), e = D.clone().normalize();
  k.bar('cloth', b, new THREE.Vector3(...b).addScaledVector(e, 0.02).toArray(), r * 0.66, { n: 9, t: '#c79a62' });
  for (let i = 0; i < 3; i++) { const p = A.clone().addScaledVector(D, 0.35 + i * 0.2), q = p.clone().add(new THREE.Vector3((rnd(i + r * 50) - 0.5) * 0.8, 0.45, (rnd(i + 9) - 0.5) * 0.8)); k.bar('log', p.toArray(), q.toArray(), r * 0.26, { top: 0.015, n: 5 }); }
}
/** Đống đất đá sạt lở bề ngang w: phía sau cao, đất chảy xoè ra phía trước, lẫn đá tảng và cây gãy. */
const slide = (w, seed) => (k) => {
  const d = 5, top = 2.1;
  const high = (x, z) => {
    const u = Math.abs(x) / (w / 2), v = z / (d / 2), e = 1 - u ** 3.4 - (v < 0 ? (v / 0.62) ** 2 : v ** 2 * 0.95) + (noise(x * 0.8 + seed, z * 0.8) - 0.5) * 0.55 + (noise(x * 2.6, z * 2.6 + seed) - 0.5) * 0.18;
    return e <= 0 ? -1 : top * step(e, 0, 1.15) * (0.75 + noise(x * 0.9 + seed * 3, z * 1.3) * 0.5) + (noise(x * 4.5, z * 4.5) - 0.5) * 0.1;
  };
  mound(k, w * 1.12, d * 1.15, high, (x, y, z, nx, ny) => {
    const n = noise(x * 1.7 + seed, z * 1.7), g = step(noise(x * 0.9, z * 0.9 + seed * 2) + (n - 0.5) * 0.3, 0.62, 0.72) * step(ny, 0.6, 0.85), t = 1.15 + (n - 0.5) * 0.7 + y * 0.25;
    return mix([1.25, 1.1, 0.95], [0.75, 2.2, 0.55], g * 0.85).map((c) => c * t);
  });
  const on = (x, z, r) => Math.max(0, high(x, z)) + r * 0.08, m = Math.round(w * 1.5);
  for (let i = 0; i < m; i++) { const r = 0.32 + rnd(seed + i) ** 1.6 * 0.62, x = ((i + 0.5) / m - 0.5) * w * 0.94, z = (rnd(seed + i * 3) - 0.42) * d * 0.66; boulder(k, x, on(x, z, r), z, r * 1.15, r * 0.95, r, { seed: seed + i, moss: rnd(i) * 0.45, mud: on(x, z, r) - r * 0.35, ry: i }); }
  for (const s of w > 6 ? [-1, 1] : [1]) { const x = s * w * 0.2, z = 0.5; snag(k, [x - 0.9, on(x - 0.9, z, 0) - 0.15, z - 0.4], [x + 0.75, on(x, z, 0) + 0.75, z + 0.9], 0.15); }
  rubble(k, w * 3, w, d * 0.95, seed + 70); for (let i = 0; i < w / 1.6; i++) { const x = (rnd(seed + i * 11) - 0.5) * w * 0.8, z = (rnd(seed + i * 13) - 0.5) * 2.4; tuft(k, x, z, 1, Math.max(0, high(x, z))); }
  k.solid(0, 0, -0.1, w * 0.97, TALL, 3);
};
/** Hố sụp cắt ngang đường; đáy đen nằm cao hơn mặt đường 0.2 m để đường không lộ ra trong hố. Miệng hố đất nứt trồi lên, lòng hố tối dần, tảng đất và ván rơi nghiêng vào trong. */
const pit = (w, d, seed) => (k) => {
  const R = (x, z) => { const a = Math.atan2(z / d, x / w), n = noise(Math.cos(a) * 2.2 + seed, Math.sin(a) * 2.2 + seed) - 0.5; return Math.hypot(x / (w / 2), z / (d / 2)) * (1 + n * 0.34) + (noise(x * 2.4, z * 2.4 + seed) - 0.5) * 0.12; };
  const high = (x, z) => { const r = R(x, z); return r > 1.24 ? -1 : r > 0.96 ? 0.55 * step(1.24 - r, 0, 0.26) + (noise(x * 4, z * 4) - 0.5) * 0.1 : 0.2 + 0.35 * step(r, 0.74, 0.95); };
  mound(k, w * 1.5, d * 1.6, high, (x, y, z) => { const r = R(x, z), t = 1.2 + (noise(x * 3, z * 3) - 0.5) * 0.6; return r < 0.95 ? [1.1, 0.9, 0.75].map((c) => c * t * (0.015 + step(r, 0.72, 0.96))) : [1.3, 1.12, 0.92].map((c) => c * t); }, 0.13);
  for (let i = 0; i < Math.round((w + d) * 1.1); i++) {
    const a = (i / Math.round((w + d) * 1.1)) * PI * 2 + rnd(seed + i) * 0.3, x = (Math.cos(a) * w) / 2, z = (Math.sin(a) * d) / 2;
    if (i % 3 === 0) boulder(k, x * 1.08, 0.34, z * 1.08, 0.42 + rnd(i) * 0.25, 0.34, 0.36, { seed: seed + i, moss: 0.35, mud: 0.2, ry: i });
    else boulder(k, x * 0.95, 0.4, z * 0.95, 0.42 + rnd(i) * 0.2, 0.2, 0.34 + rnd(i + 5) * 0.18, { seed: seed + i, turf: true, n: 6, ry: -a, rz: 0.5 });
  }
  snag(k, [-w * 0.3, 0.05, d * 0.1], [w * 0.16, 0.75, -d * 0.36], 0.13);
  rubble(k, 12, w * 1.35, d * 1.4, seed); for (let i = 0; i < 5; i++) { const a = i * 1.35 + 0.4; tuft(k, Math.cos(a) * w * 0.62, Math.sin(a) * d * 0.64); }
  k.solid(0, 0, 0, w * 1.02, TALL, d * 0.72); k.solid(0, 0, 0, w * 0.7, TALL, d * 1.02);
};
/** Cây to đổ ngang đường, bật cả gốc rễ. */
function fallen(k) {
  k.bar('log', [-2.5, 0.62, 0], [2.9, 0.5, 0.15], 0.52, { top: 0.34, n: 12 }); k.bar('cloth', [2.9, 0.5, 0.15], [2.93, 0.5, 0.15], 0.32, { n: 12, t: '#c79a62' });
  for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2, r = 0.95 + rnd(i) * 0.55; k.bar('log', [-2.35, 0.68, 0], [-2.85 - rnd(i + 4) * 0.25, 0.68 + Math.sin(a) * r, Math.cos(a) * r], 0.17, { top: 0.03, n: 5, t: 0.8 }); }
  boulder(k, -2.62, 0.62, 0, 0.35, 0.95, 0.95, { seed: 5, turf: true, n: 8 });
  for (const [x, s, h] of [[0.2, 1, 1.1], [1.2, -1, 0.9], [1.9, 1, 1.2], [-0.8, -1, 0.8]]) { const e = [x + 0.7, 0.6 + h, s * 0.8]; k.bar('log', [x, 0.7, s * 0.2], e, 0.13, { top: 0.05 }); k.bar('log', [x + 0.35, 0.65 + h / 2, s * 0.5], [x + 0.2, 0.9 + h, s * 1.1], 0.06, { top: 0.02 }); }
  boulder(k, 0.9, 0.24, 0.95, 0.5, 0.42, 0.4, { seed: 14 }); boulder(k, -1.3, 0.2, 0.85, 0.36, 0.32, 0.32, { seed: 18 }); rubble(k, 8, 5.4, 2.6, 33);
  for (const [x, z] of [[-1.7, 0.8], [0.2, 0.75], [2.2, 0.7], [1.4, -0.7]]) tuft(k, x, z);
  k.solid(-0.1, 0, 0, 5.9, TALL, 1.1);
}
export const BARRIERS = {
  'đá tảng': one(0.3), 'đá tảng rêu': one(1), 'đống đá tảng': pile, 'dãy đá 4': row(4.6, 3), 'dãy đá 8': row(9.3, 10),
  'sạt lở 5': slide(5, 2), 'sạt lở 9': slide(9, 7), 'hố sụp': pit(3.2, 2.8, 3), 'đường sụp': pit(6.4, 3.4, 8), 'cây đổ': fallen,
};
