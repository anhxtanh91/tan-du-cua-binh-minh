// Trại và bầy của các loài quái mới (goblin, orc, xương, thằn lằn, nhện, troll, golem, thú, quái bay, quái phép): đất trống, đồ bày, chỗ ra quái.
// Đặt lên bản đồ một lần (khoá JSON `quai`), chừa đường, nước, đồi, nhà và mọi vật đã có; sau đó là vật và chỗ ra quái bình thường, sửa xoá được bằng F2.
import { BARE, CELL, coat, cover, key } from './terrain.js';
import { within } from './towns.js';
import { zoneAt } from './zones.js';
import { hash } from './deco.js';
import { HAMLETS, LAIRS, LAKES, ROADS, WAYS } from './realm.js';
import { XOM } from './hamlets.js';

const ROAD = 1, PAVED = 2, MUD = 6;
/** Trại: at là chỗ ưng ý, vướng thì tự nhích sang chỗ trống gần nhất; put: vật bày [vật, dx, dz, góc]; mobs: [loài, số con, dx, dz]. */
const CAMPS = [
  { name: 'Toán goblin do thám', at: [40, -245], R: 6, soil: ROAD, put: [['lửa trại', 0, -1]], mobs: [['goblin', 2, 0, 2], ['goblin_bow', 1, 3, -2]] },
  { name: 'Bãi lầy thằn lằn', at: [-140, -330], R: 6, soil: MUD, put: [['giá cá', 0, -4]], mobs: [['lizard', 2, 0, 1]] },
  { name: 'Trại Goblin Bãi Đá', at: [330, -190], R: 13, soil: ROAD, put: [['lều lính', -8, -6], ['lều lính', 7, -7], ['lửa trại', 0, 0], ['chồng hòm', -10, 1], ['cọc nhọn', -6, 9, 20], ['cọc nhọn', 6, 9, -20], ['đuốc', -3, 10], ['đuốc', 3, 10], ['bù nhìn', 10, 1]], mobs: [['goblin', 3, 0, 5], ['goblin_bow', 2, -6, -1], ['goblin_spear', 1, 7, -1]] },
  { name: 'Trại Goblin Rừng Sương', at: [250, -900], R: 13, soil: MUD, put: [['lều lính', -7, -7], ['lều lính', 8, -5], ['lửa trại', 0, 1], ['cũi sắt', -10, 0], ['cọc nhọn', 0, 10], ['tượng vỡ', 0, -9], ['đuốc', -4, -7], ['đuốc', 4, -8]], mobs: [['goblin', 3, 0, 6], ['goblin_shaman', 1, 0, -5], ['goblin_bomb', 1, -7, 2], ['goblin_bow', 1, 7, 1]] },
  { name: 'Ổ Nhện Khe Tối', at: [120, -700], R: 10, soil: MUD, put: [['cây đổ', -7, -3, 30], ['cây đổ', 6, -5, -25], ['đá tảng rêu', 0, -7], ['mộ', 7, 4]], mobs: [['spider', 3, 0, 1]] },
  { name: 'Đồn Orc Nanh Đỏ', at: [820, -470], R: 16, soil: ROAD, put: [['lều lính', -11, -7], ['lều lính', 11, -7], ['lều lính', 0, -11], ['lửa trại', 0, 1], ['tháp canh', -13, 4], ['cọc nhọn', -6, 12, 15], ['cọc nhọn', 6, 12, -15], ['chồng thùng', 12, 1], ['cũi sắt', -5, -9], ['cột cờ', 5, -9], ['đuốc', -3, 12], ['đuốc', 3, 12]], mobs: [['orc', 2, -5, 6], ['orc_axe', 2, 7, 4], ['orc_chief', 1, 0, -5], ['goblin_bow', 2, 0, 9]] },
  { name: 'Vòng Đá Golem', at: [1130, -420], R: 13, soil: 9, put: [['vòng đá', 0, -7], ['cột gãy', -9, -2], ['cột gãy', 9, -3], ['tượng vỡ', -8, 6], ['đá tảng rêu', 8, 6]], mobs: [['golem', 1, 0, 1]] },
  { name: 'Phế Tích Golem', at: [1700, -1450], R: 13, soil: 9, put: [['cột đá', -8, -6], ['cột gãy', 8, -7], ['cổng đổ', 0, -10], ['đá tảng rêu', -10, 3], ['cột gãy', 10, 3]], mobs: [['golem', 2, 0, 1]] },
  { name: 'Bãi Troll', at: [1250, -520], R: 13, soil: 5, put: [['đống đá tảng', -8, -6], ['đống đá tảng', 8, -7], ['đá tảng rêu', 9, 4], ['lửa trại', -4, 3], ['cây đổ', 2, 9, 15]], mobs: [['troll', 1, 0, -1], ['goblin', 2, 5, 5]] },
  { name: 'Bãi Lao Thằn Lằn', at: [2190, -1190], R: 11, soil: MUD, put: [['lửa trại', 0, 0], ['giá cá', -7, -3], ['giá lưới', 7, -3], ['cọc nhọn', 0, 8]], mobs: [['lizard', 4, 0, 2]] },
  { name: 'Trại Orc Biên Đông', at: [2420, -1100], R: 15, soil: ROAD, put: [['lều lính', -10, -7], ['lều lính', 10, -6], ['lửa trại', 0, 2], ['máy bắn đá', -10, 3], ['chồng hòm', 10, 3], ['cọc nhọn', -5, 11, 15], ['cọc nhọn', 5, 11, -15], ['đuốc', -2, 11], ['đuốc', 2, 11]], mobs: [['orc', 3, 0, 6], ['orc_axe', 2, -6, -1], ['goblin_shaman', 1, 5, -3], ['orc_chief', 1, 0, -6]] },
  { name: 'Bãi Xương Trắng', at: [2960, -1250], R: 13, soil: 5, put: [['mộ', -8, -5], ['mộ', 8, -5], ['mộ', -9, 3], ['mộ', 9, 4], ['cột gãy', -4, -9], ['cột gãy', 5, -9]], mobs: [['skeleton', 4, 0, 3], ['skeleton_bow', 3, 0, -4], ['troll', 1, 10, 0]] },
  { name: 'Bãi Lợn Rừng', at: [180, -330], R: 8, soil: MUD, put: [['cây đổ', -4, -5, 20], ['đá tảng rêu', 5, -4]], mobs: [['boar', 3, 0, 1]] },
  { name: 'Vườn Nấm Độc', at: [-30, -560], R: 9, soil: 9, put: [['cây đổ', 5, -5, -20], ['đá tảng rêu', -6, -4]], mobs: [['mushroom', 4, 0, 1]] },
  { name: 'Toán Goblin Cưỡi Sói', at: [560, -330], R: 10, soil: ROAD, put: [['lều lính', -6, -5], ['lửa trại', 0, 0], ['cọc nhọn', 0, 7], ['chồng hòm', 7, -3]], mobs: [['goblin_rider', 2, 0, 4], ['goblin_bow', 1, -5, 1]] },
  { name: 'Hang Dơi Rừng Sương', at: [330, -700], R: 9, soil: 5, put: [['đống đá tảng', -5, -5], ['đống đá tảng', 5, -6], ['mộ', 0, -4]], mobs: [['bat', 5, 0, 1]] },
  { name: 'Khoảnh Rừng Thức', at: [260, -1150], R: 12, soil: 7, put: [['cây đổ', -7, -5, 30], ['đá tảng rêu', 8, -5], ['vòng đá', 0, -7]], mobs: [['treant', 1, 0, 0], ['mushroom', 2, 6, 4]] },
  { name: 'Vách Điểu Nhân', at: [690, -720], R: 11, soil: 5, put: [['đống đá tảng', -7, -5], ['đống đá tảng', 7, -6], ['cột gãy', 0, -8], ['đá tảng', -8, 4]], mobs: [['harpy', 3, 0, 1]] },
  { name: 'Mê Cung Đổ Nát', at: [1380, -760], R: 13, soil: PAVED, put: [['cột đá', -8, -6], ['cột gãy', 8, -6], ['cổng đổ', 0, -9], ['cột gãy', -9, 3], ['cột đá', 9, 4], ['tượng vỡ', -4, -8]], mobs: [['minotaur', 1, 0, 0], ['mimic', 1, 6, -4]] },
  { name: 'Hố Bọ Cạp', at: [2050, -700], R: 10, soil: 3, put: [['đá tảng', -6, -5], ['đống đá tảng', 6, -5], ['cột gãy', 0, -7]], mobs: [['scorpion', 3, 0, 1]] },
  { name: 'Vòng Băng Vĩnh Cửu', at: [1900, -1560], R: 11, soil: 8, put: [['tinh thể', -7, -5], ['tinh thể', 7, -5], ['vòng đá', 0, -6]], mobs: [['ice_wisp', 3, 0, 2]] },
  { name: 'Nghĩa Địa Gọi Hồn', at: [2260, -480], R: 13, soil: 5, put: [['bàn thờ', 0, -7], ['mộ', -7, -4], ['mộ', 7, -4], ['mộ', -8, 3], ['mộ', 8, 3], ['đuốc', -3, -7], ['đuốc', 3, -7]], mobs: [['necromancer', 1, 0, -3], ['bat', 3, 0, 5], ['mimic', 1, -5, -8]] },
  { name: 'Khe Lửa', at: [2820, -880], R: 11, soil: 5, put: [['đống đá tảng', -7, -5], ['đuốc', -3, -6], ['đuốc', 3, -6], ['cột gãy', 7, -5], ['lửa trại', 0, 0]], mobs: [['imp', 4, 0, 2]] },
];
/** Bầy đi lẻ ven đường theo vùng (zones.js): mỗi bầy là các [loài, số con]. Vùng 1 của Chương 1 không có. */
const PACKS = {
  2: [[['goblin', 2]], [['goblin', 1], ['goblin_bow', 1]], [['spider', 1]], [['lizard', 2]], [['boar', 1]], [['mushroom', 2]]],
  3: [[['goblin', 2], ['goblin_bow', 1]], [['goblin_spear', 2]], [['goblin', 2], ['goblin_spear', 1]], [['skeleton', 2]], [['boar', 2]], [['goblin_rider', 1]], [['bat', 3]]],
  4: [[['spider', 2]], [['goblin_bomb', 1], ['goblin', 2]], [['goblin_shaman', 1], ['goblin', 2]], [['skeleton', 2], ['skeleton_bow', 1]], [['mushroom', 3]], [['bat', 3]], [['treant', 1]], [['mimic', 1]]],
  5: [[['orc', 1], ['goblin_bow', 2]], [['orc_axe', 1], ['orc', 1]], [['goblin_bomb', 2], ['goblin_spear', 1]], [['skeleton', 2], ['skeleton_bow', 2]], [['harpy', 2]], [['goblin_rider', 2]], [['mimic', 1]]],
  6: [[['scorpion', 2]], [['harpy', 3]], [['ice_wisp', 2]], [['minotaur', 1]], [['mimic', 1]], [['golem', 1]], [['orc', 2], ['orc_axe', 1]], [['troll', 1]], [['orc', 1], ['goblin_shaman', 1], ['goblin_bow', 2]], [['spider', 3]], [['skeleton', 3], ['skeleton_bow', 2]]],
  7: [[['orc_chief', 1], ['orc', 2]], [['skeleton', 3], ['skeleton_bow', 3]], [['troll', 1], ['goblin_bomb', 2]], [['imp', 3]], [['necromancer', 1]], [['minotaur', 1]]],
};
const EVERY = 118, SIDE = [15, 26];      // cứ chừng này mét đường thì có một bầy, đứng cách tim đường từng này
const near = (x, z, l, r) => l.some(([u, v, k = 0]) => Math.hypot(u - x, v - z) < r + k);

/** d: bản đồ đã mở gói, đã trải mọi cảnh khác. */
export function settleBands(d) {
  const a = [...(d.terrain?.a ?? [])], objects = [...(d.objects ?? [])], spawns = [...(d.spawns ?? [])], was = new Map(), busy = new Set(), cell = (x, z) => Math.floor(z / 2) * 4096 + Math.floor(x / 2);
  for (let i = 0; i + 5 < a.length; i += 6) {
    const s = a[i + 5], soil = (m) => (s ? Math.floor(s / 32 ** m) % 32 : 0);
    was.set(key(a[i], a[i + 1]), i);
    if (a[i + 2] || a[i + 4] >= 0 || soil(ROAD) > 8 || soil(PAVED) > 8) busy.add(cell(a[i] * CELL, a[i + 1] * CELL));
  }
  const mesa = d.mesa ?? [], peaks = d.peaks ?? [];
  for (let i = 0; i + 3 < mesa.length; i += 4) busy.add(cell(mesa[i] * CELL, mesa[i + 1] * CELL));
  for (let i = 0; i + 4 < peaks.length; i += 5) if (peaks[i + 3] > 0) { const [x, z, r] = peaks.slice(i, i + 3); for (let q = -r; q <= r; q += 2) for (let s = -r; s <= r; s += 2) if (Math.hypot(q, s) < r + 1) busy.add(cell(x + q, z + s)); }
  const plant = (o) => o.p.startsWith('spr:env/'), things = new Map();
  for (const o of objects) if (!plant(o)) busy.add(cell(o.x, o.z)); else things.set(cell(o.x, o.z), (things.get(cell(o.x, o.z)) ?? 0) + 1);
  const wet = [...LAKES.map((l) => [l.x, l.z, l.a])];
  const calm = [...HAMLETS.map((h) => [...h.at, 40]), ...XOM.map((x) => [...x.at, 30]), ...LAIRS.map((l) => [l.x, l.z, l.R + 8]), ...WAYS.map((w) => [w[2], w[3], 14])];
  /** Ô tròn bán kính r quanh (x, z) còn trống không; room: số cây lẻ được phép có. */
  const free = (x, z, r, room = 0) => {
    if (Math.abs(x) < 190 && z > -130) return false;                                     // làng và rừng Chương 1
    let n = 0;
    for (let q = -r; q <= r; q += 2) for (let s = -r; s <= r; s += 2) if (Math.hypot(q, s) <= r) { const c = cell(x + q, z + s); if (busy.has(c) || (n += things.get(c) ?? 0) > room) return false; }
    return !near(x, z, calm, r) && !(d.towns ?? []).some((t) => within(t, x, z, r + 12));
  };
  const spawnAt = (k, x, z, n, r) => spawns.push({ k, x: Math.round(x * 10) / 10, y: 0, z: Math.round(z * 10) / 10, n, r });
  const read = (n) => (n ? BARE.map((_, i) => (Math.floor(n / 32 ** i) % 32) / 31) : BARE), write = (p) => p.reduce((n, v, i) => n + Math.round(v * 31) * 32 ** i, 0);
  const patch = (X, Z, R, m) => {
    for (let iz = Math.ceil((Z - R - 2) / CELL); iz * CELL <= Z + R + 2; iz++) for (let ix = Math.ceil((X - R - 2) / CELL); ix * CELL <= X + R + 2; ix++) {
      const x = ix * CELL - X, z = iz * CELL - Z, t = Math.atan2(z, x), c = cover(Math.hypot(x, z), R * (1 + 0.12 * Math.sin(3 * t + X) + 0.07 * Math.sin(7 * t + Z))), i = was.get(key(ix, iz));
      if (c < 0.02) continue;
      if (i === undefined) a.push(ix, iz, 0, 0, -1, write(coat(BARE, m, c))); else if (!a[i + 2] && a[i + 4] < 0) a[i + 5] = write(coat(read(a[i + 5]), m, c));
    }
  };

  const taken = [];
  for (const c of CAMPS) {
    const want = zoneAt(...c.at);
    let seat = null;
    for (let n = 0; n < 900 && !seat; n++) { const t = n * 2.4, k = 5 * Math.sqrt(n), x = c.at[0] + Math.cos(t) * k, z = c.at[1] + Math.sin(t) * k; if (zoneAt(x, z) === want && !near(x, z, taken, c.R) && free(x, z, c.R, 10)) seat = [x, z]; }
    if (!seat) { console.warn('không có chỗ cho', c.name); continue; }
    const [X, Z] = seat; taken.push([X, Z, c.R + 34]);
    for (let i = objects.length - 1; i >= 0; i--) if (plant(objects[i]) && Math.hypot(objects[i].x - X, objects[i].z - Z) < c.R - 1) objects.splice(i, 1);      // cây cỏ lẻ giữa sân trại
    for (const [p, dx, dz, r = 0] of c.put) objects.push({ p: `xây:${p}`, x: X + dx, z: Z + dz, g: 0, dy: 0, r, s: 1 });
    patch(X, Z + 1, c.R * 0.62, c.soil);
    for (const [k, n, dx, dz] of c.mobs) spawnAt(k, X + dx, Z + dz, n, n > 1 ? 4 : 2);
  }
  // bầy ven đường, xa trại, xa các ổ quái đã có
  for (const [, l] of Object.values(ROADS)) for (let i = 1, run = 40; i < l.length; i++) {
    const [x0, z0] = l[i - 1], ex = l[i][0] - x0, ez = l[i][1] - z0, L = Math.hypot(ex, ez);
    for (let s = 0; s < L; s += 6) {
      run += 6;
      if (run < EVERY) continue;
      const cx = x0 + (ex * s) / L, cz = z0 + (ez * s) / L, h = (n) => hash(Math.round(cx), Math.round(cz), n), side = h(11) < 0.5 ? -1 : 1, off = SIDE[0] + h(12) * (SIDE[1] - SIDE[0]), x = cx - (ez / L) * off * side, z = cz + (ex / L) * off * side, zone = zoneAt(x, z);
      if (!PACKS[zone] || near(x, z, taken, 0) || near(x, z, spawns.map((q) => [q.x, q.z]), 30) || !free(x, z, 5, 3)) continue;
      const lake = near(x, z, wet, 46), list = PACKS[zone], pack = lake && zone > 2 ? [['lizard', 2 + (h(13) > 0.6)]] : list[Math.floor(h(14) * list.length)];
      run = 0; taken.push([x, z, 60]);
      pack.forEach(([k, n], j) => spawnAt(k, x + j * 3.2 - (pack.length - 1) * 1.6, z - j * 2.2, n, n > 1 ? 4 : 2));
    }
  }
  return { ...d, quai: 1, terrain: { ...d.terrain, a }, objects, spawns };
}
