// Núi đá: mỗi nét cọ là một ngọn (tâm, bán kính, độ cao). Các ngọn chồng nhau thành dãy, gờ đá sinh theo vị trí
// nên tô liền nhau là ra sống núi liền mạch. Chỉ lưu danh sách nét, lưới 1 m dựng lại từ đó.
import * as THREE from 'three';
import { customLambert, seeThrough } from '../bake.js';
import { tex } from '../materials.js';

export const MAX_PEAK = 40;
const CHUNK = 20;                                    // ô 1 m mỗi cạnh của một mảng lưới
const key = (ix, iz) => (iz + 1000) * 4096 + ix + 2048;
const QUAD = [[0, 0], [1, 0], [0, 1], [1, 1]];

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), u = x - ix, w = z - iz, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w);
  return (hash(ix, iz) * (1 - a) + hash(ix + 1, iz) * a) * (1 - b) + (hash(ix, iz + 1) * (1 - a) + hash(ix + 1, iz + 1) * a) * b;
}
const ridge = (x, z) => 1 - Math.abs(noise(x, z) * 2 - 1);
/** Hệ số gồ ghề của núi tại (x, z): sống núi lớn, gờ vừa, đá vụn. */
const crag = (x, z) => 0.5 + 0.42 * ridge(x / 13, z / 13 + 7) + 0.24 * ridge(x / 5.5 + 3, z / 5.5) + 0.12 * noise(x / 1.8, z / 1.8);

function rockMaterial() {
  const t = tex('hd2d/octo/terrace_side.png', true).clone(), g = tex('hd2d/octo/grass_top.png', true).clone();
  for (const m of [t, g]) { m.needsUpdate = true; m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = THREE.NearestFilter; m.minFilter = THREE.NearestMipmapLinearFilter; m.generateMipmaps = true; }
  const m = customLambert({ tRock: { value: t }, tGrass: { value: g } }, /* glsl */`
    vec3 nw = normalize(vNw), an = abs(nw);
    vec2 uvR = an.y > 0.8 ? vec2(vWpos.x, -vWpos.z) : an.x > an.z ? vWpos.zy : vWpos.xy;
    vec3 rock = texture2D(tRock, uvR * 0.13).rgb;
    float l = dot(rock, vec3(0.3, 0.5, 0.2));
    rock = mix(vec3(l), rock, 0.25) * vec3(1.5, 1.55, 1.72);                      // đá xám lạnh, bớt rêu
    rock *= 0.8 + 0.35 * vnoise(vec2(vWpos.y * 1.3 + vWpos.x * 0.12, vWpos.z * 0.12));   // vân ngang
    float j = vnoise(vWpos.xz * 0.9) - 0.5 + (hsh(floor(vWpos.xz * 14.0)) - 0.5) * 0.35;
    float up = vRise + j * 2.4;
    vec3 c = rock;
    if (up < 1.7 && nw.y > 0.42 + j * 0.25) c = texture2D(tGrass, vec2(vWpos.x, -vWpos.z) * 0.25).rgb;       // chân núi còn cỏ
    if (up > 14.5 - nw.y * 6.0 && nw.y > 0.4 + j * 0.3) c = mix(vec3(0.62, 0.70, 0.82), vec3(0.86, 0.9, 0.95), smoothstep(0.4, 0.8, nw.y));   // tuyết
    diffuseColor.rgb = c;`);
  const prev = m.onBeforeCompile, k = m.customProgramCacheKey;
  m.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rise; varying float vRise; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRise = rise; vNw = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRise; varying vec3 vNw;');
  };
  m.customProgramCacheKey = () => `peak|${k()}`;
  return seeThrough(m);
}

export class Peaks {
  constructor(group) {
    this.group = group;
    this.list = [];             // {x, z, r, h, b}; h = 0 là nét xoá
    this.v = new Map();         // key -> {h: độ cao trước khi gồ ghề, b: đất gốc}
    this.chunks = new Map();
    this.dirty = new Set();
  }
  get empty() { return this.v.size === 0; }

  add(s) { this.list.push(s); this.raster(s); }
  /** Thay cả danh sách (hoàn tác, nạp bản đồ): chỉ dựng lại quanh những nét khác nhau. */
  replace(list) {
    const old = this.list;
    let same = 0;
    while (same < old.length && same < list.length && old[same] === list[same]) same++;
    this.v.clear();
    this.list = [];
    for (const s of list) this.add(s);
    for (const s of old.slice(same)) this.touch(s);
  }
  touch({ x, z, r }) {
    for (let cz = Math.floor((z - r - 2) / CHUNK); cz * CHUNK <= z + r + 1; cz++) for (let cx = Math.floor((x - r - 2) / CHUNK); cx * CHUNK <= x + r + 1; cx++) this.dirty.add(`${cx},${cz}`);
  }
  raster(s) {
    const { x, z, r, h, b } = s;
    for (let iz = Math.ceil(z - r); iz <= z + r; iz++) for (let ix = Math.ceil(x - r); ix <= x + r; ix++) {
      const d = Math.hypot(ix - x, iz - z) / r;
      if (d >= 1) continue;
      const k = key(ix, iz), e = this.v.get(k);
      if (!h) {
        if (!e) continue;
        const t = Math.max(0, d - 0.6) / 0.4, n = e.h * t;      // mép chỗ xoá thoải xuống
        if (n < 0.3) this.v.delete(k); else this.v.set(k, { h: n, b: e.b });
        continue;
      }
      const n = h * (1 - d) ** 1.2;
      if (!e || n > e.h) this.v.set(k, { h: n, b: e?.b ?? b });
    }
    this.touch(s);
  }

  /** Độ cao mặt núi trên đất gốc tại đỉnh lưới; 0 nếu không có núi. */
  rise(ix, iz) { const e = this.v.get(key(ix, iz)); return e ? (e.y ??= e.h * crag(ix, iz)) : 0; }
  /** Mặt núi tại (x, z): {y, b} hoặc null. */
  at(x, z) {
    if (!this.v.size) return null;
    const ix = Math.floor(x), iz = Math.floor(z), u = x - ix, w = z - iz;
    let b = null;
    for (const [i, j] of QUAD) b ??= this.v.get(key(ix + i, iz + j))?.b ?? null;
    if (b === null) return null;
    const p = this.rise(ix, iz), q = this.rise(ix + 1, iz), r = this.rise(ix, iz + 1), s = this.rise(ix + 1, iz + 1);
    const y = u + w < 1 ? p + (q - p) * u + (r - p) * w : s + (r - s) * (1 - u) + (q - s) * (1 - w);
    return y > 0.12 ? { y: b + y, b, slope: Math.hypot(q + s - p - r, r + s - p - q) / 2 } : null;
  }

  flush() {
    if (!this.dirty.size) return false;
    for (const id of this.dirty) this.build(id);
    this.dirty.clear();
    return true;
  }
  build(id) {
    const old = this.chunks.get(id);
    if (old) { this.group.remove(old); old.geometry.dispose(); this.chunks.delete(id); }
    const [cx, cz] = id.split(',').map(Number), pos = [], nrm = [], rise = [];
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3();
    // pháp tuyến pha giữa mặt phẳng (cạnh đá gắt) và mặt mịn (đỡ lộ tam giác)
    const soft = (x, z) => M.set(this.rise(x - 1, z) - this.rise(x + 1, z), 2, this.rise(x, z - 1) - this.rise(x, z + 1)).normalize();
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const x = cx * CHUNK + i, z = cz * CHUNK + j;
      let b = null;
      for (const [p, q] of QUAD) b ??= this.v.get(key(x + p, z + q))?.b ?? null;
      if (b === null) continue;
      for (const tri of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
        const P = tri.map(([p, q]) => [x + p, z + q, this.rise(x + p, z + q)]);
        [A, B, C].forEach((v, n) => v.set(P[n][0], P[n][2], P[n][1]));
        N.copy(B).sub(A).cross(C.clone().sub(A)).normalize();
        for (const [px, pz, h] of P) {
          pos.push(px, b + (h > 0 ? h : -0.15), pz);
          const s = soft(px, pz);
          nrm.push(N.x * 0.65 + s.x * 0.35, N.y * 0.65 + s.y * 0.35, N.z * 0.65 + s.z * 0.35);
          rise.push(h);
        }
      }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setAttribute('rise', new THREE.Float32BufferAttribute(rise, 1));
    const m = new THREE.Mesh(g, this.mat ??= rockMaterial());
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
    this.chunks.set(id, m);
  }

  toJSON() { const r = (v) => Math.round(v * 10) / 10; return this.list.flatMap((s) => [r(s.x), r(s.z), r(s.r), r(s.h), Math.round(s.b * 100) / 100]); }
  load(a = []) {
    const list = [];
    for (let i = 0; i + 4 < a.length; i += 5) list.push({ x: a[i], z: a[i + 1], r: a[i + 2], h: a[i + 3], b: a[i + 4] });
    this.replace(list);
    this.flush();
  }
}
