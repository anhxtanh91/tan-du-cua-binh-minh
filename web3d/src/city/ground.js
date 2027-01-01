// Mặt đất của thành phố: mười loại gạch đá, đất, cỏ trộn mềm theo lưới loại đất của plan.js; đáy nước, mặt biển, hào thành.
import * as THREE from 'three';
import { BASE, shared } from '../materials.js';
import { customLambert } from '../bake.js';
import { seaMaterial } from '../map/sea.js';
import { CELL, G } from './kit.js';
import { NX, NZ, WORLD, height, site } from './site.js';

const S = 256;                               // một tấm gạch 256 điểm phủ 4 m
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Đá cuội: ô Voronoi lệch hàng, mỗi viên một sắc, mép dưới tối, mép trên sáng. n viên mỗi cạnh. */
async function cobble(rest, seed, cols, gap, { n = 9, m = n, jit = 0.34, round = 0.8, moss = null, light = 0.16, wide = 1 } = {}) {
  const r = rng(seed), pts = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) pts.push({ x: ((i + (j % 2) * 0.5 + 0.25 + (r() - 0.5) * jit) / n) * S, y: ((j + 0.5 + (r() - 0.5) * jit) / m) * S, c: mixc(hex(cols[Math.floor(r() * cols.length)]), hex(cols[Math.floor(r() * cols.length)]), r()), k: 0.94 + r() * 0.12 });
  const d = new Uint8ClampedArray(S * S * 4), g = hex(gap), step = 2, ax = n / S, ay = (m / S) * wide;
  for (let y = 0; y < S; y += step) { await rest(); for (let x = 0; x < S; x += step) {
    let a = 1e9, b = 1e9, q = null, dx0 = 0, dy0 = 0;
    for (const p of pts) {
      let dx = x - p.x, dy = y - p.y;
      dx -= Math.round(dx / S) * S; dy -= Math.round(dy / S) * S;
      const u = Math.abs(dx * ax), v = Math.abs(dy * ay), e = Math.pow(u ** (2 / round) + v ** (2 / round), round / 2);
      if (e < a) { b = a; a = e; q = p; dx0 = dx * ax; dy0 = dy * ay; } else if (e < b) b = e;
    }
    const edge = b - a, nz = r();
    let c;
    if (edge < 0.10) c = mixc(moss && nz < moss[1] ? hex(moss[0]) : g, g, 0.3).map((v) => v * (0.92 + nz * 0.16));
    else { const t = Math.max(0, 1 - (edge - 0.1) * 5), l = q.k * (1 - (dy0 + dx0 * 0.4) * light * (0.4 + t)) * (0.97 + nz * 0.06); c = q.c.map((v) => v * l); if (nz > 0.985) c = c.map((v) => v * 0.86); }
    for (let b2 = 0; b2 < step; b2++) for (let a2 = 0; a2 < step; a2++) { const k = ((y + b2) * S + x + a2) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  } }
  return d;
}
/** Cỏ xen đá: phiến đá dẹt mép lượn nằm rời nhau trên thảm cỏ, cỏ mọc kín khe và lấn lên mép đá. grass: ảnh cỏ S x S. */
async function stepping(rest, seed, cols, grass, n = 5) {
  const r = rng(seed), d = new Uint8ClampedArray(grass), stones = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (r() < 0.9) stones.push({ x: ((i + (j % 2) * 0.5 + 0.3 + (r() - 0.5) * 0.36) / n) * S, y: ((j + 0.5 + (r() - 0.5) * 0.36) / n) * S, a: (0.32 + r() * 0.11) / n * S, b: (0.27 + r() * 0.09) / n * S, t: (r() - 0.5) * 1.1, w: r() * 6, c: mixc(hex(cols[Math.floor(r() * cols.length)]), hex(cols[Math.floor(r() * cols.length)]), r()), k: 0.92 + r() * 0.14 });
  for (let i = 0; i < n * n * 0.8; i++) { const s = (0.07 + r() * 0.06) / n * S * 1.3; stones.push({ x: r() * S, y: r() * S, a: s * 1.3, b: s, t: r() * 3, w: r() * 6, c: hex(cols[Math.floor(r() * cols.length)]), k: 0.9, small: 1 }); }
  for (let y = 0; y < S; y += 2) { await rest(); for (let x = 0; x < S; x += 2) {
    let e = 1e9, q = null, v = 0;
    for (const p of stones) { let dx = x - p.x, dy = y - p.y; dx -= Math.round(dx / S) * S; dy -= Math.round(dy / S) * S; const c = Math.cos(p.t), s = Math.sin(p.t), a = Math.atan2(dy, dx), f = Math.hypot((dx * c + dy * s) / p.a, (dy * c - dx * s) / p.b) * (1 + 0.07 * Math.sin(a * 3 + p.w) + 0.05 * Math.sin(a * 5 + p.w * 2)); if (f < e) { e = f; q = p; v = dy / p.b; } }
    const nz = r(), top = e < 0.93 + (nz - 0.5) * 0.12; let c = null;
    if (top) { const l = q.k * (1 - v * 0.09 - (e > 0.76 ? (v > 0 ? 0.13 : -0.09) : 0)) * (0.96 + nz * 0.07); c = q.c.map((u) => u * l); if (nz > 0.975 && !q.small) c = mixc(c, [96, 124, 66], 0.55); }
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const k = ((y + b) * S + x + a) * 4; if (c) { d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; } else if (e < 1.16) for (let u = 0; u < 3; u++) d[k + u] *= v > 0 ? 0.7 : 0.84; }
  } }
  return d;
}
/** Đá lát chữ nhật xếp hàng so le. */
function slabs(seed, cols, gap, rows, wmin, wmax, { bevel = 0.1, diamond = null } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = S / 2;
  const g = c.getContext('2d', { willReadFrequently: true }), r = rng(seed), H = S / 2 / rows, W = S / 2, css = (q, k) => `rgb(${q.map((v) => Math.round(Math.min(255, v * k))).join()})`;
  g.fillStyle = '#' + gap; g.fillRect(0, 0, W, W);
  for (let j = 0; j < rows; j++) {
    const y = Math.round(j * H), h = Math.round((j + 1) * H) - y - 1, cut = []; let x = 0;
    while (x < W) { let w = Math.round(wmin + r() * (wmax - wmin)); if (W - x - w < wmin) w = W - x; cut.push([x, w]); x += w; }
    const off = Math.round(r() * W);
    for (const [x0, w] of cut) { const q = mixc(hex(cols[Math.floor(r() * cols.length)]), hex(cols[Math.floor(r() * cols.length)]), r()), k = 0.96 + r() * 0.08; for (const sh of [0, -W]) { const px = ((x0 + off) % W) + sh; g.fillStyle = css(q, k); g.fillRect(px, y, w - 1, h); g.fillStyle = css(q, k * (1 + bevel)); g.fillRect(px, y, w - 1, 1); g.fillStyle = css(q, k * (1 - bevel)); g.fillRect(px, y + h - 1, w - 1, 1); } }
  }
  if (diamond) { g.fillStyle = '#' + diamond; for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) { const X = a * W / 2, Y = b * W / 2; for (let q = -5; q <= 5; q++) g.fillRect(X - (5 - Math.abs(q)), Y + q, 2 * (5 - Math.abs(q)) + 1, 1); } }
  const d = g.getImageData(0, 0, W, W), o = new Uint8ClampedArray(S * S * 4);
  for (let i = 0; i < W * W; i++) { const k = 0.96 + r() * 0.08; for (let q = 0; q < 3; q++) d.data[i * 4 + q] *= k; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = ((y >> 1) * W + (x >> 1)) * 4; for (let q = 0; q < 4; q++) o[(y * S + x) * 4 + q] = d.data[k + q]; }
  return o;
}
const image = (path, tint = [1, 1, 1]) => new Promise((res, rej) => {
  const i = new Image();
  i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; for (let y = 0; y < S; y += i.width) for (let x = 0; x < S; x += i.width) g.drawImage(i, x, y); const d = g.getImageData(0, 0, S, S).data; for (let k = 0; k < d.length; k += 4) for (let q = 0; q < 3; q++) d[k + q] *= tint[q]; res(d); };
  i.onerror = rej; i.src = BASE + path;
});

const free = async () => {}, made = new Map();
/** Các tấm gạch chỉ khác nhau giữa nơi có rừng và nơi không, nên mọi thành phố trên bản đồ lớn dùng chung. rest: nghỉ tay giữa chừng cho game chạy tiếp (map/townsite.js). */
export function groundTiles(rest = free) {
  const { forest } = site;
  if (!made.has(forest)) made.set(forest, tiles(rest, forest).catch((e) => { made.delete(forest); throw e; }));
  return made.get(forest);
}
async function tiles(rest, forest) {
  const [grass, dirt, mud, sand] = await Promise.all([image('hd2d/octo/grass_top.png', [1.02, 1.02, 1]), image('hd2d/ground/dirt.png', [0.86, 0.84, 0.8]), image('hd2d/ground/mud.png', [1.1, 1.06, 1]), image('hd2d/ground/sand.png')]);
  const lawn = await image('hd2d/octo/grass_top.png', [0.92, 1.16, 0.9]);
  const field = await image('hd2d/ground/dirt.png', [0.86, 0.78, 0.7]);
  const list = [mud, grass, dirt, await image('hd2d/ground/dirt.png', [0.73, 0.87, 1.1]),
    await cobble(rest, 5, ['7d756b', '898074', '70695f', '908370', '787162'], '4d443b', { n: 11, m: 13, moss: ['66703f', 0.3] }),           // cuội cũ: đường khu nghèo
    await cobble(rest, 9, ['8f8d88', '9b978f', '83827d', 'a29c90', '8b867b'], '5a5752', { n: 9, m: 12, moss: ['7a8258', 0.1] }),             // cuội xám: phố khá giả
    await cobble(rest, 17, ['9c968a', 'aaa294', '8f8a80', 'a59a86', '98948b'], '625e57', { n: 6, m: 9, jit: 0.5, round: 0.55, moss: ['727a52', 0.14] }),                                                         // đá lát: đại lộ, quảng trường
    slabs(23, ['bfb7a6', 'cac3b4', 'b4ac9b'], '8e8676', 4, 32, 32, { bevel: 0.05, diamond: '6f7f98' }),                                // đá trắng: hoàng thành
    lawn, sand, field,
    slabs(31, ['76777a', '828282', '6c6e72', '88857d'], '45484b', 5, 24, 44, { bevel: 0.12 }),                                        // phiến lớn của cầu cảng
    ...(forest ? [await stepping(rest, 41, ['a9ab98', 'b8b9a4', '9a9e8b', 'b0ad95', 'a4ab98'], lawn), await image('hd2d/octo/grass_top.png', [0.74, 0.9, 0.78])] : [])];      // đá phủ rêu, nền rừng
  const data = new Uint8Array(S * S * 4 * list.length);
  list.forEach((d, i) => data.set(d, i * S * S * 4));
  const t = new THREE.DataArrayTexture(data, S, S, list.length);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const plain = (d, filter) => { const t = new THREE.DataTexture(d, NX, NZ, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = filter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

/** rim: [A, B, d] chỉ vẽ trong vòng rào elip cộng thêm d mét, mép ngoài lởm chởm tan vào cỏ. */
function groundMaterial(tiles, plan, { rim = null } = {}) {
  const { water, skirt } = site, [nx, nz, cell] = [NX, NZ, CELL];      // shader dựng muộn, lúc đó site có thể đã là thành phố khác
  const m = new THREE.MeshLambertMaterial();
  const U = { tTiles: { value: tiles }, tKind: { value: plain(plan.ground, THREE.NearestFilter) }, tShade: { value: plain(plan.shade, THREE.LinearFilter) }, uSize: { value: new THREE.Vector4(WORLD.x0, WORLD.z0, WORLD.x1 - WORLD.x0, WORLD.z1 - WORLD.z0) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uTime: shared.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tTiles; uniform sampler2D tKind, tShade; uniform vec4 uSize; uniform float uTime; varying vec3 vW;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float kind(vec2 c) { return floor(texelFetch(tKind, ivec2(clamp(c, vec2(0.0), vec2(${nx - 1}.0, ${nz - 1}.0))), 0).r * 255.0 + 0.5); }
      vec3 tile(float k, vec2 p, vec2 dx, vec2 dy) {
        if (k > 3.5 && k < 8.0 || k > 10.5 && k < 12.5) return textureGrad(tTiles, vec3(p * 0.25, k), dx * 0.25, dy * 0.25).rgb;
        // đất, cỏ: hai lớp lệch hướng đan nhau theo mảng nên không thấy gạch lặp
        vec3 a = textureGrad(tTiles, vec3(p * 0.25, k), dx * 0.25, dy * 0.25).rgb, b = textureGrad(tTiles, vec3(vec2(-p.y, p.x) * 0.25 + 0.37, k), vec2(-dx.y, dx.x) * 0.25, vec2(-dy.y, dy.x) * 0.25).rgb;
        return mix(a, b, smoothstep(0.35, 0.65, vn(p * 0.31 + 11.0)));
      }`)
      .replace('#include <map_fragment>', `
      vec2 w = vW.xz, dx = dFdx(w), dy = dFdy(w), pix = floor(w * 24.0) / 24.0;
      vec2 here = (w - uSize.xy) / ${cell.toFixed(2)};
      float under = kind(floor(here));
      if (vW.y > -0.1 && (under < 0.5 || under > 13.5)) discard;
      float away = 0.0;
      ${rim && skirt ? `{ ${skirt} away = e; if (e > 23.0 + (w.x < -157.0 && abs(w.y) < 151.0 ? 0.6 : (vn(pix * 0.7) - 0.5) * 2.4 + (h21(pix) - 0.5) * 1.3)) discard; }` : rim ? `{ vec2 A = vec2(${rim[0].toFixed(1)}, ${rim[1].toFixed(1)}); float f = length(w / A), e = f * (f - 1.0) / max(length(w / A / A), 1e-4); away = e; if (e > ${rim[2].toFixed(1)} + (vn(pix * 0.7) - 0.5) * 2.4 + (h21(pix) - 0.5) * 1.3) discard; }` : ''}
      // trộn bốn ô quanh điểm: mép đường mềm, hơi lởm chởm chứ không thẳng băng
      vec2 g = (pix - uSize.xy) / ${cell.toFixed(2)} - 0.5 + (vec2(vn(pix * 1.3), vn(pix * 1.3 + 40.0)) - 0.5) * 1.5 + (vec2(vn(pix * 6.0), vn(pix * 6.0 + 9.0)) - 0.5) * 0.7;
      vec2 b = floor(g), f = smoothstep(0.15, 0.85, g - b);
      float k0 = kind(b), k1 = kind(b + vec2(1, 0)), k2 = kind(b + vec2(0, 1)), k3 = kind(b + vec2(1, 1));
      ${water ? '// dưới biển là cát\n      k0 = k0 < 0.5 || k0 > 13.5 ? 9.0 : k0; k1 = k1 < 0.5 || k1 > 13.5 ? 9.0 : k1; k2 = k2 < 0.5 || k2 > 13.5 ? 9.0 : k2; k3 = k3 < 0.5 || k3 > 13.5 ? 9.0 : k3;' : ''}
      vec3 c;
      if (k0 == k1 && k0 == k2 && k0 == k3) c = tile(k0, w, dx, dy);
      else c = mix(mix(tile(k0, w, dx, dy), tile(k1, w, dx, dy), f.x), mix(tile(k2, w, dx, dy), tile(k3, w, dx, dy), f.x), f.y);
      // bùn: nền đất sẫm, chỗ trũng đọng vũng
      if (k0 == 3.0) c = mix(c, tile(0.0, w, dx, dy) * vec3(0.78, 0.95, 1.2), smoothstep(0.55, 0.62, vn(pix * 0.42 + 3.0)) * 0.85);
      ${rim && rim[2] > 40 ? '// đường đất ngoài thành nhạt dần cho khớp màu đường của bản đồ lớn\n      if (k0 == 2.0) c *= mix(vec3(1.0), vec3(1.5, 1.66, 1.72), smoothstep(6.0, 36.0, away));' : ''}
      // sáng tối loang rộng để không lộ gạch lặp, chân nhà sẫm
      c *= (0.72 + 0.16 * vn(w * 0.13)) * (k0 == 1.0 || k0 == 8.0 || k0 == 13.0 ? 1.12 : 1.0);
      c = mix(c, c * vec3(0.82, 0.9, 0.72), smoothstep(0.62, 0.85, vn(w * 0.35 + 7.0)) * step(k0, 5.5) * 0.7);
      c *= 1.0 - 0.34 * texture2D(tShade, (w - uSize.xy) / uSize.zw).r;
      float cloud = smoothstep(0.45, 0.72, vn(floor(w * 6.0) / 6.0 * 0.05 + vec2(uTime * 0.012, uTime * 0.006)));
      c *= 1.0 - 0.12 * cloud;
      if (vW.y < -0.6) c *= mix(1.0, 0.5, smoothstep(-0.6, -1.6, vW.y));
      diffuseColor.rgb = c;`);
  };
  m.customProgramCacheKey = () => `nền ${nx} ${nz} ${rim} ${!!skirt}`;      // các số trên nằm thẳng trong shader
  return m;
}

const CHUNK = 30, RIM = 90;                  // đất vẽ lố ra ngoài rìa đi được để không lộ mép bản đồ
export async function buildGround(scene, plan, opt = {}) {
  const rest = opt.rest ?? free, tiles = await groundTiles(rest);
  await rest(true);
  const mat = groundMaterial(tiles, plan, opt), grp = new THREE.Group();
  grp.userData.tiles = tiles;
  for (let z0 = WORLD.z0 - RIM; z0 < WORLD.z1 + RIM; z0 += CHUNK, await rest()) for (let x0 = WORLD.x0 - (site.sea ? 0 : RIM); x0 < WORLD.x1 + RIM; x0 += CHUNK) {
    if (opt.rim && (Math.abs(x0 + CHUNK / 2) > opt.rim[0] + CHUNK / 2 + Math.max(6, opt.rim[2] + 3) || Math.abs(z0 + CHUNK / 2) > opt.rim[1] + CHUNK / 2 + Math.max(6, opt.rim[2] + 3))) continue;
    // ô 1 m, chèn thêm đường chia ở mép thềm phố và bậc thang để vách dựng thẳng đứng
    const cuts = (a, keys) => { const l = []; for (let i = 0; i <= CHUNK; i++) l.push(a + i); for (const t of site.TERRACES) for (const q of [t, ...t.steps]) for (const k of keys) for (const e of [-0.01, 0.01]) if (q[k] + e > a && q[k] + e < a + CHUNK) l.push(q[k] + e); return l.sort((p, q) => p - q); };
    let xs = cuts(x0, ['x0', 'x1']), zs = cuts(z0, ['z0', 'z1']), flat = true, wet = true;
    const pos = [], ix = [], hs = [];
    for (const z of zs) for (const x of xs) { const h = (site.level ?? height)(x, z); hs.push(h); if (h !== hs[0]) flat = false; if (wet && plan.ground[Math.min(NZ - 1, Math.max(0, Math.floor((z - WORLD.z0) / CELL))) * NX + Math.min(NX - 1, Math.max(0, Math.floor((x - WORLD.x0) / CELL)))] !== G.nước) wet = false; }
    if (wet && !site.water) continue;
    // trên bản đồ lớn mặt phố uốn theo cao thấp của đất: chia 2 m như lưới độ cao, ô to quá thì đất bên dưới chui lên; mảng nằm gọn trong tường thì nền đã san phẳng (footing.js), một ô là đủ
    if (flat) { const n = opt.rim && !opt.even?.(x0, z0, CHUNK) ? CHUNK / 2 : 1, step = (a) => Array.from({ length: n + 1 }, (_, i) => a + (i * CHUNK) / n); xs = step(x0); zs = step(z0); }
    const n = xs.length, quad = (k, n) => ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    zs.forEach((z, j) => xs.forEach((x, i) => {
      pos.push(x, flat ? hs[0] : hs[j * n + i], z);
      if (i < n - 1 && j < zs.length - 1) quad(j * n + i, n);
    }));
    // ô có khấc hay mép dốc chạy qua thì chia 0,5 m trùng với lưới của tấm cỏ và nhấc lên 12 cm, trải chồng lên ô gốc cho khỏi hở mép: thô hơn cỏ thì cỏ lòi ra thành vệt
    if (n > 2 && flat && opt.bent) for (const z of zs.slice(0, -1)) for (const x of xs.slice(0, -1)) if (opt.bent(x, z)) {
      const k = pos.length / 3;
      for (let b = 0; b <= 4; b++) for (let a = 0; a <= 4; a++) { pos.push(x + a / 2, hs[0] + 0.12, z + b / 2); if (a < 4 && b < 4) quad(k + b * 5 + a, 5); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; grp.add(m);
  }
  scene.add(grp);
  site.water?.(grp);
  if (!site.sea) return grp;
  if (opt.rim) {
    // trên bản đồ lớn chỉ còn hào nước là của thành phố, biển đã có sẵn
    const cells = moatCells(plan), bed = new THREE.Mesh(sheet(cells, -2.4), bedMaterial()), water = new THREE.Mesh(sheet(cells, -site.sea.SEA), seaMaterial()), n = cells.length * 4;
    for (const [k, v] of [['shore', 40], ['deepness', 1.2], ['calm', 1], ['fresh', 0]]) water.geometry.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1));
    bed.receiveShadow = water.receiveShadow = true; water.renderOrder = -1;
    grp.add(bed, water);
    return grp;
  }
  // đáy biển và đáy hào
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(-60, -2.4, 0), bedMaterial());
  bed.receiveShadow = true;
  grp.add(bed, sea(-330, -165, 66, true), sea(-165, 232, 1, false), sea(-560, -330, 1, false));
  return grp;
}
/** Các ô vuông WET mét [x, z] có hào nước, bến trong phố chạy qua. Chỉ trải nước ở đó: một tấm lớn phủ cả thành phố thì góc tấm bị kéo theo đồi ngoài thành, nước tràn lên phố. */
const WET = 4;
function moatCells(plan) {
  const [x0, x1, half] = site.moat, out = [], wet = (x, z) => plan.ground[Math.floor((z - WORLD.z0) / CELL) * NX + Math.floor((x - WORLD.x0) / CELL)] === G.nước;
  for (let z = -half; z < half; z += WET) for (let x = x0; x < x1; x += WET) {
    let on = false;
    for (let b = CELL / 2; b < WET && !on; b += CELL) for (let a = CELL / 2; a < WET && !on; a += CELL) on = x + a < x1 && wet(x + a, z + b);
    if (on) out.push([x, z, Math.min(x + WET, x1), z + WET]);
  }
  return out;
}
/** Tấm phẳng ở độ cao y ghép từ các ô [x0, z0, x1, z1]. */
function sheet(cells, y) {
  const g = new THREE.BufferGeometry(), pos = [], ix = [];
  cells.forEach(([a, b, c, d], i) => { pos.push(a, y, b, c, y, b, a, y, d, c, y, d); const k = i * 4; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cells.length * 8), 2));
  g.setIndex(ix);
  return g;
}
const bedMaterial = () => customLambert({}, 'float n = vnoise(vWpos.xz * 0.8) * 0.6 + vnoise(vWpos.xz * 4.0) * 0.4; diffuseColor.rgb = vec3(0.035, 0.075, 0.075) * (0.7 + 0.6 * n);');
/** Mặt nước: trong cảng và hào lặng sóng, hai bãi cát có sóng vỗ. */
function sea(x0, x1, nx, shore) {
  const { QUAY, SEA, coast } = site.sea;
  const half = 360, nz = shore ? 288 : 1, pos = [], a = [], d = [], c = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + ((x1 - x0) * i) / nx, z = -half + (2 * half * j) / nz, beach = shore ? Math.min(1, Math.max(0, (Math.abs(z) - QUAY.z - 3) / 14)) : 0, q = coast(z) - x;
    pos.push(x, -SEA, z); a.push(beach > 0 ? Math.max(0, Math.min(40, q + 2)) : 40); d.push(beach > 0 ? -height(x, z) - SEA : 1.2); c.push(1 - beach);
    if (i < nx && j < nz) { const n = j * (nx + 1) + i; ix.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2); }
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  for (const [k, v] of [['shore', a], ['deepness', d], ['calm', c], ['fresh', new Float32Array(n)]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 1));
  g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, seaMaterial()); m.receiveShadow = true; m.renderOrder = -1; m.frustumCulled = false;
  return m;
}
