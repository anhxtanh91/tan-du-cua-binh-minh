// Bến cảng tấp nập: hàng hoá chất trên cầu đá, ván bắc lên tàu, đồ treo trước cửa phố, và thuỷ thủ, phu khuân vác đi lại giữa bờ và boong.
// Người ở đây đi theo đường gấp khúc định sẵn có cả độ cao (route), không qua bộ tìm đường: boong tàu và ván cầu không nằm trên lưới.
import { propFn } from '../map/props.js';

const PI = Math.PI, HALF = PI / 2, IRON = '#3a3c44', rnd = (i) => { const v = Math.sin(i * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };

// ------------------------------------------------------------------ hàng hoá
/** Thùng rượu nằm chồng thành chóp trên giá gỗ. */
function kegs(k) { const lay = (x, y, s = 1) => k.at(x, y, 0, 0, () => { k.rod('plank', 0, -0.4 * s, 0, 0.3 * s, 0.8 * s, { rx: HALF, n: 11, t: 1.05 }); for (const z of [-0.26, 0, 0.26]) k.rod(IRON, 0, -0.03, z * s, 0.315 * s, 0.06, { rx: HALF, n: 11, t: 1.3 }); k.rod('beam', 0, -0.01, 0.405 * s, 0.24 * s, 0.02, { rx: HALF, n: 11 }); }); for (const x of [-0.62, 0, 0.62]) lay(x, 0.36); for (const x of [-0.31, 0.31]) lay(x, 0.88); lay(0, 1.4); for (const z of [-0.25, 0.25]) k.box('beam', 0, 0, z, 2, 0.08, 0.1, { grain: 1 }); }
/** Kiện vải lụa buộc dây. */
function bales(k) { const c = ['#a8483a', '#4a6a96', '#c8a050', '#5a8a68', '#8a5a92']; for (const [i, [x, y, z, r]] of [[-0.45, 0, 0, 0.06], [0.42, 0, 0.05, -0.1], [0, 0.5, 0, 0.16]].entries()) k.at(x, y, z, r, () => { k.box('cloth', 0, 0, 0, 0.78, 0.5, 0.6, { t: c[i % 5] }); for (const q of [-0.2, 0.2]) k.box('#6d5a3c', q, -0.01, 0, 0.05, 0.53, 0.63); }); for (let i = 0; i < 3; i++) k.rod('cloth', -0.3 + i * 0.22, 0.2 + (i % 2) * 0.02, 0.48, 0.1, 0.6, { rx: 0.35, n: 8, t: c[(i + 3) % 5] }); }
/** Rọ cá, cua đan mây. */
function creels(k) { for (const [x, y, z, s] of [[-0.42, 0, 0, 1], [0.38, 0, 0.1, 0.9], [-0.02, 0, 0.42, 0.75]]) { k.lathe('thatch', x, y, z, [[0.24 * s, 0], [0.34 * s, 0.3 * s], [0.31 * s, 0.4 * s], [0.27 * s, 0.38 * s], [0, 0.33 * s]], { n: 10, t: 0.85 }); for (let i = 0; i < 6; i++) k.lump(['#9fb4c0', '#c8d4d8', '#7f98a8', '#d08a6a'][i % 4], x + (rnd(i + x) - 0.5) * 0.36 * s, 0.4 * s, z + (rnd(i * 3) - 0.5) * 0.36 * s, 0.13 * s, 0.05, 0.06, { n: 0 }); } }
/** Cuộn dây neo và phao. */
function ropes(k) { for (const [x, z, r, n] of [[-0.3, 0, 0.36, 4], [0.42, 0.16, 0.26, 3]]) for (let i = 0; i < n; i++) k.lathe('cloth', x, i * 0.09, z, [[r * 0.5, 0], [r, 0.01], [r, 0.08], [r * 0.5, 0.09]], { n: 12, t: i % 2 ? '#b59a66' : '#a08850' }); k.lathe('cloth', 0.3, 0.3, -0.25, [[0, 0], [0.2, 0.12], [0.2, 0.26], [0, 0.4]], { n: 9, t: '#b0402f' }); }
/** Bao gạo, bao hạt chất thành đống. */
function sacks(k) { for (const [x, y, z] of [[-0.5, 0, 0], [0, 0, 0.06], [0.5, 0, 0], [-0.25, 0.34, 0], [0.26, 0.34, 0.02], [0, 0.66, 0], [0.15, 0, 0.45]]) k.sack(x, y, z, 1, x > 0.2 ? '#bfa470' : '#d6bf92'); }
/** Hòm lớn phủ bạt, chằng dây. */
function tarpLoad(k) { k.crate(-0.35, 0, 0, 0.8, 0); k.crate(0.45, 0, 0, 0.8, 0); k.slab('cloth', [[-0.88, 0.45], [-0.8, 0.86], [-0.3, 1.02], [0.35, 0.98], [0.86, 0.86], [0.94, 0.42]], -0.46, 0.92, { t: '#6f7c66' }); for (const x of [-0.4, 0.4]) k.box('#8d7648', x, 0.98, 0, 0.05, 0.05, 0.96); }
/** Hòm gỗ xếp tầng. */
function crateTower(k) { k.crate(-0.36, 0, 0, 0.7, 0.04); k.crate(0.4, 0, 0.02, 0.7, -0.05); k.crate(-0.3, 0.7, 0, 0.62, 0.1, 1.1); k.crate(0.36, 0.7, 0, 0.55, -0.12, 0.92); k.crate(0, 1.3, 0, 0.5, 0.3); }
/** Rương hàng quý mở nắp và chum gốm. */
function wares(k) { k.box('plank', -0.3, 0, 0, 0.8, 0.42, 0.5, { grain: 1, t: 0.9 }); k.box('plank', -0.3, 0.42, -0.24, 0.82, 0.4, 0.08, { grain: 1, rx: -0.3 }); for (const x of [-0.62, 0.02]) k.box('gilt', x, 0, 0, 0.07, 0.44, 0.53); for (let i = 0; i < 9; i++) k.lump(['#e8c25a', '#c0485a', '#4f8ac0', '#e8e0c8'][i % 4], -0.3 + (rnd(i) - 0.5) * 0.6, 0.45, (rnd(i + 9) - 0.5) * 0.3, 0.09, 0.07, 0.09, { n: 0 }); for (const [x, z, t] of [[0.45, -0.05, '#a45a3a'], [0.72, 0.18, '#7a5a42'], [0.38, 0.3, '#5f7f86']]) k.lathe(t, x, 0, z, [[0.1, 0], [0.19, 0.16], [0.18, 0.36], [0.08, 0.46], [0.11, 0.54], [0, 0.5]], { n: 9 }); }
/** Lồng gà chờ xuống tàu. */
function coops(k) { for (const [x, y] of [[-0.35, 0], [0.4, 0], [0, 0.52]]) { k.box('plank', x, y, 0, 0.68, 0.06, 0.5, { grain: 1 }); k.box('plank', x, y + 0.44, 0, 0.68, 0.05, 0.5, { grain: 1 }); for (let i = 0; i < 6; i++) for (const z of [-0.23, 0.23]) k.rod('log', x - 0.3 + i * 0.12, y + 0.05, z, 0.016, 0.4, { n: 4 }); k.lump('#e8e0d0', x - 0.08, y + 0.2, 0, 0.14, 0.12, 0.1); k.lump('#e8e0d0', x + 0.06, y + 0.32, 0.02, 0.06); k.lump('#c0392b', x + 0.06, y + 0.39, 0.02, 0.03); } }
/** Gỗ súc bó thành đống. */
function logs(k) { for (const [z, y] of [[-0.32, 0.15], [0, 0.15], [0.32, 0.15], [-0.16, 0.42], [0.16, 0.42]]) k.bar('log', [-0.95, y, z], [0.95, y, z], 0.15, { n: 8 }); for (const x of [-0.6, 0.6]) k.box('#8d7648', x, 0, 0, 0.05, 0.6, 0.98); }
/** Cân hàng của thuế quan. */
function scales(k) { k.box('rock', 0, 0, 0, 0.6, 0.16, 0.5); k.rod(IRON, 0, 0.1, 0, 0.05, 1.7, { t: 1.6 }); k.bar('gilt', [-0.75, 1.72, 0], [0.75, 1.66, 0], 0.035); for (const s of [-1, 1]) { for (const q of [-0.18, 0.18]) k.bar('#6d5a3c', [s * 0.72, 1.68, 0], [s * 0.72 + q, 0.75, 0], 0.012, { n: 4 }); k.lathe('gilt', s * 0.72, 0.68, 0, [[0.05, 0], [0.27, 0.07], [0, 0.05]], { n: 10 }); } k.sack(-0.72, 0.72, 0, 0.6); k.box(IRON, 0.72, 0.73, 0, 0.2, 0.18, 0.2, { t: 1.6 }); }
const GOODS = { 'chồng thùng rượu': kegs, 'kiện vải': bales, 'rọ cá': creels, 'cuộn dây': ropes, 'chồng bao': sacks, 'hòm phủ bạt': tarpLoad, 'hòm xếp tầng': crateTower, 'rương hàng': wares, 'lồng gà': coops, 'gỗ súc': logs };
const NAMES = Object.keys(GOODS);

/** Ván cầu bắc từ bến lên mạn tàu: gốc ở đầu dưới, dài về +z. */
const gangway = (rise, run) => (k) => { const L = Math.hypot(rise, run), a = Math.atan2(rise, run); k.box('plank', 0, rise / 2 - 0.02, run / 2, 0.95, 0.07, L, { rx: -a, grain: 1, t: 1.1 }); for (let i = 1; i < 8; i++) k.box('beam', 0, (rise * i) / 8 + 0.03, (run * i) / 8, 0.95, 0.05, 0.07); for (const s of [-1, 1]) { for (const t of [0.05, 0.95]) k.rod('beam', s * 0.46, rise * t, run * t, 0.035, 0.75, { n: 5 }); k.bar('#8d7648', [s * 0.46, rise * 0.05 + 0.7, run * 0.05], [s * 0.46, rise * 0.95 + 0.7, run * 0.95], 0.025, { n: 4 }); } };

// ------------------------------------------------------------------ đồ gắn vào mặt nhà trong phố
/** Biển treo thò ra ngoài đường, hình tuỳ nghề. */
const bladeSign = (kind) => (k) => {
  k.bar(IRON, [0, 0.72, 0], [0, 0.72, 0.95], 0.028, { t: 1.4 }); k.bar(IRON, [0, 0.32, 0], [0, 0.7, 0.5], 0.018, { t: 1.4 });
  k.at(0, 0, 0.62, 0.62, () => {
    k.box('plank', 0, 0, 0, 0.62, 0.58, 0.06, { grain: 1, t: [0.95, 0.8, 1.05, 0.7][kind] }); for (const y of [0, 0.55]) k.box('beam', 0, y, 0, 0.68, 0.06, 0.09); for (const s of [-0.2, 0.2]) k.bar(IRON, [s, 0.6, 0], [s, 0.72, 0], 0.012, { n: 4 });
    for (const z of [0.04, -0.04]) {
      if (kind === 0) { k.box('#e8c25a', -0.04, 0.15, z, 0.22, 0.24, 0.03); k.box('#fff4d8', -0.04, 0.38, z, 0.25, 0.07, 0.035); k.box('#c79a42', 0.12, 0.2, z, 0.1, 0.13, 0.025); } else if (kind === 1) { k.box('#c8a070', 0, 0.2, z, 0.34, 0.17, 0.03); for (const x of [-0.1, 0, 0.1]) k.box('#7a5030', x, 0.24, z, 0.03, 0.1, 0.04); } else if (kind === 2) { k.box('#c9d2da', -0.05, 0.23, z, 0.3, 0.12, 0.03); k.box('#c9d2da', 0.15, 0.2, z, 0.08, 0.18, 0.03); k.box('#22252c', -0.14, 0.28, z, 0.03, 0.03, 0.04); } else { k.box('#d8d4c8', 0, 0.12, z, 0.05, 0.34, 0.03); k.box('#c79a42', 0, 0.2, z, 0.2, 0.05, 0.035); }
    }
  });
};
/** Giá bày hàng trước tiệm. */
function crateRack(k) { for (const [y, z] of [[0.3, 0.12], [0.58, -0.14]]) { k.box('plank', 0, y, z, 1.35, 0.05, 0.34, { grain: 1, rx: 0.25 }); for (let i = 0; i < 3; i++) { k.box('beam', -0.44 + i * 0.44, y + 0.02, z, 0.4, 0.13, 0.3, { grain: 1, rx: 0.25 }); for (let j = 0; j < 7; j++) k.lump(['#c8432f', '#e8a83c', '#6f9a3a', '#e8d8a0', '#8a4a86', '#d87a2c'][(i * 2 + Math.round(y * 5)) % 6], -0.56 + i * 0.44 + (j % 4) * 0.08, y + 0.17, z + (j > 3 ? 0.08 : -0.03), 0.06, 0.06, 0.06, { n: 0 }); } } for (const x of [-0.62, 0.62]) for (const [z, h] of [[0.24, 0.3], [-0.26, 0.62]]) k.box('beam', x, 0, z, 0.07, h, 0.07); }
/** Ống máng và thùng hứng nước mưa. */
function rainPipe(k) { k.rod(IRON, 0, 0.75, 0.04, 0.05, 1.85, { n: 7, t: 1.5 }); for (const y of [0.95, 1.75, 2.45]) k.box(IRON, 0, y, 0.03, 0.17, 0.05, 0.1, { t: 1.2 }); k.barrel(0.02, 0.34, 0.95); k.rod('nước:#3f7086', 0.02, 0.68, 0.34, 0.24, 0.03, { n: 10 }); }
/** Chổi, xẻng, thang dựa tường. */
function tools(k) { for (const s of [-0.18, 0.18]) k.bar('beam', [s - 0.35, 0, 0.42], [s - 0.35, 2.3, 0.05], 0.035, { n: 4 }); for (let i = 1; i < 7; i++) k.bar('beam', [-0.55, i * 0.32, 0.42 - i * 0.052], [-0.15, i * 0.32, 0.42 - i * 0.052], 0.024, { n: 4 }); k.bar('log', [0.3, 0.3, 0.22], [0.2, 1.4, 0.05], 0.022, { n: 4 }); k.lathe('thatch', 0.32, 0, 0.25, [[0.15, 0], [0.05, 0.36], [0, 0.36]], { n: 7 }); k.bar('log', [0.6, 0.3, 0.2], [0.55, 1.35, 0.05], 0.022, { n: 4 }); k.box(IRON, 0.61, 0, 0.21, 0.22, 0.32, 0.03, { t: 1.8 }); }
/** Hàng rào cọc xích ở mép hè. */
function chainPosts(k) { for (const x of [-1, 0, 1]) { k.lathe('ashlar', x, 0, 0, [[0.16, 0], [0.12, 0.1], [0.12, 0.6], [0.17, 0.66], [0, 0.8]], { n: 8 }); } for (const x of [-0.5, 0.5]) for (let i = 0; i < 6; i++) { const y = (q) => 0.5 - 0.16 * Math.sin((q / 6) * PI); k.bar(IRON, [x - 0.4 + i * 0.133, y(i), 0], [x - 0.4 + (i + 1) * 0.133, y(i + 1), 0], 0.022, { n: 4, t: 1.5 }); } }
export const PORT = {
  ...GOODS, 'cân hàng': scales, 'ván cầu cao': gangway(1.52, 1.95), 'ván cầu thấp': gangway(0.84, 1.85), 'cọc xích': chainPosts,
  'biển treo 0': bladeSign(0), 'biển treo 1': bladeSign(1), 'biển treo 2': bladeSign(2), 'biển treo 3': bladeSign(3), 'giá hàng': crateRack, 'ống máng': rainPipe, 'đồ dựa tường': tools,
  'lều lính': (k) => propFn('lều lính')(k),
};
export const goodsAt = (r) => NAMES[Math.floor(r * NAMES.length) % NAMES.length];

/** Tàu có boong đi được: s cỡ vẽ, deck độ cao boong, rim độ cao mạn, side từ tim bến ra mạn, plank chỗ bắc ván (toạ độ tàu), at các chỗ đứng trên boong. */
const DECK = {
  'tàu chiến': { deck: 0.51, rim: 1.52, side: 3.55, plank: 3.3, at: [[3.3, 0.2], [0.7, 0.1], [-2.4, -0.9], [-3.6, 0.5], [6.2, 0], [0.4, 1.7], [1.2, -0.6]], nest: [-0.8, 9.95] },
  'tàu lớn cuộn': { deck: 0.14, rim: 0.84, side: 3.45, plank: 1.3, at: [[1.3, 0.1], [-0.9, 0.4], [-1.5, -0.6], [2.6, 0.2], [0.2, -0.7]] },
  'thuyền rồng cuộn': { deck: -1, at: [[1.6, 0], [-1.7, 0.1]] }, 'thuyền buồm cuộn': { deck: -1.02, at: [[-1.2, 0]] },
};
DECK['tàu buôn'] = DECK['tàu chiến'];

/** Bắc ván cầu lên các tàu lớn, chất hàng hai mép cầu đá, dựng cân trước Thuế Quan. Gọi trong makePlan sau khi tàu đã đậu. */
export function stock(P, t) {
  const { QUAY, PIERS, put } = t;
  let s = 41;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (const q of P.ships) {
    const D = DECK[q.id], f = Math.cos(q.ry) > 0 ? 1 : -1;
    if (!D) continue;
    q.deck = D; q.f = f;
    if (!D.plank) continue;
    q.px = q.x + f * D.plank * q.s;
    P.items.push({ id: D.rim > 1 ? 'ván cầu cao' : 'ván cầu thấp', x: q.px, z: q.pz + q.e * 1.75, y: 0, ry: q.e > 0 ? 0 : PI });
  }
  for (const [z, len] of PIERS) for (const e of [-1, 1]) for (let x = QUAY.x - 3; x > QUAY.x - len + 1.5; x -= 2.05) {
    const y = z + e * 2.15;
    if (r() < 0.12 || P.ships.some((q) => q.px !== undefined && q.pz === z && q.e === e && Math.abs(q.px - x) < 1.6) || (P.spots['mạn tàu'] ?? []).some((q) => Math.hypot(q.x - x, q.z - y) < 1.3) || P.solids.some((q) => q.r && Math.hypot(q.x - x, q.z - y) < q.r + 0.75)) continue;
    put(goodsAt(r()), x, y, { s: 0.92, ry: e > 0 ? 0 : (r() - 0.5) * 0.2 }, 0.62);
  }
  P.piers = PIERS;
  put('cân hàng', -186, -11, {}, 0.6);
}

/** Người trên bến và trên tàu. add(người): đưa thẳng vào danh sách dân. */
export function crew(plan, QUAY, tints, add) {
  let s = 733;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(r() * l.length)];
  const person = (o) => add({ sheet: 'farmer', talk: 'thuỷ', tint: pick(tints.sea), k: 1, speed: 1.4 + r() * 0.5, sched: [], ...o });
  // phu vác hàng dọc mép bến, từ cầu này sang cầu khác
  for (let i = 0; i < 34; i++) { const a = plan.piers[i % 6], b = plan.piers[(i % 6 + 1 + (i % 2)) % 6], x = QUAY.x + 8.5 + r() * 1.2, z0 = a[0] + (r() - 0.5) * 3, z1 = b[0] + (r() - 0.5) * 3; person({ talk: i % 3 ? 'phu' : 'thuỷ', stripe: i % 3 ? 0 : 1, tint: pick(i % 3 ? tints.poor : tints.sea), route: { hours: [5.5 + r(), 18 + r() * 2], load: i % 5, way: i % 2 ? 1 : -1, pts: [{ x: x - 7 - r() * 20, z: a[0] - 0.7, y: 0, act: 'lift', wait: 2 }, { x: x - 1, z: a[0] - 0.7, y: 0 }, { x, z: z0, y: 0 }, { x, z: z1, y: 0, act: 'lift', wait: 2.4 }] } }); }
  for (const q of plan.ships) {
    const D = q.deck;
    if (!D) continue;
    const on = ([x, z], act, wait) => ({ x: q.x + q.f * x * q.s, z: q.z + q.f * z * q.s, y: D.deck, act, wait });
    if (D.plank) {
      const n = D.rim > 1 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const lane = -0.95 + (i % 3) * 0.42, a = q.pz + lane, sx = QUAY.x + 3.6 + (i % 2) * 1.9 + r();
        // từ đống hàng trên bờ dọc cầu đá, lên ván, xuống boong; phu bốc hàng xuống tàu hoặc dỡ hàng lên bờ
        person({ talk: 'phu', tint: pick(tints.poor), route: { hours: [5.4 + r(), 18 + r()], load: Math.floor(r() * 5), way: i % 2 ? 1 : -1, pts: [{ x: sx, z: q.pz + (i % 3 - 1) * 1.4, y: 0, act: 'lift', wait: 2.2 }, { x: QUAY.x - 0.5, z: a, y: 0 }, { x: q.px, z: a, y: 0 }, { x: q.px, z: q.pz + q.e * 1.7, y: 0 }, { x: q.px, z: q.pz + q.e * (D.side + 0.2), y: D.rim + 0.04 }, { x: q.px, z: q.pz + q.e * (D.side + 0.75), y: D.deck }, on(D.at[i % 2], 'lift', 2.6)] } });
      }
    }
    const acts = ['sweep', 'draw_water', 'hammer', 'talk', 'stretch', 'chop', 'wave', 'lift', 'draw_water'], n = D.rim > 1 ? 5 : D.rim ? 3 : 1;
    for (let i = 0; i < n; i++) { const a = D.at[(i + 1) % D.at.length], b = D.at[(i + 3) % D.at.length]; person({ stripe: r() < 0.7 ? 1 : 0, route: { hours: [5.6 + r() * 1.4, 18.5 + r() * 3], pts: D.at.length > 1 ? [on(a, pick(acts), 6 + r() * 9), on(b, pick(acts), 6 + r() * 9)] : [on(a, pick(['draw_water', 'eat', 'sit']), 20)] } }); }
    if (D.nest) person({ stripe: 1, route: { hours: [6, 18.5], pts: [{ x: q.x + q.f * D.nest[0] * q.s, z: q.z, y: D.nest[1] * q.s - 1.2, act: 'wave', wait: 30 }] } });
    if (D.rim) person({ sheet: 'guard', tint: tints.watch, talk: 'lính', guard: 1, route: { hours: [18.5, 5.6], pts: [on(D.at[3], null, 9), on(D.at[2], null, 9)] } });
  }
}

// ------------------------------------------------------------------ hàng đội trên đầu, vác trên vai (ảnh nhỏ vẽ kèm người)
const INK = { o: '#2a1a10', a: '#d9b87c', b: '#bd9455', c: '#94703c', d: '#6b4d28', r: '#a8483a', w: '#e6eef0', s: '#a9c0cb', t: '#6f8b9b', k: '#1c2a33' };
/** Bao tải buộc túm một đầu, vá một miếng. */
const SACK = [
  '....oo..oo..........',
  '...oabooabo.........',
  '...obabbabo.........',
  '....orrrro..........',
  '...oobbbboooooo.....',
  '..oaaaabbaaabbboo...',
  '.oaaaaaaaaabbbbbcoo.',
  '.oaaaaaabbbbddddbco.',
  'oaaaabaabbbbdbbdbcco',
  'oaabaaabbbbbdbbdbcco',
  'oabaaabbbbbbddddccco',
  'obaaabbbbbbbbbbcccdo',
  '.obbbbbbbbbbbccccdo.',
  '..oocccccccccccddo..',
  '....ooooooooooooo...',
];
/** Giỏ tre đầy cá, đuôi cá thò ra ngoài. */
const FISH = [
  '...oo..........oo...',
  '..otso..oo....ostoo.',
  '..osstoosso..ossoto.',
  '...oswsoswsoosswoo..',
  '..oowwssowwssowwsoo.',
  '.owkwwstswkwwsswkwo.',
  'ooooooooooooooooooo.',
  'obaabaabaabaabaabaoo',
  'oocccccccccccccccoo.',
  '.obacbacbacbacbaco..',
  '.obcabcabcabcabcao..',
  '..ocbacbacbacbacbo..',
  '..odcbdcbdcbdcbdco..',
  '...ooooooooooooooo..',
];
export function cargoArt() {
  const W = 20, H = 18, c = document.createElement('canvas'); c.width = W * 5; c.height = H;
  const g = c.getContext('2d'), p = (i, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(i * W + x, y, w, h); }, O = '#2a1a10',
    grid = (i, L) => L.forEach((l, y) => [...l].forEach((c, x) => { if (INK[c]) p(i, INK[c], x, y + H - L.length, 1, 1); }));
  p(0, O, 2, 3, 16, 14); p(0, '#a87848', 3, 4, 14, 12); p(0, '#c89a60', 3, 4, 14, 2); p(0, '#7a5230', 3, 14, 14, 2); p(0, '#c08c54', 3, 4, 2, 12); p(0, '#8a5e38', 15, 4, 2, 12); for (let i = 0; i < 9; i++) p(0, '#7a5230', 5 + i, 5 + i, 2, 1);
  grid(1, SACK);
  p(2, O, 1, 4, 18, 13); p(2, '#9a6838', 2, 5, 16, 11); p(2, '#c08c50', 2, 7, 16, 2); p(2, '#6f4826', 2, 14, 16, 2); for (const x of [4, 14]) { p(2, '#4a4c55', x, 4, 2, 13); p(2, '#8b8d96', x, 6, 2, 2); }
  grid(3, FISH);
  p(4, O, 1, 5, 18, 12); p(4, '#a8483a', 2, 6, 16, 10); p(4, '#c86a54', 2, 6, 16, 3); p(4, '#7a3028', 2, 14, 16, 2); for (const x of [6, 12]) p(4, '#e0c890', x, 5, 1, 12);
  return c;
}
