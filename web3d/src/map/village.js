// Peacehaven sau khi lật bản đồ: nghĩa trang xuống bãi cỏ phía nam, hai tiệm vũ khí, áo giáp lên chỗ nghĩa trang cũ.
// Sau đó cả làng soi gương trái phải quanh trục x = MIRROR / 2 (người chơi yêu cầu): nhà thờ sang phía tây, dãy nhà vườn sang phía đông, cạnh rừng.
// Con suối, chỗ Haldor câu cá và đường sang rừng đứng yên. Bản nướng (bake/world.json) vẫn ghi chỗ cũ; loadBake gọi shiftVillage để dời rồi lật.
// Bản đồ JSON lật bằng villageLand.js.
import { flipDir, flipX } from './flip.js';

/** Bờ suối phía đông nam: không lật. */
export const creek = (x, z) => x < -4 && z > 18.5;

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

const STILL = /^Zone_village\/(HaldorStream|CreekBanks|WestSpring|@MeshInstance3D@(6179|6252)|@Node3D@(5935|6253|6258|6263))(\/|$)/;
/** Lật xong thì rơi xuống suối, vào đồi cỏ phía đông hay chắn đường: bỏ. */
const DROP = /^PeacehavenValley\/RockSpur[238]?\//;
const lost = (n, x, z) => DROP.test(n.path) || (n.zone === 'village' ? x > 41 && z > 20 : n.t === 'sprite' && ((x > 48 && x < 60 && z > -14 && z < -8) || (x > 51 && x < 53 && z > 16 && z < 18)));
/** Mỏm đá, thông quanh phía bắc và mé tây làng lật theo làng. */
const around = (n, x, z) => n.path.startsWith('PeacehavenValley/') && !/\/ground/.test(n.path) && x > -25 && x < 62 && ((z < -20 && z > -41) || (z > 4 && z < 12 && x > 45));

function flipVillage(j) {
  j.nodes = j.nodes.filter((n) => !n.xf || !(n.zone === 'village' || n.zone === '') || STILL.test(n.path) || !lost(n, n.xf[9], n.xf[11]));
  for (const n of j.nodes) {
    const a = n.xf, x = a?.[9], z = a?.[11];
    if (!a || !(n.zone === 'village' ? !STILL.test(n.path) && !creek(x, z) : around(n, x, z))) continue;
    n.mir = true;
    for (const i of [0, 3, 6]) a[i] = -a[i];
    a[9] = flipX(x);
    // ảnh cây cỏ, biển hiệu 2D giữ nguyên chiều vẽ, chỉ đổi chỗ
    if (n.t === 'sprite') for (const i of [0, 1, 2]) a[i] = -a[i];
  }
  for (const { params: p } of j.materials) if (p?.mask_rect?.[2] && p.junctions && p.mask_rect[0] > -30) { p.mask_rect[0] = flipX(p.mask_rect[0]); p.mask_rect[2] *= -1; }
  const L = j.snap.live, home = L.findIndex((n) => n.name === 'Zone_village');
  for (const n of L) if ((n.up === home || n.upname?.startsWith('Zone_village')) && !STILL.test('Zone_village/' + n.name)) { n.pos[0] = flipX(n.pos[0]); n.rot[1] *= -1; n.rot[2] *= -1; }
  for (const r of j.snap.refs) {
    if (Array.isArray(r) || !r.d.some(([k, q]) => k === 'zone' && q === 'village')) continue;
    if (/^(west_gate|sq_fish|sq_plate)/.test(r.d.find(([k]) => k === 'id')?.[1])) continue;
    for (const p of r.d) {
      const v = p[1]?.$v3;
      if (v && !creek(v[0], v[2])) v[0] = flipX(v[0]);
      if (/^(story_|act_)?dir$/.test(p[0])) p[1] = flipDir(p[1]);
    }
  }
  j.levels.outlines = j.levels.outlines.map((p) => p.map((v, i) => (i % 2 ? v : flipX(v))));
  for (const s of j.levels.stairs) { s[0][0] = flipX(s[0][0]); s[1][0] *= -1; }
  for (const [, p] of j.graph.pts) if (!creek(p[0], p[2])) p[0] = flipX(p[0]);
}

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
  flipVillage(j);
  return j;
}
