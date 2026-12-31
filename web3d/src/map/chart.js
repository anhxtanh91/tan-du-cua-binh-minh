// Bản đồ trong game (phím M và bản đồ tròn) chụp thẳng từ thế giới thật, nhìn từ trên xuống giữa trưa: đúng với mọi thứ người chơi đã sửa bằng F2.
import { mirror } from '../engine/mirror.js';
import { STABLES } from '../horse/data.js';
import * as THREE from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { applyLight, lightAt } from '../daylight.js';
import { shared } from '../materials.js';
import { PEEP, level } from '../engine/bend.js';
import { layAll } from './carpet.js';
import { TREE } from './prefabs.js';
import { DEEP } from './south.js';
import { LAND } from './frontier.js';
import { key } from './gridkey.js';
import { CELL } from './terrain.js';
import { NAMES } from './towns.js';
import { XOM } from './hamlets.js';
import { box } from './worldMap.js';
import { HAMLETS, LAIRS, LAKES } from './realm.js';

const K = 0.8, NEAR = 2, X0 = LAND.x0, Z0 = LAND.z0 - 6, TILT = Math.PI / 3;       // số điểm một mét của cả tấm và của mảnh quanh người chơi; nghiêng 60 độ để thấy mặt nhà và cây, kéo giãn cho mặt đất đúng tỉ lệ
/** Tấm bản đồ: w x h điểm, img là canvas, labels: [tên, x, y, cỡ, mức] theo điểm; mức 0 lúc nào cũng hiện, 1 khi phóng to, 2 khi phóng tới tận nơi. */
export const CHART = { w: (LAND.x1 - X0) * K, h: (LAND.z1 + 6 - Z0) * K, k: K / NEAR, img: null, version: 0, labels: [] };
/** Tấm bản đồ khớp chiều với khung hình chơi (soi gương khi mirror.k < 0). */
export const chartAt = (x, z) => ({ x: (mirror.k < 0 ? LAND.x1 - x : x - X0) * K, y: (z - Z0) * K });
/** [tên, x, z, cỡ, mức]. */
const PLACES = [['Dãy Photonic', 860, -1560, 1.1], ['Dãy Photonic', 2500, -1850, 1.1], ['Dãy Iron-Soul', 1540, -600, 1.1], ['Rừng Dawnlight', -84, 2, 1, true], ['Peacehaven', 18.5, -40, 1.15], ['Rừng Blackmist', 90, -1200, 1], ['Sông Photonic', 340, -1000, 0.9], ['Biển Tây', -330, -1300, 1.2], ['Biển Nam', 100, 118, 1, true], ['Biển Đông', 3240, -400, 1.2],
  ...XOM.map((h) => [h.name, h.at[0], h.at[1] - 16, 0.8, true]), ...HAMLETS.map((h) => [h.name, h.at[0], h.at[1] - 16, 0.8, true]), ...LAIRS.map((l) => [l.name, l.x, l.z - l.R, 0.8, true]), ...LAKES.map((l) => [l.name, l.x, l.z, 0.8, true]), ...STABLES.map((t) => [t.name, t.x, t.z, 0.8, true])];

/** Chỗ nhỏ trong làng và trong rừng, toạ độ như ngoài thế giới (Peacehaven giữ toạ độ gốc). */
const NOOKS = [['Vườn Tên', 133, -757], ['Chốt Gác Cũ', 155, -905], ['Chòi Đan Giỏ', 182, -626], ['Nhà Thờ', -14.6, -21], ['Nhà Trưởng làng Maren', 4.4, -12], ['Lò rèn Garan', -9.9, 6], ['Nhà Garan', -19.2, 12], ['Tiệm vũ khí Lưỡi Ưng', 7.2, -30], ['Tiệm áo giáp Chỉ Bạc', 20.5, -34], ['Bảng thông báo', 0.9, 1], ['Nghĩa trang', 22, 45],
  ['Rừng Thiêng', -146, -14], ['Giếng Cổ', -84, 39], ['Vách Đá phía Bắc', -88, -46], ['Lối mòn trong rừng', -39, -44], ['Lều của Eiran', 284, 11], ['Lò Thuốc Súng', -12, -118], ['Bãi Đóng Hòm', -182, -10], ['Mũi Lửa Giả', -52, -274], ['Trại đốn củi', 260, -962]];
/** Tên mọi nơi. Khu phố chỉ biết khi thành phố dựng xong, xưởng tàu và đỉnh mỏm khi cảnh dựng xong, nên gọi lại mỗi khi có thêm. */
function nameAll(ch) {
  const small = [...NOOKS, ...(ch.harbour?.places().filter((q) => q.id === 'cảng/xưởng') ?? []).map((q) => [q.name, q.x, q.z]), ...(ch.summits?.list ?? []).map((s) => [s.q.name, s.x, s.z]), ...ch.towns.list.flatMap(wards)];
  CHART.labels = [...PLACES, ...ch.map.towns.map((t) => [NAMES[t.id], t.x, t.z, 1.15]), ...small.map(([t, x, z]) => [t, x, z, 0.66, 2])].map(([t, x, z, s, tier]) => { const p = chartAt(x, z); return [t, p.x, p.y, s, Number(tier ?? 0)]; });
  CHART.named = `${ch.towns.list.length}${!!ch.harbour}${!!ch.summits}`;
}
/** Các khu phố của một thành phố: [tên, x, z], đặt ở ô nằm gần giữa khu nhất. */
function wards(t) {
  if (t.wards) return t.wards;
  const at = new Map(), { x: X, z: Z } = t.group.position;
  for (let x = X - t.A; x <= X + t.A; x += 4) for (let z = Z - t.B; z <= Z + t.B; z += 4) { const n = t.region({ x, z }); if (n) { if (!at.has(n)) at.set(n, []); at.get(n).push([x, z]); } }
  return t.wards = [...at].filter(([n]) => !Object.values(NAMES).includes(n)).map(([n, l]) => { const m = [0, 1].map((i) => l.reduce((s, p) => s + p[i], 0) / l.length), d = (p) => Math.hypot(p[0] - m[0], p[1] - m[1]); return [n, ...l.reduce((a, b) => (d(b) < d(a) ? b : a))]; });
}

/** Mảnh chụp gần quanh người chơi cho bản đồ tròn: tâm (x, z), nửa cạnh w x h mét. */
const near = { img: null, x: 0, z: 0, w: 0, h: 0 };
/** Điểm (x, z) trên mảnh chụp gần, chừa r điểm quanh nó: {img, x, y}, hoặc null nếu mảnh không có tới đó. */
export function nearAt(x, z, r) {
  if (!near.img) return null;
  const u = (mirror.k < 0 ? near.x + near.w - x : x - (near.x - near.w)) * NEAR, v = (z - near.z + near.h) * NEAR;
  return u < r || v < r || u > near.img.width - r || v > near.img.height - r ? null : { img: near.img, x: u, y: v, n: near.n };
}
/** Chụp lại mảnh gần khi người chơi đi gần tới mép nó. */
export function closeUp(ch, p) {
  const made = ch.towns.list.length + !ch.map.terrain.haze.size;      // thêm một thành phố dựng xong, đất ở xa tô xong: chụp lại
  if (near.img && near.made === made && Math.abs(p.x - near.x) < near.w * 0.5 && Math.abs(p.z - near.z) < near.h * 0.5) return;
  if (!ch.map.terrain.mesa.ready(p.x, p.z, Math.hypot(ch.g.renderer.domElement.width, ch.g.renderer.domElement.height) / NEAR / 2 + 20, 4, 'gần')) return;
  shoot(ch, NEAR, (tile, W, H) => {
    Object.assign(near, { made, n: (near.n ?? 0) + 1, x: p.x, z: p.z, w: W / NEAR / 2, h: H / NEAR / 2 });
    near.img ??= document.createElement('canvas'); near.img.width = W; near.img.height = H;
    const cx = near.img.getContext('2d');
    if (mirror.k < 0) cx.setTransform(-1, 0, 0, 1, W, 0); else cx.setTransform(1, 0, 0, 1, 0, 0);
    tile(p.x, p.z, cx, 0, 0);
    cx.setTransform(1, 0, 0, 1, 0, 0); old(cx, W, H);
  }, undefined, undefined, true);
}
/** Mảnh chụp nét cho chỗ đang phóng to trong bản đồ (phím M): tâm (x, z), nửa cạnh w x h mét, n tăng mỗi lần chụp lại. */
export const DETAIL = { img: null, roads: null, x: 0, z: 0, w: 0, h: 0, n: 0 };
const SHARP = 6, REST = 220;      // nét nhất chừng này điểm một mét; ngừng kéo, lăn chuột chừng này mili giây mới chụp
let want = null;
/** Bản đồ đang phóng vào khung rộng w mét, tâm là điểm (u, v) của tấm bản đồ. */
export function lookAt(u, v, w) { want = { x: mirror.k < 0 ? LAND.x1 - u / K : X0 + u / K, z: v / K + Z0, w, t: performance.now() }; }
export const lookAway = () => { want = null; };
/** Gọi mỗi khung hình: chụp nét chỗ đang xem khi đã đứng yên. */
export function detailStep(ch) {
  const q = want, { map } = ch, F = map.flora.group;
  if (q && CHART.named !== `${ch.towns.list.length}${!!ch.harbour}${!!ch.summits}`) { nameAll(ch); CHART.version++; }
  if (!q || job?.hold || map.terrain.haze.size || performance.now() - q.t < REST) return;
  const R = ch.g.renderer.getDrawingBufferSize(new THREE.Vector2()), k = Math.min(SHARP, R.x / q.w), w = R.x / k / 2, h = R.y / k / 2, far = Math.hypot(w, h) + 40;
  if (k < K * 1.2) { want = null; return; }      // tấm chung đã đủ nét
  if (ch.towns.missing(q.x, q.z, w, h) || !map.terrain.mesa.ready(q.x, q.z, far, 6, 'chỗ xem')) return;
  want = null;
  F.visible = false;
  shoot(ch, k, (tile, W, H) => {
    map.around(q.x, q.z, far);
    DETAIL.img ??= document.createElement('canvas'); DETAIL.img.width = W; DETAIL.img.height = H;
    const cx = DETAIL.img.getContext('2d');
    if (mirror.k < 0) cx.setTransform(-1, 0, 0, 1, W, 0); else cx.setTransform(1, 0, 0, 1, 0, 0);
    tile(q.x, q.z, cx, 0, 0);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    // dưới mép nam của bản đồ (DEEP trong south.js) lộ nền cỏ: tô tiếp biển cho liền
    const rim = H / 2 + (DEEP - 2 - q.z) * k;
    if (rim < H) { cx.fillStyle = 'rgb(68,170,189)'; cx.fillRect(0, rim, W, H - rim); }
    old(cx, W, H);
  }, undefined, undefined, k >= CLOSE);
  map.near = null; F.visible = true;
  Object.assign(DETAIL, { x: q.x, z: q.z, w, h, n: DETAIL.n + 1 });
  drawRoads(map.terrain);
}
const DIRT = 1, STONE = 2;      // hai chất đất làm đường (SOILS trong terrain.js)
/** Nét đường đi trong mảnh nét, tô đúng màu lối mòn có sẵn trong làng, thêm viền để nhìn ra lối ngay cả khi lẫn giữa cây. Đọc từ đất đã tô nên có cả đường người chơi tự vẽ. */
function drawRoads(T) {
  const D = DETAIL, W = 640, H = Math.round((W * D.h) / D.w), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), px = g.createImageData(W, H), m = (D.w * 2) / W;
  for (let j = 0, i = 3; j < H; j++) for (let u = 0; u < W; u++, i += 4) {
    const wx = mirror.k < 0 ? D.x + D.w - (u + 0.5) * m : D.x - D.w + (u + 0.5) * m;
    const p = T.v.get(key(Math.round(wx / CELL), Math.round((D.z - D.h + (j + 0.5) * m) / CELL)))?.p;
    if (p) px.data[i] = 255 * Math.min(1, (p[DIRT] ?? 0) + (p[STONE] ?? 0));
  }
  g.putImageData(px, 0, 0);
  const tint = (col) => { const o = Object.assign(document.createElement('canvas'), { width: W, height: H }), q = o.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, H); return o; };
  const out = D.roads = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 2 }), o = out.getContext('2d'), dark = tint('#5a3413'), light = tint('#d6b17b');
  o.globalAlpha = 0.5; for (let a = 0; a < 8; a++) o.drawImage(dark, 2.2 * Math.cos(a * 0.7854), 2.2 * Math.sin(a * 0.7854), W * 2, H * 2);
  o.globalAlpha = 1; o.drawImage(light, 0, 0, W * 2, H * 2);
}
const OLD = 'rgba(120,84,40,0.13)', old = (cx, w, h) => { cx.fillStyle = OLD; cx.fillRect(0, 0, w, h); };
const TILE = [360, 280], EVERY = 5;       // mỗi lần chụp một ô nhỏ (điểm), cứ chừng này khung hình một ô, để game không khựng
let job = null;
/**
 * Chụp lại cả bản đồ, từng ô một trong lúc chơi (chartStep). Trong lúc chờ thì phím M hiện tấm cũ hoặc giấy trắng, chụp tới đâu hiện tới đó.
 * saved: khoá của bản đồ đang mở (worldMap.js); tấm đã chụp lần trước cho đúng bản đồ này thì lấy ra dùng luôn. Không đưa khoá: bản đồ vừa sửa bằng F2, phải chụp mới.
 */
export function drawChart(ch, saved = null) {
  const cv = CHART.img ?? document.createElement('canvas'), W = Math.round(CHART.w), H = Math.round(CHART.h), cx = cv.getContext('2d');
  if (saved || cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cx.fillStyle = '#c9b184'; cx.fillRect(0, 0, W, H); }
  near.img = DETAIL.img = null;
  CHART.img = cv; CHART.version++;
  nameAll(ch);
  const todo = [], p = ch.host._player.position, at = chartAt(p.x, p.z);
  for (let y = 0; y < H; y += TILE[1]) for (let x = 0; x < W; x += TILE[0]) todo.push([x, y]);
  todo.sort((a, b) => far(b, at) - far(a, at));      // lấy từ cuối: gần Kael trước
  const mine = job = { ch, todo, wait: 0, key: saved && `m2 ${mirror.k} ${import.meta.url} ${saved}` };
  if (saved) {
    mine.hold = true;
    oldChart(mine.key).then((img) => { if (job === mine && img) { cx.drawImage(img, 0, 0); CHART.version++; job = null; } }).catch(() => {}).finally(() => { mine.hold = false; });
  }
}
const far = ([x, y], p) => Math.hypot(x + TILE[0] / 2 - p.x, y + TILE[1] / 2 - p.y);
async function oldChart(key) { const o = await box('readonly', (q) => q.get('chart')); return o?.key === key ? createImageBitmap(o.img) : null; }
/** Gọi mỗi khung hình: chụp thêm một ô nếu còn. Đợi đất ở xa tô xong đã. */
export function chartStep(ch) {
  const j = job, { map } = ch, F = map.flora.group;
  if (!j || j.ch !== ch || j.hold || map.terrain.haze.size || j.wait-- > 0) return;
  j.wait = EVERY;
  // lần đầu: nhờ card đồ hoạ biên dịch shader ngoài trời ở luồng nền rồi mới chụp, khỏi khựng game
  if (!j.warm) { j.warm = j.hold = true; shoot(ch, K, (tile, W, H, warm) => warm()).catch(() => {}).finally(() => { j.hold = false; }); return; }
  const cv = CHART.img, cx = cv.getContext('2d'), R = ch.g.renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.min(TILE[0], R.x), h = Math.min(TILE[1], R.y);
  // chỗ có thành phố chưa dựng xong thì để sau
  const n = j.todo.findLastIndex(([x, y]) => !ch.towns.missing(X0 + (x + TILE[0] / 2) / K, Z0 + (y + TILE[1] / 2) / K, TILE[0] / 2 / K, TILE[1] / 2 / K));
  if (n < 0) return;
  const [x0, y0] = j.todo[n];
  if (!map.terrain.mesa.ready(X0 + (x0 + TILE[0] / 2) / K, Z0 + (y0 + TILE[1] / 2) / K, Math.hypot(...TILE) / 2 / K + 40, 5, 'cả tấm')) return;      // đồi ở xa: dựng dần rồi mới chụp
  j.todo.splice(n, 1);
  F.visible = false;        // hoa cỏ quanh Kael không vào bản đồ
  shoot(ch, K, (tile) => {
    // cửa sổ nhỏ hơn một ô thì chụp làm mấy mảnh
    for (let y = y0; y < Math.min(cv.height, y0 + TILE[1]); y += h) for (let x = x0; x < Math.min(cv.width, x0 + TILE[0]); x += w) {
      const X = X0 + (x + w / 2) / K, Z = Z0 + (y + h / 2) / K;
      map.around(X, Z, Math.hypot(w, h) / 2 / K + 40);
      if (mirror.k < 0) {
        cx.setTransform(-1, 0, 0, 1, cv.width, 0);
        tile(X, Z, cx, x, y);
        cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = OLD; cx.fillRect(cv.width - x - w, y, w, h);
      } else {
        cx.setTransform(1, 0, 0, 1, 0, 0);
        tile(X, Z, cx, x, y);
        cx.fillStyle = OLD; cx.fillRect(x, y, w, h);
      }
    }
  }, w, h);
  map.near = null; F.visible = true;
  if (j.todo.length) { if (j.todo.length % 6 === 0) CHART.version++; return; }
  job = null; CHART.version++;
  if (j.key) cv.toBlob((img) => { if (img) box('readwrite', (o) => o.put({ key: j.key, img }, 'chart')).catch(() => {}); }, 'image/webp', 0.92);
}
const CLOSE = 2.5;      // từ chừng này điểm một mét thì vẽ cây thật
const PLANT = new RegExp(`${TREE.source}|bush|grass_clump|fern|flower`);      // ảnh cây cỏ dựng đứng, nhìn từ trên xuống thì xấu
let output = null;      // giữ lại dùng cho mọi lần chụp, tạo mới thì phải biên dịch lại shader
/** W x H: cỡ mỗi ô chụp (điểm), mặc định cả khung hình. near: chụp gần (bản đồ tròn, chỗ phóng to), giữ cây thật. Dựng cảnh giữa trưa để chụp thẳng xuống, rồi trả mọi thứ về. Vẽ qua cùng loại đệm với khung hình chơi nên không phải biên dịch lại shader. */
function shoot(ch, K, work, W, H, near = false) {
  output ??= Object.assign(new OutputPass(), { renderToScreen: true });
  const R = ch.g.renderer, size = R.getDrawingBufferSize(new THREE.Vector2()), dpr = R.getPixelRatio(), view = R.getViewport(new THREE.Vector4());
  W ??= size.x; H ??= size.y;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera();
  const { sun, amb, hemi, fog, sky, scene, world, host } = ch, was = { sky: sky.visible, zones: Object.values(world.zones).map((g) => [g, g.visible]), roots: host.OUTDOOR_ZONES.map((z) => [host._zone_roots[z], host._zone_roots[z].visible]), ed: ch.editor.gizmos?.visible };
  applyLight(lightAt(720, 0), { sun, amb, hemi, fog, sky: ch.skyMat, post: ch.g.post, glow: ch.glow, fogK: 0 });
  amb.intensity *= 1.3; fog.density = 0; sky.visible = false;
  for (const l of ch.pool) l.intensity = 0;
  sun.target.position.set(0, 0, -5000); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, -50); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  for (const [z, g] of Object.entries(world.zones)) g.visible = z === '' || host.OUTDOOR_ZONES.includes(z);
  for (const [g] of was.roots) g.visible = true;
  if (ch.editor.gizmos) ch.editor.gizmos.visible = false;
  shared.uPlayerScr.value.set(-1e5, -1e5); PEEP.uPeepAt.value[1] = 1e6; shared.uPlayerPos.value.set(0, 0, 1e5);
  const w = W / K / 2, h = (H / K / 2) * Math.sin(TILT), n = 1, f = 2000;
  cam.projectionMatrix.set(1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), -(f + n) / (f - n), 0, 0, 0, 1);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  // cây cỏ có sẵn quanh làng nhìn thẳng xuống chỉ còn đốm đen: thay bằng tán rừng phẳng như mọi nơi khác
  const trees = [];
  if (!near) for (const g of Object.values(world.zones)) g.traverse((o) => { if (o.visible && PLANT.test(o.userData.node?.tex ?? '')) trees.push(o); });
  if (!near) ch.map.group.traverse((o) => { if (o.visible && o.isInstancedMesh && PLANT.test(o.material.map?.image?.src ?? '')) trees.push(o); });
  for (const o of trees) o.visible = false;
  shared.uChart.value = 1; if (!near) ch.map.wild.flat(true);
  const wet = shared.uWet.value; shared.uWet.value = 0;         // đang mưa cũng chụp đất khô, không thì ô chụp lúc mưa sẫm hơn ô bên cạnh
  const time = shared.uTime.value; shared.uTime.value = 0;      // sóng nước đứng yên để các ô khớp nhau
  const res = work((X, Z, cx, x, y) => {
    ch.towns.showIn(X, Z, W / K / 2, H / K / 2);
    cam.position.set(X, 800 * Math.sin(TILT), Z + 800 * Math.cos(TILT)); cam.lookAt(X, 0, Z); cam.updateMatrixWorld();
    layAll(X, Z, Math.max(W, H) / K / 2 + 20, K >= NEAR, !near);
    R.setRenderTarget(rt); R.clear(); level(() => R.render(scene, cam), 'phẳng');
    R.setRenderTarget(null); R.setViewport(0, 0, W / dpr, H / dpr);
    level(() => output.render(R, null, rt));      // tấm phủ màn hình nằm ở gốc toạ độ, không tính theo cao độ chỗ Kael đứng
    R.setViewport(view);
    cx.drawImage(R.domElement, 0, size.y - H, W, H, x, y, W, H);
  }, W, H, () => { R.setRenderTarget(rt); return R.compileAsync(scene, cam); });
  shared.uTime.value = time; shared.uWet.value = wet; shared.uChart.value = 0; ch.map.wild.flat(false);
  for (const o of trees) o.visible = true;
  R.setRenderTarget(null);
  rt.dispose();
  sky.visible = was.sky;
  for (const [g, v] of [...was.zones, ...was.roots]) g.visible = v;
  if (ch.editor.gizmos) ch.editor.gizmos.visible = was.ed;
  return res;
}
