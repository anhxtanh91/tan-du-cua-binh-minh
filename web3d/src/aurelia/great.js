// Công trình lớn của kinh đô Aurelia: Cung Mặt Trời, Đại Thánh Đường, Nghị Viện, Khải Hoàn Môn, Đài Nhật Quỹ; và của Học Thành Veritas:
// Đại Thư Viện Archivum, đài thiên văn, tháp pháp sư, giảng đài, nhà kính, đình của người Elf. Mặt trước quay về +z, gốc ở giữa chân.
import * as THREE from 'three';
import './tex.js';
import { HOMES, SHOPS, colonnade, hip, house, pediment, rnd, sign } from '../city/homes.js';
import { LANDMARKS, PROPS, dome, span, spire, steps, windowsRow } from '../city/landmarks.js';
import { statue } from '../dawnlight/statue.js';
import { TOWN as DAWN } from '../dawnlight/buildings.js';
import { lid } from '../city/walls.js';
import { GOLD, IRON } from '../map/town.js';

const { sin, cos, PI } = Math, HALF = PI / 2, STONE = [0.62, 0.59, 0.52], BLUE = [0.42, 0.55, 0.85], SUN = [1.05, 0.78, 0.42];

/** Đĩa mặt trời mạ vàng có tia nhọn, dựng đứng, tâm (x, y). */
function sun(k, x, y, z, r, rays = 16) {
  const disk = Array.from({ length: 24 }, (_, i) => [cos((i / 24) * PI * 2) * r * 0.58, sin((i / 24) * PI * 2) * r * 0.58]);
  k.slab('gilt', disk, z, 0.2, { x, y }); k.lump('gilt', x, y, z + 0.2, r * 0.42, r * 0.42, 0.18);
  for (let i = 0; i < rays; i++) { const a = (i / rays) * PI * 2 + HALF, q = i % 2 ? 0.8 : 1, b = 0.13; k.slab('gilt', [[cos(a - b) * r * 0.64, sin(a - b) * r * 0.64], [cos(a) * r * q, sin(a) * r * q], [cos(a + b) * r * 0.64, sin(a + b) * r * 0.64]].reverse(), z + 0.02, 0.12, { x, y }); }
}
/** Mặt trời khảm nằm trên mặt sàn, bán kính r: bốn góc phần tư xoay quanh tâm. */
function sunFloor(k, r, y) { for (let i = 0; i < 4; i++) k.at(0, y, 0, i * HALF, () => k.add('khảm mặt trời', new THREE.PlaneGeometry(r, r).rotateX(-HALF).translate(r / 2, 0, -r / 2))); }
/** Tháp tròn trắng đội chóp vàng. */
function goldTower(k, x, z, r, h, { cone = 'gilt', win = 3.1, flag = '#c8902c' } = {}) {
  k.at(x, 0, z, 0, () => {
    k.lathe('white', 0, 0, 0, [[r + 0.4, 0], [r + 0.32, 1], [r, 1.15], [r - 0.06, h - 1.1], [r + 0.42, h - 0.4], [r + 0.42, h], [0, h]], { n: 18 });
    for (const y of [h * 0.5, h - 0.5]) k.lathe('gilt', 0, y, 0, [[r + 0.06, 0], [r + (y > h * 0.6 ? 0.48 : 0.14), 0.16], [r + 0.06, 0.32]], { n: 18 });
    k.lathe(cone, 0, h, 0, [[r + 0.6, 0], [r + 0.3, 0.7], [r * 0.6, 2.7], [0.1, 6.4], [0, 6.4]], { n: 18 }); k.rod(GOLD, 0, h + 6.2, 0, 0.07, 1.3); k.slab('cloth', [[0, 0], [0, 0.8], [1.7, 0.4]], 0, 0.03, { x: 0.05, y: h + 6.6, t: flag });
    for (let y = 2; y < h - 2; y += win) for (const a of [-0.55, 0.55]) k.at(0, y, 0, a + (Math.round(y / win) % 2 ? 0.2 : 0), () => k.window(0, 0, r, { glass: 'archwarm', w: 0.5, h: 1.2, frame: 'sandstone' }));
  });
}

// ------------------------------------------------------------------ Hoàng Thành
/** Cung Mặt Trời: sảnh giữa ba tầng dưới vòm vàng, hai cánh dài, hai chái cuối nhô ra trước, tám tháp. */
function sunPalace(k) {
  const W = 52, d = 12, f = d / 2, H = 9.4;
  k.box('white', 0, 0, 0, W, H, d); k.box('sandstone', 0, 0, 0, W + 0.6, 1, d + 0.6); for (const y of [4.7, H - 0.2]) k.cornice('sandstone', y, W, d, 0.35, y > 5 ? 0.5 : 0.24); hip(k, 'slates', 0, H + 0.2, 0, W + 1.2, d + 1.2, 3.6, 2); k.box('gilt', 0, H + 3.8, 0, W - 9, 0.24, 0.24);
  for (let i = 0; i < 44; i++) k.lathe('white', -W / 2 + 0.6 + i * 1.18, H + 0.2, f + 0.5, [[0.1, 0], [0.16, 0.18], [0.07, 0.4], [0.12, 0.6], [0, 0.6]], { n: 6 }); k.box('white', 0, H + 0.78, f + 0.5, W + 0.6, 0.14, 0.34);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const x = s * (8.6 + i * 2.05); k.window(x, 1.6, f, { glass: 'archwarm', w: 1, h: 2.3, ped: true, frame: 'sandstone' }); k.window(x, 5.6, f, { glass: i % 2 ? 'arched' : 'archwarm', w: 1, h: 2.1, frame: 'sandstone', box: true }); if (i % 2) k.dormer(x, H + 0.8, f - 0.2, 'white', 'slates', 1.3); k.box('sandstone', x + s * 1.02, 1, f + 0.08, 0.36, H - 1.2, 0.2); k.box('gilt', x + s * 1.02, H - 0.72, f + 0.12, 0.46, 0.22, 0.26); if (i % 2 === 0) k.card('sunflag', x + s * 1.02, 5.3, f + 0.26, 1.15, 3); }
    // chái cuối nhô ra trước, đầu hồi có mặt trời
    k.at(s * (W / 2 - 3.4), 0, 1.7, 0, () => { k.box('white', 0, 0, 0, 7.4, H + 1.2, d + 1.6); k.box('sandstone', 0, 0, 0, 7.9, 1, d + 2.1); k.cornice('sandstone', H + 1, 7.4, d + 1.6, 0.4, 0.4); k.cornice('sandstone', 4.7, 7.4, d + 1.6, 0.24, 0.24); const g = f + 0.8; pediment(k, 7.4, H + 1.3, g - 0.6, 1.4, 1.9, 'white', null); k.at(0, H + 1.3, 0, HALF, () => k.gable('slates', 0, 0, -0.6, 7.2, d, 2.3, { over: 0.2, ends: 0, trim: 'white' })); sun(k, 0, H + 2.35, g + 0.12, 0.85, 12); for (const x of [-2, 0, 2]) { k.window(x, 1.6, g, { glass: 'archwarm', w: 1.1, h: 2.4, ped: true, frame: 'sandstone' }); k.window(x, 5.7, g, { glass: 'archwarm', w: 1.1, h: 2.6, frame: 'sandstone' }); } for (const x of [-3.3, -1, 1, 3.3]) k.box('sandstone', x, 1, g + 0.08, 0.36, H, 0.2); });
    goldTower(k, s * (W / 2 + 0.6), f + 0.2, 2.2, 14); goldTower(k, s * (W / 2 + 0.4), -f + 0.4, 2.2, 16.5); goldTower(k, s * 8.1, 1.6, 1.8, 17.5); goldTower(k, s * 17, -f + 0.6, 1.7, 15.5);
  }
  // sảnh giữa
  const q = 13.4, F = f + 2.1; k.box('white', 0, 0, 1.05, q, 12, d + 2.1); k.cornice('sandstone', 11.8, q, d + 4.2, 0.45, 0.32); k.box('sandstone', 0, 0, F + 0.1, q + 0.4, 1, 0.5);
  for (let i = 0; i < 7; i++) k.box('white', 0, 0, F + 1.5, 14 + i * 0.7, 1.05 - i * 0.15, 3.2 + i * 0.66, { t: 0.95 + (i % 2) * 0.05 });
  colonnade(k, -5.7, 5.7, F + 2.3, 1.05, 8.2, 6, 0.46); k.box('white', 0, 9.25, F + 1.3, q + 0.4, 0.4, 3); k.box('gilt', 0, 9.65, F + 2.84, 12.6, 0.36, 0.08); pediment(k, q, 9.7, F + 1.3, 3, 2.8, 'white', null); sun(k, 0, 11.25, F + 2.95, 1.25);
  k.at(0, 1, 0, 0, () => k.door(0, F, { mat: 'gateleaf', frame: 'gilt', w: 2.7, h: 2.9, arch: 1.25 })); for (const x of [-4.2, 4.2]) k.window(x, 2.8, F, { glass: 'archwarm', w: 1.3, h: 2.7, frame: 'sandstone' }); for (const x of [-4.2, 0, 4.2]) k.window(x, 6.5, F, { glass: 'archwarm', w: 1.2, h: 1.9, frame: 'sandstone' });
  k.lathe('white', 0, 12.1, 0.8, [[5.8, 0], [5.6, 0.5], [5.4, 0.6], [5.3, 3.6], [5.8, 3.9], [5.8, 4.2]], { n: 28 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.at(0, 12.9, 0.8, a, () => k.card('archwarm', 0, 0, 5.42, 1, 2)); k.rod('sandstone', sin(a + 0.196) * 5.55, 12.6, 0.8 + cos(a + 0.196) * 5.55, 0.2, 3, { n: 7 }); }
  k.lathe('gilt', 0, 16.3, 0.8, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * HALF; return [cos(a) * 5.4 + 0.01, sin(a) * 5.6]; }), { n: 28 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; for (let j = 0; j < 5; j++) { const u = (j / 5) * 1.3, v = ((j + 1) / 5) * 1.3; k.bar(GOLD, [sin(a) * cos(u) * 5.45, 16.3 + sin(u) * 5.65, 0.8 + cos(a) * cos(u) * 5.45], [sin(a) * cos(v) * 5.45, 16.3 + sin(v) * 5.65, 0.8 + cos(a) * cos(v) * 5.45], 0.09, { n: 4, t: 0.8 }); } }
  k.lathe('white', 0, 21.6, 0.8, [[1.5, 0], [1.4, 0.3], [1.1, 0.4], [1.1, 1.8], [1.5, 2]], { n: 14 }); dome(k, 'gilt', 0, 23.6, 0.8, 1.35, 1.5, { n: 14 }); sun(k, 0, 27, 0.7, 1.5);
}
/** Đại Thánh Đường Ánh Sáng: ba gian, hai tháp chuông cao, vòm vàng ở giao điểm, cửa hoa hồng lớn. */
function cathedral(k) {
  const w = 11, d = 32, f = d / 2, H = 11.5;
  k.box('sandstone', 0, 0, 0, w, H, d); k.box('ashlar', 0, 0, 0, w + 11, 0.6, d + 0.8); k.at(0, H, 0, HALF, () => k.gable('slates', 0, 0, 0, w, d, 5.4, { over: 0.4, ends: 0.1, trim: 'white' })); k.slab('sandstone', [[-w / 2, H], [w / 2, H], [0, H + 5.3]], f - 0.2, 0.3);
  for (const s of [-1, 1]) {
    k.box('sandstone', s * (w / 2 + 2.4), 0, -1, 4.8, 5.4, d - 6); k.box('slates', s * (w / 2 + 2.5), 5.9, -1, 5.4, 0.16, d - 5.8, { rz: -s * 0.3 }); k.cornice('white', 5.2, 0.01, 0.01, 0.01, 0.01);
    for (let i = 0; i < 8; i++) { const z = -13.4 + i * 3.4; k.at(s * (w / 2 + 4.82), 0, z + 1.7, s * HALF, () => k.card('lancet', 0, 1.3, 0, 1.2, 3.1)); k.at(s * (w / 2 + 0.02), 0, z + 1.7, s * HALF, () => k.card('lancet', 0, 7.3, 0, 1.2, 3.4)); k.box('white', s * (w / 2 + 5), 0, z, 0.8, 7.4, 0.7); spire(k, s * (w / 2 + 5), 7.4, z, 0.46, 1.9, 'white', 4); k.bar('white', [s * (w / 2 + 4.9), 6.7, z], [s * (w / 2), 10, z], 0.22, { n: 5 }); }
    // cánh ngang
    k.at(s * (w / 2 + 3.4), 0, -4, 0, () => { k.box('sandstone', 0, 0, 0, 7.6, H, 8); k.gable('slates', 0, H, 0, 8, 7.6, 4, { over: 0.35, ends: 0.1, trim: 'white' }); k.at(s * 3.82, 0, 0, s * HALF, () => { k.slab('sandstone', [[-4, H], [4, H], [0, H + 3.9]], -0.2, 0.25); k.card('rose', 0, 6.6, 0.08, 3.4, 3.4); k.card('lancet', -1.5, 1.6, 0.05, 1.3, 3.8); k.card('lancet', 1.5, 1.6, 0.05, 1.3, 3.8); }); k.at(0, 0, 4.02, 0, () => { k.card('lancet', 0, 6.2, 0, 1.6, 4.4); k.box('white', 0, H - 0.4, 0.1, 7.8, 0.3, 0.4); }); });
    // tháp chuông
    k.at(s * (w / 2 + 1.7), 0, f - 1.6, 0, () => {
      k.box('sandstone', 0, 0, 0, 4.8, 19, 4.8); for (const y of [5.4, 11.4, 18.8]) k.cornice('white', y, 4.8, 4.8, 0.3, 0.24); k.quoins('white', 4.8, 4.8, 0.6, 18.6);
      k.card('lancet', 0, 6.5, 2.43, 1.7, 4.2); k.card('lancet', -1, 1.4, 2.43, 1.2, 3.2); k.card('lancet', 1, 1.4, 2.43, 1.2, 3.2); k.card('sunflag', 0, 11.9, 2.5, 1.2, 2.2);
      for (const a of [0, HALF, -HALF, PI]) k.at(0, 0, 0, a, () => { for (const x of [-0.95, 0.95]) { k.box('dark', x, 14.4, 2.41, 1.2, 3.4, 0.04); k.box('white', x, 14.1, 2.5, 1.5, 0.24, 0.3); } k.lump(GOLD, 0, 15.6, 2.2, 0.6, 0.7, 0.3); }); for (const x of [-2, 2]) for (const z of [-2, 2]) spire(k, x, 19.2, z, 0.5, 2.6, 'white', 4); spire(k, 0, 19.2, 0, 2.7, 9, 'gilt', 8);
    });
  }
  // vòm vàng ở giao điểm
  k.lathe('sandstone', 0, H + 2.6, -4, [[4.6, 0], [4.5, 4.4], [5, 4.8], [5, 5.1]], { n: 20 }); for (let i = 0; i < 10; i++) k.at(0, H + 4.2, -4, (i / 10) * PI * 2, () => k.card('lancet', 0, 0, 4.58, 1, 2.6)); dome(k, 'gilt', 0, H + 7.7, -4, 4.7, 4.9, { n: 24 }); sun(k, 0, H + 15.2, -4, 1.2);
  // mặt tiền
  k.box('white', 0, 5.6, f + 0.12, w - 3.2, 0.34, 0.5); k.card('rose', 0, 6.3, f + 0.14, 5, 5); sun(k, 0, H + 1.6, f + 0.14, 1.25);
  for (const [r, z] of [[2.5, 0.8], [2.15, 0.5], [1.8, 0.2]]) { for (let i = 0; i < 15; i++) { const a = ((i + 0.5) / 15) * PI; k.box(i % 5 === 2 ? 'gilt' : 'white', cos(a) * r, 2.9 + sin(a) * r - 0.24, f + z, 0.54, 0.5, 0.42, { rz: a, t: 0.92 + (i % 2) * 0.08 }); } for (const s of [-1, 1]) k.rod('white', s * r, 0.4, f + z, 0.17, 2.6, { n: 8 }); }
  k.door(0, f + 0.1, { mat: 'gateleaf', frame: 'gilt', w: 2.7, h: 2.5, arch: 1.25 }); steps(k, 8, f + 0.9, 5);
}
/** Nghị Viện Solaria: hàng cột dài, vòm đồng, hai cánh. */
function senate(k) {
  const w = 24, d = 11, f = d / 2, H = 6.8;
  k.box('sandstone', 0, 0, 0, w, H, d); k.box('ashlar', 0, 0, 0, w + 0.5, 0.9, d + 0.5); k.cornice('white', H - 0.2, w, d, 0.4, 0.36); hip(k, 'slates', 0, H + 0.2, 0, w + 0.8, d + 0.8, 2.2, 2);
  k.box('white', 0, 0, f + 1.5, 15, 0.9, 3.2); steps(k, 13, f + 3.1, 5, 0.18, 'white'); colonnade(k, -6.6, 6.6, f + 2.5, 0.9, 5.4, 8, 0.36); k.box('white', 0, 6.3, f + 1.4, 15, 0.45, 3.2); pediment(k, 15, 6.75, f + 1.4, 3, 2.4, 'white', null); sun(k, 0, 8, f + 3.05, 0.95); k.box('gilt', 0, 6.4, f + 3.03, 13.6, 0.3, 0.06);
  k.at(0, 0.86, 0, 0, () => k.door(0, f, { mat: 'gateleaf', frame: 'white', w: 2.1, h: 2.3, arch: 0.95 })); windowsRow(k, [-5, -2.7, 2.7, 5], 2.1, f, { glass: 'archwarm', w: 1, h: 2.2, frame: 'white' });
  for (const s of [-1, 1]) { windowsRow(k, [s * 8.7, s * 10.6], 1.5, f, { glass: 'archwarm', w: 1, h: 2, frame: 'white', ped: true }); windowsRow(k, [s * 8.7, s * 10.6], 4.4, f, { glass: 'arched', w: 0.9, h: 1.3, frame: 'white' }); k.card('sunflag', s * 9.65, 2.6, f + 0.22, 0.95, 2.6); k.at(s * 8.7, 0, f + 3.6, 0, () => { k.box('white', 0, 0, 0, 1.7, 1.5, 1.7); k.box('sandstone', 0, 1.5, 0, 1.9, 0.18, 1.9); k.at(0, 1.68, -0.1, 0, () => statue(k, 'guardian', STONE)); }); }
  k.lathe('sandstone', 0, H + 1, -0.6, [[4.5, 0], [4.4, 2.6], [4.8, 2.9], [4.8, 3.2]], { n: 22 }); for (let i = 0; i < 12; i++) k.at(0, H + 1.7, -0.6, (i / 12) * PI * 2, () => k.card('archwarm', 0, 0, 4.48, 0.9, 1.6)); dome(k, 'copper', 0, H + 4.2, -0.6, 4.5, 4.1, { n: 24 });
  k.card('biển:Nghị Viện Solaria', 0, 6.05, f + 3.14, 5, 1);
}
/** Khải Hoàn Môn: ba nhịp vòm, phù điêu, trên nóc là tượng người thắng trận giữa hai sư tử. */
function triumph(k) {
  const W = 20, D = 5.4, H = 11.4, arcs = [[0, 3.3, 5], [-6.7, 1.7, 3.3], [6.7, 1.7, 3.3]], s = new THREE.Shape(); s.moveTo(-W / 2, 0);
  for (const [x, r, y] of [arcs[1], arcs[0], arcs[2]]) { s.lineTo(x - r, 0); s.lineTo(x - r, y); s.absellipse(x, y, r, r * 0.92, PI, 0, true); s.lineTo(x + r, 0); }
  s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); k.slab('white', s, -D / 2, D);
  for (const [a, b] of [[-10, -8.4], [-5, -3.3], [3.3, 5], [8.4, 10]]) lid(k, (a + b) / 2, H - 0.1, 0, b - a, D);
  k.cornice('sandstone', 8.9, W, D, 0.4, 0.34); k.box('white', 0, H, 0, W - 1.4, 1.9, D - 0.9); k.cornice('sandstone', H - 0.1, W, D, 0.5, 0.5); k.cornice('sandstone', H + 1.8, W - 1.4, D - 0.9, 0.24, 0.22);
  for (const e of [1, -1]) k.at(0, 0, 0, e > 0 ? 0 : PI, () => {
    const f = D / 2;
    for (const [x, r, y] of arcs) for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * PI; k.box(i === 6 ? 'gilt' : 'sandstone', x + cos(a) * (r + 0.2), y + sin(a) * (r * 0.92 + 0.2) - r * 0.13, f + 0.06, r * 0.27, r * 0.26, 0.24, { rz: a, t: 0.92 + (i % 2) * 0.1 }); }
    for (const x of [-9.3, -4.2, 4.2, 9.3]) { k.box('sandstone', x, 0, f + 0.35, 1, 1.4, 0.8); k.rod('white', x, 1.4, f + 0.4, 0.33, 7, { top: 0.28, n: 10 }); k.box('sandstone', x, 8.35, f + 0.4, 0.9, 0.5, 0.84); k.lump('gilt', x, 8.35, f + 0.75, 0.3, 0.24, 0.16); k.box('white', x, 8.9, f + 0.4, 0.95, 2.3, 0.7); k.at(x, 11.4, f + 0.25, 0, () => { k.lathe('gilt', 0, 0, 0, [[0.32, 0], [0.14, 0.2], [0.2, 0.7], [0.5, 1], [0.3, 1.1]], { n: 9 }); }); }
    for (const x of [-6.7, 6.7]) { k.box('sandstone', x, 6.2, f + 0.05, 3.4, 2.1, 0.12, { t: 0.85 }); for (let i = 0; i < 6; i++) { const u = x - 1.3 + i * 0.52; k.lump('white', u, 7.55, f + 0.2, 0.15, 0.17, 0.12); k.bar('white', [u, 7.35, f + 0.18], [u, 6.7, f + 0.18], 0.16, { top: 0.12, n: 6 }); k.bar('gilt', [u + 0.17, 6.5, f + 0.26], [u + 0.2 + rnd(i) * 0.1, 8.1, f + 0.26], 0.025, { n: 4 }); } }
    k.card('biển:Người Chiến Thắng|Loài Người Aurelia', 0, H + 0.2, f - 0.36, 6.4, 1.5); for (const x of [-5.6, 5.6]) sun(k, x, H + 0.95, f - 0.46, 0.75, 12);
  });
  k.box('white', 0, H + 1.9, 0, 4.4, 1, 2.8); k.at(0, H + 2.9, 0, 0, () => statue(k, 'human', SUN)); for (const e of [-1, 1]) { k.box('white', e * 5.4, H + 1.9, 0, 2.4, 0.5, 2); k.at(e * 5.4, H + 2.4, 0, 0, () => statue(k, 'guardian', SUN)); }
}
/** Đài Nhật Quỹ: đồng hồ mặt trời khổng lồ giữa quảng trường; kim vàng nghiêng về bắc, mười hai cột giờ. */
function sundial(k) {
  k.lathe('white', 0, 0, 0, [[7.6, 0], [7.6, 0.18], [7.2, 0.18], [7.2, 0.36], [6.8, 0.36], [6.8, 0.54], [6.4, 0.54], [6.4, 0.72], [0, 0.72]], { n: 32, flat: 1 });
  sunFloor(k, 5.2, 0.75);
  for (let i = 0; i < 12; i++) k.at(0, 0.72, 0, (i / 12) * PI * 2 + PI / 12, () => { k.box('sandstone', 0, 0, 5.8, 0.62, 0.8 + (i % 3 === 0 ? 0.35 : 0), 0.62); k.box('white', 0, 0.8 + (i % 3 === 0 ? 0.35 : 0), 5.8, 0.78, 0.12, 0.78); k.lump('gilt', 0, 1.1 + (i % 3 === 0 ? 0.35 : 0), 5.8, 0.2); });
  // kim: lưỡi vàng tam giác, đỡ bằng cánh sư tử
  k.at(0, 0.72, 0, HALF, () => { k.slab('gilt', [[-2.4, 0], [3.4, 0], [3.7, 6.6], [3.2, 6.8]], -0.16, 0.32); k.slab('sandstone', [[-2.9, 0], [3.9, 0], [3.9, 0.5], [-2.3, 0.5]], -0.34, 0.68); for (const y of [1.6, 3, 4.4]) k.lump('gilt', 2.9, y, 0, 0.3, 0.3, 0.34); });
  k.at(0, 7.6, -3.45, 0, () => sun(k, 0, 0.5, -0.1, 1.15)); for (const s of [-1, 1]) k.at(s * 2.1, 0.72, 1.7, s * 0.25, () => { k.box('white', 0, 0, 0, 1.5, 0.9, 1.9); k.at(0, 0.9, 0, 0, () => statue(k, 'guardian', STONE)); });
}

// ------------------------------------------------------------------ Học Thành Veritas
/** Sách đá mở trên bệ. */
const openBook = (k, x, y, z, s = 1, mat = 'white') => k.at(x, y, z, 0, () => { for (const e of [-1, 1]) { k.box(mat, e * 0.62 * s, 0.16 * s, 0, 1.2 * s, 0.2 * s, 1.5 * s, { rz: e * 0.24 }); k.box('gilt', e * 0.64 * s, 0.08 * s, 0, 1.3 * s, 0.1 * s, 1.62 * s, { rz: e * 0.24 }); } });
/** Đại Thư Viện Archivum: năm trăm năm sách. Vòm đồng, trụ ốp, cửa sổ cao lộ kệ sách; bên hông là cửa hầm cấm khoá xích. */
function archivum(k) {
  const w = 34, d = 13, f = d / 2, H = 9;
  k.box('ashlar', 0, 0, 0, w, H, d); k.box('blueblock', 0, 0, 0, w + 0.6, 1, d + 0.6); k.cornice('white', H - 0.2, w, d, 0.45, 0.45); k.cornice('white', 4.9, w, d, 0.2, 0.2); hip(k, 'slates', 0, H + 0.25, 0, w + 1, d + 1, 2.8, 2.4);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (6.7 + i * 2.25); k.card('books', x, 1.4, f + 0.02, 1.4, 1.5); k.card('books', x, 2.95, f + 0.02, 1.4, 1.5); k.window(x, 1.35, f + 0.02, { glass: 'arched', w: 0.01, h: 0.01, frame: 'white' }); for (const q of [-0.76, 0.76]) k.box('white', x + q, 1.3, f + 0.08, 0.16, 3.3, 0.18); k.box('white', x, 4.5, f + 0.1, 1.8, 0.2, 0.24); k.box('white', x, 1.18, f + 0.1, 1.8, 0.16, 0.3); k.card('archwarm', x, 5.5, f + 0.04, 1.3, 2.5); k.box('white', x, 5.35, f + 0.1, 1.6, 0.14, 0.24); k.box('ashlar', x + s * 1.12, 1, f + 0.16, 0.46, H - 1.4, 0.42); k.box('blueblock', x + s * 1.12, H - 0.75, f + 0.2, 0.6, 0.32, 0.5); if (i % 2 === 1) k.card('owlflag', x + s * 1.12, 4.2, f + 0.42, 1, 2.6); }
  // tiền sảnh
  const F = f + 1.4; k.box('ashlar', 0, 0, 0.7, 10.4, 10.4, d + 1.4); k.cornice('white', 10.2, 10.4, d + 2.8, 0.4, 0.3); for (let i = 0; i < 6; i++) k.box('white', 0, 0, F + 1.2, 9.6 + i * 0.7, 0.9 - i * 0.15, 2.4 + i * 0.6, { t: 0.95 + (i % 2) * 0.05 }); colonnade(k, -4.3, 4.3, F + 1.9, 0.9, 7.2, 6, 0.38); k.box('white', 0, 8.1, F + 1, 10.4, 0.36, 2.6); pediment(k, 10.2, 8.4, F + 1, 2.6, 2.3, 'white', null); openBook(k, 0, 9, F + 2.5, 0.8, 'gilt');
  k.at(0, 0.86, 0, 0, () => k.door(0, F, { mat: 'gateleaf', frame: 'white', w: 2.2, h: 2.5, arch: 1.05 })); for (const x of [-3.2, 3.2]) k.window(x, 2.2, F, { glass: 'archwarm', w: 1, h: 2.2, frame: 'white' }); sign(k, 'Archivum', 0, 7.15, F + 2.42, 4.2, 1.02); for (const x of [-3.6, 0, 3.6]) k.window(x, 6.6, F, { glass: 'arched', w: 0.9, h: 1.1, frame: 'white' });
  for (const s of [-1, 1]) k.at(s * 6.3, 0, F + 2.4, 0, () => { k.box('white', 0, 0, 0, 1.6, 1.7, 1.6); k.box('blueblock', 0, 1.7, 0, 1.8, 0.16, 1.8); k.at(0, 1.86, 0, 0, () => statue(k, s < 0 ? 'human' : 'elf', STONE)); });
  // vòm đồng và lồng đèn đọc sách
  k.lathe('ashlar', 0, H + 1.4, -0.6, [[6.4, 0], [6.2, 3], [6.7, 3.3], [6.7, 3.6]], { n: 26 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; k.at(0, H + 2.1, -0.6, a, () => k.card('archwarm', 0, 0, 6.32, 1.1, 2)); k.rod('white', sin(a + 0.196) * 6.45, H + 1.7, -0.6 + cos(a + 0.196) * 6.45, 0.18, 2.9, { n: 6 }); }
  dome(k, 'copper', 0, H + 5, -0.6, 6.3, 5.2, { n: 28 }); k.lathe('white', 0, H + 9.8, -0.6, [[1.3, 0], [1.2, 1.7], [1.5, 1.9]], { n: 12 }); for (let i = 0; i < 6; i++) k.at(0, H + 10, -0.6, (i / 6) * PI * 2, () => k.card('archwarm', 0, 0, 1.28, 0.6, 1.2)); dome(k, 'copper', 0, H + 11.7, -0.6, 1.4, 1.5, { n: 12 });
  for (const s of [-1, 1]) k.at(s * (w / 2 - 1.6), 0, f - 1.2, 0, () => { k.lathe('ashlar', 0, 0, 0, [[2.5, 0], [2.3, 1.1], [2.2, 11.6], [2.6, 12.1], [2.6, 12.5], [0, 12.5]], { n: 16 }); k.lathe('slates', 0, 12.5, 0, [[2.9, 0], [2.4, 0.6], [1.1, 3], [0.1, 6], [0, 6]], { n: 16 }); k.rod(GOLD, 0, 18.3, 0, 0.06, 1.2); for (const y of [2, 5.4, 8.8]) for (const a of [-0.5, 0.4]) k.at(0, y, 0, a, () => k.window(0, 0, 2.24, { glass: 'archwarm', w: 0.6, h: 1.4, frame: 'white' })); });
}
/** Cửa hầm cấm: bậc xuống lòng đất, cánh sắt khoá xích, vòng chữ cổ còn cháy. */
function vaultDoor(k) {
  k.box('blueblock', 0, 0, -0.6, 5, 3.4, 1.6); k.box('rock', 0, 3.4, -0.6, 5.5, 0.4, 2, { t: 0.85 }); for (const s of [-1, 1]) { k.box('ashlar', s * 2.1, 0, 0.4, 0.8, 3.6, 0.9); k.box('ashlar', s * 2.1, 0, 1.4, 0.5, 1, 1.4); k.lathe(IRON, s * 2.1, 1, 1.9, [[0.16, 0], [0.26, 0.3], [0.22, 0.34]], { n: 8 }); k.fire(s * 2.1, 1.3, 1.9, 0.6, 4); }
  k.card('gateleaf', 0, 0, 0.24, 3, 2.9); for (const y of [0.5, 1.4, 2.3]) k.box(IRON, 0, y, 0.3, 3.1, 0.16, 0.08); k.card('runering', 0, 0.55, 0.42, 1.8, 1.8); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = i / 11 - 0.5; k.lathe('#7d8088', t * 3, 1.5 + s * t * 1.9, 0.46, [[0.06, 0], [0.1, 0.04], [0.06, 0.08]], { n: 6 }); } k.box(IRON, 0, 1.3, 0.5, 0.5, 0.5, 0.18); k.card('rune', 0, 2.72, 0.42, 1.4, 0.5);
}
/** Đài thiên văn: tháp tròn, vòm đồng hé mở, ống kính, cầu tinh tượng trên sân thượng. */
function observatory(k) {
  k.lathe('ashlar', 0, 0, 0, [[5.4, 0], [5.2, 1.1], [5, 1.2], [5, 4.6], [5.4, 4.9], [5.4, 5.3], [0, 5.3]], { n: 24 }); for (let i = 0; i < 14; i++) k.at(0, 5.3, 0, (i / 14) * PI * 2, () => { k.rod('white', 0, 0, 5.1, 0.07, 0.7, { n: 6 }); k.rod('white', 0.55, 0, 5.06, 0.07, 0.7, { n: 6 }); k.box('white', 0.5, 0.7, 5.06, 2.3, 0.12, 0.26); });
  k.lathe('ashlar', 0, 5.3, -0.4, [[3.7, 0], [3.5, 6.2], [4.1, 6.7], [4.1, 7.2]], { n: 22 }); k.lathe('gilt', 0, 11.6, -0.4, [[4.12, 0], [4.24, 0.14], [4.12, 0.28]], { n: 22 }); for (let i = 0; i < 9; i++) k.at(0, 0, -0.4, (i / 9) * PI * 2, () => { k.window(0, 7.2, 3.6, { glass: 'archwarm', w: 0.8, h: 1.9, frame: 'white' }); });
  dome(k, 'copper', 0, 12.4, -0.4, 4, 3.7, { n: 26 }); k.at(0, 12.6, -0.4, 0.5, () => { for (let i = 0; i < 7; i++) { const a = 0.12 + (i / 7) * 1.05; k.box('dark', 0, sin(a) * 3.74, cos(a) * 4.02, 1.3, 0.75, 0.1, { rx: -a }); } k.bar('gilt', [0, 1.4, 1.4], [0, 4.6, 6], 0.42, { top: 0.55, n: 12 }); k.bar(GOLD, [0, 4.55, 5.92], [0, 4.8, 6.3], 0.66, { n: 12 }); });
  k.door(0, 5.02, { mat: 'doorwood', frame: 'white', w: 1.5, h: 1.8, arch: 0.75 }); for (const a of [-0.75, 0.75]) k.at(0, 0, 0, a, () => k.window(0, 1.6, 5.02, { glass: 'archwarm', w: 0.9, h: 1.7, frame: 'white' })); sign(k, 'Đài Thiên Văn', 0, 3.4, 5.24, 3.3, 0.9);
  // cầu tinh tượng
  k.at(3.9, 5.3, 2.3, 0, () => { k.lathe('white', 0, 0, 0, [[0.4, 0], [0.18, 0.3], [0.26, 0.9], [0, 0.9]], { n: 8 }); for (const [a, b] of [[0, 0], [1.1, 0.4], [2.2, -0.5]]) for (let i = 0; i < 14; i++) { const u = (i / 14) * PI * 2, v = ((i + 1) / 14) * PI * 2, q = (t) => [cos(t) * cos(a) * 0.85, 1.75 + sin(t) * 0.85 * cos(b), cos(t) * sin(a) * 0.85 + sin(t) * sin(b) * 0.85]; k.bar('gilt', q(u), q(v), 0.04, { n: 4 }); } k.lump('crystal', 0, 1.75, 0, 0.24); });
}
/** Tháp pháp sư: thân đá xoắn dải chữ cổ, ban công, chóp xanh, tinh thể lơ lửng. */
function mageTower(k) {
  k.lathe('blueblock', 0, 0, 0, [[4, 0], [3.6, 1.3], [3.1, 1.5], [2.7, 9], [2.5, 14.4], [3.4, 15.4], [3.4, 15.9], [0, 15.9]], { n: 20 }); for (const y of [5.2, 10.4]) k.lathe('white', 0, y, 0, [[3, 0], [3.2, 0.16], [2.95, 0.34]], { n: 20, t: 0.95 });
  for (let i = 0; i < 30; i++) { const a = i * 0.42, y = 2 + i * 0.39; k.at(0, y, 0, a, () => k.card('rune', 0, 0, 3.12 - y * 0.034, 1.1, 0.42)); }
  for (let i = 0; i < 12; i++) k.at(0, 15.9, 0, (i / 12) * PI * 2, () => { k.box('white', 0, 0, 3.1, 0.7, 0.9, 0.4); k.box('blueblock', 0, 0.9, 3.1, 0.84, 0.14, 0.5); });
  k.lathe('blueblock', 0, 15.9, 0, [[2.2, 0], [2.1, 2.6], [2.5, 2.9]], { n: 16 }); for (let i = 0; i < 6; i++) k.at(0, 16.4, 0, (i / 6) * PI * 2, () => k.card('archwarm', 0, 0, 2.22, 0.8, 1.7)); k.lathe('slates', 0, 18.7, 0, [[3, 0], [2.4, 0.5], [1.3, 3], [0.5, 6], [0.08, 8.4], [0, 8.4]], { n: 16, t: BLUE.map((v) => v * 1.7) }); k.lump('crystal', 0, 28, 0, 0.55, 1, 0.55, { n: 1 });
  for (const [a, y] of [[0.5, 6.6], [-0.7, 11.2]]) k.at(0, y, 0, a, () => { k.box('white', 0, -0.2, 3.3, 2.2, 0.2, 1.4); for (const x of [-1, -0.5, 0, 0.5, 1]) k.rod('white', x, 0, 3.9, 0.06, 0.6, { n: 6 }); k.box('white', 0, 0.6, 3.9, 2.3, 0.1, 0.2); k.window(0, 0.1, 2.72, { glass: 'archwarm', w: 0.9, h: 1.7, frame: 'white' }); });
  for (const [a, r, y, s] of [[0.4, 4.6, 19, 0.5], [2.3, 4.3, 21, 0.36], [4.1, 4.9, 17.4, 0.42], [5.3, 4, 23.4, 0.3]]) k.lump('crystal', sin(a) * r, y, cos(a) * r, s * 0.6, s * 1.5, s * 0.6, { n: 1 });
  k.door(0, 3.55, { mat: 'doorwood', frame: 'white', w: 1.4, h: 1.7, arch: 0.7 }); k.card('runering', 0, 2.8, 3.52, 1.4, 1.4); for (const s of [-1, 1]) k.lantern(s * 1.3, 1.8, 3.6);
}
/** Giảng đài ngoài trời: ghế đá nửa vòng quay về bục giảng ở phía nam. */
function lectern(k) {
  for (let t = 0; t < 4; t++) { const r = 3.6 + t * 1.15, n = 15 + t * 3; for (let i = 0; i < n; i++) { const a = PI * 0.06 + ((i + 0.5) / n) * PI * 0.88; if (Math.abs(a - HALF) < 0.13) continue; k.at(cos(a) * r, 0, -sin(a) * r + 0.6, a - HALF, () => { k.box('ashlar', 0, 0, 0, (PI * 0.88 * r) / n + 0.06, 0.42 + t * 0.42, 1.16, { t: 0.94 + (i % 2) * 0.07 }); k.box('white', 0, 0.42 + t * 0.42, -0.05, (PI * 0.88 * r) / n + 0.06, 0.09, 0.7); }); } }
  for (let t = 0; t < 4; t++) k.box('white', 0, 0, -3 - t * 1.15, 1.2, 0.26 + t * 0.42, 1.16); k.lathe('white', 0, 0, 2.4, [[2, 0], [2, 0.3], [0, 0.3]], { n: 18, flat: 1 }); k.box('plank', 0, 0.3, 2.3, 0.9, 1, 0.5, { grain: 1 }); k.box('plank', 0, 1.3, 2.25, 1.1, 0.08, 0.7, { rx: -0.3, grain: 1 }); k.at(0, 1.42, 2.25, PI, () => openBook(k, 0, 0, 0, 0.3)); for (const s of [-1, 1]) k.card('owlflag', s * 6.9, 0.3, 1.4, 1.1, 2.6), k.rod('log', s * 6.9, 0, 1.35, 0.06, 3.1); k.at(-3, 0.02, 3, 0.5, () => { k.box('beam', 0, 0.1, 0, 2.2, 0.1, 0.5, { grain: 1 }); for (const x of [-1, 1]) k.rod('beam', x, 0, 0, 0.05, 2.3); k.card('bảng phấn', 0, 0.6, 0.04, 2, 1.6); });
}
/** Nhà kính trồng thảo dược: sườn sắt, kính, cây leo bên trong. */
function greenhouse(k) {
  const w = 12, d = 6, f = d / 2, H = 3;
  k.box('ashlar', 0, 0, 0, w, 0.8, d); for (const e of [1, -1]) k.at(0, 0, 0, e > 0 ? 0 : PI, () => { for (let i = 0; i < 12; i++) { const x = -w / 2 + 0.5 + i; if (e > 0 && (i === 5 || i === 6)) continue; k.card('greens', x, 0.8, f - 0.14, 1, 1.5); k.card('kính vườn', x, 0.8, f - 0.02, 1, H - 0.8); k.box('white', x - 0.5, 0.8, f, 0.09, H - 0.8, 0.12); } k.box('white', 0, H - 0.05, f, w + 0.1, 0.16, 0.2); });
  for (const e of [-1, 1]) k.at(e * w / 2, 0, 0, e * HALF, () => { for (let i = 0; i < 6; i++) { k.card('kính vườn', -2.5 + i, 0.8, -0.02, 1, H - 0.8); k.box('white', -3 + i, 0.8, 0, 0.09, H - 0.8, 0.12); } });
  const a = Math.atan2(2, f), L = Math.hypot(2, f); for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { k.box('#a9ccc4', -w / 2 + 0.5 + i, H + 1, e * f / 2, 0.94, 0.06, L, { rx: e * a, t: 0.86 + (i % 3) * 0.09 }); k.box('white', -w / 2 + i, H + 1.02, e * f / 2, 0.1, 0.14, L, { rx: e * a }); } k.box('white', 0, H + 1.98, 0, w + 0.2, 0.16, 0.24); for (const e of [-1, 1]) k.at(e * w / 2, H, 0, e * HALF, () => k.slab('#9fc4bc', [[-f, 0], [f, 0], [0, 2]], -0.06, 0.08));
  k.box('white', 0, 0, f + 0.1, 2.4, 3.1, 0.5); k.door(0, f + 0.35, { mat: 'doorwood', frame: 'white', w: 1.2, h: 1.6, arch: 0.5 }); sign(k, 'Vườn Dược', 0, 2.55, f + 0.42, 2.1, 0.62); for (const s of [-1, 1]) for (const x of [2.4, 4.3]) k.card('flowers', s * x, 0, f + 0.3, 1.5, 0.7);
}
/** Đình của người Elf dạy phép: cột trắng mảnh, vòm lá đồng xanh hở nóc, cây bạc ở giữa; bỏ trống từ ngày rừng khép lối. */
function elfPavilion(k) {
  k.lathe('white', 0, 0, 0, [[5.4, 0], [5.4, 0.16], [5, 0.16], [5, 0.32], [4.6, 0.32], [4.6, 0.48], [0, 0.48]], { n: 28, flat: 1 }); k.lathe('copper', 0, 0.49, 0, [[3.4, 0], [3.4, 0.02], [3.1, 0.02], [3.1, 0]], { n: 28 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8, b = a + PI / 4, R = 4.1, p = (t, q = R) => [sin(t) * q, cos(t) * q]; k.rod('white', p(a)[0], 0.48, p(a)[1], 0.17, 4.2, { top: 0.12, n: 9 }); k.lump('copper', p(a)[0], 4.7, p(a)[1], 0.28, 0.24, 0.28); let q = [p(a)[0], 4.6, p(a)[1]]; for (let j = 1; j <= 6; j++) { const t = a + (b - a) * (j / 6), y = 4.6 + 1.1 * (1 - Math.abs(j / 3 - 1) ** 1.7), n = [p(t)[0], y, p(t)[1]]; k.bar('white', q, n, 0.12, { n: 6 }); q = n; } const m = a + PI / 8; k.bar('copper', [p(a)[0], 4.8, p(a)[1]], [p(a, 1.9)[0], 7.6, p(a, 1.9)[1]], 0.1, { n: 5 }); k.bar('copper', [p(m)[0], 5.7, p(m)[1]], [p(m, 1.9)[0], 7.6, p(m, 1.9)[1]], 0.07, { n: 5 }); if (i % 2) k.card('ivy', p(a)[0], 0.5, p(a)[1] + 0.2, 0.9, 3.8); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2, b = ((i + 1) / 16) * PI * 2; k.bar('copper', [sin(a) * 1.9, 7.6, cos(a) * 1.9], [sin(b) * 1.9, 7.6, cos(b) * 1.9], 0.13, { n: 5 }); }
  k.rod('soil', 0, 0.46, 0, 1.7, 0.1, { n: 18 }); k.at(0, 0.5, 0, 0, () => PROPS['anh đào'](k)); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.lump(i % 2 ? 'lawnedge' : 'greens', sin(a) * 1.3, 0.6, cos(a) * 1.3, 0.3, 0.2, 0.3); }
}
/** Tượng Người Thầy Vô Danh: hiền giả Elf đứng giữa vườn, tên trên bệ đã bị đục bỏ. */
const teacher = (k) => { k.lathe('white', 0, 0, 0, [[2, 0], [2, 0.2], [1.6, 0.2], [1.6, 0.4], [0, 0.4]], { n: 20, flat: 1 }); k.box('ashlar', 0, 0.4, 0, 1.6, 1.7, 1.6); k.box('white', 0, 2.1, 0, 1.9, 0.2, 1.9); k.box('dark', 0, 1, 0.81, 1.1, 0.6, 0.04); for (let i = 0; i < 9; i++) k.box('rock', -0.42 + i * 0.1, 1.12 + rnd(i) * 0.3, 0.83, 0.05, 0.3, 0.03, { rz: rnd(i * 3) - 0.5 }); k.at(0, 2.3, 0, 0, () => statue(k, 'elf', STONE)); };
const press = (k) => { house(k, { w: 8.6, d: 5.2, floors: [3.1, 2.5], ground: 'ashlar', upper: 'wash', timber: true, pitch: 2.4, frame: 'beam', roof: 'slates', dorm: 3, jet: 0.3, seed: 71, door: 0, glass: 'warm', chim: 2, boxes: 1 }); sign(k, 'Nhà In|Veritas', 0, 2.66, 3.06, 3, 1.05); k.at(3.1, 0, 3.2, 0, () => { k.box('beam', 0, 0, 0, 1.2, 0.8, 0.6, { grain: 1 }); k.card('books', 0, 0.8, 0.1, 1.2, 0.5); }); };
const dorm = (k) => { house(k, { w: 11, d: 5.4, floors: [2.9, 2.4, 2.4], ground: 'ashlar', upper: 'wash', pitch: 2.4, frame: 'pale', roof: 'slates', dorm: 4, seed: 73, door: 0, chim: 2, boxes: 2, quoin: 'pale', shut: '#35598c' }); sign(k, 'Ký Túc Xá', 0, 2.55, 2.94, 3, 0.85); for (const s of [-1, 1]) k.card('owlflag', s * 4.9, 2.7, 2.86, 0.9, 2.3); };

// ------------------------------------------------------------------ đồ nhỏ
const dummy = (k) => { k.box('beam', 0, 0, 0, 0.9, 0.12, 0.9, { grain: 1 }); k.rod('log', 0, 0.1, 0, 0.07, 1.2); k.lathe('straw', 0, 0.8, 0, [[0.18, 0], [0.32, 0.2], [0.3, 0.75], [0.14, 0.9]], { n: 9 }); k.bar('straw', [-0.7, 1.45, 0], [0.7, 1.45, 0], 0.11); k.lump('straw', 0, 1.92, 0, 0.21, 0.25, 0.21); k.card('crest', 0, 1.05, 0.33, 0.42, 0.5); };
const rack = (k) => { for (const x of [-1.1, 1.1]) { k.bar('beam', [x, 0, 0.35], [x, 1.4, 0], 0.06); k.bar('beam', [x, 0, -0.35], [x, 1.4, 0], 0.06); } for (const y of [0.45, 1.25]) k.box('beam', 0, y, 0.12, 2.4, 0.08, 0.08, { grain: 1 }); for (let i = 0; i < 7; i++) { const x = -0.9 + i * 0.3; k.bar('log', [x, 0, 0.4], [x, 2.1, 0.02], 0.028, { n: 5 }); k.lathe('#b9c0c8', x, 2.05, 0.02, [[0.07, 0], [0.09, 0.08], [0, 0.4]], { n: 4 }); } };
const target = (k) => { for (const x of [-0.5, 0.5]) k.bar('beam', [x, 0, 0.3], [0, 1.9, -0.05], 0.05); k.bar('beam', [0, 0, -0.7], [0, 1.9, -0.05], 0.05); const C = (r) => Array.from({ length: 18 }, (_, i) => [cos((i / 18) * PI * 2) * r, sin((i / 18) * PI * 2) * r]); k.slab('straw', C(0.62), 0.02, 0.16, { y: 1.2 }); for (const [r, c, z] of [[0.52, '#d8d0bc', 0.19], [0.36, '#a8433a', 0.2], [0.18, '#e2b84c', 0.21]]) k.slab(c, C(r), z, 0.01, { y: 1.2 }); };
const pole = (img) => (k) => { k.lathe('white', 0, 0, 0, [[0.5, 0], [0.5, 0.18], [0.36, 0.22], [0.36, 0.6], [0, 0.6]], { n: 8 }); k.rod('log', 0, 0.5, 0, 0.08, 5.4, { top: 0.06 }); k.box(IRON, 0, 5.4, 0.12, 1.5, 0.06, 0.06); k.card(img, 0, 2.2, 0.14, 1.35, 3.2); k.lump(GOLD, 0, 6, 0, 0.15); };
const hero = (id) => (k) => { k.box('white', 0, 0, 0, 1.9, 0.25, 1.9); k.box('sandstone', 0, 0.25, 0, 1.4, 1.5, 1.4); k.box('white', 0, 1.75, 0, 1.7, 0.18, 1.7); k.box('gilt', 0, 0.7, 0.71, 0.9, 0.5, 0.03); k.at(0, 1.93, 0, 0, () => statue(k, id, STONE)); };
const mosaic = (k) => sunFloor(k, 19, 0.03);
export const BITS = {
  'khảm sàn': mosaic, 'đài nhật quỹ': sundial, 'thầy vô danh': teacher, 'cửa hầm cấm': vaultDoor, 'hình nộm': dummy, 'giá giáo': rack, 'bia bắn': target, 'cờ mặt trời': pole('sunflag'), 'cờ cú mèo': pole('owlflag'), 'tượng công thần 0': hero('human'), 'tượng công thần 1': hero('lion'),
  'dốc trong': PROPS['dốc trong'],
};

/** Mẫu mượn của Aethelport, thay chữ trên biển và cờ mỏ neo bằng cờ mặt trời. */
const retitle = (fn, text) => (k) => { const card = k.card; k.card = (m, ...a) => card.call(k, m.startsWith('biển:') && text ? 'biển:' + text : m === 'anchorflag' ? 'sunflag' : m, ...a); try { fn(k); } finally { delete k.card; } };
const from = (T, id, text) => { const [w, d, fn, open] = T[id]; return [w, d, retitle(fn, text), open]; };
export const GREAT = {
  'cung mặt trời': [56, 13, sunPalace], 'đại thánh đường': [22.4, 32.6, cathedral], 'nghị viện': [24.6, 11.6, senate], 'archivum': [35, 13.4, archivum], 'đài thiên văn': [10.8, 10.8, observatory], 'tháp pháp sư': [8, 8, mageTower],
  'giảng đài': [15.6, 9.6, lectern, 'mở'], 'nhà kính': [12.4, 6.4, greenhouse], 'đình elf': [10.8, 10.8, elfPavilion, 'mở'], 'nhà in': [9, 5.6, press], 'ký túc xá': [11.4, 5.6, dorm], 'khải hoàn môn': [20.4, 5.8, triumph, 'mở'],
  'quốc khố': from(LANDMARKS, 'ngân hàng', 'Quốc Khố Solaria'), 'phòng thương mại': from(LANDMARKS, 'thương hội', 'Phòng Thương Mại'), 'nhà hát': from(LANDMARKS, 'nhà hát', 'Nhà Hát Bình Minh'), 'nhà tắm': from(LANDMARKS, 'tắm hơi', 'Nhà Tắm Công Cộng'),
  'học viện': from(LANDMARKS, 'học viện', 'Học Viện|Veritas'), 'nhà lồng chợ': from(LANDMARKS, 'chợ cá', 'Chợ Mặt Trời'), 'thiết vệ': from(LANDMARKS, 'vệ binh', 'Tổng Hành Dinh|Thiết Vệ'), 'trại lính': from(LANDMARKS, 'vệ binh', 'Trại Lính'), 'cấm vệ': from(LANDMARKS, 'cấm vệ', null), 'xưởng giáp': from(LANDMARKS, 'rèn hoàng gia', 'Xưởng Giáp|Thiết Vệ'),
  'chuồng ngựa': from(LANDMARKS, 'chuồng ngựa', 'Chuồng Chiến Mã'), 'tế bần': from(LANDMARKS, 'tế bần', null), 'quán trọ': from(LANDMARKS, 'trọ lữ khách', 'Quán Trọ|Nắng Mai'), 'quán rượu': from(LANDMARKS, 'rượu cá voi', 'Quán Rượu|Sư Tử Vàng'), 'hầm rượu': from(LANDMARKS, 'hầm rượu', 'Hầm Vang|Đồi Nho'), 'nhà buôn dwarf': from(DAWN, 'nhà buôn dwarf', null), 'kho lương': from(LANDMARKS, 'kho 1', 'Kho Lương'),
};
export const TOWN = {};
for (const id in HOMES) if (/^(nhà thợ|phố|dinh thự)/.test(id)) TOWN[id] = from(HOMES, id, null);
for (const [id, text] of [['tiệm thuốc', 'Dược Phòng|Lá Bạc'], ['tiệm bánh', 'Lò Bánh|Hạt Vàng'], ['tiệm may', 'Tiệm May|Chỉ Nắng'], ['hiệu sách', 'Hiệu Sách|Trang Cũ'], ['kim hoàn', 'Kim Hoàn|Vương Miện'], ['tạp hoá', 'Tạp Hoá|Bốn Mùa'], ['hương liệu', 'Hương Liệu|Sa Nhân'], ['cầm đồ', 'Tiệm Cầm Đồ']]) TOWN[id] = from(SHOPS, id, text);
TOWN['tiệm mực'] = from(SHOPS, 'hiệu sách', 'Giấy & Mực'); TOWN['tiệm phép'] = from(SHOPS, 'tiệm thuốc', 'Đồ Phép|Học Trò');
export const SIZE = (id) => TOWN[id] ?? GREAT[id] ?? (id === 'cối xay gió' ? [7, 7] : [5, 4.6]);
