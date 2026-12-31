// Sáu phòng của Chương 4 trong Trấn Dawnlight. Cách dựng phòng: ch2/rooms.js. Toạ độ tính từ giữa phòng, máy quay nhìn từ +z. Chữ viết (sổ cổng, chữ trên vách, tên trên cọc) vẽ bằng canvas.
import * as THREE from 'three';
import { model, shell, shelf } from '../ch2/rooms.js';
import { GOLD, IRON } from '../map/town.js';

const { sin, cos, PI } = Math, BLACK = '#17151d', INK = '#2c2118';
/** Mặt giấy, mặt gỗ có chữ: draw(ctx) vẽ trên khung W x H điểm. */
export function written(w, h, W, H, draw, flat = false, cut = false) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); draw(c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, color: flat ? '#a59c90' : '#ffffff', transparent: cut, depthWrite: !cut })); if (flat) m.rotation.x = -PI / 2;
  m.redraw = () => { c.clearRect(0, 0, W, H); draw(c); t.needsUpdate = true; }; return m;
}
const FOLK = ['Marten', 'Odric', '', 'Brynn', 'Selka', ''];
/** Cuốn sổ cổng: ba cột Người, Elf, Lùn. state: {lorcan, kael, colm: độ đậm 0 tới 1, wet: mực KAEL còn ướt}. */
export function ledger() {
  const st = { lorcan: 0, kael: 0, colm: 0 };
  const m = written(1.5, 1, 768, 512, (c) => {
    c.fillStyle = '#ddd0ac'; c.fillRect(0, 0, 768, 512); c.fillStyle = 'rgba(120,90,50,.10)'; for (let i = 0; i < 60; i++) c.fillRect((i * 97) % 768, (i * 61) % 512, 40 + (i % 5) * 22, 3);
    c.strokeStyle = 'rgba(90,60,40,.6)'; c.lineWidth = 3; for (const x of [330, 550]) { c.beginPath(); c.moveTo(x, 18); c.lineTo(x, 494); c.stroke(); } c.lineWidth = 2; for (let y = 82; y < 500; y += 46) { c.beginPath(); c.moveTo(20, y); c.lineTo(748, y); c.stroke(); }
    c.fillStyle = '#5a1f1a'; c.font = 'bold 36px Georgia, "Noto Serif", serif'; c.fillText('NGƯỜI', 104, 60); c.fillText('ELF', 402, 60); c.fillText('LÙN', 612, 60);
    c.font = 'italic bold 38px Georgia, "Noto Serif", serif'; const line = (t, i, a, col = INK) => { if (a <= 0) return; c.globalAlpha = Math.min(1, a); c.fillStyle = col; c.fillText(t, 46, 72 + i * 46); c.globalAlpha = 1; };
    FOLK.forEach((t, i) => line(t, i + 1, 0.95));
    line('Lorcan', 7, st.lorcan); line('KAEL', 8, st.kael, '#07060d');
    if (st.kael > 0) { c.fillStyle = `rgba(170,190,240,${0.8 * st.kael})`; for (const [x, y] of [[56, 414], [84, 420], [116, 412], [146, 422]]) { c.beginPath(); c.ellipse(x, y, 6, 2.2, -0.4, 0, 7); c.fill(); } c.fillStyle = `rgba(7,6,13,${st.kael})`; for (const [x, l] of [[56, 20], [104, 11], [148, 26]]) { c.fillRect(x, 438, 3.4, l); c.beginPath(); c.arc(x + 1.7, 438 + l, 3.4, 0, 7); c.fill(); } }
    line('Colm', 9, st.colm);
  }, true);
  m.state = st; m.set = (o) => { Object.assign(st, o); m.redraw(); }; return m;
}
const table = (k, x, z, w, d, h = 0.78, t = 0.85) => { k.box('plank', x, h - 0.08, z, w, 0.08, d, { grain: 1, t }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('beam', x + a * (w / 2 - 0.1), 0, z + b * (d / 2 - 0.1), 0.1, h - 0.08, 0.1, { grain: 1, t: 0.7 }); };
const stool = (k, x, z) => { k.lathe('plank', x, 0.42, z, [[0.2, 0], [0.2, 0.06], [0, 0.06]], { n: 10 }); for (let i = 0; i < 3; i++) k.bar('beam', [x + cos(i * 2.1) * 0.17, 0, z + sin(i * 2.1) * 0.17], [x + cos(i * 2.1) * 0.1, 0.43, z + sin(i * 2.1) * 0.1], 0.025); };
export const bowl = (k, x, y, z, full = 1) => { k.lathe('#6d4c2c', x, y, z, [[0.06, 0], [0.13, 0.04], [0.15, 0.1], [0.125, 0.1]], { n: 12 }); if (full) k.lathe('#e2cf9e', x, y + 0.075, z, [[0.128, 0], [0, 0.01]], { n: 12, flat: 1 }); };
const candle = (k, x, y, z) => { k.lathe('#e8dcc0', x, y, z, [[0.045, 0], [0.045, 0.16], [0, 0.16]], { n: 7 }); k.lump('lamp', x, y + 0.21, z, 0.032, 0.06, 0.032); };
const beams = (k, hw, hd, h) => { for (const x of [-hw + 0.1, 0, hw - 0.1]) k.box('beam', x, 0, -hd + 0.06, 0.2, h, 0.18, { grain: 1, t: 0.65 }); k.box('beam', 0, h - 0.2, -hd + 0.08, hw * 2, 0.2, 0.2, { grain: 1, t: 0.65 }); };

/** Toà Thị Chính: bàn sổ giữa phòng, bàn thị trưởng góc phải, cửa hầm góc trái, ba lá cờ của ba tộc. */
const HALL = () => {
  const o = model((k) => {
    shell(k, 10.8, 7.6, 3, 'plank', 'castle', 0.74); beams(k, 5.4, 3.8, 3); k.box('#5a2a2a', 0, 0.005, 1.2, 2, 0.02, 4.6); for (const e of [-1, 1]) k.box('#8a6a34', e * 0.94, 0.012, 1.2, 0.08, 0.02, 4.6);
    table(k, 0, -1.2, 2.5, 1.15, 0.86); k.box('beam', 0, 0.1, -0.66, 2.3, 0.62, 0.06, { grain: 1, t: 0.62 }); candle(k, 1.08, 0.86, -1.5); k.lathe('#20242c', -1.02, 0.86, -1.3, [[0.08, 0], [0.09, 0.07], [0.04, 0.12]], { n: 9 }); k.bar('#ece6d6', [-1.02, 0.95, -1.3], [-0.9, 1.3, -1.36], 0.012);
    shelf(k, -2.6, -3.45, 0); shelf(k, -0.7, -3.45, 0); shelf(k, 1.2, -3.45, 0, false);
    table(k, 3.7, -2.3, 1.7, 0.85); for (let i = 0; i < 5; i++) k.box('paper', 3.3 + i * 0.2, 0.78 + (i % 2) * 0.02, -2.35 + (i % 3) * 0.1, 0.3, 0.03, 0.4, { ry: i * 0.3 }); candle(k, 4.35, 0.78, -2.5); k.box('beam', 3.7, 0, -3.1, 0.7, 1.35, 0.12, { grain: 1, t: 0.7 });
    // ba lá cờ: Người, Elf, Lùn; hai lá sau đã bị cắt chỉ còn mép trên
    k.box('#8a3a30', 2.7, 1.5, -3.7, 0.55, 1.2, 0.04); k.box('#4a7a62', 3.6, 2.45, -3.7, 0.55, 0.25, 0.04); k.box('#46597c', 4.5, 2.4, -3.7, 0.55, 0.3, 0.04); for (const x of [2.7, 3.6, 4.5]) k.bar(GOLD, [x - 0.34, 2.72, -3.68], [x + 0.34, 2.72, -3.68], 0.025);
    // cửa hầm
    k.box('beam', -4.1, 0, -2.4, 1.7, 0.07, 1.5, { grain: 1, t: 0.5 }); k.box('plank', -4.1, 0.05, -2.4, 1.45, 0.07, 1.25, { grain: 1, t: 0.6 }); for (const z of [-2.75, -2.05]) k.box(IRON, -4.1, 0.12, z, 1.4, 0.025, 0.1); k.lathe(IRON, -4.1, 0.13, -2.4, [[0.13, 0], [0.13, 0.04], [0.08, 0.04]], { n: 10 });
    for (const x of [-4.6, -3.9]) k.box('beam', x, 0, 2.9, 0.1, 0.45, 0.4, { t: 0.7 }); k.box('plank', -4.25, 0.42, 2.9, 1.1, 0.06, 0.42, { grain: 1, t: 0.8 });
  })(); const b = o.userData.book = ledger(); b.scale.setScalar(0.72); b.position.set(-0.05, 0.875, -1.1); o.add(b); return o;
};
/** Quán Trọ Ba Ngả: bàn năm cái bát, lò sưởi và cái ghế mòn, quầy, hai giường của khách. */
const INN = model((k) => {
  shell(k, 11.2, 8, 2.9, 'plank', 'plank', 0.72); beams(k, 5.6, 4, 2.9);
  table(k, -0.7, -0.5, 2.5, 1.2); for (const [x, z] of [[-1.5, 0.4], [-0.5, 0.45], [0.4, 0.4], [-1.4, -1.45], [-0.1, -1.45]]) stool(k, x, z); for (const [x, z] of [[-1.55, -0.2], [-0.6, -0.15], [0.25, -0.2], [-1.3, -0.82], [0, -0.82]]) bowl(k, x, 0.78, z); candle(k, -0.65, 0.78, -0.55); k.lathe('#4a3a2a', 0.05, 0.78, -0.45, [[0.16, 0], [0.2, 0.12], [0.18, 0.2]], { n: 12 });
  // lò sưởi và ghế của Joric
  k.box('rock', -4.4, 0, -3.5, 1.9, 2.9, 0.9, { t: 0.7 }); k.box('#0b0909', -4.4, 0.12, -3.02, 1.15, 0.95, 0.12); k.box('beam', -4.4, 1.25, -3, 2.1, 0.14, 0.3, { grain: 1, t: 0.6 }); k.fire(-4.4, 0.14, -2.9, 0.75);
  k.box('beam', -3.2, 0.1, -1.9, 0.86, 0.42, 0.8, { grain: 1, t: 0.72, ry: -0.5 }); k.box('beam', -2.98, 0.5, -1.6, 0.86, 0.95, 0.14, { grain: 1, t: 0.72, ry: -0.5 }); k.box('#a5793f', -2.95, 0.72, -1.72, 0.5, 0.42, 0.06, { ry: -0.5 });
  // quầy
  k.box('beam', 2.3, 0, -2.9, 2.6, 0.95, 0.6, { grain: 1, t: 0.7 }); k.box('plank', 2.3, 0.95, -2.9, 2.8, 0.07, 0.75, { grain: 1 }); for (let i = 0; i < 6; i++) k.lathe(['#5b7a62', '#7a4a34', '#8a7a4a'][i % 3], 1.3 + i * 0.36, 1.5, -3.85, [[0.07, 0], [0.08, 0.16], [0.03, 0.24], [0.03, 0.3]], { n: 8 }); k.box('plank', 2.2, 1.43, -3.8, 2.6, 0.06, 0.3, { grain: 1, t: 0.7 });
  // giường
  for (const z of [-2.2, 0.4]) { k.box('beam', 4.7, 0, z, 1.5, 0.34, 1.05, { grain: 1, t: 0.7 }); k.box('#cdbf9e', 4.7, 0.34, z, 1.42, 0.14, 0.96); k.box('#e6dfcc', 5.2, 0.48, z, 0.34, 0.1, 0.7); k.box(z < 0 ? '#5a6a52' : '#6a4a48', 4.5, 0.46, z, 0.95, 0.07, 1); }
  k.box('#4a5a4a', -0.6, 0.004, 2.5, 3, 0.02, 1.6);
});
/** Phòng trẻ con trong nhà thị trưởng. */
const NURSERY = () => {
  const o = model((k) => {
    shell(k, 7.6, 6, 2.8, 'plank', '#6d7f8a', 0.62); beams(k, 3.8, 3, 2.8);
    k.box('beam', -2.3, 0, -1.9, 1, 0.32, 1.7, { grain: 1, t: 0.8 }); k.box('beam', -2.3, 0, -2.75, 1, 0.95, 0.1, { grain: 1, t: 0.8 }); k.box('#d9cfb8', -2.3, 0.32, -1.9, 0.92, 0.13, 1.6); k.box('#ece6d6', -2.3, 0.45, -2.45, 0.6, 0.1, 0.34); k.box('#b06a72', -2.3, 0.44, -1.6, 0.96, 0.06, 1); k.lump('#e2d6b6', -1.98, 0.5, -1.35, 0.2, 0.02, 0.26, { n: 1 });
    // ngựa gỗ
    k.at(0.5, 0, -1.3, 0.5, () => { k.box('#a5793f', 0, 0.42, 0, 0.72, 0.26, 0.24, { grain: 1 }); for (const x of [-0.26, 0.26]) for (const z of [-0.09, 0.09]) k.bar('#8a6232', [x, 0.1, z], [x * 0.85, 0.46, z], 0.03); for (const z of [-0.13, 0.13]) { k.bar('#6d4c2c', [-0.5, 0.12, z], [0, 0.05, z], 0.028); k.bar('#6d4c2c', [0, 0.05, z], [0.5, 0.12, z], 0.028); } k.bar('#a5793f', [0.3, 0.6, 0], [0.46, 0.92, 0], 0.09); k.box('#a5793f', 0.54, 0.86, 0, 0.3, 0.15, 0.15, { rz: -0.3 }); k.box('#5a2f2a', -0.05, 0.68, 0, 0.3, 0.05, 0.27); k.bar('#4b3a22', [-0.36, 0.62, 0], [-0.52, 0.34, 0], 0.035); });
    k.box('beam', 2.9, 0, -2.5, 1.2, 0.75, 0.6, { grain: 1, t: 0.75 }); for (const [x, y, c] of [[2.6, 0.75, '#8a3a4a'], [2.95, 0.75, '#5a7a8a'], [3.2, 0.75, '#c09a4a']]) k.box(c, x, y, -2.45, 0.18, 0.18, 0.18, { ry: x * 3 });
    k.box('#7a5a4a', 0, 0.004, 0.4, 2.8, 0.02, 1.7); k.box('#9fb4c4', 1.6, 1.2, -2.98, 0.95, 0.95, 0.05); k.box('beam', 1.6, 1.2, -2.94, 0.05, 0.95, 0.06); k.box('beam', 1.6, 1.64, -2.94, 0.95, 0.05, 0.06);
  })();
  const w = written(1.9, 0.8, 512, 216, (c) => { c.fillStyle = '#efe6cf'; c.font = 'italic 46px Georgia, "Noto Serif", serif'; c.fillText('Adela, sáu tuổi,', 24, 70); c.fillText('nhổ răng đầu tiên', 24, 130); c.lineWidth = 4; c.strokeStyle = '#efe6cf'; c.beginPath(); c.arc(430, 80, 26, 0, 7); c.moveTo(420, 92); c.quadraticCurveTo(430, 102, 442, 92); c.stroke(); }, false, true); w.position.set(-1.3, 1.6, -2.97); o.add(w); return o;
};
/** Đồn vệ binh: ba mươi mốt móc treo mũ trên vách. */
const GUARD = model((k) => {
  shell(k, 8.8, 6, 2.8, 'rock', 'castle', 0.7); beams(k, 4.4, 3, 2.8);
  for (let i = 0; i < 31; i++) { const r = Math.floor(i / 11), x = -2.9 + (i % 11) * 0.56, y = 2.15 - r * 0.52; k.bar(IRON, [x, y, -2.95], [x, y + 0.06, -2.8], 0.018); if (i === 30) { k.lathe('#6f7560', x, y - 0.2, -2.78, [[0.2, 0], [0.2, 0.025], [0.15, 0.035], [0.145, 0.13], [0.1, 0.21], [0, 0.235]], { n: 10 }); for (const e of [-1, 1]) k.box('#23251f', x + e * 0.15, y - 0.15, -2.74, 0.04, 0.12, 0.09, { rz: e * 0.4 }); } else if (i % 7 !== 3) k.lathe('#8f979f', x, y - 0.2, -2.78, [[0.2, 0], [0.2, 0.025], [0.15, 0.035], [0.145, 0.13], [0.1, 0.21], [0, 0.235]], { n: 10 }); }
  table(k, -2.6, 0.2, 1.8, 1); for (const [x, z] of [[-3, 1.1], [-2.1, 1.1]]) stool(k, x, z); k.box('paper', -2.7, 0.79, 0.1, 0.6, 0.02, 0.45, { ry: 0.2 }); candle(k, -2, 0.78, 0);
  for (let i = 0; i < 6; i++) k.bar('log', [3.2 + i * 0.16, 0, -2.6], [3.24 + i * 0.16, 2.1, -2.85], 0.025); for (let i = 0; i < 6; i++) k.bar('#a9b0b8', [3.24 + i * 0.16, 2.1, -2.85], [3.25 + i * 0.16, 2.4, -2.88], 0.03, { top: 0.004 });
  k.crate(3.6, 0, 0.6, 0.7, 0.2, 0.7); k.crate(3.5, 0.7, 0.6, 0.5, 0.5, 0.75);
});
/** Lò rèn: hai cái đe, một cái thấp ngang gối. */
const anvil = (k, x, z, h, s, t) => { k.lathe('log', x, 0, z, [[0.32 * s, 0], [0.3 * s, h], [0, h]], { n: 12, t: 0.7 }); k.box(IRON, x, h, z, 0.3 * s, 0.12, 0.24 * s, { t }); k.box(IRON, x, h + 0.12, z, 0.72 * s, 0.14, 0.27 * s, { t }); k.bar(IRON, [x + 0.34 * s, h + 0.2, z], [x + 0.6 * s, h + 0.23, z], 0.07 * s, { top: 0.02 }); };
const FORGE = model((k) => {
  shell(k, 9.2, 6.4, 2.9, 'rock', 'rock', 0.62); beams(k, 4.6, 3.2, 2.9);
  k.box('rock', -2.6, 0, -2.5, 2.2, 1, 1.2, { t: 0.72 }); k.box('#ff7a2a', -2.6, 0.98, -2.45, 1.5, 0.06, 0.7); k.fire(-2.6, 1, -2.5, 0.9); k.gable('rock', -2.6, 2, -2.7, 2.4, 1.2, 0.9, { t: 0.6 });
  anvil(k, -0.5, -0.9, 0.55, 1, 0.9); anvil(k, 1.5, -0.7, 0.24, 1, 0.62); k.box('#8a8f98', 1.45, 0.503, -0.7, 0.34, 0.006, 0.2);
  for (let i = 0; i < 7; i++) { k.bar('#6d4c2c', [2.4 + i * 0.28, 1.2, -3.08], [2.4 + i * 0.28, 1.75, -3.08], 0.022); k.box(IRON, 2.4 + i * 0.28, 1.72, -3.06, 0.2, 0.12, 0.1); } k.box('beam', 3.2, 1.62, -3.12, 2.2, 0.08, 0.08);
  k.lathe('plank', -4, 0, 0.2, [[0.38, 0], [0.45, 0.4], [0.4, 0.75], [0.36, 0.75]], { n: 12, t: 0.6 }); k.lathe('#1d2a33', -4, 0.66, 0.2, [[0.38, 0], [0, 0.01]], { n: 12, flat: 1 }); k.crate(3.8, 0, 0.9, 0.7, 0.3, 0.6);
});
/** Hầm: cây cọc Hắc Thiết ở vách trong, rễ sắt bò ra bốn góc, giữa phòng để trống cho trận đánh. */
const STAKE = model((k) => {
    k.lathe(BLACK, 0, 0, 0, [[0.75, 0], [0.55, 0.25], [0.46, 0.9], [0.5, 1.8], [0.4, 2.7], [0.16, 3.25], [0, 3.35]], { n: 9 }); for (let i = 0; i < 7; i++) k.bar('#2a2733', [cos(i) * 0.42, 0.3 + i * 0.4, Math.abs(sin(i)) * 0.4], [cos(i + 0.8) * 0.48, 0.5 + i * 0.4, Math.abs(sin(i + 0.8)) * 0.46], 0.02);
});
const VAULT = () => {
  const root = (k, a, l, s) => { let x = cos(a) * 0.5, z = -3.7 + sin(a) * 0.4, b = a; for (let i = 0; i < l; i++) { const X = x + cos(b) * 0.75, Z = Math.min(5, Math.max(-5, z + sin(b) * 0.75)); k.bar(BLACK, [x, 0.06, z], [X, 0.05, Z], 0.17 - i * (0.14 / l), { n: 6, top: 0.15 - i * (0.14 / l) }); x = X; z = Z; b += sin(i * 2.3 + s) * 0.45; } };
  const o = model((k) => {
    shell(k, 14, 10.8, 3.4, 'rock', 'rock', 0.42); for (const x of [-6.6, -3.4, 3.4, 6.6]) { k.box('castle', x, 0, -5.2, 0.7, 3.4, 0.5, { t: 0.5 }); }
    for (const [a, l] of [[0.15, 8], [0.55, 9], [1.1, 7], [2.0, 7], [2.55, 9], [2.98, 8], [-0.3, 5], [3.5, 5]]) root(k, a, l, a * 5);
    k.lathe('#07070a', 0, 0.01, -3.9, [[0.7, 0], [0, 0.01]], { n: 12, flat: 1 });
    for (const e of [-1, 1]) { k.lathe('rock', e * 5.6, 0, -4.2, [[0.3, 0], [0.24, 0.7], [0.34, 0.8], [0, 0.8]], { n: 9, t: 0.5 }); k.fire(e * 5.6, 0.8, -4.2, 0.6); }
  })();
  const tags = written(0.82, 2.1, 256, 656, (c) => { c.font = '19px Georgia, "Noto Serif", serif'; const l = ['Adela', 'Ithrel', 'Bofra', 'Sylmae', 'Dorgrin', 'Ilven', 'Hulda', 'Naeris', 'Joric', 'Marn', 'Orla', 'Tobren']; for (let i = 0; i < 74; i++) { c.save(); c.translate((i * 67) % 210, 18 + i * 8.6); c.rotate(((i * 13) % 7 - 3) * 0.03); c.fillStyle = `rgba(${190 + (i % 3) * 20},${180 + (i % 4) * 14},220,${0.3 + (i % 4) * 0.16})`; c.fillText(l[(i * 5) % l.length], 0, 0); c.restore(); } }, false, true); tags.position.set(0, 1.45, 0.54); const st = STAKE(), whole = new THREE.Group(); whole.add(st, tags); whole.position.z = -3.9; o.add(whole); o.userData.tags = tags; o.userData.stake = whole;
  return o;
};
const lights = (l) => l.map(([x, y, z, c, r, e]) => [x, y, z, c, r, e]), W = [1, 0.86, 0.66];
export const ROOMS4 = {
  dl_hall: { name: 'Toà Thị Chính Dawnlight', hw: 5.4, hd: 3.8, enter: [0, 2.7], exit: [0, 3.3], amb: [0.6, 0.54, 0.48, 0.8], sun: [...W, 0.45], cam: [6.8, 10.8], make: HALL, solids: [[0, -1.2, 2.6, 1.2], [-0.7, -3.4, 5.6, 0.7], [3.7, -2.5, 1.8, 1.4], [-4.25, 2.9, 1.2, 0.5]], lights: lights([[1.1, 1.7, -1.2, '#ffb868', 6, 2], [4.2, 1.7, -2.2, '#ffb868', 4.5, 1.4], [-3.6, 2, 0.6, '#ffc88a', 5, 0.8]]) },
  dl_inn: { name: 'Quán Trọ Ba Ngả', hw: 5.6, hd: 4, enter: [0, 2.9], exit: [0, 3.5], amb: [0.62, 0.5, 0.4, 0.78], sun: [...W, 0.4], cam: [7, 11], make: INN, solids: [[-0.7, -0.5, 2.5, 1.2], [-4.4, -3.4, 2, 1.1], [-3.1, -1.8, 0.9, 0.9], [2.3, -2.9, 2.8, 0.8], [4.7, -2.2, 1.6, 1.1], [4.7, 0.4, 1.6, 1.1]], lights: lights([[-4.3, 1.1, -2.3, '#ff9440', 7, 2.6], [-0.6, 1.6, -0.4, '#ffbe70', 5.5, 1.7], [2.4, 1.9, -2.4, '#ffbe70', 5, 1]]) },
  dl_manor: { name: 'Căn Phòng Khoá', hw: 3.8, hd: 3, enter: [1.6, 1.9], exit: [2.4, 2.5], amb: [0.46, 0.5, 0.62, 0.8], sun: [0.7, 0.8, 1, 0.45], cam: [6, 9.2], make: NURSERY, solids: [[-2.3, -1.9, 1.1, 1.8], [0.5, -1.3, 1, 0.5], [2.9, -2.5, 1.3, 0.7]], lights: lights([[1.6, 1.7, -2.2, '#a9c4ff', 5.5, 1.6], [2.2, 1.8, 1.8, '#ffc07a', 5, 1.2]]) },
  dl_guard: { name: 'Đồn Vệ Binh', hw: 4.4, hd: 3, enter: [1.4, 1.9], exit: [2, 2.5], amb: [0.52, 0.52, 0.56, 0.8], sun: [...W, 0.4], cam: [6.2, 9.6], make: GUARD, solids: [[-2.6, 0.2, 1.8, 1.1], [3.6, -2.7, 1.4, 0.5], [3.6, 0.6, 0.8, 0.8]], lights: lights([[-2, 1.7, 0, '#ffb868', 5.5, 1.8], [0.6, 2, -1.6, '#ffc88a', 5.5, 1.3]]) },
  dl_forge: { name: 'Lò Rèn Của Garrod', hw: 4.6, hd: 3.2, enter: [1.4, 2.1], exit: [2, 2.7], amb: [0.56, 0.46, 0.4, 0.75], sun: [...W, 0.4], cam: [6.4, 9.8], make: FORGE, solids: [[-2.6, -2.4, 2.3, 1.4], [-0.5, -0.9, 0.8, 0.6], [1.5, -0.7, 0.8, 0.6], [-4, 0.2, 0.9, 0.9], [3.8, 0.9, 0.8, 0.8]], lights: lights([[-2.5, 1.6, -1.8, '#ff8a3a', 7, 2.8], [2, 2, 0.4, '#ffc07a', 5, 1]]) },
  dl_vault: { name: 'Hầm Dưới Toà Thị Chính', hw: 7, hd: 5.4, enter: [0, 4.2], exit: [0, 4.9], amb: [0.36, 0.36, 0.5, 0.85], sun: [0.6, 0.6, 1, 0.4], cam: [7.4, 11.8], make: VAULT, solids: [[0, -4, 1.5, 1.2], [-5.6, -4.2, 0.7, 0.7], [5.6, -4.2, 0.7, 0.7]], lights: lights([[0, 1.6, -2.7, '#9a7bff', 7, 2.4], [-5.4, 1.7, -3.7, '#ff9a4a', 6, 1.7], [5.4, 1.7, -3.7, '#ff9a4a', 6, 1.7], [0, 2.6, 2.6, '#a9b4e0', 6.5, 1.1]]) },
};
