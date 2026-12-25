// Núi đá: mỗi nét cọ là một ngọn (tâm, bán kính, độ cao). Các ngọn chồng nhau thành dãy, gờ đá sinh theo vị trí
// nên tô liền nhau là ra sống núi liền mạch. Chỉ lưu danh sách nét, lưới 1 m dựng lại từ đó.
import * as THREE from 'three';
import { customLambert, seeThrough } from '../bake.js';
import { tex } from '../materials.js';
import { key } from './gridkey.js';

export const MAX_PEAK = 40;
const CHUNK = 20;                                    // ô 1 m mỗi cạnh của một mảng lưới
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

/** Lưới mịn 1 m chỉ dựng cho núi cách điểm nhìn chưa tới SHOW mét; xa hơn thì mỗi vùng ROOM mảng vẽ bằng một tấm lưới thô 5 m. */
const SHOW = 200, ROOM = 8, LOW = 4;
const tag = (cx, cz) => `${cx},${cz}`;

export class Peaks {
  constructor(group) {
    this.group = group;
    this.list = [];             // {x, z, r, h, b}; h = 0 là nét xoá, h < 0 là nét hạ thấp |h| mét
    this.v = new Map();         // key -> {h: độ cao trước khi gồ ghề, b: đất gốc}, chỉ gồm những mảng đã đắp (done)
    this.by = new Map();        // mảng -> các nét chạm tới nó, theo thứ tự vẽ
    this.done = new Set();
    this.chunks = new Map();
    this.far = new Map();       // vùng -> lưới thô
    this.dirty = new Set();
    this.focus = { x: 0, z: 0 };
  }
  get empty() { return !this.list.length; }

  *over({ x, z, r }, pad = 0) { for (let cz = Math.floor((z - r - pad) / CHUNK); cz * CHUNK <= z + r + pad; cz++) for (let cx = Math.floor((x - r - pad) / CHUNK); cx * CHUNK <= x + r + pad; cx++) yield tag(cx, cz); }
  add(s) {
    this.list.push(s);
    for (const k of this.over(s)) { if (!this.by.has(k)) this.by.set(k, []); this.by.get(k).push(s); }
    this.raster(s);
  }
  /** Hạ thêm n mét quanh nét hạ s; s là nét cuối cùng thì cộng dồn vào chính nó để danh sách không dài ra. Trả về nét vừa ghi. */
  sink(s, n) {
    const more = this.list.at(-1) === s, o = { ...s, h: Math.round(((more ? s.h : 0) - n) * 10) / 10 };
    for (const k of this.over(s)) { this.fill(k); if (more) this.by.get(k)?.pop(); if (!this.by.has(k)) this.by.set(k, []); this.by.get(k).push(o); }
    if (more) this.list.pop();
    this.list.push(o);
    this.raster({ ...o, h: -n });
    return o;
  }
  /** Đỉnh lưới (ix, iz) sau mọi nét vẽ; mảng chưa đắp thì đắp ngay. */
  cell(ix, iz) { this.fill(tag(Math.floor(ix / CHUNK), Math.floor(iz / CHUNK))); return this.v.get(key(ix, iz)); }
  fill(k) {
    if (this.done.has(k)) return;
    this.done.add(k);
    const l = this.by.get(k);
    if (l) for (const s of l) this.stamp(s, k);
  }
  /** Độ cao đã đắp tại (x, z), chưa tính gồ ghề: cùng thước đo với thanh "Núi cao". */
  height(x, z) { return this.cell(Math.round(x), Math.round(z))?.h ?? 0; }
  /** Có núi trong vòng tròn không. */
  near(x, z, r) {
    for (let iz = Math.ceil(z - r); iz <= z + r; iz++) for (let ix = Math.ceil(x - r); ix <= x + r; ix++) if (this.cell(ix, iz) && Math.hypot(ix - x, iz - z) < r) return true;
    return false;
  }
  /** Thay cả danh sách (hoàn tác, nạp bản đồ): chỉ dựng lại quanh những nét khác nhau. */
  replace(list) {
    const old = this.list;
    let same = 0;
    while (same < old.length && same < list.length && old[same] === list[same]) same++;
    this.v.clear(); this.by.clear(); this.done.clear();
    this.list = [];
    for (const s of list) this.add(s);
    for (const s of old.slice(same)) this.touch(s);
  }
  touch(s) { for (const k of this.over(s, SOFT + 2)) this.dirty.add(k); }
  raster(s) {
    for (const k of this.over(s)) if (this.done.has(k)) this.stamp(s, k);
    const { x, z, r } = s;
    if (this.v.size) for (let iz = Math.floor(z - r - SOFT); iz <= z + r + SOFT; iz++) for (let ix = Math.floor(x - r - SOFT); ix <= x + r + SOFT; ix++) { const e = this.v.get(key(ix, iz)); if (e) e.y = undefined; }
    this.touch(s);
  }
  /** Độ cao h đổi thành bao nhiêu sau nét s, ở chỗ cách tâm d (0 tâm, 1 mép). */
  after(h, s, d) {
    // xoá: mép thoải xuống; hạ: giữa cọ hạ nhiều, ra mép ít dần nên núi thấp đi mà vẫn tròn dáng
    if (s.h <= 0) { const n = s.h ? h + s.h * (0.5 + 0.5 * Math.cos(d * Math.PI)) : (h * Math.max(0, d - 0.6)) / 0.4; return n < 0.3 ? 0 : n; }
    return Math.max(h, s.h * (1 - d) ** 1.15 * Math.min(1, (1 - d) * 4) ** 0.5);      // sườn thon lên đỉnh, chân thoải dần vào đất
  }
  /** Ghi nét s vào mảng k. */
  stamp(s, k) {
    const { x, z, r, b } = s, [cx, cz] = k.split(',').map(Number);
    for (let iz = Math.max(cz * CHUNK, Math.ceil(z - r)); iz <= Math.min(cz * CHUNK + CHUNK - 1, z + r); iz++) for (let ix = Math.max(cx * CHUNK, Math.ceil(x - r)); ix <= Math.min(cx * CHUNK + CHUNK - 1, x + r); ix++) {
      const d = Math.hypot(ix - x, iz - z) / r;
      if (d >= 1) continue;
      const n = key(ix, iz), e = this.v.get(n);
      if (!e && s.h <= 0) continue;
      const h = this.after(e?.h ?? 0, s, d);
      if (!h) this.v.delete(n); else if (h !== e?.h) this.v.set(n, { h, b: e?.b ?? b });
    }
  }
  /** Độ cao đã làm mịn: trung bình có trọng số quanh đỉnh lưới, nên chỗ hai ngọn giao nhau lượn cong chứ không gãy. */
  smooth(ix, iz) { let a = 0; for (const [i, j, w] of KERNEL) a += w * (this.cell(ix + i, iz + j)?.h ?? 0); return a / KSUM; }

  /** Độ cao mặt núi trên đất gốc tại đỉnh lưới; 0 nếu không có núi. */
  rise(ix, iz) { const e = this.cell(ix, iz); return e ? (e.y ??= this.smooth(ix, iz) * crag(ix, iz)) : 0; }
  /** Mặt núi tại (x, z): {y, b} hoặc null. */
  at(x, z) {
    if (!this.by.has(tag(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) && !this.by.has(tag(Math.floor((x + 1) / CHUNK), Math.floor((z + 1) / CHUNK)))) return null;
    const ix = Math.floor(x), iz = Math.floor(z), u = x - ix, w = z - iz;
    let b = null;
    for (const [i, j] of QUAD) b ??= this.cell(ix + i, iz + j)?.b ?? null;
    if (b === null) return null;
    const p = this.rise(ix, iz), q = this.rise(ix + 1, iz), r = this.rise(ix, iz + 1), s = this.rise(ix + 1, iz + 1);
    const y = u + w < 1 ? p + (q - p) * u + (r - p) * w : s + (r - s) * (1 - u) + (q - s) * (1 - w);
    return y > 0.12 ? { y: b + y, b, slope: Math.hypot(q + s - p - r, r + s - p - q) / 2 } : null;
  }

  // ------------------------------------------------------------ hình
  gap(k) { const [cx, cz] = k.split(',').map(Number); return Math.max(Math.abs((cx + 0.5) * CHUNK - this.focus.x), Math.abs((cz + 0.5) * CHUNK - this.focus.z)); }
  room(k) { const [cx, cz] = k.split(',').map(Number); return tag(Math.floor(cx / ROOM), Math.floor(cz / ROOM)); }
  flush() {
    if (!this.dirty.size) return false;
    const rooms = new Set();
    for (const k of this.dirty) { rooms.add(this.room(k)); if (this.gap(k) < SHOW) this.build(k); else this.drop(k); }
    for (const k of rooms) this.rough(k);
    this.dirty.clear();
    this.queue = null;
    return true;
  }
  /** Điểm nhìn ở p: dựng lưới mịn gần đó, cất phần đã xa. */
  stream(p, ms = 4) {
    if (!this.queue || Math.hypot(p.x - this.focus.x, p.z - this.focus.z) > CHUNK / 2) {
      this.focus.x = p.x; this.focus.z = p.z; this.queue = [];
      for (const k of [...this.chunks.keys()]) if (this.gap(k) > SHOW + 60) { this.drop(k); this.trim(this.room(k)); }
      const n = Math.ceil(SHOW / CHUNK), X = Math.floor(p.x / CHUNK), Z = Math.floor(p.z / CHUNK);
      for (let z = Z - n; z <= Z + n; z++) for (let x = X - n; x <= X + n; x++) { const k = tag(x, z); if (this.by.has(k) && !this.chunks.has(k)) this.queue.push([this.gap(k), k]); }
      this.queue.sort((a, b) => b[0] - a[0]);
    }
    const rooms = new Set();
    for (const t = performance.now(); this.queue.length && (this.queue.at(-1)[0] < 60 || performance.now() - t < ms);) { const k = this.queue.pop()[1]; this.build(k); rooms.add(this.room(k)); }
    for (const k of rooms) this.trim(k);
  }
  drop(k) { const old = this.chunks.get(k); if (old) { if (old.geometry) { this.group.remove(old); old.geometry.dispose(); } this.chunks.delete(k); } }
  mesh(pos, nrm, rise, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setAttribute('rise', new THREE.Float32BufferAttribute(rise, 1));
    if (idx) g.setIndex(idx);
    const m = new THREE.Mesh(g, this.mat ??= rockMaterial());
    m.receiveShadow = true; m.matrixAutoUpdate = false;
    this.group.add(m);
    return m;
  }
  /** Lưới thô của một vùng: tính thẳng từ các nét, không phải đắp cả lưới 1 m. */
  rough(id) {
    const old = this.far.get(id);
    if (old) { this.group.remove(old.m); old.m.geometry.dispose(); this.far.delete(id); }
    const [rx, rz] = id.split(',').map(Number), X = rx * ROOM * CHUNK, Z = rz * ROOM * CHUNK, step = CHUNK / LOW, n = ROOM * LOW, w = n + 3, H = new Float32Array(w * w), pos = [], nrm = [], rise = [], M = new THREE.Vector3();
    let any = false, base = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const x = X + (i - 1) * step, z = Z + (j - 1) * step;
      let h = 0;
      for (const s of this.by.get(tag(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) ?? []) { const d = Math.hypot(x - s.x, z - s.z) / s.r; if (d < 1 && (h || s.h > 0)) { h = this.after(h, s, d); base = s.b; } }
      if (h) any = true;
      H[j * w + i] = h * crag(x, z);
    }
    if (!any) return;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const k = (j + 1) * w + i + 1;
      pos.push(X + i * step, base + (H[k] || -0.15), Z + j * step); rise.push(H[k]);
      M.set(H[k - 1] - H[k + 1], 2 * step, H[k - w] - H[k + w]).normalize(); nrm.push(M.x, M.y, M.z);
    }
    this.far.set(id, { m: this.mesh(pos, nrm, rise, []), n });
    this.trim(id);
  }
  /** Chỗ đã có lưới mịn thì lưới thô nhường. */
  trim(id) {
    const f = this.far.get(id);
    if (!f) return;
    const [rx, rz] = id.split(',').map(Number), idx = [], w = f.n + 1, y = f.m.geometry.attributes.rise;
    for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) {
      const a = j * w + i;
      if (this.chunks.has(tag(rx * ROOM + Math.floor(i / LOW), rz * ROOM + Math.floor(j / LOW))) || !(y.getX(a) || y.getX(a + 1) || y.getX(a + w) || y.getX(a + w + 1))) continue;
      idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
    f.m.geometry.setIndex(idx); f.m.visible = idx.length > 0;
  }
  build(id) {
    this.drop(id);
    const [cx, cz] = id.split(',').map(Number), pos = [], nrm = [], rise = [];
    const M = new THREE.Vector3();
    // pháp tuyến theo dốc quanh đỉnh, liền nhau giữa các tam giác nên mặt núi cong đều
    const soft = (x, z) => M.set(this.rise(x - 1, z) - this.rise(x + 1, z), 2, this.rise(x, z - 1) - this.rise(x, z + 1)).normalize();
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const x = cx * CHUNK + i, z = cz * CHUNK + j;
      let b = null;
      for (const [p, q] of QUAD) b ??= this.cell(x + p, z + q)?.b ?? null;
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
    if (!pos.length) { if (this.by.has(id)) this.chunks.set(id, {}); return; }
    const m = this.mesh(pos, nrm, rise);
    m.castShadow = true;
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
