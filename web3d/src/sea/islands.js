// Vùng khơi của hải chiến: các đảo (vách đá, bãi cọ, rạn đá), khoảng cách tới bờ cho tàu né và cho mặt nước tô màu.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { tex } from '../materials.js';
import { Props, buildProp, propFn } from '../map/props.js';
import { SEA } from '../map/sea.js';
import { LAIRS, ROAM } from './data.js';
import { TOWN } from '../map/town.js';

/** Vùng biển đánh nhau: ô vuông cạnh 1600 m, từ Bến Thuyền Gió ra khơi đông và lên hết bờ bắc Bến Thuyền Gió. Toạ độ biển: +x là đông (x của bản đồ đổi dấu), +z là nam như bản đồ, y = 0 là mặt nước. */
export const HALF_MAP = 800, MID = { x: 890, z: -560 };
const PI = Math.PI;
function rnd(i) { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, h = (a, b) => rnd(a * 1.3 + b * 57.7), u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };

/** Các đảo lúc đầu. kind: cliff vách đá có nhà, palm đảo cát có cọ, rock rạn đá. [x, z, bán kính, kind, dẹt theo z] */
const FIRST = [
  [528, -208, 27, 'cliff', 1.25], [718, -254, 32, 'cliff', 0.9], [404, -136, 22, 'palm', 1], [656, -44, 30, 'cliff', 0.85],
  [560, -390, 28, 'palm', 0.8], [352, -416, 14, 'rock', 1], [430, 100, 24, 'palm', 0.8], [820, -470, 16, 'rock', 1.1],
];
/**
 * Đảo là vật trên bản đồ như mọi vật khác (sửa bằng F2), mã `đảo:kiểu|bán kính|dẹt|hạt giống`; đổi cỡ là đổi bán kính trong mã nên nhà, cây trên đảo giữ nguyên cỡ.
 * n: hạt giống của hình đảo; số lẻ thì đảo vách đá có hải đăng, đảo cọ có rương.
 */
export const ISLE = 'đảo:', isIsle = (p) => p.startsWith(ISLE), R_MIN = 8, R_MAX = 70;
const code = (kind, r, flat, n) => `${ISLE}${kind}|${r}|${flat}|${n}`;
export const parseIsle = (p) => { const [kind, r, flat, n] = p.slice(ISLE.length).split('|'); return { kind, r: +r, flat: +flat, n: +n, x: 0, z: 0, a: 0 }; };
/** Mã của đảo ấy với bán kính nhân lên k lần. */
export const growIsle = (p, k) => { const s = parseIsle(p); return code(s.kind, Math.min(R_MAX, Math.max(R_MIN, Math.round(s.r * k * 10) / 10)), s.flat, s.n); };
/** Đặt các đảo lúc đầu lên bản đồ, một lần cho mỗi bản đồ (khoá JSON `isles`). */
export const settleIsles = (d) => ({ ...d, isles: 1, objects: [...(d.objects ?? []), ...FIRST.concat(outer()).map(([x, z, r, kind, flat], n) => ({ p: code(kind, r, flat, n), x: -x, z, g: 0, dy: 0, r: 0, s: 1 }))] });
/** Giữ đảo nằm trong vùng biển lái tàu; toạ độ bản đồ. */
export const inSea = (x, z, m = 20) => ({ x: Math.min(-MID.x + HALF_MAP - m, Math.max(-MID.x - HALF_MAP + m, x)), z: Math.min(MID.z + HALF_MAP - m, Math.max(MID.z - HALF_MAP + m, z)) });
/** Các đảo của chuyến biển này, toạ độ biển. */
let ISLES = [], stamp = null;
/** Lấy đảo từ các vật trên bản đồ. Trả về true nếu có gì đổi so với lần trước. */
export function readIsles(objects) {
  const l = objects.filter((o) => isIsle(o.p)), k = l.map((o) => [o.p, o.x, o.z, o.r].join()).join(';');
  if (k === stamp) return false;
  stamp = k; ISLES = l.map((o) => ({ ...parseIsle(o.p), x: -o.x, z: o.z, a: (-o.r * PI) / 180 }));
  for (const g of all.children) g.userData.free();
  all.clear(); up.clear();
  return true;
}
/** Đảo ở khơi xa: rải theo hạt giống cố định, cách nhau và cách chỗ cướp tụ tập một quãng cho tàu xoay trở. */
function outer() {
  const out = [], busy = [...ROAM, ...LAIRS.map((r) => r.at)];
  for (let i = 0; i < 900 && out.length < 15; i++) {
    const x = 330 + rnd(i + 0.3) * 1300, z = -1310 + rnd(i + 0.7) * 1500, kind = ['cliff', 'palm', 'rock', 'cliff', 'palm'][i % 5], r = kind === 'rock' ? 12 + rnd(i + 0.5) * 8 : 20 + rnd(i + 0.5) * 20;
    if (x < 920 && z > -640) continue;
    if (out.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] + r + 190) || busy.some(([a, b]) => Math.hypot(a - x, b - z) < r + 26)) continue;
    out.push([Math.round(x), Math.round(z), Math.round(r), kind, 0.8 + Math.round(rnd(i + 0.9) * 4) / 10]);
  }
  return out;
}

/** Khoảng cách từ (x, z) tới bờ đảo s: âm là trong đảo. */
function offIsle(s, x, z) {
  const X = x - s.x, Z = z - s.z, c = Math.cos(s.a), q = Math.sin(s.a), dx = X * c - Z * q, dz = (X * q + Z * c) / s.flat, d = Math.hypot(dx, dz);
  if (d > s.r * 1.5 + 45) return d - s.r;
  const a = Math.atan2(dz, dx), w = s.kind === 'rock' ? 0.22 : 0.11;
  const R = s.r * (1 + w * Math.sin(a * 3 + s.n * 2.1) + w * 0.7 * Math.sin(a * 5 + s.n) + w * 0.4 * Math.sin(a * 9 + s.n * 3));
  return (d - R) * (s.flat < 1 ? 0.5 + s.flat / 2 : 1);
}
const N = 640, STEP = (2 * HALF_MAP) / N;          // lưới đo khoảng cách tới bờ, 2,5 m một ô
let nav = null;
const px = (x, m) => (x - m + HALF_MAP) / STEP - 0.5;
/** Khoảng cách tới bờ, đảo hay sàn làng gần nhất (m), âm là trên bờ. */
export function shoreAt(x, z) {
  const u = Math.min(N - 1.001, Math.max(0, px(x, MID.x))), v = Math.min(N - 1.001, Math.max(0, px(z, MID.z))), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * N + i;
  return (nav[k] * (1 - f) + nav[k + 1] * f) * (1 - g) + (nav[k + N] * (1 - f) + nav[k + N + 1] * f) * g;
}
/** Hướng ra xa bờ nhất. */
export function seaward(x, z, out = new THREE.Vector2()) { const e = 1.5; return out.set(shoreAt(x + e, z) - shoreAt(x - e, z), shoreAt(x, z + e) - shoreAt(x, z - e)).normalize(); }

/** Khoảng cách tới ô gần nhất có on(k), theo mét. */
function spread(on) {
  const d = new Float32Array(N * N), D = Math.SQRT2;
  for (let k = 0; k < d.length; k++) d[k] = on(k) ? 0 : 1e4;
  for (const s of [1, -1]) for (let n = 0; n < N * N; n++) {
    const k = s > 0 ? n : N * N - 1 - n, i = k % N, j = (k / N) | 0;
    for (const [a, b, c] of [[-1, 0, 1], [0, -1, 1], [-1, -1, D], [1, -1, D]]) { const p = i + a * s, q = j + b * s; if (p >= 0 && q >= 0 && p < N && q < N) d[k] = Math.min(d[k], d[q * N + p] + c); }
  }
  for (let k = 0; k < d.length; k++) d[k] *= STEP;
  return d;
}
/**
 * Đo lại bờ biển thật của bản đồ (người chơi sửa được bằng F2). dry(x, z): chỗ ấy là đất; stuck(x, z): sàn, cọc, thuyền neo mà tàu không đi qua được.
 * Trả về ảnh hai kênh cho mặt nước, 0..255 là -8..56 m: đỏ là tới bờ gần nhất kể cả đảo, lục là chỉ tính đất liền.
 */
export function survey(dry, stuck) {
  const land = new Uint8Array(N * N), wood = new Uint8Array(N * N), at = (i, m) => m - HALF_MAP + (i + 0.5) * STEP, d = new Uint8Array(N * N * 2), byte = (q) => Math.min(255, Math.max(0, (q + 8) * 4));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = at(i, MID.x), z = at(j, MID.z), k = j * N + i; if (dry(x, z)) land[k] = 1; else if (stuck(x, z)) wood[k] = 1; }
  const out = spread((k) => land[k]), into = spread((k) => !land[k]), off = spread((k) => wood[k]);
  nav = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, coast = land[k] ? 1 - into[k] : out[k] - 1;
    nav[k] = coast; d[k * 2 + 1] = byte(coast);
  }
  // mỗi đảo chỉ ghi lên vùng quanh nó
  for (const s of ISLES) {
    const R = s.r * 1.4 + 62, i0 = Math.max(0, Math.floor(px(s.x - R, MID.x))), i1 = Math.min(N - 1, Math.ceil(px(s.x + R, MID.x))), j0 = Math.max(0, Math.floor(px(s.z - R, MID.z))), j1 = Math.min(N - 1, Math.ceil(px(s.z + R, MID.z)));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * N + i; nav[k] = Math.min(nav[k], offIsle(s, at(i, MID.x), at(j, MID.z))); }
  }
  for (let k = 0; k < N * N; k++) { d[k * 2] = byte(nav[k]); nav[k] = Math.min(nav[k], off[k] - 1); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}

function heightOn(s, x, z) {
  const d = -offIsle(s, x, z), n = noise(x * 0.35 + s.n * 9, z * 0.35), f = noise(x * 1.1, z * 1.1);
  if (d <= 0) return d * 0.35;
  if (s.kind === 'palm') return Math.min(1.1 + n * 0.9, d * 0.2) + (d > 7 ? Math.min(1, (d - 7) * 0.12) * n * 1.5 : 0);
  if (s.kind === 'rock') { const p = noise(x * 0.24 + 40 + s.n, z * 0.24); return Math.min(d * 0.9, Math.max(0.15, (p - 0.38) * 11 + f * 1.6)); }
  const edge = THREE.MathUtils.smoothstep(d + (n - 0.5) * 1.6, 0.2, 2), up = THREE.MathUtils.smoothstep(d + (n - 0.5) * 4, s.r * 0.36, s.r * 0.36 + 1.6);
  return edge * (4.6 + n * 0.7) + up * 3.6 + f * 0.15;
}

const mat = () => customLambert({ tGrass: { value: tex('hd2d/octo/grass_top.png', true) }, tSand: { value: tex('hd2d/ground/sand.png', true) } }, /* glsl */`
  vec3 nn = normalize(cross(dFdx(vWpos), dFdy(vWpos)));
  float flatness = smoothstep(0.5, 0.72, abs(nn.y) + (vnoise(vWpos.xz * 1.3) - 0.5) * 0.18), h = vWpos.y + ${SEA.toFixed(1)}, y = h + (vnoise(vWpos.xz * 0.8) - 0.5) * 0.7;
  vec3 sand = texture2D(tSand, vWpos.xz * 0.25).rgb * vec3(1.22, 1.12, 0.92), grass = texture2D(tGrass, vec2(vWpos.x, -vWpos.z) * 0.25).rgb * vec3(1.28, 1.22, 0.9);
  // vách đá: thớ ngang gồ ghề, khe sẫm, mảng rêu
  float band = vnoise(vec2((vWpos.x + vWpos.z) * 0.55, vWpos.y * 1.5)) * 0.6 + vnoise(vec2((vWpos.x - vWpos.z) * 1.9, vWpos.y * 2.6)) * 0.4;
  vec3 rock = mix(vec3(0.12, 0.105, 0.105), vec3(0.36, 0.31, 0.26), smoothstep(0.25, 0.75, band));
  rock = mix(rock, vec3(0.13, 0.19, 0.06), smoothstep(0.62, 0.8, vnoise(vWpos.xz * 0.5 + vWpos.y)) * 0.6);
  vec3 top = mix(sand, grass, smoothstep(1.0, 1.5, y));
  diffuseColor.rgb = mix(rock, top, flatness);
  diffuseColor.rgb *= mix(0.42, 1.0, smoothstep(-0.2, 0.75, h));`);

/** Cây 2D từ ảnh của game, chân cây ở y = 0. */
const TREES = { pine: ['hd2d/octo/pine_0.png', 108, 248], pine2: ['hd2d/octo/pine_1.png', 92, 212], cherry: ['hd2d/octo/dawn_cherry.png', 240, 240], palm: ['hd2d/octo/palm_0.png', 256, 256, 1], palm1: ['hd2d/octo/palm_1.png', 256, 256, 1], palm2: ['hd2d/octo/palm_2.png', 256, 256, 1], bush: ['hd2d/octo/palm_bush.png', 256, 256, 1], tuft: ['hd2d/octo/grass_clump.png', 48, 32] };
export const SEA_ART = [...Object.values(TREES).map(([p]) => p), 'hd2d/ground/sand.png', 'hd2d/octo/grass_top.png'];

/** Gom cả cây cối của một đảo vào một khối cho nhẹ. Cây ngả về phía máy quay để nhìn từ trên cao không bị dẹt. */
function plant(k, id, x, y, z, s = 1) {
  const [img, w, h] = TREES[id], m = 0.034 * s;
  k.at(x, y - 0.12, z, 0, () => k.card('ảnh:' + img, 0, 0, 0, w * m, h * m, { rx: -0.42 }));
}
function rocks(k, x, y, z, s, n) { k.lump('rock', x, y, z, s * 1.2, s, s, { rough: 0.4, seed: n, t: 0.8 }); k.lump('rock', x + s, y - s * 0.2, z + s * 0.5, s * 0.6, s * 0.55, s * 0.6, { rough: 0.45, seed: n + 3, t: 0.7 }); }

/** Nhà trên đảo dùng chung một khối cho mọi đảo. */
const homes = new Map(), home = (id) => { if (!homes.has(id)) homes.set(id, buildProp(TOWN + id)); return homes.get(id).make(); };
/** Dựng đảo s quanh gốc toạ độ, theo toạ độ biển. Góc xoay s.a tính luôn vào hình, vì cây phải luôn quay mặt về máy quay. */
export function buildIsle(at) {
  const s = { ...at, x: 0, z: 0 }, g = new THREE.Group(), ca = Math.cos(s.a), sa = Math.sin(s.a), spin = (x, z) => [x * ca + z * sa, z * ca - x * sa];
  const c = s.kind === 'rock' ? 0.7 : 0.85, R = s.r * 1.35 + 3, RX = R * Math.max(Math.abs(ca), Math.abs(sa) * s.flat, s.a % PI ? 1 : 0), RZ = s.a % PI ? R * Math.max(1, s.flat) : R * s.flat, nx = Math.ceil((2 * RX) / c), nz = Math.ceil((2 * RZ) / c), pos = [], ix = [], keep = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = i * c - RX, z = j * c - RZ, y = heightOn(s, x, z); pos.push(x, Math.max(-1.5, y), z); keep.push(y > -1.4); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (keep[a] || keep[b] || keep[a + 1] || keep[b + 1]) ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(ix); geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, buildIsle.mat ??= mat()); land.name = 'đất đảo'; land.castShadow = land.receiveShadow = true;
  g.add(land);
  const k = new Props(), H = (x, z) => heightOn(s, x, z), put = (id, x, z, ry = 0, dy = 0) => { const m = home(id); m.position.set(x, H(x, z) + dy, z); m.rotation.y = ry + s.a; g.add(m); return m; };
  const strew = (n, f, seed) => { for (let i = 0; i < n; i++) { const a = rnd(seed + i) * 2 * PI, r = Math.sqrt(rnd(seed + i + 50)) * s.r, [x, z] = spin(Math.cos(a) * r, Math.sin(a) * r * s.flat); f(x, z, -offIsle(s, x, z), i); } };
  const lots = [];
  if (s.kind === 'cliff') {
    for (const [n, id, a, r] of [[0, 'nhà tranh', 1.9, 0.2], [1, s.n % 2 ? 'hải đăng' : 'nhà kho', -0.6, 0.12], [2, 'nhà tranh', 0.5, 0.62]]) { const [x, z] = spin(Math.cos(a) * s.r * r, Math.sin(a) * s.r * r * s.flat); if ((n === 2 && s.r < 26) || (n && s.r < 18)) continue; put(id, x, z, 0, -0.1); lots.push([x, z]); }
    // cầu gỗ ở mặt nam: chỗ có bờ, chìa ra nước
    let zz = 0; while (offIsle(s, ...spin(4, zz)) < 1) zz += 0.5;
    const [px, pz] = spin(4, zz + 1.5);
    k.at(px, 0, pz, s.a, () => { for (const a of [-1.3, 1.3]) for (const b of [-3, 0, 3]) k.rod('log', a, -1.5, b, 0.16, 2.6); k.box('plank', 0, 0.8, 0, 3, 0.16, 7.4, { grain: 1 }); k.at(0, 0.96, 1.2, 0, () => k.crate(0.8, 0, 0, 0.8, 0.3)); });
    strew(26, (x, z, d, i) => { if (d > 3 && lots.every(([a, b]) => Math.hypot(a - x, b - z) > 5.5)) plant(k, i % 7 === 3 ? 'cherry' : i % 2 ? 'pine' : 'pine2', x, H(x, z), z, 0.75 + rnd(i) * 0.3); }, s.n * 31);
    strew(18, (x, z, d, i) => { if (d > 2) plant(k, 'tuft', x, H(x, z), z, 1.2); if (d < 1.2 && d > -2.5) rocks(k, x, 0.1, z, 0.8 + rnd(i) * 0.9, i); }, s.n * 17 + 5);
  } else if (s.kind === 'palm') {
    strew(20, (x, z, d, i) => { if (d > 3.2) plant(k, ['palm', 'palm1', 'palm2', 'bush'][i % 4], x, H(x, z), z, 0.95 + rnd(i) * 0.25); }, s.n * 23);
    strew(12, (x, z, d, i) => { if (d < 3 && d > -2) rocks(k, x, 0.15, z, 0.7 + rnd(i + 3) * 0.9, i); }, s.n * 29);
    if (s.r > 22) { put('chòi câu', ...spin(s.r * 0.35, 1), 0.4); put('thuyền chèo', ...spin(-s.r * 0.3, s.r * s.flat * 0.72), 0.7, 0.1); }
    if (s.n % 2) { const [x, z] = spin(0, 3); k.at(x, H(x, z) + 0.05, z, 0.5 + s.a, () => propFn('rương gỗ')(k)); }
  } else strew(26, (x, z, d, i) => {
    if (d > -3) rocks(k, x, Math.max(0, H(x, z)) * 0.8, z, 0.9 + rnd(i) * 1.5, i);
    // san hô ở quanh rạn
    if (d < 1 && i % 2) for (let b = 0; b < 6; b++) { const a = b * 1.05; k.bar('cloth', [x, -0.2, z], [x + Math.cos(a) * 0.8, 0.9 + rnd(b + i) * 0.6, z + Math.sin(a) * 0.8], 0.12, { top: 0.05, n: 5, t: i % 4 === 1 ? '#6fc3c9' : '#e2836a' }); }
  }, s.n * 13);
  const rest = k.build().make(); g.add(rest);
  g.userData.free = () => { geo.dispose(); for (const m of rest.children) m.geometry?.dispose(); };
  return g;
}

/** Quần đảo: đảo nào tới gần mới dựng, dựng rồi thì giữ lại cho những chuyến sau. */
const all = new THREE.Group(), up = new Set();
export const isles = () => all;
/** Dựng nhiều nhất n đảo chưa có trong vòng reach mét quanh (x, z), gần trước. */
export function raise(x, z, reach, n) {
  const far = (s) => Math.hypot(s.x - x, s.z - z) - s.r;
  for (const s of ISLES.filter((q) => !up.has(q) && far(q) < reach).sort((a, b) => far(a) - far(b)).slice(0, n)) { up.add(s); const g = buildIsle(s); g.position.set(s.x, 0, s.z); all.add(g); }
}
