// Đất phía bắc Peacehaven: mũi đất và vịnh ở bờ đông, đường xuyên rừng Blackmist đi Sylvalen, đường đi kinh đô Aurelia; và bờ biển phía nam làng.
// Số liệu bờ vịnh, đường, lùm rừng viết theo toạ độ của bản đồ cũ, hồi còn đi từ bắc xuống nam; back() đổi z qua lại giữa hai bản đồ.
// Đường và nhà nằm trong public/map/ch1.json nên sửa được bằng F2; file này lo bờ vịnh và cây.
import { QUAY as PORT, beach as westBeach } from '../city/coast.js';

export const SOUTH = 170;
/** z của bản đồ cũ <-> z bây giờ, cho phần đất phía bắc làng. */
export const back = (z) => -10 - z;

/** Tên vùng ở phần đất phía bắc và bờ biển nam, null nếu còn quanh làng. */
export const southName = (x, z) => {
  const o = back(z);
  if (z > 84) return 'Bờ Biển Nam';
  // miền ngoài: các thành phố cách nhau hàng cây số
  if (x > 200 || z < -410) return x < -200 ? 'Biển Đông' : z < -1640 || (x > 480 && x < 1160 && z < -1000) ? 'Chân Núi Photonic' : x > 1240 && x < 1860 && z > -1330 ? 'Dãy Iron-Soul' : x >= 1300 ? 'Đồng Cỏ Phía Tây' : x > 640 && z > -950 ? 'Đồng Bằng Aurelia' : x < 420 ? (z < -800 ? 'Rừng Blackmist' : 'Đồng Cỏ Peacehaven') : z > -1000 ? 'Đồng Cỏ Dawnlight' : 'Thảo Nguyên Photonic';
  return o < SOUTH - 60 ? (x > 120 ? 'Đường Đi Aurelia' : null) : x < -196 && !(x > -290 && o > 100 && o < 255) ? 'Biển Đông' : x < -96 && o < 255 ? 'Mũi Đất Phía Đông' : x > 136 ? 'Đồng Cỏ Dawnlight' : o < 262 ? 'Đồng Cỏ Peacehaven' : 'Rừng Blackmist';
};

/** Bờ vịnh (mép cỏ), đi vòng quanh mặt nước; phía tây thông ra biển. */
const BAY = [[-260, 226], [-205, 227], [-180, 229], [-155, 229.5], [-128, 229], [-106, 222], [-86, 211], [-62, 207], [-42, 214], [-30, 230], [-31, 250], [-44, 268], [-66, 284], [-94, 300], [-122, 322], [-150, 348], [-176, 366], [-205, 374], [-260, 376]];
export const ROADS = {
  harbour: [[-108, 138], [-105, 156], [-111, 174], [-124, 190], [-138, 202], [-150, 212], [-166, 217], [-184, 219]],
  shore: [[-124, 190], [-104, 197], [-80, 194], [-54, 192], [-28, 199], [-6, 214], [12, 233], [26, 252]],
  sylvalen: [[26, 252], [10, 274], [-6, 296], [-28, 318], [-54, 340], [-78, 362], [-92, 382], [-96, 400]],
  aurelia: [[26, 252], [40, 280], [62, 304], [94, 316], [126, 314], [158, 318], [186, 314], [200, 312]],
  dawnlight: [[172, 168], [177, 188], [170, 212], [176, 238], [188, 264], [184, 290], [172, 304], [158, 318]],
};
/** Lùm rừng: tâm, bán kính, số cây. Từ z 265 trở xuống là rừng Blackmist. */
const GROVES = [[25, 206, 13, 32], [-68, 178, 13, 26], [-168, 184, 11, 18], [120, 232, 15, 34], [92, 196, 11, 20], [70, 262, 13, 30], [150, 270, 13, 28], [-4, 268, 15, 44], [-32, 290, 18, 60], [14, 304, 18, 64], [-64, 316, 18, 60], [44, 332, 22, 84], [-14, 340, 22, 88], [-100, 346, 18, 58], [10, 376, 24, 100], [-52, 382, 20, 72], [72, 366, 24, 96], [120, 350, 20, 66], [120, 386, 18, 54], [-128, 378, 20, 60], [166, 356, 16, 40], [186, 384, 14, 30]];

/** Mép cỏ của bờ biển nam, từ chỗ giáp bờ có sẵn đi về phía x lớn. Chỉ dùng cho z > OPEN. */
/** Tâm mặc định của cảng Aethelport (towns.js), bờ tây uốn theo nó. */
export const HARBOR = { x: 2586, z: -184 };
const COASTLINE = [[-138, 47], [-125, 55], [-114, 65], [-105, 78], [-94, 90], [-76, 99], [-50, 103], [-20, 100], [14, 105], [55, 102], [105, 107], [160, 102], [205, 105], [260, 104], [315, 100], [370, 103], [430, 106], [490, 115], [550, 119], [610, 120], [670, 117], [730, 111], [790, 106], [850, 103], [910, 105],
  // hai vịnh nông ăn vào bờ nam
  [980, 104], [1040, 98], [1097, 75], [1153, 63], [1220, 84], [1290, 108], [1380, 114], [1466, 118], [1560, 117], [1650, 102], [1779, 51], [1891, 6], [2005, -5], [2115, 1], [2271, 42], [2405, 88], [2480, 102], [2561, 104], [2640, 95], [2690, 80], [2734, 58], [2758, 30],
  // bờ tây, đi lên phía bắc; ngang cảng Aethelport thì mép bến đá thay (quay), dời cảng đi thì bờ cát hiện lại
  ...Array.from({ length: 64 }, (_, i) => [HARBOR.x + westBeach(174 - i * 6), HARBOR.z + 174 - i * 6]), [2764, -412], [2746, -434], [2712, -458],
  // vịnh lớn phía bắc cảng, rồi bờ biển tây chạy lên tới Dãy Photonic
  [2660, -486], [2618, -524], [2596, -575], [2600, -640], [2622, -706], [2652, -772], [2674, -828], [2702, -864], [2750, -880], [2810, -884], [2904, -876], [2984, -857], [3086, -833], [3160, -827], [3223, -831], [3315, -845], [3419, -876], [3477, -905], [3549, -967], [3603, -1060], [3630, -1174], [3641, -1320], [3643, -1478], [3628, -1560], [3593, -1666], [3538, -1749], [3461, -1845], [3359, -1933], [3290, -1990], [3260, -2070], [3250, -2500]], END = 132;
/** Bờ nam đo tới z này; từ đây ra khơi là biển mở, hết mảng lưới đang dở (DEEP) thì là mặt biển phẳng của frontier.js. */
export const REACH = END, DEEP = 136;
/** Từ x này trở ra tây bờ nam lõm sâu, phải đo từ z = BIGHT; phía đông của nó bờ có sẵn chỉ tính từ z = OPEN. */
const OPEN = 78, BIGHT = -40, WESTERN = 940;
/** Trước bến đá của cảng Aethelport (tâm mặc định, xem towns.js) nước sâu ngay chân bến, không có bãi. */
const quay = (x, z) => (x > HARBOR.x + 160 && Math.abs(z - HARBOR.z) <= PORT.z ? (x > HARBOR.x - PORT.x - 0.8 ? 40 : -40) : null);

/** Từ x này trở ra tây là biển tây, eachWest lo (xem west ở dưới). Chẵn theo mảng lưới 8 m. */
export const SEACORNER = 2576;
const smooth = (BAY) => {
  const out = [], n = BAY.length;
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => BAY[Math.min(n - 1, Math.max(0, i + k))]);
    for (let s = 0; s < 6; s++) { const t = s / 6, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([f(0), f(1)]); }
  }
  out.push(BAY[n - 1]);
  return out;
};
/** Đường bờ khép kín ngoài khơi; open: bao nhiêu cạnh cuối là chỗ khép, không phải bờ. */
const HARBOUR = { curve: smooth(BAY), open: 1 }, SEASIDE = { curve: [...smooth(COASTLINE), [6200, -2500], [6200, 400], [-460, 400], [-460, 47]], open: 5 };
/** Chia đường bờ thành từng khúc kèm khung bao, để điểm ở xa khúc nào thì bỏ qua cả khúc. */
const cutUp = ({ curve, open }) => {
  const n = curve.length, out = [];
  for (let i = 0; i < n; i += 12) {
    const l = [], b = [1e9, 1e9, -1e9, -1e9];
    for (let k = i; k < Math.min(n, i + 12); k++) { const p = curve[k], q = curve[(k + 1) % n]; l.push([p[0], p[1], q[0], q[1], k + open < n]); for (const [x, z] of [p, q]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } }
    out.push({ l, b });
  }
  return out;
};
/** Khoảng cách từ mép cỏ của bờ: dương là phía nước, âm là trên bờ. */
function depth(shore, x, z) {
  const parts = shore.parts ??= cutUp(shore);
  let best = 1e9, side = false;
  for (let n = -1; n < parts.length; n++) {
    if (n === shore.last) continue;
    const m = n < 0 ? shore.last ?? 0 : n, { l, b } = parts[m];      // xét khúc gần nhất của lần trước đầu tiên
    if (n >= 0 && m === 0 && shore.last === undefined) continue;
    const gx = Math.max(0, b[0] - x, x - b[2]), gz = Math.max(0, b[1] - z, z - b[3]), near = gx * gx + gz * gz < best;
    if (!near && (z < b[1] || z > b[3] || x > b[2])) continue;
    for (const [ax, az, bx, bz, real] of l) {
      if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) side = !side;
      if (!near || !real) continue;
      const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz;
      if (d < best) { best = d; shore.next = m; }
    }
  }
  shore.last = shore.next ?? 0;
  return (side ? 1 : -1) * Math.sqrt(best);
}
/** Bờ vịnh, theo toạ độ của bản đồ cũ. */
export const bayDepth = (x, z) => depth(HARBOUR, x, z);
/** Bờ biển nam, theo toạ độ bây giờ; phía bắc mốc OPEN thì bờ do bản đồ JSON lo. */
export const seaside = (x, z, docked = true) => (z < OPEN && x < WESTERN ? -1e3 : (docked ? quay(x, z) : null) ?? depth(SEASIDE, x, z));
/** Các đỉnh lưới của vịnh và bãi cát quanh nó: gọi f(ix, iz, q) với mọi đỉnh có q > lo. */
export function eachBay(cell, x0, lo, f) {
  const l = SEEN.bay ??= keep((g) => {
    blocks(cell, [x0, 200, -60, 380], bayDepth, x0, lo, (ix, iz, q) => g(ix, back(iz * cell) / cell, q));
    blocks(cell, [x0, OPEN, SEACORNER, END], seaside, x0, lo, g); blocks(cell, [WESTERN, BIGHT, SEACORNER, OPEN], seaside, WESTERN, lo, g);
  });
  for (let i = 0; i < l.length; i += 3) f(l[i], l[i + 1], l[i + 2]);
}
/**
 * Biển tây: ở mỗi hàng mảng lưới 8 m, từ mảng west(cz) trở ra tây, đỉnh nào không ghi là biển khơi. Hàng nào bờ ở đâu thì vạch ấy theo tới đó,
 * nên đất liền ở phía đông vạch không phải ghi ra.
 */
const LINE = new Map();
for (let i = 0, l = SEASIDE.curve; i + 6 < l.length; i++) {
  const [ax, az] = l[i], [bx, bz] = l[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
  for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; for (const c of [Math.floor((z - 6) / 8), Math.floor((z + 6) / 8)]) LINE.set(c, Math.min(LINE.get(c) ?? 1e9, x)); }
}
export const west = (cz) => Math.max(SEACORNER / 8, Math.floor(((LINE.get(cz) ?? 0) - 8) / 8));
/** Mọi đỉnh của biển tây trong khung (x0, z0) tới (x1, z1) chưa ra tới khơi, kể cả đất liền. docked: cảng Aethelport đang đứng ở đó. */
export function eachWest(cell, [x0, z0, x1, z1], docked, f) {
  const per = 8 / cell, l = SEEN[`tây ${docked}`] ??= keep((g) => blocks(cell, [x0, z0, x1, z1], (x, z) => seaside(x, z, docked), x0, -1e4, (ix, iz, q) => { if (q < 12) g(ix, iz, q); }, (ix, iz) => ix >= west(Math.floor(iz / per)) * per));
  for (let i = 0; i < l.length; i += 3) f(l[i], l[i + 1], l[i + 2]);
}
// đo một lần rồi nhớ: bờ gốc dựng lại mỗi lần nạp bản đồ
const SEEN = {}, keep = (each) => { const o = []; each((...e) => o.push(...e)); return o; };
/** take(ix, iz): khối có góc ở đỉnh ấy có cần đo không. */
function blocks(cell, [ax, az, bx1, bz1], bayDepth, x0, lo, f, take) {
  const B = 8;         // đo thô từng khối trước: khối ở sâu trong đất hay giữa vịnh thì khỏi đo từng đỉnh
  for (let bz = Math.floor(az / cell / B); bz * B * cell < bz1; bz++) for (let bx = Math.floor(ax / cell / B); bx * B * cell < bx1; bx++) {
    if (take && !take(bx * B, bz * B)) continue;
    const r = B * cell, mid = bayDepth((bx + 0.5) * r, (bz + 0.5) * r);
    if (mid < lo - r) continue;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const ix = bx * B + i, iz = bz * B + j;
      if (ix * cell < x0) continue;
      const q = mid > 12 + r ? 12 : mid < -12 - r ? mid : bayDepth(ix * cell, iz * cell);
      if (q > lo) f(ix, iz, q);
    }
  }
}

/** Cây và bụi cỏ. free(x, z, m): cách đường, sông m mét; put(mẫu, x, z, cỡ, có thân). */
export function plantSouth({ r, away, put, pines, clump, x0, x1, z1 }) {
  const lines = Object.values(ROADS), port = (x, z) => x > -194 && x < -118 && z > 194;      // chừa chỗ cho Bến Cảng
  const free = (x, z, m) => x > x0 + 3 && x < x1 - 2 && z > SOUTH + 1 && z < z1 - 2 && !port(x, z) && lines.every((l) => away(x, z, l, m)) && bayDepth(x, z) < -3;
  const seen = new Map(), near = (x, z, d) => { const X = Math.floor(x / 3), Z = Math.floor(z / 3); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const [a, b] of seen.get(`${X + i},${Z + j}`) ?? []) if (Math.hypot(a - x, b - z) < d) return true; return false; };
  const tree = (x, z) => { const k = `${Math.floor(x / 3)},${Math.floor(z / 3)}`; seen.set(k, [...(seen.get(k) ?? []), [x, z]]); put(pines[Math.floor(r() * pines.length)], x, z, 0.9 + r() * 0.4, true); };
  for (const [cx, cz, R, n] of GROVES) for (let q = 0, m = 0; q < n * 9 && m < n * 1.7; q++) {
    const a = r() * Math.PI * 2, e = R * Math.sqrt(r()), x = cx + Math.cos(a) * e * 1.25, z = cz + Math.sin(a) * e;
    if (free(x, z, 3.4) && !near(x, z, 2.5)) { tree(x, z); m++; }
  }
  for (let q = 0; q < 1300; q++) {
    const x = x0 + r() * (x1 - x0), z = SOUTH + r() * (z1 - SOUTH), big = q % 11 === 0;
    if (!free(x, z, big ? 4 : 2.2) || (big && near(x, z, 2.5))) continue;
    if (big) tree(x, z); else put(clump, x, z, 0.9 + r() * 0.35, false);
  }
}

/** Bờ biển của phần đất xa nhất (z cũ > 400) lượn vào đất liền bao nhiêu mét so với bờ thẳng. */
export const inlet = (z) => bend(back(z)) + bulge(back(z));
/** Bờ đông phía bắc xa: những vịnh nông dài cả trăm mét. */
const bulge = (z) => { const t = Math.min(1, Math.max(0, (z - 520) / 240)); return t * t * (3 - 2 * t) * Math.max(0, 12 + 13 * Math.sin(z * 0.0061) + 8 * Math.sin(z * 0.0137 + 2)); };
const bend = (z) => { const t = Math.min(1, Math.max(0, (z - 398) / 60)); return t * t * (3 - 2 * t) * (15 + 9 * Math.sin(z * 0.023 + 2.2) + 5 * Math.sin(z * 0.057) + 1.5 * Math.sin(z * 0.16)); };
/** Cây ở phần đất xa nhất (z cũ 400 tới 940): từng cánh rừng thưa cách nhau những khoảng đồng trống để còn chỗ dựng thành. */
export function plantFar({ r, put, pines, clump, x0, x1, z0, z1 }) {
  const seen = new Map(), near = (x, z, d) => { const X = Math.floor(x / 3), Z = Math.floor(z / 3); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const [a, b] of seen.get(`${X + i},${Z + j}`) ?? []) if (Math.hypot(a - x, b - z) < d) return true; return false; };
  const tree = (x, z) => { if (x < x0 + 9 + bend(z) || x > x1 - 2 || z < z0 + 2 || z > z1 - 2 || near(x, z, 2.5)) return; const k = `${Math.floor(x / 3)},${Math.floor(z / 3)}`; seen.set(k, [...(seen.get(k) ?? []), [x, z]]); put(pines[Math.floor(r() * pines.length)], x, z, 0.9 + r() * 0.4, true); };
  for (let gz = z0 + 34; gz < z1; gz += 62) for (let gx = x0 + 40; gx < x1; gx += 74) {
    const cx = gx + (r() - 0.5) * 46, cz = gz + (r() - 0.5) * 38, R = 10 + r() * 12, n = R * R * 0.16;
    if (r() < 0.22) continue;
    for (let q = 0; q < n; q++) { const a = r() * Math.PI * 2, e = R * Math.sqrt(r()); tree(cx + Math.cos(a) * e * 1.3, cz + Math.sin(a) * e); }
  }
  for (let q = 0; q < 1700; q++) { const x = x0 + 9 + r() * (x1 - x0 - 11), z = z0 + 2 + r() * (z1 - z0 - 4); if (q % 12 === 0) tree(x, z); else if (x > x0 + 7 + bend(z)) put(clump, x, z, 0.9 + r() * 0.35, false); }
}
