// Thác nước tự ôm theo vách: dò hướng dốc quanh chỗ trỏ, từ miệng thác lần xuống tới chân vách (hoặc mặt nước dưới chân).
// Hình thác nằm ngay trong mã vật "thác:rộng|t,y;t,y…" (t: khoảng cách ra trước miệng thác, y: độ cao so với chân) nên lưu, dời, nhân đôi như mọi vật.
import * as THREE from 'three';
import { customLambert } from '../bake.js';
import { airMeshes } from '../engine/air.js';

export const FALL = 'thác';
export const FALL_W = 2.4;
export const isFall = (id) => id.startsWith(FALL);
const DEMO = [[-1.6, 4], [0, 4], [0.1, 3.7], [0.2, 2.6], [0.3, 0]];
const MIN = 0.7;                      // vách thấp hơn thế thì không thành thác
const r2 = (v) => Math.round(v * 100) / 100;

const read = (id) => {
  const [w, pts] = id.slice(FALL.length + 1).split('|');
  return pts ? { w: +w, pts: pts.split(';').map((p) => p.split(',').map(Number)) } : { w: FALL_W, pts: DEMO };
};
const write = (w, pts) => `${FALL}:${r2(w)}|${pts.map((p) => p.map(r2).join(',')).join(';')}`;
export const fallWidth = (id) => read(id).w;
/** Cùng một thác, bề rộng khác. */
export const widen = (id, w) => write(w, read(id).pts);
/** Khoảng cách từ miệng thác ra tới chỗ nước chạm chân vách. */
export const fallReach = (id) => read(id).pts.at(-1)[0];

/** H(x, z): độ cao mặt đất hoặc mặt nước nhìn từ trên xuống. Trả về {p, x, z, g, r} để đặt thác, hoặc null nếu gần đó không có vách. */
export function fitFall(H, x, z, w = FALL_W) {
  const axis = (X, Z) => {
    let i = 0, j = 0;
    for (let k = 0; k < 16; k++) for (const d of [0.7, 1.5]) { const a = (k * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), h = H(X + c * d, Z + s * d); i -= c * h; j -= s * h; }
    const l = Math.hypot(i, j);
    return l < 0.5 ? null : [i / l, j / l];
  };
  let ax = axis(x, z);
  if (!ax) return null;
  // về đúng mép vách rồi mới lấy hướng, để thác vuông góc với vách
  let best = 0, bd = 0;
  for (let t = -2; t <= 2; t += 0.25) { const d = H(x + ax[0] * (t - 0.4), z + ax[1] * (t - 0.4)) - H(x + ax[0] * (t + 0.4), z + ax[1] * (t + 0.4)); if (d > bd + 0.05) { bd = d; best = t; } }
  const cx = x + ax[0] * best, cz = z + ax[1] * best;
  ax = axis(cx, cz) ?? ax;
  const [i, j] = ax, memo = new Map(), h = (n) => {
    if (!memo.has(n)) memo.set(n, Math.max(...[-0.45, 0, 0.45].map((s) => H(cx + i * n * 0.25 - j * s * w, cz + j * n * 0.25 + i * s * w))));
    return memo.get(n);
  };
  let lip = 2;
  while (lip > -18 && (h(lip - 1) > h(lip) + 0.1 || h(lip - 5) > h(lip) + 0.5)) lip--;     // gờ hẹp giữa hai tầng thì leo tiếp
  while (lip < 8 && h(lip + 1) > h(lip) - 0.05) lip++;
  const top = h(lip), pts = [];
  if (Math.abs(h(lip - 6) - top) < 0.2) pts.push([-1.6, top]);
  pts.push([0, top]);
  // nước luôn ở trước mặt vách một chút: lấy chỗ cao nhất trong khoảng vừa đi qua
  const y = (n) => Math.max(h(lip + n), h(lip + n - 1));
  let n = 1, foot = null, rough = false;
  for (; n < 160; n++) {
    const a = y(n - 1), b = Math.min(a, y(n));
    if (a - b > 0.4) pts.push([n * 0.25 - 0.15, a - (a - b) * 0.08], [n * 0.25 - 0.07, a - (a - b) * 0.35]);
    pts.push([n * 0.25, b]);
    if (a - b > 0.12 && a - b <= 0.4) rough = true;
    if (top - b > MIN && b - y(n + 5) < 0.2) { foot = b; break; }
  }
  if (foot === null) return null;
  if (rough) for (const p of pts) if (p[1] > foot + 0.3) p[1] += 0.35;      // sườn núi đá gồ ghề: nâng dòng nước lên khỏi đá
  const out = pts.filter((p, k) => { const a = pts[k - 1], b = pts[k + 1]; return !a || !b || Math.abs(a[1] + ((b[1] - a[1]) * (p[0] - a[0])) / (b[0] - a[0]) - p[1]) > 0.03 || k % 6 === 0; });
  return { p: write(w, out.map(([t, v]) => [t, v - foot])), x: cx + i * lip * 0.25, z: cz + j * lip * 0.25, g: foot, r: THREE.MathUtils.radToDeg(Math.atan2(i, j)) };
}

const COLOURS = () => ({ deep: { value: new THREE.Color(0.07, 0.26, 0.31) }, shallow: { value: new THREE.Color(0.36, 0.66, 0.7) }, foam: { value: new THREE.Color(0.85, 0.95, 0.95) } });
let mats = null;
function materials() {
  if (mats) return mats;
  const sheet = customLambert(COLOURS(), /* glsl */`
    vec2 uvw = vec2(vUv0.x, 1.0 - vUv0.y);
    vec2 q = floor(uvw * 20.0) / 20.0;                 // ô pixel 5 cm: x theo bề ngang, y theo dòng chảy
    float side = abs(vNormalW), t = uTime * 2.6;
    float across = side + (vnoise(vec2(q.x * 2.0, q.y * 1.6 - t)) - 0.5) * 0.22;
    if (across > 0.94) discard;
    float flow = vnoise(vec2(q.x * 3.4, q.y * 0.55 - t * 0.9)) * 0.55 + vnoise(vec2(q.x * 7.5, q.y * 1.3 - t * 1.7)) * 0.45;
    vec3 c = mix(deep, shallow, smoothstep(0.25, 0.75, flow) * 0.75 + side * 0.25);
    c = mix(c, foam, max(step(0.62, flow) * 0.75, smoothstep(0.68, 0.94, across) * 0.7));
    diffuseColor = vec4(c, mix(0.9, 0.98, side));`, { side: THREE.DoubleSide, transparent: true });
  const prev = sheet.onBeforeCompile;
  sheet.onBeforeCompile = (s) => {
    prev(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float across; varying float vNormalW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNormalW = across;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNormalW;');
  };
  const splash = customLambert(COLOURS(), /* glsl */`
    vec2 q = floor((vUv0 - 0.5) * 80.0) / 40.0;
    float r = length(q), n = vnoise(q * 5.0 + vec2(0.0, uTime * 0.6)) * 0.5 + vnoise(q * 11.0 - vec2(uTime * 1.1, 0.0)) * 0.5;
    float ring = 0.5 + 0.5 * sin(r * 15.0 - uTime * 5.0 + n * 4.0);
    if (n + ring * 0.35 < 0.35 + r * 0.6) discard;
    diffuseColor = vec4(foam, 0.75 * (1.0 - smoothstep(0.6, 1.0, r)));`, { transparent: true });
  splash.depthWrite = false;
  const mist = customLambert(COLOURS(), /* glsl */`
    float up = clamp((vUv0.y - 0.5) * -2.0, 0.0, 1.0);
    if (hsh(floor(vWpos.xy * 20.0) + floor(uTime * 7.0)) < 0.35 + up * 0.5) discard;
    diffuseColor = vec4(foam, 0.42);`, { transparent: true });
  mist.depthWrite = false;
  for (const m of [sheet, splash, mist]) m.color.set(0x8fc7d2);      // chỉ dùng cho ảnh nhỏ trong danh mục, shader tự tính màu
  return mats = { sheet, splash, mist };
}

/** Mẫu thác cho prefabs.get(). */
export function buildFall(id) {
  const { w, pts } = read(id), M = materials(), pos = [], uv = [], ac = [], idx = [], NX = 6;
  const line = [...pts, [pts.at(-1)[0] + 0.05, -0.4]];
  let v = 0;
  line.forEach(([t, y], k) => {
    if (k) v += Math.hypot(t - line[k - 1][0], y - line[k - 1][1]);
    // đầu nguồn bo tròn, xuống chân thì toả rộng thêm một chút
    const half = (w / 2) * (k === 0 && t < 0 ? 0.45 : 1 + 0.12 * (1 - Math.max(0, y) / (pts[0][1] || 1)));
    for (let s = 0; s <= NX; s++) {
      const u = s / NX * 2 - 1;
      pos.push(u * half, y + (y > 0.3 ? 0.12 : 0), t + (t > 0 ? 0.08 * (1 - u * u) : 0));
      uv.push(u * half, v); ac.push(Math.abs(u) * (k === 0 && t < 0 ? 1.1 : 1));
      if (k && s) { const a = k * (NX + 1) + s, b = a - NX - 1; idx.push(b - 1, a - 1, b, b, a - 1, a); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('across', new THREE.Float32BufferAttribute(ac, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  const end = pts.at(-1)[0], air = airMeshes([{ kind: 'thác', p: new THREE.Vector3(0, 0, end + 0.2), s: w * 0.62 }]);
  const make = () => {
    const grp = new THREE.Group(), add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; grp.add(m); return m; };
    add(g, M.sheet, 2);
    const ring = add(new THREE.PlaneGeometry(w * 1.7, w * 1.15).rotateX(-Math.PI / 2), M.splash, 1);
    ring.position.set(0, 0.06, end + w * 0.12);
    for (let i = 0; i < 5; i++) { const r = w * (0.16 + 0.03 * ((i * 2) % 5)), m = add(new THREE.SphereGeometry(r, 10, 6), M.mist, 3); m.scale.y = 0.75; m.position.set((i - 2) * w * 0.2, 0.05, end + 0.12 + 0.12 * (i % 2)); }
    air(grp);
    return grp;
  };
  return { make, sprite: false, span: 0, lights: [], cols: [], box: g.boundingBox.clone(), fall: true };
}
