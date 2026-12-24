// Mọi mặt nước câu cá được: suối có sẵn trong bản đồ và suối, hồ vẽ thêm bằng chế độ xây dựng.
import * as THREE from 'three';

const REACH = 2.3;                 // tầm quăng câu theo phương ngang
const LOW = 5, HIGH = 0.6;         // mặt nước thấp hơn / cao hơn chân Kael nhiều nhất bao nhiêu
const RINGS = [0.6, 1.2, 1.8, REACH];

export class Water {
  constructor(world, terrain) {
    this.terrain = terrain;
    this.tris = [];
    const { nodes, meshes, materials } = world.d;
    for (const n of nodes) {
      if (n.t !== 'mesh' || n.hidden) continue;
      const mats = [n.mo, ...(n.so || []), ...meshes[n.mesh].surfs.map((s) => s.mat)];
      if (!mats.some((i) => materials[i]?.shader === 'stream_water.gdshader')) continue;
      for (const { attributes: { position: p }, index: ix } of world.worldGeos(n)) for (let k = 0; k < ix.count; k += 3) {
        const t = new THREE.Triangle(...[0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(k + i))));
        if (Math.abs(t.getNormal(new THREE.Vector3()).y) < 0.9) continue; // thác đổ thì không câu
        this.tris.push({ t, box: new THREE.Box3().setFromPoints([t.a, t.b, t.c]).expandByScalar(REACH), zone: n.zone });
      }
    }
    this.at = new THREE.Vector3(1e9, 0, 0);
    this.hit = null;
  }

  /** Mặt nước gần nhất trong tầm câu: {d, zone} (zone rỗng nếu là nước vẽ thêm) hoặc null. */
  near(p) {
    if (this.at.distanceToSquared(p) < 1e-4 && this.version === this.terrain.version) return this.hit;
    this.at.set(p.x, p.y, p.z);
    this.version = this.terrain.version;
    let best = null;
    const q = new THREE.Vector3(), c = new THREE.Vector3();
    const ok = (y) => p.y - y < LOW && y - p.y < HIGH;
    for (const { t, box, zone } of this.tris) {
      if (p.x < box.min.x || p.x > box.max.x || p.z < box.min.z || p.z > box.max.z) continue;
      t.closestPointToPoint(q.set(p.x, t.a.y, p.z), c);
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d > REACH || !ok(c.y) || (best && d >= best.d)) continue;
      const e = this.terrain.sample(c.x, c.z);
      if (e && e.y > c.y) continue; // khúc suối này đã bị lấp
      best = { d, zone };
    }
    for (const r of RINGS) {
      if (best && best.d <= r) break;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, e = this.terrain.sample(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r);
        if (e?.wet && ok(e.b)) { best = { d: r, zone: '' }; break; }
      }
    }
    return this.hit = best;
  }
}
