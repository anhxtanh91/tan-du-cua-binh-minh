// Xương: thay các hộp trắng trong bản nướng (hang sói, hầm mộ tầng hai) bằng sọ, lồng ngực, đốt sống, hàm, xương ống có khớp.
// Mỗi mảnh giữ nguyên tâm và mặt đáy của hộp cũ, nên bản đồ đã lưu vẫn tìm ra đúng vật.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DARK = [0.13, 0.09, 0.07], TOOTH = [1.12, 1.1, 1.02], WORN = [0.8, 0.74, 0.62], CORD = [0.3, 0.2, 0.13];
const TEXEL = 0.012, SIZE = 64;
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

function paint(g, tone = [1, 1, 1]) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(tone, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** Ống theo đường cong qua các điểm [x, y, z, bán kính, độ dẹt theo chiều cao]. jag: đầu cuối gãy lởm chởm. */
function tube(pts, tone, { seg = 9, steps = 4, jag = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2]))), N = (pts.length - 1) * steps, pos = [], idx = [];
  const side = V(0, 0, 0), up = V(0, 0, 0), R = rng(77);
  const teeth = Array.from({ length: seg }, () => R() * jag);
  for (let i = 0; i <= N; i++) {
    const t = i / N, f = t * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), k = f - a, s = k * k * (3 - 2 * k);
    const c = curve.getPoint(t), d = curve.getTangent(t), r = pts[a][3] + (pts[a + 1][3] - pts[a][3]) * s, flat = (pts[a][4] ?? 1) + ((pts[a + 1][4] ?? 1) - (pts[a][4] ?? 1)) * s;
    side.crossVectors(Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), d).normalize();
    up.crossVectors(d, side);
    for (let j = 0; j < seg; j++) {
      const q = (j / seg) * Math.PI * 2, v = c.clone().addScaledVector(side, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r * flat);
      if (i === N) v.addScaledVector(d, teeth[j]);
      pos.push(v.x, v.y, v.z);
      if (i < N) { const p = i * seg + j, o = i * seg + (j + 1) % seg; idx.push(p, o, p + seg, o, o + seg, p + seg); }
    }
  }
  for (const [ring, flip] of [[0, true], [N, false]]) {
    const c = curve.getPoint(ring / N), m = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    for (let j = 0; j < seg; j++) { const p = ring * seg + j, o = ring * seg + (j + 1) % seg; idx.push(...(flip ? [m, o, p] : [m, p, o])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  paint(g, tone);
  if (jag) g.attributes.color.setXYZ(pos.length / 3 - 1, ...DARK);      // lõi tuỷ tối ở chỗ gãy
  return g;
}
function ball(x, y, z, rx, ry = rx, rz = rx, tone, n = 10) {
  const g = new THREE.SphereGeometry(1, n, Math.max(6, Math.round(n * 0.7)));
  g.deleteAttribute('uv');
  return paint(g.scale(rx, ry, rz).translate(x, y, z), tone);
}
/** Răng, gai: chóp nhọn từ gốc a tới mũi b. */
function spike(a, b, r, tone = TOOTH, n = 5) {
  const d = V(...b).sub(V(...a)), g = new THREE.ConeGeometry(r, d.length(), n);
  g.deleteAttribute('uv');
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, tone);
}
const turn = (list, yaw, x = 0, z = 0, s = 1, y = 0) => list.map((g) => g.scale(s, s, s).rotateY(yaw).translate(x, y, z));

/** Xương ống nằm dọc trục x: một đầu chỏm tròn và mấu, đầu kia hai lồi cầu. */
const long = (L = 0.72, r = 0.032) => [
  tube([[-L / 2 + 0.05, 0.05, 0.012, r * 1.35], [-L / 4, 0.055, 0, r], [0.02, 0.06, -0.008, r * 0.92], [L / 4, 0.055, 0, r * 1.05], [L / 2 - 0.05, 0.05, 0, r * 1.6]]),
  ball(-L / 2 + 0.03, 0.055, 0.052, r * 1.5), tube([[-L / 2 + 0.05, 0.05, 0.005, r], [-L / 2 + 0.035, 0.053, 0.04, r * 0.85]]),
  ball(-L / 2 + 0.02, 0.05, -0.022, r * 1.45, r * 1.25, r * 1.15),
  ball(L / 2 - 0.035, 0.05, 0.034, r * 1.65, r * 1.45, r * 1.2), ball(L / 2 - 0.035, 0.05, -0.034, r * 1.65, r * 1.45, r * 1.2),
  ball(L / 2 - 0.015, 0.055, 0, r * 0.7, r * 0.9, r * 0.5, WORN),
];
const snapped = () => [
  tube([[-0.3, 0.05, 0, 0.05], [-0.18, 0.055, 0, 0.034], [0, 0.058, 0.005, 0.031], [0.1, 0.058, 0.01, 0.033]], undefined, { jag: 0.09 }),
  ball(-0.31, 0.05, 0.034, 0.052, 0.047, 0.04), ball(-0.31, 0.05, -0.034, 0.052, 0.047, 0.04),
  tube([[0.4, 0.04, 0.05, 0.045], [0.32, 0.045, 0.04, 0.032], [0.24, 0.045, 0.03, 0.03]], undefined, { jag: 0.07 }), ball(0.41, 0.045, 0.075, 0.045), ball(0.41, 0.04, 0.03, 0.04),
  spike([0.12, 0.012, -0.1], [0.24, 0.02, -0.08], 0.014, WORN), spike([0.2, 0.012, -0.03], [0.14, 0.02, -0.05], 0.01, WORN), spike([0.02, 0.012, 0.11], [0.09, 0.016, 0.13], 0.011, WORN),
];
/** Sọ sói, mõm hướng +x. */
const wolfSkull = () => {
  const out = [
    ball(-0.12, 0.15, 0, 0.15, 0.105, 0.105, undefined, 14),
    tube([[-0.02, 0.15, 0, 0.1, 0.85], [0.1, 0.125, 0, 0.082, 0.85], [0.24, 0.095, 0, 0.056, 0.95], [0.36, 0.08, 0, 0.047, 0.85], [0.4, 0.075, 0, 0.03, 0.8]], undefined, { seg: 12 }),
    tube([[-0.27, 0.2, 0, 0.012], [-0.16, 0.262, 0, 0.013], [-0.03, 0.235, 0, 0.01]]),                 // mào sọ
    ball(-0.25, 0.1, 0, 0.05, 0.05, 0.07), ball(0.395, 0.1, 0, 0.022, 0.026, 0.026, DARK),
    ball(0.33, 0.128, 0, 0.05, 0.012, 0.016, WORN),
  ];
  for (const s of [-1, 1]) {
    out.push(ball(0.045, 0.165, s * 0.076, 0.044, 0.04, 0.026, DARK), ball(-0.09, 0.1, s * 0.1, 0.05, 0.035, 0.02, [0.35, 0.27, 0.2]));
    out.push(tube([[0.1, 0.1, s * 0.07, 0.02], [0.02, 0.1, s * 0.135, 0.017], [-0.09, 0.11, s * 0.15, 0.016], [-0.18, 0.12, s * 0.1, 0.02]]));    // cung gò má
    out.push(tube([[0.02, 0.215, s * 0.05, 0.014], [0.065, 0.2, s * 0.085, 0.012]]));
    out.push(spike([0.345, 0.07, s * 0.034], [0.362, -0.008, s * 0.042], 0.017));
    for (let i = 0; i < 6; i++) out.push(spike([0.29 - i * 0.042, 0.065, s * (0.043 + i * 0.006)], [0.29 - i * 0.042, 0.026 - (i % 2) * 0.008, s * (0.046 + i * 0.006)], 0.015));
  }
  for (let i = -1; i <= 1; i++) out.push(spike([0.39, 0.062, i * 0.016], [0.394, 0.03, i * 0.016], 0.008));
  return out;
};
const jaw = () => {
  const out = [];
  for (const s of [-1, 1]) {
    out.push(tube([[-0.26, 0.15, s * 0.13, 0.014, 1.5], [-0.24, 0.07, s * 0.13, 0.024, 1.8], [-0.12, 0.04, s * 0.1, 0.02, 1.7], [0.08, 0.036, s * 0.055, 0.018, 1.6], [0.25, 0.04, s * 0.02, 0.02, 1.2]]));
    out.push(ball(-0.28, 0.085, s * 0.13, 0.022, 0.018, 0.034), spike([0.245, 0.055, s * 0.026], [0.27, 0.135, s * 0.034], 0.015));
    for (let i = 0; i < 7; i++) out.push(spike([0.19 - i * 0.042, 0.055, s * (0.033 + i * 0.0095)], [0.186 - i * 0.042, 0.092 + (i % 3 === 1 ? 0.014 : 0), s * (0.033 + i * 0.0095)], 0.014));
  }
  return out;
};
const vertebra = (x, z, yaw, k = 1) => turn([
  ball(0, 0.05, 0, 0.034, 0.042, 0.046), ball(0, 0.085, 0, 0.026, 0.02, 0.022, DARK),
  tube([[-0.005, 0.085, 0, 0.018, 1.4], [-0.03, 0.145, 0, 0.01, 1.4]]), tube([[0, 0.065, 0.03, 0.014], [-0.012, 0.055, 0.1, 0.01]]), tube([[0, 0.065, -0.03, 0.014], [-0.012, 0.055, -0.1, 0.01]]),
], yaw, x, z, k);
const spine = () => Array.from({ length: 8 }, (_, i) => vertebra(-0.36 + i * 0.1, Math.sin(i * 0.62) * 0.07, -Math.cos(i * 0.62) * 0.4, 1.08 - i * 0.045)).flat();
/** Lồng ngực: sống lưng nằm đất, sườn cong vút lên hai bên, một chiếc đã gãy. */
const cage = () => {
  const out = Array.from({ length: 8 }, (_, i) => vertebra(-0.42 + i * 0.12, 0, 0, 0.95)).flat();
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = -0.31 + i * 0.12, k = 1 - Math.abs(i - 2) * 0.09, cut = i === 4 && s > 0, w = 0.017;
    const pts = [[x, 0.06, s * 0.03, w * 1.2], [x + 0.01, 0.075, s * 0.16 * k, w], [x + 0.03, 0.2 * k, s * 0.265 * k, w], [x + 0.05, 0.34 * k, s * 0.255 * k, w * 0.85], [x + 0.065, 0.44 * k, s * 0.17 * k, w * 0.55]];
    out.push(tube(cut ? pts.slice(0, 3) : pts, undefined, { seg: 7, jag: cut ? 0.05 : 0 }));
  }
  return out;
};
const ribs = () => [
  tube([[-0.36, 0.03, 0.1, 0.03], [-0.3, 0.035, 0.06, 0.02], [-0.1, 0.05, -0.05, 0.02], [0.14, 0.04, -0.03, 0.018], [0.32, 0.025, 0.09, 0.012]]),
  tube([[-0.24, 0.03, -0.16, 0.028], [-0.18, 0.05, -0.1, 0.019], [-0.02, 0.085, 0.03, 0.019], [0.12, 0.05, 0.14, 0.017], [0.17, 0.025, 0.24, 0.012]]),
];
/** Xương bàn chân và vuốt rải rác. */
const paw = () => [
  ...[-1.5, -0.5, 0.5, 1.5].flatMap((k) => {
    const a = k * 0.2, at = (d, y) => [-0.2 + Math.cos(a) * d, y, Math.sin(a) * d * 1.25];
    return [tube([[...at(0.1, 0.03), 0.024], [...at(0.17, 0.035), 0.013], [...at(0.26, 0.03), 0.02]], undefined, { seg: 7 }), tube([[...at(0.29, 0.027), 0.018], [...at(0.33, 0.03), 0.012], [...at(0.38, 0.027), 0.016]], undefined, { seg: 7 }), spike(at(0.4, 0.03), at(0.49, 0.006), 0.015, CORD, 6)];
  }),
  ball(-0.13, 0.03, 0.03, 0.032, 0.028, 0.03), ball(-0.14, 0.03, -0.035, 0.03, 0.026, 0.03), ball(-0.19, 0.03, 0, 0.034, 0.03, 0.036),
].map((g) => g.scale(1, 1.45, 1));                // cao trên 6 cm thì chế độ xây dựng mới coi là một vật
/** Sọ người, mặt hướng +z. */
const skull = (n = 0) => {
  const out = [
    ball(0, 0.142, -0.025, 0.092, 0.09, 0.115, undefined, 14), ball(0, 0.085, 0.035, 0.066, 0.06, 0.056, undefined, 12), ball(0, 0.046, 0.055, 0.044, 0.034, 0.036),
    ball(0, 0.082, 0.09, 0.013, 0.02, 0.01, DARK), tube([[-0.058, 0.142, 0.072, 0.013], [0, 0.136, 0.092, 0.014], [0.058, 0.142, 0.072, 0.013]]),
  ];
  for (const s of [-1, 1]) {
    out.push(ball(s * 0.034, 0.112, 0.079, 0.023, 0.021, 0.016, DARK), tube([[s * 0.036, 0.078, 0.078, 0.013], [s * 0.072, 0.086, 0.04, 0.011], [s * 0.084, 0.1, -0.01, 0.01]]));
  }
  for (let i = -3; i <= 3; i++) if (i !== (n % 5) - 2) out.push(spike([i * 0.0115, 0.036, 0.088 - i * i * 0.0022], [i * 0.0115, 0.014, 0.09 - i * i * 0.0022], 0.0075));
  if (n % 3 === 1) out.push(ball(0.045, 0.205, 0.02, 0.022, 0.016, 0.02, DARK, 7));             // lỗ thủng
  return out;
};
/** Song chắn cửa mộ: ba xương ống dựng nối nhau, khớp quấn dây. */
const bar = (H, n) => {
  const L = H / 3, out = [];
  for (let i = 0; i < 3; i++) {
    const g = long(L + 0.03, 0.03).map((q) => q.translate(0, -0.055, 0));
    out.push(...g.map((q) => (((i + n) % 2) ? q.rotateY(Math.PI) : q).rotateX(n + i * 1.3).rotateZ(Math.PI / 2).translate(0, -H / 2 + L * (i + 0.5), 0)));
    if (i) for (const d of [-0.022, 0, 0.022]) out.push(ball(0, -H / 2 + L * i + d, 0, 0.066, 0.014, 0.066, CORD, 9));
  }
  return out;
};

const FLOOR = [cage, long, wolfSkull, spine, () => long(0.6, 0.028), jaw, snapped, ribs, paw];
const TOMB = [() => long(0.6, 0.027), () => skull(1), ribs, snapped, () => turn(skull(3), 0.5), () => [...long(0.56, 0.026), ...turn(long(0.5, 0.024), 1.1, 0.02, 0.02, 1, 0.045)]];

let mat;
function material() {
  if (mat) return mat;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), R = rng(4211);
  cv.width = cv.height = SIZE;
  const dot = (x, y, c) => { g.fillStyle = c; g.fillRect(((x % SIZE) + SIZE) % SIZE, ((y % SIZE) + SIZE) % SIZE, 1, 1); };
  g.fillStyle = '#c2b48f'; g.fillRect(0, 0, SIZE, SIZE);
  // thớ dọc sáng tối, vệt ố, lỗ xốp, vết nứt
  for (let i = 0; i < 150; i++) { const x = R() * SIZE | 0, y = R() * SIZE | 0, n = 4 + R() * 12, c = ['#cfc29e', '#d8cdab', '#b5a681', '#aa9a75'][R() * 4 | 0]; for (let k = 0; k < n; k++) dot(x + k, y, c); }
  for (let i = 0; i < 9; i++) { const x = R() * SIZE, y = R() * SIZE, r = 2 + R() * 4; for (let k = 0; k < r * r * 2; k++) { const a = R() * 6.3, d = Math.sqrt(R()) * r; dot(x + Math.cos(a) * d * 1.6 | 0, y + Math.sin(a) * d | 0, R() < 0.5 ? '#9c8a63' : '#a99873'); } }
  for (let i = 0; i < 46; i++) dot(R() * SIZE | 0, R() * SIZE | 0, '#8a7856');
  for (let i = 0; i < 9; i++) { let x = R() * SIZE | 0, y = R() * SIZE | 0; for (let k = 0, n = 6 + R() * 12; k < n; k++) { dot(x, y, '#6d5c40'); dot(x, y + 1, '#ddd3b2'); x++; if (R() < 0.35) y += R() < 0.5 ? 1 : -1; } }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  return mat = new THREE.MeshLambertMaterial({ map: t, vertexColors: true });
}

/** Ghép các mảnh; đứng đúng đáy base (toạ độ riêng của vật), tâm ngang ở gốc. */
function build(parts, base, upright = false) {
  const g = mergeGeometries(parts.map((p) => { p.deleteAttribute('uv'); return p; })), p = g.attributes.position, c = g.attributes.color, uv = new Float32Array(p.count * 2), k = 1 / (TEXEL * SIZE);
  g.computeBoundingBox();
  const b = g.boundingBox, h = b.max.y - b.min.y;
  g.translate(-(b.min.x + b.max.x) / 2, base === null ? 0 : base - b.min.y, upright ? 0 : -(b.min.z + b.max.z) / 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = upright ? 1 : 0.5 + 0.5 * THREE.MathUtils.smoothstep(y - base, 0, Math.min(0.1, h * 0.8));   // chân xương sẫm vì ám đất
    c.setXYZ(i, c.getX(i) * a, c.getY(i) * a * (0.94 + 0.06 * a), c.getZ(i) * a * (0.85 + 0.15 * a));
    if (upright) uv.set([y * k, (x + z) * k], i * 2); else uv.set([x * k, (y + z) * k], i * 2);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingBox();
  return g;
}

const near = (c, r, g, b) => c && Math.abs(c[0] - r) < 0.005 && Math.abs(c[1] - g) < 0.005 && Math.abs(c[2] - b) < 0.005;
const cache = new Map();
let spare = 0;      // vật do logic điều khiển (song chắn) không có sẵn vị trí: chia kiểu lần lượt
/** Lưới xương thay cho nút n của bản nướng, hoặc null nếu n không phải xương. mo: vật liệu gốc, box: khung hộp cũ. */
export function boneMesh(n, mo, box) {
  const den = near(mo?.color, 0.86, 0.82, 0.72), tomb = near(mo?.color, 0.8, 0.76, 0.66);
  if ((!den && !tomb) || mo.tex) return null;
  const s = box.getSize(V(0, 0, 0)), x = n.xf ? Math.round(n.xf[9] * 100) : 36 * spare++, at = Math.abs(x);
  let key, make;
  if (s.y > 2 && s.x < 0.2) { const i = Math.round(at / 36) % 7; key = `song${i}`; make = () => build(bar(s.y, i), null, true); } else if (s.x > 1 || s.y > 1) return null;
  else if (s.y > 0.15) { const i = Math.round(at / 33) % 15; key = `sọ${i}`; make = () => build(turn(skull(i), ((i * 7) % 5 - 2) * 0.14), box.min.y); } else {
    const list = den ? FLOOR : TOMB, i = Math.round(den ? (x + 11320) / 110 : (x - 2300) / 200), k = ((i % list.length) + list.length) % list.length;
    key = `${den}${k}`; make = () => build(list[k](), box.min.y);
  }
  if (!cache.has(key)) cache.set(key, make());
  const m = new THREE.Mesh(cache.get(key), material());
  m.castShadow = m.receiveShadow = true;
  return m;
}
