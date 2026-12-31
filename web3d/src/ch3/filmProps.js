// Đạo cụ của các cảnh phim Chương 3 (film.js): mũi tên giương, vệt cỏ chết, sa bàn rễ bạc, lá thư, áo trẻ, cái giường trong ký ức…
import * as THREE from 'three';
import { model } from '../ch2/rooms.js';

const { sin, cos, PI } = Math;
const light = (col, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
const MAP = model((k) => {      // mặt sa bàn: rừng rêu, dãy núi phía bắc có cái cổng bỏ trống, khe vực, cây cầu rễ, Đại Thụ Mẹ
  k.box('soil', 0, 0, 0, 5, 0.1, 3.6, { t: [0.4, 0.55, 0.42] });
  for (let i = 0; i < 40; i++) k.lump(['#2c4228', '#33502e', '#273c2a'][i % 3], sin(i * 2.4) * 2.3 * ((i % 7) / 7 + 0.15), 0.08, cos(i * 1.7) * 1.4, 0.24, 0.07, 0.2, { rough: 0.3, seed: i });
  for (let i = 0; i < 13; i++) { const x = -2.4 + i * 0.4; if (Math.abs(x) < 0.3) continue; k.lump('rock', x, 0.1, -1.5 - (i % 2) * 0.12, 0.3, 0.42 + (i % 3) * 0.13, 0.24, { rough: 0.5, seed: i, t: 0.75 }); }
  for (const e of [-1, 1]) k.box('castle', e * 0.2, 0.1, -1.42, 0.12, 0.44, 0.16, { t: 0.7 }); k.box('castle', 0, 0.5, -1.42, 0.54, 0.1, 0.18, { t: 0.7 }); k.box('#050506', 0, 0.1, -1.5, 0.3, 0.4, 0.06);
  k.box('#07090c', 0, 0.09, 0.62, 5, 0.03, 0.42); for (const x of [-0.05, 0.05]) k.bar('#cfdcdc', [x, 0.13, 0.36], [x * 2, 0.15, 0.9], 0.045); k.bar('#cfdcdc', [0.08, 0.12, 0.9], [1, 0.12, 1.3], 0.03);
  k.lathe('#b9c9c9', 1.05, 0.1, 1.35, [[0.14, 0], [0.06, 0.14], [0.05, 0.4], [0, 0.44]], { n: 9 }); for (let i = 0; i < 9; i++) k.lump(['#dfeeee', '#b7d2cf'][i % 2], 1.05 + cos(i * 2.2) * 0.17, 0.52 + (i % 3) * 0.07, 1.35 + sin(i * 2.2) * 0.14, 0.09, 0.07, 0.09, { seed: i });
  for (let i = 0; i < 7; i++) { const a = i * 0.9; k.bar('#b9c9c9', [1.05, 0.12, 1.32], [1.05 + cos(a) * 0.6, 0.1, 1.32 + sin(a) * 0.3], 0.02); }
});
/** Sa bàn sống: dòng đuốc đỏ đổ từ cổng núi, men theo ba ngọn đèn, tới cầu. */
function warMap() {
  const g = new THREE.Group(); g.add(MAP()); const path = [[0, -1.4], [-0.7, -0.95], [0.55, -0.5], [-0.35, -0.05], [0, 0.32]].map(([x, z]) => new THREE.Vector3(x, 0.24, z)), way = new THREE.CatmullRomCurve3(path);
  g.lamps = path.slice(1, 4).map((p) => { const m = light('#d8fff0', 0.055); m.position.copy(p); g.add(m); return m; });
  const n = 150, red = g.red = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 5, 4), new THREE.MeshBasicMaterial({ color: '#ff6a24', toneMapped: false }), n), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); red.frustumCulled = false; g.add(red);
  /** u: 0 chưa thấy gì, 1 đuốc đã tới sát cầu. */
  g.march = (u) => { for (let i = 0; i < n; i++) { const s = u * 1.25 - (i / n) * 0.9; if (s <= 0) { red.setMatrixAt(i, ZERO); continue; } const p = way.getPoint(Math.min(1, s) * (1 - ((i * 7) % 20) / 190)); red.setMatrixAt(i, M.makeTranslation(p.x + sin(i * 12.9) * 0.1, p.y, p.z + cos(i * 7.3) * 0.07)); } red.instanceMatrix.needsUpdate = true; }; g.march(0);
  const dots = (k, col, f) => Array.from({ length: k }, (_, i) => { const m = light(col, 0.032); m.position.set(...f(i)); g.add(m); return m; });
  g.bows = dots(14, '#bfe8ff', (i) => [-1.05 + i * 0.16, 0.2, 1 + (i % 2) * 0.08]); g.moss = dots(11, '#fff3c4', (i) => [-1.45 + sin(i * 2.4) * 0.05 * Math.sqrt(i) * 1.6, 0.17, -0.25 + cos(i * 2.4) * 0.05 * Math.sqrt(i) * 1.3]); for (const m of g.moss) m.visible = false;
  return g;
}
const PLAIN = {
  'tên giương': model((k) => { k.bar('#a98a5a', [0, 0, 0], [0, 0, 0.85], 0.014, { n: 5 }); k.bar('#dfeaea', [0, 0, 0.85], [0, 0, 0.98], 0.026, { n: 4, top: 0.002 }); k.bar('#c9d8d8', [-0.02, -0.48, 0.42], [0, 0, 0.6], 0.016); k.bar('#c9d8d8', [0, 0, 0.6], [-0.02, 0.48, 0.42], 0.016); }),
  'cỏ chết': model((k) => { for (let i = 0; i < 13; i++) k.lump(['#0c0910', '#17101c'][i % 2], cos(i * 2.4) * 0.17 * Math.sqrt(i), 0, sin(i * 2.4) * 0.13 * Math.sqrt(i), 0.2, 0.022, 0.16, { seed: i }); for (let i = 0; i < 9; i++) k.bar('#3a3226', [cos(i * 2) * 0.5, 0, sin(i * 2) * 0.36], [cos(i * 2) * 0.64, 0.09, sin(i * 2) * 0.46], 0.012, { n: 4 }); }),
  'bao tên': model((k) => { k.bar('#4b3524', [0, 0.1, 0], [0.62, 0.12, 0], 0.09); for (let i = 0; i < 4; i++) k.bar('#a98a5a', [0.55, 0.1 + i * 0.015, -0.05 + i * 0.03], [0.86 - i * 0.07, 0.14, -0.06 + i * 0.04], 0.012, { n: 4 }); k.lump('#5a0f12', 0.2, 0.01, 0.08, 0.26, 0.02, 0.17); }),
  'thư': model((k) => { k.box('#e9dfc2', 0, 0, 0, 0.3, 0.015, 0.2, { ry: 0.3 }); k.lump('#a8c4c4', 0.02, 0.018, 0, 0.035, 0.012, 0.035); }),
  'giấy vò': model((k) => { for (const [x, z, s] of [[0, 0, 1], [0.32, 0.2, 0.8], [-0.24, 0.3, 0.9], [0.5, -0.12, 0.7], [0.12, 0.5, 1], [-0.5, 0.06, 0.8], [0.72, 0.36, 0.9]]) k.lump('#d9cfb4', x, 0.06 * s, z, 0.09 * s, 0.075 * s, 0.085 * s, { rough: 0.9, seed: x * 9 + 4 }); }),
  'áo trẻ': model((k) => { k.box('#8a3a4a', 0, 0, 0, 0.36, 0.03, 0.42, { ry: 0.2 }); for (const e of [-1, 1]) k.box('#7a3040', e * 0.24, 0, -0.1, 0.2, 0.028, 0.14, { ry: 0.2 + e * 0.5 }); k.lump('#3a1016', 0.05, 0.022, 0.08, 0.09, 0.015, 0.07); }),
  'rìu': model((k) => { k.bar('#6d4c2c', [-0.6, 0.05, 0], [0.42, 0.07, 0], 0.03); k.box('#8b9299', 0.42, 0.02, 0.1, 0.2, 0.05, 0.34); k.box('#4b1a18', 0.42, 0.045, 0.2, 0.18, 0.035, 0.12); }),
  'cây non': model((k) => { k.bar('#c5d3d3', [0, 0, 0], [0.03, 0.62, 0], 0.025, { top: 0.01 }); for (let i = 0; i < 9; i++) { const y = 0.24 + i * 0.045, a = i * 2.4; k.bar('#c5d3d3', [0.01, y, 0], [cos(a) * 0.17, y + 0.08, sin(a) * 0.17], 0.008, { n: 4 }); k.lump('#e6f4f4', cos(a) * 0.19, y + 0.09, sin(a) * 0.19, 0.055, 0.02, 0.035, { ry: a }); } }),
  'tay nải': model((k) => { k.lump('#5d5040', 0, 0.2, 0, 0.26, 0.22, 0.2, { rough: 0.3 }); k.lump('#4a3f33', 0, 0.43, 0, 0.07, 0.07, 0.06); }),
  // căn phòng trong ký ức của Kael: chỉ có cái giường, cái ghế và bát cháo, chung quanh trống không
  'giường ký ức': model((k) => { k.box('plank', 0, -0.12, 0, 5, 0.12, 3.2, { grain: 1, t: 0.6 }); k.box('beam', -0.3, 0, -0.5, 2.3, 0.4, 1.1, { grain: 1 }); k.box('#c9bfa6', -0.3, 0.4, -0.5, 2.2, 0.14, 1); k.box('#e6dfcc', -1.1, 0.52, -0.5, 0.5, 0.12, 0.7); k.box('#7a5a48', 0.1, 0.5, -0.5, 1.4, 0.08, 1.04); k.box('beam', -1.5, 0, -0.5, 0.12, 1, 1.1, { grain: 1 }); k.box('beam', 0.95, 0, 0.5, 0.4, 0.42, 0.4, { grain: 1 }); }),
  'bát cháo': model((k) => { k.lathe('#6d4c2c', 0, 0, 0, [[0.07, 0], [0.16, 0.05], [0.18, 0.12], [0.15, 0.12]], { n: 12 }); k.lathe('#efe4c8', 0, 0.09, 0, [[0.155, 0], [0, 0.01]], { n: 12, flat: 1 }); }),
  // rễ già của thư viện, trong ký ức của Oriel
  'rễ ký ức': model((k) => { k.bar('log', [-2.4, 0.1, -0.3], [-0.6, 0.55, -0.4], 0.2); k.bar('log', [-0.6, 0.55, -0.4], [0.9, 0.5, -0.5], 0.17); k.bar('log', [0.9, 0.5, -0.5], [2.4, 0.05, -0.2], 0.13); k.lathe('#2c4228', 0, -0.05, 0, [[2.6, 0], [0, 0.03]], { n: 18, flat: 1 }); }),
  'đèn dầu': model((k) => { k.lathe('#6b5230', 0, 0, 0, [[0.09, 0], [0.11, 0.05], [0.05, 0.09]], { n: 10 }); k.lathe('#e8c477', 0, 0.09, 0, [[0.05, 0], [0.07, 0.08], [0.03, 0.18]], { n: 10 }); k.bar('#4b3a22', [-0.08, 0.05, 0], [0, 0.34, 0], 0.01); k.bar('#4b3a22', [0.08, 0.05, 0], [0, 0.34, 0], 0.01); }),
  'đuốc orc': model((k) => { k.bar('log', [0, 0.7, 0], [0.05, 1.75, 0], 0.035); }),
};
export const PIECE3 = { ...PLAIN, 'sa bàn': warMap, 'đuốc orc': () => { const g = new THREE.Group(); g.add(PLAIN['đuốc orc']()); const f = light('#ff8a2c', 0.13), q = light('#ffd98a', 0.07); f.scale.y = 1.6; f.position.set(0.05, 1.86, 0); q.position.set(0.05, 1.84, 0.03); g.add(f, q); return g; } };
