// Tên của cung thủ Elf: mũi tên sáng bay vòng cung, cắm lại một lát rồi tan. Vẽ một lượt bằng instancing nên bắn hàng trăm mũi cùng lúc vẫn nhẹ.
import * as THREE from 'three';

const MAX = 900, D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), NONE = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();

export class Arrows {
  constructor(parent) {
    this.list = []; this.free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
    const m = this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 0.95), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }), MAX);
    m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, NONE); m.setColorAt(i, C.set('#bfe8ff')); }
    parent.add(m);
  }
  /** Bắn từ a tới b {x, y, z} trong T giây, vòng cao lift mét, chờ wait giây; hit(b) khi chạm. */
  shoot(a, b, { T = 0.5, lift = 0.6, wait = 0, stick = 1.6, col = '#bfe8ff', k = 1, hit = null } = {}) {
    const i = this.free.pop(); if (i === undefined) { hit?.(b); return; }
    this.mesh.setColorAt(i, C.set(col)); this.mesh.instanceColor.needsUpdate = true;
    this.list.push({ i, a: { ...a }, b: { ...b }, T, lift, t: -wait, stick, k, hit });
  }
  update(dt) {
    if (!this.list.length) return;
    for (const s of this.list) {
      s.t += dt; if (s.t < 0) continue;
      const u = Math.min(1, s.t / s.T), { a, b } = s;
      if (u >= 1 && !s.done) { s.done = true; s.hit?.(b); }
      if (s.t > s.T + s.stick) { s.dead = true; this.mesh.setMatrixAt(s.i, NONE); this.free.push(s.i); continue; }
      P.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * s.lift, a.z + (b.z - a.z) * u);
      D.set(b.x - a.x, b.y - a.y + Math.cos(u * Math.PI) * Math.PI * s.lift, b.z - a.z).normalize();
      const fade = s.done ? Math.min(1, (s.T + s.stick - s.t) * 3) : 1;
      this.mesh.setMatrixAt(s.i, M.compose(P, Q.setFromUnitVectors(Z, D), S.set(s.k * fade, s.k * fade, s.k)));
    }
    this.list = this.list.filter((s) => !s.dead); this.mesh.instanceMatrix.needsUpdate = true;
  }
  clear() { for (const s of this.list) { this.mesh.setMatrixAt(s.i, NONE); this.free.push(s.i); } this.list = []; this.mesh.instanceMatrix.needsUpdate = true; }
}
