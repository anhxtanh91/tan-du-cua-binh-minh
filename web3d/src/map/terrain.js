// Địa hình tự sửa trong chế độ xây dựng: lưới đỉnh cách nhau 0,5 m phủ lên mặt đất gốc.
// Chỉ lưu các đỉnh đã sửa. Ô nào có đỉnh đã sửa thì mặt đất gốc ở đó bị ẩn (shared.uDig) và ô được vẽ lại ở đây.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { customLambert } from '../bake.js';
import { colliderGeometry } from '../physics.js';
import { shared, tex } from '../materials.js';
import { Mesa } from './mesa.js';

export const CELL = 0.5;
const CHUNK = 16;                                   // ô mỗi cạnh của một mảng lưới
const RECT = { x: -200, z: -100, w: 280, h: 200 };  // vùng sửa được (m)
const NX = RECT.w / CELL, NZ = RECT.h / CELL;
export const WATER = 0.22;                          // mặt nước thấp hơn mặt đất gốc
/** Chất liệu mặt đất; 0 là cỏ. */
export const SOILS = ['Cỏ', 'Đường đất', 'Đá lát', 'Cát', 'Đá núi'];

export const key = (ix, iz) => (iz + 1000) * 4096 + ix + 2048;
export const unkey = (k) => [(k % 4096) - 2048, Math.floor(k / 4096) - 1000];
const isGround = ({ n }) => !/RockSpur/.test(n.path) && (!!n.faces || /ground_body/.test(n.path) || (n.box && n.box[1] <= 0.21 && Math.min(n.box[0], n.box[2]) >= 2.5));

function rep(path) {
  const t = tex(path, true).clone();
  t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.generateMipmaps = true;
  return t;
}
function groundMaterial() {
  const u = { tGrass: rep('hd2d/octo/grass_top.png'), tDirt: rep('hd2d/road_dirt.png'), tCob: rep('hd2d/cobble.png'), tSand: rep('hd2d/octo/gravel_path.png'), tRock: rep('hd2d/octo/cliff_roots.png') };
  const m = customLambert(Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), /* glsl */`
    vec2 ws = vWpos.xz;
    vec2 g2 = vec2(ws.x, -ws.y);
    vec3 nw = normalize(vNw);
    vec4 w = vSoil;
    float steep = smoothstep(0.24, 0.42, 1.0 - nw.y);
    // mép giữa hai chất liệu lởm chởm tự nhiên, lấm tấm như mép đường làng
    float j = (vnoise(ws * 1.9) - 0.5) * 0.5 + (vnoise(ws * 6.0) - 0.5) * 0.3 + (hsh(floor(ws * 40.0)) - 0.5) * 0.12;
    vec3 c = texture2D(tGrass, g2 * 0.25).rgb;
    float edge = 1.0;
    if (w.x + j > 0.5) { c = texture2D(tDirt, g2 / 2.6).rgb; edge = w.x + j; }
    if (w.y + j > 0.5) { c = texture2D(tCob, g2 * 0.4).rgb; edge = w.y + j; }
    if (w.z + j > 0.5) { c = texture2D(tSand, g2 / 2.6).rgb * vec3(1.15, 1.08, 0.9); edge = w.z + j; }
    vec3 an = abs(nw); vec2 side = an.x > an.z ? vec2(vWpos.z, vWpos.y) : vec2(vWpos.x, vWpos.y);
    if (max(w.w, steep) + j * 0.6 > 0.5) { c = texture2D(tRock, (an.y > 0.86 ? g2 : side) * 0.42).rgb; edge = max(w.w, steep) + j * 0.6; }
    c *= mix(0.72, 1.0, smoothstep(0.5, 0.62, edge));
    diffuseColor.rgb = mix(c, c * vec3(0.42, 0.55, 0.55), vWet) * forest_shadow(ws);`);
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 soil; attribute float wet; varying vec4 vSoil; varying vec3 vNw; varying float vWet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSoil = soil; vNw = normal; vWet = wet;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSoil; varying vec3 vNw; varying float vWet;');
  };
  return m;
}
function waterMaterial() {
  const m = customLambert({ deep: { value: new THREE.Color(0.018, 0.09, 0.12) }, shallow: { value: new THREE.Color(0.12, 0.38, 0.38) }, foam: { value: new THREE.Color(0.8, 0.92, 0.9) } }, /* glsl */`
    vec2 q = floor(vWpos.xz * 20.0) / 20.0;
    float flow = vnoise(vec2(q.x * 1.4 - uTime * 0.5, q.y * 3.2 + sin(q.x) * 0.4)) * 0.6 + vnoise(q * 4.5 + vec2(-uTime * 0.9, uTime * 0.25)) * 0.4;
    float shore = 1.0 - smoothstep(0.02, 0.30, vDeep + (vnoise(q * 5.0 + uTime * 0.4) - 0.5) * 0.12);
    vec3 c = mix(shallow, deep, smoothstep(0.1, 0.75, vDeep) * 0.8 + flow * 0.15);
    c = mix(c, foam, max(step(0.74, flow) * 0.5, shore * 0.55));
    diffuseColor = vec4(c, mix(0.9, 0.97, shore));`, { transparent: true });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deepness; varying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = deepness;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep;');
  };
  return m;
}

export class Terrain {
  /** group: nơi gắn lưới; colliders: va chạm gốc để dò mặt đất nguyên thuỷ; world: thế giới đã nướng; bed: lưới lòng suối trong làng. */
  constructor(group, colliders, world, bed) {
    this.group = group;
    this.mesa = new Mesa(group, world);   // đồi từng mảng, phủ lên trên lưới
    this.v = new Map();     // key -> {d: đắp (+) / đào (-), b: độ cao gốc, m: chất liệu, w: có nước}
    this.chunks = new Map();
    this.src = [colliders, world.d.bin];
    this.cache = new Map();
    this.ray = new THREE.Ray();
    this.down = new THREE.Vector3(0, -1, 0);
    this.data = null;
    this.bed = bed && new MeshBVH(bed);
  }
  get empty() { return this.v.size === 0 && this.mesa.empty; }

  get bvh() {
    if (!this._bvh) this._bvh = new MeshBVH(colliderGeometry(this.src[0].filter(isGround), this.src[1]));
    return this._bvh;
  }
  /** Mặt đất gốc (chưa sửa) dưới điểm (x, z), dò từ độ cao top xuống; ngang qua suối trong làng thì tính bằng mặt bờ. */
  land(x, z, top) {
    this.ray.origin.set(x, top, z);
    this.ray.direction.copy(this.down);
    return this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, 60)?.point.y ?? null;
  }
  /** Như land() nhưng xuống tới lòng suối. */
  raw(x, z, top) {
    const y = this.land(x, z, top);
    if (y === null || !this.bed) return y;
    this.ray.origin.y = y + 0.05;
    return this.bed.raycastFirst(this.ray, THREE.DoubleSide, 0, 0.7)?.point.y ?? y;
  }
  /** Độ cao gốc của đỉnh, nhìn từ một điểm sửa ở độ cao ref (để không nhảy giữa hai bậc đất). */
  baseAt(ix, iz, ref) {
    const k = key(ix, iz);
    let c = this.cache.get(k);
    if (!c) this.cache.set(k, c = {});
    const q = Math.round(ref * 2);
    if (c[q] === undefined) c[q] = this.raw(ix * CELL, iz * CELL, ref + 0.6) ?? ref;
    return c[q];
  }
  corner(ix, iz, ref) {
    const e = this.v.get(key(ix, iz));
    if (e) return e.b + e.d;
    const b = this.baseAt(ix, iz, ref);
    return Math.abs(b - ref) < 0.6 ? b : ref;
  }
  cellRef(ix, iz) {
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const e = this.v.get(key(ix + a, iz + b)); if (e) return e.b; }
    return null;
  }

  /** Mặt đất đã sửa tại (x, z): {y, b, wet, slope} hoặc null nếu ô này còn nguyên. */
  sample(x, z) {
    const hill = this.mesa.at(x, z);
    if (hill) return { y: hill.y, b: hill.b, slope: 0, wet: false, hill: true };
    if (!this.v.size) return null;
    const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), b = this.cellRef(ix, iz);
    if (b === null) return null;
    const u = fx - ix, w = fz - iz, h00 = this.corner(ix, iz, b), h10 = this.corner(ix + 1, iz, b), h01 = this.corner(ix, iz + 1, b), h11 = this.corner(ix + 1, iz + 1, b);
    // cùng cách chia tam giác với lưới vẽ: đường chéo 10-01
    const y = u + w < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * w : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - w);
    let wet = false;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (this.v.get(key(ix + i, iz + j))?.w) wet = true;
    const slope = Math.hypot((h10 + h11 - h00 - h01) / 2, (h01 + h11 - h00 - h10) / 2) / CELL;
    return { y, b, slope, wet: wet && y < b - WATER - 0.03 };
  }

  // ------------------------------------------------------------ sửa
  get(ix, iz) { return this.v.get(key(ix, iz)); }
  /** Đỉnh trong vòng tròn, kèm độ cao gốc; bỏ đỉnh nằm ở bậc đất khác. */
  *around(x, z, r, ref) {
    for (let iz = Math.ceil((z - r) / CELL); iz * CELL <= z + r; iz++) for (let ix = Math.ceil((x - r) / CELL); ix * CELL <= x + r; ix++) {
      const d = Math.hypot(ix * CELL - x, iz * CELL - z);
      if (d > r || ix * CELL < RECT.x + 1 || iz * CELL < RECT.z + 1 || ix * CELL > RECT.x + RECT.w - 1 || iz * CELL > RECT.z + RECT.h - 1) continue;
      const e = this.v.get(key(ix, iz)), y0 = e ? e.b : this.baseAt(ix, iz, ref);
      if (Math.abs(y0 - ref) > 0.6) continue;
      // lòng suối, sườn thoải: tính như đất bằng đã đào sẵn, để suối mới nối liền với suối cũ
      yield { ix, iz, d, e, b: e ? e.b : ref, d0: e ? e.d : y0 - ref };
    }
  }
  /** val: đỉnh mới hoặc null để trả về nguyên thuỷ. */
  set(ix, iz, val) {
    const k = key(ix, iz);
    if (val) this.v.set(k, val); else this.v.delete(k);
    for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1], [1, 1], [1, 0], [0, 1]]) (this.dirty ??= new Set()).add(`${Math.floor((ix + a) / CHUNK)},${Math.floor((iz + b) / CHUNK)}`);
  }
  /** Dựng lại các mảng lưới có đỉnh vừa đổi. */
  flush() {
    if (this.mesa.dirty) { this.mesa.flush(); this.version = (this.version ?? 0) + 1; }
    if (!this.dirty) return;
    this.version = (this.version ?? 0) + 1;
    for (const c of this.dirty) { const [cx, cz] = c.split(',').map(Number); this.build(cx, cz, c); }
    this.dirty = null;
    if (this.data) shared.uDig.value.needsUpdate = true;
  }

  mask() {
    if (this.data) return this.data;
    this.data = new Float32Array(NX * NZ * 2);
    const t = new THREE.DataTexture(this.data, NX, NZ, THREE.RGFormat, THREE.FloatType);
    t.needsUpdate = true;
    shared.uDig.value = t;
    shared.uDigRect.value.set(RECT.x, RECT.z, RECT.w, RECT.h);
    return this.data;
  }

  build(cx, cz, id) {
    const old = this.chunks.get(id);
    if (old) { for (const m of old) { this.group.remove(m); m.geometry.dispose(); } this.chunks.delete(id); }
    const mask = this.mask(), pos = [], nrm = [], soil = [], wet = [], idx = [], wp = [], wd = [], wi = [], vid = new Map();
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const ix = cx * CHUNK + i, iz = cz * CHUNK + j, b = this.cellRef(ix, iz);
      const mk = ((iz - RECT.z / CELL) * NX + (ix - RECT.x / CELL)) * 2;
      if (mk >= 0 && mk < mask.length) { mask[mk] = b === null ? 0 : 1; mask[mk + 1] = b ?? 0; }
      if (b === null) continue;
      const at = (a, c) => {
        const x = ix + a, z = iz + c, k = key(x, z);
        if (vid.has(k)) return vid.get(k);
        const e = this.v.get(k), y = this.corner(x, z, b), n = pos.length / 3;
        const gx = this.corner(x - 1, z, b) - this.corner(x + 1, z, b), gz = this.corner(x, z - 1, b) - this.corner(x, z + 1, b), l = Math.hypot(gx, 2 * CELL, gz);
        pos.push(x * CELL, y, z * CELL);
        nrm.push(gx / l, (2 * CELL) / l, gz / l);
        for (let s = 1; s < 5; s++) soil.push(e?.m === s ? 1 : 0);
        wet.push(e?.w && y < e.b - WATER + 0.08 ? 1 : 0);
        vid.set(k, n);
        return n;
      };
      const a = at(0, 0), c = at(1, 0), d = at(0, 1), f = at(1, 1);
      idx.push(a, d, c, c, d, f);
      // mặt nước: mọi ô có đỉnh nước thấp hơn mực nước; bờ đất cao hơn tự che mép
      const cs = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([p, q]) => { const e = this.v.get(key(ix + p, iz + q)); return { w: e?.w, dp: b - WATER - this.corner(ix + p, iz + q, b) }; });
      if (cs.some((q) => q.w && q.dp > 0)) {
        const n = wp.length / 3;
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([p, q], t) => { wp.push((ix + p) * CELL, b - WATER, (iz + q) * CELL); wd.push(Math.max(0, cs[t].dp)); });
        wi.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    }
    if (!idx.length) return;
    const list = [], mk = (p, n, i, mat, extra) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
      for (const [k, [v, s]] of Object.entries(extra)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
      g.setIndex(i);
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      this.group.add(m);
      list.push(m);
      return m;
    };
    mk(pos, nrm, idx, this.mat ??= groundMaterial(), { soil: [soil, 4], wet: [wet, 1] }).castShadow = true;
    if (wi.length) mk(wp, wp.map((_, i) => (i % 3 === 1 ? 1 : 0)), wi, this.wmat ??= waterMaterial(), { deepness: [wd, 1] });
    this.chunks.set(id, list);
  }

  // ------------------------------------------------------------ lưu
  toJSON() {
    const out = [];
    for (const [k, e] of this.v) { const [x, z] = unkey(k); out.push(x, z, Math.round(e.d * 100), Math.round(e.b * 100), e.m * 2 + (e.w ? 1 : 0)); }
    return out;
  }
  load(a = []) {
    for (const k of [...this.v.keys()]) this.set(...unkey(k), null);
    for (let i = 0; i + 4 < a.length; i += 5) this.set(a[i], a[i + 1], { d: a[i + 2] / 100, b: a[i + 3] / 100, m: a[i + 4] >> 1, w: !!(a[i + 4] & 1) });
    this.flush();
  }
}
