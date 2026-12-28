// Gom vật của thành phố: mỗi mẫu là một khối hình duy nhất, vẽ lặp (instancing) ở mọi chỗ đứng gần Kael. Tất cả dùng chung một vật liệu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { shared } from '../materials.js';
import { wantSoi } from '../engine/soi.js';
import { Props } from '../map/props.js';
import { POOL, POOL_GLSL } from '../map/town.js';

/** Vật liệu tự sáng: [độ sáng, luôn sáng]. Kính cửa sổ chỉ sáng khi trời tối và nhà có người thức. */
const GLOW = { warm: 0.95, blue: 0.75, shop: 0.8, arched: 0.8, archwarm: 1, lancet: 0.8, rose: 0.9, wares: 0.7, potions: 0.8, books: 0.7, breadshelf: 0.7, jewels: 0.8, redpane: 1.1, redlamp: -1.2, lamp: -1.4, fire: -1.6, crystal: -0.75, paper: 0.8, 'kính lá': 0.95, 'kính tròn': 0.95, 'kính trăng': 0.7, 'dây sáng': -0.7, 'hoa chuông': -0.8, 'nấm sáng': -0.9, 'chữ elf': -1 };
const TINTED = { roof: 1, slates: 1, wash: 2, clap: 2, 'nắp': 4, 'cụm lá': 1, 'cụm hoa': 1, 'mái lá': 1, straw: 1, fringestraw: 1 };

export const night = { uNight: { value: 0 } };
const PARS = 'varying vec3 vMat; varying vec3 vTint; varying vec3 vRoof; varying vec2 vMuv; varying float vLit; varying float vSign; varying float vHole; varying float vTop; varying vec3 vWp; varying float vPool;';

/** Dựng một mẫu bằng Props rồi nén các đỉnh: vân thứ mấy, có tự sáng không, có nhận màu mái / màu tường riêng không. */
export function bakeModel(fn, tex) {
  const k = new Props(), geos = [], smoke = [], door = k.door, chimney = k.chimney;
  // cửa đầu tiên của mẫu là chỗ dân ra vào nhà
  k.door = (x, z, o) => { k.doorAt ??= x + k.M.elements[12]; door.call(k, x, z, o); };
  k.chimney = (x, y, z, h) => { smoke.push([x + k.M.elements[12], y + h + 0.3 + k.M.elements[13], z + k.M.elements[14]]); chimney.call(k, x, y, z, h); };
  k.steam = (x, y, z) => smoke.push([x, y, z, 1]);
  fn(k);
  for (const { q, M } of k.spins) for (const [mat, list] of q.parts ?? []) for (const g of list) { g.applyMatrix4(M); if (!k.parts.has(mat)) k.parts.set(mat, []); k.parts.get(mat).push(g); }
  for (const [name, list] of k.parts) {
    const low = name.startsWith('thấp:'), mat = low ? name.slice(5) : name;
    const pool = mat.startsWith(POOL), plain = pool || mat.startsWith('#') || mat === 'lamp', layer = tex.id(plain ? 'trắng' : mat === 'nắp' ? 'bigblock' : mat), base = plain ? new THREE.Color(mat === 'lamp' ? '#ffd88a' : pool ? mat.slice(POOL.length) : mat) : null, glow = GLOW[mat] ?? 0;
    for (const g of list) {
      const n = g.attributes.position.count, C = g.attributes.color, N = g.attributes.normal, col = new Uint8Array(n * 4), nor = new Int8Array(n * 4), m = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) {
        const c = [C.getX(i), C.getY(i), C.getZ(i)];
        if (base) { c[0] *= base.r; c[1] *= base.g; c[2] *= base.b; }
        for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.min(255, Math.round(Math.sqrt(Math.max(0, c[q]) / 4) * 255));      // căn bậc hai để giữ nấc màu tối; tối đa gấp 4
        nor[i * 4] = Math.round(N.getX(i) * 127); nor[i * 4 + 1] = Math.round(N.getY(i) * 127); nor[i * 4 + 2] = Math.round(N.getZ(i) * 127);
        m[i * 4] = layer; m[i * 4 + 1] = pool ? 255 : Math.round(Math.abs(glow) * 100);      // 255: mặt nước
        m[i * 4 + 2] = low ? (TINTED[mat] === 1 ? 5 : 6) : TINTED[mat] ?? (mat.startsWith('biển:') ? 3 : 0); m[i * 4 + 3] = glow < 0 ? (mat === 'fire' ? 2 : 1) : 0;
      }
      const o = new THREE.BufferGeometry();
      o.setAttribute('position', g.attributes.position); o.setAttribute('uv', g.attributes.uv);
      o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); o.setAttribute('aMat', new THREE.BufferAttribute(m, 4));
      geos.push(o);
    }
  }
  const geo = mergeGeometries(geos);
  geo.computeBoundingBox();
  return { geo, cols: k.cols, lights: k.lights, box: geo.boundingBox, door: k.doorAt ?? 0, smoke, face: !!k.face };
}

const VERT = (depth) => (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\nattribute vec4 aCol; attribute vec4 aMat; attribute vec3 iTint; attribute vec3 iRoof; attribute vec3 iMisc; uniform float uTime; uniform float uNight;\nvarying vec3 vCol2; varying float vFire; varying float vFp; ${PARS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vPool = step(254.5, aMat.y); vMat = vec3(aMat.x, aMat.y / 100.0 * (1.0 - vPool), step(0.5, aMat.w)); vFire = step(1.5, aMat.w); vFp = instanceMatrix[3].x * 1.73 + instanceMatrix[3].z * 2.19 + position.x * 3.1; vMuv = uv; vCol2 = aCol.rgb * aCol.rgb * 4.0;
      vSign = step(2.5, aMat.z) * step(aMat.z, 3.5);
      vTint = aMat.z > 1.5 && aMat.z < 2.5 ? iTint : vec3(1.0); vRoof = (aMat.z > 0.5 && aMat.z < 1.5) || (aMat.z > 4.5 && aMat.z < 5.5) ? iRoof : vec3(1.0);
      vLit = step(fract(iMisc.x * 7.13 + floor(position.y * 0.45) * 0.37 + floor(position.x * 0.4) * 0.61), uNight);
      vTop = iMisc.z; vHole = step(9e3, iMisc.z) * step(iMisc.y, 0.0);
      if (vFire > 0.5) {
        float h = clamp(uv.y, 0.0, 1.0);
        float flick = 0.88 + 0.22 * sin(uTime * 9.5 + vFp) + 0.09 * sin(uTime * 17.3 + vFp * 1.7);
        transformed.y *= mix(1.0, flick, h);
        transformed.x += h * h * (0.095 * sin(uTime * 7.8 + vFp + h * 2.4) + 0.04 * sin(uTime * 14.6 + vFp * 2.1));
        transformed.z += h * h * 0.055 * cos(uTime * 8.4 + vFp * 1.3 + h * 2.0);
      }
      if (aMat.z > 3.5 && aMat.z < 4.5) transformed.y = min(position.y, (vTop - 0.02 - instanceMatrix[3].y) / length(instanceMatrix[1].xyz));   // nắp đá trồi theo mặt cắt, lúc thường khuất trong lòng khối
      if (aMat.z > 4.5) {   // vân 'thấp:' (city/low.js): y = 0 là mặt cắt, chỉ hiện khi công trình hạ; sáng bù bóng của chính nó
        transformed = vTop < 4e3 ? vec3(position.x, position.y + (vTop - instanceMatrix[3].y) / length(instanceMatrix[1].xyz), position.z) : vec3(0.0, -90.0, 0.0);
        vTop = 1e5; vCol2 *= 1.3;
      }
      if (iMisc.y > 0.0) {   // tàu thuyền nhấp nhô theo sóng, neo tại chỗ
        float ph = uTime * 0.9 + iMisc.x * 31.0, a = sin(ph) * 0.018 * iMisc.y, b = sin(ph * 0.73 + 1.0) * 0.010 * iMisc.y;
        transformed.y += sin(ph * 0.8) * 0.07 * iMisc.y + transformed.z * a + transformed.x * b; transformed.z -= transformed.y * a; transformed.x -= transformed.y * b;
      }`);
  if (!depth) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
};
/** Vật liệu chung (và vật liệu bóng đổ đi kèm) của cả thành phố. */
export function cityMaterial(texture, o = {}) {
  const U = { tArr: { value: texture }, uTime: shared.uTime, uNight: night.uNight, uPlayerScr: shared.uPlayerScr, uPlayerPos: shared.uPlayerPos, uCutR: shared.uCutR };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    VERT(false)(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tArr; uniform float uTime; uniform vec2 uPlayerScr; uniform vec3 uPlayerPos; uniform float uCutR; uniform float uNight; varying vec3 vCol2; varying float vFire; varying float vFp; ${PARS}
        float bay(vec2 p) { ivec2 q = ivec2(mod(floor(p), 4.0)); float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[q.x + q.y * 4] + 0.5) / 16.0; }`)
      .replace('#include <map_fragment>', `
        // cây cối, đồ đạc đứng giữa máy quay và Kael thì thưa đi quanh cậu; nhà, tường, tháp, tàu thì không bao giờ bị khoét
        if (vHole > 0.5 && vWp.z > uPlayerPos.z + 0.35 && vWp.y > uPlayerPos.y + 0.35) {
          float occR = uCutR * (1.0 + 1.7 * smoothstep(1.6, 2.6, vWp.y - uPlayerPos.y));
          float occK = 1.0 - smoothstep(0.55, 1.0, length(gl_FragCoord.xy - uPlayerScr) / occR);
          if (occK > 0.0 && bay(gl_FragCoord.xy) < occK * 0.9) discard;
        }
        // công trình che Kael hạ cả khối xuống chân tường, mặt cắt có nắp đậy nên không hở ruột
        if (vWp.y > vTop) discard;
        vec2 fuv = vMuv;
        float fPulse = 1.0;
        if (vFire > 0.5) {
          vec2 p = floor(vMuv * 16.0) / 16.0;
          float wave = sin(p.y * 15.0 - uTime * 11.0 + vFp) * 0.65 + sin(p.y * 27.0 - uTime * 16.5 - vFp * 1.4) * 0.35;
          fuv.x = clamp(p.x + wave * p.y * 0.14, 0.02, 0.98);
          fuv.y = clamp(p.y + sin(uTime * 12.0 + p.x * 9.0 + vFp) * 0.045 * p.y, 0.0, 0.99);
          fPulse = 0.85 + 0.28 * sin(uTime * 13.0 + vFp) + 0.12 * sin(uTime * 23.0 + p.y * 8.0);
        }
        vec4 tx = texture(tArr, vec3(fuv, floor(vMat.x + 0.5)));
        if (vFire > 0.5) {
          vec2 q = floor(vMuv * 16.0) / 16.0;
          float distX = abs(q.x - 0.5) * 2.0;
          float tongue = sin(q.x * 11.0 + uTime * 7.2 + vFp) * 0.12 + sin(q.y * 16.0 - uTime * 12.5 + vFp) * 0.11;
          float core = 1.0 - smoothstep(0.15, 0.98, distX + q.y * 0.72 + tongue);
          if (tx.a < 0.5 && core < 0.28) discard;
          // Lửa pixel chuyển màu trắng-vàng ở lõi -> cam rực -> đỏ sẫm ở ngọn lưỡi
          float heat = clamp(1.0 - q.y * 0.85 - distX * 0.55 + tongue * 0.65, 0.0, 1.0);
          vec3 fireCol = heat > 0.72 ? vec3(1.0, 0.96, 0.72) : heat > 0.44 ? vec3(1.0, 0.64, 0.18) : vec3(0.92, 0.26, 0.08);
          diffuseColor.rgb = fireCol * fPulse * 0.95;
          tx.a = 1.0;
        } else {
          if (vSign > 0.5) {   // chữ trên biển: lấy trung bình bốn điểm để không vỡ nét khi nhìn xa
            vec2 a = dFdx(vMuv) * 0.5, b = dFdy(vMuv) * 0.5; float l = floor(vMat.x + 0.5);
            #define TAP(u, v) textureGrad(tArr, vec3(vMuv + a * u + b * v, l), a, b)
            tx = 0.25 * (TAP(0.5, 0.5) + TAP(-0.5, 0.5) + TAP(0.5, -0.5) + TAP(-0.5, -0.5));
          }
          if (tx.a < 0.5) discard;
          diffuseColor.rgb = tx.rgb * vCol2 * vTint * vRoof * 0.88;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lum = max(tx.r, max(tx.g, tx.b));
        totalEmissiveRadiance += vMat.z > 0.5 ? diffuseColor.rgb * vMat.y * (vFire > 0.5 ? (0.85 + 0.65 * uNight) * fPulse : (0.35 + 0.95 * uNight)) : mix(tx.rgb, vec3(1.0, 0.5, 0.13) * lum, 0.86) * vMat.y * vLit * uNight * 0.8;`);
  };
  wantSoi(m, `if (vPool > 0.5) { ${POOL_GLSL} }`);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    VERT(true)(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tArr; varying vec3 vCol2; ${PARS}`)
      .replace('#include <map_fragment>', 'if (texture(tArr, vec3(vMuv, floor(vMat.x + 0.5))).a < 0.5) discard;');
  };
  return { m, d };
}

const GLASS = 0.25;      // công trình đang che Kael còn đậm chừng này
/** Kho mẫu + danh sách chỗ đứng. show() nạp lại những chỗ nằm trong khung nhìn. */
export class Batch {
  constructor(scene, tex) { this.scene = scene; this.tex = tex; this.kinds = new Map(); this.count = 0; }
  define(id, fn) { this.kinds.set(id, { fn, items: [] }); }
  model(id) { const K = this.kinds.get(id); if (!K) throw new Error('thiếu mẫu ' + id); K.mod ??= bakeModel(K.fn, this.tex); return K.mod; }
  /** o: {ry, s, y, tint, roof, seed, bob, wall}; block: {hw, hd, low, wide} công trình đặc, hạ cả khối khi che Kael; on: vật gắn trên công trình nào */
  add(id, x, z, o = {}) {
    const K = this.kinds.get(id);
    if (!K) throw new Error('thiếu mẫu ' + id);
    const it = { id, x, z, y: o.y ?? 0, ry: o.ry ?? 0, s: o.s ?? 1, sx: o.sx ?? 1, tint: o.tint ?? null, roof: o.roof ?? null, seed: o.seed ?? ((x * 0.137 + z * 0.273) % 1 + 1) % 1, bob: o.bob ?? 0, off: false, src: o, slot: -1 };
    K.items.push(it);
    this.count++;
    return it;
  }
  build() {
    for (const K of this.kinds.values()) if (K.items.length) this.model([...this.kinds].find(([, v]) => v === K)[0]);
    this.mats = cityMaterial(this.skin = this.tex.done());
    for (const [id, K] of this.kinds) if (K.items.length) this.mesh(id, K);
    // công trình đặc và những vật gắn trên nó
    const all = [...this.kinds.values()].flatMap((K) => K.items), by = new Map(all.map((it) => [it.src, it]));
    this.blocks = all.filter((it) => it.src.block).map((it) => ({ ...it.src.block, it, x: it.x, z: it.z, top: it.y + it.h, low: it.y + it.src.block.low * it.s, q: 0, with: [] }));
    const of = new Map(this.blocks.map((b) => [b.it, b]));
    for (const it of all) if (it.src.on) of.get(by.get(it.src.on))?.with.push(it);
    for (const b of this.blocks) this.raise(b);
  }
  /** Lưới vẽ lặp của một mẫu, vừa đủ cho số chỗ đang có. */
  mesh(id, K) {
    const n = K.n = K.items.length, c = new THREE.Color(), old = K.C;
    // sắp theo ô để nạp nhanh: ma trận và màu của từng chỗ tính sẵn một lần
    K.M = new Float32Array(n * 16); K.C = new Float32Array(n * 9);
    K.items.forEach((it, i) => {
      c.set(it.tint ?? '#ffffff').toArray(K.C, i * 9); c.set(it.roof ?? '#ffffff').toArray(K.C, i * 9 + 3); K.C[i * 9 + 6] = it.seed; K.C[i * 9 + 7] = it.bob; K.C[i * 9 + 8] = old?.[i * 9 + 8] ?? 1e4; it.K = K; it.i = i;
      this.stand(it);
    });
    const g = new THREE.InstancedBufferGeometry();
    for (const [a, b] of Object.entries(K.mod.geo.attributes)) g.setAttribute(a, b);
    const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(n * 9), 9);
    g.setAttribute('iTint', new THREE.InterleavedBufferAttribute(buf, 3, 0)); g.setAttribute('iRoof', new THREE.InterleavedBufferAttribute(buf, 3, 3)); g.setAttribute('iMisc', new THREE.InterleavedBufferAttribute(buf, 3, 6));
    const im = new THREE.InstancedMesh(g, this.mats.m, n);
    im.name = id; im.customDepthMaterial = this.mats.d; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.visible = false;
    if (K.im) { K.im.removeFromParent(); K.im.dispose(); }
    K.im = im; K.buf = buf;
    this.scene.add(im);
  }
  /** Ghi lại chỗ đứng của một vật sau khi x, y, z, ry, s của nó đổi; lần show() sau mới thấy. */
  stand(it) {
    const { box } = it.K.mod, o = this.o3 ??= new THREE.Object3D();
    o.position.set(it.x, it.y, it.z); o.rotation.set(0, it.ry, 0); o.scale.set(it.s * it.sx, it.s, it.s); o.updateMatrix();
    o.matrix.toArray(it.K.M, it.i * 16);
    it.r = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * it.s; it.h = box.max.y * it.s;
  }
  /** Ghi mặt cắt của một công trình vào bộ đệm vẽ. */
  raise(b) {
    const e = b.q * b.q * (3 - 2 * b.q), top = b.q ? b.top + (b.low - b.top) * e : 5e3;
    const set = (it, v) => { it.K.C[it.i * 9 + 8] = v; if (it.slot >= 0) { it.K.buf.array[it.slot * 9 + 8] = v; it.K.buf.needsUpdate = true; } };
    set(b.it, top); for (const it of b.with) set(it, b.q < 1 ? top : -50);
  }
  /**
   * Hạ những công trình đứng giữa máy quay và Kael. slope: độ dốc tia nhìn; half(d): nửa bề ngang khung hình ở chỗ cách Kael d mét về phía máy quay.
   * whole: không hạ gì cả, công trình che Kael đứng nguyên và mờ đi như kính (glass).
   * Nhà và tường ngang hạ cả dãy trong khung hình để thấy đường; tháp, cổng chỉ hạ khi che đúng Kael.
   */
  cutaway(dt, k, slope, half, snap) {
    for (const b of this.blocks) {
      if (b.it.off) continue;
      const near = Math.max(0, b.z - b.hd - k.z);
      if (this.whole) {
        const on = !b.stay && b.z + b.hd > k.z + 0.3 && near < 30 && b.top - k.y > slope * near && Math.abs(b.x - k.x) < b.hw + 0.4, q = snap ? +on : Math.min(1, Math.max(0, b.q + (on ? dt : -dt) * 3.5));
        if (q || b.q) this.glass(b, q);
        continue;
      }
      const on = !b.stay && b.z + b.hd > k.z + 0.3 && near < 30 && b.top - k.y > slope * near + 0.2 && half(near) > -1 && Math.abs(b.x - k.x) < b.hw + (b.wide ? Math.max(1.2, half(near)) : b.crown && near > 6 ? 2.6 + Math.max(0, half(near)) : 0.6);   // tán cây sát ống kính cũng hạ
      const q = snap ? +on : Math.min(1, Math.max(0, b.q + (on ? dt : -dt) * 3.5));
      if (q !== b.q) { b.q = q; this.raise(b); }
    }
  }
  /**
   * Công trình b mờ đi q phần (0..1). Bản vẽ gộp của nó ẩn đi (vẫn đổ bóng), thay bằng một bản riêng vẽ hai lượt: lượt đầu chỉ ghi độ sâu, lượt sau mới tô màu,
   * nên chỉ thấy lớp vỏ ngoài và những gì ở phía sau, không lộ ruột.
   */
  glass(b, q) {
    const e = q * q * (3 - 2 * q), set = (it, v) => { it.K.C[it.i * 9 + 8] = v; if (it.slot >= 0) { it.K.buf.array[it.slot * 9 + 8] = v; it.K.buf.needsUpdate = true; } };
    b.q = q;
    for (const it of [b.it, ...b.with]) {
      set(it, q ? -50 : 5e3);
      if (!q) { it.pane?.forEach((m) => { m.removeFromParent(); m.material.dispose(); m.dispose(); }); it.pane = null; continue; }
      it.pane ??= this.panes(it);
      for (const m of it.pane) { m.instanceMatrix.array.set(it.K.M.subarray(it.i * 16, it.i * 16 + 16)); m.instanceMatrix.needsUpdate = true; }
      it.pane[1].material.opacity = 1 - (1 - GLASS) * e;
    }
  }
  panes(it) {
    const g = new THREE.InstancedBufferGeometry(), C = it.K.C.slice(it.i * 9, it.i * 9 + 9), at = (n) => new THREE.InstancedBufferAttribute(C.slice(n, n + 3), 3);
    C[8] = 5e3;
    for (const [a, v] of Object.entries(it.K.mod.geo.attributes)) g.setAttribute(a, v);
    g.setAttribute('iTint', at(0)); g.setAttribute('iRoof', at(3)); g.setAttribute('iMisc', at(6));
    return [{ colorWrite: false, transparent: true }, { depthWrite: false, transparent: true }].map((o, i) => {
      const m = new THREE.InstancedMesh(g, cityMaterial(this.skin, o).m, 1);
      m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 7 + i;
      this.scene.add(m);
      return m;
    });
  }
  /** Mặt tường, mặt tháp ở (x, z) đang hạ xuống. */
  sunk(x, z) { return this.blocks.some((b) => b.q > 0.05 && b.wall && Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd); }
  /** Khung nhìn trên mặt đất: hình thang từ z0 (gần máy quay) tới z1 (xa), nửa bề rộng w0 → w1. */
  show(x, z0, z1, w0, w1) {
    let total = 0;
    for (const K of this.kinds.values()) {
      if (!K.im) continue;
      const M = K.im.instanceMatrix.array, B = K.buf.array;
      let q = 0;
      for (let i = 0; i < K.n; i++) {
        const it = K.items[i];
        it.slot = -1;
        if (it.off || it.z - it.r > z0 + it.h * 0.4 || it.z + it.r < z1) continue;
        const t = Math.min(1, Math.max(0, (z0 - it.z) / (z0 - z1)));
        if (Math.abs(it.x - x) - it.r > w0 + (w1 - w0) * t) continue;
        for (let a = 0; a < 16; a++) M[q * 16 + a] = K.M[i * 16 + a];
        for (let a = 0; a < 9; a++) B[q * 9 + a] = K.C[i * 9 + a];
        it.slot = q;
        q++;
      }
      K.im.count = q; K.im.visible = q > 0; total += q;
      if (q) { K.im.instanceMatrix.needsUpdate = true; K.buf.needsUpdate = true; }
    }
    return total;
  }
}
