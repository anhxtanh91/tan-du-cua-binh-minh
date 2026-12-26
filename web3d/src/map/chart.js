// Bản đồ trong game (phím M và bản đồ tròn) chụp thẳng từ thế giới thật, nhìn từ trên xuống giữa trưa: đúng với mọi thứ người chơi đã sửa bằng F2.
import { STABLES } from '../horse/data.js';
import * as THREE from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { applyLight, lightAt } from '../daylight.js';
import { shared } from '../materials.js';
import { LAND } from './frontier.js';
import { NAMES } from './towns.js';
import { XOM } from './hamlets.js';
import { HAMLETS, LAIRS, LAKES } from './realm.js';

const K = 0.8, NEAR = 2, X0 = LAND.x0, Z0 = LAND.z0 - 6, TILT = Math.PI / 3;       // số điểm một mét của cả tấm và của mảnh quanh người chơi; nghiêng 60 độ để thấy mặt nhà và cây, kéo giãn cho mặt đất đúng tỉ lệ
/** Tấm bản đồ: w x h điểm, img là canvas, labels: [tên, x, y, cỡ, chỉ khi phóng to] theo điểm. */
export const CHART = { w: (LAND.x1 - X0) * K, h: (LAND.z1 + 6 - Z0) * K, k: K / NEAR, img: null, version: 0, labels: [] };
/** Tấm bản đồ soi gương trái phải như khung hình chơi: x nhỏ nằm bên phải. */
export const chartAt = (x, z) => ({ x: (LAND.x1 - x) * K, y: (z - Z0) * K });
/** [tên, x, z, cỡ, chỉ hiện khi phóng to]. */
const PLACES = [['Dãy Photonic', 860, -1560, 1.1], ['Dãy Photonic', 2500, -1850, 1.1], ['Dãy Iron-Soul', 1540, -600, 1.1], ['Rừng Dawnlight', -84, 2, 1, true], ['Peacehaven', 18.5, -40, 1.15], ['Rừng Blackmist', 90, -1200, 1], ['Sông Photonic', 340, -1000, 0.9], ['Biển Đông', -330, -1300, 1.2], ['Biển Nam', 100, 118, 1, true], ['Biển Tây', 3240, -400, 1.2],
  ...XOM.map((h) => [h.name, h.at[0], h.at[1] - 16, 0.8, true]), ...HAMLETS.map((h) => [h.name, h.at[0], h.at[1] - 16, 0.8, true]), ...LAIRS.map((l) => [l.name, l.x, l.z - l.R, 0.8, true]), ...LAKES.map((l) => [l.name, l.x, l.z, 0.8, true]), ...STABLES.map((t) => [t.name, t.x, t.z, 0.8, true])];

/** Mảnh chụp gần quanh người chơi cho bản đồ tròn: tâm (x, z), nửa cạnh w x h mét. */
const near = { img: null, x: 0, z: 0, w: 0, h: 0 };
/** Điểm (x, z) trên mảnh chụp gần, chừa r điểm quanh nó: {img, x, y}, hoặc null nếu mảnh không có tới đó. */
export function nearAt(x, z, r) {
  if (!near.img) return null;
  const u = (near.x + near.w - x) * NEAR, v = (z - near.z + near.h) * NEAR;
  return u < r || v < r || u > near.img.width - r || v > near.img.height - r ? null : { img: near.img, x: u, y: v, n: near.n };
}
/** Chụp lại mảnh gần khi người chơi đi gần tới mép nó. */
export function closeUp(ch, p) {
  if (near.img && Math.abs(p.x - near.x) < near.w * 0.5 && Math.abs(p.z - near.z) < near.h * 0.5) return;
  shoot(ch, NEAR, (tile, W, H) => {
    Object.assign(near, { n: (near.n ?? 0) + 1, x: p.x, z: p.z, w: W / NEAR / 2, h: H / NEAR / 2 });
    near.img ??= document.createElement('canvas'); near.img.width = W; near.img.height = H;
    const cx = near.img.getContext('2d'); cx.setTransform(-1, 0, 0, 1, W, 0);
    tile(p.x, p.z, cx, 0, 0);
    cx.setTransform(1, 0, 0, 1, 0, 0); old(cx, W, H);
  });
}
const old = (cx, w, h) => { cx.fillStyle = 'rgba(120,84,40,0.13)'; cx.fillRect(0, 0, w, h); };
/** Chụp lại cả bản đồ. */
export function drawChart(ch) {
  const cv = CHART.img ?? document.createElement('canvas');
  cv.width = Math.round(CHART.w); cv.height = Math.round(CHART.h);
  const cx = cv.getContext('2d'), { map } = ch;
  map.gather(null, true); map.flora.group.visible = false;        // chụp cả bản đồ: vật ở xa cũng phải có mặt, hoa cỏ quanh Kael thì không
  shoot(ch, K, (tile, W, H) => {
    cx.setTransform(-1, 0, 0, 1, cv.width, 0);
    for (let y = 0; y < CHART.h; y += H) for (let x = 0; x < CHART.w; x += W) tile(X0 + (x + W / 2) / K, Z0 + (y + H / 2) / K, cx, x, y);
    cx.setTransform(1, 0, 0, 1, 0, 0);
  });
  map.near = null; map.flora.group.visible = true;
  old(cx, cv.width, cv.height);
  near.img = null;
  CHART.img = cv; CHART.version++;
  CHART.labels = [...PLACES, ...ch.map.towns.map((t) => [NAMES[t.id], t.x, t.z, 1.15])].map(([t, x, z, s, close]) => { const p = chartAt(x, z); return [t, p.x, p.y, s, close]; });
}
/** Dựng cảnh giữa trưa để chụp thẳng xuống, rồi trả mọi thứ về. Vẽ qua cùng loại đệm với khung hình chơi nên không phải biên dịch lại shader. */
function shoot(ch, K, work) {
  const R = ch.g.renderer, size = R.getDrawingBufferSize(new THREE.Vector2()), W = size.x, H = size.y;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), out = new OutputPass(), cam = new THREE.PerspectiveCamera();
  out.renderToScreen = true;
  const { sun, amb, hemi, fog, sky, scene, world, host } = ch, was = { sky: sky.visible, zones: Object.values(world.zones).map((g) => [g, g.visible]), roots: host.OUTDOOR_ZONES.map((z) => [host._zone_roots[z], host._zone_roots[z].visible]), ed: ch.editor.gizmos?.visible };
  applyLight(lightAt(720, 0), { sun, amb, hemi, fog, sky: ch.skyMat, post: ch.g.post, glow: ch.glow, fogK: 0 });
  amb.intensity *= 1.3; fog.density = 0; sky.visible = false;
  for (const l of ch.pool) l.intensity = 0;
  sun.target.position.set(0, 0, -5000); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, -50); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  for (const [z, g] of Object.entries(world.zones)) g.visible = z === '' || host.OUTDOOR_ZONES.includes(z);
  for (const [g] of was.roots) g.visible = true;
  if (ch.editor.gizmos) ch.editor.gizmos.visible = false;
  shared.uPlayerScr.value.set(-1e5, -1e5); shared.uPlayerPos.value.set(0, 0, 1e5);
  const w = W / K / 2, h = (H / K / 2) * Math.sin(TILT), n = 1, f = 2000;
  cam.projectionMatrix.set(1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), -(f + n) / (f - n), 0, 0, 0, 1);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  work((X, Z, cx, x, y) => {
    ch.towns.showIn(X, Z, W / K / 2, H / K / 2);
    cam.position.set(X, 800 * Math.sin(TILT), Z + 800 * Math.cos(TILT)); cam.lookAt(X, 0, Z); cam.updateMatrixWorld();
    R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
    out.render(R, null, rt);
    cx.drawImage(R.domElement, x, y);
  }, W, H);
  R.setRenderTarget(null);
  rt.dispose(); out.dispose();
  sky.visible = was.sky;
  for (const [g, v] of [...was.zones, ...was.roots]) g.visible = v;
  if (ch.editor.gizmos) ch.editor.gizmos.visible = was.ed;
}
