// Đồ của trường đua ngựa: rào trắng, khán đài mái vải, cổng xuất phát, vạch đích, cột cờ, chuồng ngựa, thân cây chắn đường. Có trong danh mục F2.
import * as THREE from 'three';
import { GOLD, IRON } from './town.js';
import { defineTex } from './townTex.js';

const PI = Math.PI, WHITE = '#efe6d0', RED = '#b8352f';
defineTex({
  'ca rô': [64, 16, (p) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) p((i + j) % 2 ? '2a2228' : 'efe6d0', i * 4, j * 4, 4, 4); }, 5],
  'vải đua': [64, 32, (p) => { for (let i = 0; i < 8; i++) { const c = i % 2 ? 'efe2c2' : 'a83232'; p(c, i * 8, 0, 8, 32); p(c, i * 8, 0, 1, 32, 1.14); p(c, i * 8 + 7, 0, 1, 32, 0.84); } }, 5],
});
const post = (k, x, z = 0) => { k.box(WHITE, x, 0, z, 0.13, 1.02, 0.13, { t: 0.94 }); k.box(RED, x, 1.02, z, 0.17, 0.1, 0.17); };
const rail = (L) => (k) => {
  k.span = L;
  for (let x = -L / 2; x <= L / 2 + 0.01; x += 2) post(k, x);
  for (const [y, t] of [[0.78, 1], [0.4, 0.92]]) k.box(WHITE, 0, y, 0.02, L + 0.06, 0.11, 0.06, { t });
  k.solid(0, 0, 0, L + 0.1, 1.1, 0.2);
};
/** Cờ đuôi nheo bay về +x. */
const flag = (k, x, y, z, t, w = 1, h = 0.5) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, h, 0, w, h * 0.42, 0.12, 0, h, 0, 0, 0, 0, w, h * 0.42, 0.12], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0.5, 0, 1, 0, 0, 1, 0.5], 2)); g.computeVertexNormals(); k.add('cloth', g.translate(x, y, z), t); };
const COLORS = [RED, '#e0b03c', '#3e6cae', '#4c8a45'];

function stand(k) {
  const W = 13, STEP = 4;
  for (let i = 0; i < STEP; i++) {   // bậc cao dần ra sau, mặt quay về +z
    const z = 2 - i * 1.15, h = 0.42 + i * 0.44;
    k.box('plank', 0, h - 0.1, z, W, 0.1, 1.15, { t: 1.05 }); k.box('beam', 0, 0, z + 0.54, W, h - 0.1, 0.08, { t: 0.72 + i * 0.05 }); k.solid(0, 0, z, W, h, 1.15);
    k.box('plank', 0, h + 0.26, z - 0.3, W - 0.8, 0.07, 0.34, { grain: 1, t: 1.18 }); for (let x = -W / 2 + 0.8; x < W / 2; x += 1.9) k.box('beam', x, h, z - 0.3, 0.1, 0.26, 0.26, { t: 0.8 });
  }
  const back = -2.1;
  k.box('plank', 0, 0, back, W, 3.1, 0.12, { t: 0.82 }); k.solid(0, 0, back, W, 3.4, 0.2);
  for (const e of [-1, 1]) for (let i = 0; i < STEP; i++) k.box('plank', e * (W / 2 - 0.03), 0, 2 - i * 1.15, 0.1, 0.75 + i * 0.44, 1.15, { t: 0.78 });
  for (const x of [-W / 2 + 0.15, -W / 6, W / 6, W / 2 - 0.15]) { k.box('beam', x, 0, back + 0.1, 0.18, 4.6, 0.18, { grain: 1 }); k.box('beam', x, 0, 2.62, 0.16, 3.9, 0.16, { grain: 1 }); }
  // mái vải sọc đỏ trắng dốc về trước, diềm rủ
  k.box('vải đua', 0, 4.22, 0.25, W + 0.7, 0.07, 5.5, { rx: 0.135 }); k.box('beam', 0, 3.78, 2.62, W + 0.3, 0.14, 0.14, { grain: 1 }); k.box('beam', 0, 4.5, back + 0.1, W + 0.3, 0.14, 0.14, { grain: 1 });
  for (let i = 0; i < 14; i++) { const x = -W / 2 + 0.15 + i * 0.977; k.box(i % 2 ? WHITE : RED, x, 3.42, 2.97, 0.98, 0.4, 0.04); k.box(i % 2 ? WHITE : RED, x, 3.28, 2.97, 0.5, 0.16, 0.04); }
  for (let i = 0; i < 5; i++) { const x = -W / 2 + 0.3 + i * ((W - 0.6) / 4); k.rod(IRON, x, 4.6, back + 0.1, 0.035, 1.5, { n: 5 }); k.lump(GOLD, x, 6.12, back + 0.1, 0.07); flag(k, x, 5.5, back + 0.1, COLORS[i % 4], 1.1, 0.55); }
}
/** Cổng xuất phát bắc ngang đường, đường chạy dọc z. */
const gate = (W) => (k) => {
  k.span = W;
  for (const e of [-1, 1]) { const x = e * W / 2; k.lathe('rock', x, 0, 0, [[0.5, 0], [0.46, 0.3], [0.3, 0.36], [0, 0.36]], { n: 8 }); k.box('beam', x, 0.2, 0, 0.3, 5, 0.3, { grain: 1 }); k.solidRod(x, 0, 0, 0.34, 4); k.box(RED, x, 1.5, 0, 0.34, 0.24, 0.34); k.box(WHITE, x, 1.74, 0, 0.34, 0.24, 0.34); k.lump(GOLD, x, 5.36, 0, 0.17); flag(k, x, 4.6, 0, e > 0 ? RED : '#e0b03c', 1.3, 0.62); }
  k.box('beam', 0, 3.9, 0, W, 0.26, 0.24, { grain: 1 }); k.box('beam', 0, 4.95, 0, W, 0.18, 0.2, { grain: 1 });
  const n = Math.round(W / 3.2), w = (W - 0.4) / n; for (let i = 0; i < n; i++) for (const s of [1, -1]) k.card('ca rô', -W / 2 + 0.2 + (i + 0.5) * w, 4.16, 0.06 * s, w, 0.78, s < 0 ? { ry: PI } : {});
  for (let i = 0; i <= W * 1.6; i++) { const x = -W / 2 + 0.3 + i * ((W - 0.6) / (W * 1.6)); k.lathe(COLORS[i % 4], x, 3.62, 0, [[0, 0], [0.12, 0.26], [0, 0.26]], { n: 3 }); }
};
function barnStable(k) {
  const W = 9.6, D = 4.6, H = 2.7;
  k.box('rock', 0, 0, 0, W + 0.1, 0.3, D + 0.1); k.box('plank', 0, 0.3, -0.2, W, H - 0.3, D - 0.4, { t: 0.95 }); k.solid(0, 0, 0, W, 4.6, D);
  for (let i = 0; i < 4; i++) {   // bốn ô chuồng: cửa trên mở, thấy bóng tối và rơm
    const x = -3.6 + i * 2.4;
    k.box('#241a14', x, 0.3, D / 2 - 0.42, 1.8, 2.05, 0.06); k.box('straw', x, 1.32, D / 2 - 0.36, 1.7, 0.16, 0.1);
    k.box('plank', x, 0.3, D / 2 - 0.3, 1.74, 1.02, 0.1, { t: 1.2 }); for (const r of [-0.62, 0.62]) k.box('beam', x, 0.74, D / 2 - 0.23, 1.86, 0.1, 0.05, { rz: r * 0.8 }); k.box('beam', x, 1.3, D / 2 - 0.26, 1.86, 0.1, 0.18, { grain: 1 });
    k.box(COLORS[i], x, 2.42, D / 2 - 0.3, 0.5, 0.34, 0.05); k.lump(GOLD, x, 2.59, D / 2 - 0.26, 0.09);
  }
  for (let i = 0; i < 5; i++) k.box('beam', -4.8 + i * 2.4, 0, D / 2 - 0.1, 0.24, H, 0.24, { grain: 1 }); k.box('beam', 0, H - 0.12, D / 2 - 0.1, W + 0.2, 0.2, 0.22, { grain: 1 });
  k.gable('tile', 0, H, 0, D, W, 1.7, { over: 0.6, ends: 0.35 });
  k.box('straw', 5.7, 0, 1.2, 1.5, 0.8, 0.9, { t: 1.05 }); k.box('straw', 5.7, 0.8, 1.1, 1.3, 0.7, 0.8, { t: 1.12 }); k.solid(5.7, 0, 1.2, 1.5, 1.4, 0.9);
}
function logBar(k) {
  k.span = 7;
  k.bar('log', [-3.5, 0.34, 0], [3.5, 0.3, 0], 0.27, { top: 0.22, n: 9 }); for (const e of [-1, 1]) k.rod('#c99a5e', e * 3.5, 0.32 - 0.02, 0, e < 0 ? 0.25 : 0.2, 0.03, { rz: PI / 2, n: 9 });
  for (const [x, s] of [[-2.2, 1], [0.6, -1], [2.4, 1]]) k.bar('log', [x, 0.45, 0], [x + 0.22 * s, 0.95, s * 0.12], 0.06, { top: 0.03, n: 5 });
  for (const [x, z] of [[-1.4, 0.18], [1.5, 0.16], [0, 0.2]]) k.lump('#5f8a3c', x, 0.44, z * 0.6, 0.36, 0.13, 0.2, { rough: 0.4, seed: x * 9 });
}
function arrowPost(k) {
  k.box('beam', 0, 0, 0, 0.14, 1.5, 0.14, { grain: 1 }); k.lump(GOLD, 0, 1.56, 0, 0.08);
  k.slab(RED, [[-0.62, 0.9], [0.3, 0.9], [0.72, 1.17], [0.3, 1.44], [-0.62, 1.44]], 0.07, 0.05); k.slab(WHITE, [[-0.46, 1.08], [0.22, 1.08], [0.22, 0.98], [0.54, 1.17], [0.22, 1.36], [0.22, 1.26], [-0.46, 1.26]], 0.12, 0.02);
}
/** Biển của khu chuồng ngựa: móng ngựa vàng trên tấm gỗ treo. */
function stableSign(k) {
  for (const e of [-1, 1]) { k.box('beam', e * 0.72, 0, 0, 0.14, 2.35, 0.14, { grain: 1 }); k.lump(GOLD, e * 0.72, 2.4, 0, 0.08); }
  k.box('beam', 0, 2.16, 0, 1.8, 0.12, 0.12, { grain: 1 }); for (const e of [-0.4, 0.4]) k.rod(IRON, e, 2, 0, 0.02, 0.18, { n: 5 });
  k.box('plank', 0, 0.98, 0, 1.16, 1.04, 0.1, { t: 1.12 }); for (const y of [0.98, 1.94]) k.box('beam', 0, y, 0, 1.24, 0.09, 0.14, { grain: 1 });
  const at = (i) => { const a = -0.75 + (i / 9) * (Math.PI + 1.5); return [Math.cos(a) * 0.31, 1.55 + Math.sin(a) * 0.33]; };
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const [x, y] = at(i), [u, v] = at(i + 1); k.bar(GOLD, [x, y, 0.07 * s], [u, v, 0.07 * s], 0.055, { top: 0.055, n: 5 }); }
  k.solid(0, 0, 0, 1.5, 2, 0.2);
}
export const RACE_KIT = {
  'rào đua 4': rail(4), 'rào đua 8': rail(8), 'khán đài': stand, 'cổng đua': gate(10.6), 'cổng đua hẹp': gate(7.6), 'chuồng ngựa': barnStable, 'biển chuồng ngựa': stableSign, 'cây chắn đua': logBar, 'mũi tên đua': arrowPost,
  'vạch đích': (k) => { for (let i = 0; i < 2; i++) k.add('ca rô', new THREE.PlaneGeometry(4.6, 1.15).rotateX(-PI / 2).translate(i * 4.6 - 2.3, 0.05, 0)); },
  'cột cờ đua': (k) => { k.lathe('rock', 0, 0, 0, [[0.26, 0], [0.2, 0.22], [0, 0.22]], { n: 7 }); k.rod(WHITE, 0, 0.1, 0, 0.05, 3.3, { n: 6 }); k.lump(GOLD, 0, 3.45, 0, 0.09); flag(k, 0, 2.7, 0, RED, 1.15, 0.62); k.solidRod(0, 0, 0, 0.14, 2); },
};
