// Peacehaven sau khi lật bản đồ: nghĩa trang xuống bãi cỏ phía nam, hai tiệm vũ khí, áo giáp lên chỗ nghĩa trang cũ.
// Bản nướng (bake/world.json) vẫn ghi chỗ cũ; loadBake gọi shiftVillage để dời, turn.js tô lại đường.

const nodes = (...n) => n.map((q) => `@Node3D@${q}`), trees = (...l) => l.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => `@Sprite3D@${a + i}`));
/** [các nút con của Zone_village, dời x, dời z] */
const MOVES = [
  [nodes(647, 7195, 7215, 7221, 7863), 7, 69.65],             // hàng rào, bia mộ, chòi gác; Lão Mort, Soren, chìa khoá hầm mộ
  [[...nodes(1505, 1760), 'GuildSign'], 5.2, -49.3],          // Tiệm vũ khí Lưỡi Ưng, ghế và biển hiệu
  [[...nodes(1469), 'GuildSign2', 'OakChest12', 'Laundry4'], -1.6, -51.5],      // Tiệm áo giáp Chỉ Bạc
  [trees([1928, 1935]), -3.5, 46.5], [trees([1936, 1943]), 0, 46], [trees([1952, 1957]), -2.9, 51],     // cây quanh nghĩa trang cũ sang nền hai tiệm cũ
  [trees([2006, 2011], [2024, 2035]), 0, -2.7],               // hàng cây sau nghĩa trang mới lùi lên
];
/** Những điểm đi theo mà bản nướng ghi rời: [x, z, thứ tự trong MOVES] (cửa tiệm, ghế ngồi, chỗ nhặt chìa khoá). */
const SPOTS = [[16.5, -24.45, 0], [7.2, 24.9, 1], [4.8, 24.45, 1], [20.5, 24.45, 2]];

/** Dời đồ đạc của làng trong world.json (đã đọc) sang chỗ mới. */
export function shiftVillage(j) {
  const by = new Map(MOVES.flatMap(([l, dx, dz]) => l.map((n) => [n, [dx, dz]])));
  for (const n of j.nodes) {
    const [zone, name] = n.path.split('/'), m = zone === 'Zone_village' && n.xf && by.get(name);
    if (m) { n.xf[9] += m[0]; n.xf[11] += m[1]; }
  }
  for (const n of j.snap.live) { const m = n.pos && by.get(n.name); if (m) { n.pos[0] += m[0]; n.pos[2] += m[1]; } }
  for (const r of j.snap.refs) {
    const v = !Array.isArray(r) && r.d.some(([k, q]) => k === 'zone' && q === 'village') && r.d.find(([k]) => k === 'pos')?.[1]?.$v3;
    const s = v && SPOTS.find(([x, z]) => Math.hypot(v[0] - x, v[2] - z) < 0.1);
    if (s) { v[0] += MOVES[s[2]][1]; v[2] += MOVES[s[2]][2]; }
  }
  // nhãn chỉ hướng: khung hình soi gương nên đông thành tây
  for (const r of j.snap.refs) if (!Array.isArray(r)) for (const p of r.d) if (p[0] === 'label' && typeof p[1] === 'string') p[1] = p[1].replace(/phía (Tây|Đông)/, (_, s) => (s === 'Tây' ? 'phía Đông' : 'phía Tây'));
  return j;
}
