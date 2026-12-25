// Bản đồ trong game (phím M và bản đồ tròn) chụp thẳng từ thế giới thật, nhìn từ trên xuống giữa trưa: đúng với mọi thứ người chơi đã sửa bằng F2.
import * as THREE from 'three';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { applyLight, lightAt } from '../daylight.js';
import { shared } from '../materials.js';
import { LAND } from './frontier.js';
import { NAMES } from './towns.js';

const K = 2, X0 = LAND.x0, Z0 = LAND.z0 - 6, TILT = Math.PI / 3;       // 2 điểm một mét; nghiêng 60 độ để thấy mặt nhà và cây, kéo giãn cho mặt đất đúng tỉ lệ
/** Tấm bản đồ: w x h điểm, img là canvas, labels: [tên, x, y, cỡ] theo điểm. */
export const CHART = { w: (LAND.x1 - X0) * K, h: (LAND.z1 + 6 - Z0) * K, img: null, version: 0, labels: [] };
/** Tấm bản đồ soi gương trái phải như khung hình chơi: x nhỏ nằm bên phải. */
export const chartAt = (x, z) => ({ x: (LAND.x1 - x) * K, y: (z - Z0) * K });
const PLACES = [['Dãy Photonic', 260, -905, 1.1], ['Rừng Dawnlight', -84, 2, 1], ['Peacehaven', 0, -34, 1.15], ['Rừng Blackmist', 40, -300, 1], ['Sông Photonic', 128, -150, 0.8], ['Biển Đông', -330, -330, 1.2], ['Biển Nam', 100, 118, 1], ['Biển Tây', 1560, -420, 1.1], ['Dãy Photonic', 1180, -905, 1.1]];

/** Chụp lại bản đồ. Vẽ qua cùng loại đệm với khung hình chơi nên không phải biên dịch lại shader. */
export function drawChart(ch) {
  const R = ch.g.renderer, size = R.getDrawingBufferSize(new THREE.Vector2()), W = size.x, H = size.y;
  const cv = CHART.img ?? document.createElement('canvas'), cx = (cv.width = CHART.w, cv.height = CHART.h, cv.getContext('2d'));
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
  cx.setTransform(-1, 0, 0, 1, cv.width, 0);
  for (let y = 0; y < CHART.h; y += H) for (let x = 0; x < CHART.w; x += W) {
    const X = X0 + (x + W / 2) / K, Z = Z0 + (y + H / 2) / K;
    ch.towns.showIn(X, Z, W / K / 2, H / K / 2);
    cam.position.set(X, 800 * Math.sin(TILT), Z + 800 * Math.cos(TILT)); cam.lookAt(X, 0, Z); cam.updateMatrixWorld();
    R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
    out.render(R, null, rt);
    cx.drawImage(R.domElement, x, y);
  }
  cx.setTransform(1, 0, 0, 1, 0, 0);
  R.setRenderTarget(null);
  rt.dispose(); out.dispose();
  sky.visible = was.sky;
  for (const [g, v] of [...was.zones, ...was.roots]) g.visible = v;
  if (ch.editor.gizmos) ch.editor.gizmos.visible = was.ed;
  cx.fillStyle = 'rgba(120,84,40,0.13)'; cx.fillRect(0, 0, cv.width, cv.height);
  CHART.img = cv; CHART.version++;
  CHART.labels = [...PLACES, ...ch.map.towns.map((t) => [NAMES[t.id], t.x, t.z, 1.15])].map(([t, x, z, s]) => { const p = chartAt(x, z); return [t, p.x, p.y, s]; });
}
