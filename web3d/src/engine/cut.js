// Cắt đôi hình một con trùm (tấm phẳng có ảnh pixel) theo đường kiếm: nửa trên trượt theo vết cắt rồi đổ, nửa dưới đứng khựng một nhịp rồi đổ theo.
// Hai nửa nằm lại trên đất, chỉ bị dọn khi Kael đi xa hoặc rời cảnh (finisher.js).
import * as THREE from 'three';

const V2 = (x, y) => new THREE.Vector2(x, y), part = (t, a, b) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);

/** Các điểm ảnh đặc (toạ độ u, v trong ảnh, 0..1) của khung hình có góc uv cho trước; ảnh không đọc được thì trả null. */
function solid(map, uv) {
  const img = map.image, W = img.width, H = img.height, u = uv.map((p) => p.x), v = uv.map((p) => p.y);
  const x0 = Math.round(Math.min(...u) * W), y0 = Math.round((1 - Math.max(...v)) * H), w = Math.round((Math.max(...u) - Math.min(...u)) * W), h = Math.round((Math.max(...v) - Math.min(...v)) * H);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  try { g.drawImage(img, x0, y0, w, h, 0, 0, w, h); } catch { return null; }
  const d = g.getImageData(0, 0, w, h).data, out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) out.push(V2((x0 + x + 0.5) / W, 1 - (y0 + y + 0.5) / H));
  return out.length ? out : null;
}

export class Halves {
  /** src: lưới hình trùm; base: ma trận chỗ đứng thật; at: chân trùm; ang: góc vết cắt (radian, 0 là ngang); dx: Kael chém về bên nào. */
  constructor(scene, src, base, at, ang, dx) {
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
    const [bl, br, tl] = [uv[2], uv[3], uv[0]], dots = solid(map, uv)?.map((p) => V2(((p.x - bl.x) / (br.x - bl.x)) * w, ((p.y - bl.y) / (tl.y - bl.y)) * h)) ?? [V2(w * 0.2, 0), V2(w * 0.8, 0), V2(w * 0.2, h), V2(w * 0.8, h)];
    const xs = dots.map((p) => p.x), ys = dots.map((p) => p.y), lo = (l) => l.reduce((a, b) => Math.min(a, b)), hi = (l) => l.reduce((a, b) => Math.max(a, b));
    const mid = V2((lo(xs) + hi(xs)) / 2, (lo(ys) + hi(ys)) / 2), wide = hi(xs) - lo(xs);
    // n: phía của nửa trên; e: chiều dốc xuống của vết cắt
    const n = V2(-Math.sin(ang), Math.cos(ang)), e = V2(Math.cos(ang), Math.sin(ang)), steep = Math.abs(n.y) < 0.35;
    if (steep ? n.x < 0 : n.y < 0) n.negate();
    if (Math.abs(e.y) < 0.12 ? e.x * dx < 0 : e.y > 0) e.negate();
    const box = [V2(0, 0), V2(w, 0), V2(w, h), V2(0, h)], lit = src.material.isMeshLambertMaterial;
    for (const k of [1, -1]) {
      const side = (p) => ((p.x - mid.x) * n.x + (p.y - mid.y) * n.y) * k, poly = [];
      box.forEach((p, i) => { const q = box[(i + 1) % 4], a = side(p), b = side(q); if (a >= 0) poly.push(p); if ((a >= 0) !== (b >= 0)) poly.push(p.clone().lerp(q, a / (a - b))); });
      const mine = dots.filter((p) => side(p) >= 0);
      if (poly.length < 3 || !mine.length) continue;
      const o = mine.reduce((s, p) => s.add(p), V2(0, 0)).divideScalar(mine.length), geo = new THREE.BufferGeometry(), idx = [];
      for (let i = 1; i + 1 < poly.length; i++) idx.push(0, i, i + 1);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(poly.flatMap((p) => [p.x - o.x, p.y - o.y, 0]), 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(poly.flatMap(() => [0, 0.8, 0.6]), 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(poly.flatMap((p) => [bl.x + (p.x / w) * (br.x - bl.x), bl.y + (p.y / h) * (tl.y - bl.y)]), 2));
      geo.setIndex(idx);
      const tx = map.clone();
      tx.matrixAutoUpdate = true; tx.repeat.set(1, 1); tx.offset.set(0, 0); tx.needsUpdate = true;
      const m = new THREE.Mesh(geo, new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: tx, color: src.material.color.clone(), alphaTest: 0.5, side: THREE.DoubleSide }));
      const top = k === 1, way = steep ? Math.sign(n.x) * k : Math.sign(e.x) * k, half = wide / 2;
      m.position.set(o.x, o.y, top ? 0.03 : 0);
      m.name = 'nửa trùm';
      g.add(m);
      this.parts.push({ m, o, mine, floor, turn: -way * (1.5 + 0.12 * k), slide: steep ? V2(way * 0.12, 0) : top ? e.clone().multiplyScalar(half * 0.7) : V2(0, 0), out: way * (half * (steep ? 1.1 : 0.9) + 0.25), from: steep || top ? 0.42 : 0.62, to: steep || top ? 1.0 : 1.3 });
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
