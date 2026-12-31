// Vật dựng bằng mã cho chế độ xây dựng: nhà phố, quán trọ, quán rượu khung gỗ, tường rào cọc cao, cầu gỗ và cầu đá ngắn.
// Mép trên cửa đi ngang mép trên cửa sổ tầng trệt. Mã vật là "xây:tên". Mặt trước quay về +z, gốc toạ độ ở giữa chân, đơn vị mét. Ảnh vân: map/townTex.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeThrough } from '../bake.js';
import { wantSoi } from '../engine/soi.js';
import { shared, tex } from '../materials.js';
import { airMeshes } from '../engine/air.js';
import { townTex } from './townTex.js';

export const TOWN = 'xây:';
const TILE = 2;                         // một ảnh vân phủ 2 m
const CUTOUT = new Set(['flowers', 'ivy', 'banner', 'swag', 'fringe', 'crest', 'clock', 'net', 'fish', 'wheat', 'greens', 'fire', 'splash', 'bull', 'rune', 'runering', 'fringered', 'fringeblue', 'fringestraw', 'curtain']);
const THIN = new Set(['sail', 'sailmark', 'sailstripe', 'cloth', 'portal']);      // vải, buồm: nhìn thấy cả hai mặt
const GLOW = { warm: 0.55, blue: 0.1, lamp: 1.2, fire: 1.6, crystal: 0.75, rune: 1.3, runering: 1.1, portal: 1.1, paper: 0.8 };
/** Khai thêm vân có nền trong suốt của nơi khác (sylvalen/leafTex.js…); glow: {tên: độ tự sáng}. */
export const cutouts = (names, glow = {}) => { for (const n of names) CUTOUT.add(n); Object.assign(GLOW, glow); };
const mats = new Map();
/** Tên vân 'nước:#rrggbb': mặt nước nhỏ (đài phun, giếng, chậu, vũng), gợn nhẹ và soi bóng. */
export const POOL = 'nước:';
export const POOL_GLSL = 'gSoi = 0.55; gSoiRough = 0.45;';
function material(name) {
  if (mats.has(name)) return mats.get(name);
  const pool = name.startsWith(POOL), plain = pool || name.startsWith('#') || name === 'lamp', pic = name.startsWith('ảnh:'), o = { vertexColors: true, roughness: 0.92, map: plain ? null : pic ? tex(name.slice(4)) : townTex(name) };
  if (pic || CUTOUT.has(name)) Object.assign(o, { alphaTest: 0.5, side: THREE.DoubleSide });
  if (THIN.has(name)) o.side = THREE.DoubleSide;
  if (plain) o.color = new THREE.Color(name === 'lamp' ? '#ffd88a' : pool ? name.slice(POOL.length) : name);
  if (GLOW[name]) Object.assign(o, { emissive: new THREE.Color(1, 1, 1), emissiveMap: o.map, emissiveIntensity: GLOW[name] });
  if (name === 'lamp') { o.emissive = o.color; }
  const m = new THREE.MeshStandardMaterial(o);
  seeThrough(m);
  if (pool) { m.roughness = 0.5; wantSoi(m, POOL_GLSL); }
  mats.set(name, m);
  return m;
}
export const IRON = '#2b2c31', GOLD = '#c79a42';
const WHITE = new THREE.Color(1, 1, 1);

/** Bộ dựng: gom các khối theo vật liệu, có chồng ma trận để đặt từng cụm. */
export class Kit {
  // float: true là nổi ngang mực nước, số lẻ là nổi cao hơn chừng đó mét
  constructor() { this.parts = new Map(); this.M = new THREE.Matrix4(); this.cols = []; this.lights = []; this.span = 0; this.bridge = this.float = false; this.spins = []; this.decks = []; this.airs = []; }
  /** Khai báo mặt sàn: đồ đặt trong F2 tự đứng lên trên (map/worldMap.js). */
  floor(x, z, w, d, y) { this.decks.push({ inv: this.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).invert(), M: this.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), w: w / 2, d: d / 2 }); }
  at(x, y, z, ry, f) { const old = this.M.clone(); this.M.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); f(); this.M.copy(old); }
  /** Xoay cụm quanh trục z tại gốc hiện thời. */
  turn(a, f) { const old = this.M.clone(); this.M.multiply(new THREE.Matrix4().makeRotationZ(a)); f(); this.M.copy(old); }
  /** Cụm quay đều quanh trục z đi qua (x, y, z): cánh cối xay, guồng nước. f nhận bộ dựng riêng của cụm. */
  spin(x, y, z, speed, f) { const q = new this.constructor(); f(q); this.spins.push({ q: q.build(), speed, M: this.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)) }); }
  /** g đã có uv; tint nhân vào màu ảnh: số, màu, [r, g, b] hoặc hàm (x, y, z, nx, ny, nz) cho từng đỉnh. */
  add(mat, g, tint = 1) {
    if (g.index) g = g.toNonIndexed();
    const each = typeof tint === 'function' && g.clone();
    g.applyMatrix4(this.M);
    if (this.pin !== undefined) { const p = g.attributes.position, a = this.pin; g.setAttribute('pin', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, () => (a ? [a[0], a[1], 1] : [0, 0, 0])).flat(), 3)); }
    const n = g.attributes.position.count, c = new Float32Array(n * 3), t = typeof tint === 'number' ? WHITE.clone().multiplyScalar(tint) : Array.isArray(tint) ? new THREE.Color(...tint) : each ? null : new THREE.Color(tint);
    const { position: P, normal: N } = each ? each.attributes : {};
    for (let i = 0; i < n; i++) c.set(each ? tint(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)) : [t.r, t.g, t.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }
  /** Khối hộp, y là đáy. o: {t: màu nhân, rx, ry, rz: xoay quanh tâm, grain: vân gỗ chạy theo cạnh dài, solid: có va chạm}. */
  box(mat, x, y, z, w, h, d, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, uv = g.attributes.uv, cy = y + h / 2, long = o.grain && (w >= h && w >= d ? 0 : h >= d ? 1 : 2);
    for (let i = 0; i < 24; i++) {
      const q = [p.getX(i) + x, p.getY(i) + cy, p.getZ(i) + z], f = i >> 2;
      let a = f < 2 ? 2 : 0, b = f === 2 || f === 3 ? 2 : 1;
      if (o.grain && a === long) [a, b] = [b, a];
      uv.setXY(i, q[a] / TILE, (b === 2 ? -q[b] : q[b]) / TILE);
    }
    if (o.rz) g.rotateZ(o.rz);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    g.translate(x, cy, z);
    this.add(mat, g, o.t);
    if (o.solid) this.solid(x, y, z, w, h, d, o);
  }
  solid(x, y, z, w, h, d, o = {}) { this.cols.push({ n: { box: [w, h, d] }, M: this.M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)).setPosition(x, y + h / 2, z)) }); }
  /** Hình phẳng trọn ảnh, tâm ngang x, đáy y. */
  card(mat, x, y, z, w, h, o = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    if (o.rep) for (let i = 0; i < 4; i++) g.attributes.uv.setX(i, g.attributes.uv.getX(i) * o.rep);
    if (o.rx) g.rotateX(o.rx);
    if (o.ry) g.rotateY(o.ry);
    this.add(mat, g.translate(x, y + h / 2, z), o.t);
  }
  /** Khối đùn từ hình phẳng (x, y), dày d về phía +z từ z. fit: ảnh trọn vẹn phủ khít hình. */
  slab(mat, pts, z, d, o = {}) {
    const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      if (o.fit) { const [x0, y0, w, h] = o.fit; uv.setXY(i, (p.getX(i) - x0) / w, (p.getY(i) - y0) / h); } else uv.setXY(i, (Math.abs(n.getZ(i)) > 0.5 || Math.abs(n.getY(i)) > 0.7 ? p.getX(i) : p.getZ(i)) / TILE, (Math.abs(n.getY(i)) > 0.7 ? -p.getZ(i) : p.getY(i)) / TILE);
    }
    this.add(mat, g.translate(o.x ?? 0, o.y ?? 0, z), o.t);
  }
  rod(mat, x, y, z, r, h, o = {}) {
    const g = new THREE.CylinderGeometry(o.top ?? r, r, h, o.n ?? 8), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.max(0.5, r * 6.3)) / TILE, (uv.getY(i) * h) / TILE);
    if (o.rz) g.rotateZ(o.rz);
    if (o.rx) g.rotateX(o.rx);
    this.add(mat, g.translate(x, y + h / 2, z), o.t);
  }
  /** Mái hai dốc, sống mái chạy theo x; w: bề sâu (z), len: chiều dài, y: chân mái, h: cao. */
  gable(mat, x, y, z, w, len, h, { over = 0.35, trim = 'beam', ends = 0.3, cap = null } = {}) {
    const a = Math.atan2(h, w / 2), L = Math.hypot(w / 2, h) + over, m = (L / 2 - over) * 1;
    for (const s of [1, -1]) this.at(x, y, z, s > 0 ? 0 : Math.PI, () => {
      const cz = w / 2 - Math.cos(a) * m, cy = Math.sin(a) * m;
      this.box(mat, 0, cy - 0.06 + 0.05, cz, len + ends * 2, 0.12, L, { rx: a });
      const ez = w / 2 + Math.cos(a) * over, ey = -Math.sin(a) * over;
      this.box(trim, 0, ey - 0.07, ez, len + ends * 2 + 0.04, 0.13, 0.1, { grain: 1, t: 0.8 });
      for (const e of [-1, 1]) this.box(trim, e * (len / 2 + ends), cy - 0.05, cz, 0.12, 0.2, L + 0.06, { rx: a, grain: 1 });
    });
    this.box(cap ?? mat, x, y + h + 0.02, z, len + ends * 2 + 0.06, 0.16, 0.26, { t: 0.72 });
  }
  /** Lửa, khói gắn vào vật (engine/air.js). */
  air(kind, x, y, z, s = 1) { this.airs.push({ kind, p: new THREE.Vector3(x, y, z).applyMatrix4(this.M), s }); }
  build() {
    const air = airMeshes(this.airs), meshes = [...this.parts].filter(([name]) => name !== 'fire').map(([name, list]) => {
      const g = mergeGeometries(list.map((q) => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color', 'pin'].includes(k)) q.deleteAttribute(k); return q; }));
      return { g, m: material(name), flat: CUTOUT.has(name) };
    });
    const box = new THREE.Box3();
    for (const { g } of meshes) { g.computeBoundingBox(); box.union(g.boundingBox); }
    const make = () => { const grp = new THREE.Group(); for (const { g, m, flat } of meshes) { const q = new THREE.Mesh(g, m); q.castShadow = !flat; q.receiveShadow = true; grp.add(q); }
      for (const { q, speed, M } of this.spins) {
        const hub = new THREE.Group(), rot = q.make();
        M.decompose(hub.position, hub.quaternion, hub.scale);
        rot.children[0].onBeforeRender = () => { rot.rotation.z = shared.uTime.value * speed; };
        grp.add(hub.add(rot));
      }
      air?.(grp);
      return grp;
    };
    for (const { n } of this.lights) if (n.fire) { n.e *= 1.5; n.r += 2; }      // ngoài đồng tối hơn trong phố
    for (const { q, M } of this.spins) box.union(q.box.clone().applyMatrix4(M));
    return { make, sprite: false, face: !!this.face, span: this.span, bridge: this.bridge, float: this.float, drape: this.drape, decks: this.decks.length ? this.decks : null, lights: this.lights, cols: this.cols, box };
  }

  // ------------------------------------------------------------ chi tiết nhà
  /** Cửa sổ khung nổi, đáy kính ở y. o: glass, frame, w, h, ped: mũ tam giác, box: bồn hoa, shut: cánh chớp (màu). */
  window(x, y, z, o = {}) {
    const { glass = 'blue', frame = 'pale', w = 0.62, h = 0.9, ped = false, box = false, shut = null } = o, f = 0.12, wood = frame === 'beam', g = wood ? { grain: 1 } : {};
    this.card(glass, x, y, z + 0.015, w, h);
    for (const s of [-1, 1]) this.box(frame, x + s * (w / 2 + f / 2), y - 0.02, z + 0.05, f, h + 0.04, 0.12, g);
    this.box(frame, x, y + h, z + 0.07, w + f * 2 + 0.08, 0.13, 0.17, g);
    this.box(frame, x, y - 0.12, z + 0.09, w + f * 2 + 0.14, 0.12, 0.24, { ...g, t: 0.92 });
    if (ped) { const q = w / 2 + f + 0.1; this.slab(frame, [[-q, 0], [q, 0], [0, 0.24]], z, 0.14, { x, y: y + h + 0.13 }); }
    if (box) { this.box('plank', x, y - 0.2, z + 0.24, w + 0.2, 0.2, 0.22, { grain: 1, t: 0.8 }); this.card('flowers', x, y - 0.06, z + 0.3, w + 0.3, 0.34, { rx: -0.25 }); this.card('flowers', x + 0.05, y - 0.02, z + 0.2, w + 0.2, 0.36); }
    if (shut) for (const s of [-1, 1]) this.at(x + s * (w / 2 + f + 0.01), y, z + 0.06, -s * 0.35, () => {
      const c = s * 0.19;
      this.box('plaster', c, 0, 0, 0.36, h, 0.05, { t: shut });
      for (const q of [0.08, h - 0.16]) this.box('plaster', c, q, 0.03, 0.36, 0.08, 0.04, { t: shut, grain: 1 });
      for (let i = 0; i < 5; i++) this.box('plaster', c, 0.22 + (i * (h - 0.44)) / 5, 0.03, 0.26, 0.035, 0.02, { t: shut });
    });
  }
  /** Cửa vòm có viền đá xếp hình quạt, hoặc cửa vuông khi arch = 0. */
  door(x, z, o = {}) {
    const { mat = 'door', frame = 'pale', w = 1, h = 1.55, arch = 0.42, step = 0.14 } = o, s = new THREE.Shape(), R = w / 2;
    s.moveTo(-R, 0); s.lineTo(R, 0); s.lineTo(R, h);
    if (arch) s.absellipse(0, h, R, arch, 0, Math.PI, false);
    s.lineTo(-R, h); s.closePath();
    this.slab(mat, s, z, 0.03, { x, y: step, fit: [-R, 0, w, h + arch] });
    this.box('rock', x, 0, z + 0.26, w + 0.6, step, 0.62, { t: 1.05 });
    const b = 0.24, n = Math.max(3, Math.round(h / 0.3));
    for (const q of [-1, 1]) for (let i = 0; i < n; i++) this.box(frame, x + q * (R + b / 2 - 0.01 + (i % 2) * 0.03), step + (i * h) / n, z + 0.07, b + (i % 2) * 0.06, h / n - 0.02, 0.16, { t: 0.88 + (i % 3) * 0.08 });
    if (arch) for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI, rx = R + b / 2, ry = arch + b / 2; this.box(frame, x + Math.cos(a) * rx, step + h + Math.sin(a) * ry - 0.12, z + 0.07 + (i === 4 ? 0.03 : 0), b, 0.24, 0.16, { rz: Math.atan2(Math.sin(a) / ry, Math.cos(a) / rx), t: 0.88 + (i % 3) * 0.08 }); } else this.box(frame, x, step + h, z + 0.08, w + b * 2 + 0.1, 0.22, 0.2);
  }
  /** Phào đá chạy ngang mặt nhà và hai hông. */
  cornice(mat, y, w, d, h = 0.18, out = 0.14, t = 1) { this.box(mat, 0, y, 0, w + out * 2, h, d + out * 2, { t }); this.box(mat, 0, y - 0.07, 0, w + out, 0.08, d + out, { t: t * 0.85 }); }
  /** Đá góc xen kẽ dài ngắn ở hai mép mặt trước. */
  quoins(mat, w, d, y0, y1) { let i = 0; for (let y = y0; y < y1 - 0.12; y += 0.26, i++) for (const s of [-1, 1]) { const q = i % 2 ? 0.3 : 0.42; this.box(mat, s * (w / 2 - q / 2 + 0.05), y, d / 2 - (i % 2 ? 0.42 : 0.3) / 2 + 0.05, q, 0.24, i % 2 ? 0.42 : 0.3, { t: 0.9 + (i % 3) * 0.07 }); } }
  lantern(x, y, z, light = true) {
    this.box(IRON, x, y + 0.42, z + 0.12, 0.05, 0.05, 0.3);
    this.box(IRON, x, y + 0.36, z + 0.24, 0.24, 0.05, 0.24); this.rod(IRON, x, y + 0.4, z + 0.24, 0.15, 0.12, { top: 0.03, n: 4 });
    this.box('lamp', x, y + 0.06, z + 0.24, 0.15, 0.3, 0.15);
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(IRON, x + a * 0.085, y + 0.04, z + 0.24 + b * 0.085, 0.025, 0.34, 0.025);
    this.box(IRON, x, y, z + 0.24, 0.2, 0.05, 0.2);
    if (light) this.lights.push({ n: { col: [1, 0.76, 0.45, 1], e: 1.4, r: 5, att: 1 }, p: new THREE.Vector3(x, y + 0.2, z + 0.5).applyMatrix4(this.M) });
  }
  barrel(x, z, s = 1) { this.rod('plank', x, 0, z, 0.27 * s, 0.38 * s, { top: 0.33 * s, n: 10 }); this.rod('plank', x, 0.38 * s, z, 0.33 * s, 0.38 * s, { top: 0.27 * s, n: 10 }); for (const y of [0.1, 0.36, 0.6]) this.rod(IRON, x, y * s, z, 0.335 * s - Math.abs(y - 0.36) * 0.14, 0.05 * s, { n: 10 }); }
  chimney(x, y, z, h) { this.air('bếp', x, y + h + 0.4, z); this.box('rock', x, y, z, 0.6, h, 0.55, { t: 0.95 }); this.box('rock', x, y + h, z, 0.76, 0.14, 0.7, { t: 0.8 }); for (const s of [-1, 1]) this.rod('tile', x + s * 0.15, y + h + 0.14, z, 0.1, 0.26, { n: 6, t: 0.8 }); }
  /** Cửa sổ mái: hộp nhỏ có mái hai dốc quay ra trước. */
  dormer(x, y, z, wall, roof, d = 1) {
    this.box(wall, x, y, z - d / 2, 0.92, 0.95, d);
    this.window(x, y + 0.12, z, { w: 0.5, h: 0.68 });
    this.slab(wall, [[-0.46, 0], [0.46, 0], [0, 0.42]], z - d, d, { x, y: y + 0.95 });
    this.at(x, y + 0.95, z - d / 2, Math.PI / 2, () => this.gable(roof, 0, 0, 0, 0.92, d, 0.42, { over: 0.14, ends: 0.12 }));
  }
}

// ------------------------------------------------------------------ nhà phố đá (ảnh mẫu 1, bên trái)
function stoneHouse(k) {
  const w = 4.3, d = 4, H = 4.2;
  k.box('stone', 0, 0, 0, w, H, d); k.solid(0, 0, 0, w, 7, d);
  k.box('rock', 0, 0, 0, w + 0.16, 0.4, d + 0.16, { t: 0.85 });
  k.quoins('pale', w, d, 0.4, H);
  k.cornice('pale', 2.25, w, d, 0.13, 0.08, 0.9); k.cornice('pale', H - 0.08, w, d, 0.2, 0.16);
  k.door(0.95, d / 2, { w: 1, h: 1.35 });
  k.window(-0.95, 1.06, d / 2, { w: 0.8, h: 0.85, ped: true });
  k.window(-0.95, 2.72, d / 2, { box: true, ped: true }); k.window(0.85, 2.72, d / 2, { ped: true });
  // mái dốc đứng kiểu mansard với hai cửa sổ mái, tường hồi đá nhô cao hai bên
  const a = 1.18, L = 2 / Math.sin(a), run = 2 / Math.tan(a);
  for (const s of [1, -1]) k.at(0, H, 0, s > 0 ? 0 : Math.PI, () => k.box('tilegrey', 0, 0.94, d / 2 - run / 2, w, 0.12, L, { rx: a }));
  k.box('stone', 0, H, 0, w - 0.1, 1.9, d - 2 * run - 0.05);
  k.gable('tilegrey', 0, H + 1.96, 0, d - run * 2 + 0.1, w, 0.55, { over: 0.12, ends: -0.02 });
  for (const s of [-1, 1]) k.at(s * (w / 2 + 0.02), H, 0, Math.PI / 2, () => {
    const q = d / 2 + 0.12, t = q - run;
    k.slab('pale', [[-q, 0], [q, 0], [q, 0.5], [t + 0.05, 2.2], [0.35, 2.95], [-0.35, 2.95], [-t - 0.05, 2.2], [-q, 0.5]], -0.15, 0.3, { t: 0.98 });
  });
  for (const x of [-0.95, 0.85]) k.dormer(x, H + 0.32, d / 2 - 0.1, 'stone', 'tilegrey', 0.9);
  k.chimney(1.3, H + 2.2, -0.5, 1.2);
}
// ------------------------------------------------------------------ nhà phố gạch ba tầng, mái hiên sọc (ảnh mẫu 1, giữa)
function brickHouse(k) {
  const w = 4.8, d = 4, H = 6.3, f = d / 2;
  k.box('brick', 0, 0, 0, w, H, d); k.solid(0, 0, 0, w, 8.5, d);
  k.box('slate', 0, 0, 0, w + 0.14, 0.45, d + 0.14);
  for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) { k.box('rock', x, 0.45, f + 0.05, 0.36, H - 0.45, 0.18, { t: 0.62 }); for (const y of [2.2, 4.25, H - 0.32]) k.box('rock', x, y, f + 0.1, 0.5, 0.2, 0.3, { t: 0.78 }); }
  for (const y of [2.4, 4.45]) k.cornice('rock', y, w, d, 0.15, 0.12, 0.72);
  k.cornice('rock', H - 0.1, w, d, 0.24, 0.24, 0.7);
  k.door(-1.2, f, { arch: 0, h: 1.75, frame: 'rock' });
  k.window(1.15, 0.89, f, { w: 0.9, h: 1, ped: true, glass: 'warm' });
  for (const y of [2.95, 4.98]) for (const x of [-1.2, 1.15]) k.window(x, y, f, { w: 0.68, h: 0.92, ped: true, box: y > 4 ? x < 0 : false, glass: x > 0 && y < 4 ? 'warm' : 'blue' });
  // mái hiên vải sọc trên cửa
  k.box('awning', -1.2, 2.18, f + 0.45, 1.9, 0.04, 1, { rx: 0.42 });
  const ag = new THREE.PlaneGeometry(1.9, 1); for (let i = 0; i < 4; i++) ag.attributes.uv.setX(i, ag.attributes.uv.getX(i) * 1);
  ag.rotateX(-Math.PI / 2 + 0.42); k.add('awning', ag.translate(-1.2, 2.235, f + 0.46));
  k.card('fringe', -1.2, 1.76, f + 0.92, 1.9, 0.3);
  k.gable('tilegrey', 0, H + 0.14, 0, d + 0.3, w, 2.2, { over: 0.2, ends: 0.1 });
  for (const s of [-1, 1]) k.at(s * (w / 2 - 0.02), H + 0.1, 0, Math.PI / 2, () => k.slab('brick', [[-d / 2, 0], [d / 2, 0], [0, 2.05]], -0.05, 0.1));
  // cửa sổ mái tròn
  k.box('rock', 0, H + 0.4, 0.95, 1.2, 0.95, 1.4, { t: 0.8 }); k.card('clock', 0, H + 0.5, 1.67, 0.72, 0.72);
  k.at(0, H + 1.35, 0.95, Math.PI / 2, () => k.gable('tilegrey', 0, 0, 0, 1.2, 1.4, 0.45, { over: 0.12, ends: 0.1 })); k.slab('rock', [[-0.6, 0], [0.6, 0], [0, 0.45]], 1.6, 0.05, { y: H + 1.35, t: 0.8 });
  k.chimney(-1.6, H + 1.1, -0.6, 1.6);
  // cờ dài treo cạnh nhà
  k.box(IRON, w / 2 - 0.2, 5.6, f + 0.35, 0.05, 0.05, 0.7); k.card('banner', w / 2 - 0.2, 2.75, f + 0.5, 0.62, 2.85);
}
// ------------------------------------------------------------------ quán trọ lớn mặt tiền đá sẫm, ban công, rèm đỏ (ảnh mẫu 1, bên phải)
function innHouse(k) {
  const w = 7, d = 4.6, H = 7.3, f = d / 2;
  k.box('slate', 0, 0, 0, w, 2.7, d); k.box('stone', 0, 2.7, -0.1, w - 0.2, H - 2.7, d - 0.2, { t: 1.08 }); k.solid(0, 0, 0, w, 9, d);
  k.box('slate', 0, 0, 0, w + 0.2, 0.35, d + 0.2, { t: 0.8 });
  for (const x of [-3.25, -1.05, 1.05, 3.25]) { k.box('slate', x, 0.35, f + 0.1, 0.42, 2.05, 0.3, { t: 1.25 }); k.box('slate', x, 0.35, f + 0.14, 0.54, 0.25, 0.38, { t: 1.4 }); k.box('slate', x, 2.28, f + 0.14, 0.56, 0.18, 0.4, { t: 1.45 }); }
  k.door(0, f, { frame: 'rock', w: 1.05, h: 1.55 });
  for (const s of [-1, 1]) { k.box('slate', s * 2.15, 0.35, f + 0.05, 1.5, 0.4, 0.16, { t: 1.2 }); k.card('shop', s * 2.15, 0.75, f + 0.03, 1.4, 1.36); for (const q of [-1, 1]) k.box('beam', s * 2.15 + q * 0.73, 0.75, f + 0.06, 0.09, 1.36, 0.12, { grain: 1, t: 0.8 }); k.lantern(s * 0.95, 1.55, f + 0.2); }
  // biển vàng và gờ ban công
  k.box('slate', 0, 2.46, 0.12, w + 0.5, 0.26, d + 0.5, { t: 1.3 }); k.box('slate', 0, 2.72, 0.12, w + 0.7, 0.1, d + 0.7, { t: 1.5 });
  k.box(GOLD, 0, 2.22, f + 0.42, 1.76, 0.86, 0.06, { t: 0.7 }); k.card('sign', 0, 2.26, f + 0.46, 1.68, 0.78);
  // tầng hai: hai cửa sổ rộng, giữa là ô đồng hồ vòm
  const g = f - 0.2;
  for (const s of [-1, 1]) {
    k.window(s * 2.05, 3.35, g, { w: 1.05, h: 1.15, ped: true, glass: s > 0 ? 'blue' : 'warm' });
    // lan can con tiện
    k.box('pale', s * 2.15, 2.82, f + 0.28, 2.3, 0.1, 0.24); k.box('pale', s * 2.15, 3.32, f + 0.28, 2.3, 0.1, 0.26);
    for (let i = 0; i < 9; i++) k.rod('pale', s * 2.15 - 0.96 + i * 0.24, 2.92, f + 0.28, 0.07, 0.4, { top: 0.04, n: 6 });
    for (const q of [-1.15, 1.15]) k.box('pale', s * 2.15 + q, 2.82, f + 0.28, 0.24, 0.72, 0.3);
    k.box('pale', s * 3.55, 2.82, f - 0.12, 0.22, 0.6, 0.6);
  }
  k.box('rock', 0, 2.82, g + 0.1, 1.5, 1.35, 0.34, { t: 1.05 });
  const arch = new THREE.Shape(); arch.absellipse(0, 0, 0.88, 0.62, 0, Math.PI, false); arch.closePath();
  k.slab('pale', arch, g, 0.36, { y: 4.17 }); k.card('clock', 0, 3.02, g + 0.29, 1.12, 1.12);
  // tầng ba: cửa sổ có bồn hoa và rèm đỏ
  k.box('pale', 0, 4.85, -0.1, w + 0.05, 0.16, d + 0.05);
  for (const x of [-2.15, 0, 2.15]) { k.window(x, 5.35, g, { w: 0.8, h: 1.15, box: true, glass: x ? 'blue' : 'warm' }); k.card('swag', x, 6.42, g + 0.26, 1.95, 0.6); }
  for (const x of [-3.25, -1.08, 1.08, 3.25]) { k.box('pale', x, 5, g + 0.06, 0.34, H - 5, 0.2, { t: 1.04 }); k.box('pale', x, H - 0.3, g + 0.09, 0.46, 0.16, 0.28); }
  for (const s of [-1, 1]) k.box('pale', s * 3.3, 2.82, g + 0.02, 0.36, 2.03, 0.2);
  k.cornice('pale', H - 0.06, w - 0.1, d - 0.1, 0.26, 0.3);
  // mái thấp lợp ngói lùi sau diềm
  k.gable('tilegrey', 0, H + 0.2, 0, d, w - 0.2, 1.25, { over: 0.1, ends: 0.05 });
  for (const s of [-1, 1]) { k.at(s * (w / 2 - 0.15), H + 0.18, 0, Math.PI / 2, () => k.slab('stone', [[-f, 0], [f, 0], [0, 1.2]], -0.05, 0.1)); k.chimney(s * 2.3, H + 0.6, -0.9, 1.3); }
  // biển treo huy hiệu
  k.box(IRON, 2.85, 2.2, f + 0.5, 0.05, 0.05, 0.8); k.card('crest', 2.85, 1.45, f + 0.8, 0.62, 0.74); k.card('crest', 2.85, 1.45, f + 0.78, 0.62, 0.74, { ry: Math.PI });
}

/** Mặt hồi khung gỗ: vữa trắng, cột, xà, thanh chéo. w: rộng, y: chân tường gỗ, h: cao phần chữ nhật, top: cao phần tam giác. */
function timberFront(k, z, w, y, h, top) {
  const b = (x, yy, ww, hh, o = {}) => k.box('beam', x, yy, z + 0.05, ww, hh, 0.12, { grain: 1, ...o });
  k.slab('plaster', [[-w / 2, y + h], [w / 2, y + h], [0, y + h + top]], z - 0.12, 0.14);
  b(0, y - 0.09, w + 0.1, 0.18); b(0, y + h - 0.09, w + 0.1, 0.18);
  const n = Math.max(2, Math.round(w / 1.1));
  for (let i = 0; i <= n; i++) b(-w / 2 + 0.09 + (i * (w - 0.18)) / n, y, 0.16, h);
  const mid = top * 0.44;
  b(0, y + h + mid, w * (1 - mid / top) - 0.1, 0.14);
  for (const s of [-1, 1]) { b(s * w * 0.15, y + h, 0.14, top * 0.66); b(s * w * 0.32, y + h, 0.13, top * 0.32); }
  b(0, y + h + mid, 0.14, top - mid - 0.1);
}
const hood = (k, x, y, z, w, len, h) => k.at(x, y, z, Math.PI / 2, () => k.gable('tile', 0, 0, 0, w, len, h, { over: 0.4, ends: 0.28 }));

// ------------------------------------------------------------------ quán rượu khung gỗ (ảnh mẫu 2)
function tavern(k) {
  const w = 4.8, d = 5, f = d / 2, TEAL = '#4a8f98';
  // khối chính quay hồi ra trước
  k.box('plaster', 0, 0, 0, w, 3.5, d); k.solid(0, 0, 0, w, 6, d);
  k.box('rock', 0, 0, 0, w + 0.14, 0.4, d + 0.14);
  k.quoins('quoin', w, d, 0.4, 2.45);
  timberFront(k, f, w, 2.45, 1.05, 2.6);
  k.slab('plaster', [[-w / 2, 3.5], [w / 2, 3.5], [0, 6.1]], -f, 0.12);
  hood(k, 0, 3.5, 0, w, d, 2.6);
  k.door(-1.3, f, { mat: 'doorwood', frame: 'quoin', w: 1, h: 1.3 });
  k.window(0.95, 0.81, f, { glass: 'warm', frame: 'beam', w: 1.15, h: 1.05, shut: TEAL, box: true });
  for (const x of [-1.45, 0, 1.45]) k.window(x, 2.68, f + 0.03, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.6, shut: TEAL });
  k.window(0, 3.82, f + 0.03, { glass: 'warm', frame: 'beam', w: 0.58, h: 0.66 });
  k.box('quoin', 0, 5.95, f + 0.32, 0.24, 0.24, 0.2);
  // cánh phải: sống mái ngang
  k.at(w / 2 + 1.5, 0, -0.7, 0, () => {
    k.box('plaster', 0, 0, 0, 3.1, 2.7, 3.4); k.solid(0, 0, 0, 3.1, 4.6, 3.4); k.box('rock', 0, 0, 0, 3.2, 0.4, 3.5);
    k.gable('tile', 0, 2.7, 0, 3.4, 3.1, 2, { over: 0.35, ends: 0.2 });
    k.at(1.5, 2.7, 0, Math.PI / 2, () => k.slab('plaster', [[-1.7, 0], [1.7, 0], [0, 1.95]], -0.05, 0.1));
    k.box('beam', 0, 2.5, 1.72, 3.2, 0.2, 0.12, { grain: 1 }); for (const x of [-0.6, 1.45]) k.box('beam', x, 0.4, 1.72, 0.18, 2.1, 0.12, { grain: 1 });
    k.door(-0.05, 1.7, { mat: 'doorwood', frame: 'beam', arch: 0, w: 0.9, h: 1.72 });
    k.chimney(0.9, 3.4, -0.6, 1.9);
    k.barrel(1.15, 2.1); k.barrel(1.75, 1.95, 0.85);
  });
  k.box(IRON, w / 2 + 0.35, 2.55, f + 0.1, 0.9, 0.06, 0.06); k.card('crest', w / 2 + 0.5, 1.75, f + 0.12, 0.66, 0.78); k.card('crest', w / 2 + 0.5, 1.75, f + 0.1, 0.66, 0.78, { ry: Math.PI });
  // khối sau bên trái, thấp hơn, dây leo ở góc
  k.at(-w / 2 - 1.2, 0, -0.9, 0, () => {
    k.box('plaster', 0, 0, 0, 2.6, 3.1, 3); k.solid(0, 0, 0, 2.6, 5, 3); k.box('rock', 0, 0, 0, 2.7, 0.4, 3.1); k.quoins('quoin', 2.6, 3, 0.4, 2.1);
    timberFront(k, 1.5, 2.6, 2.1, 1, 1.7); k.slab('plaster', [[-1.3, 3.1], [1.3, 3.1], [0, 4.8]], -1.5, 0.12);
    hood(k, 0, 3.1, 0, 2.6, 3, 1.7);
    k.window(0, 2.35, 1.53, { glass: 'blue', frame: 'beam', w: 0.5, h: 0.6, shut: TEAL }); k.window(-0.2, 1.11, 1.5, { glass: 'warm', frame: 'beam', w: 0.6, h: 0.75 });
  });
  k.card('ivy', -w / 2 + 0.02, 0.3, f + 0.14, 0.95, 3.1); k.at(-w / 2 - 0.06, 0.3, f - 0.6, -Math.PI / 2, () => k.card('ivy', 0, 0, 0, 1.2, 3.3));
}
// ------------------------------------------------------------------ nhà khung gỗ nhỏ quay hồi ra phố
function gabledHouse(k) {
  const w = 3.8, d = 4.2, f = d / 2, RED = '#9a4a38';
  k.box('rock', 0, 0, 0, w, 2.2, d, { t: 1.1 }); k.box('plaster', 0, 2.2, 0.06, w + 0.24, 1.7, d + 0.24); k.solid(0, 0, 0, w, 6, d);
  // tầng trên nhô ra trên các đầu xà
  for (let i = 0; i < 6; i++) k.box('beam', -w / 2 + 0.2 + (i * (w - 0.4)) / 5, 2.02, f + 0.08, 0.16, 0.18, 0.3, { grain: 1 });
  timberFront(k, f + 0.18, w + 0.24, 2.3, 1.6, 2.5);
  k.slab('plaster', [[-w / 2 - 0.12, 3.9], [w / 2 + 0.12, 3.9], [0, 6.4]], -f, 0.12);
  hood(k, 0, 3.9, 0.06, w + 0.24, d + 0.24, 2.5);
  k.door(0.85, f, { mat: 'doorwood', frame: 'quoin', w: 0.95, h: 1.25, arch: 0.38 });
  k.window(-0.85, 0.92, f, { glass: 'warm', frame: 'beam', w: 0.85, h: 0.85, shut: RED });
  for (const x of [-0.98, 0.98]) k.window(x, 2.78, f + 0.21, { glass: 'warm', frame: 'beam', w: 0.6, h: 0.75, shut: RED, box: x < 0 });
  k.window(0, 4.2, f + 0.21, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.6 });
  k.chimney(-1.05, 4.6, -0.9, 1.7);
  k.lantern(1.72, 1.35, f + 0.02);
}

// ------------------------------------------------------------------ tường rào gỗ cao
function palisade(len, tall = 3) {
  return (k) => {
    const n = Math.round(len / 0.32), s = len / n;
    k.span = len;
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + i * s, q = Math.sin(i * 12.9898) * 0.5 + 0.5, h = tall - 0.35 + q * 0.3, t = 0.86 + ((i * 7) % 5) * 0.06, r = 0.165;
      k.rod('log', x, -0.4, Math.sin(i * 4.1) * 0.02, r, h + 0.4, { t, top: r * 0.95 }); k.rod('log', x, h, Math.sin(i * 4.1) * 0.02, r * 0.95, 0.36, { t: t * 1.18, top: 0.015 });
    }
    for (const y of [0.7, tall - 0.95]) for (const z of [-0.2, 0.2]) { k.rod('beam', 0, y - len / 2, z, 0.075, len, { rz: Math.PI / 2 }); }
    for (let i = 1; i < n; i += 2) for (const y of [0.7, tall - 0.95]) k.box('#8d7a55', -len / 2 + i * s, y - 0.09, 0.2, 0.07, 0.18, 0.17);
    k.solid(0, 0, 0, len, tall, 0.34);
  };
}
/** Tường ván dày giữa hai cột vuông, chóp nhọn. */
function plankWall(k) {
  const len = 4, H = 2.7;
  k.span = len;
  for (const x of [-len / 2, 0, len / 2]) { k.box('beam', x, -0.4, 0, 0.3, H + 0.65, 0.3, { grain: 1 }); k.box('beam', x, H + 0.25, 0, 0.4, 0.1, 0.4, { t: 1.2 }); k.rod('beam', x, H + 0.35, 0, 0.24, 0.24, { top: 0.01, n: 4 }); }
  for (let i = 0; i < 16; i++) { const x = -len / 2 + 0.125 + i * 0.25; k.box('plank', x, 0.05, 0, 0.235, H - 0.12 + ((i * 5) % 3) * 0.05, 0.09, { grain: 1, t: 0.85 + ((i * 7) % 4) * 0.07 }); }
  for (const y of [0.35, 1.35, 2.2]) for (const z of [-0.09, 0.09]) k.box('beam', 0, y, z, len, 0.17, 0.08, { grain: 1, t: 1.1 });
  k.solid(0, 0, 0, len, 3, 0.3);
}
/** Cổng gỗ mở sẵn trong tường cọc: hai trụ lớn, xà mái ngói, hai cánh mở. */
function gate(k) {
  const len = 4, W = 2.7;
  k.span = len;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) { k.rod('log', s * (len / 2 - i * 0.32), -0.4, 0, 0.165, 3.1, { t: 0.95 }); k.rod('log', s * (len / 2 - i * 0.32), 2.7, 0, 0.16, 0.36, { t: 1.1, top: 0.015 }); }
    k.box('beam', s * (W / 2 + 0.05), -0.4, 0, 0.36, 4.3, 0.4, { grain: 1 }); k.box('rock', s * (W / 2 + 0.05), 0, 0, 0.52, 0.45, 0.56);
    k.solid(s * (len / 2 - 0.3), 0, 0, 0.75, 3.6, 0.4);
    k.box('beam', s * (W / 2 - 0.35), 3.05, 0, 0.14, 1, 0.14, { rz: s * 0.8, grain: 1 });
    k.at(s * (W / 2 - 0.12), 0, -0.1, s * 1.35, () => { for (let i = 0; i < 5; i++) k.box('plank', -s * (0.13 + i * 0.25), 0.1, 0, 0.24, 2.6 + (i % 2) * 0.05, 0.09, { grain: 1, t: 0.9 + (i % 3) * 0.07 }); for (const y of [0.45, 2.1]) k.box(IRON, -s * 0.6, y, 0.06, 1.15, 0.1, 0.04); k.solid(-s * 0.62, 0, 0, 1.25, 2.7, 0.14); });
    k.lantern(s * (W / 2 + 0.05), 2.05, 0.2);
  }
  k.box('beam', 0, 3.5, 0, W + 1.2, 0.3, 0.42, { grain: 1 });
  k.gable('tile', 0, 3.85, 0, 1.3, W + 0.9, 0.6, { over: 0.2, ends: 0.15 });
  k.card('crest', 0, 2.72, 0.24, 0.62, 0.74);
}

// ------------------------------------------------------------------ cầu ngắn: sống cầu chạy theo x, mặt cầu ngang mép bờ
function woodBridge(len) {
  return (k) => {
    const W = 2.1, top = (x) => 0.1 + 0.32 * (1 - (2 * x / len) ** 2), n = Math.round(len / 0.26), s = len / n;
    k.bridge = true;
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * s, a = Math.atan2(top(x + 0.1) - top(x - 0.1), 0.2); k.box('plank', x, top(x) - 0.09, Math.sin(i * 5.3) * 0.03, s - 0.025, 0.09, W + ((i * 7) % 3) * 0.05, { rz: a, grain: 1, t: 0.88 + ((i * 5) % 4) * 0.07 }); }
    const m = 8, q = len / m;
    for (let i = 0; i < m; i++) {
      const x = -len / 2 + (i + 0.5) * q, a = Math.atan2(top(x + q / 2) - top(x - q / 2), q);
      k.solid(x, top(x) - 0.2, 0, q * 1.03, 0.2, W, { rz: a });
      for (const z of [-1, 1]) {
        k.box('beam', x, top(x) - 0.32, z * (W / 2 - 0.2), q * 1.06, 0.24, 0.18, { rz: a, grain: 1, t: 0.8 });
        k.rod('log', x, top(x) + 0.82 - q * 0.53, z * (W / 2 + 0.02), 0.055, q * 1.06, { rz: Math.PI / 2 + a, n: 6 }); k.rod('log', x, top(x) + 0.44 - q * 0.53, z * (W / 2 + 0.02), 0.04, q * 1.06, { rz: Math.PI / 2 + a, n: 6, t: 0.9 });
        k.solid(x, top(x), z * (W / 2 + 0.04), q, 1, 0.12);
      }
    }
    const posts = Math.max(3, Math.round(len / 1.5));
    for (let i = 0; i <= posts; i++) for (const z of [-1, 1]) { const x = -len / 2 + 0.08 + (i * (len - 0.16)) / posts, deep = i && i < posts ? 2.2 : 0.5; k.rod('log', x, top(x) - deep, z * (W / 2 + 0.02), 0.095, deep + 0.98, { t: 0.95 }); k.rod('log', x, top(x) + 0.98, z * (W / 2 + 0.02), 0.11, 0.07, { t: 1.2 }); k.rod('#8d7a55', x, top(x) + 0.76, z * (W / 2 + 0.02), 0.105, 0.12); }
    for (let i = 1; i < posts; i++) { const x = -len / 2 + 0.08 + (i * (len - 0.16)) / posts; k.box('beam', x, top(x) - 0.52, 0, 0.16, 0.18, W + 0.3, { grain: 1, t: 0.8 }); }
  };
}
function stoneBridge(len) {
  return (k) => {
    const W = 2.3, up = 0.16 + len * 0.075, top = (x) => 0.04 + up * (0.5 + 0.5 * Math.cos((2 * Math.PI * x) / len)) ** 0.8, half = len / 2, R = half - 0.55, rise = up + 0.42, foot = -0.75;
    k.bridge = true;
    const s = new THREE.Shape(), m = 14;
    s.moveTo(-half, -1.4);
    for (let i = 0; i <= m; i++) s.lineTo(-half + (i * len) / m, top(-half + (i * len) / m));
    s.lineTo(half, -1.4); s.lineTo(R, -1.4); s.lineTo(R, foot);
    s.absellipse(0, foot, R, rise, 0, Math.PI, false);
    s.lineTo(-R, -1.4); s.closePath();
    k.slab('rock', s, -W / 2, W);
    // vành vòm đá hình nêm hai mặt
    const v = Math.round(len * 2.6);
    for (const z of [-1, 1]) for (let i = 0; i < v; i++) { const a = ((i + 0.5) / v) * Math.PI; k.box('pale', Math.cos(a) * (R + 0.12), foot + Math.sin(a) * (rise + 0.1) - 0.13, z * (W / 2 + 0.02), 0.3, 0.26, 0.12, { rz: Math.atan2(Math.sin(a) / rise, Math.cos(a) / R), t: 0.72 + (i % 3) * 0.08 }); }
    const q = len / m;
    for (let i = 0; i < m; i++) {
      const x = -half + (i + 0.5) * q, y0 = top(x - q / 2), y1 = top(x + q / 2), a = Math.atan2(y1 - y0, q), y = (y0 + y1) / 2;
      k.box('rock', x, y - 0.03, 0, q * 1.04, 0.07, W - 0.3, { rz: a, t: 0.86 + (i % 2) * 0.1 });
      k.solid(x, y - 0.2, 0, q * 1.04, 0.22, W, { rz: a });
      for (const z of [-1, 1]) { k.box('rock', x, y - 0.05, z * (W / 2 - 0.13), q * 1.03, 0.6, 0.28, { rz: a, t: 0.98 }); k.box('pale', x, y + 0.52, z * (W / 2 - 0.13), q * 1.05, 0.11, 0.38, { rz: a, t: 0.8 }); k.solid(x, y, z * (W / 2 - 0.13), q, 1, 0.28); }
    }
    for (const e of [-1, 1]) for (const z of [-1, 1]) { k.box('rock', e * (half - 0.12), -0.4, z * (W / 2 - 0.12), 0.44, 1.35, 0.44, { t: 1.08 }); k.box('pale', e * (half - 0.12), 0.95, z * (W / 2 - 0.12), 0.54, 0.12, 0.54, { t: 0.85 }); k.rod('pale', e * (half - 0.12), 1.07, z * (W / 2 - 0.12), 0.26, 0.2, { top: 0.03, n: 4, t: 0.8 }); }
  };
}
/** Ba căn liền vách như ảnh mẫu 1. */
const row = (k) => { k.at(-5.95, 0, 0.3, 0, () => stoneHouse(k)); k.at(-1.35, 0, 0.3, 0, () => brickHouse(k)); k.at(4.6, 0, 0, 0, () => innHouse(k)); };

const BUILD = {
  'nhà đá': stoneHouse, 'nhà gạch': brickHouse, 'quán trọ': innHouse, 'quán rượu': tavern, 'nhà hồi gỗ': gabledHouse, 'dãy phố': row,
  'tường cọc': palisade(4), 'tường cọc ngắn': palisade(1.92), 'tường ván': plankWall, 'cổng gỗ': gate,
  'cầu gỗ 4': woodBridge(4.5), 'cầu gỗ 7': woodBridge(7), 'cầu đá 4': stoneBridge(4.8), 'cầu đá 7': stoneBridge(7.4),
};
export const townFn = (name) => BUILD[name];
/** Mẫu cho prefabs.get(), hoặc null nếu không có tên này. */
export function buildTown(id) {
  const f = BUILD[id.slice(TOWN.length)];
  if (!f) return null;
  const k = new Kit();
  f(k);
  return k.build();
}
