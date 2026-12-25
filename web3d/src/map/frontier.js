// Đất mở rộng quanh bản đồ nướng sẵn. Người chơi đi từ nam lên bắc: Peacehaven ở cực nam, sát biển; đi lên phía tây bắc là Dawnlight, thẳng lên bắc là Sylvalen, cuối cùng là Dãy Photonic.
// Khung hình bị soi gương trái phải (engine/mirror.js), nên x nhỏ là phía đông: biển trong mã nằm ở x nhỏ, người chơi thấy ở bên phải.
// Cây sinh theo toạ độ của bản đồ cũ (đi từ bắc xuống nam) rồi mới đổi chỗ (turn.js), để mã của chúng trong bản đồ đã lưu không đổi.
// Núi, sông và đường ở đây nằm trong public/map/ch1.json nên sửa được bằng F2; file này chỉ lo nền đất, cây và biển.
import * as THREE from 'three';
import { buildOffing } from './offing.js';
import { buildCoast, buildFar } from './sea.js';
import { SOUTH, plantFar, plantSouth, seaside } from './south.js';
import { onTrail, turned } from './turn.js';

/** Khung bản đồ đi được và sửa được bằng F2. Phía tây bờ COAST là biển khơi (offing.js), tô được đảo, bến, vịnh. */
export const LAND = { x0: -416, x1: 1620, z0: -950, z1: 130 };
/** Góc biển tây nam, nơi cảng Aethelport đứng: từ x0 sang tây, từ z0 xuống nam, đỉnh nào không ghi là biển khơi. Chẵn theo mảng lưới 8 m. */
export const WEST = { x0: 1464, z0: -456 };
const PLAIN = 940;                           // mép tây của đất trước khi có cảng Aethelport: cây tới đó sinh trước để mã không đổi
export const COAST = -189.5;                 // bờ biển phía tây có sẵn: cột đỉnh ngoài cùng của đất liền
const WAS = { x0: COAST, x1: 200, z0: -170, z1: 400, far: 940 };          // khung của bản đồ cũ, cây sinh theo khung này
const OLD = { x0: -189.8, x1: 65.2, z0: -88, z1: 78 };       // nền đất nướng sẵn (PeacehavenValley/ground_body)
/** Biển và bãi cát được vẽ từ z nào tới z nào: quá khung đi được một quãng, chẵn theo mảng lưới 8 m. */
export const SHORE = [-1008, 224];
const STRIPS = [[OLD.x1, LAND.z0, LAND.x1, LAND.z1], [COAST, LAND.z0, OLD.x1, OLD.z0], [COAST, OLD.z1, OLD.x1, LAND.z1], [LAND.x0, LAND.z0, COAST, LAND.z1]];

/** Lùm rừng: tâm, bán kính, số cây (theo mảng rừng trên bản đồ lục địa). */
const GROVES = [[92, -58, 17, 46], [88, 12, 12, 26], [150, 40, 20, 60], [84, 74, 15, 38], [168, -8, 14, 32], [-110, 112, 26, 90], [-52, 98, 16, 44], [-160, 100, 18, 50], [20, 128, 20, 58], [70, 140, 17, 44], [-20, 152, 14, 32], [-92, 152, 18, 46], [165, 128, 18, 48], [-168, 146, 14, 30]];
/** Lối đi phải chừa trống: đường và sông trong ch1.json. */
export const ROAD = [[43, 16], [50, 19], [60, 22], [78, 26], [94, 34], [103, 36], [112, 36], [121, 36], [130, 46], [140, 66], [148, 90], [154, 114], [162, 138], [172, 168]];
export const HARBOUR = [[9, 44.5], [13, 58], [8, 76], [8, 88], [8, 98], [8, 108], [2, 119], [-24, 126], [-62, 124], [-108, 138], [-142, 134], [-187, 130]];
export const RIVER = [[126, -108], [120, -92], [126, -76], [118, -60], [122, -42], [112, -24], [116, -4], [110, 14], [112, 26], [112, 46], [103, 60], [106, 76], [98, 92], [84, 106], [60, 112], [38, 104], [20, 98], [-2, 98], [-13, 90], [-14.3, 81], [-13.8, 75]];

function away(x, z, line, d) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], bx = line[i + 1][0] - ax, bz = line[i + 1][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    if (Math.hypot(ax + bx * t - x, az + bz * t - z) < d) return false;
  }
  return true;
}
const rnd = (() => { let s = 20261224; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; });

/** Thêm nút cây cỏ và va chạm nền vào dữ liệu nướng, trước khi dựng thế giới. */
export function extendData(d) {
  if (d.frontier) return;
  d.frontier = true;
  const r = rnd(), add = (n) => d.nodes.push({ zone: '', ...n }), I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  STRIPS.forEach(([x0, z0, x1, z1], i) => add({ t: 'col', body: 'StaticBody3D', layer: 1, name: 'col', path: `Frontier${i}/ground_body/col`, box: [x1 - x0, 2, z1 - z0], xf: [...I, (x0 + x1) / 2, -1, (z0 + z1) / 2] }));
  const pick = (re) => { const m = new Map(); for (const n of d.nodes) if (n.t === 'sprite' && n.path.startsWith('PeacehavenValley/@') && re.test(n.tex) && !m.has(n.tex)) m.set(n.tex, n); return [...m.values()]; };
  const pines = pick(/octo\/pine_\d\.png/), clumps = pick(/octo\/grass_clump\.png/);
  let id = 0;
  const free = (x, z, m) => x > WAS.x0 + 3 && x < WAS.x1 - 2 && z > WAS.z0 + 2 && z < SOUTH - 2 && !(x < OLD.x1 + 2 && z > OLD.z0 && z < OLD.z1 + 2) && away(x, z, ROAD, m) && away(x, z, HARBOUR, m) && away(x, z, RIVER, m + 2.5);
  /** (u, w): chỗ đứng theo toạ độ bản đồ cũ; here: đã là toạ độ bây giờ. */
  const put = (src, u, w, k, trunk, here) => {
    const [x, z] = here ? [u, w] : turned(u, w);
    if (seaside(x, z) > -3 || onTrail(x, z, trunk ? 3.4 : 2.2)) { id++; return; }
    const path = `Frontier/${trunk ? 'pine' : 'grass'}_${id++}`;
    add({ ...src, zone: '', name: path.slice(9), path, xf: [k, 0, 0, 0, k, 0, 0, 0, k, x, 0, z] });
    if (trunk) add({ t: 'col', body: 'StaticBody3D', layer: 1, name: 'col', path: `${path}/col`, cyl: [0.32, 3], xf: [...I, x, 1.5, z] });
  };
  for (const [cx, cz, R, n] of GROVES) {
    const at = [];
    for (let q = 0; q < n * 6 && at.length < n; q++) {
      const a = r() * Math.PI * 2, e = R * Math.sqrt(r()), x = cx + Math.cos(a) * e * 1.25, z = cz + Math.sin(a) * e;
      if (!free(x, z, 3.4) || at.some(([u, w]) => Math.hypot(u - x, w - z) < 2.5)) continue;
      at.push([x, z]);
      put(pines[Math.floor(r() * pines.length)], x, z, 0.9 + r() * 0.4, true);
    }
  }
  // cây lẻ và bụi cỏ rải trên đồng
  for (let q = 0; q < 1500; q++) {
    const x = WAS.x0 + r() * (WAS.x1 - WAS.x0), z = WAS.z0 + 78 + r() * (SOUTH - WAS.z0 - 78), tree = q % 9 === 0;
    if (free(x, z, tree ? 4 : 2.2)) put(tree ? pines[Math.floor(r() * pines.length)] : clumps[0], x, z, 0.9 + r() * 0.35, tree);
  }
  // phần đất nới thêm: sinh sau cùng để mã của các cây trên (nằm trong bản đồ đã lưu) không đổi
  plantSouth({ r, away, put, pines, clump: clumps[0], x0: WAS.x0, x1: WAS.x1, z1: WAS.z1 });
  plantFar({ r, put, pines, clump: clumps[0], x0: COAST, x1: WAS.x1, z0: WAS.z1, z1: WAS.far });
  // chỗ dãy núi cũ để lại và dải đất sát biển nam
  for (const [cx, cz, R, n] of [[-88, 86, 8, 9], [-34, 89, 11, 16], [40, 88, 11, 15], [84, 92, 10, 14], [150, 82, 16, 34], [176, 20, 18, 44], [152, -20, 14, 26], [182, -58, 14, 30], [84, -112, 13, 26]]) for (let q = 0; q < n; q++) { const a = r() * Math.PI * 2, e = R * Math.sqrt(r()); put(pines[Math.floor(r() * pines.length)], cx + Math.cos(a) * e * 1.3, cz + Math.sin(a) * e, 0.9 + r() * 0.4, true, true); }
  // đất nới sang phía tây (x > 200): đồng cỏ quanh Dawnlight và Aurelia
  for (let gz = LAND.z0 + 190; gz < LAND.z1 - 40; gz += 58) for (let gx = WAS.x1 + 22; gx < PLAIN; gx += 66) {
    const cx = gx + (r() - 0.5) * 40, cz = gz + (r() - 0.5) * 34, R = 9 + r() * 11, n = R * R * 0.16;
    if (r() < 0.24) continue;
    for (let q = 0; q < n; q++) { const a = r() * Math.PI * 2, e = R * Math.sqrt(r()), x = cx + Math.cos(a) * e * 1.3; if (x > WAS.x1 && x < PLAIN - 2) put(pines[Math.floor(r() * pines.length)], x, cz + Math.sin(a) * e, 0.9 + r() * 0.4, true, true); }
  }
  for (let q = 0; q < 1900; q++) put(clumps[0], WAS.x1 + r() * (PLAIN - WAS.x1 - 2), LAND.z0 + 150 + r() * (LAND.z1 - LAND.z0 - 190), 0.9 + r() * 0.35, false, true);
  // miền tây (x > 940): đồng cỏ giữa Aurelia và cảng Aethelport, lên tới chân núi
  for (let gz = LAND.z0 + 190; gz < LAND.z1 - 40; gz += 58) for (let gx = PLAIN + 20; gx < LAND.x1; gx += 66) {
    const cx = gx + (r() - 0.5) * 40, cz = gz + (r() - 0.5) * 34, R = 9 + r() * 11, n = R * R * 0.16;
    if (r() < 0.24) continue;
    for (let q = 0; q < n; q++) { const a = r() * Math.PI * 2, e = R * Math.sqrt(r()), x = cx + Math.cos(a) * e * 1.3, z = cz + Math.sin(a) * e, k = 0.9 + r() * 0.4, p = pines[Math.floor(r() * pines.length)]; if (x > PLAIN && x < LAND.x1 - 2) put(p, x, z, k, true, true); }
  }
  for (let q = 0; q < 1700; q++) put(clumps[0], PLAIN + r() * (LAND.x1 - PLAIN - 2), LAND.z0 + 150 + r() * (LAND.z1 - LAND.z0 - 190), 0.9 + r() * 0.35, false, true);
}

/** Mặt cỏ nối liền với nền cũ (cùng vật liệu, vân theo toạ độ thế giới) và mặt biển phía tây. */
export function buildFrontier(world, cell) {
  const zone = world.zoneGroup(''), n = world.d.nodes.find((q) => q.path === 'PeacehavenValley/ground'), mat = world.buildMesh(n).material;
  const quad = (x0, z0, x1, z1, y, m) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3));
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    zone.add(o);
  };
  const out = 60;      // mặt cỏ vẽ quá mép đi được, để nhìn ra không thấy khoảng trống
  quad(OLD.x1, LAND.z0, LAND.x1 + out, LAND.z1, 0, mat); quad(COAST, LAND.z0, OLD.x1, OLD.z0, 0, mat); quad(COAST, OLD.z1, OLD.x1, LAND.z1, 0, mat);
  buildFar(zone, COAST, LAND.z1, LAND.x1 + out, SHORE[1]);
  const [z0, z1] = SHORE, rim = buildCoast(zone, LAND.x0, cell, z0, z1), offing = buildOffing(zone, LAND.x0, COAST, z0, z1), west = buildOffing(zone, WEST.x0, LAND.x1 + 60, WEST.z0, z1);
  return (terrain) => { rim(terrain); offing(terrain); west(terrain); };
}
