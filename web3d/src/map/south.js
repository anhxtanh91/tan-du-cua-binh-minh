// Đất phía bắc Peacehaven: mũi đất và vịnh ở bờ đông, đường xuyên rừng Blackmist đi Sylvalen, đường đi kinh đô Aurelia; và bờ biển phía nam làng.
// Số liệu bờ vịnh, đường, lùm rừng viết theo toạ độ của bản đồ cũ, hồi còn đi từ bắc xuống nam; back() đổi z qua lại giữa hai bản đồ.
// Đường và nhà nằm trong public/map/ch1.json nên sửa được bằng F2; file này lo bờ vịnh và cây.
export const SOUTH = 170;
/** z của bản đồ cũ <-> z bây giờ, cho phần đất phía bắc làng. */
export const back = (z) => -10 - z;

/** Tên vùng ở phần đất phía bắc và bờ biển nam, null nếu còn quanh làng. */
export const southName = (x, z) => { const o = back(z); return z > 84 ? 'Bờ Biển Nam' : o < SOUTH - 60 ? (x > 120 ? 'Đường Đi Aurelia' : null) : x < -196 && !(x > -290 && o > 100 && o < 255) ? 'Biển Đông' : o > 610 ? 'Chân Núi Photonic' : x < -96 && o < 255 ? 'Mũi Đất Phía Đông' : x > 136 ? 'Đồng Cỏ Dawnlight' : o < 262 ? 'Đồng Cỏ Peacehaven' : 'Rừng Blackmist'; };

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
const COASTLINE = [[-138, 47], [-125, 55], [-114, 65], [-105, 78], [-94, 90], [-76, 99], [-50, 103], [-20, 100], [14, 105], [55, 102], [105, 107], [160, 102], [205, 105], [260, 104], [315, 100], [370, 103], [430, 106], [490, 115], [550, 119], [610, 120], [670, 117], [730, 111], [790, 106], [850, 103], [910, 105], [1010, 103]], OPEN = 78, END = 130;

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
const HARBOUR = { curve: smooth(BAY), open: 1 }, SEASIDE = { curve: [...smooth(COASTLINE), [1010, 400], [-460, 400], [-460, 47]], open: 4 };
/** Khoảng cách từ mép cỏ của bờ: dương là phía nước, âm là trên bờ. */
function depth({ curve, open }, x, z) {
  let best = 1e9, side = false;
  for (let i = 0; i < curve.length; i++) {
    const [ax, az] = curve[i], [bx, bz] = curve[(i + 1) % curve.length];
    if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) side = !side;
    if (i + open >= curve.length) continue;
    const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = ax + ex * t - x, dz = az + ez * t - z;
    best = Math.min(best, dx * dx + dz * dz);
  }
  return (side ? 1 : -1) * Math.sqrt(best);
}
/** Bờ vịnh, theo toạ độ của bản đồ cũ. */
export const bayDepth = (x, z) => depth(HARBOUR, x, z);
/** Bờ biển nam, theo toạ độ bây giờ; phía bắc mốc OPEN thì bờ do bản đồ JSON lo. */
export const seaside = (x, z) => (z < OPEN ? -1e3 : depth(SEASIDE, x, z));
/** Các đỉnh lưới của vịnh và bãi cát quanh nó: gọi f(ix, iz, q) với mọi đỉnh có q > lo. */
export function eachBay(cell, x0, lo, f) {
  blocks(cell, [x0, 200, -60, 380], bayDepth, x0, lo, (ix, iz, q) => f(ix, back(iz * cell) / cell, q));
  blocks(cell, [x0, OPEN, 1002, END + 2], seaside, x0, lo, f);
}
function blocks(cell, [ax, az, bx1, bz1], bayDepth, x0, lo, f) {
  const B = 8;         // đo thô từng khối trước: khối ở sâu trong đất hay giữa vịnh thì khỏi đo từng đỉnh
  for (let bz = Math.floor(az / cell / B); bz * B * cell < bz1; bz++) for (let bx = Math.floor(ax / cell / B); bx * B * cell < bx1; bx++) {
    const r = B * cell, mid = bayDepth((bx + 0.5) * r, (bz + 0.5) * r);
    if (mid < lo - r) continue;
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const ix = bx * B + i, iz = bz * B + j;
      if (ix * cell < x0) continue;
      const q = mid > 12 + r ? 12 : bayDepth(ix * cell, iz * cell);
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
export const inlet = (z) => bend(back(z));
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
