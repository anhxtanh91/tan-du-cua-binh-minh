// Cắt đôi hình một con trùm (tấm phẳng có ảnh pixel) theo đường kiếm: nửa trên trượt theo vết cắt rồi đổ, nửa dưới đứng khựng một nhịp rồi đổ theo.
// Hai nửa nằm lại trên đất, chỉ bị dọn khi Kael đi xa hoặc rời cảnh (finisher.js).
// Mặt cắt lộ thịt xương và máu lem được vẽ thẳng vào ảnh từng nửa (carve); máu bắn, vũng máu ở gore.js.
import * as THREE from 'three';
import { TONES } from './gore.js';

const V2 = (x, y) => new THREE.Vector2(x, y), part = (t, a, b) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);

const PAD = 10; // viền trống quanh khung hình, chừa chỗ cho mặt cắt nhô ra
/** Chép khung hình có bốn góc uv cho trước (trên trái, trên phải, dưới trái, dưới phải) ra tấm vẽ riêng, đúng chiều đang thấy, thêm viền trống. */
function copy(map, uv) {
  const img = map.image, x = (u) => Math.round(u * img.width), y = (v) => Math.round((1 - v) * img.height);
  const xl = x(uv[0].x), xr = x(uv[1].x), yt = y(uv[0].y), yb = y(uv[2].y), W = Math.abs(xr - xl), H = Math.abs(yb - yt), c = document.createElement('canvas');
  c.width = W + PAD * 2; c.height = H + PAD * 2;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.save(); g.translate(PAD + (xr < xl ? W : 0), PAD + (yb < yt ? H : 0)); g.scale(xr < xl ? -1 : 1, yb < yt ? -1 : 1);
  g.drawImage(img, Math.min(xl, xr), Math.min(yt, yb), W, H, 0, 0, W, H); g.restore();
  return { W, H, FW: c.width, FH: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
}
/** Độ cao (thế giới) của giữa thân trùm trong khung hình đang hiện, để nhát chém đi đúng qua người; ảnh chưa tải thì null. */
export function waist(src, base) {
  const { map } = src?.material ?? {}, { position: P, uv: U } = src?.geometry.attributes ?? {};
  if (!map?.image?.width) return null;
  if (map.matrixAutoUpdate) map.updateMatrix();
  const f = copy(map, [0, 1, 2, 3].map((i) => V2(U.getX(i), U.getY(i)).applyMatrix3(map.matrix)));
  let a = -1, b = 0;
  for (let i = 3; i < f.d.length; i += 4) if (f.d[i] > 128) { b = Math.floor(i / 4 / f.FW); if (a < 0) a = b; }
  const y = (i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(base).y;
  return a < 0 ? null : THREE.MathUtils.lerp(y(0), y(2), ((a + b + 1) / 2 - PAD) / f.H);
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Vẽ một nửa: bỏ phần bên kia vết cắt (mép lởm chởm theo điểm ảnh), tô mặt cắt lộ thịt với xương ở giữa, rồi máu chảy lem ra quanh đó.
 * f: khung hình từ copy(); cx, cy, ex, ey, nx, ny: tâm, chiều và pháp tuyến vết cắt tính bằng điểm ảnh (y đi xuống); k: 1 nửa trên, -1 nửa dưới; tone: xem gore.js.
 */
function carve(f, cx, cy, ex, ey, nx, ny, k, tone) {
  const { FW, FH, d } = f, out = new ImageData(FW, FH), meat = tone.meat.map(rgb), rim = rgb(tone.rim), bone = rgb(tone.bone), wet = tone.drop.map(rgb), full = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH && d[(y * FW + x) * 4 + 3] > 128;
  const noise = (t, q) => { const s = Math.sin(t * 12.9898 + q * 78.233) * 43758.5453; return s - Math.floor(s); };
  // những đoạn vết cắt đi qua thân (hai chân tách rời thì có hai mặt cắt)
  const runs = [], L = Math.ceil(Math.hypot(FW, FH) / 2);
  for (let t = -L; t <= L; t++) if (full(Math.floor(cx + ex * t), Math.floor(cy + ey * t))) { const r = runs[runs.length - 1]; if (r && t - r[1] <= 3) r[1] = t; else runs.push([t, t]); }
  const caps = runs.filter(([a, b]) => b - a >= 3).map(([a, b]) => ({ m: (a + b) / 2, l: (b - a) / 2 + 0.5, h: Math.min(PAD - 2, Math.max(1.6, (b - a) * 0.1)) }));
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, t = X * ex + Y * ey, s = (X * nx + Y * ny) * k, i = (y * FW + x) * 4, T = Math.round(t);
    let c = null;
    if (full(x, y) && s >= noise(T, 1) * 1.6 - 0.8) {
      c = [d[i], d[i + 1], d[i + 2]];
      const near = caps.some((q) => Math.abs(t - q.m) < q.l + 1);
      // máu lem: loang quanh mép, và chảy thành dòng xuống dưới (nửa dưới)
      const run = k < 0 ? 3 + noise(x, 7) ** 3 * 22 : 2 + noise(x, 5) ** 2 * 7;
      if (near && s < run && noise(x * 3 + y, 11) > (s / run) * 0.45) { const w = wet[Math.floor(noise(x, y) * 2)]; c = c.map((v, n) => v * 0.22 + w[n] * 0.78); }
    }
    for (const q of caps) {
      const u = (t - q.m) / q.l, v = s / q.h, e = Math.hypot(u, v);
      if (e > 1) continue;
      // từ ngoài vào: da sẫm, thịt sáng ướt, thịt sẫm, đốt xương lệch tâm
      const b = Math.hypot((u + 0.12) * q.l / Math.max(1.4, q.l * 0.15), v / 0.5);
      c = e > 0.84 ? rim : b < 0.75 ? bone : b < 1.25 ? rim : e > 0.55 ? meat[0] : meat[1];
      if (e < 0.84 && b > 1.25 && noise(x, y) > 0.93) c = wet[2];
    }
    if (c) { out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; out.data[i + 3] = 255; }
  }
  const cv = document.createElement('canvas');
  cv.width = FW; cv.height = FH;
  cv.getContext('2d').putImageData(out, 0, 0);
  return cv;
}

export class Halves {
  /** src: lưới hình trùm; base: ma trận chỗ đứng thật; at: chân trùm; ang: góc vết cắt (radian, 0 là ngang); dx: Kael chém về bên nào; blood: máu của trùm (gore.js). */
  constructor(scene, src, base, at, ang, dx, blood) {
    this.scene = scene; this.at = at; this.t = 0; this.parts = [];
    const { position: P, uv: U } = src.geometry.attributes, { map } = src.material;
    if (map.matrixAutoUpdate) map.updateMatrix();
    // bốn góc theo thứ tự PlaneGeometry: trên trái, trên phải, dưới trái, dưới phải
    const c = [0, 1, 2, 3].map((i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(base)), uv = [0, 1, 2, 3].map((i) => V2(U.getX(i), U.getY(i)).applyMatrix3(map.matrix));
    const R = c[3].clone().sub(c[2]), T = c[0].clone().sub(c[2]), w = R.length(), h = T.length();
    R.normalize(); T.normalize();
    const g = this.group = new THREE.Group();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, R.clone().cross(T)));
    g.position.copy(c[2]);
    const floor = (at.y + 0.02 - c[2].y) / (T.y || 1);
    // điểm đặc đổi sang mét trên tấm hình
    const f = copy(map, uv), dots = [];
    for (let y = 0; y < f.FH; y++) for (let x = 0; x < f.FW; x++) if (f.d[(y * f.FW + x) * 4 + 3] > 128) dots.push(V2(((x + 0.5 - PAD) / f.W) * w, (1 - (y + 0.5 - PAD) / f.H) * h));
    const xs = dots.map((p) => p.x), ys = dots.map((p) => p.y), lo = (l) => l.reduce((a, b) => Math.min(a, b)), hi = (l) => l.reduce((a, b) => Math.max(a, b));
    const mid = V2((lo(xs) + hi(xs)) / 2, (lo(ys) + hi(ys)) / 2), wide = hi(xs) - lo(xs);
    // n: phía của nửa trên; e: chiều dốc xuống của vết cắt
    const n = V2(-Math.sin(ang), Math.cos(ang)), e = V2(Math.cos(ang), Math.sin(ang)), steep = Math.abs(n.y) < 0.35;
    if (steep ? n.x < 0 : n.y < 0) n.negate();
    if (Math.abs(e.y) < 0.12 ? e.x * dx < 0 : e.y > 0) e.negate();
    const kx = f.W / w, ky = f.H / h, X0 = -PAD / kx, X1 = w - X0, Y0 = -PAD / ky, Y1 = h - Y0, lit = src.material.isMeshLambertMaterial;
    for (const k of [1, -1]) {
      const side = (p) => ((p.x - mid.x) * n.x + (p.y - mid.y) * n.y) * k, mine = dots.filter((p) => side(p) >= 0);
      if (!mine.length) continue;
      const o = mine.reduce((s, p) => s.add(p), V2(0, 0)).divideScalar(mine.length), geo = new THREE.PlaneGeometry(X1 - X0, Y1 - Y0).translate((X0 + X1) / 2 - o.x, (Y0 + Y1) / 2 - o.y, 0);
      geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [0, 0.8, 0.6]), 3));
      const tx = new THREE.CanvasTexture(carve(f, mid.x * kx + PAD, (h - mid.y) * ky + PAD, e.x, -e.y, n.x, -n.y, k, blood?.tone ?? TONES.máu));
      tx.colorSpace = map.colorSpace; tx.magFilter = map.magFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
      const m = new THREE.Mesh(geo, new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: tx, color: src.material.color.clone(), alphaTest: 0.5, side: THREE.DoubleSide }));
      const top = k === 1, way = steep ? Math.sign(n.x) * k : Math.sign(e.x) * k, half = wide / 2;
      m.position.set(o.x, o.y, top ? 0.03 : 0);
      m.name = 'nửa trùm';
      g.add(m);
      this.parts.push({ m, o, mine, floor, turn: -way * (1.5 + 0.12 * k), slide: steep ? V2(way * 0.12, 0) : top ? e.clone().multiplyScalar(half * 0.7) : V2(0, 0), out: way * (half * (steep ? 1.1 : 0.9) + 0.25), from: steep || top ? 0.42 : 0.62, to: steep || top ? 1.0 : 1.3 });
    }
    if (blood) {
      // máu ộc ra từ vết cắt lúc hai nửa rời nhau, rồi đọng thành vũng dưới từng nửa
      const to = (x, y) => new THREE.Vector3(x, y, 0.05).applyQuaternion(g.quaternion).add(g.position), up = new THREE.Vector3(dx * 0.5, 1, 0.25);
      for (let i = -2; i <= 2; i++) blood.spray(to(mid.x + e.x * wide * 0.14 * i, mid.y + e.y * wide * 0.14 * i), up, 27, 2.6 + 0.5 * h, 0.55, 0.55);
      blood.spray(to(mid.x, mid.y), new THREE.Vector3(dx, 0.45, 0.1), 126, 4.2 + 0.5 * h, 0.4, 0.12);
      for (const q of this.parts) { const p = to(q.o.x + q.slide.x + q.out, 0); blood.pool(p.x, at.z + 0.12, 0.35 + wide * 0.42, 0.95); }
      blood.pool(at.x, at.z + 0.05, 0.3 + wide * 0.3, 0.35);
    }
    // bóng tối dưới xác
    const s = this.shade = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    s.rotation.x = -Math.PI / 2; s.position.set(at.x, at.y + 0.04, at.z + 0.05); s.scale.set(wide * 0.95 + 0.4, 0.32, 1);
    scene.add(g, s);
    this.update(0);
  }
  update(dt) {
    if (this.t > 1.6) return;
    this.t += dt;
    for (const { m, o, mine, floor, turn, slide, out, from, to } of this.parts) {
      const s = part(this.t, 0.02, 0.42), k = part(this.t, from, to) ** 2, bump = Math.sin(part(this.t, to, to + 0.22) * Math.PI) * 0.06, r = turn * (k - bump), c = Math.cos(r), q = Math.sin(r);
      let low = 1e9;
      for (const p of mine) low = Math.min(low, (p.x - o.x) * q + (p.y - o.y) * c);
      const rest = floor - low, y = o.y + slide.y * s;                 // rest: độ cao để điểm thấp nhất vừa chạm đất
      m.rotation.z = r;
      m.position.x = o.x + slide.x * s + out * k;
      m.position.y = Math.max(rest, y + (rest - y) * k);
    }
    this.shade.material.opacity = 0.35 * part(this.t, 0.7, 1.3);
  }
  free() {
    this.scene.remove(this.group, this.shade);
    for (const m of [...this.group.children, this.shade]) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); }
  }
}
