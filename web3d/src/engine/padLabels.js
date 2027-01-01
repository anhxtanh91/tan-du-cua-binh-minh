// Khi chơi bằng tay cầm, mọi lời nhắc phím trên màn hình ("F: mở", "Bấm T", ô chữ Q, E...) đổi sang tên nút; về bàn phím thì trả lại như cũ.
// Chữ gốc trong mã cứ viết theo bàn phím. Chữ vẽ trên canvas thì gọi keyText().
const NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'],
  sony: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L3', 'R3'],
};
let N = NAMES.xbox, on = false, eye = null, touch = false;
export const setLabels = (id) => { touch = false; N = /054c|sony|playstation|dualshock|dualsense|wireless controller/i.test(id) && !/xbox/i.test(id) ? NAMES.sony : /057e|nintendo|joy-con|pro controller/i.test(id) ? NAMES.nintendo : NAMES.xbox; };
const nut = (i) => N[i], ARROW = { 1: '▲', 2: '►', 3: '▼', 4: '◄' };
const BY = { F: 0, X: 1, Space: 1, SPACE: 1, Esc: 1, ESC: 1, J: 2, R: 3, T: 3, L: 4, Q: 5, Shift: 6, E: 7, M: 9, C: 8 };
const one = (k) => (ARROW[k] ? `mũi tên ${ARROW[k]}` : k === 'N' ? `giữ ${nut(8)}` : nut(BY[k]));
const K = '(Space|SPACE|Shift|Esc|ESC|[FXJRTLQEMCN])', L = '(?<![\\p{L}\\p{N}])', R = '(?![\\p{L}\\p{N}])';
// câu có nhiều phím, chuột: đổi cả cụm trước, rồi mới tới từng phím đứng riêng
const RULES = [
  [/\[F \/ Enter \/ Chuột trái\]/g, () => `[${nut(0)}]`],
  [/Chuột trái \/ (J|Space)/g, () => nut(2)], [/Space \/ K/g, () => nut(1)], [/L \/ Chuột phải/g, () => nut(4)],
  [/^Space(?=\s+·\s+Tiếp)/g, () => nut(0)],
  [/Lăn chuột, M(?= •)/g, () => `${nut(0)}, ${nut(6)}/${nut(7)}`], [/Lăn chuột/g, () => `${nut(6)}/${nut(7)}`], [/Kéo, WASD/g, () => 'Cần gạt'], [/M(?= • Toàn cảnh)/g, () => nut(0)],
  [/(WASD|A \/ D)(?=:)/g, () => 'Cần trái'], [/W\/S(?=:)/g, () => 'Lên/Xuống'], [/A\/D(?=:)/g, () => 'Trái/Phải'], [/Bấm phím di chuyển/g, () => 'Gạt cần trái'],
  [/xuống chỗ con trỏ chuột/g, () => 'về phía gạt cần phải'], [/Bấm chuột hoặc phím bất kỳ/g, () => 'Bấm nút bất kỳ'],
  [/menu \(Esc\)/g, () => `menu (nút ${nut(9)})`],
  [/[Pp]hím ([1-4])(?!\d)/g, (_, k) => (_[0] === 'P' ? 'Mũi' : 'mũi') + ` tên ${ARROW[k]}`],
  [/(?<=\S )\[([34])\]/g, (_, k) => `[${ARROW[k]}]`],
  [new RegExp(`[Pp]hím ${K}${R}`, 'gu'), (_, k) => `nút ${one(k)}`],
  [new RegExp(`((?:[Bb]ấm|[Nn]hấn|[Ấấ]n) )\\[?${K}${R}\\]?`, 'gu'), (_, v, k) => (k === 'N' ? `G${one(k).slice(1)}` : v + one(k))],
  [new RegExp(`((?:[Gg]iữ) )${K}${R}`, 'gu'), (_, v, k) => v + one(k)],
  [new RegExp(`\\[${K}\\]`, 'g'), (_, k) => `[${one(k)}]`],
  [new RegExp(`${L}${K}(?=:| •|  ·| để )`, 'gu'), (_, k) => one(k)],
];
// Bản di động: gọi tên nút vẽ trên màn hình (touch.js)
const SIGN = { F: '☝', X: '✕', Esc: '✕', ESC: '✕', M: '☰', C: '☰' }, WORD = { J: 'kiếm', L: 'khiên', Space: 'lướt', SPACE: 'lướt', Q: 'kiếm khí', E: 'bùa', R: 'Ngựa', T: 'Tù và', N: 'đồng hồ' };
const named = (k) => SIGN[k] ?? (k === 'Shift' ? 'đẩy mạnh cần' : `nút ${WORD[k]}`), lead = (k) => { const s = named(k); return s[0].toUpperCase() + s.slice(1); };
const TOUCH = [
  [/\[F \/ Enter \/ Chuột trái\]/g, () => 'Chạm để'], [/^Space(?=\s+·\s+Tiếp)/g, () => 'Chạm'],
  [/Chuột trái \/ (J|Space)/g, () => 'Nút kiếm'], [/Space \/ K/g, () => 'Nút lướt'], [/L \/ Chuột phải/g, () => 'nút khiên'],
  [/ấn Enter hoặc bấm chuột/g, () => 'chạm vào nó'], [/T: tù và/g, () => 'Tù và'],
  [/(WASD|W\/S|A\/D|A \/ D)(?=:)/g, () => 'Cần'], [/Bấm phím di chuyển/g, () => 'Đẩy cần'], [/xuống chỗ con trỏ chuột/g, () => 'về phía bạn kéo nút ấy'], [/Bấm chuột hoặc phím bất kỳ/g, () => 'Chạm màn hình'],
  [/menu \(Esc\)/g, () => 'menu (☰)'], [/[Pp]hím ([1-4])(?!\d)/g, (_, k) => `ô thuốc ${k}`],
  [/Giữ F(?= để)/g, () => 'Giữ tay trên màn hình'], [/(Bấm|Nhấn|Ấn) \[?N\]?(?![\p{L}\p{N}])/gu, () => 'Chạm đồng hồ'],
  [new RegExp(`[Pp]hím ${K}${R}`, 'gu'), (_, k) => named(k)],
  [new RegExp(`((?:[Bb]ấm|[Nn]hấn|[Ấấ]n|[Gg]iữ) )\\[?${K}${R}\\]?`, 'gu'), (_, v, k) => (k === 'Shift' ? lead(k) : v + named(k))],
  [new RegExp(`\\[${K}\\]`, 'g'), (_, k) => `[${named(k)}]`],
  [new RegExp(`${L}${K}(?=:| •|  ·| để )`, 'gu'), (_, k) => lead(k)],
];
export const touchLabels = () => { touch = true; };
const HINT = /[Cc]huột|[Pp]hím|WASD|Shift|Space|SPACE|Esc|\[[A-Z1-4]\]|(?<![\p{L}\p{N}])([A-Z]\/[A-Z]|A \/ D|[A-Z])(?=:| •| để )|([Bb]ấm|[Nn]hấn|[Ấấ]n|[Gg]iữ) \[?[A-Z](?![\p{L}\p{N}])/u;
/** Lời nhắc viết theo phím, đổi sang nút tay cầm nếu đang cầm tay cầm. */
export function keyText(s) {
  if (!on || !HINT.test(s)) return s;
  // chữ đã đổi được cất vào ô đánh dấu, để tên nút (A, X, L...) không bị luật sau đổi thêm lần nữa
  const kept = [];
  for (const [re, f] of touch ? TOUCH : RULES) s = s.replace(re, (...a) => `\u0001${kept.push(f(...a)) - 1}\u0002`);
  return s.replace(/\u0001(\d+)\u0002/g, (_, i) => kept[i]);
}
const chip = (s) => touch ? SIGN[s] ?? s : ARROW[s] ?? (BY[s] !== undefined ? nut(BY[s]) : s);

function swap(n) {
  if (n.__pad !== undefined && n.data === n.__pad) return;
  const p = n.parentElement, s = n.data;
  if (!p || !s.trim() || s[0] === '\u2060' || /^(STYLE|SCRIPT|TEXTAREA)$/.test(p.tagName) || p.closest('.txt, .who, .opt')) return;      // lời nhân vật nói thì để yên
  const t = p.classList.contains('k') ? chip(s) : touch && s === 'Shift' ? 'Tăng tốc' : keyText(s);
  if (t !== s) { n.__key = s; n.__pad = t; n.data = t; }
}
const walk = (root, f) => { if (root.nodeType === 3) { f(root); return; } if (root.nodeType !== 1) return; const w = document.createTreeWalker(root, 4); for (let n; (n = w.nextNode());) f(n); };
export function startLabels() {
  if (on) return;
  on = true; walk(document.body, swap);
  eye ??= new MutationObserver((l) => { for (const m of l) if (m.type === 'characterData') swap(m.target); else m.addedNodes.forEach((n) => walk(n, swap)); });
  eye.observe(document.body, { childList: true, characterData: true, subtree: true });
}
export function stopLabels() {
  if (!on) return;
  on = false; eye.disconnect();
  walk(document.body, (n) => { if (n.__pad !== undefined && n.data === n.__pad) n.data = n.__key; n.__pad = undefined; });
}
/** Bảng nút, để xem trong mục Tuỳ chọn. Dấu tàng hình ở đầu: chữ này đã là tên nút, đừng đổi nữa. */
export const padHelp = () => `\u2060Cần trái: đi · ${nut(6)} hoặc ${nut(10)}: chạy, phi ngựa\nCần phải: ngắm kỹ năng, pháo, mưa tên\n${nut(0)}: nói chuyện, nhặt, chọn · ${nut(1)}: lướt, nhảy, quay lại\n${nut(2)}: chém, bắn pháo · ${nut(4)}: đỡ · ${nut(5)}, ${nut(7)}: kỹ năng\n${nut(3)}: gọi ngựa, thổi tù và · ${nut(11)}: cất kiếm\nMũi tên: thuốc · ${nut(9)}: mở menu · ${nut(8)}: nhật ký`;
