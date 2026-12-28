// Tàu chiến dựng bằng mã cho hải chiến và bến đậu: ba hạng tàu của Kael, tàu cướp biển, tàu buôn.
// Mũi tàu quay về +x, mặt nước ở y = 0, đơn vị mét. Buồm phồng về phía mũi, xà buồm xoay chéo để nhìn từ trên cao vẫn thấy mặt buồm.
import '../city/cityTex.js';
import { GOLD, IRON } from '../map/town.js';
import { Props, propFn } from '../map/props.js';
import { defineTex } from '../map/townTex.js';

const PI = Math.PI, HALF = PI / 2;
const rnd = (i) => { const s = Math.sin(i * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); };

defineTex({
  // mui bạt sọc xanh của thuyền buôn lậu, hàng ván có khe, lưới sàn khoang, cờ đầu lâu
  stripegreen: [64, 64, (p) => { for (let x = 0; x < 64; x++) for (let y = 0; y < 64; y += 2) p((x >> 3) % 2 ? '1f5a4c' : (x >> 3) % 4 ? 'c9d8a0' : '3f8a6a', x, y, 1, 2, 0.94 + ((x * 3 + y * 5) % 7) * 0.02); }, 5],
  grating: [16, 16, (p) => { p('2a1a10', 0, 0, 16, 16); for (let i = 0; i < 16; i += 4) { p('8a5f36', i, 0, 2, 16); p('a87848', 0, i, 16, 1); } }, 5],
  starflag: [32, 22, (p) => { p('27406e', 0, 0, 32, 22); p('c9a24a', 0, 0, 32, 2); p('c9a24a', 0, 20, 32, 2); for (let i = -7; i <= 7; i++) { const w = Math.max(0, Math.round((7 - Math.abs(i)) ** 1.5 / 4)); p('fff3c4', 16 + i, 11 - w, 1, w * 2 + 1); } }, 5],
  skullflag: [32, 22, (p) => { p('16151b', 0, 0, 32, 22); p('e9e2cf', 11, 4, 10, 8); p('e9e2cf', 13, 12, 6, 3); p('16151b', 13, 7, 2, 3); p('16151b', 17, 7, 2, 3); for (let i = 0; i < 16; i++) { p('e9e2cf', 8 + i, 12 + (i >> 1), 2, 1); p('e9e2cf', 23 - i, 12 + (i >> 1), 2, 1); } }, 5],
});

/** Khẩu đại bác trên boong, nòng hướng +z. */
function gun(k, s = 1, mat = IRON) {
  k.box('beam', 0, 0, 0, 0.5 * s, 0.32 * s, 0.9 * s, { t: 0.9 });
  k.bar(mat, [0, 0.45 * s, -0.5 * s], [0, 0.5 * s, 0.85 * s], 0.2 * s, { top: 0.15 * s, n: 8, t: 1.5 });
  for (const a of [-1, 1]) for (const b of [-0.3, 0.3]) k.rod('beam', a * 0.3 * s, 0.02, b * s, 0.13 * s, 0.1 * s, { rz: HALF, n: 7, t: 0.7 });
}

/**
 * Một con tàu buồm. o: {L, W, H: dài, rộng, cao mạn; wood: độ sáng gỗ hoặc màu; trim: màu nẹp; masts: [[x, cao, rộng buồm, chất vải]…]; sail, sailT: vải và màu buồm;
 * jib: có buồm mũi; castle: số tầng lầu đuôi; guns: số pháo mỗi mạn; flag: ảnh cờ hoặc màu; furled: buồm cuộn (đậu bến); ram: mũi húc}
 */
export const buildShip = (o) => (k) => {
  const { L, W, H, wood = 0.78, trim = '#24508a', sail: cloth = 'sail', sailT = 1, castle = 1, guns = 3 } = o;
  const draft = H * 0.28, y1 = H * 0.46, half = L / 2;
  k.float = true;
  const sec = k.hull('plank', L, W, H, draft, { t: wood, rim: 0.05 + L * 0.005, rt: o.rimT ?? 1.25 });
  k.deck(sec, y1, 0, 14);
  // nẹp màu chạy dọc mạn, đai gỗ sẫm bên dưới
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) {
    const a = sec(i), b = sec(i + 1), up = H * 0.075, m = (q, t) => [q[2][0] + (q[3][0] - q[2][0]) * t, q[2][1] + (q[3][1] - q[2][1]) * t, (q[2][2] + (q[3][2] - q[2][2]) * t) * s * 1.012];
    k.bar('cloth', [a[3][0], a[3][1] - up, a[3][2] * s * 1.01], [b[3][0], b[3][1] - up, b[3][2] * s * 1.01], H * 0.036, { t: trim });
    k.bar('beam', m(a, 0.1), m(b, 0.1), H * 0.028, { t: 0.6 });
  }
  // pháo: cửa pháo hai bên mạn, thân pháo trên boong
  for (let i = 0; i < guns; i++) {
    const x = guns === 1 ? 0 : -L * 0.2 + (L * 0.46 * i) / (guns - 1), u = Math.round((x / L + 0.5) * 14), q = sec(Math.min(13, u)), z = (q[2][2] + q[3][2]) / 2, y = (q[2][1] + q[3][1]) / 2 - H * 0.06;
    for (const s of [-1, 1]) {
      k.box('dark', x, y - H * 0.05, s * z, H * 0.17, H * 0.13, 0.16);
      k.box('cloth', x, y + H * 0.1, s * (z + 0.1), H * 0.2, 0.06, H * 0.12, { t: trim, rx: s * -0.5 });
      k.bar(o.gilded ? 'gilt' : IRON, [x, y, s * (z - 0.2)], [x, y + 0.04, s * (z + 0.42)], H * 0.045, { n: 7, t: 1.4 });
      k.at(x, y1 + 0.04, s * (z - 1.05), s > 0 ? 0 : PI, () => gun(k, L > 18 ? 0.95 : 0.8, o.gilded ? 'gilt' : IRON));
    }
  }
  // lầu đuôi
  const cw = W * 0.8, cl = L * 0.23, cx = -half + cl / 2 + L * 0.015;
  let top = y1;
  for (let i = 0; i < castle; i++) {
    const l = cl * (1 - i * 0.38), w = cw * (1 - i * 0.12), h = H * (i ? 0.46 : 0.56), x = cx - (cl - l) / 2;
    k.box('plank', x, top, 0, l, h, w, { grain: 1, t: (typeof wood === 'number' ? wood : 0.8) * 1.12 });
    for (const s of [-1, 1]) k.at(x, 0, (s * w) / 2, s > 0 ? 0 : PI, () => { for (let n = 0; n < 3 - i; n++) k.window(-l * 0.3 + (n * l * 0.6) / Math.max(1, 2 - i), top + h * 0.3, 0.01, { glass: 'warm', frame: 'beam', w: 0.42, h: 0.5 }); });
    k.at(x - l / 2, 0, 0, -HALF, () => { for (const n of [-1, 0, 1]) k.window(n * w * 0.28, top + h * 0.3, 0.02, { glass: 'warm', frame: 'beam', w: 0.5, h: 0.55 }); k.box('gilt', 0, top + h * 0.05, 0.05, w * 0.9, 0.12, 0.1); });
    top += h;
    k.box('plank', x, top, 0, l + 0.35, 0.14, w + 0.35, { grain: 1, t: 1.15 });
    k.box('cloth', x, top - 0.07, 0, l + 0.42, 0.1, w + 0.42, { t: trim });
    for (const s of [-1, 1]) { k.bar('beam', [x - l / 2, top + 0.62, (s * w) / 2], [x + l / 2, top + 0.62, (s * w) / 2], 0.05, { t: 1.2 }); for (let e = -l / 2; e <= l / 2; e += 0.55) k.rod('beam', x + e, top, (s * w) / 2, 0.035, 0.62, { n: 5, t: 1.1 }); }
    if (i === castle - 1) { k.at(x - l / 2 + 0.1, top, 0, 0, () => k.lantern(0, 0.4, 0, false)); k.at(x + l * 0.12, top + 0.1, 0, HALF, () => { k.wheel(0, 0.75, 0, 0.5); k.box('beam', 0, 0, 0, 0.2, 0.7, 0.2); }); }
  }
  k.at(cx + cl / 2 + 0.03, y1, 0, HALF, () => k.card('doorwood', 0, 0, 0.02, 0.75, Math.min(1.5, H * 0.5)));
  // nắp khoang, hàng hoá
  for (const x of [L * 0.02, L * 0.2]) { k.box('beam', x, y1 + 0.02, 0, L * 0.085, 0.16, W * 0.26, { t: 0.9 }); k.box('grating', x, y1 + 0.17, 0, L * 0.075, 0.03, W * 0.22); }
  if (o.cargo) for (let i = 0; i < o.cargo; i++) { const x = -L * 0.12 + rnd(i) * L * 0.42, z = (rnd(i + 7) - 0.5) * W * 0.4; if (i % 3) k.crate(x, y1 + 0.05, z, 0.6 + rnd(i + 2) * 0.3, rnd(i) * 3); else k.at(x, y1 + 0.05, z, 0, () => k.barrel(0, 0, 0.9)); }
  // cột buồm
  k.furled = !!o.furled;
  const sail = propFn('__buồm'), brace = o.furled ? 0 : 0.36;
  for (const [mx, h, w, mat] of o.masts ?? []) {
    const y0 = mx < cx + cl / 2 ? top : y1, x = mx;
    k.rod('log', x, y0, 0, 0.1 + L * 0.006, h - y0, { top: 0.09 });
    if (h > 8) k.lathe('beam', x, h * 0.66, 0, [[0.4, 0], [0.55, 0.3], [0.5, 0.3]], { n: 9 });
    const tiers = h > 9 ? [[y0 + (y0 > y1 ? 0.8 : 1.7), h * 0.62, 1], [h * 0.665, h * 0.94, 0.72]] : [[y0 + 1.3, h * 0.92, 1]];
    k.at(x, 0, 0, brace, () => {
      for (const [a, b, q] of tiers) {
        if (b - a < 0.8) continue;
        const z = (w / 2) * q;
        sail(k, mat ?? cloth, [[0.26, a, z], [0.26, a, -z], [0.24, b, -z * 0.86], [0.24, b, z * 0.86]], [w * 0.2, 0, 0], { t: sailT, yard: [[0.18, b, -z - 0.25], [0.18, b, z + 0.25], 0.06 + L * 0.002], roll: 0.14 + L * 0.005 });
        if (!o.furled) k.bar('log', [0.2, a, -z - 0.15], [0.2, a, z + 0.15], 0.05);
      }
    });
    for (const s of [-1, 1]) for (const e of [-0.6, 0, 0.6]) k.bar('#5d4c33', [x, h * 0.66, 0], [x + e, H * 0.78, s * W * 0.44], 0.022, { n: 4 });
    k.at(x, h, 0, o.furled ? 0 : 0.5, () => { if (o.flag && mx === o.masts[Math.min(1, o.masts.length - 1)][0]) k.slab(o.flag, [[0, -0.5], [0, 0.55], [-1.9, 0.45], [-1.9, -0.4]], -0.015, 0.03, { fit: [-1.9, -0.5, 1.9, 1.05] }); else k.slab('cloth', [[0, -0.05], [0, 0.45], [-1.7, 0.2]], 0, 0.03, { t: o.pennant ?? trim }); });
  }
  if (o.lateen) for (const [x, h, w] of o.lateen) { k.rod('log', x, y1, 0, 0.14, h, { top: 0.08 }); sail(k, cloth, [[x + w * 0.72, y1 + 0.9, 0.05], [x - w * 0.42, y1 + 1.3, w * 0.22], [x - w * 0.12, y1 + h, 0.1], [x + 0.04, y1 + h * 1.04, 0]], [0, 0, w * 0.18], { t: sailT, yard: [[x + w * 0.76, y1 + 0.85, 0], [x - w * 0.16, y1 + h * 1.08, 0.05], 0.06], roll: 0.13 }); k.slab('cloth', [[0, 0], [0, 0.45], [-1.4, 0.22]], 0, 0.03, { x, y: y1 + h, t: o.pennant ?? trim }); }
  // cột mũi, buồm tam giác mũi, tượng đầu mũi
  const bow = sec(14)[3];
  if (o.jib !== false) {
    k.bar('log', [half * 0.82, bow[1] - 0.2, 0], [half * 1.32, bow[1] + H * 0.5, 0], 0.08 + L * 0.004, { top: 0.05 });
    const m = (o.masts ?? o.lateen).at(-1);
    sail(k, cloth, [[half * 1.29, bow[1] + H * 0.48, 0], [m[0] + 1, bow[1] + 0.3, 0.3], [m[0] + 0.25, m[1] * 0.86, 0], [m[0] + 0.28, m[1] * 0.87, 0]], [0, 0, W * 0.16], { t: sailT, roll: 0.13 });
  }
  if (o.ram) { k.bar(IRON, [half * 0.9, bow[1] * 0.5, 0], [half * 1.24, bow[1] * 0.42, 0], 0.35, { top: 0.04, t: 1.5 }); for (const s of [-1, 1]) k.bar(IRON, [half * 0.84, bow[1] * 0.8, s * 0.5], [half * 1.05, bow[1] * 0.75, s * 0.62], 0.16, { top: 0.03, t: 1.4 }); }
  else k.lump('gilt', half * 1.02, bow[1] * 0.86, 0, 0.42, 0.34, 0.24);
  if (o.canopy) {   // mui bạt sọc dài che boong, hàng chèo hai bên
    const cl2 = L * 0.52, cx2 = L * 0.06, ch = H * 0.62;
    for (let x = cx2 - cl2 / 2; x <= cx2 + cl2 / 2 + 0.01; x += cl2 / 4) for (const s of [-1, 1]) k.rod('log', x, y1, s * W * 0.36, 0.06, ch, { n: 6 });
    const n = 7; for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * PI * 0.8, b = ((i + 1) / n - 0.5) * PI * 0.8, r = W * 0.45, p = [Math.sin(a) * r, Math.cos(a) * r * 0.55], q = [Math.sin(b) * r, Math.cos(b) * r * 0.55]; k.box(o.canopy, cx2, y1 + ch - 0.1 + (p[1] + q[1]) / 2 - r * 0.16, (p[0] + q[0]) / 2, cl2 + 0.5, 0.05, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.03, { rx: Math.atan2(p[1] - q[1], q[0] - p[0]) }); }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const x = cx2 - cl2 / 2 + (i * cl2) / 7; k.bar('log', [x, y1 + 0.35, s * W * 0.4], [x - 0.5, -0.1, s * (W * 0.5 + 1.9)], 0.05); k.box('plank', x - 0.56, -0.25, s * (W * 0.5 + 2.1), 0.16, 0.3, 0.75, { t: 1.2 }); }
  }
  if (o.mortar) { k.lathe(IRON, L * 0.02, y1 + 0.05, 0, [[0.95, 0], [1, 0.3], [0.7, 0.35], [0.62, 1.1], [0.72, 1.2], [0.42, 1.2], [0.4, 0.6]], { n: 12, t: 1.4 }); k.lathe('beam', L * 0.02, y1, 0, [[1.3, 0], [1.25, 0.2], [0, 0.22]], { n: 10 }); for (let i = 0; i < 6; i++) k.lump(IRON, L * 0.15 + (i % 3) * 0.55, y1 + 0.3 + (i > 2 ? 0.35 : 0), -W * 0.2 + (i % 2) * 0.35, 0.27, 0.27, 0.27, { t: 1.2 }); }
  if (o.spikes) for (let i = 2; i < 13; i += 1) for (const s of [-1, 1]) { const q = sec(i)[3]; k.bar(IRON, [q[0], q[1] - 0.1, q[2] * s], [q[0] + 0.1, q[1] + 0.35, (q[2] + 0.8) * s], 0.1, { top: 0.02, n: 5, t: 1.6 }); }
  k.solid(0, -0.6, 0, L * 0.9, H, W * 0.85);
};

const three = (L, h) => [[-L * 0.27, h * 0.8, L * 0.24], [-L * 0.02, h, L * 0.33], [L * 0.24, h * 0.86, L * 0.28]];
/** Hình dáng của từng loại tàu. L, W dùng cho cả va chạm. */
export const HULLS = {
  haiau: { L: 13.5, W: 4.4, H: 2.7, wood: 0.92, trim: '#2f8a86', masts: [[0.4, 11.2, 6.2]], castle: 1, guns: 3, pennant: '#2f8a86' },
  songbac: { L: 17.5, W: 5.2, H: 3.2, wood: 0.74, trim: '#4f7fb8', masts: [[-3, 12.4, 5.4], [3.2, 13.4, 5.8]], castle: 1, guns: 4, pennant: '#4f7fb8' },
  binhminh: { L: 22, W: 6.2, H: 3.8, wood: '#7c6a60', rimT: 1.5, trim: '#d8a441', masts: three(22, 15), castle: 2, guns: 6, pennant: '#c8323a' },
  xuong: { L: 9.5, W: 3.2, H: 1.9, wood: 0.7, trim: '#3b2a2a', lateen: [[0.3, 6.6, 6]], sail: 'sail', sailT: '#6a6468', castle: 0, guns: 1, jib: false, pennant: '#c8323a', ram: 1 },
  mui: { L: 15.5, W: 4.8, H: 2.6, wood: 1.0, trim: '#a8322c', canopy: 'stripegreen', masts: [], castle: 1, guns: 2, jib: false, cargo: 5, rimT: 1.4 },
  buomdo: { L: 18.5, W: 5.6, H: 3.1, wood: 1.02, trim: '#5a2a20', masts: three(18.5, 11.6), sailT: '#c02a2e', castle: 1, guns: 4, pennant: '#201a20', rimT: 0.8 },
  coi: { L: 13, W: 5.2, H: 2.7, wood: 0.62, trim: '#6a3a86', masts: [[-3.6, 9, 4.6]], sailT: '#7a4a96', castle: 1, guns: 1, jib: false, mortar: 1, pennant: '#6a3a86' },
  rangvang: { L: 22, W: 6.4, H: 3.8, wood: 0.8, trim: '#d8a441', masts: three(22, 14.4), sailT: '#d0982c', castle: 2, guns: 6, flag: 'skullflag', pennant: '#8c2f2a', ram: 1 },
  hackinh: { L: 27, W: 7.6, H: 4.6, wood: '#4a4148', trim: '#8a2434', masts: three(27, 17.5), sailT: '#3c3644', castle: 2, guns: 7, flag: 'skullflag', pennant: '#b0202c', ram: 1, spikes: 1, rimT: 0.7 },
  buon: { L: 18, W: 5.8, H: 3.2, wood: 0.98, trim: '#3f7a4a', masts: [[-3.2, 11.4, 5.2], [3.2, 12.2, 5.6]], castle: 1, guns: 0, cargo: 8, pennant: '#3f7a4a' },
};
const cache = new Map();
/** Nâng cấp hiếm nhìn thấy được: g pháo mạ vàng, h vỏ sẫm bọc giáp gai, s buồm tím Hư Không, m cờ sao của Sao Mai. */
const LOOKS = { g: { gilded: 1 }, h: { wood: '#5b5360', rimT: 0.8, spikes: 1 }, s: { sailT: '#7d68b8' }, m: { flag: 'starflag' } };
/** Mẫu tàu (make() cho một bản mới dùng chung hình khối). furled: buồm cuộn, để đậu ở bến. */
export function shipModel(id, furled = false, look = '') {
  const key = id + furled + look;
  if (!cache.has(key)) { const k = new Props(); buildShip(Object.assign({ ...HULLS[id], furled }, ...[...look].map((c) => LOOKS[c])))(k); cache.set(key, k.build()); }
  return cache.get(key);
}
export { GOLD };
