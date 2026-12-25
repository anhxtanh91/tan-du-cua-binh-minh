// Núi đá: mỗi nét cọ là một ngọn (tâm, bán kính, độ cao). Các ngọn chồng nhau thành dãy, gờ đá sinh theo vị trí
// nên tô liền nhau là ra sống núi liền mạch. Chỉ lưu danh sách nét, lưới 1 m dựng lại từ đó.
import * as THREE from 'three';
import { customLambert, seeThrough } from '../bake.js';
import { tex } from '../materials.js';

export const MAX_PEAK = 40;
const CHUNK = 20;                                    // ô 1 m mỗi cạnh của một mảng lưới
const key = (ix, iz) => (iz + 2400) * 4096 + ix + 2048;
const QUAD = [[0, 0], [1, 0], [0, 1], [1, 1]];

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), u = x - ix, w = z - iz, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w);
  return (hash(ix, iz) * (1 - a) + hash(ix + 1, iz) * a) * (1 - b) + (hash(ix, iz + 1) * (1 - a) + hash(ix + 1, iz + 1) * a) * b;
}
const ridge = (x, z) => 1.02 - Math.hypot(noise(x, z) * 2 - 1, 0.14);      // sống núi bo tròn, không nhọn
/** Hệ số nhấp nhô của núi tại (x, z): sống núi lớn và gờ thoải, không có đá vụn để sườn núi mượt. */
const crag = (x, z) => 0.5 + 0.44 * ridge(x / 13, z / 13 + 7) + 0.22 * ridge(x / 6.5 + 3, z / 6.5);
const SOFT = 2;                                      // bán kính làm mịn (ô)
const KERNEL = [];
for (let j = -SOFT; j <= SOFT; j++) for (let i = -SOFT; i <= SOFT; i++) { const w = Math.exp(-(i * i + j * j) / 2.4); if (i * i + j * j <= SOFT * SOFT + 1) KERNEL.push([i, j, w]); }
const KSUM = KERNEL.reduce((a, k) => a + k[2], 0);

function rockMaterial() {
  const t = tex('hd2d/octo/terrace_side.png', true).clone(), g = tex('hd2d/octo/grass_top.png', true).clone();
  for (const m of [t, g]) { m.needsUpdate = true; m.wrapS = m.wrapT = THREE.RepeatWrapping; m.magFilter = THREE.NearestFilter; m.minFilter = THREE.NearestMipmapLinearFilter; m.generateMipmaps = true; }
  const m = customLambert({ tRock: { value: t }, tGrass: { value: g } }, /* glsl */`
    vec3 nw = normalize(vNw), an = pow(abs(nw), vec3(4.0));
    an /= an.x + an.y + an.z;                                                     // trộn ba hướng chiếu nên vân không bị kéo dài, không lộ đường nối
    float l = dot(texture2D(tRock, vWpos.zy * 0.085).rgb * an.x + texture2D(tRock, vWpos.xz * 0.085).rgb * an.y + texture2D(tRock, vWpos.xy * 0.085).rgb * an.z, vec3(0.3, 0.5, 0.2));
    // vỉa đá chạy ngang, hơi nghiêng và lượn, chia ô 1/12 m cho hợp nét pixel; mạch đá xếp chỉ còn thoáng qua
    vec3 q = floor(vWpos * 12.0) / 12.0;
    float bend = vnoise(q.xz * 0.16) * 3.2 + vnoise(q.xz * 0.6 + q.y * 0.3) * 0.7, a = q.x * 0.55 + q.z * 0.42;
    float lay = vnoise(vec2(a * 0.35, q.y * 1.1 + bend)) * 0.6 + vnoise(vec2(a * 1.3 + 9.0, q.y * 3.4 + bend * 2.0)) * 0.4;
    lay = mix(lay, floor(lay * 6.0) / 5.0, 0.6);
    vec3 rock = vec3(0.135, 0.142, 0.162) * (0.55 + 0.95 * lay) * mix(1.0, l / 0.1, 0.22);
    rock *= mix(0.74, 1.15, smoothstep(0.25, 0.8, nw.y));                         // vách dốc sẫm hơn
    float j = vnoise(vWpos.xz * 0.35) - 0.5 + (vnoise(vWpos.xz * 1.4) - 0.5) * 0.4;
    vec3 grass = texture2D(tGrass, vec2(vWpos.x, -vWpos.z) * 0.25).rgb * forest_shadow(vWpos.xz);
    float g = (1.0 - smoothstep(1.4, 2.6, vRise + j * 2.8)) * smoothstep(0.42, 0.58, nw.y + j * 0.15);     // chân núi còn cỏ, nhạt dần lên đá
    float s = smoothstep(13.0, 14.6, vRise + nw.y * 5.0 + j * 4.5) * smoothstep(0.42, 0.56, nw.y + j * 0.3);  // tuyết phủ dần từ trên xuống
    vec3 c = mix(mix(rock, grass, g), mix(vec3(0.62, 0.70, 0.82), vec3(0.86, 0.9, 0.95), smoothstep(0.4, 0.8, nw.y)), s);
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
    this.list = [];             // {x, z, r, h, b}; h = 0 là nét xoá, h < 0 là nét hạ thấp |h| mét
    this.v = new Map();         // key -> {h: độ cao trước khi gồ ghề, b: đất gốc}
    this.chunks = new Map();
    this.dirty = new Set();
  }
  get empty() { return this.v.size === 0; }

  add(s) { this.list.push(s); this.raster(s); }
  /** Hạ thêm n mét quanh nét hạ s; s là nét cuối cùng thì cộng dồn vào chính nó để danh sách không dài ra. Trả về nét vừa ghi. */
  sink(s, n) {
    const more = this.list.at(-1) === s, o = { ...s, h: Math.round(((more ? s.h : 0) - n) * 10) / 10 };
    if (more) this.list.pop();
    this.list.push(o);
    this.raster({ ...o, h: -n });
    return o;
  }
  /** Độ cao đã đắp tại (x, z), chưa tính gồ ghề: cùng thước đo với thanh "Núi cao". */
  height(x, z) { return this.v.get(key(Math.round(x), Math.round(z)))?.h ?? 0; }
  /** Có núi trong vòng tròn không. */
  near(x, z, r) {
    for (let iz = Math.ceil(z - r); iz <= z + r; iz++) for (let ix = Math.ceil(x - r); ix <= x + r; ix++) if (this.v.has(key(ix, iz)) && Math.hypot(ix - x, iz - z) < r) return true;
    return false;
  }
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
    for (let cz = Math.floor((z - r - SOFT - 2) / CHUNK); cz * CHUNK <= z + r + SOFT + 1; cz++) for (let cx = Math.floor((x - r - SOFT - 2) / CHUNK); cx * CHUNK <= x + r + SOFT + 1; cx++) this.dirty.add(`${cx},${cz}`);
  }
  raster(s) {
    const { x, z, r, h, b } = s;
    for (let iz = Math.ceil(z - r); iz <= z + r; iz++) for (let ix = Math.ceil(x - r); ix <= x + r; ix++) {
      const d = Math.hypot(ix - x, iz - z) / r;
      if (d >= 1) continue;
      const k = key(ix, iz), e = this.v.get(k);
      if (h <= 0) {
        if (!e) continue;
        // xoá: mép thoải xuống; hạ: giữa cọ hạ nhiều, ra mép ít dần nên núi thấp đi mà vẫn tròn dáng
        const n = h ? e.h + h * (0.5 + 0.5 * Math.cos(d * Math.PI)) : (e.h * Math.max(0, d - 0.6)) / 0.4;
        if (n < 0.3) this.v.delete(k); else this.v.set(k, { h: n, b: e.b });
        continue;
      }
      const n = h * (1 - d) ** 1.15 * Math.min(1, (1 - d) * 4) ** 0.5;      // sườn thon lên đỉnh, chân thoải dần vào đất
      if (!e || n > e.h) this.v.set(k, { h: n, b: e?.b ?? b });
    }
    for (let iz = Math.floor(z - r - SOFT); iz <= z + r + SOFT; iz++) for (let ix = Math.floor(x - r - SOFT); ix <= x + r + SOFT; ix++) { const e = this.v.get(key(ix, iz)); if (e) e.y = undefined; }
    this.touch(s);
  }
  /** Độ cao đã làm mịn: trung bình có trọng số quanh đỉnh lưới, nên chỗ hai ngọn giao nhau lượn cong chứ không gãy. */
  smooth(ix, iz) { let a = 0; for (const [i, j, w] of KERNEL) a += w * (this.v.get(key(ix + i, iz + j))?.h ?? 0); return a / KSUM; }

  /** Độ cao mặt núi trên đất gốc tại đỉnh lưới; 0 nếu không có núi. */
  rise(ix, iz) { const e = this.v.get(key(ix, iz)); return e ? (e.y ??= this.smooth(ix, iz) * crag(ix, iz)) : 0; }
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
    const M = new THREE.Vector3();
    // pháp tuyến theo dốc quanh đỉnh, liền nhau giữa các tam giác nên mặt núi cong đều
    const soft = (x, z) => M.set(this.rise(x - 1, z) - this.rise(x + 1, z), 2, this.rise(x, z - 1) - this.rise(x, z + 1)).normalize();
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const x = cx * CHUNK + i, z = cz * CHUNK + j;
      let b = null;
      for (const [p, q] of QUAD) b ??= this.v.get(key(x + p, z + q))?.b ?? null;
      if (b === null) continue;
      for (const tri of [[[0, 0], [0, 1], [1, 0]], [[1, 0], [0, 1], [1, 1]]]) {
        for (const [p, q] of tri) {
          const px = x + p, pz = z + q, h = this.rise(px, pz), n = soft(px, pz);
          pos.push(px, b + (h > 0 ? h : -0.15), pz);
          nrm.push(n.x, n.y, n.z);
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
