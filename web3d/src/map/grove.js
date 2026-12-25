// Cây, đá đặt thêm trong bản đồ tự xây vẽ gộp bằng InstancedMesh, nên tô cả khu rừng vẫn nhẹ. Mỗi vật vẫn có obj riêng (rỗng) giữ vị trí.
import * as THREE from 'three';

const ROOM = 24;                                                    // cạnh một ô gộp (m), đủ nhỏ để ô ngoài khung hình khỏi vẽ
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

export class Grove {
  constructor(map) {
    const { group } = map;
    this.map = map;
    this.group = group;
    this.dirty = false;
    this.pool = new Map();
    const next = group.updateMatrixWorld;
    group.updateMatrixWorld = (f) => { if (this.dirty) this.sync(); next.call(group, f); };
  }
  /** Xếp lại các vật theo mẫu, ô đất và chiều lật (hình lật gương phải nằm riêng thì ánh sáng mới đúng). */
  sync() {
    this.dirty = false;
    this.map.near = null;                                            // lần tới WorldMap.gather() xếp lại vật gần, xa
    const cells = new Map();
    for (const o of this.map.objects) {
      if (!o.pre.inst) continue;
      const k = `${o.p}|${o.obj.scale.x < 0}|${Math.floor(o.x / ROOM)},${Math.floor(o.z / ROOM)}`;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(o);
    }
    for (const [k, list] of this.pool) if (!cells.has(k)) { for (const m of list) this.drop(m); this.pool.delete(k); }
    const A = new THREE.Matrix4(), inv = this.group.matrixWorld.clone().invert();
    for (const [k, list] of cells) {
      const flip = list[0].obj.scale.x < 0;
      let ms = this.pool.get(k);
      if (!ms || ms[0].instanceMatrix.count < list.length) {
        ms?.forEach((m) => this.drop(m));
        this.pool.set(k, ms = list[0].pre.inst.map(({ g, src }) => {
          const m = new THREE.InstancedMesh(g, src.material, Math.ceil(list.length * 1.5) + 4);
          m.castShadow = src.castShadow; m.receiveShadow = src.receiveShadow; m.renderOrder = src.renderOrder;
          if (src.customDepthMaterial) m.customDepthMaterial = src.customDepthMaterial;
          m.matrixAutoUpdate = false;
          if (flip) m.matrix.copy(MIRROR);
          this.group.add(m);
          return m;
        }));
        ms.x = (Math.floor(list[0].x / ROOM) + 0.5) * ROOM; ms.z = (Math.floor(list[0].z / ROOM) + 0.5) * ROOM;
      }
      ms.forEach((m, j) => {
        const { M } = list[0].pre.inst[j];
        m.count = list.length;
        list.forEach((o, i) => { o.at = [ms, i]; if (o.cut) { m.setMatrixAt(i, ZERO); return; } A.multiplyMatrices(inv, o.obj.matrixWorld); if (M) A.multiply(M); if (flip) A.premultiply(MIRROR); m.setMatrixAt(i, A); });
        m.instanceMatrix.needsUpdate = true;
        m.computeBoundingSphere();
      });
    }
  }
  /** Chỉ giữ trong cảnh những ô cách p dưới far mét. */
  gather(p, far) {
    for (const ms of this.pool.values()) {
      const on = Math.hypot(ms.x - p.x, ms.z - p.z) < far;
      if (on !== (ms[0].parent === this.group)) for (const m of ms) if (on) this.group.add(m); else this.group.remove(m);
    }
  }
  /** Ẩn / hiện một vật (bụi cỏ bị chém) mà không phải xếp lại cả rừng. */
  hide(o, off) {
    o.cut = off;
    if (!off || this.dirty || !o.at) { this.dirty = true; return; }
    for (const m of o.at[0]) { m.setMatrixAt(o.at[1], ZERO); m.instanceMatrix.needsUpdate = true; }
  }
  drop(m) { this.group.remove(m); m.dispose(); }
}
