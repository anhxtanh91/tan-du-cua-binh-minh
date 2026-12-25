// Bản nháp lưu hồi bản đồ còn nhỏ (rộng 2 km): đưa mọi thứ người chơi đã làm sang bản đồ lớn gấp 10.
// Quanh làng giữ nguyên từng đỉnh đất; ngoài đó, thứ người chơi thêm vào đi theo thành phố gần nhất, còn đường, sông, núi có sẵn thì lấy theo bản đồ mới.
import { CELL, key } from './terrain.js';
import { LAND, SHORE, inCore } from './frontier.js';
import { NAMES, TOWNS, home, moveTown, turnMap } from './towns.js';
import { reach } from './turn.js';

/** Bản đồ nhỏ ngày trước: tâm thành phố, đường cái, sông, hàng lưới đầu của `rim`, cách dãy Photonic lặp lại. */
const WAS = {
  towns: { dawnlight: [218, -205], sylvalen: [-15, -490], aurelia: [610, -190], bengio: [-262, -276], aethelport: [1290, -160] },
  lines: [
    [[61, 21.4], [65, 14], [67.5, 2], [69, -14], [70, -34], [69, -54], [66, -76], [60, -100], [52, -126], [44, -152], [38, -186], [33, -222], [27, -256], [16, -286], [2, -314], [-12, -334], [-15, -346]],
    [[104, 35], [112, 35.4], [121, 37.6], [130, 39.6], [141, 40], [156, 37.6], [172, 35.6], [200, 33], [236, 27], [276, 24], [318, 34], [358, 50], [396, 68], [440, 83], [490, 94], [540, 100], [582, 103], [600, 102], [608, 97], [610, 90], [610, 85.5]],
    [[172, 35.6], [186, 26], [196, 8], [203, -20], [207, -52], [212, -84], [217, -112], [218, -128], [218, -141.8]],
    [[138.6, -205], [131, -204.6], [124, -204], [116, -203.6], [102, -206], [84, -212], [64, -213], [48, -210], [35.4, -206]],
    [[218, -268.2], [217, -284], [211, -310], [207, -340], [200, -372], [194, -404], [189, -432], [181, -455], [169, -467], [155, -470], [132, -474], [114, -484], [104, -490]],
    [[298, -205], [310, -204.8], [324, -201.4], [336, -195.6], [348, -191], [356, -190], [365.5, -190]],
    [[44, -152], [28, -166], [6, -182], [-18, -194], [-46, -199], [-76, -200], [-102, -201], [-124, -203], [-138, -212], [-150, -222], [-168, -219], [-192, -223], [-220, -222], [-248, -216], [-272, -210]],
    [[-124, -203], [-138, -194], [-158, -182], [-184, -172], [-212, -166], [-246, -163], [-276, -164]],
    [[-133, -490], [-142, -489.4], [-152, -490]],
    [[-15, -635.8], [-14.4, -648], [-11, -664], [-13, -682]],
    [[8, 74], [8, 84], [11, 93], [13, 101]],
    [[-71, 74], [-68, 84], [-63, 92], [-60, 99]],
    [[854.5, -190], [862, -190.4], [880, -194], [902, -195], [926, -191]],
    [[610, -465.5], [610.4, -475], [614, -495], [612, -517], [606, -537]],
    [[-229, -219.9], [-236, -226], [-241.6, -232.4], [-244.8, -237.2]],
  ],
  stream: [[122, -80], [121.6, -90], [119, -104], [116, -122], [119, -142], [125, -162], [127, -184], [124, -204], [123, -222], [127, -244], [132, -266], [131, -288], [127, -306], [129, -326], [136, -344], [144, -366], [148, -394], [150, -424], [154, -452], [155.6, -476], [153, -500], [149, -526], [152, -554], [161, -578], [170, -600], [174, -622]],
  shore: -1008, bridges: [[124, -204], [155.2, -470]],
};
const BRIDGE = 'xây:cầu đá 7';
/** Các nét núi có sẵn của bản đồ nhỏ, theo núi p của file kèm game. */
function ranges(p) {
  const out = new Set(), put = (x, z, k) => out.add([x, z, ...k].map((v) => Math.round(v * 10)).join());
  for (let i = 0; i + 5 <= p.length; i += 5) {
    const [x, z, ...k] = p.slice(i, i + 5), far = x < 66 && z > -88 && z < 78 ? z : z - 780;
    put(x, far, k);
    if (z < -96 && x > -10) for (const u of [440 - x, 440 + x, 880 - x, 880 + x]) if (u < 960) { put(u, z - 780, k); if (u > 240) put(u + 700, z - 780, k); }
  }
  return out;
}
const unroll = (rim, z0) => { const m = new Map(); let j = 0; for (let i = 0; i < rim.length; i += 2) for (let n = 0; n < rim[i]; n++) m.set(z0 / CELL + j++, rim[i + 1]); return m; };

export const small = (d) => !!d.turned && !d.big;
/** d: bản nháp cũ; base: bản đồ kèm theo game (chưa lật). */
export function grow(d, base) {
  const now = turnMap(JSON.parse(JSON.stringify(base)));
  const at = (id) => TOWNS.find((t) => t.id === id), spots = (d.towns ?? []).filter((t) => WAS.towns[t.id] && at(t.id)).map((t) => ({ t, dx: at(t.id).x - WAS.towns[t.id][0], dz: at(t.id).z - WAS.towns[t.id][1] }));
  // đi theo thành phố gần nhất; quanh làng thì đứng yên
  const carry = (x, z) => { if (inCore(x, z) || !spots.length) return [0, 0]; let b = spots[0], e = 1e9; for (const s of spots) { const q = Math.hypot(s.t.x - x, s.t.z - z); if (q < e) { e = q; b = s; } } return [Math.round(b.dx), Math.round(b.dz)]; };
  const spot = (o) => { const [a, b] = carry(o.x, o.z); return { ...o, x: o.x + a, z: o.z + b }; }, ok = (o) => o.x > LAND.x0 && o.x < LAND.x1 && o.z > LAND.z0 && o.z < LAND.z1;
  const v = new Map(), a = d.terrain?.a ?? [], n = now.terrain.a;
  const dead = (x, z) => reach(x, z, WAS.lines) < 5 || reach(x, z, [WAS.stream]) < 7.5;
  // khúc đường, sông cũ quanh làng mà bản đồ mới không còn, hoặc đi lối khác
  const moved = (x, z) => reach(x, z, [WAS.lines[3]]) < 5 || (z < -330 && dead(x, z));
  for (let i = 0; i + 5 < n.length; i += 6) { const x = n[i] * CELL, z = n[i + 1] * CELL; if (!inCore(x, z) || moved(x, z) || z < -330) v.set(key(n[i], n[i + 1]), n.slice(i, i + 6)); }
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL;
    if (inCore(x, z)) { if (!moved(x, z)) v.set(key(a[i], a[i + 1]), a.slice(i, i + 6)); continue; }
    if (a[i + 4] >= 999 || (!a[i + 2] && !a[i + 5]) || dead(x, z)) continue;       // biển, nền thành phố, đường và sông có sẵn
    const [p, q] = carry(x, z), e = [a[i] + p / CELL, a[i + 1] + q / CELL, ...a.slice(i + 2, i + 6)];
    if (ok({ x: e[0] * CELL, z: e[1] * CELL })) v.set(key(e[0], e[1]), e);
  }
  const rim = [], mine = d.terrain?.rim && unroll(d.terrain.rim, WAS.shore), fresh = now.terrain.rim ? unroll(now.terrain.rim, SHORE[0]) : new Map();
  for (let z = SHORE[0] / CELL; z <= SHORE[1] / CELL; z++) { const q = (z * CELL > -400 ? mine?.get(z) : undefined) ?? fresh.get(z) ?? -1; if (rim.length && rim[rim.length - 1] === q) rim[rim.length - 2]++; else rim.push(1, q); }
  const peaks = [...now.peaks], old = ranges(base.peaks ?? []), has = new Set();
  for (let i = 0, p = d.peaks ?? []; i + 5 <= p.length; i += 5) {
    const s = p.slice(i, i + 5), id = s.map((q) => Math.round(q * 10)).join();
    if (old.has(id)) { has.add(id); continue; }
    const o = spot({ x: s[0], z: s[1] }); if (s[1] > -700) peaks.push(o.x, o.z, ...s.slice(2));
  }
  // ngọn núi quanh làng mà người chơi đã bỏ thì vẫn bỏ
  const keep = []; for (let i = 0; i + 5 <= peaks.length; i += 5) { const s = peaks.slice(i, i + 5), id = s.map((q) => Math.round(q * 10)).join(); if (!inCore(s[0], s[1]) || !old.has(id) || has.has(id)) keep.push(...s); }
  const mesa = []; for (let i = 0, m = d.mesa ?? []; i + 4 <= m.length; i += 4) { const [p, q] = carry(m[i] * CELL, m[i + 1] * CELL); mesa.push(m[i] + p / CELL, m[i + 1] + q / CELL, m[i + 2], m[i + 3]); }
  const mineToo = (o) => !(o.p === BRIDGE && WAS.bridges.some(([x, z]) => Math.hypot(o.x - x, o.z - z) < 6));
  let out = {
    ...now, ...d, big: 1, shore: false, towns: now.towns, peaks: keep, mesa, spawns: (d.spawns ?? []).map(spot).filter(ok),
    objects: [...(d.objects ?? []).filter(mineToo).map(spot).filter(ok), ...now.objects.filter((o) => o.p === BRIDGE && !inCore(o.x, o.z))],
    terrain: { ...now.terrain, ...d.terrain, rim, a: [...v.values()].flat() },
  };
  // thành phố người chơi đã kéo đi: dời thêm đúng quãng đó so với chỗ mới
  for (const t of d.towns ?? []) if (NAMES[t.id] && WAS.towns[t.id] && !(Math.abs(t.x - WAS.towns[t.id][0]) < 1 && Math.abs(t.z - WAS.towns[t.id][1]) < 1)) {
    const h = at(t.id), x = Math.min(LAND.x1 - 260, Math.max(LAND.x0 + 40, h.x + t.x - WAS.towns[t.id][0])), z = Math.min(LAND.z1 - 10, Math.max(LAND.z0 + 260, h.z + t.z - WAS.towns[t.id][1]));
    if (!home({ id: t.id, x, z })) out = moveTown(out, t.id, x, z);
  }
  return out;
}
