// Ba dãy núi người chơi khoanh trên bản đồ: Photonic dọc mép bắc có một mũi đâm xuống phía Dawnlight, Iron-Soul giữa kinh đô Aurelia và vùng cảng, dãy đồi đá che phía nam kinh đô.
// Mỗi dãy là một vùng khoanh (chân núi) và một sống núi; các nhánh tự toả ra lấp kín vùng ấy, giữa hai nhánh là khe thấp.
// Chỉ sinh các nét cọ núi [x, z, bán kính, độ cao, đất gốc]; nét nào rồi cũng nằm trong JSON bản đồ nên sửa, xoá được bằng F2.
import { COAST, LAND } from './frontier.js';
import { inlet, seaside } from './south.js';
import { curve, off } from './turn.js';

const N = LAND.z0;
const RANGES = [
  { name: 'photonic', top: 39,
    foot: [[3700, N - 300], [3569, -1916], [3473, -1845], [3365, -1790], [3212, -1761], [3072, -1754], [2907, -1733], [2790, -1718], [2475, -1718], [2347, -1749], [2161, -1785], [1846, -1828], [1682, -1828], [1577, -1814], [1460, -1749], [1367, -1678], [1274, -1614], [1205, -1525], [1137, -1407], [1069, -1267], [1013, -1151], [934, -1059], [842, -1018], [728, -1013], [635, -1041], [565, -1094], [516, -1198], [455, -1337], [382, -1466], [286, -1572], [155, -1650], [14, -1690], [-105, -1761], [-161, -1869], [-230, N - 300]],
    spines: [[[3420, -1925], [3200, -1870], [2920, -1880], [2650, -1845], [2360, -1885], [2050, -1900], [1760, -1910], [1480, -1880], [1200, -1850], [900, -1870], [600, -1830], [330, -1790], [100, -1830], [-150, -1890]],
      [[900, -1870], [860, -1700], [800, -1540], [840, -1380], [770, -1230], [790, -1100]], [[1200, -1850], [1120, -1660], [1050, -1480], [980, -1300], [920, -1170]], [[600, -1830], [560, -1660], [600, -1500], [560, -1350], [610, -1230]]] },
  { name: 'ironsoul', top: 39,
    foot: [[1473, -1332], [1565, -1279], [1646, -1174], [1703, -1059], [1749, -921], [1794, -762], [1827, -626], [1849, -446], [1859, -268], [1858, -92], [1813, -4], [1745, 62], [1645, 95], [1488, 90], [1387, 55], [1342, -26], [1341, -158], [1363, -268], [1378, -402], [1362, -491], [1316, -603], [1281, -739], [1245, -898], [1228, -1036], [1243, -1163], [1288, -1244], [1357, -1314]],
    spines: [[[1420, -1270], [1400, -1090], [1490, -900], [1500, -700], [1600, -500], [1590, -300], [1640, -130], [1560, 20]]] },
  { name: 'nam', top: 25,
    foot: [[1072, -81], [971, -81], [859, -81], [768, -158], [687, -235], [607, -286], [517, -297], [503, -224], [482, -147], [523, -70], [580, -15], [682, 29], [839, 44], [985, 51], [1062, -15]],
    spines: [[[1040, -30], [940, -10], [830, -22], [730, -70], [640, -130], [570, -220]]] },
];
/** Khoảng cách từ (x, z) tới viền vùng khoanh, dương là ở trong. */
function depth(foot, x, z) {
  let d = 1e9, side = false;
  for (let i = 0, j = foot.length - 1; i < foot.length; j = i++) {
    const a = foot[j], b = foot[i];
    if (a[1] > z !== b[1] > z && x < a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) side = !side;
    d = Math.min(d, off(x, z, a, b));
  }
  return side ? d : -d;
}
/** Chỗ này nằm sâu trong dãy Photonic bao nhiêu mét. */
export const inPhotonic = (x, z) => depth(RANGES[0].foot, x, z);

/** river: các điểm giữa dòng sông [x, z] còn lộ ra ngoài núi; núi chừa lòng thung cho nó. */
export function ranges(river = []) {
  let s = 1912; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, out = [];
  const put = (x, z, r, h) => z > N - 36 && out.push(+x.toFixed(1), +z.toFixed(1), +r.toFixed(1), +Math.min(39, h).toFixed(1), 0);
  for (const { foot, spines, top } of RANGES) {
    /** Còn cách chỗ hết núi (viền, bờ biển, sông) bao xa. */
    const room = (x, z) => {
      let d = depth(foot, x, z);
      if (d <= 0) return d;
      if (z > -200 || x > 2400) d = Math.min(d, -seaside(x, z) - 14);
      if (x < 200) d = Math.min(d, x - COAST - inlet(z) - 14);
      if (x < 1000 && z < -900) for (const p of river) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z) - 18);
      return d;
    };
    const taken = new Map(), cellOf = (x, z) => `${Math.floor(x / 30)},${Math.floor(z / 30)}`;
    const mark = (x, z, id) => { const k = cellOf(x, z); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z, id]); };
    const close = (x, z, r, id) => { const X = Math.floor(x / 30), Z = Math.floor(z / 30); for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) for (const [a, b, n] of taken.get(`${X + i},${Z + j}`) ?? []) if (n !== id && Math.hypot(a - x, b - z) < r) return true; return false; };
    const lines = [], stroke = (x, z, h, e) => put(x, z, Math.min(20 + h * 0.6, 12 + e), h);
    // sống chính: cao thấp nối nhau, thấp dần khi tới gần viền
    const L = spines.map(curve);
    for (const l of L) {
      const id = lines.length, line = [];
      let run = 0, was = l[0];
      for (const [x, z] of l) {
        run += Math.hypot(x - was[0], z - was[1]); was = [x, z];
        const e = room(x, z);
        if (e < 8) continue;
        const h = top * Math.min(1, 0.3 + e / 80) * (0.8 + 0.16 * Math.sin(run * 0.021 + id) + 0.1 * Math.sin(run * 0.058 + 2 * id));
        mark(x, z, id); line.push([x, z, h]);
      }
      lines.push(line);
    }
    // nhánh: từ mỗi sống toả ra hai bên, thấp dần; gặp nhánh khác hay hết chỗ thì dừng. Nhánh lại đẻ nhánh con
    for (let n = 0, gen = 0, end = lines.length; n < lines.length; n++) {
      if (n === end) { gen++; end = lines.length; }
      if (gen > 2) break;
      const l = lines[n], gap = [14, 14, 13][gen];
      let next = 4 + Math.floor(rnd() * 6), side = rnd() < 0.5 ? 1 : -1;
      for (let i = 1; i < l.length - 1; i++) {
        if (i < next) continue;
        next = i + Math.round(gap * (0.55 + rnd() * 0.6)); side = -side;
        const [x0, z0, h0] = l[i], a0 = Math.atan2(l[i + 1][1] - l[i - 1][1], l[i + 1][0] - l[i - 1][0]) + side * (0.95 + rnd() * 0.5), id = lines.length, far = (gen ? 130 : 330) * (0.6 + rnd() * 0.6), line = [];
        let x = x0, z = z0, a = a0, turn = (rnd() - 0.5) * 0.05;
        for (let o = 0; o < far; o += 4) {
          if (o % 40 === 0) turn = (rnd() - 0.5) * 0.09;
          a += turn; x += Math.cos(a) * 4; z += Math.sin(a) * 4;
          const e = room(x, z);
          if (e < 7 || (o > 36 && close(x, z, 34, n))) break;
          line.push([x, z, Math.min(h0 * (0.88 - 0.5 * (o / far)) * (0.9 + 0.12 * Math.sin(o * 0.09 + id)), 5 + e * 0.42)]);
        }
        if (line.length < 9) continue;
        line.forEach((p) => mark(p[0], p[1], id)); lines.push(line);
      }
    }
    for (const l of lines) l.forEach(([x, z, h], i) => { if (i % 3 === 0) stroke(x + (rnd() - 0.5) * 4, z + (rnd() - 0.5) * 4, h * (0.92 + rnd() * 0.16), room(x, z)); });
    // nền đá: khe giữa các nhánh cũng là đá chứ không phải cỏ
    const xs = foot.map((p) => p[0]), zs = foot.map((p) => p[1]);
    for (let z = Math.min(...zs); z < Math.max(...zs); z += 30) for (let x = Math.min(...xs); x < Math.max(...xs); x += 30) {
      const u = x + (rnd() - 0.5) * 16, w = z + (rnd() - 0.5) * 16, e = room(u, w);
      if (e > 10) put(u, w, Math.min(46, 14 + e), Math.min(top * 0.23, 3 + e * 0.1) * (0.75 + rnd() * 0.5));
    }
  }
  return out;
}
