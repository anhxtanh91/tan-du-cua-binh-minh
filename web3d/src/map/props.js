// Vật dựng bằng mã cho chế độ xây dựng (tiếp theo town.js): bến cảng, thành đá, nông trại, chợ, đồ trong làng, phế tích, trại lính.
// Mã vật là "xây:tên". Mặt trước quay về +z, gốc toạ độ ở giữa chân, đơn vị mét. Ảnh vân: map/townTex.js.
import * as THREE from 'three';
import { BARRIERS } from './barriers.js';
import { CLIMB_KIT } from './climb.js';
import { GATE_KIT } from './gateKit.js';
import { SLIDES } from './slides.js';
import { STILTS } from './stilts.js';
import { RACE_KIT } from './raceKit.js';
import { GOLD, IRON, Kit, TOWN } from './town.js';

const PI = Math.PI, HALF = PI / 2;
/** Số giả ngẫu nhiên cố định theo i. */
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export class Props extends Kit {
  /** Thanh tròn nối hai điểm. */
  bar(mat, a, b, r, o = {}) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), h = d.length(), g = new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 6), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.max(0.5, r * 6.3)) / 2, (uv.getY(i) * h) / 2);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...A.addScaledVector(d, h / 2).toArray());
    this.add(mat, g, o.t);
  }
  /** Khối tròn xoay quanh trục đứng tại (x, z); pts: [bán kính, cao]. */
  lathe(mat, x, y, z, pts, o = {}) {
    const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), o.n ?? 12), uv = g.attributes.uv, p = g.attributes.position, R = Math.max(...pts.map(([r]) => r)), wrap = Math.max(1, Math.round(R * PI));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wrap, p.getY(i) / 2 + (o.flat ? Math.hypot(p.getX(i), p.getZ(i)) / 2 : 0));
    const f = g.toNonIndexed();
    f.computeVertexNormals();
    this.add(mat, f.translate(x, y, z), o.t);
  }
  /** Cục đá, quả, đầu: khối ít mặt, méo nhẹ theo seed. */
  lump(mat, x, y, z, rx, ry = rx, rz = rx, o = {}) {
    const g = new THREE.IcosahedronGeometry(1, o.n ?? 1), p = g.attributes.position, uv = g.attributes.uv, k = o.rough ?? 0;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), q = 1 + k * (rnd(Math.round(a * 50) + Math.round(b * 50) * 3 + Math.round(c * 50) * 7 + (o.seed ?? 1)) - 0.5);
      p.setXYZ(i, a * rx * q, b * ry * q, c * rz * q);
      uv.setXY(i, (a * rx + c * rz) / 2, (b * ry + c * rz * 0.5) / 2);
    }
    g.computeVertexNormals();
    if (o.ry) g.rotateY(o.ry);
    this.add(mat, g.translate(x, y, z), o.t);
  }
  /** Vỏ thuyền dài L theo x (mũi ở +x), rộng W, mạn cao H, đáy ở y = -draft. */
  hull(mat, L, W, H, draft, o = {}) {
    const N = 14, R = [[0, 0], [0.55, 0.12], [0.88, 0.45], [1, 1]], sec = (i) => {
      const u = i / N, w = (u < 0.35 ? 0.62 + 0.38 * Math.sin((u / 0.35) * HALF) : Math.cos(((u - 0.35) / 0.65) * HALF) ** 0.7) * (o.sharp && u < 0.35 ? Math.sin((u / 0.35) * HALF) ** 0.6 : 1), up = (u > 0.5 ? (u - 0.5) ** 2 * 1.5 : (0.5 - u) ** 2 * 0.7) * H, x = (u - 0.5) * L;
      return R.map(([a, b]) => [x + (b - 1) * (u > 0.8 ? (u - 0.8) * L * 0.6 : 0), -draft + b * (H + up) + (u > 0.7 ? (1 - b) * (u - 0.7) * H * 1.3 : 0), (a * w * W) / 2]);
    };
    const quad = (list, q, s) => { const [a, b, c, d] = s > 0 ? q : [q[1], q[0], q[3], q[2]]; list.push(...a, ...b, ...c, ...a, ...c, ...d); };
    const out = [], inn = [], rim = [], flip = ([x, y, z], s) => [x, y, z * s];
    for (let i = 0; i < N; i++) for (const s of [1, -1]) {
      const A = sec(i), B = sec(i + 1);
      for (let j = 0; j < 3; j++) { quad(out, [flip(A[j], s), flip(B[j], s), flip(B[j + 1], s), flip(A[j + 1], s)], s); quad(inn, [flip(A[j + 1], s), flip(B[j + 1], s), flip(B[j], s), flip(A[j], s)], s); }
      rim.push([flip(A[3], s), flip(B[3], s)]);
    }
    const S = sec(0);
    // ván đuôi: khép kín cả hai nửa, thớ gỗ chạy ngang như ván mạn
    const stern = [];
    for (let j = 0; j < 3; j++) { const [a, b] = [S[j], S[j + 1]]; stern.push(...flip(a, 1), ...flip(b, 1), ...flip(b, -1), ...flip(a, 1), ...flip(b, -1), ...flip(a, -1)); }
    const back = stern.flatMap((_, i) => (i % 9 ? [] : [stern.slice(i + 3, i + 6), stern.slice(i, i + 3), stern.slice(i + 6, i + 9)])).flat().map((v, i) => (i % 3 ? v : v + 0.05));
    const mk = (list, t) => { const g = new THREE.BufferGeometry(), uv = []; g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); for (let i = 0; i < list.length; i += 3) uv.push(list[i + 1] / 2 + Math.abs(list[i + 2]) / 3, list[i] / 2); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.add(mat, g, t); };
    mk(out, o.t ?? 1); mk(inn, (o.in ?? 0.62));
    if (S[3][2] > 0.02) {
      const mkS = (list, t) => { const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < list.length; i += 3) uv.push(list[i + 1] / 2, list[i + 2] / 2); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); this.add(mat, g, t); };
      mkS(stern, o.t ?? 1); mkS(back, o.in ?? 0.62);
      this.bar('beam', flip(S[3], 1), flip(S[3], -1), (o.rim ?? 0.05) * 1.15, { t: o.rt ?? 1.15 });
      for (const s of [1, -1]) for (let j = 1; j < 3; j++) this.bar('beam', flip(S[j], s), flip(S[j + 1], s), (o.rim ?? 0.05) * 0.8, { t: o.rt ?? 1.15 });
    }
    for (const [a, b] of rim) this.bar('beam', a, b, o.rim ?? 0.05, { t: o.rt ?? 1.15 });
    return sec;
  }
  /** Sàn thuyền ở độ cao y, ôm theo vỏ (sec do hull trả về). */
  deck(sec, y, from = 1, to = 13) {
    const at = (i) => { const s = sec(i), j = Math.max(0, s.findIndex((q, k) => k && q[1] >= y) - 1), a = s[j], b = s[j + 1] ?? a, t = b === a ? 0 : Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1]))); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
    for (let i = from; i < to; i++) { const [x0, z0] = at(i), [x1, z1] = at(i + 1); this.slab('plank', [[x0, -z0], [x1 + 0.005, -z1], [x1 + 0.005, z1], [x0, z0]], 0, 0.04, { flatY: y, t: 0.9 + (i % 2) * 0.08 }); }
  }
  slab(mat, pts, z, d, o = {}) {
    if (o.flatY === undefined) return super.slab(mat, pts, z, d, o);
    // mặt phẳng nằm ngang: vẽ trên (x, z) rồi đặt ở độ cao flatY
    const old = this.M.clone();
    this.M.multiply(new THREE.Matrix4().makeRotationX(HALF).setPosition(0, o.flatY + d, 0));
    super.slab(mat, pts, 0, d, { t: o.t });
    this.M.copy(old);
  }
  solidRod(x, y, z, r, h) { this.cols.push({ n: { cyl: [r, h] }, M: this.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y + h / 2, z)) }); }
  light(x, y, z, r = 6, e = 1.4, col = [1, 0.76, 0.45, 1]) { this.lights.push({ n: { col, e, r, att: 1 }, p: new THREE.Vector3(x, y, z).applyMatrix4(this.M) }); }
  /** Bánh xe có nan, trục theo z. */
  wheel(x, y, z, r, o = {}) {
    const n = 14;
    for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; this.box('beam', x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93 - 0.05, z, r * 0.17, 0.1 + r * 0.38, 0.09, { rz: a, t: 0.95 }); }
    for (let i = 0; i < 4; i++) this.box('beam', x, y - r * 0.92, z, 0.07, r * 1.84, 0.06, { rz: (i * PI) / 4, t: 1.15 });
    this.box(IRON, x, y - 0.09, z, 0.18, 0.18, 0.18, { rz: PI / 4 });
  }
  crate(x, y, z, s = 0.6, ry = 0, t = 1) {
    this.at(x, y, z, ry, () => {
      this.box('plank', 0, 0.02, 0, s * 0.94, s * 0.94, s * 0.94, { grain: 1, t });
      for (const a of [-1, 1]) for (const b of [-1, 1]) { this.box('beam', a * s * 0.45, 0, b * s * 0.45, s * 0.13, s, s * 0.13, { grain: 1, t: 1.15 }); this.box('beam', 0, a > 0 ? s * 0.87 : 0, b * s * 0.46, s, s * 0.13, s * 0.11, { grain: 1, t: 1.15 }); this.box('beam', a * s * 0.46, b > 0 ? s * 0.87 : 0, 0, s * 0.11, s * 0.13, s, { grain: 1, t: 1.15 }); }
      for (const b of [-1, 1]) this.box('beam', 0, s * 0.43, b * s * 0.475, s * 1.1, s * 0.1, 0.03, { rz: PI / 4, grain: 1, t: 1.05 });
    });
  }
  /** Bao tải buộc miệng. */
  sack(x, y, z, s = 1, t = '#c9ae7c') { this.lathe('cloth', x, y, z, [[0, 0], [0.24 * s, 0.02], [0.29 * s, 0.16 * s], [0.24 * s, 0.36 * s], [0.07 * s, 0.46 * s], [0.12 * s, 0.56 * s], [0, 0.53 * s]], { n: 8, t }); }
  /** Lửa: hình cháy động (engine/air.js) cùng đèn bập bùng; các thành phố thì dùng hai tấm bắt chéo (city/batch.js). */
  fire(x, y, z, s = 1, r = 6) { this.air(r > 6 ? 'đuốc' : 'lửa', x, y - 0.02, z, (r > 6 ? 1.05 : 0.92) * s); for (const a of [0, HALF]) this.at(x, y, z, a + 0.4, () => this.card('fire', 0, 0, 0, 0.6 * s, 0.8 * s)); this.light(x, y + 0.5 * s, z, r, 1.7, [1, 0.62, 0.28, 1]); this.lights.at(-1).n.fire = true; }
  /** Hàng lỗ châu mai dọc theo x. */
  merlons(x0, x1, y, z, d, mat = 'castle') { const n = Math.max(2, Math.round((x1 - x0) / 0.8)), s = (x1 - x0) / n; for (let i = 0; i < n; i++) { this.box(mat, x0 + (i + 0.5) * s, y, z, s * 0.56, 0.55, d, { t: 1.03 }); this.box('rock', x0 + (i + 0.5) * s, y + 0.55, z, s * 0.62, 0.09, d + 0.08, { t: 0.9 }); } }
}

// ------------------------------------------------------------------ bến cảng, biển
function rowboat(k) {
  k.float = 0.12;
  const sec = k.hull('plank', 3.4, 1.3, 0.62, 0.22, { t: 1.05 });
  k.deck(sec, 0.05, 0);
  for (const [x, w] of [[-1.05, 0.98], [-0.05, 1.12], [0.85, 0.84]]) k.box('plank', x, 0.2, 0, 0.28, 0.06, w, { grain: 1, t: 1.15 });
  for (const s of [-1, 1]) { k.bar('log', [-0.75, 0.3, s * 0.25], [0.95, 0.5, s * 0.98], 0.035); k.box('plank', 1.15, 0.47, s * 1.06, 0.55, 0.05, 0.17, { ry: -s * 0.4, t: 1.2 }); k.box(IRON, 0.35, 0.36, s * 0.63, 0.06, 0.16, 0.06); }
  k.lathe('cloth', -1.25, 0.24, 0.05, [[0.2, 0], [0.24, 0.05], [0.18, 0.1], [0.1, 0.06]], { n: 9, t: '#b59a66' });
  k.solid(0, -0.2, 0, 3, 0.9, 1.1);
}
/**
 * Cánh buồm phồng: lưới giữa bốn góc c (hai góc chân, hai góc đỉnh), phình về phía out. Thuyền đậu cảng (k.furled) thì buồm
 * cuộn gọn: buồm vuông cuộn dưới xà ngang, buồm mũi cuộn dọc dây.
 * o: {t: màu, yard: [đầu, cuối, bán kính] của xà ngang, roll: cỡ cuộn vải}
 */
function sail(k, mat, c, out, o = {}) {
  if (o.yard) k.bar('log', ...o.yard);
  if (k.furled) { furl(k, mat === 'sailmark' ? 'sail' : mat, c, o); return; }
  const [a, b, cc, d] = c.map((q) => new THREE.Vector3(...q)), N = 7, M = 7, O = new THREE.Vector3(...out), pos = [], uv = [];
  const P = (i, j) => { const u = i / N, v = j / M; return a.clone().lerp(b, u).lerp(d.clone().lerp(cc, u), v).addScaledVector(O, Math.sin(u * PI) * Math.sin(Math.min(1, v * 0.85 + 0.12) * PI)); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(...P(i + x, j + y).toArray()); uv.push((i + x) / N, (j + y) / M); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  k.add(mat, g, o.t);
}
/** Buồm đã cuộn: các múi vải nối nhau, giữa hai múi có dây buộc; cuộn dưới xà thì võng nhẹ. */
function furl(k, mat, c, o) {
  const r = o.roll ?? 0.13, [a, b] = (o.yard ? [c[3], c[2]] : [c[0], c[2]]).map((q) => new THREE.Vector3(...q)), n = Math.max(4, Math.round(a.distanceTo(b) / 0.55));
  const at = (u) => { const p = a.clone().lerp(b, u); if (o.yard) p.y -= r * 0.9 + 0.05; return p; }, w = (u) => r * (0.62 + 0.38 * Math.sin(u * PI));
  for (let i = 0; i < n; i++) {
    const u = i / n, e = (i + 1) / n, m = (u + e) / 2;
    k.bar(mat, at(u).toArray(), at(m).toArray(), w(u) * 0.74, { top: w(m), t: 0.96 }); k.bar(mat, at(m).toArray(), at(e).toArray(), w(m), { top: w(e) * 0.74, t: 0.9 });
    if (i) { const p = at(u), q = at(u + 0.09 / n); k.bar('#6d5a3c', p.toArray(), q.toArray(), w(u) * 0.86); if (o.yard) k.bar('#6d5a3c', p.toArray(), [p.x, p.y + r + 0.12, p.z], 0.02, { n: 4 }); }
  }
}
function fishingBoat(k) {
  k.float = true;
  const sec = k.hull('plank', 5.6, 2, 1.05, 0.4, { t: '#8fb4b8', in: 0.7, rim: 0.07 });
  k.deck(sec, 0.12, 0);
  k.rod('log', 0.35, 0.1, 0, 0.09, 4.6, { top: 0.06 }); k.bar('log', [0.3, 1.25, 0], [-2.3, 1.55, 0.35], 0.055);
  sail(k, 'sail', [[0.24, 1.35, 0.02], [-2.2, 1.62, 0.34], [-1.28, 4, 0.25], [0.24, 4.3, 0.02]], [0, 0, 0.42], { yard: [[0.3, 4.35, 0], [-1.3, 4.05, 0.25], 0.045] });
  sail(k, 'sail', [[2.75, 1.1, 0], [0.55, 1.3, 0.12], [0.42, 3.9, 0], [0.44, 3.95, 0]], [0, 0, 0.3], { t: 0.95, roll: 0.09 });
  for (const s of [-1, 1]) k.bar('#6d5a3c', [0.35, 4.4, 0], [-0.1, 0.72, s * 0.95], 0.015, { n: 4 });
  k.bar('#6d5a3c', [0.35, 4.6, 0], [2.85, 1.05, 0], 0.015, { n: 4 });
  k.slab('cloth', [[0, 0], [0, 0.3], [-0.6, 0.15]], 0, 0.02, { x: 0.3, y: 4.38, t: '#b8433c' });
  k.crate(-1.2, 0.16, -0.35, 0.42, 0.3); k.barrel(1.2, 0.2, 0.55); k.at(1.2, 0.16, 0.1, 0, () => k.barrel(0, 0, 0.6));
  k.card('net', -1.6, 0.05, 0.98, 1.2, 0.75);
  k.solid(0, -0.3, 0, 5, 1.4, 1.7);
}
function bigShip(k) {
  k.float = true;
  const L = 11;
  const sec = k.hull('plank', L, 3.6, 2.2, 0.7, { t: 0.82, rim: 0.12 });
  k.deck(sec, 0.95, 0);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = sec(i)[2], b = sec(i + 1)[2]; k.bar('beam', [a[0], a[1], a[2] * s], [b[0], b[1], b[2] * s], 0.09, { t: 1.2 }); }
  // lầu đuôi
  k.box('plank', -4.2, 1, 0, 2.3, 1.35, 2.7, { grain: 1, t: 1.05 }); k.box('beam', -4.2, 2.35, 0, 2.6, 0.14, 3, { grain: 1, t: 1.25 });
  k.at(-3.04, 1.05, 0, HALF, () => { k.card('doorwood', 0, 0, 0.02, 0.62, 1.15); for (const s of [-1, 1]) k.window(s * 0.85, 0.35, 0, { glass: 'warm', frame: 'beam', w: 0.36, h: 0.46 }); });
  k.at(-5.52, 0.85, 0, -HALF, () => { for (const x of [-0.66, 0, 0.66]) k.window(x, 0.3, 0, { glass: 'warm', frame: 'beam', w: 0.42, h: 0.55 }); });
  for (const s of [-1, 1]) { k.bar('beam', [-5.4, 2.95, s * 1.42], [-3, 2.95, s * 1.42], 0.05); for (let i = 0; i < 6; i++) k.rod('beam', -5.35 + i * 0.46, 2.45, s * 1.42, 0.035, 0.5, { n: 5 }); }
  k.at(-5.4, 2.5, 0, 0, () => { k.lantern(0, 0.25, -0.24); });
  // cột buồm và buồm vuông
  for (const [x, h, w] of [[-1.2, 8.4, 3.9], [2.3, 7.2, 3.3]]) {
    k.rod('log', x, 0.9, 0, 0.17, h, { top: 0.09 });
    for (const [y0, y1, q] of [[2.6, 5, 1], [5.35, 7.3, 0.76]]) {
      const f = h / 8.4, Y0 = 0.9 + (y0 - 0.9) * f, Y1 = 0.9 + (y1 - 0.9) * f, z = (w / 2) * q;
      sail(k, q === 1 ? 'sailmark' : 'sail', [[x + 0.22, Y0, z], [x + 0.22, Y0, -z], [x + 0.2, Y1, -z * 0.94], [x + 0.2, Y1, z * 0.94]], [0.6, 0, 0], { yard: [[x + 0.15, Y1, -z - 0.15], [x + 0.15, Y1, z + 0.15], 0.07], roll: 0.17 });
    }
    for (const s of [-1, 1]) for (const e of [-0.5, 0, 0.5]) k.bar('#5d4c33', [x, 0.9 + h * 0.8, 0], [x + e, 1.5, s * 1.65], 0.018, { n: 4 });
    k.slab('cloth', [[0, 0], [0, 0.4], [-1, 0.2]], 0, 0.02, { x, y: 0.45 + h, t: '#a8323a' });
  }
  k.bar('log', [4.9, 1.9, 0], [7.4, 2.9, 0], 0.1, { top: 0.05 });
  sail(k, 'sail', [[7.2, 2.95, 0], [2.7, 2.2, 0.15], [2.4, 6.4, 0], [2.42, 6.45, 0]], [0, 0, 0.5], { t: 0.96, roll: 0.13 });
  k.crate(0.6, 1.02, 0.8, 0.55, 0.2); k.crate(0.55, 1.02, -0.9, 0.5, -0.3); k.at(3.4, 1.02, 0.5, 0, () => k.barrel(0, 0, 0.8));
  k.solid(-0.2, -0.6, 0, 9.6, 3, 3.2);
}
/** Thuyền dài mũi rồng: một buồm vuông sọc đỏ, khiên treo dọc mạn, mái chèo. */
function longship(k) {
  k.float = true;
  const L = 8.4, sec = k.hull('plank', L, 2, 1.05, 0.4, { t: 0.95, sharp: true, rim: 0.08 });
  k.deck(sec, 0.14, 1);
  for (const [s, n] of [[1, 7], [-1, 6]]) {
    // sống mũi và sống đuôi cong vút lên
    const x = s > 0 ? L / 2 - 0.12 : -L / 2 + 0.15, y0 = s > 0 ? 0.86 : 0.5, P = (t) => [x + s * (0.62 * Math.sin(t * 2.1)), y0 + t * (2.5 - y0), 0];
    if (s > 0) k.bar('beam', [L / 2 - 1.02, -0.2, 0], [x, y0 + 0.03, 0], 0.1, { top: 0.12, t: 1.2 });
    for (let i = 0; i < n; i++) k.bar('beam', P(i / 7), P((i + 1) / 7), 0.12 - i * 0.008, { top: 0.112 - i * 0.008, t: 1.2 });
    const [hx, hy] = P(n / 7);
    if (s > 0) {
      k.box('beam', hx + 0.2, hy - 0.1, 0, 0.62, 0.2, 0.24, { t: 1.35, rz: -0.12 }); k.box('beam', hx + 0.17, hy - 0.27, 0, 0.45, 0.08, 0.2, { t: 1.1, rz: -0.35 }); k.lump('beam', hx - 0.02, hy + 0.04, 0, 0.2, 0.19, 0.16, { t: 1.3 });
      for (const z of [-1, 1]) { k.lump(GOLD, hx + 0.12, hy + 0.1, z * 0.12, 0.045); k.bar('cloth', [hx - 0.08, hy + 0.16, z * 0.07], [hx - 0.36, hy + 0.42, z * 0.14], 0.05, { top: 0.01, t: '#e6d8b4' }); }
      for (let i = 1; i < 6; i++) { const [px, py] = P(i / 7 + 0.05); k.box('cloth', px - 0.14, py - 0.05, 0, 0.12, 0.14, 0.03, { t: '#a8323a', rz: 0.7 }); }
    } else k.lump('beam', hx, hy, 0, 0.17, 0.17, 0.09, { t: 1.3 });
  }
  const C = ['#b8433c', '#d9b04c', '#3f6f96'];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = 2.7 + i * 0.97, j = Math.floor(u), A = sec(j)[3], B = sec(j + 1)[3], t = u - j, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, z = (A[2] + (B[2] - A[2]) * t) * s; k.at(x, y - 0.06, z + s * 0.07, s > 0 ? 0 : PI, () => { k.rod('cloth', 0, -0.03, 0, 0.29, 0.06, { rx: HALF, n: 12, t: C[i % 3] }); k.rod('beam', 0, -0.025, 0, 0.31, 0.03, { rx: HALF, n: 12, t: 0.9 }); k.lump(IRON, 0, 0, 0.04, 0.085, 0.085, 0.06, { t: 1.8 }); }); if (i % 2) k.bar('log', [x - 0.05, y + 0.02, z * 0.8], [x - 0.75, -0.1, z + s * 1.25], 0.035); }
  for (const x of [-2.3, -1.2, 1.2, 2.2]) k.box('plank', x, 0.42, 0, 0.26, 0.06, 1.35, { grain: 1, t: 1.15 });
  k.rod('log', 0.1, 0.1, 0, 0.13, 5.2, { top: 0.08 }); k.box('beam', 0.1, 0.12, 0, 0.6, 0.2, 0.5, { t: 1.1 });
  sail(k, 'sailstripe', [[0.3, 1.5, 1.6], [0.3, 1.5, -1.6], [0.28, 4.75, -1.5], [0.28, 4.75, 1.5]], [0.62, 0, 0], { yard: [[0.22, 4.78, -1.75], [0.22, 4.78, 1.75], 0.07], roll: 0.18 });
  for (const s of [-1, 1]) k.bar('#6d5a3c', [0.1, 5.1, 0], [-0.7, 0.75, s * 0.95], 0.016, { n: 4 });
  k.bar('#6d5a3c', [0.1, 5.2, 0], [4.15, 1.3, 0], 0.016, { n: 4 }); k.bar('#6d5a3c', [0.1, 5.2, 0], [-4.05, 1.3, 0], 0.016, { n: 4 });
  k.slab('cloth', [[0, 0], [0, 0.36], [-0.8, 0.18]], 0, 0.02, { x: 0.08, y: 5, t: '#d9b04c' });
  k.crate(-0.6, 0.18, 0.35, 0.4, 0.3); k.at(0.8, 0.18, -0.35, 0, () => k.barrel(0, 0, 0.6));
  k.solid(0, -0.3, 0, 7.6, 1.5, 1.7);
}
/** Thuyền độc mộc khoét từ một thân cây, hai đầu nhọn. kind: 'trơn' | 'phao' (có phao thăng bằng) | 'mui' (có mui lá). */
function dugout(kind) {
  return (k) => {
    k.float = 0.17;      // nhấc lên một chút để sóng biển không tràn qua sàn
    const L = kind === 'mui' ? 5 : 4.2, W = kind === 'mui' ? 1.05 : 0.8, sec = k.hull('log', L, W, 0.5, 0.2, { t: 1.15, in: 0.75, sharp: true, rim: 0.05, rt: 1.35 });
    k.deck(sec, 0.04, 1);
    // hai đầu đặc còn nguyên gỗ
    for (const [i, s] of [[0, -1], [14, 1]]) { const [x, y] = sec(i)[3]; k.bar('log', [x - s * 0.42, y - 0.07, 0], [x + s * 0.2, y + 0.1, 0], 0.11, { top: 0.055, t: 1.25 }); }
    for (const x of kind === 'mui' ? [-1.7, 1.45] : [-0.95, 0.75]) k.box('plank', x, 0.2, 0, 0.2, 0.05, W * 0.86, { grain: 1, t: 1.15 });
    // mái chèo gác ngang thuyền
    const paddle = (x, z) => { k.bar('log', [x - 0.75, 0.27, z], [x + 0.5, 0.36, z + 0.12], 0.025, { t: 1.2 }); k.box('plank', x + 0.68, 0.33, z + 0.135, 0.42, 0.035, 0.15, { ry: -0.09, grain: 1, t: 1.3 }); };
    paddle(kind === 'mui' ? 1.5 : 0, -0.12);
    if (kind === 'trơn') { k.lathe('thatch', -0.3, 0.07, 0.1, [[0.11, 0], [0.17, 0.2], [0.14, 0.2], [0.09, 0.06]], { n: 9 }); k.lathe('cloth', 1.25, 0.08, 0, [[0.15, 0], [0.18, 0.04], [0.13, 0.08], [0.07, 0.05]], { n: 9, t: '#b59a66' }); }
    if (kind === 'phao') {
      k.bar('log', [-1.35, 0.02, 1.35], [1.45, 0.02, 1.35], 0.1, { t: 1.25 }); k.bar('log', [1.45, 0.02, 1.35], [1.8, 0.14, 1.35], 0.1, { top: 0.03, t: 1.25 });
      for (const x of [-0.8, 0.95]) { k.bar('log', [x, 0.36, -0.45], [x, 0.42, 0.9], 0.04, { t: 1.1 }); k.bar('log', [x, 0.42, 0.9], [x, 0.08, 1.35], 0.036, { t: 1.1 }); for (const z of [-0.36, 0.36]) k.box('cloth', x, 0.33, z, 0.12, 0.09, 0.08, { t: '#b59a66' }); k.box('cloth', x, 0, 1.35, 0.1, 0.13, 0.23, { t: '#b59a66' }); }
      k.sack?.(0.1, 0.07, 0, 0.55);
    }
    if (kind === 'mui') { roundRoof(k, -0.3, 0.3, 1.9, W / 2 - 0.02, 0.72); k.crate(-1.35, 0.08, 0, 0.32, 0.2); k.lantern(0.72, 0.62, 0); k.bar('log', [0.7, 0.98, 0], [0.7, 1.12, 0], 0.02); }
    k.solid(0, -0.3, 0, L * 0.86, 0.95, W);
  };
}
/** Mui cong lợp lá dài len theo x, chân ở y. */
function roundRoof(k, x, y, len, r, h) {
  const n = 7, P = (i) => { const a = PI - (i / n) * PI; return [Math.cos(a) * r, Math.sin(a) * h]; };
  for (let i = 0; i < n; i++) { const [z0, y0] = P(i), [z1, y1] = P(i + 1); k.box('thatch', x, y + (y0 + y1) / 2 - 0.025, (z0 + z1) / 2, len, 0.05, Math.hypot(z1 - z0, y1 - y0) + 0.05, { rx: -Math.atan2(y1 - y0, z1 - z0), t: 0.92 + (i % 2) * 0.12 }); }
  for (const e of [-1, 0, 1]) for (let i = 0; i < n; i++) { const [z0, y0] = P(i), [z1, y1] = P(i + 1), q = 1.05; k.bar('beam', [x + e * (len / 2 - 0.03), y + y0 * q, z0 * q], [x + e * (len / 2 - 0.03), y + y1 * q, z1 * q], 0.028, { n: 5 }); }
}
/** Bè: hàng thân tre hoặc thân gỗ bó lại bằng dây. o: {n: số thân, r: bán kính, len, t: màu, hut: chòi lá, sail: buồm nhỏ, pole: sào chống} */
function raft(o) {
  return (k) => {
    k.float = true;
    const { n, r, len } = o, W = n * r * 1.96, z = (i) => (i - (n - 1) / 2) * r * 1.96, top = r * 1.05;
    for (let i = 0; i < n; i++) {
      const d = (rnd(i + 3) - 0.5) * 0.4, x0 = -len / 2 + d, x1 = len / 2 + (rnd(i + 21) - 0.5) * 0.4, rr = r * (0.94 + rnd(i + 11) * 0.1), t = 0.88 + rnd(i + 7) * 0.3;
      if (!o.bamboo) { k.bar('log', [x0, 0, z(i)], [x1, 0, z(i)], rr, { n: 9, t }); for (const [x, s] of [[x0, -1], [x1, 1]]) k.bar('cloth', [x, 0, z(i)], [x + s * 0.012, 0, z(i)], rr * 0.86, { n: 9, t: '#c79a62' }); continue; }
      k.bar('cloth', [x0, 0, z(i)], [x1, 0.02, z(i)], rr, { n: 8, t: ['#b9a552', '#a8a050', '#c4ab5c', '#9c9a4c'][i % 4] });
      for (let q = 0.3 + rnd(i) * 0.3; q < len - 0.2; q += 0.55) k.bar('cloth', [x0 + q, 0.005, z(i)], [x0 + q + 0.045, 0.005, z(i)], rr * 1.09, { n: 8, t: '#7d7a38' });
    }
    // đòn ngang và dây buộc
    for (const x of o.bamboo ? [-len * 0.36, 0, len * 0.36] : [-len * 0.33, len * 0.33]) { const b = o.bamboo ? 0.05 : 0.09; k.bar(o.bamboo ? 'cloth' : 'log', [x, top + b * 0.7, -W / 2 - 0.08], [x, top + b * 0.7, W / 2 + 0.08], b, { t: o.bamboo ? '#a8a050' : 0.9 }); for (let i = 0; i < n; i++) k.box('cloth', x, top - r * 0.5, z(i), 0.13, r * 0.5 + b * 1.6, r * 0.7, { t: '#b59a66' }); }
    if (o.pole) { k.bar('cloth', [-len * 0.42, top + 0.12, W * 0.3], [len * 0.48, top + 0.2, W * 0.12], 0.032, { t: '#a8a050' }); k.lathe('thatch', -len * 0.2, top, -W * 0.22, [[0.15, 0], [0.22, 0.28], [0.18, 0.28], [0.12, 0.08]], { n: 9 }); }
    if (o.hut) {
      const w = W * 0.36; for (const x of [-1.1, 0.5]) for (const s of [-1, 1]) k.rod('log', x, 0, s * w, 0.05, 1.05); roundRoof(k, -0.3, 0.98, 2, w + 0.12, 0.55);
      k.box('thatch', -0.3, top, 0, 1.4, 0.06, w * 1.6, { t: 0.8 }); k.crate(-1.45, top, -0.35, 0.4, 0.2); k.at(1.25, top, -0.5, 0, () => k.barrel(0, 0, 0.6)); k.lantern(0.78, 0.72, w); k.solid(-0.3, 0, 0, 1.7, 1.6, w * 2);
      k.bar('log', [-len / 2 + 0.2, 0.55, 0.1], [-len / 2 - 0.75, -0.05, 0.2], 0.045); k.rod('log', -len / 2 + 0.25, 0, 0.08, 0.05, 0.6);
    }
    if (o.sail) {
      k.rod('log', 0.3, 0, 0, 0.075, 3, { top: 0.05 }); for (const s of [-1, 1]) k.bar('#6d5a3c', [0.3, 2.9, 0], [-0.8, top, s * W * 0.42], 0.014, { n: 4 }); k.bar('#6d5a3c', [0.3, 2.9, 0], [len * 0.42, top, 0], 0.014, { n: 4 });
      sail(k, 'sail', [[0.42, 0.85, 0.85], [0.42, 0.85, -0.85], [0.4, 2.65, -0.75], [0.4, 2.65, 0.75]], [0.34, 0, 0], { yard: [[0.36, 2.68, -0.92], [0.36, 2.68, 0.92], 0.04], t: '#d8c49a' });
      k.crate(-0.85, top, 0.35, 0.42, 0.3); k.at(-0.8, top, -0.4, 0, () => k.barrel(0, 0, 0.55)); k.solidRod(0.3, 0, 0, 0.12, 2);
    }
    k.solid(0, -0.35, 0, len, 0.35 + top, W);
  };
}
/** Cùng con thuyền lúc đậu trong cảng: buồm cuộn lên xà. */
const furled = (f) => (k) => { k.furled = true; f(k); };
function dock(len, W = 2) {
  return (k) => {
    k.bridge = true; k.span = len; k.float = 0.3;      // sàn cao hơn mặt nước 0,3 m, đầu trong gác lên bãi cát
    const n = Math.round(len / 0.25), s = len / n;
    for (let i = 0; i < n; i++) k.box('plank', -len / 2 + (i + 0.5) * s, 0.04, (rnd(i) - 0.5) * 0.08, s - 0.025, 0.09, W + rnd(i + 40) * 0.12, { grain: 1, t: 0.8 + rnd(i + 9) * 0.32 });
    for (const z of [-1, 1]) k.box('beam', 0, -0.16, z * (W / 2 - 0.25), len, 0.2, 0.18, { grain: 1, t: 0.85 });
    const p = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= p; i++) for (const z of [-1, 1]) { const x = -len / 2 + 0.14 + (i * (len - 0.28)) / p, up = (i + (z > 0)) % 2 ? 0.75 : 0.35; k.rod('log', x, -2.6, z * (W / 2 + 0.08), 0.12, 2.6 + up, { t: 0.85 }); k.rod('log', x, up, z * (W / 2 + 0.08), 0.13, 0.05, { t: 1.25 }); if (up > 0.5) k.rod('cloth', x, 0.38, z * (W / 2 + 0.08), 0.145, 0.16, { t: '#b59a66' }); }
    k.solid(0, -0.1, 0, len, 0.23, W);
  };
}
function lighthouse(k) {
  k.lathe('rock', 0, 0, 0, [[1.95, 0], [1.95, 0.5], [1.75, 0.62], [1.7, 0.62]], { n: 16, t: 0.95 });
  const R = (y) => 1.55 - y * 0.075;
  for (let i = 0; i < 6; i++) k.lathe('plaster', 0, 0.6, 0, [[R(i * 1.35), i * 1.35], [R(i * 1.35 + 1.35), i * 1.35 + 1.35]], { n: 16, t: i % 2 ? '#c2473d' : '#f2ecdc' });
  k.lathe('rock', 0, 8.6, 0, [[0.95, 0], [1.45, 0.2], [1.45, 0.34], [0, 0.34]], { n: 16, t: 0.9 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, b = ((i + 1) / 12) * PI * 2; k.rod(IRON, Math.cos(a) * 1.35, 8.94, Math.sin(a) * 1.35, 0.03, 0.62, { n: 4 }); k.bar(IRON, [Math.cos(a) * 1.35, 9.55, Math.sin(a) * 1.35], [Math.cos(b) * 1.35, 9.55, Math.sin(b) * 1.35], 0.03, { n: 4 }); }
  k.rod('lamp', 0, 8.94, 0, 0.42, 1.25, { n: 8 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.bar(IRON, [Math.cos(a) * 0.72, 8.94, Math.sin(a) * 0.72], [Math.cos(a) * 0.72, 10.3, Math.sin(a) * 0.72], 0.04, { n: 4 }); }
  k.lathe('tilegrey', 0, 10.28, 0, [[1.05, 0], [0.98, 0.12], [0.12, 1.05], [0, 1.1]], { n: 12, t: [1.7, 0.75, 0.6] }); k.lump(GOLD, 0, 11.45, 0, 0.13);
  k.door(0, 1.62, { mat: 'doorwood', frame: 'quoin', w: 0.95, h: 1.25, arch: 0.4 });
  for (const [y, z] of [[3.2, 1.37], [5.7, 1.2]]) k.window(0, y, z, { w: 0.42, h: 0.7, glass: 'warm' });
  k.light(0, 9.6, 1.4, 14, 2.2, [1, 0.88, 0.6, 1]);
  k.solidRod(0, 0, 0, 1.75, 9);
}
/** Ngọn hải đăng lớn đứng trên vách biển (Chương 2): cửa vừa người đi, thân cao gấp đôi `hải đăng`. */
function bigLighthouse(k) {
  k.lathe('rock', 0, 0, 0, [[4.1, 0], [4.1, 0.7], [3.85, 0.9], [3.85, 1.5], [3.6, 1.7], [3.2, 1.7]], { n: 24, t: 0.95 });
  const R = (y) => 3.35 - y * 0.082, B = 2.4, top = 18.5;
  for (let i = 0; i < 7; i++) k.lathe('plaster', 0, 1.7, 0, [[R(i * B), i * B], [R(i * B + B), i * B + B]], { n: 24, t: i % 2 ? '#c2473d' : '#f2ecdc' });
  k.lathe('rock', 0, 9.95, 0, [[R(8.2) - 0.1, 0], [R(8.2) + 0.16, 0.08], [R(8.2) + 0.16, 0.3], [R(8.2) - 0.1, 0.4]], { n: 24, t: 1 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.at(Math.sin(a) * 2.2, top - 0.75, Math.cos(a) * 2.2, a, () => k.box('rock', 0, 0, 0, 0.26, 0.8, 0.8, { t: 0.85 })); }
  k.lathe('rock', 0, top, 0, [[1.9, 0], [2.95, 0.1], [2.95, 0.4], [0, 0.4]], { n: 24, t: 0.9 });
  const F = top + 0.4;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2, b = ((i + 1) / 18) * PI * 2, q = 2.75;
    k.rod(IRON, Math.cos(a) * q, F, Math.sin(a) * q, 0.045, 1.05, { n: 5 });
    for (const y of [0.55, 1.03]) k.bar(IRON, [Math.cos(a) * q, F + y, Math.sin(a) * q], [Math.cos(b) * q, F + y, Math.sin(b) * q], 0.04, { n: 4 });
  }
  k.lathe('rock', 0, F, 0, [[1.62, 0], [1.62, 0.5], [1.5, 0.6], [0, 0.6]], { n: 16, t: 1 });
  k.rod('lamp', 0, F + 0.6, 0, 0.72, 2, { n: 10 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, b = ((i + 1) / 10) * PI * 2, q = 1.45; k.bar(IRON, [Math.cos(a) * q, F + 0.5, Math.sin(a) * q], [Math.cos(a) * q, F + 2.9, Math.sin(a) * q], 0.06, { n: 4 }); k.bar(IRON, [Math.cos(a) * q, F + 1.7, Math.sin(a) * q], [Math.cos(b) * q, F + 1.7, Math.sin(b) * q], 0.04, { n: 4 }); }
  k.lathe('tilegrey', 0, F + 2.85, 0, [[2.1, 0], [1.95, 0.2], [1.1, 1.05], [0.2, 2], [0, 2.05]], { n: 16, t: [1.7, 0.75, 0.6] }); k.lump(GOLD, 0, F + 5.05, 0, 0.24); k.rod(IRON, 0, F + 5.1, 0, 0.04, 0.9, { n: 4 });
  // hiên cửa bằng đá, mái ngói
  k.box('rock', 0, 0, 3.55, 2.5, 2.7, 1.9, { t: 1 });
  k.slab('rock', [[-1.25, 0], [1.25, 0], [0, 0.95]], 3.55, 1.9, { y: 2.7, t: 1 });
  for (const s of [-1, 1]) k.box('tilegrey', s * 0.74, 3.02, 3.62, 1.95, 0.14, 2.3, { rz: -s * 0.65, t: [1.7, 0.75, 0.6] });
  k.door(0, 4.5, { mat: 'doorwood', frame: 'quoin', w: 1.15, h: 1.45, arch: 0.45 });
  for (const [y, a] of [[5, 0], [8, 0.95], [8, -0.95], [11.8, 0], [15, 0.95], [15, -0.95], [15.6, 0]]) k.at(0, y, 0, a, () => k.window(0, 0, R(y - 1.2) - 0.02, { w: 0.62, h: 1, glass: 'warm' }));
  k.light(0, F + 1.4, 2.2, 24, 2.6, [1, 0.88, 0.6, 1]);
  k.solidRod(0, 0, 0, 3.7, 12); k.solid(0, 0, 3.6, 2.5, 3, 1.9);
}
function netRack(k) {
  for (const s of [-1, 1]) { k.bar('log', [s * 1.3, 0, 0.35], [s * 1.3, 1.95, -0.02], 0.055); k.bar('log', [s * 1.3, 0, -0.35], [s * 1.3, 1.95, 0.02], 0.055); }
  k.bar('log', [-1.6, 1.85, 0], [1.6, 1.85, 0], 0.05);
  k.card('net', -0.1, 0.35, 0.08, 2.4, 1.5, { rx: 0.08 }); k.card('net', 0.2, 0.55, -0.06, 2, 1.3, { rx: -0.1, t: 0.85 });
  for (let i = 0; i < 5; i++) k.lump('cloth', -1 + i * 0.5, 0.42 + (i % 2) * 0.08, 0.16, 0.07, 0.07, 0.07, { t: i % 2 ? '#e0dccb' : '#c25a3c' });
  k.solid(0, 0, 0, 2.8, 1.9, 0.5);
}
function fishRack(k) {
  for (const s of [-1, 1]) { k.bar('log', [s, 0, 0.3], [s, 1.7, 0], 0.05); k.bar('log', [s, 0, -0.3], [s, 1.7, 0], 0.05); }
  for (const y of [1.65, 1.05]) { k.bar('log', [-1.2, y, 0], [1.2, y, 0], 0.035); for (let i = 0; i < 7; i++) k.card('fish', -0.84 + i * 0.28, y - 0.46, 0.02 + (i % 2) * 0.03, 0.22, 0.46, { t: 0.9 + (i % 3) * 0.1 }); }
  k.solid(0, 0, 0, 2.2, 1.6, 0.45);
}
function crane(k) {
  k.box('rock', 0, 0, 0, 1.5, 0.35, 1.5); k.box('beam', 0, 0.35, 0, 0.36, 3.6, 0.36, { grain: 1 });
  k.bar('beam', [-0.9, 3.4, 0], [2.6, 4.3, 0], 0.13, { n: 4 }); k.bar('beam', [0, 2, 0], [1.4, 3.95, 0], 0.09, { n: 4 }); k.box('rock', -0.95, 2.95, 0, 0.6, 0.6, 0.6, { t: 0.8 });
  for (const s of [-1, 1]) k.bar('beam', [s * 0.62, 0.35, 0], [0, 1.5, 0], 0.08, { n: 4 });
  k.bar('#6d5a3c', [2.45, 4.25, 0], [2.45, 1.75, 0], 0.025, { n: 4 }); k.box(IRON, 2.45, 4.1, 0, 0.26, 0.26, 0.14); k.box(IRON, 2.45, 1.65, 0, 0.12, 0.14, 0.12);
  k.crate(2.45, 0.85, 0, 0.75, 0.3);
  k.at(0, 1.15, 0.24, 0, () => k.wheel(0, 0, 0.06, 0.42));
  k.solid(0, 0, 0, 1.4, 3.8, 1.4);
}
function anchor(k) {
  k.at(0, 0.25, 0, 0, () => {
    k.box(IRON, 0, 0.1, 0, 0.13, 1.5, 0.13, { rz: 0.35 }); k.box('beam', -0.44, 1.18, 0, 0.13, 0.13, 1, { rz: 0.35, grain: 1 });
    for (let i = 0; i < 9; i++) { const a = PI * 1.08 + (i / 8) * PI * 0.84 + 0.35; k.box(IRON, 0.22 + Math.cos(a) * 0.62, 0.62 + Math.sin(a) * 0.62, 0, 0.12, 0.26, 0.13, { rz: a }); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.box(IRON, -0.56 + Math.cos(a) * 0.15, 1.55 + Math.sin(a) * 0.15, 0, 0.06, 0.13, 0.06, { rz: a }); }
  });
  k.lathe('cloth', 0.75, 0, 0.35, [[0.32, 0], [0.38, 0.07], [0.32, 0.14], [0.36, 0.2], [0.28, 0.26], [0.14, 0.24], [0.14, 0]], { n: 10, t: '#b59a66' });
  k.solid(0, 0, 0, 1.1, 1.5, 0.5);
}
function stiltHut(k) {
  k.bridge = true;
  for (const x of [-1.5, 1.5]) for (const z of [-1.4, 1.4]) k.rod('log', x, -2.6, z, 0.12, 5.1);
  for (let i = 0; i < 16; i++) k.box('plank', -1.88 + i * 0.25, 0.04, 0.35, 0.225, 0.09, 4.3, { grain: 1, t: 0.82 + rnd(i) * 0.28 });
  k.solid(0, -0.08, 0.35, 4, 0.21, 4.3);
  for (let i = 0; i < 12; i++) { k.box('plank', -1.37 + i * 0.25, 0.13, -1.35, 0.235, 2.1, 0.07, { grain: 1, t: 0.85 + rnd(i + 3) * 0.25 }); if (i < 4 || i > 7) k.box('plank', -1.37 + i * 0.25, 0.13, 0.85, 0.235, 2.1, 0.07, { grain: 1, t: 0.85 + rnd(i + 5) * 0.25 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box('plank', s * 1.48, 0.13, -1.23 + i * 0.25, 0.07, 2.1, 0.235, { grain: 1, t: 0.85 + rnd(i + s * 7) * 0.25 });
  k.gable('thatch', 0, 2.2, -0.25, 2.5, 3.1, 1.3, { over: 0.45 });
  for (const s of [-1, 1]) k.at(s * 1.45, 2.2, -0.25, HALF, () => k.slab('plank', [[-1.2, 0], [1.2, 0], [0, 1.25]], -0.04, 0.08));
  k.solid(0, 0.1, -0.25, 3, 2.6, 2.2); k.box('#14100d', 0, 0.13, 0.8, 0.98, 1.9, 0.06);
  k.lantern(0.75, 1.3, 0.88); k.barrel(-1.45, 1.5, 0.8); k.card('net', 1.35, 0.4, 0.93, 0.9, 1.2);
}

// ------------------------------------------------------------------ thành đá
function castleWall(broken) {
  return (k) => {
    const L = 4.8, H = 3.4;
    k.span = L;
    if (!broken) {
      k.box('castle', 0, -0.4, 0, L, H + 0.4, 1.1); k.box('rock', 0, -0.4, 0, L, 0.85, 1.3, { t: 0.85 }); k.box('rock', 0, H - 0.1, 0, L, 0.16, 1.3, { t: 0.95 });
      k.merlons(-L / 2, L / 2, H + 0.06, 0.45, 0.3); k.box('castle', 0, H + 0.06, -0.52, L, 0.3, 0.2);
      for (const x of [-1.2, 1.2]) { k.box('#15151a', x, 1.5, 0.553, 0.13, 0.75, 0.02); k.box('#15151a', x, 1.8, 0.553, 0.36, 0.13, 0.02); }
      k.solid(0, 0, 0, L, H + 0.4, 1.1);
      return;
    }
    const tops = [3.3, 3.1, 2.6, 2.75, 1.7, 1.1, 1.35, 0.8, 0.5], w = L / 9;
    tops.forEach((h, i) => { k.box('castle', -L / 2 + (i + 0.5) * w, -0.4, 0, w + 0.01, h + 0.4, 1.1 - rnd(i) * 0.12, { t: 0.92 + rnd(i + 2) * 0.1 }); k.lump('rock', -L / 2 + (i + 0.5) * w, h, (rnd(i + 8) - 0.5) * 0.4, 0.3, 0.16, 0.36, { rough: 0.5, seed: i, t: 0.95 }); });
    k.box('rock', 0, -0.4, 0, L, 0.75, 1.28, { t: 0.82 });
    for (let i = 0; i < 9; i++) k.lump('rock', 0.4 + rnd(i) * 2.4, 0.08, 0.7 + rnd(i + 20) * 0.8, 0.12 + rnd(i + 5) * 0.2, 0.14 + rnd(i + 6) * 0.1, 0.2, { rough: 0.5, seed: i + 30 });
    k.card('ivy', -1.7, 0.2, 0.62, 1.1, 2.9); k.solid(-1, 0, 0, 2.8, 2.8, 1.1); k.solid(1.4, 0, 0, 2, 1, 1.1);
  };
}
function castleTower(k) {
  k.lathe('rock', 0, -0.4, 0, [[1.95, 0], [1.8, 1], [1.7, 1]], { n: 16, t: 0.85 });
  k.lathe('castle', 0, 0, 0, [[1.65, 0], [1.6, 5.4], [1.95, 5.8], [1.95, 6.1], [0, 6.1]], { n: 16 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.at(Math.sin(a) * 1.78, 6.1, Math.cos(a) * 1.78, a, () => { k.box('castle', 0, 0, 0, 0.72, 0.62, 0.32, { t: 1.03 }); k.box('rock', 0, 0.62, 0, 0.78, 0.09, 0.38, { t: 0.9 }); }); }
  k.lathe('tilegrey', 0, 6.95, 0, [[1.75, 0], [1.6, 0.18], [0.1, 2.7], [0, 2.75]], { n: 12, t: [0.85, 1.25, 1.9] }); k.rod('log', 0, 9.6, 0, 0.04, 1.2); k.slab('cloth', [[0, 0], [0, 0.55], [1.1, 0.28]], 0, 0.02, { x: 0.03, y: 10.2, t: '#a8323a' });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.4; k.rod('beam', Math.sin(a) * 1.45, 6.1, Math.cos(a) * 1.45, 0.08, 0.95); }
  k.door(0, 1.68, { mat: 'doorwood', frame: 'rock', w: 0.95, h: 1.3, arch: 0.42 });
  for (const y of [2.9, 4.4]) k.window(0, y, 1.6, { frame: 'rock', glass: 'warm', w: 0.36, h: 0.72 });
  k.solidRod(0, 0, 0, 1.72, 7);
}
function castleGate(k) {
  const W = 2.6, L = 6.4, H = 4.6;
  k.span = L;
  for (const s of [-1, 1]) {
    k.box('castle', s * (L / 2 - 0.95), -0.4, 0, 1.9, H + 0.9, 1.9); k.box('rock', s * (L / 2 - 0.95), -0.4, 0, 2.1, 0.95, 2.1, { t: 0.85 }); k.box('rock', s * (L / 2 - 0.95), H + 0.4, 0, 2.1, 0.16, 2.1);
    k.merlons(s * (L / 2 - 0.95) - 1, s * (L / 2 - 0.95) + 1, H + 0.55, 0.88, 0.3); k.at(s * (L / 2 - 0.95), H + 0.55, 0, HALF, () => { k.merlons(-0.7, 0.7, 0, 0.88, 0.3); k.merlons(-0.7, 0.7, 0, -0.88, 0.3); });
    k.window(s * (L / 2 - 0.95), 2.8, 0.95, { frame: 'rock', glass: 'warm', w: 0.34, h: 0.7 }); k.lantern(s * (W / 2 + 0.35), 1.75, 0.95); k.card('banner', s * (L / 2 - 0.55), 0.95, 1.08, 0.46, 1.75);
    k.solid(s * (L / 2 - 0.95), 0, 0, 1.9, 5, 1.9);
  }
  const s = new THREE.Shape(), R = W / 2;
  s.moveTo(-R, 0); s.lineTo(-R, 2.1); s.lineTo(R, 2.1); s.lineTo(R, 0); s.absellipse(0, 0, R, 1.15, 0, PI, false); s.closePath();
  k.slab('castle', s, -0.6, 1.2, { y: 2.2 }); k.merlons(-R, R, H - 0.3, 0.45, 0.3); k.box('rock', 0, H - 0.42, 0, W, 0.14, 1.35);
  for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * PI; k.box('pale', Math.cos(a) * (R - 0.02), 2.2 + Math.sin(a) * 1.13 - 0.15, 0.6, 0.3, 0.3, 0.16, { rz: a, t: 0.72 + (i % 3) * 0.07 }); }
  // song sắt kéo lên nửa chừng
  for (let i = 0; i < 8; i++) { const x = -R + 0.2 + i * 0.315; k.box(IRON, x, 2.35, 0, 0.07, 0.95, 0.07); k.rod(IRON, x, 2.18, 0, 0.004, 0.18, { top: 0.05, n: 4 }); } k.box(IRON, 0, 2.62, 0, W, 0.07, 0.09);
  k.solid(0, 3.2, 0, W, 1.2, 1.2);
}
function watchtower(k) {
  const T = 4.2, a = 1.5, b = 1.05;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.bar('log', [x * a, -0.3, z * a], [x * b, T, z * b], 0.12); k.rod('log', x * b, T, z * b, 0.09, 2.05); k.box('rock', x * a, 0, z * a, 0.45, 0.22, 0.45); }
  for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * HALF, () => { k.bar('beam', [-1.42, 0.5, 1.42], [1.2, 2.6, 1.22], 0.055, { n: 4 }); k.bar('beam', [1.42, 0.5, 1.42], [-1.2, 2.6, 1.22], 0.055, { n: 4 }); k.bar('beam', [-1.25, 2.6, 1.24], [1.25, 2.6, 1.24], 0.075, { n: 4 }); k.box('plank', 0, T + 0.1, 1.28, 2.6, 0.72, 0.06, { t: 0.95 }); k.box('beam', 0, T + 0.8, 1.29, 2.7, 0.1, 0.13, { grain: 1, t: 1.2 }); });
  for (let i = 0; i < 10; i++) k.box('plank', -1.17 + i * 0.26, T, 0, 0.245, 0.1, 2.6, { grain: 1, t: 0.85 + rnd(i) * 0.25 });
  k.lathe('thatch', 0, T + 1.95, 0, [[2, 0], [1.9, 0.12], [0.08, 1.5], [0, 1.55]], { n: 4 });
  for (const s of [-1, 1]) k.bar('log', [s * 0.24, 0, 2], [s * 0.24, T + 0.4, 1.4], 0.045); for (let i = 1; i < 12; i++) { const t = i / 12; k.bar('log', [-0.24, t * T, 2 - t * 0.57], [0.24, t * T, 2 - t * 0.57], 0.03, { n: 5 }); }
  k.lantern(0.9, T + 0.9, 1.25);
  k.solid(0, 0, 0, 2.9, 4.4, 2.9);
}
function wizardTower(k) {
  k.lathe('rock', 0, -0.3, 0, [[2, 0], [1.75, 0.9], [1.6, 0.9]], { n: 14, t: 0.8 });
  k.lathe('slate', 0, 0, 0, [[1.5, 0], [1.25, 4.6], [1.75, 5.3], [1.75, 7], [0, 7]], { n: 14, t: 1.35 }); k.lathe('beam', 0, 5.2, 0, [[1.7, 0], [1.86, 0.1], [1.86, 0.24], [1.7, 0.3]], { n: 14, t: 1.2 });
  k.lathe('tilegrey', 0, 6.95, 0, [[2.1, 0], [1.9, 0.2], [0.85, 1.9], [0.3, 3.6], [0, 4.1]], { n: 14, t: [1.05, 0.9, 2.3] }); k.lump('crystal', 0, 11.25, 0, 0.17, 0.32, 0.17, { n: 0 });
  k.door(0, 1.5, { frame: 'rock', w: 0.95, h: 1.3 });
  for (const a of [-0.9, 0, 0.9]) k.at(0, 0, 0, a, () => k.window(0, 5.65, 1.74, { frame: 'rock', glass: 'warm', w: 0.5, h: 0.85 }));
  k.window(0, 3, 1.35, { frame: 'rock', glass: 'warm', w: 0.36, h: 0.65 });
  k.at(1.35, 3.6, 0.5, 0.9, () => { k.lathe('slate', 0, 0, 0, [[0, -0.5], [0.55, 0], [0.55, 1.5], [0, 1.5]], { n: 10, t: 1.45 }); k.lathe('tilegrey', 0, 1.45, 0, [[0.78, 0], [0.1, 1.4], [0, 1.45]], { n: 10, t: [1.05, 0.9, 2.3] }); k.window(0, 0.4, 0.53, { frame: 'rock', glass: 'warm', w: 0.28, h: 0.5 }); });
  k.lantern(-0.95, 1.7, 1.15); k.card('ivy', -0.75, 0.2, 1.4, 0.8, 3.2);
  k.light(0, 6.2, 2.3, 6, 1.2, [0.75, 0.6, 1, 1]); k.solidRod(0, 0, 0, 1.6, 7);
}

// ------------------------------------------------------------------ nông trại
function windmill(k) {
  k.lathe('rock', 0, -0.3, 0, [[2.1, 0], [2, 1.5], [1.9, 1.5]], { n: 12 });
  k.lathe('plaster', 0, 1.2, 0, [[1.85, 0], [1.25, 4.3], [0, 4.3]], { n: 12 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; k.bar('beam', [Math.sin(a) * 1.87, 1.2, Math.cos(a) * 1.87], [Math.sin(a) * 1.27, 5.5, Math.cos(a) * 1.27], 0.085, { n: 4 }); }
  k.lathe('beam', 0, 5.35, 0, [[1.3, 0], [1.45, 0.08], [1.45, 0.24], [1.2, 0.3]], { n: 12 }); k.lathe('thatch', 0, 5.6, 0, [[1.6, 0], [1.5, 0.15], [0.85, 1.2], [0, 1.75]], { n: 12 });
  k.door(0, 1.96, { mat: 'doorwood', frame: 'quoin', w: 1, h: 1.35 }); k.window(0, 3.2, 1.55, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.65 });
  k.bar('beam', [0, 5.9, 0.9], [0, 5.9, 2.15], 0.13);
  k.spin(0, 5.9, 2.1, 0.45, (q) => {
    q.lump('beam', 0, 0, 0.08, 0.22, 0.22, 0.16);
    for (let i = 0; i < 4; i++) q.turn(i * HALF + 0.3, () => {
      q.box('beam', 0, 0, 0, 0.13, 4, 0.1, { grain: 1, t: 1.1 }); q.box('beam', 0.72, 0.85, 0.02, 0.06, 3.1, 0.05, { grain: 1 });
      for (let j = 0; j < 8; j++) q.box('beam', 0.36, 0.85 + j * 0.43, 0.02, 0.75, 0.05, 0.05, { grain: 1 });
      const g = new THREE.PlaneGeometry(0.66, 3); q.add('cloth', g.translate(0.39, 2.38, -0.01), '#efe6cf');
    });
  });
  k.sack(1.6, 0, 1.75); k.sack(2.05, 0, 1.5, 0.9); k.solidRod(0, 0, 0, 2, 6);
}
function waterMill(k) {
  const w = 4, d = 3.4;
  k.box('rock', 0, -1, 0, w, 2.6, d); k.box('plaster', 0, 1.6, 0, w, 1.7, d); k.solid(0, 0, 0, w, 5, d); timber(k, w, d, 1.6, 1.7);
  k.gable('thatch', 0, 3.3, 0, d, w, 2, { over: 0.5 }); for (const s of [-1, 1]) k.at(s * (w / 2 - 0.05), 3.3, 0, HALF, () => k.slab('plaster', [[-d / 2, 0], [d / 2, 0], [0, 1.95]], -0.05, 0.1));
  k.door(-0.9, d / 2, { mat: 'doorwood', frame: 'quoin', w: 0.95, h: 1.3 }); k.window(0.95, 0.98, d / 2, { glass: 'warm', frame: 'beam', w: 0.7, h: 0.8 }); k.window(0.95, 2.1, d / 2 + 0.03, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.6 }); k.chimney(-1.1, 4.1, -0.7, 1.6);
  k.at(w / 2 + 0.62, 0.75, 0, HALF, () => k.spin(0, 0, 0, -0.5, (q) => {
    for (const z of [-0.38, 0.38]) q.wheel(0, 0, z, 1.55);
    for (let i = 0; i < 12; i++) q.turn((i / 12) * PI * 2, () => q.box('plank', 0, 1.12, 0, 0.07, 0.52, 0.86, { grain: 1, t: 0.85 }));
    q.box('beam', 0, -0.1, 0, 0.2, 0.2, 1.3, { grain: 1 });
  }));
  k.box('beam', w / 2 + 1.25, -1, 0, 0.2, 2, 0.3, { grain: 1 }); k.box('beam', w / 2 + 0.6, 2.35, -1.6, 0.8, 0.12, 2.2, { grain: 1 }); k.solid(w / 2 + 0.65, 0, 0, 1.2, 2.2, 2.8);
}
/** Khung gỗ quanh hộp vữa. */
function timber(k, w, d, y, h) {
  for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * HALF, () => { const W = i % 2 ? d : w, D = (i % 2 ? w : d) / 2 + 0.03; for (const q of [y - 0.05, y + h - 0.12]) k.box('beam', 0, q, D, W + 0.1, 0.16, 0.1, { grain: 1 }); const n = Math.round(W / 1.3); for (let j = 0; j <= n; j++) k.box('beam', -W / 2 + 0.06 + (j * (W - 0.12)) / n, y, D, 0.14, h, 0.1, { grain: 1 }); for (const s of [-1, 1]) k.box('beam', s * (W / 2 - W / n / 2), y + h / 2 - 0.06, D - 0.01, Math.hypot(W / n, h) * 0.9, 0.11, 0.08, { rz: s * Math.atan2(h, W / n), grain: 1 }); });
}
function barn(k) {
  const w = 5.2, d = 5.6, H = 2.8, f = d / 2;
  k.box('plank', 0, 0, 0, w, H, d, { grain: 1, t: [1.7, 0.75, 0.62] }); k.solid(0, 0, 0, w, 6, d); k.box('rock', 0, 0, 0, w + 0.14, 0.35, d + 0.14);
  const P = [[-w / 2, 0], [w / 2, 0], [w / 2 - 0.65, 1.5], [0, 2.5], [-w / 2 + 0.65, 1.5]];
  for (const z of [f - 0.08, -f]) k.slab('plank', P, z, 0.08, { y: H, t: [1.7, 0.75, 0.62] });
  for (const s of [-1, 1]) for (const [a, b] of [[[w / 2 + 0.22, -0.45], [w / 2 - 0.65, 1.55]], [[w / 2 - 0.68, 1.5], [0, 2.56]]]) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) + 0.06; k.box('tilegrey', s * (a[0] + b[0]) / 2, H + (a[1] + b[1]) / 2, 0, L, 0.12, d + 0.8, { rz: s * Math.atan2(dy, dx) }); for (const z of [-1, 1]) k.box('pale', s * (a[0] + b[0]) / 2, H + (a[1] + b[1]) / 2 - 0.06, z * (f + 0.42), L, 0.2, 0.08, { rz: s * Math.atan2(dy, dx), t: 1.08 }); }
  for (const s of [-1, 1]) { k.box('pale', s * (w / 2 - 0.08), 0.35, f + 0.02, 0.2, H - 0.35, 0.08); k.at(s * 0.68, 0.1, f + 0.06, 0, () => { k.box('plank', 0, 0, 0, 1.3, 2.3, 0.08, { grain: 1, t: [1.45, 0.62, 0.5] }); for (const y of [0, 1.1, 2.18]) k.box('pale', 0, y, 0.05, 1.3, 0.13, 0.05); for (const q of [-0.59, 0.59]) k.box('pale', q, 0, 0.05, 0.13, 2.3, 0.05); for (const y of [0.55, 1.65]) k.box('pale', 0, y, 0.045, 1.6, 0.11, 0.04, { rz: s * 0.72 }); }); }
  k.box('beam', 0, 2.5, f + 0.12, 3.2, 0.12, 0.12, { grain: 1 }); k.window(0, 3.5, f, { glass: 'warm', frame: 'pale', w: 0.8, h: 0.8 }); k.box('beam', 0, 5.05, f + 0.6, 0.14, 0.14, 1.2, { grain: 1 }); k.bar('#6d5a3c', [0, 5.05, f + 1.05], [0, 4.3, f + 1.05], 0.02, { n: 4 }); k.box(IRON, 0, 4.2, f + 1.05, 0.12, 0.14, 0.08);
  k.hay(w / 2 + 0.75, 0, f - 0.8, 0.9);
}
Props.prototype.hay = function (x, y, z, s = 1, ry = 0) { this.at(x, y, z, ry, () => { this.box('thatch', 0, 0, 0, 1.1 * s, 0.6 * s, 0.7 * s, { t: 1.15 }); for (const q of [-0.3, 0.3]) this.box('cloth', q * s, -0.005, 0, 0.05, 0.62 * s, 0.72 * s, { t: '#8d6f3a' }); }); };
function thatchHut(k) {
  const w = 3.8, d = 3.4;
  k.box('plaster', 0, 0, 0, w, 2.1, d, { t: '#ecd9b2' }); k.box('rock', 0, 0, 0, w + 0.14, 0.45, d + 0.14); k.solid(0, 0, 0, w, 4, d); timber(k, w, d, 0.4, 1.5);
  k.gable('thatch', 0, 2.05, 0, d, w, 2.1, { over: 0.65, ends: 0.4 }); for (const s of [-1, 1]) k.at(s * (w / 2 - 0.05), 2.05, 0, HALF, () => k.slab('plaster', [[-d / 2, 0], [d / 2, 0], [0, 2.05]], -0.05, 0.1, { t: '#ecd9b2' }));
  k.door(-0.75, d / 2 + 0.03, { mat: 'doorwood', frame: 'beam', arch: 0, w: 0.9, h: 1.55 }); k.window(0.9, 0.79, d / 2 + 0.03, { glass: 'warm', frame: 'beam', w: 0.65, h: 0.75, shut: '#6f8f52', box: true }); k.chimney(1.1, 2.9, -0.6, 1.5);
  k.woodpile(w / 2 + 0.35, -0.3, 1.5, HALF);
}
Props.prototype.woodpile = function (x, z, L = 1.8, ry = 0) { this.at(x, 0, z, ry, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < Math.floor(L / 0.24) - (r % 2); i++) { const X = -L / 2 + 0.12 + i * 0.24 + (r % 2) * 0.12, t = 0.8 + rnd(i * 5 + r) * 0.35; this.rod('log', X, 0.12 + r * 0.2 - 0.36, 0, 0.115, 0.72, { rx: HALF, n: 7, t }); for (const s of [-1, 1]) this.rod('#c79c68', X, 0.12 + r * 0.2 - 0.01, s * 0.362, 0.085, 0.02, { rx: HALF, n: 7, t }); } for (const s of [-1, 1]) this.rod('log', s * (L / 2 + 0.04), 0, 0, 0.05, 1.05); this.solid(0, 0, 0, L, 1, 0.7); }); };
function coop(k) {
  for (const x of [-0.75, 0.75]) for (const z of [-0.5, 0.5]) k.rod('log', x, 0, z, 0.06, 0.6);
  k.box('plank', 0, 0.55, 0, 1.8, 1, 1.3, { grain: 1, t: 1.05 }); k.gable('thatch', 0, 1.52, 0, 1.3, 1.8, 0.7, { over: 0.25, ends: 0.2 }); for (const s of [-1, 1]) k.at(s * 0.86, 1.52, 0, HALF, () => k.slab('plank', [[-0.65, 0], [0.65, 0], [0, 0.68]], -0.03, 0.06));
  k.box('#1a120c', -0.35, 0.62, 0.655, 0.42, 0.55, 0.02); k.box('beam', -0.35, 1.17, 0.67, 0.56, 0.08, 0.06, { grain: 1 }); k.window(0.45, 0.85, 0.65, { glass: 'warm', frame: 'beam', w: 0.3, h: 0.32 });
  k.box('plank', -0.35, 0.25, 1.05, 0.38, 0.05, 1, { rx: 0.62, grain: 1 }); for (let i = 0; i < 4; i++) k.box('beam', -0.35, 0.13 + i * 0.14, 1.35 - i * 0.2, 0.38, 0.04, 0.05);
  for (let i = 0; i < 3; i++) k.lump('cloth', 1.15 + (i % 2) * 0.14, 0.12, 0.4 + i * 0.1, 0.08, 0.1, 0.08, { t: '#f3ead8' }); k.lathe('thatch', 1.2, 0, 0.5, [[0.12, 0.02], [0.32, 0.04], [0.34, 0.16], [0.24, 0.1]], { n: 9 });
  k.solid(0, 0, 0, 1.8, 1.7, 1.3);
}
function scarecrow(k) {
  k.rod('log', 0, 0, 0, 0.05, 1.9); k.bar('log', [-0.75, 1.32, 0], [0.75, 1.32, 0], 0.04);
  k.lathe('cloth', 0, 0.62, 0, [[0.34, 0], [0.22, 0.45], [0.24, 0.72], [0.08, 0.85]], { n: 8, t: '#7c5a3e' }); for (const s of [-1, 1]) { k.bar('cloth', [s * 0.15, 1.34, 0], [s * 0.62, 1.3, 0], 0.1, { t: '#7c5a3e', top: 0.12 }); k.bar('thatch', [s * 0.6, 1.3, 0], [s * 0.85, 1.24, 0], 0.03, { top: 0.09 }); }
  k.lathe('thatch', 0, 0.42, 0, [[0.36, 0], [0.24, 0.26]], { n: 8 }); k.box('cloth', 0.02, 0.85, 0.24, 0.16, 0.16, 0.03, { t: '#b8683c' }); k.lathe('cloth', 0, 1.42, 0, [[0.2, 0], [0.24, 0.04], [0.14, 0.12]], { n: 8, t: '#a8323a' });
  k.lump('cloth', 0, 1.7, 0, 0.2, 0.22, 0.2, { t: '#d9bd84' }); for (const s of [-1, 1]) k.box('#231712', s * 0.08, 1.71, 0.17, 0.05, 0.05, 0.04); k.box('#231712', 0, 1.6, 0.18, 0.14, 0.025, 0.03);
  k.lathe('thatch', 0, 1.82, 0, [[0.42, 0], [0.4, 0.04], [0.2, 0.09], [0.16, 0.3], [0, 0.34]], { n: 9, t: 0.85 }); k.solidRod(0, 0, 0, 0.2, 1.8);
}
/** Thửa ruộng liền w x d mét, luống cách nhau 0,6 m: để ghép thành cánh đồng lớn mà ít vật. */
function wideField(mat, h, w, d) {
  return (k) => {
    k.box('soil', 0, -0.06, 0, w, 0.12, d);
    for (let r = 0, n = Math.round(d / 0.6); r < n; r++) { const z = -d / 2 + 0.3 + r * 0.6, l = w - 0.1 - rnd(r) * 0.5; k.box('soil', 0, 0.04, z, w - 0.1, 0.1, 0.3, { t: 0.85 }); k.card(mat, 0, 0.08, z + 0.05, l, h * (0.94 + rnd(r + 7) * 0.12), { rep: w / 1.5, t: 0.92 + (r % 2) * 0.12 }); k.card(mat, 0.1, 0.08, z - 0.12, l - 0.2, h * 0.94, { rep: w / 1.5, t: 0.84 }); }
  };
}
function field(mat, h, t) {
  return (k) => {
    k.box('soil', 0, -0.06, 0, 3, 0.12, 3); for (let r = 0; r < 5; r++) { const z = -1.2 + r * 0.6; k.box('soil', 0, 0.04, z, 2.9, 0.1, 0.3, { t: 0.85 }); k.card(mat, 0, 0.08, z + 0.05, 2.9, h, { rep: 2, t: 0.92 + (r % 2) * 0.12 }); k.card(mat, 0.1, 0.08, z - 0.1, 2.8, h * 0.94, { rep: 2, t: t ?? 0.85 }); }
  };
}
function trough(k) {
  k.box('plank', 0, 0.2, 0, 1.7, 0.08, 0.55, { grain: 1 }); for (const s of [-1, 1]) { k.box('plank', 0, 0.2, s * 0.3, 1.8, 0.42, 0.07, { grain: 1 }); k.box('plank', s * 0.87, 0.2, 0, 0.07, 0.42, 0.6, { grain: 1 }); k.box('beam', s * 0.6, 0, 0, 0.14, 0.62, 0.74, { t: 0.95 }); }
  k.box('nước:#5f9fae', 0, 0.48, 0, 1.68, 0.03, 0.54); k.solid(0, 0, 0, 1.8, 0.65, 0.7);
}
function vineyard(k) {
  k.span = 3;
  for (const s of [-1, 0, 1]) k.rod('log', s * 1.5, -0.2, 0, 0.06, 1.9); for (const y of [0.7, 1.15, 1.6]) k.bar('log', [-1.5, y, 0], [1.5, y, 0], 0.025, { n: 5 });
  for (const x of [-1, -0.05, 0.95]) { k.card('ivy', x, 0.05, 0.05, 1.15, 1.75); k.card('ivy', x + 0.1, 0.1, -0.06, 1.1, 1.7, { t: 0.8 }); }
  for (let i = 0; i < 9; i++) { const x = -1.3 + i * 0.32, y = 0.85 + rnd(i) * 0.45; for (let j = 0; j < 6; j++) k.lump('#6b3a86', x + ((j % 3) - 1) * 0.045 * (j < 3 ? 1 : 0.5), y - Math.floor(j / 3) * 0.07, 0.12, 0.042, 0.042, 0.042, { n: 0, t: 0.85 + rnd(i + j) * 0.5 }); }
  k.solid(0, 0, 0, 3, 1.6, 0.25);
}
function oxCart(k) {
  k.box('plank', 0, 0.72, 0, 2.3, 0.09, 1.2, { grain: 1 }); for (const s of [-1, 1]) { k.box('plank', 0, 0.8, s * 0.6, 2.3, 0.42, 0.06, { grain: 1, t: 1.05 }); for (const x of [-1.05, 0, 1.05]) k.box('beam', x, 0.65, s * 0.64, 0.09, 0.66, 0.07, { grain: 1 }); k.wheel(-0.1, 0.62, s * 0.78, 0.62); k.bar('beam', [1.1, 0.72, s * 0.4], [2.9, 0.5, s * 0.32], 0.05); }
  k.box('plank', -1.15, 0.8, 0, 0.06, 0.42, 1.2, { grain: 1 }); k.box('beam', -0.1, 0.55, 0, 0.12, 0.12, 1.7, { grain: 1 }); k.box('beam', 2.8, 0.46, 0, 0.1, 0.1, 0.95, { grain: 1 });
  k.lump('thatch', -0.1, 1.05, 0, 1, 0.55, 0.55, { rough: 0.15, t: 1.1 }); k.solid(0, 0, 0, 2.3, 1.5, 1.6);
}

// ------------------------------------------------------------------ chợ
function stall(cloth, fringe, goods) {
  return (k) => {
    for (const x of [-1.35, 1.35]) { k.rod('log', x, 0, 0.75, 0.06, 2.05); k.rod('log', x, 0, -0.75, 0.06, 2.55); }
    const a = Math.atan2(0.5, 1.5), g = new THREE.BoxGeometry(3.1, 0.05, 1.95), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < 24; i++) uv.setXY(i, p.getX(i) / 1, p.getZ(i) / 1); g.rotateX(a); k.add(cloth, g.translate(0, 2.28, 0.05)); k.card(fringe, 0, 1.72, 0.97, 3.1, 0.3, { rep: 3 });
    k.box('plank', 0, 0.8, 0.35, 2.7, 0.08, 0.95, { grain: 1, t: 1.1 }); k.box('plank', 0, 0.1, 0.72, 2.6, 0.7, 0.06, { grain: 1 }); for (const s of [-1, 1]) k.box('plank', s * 1.28, 0.1, 0.35, 0.06, 0.7, 0.8, { grain: 1 }); k.bar('log', [-1.35, 2.4, -0.75], [1.35, 2.4, -0.75], 0.045);
    goods(k); k.solid(0, 0, 0.35, 2.7, 1, 0.95); k.solid(0, 0, -0.75, 2.8, 2, 0.1);
  };
}
const tray = (k, x, z, f, w = 0.72) => { k.box('plank', x, 0.88, z, w, 0.05, 0.62, { grain: 1, t: 0.9 }); for (const s of [-1, 1]) { k.box('plank', x + s * (w / 2), 0.88, z, 0.04, 0.16, 0.64, { t: 1.2 }); k.box('plank', x, 0.88, z + s * 0.32, w, 0.16, 0.04, { grain: 1, t: 1.2 }); } f(x, z); };
const balls = (cols, r = 0.085) => (k) => (x, z) => { let i = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++, i++) k.lump('cloth', x - 0.25 + a * 0.17, 0.97 + rnd(i) * 0.03, z - 0.18 + b * 0.17, r, r, r, { t: cols[Math.floor(rnd(i + r * 99) * cols.length)] }); for (let q = 0; q < 4; q++, i++) k.lump('cloth', x - 0.13 + (q % 2) * 0.17, 1.08, z - 0.08 + (q >> 1) * 0.16, r, r, r, { t: cols[i % cols.length] }); };
const veg = (k) => { tray(k, -0.85, 0.35, balls(['#c33d32', '#d9573c'])(k)); tray(k, 0, 0.35, balls(['#e0932e', '#eaa83c'])(k)); tray(k, 0.85, 0.35, balls(['#6f9f45', '#5a8a3a'], 0.1)(k)); k.sack(-1, 0, 1.15); k.crate(1.05, 0, 1.2, 0.5, 0.2); };
const fishes = (k) => { for (const x of [-0.85, 0, 0.85]) tray(k, x, 0.35, (X, z) => { k.box('#dfe9ee', X, 0.93, z, 0.66, 0.05, 0.56); for (let i = 0; i < 3; i++) k.at(X, 1, z - 0.18 + i * 0.18, 0, () => { const g = new THREE.PlaneGeometry(0.2, 0.52).rotateZ(HALF).rotateX(-HALF + 0.25); k.add('fish', g); }); }); k.bar('log', [-1.3, 1.95, -0.6], [1.3, 1.95, -0.6], 0.03); for (let i = 0; i < 6; i++) k.card('fish', -1 + i * 0.4, 1.42, -0.55, 0.24, 0.52); k.barrel(1.1, 1.2, 0.75); };
const breads = (k) => { for (const x of [-0.85, 0, 0.85]) tray(k, x, 0.35, (X, z) => { for (let i = 0; i < 5; i++) if (x) k.lump('cloth', X - 0.2 + (i % 3) * 0.2, 1, z - 0.13 + (i % 2) * 0.24, 0.13, 0.09, 0.1, { t: ['#b87738', '#cc8f4a', '#a8682e'][i % 3] }); else k.bar('cloth', [X - 0.26, 0.98 + (i % 2) * 0.05, z - 0.2 + i * 0.1], [X + 0.26, 0.98, z - 0.2 + i * 0.1], 0.05, { t: '#c98a45' }); }); k.sack(-1.05, 0, 1.15, 1, '#e6d9bb'); k.sack(-0.6, 0, 1.2, 0.85, '#e6d9bb'); };
const cloths = (k) => { const C = ['#8c2f45', '#2f5f8c', '#4f7a43', '#c79a42', '#6a4a86', '#b8683c']; for (let i = 0; i < 6; i++) { k.bar('cloth', [-1.1 + i * 0.42, 0.98, 0.05], [-1.1 + i * 0.42, 0.98, 0.7], 0.1, { t: C[i], n: 9 }); if (i < 5) k.bar('cloth', [-0.89 + i * 0.42, 1.14, 0.08], [-0.89 + i * 0.42, 1.14, 0.68], 0.095, { t: C[(i + 3) % 6], n: 9 }); } for (let i = 0; i < 5; i++) k.box('cloth', -1.04 + i * 0.52, 1.1, -0.72, 0.44, 1.28, 0.03, { t: C[(i + 1) % 6] }); };
const arms = (k) => { k.box('plank', 0, 0.9, -0.78, 2.7, 1.45, 0.06, { grain: 1, t: 0.8 }); for (let i = 0; i < 4; i++) k.sword(-1 + i * 0.36, 1.12, -0.7, i); for (const x of [0.6, 1.08]) { k.rod('beam', x, 1.55, -0.72, 0.22, 0.05, { rx: HALF, n: 12, t: x > 1 ? '#8c2f45' : '#2f5f8c' }); k.rod(GOLD, x, 1.55, -0.67, 0.07, 0.06, { rx: HALF, n: 8 }); } for (const [x, c] of [[-0.8, IRON], [-0.3, '#8a8f98']]) { k.lathe(c, x, 0.88, 0.35, [[0.17, 0], [0.19, 0.16], [0.13, 0.3], [0, 0.35]], { n: 9 }); k.box('#0f0f12', x, 0.98, 0.52, 0.22, 0.04, 0.04); } for (let i = 0; i < 3; i++) k.box('#b9c0c8', 0.35 + i * 0.3, 0.89, 0.35, 0.05, 0.03, 0.6); };
Props.prototype.sword = function (x, y, z, i = 0) { this.box('#c3cad2', x, y + 0.02, z, 0.07, 0.72, 0.025); this.rod('#c3cad2', x, y - 0.1, z, 0.002, 0.12, { top: 0.045, n: 4 }); this.box(i % 2 ? GOLD : IRON, x, y + 0.72, z, 0.26, 0.05, 0.06); this.box('beam', x, y + 0.77, z, 0.05, 0.2, 0.05); this.lump(GOLD, x, y + 1, z, 0.045); };
function marketTent(k) {
  const R = 1.9;
  k.lathe('stripered', 0, 1.75, 0, [[R + 0.1, 0], [R * 0.55, 0.8], [0.06, 1.9], [0, 1.95]], { n: 10 }); k.lathe('stripered', 0, 1.42, 0, [[R + 0.1, 0], [R + 0.1, 0.34]], { n: 10, t: 0.85 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; if (i > 0 && i < 10) k.rod('log', Math.sin(a) * R, 0, Math.cos(a) * R, 0.055, 1.75); if (i > 1 && i < 8) { const b = ((i + 1) / 10) * PI * 2, x = (Math.sin(a) + Math.sin(b)) * R / 2, z = (Math.cos(a) + Math.cos(b)) * R / 2; k.at(x, 0, z, (a + b) / 2, () => { k.box('stripered', 0, 0.02, 0, R * 0.63, 1.5, 0.04, { t: 0.9 }); }); } }
  k.rod('log', 0, 3.6, 0, 0.035, 0.7); k.slab('cloth', [[0, 0], [0, 0.36], [0.75, 0.18]], 0, 0.02, { x: 0.03, y: 3.9, t: '#d9ae54' });
  k.lathe('cloth', 0, 0, -0.2, [[0.6, 0], [0.55, 0.72], [0, 0.72]], { n: 9, t: '#6a4a86' }); k.lump('crystal', 0, 0.9, -0.2, 0.17, 0.17, 0.17, { n: 2 }); k.light(0, 1.2, 0.3, 4, 0.9, [0.8, 0.65, 1, 1]);
  k.solid(0, 0, -0.9, 3, 1.7, 1.6);
}

// ------------------------------------------------------------------ đồ trong làng
function fountain(k) {
  k.lathe('pale', 0, 0, 0, [[1.9, 0], [1.9, 0.12], [1.72, 0.16], [1.72, 0.5], [1.86, 0.54], [1.86, 0.66], [1.55, 0.66], [1.55, 0.3], [0, 0.3]], { n: 16, t: 0.95 }); k.lathe('nước:#6fb3c4', 0, 0.52, 0, [[1.56, 0], [0, 0.005]], { n: 16 });
  k.lathe('pale', 0, 0.3, 0, [[0.36, 0], [0.24, 0.3], [0.2, 0.8], [0.85, 1.1], [0.92, 1.22], [0.8, 1.2], [0.2, 1.1], [0.16, 1.55], [0.42, 1.72], [0.46, 1.8], [0.12, 1.78], [0.1, 2.05], [0, 2.2]], { n: 14 });
  k.lathe('nước:#8cc8d6', 0, 1.46, 0, [[0.84, 0], [0, 0.005]], { n: 14 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.at(Math.sin(a) * 0.96, 0.52, Math.cos(a) * 0.96, a, () => k.card('splash', 0, 0, 0, 0.26, 1)); } for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.3; k.at(Math.sin(a) * 0.5, 1.46, Math.cos(a) * 0.5, a, () => k.card('splash', 0, 0, 0, 0.16, 0.64)); }
  k.solidRod(0, 0, 0, 1.85, 0.8); k.solidRod(0, 0, 0, 0.7, 2.2);
}
function knight(stone, broken) {
  return (k) => {
    k.box(stone, 0, 0, 0, 1.5, 0.25, 1.5, { t: 0.9 }); k.box(stone, 0, 0.25, 0, 1.1, 0.95, 1.1); k.box(stone, 0, 1.2, 0, 1.3, 0.14, 1.3, { t: 0.92 }); if (!broken) k.card('sign', 0, 0.45, 0.56, 0.72, 0.4);
    k.solid(0, 0, 0, 1.4, 2.6, 1.4);
    k.at(0, 1.34, 0, 0, () => {
      const m = stone, o = { t: 0.95 };
      for (const s of [-1, 1]) { k.box(m, s * 0.15, 0, 0, 0.2, 0.16, 0.34, o); k.rod(m, s * 0.15, 0.12, 0, 0.12, 0.62, { top: 0.13, t: 0.95 }); }
      k.lathe(m, 0, 0.62, 0, [[0.32, 0], [0.25, 0.26], [0.33, 0.62], [0.2, 0.78], [0, 0.8]], { n: 10 });
      if (broken) { for (let i = 0; i < 5; i++) k.lump('rock', 0.75 + rnd(i) * 0.4, -1.25, 0.3 + rnd(i + 4) * 0.8, 0.14 + rnd(i + 2) * 0.12, 0.13, 0.16, { rough: 0.4, seed: i }); k.lump(m, 0.95, -1.12, -0.2, 0.2, 0.24, 0.2, { rough: 0.1 }); k.bar(m, [-0.3, 1.32, 0], [-0.45, 0.95, 0.12], 0.1); k.card('ivy', -0.25, -1.2, 0.62, 0.8, 2.2); return; }
      k.lathe(m, 0, 1.4, 0, [[0.12, 0], [0.19, 0.06], [0.2, 0.26], [0.12, 0.4], [0, 0.44]], { n: 9 }); k.box('#3a3a40', 0, 1.6, 0.18, 0.24, 0.04, 0.04); k.box(m, 0, 1.8, -0.03, 0.05, 0.16, 0.3);
      for (const s of [-1, 1]) { k.lump(m, s * 0.35, 1.32, 0, 0.16, 0.14, 0.17); k.bar(m, [s * 0.38, 1.28, 0], [s * 0.4, 0.95, 0.12], 0.09); k.bar(m, [s * 0.4, 0.95, 0.12], [s * 0.06, 0.88, 0.38], 0.075); }
      k.box(m, 0, 0.02, 0.4, 0.12, 0.78, 0.05, { t: 1.08 }); k.box(m, 0, 0.78, 0.4, 0.42, 0.08, 0.1); k.rod(m, 0, 0.86, 0.4, 0.045, 0.26); k.slab(m, [[-0.36, 0.05], [0.36, 0.05], [0.24, 1.32], [-0.24, 1.32]], -0.3, 0.06, { t: 0.85 });
    });
  };
}
/** Chòi tám cạnh: lối vào ở mặt trước và mặt sau. */
function gazebo(k) {
  k.at(0, 0, 0, -PI / 8, () => octagon(k));
}
function octagon(k) {
  k.lathe('rock', 0, 0, 0, [[2.1, 0], [2.1, 0.22], [0, 0.22]], { n: 8, t: 1 }); k.solidRod(0, 0, 0, 1.95, 0.22);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2, b = a + PI / 4, A = [Math.sin(a) * 1.8, Math.cos(a) * 1.8], B = [Math.sin(b) * 1.8, Math.cos(b) * 1.8]; k.rod('pale', A[0], 0.22, A[1], 0.09, 2.2); k.solidRod(A[0], 0, A[1], 0.1, 2.3); k.bar('beam', [A[0], 2.4, A[1]], [B[0], 2.4, B[1]], 0.09, { n: 4 }); if (i % 4) { for (const y of [0.4, 0.88]) k.bar('pale', [A[0], y, A[1]], [B[0], y, B[1]], 0.045); for (const t of [0.25, 0.5, 0.75]) k.rod('pale', A[0] + (B[0] - A[0]) * t, 0.36, A[1] + (B[1] - A[1]) * t, 0.03, 0.52, { n: 5 }); k.at((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2, a + PI / 8, () => k.solid(0, 0, 0, 1.3, 1, 0.1)); } }
  k.lathe('tilegrey', 0, 2.42, 0, [[2.25, 0], [2.1, 0.12], [0.9, 0.95], [0.1, 1.7], [0, 1.75]], { n: 8, t: [0.7, 1.7, 1.55] }); k.lump(GOLD, 0, 4.25, 0, 0.12, 0.17, 0.12);
}
function wellRoof(k) {
  k.lathe('rock', 0, 0, 0, [[0.95, 0], [0.88, 0.1], [0.88, 0.75], [0.98, 0.78], [0.98, 0.9], [0.66, 0.9], [0.66, 0.4], [0, 0.4]], { n: 12 }); k.lathe('nước:#2f5a68', 0, 0.55, 0, [[0.67, 0], [0, 0.005]], { n: 12 });
  for (const s of [-1, 1]) k.box('beam', s * 0.85, 0, 0, 0.16, 2.25, 0.16, { grain: 1 }); k.bar('log', [-1, 1.65, 0], [1.1, 1.65, 0], 0.08); k.bar(IRON, [1.1, 1.65, 0], [1.1, 1.35, 0], 0.03); k.bar('#6d5a3c', [0.1, 1.6, 0], [0.1, 1.15, 0], 0.02, { n: 4 }); k.lathe('plank', 0.1, 0.88, 0, [[0.12, 0], [0.16, 0.26], [0.13, 0.26], [0.1, 0.05]], { n: 8 });
  k.gable('tile', 0, 2.2, 0, 1.6, 1.9, 0.75, { over: 0.2, ends: 0.12 }); k.solidRod(0, 0, 0, 0.95, 1.1);
}
function dining(k) {
  k.box('plank', 0, 0.72, 0, 2.2, 0.08, 0.85, { grain: 1, t: 1.1 }); for (const s of [-1, 1]) { k.box('beam', s * 0.85, 0, 0, 0.12, 0.72, 0.6, { t: 0.95 }); k.box('plank', 0, 0.42, s * 0.78, 2, 0.07, 0.32, { grain: 1 }); for (const x of [-0.8, 0.8]) k.box('beam', x, 0, s * 0.78, 0.1, 0.42, 0.26); }
  for (const [x, z] of [[-0.6, 0.15], [0.15, -0.2], [0.75, 0.2]]) { k.rod('plank', x, 0.8, z, 0.06, 0.16, { n: 8, t: 1.2 }); k.rod('#f5e9c8', x, 0.95, z, 0.062, 0.03, { n: 8 }); k.box(IRON, x + 0.08, 0.83, z, 0.03, 0.09, 0.03); } k.lathe('#cfc6b4', -0.15, 0.8, 0.12, [[0.08, 0], [0.2, 0.04], [0.18, 0.05]], { n: 10 }); k.lump('cloth', -0.15, 0.89, 0.12, 0.13, 0.08, 0.09, { t: '#b87738' }); k.rod('cloth', 0.45, 0.8, 0, 0.035, 0.14, { t: '#f3ead8' }); k.lump('lamp', 0.45, 0.97, 0, 0.025, 0.045, 0.025);
  k.solid(0, 0, 0, 2.2, 0.8, 1.8);
}
const barrels = (k) => { k.barrel(-0.4, 0, 1); k.barrel(0.32, 0.08, 1.05); k.barrel(-0.05, 0.66, 0.95); k.at(0, 0.78, -0.02, 0, () => k.barrel(-0.05, 0.05, 0.95)); k.solid(0, 0, 0.2, 1.4, 1.3, 1.1); };
const crates = (k) => { k.crate(-0.42, 0, 0, 0.75, 0.1); k.crate(0.42, 0, 0.08, 0.68, -0.2, 0.92); k.crate(-0.1, 0.75, 0, 0.62, 0.35, 1.08); k.sack(0.35, 0, 0.75); k.sack(-0.15, 0, 0.72, 0.85); k.solid(0, 0, 0.1, 1.5, 1.3, 0.9); };
function flagpole(k) { k.lathe('rock', 0, 0, 0, [[0.6, 0], [0.55, 0.3], [0.35, 0.34], [0.32, 0.55], [0, 0.55]], { n: 8 }); k.rod('log', 0, 0.5, 0, 0.07, 5.4, { top: 0.045 }); k.lump(GOLD, 0, 6, 0, 0.12); k.box('beam', 0.45, 5.45, 0, 1, 0.07, 0.07, { grain: 1 }); k.card('banner', 0.5, 2.75, 0.02, 0.85, 2.7); k.solidRod(0, 0, 0, 0.5, 2); }
function signpost(k) { k.box('beam', 0, 0, 0, 0.16, 2.4, 0.16, { grain: 1 }); k.rod('beam', 0, 2.4, 0, 0.13, 0.16, { top: 0.01, n: 4 }); for (const [y, s, ry] of [[1.95, 1, 0.2], [1.6, -1, -0.15], [1.25, 1, -0.3]]) k.at(0, y, 0.1, ry, () => { k.slab('plank', [[-0.25 * s, 0], [0.75 * s, 0], [0.95 * s, 0.13], [0.75 * s, 0.26], [-0.25 * s, 0.26]], 0, 0.06, { t: 1.15 }); for (let i = 0; i < 4; i++) k.box('#3a2618', s * (0.02 + i * 0.16), 0.1, 0.065, 0.1, 0.05, 0.01); }); for (let i = 0; i < 5; i++) k.lump('rock', (rnd(i) - 0.5) * 0.5, 0.05, (rnd(i + 9) - 0.5) * 0.5, 0.13, 0.1, 0.13, { rough: 0.4, seed: i }); k.solidRod(0, 0, 0, 0.16, 2.2); }
function planter(k) { k.box('rock', 0, 0, 0, 1.9, 0.42, 0.7, { t: 1.05 }); k.box('pale', 0, 0.42, 0, 2, 0.09, 0.8, { t: 0.9 }); k.box('soil', 0, 0.5, 0, 1.7, 0.03, 0.5); for (let i = 0; i < 3; i++) for (const z of [-0.12, 0.12]) k.card('flowers', -0.58 + i * 0.58, 0.48, z, 0.72, 0.44, { t: 0.92 + (i % 2) * 0.14 }); k.solid(0, 0, 0, 1.9, 0.7, 0.7); }
function swing(k) { for (const s of [-1, 1]) { k.bar('log', [s * 1.15, 0, 0.6], [s * 1, 2.3, 0], 0.07); k.bar('log', [s * 1.15, 0, -0.6], [s * 1, 2.3, 0], 0.07); k.bar('#6d5a3c', [s * 0.3, 2.25, 0], [s * 0.3, 0.5, 0.12], 0.02, { n: 4 }); k.solid(s * 1.1, 0, 0, 0.2, 2, 1.1); } k.bar('log', [-1.25, 2.28, 0], [1.25, 2.28, 0], 0.075); k.box('plank', 0, 0.45, 0.12, 0.75, 0.06, 0.26, { grain: 1, t: 1.15 }); }
function smithy(k) { k.rod('log', 0, 0, 0, 0.3, 0.5, { n: 10 }); k.slab(IRON, [[-0.22, 0], [0.22, 0], [0.14, 0.14], [0.2, 0.26], [0.52, 0.32], [0.52, 0.4], [-0.32, 0.4], [-0.32, 0.28], [-0.12, 0.2]], -0.11, 0.22, { y: 0.5, t: 1.5 }); k.box('#ff9a3c', 0.02, 0.9, 0, 0.3, 0.03, 0.06); k.bar('beam', [-0.1, 0.96, 0.04], [-0.45, 1.12, 0.3], 0.03); k.box(IRON, -0.1, 0.9, 0.04, 0.12, 0.12, 0.22, { t: 1.7 }); k.barrel(1, 0.1, 0.8); k.at(-1.15, 0, -0.1, 0.2, () => { for (const s of [-1, 1]) k.box('beam', s * 0.5, 0, 0, 0.09, 1.25, 0.12, { grain: 1 }); for (const y of [0.35, 1]) k.box('beam', 0, y, 0, 1, 0.08, 0.1, { grain: 1 }); for (let i = 0; i < 3; i++) k.sword(-0.28 + i * 0.28, 0.26, 0.09, i); }); k.solid(0, 0, 0, 0.7, 0.9, 0.6); k.solid(-1.15, 0, -0.1, 1.1, 1.2, 0.25); }
function lampArch(k) { for (const s of [-1, 1]) { k.box('beam', s * 1.5, 0, 0, 0.2, 2.9, 0.2, { grain: 1 }); k.box('rock', s * 1.5, 0, 0, 0.42, 0.4, 0.42); k.solid(s * 1.5, 0, 0, 0.4, 2.5, 0.4); k.box('beam', s * 1.16, 2.35, 0, 0.75, 0.1, 0.12, { rz: -s * 0.8, grain: 1 }); } k.box('beam', 0, 2.85, 0, 3.7, 0.2, 0.26, { grain: 1 }); k.box('tile', 0, 3.05, 0, 3.9, 0.1, 0.55); for (const [x, c] of [[-0.95, '#d9573c'], [0, '#e8a83c'], [0.95, '#d9573c']]) { k.bar(IRON, [x, 2.85, 0], [x, 2.62, 0], 0.015, { n: 4 }); k.lathe('paper', x, 2.12, 0, [[0.1, 0], [0.22, 0.1], [0.25, 0.25], [0.22, 0.4], [0.1, 0.5]], { n: 9, t: c }); k.rod(IRON, x, 2.08, 0, 0.1, 0.05); k.rod(IRON, x, 2.61, 0, 0.1, 0.05); } k.light(0, 2.1, 0.4, 6, 1.5, [1, 0.66, 0.36, 1]); }

// ------------------------------------------------------------------ phế tích, phép thuật
const column = (h, whole) => (k) => {
  k.box('marble', 0, -0.1, 0, 1, 0.3, 1, { t: 0.9 }); k.lathe('marble', 0, 0.2, 0, [[0.44, 0], [0.46, 0.08], [0.36, 0.18], [0.36, 0.2], [0.31, h], [0, h]], { n: 12 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.bar('marble', [Math.sin(a) * 0.355, 0.4, Math.cos(a) * 0.355], [Math.sin(a) * 0.312, h + 0.15, Math.cos(a) * 0.312], 0.028, { n: 4, t: 1.12 }); }
  if (whole) { k.lathe('marble', 0, h + 0.2, 0, [[0.32, 0], [0.46, 0.18], [0.46, 0.24], [0, 0.24]], { n: 12 }); k.box('marble', 0, h + 0.44, 0, 1.05, 0.18, 1.05, { t: 0.95 }); } else { k.lump('marble', 0.02, h + 0.2, 0, 0.32, 0.14, 0.32, { rough: 0.7, t: 0.9 }); k.at(0.95, 0.33, 0.45, 0.5, () => { k.bar('marble', [-0.45, 0, 0], [0.5, 0, 0], 0.33, { n: 12, t: 0.93 }); }); for (let i = 0; i < 5; i++) k.lump('marble', -0.7 + rnd(i) * 1.6, 0.06, 0.7 + rnd(i + 3) * 0.5, 0.13, 0.1, 0.14, { rough: 0.6, seed: i, t: 0.88 }); k.solid(0.95, 0, 0.45, 1, 0.6, 0.6); }
  k.card('ivy', -0.1, 0.1, 0.44, 0.7, Math.min(h, 2.6)); k.solidRod(0, 0, 0, 0.45, h);
};
function ruinArch(k) {
  for (const [s, h] of [[-1, 2.8], [1, 2.8]]) { for (let i = 0; i < 6; i++) k.box('marble', s * 1.55 + (rnd(i + s * 5) - 0.5) * 0.06, i * 0.47, (rnd(i + 11) - 0.5) * 0.06, 0.82, 0.45, 0.82, { t: 0.85 + rnd(i + s) * 0.2 }); k.box('marble', s * 1.55, h, 0, 1, 0.2, 1); k.solid(s * 1.55, 0, 0, 0.85, 3, 0.85); }
  for (let i = 0; i < 9; i++) { if (i === 6 || i === 7) continue; const a = ((i + 0.5) / 9) * PI; k.box('marble', Math.cos(a) * 1.5, 3 + Math.sin(a) * 1.4 - 0.25, 0, 0.6, 0.5, 0.75, { rz: a, t: 0.86 + rnd(i) * 0.18 }); }
  for (let i = 0; i < 8; i++) k.lump('marble', -1.2 + rnd(i) * 1.5, 0.12, 0.5 + rnd(i + 7) * 0.9, 0.16 + rnd(i + 1) * 0.18, 0.17, 0.22, { rough: 0.55, seed: i, t: 0.9 }); k.card('ivy', 1.5, 0, 0.47, 0.9, 3);
}
function stoneCircle(k) {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.2, h = 1.5 + rnd(i) * 1.1; if (i === 0) continue; k.at(Math.sin(a) * 2.7, 0, Math.cos(a) * 2.7, a, () => { k.lump('rock', 0, h * 0.42, 0, 0.42, h * 0.62, 0.27, { rough: 0.25, seed: i * 3, t: 0.85 + rnd(i + 2) * 0.15 }); k.card('rune', 0, h * 0.38, -0.3, 0.36, 0.5, { ry: PI }); k.card('rune', 0, h * 0.38, 0.3, 0.36, 0.5); k.solid(0, 0, 0, 0.75, h, 0.5); }); }
  k.lathe('rock', 0, 0, 0, [[1, 0], [0.95, 0.16], [0, 0.18]], { n: 12, t: 0.9 }); k.add('runering', new THREE.PlaneGeometry(1.7, 1.7).rotateX(-HALF).translate(0, 0.2, 0)); k.light(0, 0.8, 0, 6, 1.1, [0.45, 0.85, 1, 1]);
}
function portal(k) {
  k.box('slate', 0, 0, 0.1, 3.4, 0.2, 1.7, { t: 1.2 }); k.box('slate', 0, 0.2, 0, 2.9, 0.18, 1.2, { t: 1.35 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.box('slate', Math.cos(a) * 1.35, 1.95 + Math.sin(a) * 1.5 - 0.31, 0, 0.42, 0.62, 0.55, { rz: a, t: 1.25 + (i % 2) * 0.25 }); if (i % 4 === 0) k.lump('crystal', Math.cos(a) * 1.38, 1.95 + Math.sin(a) * 1.52, 0.3, 0.12, 0.16, 0.09, { n: 0 }); }
  k.spin(0, 1.95, 0, 0.6, (q) => q.add('portal', new THREE.CircleGeometry(1.24, 24).scale(1, 1.05, 1))); k.light(0, 1.9, 0.9, 7, 1.7, [0.62, 0.5, 1, 1]);
  for (const s of [-1, 1]) { k.solid(s * 1.35, 0, 0, 0.5, 3.4, 0.6); }
  k.solid(0, 0, 0.1, 3.4, 0.2, 1.7); k.solid(0, 0, 0, 2.9, 0.38, 1.2);
}
function crystals(k) { for (const [x, z, h, r, a, b] of [[0, 0, 1.9, 0.27, 0.05, 0], [-0.42, 0.1, 1.2, 0.2, 0.35, 0.1], [0.42, 0.05, 1.35, 0.2, -0.32, 0], [0.12, 0.4, 0.8, 0.15, -0.12, 0.45], [-0.2, -0.35, 1, 0.17, 0.2, -0.4], [0.65, 0.35, 0.55, 0.12, -0.55, 0.3]]) { const g = new THREE.CylinderGeometry(r, r * 0.8, h, 6), t = new THREE.ConeGeometry(r, h * 0.3, 6).translate(0, h * 0.65, 0); for (const q of [g, t]) k.add('crystal', q.translate(0, h / 2, 0).rotateZ(a).rotateX(b).translate(x, -0.05, z)); } for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.lump('rock', Math.sin(a) * 0.65, 0.05, Math.cos(a) * 0.55, 0.24, 0.17, 0.22, { rough: 0.4, seed: i, t: 0.75 }); } k.light(0, 1, 0.7, 5, 1.3, [0.5, 0.8, 1, 1]); k.solidRod(0, 0, 0, 0.6, 1.5); }
function altar(k) { k.box('marble', 0, 0, 0, 3, 0.2, 2.2, { t: 0.85 }); k.box('marble', 0, 0.2, 0, 2.4, 0.18, 1.6, { t: 0.95 }); for (const s of [-1, 1]) k.box('marble', s * 0.6, 0.38, 0, 0.35, 0.6, 0.7, { t: 0.9 }); k.box('marble', 0, 0.98, 0, 1.8, 0.2, 0.95); k.box('cloth', 0, 1.185, 0, 0.6, 0.015, 0.97, { t: '#8c2f45' }); k.box('cloth', 0, 0.68, 0.485, 0.6, 0.51, 0.015, { t: '#8c2f45' }); k.box(GOLD, 0, 0.66, 0.49, 0.6, 0.04, 0.02); for (const s of [-1, 1]) { for (const [d, h] of [[0, 0.24], [0.13, 0.15]]) { k.rod('cloth', s * (0.72 - d), 1.18, d, 0.04, h, { t: '#f3ead8', n: 7 }); k.lump('lamp', s * (0.72 - d), 1.24 + h, d, 0.025, 0.05, 0.025); } } k.lathe(GOLD, 0, 1.2, 0, [[0.12, 0], [0.04, 0.05], [0.03, 0.2], [0.14, 0.3], [0.15, 0.42], [0.12, 0.42]], { n: 10 }); k.light(0, 1.7, 0.6, 5, 1.2); k.solid(0, 0, 0, 2.2, 1.3, 1.4); }
/** Một ngôi mộ đá, bia nghiêng rz; v 1 là bia chữ thập, còn lại bia tròn đầu có hoa. */
function grave(k, v, rz) {
  const s = new THREE.Shape(); s.moveTo(-0.32, -0.1); s.lineTo(-0.32, 0.72); if (v === 1) { s.lineTo(-0.12, 0.72); s.lineTo(-0.12, 1.2); s.lineTo(0.12, 1.2); s.lineTo(0.12, 0.72); } else s.absellipse(0, 0.72, 0.32, 0.3, PI, 0, true); s.lineTo(0.32, -0.1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2, p.getY(i) / 2); g.rotateZ(rz); k.add('rock', g, 1.05); if (v === 1) k.box('rock', 0, 0.86, 0.08, 0.62, 0.2, 0.17, { t: 1.05 });
  for (let i = 0; i < 3; i++) k.box('#3b3a37', 0, 0.62 - i * 0.12, 0.165, 0.36 - i * 0.07, 0.03, 0.01); k.box('soil', 0, -0.03, 0.75, 0.72, 0.13, 1.1); if (v !== 1) k.card('flowers', 0, 0.03, 0.4, 0.5, 0.26); k.solid(0, 0, 0.08, 0.7, 1, 0.2);
}
function graves(k) { [[-1.2, 0, 0.05], [0, 1, -0.04], [1.2, 2, 0.09]].forEach(([x, v, rz]) => k.at(x, 0, (v - 1) * 0.15, 0, () => grave(k, v, rz))); }
/** Mộ mới đắp: đất còn tơi, cọc gỗ chữ thập thay bia, xẻng bỏ lại bên cạnh. */
function freshGrave(k) {
  k.box('soil', 0, -0.03, 0.75, 0.86, 0.2, 1.3); k.box('soil', 0, 0.15, 0.75, 0.6, 0.12, 1.02, { t: 1.1 });
  k.box('beam', 0, 0, 0.04, 0.11, 1.1, 0.08, { grain: 1 }); k.box('beam', 0, 0.7, 0.05, 0.56, 0.11, 0.07, { grain: 1 });
  k.bar('log', [0.6, 0, 0.5], [0.5, 1.05, 0.35], 0.025, { n: 5 }); k.box('#6d7278', 0.61, 0, 0.51, 0.2, 0.24, 0.03);
}

// ------------------------------------------------------------------ trại lính, hang ổ
function campTent(k) {
  const W = 2.6, L = 3, H = 1.95;
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(L, Math.hypot(W / 2, H), 6, 1).rotateY(s > 0 ? HALF : -HALF), a = Math.atan2(W / 2, H); g.rotateZ(s * a).translate((s * W) / 4, H / 2, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i)); k.add('cloth', g, s > 0 ? '#c9b78e' : '#d9c79c'); }
  k.slab('cloth', [[-W / 2, 0], [W / 2, 0], [0, H]], -L / 2, 0.03, { t: '#a89670' }); for (const s of [-1, 1]) { k.slab('cloth', [[s * W / 2, 0], [s * 0.42, 0], [0, H]], L / 2, 0.03, { t: '#cdbb92' }); for (const z of [-1, 1]) { k.bar('#8a734a', [s * W * 0.36, H * 0.3, z * L * 0.42], [s * (W / 2 + 0.55), 0, z * (L / 2)], 0.014, { n: 4 }); k.rod('log', s * (W / 2 + 0.55), 0, z * (L / 2), 0.035, 0.2, { n: 5 }); } }
  k.box('#241a12', 0, 0.01, L / 2 - 0.35, W * 0.7, 0.02, 0.5); for (const z of [-1, 1]) k.rod('log', 0, 0, z * (L / 2 + 0.02), 0.05, H + 0.25); k.bar('log', [0, H, -L / 2 - 0.15], [0, H, L / 2 + 0.15], 0.045); k.slab('cloth', [[0, 0], [0, 0.34], [0.6, 0.17]], 0, 0.02, { x: 0.03, y: H + 0.05, t: '#a8323a' });
  k.solid(0, 0, 0, W * 0.8, 1.6, L);
}
function campfire(k) { for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.lump('rock', Math.sin(a) * 0.55, 0.08, Math.cos(a) * 0.55, 0.16, 0.13, 0.16, { rough: 0.4, seed: i }); } k.lathe('#2a1c14', 0, 0.02, 0, [[0.5, 0], [0, 0.03]], { n: 9 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; k.bar('log', [Math.sin(a) * 0.42, 0.05, Math.cos(a) * 0.42], [0, 0.42, 0], 0.055, { t: 0.7 }); } k.fire(0, 0.12, 0, 1.25); for (const s of [-1, 1]) { k.bar('log', [s * 0.95, 0, 0.2], [s * 0.85, 1.25, 0], 0.04); k.bar('log', [s * 0.95, 0, -0.2], [s * 0.85, 1.25, 0], 0.04); } k.bar(IRON, [-1, 1.2, 0], [1, 1.2, 0], 0.025); k.bar(IRON, [0, 1.2, 0], [0, 1.03, 0], 0.012, { n: 4 }); k.lathe(IRON, 0, 0.7, 0, [[0.1, 0], [0.22, 0.08], [0.23, 0.24], [0.18, 0.32], [0.2, 0.35]], { n: 10, t: 1.3 }); k.solidRod(0, 0, 0, 0.6, 1); }
function torch(k) { k.lathe('rock', 0, 0, 0, [[0.34, 0], [0.26, 0.22], [0, 0.24]], { n: 7 }); k.rod('beam', 0, 0.1, 0, 0.07, 1.6, { top: 0.09 }); k.lathe(IRON, 0, 1.6, 0, [[0.1, 0], [0.2, 0.26], [0.17, 0.26], [0.06, 0.05]], { n: 8, t: 1.4 }); k.fire(0, 1.72, 0, 0.85, 7); k.solidRod(0, 0, 0, 0.18, 1.8); }
function spikes(k) { k.span = 3; k.bar('log', [-1.5, 0.55, 0], [1.5, 0.55, 0], 0.1); for (let i = 0; i < 8; i++) { const x = -1.32 + i * 0.377, s = i % 2 ? 1 : -1; k.bar('log', [x, -0.05, s * 0.55], [x, 1.25, -s * 0.62], 0.075, { top: 0.065 }); k.bar('log', [x, 1.25, -s * 0.62], [x, 1.5, -s * 0.845], 0.065, { top: 0.004, t: 1.5 }); k.box('cloth', x, 0.46, 0, 0.09, 0.22, 0.24, { t: '#b59a66' }); } k.solid(0, 0, 0, 3, 1.3, 0.9); }
function dummy(k) { k.box('beam', 0, 0, 0, 0.9, 0.1, 0.14, { grain: 1 }); k.box('beam', 0, 0, 0, 0.14, 0.1, 0.9, { grain: 1 }); k.rod('log', 0, 0, 0, 0.07, 1.9); k.bar('log', [-0.68, 1.28, 0], [0.68, 1.28, 0], 0.05); k.lathe('cloth', 0, 0.72, 0, [[0.2, 0], [0.3, 0.12], [0.33, 0.45], [0.22, 0.72], [0, 0.76]], { n: 9, t: '#c2a56c' }); for (const y of [0.86, 1.1, 1.32]) k.lathe('cloth', 0, y, 0, [[0.31, 0], [0.335, 0.025], [0.31, 0.05]], { n: 9, t: '#7a5a34' }); k.lump('cloth', 0, 1.72, 0, 0.19, 0.22, 0.19, { t: '#c2a56c' }); k.lathe(IRON, 0, 1.76, 0, [[0.22, 0], [0.2, 0.14], [0, 0.24]], { n: 9, t: 1.5 }); k.at(0.62, 1.1, 0.1, 0, () => { k.rod('plank', 0, -0.02, 0, 0.27, 0.05, { rx: HALF, n: 12, t: '#9a5046' }); k.rod(IRON, 0, -0.02, 0.03, 0.08, 0.06, { rx: HALF, n: 8, t: 1.6 }); }); k.solidRod(0, 0, 0, 0.35, 1.8); }
function target(k) { for (const s of [-1, 1]) k.bar('log', [s * 0.55, 0, 0.25], [s * 0.25, 1.75, -0.05], 0.05); k.bar('log', [0, 0, -0.75], [0, 1.6, -0.1], 0.05); k.at(0, 1.05, 0.1, 0, () => { k.rod('thatch', 0, -0.09, 0, 0.62, 0.18, { rx: HALF - 0.12, n: 16 }); k.card('bull', 0, -0.52, 0.115, 1.04, 1.04, { rx: -0.12 }); for (const [x, y] of [[0.1, 0.08], [-0.18, -0.1], [0.05, -0.22]]) { k.bar('log', [x, y, 0.08], [x + 0.04, y + 0.1, 0.62], 0.012, { n: 4 }); k.box('cloth', x + 0.035, y + 0.045, 0.56, 0.08, 0.08, 0.12, { t: '#e8e2d0' }); } }); k.solid(0, 0, 0, 1.1, 1.6, 0.7); }
function cage(k) { k.box('plank', 0, 0.1, 0, 1.8, 0.12, 1.5, { grain: 1 }); k.box('beam', 0, 1.8, 0, 1.9, 0.14, 1.6, { grain: 1 }); for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) k.rod(IRON, -0.8 + i * 0.229, 0.2, s * 0.68, 0.028, 1.62, { n: 5, t: 1.6 }); for (let i = 1; i < 6; i++) k.rod(IRON, s * 0.82, 0.2, -0.68 + i * 0.229, 0.028, 1.62, { n: 5, t: 1.6 }); for (const z of [-1, 1]) k.box('beam', s * 0.84, 0, z * 0.7, 0.14, 1.85, 0.14, { grain: 1 }); } k.box(IRON, 0.12, 0.95, 0.74, 0.16, 0.2, 0.08, { t: 1.8 }); k.box('thatch', 0, 0.21, 0, 1.4, 0.07, 1.1); k.solid(0, 0, 0, 1.8, 1.9, 1.5); }
function catapult(k) { for (const s of [-1, 1]) { k.box('beam', 0, 0.42, s * 0.6, 3.1, 0.2, 0.18, { grain: 1, t: 1.05 }); for (const x of [-1.15, 1.15]) k.wheel(x, 0.45, s * 0.82, 0.45); k.bar('beam', [-0.35, 0.55, s * 0.6], [0.25, 2, s * 0.6], 0.09, { n: 4 }); k.bar('beam', [1.15, 0.55, s * 0.6], [0.3, 1.95, s * 0.6], 0.08, { n: 4 }); } for (const x of [-1.4, 0, 1.4]) k.box('beam', x, 0.42, 0, 0.18, 0.18, 1.3, { grain: 1 }); k.bar('log', [0.27, 1.98, -0.75], [0.27, 1.98, 0.75], 0.1); k.bar('log', [-0.35, 0.72, -0.62], [-0.35, 0.72, 0.62], 0.13, { t: 0.8 }); k.rod('cloth', -0.35, 0.57, 0, 0.17, 0.3, { t: '#b59a66' }); k.bar('beam', [-0.35, 0.7, 0], [-1.75, 1.55, 0], 0.085, { n: 5 }); k.lathe('plank', -1.86, 1.55, 0, [[0.1, 0], [0.33, 0.14], [0.36, 0.26], [0.28, 0.2]], { n: 9 }); k.lump('rock', -1.86, 1.86, 0, 0.24, 0.24, 0.24, { rough: 0.25 }); for (let i = 0; i < 5; i++) k.lump('rock', 1.85 + (i % 2) * 0.35, 0.2 + (i > 3) * 0.3, -0.5 + i * 0.22, 0.22, 0.2, 0.22, { rough: 0.3, seed: i }); k.solid(0, 0, 0, 3.1, 1.6, 1.8); }

const BUILD = {
  ...BARRIERS, ...GATE_KIT, ...SLIDES, ...STILTS, ...RACE_KIT, ...CLIMB_KIT,
  'thuyền chèo': rowboat, 'thuyền buồm': fishingBoat, 'tàu lớn': bigShip, 'thuyền rồng': longship, 'độc mộc': dugout('trơn'), 'độc mộc phao': dugout('phao'), 'độc mộc mui': dugout('mui'),
  'bè tre': raft({ bamboo: true, n: 11, r: 0.075, len: 3.4, pole: true }), 'bè gỗ': raft({ n: 7, r: 0.15, len: 3, pole: true }), 'bè buồm': raft({ n: 8, r: 0.15, len: 3.6, sail: true }), 'bè chòi': raft({ n: 9, r: 0.16, len: 4.4, hut: true }),
  'thuyền buồm cuộn': furled(fishingBoat), 'tàu lớn cuộn': furled(bigShip), 'thuyền rồng cuộn': furled(longship), 'cầu cảng 4': dock(4), 'cầu cảng 8': dock(8), 'sàn cảng': dock(4, 4), 'hải đăng': lighthouse, 'hải đăng lớn': bigLighthouse, 'chòi câu': stiltHut, 'giá lưới': netRack, 'giá cá': fishRack, 'cần cẩu': crane, 'mỏ neo': anchor,
  'tường thành': castleWall(false), 'tường thành đổ': castleWall(true), 'tháp thành': castleTower, 'cổng thành': castleGate, 'tháp canh': watchtower, 'tháp pháp sư': wizardTower,
  'cối xay gió': windmill, 'cối xay nước': waterMill, 'nhà kho': barn, 'nhà tranh': thatchHut, 'chuồng gà': coop, 'bù nhìn': scarecrow, 'ruộng lúa': field('wheat', 0.95), 'ruộng rau': field('greens', 0.36), 'ruộng lúa rộng': wideField('wheat', 0.95, 12, 9), 'ruộng rau rộng': wideField('greens', 0.36, 12, 9), 'giàn nho': vineyard, 'máng nước': trough, 'xe bò': oxCart, 'cỏ khô': (k) => { k.hay(-0.5, 0, 0, 1, 0.1); k.hay(0.68, 0, 0.1, 1, -0.15); k.hay(0.1, 0.6, 0.02, 1, 0.25); k.solid(0, 0, 0, 2.2, 1, 0.8); }, 'đống củi': (k) => k.woodpile(0, 0),
  'sạp rau': stall('stripered', 'fringered', veg), 'sạp cá': stall('stripeblue', 'fringeblue', fishes), 'sạp bánh': stall('awning', 'fringe', breads), 'sạp vải': stall('stripeblue', 'fringeblue', cloths), 'sạp vũ khí': stall('stripered', 'fringered', arms), 'lều bói': marketTent,
  'đài phun': fountain, 'tượng hiệp sĩ': knight('marble'), 'chòi nghỉ': gazebo, 'giếng mái': wellRoof, 'bàn ăn': dining, 'chồng thùng': barrels, 'chồng hòm': crates, 'cột cờ': flagpole, 'biển gỗ': signpost, 'bồn hoa': planter, 'xích đu': swing, 'đe rèn': smithy, 'cổng đèn': lampArch,
  'cột đá': column(3.4, true), 'cột gãy': column(1.7, false), 'cổng đổ': ruinArch, 'vòng đá': stoneCircle, 'cổng dịch chuyển': portal, 'tinh thể': crystals, 'bàn thờ': altar, 'tượng vỡ': knight('marble', true), 'mộ': graves, 'bia mộ tròn': (k) => grave(k, 0, 0.03), 'bia mộ chữ thập': (k) => grave(k, 1, -0.03), 'mộ mới': freshGrave,
  'lều lính': campTent, 'lửa trại': campfire, 'đuốc': torch, 'cọc nhọn': spikes, 'hình nộm': dummy, 'bia tập': target, 'cũi sắt': cage, 'máy bắn đá': catapult,
};
/** Hàm dựng của một vật theo tên, để ghép vào vật khác (city/models.js). */
export const propFn = (name) => (name === '__buồm' ? sail : BUILD[name]);
/** Mẫu cho prefabs.get(), hoặc null nếu không có tên này. */
export function buildProp(id) {
  const f = BUILD[id.slice(TOWN.length)];
  if (!f) return null;
  const k = new Props();
  f(k);
  return k.build();
}
