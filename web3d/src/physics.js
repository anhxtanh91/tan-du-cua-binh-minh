// Va chạm cho thế giới nướng từ Godot: gộp mọi StaticBody (hộp, trụ, lưới tam giác) thành một lưới có BVH.
// Mặt đất = tia chiếu xuống; vách/hàng rào = quả cầu ngang hông Kael chạm tam giác. Kael tự rơi xuống tầng thấp
// (vách tầng dừng 0.3 m dưới mặt tầng như bản Godot) nhưng không leo lên được chỗ cao hơn 0.3 m.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const STEP = 0.3;

export class Physics {
  constructor(colliders, bin) {
    const geos = [];
    for (const { n, M } of colliders) {
      let g = null;
      if (n.box) g = new THREE.BoxGeometry(n.box[0], n.box[1], n.box[2]);
      else if (n.cyl) g = new THREE.CylinderGeometry(n.cyl[0], n.cyl[0], n.cyl[1], 12);
      else if (n.sph) g = new THREE.SphereGeometry(n.sph, 10, 8);
      else if (n.faces) {
        const f = new Float32Array(bin, n.faces[0], n.faces[1] / 4);
        g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(f.slice(), 3));
      } else continue;
      if (g.index) g = g.toNonIndexed();
      for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
      g.applyMatrix4(M);
      geos.push(g);
    }
    this.geo = mergeGeometries(geos, false);
    this.bvh = new MeshBVH(this.geo);
    this.ray = new THREE.Ray();
    this.down = new THREE.Vector3(0, -1, 0);
    this.sphere = new THREE.Sphere(new THREE.Vector3(), 0.24);
    this.curY = 0;
    this.side = THREE.DoubleSide;
  }

  /** Độ cao mặt đất dưới (x,z) bắt đầu dò từ y + from. null nếu không có gì trong 40 m. */
  groundAt(x, z, y, from = STEP + 0.1) {
    this.ray.origin.set(x, y + from, z);
    this.ray.direction.copy(this.down);
    const hit = this.bvh.raycastFirst(this.ray, this.side, 0, 40);
    return hit ? hit.point.y : null;
  }

  /** Có chắn ở (x,z) với độ cao hiện tại curY không (vách, hàng rào, bậc quá cao). */
  blocked(p) {
    const h = this.groundAt(p.x, p.y, this.curY);
    if (h === null) return true;
    this.sphere.center.set(p.x, this.curY + 0.75, p.y);
    if (this.bvh.intersectsSphere(this.sphere)) return true;
    this.sphere.center.y = this.curY + 1.3;
    return this.bvh.intersectsSphere(this.sphere);
  }

  /** Mặt đất để Kael đứng (có thể thấp hơn nhiều: rơi xuống). */
  height(p) {
    const h = this.groundAt(p.x, p.y, this.curY);
    return h === null ? this.curY : h;
  }
}
