// Bảy vùng của lộ trình cốt truyện. Ranh giới đi theo giữa sông, sống núi và vài đoạn hở được rào lại (gates.js), tính bằng toạ độ của bản đồ lớn (x tăng về phía đông, z tăng về phía nam).
// Vì ranh giới là đường kín nên cầu mới người chơi bắc bằng F2 cũng không thành lối đi tắt.

import { midstream } from './courses.js';

export const ZONES = [null, 'Peacehaven và Rừng Dawnlight', 'Bến Thuyền Gió', 'Làng Lúa Vàng và vùng quanh Trấn Dawnlight', 'Rừng Blackmist và Sylvalen', 'Miền Aurelia', 'Miền đông và Cảng Aethelport', 'Cửa Đất Quỷ'];

/** Sông Photonic, Sông Gương hồi bản đồ còn vẽ sông thẳng (bản nháp cũ của người chơi vẫn dùng), Luỹ Đen (trước là Sông Đen) và sống dãy Iron-Soul: [x, z] từ bắc xuống nam. */
export const FIRST_PHOTONIC = [[421, -1447], [403, -1423], [395, -1407], [393, -1383], [391, -1381], [391, -1339], [389, -1337], [389, -1325], [383, -1295], [383, -1281], [387, -1263], [397, -1241], [403, -1219], [403, -1191], [397, -1175], [397, -1167], [389, -1145], [389, -1133], [387, -1131], [387, -1121], [389, -1119], [387, -1073], [369, -1021], [365, -991], [357, -961], [351, -949], [341, -937], [315, -913], [301, -889], [297, -873], [297, -821], [287, -781], [285, -729], [279, -701], [265, -679], [235, -647], [225, -627], [211, -571], [201, -549], [197, -545], [187, -517], [187, -481], [185, -479], [183, -451], [153, -395], [145, -361], [129, -323], [129, -295], [133, -285], [133, -259], [125, -233], [125, -219], [123, -217], [125, -197], [127, -195], [127, -163], [117, -129], [117, -113], [127, -73], [119, -59]];
const FIRST_MIRROR = [[1295, -1609], [1301, -1553], [1303, -1551], [1303, -1497], [1295, -1461], [1275, -1401], [1275, -1395], [1271, -1389], [1271, -1383], [1241, -1305], [1183, -1191], [1171, -1155], [1163, -1121], [1153, -1095], [1139, -1037], [1083, -983], [1057, -975], [989, -943], [919, -919], [913, -915], [893, -911], [887, -907], [881, -907], [839, -893], [779, -881], [741, -867], [699, -839], [665, -805], [641, -765], [619, -697], [611, -643], [609, -641], [607, -615], [601, -589], [595, -533], [581, -475], [571, -451], [571, -443], [545, -415], [545, -401], [541, -395], [499, -337], [465, -297], [449, -267], [435, -221], [433, -195], [431, -193], [431, -161], [437, -131], [451, -83], [453, -57], [457, -45], [457, -25], [461, -9], [463, 21], [467, 35], [467, 49], [469, 51], [469, 65], [473, 83], [473, 107], [475, 109]];
export const BLACK = [[2639, -1699], [2637, -1669], [2619, -1581], [2615, -1543], [2609, -1515], [2609, -1501], [2607, -1499], [2607, -1477], [2603, -1457], [2603, -1387], [2605, -1385], [2607, -1363], [2619, -1325], [2673, -1205], [2683, -1171], [2685, -1161], [2685, -1097], [2677, -1057], [2673, -1049], [2663, -1007], [2661, -955], [2663, -953], [2665, -931], [2675, -891], [2685, -865], [2685, -859], [2689, -853], [2693, -853], [2709, -837], [2713, -837]];
const IRON = [[1430, -1190], [1488, -960], [1508, -640], [1588, -360], [1608, -200], [1786, 0], [1786, 100]];
/** Đèo hẹp giữa Sông Gương và đầu bắc dãy Iron-Soul: phía bắc đường này đã là miền tây. */
const PASS = -1190;
/** Rìa Rừng Blackmist, từ sông ra biển: [z, x] theo x tăng dần. */
const MIST = [[-166, -390], [-44, -392], [-4, -384], [68, -356], [130, -340]];
/** Làng và rừng Chương 1: rào bắc, sông vòng quanh làng, chân các vách rừng. */
const HOME = [[119, -62], [46, -62], [20, -61], [-14, -60], [-20, -69], [-45, -69], [-105, -67], [-112, -60], [-112, -44], [-150, -42], [-170, -34], [-178, -20], [-177, 0], [-168, 13], [-134, 14], [-134, 34], [-132, 60], [-100, 66], [-22, 64], [-6, 56], [14.5, 62], [24, 58], [34, 55], [62, 55], [74, 54], [79, 49], [84, 43], [90, 37], [95, 31], [101, 25], [104, 19], [108, 12], [113.5, 2], [115, -6], [115, -28], [120, -36], [122, -44], [119, -54]];

/**
 * Các đường ranh, sửa được trong F2 (tab Vùng). name: tên hiện trong F2; line: các điểm [x, z]; by: đường chạy từ đầu này sang đầu kia của đất theo chiều nào ('z' sông, núi, uốn lượn được; 'x' rìa sương, x phải luôn tăng; bỏ trống là đường khép kín).
 * a, b: hai vùng ở hai bên.
 */
export const BORDERS = {
  home: { name: 'Quanh làng Peacehaven', line: HOME }, photonic: { name: 'Sông Photonic', line: midstream('Sông Photonic'), by: 'z' }, mist: { name: 'Rìa sương Blackmist', line: MIST, by: 'x' }, mirror: { name: 'Sông Gương', line: midstream('Sông Gương'), by: 'z' },
  pass: { name: 'Đèo đá lở', line: [[1184, PASS], [1264, PASS], [1430, PASS]], by: 'x' }, iron: { name: 'Dãy Iron-Soul', line: IRON, by: 'z' }, black: { name: 'Luỹ Đen', line: BLACK, by: 'z' },
};
for (const b of Object.values(BORDERS)) b.first = b.line;
const NOW = { photonic: BORDERS.photonic.line, mirror: BORDERS.mirror.line };
/** Các vùng người xây bản đồ cho đi lại tự do, không chặn nữa. */
export const freed = new Set();
/** d: khoá JSON `zones` của bản đồ: {lines: {tên: [[x, z]…]}, free: [vùng…]}. song: bản đồ đã vẽ lại sông (rivers.js) chưa. */
export function loadZones(d, song) {
  BORDERS.photonic.first = song ? NOW.photonic : FIRST_PHOTONIC; BORDERS.mirror.first = song ? NOW.mirror : FIRST_MIRROR;
  for (const [k, b] of Object.entries(BORDERS)) b.line = d?.lines?.[k] ?? b.first;
  freed.clear(); for (const n of d?.free ?? []) freed.add(n);
}
export function saveZones() {
  const lines = Object.fromEntries(Object.entries(BORDERS).filter(([, b]) => b.line !== b.first).map(([k, b]) => [k, b.line]));
  return freed.size || Object.keys(lines).length ? { zones: { ...(Object.keys(lines).length ? { lines } : {}), ...(freed.size ? { free: [...freed].sort() } : {}) } } : {};
}

/** Nội suy theo một đường: tại toạ độ thứ i bằng v thì toạ độ kia là bao nhiêu (ngoài hai đầu thì giữ nguyên). */
function along({ line }, v, i = 0) {
  const j = 1 - i;
  if (v <= line[0][i]) return line[0][j];
  for (let k = 1; k < line.length; k++) if (v <= line[k][i]) { const a = line[k - 1], b = line[k]; return a[j] + ((b[j] - a[j]) * (v - a[i])) / (b[i] - a[i] || 1); }
  return line[line.length - 1][j];
}
/** (x, z) có nằm phía x lớn (tây) của một đường chạy từ bắc xuống nam không; đường uốn lượn thì đếm số lần nó cắt ngang. */
function west({ line }, x, z) {
  const a = line[0], b = line[line.length - 1];
  if (z <= a[1]) return x > a[0];
  if (z >= b[1]) return x > b[0];
  let odd = false;
  for (let k = 1; k < line.length; k++) { const p = line[k - 1], q = line[k]; if (p[1] > z !== q[1] > z && x > p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1])) odd = !odd; }
  return odd;
}
let hull = null;
function inside({ line: poly }, x, z) {
  if (hull?.poly !== poly) hull = { poly, x0: Math.min(...poly.map((p) => p[0])), x1: Math.max(...poly.map((p) => p[0])), z0: Math.min(...poly.map((p) => p[1])), z1: Math.max(...poly.map((p) => p[1])) };
  if (x < hull.x0 || x > hull.x1 || z < hull.z0 || z > hull.z1) return false;
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd; }
  return odd;
}

/** Vùng 1..7 của điểm (x, z). */
export function zoneAt(x, z) {
  const B = BORDERS;
  if (inside(B.home, x, z)) return 1;
  if (z < -780 && west(B.black, x, z)) return 7;
  if (west(B.mirror, x, z)) return z < along(B.pass, x) || west(B.iron, x, z) ? 6 : 5;
  if (z > -50 ? x > 0 || z > 30 : west(B.photonic, x, z)) return 3;
  return z < along(B.mist, x) ? 4 : 2;
}
