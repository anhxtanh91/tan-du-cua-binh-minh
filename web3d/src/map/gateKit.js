// Vật chặn đường theo cốt truyện, đều là vật thường của F2: vật nào mang khoá `n` thì chỉ có mặt khi vùng n (zones.js) còn khoá.
// settleGates đặt sẵn các chốt lên bản đồ một lần; gates.js lo ẩn hiện, va chạm, người canh. Ở đây còn có đồ của nhiệm vụ mở đường (roads.js).
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';
import { shared, tex, crispSprite } from '../materials.js';
import { zoneAt } from './zones.js';

/** Hàm dựng, nhập vào bảng BUILD của props.js. */
export const GATE_KIT = {
  'cầu gãy': (k) => {
    k.bridge = true;      // gác theo mặt bờ như cây cầu nó thay chỗ
    for (const e of [-1, 1]) {
      for (const [x, y, a] of [[3.05, 0.1, 0.12], [2.35, 0.24, 0.2], [1.7, 0.3, -0.06]]) { k.box('rock', e * x, y - 1.3, 0, 0.7, 1.4, 2.2, { rz: e * -a, t: 0.92 }); if (x > 2) for (const z of [-1, 1]) k.box('rock', e * x, y, z * 0.98, 0.7, 0.55, 0.28, { rz: e * -a, t: 0.98 }); }
      k.lump('rock', e * 1.25, -0.05, 0.4, 0.4, 0.34, 0.5, { rough: 0.6, seed: 3 + e, t: 0.85 }); k.lump('rock', e * 1.2, -0.15, -0.6, 0.45, 0.4, 0.4, { rough: 0.6, seed: 6 + e, t: 0.8 });
      for (const z of [-1, 1]) k.box('rock', e * 3.4, -0.4, z * 1.03, 0.44, 1.35, 0.44, { t: 1.05 });
    }
    for (const [x, z, r] of [[0.3, 0.3, 0.6], [-0.5, -0.5, 0.5], [0.1, 1.5, 0.42], [-0.3, -1.6, 0.4]]) k.lump('rock', x, -0.75, z, r, r * 0.8, r, { rough: 0.6, seed: r * 20, t: 0.75 });
  },
  'đá hộc': (k) => { for (const [x, y, z, a] of [[-0.45, 0, 0, 0.1], [0.45, 0, 0.05, -0.15], [0, 0, 0.55, 0.05], [0, 0.42, 0.15, 0.3]]) k.box('pale', x, y, z, 0.8, 0.42, 0.5, { ry: a, t: 0.95 }); },
  'dây chão': (k) => { for (let i = 0; i < 4; i++) k.lathe('#b99a62', 0, i * 0.13, 0, [[0.28, 0], [0.5, 0], [0.55, 0.07], [0.5, 0.14], [0.28, 0.14]], { n: 14, t: 0.8 + (i % 2) * 0.15 }); },
  'hòm đinh': (k) => { k.crate(0, 0, 0, 0.75, 0.2); for (let i = 0; i < 7; i++) k.box('#8d949c', -0.2 + (i % 4) * 0.13, 0.75, -0.12 + (i % 3) * 0.12, 0.05, 0.16, 0.05, { rz: (i % 3) - 1 }); },
  'đèn tắt': (k) => { k.box('rock', 0, 0, 0, 0.7, 0.3, 0.7, { t: 0.8 }); k.bar('log', [0, 0.3, 0], [0, 2, 0], 0.08); k.box('#3a3f46', 0, 1.95, 0, 0.42, 0.5, 0.42); k.lathe('#2b2f35', 0, 2.45, 0, [[0.36, 0], [0.05, 0.3]], { n: 4 }); },
  'hòm ấn': (k) => { k.box('plank', 0, 0, 0, 0.9, 0.42, 0.55, { grain: 1, t: 0.7 }); k.box('plank', 0, 0.42, 0, 0.94, 0.16, 0.6, { grain: 1, t: 0.85 }); k.box('#cfd8e0', 0, 0.3, 0.29, 0.2, 0.2, 0.05); },
  'thùng nổ': (k) => { k.lathe('#8d3b2c', 0, 0, 0, [[0.3, 0], [0.38, 0.35], [0.38, 0.55], [0.3, 0.9], [0, 0.9]], { n: 12 }); for (const y of [0.2, 0.66]) k.lathe('#3a3f46', 0, y, 0, [[0.38, 0], [0.4, 0.04], [0.38, 0.09]], { n: 12 }); k.bar('#d8c48a', [0, 0.9, 0], [0.12, 1.15, 0.05], 0.025); },
  'ngòi nổ': (k) => { for (const [x, z] of [[-0.45, 0], [0.45, 0.05], [0, -0.5]]) k.lathe('#8d3b2c', x, 0, z, [[0.3, 0], [0.38, 0.35], [0.38, 0.55], [0.3, 0.9], [0, 0.9]], { n: 12 }); k.bar('#d8c48a', [0, 0.9, 0], [0.5, 0.05, 1.4], 0.03); },
  'cờ đen': (k) => { k.bar('log', [0, 0, 0], [0, 3.1, 0], 0.07); k.slab('cloth', [[0.05, 0], [1.3, 0.12], [1.05, 0.5], [1.35, 0.95], [0.05, 1.1]], 0, 0.04, { y: 1.9, t: '#3a2348' }); k.lump('rock', 0, 0.05, 0, 0.4, 0.25, 0.4, { rough: 0.5, t: 0.7 }); },
};

// ------------------------------------------------------------ sương
export const FOG = 'sương:chắn', PERSON = 'người:';
const LONG = 24;
let mist;
function puff() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128;
  for (let i = 0; i < 26; i++) { const r = 14 + ((i * 37) % 22), a = i * 2.4, d = (i / 26) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.8, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Một dải sương dài 24 m theo x: nhiều cụm mờ chồng lên nhau, trôi rất chậm. Cụm nào cũng quay mặt về phía nam dù dải xoay hướng nào. */
export function buildFog() {
  mist ??= (() => {
    const mat = new THREE.MeshLambertMaterial({ map: puff(), color: '#dfe8ea', transparent: true, opacity: 0.34, depthWrite: false });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = shared.uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <project_vertex>', `
        vec4 at = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float size = length((instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz) * length(modelMatrix[1].xyz), ph = fract(at.x * 0.37 + at.z * 0.71) * 6.28;
        vec4 mvPosition = viewMatrix * vec4(at.xyz + transformed * size + vec3(sin(uTime * 0.22 + ph) * 1.6, sin(uTime * 0.3 + ph * 2.0) * 0.25, 0.0), 1.0);
        gl_Position = projectionMatrix * mvPosition;`);
    };
    const geo = new THREE.PlaneGeometry(1, 0.55).translate(0, 0.2, 0).rotateX(-0.35), r = (i, q) => { const v = Math.sin((i + 3) * q) * 43758.5; return v - Math.floor(v); }, M = [];
    for (let k = 0, i = 0; k < 10; k++) for (const o of [-6, -2, 2, 6]) { i++; const s = 7 + r(i, 3.1) * 5; M.push(new THREE.Matrix4().makeScale(s, s, 1).setPosition(((k + r(i, 1.7)) / 10 - 0.5) * LONG, 0.4, o + (r(i, 2.3) - 0.5) * 4)); }
    return { mat, geo, M };
  })();
  const make = () => { const g = new THREE.Group(), m = new THREE.InstancedMesh(mist.geo, mist.mat, mist.M.length); mist.M.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; m.renderOrder = 6; g.add(m); return g; };
  return { make, cols: [], lights: [], fog: true, box: new THREE.Box3(new THREE.Vector3(-LONG / 2, 0, -3), new THREE.Vector3(LONG / 2, 2.4, 3)) };
}

// ------------------------------------------------------------ người canh
/** Hướng 0..7 của bảng anim8 khi quay góc r (độ), 0 là quay mặt về phía nam. */
export const dirOf = (r) => ((Math.round(-r / 45) % 8) + 8) % 8;
const bodies = new Map();
/** Hình đứng của một người (bảng anim8 12 x 16 ô), cho F2; lúc chơi thì gates.js thay bằng người biết quay mặt, nói chuyện. */
export function standing(sheet, dir = 0, tint) {
  const id = `${sheet}|${tint ?? ''}`;
  if (!bodies.has(id)) bodies.set(id, { mat: new THREE.MeshLambertMaterial({ map: tex(`anim8/${sheet}.png`), alphaTest: 0.5, side: THREE.DoubleSide, ...(tint ? { color: new THREE.Color(...tint.slice(0, 3)) } : {}) }), geo: [] }), bodies.get(id).mat.onBeforeCompile = (s) => { s.fragmentShader = crispSprite(s.fragmentShader); };
  const b = bodies.get(id);
  if (!b.geo[dir]) { const g = b.geo[dir] = new THREE.PlaneGeometry(2.24, 2.24).translate(0, 0.945, 0), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) / 12, 1 - (dir + 1 - uv.getY(i)) / 16); }
  const m = new THREE.Mesh(b.geo[dir], b.mat); m.castShadow = true; m.scale.x = mirror.k;
  return m;
}
export function buildPerson(id) {
  const sheet = id.slice(PERSON.length);
  return { make: () => new THREE.Group().add(standing(sheet)), cols: [], lights: [], person: sheet, box: new THREE.Box3(new THREE.Vector3(-0.45, 0, -0.35), new THREE.Vector3(0.45, 1.95, 0.35)) };
}

// ------------------------------------------------------------ đặt sẵn lên bản đồ
/** Chốt ở đầu cầu: [chỗ gần cây cầu, vùng bị chặn, vật chắn, người canh, cầu gãy nhịp giữa]. Vật chắn đứng ở đầu cầu phía vùng thấp hơn. */
const BRIDGES = [
  [92.5, 33.1, 3, [], '', true],
  ...[[596, -558], [607, -631], [472, 84], [1028, -963], [1056, -975]].map(([x, z]) => [x, z, 5, ['tường ván', 'cọc nhọn'], 'aurelia']),
  [1302, -1521, 6, ['sạt lở 9']], [2661, -959, 7, ['tường ván', 'cọc nhọn'], 'aethelport'],
];
/** Dãy đá lấp chỗ hở: [x0, z0, x1, z1, vùng bị chặn]. */
const ROCKS = [[1184, -1190, 1264, -1190, 6], [1786, 8, 1786, 60, 6], [1294, -1612, 1294, -1650, 6], [2639, -1702, 2639, -1735, 7]];
/** Dải sương: [các điểm, vùng bị chặn]. */
const MISTS = [[[[-166, -390], [-44, -392], [-4, -384], [68, -356], [130, -340]], 4], [[[177, -446], [184, -471], [188, -500]], 4], [[[287, -780], [293, -803], [296, -830]], 4], [[[404, -1420], [423, -1451], [430, -1500]], 4]];
/** Rào phía bắc làng, chừa cổng cho con đường. */
const FENCE = { z: -62, x0: 46, x1: 118, gate: 66, half: 2.6 };

/** Đặt các chốt lên bản đồ, một lần cho mỗi bản đồ (khoá JSON `gates`). */
export function settleGates(d) {
  const was = d.objects ?? [], out = [], DEG = 180 / Math.PI;
  const put = (p, x, z, r = 0, n = 0, more = {}) => out.push({ p: p.includes(':') ? p : `xây:${p}`, x, z, g: 0, dy: 0, r: (Math.round(r * 10) / 10 + 360) % 360, s: 1, ...(n ? { n } : {}), ...more });
  // rào bắc làng: rào còn đó khi cổng đã mở
  const F = FENCE;
  for (const [a, b] of [[F.x0, F.gate - F.half], [F.gate + F.half, F.x1]]) { const n = Math.ceil((b - a) / 4), s = (b - a) / n / 4; for (let i = 0; i < n; i++) put('tường cọc', a + (i + 0.5) * 4 * s, F.z, 0, 0, { s }); }
  put('cổng gỗ', F.gate, F.z);
  for (const e of [-1, 1]) { put('tường ván', F.gate + e * 1.3, F.z + 0.2, 0, 2, { s: 0.65 }); put('đuốc', F.gate + e * 3.6, F.z + 1.4, 0, 2); put(`${PERSON}guard${e < 0 ? 1 : 2}`, F.gate + e * 3.2, F.z + 1.8, 0, 2, { w: e < 0 ? 'bắc 1' : 'bắc 2' }); }
  // chốt ở đầu cầu; bản đồ không có cây cầu ấy thì thôi, dưới sông vẫn không qua được
  for (const [bx, bz, n, stuff, who, broken] of BRIDGES) {
    const far = (q) => Math.hypot(q.x - bx, q.z - bz), o = was.filter((q) => /cầu (đá|gỗ)/.test(q.p) && far(q) < 25).sort((a, b) => far(a) - far(b))[0];
    if (!o) continue;
    const r = o.r ?? 0, s = o.s ?? 1, a = r / DEG, dx = Math.cos(a), dz = -Math.sin(a), k = zoneAt(o.x + dx * 9 * s, o.z + dz * 9 * s) === n ? -1 : 1, L = 3.7 * s, at = (l, side = 0) => [o.x + dx * k * l - dz * side, o.z + dz * k * l + dx * side];
    if (broken) put('cầu gãy', o.x, o.z, r, n, { s, dy: o.dy ?? 0 });
    if (stuff[0]) put(stuff[0], ...at(L + 0.6), r + 90, n); if (stuff[1]) put(stuff[1], ...at(L + 2.2), r + 90, n);
    if (who) for (const e of [-1, 1]) put(`${PERSON}guard${e < 0 ? 1 : 2}`, ...at(L + 3.8, e * 2.2 * s), Math.atan2(dx * k, dz * k) * DEG, n, { w: who });
  }
  for (const [x0, z0, x1, z1, n] of ROCKS) { const L = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(L / 8.4), r = -Math.atan2(z1 - z0, x1 - x0) * DEG; for (let i = 0; i < k; i++) put(i % 3 === 1 ? 'sạt lở 9' : 'dãy đá 8', x0 + ((x1 - x0) * (i + 0.5)) / k, z0 + ((z1 - z0) * (i + 0.5)) / k, r, n); }
  for (const [line, n] of MISTS) for (let i = 1; i < line.length; i++) { const [[a, b], [c, e]] = [line[i - 1], line[i]], L = Math.hypot(c - a, e - b), k = Math.max(1, Math.round(L / LONG)), r = -Math.atan2(e - b, c - a) * DEG; for (let j = 0; j < k; j++) put(FOG, a + ((c - a) * (j + 0.5)) / k, b + ((e - b) * (j + 0.5)) / k, r, n); }
  return { ...d, gates: 1, objects: [...was, ...out] };
}
