// Lớp tàn tạ phủ lên các mẫu nhà của thành phố: cùng một dáng nhà giàu, nhưng cửa đóng ván, kính vỡ, mái thủng vá, biển bạc màu.
// worn(hàm dựng, thông số) trả về một hàm dựng mới; nhờ vậy trấn Dawnlight dùng lại mọi mẫu của Aethelport mà không phải vẽ lại.
import { defineTex } from '../map/townTex.js';
import { rnd } from '../city/homes.js';
import { facade } from './detail.js';

const arch = (p, g, inner) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 28; x++) { const dx = Math.abs(x - 13.5), top = 14 - Math.sqrt(Math.max(0, 196 - dx * dx)); if (y >= top) p(y < top + 2 || x < 1 || x > 26 || y > 62 || x === 9 || x === 18 || y % 9 === 3 ? '6a6255' : inner(x, y), x, y, 1, 1); } g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(14, 14, 14, Math.PI, 0); g.lineTo(28, 64); g.lineTo(0, 64); g.fill(); g.globalCompositeOperation = 'source-over'; };
const DARK = ['2b3138', '323a42', '272c33', '3b444c'];
defineTex({
  // đá tạc tượng: hạt mịn, rỗ lấm tấm, không có mạch xây
  'đá tượng': [64, 64, (p, r) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) p('f2eee4', x, y, 1, 1, 0.93 + r() * 0.07); for (let i = 0; i < 70; i++) p(r() < 0.6 ? 'cfc8b8' : 'fffdf6', Math.floor(r() * 63), Math.floor(r() * 63), 1 + (i % 2), 1); }],
  // kính bám bụi, vài ô vỡ đen
  'kính vỡ': [28, 40, (p, r) => { for (let y = 0; y < 40; y += 10) for (let x = 0; x < 28; x += 9) { const hole = r() < 0.38; for (let b = 0; b < 10; b++) for (let a = 0; a < 9; a++) p(hole && Math.hypot(a - 4.5, b - 5) < 3 + r() * 1.6 ? '0e0f12' : a === b || a === b + 1 ? '66727a' : DARK[Math.floor(r() * 4)], x + a, y + b, 1, 1); } for (const x of [0, 9, 18, 27]) p('5f5547', x, 0, 1, 40); for (const y of [0, 10, 20, 30, 39]) p('5f5547', 0, y, 28, 1); }],
  'vòm tối': [28, 64, (p, r, g) => arch(p, g, (x, y) => (Math.hypot(x - 20, y - 34) < 6 ? '0e0f12' : DARK[Math.floor(r() * 4)]))],
  // huy hiệu trấn: mặt trời mọc trên ngã ba đường
  'huy hiệu': [24, 28, (p) => { for (let y = 0; y < 28; y++) { const w = y < 14 ? 24 : 24 - (y - 14) * 1.6; if (w > 1) { p('a98f55', 12 - w / 2, y, w, 1); if (y > 1 && w > 5) p(y < 15 ? '6b4638' : '4c5a48', 14 - w / 2, y, w - 4, 1); } } for (let y = 5; y < 14; y++) for (let x = 4; x < 20; x++) if (Math.hypot(x - 11.5, y - 13.5) < 6) p('d0ac5c', x, y, 1, 1); for (let i = 0; i < 9; i++) for (const a of [-0.5, 0, 0.5]) p('c9b27a', Math.round(11.5 + a * i), 15 + i, 1, 1); }],
  'kệ trống': [64, 40, (p, r) => { for (let y = 0; y < 40; y++) p('241c16', 0, y, 64, 1, 1.2 - y * 0.012); for (const y of [13, 26, 38]) { p('5f4a34', 0, y, 64, 2); p('35271b', 0, y + 2, 64, 1); } p('6f5a3e', 9, 8, 6, 5); p('54616a', 40, 21, 4, 5); p('6a6a62', 14, 0, 1, 12); p('6a6a62', 15, 3, 9, 1); for (let i = 0; i < 40; i++) p('4a4238', Math.floor(r() * 62), Math.floor(r() * 38), 2, 1); for (const x of [0, 21, 42, 62]) p('3f3022', x, 0, 2, 40); }],
  // cờ của trấn: mặt trời ló trên ba con đường, bạc màu, rách gấu
  'cờ phai': [32, 72, (p, r, g) => { for (let y = 0; y < 72; y++) p('7d5f4c', 0, y, 32, 1, 1.08 - y * 0.003 + (r() - 0.5) * 0.05); for (const x of [1, 30]) p('a89263', x, 0, 1, 72); for (let y = 0; y < 13; y++) for (let x = -13; x <= 13; x++) if (Math.hypot(x, y - 12) < 9 && r() < 0.93) p('b89d62', 16 + x, 16 + y, 1, 1); for (let a = 0; a < 5; a++) { const q = Math.PI * (0.1 + a * 0.2); for (let d = 11; d < 15; d++) p('b89d62', Math.round(16 + Math.cos(q) * d), Math.round(28 - Math.sin(q) * d), 1, 1); } p('a08a5c', 4, 30, 24, 2); for (let i = 0; i < 22; i++) { p('a08a5c', 16, 32 + i, 1, 1); p('a08a5c', 16 - Math.round(i * 0.45), 32 + i, 1, 1); p('a08a5c', 16 + Math.round(i * 0.45), 32 + i, 1, 1); } g.globalCompositeOperation = 'destination-out'; for (let x = 0; x < 32; x += 2) g.fillRect(x, 60 + Math.floor(r() * 12), 2, 14); for (const [x, y, w, h] of [[6, 46, 3, 5], [24, 20, 2, 4], [20, 55, 4, 4]]) g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; }],
});

const STONE = /^(white|pale|sandstone|ashlar|wash|marble|plaster)$/, GOODS = /^(wares|potions|books|breadshelf|jewels)$/, ROUND = /^(arched|archwarm|lancet)$/, FLAG = /^(crownflag|anchorflag|banner|swag)$/;
/** empty: nhà bỏ hoang (đóng ván, tối đèn, không khói); text: chữ mới trên biển; size: [rộng, sâu] để biết chỗ bám dây leo. */
export function worn(fn, { empty = false, seed = 1, text = null, size = [5, 5] } = {}) {
  return (k) => {
    const own = {}, C = Object.getPrototypeOf(k);
    let n = 0;
    const r = () => rnd(seed * 17.3 + ++n * 3.1);
    const wrap = (name, f) => { own[name] = Object.hasOwn(k, name) ? k[name] : undefined; const base = k[name].bind(k); k[name] = (...a) => f(base, ...a); };
    const board = (x, y, z, w, q) => k.box(r() < 0.5 ? 'greyplank' : 'driftwood', x, y, z, w, 0.17, 0.05, { grain: 1, rz: q, t: 1 + r() * 0.35 });
    // nhớ chỗ các cửa quay ra phố để gắn chi tiết vào khoảng tường trống
    const windows = [], doors = [], front = () => { const e = k.M.elements; return e[0] > 0.99 ? [e[12], e[13], e[14]] : null; };
    let eave = 9;
    // vôi, đá ố màu theo năm tháng
    const dirt = empty ? [0.84, 0.8, 0.72] : [0.95, 0.92, 0.86];
    wrap('add', (base, mat, g, t = 1) => base(empty && mat === 'gilt' ? 'rock' : mat, g, typeof t === 'number' && STONE.test(mat) ? dirt.map((v) => v * t) : t));
    wrap('card', (base, mat, ...a) => {
      if (mat === 'crest') mat = 'huy hiệu';
      if (mat.startsWith('biển:')) { if (text) mat = 'biển:' + text; } else if (FLAG.test(mat)) mat = 'cờ phai';
      else if (empty) mat = GOODS.test(mat) ? 'kệ trống' : ROUND.test(mat) ? 'vòm tối' : mat === 'warm' || mat === 'blue' ? 'kính vỡ' : mat;
      base(mat, ...a);
    });
    wrap('window', (base, x, y, z, o = {}) => {
      const w = o.w ?? 0.62, h = o.h ?? 0.9, q = r(), hang = o.shut && r() < (empty ? 0.6 : 0.2);
      const O = front(); if (O) windows.push([x + O[0], y + O[1], z + O[2], w, h]);
      base(x, y, z, { ...o, box: o.box && !empty && q < 0.7, shut: hang ? null : o.shut });
      if (hang) k.box('plaster', x - w / 2 - 0.26, y - 0.12, z + 0.1, 0.36, h, 0.05, { t: o.shut, rz: 0.24 });
      if (empty ? q < 0.62 : q < 0.1) { const m = empty && q < 0.3 ? 3 : 2; for (let i = 0; i < m; i++) board(x, y + ((i + 0.5) / m) * h - 0.08, z + 0.17, w + 0.34, (r() - 0.5) * 0.4); }
    });
    wrap('door', (base, x, z, o = {}) => { const O = front(); if (O) doors.push([x + O[0], 0, z + O[2], o.w ?? 1, o.h ?? 1.8]); base(x, z, o); if (empty) { const w = (o.w ?? 1) + 0.5; for (const y of [0.55, 1.05, 1.5]) board(x, y, z + 0.2, w, (r() - 0.5) * 0.34); } });
    wrap('gable', (base, mat, x, y, z, w, len, h, o = {}) => {
      base(mat, x, y, z, w, len, h, o); if (w >= 2.4 && len >= 2.4) eave = Math.min(eave, y + k.M.elements[13]);
      if (w < 2.4 || len < 2.4) return;
      const a = Math.atan2(h, w / 2);
      for (const s of [1, -1]) k.at(x, y, z, s > 0 ? 0 : Math.PI, () => {
        const on = (m, u, t, up, W, L, e = {}) => k.box(m, u, h * t + Math.cos(a) * up, (1 - t) * w / 2 + Math.sin(a) * up, W, 0.05, L, { rx: a, ...e });
        for (let i = 0; i < (empty ? 3 : 1) + (len > 6 ? 1 : 0); i++) {
          const u = (r() - 0.5) * (len - 1.6), t = 0.25 + r() * 0.5, W = 0.6 + r() * 0.7;
          if (empty && i < 2) { on('dark', u, t, 0.075, W, W * 0.8); on('dark', u + W * 0.35, t + 0.09, 0.08, W * 0.6, W * 0.6); for (const q of [-0.3, 0.02, 0.33]) on('driftwood', u + q * W, t + 0.02, 0.1, 0.07, W * 1.1); } else { for (let q = 0; q < 3; q++) on('greyplank', u + (q - 1) * 0.27, t + (r() - 0.5) * 0.06, 0.1, 0.25, W + 0.35, { grain: 1, t: 1.05 + r() * 0.3 }); }
        }
        for (let i = 0; i < (empty ? 4 : 2); i++) { const t = 0.04 + r() * 0.35, W = 0.5 + r() * 0.8; on('lawnedge', (r() - 0.5) * (len - 0.8), t, 0.05, W, 0.35 + r() * 0.3, { t: 0.8 + r() * 0.3 }); }
      });
    });
    if (empty) {
      wrap('box', (base, mat, ...a) => base(mat === 'lamp' ? '#3c3e44' : mat === 'gilt' ? '#857349' : mat, ...a));
      wrap('lantern', (base, x, y, z) => { if (r() < 0.55) base(x, y, z, false); });
      wrap('fire', () => {});
      own.chimney = k.chimney; k.chimney = (...a) => C.chimney.call(k, ...a);
      own.steam = k.steam; k.steam = () => {};
    }
    fn(k);
    for (const q in own) if (own[q]) k[q] = own[q]; else delete k[q];
    const [w, d] = size, f = d / 2;
    if (empty) { k.card('ivy', -w / 2 + 0.7, 0, f + 0.14, 1.3, 2.9); k.card('ivy', w / 2 - 0.8, 0.1, f + 0.12, 1.1, 2, { t: 1.12 }); if (w > 8) k.card('ivy', w / 2 - 2.4, 0, f + 0.16, 1.8, 3.6, { t: 0.9 }); } else if (seed % 3 === 0) k.card('ivy', w / 2 - 0.5, 0, f + 0.1, 0.85, 1.9);
    // chỉ lấy cửa nằm ở mặt tiền; mái không bao giờ thấp hơn cửa sổ dưới nó
    const face = windows.filter((q) => q[2] > f - 0.5 && q[2] < f + 1 && Math.abs(q[0]) < w / 2), top = Math.min(eave, Math.max(2.6, ...face.map((q) => q[1] + q[4])) + 0.35);
    facade(k, { w, f, empty, r, windows: face, doors: doors.filter((q) => Math.abs(q[2] - f) < 0.6), eave: top });
    // vệt ẩm và rêu chân tường
    for (let i = 0; i < Math.round(w / 1.2); i++) if (r() < (empty ? 0.8 : 0.4)) k.box('lawnedge', -w / 2 + (i + 0.5) * 1.2, 0, f + 0.05, 0.5 + r() * 0.6, 0.1 + r() * 0.16, 0.12, { t: 0.75 + r() * 0.3 });
  };
}
