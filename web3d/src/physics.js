// Va chạm cho thế giới nướng từ Godot: gộp mọi StaticBody (hộp, trụ, lưới tam giác) thành một lưới có BVH.
// Mặt đất = tia chiếu xuống; vách/hàng rào = quả cầu ngang hông Kael chạm tam giác. Kael tự rơi xuống tầng thấp
// (vách tầng dừng 0.3 m dưới mặt tầng như bản Godot) nhưng không leo lên được chỗ cao hơn 0.3 m.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { relief } from './map/relief.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const STEP = 0.3;

/** Gộp các hình va chạm thành một lưới; ranges[i] là đoạn đỉnh của colliders[i]. */
export function colliderGeometry(colliders, bin, ranges = []) {
  const geos = [];
  let at = 0;
  for (const { n, M } of colliders) {
    let g = null;
    if (n.box) g = new THREE.BoxGeometry(n.box[0], n.box[1], n.box[2]);
    else if (n.cyl) g = new THREE.CylinderGeometry(n.cyl[0], n.cyl[0], n.cyl[1], 12);
    else if (n.sph) g = new THREE.SphereGeometry(n.sph, 10, 8);
    else if (n.faces) {
      const f = new Float32Array(bin, n.faces[0], n.faces[1] / 4);
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(f.slice(), 3));
    } else { ranges.push([0, 0]); continue; }
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.applyMatrix4(M);
    ranges.push([at, g.attributes.position.count]);
    at += g.attributes.position.count;
    geos.push(g);
  }
  return geos.length ? mergeGeometries(geos, false) : null;
}

export class Physics {
  constructor(colliders, bin) {
    this.colliders = colliders;
    this.ranges = [];
    this.geo = colliderGeometry(colliders, bin, this.ranges);
    this.bvh = new MeshBVH(this.geo);
    this.ray = new THREE.Ray();
    this.down = new THREE.Vector3(0, -1, 0);
    this.sphere = new THREE.Sphere(new THREE.Vector3(), 0.24);
    this.curY = 0;
    this.side = THREE.DoubleSide;
    /** Hộp động: mảng {inv: ma trận nghịch đảo, half: nửa kích thước, m} do cảnh cập nhật mỗi khung hình. */
    this.boxes = [];
    // khối chắn lòng suối để riêng: có cầu bắc qua hoặc đã lấp đất thì thôi chắn
    const banks = colliders.map(({ n }, i) => (/\/(CreekBanks|stream_blockers)\//.test(n.path) && n.box ? i : -1)).filter((i) => i >= 0);
    if (banks.length) {
      this.water = new MeshBVH(colliderGeometry(banks.map((i) => colliders[i]), bin));
      this.setRemoved(banks, true);
    }
    /** Bản đồ tự xây (map/worldMap.js): đất đắp, nước đào, vật đặt thêm. */
    this.map = null;
    /** Các thành phố đứng trong bản đồ (map/townsite.js): thềm phố, tường nhà. */
    this.towns = null;
    this.v = new THREE.Vector3();
    this.d = new THREE.Vector3();
  }

  /** Quả cầu chạm hộp động nào không. */
  hitsBox(c, r) {
    for (const b of this.boxes) {
      const v = this.v.copy(c).applyMatrix4(b.inv), h = b.half;
      const x = Math.max(0, Math.abs(v.x) - h.x), y = Math.max(0, Math.abs(v.y) - h.y), z = Math.max(0, Math.abs(v.z) - h.z);
      if (x * x + y * y + z * z < r * r) return true;
    }
    return false;
  }

  /** Mặt trên cao nhất của hộp động dưới (x, z), tính từ độ cao y. */
  boxTop(x, z, y) {
    let best = null;
    for (const b of this.boxes) {
      const o = this.v.set(x, y, z).applyMatrix4(b.inv), d = this.d.set(0, -1, 0).transformDirection(b.inv), h = b.half;
      let t0 = 0, t1 = 40;
      for (const k of ['x', 'y', 'z']) {
        if (Math.abs(d[k]) < 1e-6) { if (Math.abs(o[k]) > h[k]) t1 = -1; continue; }
        const a = (-h[k] - o[k]) / d[k], c = (h[k] - o[k]) / d[k];
        t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
      }
      if (t1 >= t0 && t0 > 0 && (best === null || y - t0 > best)) best = y - t0;
    }
    return best;
  }

  /** Độ cao mặt đất dưới (x,z) bắt đầu dò từ y + from. null nếu không có gì trong 40 m. */
  groundAt(x, z, y, from = STEP + 0.1) {
    this.ray.origin.set(x, y + from, z);
    this.ray.direction.copy(this.down);
    const hit = this.bvh.raycastFirst(this.ray, this.side, 0, 40);
    const b = this.boxes.length ? this.boxTop(x, z, y + from) : null;
    const g = !hit ? b : b === null ? hit.point.y : Math.max(b, hit.point.y);
    const h = this.map ? this.map.groundAt(x, z, y + from, g) : g, t = this.towns?.floor(x, z) ?? null;
    return t !== null && t <= y + from && (h === null || t > h) ? t : h;
  }

  /** Có chắn ở (x,z) với độ cao hiện tại curY không (vách, hàng rào, bậc quá cao). */
  blocked(p) {
    if (relief.on && relief.steep(p.x, p.y)) return true;      // vách đất (map/relief.js)
    if (this.towns?.blocked(p.x, p.y, this.curY)) return true;
    const h = this.groundAt(p.x, p.y, this.curY);
    if (h === null || h - this.curY > STEP || this.map?.blocked(p.x, p.y, this.curY, h)) return true;
    // bãi biển, cầu cảng thấp hơn mặt đất cũ (y = 0) còn nằm trong lưới gốc: dò lưới gốc từ trên mặt đó. Nhà, hầm nằm dưới -40 thì không, kẻo vướng đồ vật trên mặt đất
    const lift = this.curY < -0.4 && this.curY > -30 && this.map?.terrain.sample(p.x, p.y) ? -0.4 - this.curY : 0;
    const base = Math.max(this.curY, h);
    this.sphere.center.set(p.x, base + 0.56, p.y);
    if (this.touches(this.sphere, lift)) return true;
    this.sphere.center.y = base + 0.92;
    if (this.touches(this.sphere, lift)) return true;
    this.sphere.center.y = base + 1.3;
    return this.touches(this.sphere, lift);
  }
  /** Khối đứng yên của bản đồ gốc; lift: nâng chỗ dò lên chừng ấy. */
  solidAt(s, lift) { s.center.y += lift; const hit = this.bvh.intersectsSphere(s); s.center.y -= lift; return hit; }
  touches(s, lift = 0) {
    return this.solidAt(s, lift) || (this.water?.intersectsSphere(s) && !this.map?.dry(s.center)) || this.hitsBox(s.center, s.radius) || !!this.map?.touches(s);
  }

  /** Bỏ va chạm của các collider thứ i (vật bị xoá trong chế độ xây dựng), hoặc trả lại. */
  setRemoved(list, off) {
    const a = this.geo.attributes.position;
    this.full ??= a.array.slice();
    for (const i of list) {
      const [at, c] = this.ranges[i];
      if (off) for (let k = at; k < at + c; k++) a.setXYZ(k, 0, -500, 0);
      else a.array.set(this.full.subarray(at * 3, (at + c) * 3), at * 3);
    }
    if (!list.length) return;
    if (this.held) this.late = true; else this.bvh.refit();
  }
  /** Bỏ, trả nhiều vật một lượt thì chỉ sắp lại cây va chạm một lần. */
  batch(f) {
    this.held = true;
    try { f(); } finally { this.held = false; if (this.late) { this.late = false; this.bvh.refit(); } }
  }

  /** Mặt đất để Kael đứng (có thể thấp hơn nhiều: rơi xuống). */
  height(p) {
    const h = this.groundAt(p.x, p.y, this.curY);
    return h === null ? this.curY : h;
  }
}
