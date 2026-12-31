// Ba con suối của Sylvalen: hai con từ chân núi phía bắc, một con từ phía nam, gặp nhau giữa phố rồi chảy ra biển qua khe đá phía tây.
// Toạ độ riêng của thành phố (x ngược chiều với bản đồ lớn). Nước do rivers.js đào trên bản đồ; mặt đất của phố chừa trống dọc theo suối (plan.js), lối đi nào cắt qua thì bắc cầu ván.
const line = (s, a, b) => s.split(' ').map((p, i, l) => [...p.split(',').map(Number), a + (b - a) * (i / (l.length - 1))]);
/** Mỗi suối là một chuỗi [x, z, nửa bề rộng mặt nước], từ nguồn xuống. */
export const STREAMS = [
  line('-103,-103 -107,-97 -110,-91 -109,-86 -105,-81 -101,-74 -96,-70 -92,-64 -87,-58 -85,-52 -86,-45 -86,-39 -88,-32 -91,-26 -93,-20 -93,-13 -92,-6 -91,0 -91,7 -91,13 -90,19 -88,25 -83,29 -77,31 -71,30 -64,28 -57,27 -51,31 -46,36 -41,40 -34,42 -27,40 -20,37 -13,37 -7,39 0,38 6,35 12,33 18,35 24,37 31,39 37,42 43,46 48,51 55,54 61,53 67,50 74,49 80,48 86,47 92,44 98,40 102,35 107,30 113,28 120,27 126,26 132,23 138,19 145,17 151,18 158,22 164,26 167,28', 1.6, 2.9),
  line('89,-125 90,-119 92,-112 93,-106 95,-98 98,-92 100,-86 100,-80 97,-74 92,-70 85,-67 78,-64 73,-60 71,-54 72,-48 77,-43 82,-39 89,-37 94,-34 97,-28 100,-20 102,-15 104,-8 105,-1 107,6 110,13 111,20 108,25 104,31 100,37 99,40', 1.3, 2.1),
  line('-57,151 -64,147 -68,141 -71,134 -74,129 -79,123 -83,116 -84,109 -81,103 -76,98 -71,95 -64,91 -58,88 -51,88 -44,85 -39,80 -38,74 -39,68 -38,62 -36,55 -32,49 -30,44 -26,41', 1.3, 2),
];
/** Từ mặt nước ra tới hết bờ nghiêng (m). */
export const BANK = 1.2;
const SEG = STREAMS.flatMap((l) => l.slice(1).map((q, i) => [...l[i], ...q]));
/** Cách mép bờ suối bao nhiêu mét; âm là ở trong lòng suối. */
export function brook(x, z) {
  let m = 99;
  for (const [a, b, h, c, d, k] of SEG) {
    if (Math.abs(x - a) > 60 || Math.abs(z - b) > 60) continue;
    const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    m = Math.min(m, Math.hypot(a + u * t - x, b + v * t - z) - h - (k - h) * t - BANK);
  }
  return m;
}
