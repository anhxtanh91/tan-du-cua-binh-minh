// Hình linh kiện tàu, vẽ từng điểm ảnh trên ô 18 x 18 cùng kiểu với icons/item_*.png: ba sắc phẳng, viền chàm sẫm.
const N = 18, INK = '#221d2e';
/** Bút vẽ điểm ảnh: ô chữ nhật, hình tròn ba sắc [sáng, vừa, tối], đường chéo dày w. */
function pen() {
  const g = new Map(), put = (x, y, c) => { if (x > 0 && y > 0 && x < N - 1 && y < N - 1) g.set(y * N + x, c); };
  const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, c); };
  const ball = (x, y, r, [a, b, c]) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.8) put(x + i, y + j, i + j < -r * 0.5 ? a : i + j > r * 0.55 ? c : b); };
  return { g, put, box, ball };
}
const IRON = ['#a9b2bb', '#6b737d', '#434a54'], GOLD = ['#ffe58a', '#dc9f2c', '#9a5f16'], WOOD = ['#c89458', '#96663a', '#6a4424'];
/** Nòng pháo nằm chéo, miệng ở góc trên bên phải. */
function cannon(p, c, band) {
  for (let i = 0; i < 11; i++) { const x = 3 + i, y = 13 - i; for (let k = -2; k <= 2; k++) { const s = c[k < -0 ? 0 : k < 2 ? 1 : 2]; p.put(x + (k >> 1), y + k - (k >> 1), s); p.put(x + (k >> 1) + 1, y + k - (k >> 1), s); } }
  for (const i of [1, 5, 10]) for (let k = -3; k <= 3; k++) p.put(3 + i + (k >> 1), 13 - i + k - (k >> 1), band);
  p.ball(3, 14, 1, [band, band, band]); p.box(13, 3, 2, 2, INK);
}
const ART = {
  barrel(p) { cannon(p, IRON, '#8a5f36'); },
  goldgun(p) { cannon(p, GOLD, '#b8322a'); p.put(15, 2, '#ff8a3a'); p.put(16, 3, '#ff8a3a'); p.put(14, 1, '#ffd26a'); p.put(16, 1, '#ffd26a'); p.box(5, 4, 1, 3, '#fff3b8'); p.box(4, 5, 3, 1, '#fff3b8'); },
  shot(p) { for (const [x, y] of [[9, 4], [6, 7], [12, 7]]) p.ball(x, y, 2, IRON); p.box(2, 9, 14, 7, WOOD[1]); p.box(2, 9, 14, 1, WOOD[0]); p.box(2, 12, 14, 1, WOOD[2]); p.box(2, 15, 14, 1, WOOD[2]); p.box(4, 9, 1, 7, WOOD[2]); p.box(13, 9, 1, 7, WOOD[2]); },
  rack(p) { p.ball(9, 9, 7, GOLD); p.ball(9, 9, 5, ['#4f7f96', '#2f5670', '#1f3a52']); for (const [x, y] of [[9, 5], [6, 11], [12, 11]]) { p.ball(x, y, 1, IRON); p.put(x - 1, y - 1, '#e8eef2'); } p.box(8, 8, 2, 2, '#ffe58a'); },
  plank(p) { for (const [x, y] of [[2, 3], [4, 7], [1, 11]]) { p.box(x, y, 13, 4, WOOD[1]); p.box(x, y, 13, 1, WOOD[0]); p.box(x, y + 3, 13, 1, WOOD[2]); p.box(x + 3, y + 1, 5, 1, WOOD[2]); p.put(x + 1, y + 2, '#4a2f18'); p.put(x + 11, y + 2, '#4a2f18'); } },
  scale(p) { const c = ['#8f86ac', '#575073', '#332d4a']; p.box(3, 2, 12, 8, c[1]); for (let i = 0; i < 6; i++) p.box(3 + i, 10 + i, 12 - i * 2, 1, c[1]); p.box(3, 2, 3, 8, c[0]); p.box(4, 10, 2, 1, c[0]); p.box(12, 2, 3, 8, c[2]); for (let i = 0; i < 4; i++) p.box(11 - i, 10 + i, 3, 1, c[2]); p.box(3, 2, 12, 1, '#c9a24a'); p.box(6, 5, 6, 1, c[2]); p.box(6, 9, 6, 1, c[2]); p.ball(9, 7, 1, ['#ff9a7a', '#d8432e', '#8c1f1c']); },
  mast(p) { p.box(8, 1, 2, 16, WOOD[1]); p.box(8, 1, 1, 16, WOOD[0]); p.box(2, 3, 14, 1, WOOD[2]); p.box(3, 4, 12, 7, '#e3d5ae'); p.box(3, 4, 3, 7, '#f7eed2'); p.box(12, 4, 3, 7, '#b9a77c'); p.box(4, 11, 10, 1, '#b9a77c'); p.box(5, 16, 8, 1, WOOD[2]); },
  void(p) { const c = ['#c79bff', '#8450d0', '#4d2a94']; p.box(2, 2, 14, 1, WOOD[1]); p.box(3, 3, 12, 10, c[1]); p.box(3, 3, 3, 10, c[0]); p.box(12, 3, 3, 10, c[2]); for (const [x, h] of [[3, 3], [5, 1], [7, 4], [10, 2], [12, 3], [14, 1]]) p.box(x, 13, 1, h, x < 6 ? c[0] : c[2]); p.box(8, 5, 2, 6, '#f6e6ff'); p.box(6, 7, 6, 2, '#f6e6ff'); },
};
const made = {};
/** Địa chỉ ảnh của linh kiện. */
export function art(id) {
  if (made[id]) return made[id];
  const p = pen(), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = N; ART[id](p);
  c.fillStyle = INK; for (const k of p.g.keys()) c.fillRect((k % N) - 1, Math.floor(k / N) - 1, 3, 3);
  for (const [k, col] of p.g) { c.fillStyle = col; c.fillRect(k % N, Math.floor(k / N), 1, 1); }
  return made[id] = cv.toDataURL();
}
export const icon = (id) => `<img class="part" src="${art(id)}">`;
