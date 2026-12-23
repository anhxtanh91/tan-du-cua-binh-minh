// Bậc thềm đất mềm kiểu Octopath (chuyển từ octo_terrain.gd blob()/terrace()):
// viền siêu-elip có gợn, vách đất rễ phình giữa, mặt cỏ vồng, mép cỏ bo tròn và dải cỏ rủ xuống vách.
import * as THREE from 'three';
import { rng } from './geom.js';
import { tex, lambertOcc, groundMat } from './materials.js';

let wallMat, capMat, lipMat, fringeMat;
function mats() {
  if (wallMat) return;
  const roots = tex('hd2d/octo/cliff_roots.png', true);
  wallMat = lambertOcc({ map: roots, color: new THREE.Color().setRGB(0.92, 0.9, 0.86, THREE.SRGBColorSpace) });
  capMat = groundMat(true);
  lipMat = lambertOcc({ map: tex('hd2d/octo/grass_lip.png', true), alphaTest: 0.5, side: THREE.DoubleSide });
  fringeMat = lambertOcc({ map: tex('hd2d/octo/grass_fringe.png', true), alphaTest: 0.5, side: THREE.DoubleSide });
}
export function wallMaterial() { mats(); return wallMat; }

function outline(rx, rz, seed, wobble) {
  const r = rng(seed);
  const n = Math.max(22, Math.min(56, Math.floor((rx + rz) * 5)));
  const ph = [r.f() * 6.283, r.f() * 6.283, r.f() * 6.283, r.f() * 6.283];
  const expo = r.range(2.4, 3.2);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (Math.PI * 2 * i) / n;
    const c = Math.cos(t), s = Math.sin(t);
    const ex = Math.sign(c) * Math.pow(Math.abs(c), 2 / expo);
    const ez = Math.sign(s) * Math.pow(Math.abs(s), 2 / expo);
    const k = 1 + wobble * (0.55 * Math.sin(2 * t + ph[0]) + 0.35 * Math.sin(3 * t + ph[1]) + 0.22 * Math.sin(5 * t + ph[2]) + 0.12 * Math.sin(9 * t + ph[3]));
    pts.push({ x: ex * rx * k, y: ez * rz * k });
  }
  return pts;
}

const ring = (pts, sc, y, jit, amp) => pts.map((p, i) => new THREE.Vector3(p.x * (sc + amp * jit[i]), y, p.y * (sc + amp * jit[i])));

/** Một khối bậc thềm. Trả về dấu chân {cx, cz, rx, rz, top} để va chạm và dọn cây. */
export function blob(group, cx, cy, cz, rx, rz, h, seed, wobble = 0.07) {
  mats();
  const r = rng(seed * 7 + 3);
  const pts = outline(rx, rz, seed, wobble);
  const n = pts.length;
  let jit = pts.map(() => r.range(-1, 1));
  for (let pass = 0; pass < 3; pass++) jit = jit.map((_, i) => (jit[(i - 1 + n) % n] + 2 * jit[i] + jit[(i + 1) % n]) * 0.25);
  const levels = [[0, 1, 0.03], [0.22, 1.02, 0.045], [0.45, 1.04, 0.05], [0.68, 1, 0.04], [0.86, 1.01, 0.03], [0.97, 0.975, 0.015]];
  const rings = [ring(pts, 1, -cy - 0.5, jit, 0.03), ...levels.map((l) => ring(pts, l[1], h * l[0], jit, l[2]))];

  // vách: pháp tuyến ra ngoài theo elip nhưng nghiêng về camera và lên trên (khỏi vệt tối)
  const wn = (p) => new THREE.Vector3(p.x / (rx * rx), 0, p.z / (rz * rz)).normalize().multiplyScalar(0.62).add(new THREE.Vector3(0, 0.28, 0.5)).normalize();
  const pos = [], nrm = [], uv = [];
  const perim = [0];
  for (let i = 0; i < n; i++) perim.push(perim[i] + Math.hypot(pts[(i + 1) % n].x - pts[i].x, pts[(i + 1) % n].y - pts[i].y));
  for (let k = 0; k < rings.length - 1; k++) {
    const a = rings[k], b = rings[k + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const ui = perim[i] / 2.6, uj = perim[i + 1] / 2.6;
      // mặt trước quay ra ngoài (ngược chiều kim đồng hồ khi nhìn từ ngoài)
      for (const [v, u] of [[a[i], ui], [b[i], ui], [b[j], uj], [a[i], ui], [b[j], uj], [a[j], uj]]) {
        pos.push(v.x, v.y, v.z);
        const nn = wn(v); nrm.push(nn.x, nn.y, nn.z);
        uv.push(u, (v.y + cy) / 2.6);
      }
    }
  }
  const wall = new THREE.Mesh(geo(pos, nrm, uv), wallMat);
  // kiểm tra chiều mặt: tam giác đầu phải quay ra ngoài, nếu không thì đảo
  fixWinding(wall.geometry, (p) => new THREE.Vector3(p.x, 0, p.z));
  wall.position.set(cx, cy, cz);
  wall.receiveShadow = true;
  group.add(wall);

  // mặt cỏ vồng + mép bo (hai mặt)
  const last = rings[rings.length - 1];
  const rUnder = ring(pts, 0.985, h - 0.16, jit, 0.01);
  const rOut = ring(pts, 1.035, h - 0.05, jit, 0.012);
  const rRim = ring(pts, 1.02, h + 0.03, jit, 0.01);
  const rIn = ring(pts, 0.93, h + 0.08, jit, 0);
  const rMid = ring(pts, 0.55, h + 0.12, jit, 0);
  const cp = [], cn = [];
  const band2 = (a, b) => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const v of [a[i], b[j], b[i], a[i], a[j], b[j], a[i], b[i], b[j], a[i], b[j], a[j]]) { cp.push(v.x, v.y, v.z); cn.push(0, 1, 0); }
    }
  };
  band2(last, rUnder); band2(rUnder, rOut); band2(rOut, rRim); band2(rIn, rRim); band2(rMid, rIn);
  const top = new THREE.Vector3(0, h + 0.14, 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (const v of [top, rMid[j], rMid[i], top, rMid[i], rMid[j]]) { cp.push(v.x, v.y, v.z); cn.push(0, 1, 0); }
  }
  const cap = new THREE.Mesh(geo(cp, cn, new Array((cp.length / 3) * 2).fill(0)), capMat);
  cap.position.copy(wall.position);
  cap.receiveShadow = true;
  group.add(cap);

  // cỏ rủ theo đường cong
  const topR = ring(pts, 1.04, h - 0.03, jit, 0.012), botR = ring(pts, 1.045, h - 0.42, jit, 0.012);
  const lp = [], ln = [], lu = [];
  let u = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const u2 = u + topR[i].distanceTo(topR[j]) / 3;
    for (const [v, a, b] of [[topR[i], u, 0], [botR[i], u, 1], [botR[j], u2, 1], [topR[i], u, 0], [botR[j], u2, 1], [topR[j], u2, 0]]) {
      lp.push(v.x, v.y, v.z); ln.push(0, 1, 0); lu.push(a, 1 - b);
    }
    u = u2;
  }
  const lip = new THREE.Mesh(geo(lp, ln, lu), lipMat);
  lip.position.copy(wall.position);
  group.add(lip);

  // dải cỏ mọc thẳng ôm chân vách
  const fb = ring(pts, 1.012, -0.03 - cy, jit, 0.03), ft = ring(pts, 1.03, Math.min(0.5, h * 0.4) - cy, jit, 0.03);
  const fp = [], fn = [], fu = [];
  let f0 = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const f1 = f0 + fb[i].distanceTo(fb[j]) / 2.6;
    for (const [v, a, b] of [[fb[i], f0, 1], [ft[j], f1, 0], [ft[i], f0, 0], [fb[i], f0, 1], [fb[j], f1, 1], [ft[j], f1, 0]]) {
      fp.push(v.x, v.y, v.z); fn.push(0, 1, 0); fu.push(a, 1 - b);
    }
    f0 = f1;
  }
  if (cy < 0.05) {
    const fringe = new THREE.Mesh(geo(fp, fn, fu), fringeMat);
    fringe.position.copy(wall.position);
    group.add(fringe);
  }
  return { cx, cz, rx: rx * 1.02, rz: rz * 1.02, top: cy + h, pts: pts.map((p) => ({ x: cx + p.x, y: cz + p.y })) };
}

function geo(pos, nrm, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingSphere();
  return g;
}

/** Đảo thứ tự đỉnh của mọi tam giác có mặt trước không quay theo hướng `out(p)`. */
function fixWinding(g, out) {
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const cr = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const mid = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    if (cr.dot(out(mid)) < 0) {
      for (const at of [p, n, t]) {
        const s = at.itemSize;
        for (let k = 0; k < s; k++) {
          const x = at.array[(i + 1) * s + k];
          at.array[(i + 1) * s + k] = at.array[(i + 2) * s + k];
          at.array[(i + 2) * s + k] = x;
        }
      }
    }
  }
}

/**
 * Bậc thềm nhiều tầng (octo_terrain terrace()). Cây thông và khóm cỏ trên mặt tầng đưa vào `sprites`.
 * Trả về danh sách dấu chân của mọi khối.
 */
export function terrace(group, sprites, cx, cy, cz, w, d, h, seed, tiers = 1, decorate = true, maxTreeZ = 99, out = []) {
  const r = rng(seed);
  out.push(blob(group, cx, cy, cz, w * 0.5, d * 0.5, h, seed, 0.08));
  const nb = 1 + Math.floor((w * d) / 30);
  for (let i = 0; i < Math.min(nb, 3); i++) {
    const ox = r.range(-0.3, 0.3) * w, oz = r.range(-0.32, -0.12) * d;
    out.push(blob(group, cx + ox, cy, cz + oz, w * r.range(0.22, 0.32), d * r.range(0.25, 0.4), h + r.range(-0.25, 0.12), seed + 31 * (i + 1), 0.1));
  }
  if (tiers > 1) {
    const c2x = cx + r.range(-0.12, 0.12) * w, c2z = cz + r.range(-0.1, 0) * d;
    terrace(group, sprites, c2x, cy + h, c2z, w * r.range(0.5, 0.62), d * r.range(0.45, 0.58), h * r.range(0.7, 1.0), seed + 17, tiers - 1, decorate, maxTreeZ, out);
  }
  if (decorate) {
    const topY = cy + h + 0.1;
    const nt = Math.floor((w * d) / 9) + 1;
    for (let i = 0; i < nt; i++) {
      if (r.f() < 0.35) continue;
      const px = cx + r.range(-0.38, 0.38) * w, pz = cz + r.range(-0.38, 0.32) * d;
      if (pz > maxTreeZ) continue;
      sprites.add(`hd2d/octo/pine_${r.int(0, 3)}.png`, px, topY, pz, r.range(0.02, 0.028), { foot: 2 });
    }
    for (let i = 0; i < Math.floor((w * d) / 4) + 2; i++) {
      const px = cx + r.range(-0.45, 0.45) * w, pz = cz + r.range(-0.4, 0.45) * d;
      sprites.add('hd2d/octo/grass_clump.png', px, topY, pz, r.range(0.022, 0.03), { foot: 1, shadow: false });
    }
  }
  return out;
}
