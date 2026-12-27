// Lớp hoa cỏ nhỏ phủ mặt đất ngoài làng: cỏ, hoa mọc theo từng vạt, nấm, dương xỉ, sỏi đá, gỗ mục, lau sậy bên bờ, bèo hoa súng trên hồ.
// Không ghi vào bản đồ: mỗi ô 24 m quanh Kael tự mọc theo chất đất, rừng hay đồng, gần nước hay gần đường; lần nào cũng mọc y như nhau.
// Cả ô vẽ bằng một InstancedMesh, hình lấy từ bảng 8 x 8 (assets/hd2d/flora.png): hàng 0 cỏ, 1 hoa, 2 rừng, 3 đá gỗ, 4 bờ nước, 5 cây dại, 6 cây trồng, 7 nằm bẹt.
import { relief } from './relief.js';
import * as THREE from 'three';
import { night } from '../city/batch.js';
import { shared, tex } from '../materials.js';
import { LAND, inCore } from './frontier.js';
import { CELL } from './terrain.js';
import { BEACH } from './sea.js';
import { G } from '../city/kit.js';
import { PLANS } from './towns.js';
import { wood } from './wild.js';
import { Crags } from './crags.js';

const TILE = 24, N = 28, STEP = TILE / N, SHOW = 74, KEEP = 92, MUST = 14, AHEAD = 20, SIZE = 1.3;      // AHEAD: máy quay nhìn về phía bắc nên thấy xa hơn ở phía đó
const hash = (a, b, c = 0) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s, k) => { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w), l = (p, q, t) => p + (q - p) * t; return l(l(hash(i, j, k), hash(i + 1, j, k), a), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };
const pick = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];

// mã hình = hàng * 8 + cột
const GRASS = [0, 0, 0, 2, 2, 1, 5, 6], DRY = [3, 7, 7, 5, 46, 45, 26], WOODS = [16, 16, 16, 19, 19, 4, 4, 1, 2, 20, 30], WOODS_RARE = [28, 18, 29, 25, 21, 22, 23, 17, 17];
const ROCKS = [24, 25, 26, 26], REEDS = [32, 33, 34, 35, 34, 35], BANK = [36, 37, 38, 4, 0], PADS = [56, 57, 63];
/** Mỗi vạt hoa một vài loài mọc chung. */
const FIELDS = [[8, 8, 10, 0], [9, 9, 8, 0], [12, 12, 43, 2], [11, 47, 11, 0], [13, 8, 13, 2], [15, 15, 10, 1], [44, 10, 44, 7], [14, 14, 10, 1], [40, 41, 40, 6], [42, 13, 42, 0]];
const FLAT = 56, GLOW = 23;
/** Chém vào thì lá văng kiểu nào (leafArt.js); đá, gỗ và thứ nằm bẹt thì chém không đứt. */
const CUT = (id) => (id >= FLAT || id === 63 || (id >= 24 && id <= 31) || id === 37 || id === 39 || id === 55 ? null : id < 8 || (id >= 32 && id < 36) || id === 48 || id === 54 ? 'grass' : [21, 22, 45, 51, 52, 53].includes(id) ? 'bush' : id === 46 ? 'thorns' : id >= 16 && id < 24 ? 'fern' : 'flower');

/** Giữ lại bao nhiêu phần: cỏ và hoa thưa (người chơi chê rậm), nấm, đá, lau sậy, hoa súng gần như đủ. */
const keep = (id) => (id < 8 ? 0.3 : id < 16 || (id >= 40 && id < 48) ? 0.38 : id >= FLAT && id !== 56 && id !== 57 && id !== 63 ? 0.5 : id >= 16 && id < 24 ? 0.55 : 0.8);

export class Flora {
  constructor(map, zone) {
    this.map = map;
    this.tiles = new Map();
    this.queue = [];
    this.group = new THREE.Group();
    this.group.name = 'flora';
    zone.add(this.group);
    this.eye = new THREE.Vector2();
    this.crags = new Crags(map, this.eye);
    tex('hd2d/flora.png');                                         // tải sẵn từ lúc dựng cảnh
    this.geo = new THREE.PlaneGeometry(SIZE, SIZE).translate(0, SIZE / 2 - 0.03, 0);
    this.flat = new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2);
  }
  /** Vật liệu chung: chọn ô hình theo từng cây, đung đưa theo gió, xa thì thu nhỏ dần rồi mất. */
  get mat() {
    if (this._mat) return this._mat;
    const m = this._mat = new THREE.MeshLambertMaterial({ map: tex('hd2d/flora.png'), alphaTest: 0.5, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: shared.uTime, uNight: night.uNight, uEye: { value: this.eye } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell; uniform float uTime; uniform vec2 uEye; varying float vGlow;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (vec2(mod(cell, 8.0), 7.0 - floor(cell / 8.0)) + uv) / 8.0;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 0.0, 1.0);')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 0.45, 1.0, 0.0)).xyz);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
          transformed *= 1.0 - smoothstep(${(SHOW - 14).toFixed(1)}, ${(SHOW - 1).toFixed(1)}, distance(root, uEye));
          float soft = cell < 24.0 || (cell > 31.0 && cell < 55.0 && cell != 37.0 && cell != 39.0) ? 1.0 : 0.0, ph = root.x * 0.37 + root.y * 0.23;
          transformed.x += soft * transformed.y * transformed.y * 0.05 * (0.82 * sin(uTime * 2.4 - ph) + 0.18 * sin(uTime * 5.7 - ph * 2.3));
          vGlow = cell == ${GLOW.toFixed(1)} ? 1.0 : 0.0;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * (0.1 + 1.5 * uNight);');
    };
    return m;
  }
  clear() { for (const k of [...this.tiles.keys()]) this.drop(k); this.at = null; this.queue = []; }
  /** Vật đặt trên bản đồ vừa đổi: nhớ lại chỗ nào có nhà cửa, đồ đạc để cây khỏi mọc xuyên qua. */
  shade() {
    const S = this.taken = new Set(), v = new THREE.Vector3(), b = new THREE.Box3();
    for (const t of this.map.host.towns?.list ?? []) for (const K of t.batch.kinds.values()) for (const it of K.items) if (!it.off && t.edge(it.x, it.z) > -2) {
      const { x, z } = t.group.position, r = Math.min(it.r ?? 1, 5) * 0.75;
      for (let u = -r; u <= r + 0.5; u += 0.8) for (let w = -r; w <= r + 0.5; w += 0.8) if (u * u + w * w < r * r + 1) S.add(this.spot(x - it.x + u, z + it.z + w));
    }
    for (const o of this.map.objects) {
      const { pre } = o;
      if (!pre.box || pre.fall || pre.bridge || pre.hill || pre.drape || o.town) continue;
      b.copy(pre.box);
      if (pre.sprite || pre.face) { b.min.x *= 0.3; b.max.x *= 0.3; b.min.z = -0.3; b.max.z = 0.4; }
      const m = o.obj.matrixWorld, px = 0.15 / (o.s || 1);
      for (let x = b.min.x - px; x <= b.max.x + 0.7; x += 0.7) for (let z = b.min.z - px; z <= b.max.z + 0.7; z += 0.7) { v.set(Math.min(x, b.max.x), 0, Math.min(z, b.max.z)).applyMatrix4(m); S.add(this.spot(v.x, v.z)); }
    }
  }
  /** (x, z) nằm ngoài thành phố t, hoặc trên cỏ quanh chân tường của nó. */
  outside(t, x, z) {
    const { A, B, edge, clear, bay } = PLANS[t.id], u = t.x - x, w = z - t.z;
    if (Math.abs(u) > A + clear || Math.abs(w) > B + clear) return true;
    const e = edge(u, w);
    if (e > clear) return true;
    const s = this.map.host.towns?.get(t.id);
    if (bay || e < 1 || !s?.ready) return false;
    if (s.aprons && Math.min(Math.abs(u), Math.abs(w)) < 5) return false;
    const { x0, x1, z0, z1 } = s.site.WORLD, i = Math.floor((u - x0) * 2), j = Math.floor((w - z0) * 2), n = (x1 - x0) * 2;
    if (i < 0 || j < 0 || i >= n || j >= (z1 - z0) * 2) return true;
    const k = s.plan.ground[j * n + i];
    return k === G.cỏ || k === G.rừng;
  }
  spot(x, z) { return Math.floor(z) * 16384 + Math.floor(x); }
  /** Đất trong khung vừa đổi (F2): các ô ở đó mọc lại. */
  redo(area) {
    if (!area) { this.clear(); return; }
    for (const [k, t] of [...this.tiles]) if (t.i * TILE < area.max.x + 2 && (t.i + 1) * TILE > area.min.x - 2 && t.j * TILE < area.max.y + 2 && (t.j + 1) * TILE > area.min.y - 2) this.drop(k);
    this.at = null;
  }

  stream(p, ms) {
    const X = p.x, Z = p.z - AHEAD, gap = (i, j) => Math.hypot(Math.max(i * TILE - X, 0, X - (i + 1) * TILE), Math.max(j * TILE - Z, 0, Z - (j + 1) * TILE));
    this.eye.set(X, Z);
    if (!this.at || Math.hypot(X - this.at.x, Z - this.at.z) > 6) {
      this.at = { x: X, z: Z };
      for (const [k, t] of this.tiles) if (gap(t.i, t.j) > KEEP) this.drop(k);
      const n = Math.ceil(SHOW / TILE) + 1, ci = Math.floor(X / TILE), cj = Math.floor(Z / TILE);
      this.queue = [];
      for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = gap(i, j); if (d < SHOW && !this.tiles.has(`${i},${j}`)) this.queue.push([d, i, j]); }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    for (const t = performance.now(); this.queue.length && (performance.now() - t < ms || this.queue[this.queue.length - 1][0] < MUST);) { const [, i, j] = this.queue.pop(); this.grow(i, j); }
  }

  /** Thứ mọc ở (x, z), r: các số ngẫu nhiên của chỗ đó. Trả về [mã hình, cỡ, độ cao] hoặc null. */
  what(x, z, r, towns) {
    if (inCore(x, z) || x < LAND.x0 + 2 || x > LAND.x1 - 2 || z < LAND.z0 + 2 || z > LAND.z1 - 2 || this.taken.has(this.spot(x, z))) return null;
    if (relief.on && relief.slope(x, z, 0.7) > 0.6) return null;      // không mọc trên vách
    for (const t of towns) if (!this.outside(t, x, z)) return null;
    const T = this.map.terrain, at = (u, w) => T.get(Math.round((x + u) / CELL), Math.round((z + w) / CELL)), e = at(0, 0), a = r(1), b = r(2);
    if (e?.q > BEACH) return null;
    const fresh = (u, w) => { const q = at(u, w); return !!q?.w && q.q === undefined; };
    if (e?.w) {
      const s = T.sample(x, z);
      if (!s?.wet || e.q !== undefined) return null;
      if (s.lev - s.y < 0.42) return a < 0.17 ? [pick(REEDS, b), 0.9, s.y] : a < 0.2 ? [37, 0.7, s.y] : null;
      // bèo, hoa súng trôi thành đám trên hồ lặng; giữa sông thì không
      const calm = [[4, 0], [-4, 0], [0, 4], [0, -4]].filter(([u, w]) => fresh(u, w)).length;
      return calm > 2 && noise(x, z, 9, 31) > 0.7 && a < 0.36 ? [pick(PADS, b), 1, s.lev + 0.02] : null;
    }
    const s = T.sample(x, z);
    if (s && (s.wet || s.slope > 0.7)) return null;
    const y = s?.y ?? 0, p = e?.p;
    let soil = 0, top = 0.35, road = 0;
    if (p) { p.forEach((v, i) => { if (i && v > top) { top = v; soil = i; } }); road = Math.max(p[1], p[2]); }
    if (fresh(1.4, 0) || fresh(-1.4, 0) || fresh(0, 1.4) || fresh(0, -1.4)) return road > 0.5 ? null : a < 0.2 ? [pick(REEDS, b), 0.85, y] : a < 0.36 ? [pick(BANK, b), 0.85, y] : a < 0.42 ? [59, 0.9, y] : null;
    switch (soil) {
      case 1: return top > 0.9 ? (a < 0.03 ? [59, 0.8, y] : a < 0.036 ? [26, 0.5, y] : a < 0.05 ? [2, 0.6, y] : null) : a < 0.3 ? [pick([0, 2, 2, 7, 8, 10, 26], b), 0.75, y] : null;
      case 2: return a < 0.02 ? [2, 0.5, y] : null;
      case 3: return a < 0.02 ? [61, 0.7, y] : a < 0.045 ? [pick([7, 7, 39, 26, 3, 24], b), 0.8, y] : a < 0.06 ? [59, 0.8, y] : null;
      case 4: case 5: return a < 0.1 ? [59, 1, y] : a < 0.17 ? [pick(ROCKS, b), 0.8, y] : a < 0.23 ? [pick(DRY, b), 0.8, y] : null;
      case 6: return a < 0.05 ? [pick([34, 35, 7, 3], b), 0.75, y] : a < 0.085 ? [pick([30, 46, 26, 31, 29], b), 0.85, y] : null;
      case 7: return a < 0.24 ? [58, 1, y] : a < 0.32 ? [pick([18, 17, 30, 16, 28, 29], b), 0.85, y] : null;
      case 8: return a < 0.04 ? [pick([24, 46, 26], b), 0.8, y] : null;
      case 9: return a < 0.1 ? [pick([27, 25, 26, 16, 17], b), 0.85, y] : a < 0.24 ? [pick([0, 2, 4, 60], b), 0.8, y] : null;
    }
    const verge = road > 0.02 || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, w]) => at(u, w)?.p[1] > 0.4), f = wood(x, z), n = noise(x, z, 13, 33);
    if (f > 0.4) return a < 0.17 ? [pick(n > 0.55 ? [16, 16, 19, 4] : WOODS, b), 0.9, y] : a < 0.19 ? [pick(WOODS_RARE, b), 1, y] : a < 0.28 ? [58, 1.1, y] : a < 0.38 ? [2, 0.9, y] : null;
    // đồng nội: mỗi vùng chừng 40 m một bộ hoa riêng, nở thành vạt
    const kinds = FIELDS[Math.floor(hash(Math.floor((x + 14 * noise(x, z, 17, 34)) / 38), Math.floor((z + 14 * noise(x, z, 19, 35)) / 38), 5) * FIELDS.length)], bloom = noise(x, z, 15, 36);
    if (bloom > 0.6 && a < Math.min(0.55, (bloom - 0.55) * 2.6)) return [pick(kinds, b), 0.85, y];
    if (verge) return a < 0.4 ? [pick([0, 2, 1, 0, 5, kinds[0], kinds[1], 26], b), 0.85, y] : a < 0.45 ? [59, 0.8, y] : null;
    const dry = noise(x, z, 60, 37) > 0.66;
    return a < 0.17 + 0.2 * n ? [pick(dry ? [...GRASS, 3, 7, 7, 3] : GRASS, b), 0.9, y] : a > 0.985 ? [pick([...ROCKS, 53, 51, 21, 46, 31, 27], b), 0.95, y] : a > 0.955 ? [60, 1.2, y] : a > 0.93 ? [pick([15, kinds[0], 40, 41], b), 0.8, y] : null;
  }
  grow(i, j) {
    if (!this.taken) this.shade();
    const { map } = this, up = [], low = [], towns = map.towns.filter((t) => { const { A, B, clear } = PLANS[t.id]; return Math.abs((i + 0.5) * TILE - t.x) < A + TILE + clear && Math.abs((j + 0.5) * TILE - t.z) < B + TILE + clear; });
    const tile = { i, j, ims: [] };
    this.tiles.set(`${i},${j}`, tile);
    // đồ bám trên vách, kèm bụi, đá ở chân và mép vách
    const T = map.terrain, free = (x, z) => {
      if (this.taken.has(this.spot(x, z)) || towns.some((t) => !this.outside(t, x, z)) || (relief.on && relief.slope(x, z, 0.5) > 0.9)) return false;
      const e = T.get(Math.round(x / CELL), Math.round(z / CELL)), s = T.sample(x, z);
      return !e?.w && !(e?.q > BEACH) && !s?.wet && !(e?.p && Math.max(e.p[1], e.p[2], e.p[8]) > 0.15);
    };
    const wall = this.crags.grow(i, j, TILE, (n, k) => hash(i * 65536 + n, j, k + 90), free);
    up.push(...wall.up);
    if (wall.mesh) { this.group.add(wall.mesh); tile.wall = wall.mesh; }
    if (!(inCore(i * TILE, (j + 0.5) * TILE) && inCore((i + 1) * TILE, (j + 0.5) * TILE))) for (let n = 0; n < N * N; n++) {
      const r = (k) => hash(i * 4096 + n, j, k + 40), x = i * TILE + ((n % N) + 0.5 + (r(3) - 0.5) * 0.95) * STEP, z = j * TILE + (Math.floor(n / N) + 0.5 + (r(4) - 0.5) * 0.95) * STEP, w = this.what(x, z, r, towns);
      if (w && r(8) < keep(w[0])) (w[0] >= FLAT ? low : up).push([w[0], x, w[2], z, w[1] * (0.8 + r(5) * 0.45), r(6), r(7)]);
    }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), at = new THREE.Vector3(), k3 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    for (const [list, src] of [[up, this.geo], [low, this.flat]]) {
      if (!list.length) continue;
      const g = new THREE.InstancedBufferGeometry();
      g.index = src.index; for (const [a, v] of Object.entries(src.attributes)) g.setAttribute(a, v);
      g.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from(list, (q) => q[0]), 1));
      const m = new THREE.InstancedMesh(g, this.mat, list.length), lie = src === this.flat;
      list.forEach(([, x, y, z, s, h, t], n) => {
        if (lie) Q.setFromAxisAngle(Y, h * 6.283); else Q.identity();
        m.setMatrixAt(n, M.compose(at.set(x, y + (lie ? 0.025 + 0.01 * t : 0), z), Q, k3.set(!lie && h < 0.5 ? -s : s, s, s)));
        m.setColorAt(n, c.setRGB(0.9 + 0.2 * t, 0.92 + 0.14 * h, 0.88 + 0.14 * t));
      });
      m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'flora';
      m.userData.cut = lie ? [] : list.map((q) => CUT(q[0]));
      m.computeBoundingSphere();
      this.group.add(m); tile.ims.push(m);
    }
    map.mow.plant(tile.ims);
  }
  drop(k) {
    const t = this.tiles.get(k);
    this.tiles.delete(k);
    if (t.ims.length) this.map.mow.uproot(new Set(t.ims));
    for (const m of t.wall ? [t.wall, ...t.ims] : t.ims) { this.group.remove(m); m.dispose(); m.geometry.dispose(); }
  }
}
