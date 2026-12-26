// Đòn chém chéo của Kael (chuyển từ scripts/hd2d/kael_diagonal.gd): dựng sheet 6 x 12 ô 128 px (toạ độ ghi theo lưới 64, nhân K) bằng cách lấy thân
// từ khung đứng yên hướng chéo của sheet anim8 rồi vẽ tay và kiếm theo từng góc chém (đón đòn, chạm, thu kiếm).
import * as THREE from 'three';

const ANGLES = [[-119, -79, -23, 31, 53, 42], [61, 43, 11, -36, -63, -48], [-87, -68, -16, 33, 64, 48]];
const REACH = [6, 8, 11, 11, 9, 6];
const LEAN = [0, -1, 2, 3, 2, 0];
const K = 2, C = 64 * K;
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];

export function buildKaelDiagonal(img) {
  const src = document.createElement('canvas');
  src.width = img.width; src.height = img.height;
  const sx = src.getContext('2d');
  sx.drawImage(img, 0, 0);
  const atlas = document.createElement('canvas');
  atlas.width = 6 * C; atlas.height = 12 * C;
  const ax = atlas.getContext('2d');
  for (let row = 0; row < 12; row++) {
    const dir = 1 + 2 * Math.floor(row / 3);
    const back = dir === 3 || dir === 5;
    const combo = row % 3;
    let body = sx.getImageData(0, C * dir, C, C);
    if (dir < 4) body = flipX(body);
    for (let k = 0; k < 6; k++) {
      const frame = new ImageData(C, C);
      const lean = LEAN[k];
      const dy = k === 2 || k === 3 ? 1 : 0;
      for (let y = 23 * K; y < 62 * K; y++) {
        const shift = Math.round(lean * K * Math.min(1, Math.max(0, (56 - y / K) / 13)));
        const ty = y + (y < 51 * K ? dy * K : 0);
        for (let x = 12 * K; x < 52 * K; x++) copyPx(body, x, y, frame, x + shift, ty);
      }
      const a = ((ANGLES[combo][k] + (back ? -27 : 14)) * Math.PI) / 180;
      const ray = { x: Math.cos(a), y: Math.sin(a) };
      const cb = { x: -ray.y, y: ray.x };
      const shoulder = { x: (back ? 36 : 30) + lean, y: 40 + dy };
      const grip = { x: 32 + REACH[k] + lean, y: (back ? 37 : 44) + ray.y * 4 + dy };
      const elbow = { x: (shoulder.x + grip.x) / 2 - 1, y: (shoulder.y + grip.y) / 2 + 3 };
      const dark = hex('271c22');
      const guard = { x: grip.x + ray.x * 3, y: grip.y + ray.y * 3 };
      const lim = Math.min(16, (61 - grip.x) / Math.max(0.01, ray.x), (61 - grip.y) / Math.max(0.01, ray.y));
      const tip = { x: grip.x + ray.x * lim, y: grip.y + ray.y * lim };
      const P = (p, s, v) => ({ x: p.x + v.x * s, y: p.y + v.y * s });
      stroke(frame, P(grip, -3, ray), tip, 1, dark);
      stroke(frame, guard, tip, 1, hex('758aa3'));
      stroke(frame, P(guard, -1, cb), tip, 0, hex('f7ffff'));
      stroke(frame, guard, tip, 0, hex('c5dbe8'));
      stroke(frame, P(guard, -3, cb), P(guard, 3, cb), 1, dark);
      stroke(frame, P(guard, -3, cb), P(guard, 3, cb), 0, hex('efba5e'));
      stroke(frame, shoulder, elbow, 2, dark);
      stroke(frame, elbow, grip, 2, dark);
      stroke(frame, shoulder, elbow, 1, hex('795337'));
      stroke(frame, elbow, grip, 1, hex('9b6942'));
      stroke(frame, { x: shoulder.x, y: shoulder.y + 1 }, { x: shoulder.x + 1, y: shoulder.y }, 1, hex('726961'));
      stroke(frame, grip, P(grip, 1, ray), 1, hex('d89a65'));
      if (back) {
        for (let y = 23 * K; y < 40 * K; y++) for (let x = 19 * K; x < 37 * K; x++) blendPx(body, x, y, frame, x + lean * K, y + dy * K);
      }
      const out = dir < 4 ? flipX(frame) : frame;
      ax.putImageData(out, k * C, row * C);
    }
  }
  const t = new THREE.CanvasTexture(atlas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

function flipX(d) {
  const o = new ImageData(d.width, d.height);
  for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) copyPx(d, x, y, o, d.width - 1 - x, y);
  return o;
}
function copyPx(s, x, y, d, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= d.width || ty >= d.height) return;
  const i = (y * s.width + x) * 4, j = (ty * d.width + tx) * 4;
  d.data[j] = s.data[i]; d.data[j + 1] = s.data[i + 1]; d.data[j + 2] = s.data[i + 2]; d.data[j + 3] = s.data[i + 3];
}
function blendPx(s, x, y, d, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= d.width || ty >= d.height) return;
  const i = (y * s.width + x) * 4, j = (ty * d.width + tx) * 4;
  const a = s.data[i + 3] / 255;
  if (a <= 0) return;
  for (let c = 0; c < 3; c++) d.data[j + c] = s.data[i + c] * a + d.data[j + c] * (1 - a);
  d.data[j + 3] = Math.max(d.data[j + 3], s.data[i + 3]);
}
/** Nét thẳng từ a tới b, nửa bề dày r; toạ độ theo lưới 64 điểm. */
function stroke(img, a, b, r, rgb) {
  const w = (r + 0.5) * K, steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 1.5 * K));
  for (let j = 0; j <= steps; j++) {
    const px = (a.x + (b.x - a.x) * (j / steps) + 0.5) * K, py = (a.y + (b.y - a.y) * (j / steps) + 0.5) * K;
    for (let y = Math.round(py - w); y < Math.round(py + w); y++) for (let x = Math.round(px - w); x < Math.round(px + w); x++) {
      if (x < 0 || y < 0 || x >= C || y >= C) continue;
      const k = (y * C + x) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
  }
}
