// Mọi mặt nước câu cá được: suối có sẵn trong bản đồ và suối, hồ vẽ thêm bằng chế độ xây dựng.
import * as THREE from 'three';
import { CELL } from '../map/terrain.js';
import { LAND } from '../map/frontier.js';

const REACH = 2.3;                 // tầm quăng câu theo phương ngang
const LOW = 5, HIGH = 0.6;         // mặt nước thấp hơn / cao hơn chân Kael nhiều nhất bao nhiêu
const SPRING = -30;                 // sông ở phía bắc mốc z này là khúc đầu nguồn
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

  /** Loại nước vẽ thêm tại một điểm: s sông, n thượng nguồn trên núi phía bắc, c cửa sông (nước lợ), b biển. */
  kind(x, z) {
    if (x < LAND.x0) return 'b';
    const T = this.terrain, ix = Math.floor(x / CELL), iz = Math.floor(z / CELL);
    let salt = 0;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      if (T.get(ix + i, iz + j)?.q !== undefined) return 'b';
      salt = Math.max(salt, T.brine(ix + i, iz + j)[0]);
    }
    return salt > 0.02 ? 'c' : z < SPRING ? 'n' : 's';
  }

  /** Mặt nước gần nhất trong tầm câu: {d, zone, x, y, z} (zone rỗng nếu là nước vẽ thêm) hoặc null. */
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
      if (e && !e.wet) continue; // khúc suối này đã bị lấp
      best = { d, zone, x: c.x, y: c.y, z: c.z };
    }
    for (const r of RINGS) {
      if (best && best.d <= r) break;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, e = this.terrain.sample(x, z);
        if (e?.wet && ok(e.lev)) { best = { d: r, zone: '', x, y: e.lev, z }; break; }
      }
    }
    return this.hit = best;
  }
}
