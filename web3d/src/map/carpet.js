// Các tấm trải khắp lục địa (cỏ nền, ảnh nhìn xa, tán rừng xa, đáy nước): chia ô 32 m rồi vẽ gộp, ô nào đất nhấp nhô thì lưới dày để uốn theo (engine/bend.js), ô phẳng chỉ là một hình vuông.
import * as THREE from 'three';
import { relief } from './relief.js';

const SIZE = 32, NEAR = 84, MID = 230;
/** Lưới ô vuông n x n, đường chéo như lưới của terrain.js; quanh mép có diềm thả xuống che khe giữa ô dày và ô thưa. */
function grid(n) {
  const pos = [], nrm = [], ix = [], w = n + 1, s = SIZE / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i * s, 0, j * s);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i; ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  if (n > 1) for (const [at, turn] of [[(i) => i, 0], [(i) => n * w + i, 1], [(i) => i * w, 1], [(i) => i * w + n, 0]]) for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1), c = pos.length / 3;
    for (const q of [a, b]) pos.push(pos[q * 3], -1.2, pos[q * 3 + 2]);
    ix.push(...(turn ? [a, c, b, b, c, c + 1] : [a, b, c, b, c + 1, c]));
  }
  for (let i = 0; i < pos.length / 3; i++) nrm.push(0, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(ix);
  return g;
}
const DENSE = [64, 16, 4, 1];
let shapes = null;
export const carpets = new Set();

export class Carpet {
  /** box: [x0, z0, x1, z1]; y: cao hơn mặt đất bao nhiêu; far: chỉ vẽ từ chừng này mét trở ra; look(mesh): đặt thêm thuộc tính cho lưới. */
  constructor(parent, [x0, z0, x1, z1], y, material, { far = 0, look } = {}) {
    Object.assign(this, { x0, z0, x1, z1, y, far, eye: { x: 1e9, z: 0, r: 0 } });
    shapes ??= DENSE.map(grid);
    material.defines = { ...material.defines, BEND_SOFT: 1 };
    this.nx = Math.ceil((x1 - x0) / SIZE); this.nz = Math.ceil((z1 - z0) / SIZE);
    this.group = new THREE.Group(); this.group.name = 'ground'; parent.add(this.group);
    this.ims = shapes.map((g) => { const m = new THREE.InstancedMesh(g, material, 64); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'ground'; look?.(m); this.group.add(m); return m; });
    carpets.add(this);
  }
  /** Ô nào nhấp nhô: 0 phẳng, 1 dốc êm, 2 có vách. */
  survey() {
    this.kind = new Uint8Array(this.nx * this.nz); this.version = relief.version;
    // hỏi relief.f chứ không hỏi relief.on: Kael đang trong nhà thì độ cao tạm tắt, mà bảng này còn dùng tiếp lúc ra ngoài
    if (relief.f) for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      this.kind[j * this.nx + i] = relief.rough(this.x0 + i * SIZE, this.z0 + j * SIZE, SIZE);
    }
  }
  /** Xếp lại các ô quanh (x, z), trong tầm r mét. all: kể cả tấm chỉ dành cho chỗ xa (chụp bản đồ). */
  lay(x, z, r, fine = true, all = false) {
    if (this.version !== relief.version) this.survey(); else if (Math.hypot(x - this.eye.x, z - this.eye.z) < 12 && Math.abs(r - this.eye.r) < r * 0.2 && fine === this.eye.fine && all === this.eye.all) return;
    this.eye = { x, z, r, fine, all };
    const list = [[], [], [], []], c = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v / SIZE)));
    for (let j = c(z - r - this.z0, this.nz); j <= c(z + r - this.z0, this.nz); j++) for (let i = c(x - r - this.x0, this.nx); i <= c(x + r - this.x0, this.nx); i++) {
      const X = this.x0 + i * SIZE, Z = this.z0 + j * SIZE, dx = Math.max(X - x, 0, x - X - SIZE), dz = Math.max(Z - z, 0, z - Z - SIZE), d = Math.max(dx, dz), k = this.kind[j * this.nx + i];
      if (this.far && !all && Math.max(Math.abs(X - x), Math.abs(X + SIZE - x), Math.abs(Z - z), Math.abs(Z + SIZE - z)) < this.far) continue;
      list[!k ? 3 : d < NEAR && fine ? 0 : d < MID ? 1 : 2].push(X, Z);
    }
    list.forEach((l, n) => {
      const m = this.ims[n], count = l.length / 2;
      if (count > m.instanceMatrix.count) { m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(count * 1.4) * 16), 16); m.dispose(); }
      const a = m.instanceMatrix.array;
      for (let i = 0; i < count; i++) { const o = i * 16; a[o] = a[o + 5] = a[o + 10] = a[o + 15] = 1; a[o + 12] = l[i * 2]; a[o + 13] = this.y; a[o + 14] = l[i * 2 + 1]; }
      m.instanceMatrix.needsUpdate = true; m.count = count; m.visible = count > 0;
    });
  }
  dispose() { carpets.delete(this); for (const m of this.ims) m.dispose(); }
}
/** Xếp lại mọi tấm quanh (x, z). */
export const layAll = (x, z, r, fine, all) => { for (const c of carpets) c.lay(x, z, r, fine, all); };
