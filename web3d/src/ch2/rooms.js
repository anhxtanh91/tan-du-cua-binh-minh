// Các phòng trong nhà của Chương 2: đỉnh hải đăng, phòng lưu trữ, kho ngầm dưới chân dốc và hang ven biển. Phòng nhỏ, ngoài phòng đen tuyền.
// Mỗi phòng là một vùng riêng (ZONE_OFFSETS trong ch1/peacehaven.js). Toạ độ trong tệp này tính từ giữa phòng, camera nhìn từ +z.
import * as THREE from 'three';
import { Color, Node3D, OmniLight3D, Vector3 } from '../ch1/gd.js';
import { customLambert } from '../bake.js';
import { wantSoi } from '../engine/soi.js';
import { Props, buildProp } from '../map/props.js';
import { GOLD, IRON, TOWN } from '../map/town.js';

const PI = Math.PI, COPPER = '#a8683c', LEAD = '#646b75', DARK = '#08070b';
export const model = (f) => { let m; return () => { if (!m) { const k = new Props(); f(k); m = k.build(); } return m.make(); }; };
export const prop = (id) => buildProp(TOWN + id).make();
/** Vũng loang trên sàn: các hình tròn [x, z, r] chảy nhập vào nhau, mép lượn, mặt sẫm và soi bóng. col: màu lòng vũng, rim: màu mép mỏng, glow: tự phát sáng nhẹ (dầu Lam Ngọc). */
function puddle(blobs, col, rim, glow = 0) {
  const x0 = Math.min(...blobs.map(([x, , r]) => x - r)) - 0.4, x1 = Math.max(...blobs.map(([x, , r]) => x + r)) + 0.4, z0 = Math.min(...blobs.map(([, z, r]) => z - r)) - 0.4, z1 = Math.max(...blobs.map(([, z, r]) => z + r)) + 0.4;
  const at = blobs.map(([x, z, r]) => `d += exp(-6.0 * (length(p - vec2(${x.toFixed(2)}, ${z.toFixed(2)})) - ${r.toFixed(2)}));`).join(' ');
  const m = customLambert({ uCol: { value: new THREE.Color(col) }, uRim: { value: new THREE.Color(rim) } }, /* glsl */`
    vec2 p = floor(vUv0 * 28.0) / 28.0; float d = 0.0; ${at}
    d = -log(d) / 6.0 + (vnoise(p * 2.1 + 4.0) - 0.5) * 0.34 + (vnoise(p * 6.0) - 0.5) * 0.1;
    if (d > 0.0) discard;
    float edge = smoothstep(-0.2, 0.0, d), swirl = vnoise(p * 2.6 + vec2(uTime * 0.05, vnoise(p * 1.7 - uTime * 0.04) * 2.0));
    vec3 c = uCol * (0.75 + 0.5 * swirl);
    c = mix(c, uRim, edge * 0.55 + step(0.72, swirl) * 0.12);
    diffuseColor = vec4(c, mix(0.94, 0.72, edge)); emis = c * ${glow.toFixed(2)}; gSoi = 0.72 * (1.0 - edge * 0.6); gSoiRough = 0.35;`, { transparent: true });
  m.depthWrite = false;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, 0.016, (z0 + z1) / 2), P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), 1 - P.getZ(i));      // vUv0 = (x, z) trong phòng
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}
export const rocks = (k, list, t = 0.6) => list.forEach(([x, y, z, r, h = r], i) => k.lump('boulder', x, y, z, r, h, r * 0.9, { rough: 0.5, seed: i + 3, n: 2, t: t * (0.88 + (i % 3) * 0.1) }));
/** Bốn bức tường thấp quanh phòng chữ nhật, mặt trước để hở. */
export const shell = (k, w, d, h, floor, wall, t = 0.8) => { k.box(floor, 0, -0.3, 0, w, 0.3, d, { t }); k.box(wall, 0, 0, -d / 2 - 0.15, w + 0.6, h, 0.3, { t }); for (const e of [-1, 1]) k.box(wall, e * (w / 2 + 0.15), 0, 0, 0.3, h, d, { t: t * 0.92 }); };
export const shelf = (k, x, z, ry, full = true) => k.at(x, 0, z, ry, () => {
  for (const e of [-1, 1]) k.box('beam', e * 0.85, 0, 0, 0.1, 2.1, 0.42, { grain: 1, t: 0.7 });
  for (let i = 0; i < 4; i++) { k.box('plank', 0, 0.12 + i * 0.6, 0, 1.7, 0.06, 0.42, { grain: 1, t: 0.72 }); if (i < 3) for (let j = 0; j < 9; j++) if ((i * 7 + j * 5) % (full ? 9 : 3) !== 0) k.box(['#5a2f2a', '#3b4a3c', '#6d5a34', '#33405a', '#74634a'][(i + j * 3) % 5], -0.72 + j * 0.18, 0.18 + i * 0.6, 0.02, 0.12, 0.3 + ((i + j) % 3) * 0.05, 0.26, { rz: j % 4 ? 0 : 0.12 }); }
});

export const PIECE = {
  // cổng đá chân tháp: đóng, mở
  ...Object.fromEntries([['cổng khoá', 0], ['cổng mở', 1.35]].map(([id, a]) => [id, model((k) => {
    for (const e of [-1, 1]) {
      k.box('castle', e * 1.5, 0, 0, 0.9, 3, 0.9, { t: 0.85 }); k.box('rock', e * 1.5, 3, 0, 1.1, 0.2, 1.1, { t: 0.75 }); k.lump('rock', e * 1.5, 3.35, 0, 0.3, 0.26, 0.3, { rough: 0.3 });
      k.box('castle', e * 2.9, 0, 0, 1.9, 1.25, 0.55, { t: 0.8 }); k.box('castle', e * 4.3, 0, 0, 1, 0.7, 0.55, { t: 0.76 }); k.lump('rock', e * 5.2, 0.15, 0.2, 0.42, 0.3, 0.4, { rough: 0.5, t: 0.75 });
      k.at(e * 1.05, 0, 0, a * e, () => { k.box('plank', -e * 0.52, 0.06, 0, 1.02, 2.3, 0.12, { grain: 1, t: 0.75 }); for (const y of [0.45, 1.85]) k.box(IRON, -e * 0.52, y, 0.08, 1, 0.12, 0.05); });
    }
    k.box('castle', 0, 2.5, 0, 2.2, 0.55, 0.8, { t: 0.9 }); k.lump(GOLD, 0, 2.78, 0.42, 0.2, 0.2, 0.06);
    if (!a) k.box(IRON, 0, 1.05, 0.12, 0.3, 0.34, 0.1);
  })])),
  // bệ đá sáng cổ: vỡ nát, phủ rêu đen
  'bệ đá sáng': model((k) => { k.box('rock', 0, 0, 0, 0.8, 0.35, 0.8, { t: 0.7 }); k.box('castle', 0, 0.35, 0, 0.55, 0.5, 0.55, { t: 0.6 }); for (const [x, z, h, r] of [[0, 0, 0.42, 0.3], [0.14, 0.1, 0.24, -0.5], [-0.15, 0.05, 0.3, 0.6]]) k.box('#3d4652', x, 0.84, z, 0.13, h, 0.13, { rz: r }); for (const [x, y, z] of [[0.3, 0.5, 0.25], [-0.32, 0.3, 0.3], [0.1, 0.36, 0.42]]) k.lump('#1c2418', x, y, z, 0.16, 0.07, 0.13, { rough: 0.4 }); }),
  'nắp hầm': model((k) => { k.box('rock', 0, 0, 0, 1.9, 0.16, 1.7, { t: 0.7 }); k.box('plank', 0, 0.16, 0, 1.45, 0.1, 1.25, { grain: 1, t: 0.7 }); for (const x of [-0.45, 0.45]) k.box(IRON, x, 0.25, 0, 0.12, 0.04, 1.25); k.box(IRON, 0, 0.27, 0.35, 0.3, 0.06, 0.08); rocks(k, [[-1.2, 0, -0.7, 0.5, 0.45], [1.15, 0, -0.8, 0.42, 0.5], [0, 0, -1.1, 0.6, 0.5]], 0.8); }),
  // xác tàu của lão Tide, vỡ đôi, nằm nghiêng
  'xác tàu': model((k) => { k.at(0, 0.1, 0, 0.35, () => { k.hull('plank', 7.5, 2.7, 1.5, 0.35, { t: 0.62, in: 0.42, rt: 0.6 }); for (const x of [-2.6, -1.6, -0.5, 0.7]) for (const e of [-1, 1]) k.bar('beam', [x, 0.4, e * 1.1], [x + 0.1, 2.3 - Math.abs(x) * 0.2, e * 1.45], 0.08, { t: 0.55 }); k.bar('log', [-0.6, 0.2, 0], [0.9, 3.9, 0.7], 0.14, { t: 0.6 }); k.bar('log', [0.2, 2.9, -0.6], [1, 3, 1.6], 0.07, { t: 0.6 }); k.card('net', 0.55, 1.4, 0.75, 1.7, 1.5, { rx: 0.2, t: 0.7 }); }); k.bar('beam', [3.6, 0.1, 1.9], [5.4, 0.2, 2.6], 0.12, { t: 0.6 }); k.bar('beam', [-4, 0.1, 1.6], [-5, 0.15, 3], 0.1, { t: 0.6 }); rocks(k, [[-3.9, 0, -0.9, 0.9, 0.7], [4.4, 0, -0.8, 1, 0.9], [3.2, 0, -1.7, 0.7, 0.6]], 0.75); for (const [x, z, c] of [[-3.3, 1.6, '#c96a5a'], [3, 1.4, '#d58a62'], [-2.2, 2.1, '#b9587a']]) for (let i = 0; i < 4; i++) k.bar(c, [x, 0, z], [x + Math.sin(i * 1.7) * 0.35, 0.5 + (i % 2) * 0.2, z + Math.cos(i * 1.7) * 0.25], 0.05, { n: 5, top: 0.02 }); }),
  'hòm sắt': model((k) => { k.box(LEAD, 0, 0, 0, 0.95, 0.45, 0.6); k.box('#777f8a', 0, 0.45, 0, 1, 0.2, 0.64); for (const x of [-0.35, 0.35]) k.box(IRON, x, 0, 0, 0.09, 0.68, 0.68); k.box(GOLD, 0, 0.36, 0.32, 0.16, 0.18, 0.05); }),
  'hộp chì': model((k) => { k.box(LEAD, 0, 0, 0, 0.62, 0.26, 0.42); k.box('#7d8692', 0, 0.26, 0, 0.66, 0.08, 0.46); k.box(IRON, 0, 0.12, 0.22, 0.12, 0.14, 0.04); }),
  // miệng hang: ụ đá ven biển, cửa đen nhìn về phía nam
  'miệng hang': model((k) => { rocks(k, [[-2.3, 0.4, -0.7, 1.7, 2.2], [2.4, 0.4, -0.8, 1.7, 2], [0, 2.4, -1.2, 2.5, 1.2], [-0.4, 1, -2.8, 3, 2.4], [-3.9, 0, 0, 1, 1.1], [3.9, 0, -0.2, 1.1, 0.9], [1.4, 0, 0.8, 0.45, 0.35], [-1.6, 0, 1, 0.5, 0.3]], 0.85); k.box(DARK, 0, 0, -0.35, 2.1, 1.75, 0.5); k.lump(DARK, 0, 1.6, -0.35, 1.02, 0.62, 0.28, { n: 2 }); k.bar('beam', [-2.8, 0.1, 1.7], [-0.9, 0.2, 1.4], 0.11, { t: 0.65 }); }),
  'dây chuyền': model((k) => { rocks(k, [[-0.4, 0, -0.1, 0.4, 0.35], [0.4, 0, -0.15, 0.45, 0.4], [0, 0, -0.45, 0.5, 0.5]], 0.8); k.lathe('#f4eee6', 0, 0.12, 0.08, [[0, 0], [0.1, 0.1], [0, 0.24]], { n: 5 }); for (const e of [-1, 1]) k.bar('#e9dfd2', [0, 0.34, 0.08], [e * 0.2, 0.44, 0], 0.015); }),
  'xe cá': model((k) => {
    k.box('plank', 0, 0.62, 0, 2.1, 0.09, 1.15, { grain: 1, t: 0.9 }); for (const e of [-1, 1]) { k.box('plank', 0, 0.7, e * 0.56, 2.1, 0.32, 0.07, { grain: 1 }); k.box('plank', e * 1.02, 0.7, 0, 0.07, 0.32, 1.15, { grain: 1 }); k.wheel(-0.25, 0.5, e * 0.72, 0.5); k.bar('log', [0.9, 0.68, e * 0.42], [2.5, 0.35, e * 0.34], 0.05); }
    for (const [x, z] of [[-0.62, -0.2], [0.05, 0.18], [0.66, -0.14]]) { k.lathe('plank', x, 0.7, z, [[0.25, 0], [0.31, 0.25], [0.29, 0.52], [0.25, 0.5], [0, 0.45]], { n: 10, t: 0.85 }); for (let i = 0; i < 5; i++) k.lump(['#b9c8d2', '#8fa6b5', '#d6dee2'][i % 3], x + Math.cos(i * 1.4) * 0.13, 1.2, z + Math.sin(i * 1.4) * 0.13, 0.15, 0.06, 0.06, { ry: i * 1.3 }); }
    k.solid(0, 0, 0, 2.1, 1.2, 1.2);
  }),
  'cành lưới': model((k) => { k.bar('log', [0, 0, 0], [0.1, 2.5, 0], 0.09, { top: 0.06 }); k.bar('log', [0.08, 1.9, 0], [1.2, 2.5, 0.1], 0.05); k.bar('log', [0.05, 1.5, 0], [-0.7, 2.1, 0], 0.04); k.card('net', 0.62, 1.15, 0.06, 1.1, 1.15); k.card('net', 0.3, 0.7, 0.02, 0.5, 1.2, { t: 0.85 }); }),
  'biển hai dòng': model((k) => { k.box('beam', 0, 0, 0, 0.16, 1.9, 0.16, { grain: 1, t: 0.9 }); k.box('plank', 0.15, 1.35, 0.1, 1.5, 0.36, 0.07, { grain: 1, t: 1.05 }); k.box('plank', -0.1, 0.88, 0.1, 1.3, 0.34, 0.07, { grain: 1, t: 0.9 }); k.box('#cfd8dc', -0.05, 0.99, 0.15, 0.5, 0.13, 0.02); k.box('#cfd8dc', 0.27, 0.95, 0.15, 0.12, 0.22, 0.02); k.box(IRON, -0.05, 1, 0.17, 0.05, 0.05, 0.09); for (let i = 0; i < 6; i++) k.box('#4a3828', -0.35 + i * 0.19, 1.45, 0.14, 0.09, 0.15, 0.02); }),
  'bàn xúc xắc': model((k) => { k.crate(0, 0, 0, 0.8, 0.1, 0.9); for (const [x, z] of [[-0.12, 0.05], [0.1, 0.16]]) k.box('#f2ead8', x, 0.8, z, 0.08, 0.08, 0.08, { ry: x * 5 }); for (let i = 0; i < 6; i++) k.rod(GOLD, 0.2 + (i % 3) * 0.06, 0.8 + (i > 2 ? 0.02 : 0), -0.18 + (i % 2) * 0.07, 0.045, 0.02, { n: 8 }); k.lathe('#3e5a3a', -0.25, 0.8, -0.18, [[0.07, 0], [0.07, 0.2], [0.03, 0.27], [0.03, 0.36]], { n: 7 }); }),
  'tiệm đèn': model((k) => { k.box('plank', 0, 0, 0, 2.2, 0.8, 0.7, { grain: 1, t: 0.85 }); k.box('beam', 0, 0.8, 0, 2.4, 0.08, 0.85, { grain: 1 }); for (const e of [-1, 1]) k.box('beam', e * 1.1, 0.88, -0.3, 0.1, 1.5, 0.1, { grain: 1 }); k.bar('beam', [-1.2, 2.35, -0.3], [1.2, 2.35, -0.3], 0.05); for (const [x, y] of [[-0.75, 1.85], [0, 1.75], [0.75, 1.85]]) { k.bar(IRON, [x, y + 0.3, -0.3], [x, 2.35, -0.3], 0.015); k.lathe('lamp', x, y, -0.3, [[0.08, 0], [0.13, 0.12], [0.08, 0.26]], { n: 7 }); k.box(IRON, x, y + 0.25, -0.3, 0.2, 0.05, 0.2); } for (const [x, c] of [[-0.7, '#a8683c'], [0.1, '#77808c'], [0.65, '#a8683c']]) { k.lathe(c, x, 0.88, 0.05, [[0.12, 0], [0.12, 0.05], [0.05, 0.08]], { n: 8 }); k.lathe('blue', x, 0.95, 0.05, [[0.07, 0], [0.1, 0.1], [0.05, 0.24]], { n: 8 }); } k.solid(0, 0, 0, 2.2, 1.2, 0.7); }),
  'mảnh tàu': model((k) => { for (const [x, z, a, l] of [[0, 0, 0.3, 2.2], [1.4, 0.8, 1.1, 1.6], [-1.3, 0.6, -0.5, 1.8], [0.4, -1, 0.9, 1.3]]) k.at(x, 0, z, a, () => k.box('plank', 0, 0.02, 0, l, 0.08, 0.3, { grain: 1, t: 0.6 })); k.card('cloth', 0.6, 0.02, 0.2, 1.2, 0.9, { rx: -1.45, t: '#8a8578' }); k.crate(-0.5, 0, 0.9, 0.5, 0.5, 0.65); }),
};

/** Luồng sáng tím toả từ gốc ra xa theo +z, tắt dần ở đầu xa. */
export function lightCone(len, r) {
  const q = new THREE.CylinderGeometry(r, 0.25, len, 20, 8, true), p = q.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const k = (0.5 - p.getY(i) / len) ** 1.6; col.push(0.42 * k, 0.17 * k, 0.95 * k); }
  q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.translate(0, len / 2, 0).rotateX(PI / 2);
  return new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
}
/** Ngọn lửa tím đen vẽ điểm ảnh, bốn khung hình xếp ngang. */
function flame() {
  const W = 24, H = 36, cv = document.createElement('canvas'); cv.width = W * 4; cv.height = H; const c = cv.getContext('2d');
  for (let f = 0; f < 4; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 1 - y / H, sway = Math.sin(v * 5 + f * 1.57) * 2.6 * v + Math.sin(v * 11 - f * 1.57) * 1.3 * v, d = Math.abs(x + 0.5 - W / 2 - sway) / (11 * Math.min(1, v * 5 + 0.45) * (1 - v) ** 0.75 + 0.01), lick = ((x * 7 + f * 5 + (y >> 2) * 3) % 11) / 11 * 0.35 * v;
    if (d + lick > 1) continue;
    const e = d + v * 0.55 + lick; c.fillStyle = e < 0.35 ? '#f0dcff' : e < 0.55 ? '#c07bff' : e < 0.82 ? '#7a2fe0' : e < 1.05 ? '#431399' : '#1c0838'; c.fillRect(f * W + x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.x = 1 / 4; return t;
}

// ------------------------------------------------------------ đỉnh hải đăng
const R = 5;
const TOP = model((k) => {
  k.lathe('rock', 0, -0.4, 0, [[R + 0.35, 0], [R + 0.35, 0.4], [0, 0.4]], { n: 28, t: 0.72, flat: 1 });
  k.lathe('stone', 0, 0, 0, [[3.4, 0], [3.4, 0.03], [0, 0.03]], { n: 28, t: 0.62, flat: 1 });
  // nửa sau là vách kính trên bệ đá thấp, nửa trước chỉ còn gờ đá cho khỏi che
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * PI * 2, x = Math.sin(a) * (R + 0.1), z = Math.cos(a) * (R + 0.1), back = z < 0.6;
    k.at(x, 0, z, a, () => k.box('castle', 0, 0, 0, 1.18, back ? 0.8 : 0.22, 0.35, { t: 0.72 }));
    if (z < -0.4) { const b = (i / 28) * PI * 2, p = [Math.sin(b) * (R + 0.1), Math.cos(b) * (R + 0.1)], q = (((i + 1) / 28) * PI * 2), n = [Math.sin(q) * (R + 0.1), Math.cos(q) * (R + 0.1)]; k.bar(IRON, [p[0], 0.8, p[1]], [p[0], 3.2, p[1]], 0.04, { n: 5 }); k.bar(IRON, [p[0], 3.2, p[1]], [n[0], 3.2, n[1]], 0.06, { n: 5 }); k.bar(IRON, [p[0], 2.1, p[1]], [n[0], 2.1, n[1]], 0.025, { n: 4 }); }
  }
  // khung cửa phòng lưu trữ
  k.at(-3.9, 0, -2.6, 0.95, () => { k.box('castle', 0, 0, -0.25, 2.1, 3, 0.4, { t: 0.7 }); k.door(0, 0, { mat: 'doorwood', frame: 'quoin', w: 1.05, h: 1.75, arch: 0.35 }); });
  // cầu thang xuống ở mép trước
  k.box(DARK, 3.1, 0.005, 2.6, 1.7, 0.03, 1.3); for (const [x, z, w, d] of [[3.1, 1.92, 1.9, 0.12], [2.2, 2.6, 0.12, 1.4], [4, 2.6, 0.12, 1.4]]) k.box('beam', x, 0, z, w, 0.5, d, { grain: 1, t: 0.7 }); for (let i = 0; i < 3; i++) k.box('rock', 3.1, 0.02, 3 - i * 0.35, 1.5, 0.05, 0.28, { t: 0.7 - i * 0.18 });
  // chảo đốt lửa rỗng
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2; k.bar(IRON, [-2.6 + Math.cos(a) * 0.5, 0, 0.2 + Math.sin(a) * 0.5], [-2.6 + Math.cos(a) * 0.3, 0.9, 0.2 + Math.sin(a) * 0.3], 0.05); }
  k.lathe(COPPER, -2.6, 0.8, 0.2, [[0.1, 0], [0.55, 0.12], [0.75, 0.35], [0.68, 0.35], [0.48, 0.18], [0, 0.12]], { n: 14, t: 0.75 });
  // cần gạt
  k.box(IRON, 1.9, 0, -0.3, 0.5, 0.35, 0.4);
  k.sack(3.7, 0, -1.6, 1, '#6f6654'); k.crate(4, 0, -0.7, 0.6, 0.3, 0.6);
  // đệm của lồng và loa đồng hướng ra biển
  k.lathe('rock', 0, 0, -1.3, [[1.35, 0], [1.35, 0.25], [1.1, 0.4], [0, 0.4]], { n: 18, t: 0.8 }); k.lathe('#0d121b', 0, 0.41, -1.3, [[1.02, 0], [0, 0.005]], { n: 18, flat: 1 });
  for (const e of [-1, 1]) { k.bar(COPPER, [e * 0.9, 0.5, -1.7], [e * 1.5, 1.3, -2.6], 0.1, { n: 8 }); k.bar(COPPER, [e * 1.5, 1.3, -2.6], [e * 1.5, 1.7, -4], 0.12, { n: 8 }); k.bar(COPPER, [e * 1.5, 1.7, -4], [e * 1.6, 1.8, -4.9], 0.16, { top: 0.55, n: 12 }); k.bar(COPPER, [e * 0.9, 0.5, -1.7], [e * 0.9, 2.7, -1.6], 0.06, { n: 6 }); }
});
const chain = (k, a, b) => { const n = Math.ceil(Math.hypot(...a.map((v, i) => v - b[i])) / 0.12); for (let i = 0; i < n; i++) { const p = a.map((v, j) => v + ((b[j] - v) * (i + 0.5)) / n); k.box('#17151d', p[0], p[1] - 0.05, p[2], i % 2 ? 0.05 : 0.1, 0.12, i % 2 ? 0.1 : 0.05); } };
const CAGE = model((k) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.bar(COPPER, [Math.cos(a) * 1.02, 0.4, -1.3 + Math.sin(a) * 1.02], [Math.cos(a) * 1.02, 2.75, -1.3 + Math.sin(a) * 1.02], 0.035, { n: 5 }); } for (const y of [0.42, 2.7]) k.lathe(COPPER, 0, y, -1.3, [[0.95, 0], [1.1, 0], [1.1, 0.1], [0.95, 0.1]], { n: 20 }); for (const a of [0, PI / 2]) k.bar(COPPER, [Math.cos(a) * 1.05, 2.75, -1.3 + Math.sin(a) * 1.05], [-Math.cos(a) * 1.05, 2.75, -1.3 - Math.sin(a) * 1.05], 0.05, { n: 5 }); });
const CHAINS = model((k) => { for (const e of [-1, 1]) { chain(k, [e * 0.75, 2.75, -1.3], [e * 0.26, 1.5, -1.15]); chain(k, [e * 0.85, 0.45, -1.3], [e * 0.2, 1.1, -1.1]); } });
const BROKEN = model((k) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.bar(COPPER, [Math.cos(a) * 1.02, 0.4, -1.3 + Math.sin(a) * 1.02], [Math.cos(a) * 1.02, 0.8 + ((i * 37) % 10) * 0.12, -1.3 + Math.sin(a) * 1.02], 0.035, { n: 5 }); } for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.4 + (i % 7) * 0.24; k.box('blue', Math.cos(a) * r, i % 7 < 3 ? 0.4 : 0.03, -0.9 + Math.sin(a) * r, 0.16, 0.03, 0.11, { ry: a }); } chain(k, [-0.7, 0.45, -0.9], [0.1, 0.45, -0.6]); });
const LEVER = model((k) => { k.bar(IRON, [0, 0, 0], [0, 1.1, 0], 0.045); k.lump('#7a2a24', 0, 1.15, 0, 0.1); });
const REEF = model((k) => rocks(k, [[0, 0, 0, 0.9, 1.1], [1.3, 0, 0.5, 0.7, 0.7], [-1.4, 0, 0.3, 0.8, 0.9], [2.6, 0, 0, 0.6, 1], [-2.6, 0, -0.4, 0.6, 0.6], [0.5, 0, 1.1, 0.5, 0.5]], 0.42));

/** Mặt biển đêm nhỏ sau vách kính: nước sóng sẫm, sương trôi, rặng đá ngầm và con tàu tị nạn. */
class NightSea {
  constructor() {
    const o = this.group = new THREE.Group(); o.position.set(0, -1.6, 0);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d'); c.fillStyle = '#13232f'; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 150; i++) { c.fillStyle = ['#1b3240', '#0e1b26', '#274656', '#35586a'][i % 4]; c.fillRect((i * 53) % 128, (i * 29) % 128, 5 + (i % 9), 1); }
    const t = this.tex = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 5); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(64, 34, 24, 24), wantSoi(new THREE.MeshBasicMaterial({ map: t, vertexColors: true }), 'gSoi = 0.45; gSoiRough = 1.5;')); { const p = m.geometry.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const e = THREE.MathUtils.smoothstep(p.getY(i), -17, -8.5) * (1 - THREE.MathUtils.smoothstep(Math.abs(p.getX(i)), 20, 31)); col.push(e, e, e); } m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); } m.rotation.x = -PI / 2; m.position.set(0, 0, -18.6); o.add(m);
    const reef = REEF(); reef.position.set(-4.8, 0, -11); reef.scale.setScalar(0.85); o.add(reef);
    this.ship = new THREE.Group(); const hull = prop('tàu lớn'); hull.scale.setScalar(0.4); this.ship.add(hull); o.add(this.ship); this.ship.visible = false;
    this.fog = [-9, -15, -21, -27].map((z, i) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(70, 9), new THREE.MeshBasicMaterial({ color: '#7d8c98', transparent: true, opacity: 0.13 + i * 0.09, depthWrite: false, alphaMap: NightSea.soft() })); f.position.set(0, 2.6, z); f.userData.z = i; o.add(f); return f; });
    this.beam = lightCone(26, 5.5); this.beam.rotation.y = 0.12 + PI; this.beam.position.set(-2.6, 4, -0.2); this.beam.visible = false; o.add(this.beam);
  }
  static soft() { if (NightSea.map) return NightSea.map; const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 26; i++) { const x = (i * 71) % 256, y = 26 + (i * 13) % 20, r = 14 + (i * 7) % 16, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; for (const e of [-256, 0, 256]) { c.setTransform(1, 0, 0, 1, e, 0); c.fillRect(x - r, y - r, r * 2, r * 2); } c.setTransform(1, 0, 0, 1, 0, 0); } const t = NightSea.map = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; return t; }
  update(t) { this.tex.offset.set(Math.sin(t * 0.1) * 0.05, t * 0.012); this.fog.forEach((f, i) => { f.position.x = Math.sin(t * 0.07 * (i + 1) + i * 2) * 6; }); if (!this.sunk) this.ship.position.y = Math.sin(t * 1.1) * 0.07 + 0.15; }
}

/** Thông số các phòng: tên, cỡ (nửa rộng, nửa sâu), chỗ Kael đứng khi vào, ánh sáng, máy quay. */
export const ROOMS = {
  lh_top: { name: 'Đỉnh Hải Đăng Bình Minh', hw: 5, hd: 5, round: R, enter: [2.1, 3.4], exit: [3.1, 3.4], amb: [0.42, 0.52, 0.72, 0.95], sun: [0.55, 0.68, 1, 0.6], cam: [7.4, 11.4], make: TOP, solids: [[0, -1.3, 2.3, 2.3], [-2.6, 0.2, 1.3, 1.2], [1.9, -0.3, 0.5, 0.4], [-3.9, -2.8, 2, 1], [3.1, 2.3, 1.9, 0.9], [4, -1.2, 1, 1.5]], lights: [[0, 1.9, -1.2, '#6fb4ff', 5.5, 2.2, 'cage'], [2.6, 2, 1.4, '#ffb566', 5, 1.1], [-2.6, 1.5, 0.2, '#9a4dff', 9, 0, 'pan']] },
  lh_archive: { name: 'Phòng Lưu Trữ Đổ Nát', hw: 3.6, hd: 2.8, enter: [2.4, 1.6], exit: [3, 1.9], amb: [0.62, 0.52, 0.42, 0.8], sun: [1, 0.85, 0.65, 0.45], cam: [6.2, 9.4], make: model((k) => { shell(k, 7.2, 5.6, 2.6, 'plank', 'castle', 0.7); shelf(k, -2.2, -2.45, 0); shelf(k, -0.2, -2.45, 0, false); shelf(k, 1.9, -2.45, 0); shelf(k, -3.35, -0.3, PI / 2, false); k.box('plank', 0.4, 0.72, 0.1, 1.7, 0.09, 0.85, { grain: 1, t: 0.85 }); for (const x of [-0.3, 1.1]) for (const z of [-0.22, 0.42]) k.box('beam', x, 0, z, 0.1, 0.72, 0.1, { grain: 1, t: 0.8 }); for (const [x, z, a] of [[-1.7, 1, 0.4], [-2.2, 1.7, 1.2], [2.3, -1.2, 0.8], [1.5, 1.7, 2]]) { k.box('paper', x, 0.02, z, 0.42, 0.02, 0.3, { ry: a }); } k.at(-1.9, 0, 0.5, 0.5, () => k.box('beam', 0, 0.05, 0, 2, 0.12, 0.14, { grain: 1, rz: 0.05, t: 0.6 })); k.lathe('#e8dcc0', 1, 0.81, 0.3, [[0.05, 0], [0.05, 0.16]], { n: 7 }); k.lump('lamp', 1, 1.02, 0.3, 0.04, 0.07, 0.04); }), solids: [[0, -2.4, 7, 0.6], [-3.3, -0.3, 0.6, 1.9], [0.4, 0.1, 1.7, 0.9]], lights: [[1, 1.4, 0.4, '#ffb15c', 6, 2.4]] },
  lh_cellar: { name: 'Kho Ngầm Dưới Chân Dốc', hw: 3.8, hd: 2.9, enter: [2.6, 1.6], exit: [3.1, 2], amb: [0.36, 0.44, 0.55, 0.75], sun: [0.6, 0.72, 0.9, 0.35], cam: [6.2, 9.6], make: model((k) => { shell(k, 7.6, 5.8, 2.4, 'rock', 'rock', 0.55); for (const x of [-3.4, 0, 3.4]) k.box('beam', x, 0, -2.75, 0.22, 2.5, 0.22, { grain: 1, t: 0.6 }); k.box('beam', 0, 2.3, -2.7, 7.6, 0.2, 0.24, { grain: 1, t: 0.6 }); for (const [x, y, z, r] of [[-3.1, 0, -2.2, 0.4], [-2.2, 0, -2.3, 0.4], [-2.65, 0.95, -2.25, 0.4], [3.1, 0, -2.2, 0.42], [3.2, 0, -1.2, 0.38]]) { k.lathe('plank', x, y, z, [[r * 0.8, 0], [r, 0.3], [r, 0.65], [r * 0.8, 0.95], [0, 0.95]], { n: 12, t: 0.65 }); for (const h of [0.2, 0.68]) k.lathe(IRON, x, y + h, z, [[r * 0.99, 0], [r * 0.99, 0.07]], { n: 12 }); } k.crate(-3.2, 0, 0.2, 0.75, 0.1, 0.6); k.crate(-3.1, 0.75, 0.2, 0.6, 0.4, 0.55); k.crate(1.9, 0, -2.2, 0.8, -0.1, 0.6); k.box(DARK, 0.6, 0.005, 2.1, 1.3, 0.02, 0.5); for (let i = 0; i < 5; i++) k.box(IRON, 0.1 + i * 0.25, 0.02, 2.1, 0.05, 0.04, 0.5); }), solids: [[-2.7, -2.2, 1.8, 1], [3.1, -1.7, 1, 1.9], [-3.2, 0.2, 0.8, 0.8], [1.9, -2.2, 0.9, 0.9], [0, -1.1, 0.9, 0.8]], lights: [[0, 1.2, -0.6, '#38c6f0', 5, 2.4, 'oil'], [2.9, 1.9, 1.2, '#ffb566', 5, 1.3]] },
  sea_cave: { name: 'Hang Ven Biển Phía Nam', hw: 5.4, hd: 3.9, enter: [3.9, 2.6], exit: [4.4, 3.1], amb: [0.34, 0.5, 0.56, 0.8], sun: [0.6, 0.85, 0.95, 0.5], cam: [7, 11], make: model((k) => { k.box('soil', 0, -0.3, 0, 12, 0.3, 8.6, { t: 0.62 }); rocks(k, [...Array(15)].map((_, i) => [-5.9 + i * 0.84, 0.3 + (i % 3) * 0.3, -4.3 - (i % 2) * 0.4, 1.05, 1.5 + ((i * 7) % 5) * 0.28]), 0.5); rocks(k, [...Array(12)].map((_, i) => [(i % 2 ? 1 : -1) * (6 + (i % 3) * 0.2), 0.3, -3.6 + Math.floor(i / 2) * 1.35, 1, 1.5 - Math.floor(i / 2) * 0.22]), 0.48); k.at(-1.4, 0.2, -1.6, 0.18, () => { k.hull('plank', 6.4, 2.4, 1.4, 0.3, { t: 0.5, in: 0.34, rt: 0.5 }); for (const x of [-2, -1, 0.2, 1.2]) for (const e of [-1, 1]) k.bar('beam', [x, 0.4, e], [x + 0.08, 2.1, e * 1.3], 0.07, { t: 0.45 }); }); k.bar('log', [1.9, 0.1, 0.6], [-0.6, 0.35, 1.7], 0.13, { t: 0.55 }); for (const [x, z] of [[4.3, -2.6], [-4.6, 0.3], [2.4, -3]]) k.lathe('rock', x, 0, z, [[0.4, 0], [0.24, 0.6], [0.08, 1.3], [0, 1.5]], { n: 7, t: 0.55 }); k.crate(3.2, 0, -1.9, 0.6, 0.4, 0.5); }), solids: [[-1.4, -1.6, 6.6, 2.4], [4.3, -2.6, 0.7, 0.7], [-4.6, 0.3, 0.7, 0.7], [3.2, -1.9, 0.6, 0.6], [0, -3.8, 11, 0.8]], lights: [[-2.6, 1, 2, '#3fb0c4', 6, 1.6], [3.4, 2.2, 1.6, '#bfe6ff', 6, 1.5]] },
};

/** Dựng một phòng vào thế giới; trả về {node, group, boxes, lights, …}. */
export function buildRoom(ch, id, q = ROOMS[id]) {
  const h = ch.host, o = h.ZONE_OFFSETS[id], r = { id, q, o, boxes: [], lights: {} };
  const node = r.node = new Node3D(); node.name = id; node.position = o; node.visible = false; h.add_child(node); h._zone_roots[id] = node;
  const root = r.group = new THREE.Group(); root.position.set(o.x, o.y, o.z); root.add(q.make()); ch.world.zoneGroup(id).add(root);
  const box = (x, y, z, w, hh, d, ry = 0) => r.boxes.push({ inv: new THREE.Matrix4().makeRotationY(ry).setPosition(o.x + x, o.y + y, o.z + z).invert(), half: { x: w / 2, y: hh / 2, z: d / 2 } });
  box(0, -0.5, 0, q.hw * 2 + 3, 1, q.hd * 2 + 3);
  if (q.round) for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; box(Math.sin(a) * (q.round + 0.1), 1.5, Math.cos(a) * (q.round + 0.1), 1.5, 3, 0.4, a); }
  else for (const e of [-1, 1]) { box(e * (q.hw + 0.25), 1.5, 0, 0.5, 3, q.hd * 2 + 1); box(0, 1.5, e * (q.hd + 0.25), q.hw * 2 + 1, 3, 0.5); }
  for (const [x, z, w, d] of q.solids) box(x, 0.75, z, w, 1.5, d);
  for (const [x, y, z, col, range, e, key] of q.lights) { const l = new OmniLight3D(); Object.assign(l, { position: new Vector3(x, y, z), omni_range: range, light_energy: e, omni_attenuation: 1.2 }); l.light_color = new Color(col); node.add_child(l); if (key) r.lights[key] = l; }
  if (id === 'lh_top') {
    const put = (m, on = true) => { m.visible = on; root.add(m); return m; };
    r.cage = put(CAGE()); r.chains = put(CHAINS()); r.broken = put(BROKEN(), false); r.lever = put(LEVER()); r.lever.position.set(1.9, 0.3, -0.3); r.lever.rotation.z = -0.5;
    r.glass = put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.3, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#9fd4ff', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }))); r.glass.position.set(0, 1.55, -1.3);
    r.flame = put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3).translate(0, 1.1, 0), new THREE.MeshBasicMaterial({ map: flame(), alphaTest: 0.5, side: THREE.DoubleSide })), false); r.flame.position.set(-2.6, 0.95, 0.2); r.flame.onBeforeRender = () => { r.flame.material.map.offset.x = Math.floor((performance.now() / 110) % 4) / 4; };
    r.sea = new NightSea(); root.add(r.sea.group);
  }
  if (id === 'lh_cellar') { const m = r.oil = model((k) => { k.lathe('#2f9fc4', 0, 0, 0, [[0.34, 0], [0.44, 0.35], [0.44, 0.7], [0.34, 1.05], [0, 1.05]], { n: 14 }); for (const y of [0.22, 0.75]) k.lathe(IRON, 0, y, 0, [[0.45, 0], [0.45, 0.08]], { n: 14 }); k.box('#bff4ff', 0, 0.42, 0.42, 0.34, 0.26, 0.05); })(); m.position.set(0, 0, -1.1); root.add(m); r.spill = model((k) => { for (let i = 0; i < 7; i++) k.box('plank', Math.cos(i * 2.2) * 0.6, 0.02, -0.8 + Math.sin(i * 2.2) * 0.5, 0.55, 0.05, 0.13, { ry: i, t: 0.6 }); })(); r.spill.add(puddle([[0.2, 0.5, 0.95], [-0.6, 0.1, 0.55], [0.5, 1.7, 0.5], [1.15, 0.9, 0.4]], '#0b4a63', '#3fc0dc', 0.12)); r.spill.visible = false; root.add(r.spill); }
  if (id === 'sea_cave') { root.add(puddle([[-3, 1.9, 1.2], [-2, 2.3, 1.05], [-3.9, 2.5, 0.8], [-1.2, 1.7, 0.5]], '#0c2a35', '#3d7f88')); const m = r.leadBox = PIECE['hộp chì'](); m.position.set(1.9, 0, -0.5); m.rotation.y = 0.3; root.add(m); }
  if (id === 'lh_archive') { const m = r.scroll = model((k) => { for (const [y, a, c] of [[0, 0.2, '#d8c79a'], [0.07, -0.3, '#cbb684']]) k.at(0, y, 0, a, () => k.bar(c, [-0.24, 0.05, 0], [0.24, 0.05, 0], 0.05, { n: 8 })); k.box('#8a2f2f', 0, 0.09, 0, 0.05, 0.08, 0.14); })(); m.position.set(0.2, 0.82, 0.1); root.add(m); }
  return r;
}
