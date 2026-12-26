// Trùm gục sau đòn kết liễu (finisher.js gọi): Fallen là ngã xuống nguyên người với vết chém trên thân, nằm lại tới khi Kael đi xa; Radiance là tan dần thành ánh sáng (Malakor).
// Vết chém và máu lem được vẽ thẳng vào ảnh của trùm (gash); máu bắn, vũng máu ở gore.js.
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

const noise = (t, q) => { const s = Math.sin(t * 12.9898 + q * 78.233) * 43758.5453; return s - Math.floor(s); };
const draw = (cv, data) => cv.getContext('2d').putImageData(data, 0, 0);

/** Dựng lại tấm hình trùm đứng đúng chỗ, bằng ảnh riêng có viền trống. Trả về nhóm g (gốc ở góc dưới trái của khung hình, x sang phải, y lên trên). */
function stand(scene, src, base) {
  const { position: P, uv: U } = src.geometry.attributes, { map } = src.material;
  if (map.matrixAutoUpdate) map.updateMatrix();
  // bốn góc theo thứ tự PlaneGeometry: trên trái, trên phải, dưới trái, dưới phải
  const c = [0, 1, 2, 3].map((i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(base)), f = copy(map, [0, 1, 2, 3].map((i) => V2(U.getX(i), U.getY(i)).applyMatrix3(map.matrix)));
  const R = c[3].clone().sub(c[2]), T = c[0].clone().sub(c[2]), w = R.length(), h = T.length(), px = w / f.W, py = h / f.H;
  R.normalize(); T.normalize();
  const g = new THREE.Group();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, R.clone().cross(T)));
  g.position.copy(c[2]);
  // các điểm ảnh đặc, tính bằng mét trên tấm hình
  const dots = [];
  for (let y = 0; y < f.FH; y++) for (let x = 0; x < f.FW; x++) if (f.d[(y * f.FW + x) * 4 + 3] > 128) dots.push(V2((x + 0.5 - PAD) * px, h - (y + 0.5 - PAD) * py));
  if (!dots.length) dots.push(V2(w / 2, 0), V2(w / 2, h));
  const lo = V2(Infinity, Infinity), hi = V2(-Infinity, -Infinity);
  for (const p of dots) { lo.min(p); hi.max(p); }
  const cv = document.createElement('canvas');
  cv.width = f.FW; cv.height = f.FH;
  const tx = new THREE.CanvasTexture(cv), lit = src.material.isMeshLambertMaterial;
  tx.colorSpace = map.colorSpace; tx.magFilter = map.magFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(f.FW * px, f.FH * py), new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: tx, color: src.material.color.clone(), alphaTest: 0.5, side: THREE.DoubleSide }));
  m.geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [0, 0.8, 0.6]), 3));
  m.name = 'xác trùm';
  g.add(m); scene.add(g);
  return { g, m, f, cv, tx, dots, lo, hi, w, h, px, py };
}
const drop = (scene, ...l) => { scene.remove(...l); for (const o of l) o.traverse((m) => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); };

/** Rạch một vết chém góc ang qua điểm ảnh (cx, cy) của khung hình f: miệng vết thương hở thịt, máu lem quanh và chảy thành dòng xuống dưới. */
function gash(f, cx, cy, ang, tone) {
  const { FW, FH, d } = f, out = new ImageData(new Uint8ClampedArray(d), FW, FH), [meat, dark] = tone.meat.map(rgb), rim = rgb(tone.rim), wet = tone.drop.map(rgb);
  const ex = Math.cos(ang), ey = -Math.sin(ang), full = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH && d[(y * FW + x) * 4 + 3] > 128;
  // đoạn thân mà lưỡi kiếm đi qua, tính từ tâm ra hai bên
  let a = 0, b = 0;
  for (let t = -FW; t <= FW; t++) if (full(Math.floor(cx + ex * t), Math.floor(cy + ey * t))) { a = Math.min(a, t); b = Math.max(b, t); }
  const m = (a + b) / 2, l = Math.max(3, ((b - a) / 2) * 0.82), th = Math.min(3.2, Math.max(1.3, l * 0.13));
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    if (!full(x, y)) continue;
    const X = x + 0.5 - cx, Y = y + 0.5 - cy, u = (X * ex + Y * ey - m) / l, s = Math.abs(X * -ey + Y * ex), i = (y * FW + x) * 4, wide = th * Math.sqrt(Math.max(0, 1 - u * u));
    let c = null;
    if (Math.abs(u) < 1 && s < wide) c = s > wide - 0.9 ? rim : noise(x, y) > 0.8 ? wet[2] : s < wide * 0.35 ? dark : meat;
    else {
      // sâu bao nhiêu điểm ảnh dưới vết chém (theo cột); vết dựng đứng thì chỉ lem quanh mép
      const top = Math.abs(ex) > 0.2 ? Y - (X / ex) * ey : 99, col = Math.abs((X / (ex || 1) - m) / l) < 0.95, run = 2 + noise(x, 7) ** 3 * 24;
      if ((col && top > 0 && top < run) || (Math.abs(u) < 1 && s < wide + 2.5 && noise(x * 3 + y, 11) > 0.45)) { const w = wet[noise(x, y) > 0.5 ? 0 : 1]; c = [0, 1, 2].map((n) => d[i + n] * 0.22 + w[n] * 0.78); }
    }
    if (c) { out.data[i] = c[0]; out.data[i + 1] = c[1]; out.data[i + 2] = c[2]; }
  }
  return out;
}

export class Fallen {
  /** src: lưới hình trùm; base: ma trận chỗ đứng thật; at: chân trùm; ang: góc nhát chém (radian, 0 là ngang); dx: chiều chém; way: ngã về bên nào (-1, 1); blood: máu của trùm (gore.js). */
  constructor(scene, src, base, at, ang, dx, way, blood) {
    const b = Object.assign(this, { scene, at, t: 0, way }, stand(scene, src, base)), { g, f, lo, hi, dots } = b;
    this.o = lo.clone().add(hi).multiplyScalar(0.5);
    this.floor = (at.y + 0.02 - g.position.y) / (new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion).y || 1);
    b.m.geometry.translate(b.w / 2 - this.o.x, b.h / 2 - this.o.y, 0);
    draw(b.cv, gash(f, this.o.x / b.px + PAD, (b.h - this.o.y) / b.py + PAD, ang, blood?.tone ?? TONES.máu));
    const wide = hi.x - lo.x, tall = hi.y - lo.y;
    this.beast = wide > tall * 1.15; // thú bốn chân: khuỵu xuống rồi sụm, không lật ngang
    // chỉ giữ các điểm mép để tính chỗ chạm đất cho nhẹ
    this.edge = dots.filter((_, i) => i % 3 === 0).map((p) => p.clone().sub(this.o));
    this.reach = this.beast ? 0 : way * tall * 0.42;
    const to = (x, y) => new THREE.Vector3(x, y, 0.05).applyQuaternion(g.quaternion).add(g.position), e = V2(Math.cos(ang), Math.sin(ang));
    if (blood) {
      const c = this.o;
      blood.spray(to(c.x, c.y), new THREE.Vector3(dx, 0.45, 0.1), 144, 4.2 + 0.5 * tall, 0.4, 0.15);
      for (let i = -1; i <= 1; i++) blood.spray(to(c.x + e.x * wide * 0.2 * i, c.y + e.y * wide * 0.2 * i), new THREE.Vector3(dx * 0.7, 0.7, 0.3), 27, 2.4 + 0.4 * tall, 0.5, 0.6);
      blood.pool(at.x + this.reach * 1.1, at.z + 0.12, 0.35 + Math.max(wide, tall) * 0.36, 1.0);
    }
    const s = this.shade = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    s.rotation.x = -Math.PI / 2; s.position.set(at.x + this.reach * 1.1, at.y + 0.04, at.z + 0.05); s.scale.set(Math.max(wide, tall) * 0.55, 0.3, 1);
    scene.add(s);
    this.update(0);
  }
  update(dt) {
    if (this.t > 1.6) return;
    this.t += dt;
    const { m, o, t, way, beast } = this, reel = Math.sin(part(t, 0, 0.45) * Math.PI) * 0.09, k = part(t, 0.4, 1.0) ** 2, bump = Math.sin(part(t, 1.0, 1.22) * Math.PI) * 0.05;
    const r = -way * (reel + (beast ? 0.1 : 1.5) * (k - bump)), c = Math.cos(r), q = Math.sin(r), sy = beast ? 1 - 0.42 * (k - bump) : 1;
    let low = 1e9;
    for (const p of this.edge) low = Math.min(low, p.x * q + p.y * sy * c);
    m.rotation.z = r; m.scale.y = sy;
    m.position.set(o.x + this.reach * k, this.floor - low, 0);
    this.shade.material.opacity = 0.35 * part(t, 0.7, 1.2);
  }
  free() { drop(this.scene, this.g, this.shade); }
}

const LAST = 2.9, RISE = 1.5;
export class Radiance {
  /** Thân trùm sáng dần lên rồi rã từng điểm ảnh, từ dưới chân lên đỉnh đầu; mỗi điểm hoá thành một đốm sáng bay lên và tắt. */
  constructor(scene, src, base, at, color = [1.9, 1.6, 2.2]) {
    const b = Object.assign(this, { scene, at, t: 0 }, stand(scene, src, base)), { f, lo, hi } = b;
    b.m.geometry.translate(b.w / 2, b.h / 2, 0);
    this.img = new ImageData(new Uint8ClampedArray(f.d), f.FW, f.FH);
    this.bits = [];
    for (let y = 0; y < f.FH; y++) for (let x = 0; x < f.FW; x++) {
      const i = (y * f.FW + x) * 4;
      if (f.d[i + 3] <= 128) continue;
      const X = (x + 0.5 - PAD) * b.px, Y = b.h - (y + 0.5 - PAD) * b.py, up = (Y - lo.y) / (hi.y - lo.y || 1);
      this.bits.push({ i, x: X, y: Y, at: 0.35 + (up * 0.65 + noise(x, y) * 0.35) * (LAST - 0.35), v: 0.5 + noise(y, x) * 0.9, s: noise(x, y + 9) * 6.28 });
    }
    // chỉ một phần điểm ảnh bay thành đốm sáng, đủ dày mà vẫn nhẹ
    const step = Math.ceil(this.bits.length / 1600);
    this.fly = this.bits.filter((_, i) => i % step === 0);
    const sp = this.sparks = new THREE.InstancedMesh(new THREE.PlaneGeometry(b.px * 1.1, b.py * 1.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), side: THREE.DoubleSide, fog: false }), this.fly.length);
    sp.frustumCulled = false;
    b.g.add(sp);
    this.update(0);
  }
  update(dt) {
    if (this.t > LAST + RISE + 0.1) return;
    this.t += dt;
    const { t, img, f: { d }, dim = new THREE.Matrix4() } = this;
    if (t < LAST + 0.1) {
      const hot = part(t, 0, 1.6) * 0.45;
      for (const p of this.bits) {
        const k = Math.max(hot, part(t, p.at - 0.45, p.at));
        for (let n = 0; n < 3; n++) img.data[p.i + n] = d[p.i + n] + ([255, 246, 255][n] - d[p.i + n]) * k;
        img.data[p.i + 3] = t < p.at ? 255 : 0;
      }
      draw(this.cv, img); this.tx.needsUpdate = true;
    }
    this.fly.forEach((p, i) => {
      const e = t - p.at, s = e < 0 || e > RISE ? 0 : 1 - (e / RISE) ** 2;
      dim.makeScale(s, s, 1).setPosition(p.x + Math.sin(p.s + e * 2.4) * 0.16 * e, p.y + e * (0.35 + p.v * e * 0.9), 0.04);
      this.sparks.setMatrixAt(i, dim);
    });
    this.sparks.instanceMatrix.needsUpdate = true;
  }
  free() { this.sparks.dispose(); drop(this.scene, this.g); }
}
