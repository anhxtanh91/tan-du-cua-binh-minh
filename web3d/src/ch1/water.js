// Mọi mặt nước câu cá được: suối có sẵn trong bản đồ và suối, hồ vẽ thêm bằng chế độ xây dựng.
import * as THREE from 'three';
import { CELL } from '../map/terrain.js';
import { LAND } from '../map/frontier.js';

const REACH = 1.2;                 // đứng cách mép nước nhìn thấy được nhiều nhất bao xa thì mới câu
const LOW = 3.3, HIGH = 0.6;       // mặt nước thấp hơn / cao hơn chân Kael nhiều nhất bao nhiêu (suối rừng nằm dưới khe sâu 3.1 m)
const OUT = [0.7, 0.35, 0];        // phao rơi cách mép nước chừng này; suối hẹp thì gần hơn
const SPRING = -30;                 // sông ở phía bắc mốc z này là khúc đầu nguồn
const RINGS = [0.2, 0.4, 0.6, 0.8, 1, REACH], TURNS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);

export class Water {
  constructor(world, terrain, physics) {
    this.terrain = terrain;
    this.physics = physics;
    this.rod = new THREE.Sphere(new THREE.Vector3(), 0.1);
    this.tris = [];
    const { nodes, meshes, materials } = world.d;
    for (const n of nodes) {
      if (n.t !== 'mesh' || n.hidden) continue;
      const mats = [n.mo, ...(n.so || []), ...meshes[n.mesh].surfs.map((s) => s.mat)];
      if (!mats.some((i) => materials[i]?.shader === 'stream_water.gdshader')) continue;
      for (const { attributes: { position: p }, index: ix } of world.worldGeos(n)) for (let k = 0; k < ix.count; k += 3) {
        const t = new THREE.Triangle(...[0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(k + i))));
        if (Math.abs(t.getNormal(new THREE.Vector3()).y) < 0.9) continue; // thác đổ thì không câu
        this.tris.push({ t, box: new THREE.Box3().setFromPoints([t.a, t.b, t.c]).expandByScalar(REACH + OUT[0]), zone: n.zone });
      }
    }
    this.at = new THREE.Vector3(1e9, 0, 0);
    this.q = new THREE.Vector3();
    this.c = new THREE.Vector3();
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

  /** Mặt nước tại (x, z): {y, zone} (zone rỗng nếu là nước vẽ thêm) hoặc null. */
  level(x, z, tris) {
    const e = this.terrain.sample(x, z);
    if (e) return e.wet ? { y: e.lev, zone: '' } : null; // chỗ đã sửa đất thì theo đất, khúc suối cũ ở đó coi như đã lấp
    for (const { t, zone } of tris) {
      const c = t.closestPointToPoint(this.q.set(x, t.a.y, z), this.c);
      if (Math.hypot(c.x - x, c.z - z) < 0.02) return { y: c.y, zone };
    }
    return null;
  }

  /** Nước vẽ đè lên suối làng, suối rừng cũ thì vẫn là suối ấy (cá riêng của từng suối), không phải sông. */
  creek(x, z) { return 'sn'.includes(this.kind(x, z)) ? this.tris.find(({ box: { min, max } }) => x > min.x - 4 && x < max.x + 4 && z > min.z - 4 && z < max.z + 4)?.zone ?? '' : ''; }

  /** Như level() nhưng chỉ tính nước nhìn thấy được từ chỗ p: không bị bờ, sàn phố, ván cầu che ở trên. */
  open(p, x, z, tris) {
    const w = this.level(x, z, tris);
    if (!w || p.y - w.y > LOW || w.y - p.y > HIGH) return null;
    const g = this.physics.groundAt(x, z, p.y, 0.5);
    return g === null || g < w.y - 0.02 ? w : null;
  }

  /** Từ p vung cần tới (x, z) không vướng tường, hàng rào, thân cây, vách đất. */
  clear(p, x, z) {
    const P = this.physics, n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.2);
    for (let i = 1; i <= n; i++) {
      const c = this.rod.center.set(p.x + ((x - p.x) * i) / n, p.y + 1, p.z + ((z - p.z) * i) / n), g = P.groundAt(c.x, c.z, p.y, 1.6);
      if ((g !== null && g > p.y + 0.6) || P.solidAt(this.rod, 0) || P.hitsBox(c, this.rod.radius) || P.map?.touches(this.rod)) return false;
    }
    return true;
  }

  /** Mép nước gần nhất mà từ p thả được cần: {d, zone, x, y, z, sx, sz} (sx, sz: chỗ phao rơi) hoặc null. */
  near(p) {
    if (this.at.distanceToSquared(p) < 1e-4 && this.version === this.terrain.version) return this.hit;
    this.at.set(p.x, p.y, p.z);
    this.version = this.terrain.version;
    this.hit = null;
    const tris = this.tris.filter(({ box: { min, max } }) => p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z);
    for (const d of RINGS) for (const [dx, dz] of TURNS) {
      const x = p.x + dx * d, z = p.z + dz * d, w = this.open(p, x, z, tris);
      if (!w) continue;
      const zone = w.zone || this.creek(x, z), k = OUT.find((o) => o === 0 || this.open(p, x + dx * o, z + dz * o, tris)), sx = x + dx * k, sz = z + dz * k;
      if (this.clear(p, sx, sz)) return this.hit = { d, zone, x, y: w.y, z, sx, sz };
    }
    return null;
  }
}
