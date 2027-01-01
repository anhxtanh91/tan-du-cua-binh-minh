// Địa hình tự sửa trong chế độ xây dựng: lưới đỉnh cách nhau 0,5 m phủ lên mặt đất gốc.
// Chỉ lưu các đỉnh đã sửa. Ô nào có đỉnh đã sửa thì mặt đất gốc ở đó bị ẩn (shared.uDig) và ô được vẽ lại ở đây.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { ROAD_TEX, customLambert } from '../bake.js';
import { colliderGeometry } from '../physics.js';
import { shared, tex } from '../materials.js';
import { clearBanks } from './banks.js';
import { COAST, LAND, SHORE } from './frontier.js';
import { CUT, DigMask, KEEP } from './digmask.js';
import { Mesa } from './mesa.js';
import { brackish, joinSea, stillness } from './mouth.js';
import { key, unkey } from './gridkey.js';
import { Verts, openSea } from './offing.js';
import { BEACH, FAR, RIVER, SEA, brim, damp, seaBed, seaMaterial } from './sea.js';
import { REACH as SOUTHEND, SEACORNER, back, eachBay, eachWest, inlet, west } from './south.js';
import { Overview, chartWater } from './overview.js';
import { Peaks } from './peaks.js';

export const CELL = 0.5;
const CHUNK = 16;                                   // ô mỗi cạnh của một mảng lưới
const RECT = { x: -200, z: LAND.z0 - 2, w: LAND.x1 + 260, h: LAND.z1 - LAND.z0 + 4 };  // vùng có mặt đất gốc cần che (m); biển khơi phía tây không có mặt đất gốc
const BANK = COAST / CELL;                         // cột đỉnh ngoài cùng của đất liền, từ đó ra là biển khơi (offing.js)
export const EDGE = LAND.x0 / CELL;                         // cột đỉnh ngoài cùng, từ đó ra là biển của frontier.js
const SIZE = CHUNK * CELL;
/** Khung các mảng lưới có thể chạm tới. */
const GRID = [LAND.x0 / SIZE, SHORE[0] / SIZE, Math.ceil((LAND.x1 + 60) / SIZE), SHORE[1] / SIZE].map(Math.round);
/** Dựng lưới thật quanh điểm nhìn: trong SHOW mét thì dựng, ra khỏi SHOW + 72 thì cất đi. */
const SHOW = 208, MUST = 64;
const id2 = (cx, cz) => cz * 65536 + cx + 32768, un2 = (n) => { const cz = Math.floor(n / 65536); return [n - cz * 65536 - 32768, cz]; };
export const WATER = 0.22;                          // mặt nước mới thấp hơn mặt đất gốc, nếu không chỉnh
/** Chất liệu mặt đất; 0 là cỏ. */
export const SOILS = ['Cỏ', 'Đường đất', 'Đá lát', 'Cát', 'Đá núi', 'Sỏi', 'Bùn', 'Lá rụng', 'Tuyết', 'Cỏ rêu lẫn đá'];      // thêm thì nối vào cuối: số thứ tự nằm trong bản đồ đã lưu (nhiều nhất 10)
/** Ảnh lát của các chất liệu vẽ riêng cho cọ tô (tools/gen_ground.py). */
export const SOIL_TEX = [...['sand', 'pebbles', 'mud', 'leaves', 'snow'].map((n) => `hd2d/ground/${n}.png`), 'hd2d/ground_moss.png'];

const QUAD = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const BARE = SOILS.map(() => 0);               // chưa tô gì: phần còn thiếu của tổng độ phủ là đất gốc
const FEATHER = 1.4;                                // bề rộng dải chuyển ở mép nét tô (m), rộng hơn đường chéo ô lưới để mép cong mượt
/** Độ phủ của nét tô bán kính r tại chỗ cách tâm d: đúng 0,5 ở mép, đổi đều hai bên nên mép vẽ ra là đường tròn chứ không phải bậc ô. */
export const cover = (d, r) => Math.min(1, Math.max(0, 0.5 + (r - d) / FEATHER));
export const REACH = FEATHER / 2;
/** Lớp tô đọc từ số trong JSON; các đỉnh giống nhau dùng chung một mảng nên không được sửa tại chỗ. */
const mixes = new Map();
const mix = (n) => { let p = mixes.get(n); if (!p) mixes.set(n, p = n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE); return p; };
/** Tô chất liệu m với độ phủ c lên p; các chất liệu khác nhường chỗ. */
export function coat(p, m, c) {
  if (c <= p[m]) return p;
  const rest = p.reduce((a, v, i) => a + (i === m ? 0 : v), 0), k = rest > 1 - c ? (1 - c) / rest : 1;
  return p.map((v, i) => (i === m ? c : v * k));
}
export { key, unkey };
/** Bốn số của đỉnh e trong JSON, xem lay(). */
export const vertex = (e) => [Math.round(e.d * 100), Math.round(e.b * 100), (e.w ? Math.round(e.s * 100) : -1) + (e.q === undefined ? 0 : 1000 * (1 + Math.round(e.q * 20))), e.p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0)];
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
  const u = { tGrass: rep('hd2d/octo/grass_top.png'), tCob: rep('hd2d/cobble.png'), tRoad: rep(ROAD_TEX), tRock: rep('hd2d/octo/cliff_roots.png') };
  ['tSand', 'tPebble', 'tMud', 'tLeaf', 'tSnow', 'tMoss'].forEach((k, i) => { u[k] = rep(SOIL_TEX[i]); });
  const m = customLambert(Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), /* glsl */`
    vec2 ws = vWpos.xz;
    vec2 g2 = vec2(ws.x, -ws.y);
    vec3 nw = normalize(vNw);
    vec4 w = vSoil, w2 = vSoil2;
    float steep = max(smoothstep(0.24, 0.42, 1.0 - nw.y), smoothstep(0.7, 1.02, length(vBend.xy) * (1.0 - bend_away(ws))));
    // mép giữa hai chất liệu lởm chởm tự nhiên, lấm tấm như mép đường làng
    float j = (vnoise(ws * 1.7) - 0.5) * 0.16 + (vnoise(ws * 5.3) - 0.5) * 0.07 + (hsh(floor(ws * 56.0)) - 0.5) * 0.07;
    if (vOwn < 0.999 && vOwn + j < 0.5) discard;   // rìa lớp tô: để lộ đường, cỏ gốc
    vec3 c = texture2D(tGrass, g2 * 0.25).rgb;
    // cùng ảnh, cùng toạ độ với đường có sẵn (bake.js, road_path) nên nét tô chạm đường cũ là liền một mạch
    vec2 wq = floor(ws * 24.0) / 24.0;
    vec3 road = texture2D(tRoad, vec2(wq.x, -wq.y) / 2.6).rgb;
    // chất liệu phủ nhiều nhất thắng; top - next là khoảng cách tới mép
    float g = max(0.0, vOwn - dot(w + w2, vec4(1.0)) - vMoss), top = g, next = 0.0;
    vec4 k = w + vec4(j, -j, j * 0.5, -j * 0.5) * 2.0 * step(0.001, w);
    if (k.x > top) { c = road; next = top; top = k.x; } else next = max(next, k.x);
    if (k.y > top) { c = texture2D(tCob, g2 * 0.4).rgb; next = top; top = k.y; } else next = max(next, k.y);
    if (k.z > top) { c = texture2D(tSand, g2 * 0.25).rgb; next = top; top = k.z; } else next = max(next, k.z);
    if (k.w > top) { c = texture2D(tRock, g2 * 0.42).rgb; next = top; top = k.w; } else next = max(next, k.w);
    vec4 k2 = w2 + vec4(-j, j, j * 0.7, -j) * 2.0 * step(0.001, w2);
    if (k2.x > top) { c = texture2D(tPebble, g2 * 0.25).rgb; next = top; top = k2.x; } else next = max(next, k2.x);
    if (k2.y > top) { c = texture2D(tMud, g2 * 0.25).rgb; next = top; top = k2.y; } else next = max(next, k2.y);
    if (k2.z > top) { c = texture2D(tLeaf, g2 * 0.25).rgb; next = top; top = k2.z; } else next = max(next, k2.z);
    if (k2.w > top) { c = texture2D(tSnow, g2 * 0.25).rgb; next = top; top = k2.w; } else next = max(next, k2.w);
    float k3 = vMoss + j * 2.0 * step(0.001, vMoss);
    if (k3 > top) { c = texture2D(tMoss, g2 * 0.4).rgb * vec3(1.0, 1.12, 0.78); next = top; top = k3; } else next = max(next, k3);
    float edge = g >= top ? 1.0 : min(0.5 + (top - next) * 0.5, k.x >= top ? 1.0 : vOwn + j);
    vec3 an = abs(nw); vec2 side = dot(vBend.xy, vBend.xy) > 0.3 ? vec2(bend_along(vWpos.xz), vWpos.y + vBend.z) : vec2(an.x > an.z ? vWpos.z : vWpos.x, vWpos.y + vBend.z);
    if (steep + j > 0.5) { c = texture2D(tRock, (an.y > 0.86 ? g2 : side) * 0.42).rgb; edge = steep + j; }
    c *= mix(0.72, 1.0, smoothstep(0.5, 0.62, edge));
    diffuseColor.rgb = mix(c, c * vec3(0.12, 0.26, 0.28), vWet) * forest_shadow(ws);`);
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 soil; attribute vec4 soil2; attribute float moss; varying float vMoss; attribute float wet; attribute float own; varying float vOwn; varying vec4 vSoil; varying vec4 vSoil2; varying vec3 vNw; varying float vWet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSoil = soil; vSoil2 = soil2; vMoss = moss; vNw = normal; vWet = wet;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSoil; varying vec4 vSoil2; varying float vMoss; varying vec3 vNw; varying float vWet; varying float vOwn;');
  };
  return m;
}
function waterMaterial() {
  const m = customLambert({ uChart: shared.uChart }, /* glsl */`
    diffuseColor = river_water(floor(vWpos.xz * 20.0) / 20.0, vDeep, 1.0 - abs(normalize(cross(dFdx(vWpos), dFdy(vWpos))).y));
    gSoi = 0.8 * (1.0 - 0.8 * smoothstep(0.25, 0.55, diffuseColor.r)); gSoiRough = 0.8;      // bọt trắng thì không soi
    ${chartWater('1.0', '0.0')}`, { transparent: true });
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float deepness; varying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = deepness;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('void main() {', `${RIVER}\nvoid main() {`);
  };
  return m;
}

export class Terrain {
  /** group: nơi gắn lưới; colliders: va chạm gốc để dò mặt đất nguyên thuỷ; world: thế giới đã nướng; bed: lưới lòng suối trong làng. */
  constructor(group, colliders, world, bed) {
    this.group = group;
    this.mesa = new Mesa(group, world);   // đồi từng mảng, phủ lên trên lưới
    this.peaks = new Peaks(group);        // núi đá
    this.salt = new Map(); this.calm = new Map();  // nước lợ ở cửa sông và chỗ lặng sóng, xem mouth.js
    this.bare = BARE;
    this.open = openSea(BARE);
    this.v = this.verts();  // key -> {d: đắp (+) / đào (-), b: độ cao gốc, p: độ phủ từng chất liệu, w: có nước, s: mặt nước thấp hơn b bao nhiêu, q: (biển) cách bờ bao xa, xem sea.js}
    this.native = new Map(); this.rim = [];
    this.wets = new Set();        // các đỉnh sông: mouth.js dò nước lợ từ đây
    this.wait = new Set();        // mảng lưới có đất đã sửa mà chưa dựng, vì ở xa
    this.deep = new Set();        // trong số đó, mảng chìm trọn dưới biển
    this.haze = new Map();        // mảng còn nợ tấm ảnh nhìn xa
    this.watch = [];              // offing.js: báo mảng (cx, cz) vừa dựng hay vừa cất
    this.focus = { x: 0, z: 0 };
    this.chunks = new Map();
    this.src = [colliders, world.d.bin];
    this.cache = new Map();
    this.ray = new THREE.Ray();
    this.down = new THREE.Vector3(0, -1, 0);
    /** (x, z) có nằm dưới chân một thành phố không: vịnh có sẵn chừa chỗ ấy ra. */
    this.built = null;
    /** Cảng Aethelport còn ở chỗ mặc định: bờ tây trước bến là mép đá, không phải bãi cát. */
    this.docked = true;
    this.world = world;
    this.bedGeo = bed;
  }
  /** Đỉnh (ix, iz), kể cả biển khơi. */
  at(ix, iz) { return this.v.get(key(ix, iz)); }
  /** Mảng lưới chứa đỉnh này do offing.js trải nước sẵn. */
  offshore(ix, iz) { return ((ix >> 4) + 1) * CHUNK <= BANK || this.loose(ix, iz) && ix > BANK + CHUNK; }
  /** Mảng (cx, cz) chỉ toàn biển khơi, không có đỉnh nào ghi riêng. */
  vast(cx, cz) { for (let j = 0; j <= 16; j += 4) for (let i = 0; i <= 16; i += 4) if (this.v.own(key(cx * 16 + i, cz * 16 + j))) return false; return true; }
  /** Ở đây không có mặt đất gốc. */
  loose(ix, iz) { return this.v.far(key(ix, iz)); }
  verts() { return new Verts().span(EDGE, BANK, this.open).beyond(west, SHORE[0] / SIZE, SHORE[1] / SIZE).below(SOUTHEND / CELL, SHORE[1] / CELL); }
  /**
   * Bờ có sẵn: các vịnh, biển nam và bãi biển dọc cột BANK. rim: cột ấy ở từng hàng lưới (từ SHORE[0]) cách bờ bao xa vì người chơi đã tô biển
   * lấn vào đất liền, 0 là đất; ghi vào bản đồ để lần sau dựng lại y hệt.
   */
  coastline(rim) {
    const m = this.bay(), sand = (c) => BARE.map((_, i) => (i === 3 ? c : 0)), full = sand(1), z0 = SHORE[0] / CELL, n = (SHORE[1] - SHORE[0]) / CELL, wob = (z) => 0.95 + 0.28 * Math.sin(z * 0.071) + 0.14 * Math.sin(z * 0.19 + 1);
    this.sweep(m);
    const edge = Float32Array.from({ length: n + 1 }, (_, j) => Math.max(0, rim[j] ?? m.get(key(BANK, z0 + j))?.q ?? ((z0 + j) * CELL > LAND.z1 ? FAR : Math.min(FAR, inlet((z0 + j) * CELL) * 0.93))));
    for (let j = 0; j <= n; j++) {
      const z = (z0 + j) * CELL, k = wob(z);
      let near = 1e9;
      for (let a = -2 * FAR; a <= 2 * FAR; a++) near = Math.min(near, (edge[j + a] ?? FAR) + Math.abs(a) * CELL);
      for (let i = 1; near + 0 < FAR && i * CELL * k < FAR; i++) {
        let q = FAR;
        for (let a = -2 * FAR; a <= 2 * FAR; a++) q = Math.min(q, (edge[j + a] ?? FAR) + Math.hypot(i * CELL * k, a * CELL));
        if (q < FAR) m.set(key(BANK - i, z0 + j), { d: -seaBed(q), b: 0, w: q > BEACH + 0.01, s: SEA, q, p: full });
      }
      const f = inlet(z), wide = 1.2 + (1.4 + 1.6 * k) * THREE.MathUtils.smoothstep(back(z), 390, 420);
      if (edge[j] && !f) continue;
      for (let i = 0; ; i++) {
        const u = (f - i * CELL) * 0.93, o = key(BANK + i, z0 + j), q = Math.min(FAR, u), c = u > 0 ? 1 : cover(-u, wide);
        if (c <= 0.02) break;
        if (!m.has(o)) m.set(o, u > 0 ? { d: -seaBed(q), b: 0, w: q > BEACH + 0.01, s: SEA, q, p: full } : { d: 0, b: 0, w: false, s: WATER, p: sand(c) });
      }
    }
    this.sweep(m);
    return m;
  }
  /** Bỏ bờ có sẵn nằm dưới chân thành phố. */
  sweep(m) { if (this.built) for (const k of [...m.keys()]) { const [x, z] = unkey(k); if (this.built(x * CELL, z * CELL)) m.delete(k); } }
  /** Bản đồ lưu trước khi có biển khơi: đọc rim từ các đỉnh nằm trên cột BANK. a: danh sách đỉnh của JSON. */
  static rimOf(a = []) {
    const rim = [];
    for (let i = 0; i + 5 < a.length; i += 6) {
      if (a[i] !== BANK) continue;
      const n = Math.floor((a[i + 4] + 1) / 1000), s = a[i + 4] - n * 1000;
      rim[a[i + 1] - SHORE[0] / CELL] = n ? (n - 1) / 20 : s >= 0 ? BEACH * 2 : 0;
    }
    return rim;
  }
  /** Vịnh có sẵn và biển phía nam: các đỉnh biển như thể đã tô bằng cọ "Biển". Không ghi vào bản đồ, chỉ ghi chỗ người chơi sửa. */
  bay() {
    const m = this.verts(), P = BARE.map((_, i) => (i === 3 ? 1 : 0));
    eachBay(CELL, COAST, -1.9, (ix, iz, k) => {
      if (k <= 0) { const c = cover(-k, 1.2); if (c > 0.02) m.set(key(ix, iz), { d: 0, b: 0, w: false, s: WATER, p: BARE.map((_, i) => (i === 3 ? c : 0)) }); return; }
      const q = Math.min(FAR, k);
      m.set(key(ix, iz), { d: -seaBed(q), b: 0, w: q > BEACH + 0.01, s: SEA, q, p: P });
    });
    // biển tây: ở đó đỉnh không ghi là biển khơi, nên đất liền cũng phải ghi ra
    eachWest(CELL, [SEACORNER, SHORE[0], LAND.x1 + 60, SHORE[1]], this.docked !== false, (ix, iz, k) => {
      if (k > 0) { m.set(key(ix, iz), { d: -seaBed(k), b: 0, w: k > BEACH + 0.01, s: SEA, q: k, p: P }); return; }
      const c = cover(-k, 3); m.set(key(ix, iz), { d: 0, b: 0, w: false, s: WATER, p: c > 0.02 ? BARE.map((_, i) => (i === 3 ? c : 0)) : BARE });
    });
    return m;
  }
  get empty() { return this.v.size === 0 && this.mesa.empty && this.peaks.empty; }

  get bvh() {
    if (!this._bvh) this._bvh = new MeshBVH(colliderGeometry(this.src[0].filter((c) => !c.off && isGround(c)), this.src[1]));
    return this._bvh;
  }
  /** Đồi có sẵn vừa bị dời, xoá hoặc trả lại: dò lại mặt đất gốc. */
  reland() { this._bvh = null; this.cache.clear(); }
  /** (x, z) có nằm trong vùng đất nướng sẵn (làng, rừng Chương 1) không. */
  baked(x, z) {
    if (!this._old) {
      const g = colliderGeometry(this.src[0].filter((c) => isGround(c) && !c.n.path.startsWith('Frontier')), this.src[1]);
      g.computeBoundingBox(); this._old = g.boundingBox.expandByScalar(2);
      if (this.bedGeo) { this.bedGeo.computeBoundingBox(); this._old.union(this.bedGeo.boundingBox); }
      if (this.streams.water) this._old.union(this.streams.water.geometry.boundingBox ?? (this.streams.water.geometry.computeBoundingBox(), this.streams.water.geometry.boundingBox));
    }
    const { min, max } = this._old;
    return x > min.x && x < max.x && z > min.z && z < max.z;
  }
  /** Mặt đất gốc (chưa sửa) dưới điểm (x, z), dò từ độ cao top xuống; ngang qua suối trong làng thì tính bằng mặt bờ. */
  land(x, z, top) {
    // đồng bằng ngoài vùng nướng sẵn phẳng lì: khỏi dò
    if (top >= 0 && top < 60 && x > COAST && x < LAND.x1 && z > LAND.z0 && z < LAND.z1 && !this.baked(x, z)) return 0;
    this.ray.origin.set(x, top, z);
    this.ray.direction.copy(this.down);
    return this.bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, 60)?.point.y ?? null;
  }
  /** Suối có sẵn. bed: lòng và bậc bờ khoét dưới mặt va chạm; water: mặt nước; flat: mặt nước ép phẳng để đo khoảng cách ngang. */
  get streams() {
    if (this._streams) return this._streams;
    const { nodes, meshes, materials } = this.world.d, bed = this.bedGeo ? [this.bedGeo] : [], water = [], q = new THREE.Vector3();
    for (const n of nodes) {
      if (n.t !== 'mesh' || n.hidden) continue;
      if (/\/ravine_ledges$/.test(n.path)) bed.push(...this.world.worldGeos(n));
      else if ([n.mo, ...(n.so || []), ...meshes[n.mesh].surfs.map((s) => s.mat)].some((i) => materials[i]?.shader === 'stream_water.gdshader')) water.push(...this.world.worldGeos(n));
    }
    const join = (list, level) => {
      const out = [];
      for (const g of list) {
        const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
        for (let k = 0; k < n; k += 3) {
          const t = [0, 1, 2].map((i) => q.fromBufferAttribute(p, ix ? ix.getX(k + i) : k + i).toArray());
          if (level && Math.max(t[0][1], t[1][1], t[2][1]) - Math.min(t[0][1], t[1][1], t[2][1]) > 0.1) continue;   // bỏ thác đổ
          if (level && t[0][0] > -32 && t[0][2] > 75.9) continue;   // đuôi suối làng nằm dưới lớp cỏ, không nhìn thấy
          out.push(...t[0], ...t[1], ...t[2]);
        }
      }
      if (!out.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      return geo;
    };
    const w = join(water, true), b = join(bed), f = w?.clone();
    if (f) { const p = f.attributes.position; f.setAttribute('ly', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => p.getY(i)), 1)); for (let i = 0; i < p.count; i++) p.setY(i, 0); }
    return this._streams = { water: w && new MeshBVH(w), bed: b && new MeshBVH(b), flat: f && new MeshBVH(f), flatGeo: f };
  }
  drop(bvh, x, z, top, far) {
    if (!bvh) return null;
    this.ray.origin.set(x, top, z);
    this.ray.direction.copy(this.down);
    return bvh.raycastFirst(this.ray, THREE.DoubleSide, 0, far)?.point.y ?? null;
  }
  /** Như land() nhưng xuống tới lòng suối: {y, w: mặt nước cũ hoặc null, sunk: thấp hơn mặt va chạm}. */
  raw(x, z, top) {
    const y = this.land(x, z, top);
    if (y === null) return { y, w: null, sunk: false };
    if (y === 0 && !this.baked(x, z)) return { y, w: null, sunk: false };
    const S = this.streams, w = this.drop(S.water, x, z, y + 0.1, 4.2), b = this.drop(S.bed, x, z, y + 0.05, 4.2) ?? (w === null ? null : w - 0.55);
    if (b === null || b > y - 0.03) return { y, w: null, sunk: false };
    return { y: b, w: w !== null && w > b + 0.02 ? w : null, sunk: true };
  }
  /** Mặt nước gần (x, z) nhất trong tầm r: {d, y}. extra: các đỉnh nước vẽ thêm [x, z, y]. */
  nearWater(x, z, r, extra = []) {
    const S = this.streams, q = this._q ??= new THREE.Vector3(), o = this._o ??= {};
    let best = null;
    if (S.flat && S.flat.closestPointToPoint(q.set(x, 0, z), o, 0, r)) {
      const ix = S.flatGeo.index, k = o.faceIndex * 3;
      best = { d: o.distance, y: S.flatGeo.attributes.ly.getX(ix ? ix.getX(k) : k) };
    }
    for (const [a, c, y] of extra) { const d = Math.max(0, Math.hypot(a - x, c - z) - CELL); if (d <= r && (!best || d < best.d)) best = { d, y }; }
    return best;
  }
  /** Độ cao gốc của đỉnh, nhìn từ một điểm sửa ở độ cao ref (để không nhảy giữa hai bậc đất). */
  baseAt(ix, iz, ref) { return this.origin(ix, iz, ref).y; }
  origin(ix, iz, ref) {
    const k = key(ix, iz);
    let c = this.cache.get(k);
    if (!c) this.cache.set(k, c = {});
    const q = Math.round(ref * 2);
    if (c[q] === undefined) { c[q] = this.raw(ix * CELL, iz * CELL, ref + 0.6); c[q].y ??= ref; }
    return c[q];
  }
  corner(ix, iz, ref) {
    const e = this.v.get(key(ix, iz));
    if (e) return e.b + e.d;
    const o = this.origin(ix, iz, ref);
    return o.sunk || Math.abs(o.y - ref) < 0.6 ? o.y : ref;
  }
  /** Mặt nước tại đỉnh, hoặc null nếu đỉnh khô. */
  surf(ix, iz, ref) {
    const e = this.v.get(key(ix, iz));
    return e ? (e.w ? e.b - e.s : null) : this.origin(ix, iz, ref).w;
  }
  /** Nước tại đỉnh: [độ mặn, khoảng cách tới bờ để tính nhịp sóng, độ lặng sóng]; đỉnh bờ khô thì theo nước kề bên. */
  brine(ix, iz) {
    const k = key(ix, iz), e = this.v.get(k), s = this.salt.get(k);
    if (e?.q !== undefined) return [1, e.q, this.calm.get(k) ?? 0];
    if (s) return s;
    let m = [0, 0, 0];
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const n = key(ix + i, iz + j), q = this.v.get(n)?.q, o = this.salt.get(n) ?? (q !== undefined && !e?.w ? [1, q, this.calm.get(n) ?? 0] : null);
      if (o && o[0] > m[0]) m = o;
    }
    if (ix === EDGE && e && e.d < -0.02 && m[0]) return [1, brim(this, ix, iz, CELL), m[2]];
    return m;
  }
  /** Mặt nước kéo sang đỉnh khô kề bên: trung bình các đỉnh nước quanh nó, để các ô khớp nhau. */
  level(ix, iz, ref, none = ref - WATER) {
    let y = 0, n = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const l = this.surf(ix + i, iz + j, ref); if (l !== null) { y += l; n++; } }
    return n ? y / n : none;
  }
  /** Ô còn đúng hình đất gốc: chỉ tô chất liệu, không đào đắp. */
  plain(ix, iz, ref) {
    if (ix < BANK) return false;               // ngoài khơi không có đất gốc: đảo vẽ trọn ô
    for (const [a, b] of QUAD) {
      const e = this.v.get(key(ix + a, iz + b));
      if (!e) continue;
      if (e.q !== undefined) return false;
      const o = this.origin(ix + a, iz + b, e.b);
      if (Math.abs(e.b + e.d - o.y) > 0.02 || (e.w ? o.w === null || Math.abs(e.b - e.s - o.w) > 0.02 : o.w !== null)) return false;
    }
    return true;
  }
  /** Đỉnh khô còn nguyên độ cao ở rìa chỗ đào thì nhích lên bao nhiêu: giáp ô chỉ tô chất liệu thì bằng lớp tô bên cạnh, giáp đất gốc thì vừa quá mặt cỏ gốc; nếu không mép hở thành vạch sẫm. */
  hem(ix, iz, ref) {
    if (this.v.get(key(ix, iz))?.w || Math.abs(this.corner(ix, iz, ref) - ref) > 0.02) return 0;
    let up = 0;
    for (const [a, b] of QUAD) { const r = this.cellRef(ix - a, iz - b); if (r === null) up = 0.025; else if (this.plain(ix - a, iz - b, r)) return 0.05; }
    return up;
  }
  cellRef(ix, iz) {
    if (ix * CELL < LAND.x0) return null;      // từ đó ra là biển của frontier.js
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const e = this.v.get(key(ix + a, iz + b)); if (e) return e.b; }
    return null;
  }

  /** Mặt đất đã sửa tại (x, z): {y, b, wet, slope} hoặc null nếu ô này còn nguyên. */
  sample(x, z) {
    if (x < LAND.x0) return this.coast?.(x, z) ?? null;
    const rock = this.peaks.at(x, z), hill = this.mesa.at(x, z);
    if (rock && !(hill && hill.y > rock.y)) return { ...rock, wet: false, hill: true };
    if (hill) return { y: hill.y, b: hill.b, slope: 0, wet: false, hill: true };
    if (!this.v.size) return null;
    const fx = x / CELL, fz = z / CELL, ix = Math.floor(fx), iz = Math.floor(fz), b = this.cellRef(ix, iz);
    if (b === null) return null;
    const u = fx - ix, w = fz - iz, h00 = this.corner(ix, iz, b), h10 = this.corner(ix + 1, iz, b), h01 = this.corner(ix, iz + 1, b), h11 = this.corner(ix + 1, iz + 1, b);
    // cùng cách chia tam giác với lưới vẽ: đường chéo 10-01
    const y = u + w < 1 ? h00 + (h10 - h00) * u + (h01 - h00) * w : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - w);
    let lev = 0, n = 0;
    for (const [i, j] of QUAD) { const l = this.surf(ix + i, iz + j, b); if (l !== null) { lev += l; n++; } }
    lev = n ? lev / n : null;
    const slope = Math.hypot((h10 + h11 - h00 - h01) / 2, (h01 + h11 - h00 - h10) / 2) / CELL;
    return { y, b, slope, wet: lev !== null && y < lev - 0.03, lev };
  }

  // ------------------------------------------------------------ sửa
  get(ix, iz) { return this.v.get(key(ix, iz)); }
  /** Đỉnh trong vòng tròn, kèm độ cao gốc; bỏ đỉnh nằm ở bậc đất khác. */
  *around(x, z, r, ref) {
    for (let iz = Math.ceil((z - r) / CELL); iz * CELL <= z + r; iz++) for (let ix = Math.ceil((x - r) / CELL); ix * CELL <= x + r; ix++) {
      const d = Math.hypot(ix * CELL - x, iz * CELL - z);
      if (d > r || ix < EDGE + 2 || iz * CELL < RECT.z + 1 || ix * CELL > RECT.x + RECT.w - 1 || iz * CELL > RECT.z + RECT.h - 1) continue;
      const e = this.v.get(key(ix, iz)), o = e ? null : this.origin(ix, iz, ref), y0 = e ? e.b : o.y;
      if (Math.abs(y0 - ref) > 0.6 && !o?.sunk) continue;
      // lòng suối, sườn thoải: tính như đất bằng đã đào sẵn, để suối mới nối liền với suối cũ
      yield { ix, iz, d, e, b: e ? e.b : ref, d0: e ? e.d : y0 - ref, w0: e ? e.w : o.w !== null, s0: e ? e.s : o.w !== null ? ref - o.w : WATER };
    }
  }
  /** val: đỉnh mới hoặc null để trả về nguyên thuỷ. */
  set(ix, iz, val) {
    if (ix * CELL < LAND.x0) return;
    const k = key(ix, iz);
    if (val?.q !== undefined) this.hasSea = true;
    val ??= this.native.get(k) ?? null;
    if (val && val !== this.open) this.v.set(k, val); else this.v.delete(k);
    if (val && val.w && val.q === undefined) this.wets.add(k); else this.wets.delete(k);
    // độ nghiêng và mực nước của một đỉnh tính theo cả đỉnh kề bên, nên ô cách hai cột cũng đổi theo; sót thì mép mảng lưới còn vệt vách cũ
    const D = this.dirty ??= new Set(), x0 = (ix - 2) >> 4, x1 = (ix + 1) >> 4, z0 = (iz - 2) >> 4, z1 = (iz + 1) >> 4;
    D.add(id2(x0, z0)); if (x1 !== x0) D.add(id2(x1, z0)); if (z1 !== z0) { D.add(id2(x0, z1)); if (x1 !== x0) D.add(id2(x1, z1)); }
  }
  /** Lấp các bậc bờ mồ côi của khúc suối cũ đã bị xoá, xem banks.js. */
  tidyBanks(seeds, note) { return clearBanks(this, CELL, seeds, { blank: BARE, level: WATER }, note); }
  /** Dựng lại các mảng lưới có đỉnh vừa đổi. live: đang kéo cọ, chưa cần tính lại chỗ lặng sóng. */
  flush(live = false) {
    if (this.mesa.dirty) { this.mesa.flush(); this.version = (this.version ?? 0) + 1; }
    if (this.peaks.flush()) this.version = (this.version ?? 0) + 1;
    if (!this.dirty || this.hold) return;
    this.version = (this.version ?? 0) + 1;
    const stale = (k) => { const [x, z] = unkey(k); for (let b = -2; b < 2; b++) for (let a = -2; a < 2; a++) this.dirty.add(id2((x + a) >> 4, (z + b) >> 4)); };
    const diff = (a, b) => { for (const [k, s] of a) if (String(b.get(k)) !== String(s)) stale(k); for (const k of b.keys()) if (!a.has(k)) stale(k); return a; };
    if (!live) this.calm = diff(stillness(this, EDGE), this.calm);
    this.salt = diff(brackish(this, CELL, EDGE, (k) => this.calm.get(k) ?? 0), this.salt);
    this.far ??= new Overview(this.group, GRID, ['hd2d/octo/grass_top.png', ROAD_TEX, 'hd2d/cobble.png', SOIL_TEX[0], 'hd2d/octo/cliff_roots.png', ...SOIL_TEX.slice(1)]);
    for (const n of this.dirty) { const [cx, cz] = un2(n); if (this.gap(cx, cz) < SHOW) this.build(cx, cz); else this.stow(cx, cz); }
    this.dirty = null;
  }

  // ------------------------------------------------------------ dựng dần quanh người chơi
  /** Mảng lưới cách điểm nhìn bao xa (m). */
  gap(cx, cz) { return Math.max(Math.abs((cx + 0.5) * SIZE - this.focus.x), Math.abs((cz + 0.5) * SIZE - this.focus.z)); }
  /** Cất lưới của mảng (cx, cz), để tấm ảnh nhìn xa vẽ thay. */
  stow(cx, cz) {
    const n = id2(cx, cz), on = this.touched(cx, cz);
    if (on && this.sunken(cx, cz)) this.deep.add(n); else this.deep.delete(n);
    this.clear(cx, cz);
    if (on) this.wait.add(n); else this.wait.delete(n);
    if (this.hazy) this.haze.set(n, on); else this.far.paint(this, cx, cz, on, this.deep.has(n));
  }
  /** Tô tiếp tấm ảnh nhìn xa cho các mảng còn nợ, tối đa ms mỗi lần. Lúc mới nạp bản đồ để dành việc này lại cho nhanh vào game. */
  clearHaze(ms = Infinity) {
    const t = performance.now();
    for (const [n, on] of this.haze) { this.haze.delete(n); this.far.paint(this, ...un2(n), on, this.deep.has(n)); if (performance.now() - t > ms) return; }
  }
  /** Mảng nằm trọn dưới nước biển. */
  sunken(cx, cz) { for (let j = 0; j <= CHUNK; j++) for (let i = 0; i <= CHUNK; i++) if (!(this.v.get(key(cx * CHUNK + i, cz * CHUNK + j))?.q > BEACH)) return false; return true; }
  clear(cx, cz) {
    const id = `${cx},${cz}`, old = this.chunks.get(id);
    if (old) { for (const m of old) { this.group.remove(m); m.geometry.dispose(); } this.chunks.delete(id); }
    this.pierce(cx, cz);
    for (const f of this.watch) f(cx, cz);
  }
  /** Điểm nhìn đang ở p: dựng thêm các mảng gần nhất, tối đa ms mỗi lần; mảng sát ngay p thì dựng bằng được. */
  stream(p, ms = 4) {
    this.peaks.stream(p, ms);
    if (!this.queue || Math.hypot(p.x - this.focus.x, p.z - this.focus.z) > SIZE || this.stale) {
      this.stale = false;
      this.focus.x = p.x; this.focus.z = p.z;
      for (const id of [...this.chunks.keys()]) { const [cx, cz] = id.split(',').map(Number); if (this.gap(cx, cz) > SHOW + 72) this.stow(cx, cz); }
      this.queue = [];
      for (const n of this.wait) { const d = this.gap(...un2(n)); if (d < SHOW) this.queue.push([d, n]); }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    for (const t = performance.now(); this.queue.length;) {
      const [d, n] = this.queue[this.queue.length - 1];
      if (d > MUST && performance.now() - t > ms) return;
      this.queue.pop();
      if (this.wait.has(n)) this.build(...un2(n));
    }
  }

  /** Trang uDig của mảng (cx, cz): (i, j, r, g, b) ghi ô thứ (i, j). */
  get dig() {
    // biển tây: đất gốc trải dưới đó bỏ hẳn
    return this._dig ??= new DigMask([Math.floor(RECT.x / SIZE), Math.floor(RECT.z / SIZE), Math.ceil((RECT.x + RECT.w) / SIZE), Math.ceil((RECT.z + RECT.h) / SIZE)], SIZE, (cx, cz) => (cx >= west(cz) ? CUT : KEEP));
  }
  /** Mảng không dựng lưới: đất gốc còn nguyên, trừ hào nước của thành phố. */
  pierce(cx, cz) {
    const l = this.pits?.get(id2(cx, cz));
    if (!l) { if (this.deep.has(id2(cx, cz))) this.dig.cut(cx, cz); else this.dig.close(cx, cz); return; }
    const put = this.dig.open(cx, cz);
    if (put) for (const [i, j] of l) put(i, j, 9, 0);
  }
  /** Hào nước, bến trong phố của thành phố khoét qua mặt đất: cells là các ô [ix, iz] không vẽ đất. */
  punch(cells) {
    const was = this.pits ?? new Map(), now = this.pits = new Map();
    this.holes = new Set();
    for (const [ix, iz] of cells) {
      if (ix < BANK || ix * CELL >= RECT.x + RECT.w || iz * CELL < RECT.z || iz * CELL >= RECT.z + RECT.h) continue;
      const n = id2(ix >> 4, iz >> 4);
      this.holes.add(key(ix, iz));
      if (!now.has(n)) now.set(n, []);
      now.get(n).push([ix & 15, iz & 15]);
    }
    for (const n of new Set([...was.keys(), ...now.keys()])) { const [cx, cz] = un2(n); if (this.chunks.has(`${cx},${cz}`)) this.build(cx, cz); else this.pierce(cx, cz); }
  }

  /** Mảng lưới có đỉnh riêng nào không (kể cả hàng đỉnh chung với mảng kề). */
  touched(cx, cz) { for (let j = 0; j <= CHUNK; j++) for (let i = 0; i <= CHUNK; i++) if (this.v.own(key(cx * CHUNK + i, cz * CHUNK + j))) return true; return false; }
  build(cx, cz) {
    this.deep.delete(id2(cx, cz));
    this.clear(cx, cz);
    this.wait.delete(id2(cx, cz)); this.haze.delete(id2(cx, cz)); this.far.paint(this, cx, cz, false);
    if (((cx + 1) * CHUNK <= BANK || cx >= west(cz)) && !this.touched(cx, cz)) return;      // biển khơi còn nguyên: offing.js vẽ
    const mask = this.dig.open(cx, cz), pos = [], nrm = [], soil = [], soil2 = [], moss = [], wet = [], own = [], idx = [], wp = [], wd = [], wi = [], sp = [], sd = [], sq = [], sf = [], sc = [], si = [], vid = new Map();
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const ix = cx * CHUNK + i, iz = cz * CHUNK + j, b = this.cellRef(ix, iz);
      if (this.holes?.has(key(ix, iz))) { mask?.(i, j, 9, 0); continue; }
      const dug = mask && ix >= BANK && ix * CELL < RECT.x + RECT.w;
      if (mask && ix === BANK - 1) mask(i, j, 2, 0);
      // ô chỉ tô chất liệu thì giữ đất gốc bên dưới và phủ lớp tô lên, nhờ vậy liền với đường, cỏ cũ quanh nó
      const flat = b !== null && this.plain(ix, iz, b), low = b === null || flat ? 0 : b - Math.min(...QUAD.map(([p, q]) => this.corner(ix + p, iz + q, b)));
      const cut = b === null || flat ? 0 : Math.max(1, low + 0.4);
      if (dug && cut) mask(i, j, cut, b);
      if (b === null) continue;
      const sea = QUAD.map(([p, q]) => this.v.get(key(ix + p, iz + q))), salt = sea.some((e) => e?.q !== undefined);
      const at = (a, c) => {
        const x = ix + a, z = iz + c, k = key(x, z), id = flat ? -k : k;
        if (vid.has(id)) return vid.get(id);
        const e = this.v.get(k), y0 = this.corner(x, z, b), y = y0 + (flat ? 0.05 : this.hem(x, z, b)), lv = this.surf(x, z, b), n = pos.length / 3;
        const gx = this.corner(Math.max(EDGE, x - 1), z, b) * (x === EDGE ? 2 : 1) - this.corner(x + 1, z, b) * (x === EDGE ? 2 : 1), gz = this.corner(x, z - 1, b) - this.corner(x, z + 1, b), l = Math.hypot(gx, 2 * CELL, gz);
        pos.push(x * CELL, y, z * CELL);
        nrm.push(gx / l, (2 * CELL) / l, gz / l);
        const p = e?.p ?? BARE;
        soil.push(p[1], p[2], p[3], p[4]);
        soil2.push(p[5], p[6], p[7], p[8]);
        moss.push(p[9]);
        // đáy biển sẫm dần theo độ sâu, bãi trong tầm sóng thì ẩm; sông suối thì ướt hẳn
        const m = this.brine(x, z)[0], fresh = lv !== null && y < lv + 0.08 ? 1 : 0;
        wet.push(m ? fresh + (damp(y - b) - fresh) * m : fresh);
        own.push(flat ? p.reduce((q, n) => q + n, 0) : 1);
        vid.set(id, n);
        return n;
      };
      const a = at(0, 0), c = at(1, 0), d = at(0, 1), f = at(1, 1);
      idx.push(a, d, c, c, d, f);
      const bay = salt || (!flat && QUAD.some(([p, q]) => this.salt.has(key(ix + p, iz + q))));
      const lv = QUAD.map(([p, q]) => this.surf(ix + p, iz + q, b)), h = QUAD.map(([p, q]) => this.corner(ix + p, iz + q, b)), full = lv.some((l, t) => l !== null && l > h[t]);
      if (salt || (bay && full)) {
        // mặt biển phủ cả bãi cát, sóng dâng thì trườn lên; ở cửa sông cùng một mặt nước tan dần từ biển sang sông
        const n = sp.length / 3;
        QUAD.forEach(([p, q], t) => {
          const [m, far, calm] = this.brine(ix + p, iz + q), y = (sea[t]?.q !== undefined ? b - SEA : lv[t] ?? this.level(ix + p, iz + q, b, b - SEA)) - 0.02 * (1 - m);
          sp.push((ix + p) * CELL, y, (iz + q) * CELL); sd.push(y - h[t]); sq.push(far); sf.push(1 - m); sc.push(calm);
        });
        si.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
      if (flat) continue;
      // cạnh giáp đất gốc: thả một diềm ngắn xuống dưới, để chỗ đất gốc hơi trũng không hở thành khe sáng
      for (const [i2, j2, p, q] of [[-1, 0, a, d], [1, 0, c, f], [0, -1, a, c], [0, 1, d, f]]) {
        if (ix + i2 < EDGE) continue;       // bãi cát của sea.js nối vào đó
        const r = this.cellRef(ix + i2, iz + j2);
        if (r !== null && !this.plain(ix + i2, iz + j2, r)) continue;
        const n = pos.length / 3;
        for (const v of [p, q]) { pos.push(pos[v * 3], pos[v * 3 + 1] - 0.3, pos[v * 3 + 2]); nrm.push(...nrm.slice(v * 3, v * 3 + 3)); soil.push(...soil.slice(v * 4, v * 4 + 4)); soil2.push(...soil2.slice(v * 4, v * 4 + 4)); moss.push(moss[v]); wet.push(wet[v]); own.push(1); }
        idx.push(p, n, q, q, n, n + 1, p, q, n, q, n + 1, n);
      }
      // mặt nước: mọi ô có đỉnh nước thấp hơn mực nước; bờ đất cao hơn tự che mép
      if (full) {
        if (salt && dug) mask(i, j, cut, b, b - SEA);
        if (salt) continue;
        // mực nước của ô: suối cũ không cao hơn thế thì giữ lại, tan dần vào nước mới (digStream)
        if (dug) { const y = lv.filter((l) => l !== null); mask(i, j, cut, b, Math.min(...y)); }
        if (bay) continue;
        const n = wp.length / 3;
        QUAD.forEach(([p, q], t) => { const y = lv[t] ?? this.level(ix + p, iz + q, b); wp.push((ix + p) * CELL, y - 0.02, (iz + q) * CELL); wd.push(Math.max(0, y - h[t])); });
        wi.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    }
    if (!idx.length) { this.pierce(cx, cz); return; }
    const list = [], mk = (p, n, i, mat, extra) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
      for (const [k, [v, s]] of Object.entries(extra)) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
      g.setIndex(i);
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true; m.matrixAutoUpdate = false;
      this.group.add(m);
      list.push(m);
      return m;
    };
    mk(pos, nrm, idx, this.mat ??= groundMaterial(), { soil: [soil, 4], soil2: [soil2, 4], moss: [moss, 1], wet: [wet, 1], own: [own, 1] }).castShadow = true;
    if (wi.length) mk(wp, wp.map((_, i) => (i % 3 === 1 ? 1 : 0)), wi, this.wmat ??= waterMaterial(), { deepness: [wd, 1] }).renderOrder = -1;
    if (si.length) mk(sp, sp.map((_, i) => (i % 3 === 1 ? 1 : 0)), si, seaMaterial(), { deepness: [sd, 1], shore: [sq, 1], fresh: [sf, 1], calm: [sc, 1] }).renderOrder = -1;
    this.chunks.set(`${cx},${cz}`, list);
    for (const f of this.watch) f(cx, cz);
  }

  // ------------------------------------------------------------ lưu
  /** brief: bỏ danh sách đỉnh, draft.js cất riêng. */
  toJSON(brief = false) {
    const a = [];
    if (!brief) for (const [k, e] of this.v) { if (this.native.get(k) === e) continue; const [x, z] = unkey(k); a.push(x, z, ...vertex(e)); }
    const rim = [];      // nén: [số hàng liền nhau, giá trị, …]
    for (let j = 0; j < this.rim.length; j++) { const q = this.rim[j] ?? -1; if (rim.length && rim[rim.length - 1] === q) rim[rim.length - 2]++; else rim.push(1, q); }
    return { v: 2, m: 3, rim, ...(brief ? {} : { a }) };
  }
  /** Ghi n đỉnh giống nhau từ (ix, iz) trở đi, bốn số như trong JSON. Chỉ dùng lúc nạp: chưa đánh dấu mảng lưới cần dựng lại (spoil lo). */
  lay(ix, iz, n, d, b, w, p) {
    const far = Math.floor((w + 1) / 1000), s = w - far * 1000, k = key(ix, iz);      // hàng nghìn: khoảng cách tới bờ biển
    const e = { d: d / 100, b: b / 100, w: s >= 0, s: s >= 0 ? s / 100 : WATER, ...(far ? { q: (far - 1) / 20 } : {}), p: mix(p) };
    if (far) this.hasSea = true;
    for (let i = Math.max(0, EDGE - ix); i < n; i++) { this.v.set(k + i, e); if (e.w && !far) this.wets.add(k + i); }
  }
  /** Đánh dấu các mảng lưới phải dựng lại vì các đỉnh của mảng (cx, cz) vừa đổi, cùng quy tắc với set(). */
  spoil(p, cx, cz) {
    const D = this.dirty ??= new Set();
    let l = 0, r = 0, any = 0, lt = 0, rt = 0, t = 0, lb = 0, rb = 0, b = 0;
    for (let n = 0; n < 256; n++) {
      if (p[n] === undefined) continue;
      const i = n & 15, j = n >> 4, L = i < 2, R = i === 15;
      any = 1; if (L) l = 1; if (R) r = 1;
      if (j < 2) { t = 1; if (L) lt = 1; if (R) rt = 1; } else if (j === 15) { b = 1; if (L) lb = 1; if (R) rb = 1; }
    }
    for (const [on, i, j] of [[any, 0, 0], [l, -1, 0], [r, 1, 0], [t, 0, -1], [b, 0, 1], [lt, -1, -1], [rt, 1, -1], [lb, -1, 1], [rb, 1, 1]]) if (on) D.add(id2(cx + i, cz + j));
  }
  load(d = []) {
    this.stale = true;
    if (d.rim) { this.rim = []; for (let i = 0; i < d.rim.length; i += 2) for (let n = 0; n < d.rim[i]; n++) { if (d.rim[i + 1] >= 0) this.rim[this.rim.length] = d.rim[i + 1]; else this.rim.length++; } } else this.rim = Terrain.rimOf(d.a);
    this.native = this.coastline(this.rim);
    const was = this.v;
    this.v = this.verts().copy(this.native);
    this.wets.clear();
    for (let z = SHORE[0]; z < SHORE[1]; z += CHUNK * CELL) this.set(BANK, z / CELL, this.v.own(key(BANK, z / CELL)) ? this.v.get(key(BANK, z / CELL)) : null);      // mảng lưới vắt ngang bờ luôn tự vẽ phần nước của nó
    if (Array.isArray(d)) this.loadOld(d);
    else if (d.run) for (let i = 0, r = d.run; i + 6 < r.length; i += 7) this.lay(r[i + 1], r[i], r[i + 2], r[i + 3], r[i + 4], r[i + 5], r[i + 6]);
    else for (let i = 0, a = d.a; i + 5 < a.length; i += 6) this.lay(a[i], a[i + 1], 1, a[i + 2], a[i + 3], a[i + 4], a[i + 5]);
    this.v.pages((p, cx, cz) => this.spoil(p, cx, cz));
    was.pages((p, cx, cz) => this.spoil(p, cx, cz));
    this.inland();
    if (this.hasSea && !(d.m > 1)) this.ebb();
    const old = this.v.size && !Array.isArray(d) && !(d.m > 1);      // lưu trước bản mouth.js này: nối lại cửa sông một lần
    if (old) joinSea(this, CELL, EDGE);
    if (!Array.isArray(d) && !(d.m > 2)) this.tidyBanks([...this.v.keys()].map(unkey).filter(([x, z]) => this.baked(x * CELL, z * CELL)));      // lưu trước banks.js: dọn một lần các bậc bờ còn sót
    this.flush();
  }
  /** Chỗ người chơi đã lấp biển ngoài bờ có sẵn thành đất: bãi cát, mép nước của bờ cũ nằm kẹt bên trong thì bỏ. */
  inland() {
    const dry = (ix, iz) => { const e = this.v.own(key(ix, iz)) && this.v.get(key(ix, iz)); return e && e.q === undefined && !e.w; };
    for (let iz = SHORE[0] / CELL; iz < LAND.z1 / CELL; iz++) {
      if (![4, 8, 12].every((n) => dry(BANK - n, iz)) || [0, 4, 8, 12].some((n) => this.built?.((BANK - n) * CELL, iz * CELL))) continue;
      for (let ix = BANK - 12; ix < BANK + 80; ix++) {
        const k = key(ix, iz), e = this.v.get(k), was = this.native.get(k);
        if (!was || e !== was) { if (ix > BANK + 12 && !was) break; if (ix >= BANK || this.v.own(k)) continue; }
        this.native.delete(k); this.set(ix, iz, ix <= BANK ? { d: 0, b: 0, w: false, s: WATER, p: BARE } : null);
      }
    }
  }
  /** Bản đồ lưu khi mặt biển còn cao (thấp hơn đất 0,3 m): hạ đáy và mặt nước của các đỉnh biển theo mực mới. */
  ebb() {
    for (const [k, e] of [...this.v]) if (e.q !== undefined && this.native.get(k) !== e) this.set(...unkey(k), { ...e, d: e.d + seaBed(e.q, 0.3) - seaBed(e.q), s: SEA });
  }
  /** Bản đồ lưu kiểu cũ: mỗi đỉnh một chất liệu nguyên vẹn, mép vuông theo ô. Làm mềm độ phủ để mép thành cong. */
  loadOld(a) {
    const soil = new Map(), W = [1, 2, 1];
    for (let i = 0; i + 4 < a.length; i += 5) if (a[i + 4] >> 1) soil.set(key(a[i], a[i + 1]), a[i + 4] >> 1);
    const soft = (x, z) => {
      const p = [...BARE];
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const m = soil.get(key(x + i, z + j)); if (m) p[m] += (W[i + 1] * W[j + 1]) / 16; }
      return p;
    };
    for (let i = 0; i + 4 < a.length; i += 5) this.set(a[i], a[i + 1], { d: a[i + 2] / 100, b: a[i + 3] / 100, w: !!(a[i + 4] & 1), s: WATER, p: soft(a[i], a[i + 1]) });
    for (const [k] of soil) {
      const [x, z] = unkey(k), b = this.v.get(k).b;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        if (this.get(x + i, z + j)) continue;
        const o = this.origin(x + i, z + j, b);
        if (o.sunk || Math.abs(o.y - b) < 0.6) this.set(x + i, z + j, { d: o.y - b, b, w: o.w !== null, s: o.w !== null ? b - o.w : WATER, p: soft(x + i, z + j) });
      }
    }
  }
}
