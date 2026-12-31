// Khung cảnh trận Cầu Rễ Bạc: cây cầu bện bằng rễ bắc qua khe vực mù sương, sườn đồi phía bắc kín quân orc cầm đuốc, và phép của Vua Caelor.
// Toạ độ riêng của trận: mặt cầu y = 0, cầu chạy từ z = -40 (bờ bắc) tới z = 10 (bờ nam), Kael giữ đầu nam. Đám quân ở xa vẽ một lượt bằng instancing, chỉ để nhìn.
import * as THREE from 'three';
import { model } from '../ch2/rooms.js';
import { tex } from '../materials.js';
import { OLD, SILVER, bloom, limb, puff, root, trunk } from '../sylvalen/wood.js';
import './rooms.js';

const { sin, cos, PI } = Math;
export const NORTH = -40, SOUTH = 10, TOP = -170;
/** Độ cao sườn đồi bên bờ bắc tại (x, z); đường mòn giữa đồi thoai thoải, hai bên gồ lên. Có bản GLSL giống hệt ở dưới. */
export const hillAt = (x, z) => { const d = NORTH - z, u = Math.max(0, Math.min(1, d / 130)); return u * u * (3 - 2 * u) * 27 + Math.sin(x * 0.09 + z * 0.05) * 1.3 * Math.min(1, d / 24) + Math.abs(x) * Math.abs(x) * 0.0022 * Math.min(1, d / 30); };
const HILL = /* glsl */`float hillAt(float x, float z) { float d = ${NORTH.toFixed(1)} - z, u = clamp(d / 130.0, 0.0, 1.0); return u * u * (3.0 - 2.0 * u) * 27.0 + sin(x * 0.09 + z * 0.05) * 1.3 * min(1.0, d / 24.0) + x * x * 0.0022 * min(1.0, d / 30.0); }
float rnd1(float n) { return fract(sin(n * 91.345) * 47453.21); }`;
const paint = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = o.soft ? THREE.LinearFilter : THREE.NearestFilter; if (!o.soft) { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const glow = (col, k = 1) => paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(0.35, `rgba(${col},${k * 0.42})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, { soft: true });
const add = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide, ...o });

// ------------------------------------------------------------ cầu, bờ nam
const BRIDGE = model((k) => {
  for (let i = 0; i < 74; i++) k.box('plank', sin(i * 7.3) * 0.12, -0.12 + sin(i * 3.7) * 0.012, SOUTH - 0.35 - i * 0.68, 7.9 + sin(i * 2.1) * 0.35, 0.12, 0.62, { grain: 1, ry: sin(i * 4.4) * 0.02, t: [0.62 + (i % 3) * 0.05, 0.66 + (i % 3) * 0.05, 0.62] });
  // hai bó rễ lớn hai bên vừa là dầm vừa là lan can, bện vào nhau
  for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const p = []; for (let i = 0; i <= 14; i++) { const z = SOUTH + 3 - (i * 57) / 14, a = i * 1.15 + j * 2.1; p.push([e * (4.35 + cos(a) * 0.36), 0.42 + sin(a) * 0.42 + (i === 0 || i === 14 ? -0.5 : 0), z, 0.3 + (j === 0 ? 0.1 : 0) + (i === 0 || i === 14 ? 0.25 : 0)]); } limb(k, SILVER, p, { n: 8, m: 4, damp: false, seed: j + 3 }); }
  for (let j = 0; j < 4; j++) limb(k, OLD, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [(-1.5 + j) * 2.2 + sin(i * 1.7 + j) * 0.5, -0.9 - sin(u * PI) * (2 + (j % 2)), SOUTH + 2 - u * 54, 0.55]; }), { n: 8, m: 3, damp: false, seed: j });
  for (let i = 0; i < 12; i++) for (const e of [-1, 1]) { const z = SOUTH - 1 - i * 4.4, s = i * 3 + e; if ((i + (e > 0 ? 1 : 0)) % 2) bloom(k, e * 4.35, 1.5, z, 1.15); else { limb(k, SILVER, [[e * 4.4, 0.6, z, 0.12], [e * 4.75, 1.25, z - 0.1, 0.08], [e * 4.5, 1.8, z + 0.1, 0.03]], { n: 5, damp: false }); puff(k, e * 4.6, 1.75, z, 1.1, 0.85); } if (i % 3 === 0) k.card('dây rủ', e * 4.7, -2.3, z + 0.4, 1.6, 2.4, { ry: PI / 2, t: sin(s) * 0.1 + 0.8 }); }
});
const BANK = model((k) => {
  for (let i = 0; i < 22; i++) { const x = -34 + i * 3.25; if (Math.abs(x) > 3.6) k.lump('boulder', x, -3.2, SOUTH + 1.4 + (i % 3) * 0.5, 2.6, 3.4 + (i % 4) * 0.2, 2, { rough: 0.5, seed: i, n: 2, t: [0.55, 0.62, 0.6] }); k.lump('boulder', x, -11, SOUTH + 1, 3, 8, 2.4, { rough: 0.5, seed: i + 40, n: 2, t: 0.36 }); }
  // hai cây gác cầu và cổng lá trên đầu cầu
  for (const e of [-1, 1]) { trunk(k, SILVER, e * 7.4, SOUTH + 3.4, 1.25, 11, { seed: e + 4, top: 0.8, lean: -e * 0.8 }); root(k, SILVER, e * 6.7, SOUTH + 3.2, e > 0 ? PI + 0.4 : -0.4, 2.4, 0.5, e + 2); root(k, SILVER, e * 8, SOUTH + 4, e > 0 ? 0.6 : PI - 0.6, 2.8, 0.5, e + 5); bloom(k, e * 6, 2.2, SOUTH + 4.4, 1.5); }
  for (const [x, z, r] of [[-13, 17, 1], [13.4, 18, 1.1], [-17, 12.4, 0.9], [17.4, 13, 0.85]]) { trunk(k, OLD, x, z, r, 9, { seed: x, top: r * 0.6 }); root(k, OLD, x, z, x > 0 ? 2.6 : 0.6, 2.4, r * 0.4, x); }
  for (let i = 0; i < 30; i++) { const a = i * 2.4, x = cos(a) * (6 + (i % 7) * 1.7), z = SOUTH + 4 + (i % 9) * 1.1; if (Math.abs(x) > 4.6) k.card(['dương xỉ', 'hoa rừng', 'hoa chuông', 'nấm sáng'][i % 4], x, 0, z, 0.8, 0.7); }
});
const POLE = (clothes) => model((k) => {      // cờ orc: vải đỏ rách, sọ thú; nếu Kael đã đuổi nhóm Bertram thì treo thêm áo trẻ con
  k.bar('log', [0, 0, 0], [0.1, 5.2, 0], 0.09, { top: 0.07 }); k.bar('log', [-1, 4.7, 0], [1.1, 4.8, 0], 0.06); k.box('#5a1512', 0, 2.7, 0.02, 1.5, 1.95, 0.04); for (const x of [-0.55, 0, 0.5]) k.box('#5a1512', x, 2.2 + x * 0.2, 0.02, 0.36, 0.55, 0.04); k.lump('#cfc4a4', 0.1, 5.3, 0, 0.24, 0.26, 0.24, { n: 1 }); for (const e of [-1, 1]) k.bar('#cfc4a4', [0.1 + e * 0.16, 5.35, 0], [0.1 + e * 0.6, 5.75, 0], 0.06, { top: 0.01 });
  k.box('#a99a72', 0, 3.4, 0.06, 0.6, 0.12, 0.02, { rz: 0.6 }); k.box('#a99a72', 0, 3.4, 0.06, 0.6, 0.12, 0.02, { rz: -0.6 });
  if (clothes) for (const [x, c] of [[-0.8, '#8fb0c8'], [0.85, '#d8a0a8'], [1.02, '#c8c08a']]) { k.box(c, x, 3.9 - Math.abs(x) * 0.1, 0.08, 0.34, 0.42, 0.03); for (const e of [-1, 1]) k.box(c, x + e * 0.22, 4.12, 0.08, 0.16, 0.14, 0.03, { rz: e * 0.4 }); }
});
const STAKES = model((k) => { for (let i = 0; i < 11; i++) { const x = -3.8 + i * 0.76; k.bar('log', [x, 0, 0.3], [x + sin(i) * 0.1, 1.5 + (i % 3) * 0.12, -0.55], 0.09, { top: 0.01 }); } for (const [y, z] of [[0.45, 0.05], [0.95, -0.2]]) k.bar('beam', [-4, y, z], [4, y + 0.05, z], 0.08); for (const x of [-2.6, 0.2, 2.9]) k.bar('beam', [x, 0, 0.9], [x, 0.9, -0.1], 0.07); });

// ------------------------------------------------------------ đất đồi, trời, sương
function ground() {
  const t = paint(64, 64, (c) => { const P = ['#2c3a2c', '#33432f', '#26332a', '#3a4a34', '#2f3a30']; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { c.fillStyle = P[Math.floor(Math.abs(sin(x * 127.1 + y * 311.7) * 43758.5)) % 5]; c.fillRect(x, y, 1, 1); } for (let i = 0; i < 60; i++) { c.fillStyle = ['#46583a', '#1f2a24'][i % 2]; c.fillRect((i * 29) % 64, (i * 47) % 64, 1, 2); } }, { wrap: true });
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 1 });
  const hill = new THREE.PlaneGeometry(190, 150, 76, 60).rotateX(-PI / 2), p = hill.attributes.position, uv = hill.attributes.uv, col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + NORTH - 75; p.setY(i, hillAt(x, z)); p.setZ(i, z); uv.setXY(i, x / 4, z / 4); const mud = Math.max(0, 1 - Math.abs(x + sin(z * 0.06) * 5) / 13), k = 0.75; col.push(k * (1 + mud * 0.55), k * (1 + mud * 0.05), k * (0.95 - mud * 0.15)); }
  hill.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hill.computeVertexNormals(); g.add(new THREE.Mesh(hill, m));
  const bank = new THREE.PlaneGeometry(150, 80, 1, 1).rotateX(-PI / 2).translate(0, -0.02, SOUTH + 40), q = bank.attributes; for (let i = 0; i < 4; i++) q.uv.setXY(i, q.position.getX(i) / 4, q.position.getZ(i) / 4); bank.setAttribute('color', new THREE.Float32BufferAttribute(Array(12).fill(1.15), 3)); const b = new THREE.Mesh(bank, m); b.receiveShadow = true; g.add(b);
  const cliff = new THREE.PlaneGeometry(190, 40, 40, 5), c = cliff.attributes.position, cc = []; for (let i = 0; i < c.count; i++) { const x = c.getX(i), y = c.getY(i) - 20; c.setXYZ(i, x, y + (y > -1 ? hillAt(x, NORTH) : 0), NORTH + (y > -1 ? 0 : sin(x * 0.7 + y) * 1.1 + 0.8)); const k = 0.5 + y / 60; cc.push(k, k * 1.05, k * 1.08); } cliff.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cliff.computeVertexNormals(); g.add(new THREE.Mesh(cliff, m));
  return g;
}
function sky() {
  const t = paint(8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); [[0, '#050a18'], [0.32, '#0b1730'], [0.46, '#1c2f4c'], [0.5, '#3a3f56'], [0.54, '#152033'], [1, '#04070c']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, 8, 256); }, { soft: true });
  const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); dome.renderOrder = -5; g.add(dome);
  const pos = []; for (let i = 0; i < 420; i++) { const a = i * 2.39996, y = 0.06 + ((i * 53) % 100) / 110, r = Math.sqrt(1 - y * y); pos.push(cos(a) * r * 285, y * 285, sin(a) * r * 285); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.add(new THREE.Points(s, new THREE.PointsMaterial({ color: '#cfe0ff', size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })));
  const moon = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshBasicMaterial({ map: paint(48, 48, (c) => { c.fillStyle = '#e9f2f4'; c.fillRect(0, 0, 48, 48); for (const [x, y, r] of [[14, 16, 5], [30, 12, 3], [27, 29, 7], [12, 33, 3], [37, 24, 3]]) { c.fillStyle = '#c9d8df'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }), fog: false, toneMapped: false })), halo = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), add({ map: glow('150,190,220', 0.6) })); halo.position.z = -0.5; moon.add(halo, disc); g.add(moon); g.moon = moon; return g;
}

// ------------------------------------------------------------ đạo quân trên đồi
/** n con cùng một tờ hình, xếp trên sườn đồi. U dùng chung: uFlow (dồn xuống bao nhiêu mét), uRoar (gầm, nhảy), uSweep (ánh sáng đã quét tới z nào), uMarch (đang chạy). */
function horde(U, sheet, px, n, seed, tint) {
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(80 * px, 80 * px).translate(0, 33 * px, 0); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv; g.attributes.normal = pl.attributes.normal;
  const at = []; for (let i = 0; i < n; i++) { const a = (i * 0.61803 + seed * 0.37) % 1, b = (i * 0.75488 + seed * 0.21) % 1, wide = 13 + b * 38; at.push((a * 2 - 1) * wide, b, (i * 0.5698 + seed) % 1, 0.92 + ((i * 7) % 10) / 45); }
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = n;
  const m = new THREE.MeshBasicMaterial({ map: tex(`anim8/${sheet}.png`), alphaTest: 0.5, side: THREE.DoubleSide, color: tint, toneMapped: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iAt; uniform float uT, uFlow, uRoar, uSweep, uMarch; varying float vLit; varying float vDie; ${HILL}`)
      .replace('#include <uv_vertex>', /* glsl */`float move = step(0.5, uMarch), fr = floor(mod(uT * mix(7.0, 11.0, move) + iAt.z * 12.0, 12.0)); vMapUv = vec2((uv.x + fr) / 12.0, 1.0 - (move * 8.0 + 1.0 - uv.y) / 24.0);`)
      .replace('#include <begin_vertex>', /* glsl */`float len = ${(NORTH - TOP).toFixed(1)}, along = mod(iAt.y * len + uFlow * (0.85 + iAt.z * 0.3), len); vec3 at = vec3(iAt.x * (0.55 + 0.45 * (1.0 - along / len) + 0.1), 0.0, ${TOP.toFixed(1)} + along - 1.2);
        float hop = abs(sin(uT * 7.0 + iAt.z * 30.0)) * uRoar * 0.45; at.y = hillAt(at.x, at.z) + hop;
        vDie = at.z - uSweep; float gone = step(1.5, vDie); vec3 transformed = position * iAt.w * (1.0 - gone) + at; vLit = 0.55 + 0.9 * step(0.62, fract(iAt.z * 7.0)) * (0.8 + 0.2 * sin(uT * 9.0 + iAt.z * 40.0)) + uRoar * 0.25;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit; varying float vDie;').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.rgb *= mix(vec3(0.34, 0.42, 0.62), vec3(1.5, 0.86, 0.46), clamp(vLit - 0.5, 0.0, 1.0)) * vLit; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.6, 2.2, 2.1), smoothstep(-5.0, 1.5, vDie));');
  };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
/** Đuốc: mỗi đốm lửa đi theo đúng luật di chuyển của đám quân. */
function torches(U, n) {
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1.15, 1.5); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv;
  const at = []; for (let i = 0; i < n; i++) { const b = (i * 0.75488) % 1; at.push((((i * 0.61803) % 1) * 2 - 1) * (13 + b * 42), b, (i * 0.5698) % 1, 0.8 + ((i * 7) % 10) / 18); }
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 iAt; uniform float uT, uFlow, uRoar, uSweep, uWind; varying vec2 vP; varying float vS; ${HILL}
    void main() { float len = ${(NORTH - TOP).toFixed(1)}, along = mod(iAt.y * len + uFlow * (0.85 + iAt.z * 0.3), len); vec3 at = vec3(iAt.x * (0.65 + 0.45 * (1.0 - along / len)), 0.0, ${TOP.toFixed(1)} + along - 1.0); at.y = hillAt(at.x, at.z) + 2.3 + abs(sin(uT * 7.0 + iAt.z * 30.0)) * uRoar * 0.6;
      float gone = step(0.0, at.z - uSweep); vS = iAt.z; vP = uv * 2.0 - 1.0; vec3 p = position * iAt.w * (1.0 - gone) * (0.9 + 0.15 * sin(uT * 13.0 + iAt.z * 50.0)); p.x += (uv.y) * uWind * 1.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(at + p, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec2 vP; varying float vS; void main() { vec2 q = floor((vP * 0.5 + 0.5) * 14.0) / 14.0 * 2.0 - 1.0; float body = 1.0 - length(vec2(q.x * (2.3 + q.y * 1.6), (q.y + 0.25) * 1.25)), halo = max(0.0, 1.0 - length(vP)); vec3 c = mix(vec3(1.0, 0.2, 0.02), vec3(1.0, 0.62, 0.2), smoothstep(0.1, 0.65, body)) * smoothstep(0.0, 0.12, body) * 0.5 + vec3(1.0, 0.3, 0.05) * halo * halo * 0.16; gl_FragColor = vec4(c, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; return o;
}

/** Rừng thông tối hai bên sườn đồi và trên sống đồi, làm khung cho biển đuốc. */
function pines() {
  const t = paint(32, 64, (c) => { for (let i = 0; i < 6; i++) { const y = 6 + i * 9, w = 5 + i * 4; for (let j = 0; j < 11; j++) { const q = Math.round((w * j) / 11) + (j % 3 === 2 ? 1 : 0); c.fillStyle = ['#142420', '#1a2f29', '#0e1a18'][(j + i) % 3]; c.fillRect(16 - q, y + j, q * 2, 1); c.fillStyle = '#25453c'; c.fillRect(16 - q, y + j, 2, 1); } } c.fillStyle = '#1a1512'; c.fillRect(15, 58, 3, 6); });
  const n = 330, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(5, 10).translate(0, 4.6, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: true, color: '#c8d8ff' }), n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { if (i >= 210) { const k = 1 + ((i * 7) % 10) / 9, x = ((i * 0.61803) % 1 - 0.5) * 120, z = SOUTH + 17 + ((i * 0.75488) % 1) * 34; m.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, 0, z)); continue; } const top = i % 4 === 0, e = i % 2 ? 1 : -1, d = (i * 0.61803) % 1, z = top ? -158 - (i % 7) : NORTH - 5 - d * 112, x = top ? ((i * 0.75488) % 1 - 0.5) * 170 : e * (30 + d * 27 + ((i * 0.5698) % 1) * 30), k = 0.75 + ((i * 7) % 10) / 14; m.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, hillAt(x, z), z)); }
  // đèn trong thành Sylvalen lấp ló sau hàng cây bờ nam
  const at = []; for (let i = 0; i < 90; i++) at.push(((i * 0.61803) % 1 - 0.5) * 100, 1.5 + ((i * 0.75488) % 1) * 13, SOUTH + 24 + (i % 9) * 3); const lamps = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), new THREE.PointsMaterial({ map: glow('190,255,225', 1), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.add(lamps);
  m.frustumCulled = false; return m;
}

// ------------------------------------------------------------ phép của Vua Caelor
/** Rễ sáng như mạch máu bò trên mặt đất, lan dần về phía bắc tới uVein. deck: trên mặt cầu; không thì trên sườn đồi. */
function veins(U, deck) {
  const g = deck ? new THREE.PlaneGeometry(8, 54, 1, 1).rotateX(-PI / 2).translate(0, 0.03, -15) : new THREE.PlaneGeometry(170, 146, 76, 60).rotateX(-PI / 2), p = g.attributes.position; if (!deck) for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + NORTH - 73; p.setXYZ(i, p.getX(i), hillAt(p.getX(i), z) + 0.22, z); }
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`uniform float uT, uVein, uFade; varying vec3 vW; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vW.xz; if (p.y < uVein) discard; float w = (n(p * 0.16) - 0.5) * 11.0 + (n(p * 0.5) - 0.5) * 3.0, w2 = (n(p * 0.12 + 9.0) - 0.5) * 16.0 + (n(p * 0.6 + 3.0) - 0.5) * 2.4;
        float a = abs(fract((p.x + w) / ${deck ? '2.6' : '9.0'}) - 0.5) * ${deck ? '2.6' : '9.0'}, b = abs(fract((p.x * 0.6 + p.y * 0.5 + w2) / ${deck ? '4.4' : '14.0'}) - 0.5) * ${deck ? '4.4' : '14.0'}, r = ${deck ? '0.09' : '0.3'};
        float line = max(smoothstep(r, 0.0, a), smoothstep(r * 0.8, 0.0, b)), soft = max(smoothstep(r * 5.0, 0.0, a), smoothstep(r * 4.0, 0.0, b)) * 0.28, tip = smoothstep(16.0, 0.0, p.y - uVein), pulse = 0.65 + 0.35 * sin(p.y * 0.35 + uT * 6.0);
        gl_FragColor = vec4((vec3(0.62, 1.0, 0.86) * line + vec3(0.2, 0.75, 0.6) * soft) * (pulse + tip * 1.6) * uFade * ${deck ? '1.2' : '1.7'}, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.frustumCulled = false; return o;
}
/** Vòng lá bạc mở ra trên trời: ba vành xoay ngược nhau. */
function sigil() {
  const ring = (r0, n, rune) => paint(512, 512, (c) => {
    c.translate(256, 256); c.strokeStyle = '#eafff8'; c.fillStyle = '#eafff8'; for (const [r, w] of [[r0, 4], [r0 - 9, 1.5], [r0 * 0.8, 2]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * PI * 2); c.translate(0, -r0 * 0.9); if (rune) { c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 8); c.lineTo((i % 3) * 4 - 4, -9); c.lineTo(6, 6 - (i % 4) * 4); c.stroke(); } else { c.beginPath(); c.moveTo(0, r0 * 0.1); c.quadraticCurveTo(r0 * 0.075, 0, 0, -r0 * 0.1); c.quadraticCurveTo(-r0 * 0.075, 0, 0, r0 * 0.1); c.fill(); } c.restore(); }
  }, { soft: true });
  const g = new THREE.Group(), R = [ring(250, 28, false), ring(182, 26, true), ring(116, 14, false)].map((map, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), add({ map, color: ['#a8ffe6', '#dffff6', '#8ff0d8'][i], opacity: 0 })); m.position.y = -i * 2.5; g.add(m); return m; });
  g.rings = R; const core = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-PI / 2), add({ map: glow('150,255,225', 0.55), opacity: 0 })); g.add(core); g.core = core; return g;
}
/** Lá bạc trút xuống sườn đồi như mưa kiếm. */
function rain(U, n = 1500) {
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(0.16, 2.6); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv; const at = []; for (let i = 0; i < n; i++) at.push((i * 0.61803) % 1, (i * 0.75488) % 1, (i * 0.5698) % 1); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 iAt; uniform float uT, uRain; varying vec2 vP; varying float vA; ${HILL}
    void main() { float z = mix(${TOP.toFixed(1)}, ${NORTH.toFixed(1)}, iAt.y), x = (iAt.x * 2.0 - 1.0) * 62.0, base = hillAt(x, z), f = fract(iAt.z - uT * 1.35 * (0.8 + iAt.x * 0.4)); vP = uv; vA = uRain * smoothstep(1.0, 0.85, f); float s = 1.0 + (${NORTH.toFixed(1)} - z) * 0.012; gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(x + f * 4.0, base + f * 46.0, z) + position * vec3(s, s, 1.0), 1.0); }`,
    fragmentShader: 'varying vec2 vP; varying float vA; void main() { float d = 1.0 - abs(vP.x * 2.0 - 1.0) / max(0.05, sin(vP.y * 3.1416)); if (d < 0.0) discard; gl_FragColor = vec4(vec3(0.7, 1.0, 0.92) * vA * (0.5 + d * 1.2), 1.0); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
/** Cây non màu bạc mọc lên ở chỗ từng tên orc đứng, sau khi ánh sáng quét qua. */
function saplings(U, n = 620) {
  const t = paint(40, 64, (c) => {      // cây bạch dương non: thân mảnh rẽ nhánh, bốn năm chùm lá lệch nhau, sáng ở trên tối ở dưới
    const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, twig = (x, y, X, Y) => { for (let i = 0; i <= 12; i++) px(Math.round(x + ((X - x) * i) / 12), Math.round(y + ((Y - y) * i) / 12), 1, 2, '#7e8b8c'); };
    px(19, 22, 2, 42, '#7e8b8c'); px(20, 22, 1, 42, '#c3cfce'); for (const y of [30, 39, 47, 55]) px(19, y, 1, 1, '#38464a'); twig(19, 40, 9, 27); twig(20, 35, 31, 22); twig(19, 46, 29, 36); twig(20, 26, 17, 12);
    for (const [x, y, r] of [[9, 25, 7], [31, 21, 7], [28, 34, 5], [15, 33, 5], [20, 18, 9], [17, 8, 6]]) for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt(i / 70) * r, X = Math.round(x + cos(a) * q * 1.1), Y = Math.round(y + sin(a) * q * 0.8), up = (Y - y) / r + cos(a) * 0.3; if ((i * 7) % 9 < 7) px(X, Y, 1 + (i % 2), 1, up < -0.35 ? '#e6f6f3' : up < 0.1 ? '#b4d3d0' : up < 0.45 ? '#7fa9ab' : '#53797f'); }
  });
  const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2.3, 3.7).translate(0, 1.8, 0); g.index = pl.index; g.attributes.position = pl.attributes.position; g.attributes.uv = pl.attributes.uv; g.attributes.normal = pl.attributes.normal; const at = []; for (let i = 0; i < n; i++) { const b = (i * 0.75488) % 1; at.push((((i * 0.61803) % 1) * 2 - 1) * (13 + b * 38), TOP + b * (NORTH - TOP) - 1.5, (i * 0.5698) % 1, 0); } g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.instanceCount = n;
  const m = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iAt; uniform float uSweep, uT; ${HILL}`).replace('#include <begin_vertex>', 'float gr = clamp((iAt.y - uSweep - 2.0) / 16.0 - iAt.z * 0.4, 0.0, 1.0); gr = gr * (2.0 - gr); vec3 transformed = position * gr * (0.6 + iAt.z * 0.95); transformed.x += sin(uT * 1.3 + iAt.z * 20.0) * 0.05 * position.y; transformed += vec3(iAt.x, hillAt(iAt.x, iAt.y) - 0.05, iAt.y);'); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor.rgb *= vec3(0.3, 0.46, 0.55);'); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

export class Arena {
  /** root: nhóm của phòng (gốc toạ độ ở mặt cầu). o: {clothes, stakes}. */
  constructor(root, o) {
    this.root = root; this.t = 0;
    const U = this.U = { uT: { value: 0 }, uFlow: { value: 0 }, uRoar: { value: 0 }, uSweep: { value: 900 }, uMarch: { value: 0 }, uWind: { value: 0 }, uVein: { value: 900 }, uFade: { value: 1 }, uRain: { value: 0 } };
    this.sky = sky(); root.add(this.sky, ground(), pines(), BRIDGE(), BANK()); root.traverse((q) => { if (q.isMesh && q.material.isMeshStandardMaterial) q.receiveShadow = true; });
    root.add(horde(U, 'goblin', 0.0254, 300, 1, '#ffffff'), horde(U, 'orc', 0.0432, 260, 2, '#ffffff'), horde(U, 'orc_axe', 0.03, 200, 3, '#ffffff'), horde(U, 'orc_chief', 0.05, 24, 4, '#ffffff'), this.torch = torches(U, 330));
    const pole = POLE(o.clothes); this.poles = [[-9, -46, 0.05], [8, -48, -0.05], [-20, -62, 0.1], [21, -60, -0.08], [-5, -78, 0], [12, -92, 0.06], [-30, -90, 0.1], [33, -98, -0.1]].map(([x, z, rz]) => { const m = pole(); m.position.set(x, hillAt(x, z), z); m.rotation.z = rz; root.add(m); return m; });
    this.veins = [veins(U, true), veins(U, false)]; for (const v of this.veins) { v.visible = false; root.add(v); }
    this.sigil = sigil(); this.sigil.position.set(0, 52, -112); this.sigil.visible = false; root.add(this.sigil);
    this.rain = rain(U); this.rain.visible = false; root.add(this.rain, this.trees = saplings(U)); this.trees.visible = false;
    // bức màn sáng ở mép quét
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(190, 34).translate(0, 17, 0), add({ map: paint(4, 64, (c) => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(190,255,235,0)'); g.addColorStop(0.6, 'rgba(170,255,230,0.22)'); g.addColorStop(1, 'rgba(240,255,250,0.95)'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); }, { soft: true }) })); this.wall.visible = false; this.wall.renderOrder = 5; root.add(this.wall);
    // sương trong khe vực
    const f = glow('120,150,170', 0.5); this.mist = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 26).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: f, transparent: true, opacity: 0.6, depthWrite: false, fog: false })); m.position.set(((i * 37) % 90) - 45, -3.4 - (i % 4) * 1.6, -36 + ((i * 17) % 44)); m.userData.x = m.position.x; m.renderOrder = 1; root.add(m); return m; });
    if (o.stakes) { this.stakes = STAKES(); this.stakes.position.set(0, 0, -12); root.add(this.stakes); }
    this.fires = [];
  }
  /** Lan can bắt lửa ở (x, z). */
  burn(x, z) { if (this.fires.length > 5) return; const m = FLAME(); m.position.set(x, 0.75, z); this.root.add(m); this.fires.push(m); }
  douse() { for (const m of this.fires) m.removeFromParent(); this.fires = []; }
  /** Mặt trăng lên: k từ 0 (vừa ló trên đồi) tới 1 (đỉnh cây). */
  moon(k) { const a = 0.16 + k * 0.72; this.sky.moon.position.set(70 - k * 62, sin(a) * 235, -cos(a) * 235); this.sky.moon.lookAt(this.root.position.x, this.root.position.y, this.root.position.z); }
  update(dt) {
    this.t += dt; const U = this.U; U.uT.value = this.t; if (U.uMarch.value > 0.5) U.uFlow.value += dt * 5.2;
    for (const [i, m] of this.mist.entries()) m.position.x = m.userData.x + sin(this.t * 0.09 + i) * 9;
    for (const [i, m] of this.fires.entries()) m.scale.y = 1 + sin(this.t * 11 + i * 2) * 0.16;
    if (this.sigil.visible) this.sigil.rings.forEach((r, i) => { r.rotation.y = this.t * [0.22, -0.4, 0.7][i]; });
  }
}
const FLAME = model((k) => { for (const a of [0, 0.8, 1.6, 2.4]) k.at(0, 0, 0, a, () => k.card('fire', 0, 0, 0, 1.1, 1.5)); k.light?.(0, 0.8, 0, 7, 1.7, [1, 0.62, 0.28, 1]); });
