// Máu của trùm: giọt bắn ra theo nhát chém, rơi xuống thành vệt trên đất, và vũng loang dần dưới xác.
// Mỗi loài một chất: người và thú chảy máu đỏ, tượng đá chỉ văng mảnh vụn, cây ứa nhựa... (TONES).
import * as THREE from 'three';

/** meat: thịt ở mặt cắt (hai sắc); rim: viền mặt cắt; bone: xương hoặc lõi; drop: màu giọt; pool: màu vũng (không có thì không đọng vũng). */
export const TONES = {
  máu: { meat: ['#a8202a', '#7e1119'], rim: '#3f060c', bone: '#e9dcc0', drop: ['#8c0d15', '#64080f', '#a8161d'], pool: ['#6d0a12', '#8d1019'] },
  đá: { meat: ['#8b8f98', '#6a6e78'], rim: '#33363f', bone: '#9fe6f2', drop: ['#7d818b', '#5b5f69', '#a5a9b2'] },
  nhựa: { meat: ['#c2a27a', '#9a7a55'], rim: '#4a2a12', bone: '#f0cf8c', drop: ['#7a3f10', '#a9641c', '#54290a'], pool: ['#4a240a', '#6b3810'] },
  bùn: { meat: ['#6b6a3c', '#4b4c2a'], rim: '#1f2412', bone: '#d6dcae', drop: ['#46591f', '#303f18', '#66782f'], pool: ['#2b4413', '#3d5e1b'] },
  nước: { meat: ['#2f8fa8', '#1f6c86'], rim: '#0b3042', bone: '#dff6f4', drop: ['#2fa3bd', '#1c7390', '#7ddcea'], pool: ['#17596f', '#23788f'] },
  hồn: { meat: ['#b9a6ee', '#8a74cf'], rim: '#3d2c74', bone: '#ffffff', drop: ['#a792ea', '#7c66c8', '#dcd2ff'] },
  quỷ: { meat: ['#6a2590', '#451268'], rim: '#1c062c', bone: '#ffd9ff', drop: ['#571480', '#370a58', '#8a35b4'], pool: ['#2f0a4c', '#4a1272'] },
  ong: { meat: ['#c9b63a', '#9c8a22'], rim: '#4a3d0c', bone: '#f6efb4', drop: ['#b9b02c', '#8b8420', '#e2da62'], pool: ['#6f6a18', '#8d8722'] },
  cua: { meat: ['#e6d3c4', '#c3a99a'], rim: '#4c3a44', bone: '#ffffff', drop: ['#3f6fb4', '#2b4f8a', '#6d9bdc'], pool: ['#23406f', '#30558f'] },
};

const MAX = 900, rnd = (a, b) => a + Math.random() * (b - a), O = new THREE.Object3D(), FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);

export class Blood {
  /** at: chân trùm (độ cao mặt đất lấy theo đây); tone: khoá của TONES; lit: cảnh có ánh đèn thì máu cũng ăn đèn. */
  constructor(scene, at, tone, lit) {
    Object.assign(this, { scene, at, tone: TONES[tone] ?? TONES.máu, lit, drops: [], pools: [], next: 0 });
    const mat = this.paint({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const m = this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, MAX);
    m.frustumCulled = false; m.name = 'máu';
    O.scale.setScalar(0); O.updateMatrix();
    const c = new THREE.Color();
    for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, O.matrix); m.setColorAt(i, c.set(this.tone.drop[i % 3])); }
    scene.add(m);
  }
  paint(o) { return new (this.lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ side: THREE.DoubleSide, ...o }); }

  /** Phun n giọt từ p theo hướng dir, mạnh pow (m/s), toè spread; wait: rải trong bao nhiêu giây. */
  spray(p, dir, n, pow, spread = 0.5, wait = 0) {
    // từng tia: các giọt cùng hướng, nhanh chậm khác nhau nên kéo thành sợi; giọt càng nhanh càng nhỏ
    for (let i = 0, v, w; i < n; i++) {
      if (i % 9 === 0) { v = dir.clone().normalize().add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(spread)).multiplyScalar(pow * rnd(0.5, 1.1)); w = rnd(0, wait); }
      const k = 1 - (i % 9) * 0.075, j = 0.05 * pow;
      this.drops[this.next++ % MAX] = { p: p.clone(), v: v.clone().multiplyScalar(k).add(new THREE.Vector3(rnd(-j, j), rnd(-j, j), rnd(-j, j))), s: rnd(0.018, 0.034) * (1.9 - k) + (Math.random() < 0.08 ? 0.03 : 0), wait: w + (1 - k) * 0.06, down: false };
    }
  }
  /** Vũng loang ra quanh (x, z), rộng nhất r mét, bắt đầu sau wait giây. */
  pool(x, z, r, wait) {
    if (!this.tone.pool) return;
    // độ đậm giảm dần từ tâm ra mép lồi lõm; hạ ngưỡng alphaTest thì vũng loang ra mà điểm ảnh vẫn to như cũ
    const W = Math.max(8, Math.round((r * 2) / 0.05)), d = new Uint8Array(W * W * 4), cols = this.tone.pool.map((c) => new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace)), a = [2, 3, 5, 7].map((k) => [k, rnd(0, 6.3), rnd(0.05, 0.16)]);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const u = ((i + 0.5) / W) * 2 - 1, v = ((j + 0.5) / W) * 2 - 1, t = Math.atan2(v, u), e = a.reduce((s, [k, f, m]) => s + m * Math.sin(k * t + f), 0.8), c = cols[Math.sin(i * 0.7 + a[0][1]) + Math.sin(j * 1.3 + a[1][1]) > 1.1 ? 1 : 0], q = (j * W + i) * 4;
      d[q] = c.r * 255; d[q + 1] = c.g * 255; d[q + 2] = c.b * 255; d[q + 3] = 255 * Math.max(0, 1 - Math.hypot(u, v) / e);
    }
    const t = new THREE.DataTexture(d, W, W);
    t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.3), this.paint({ map: t, alphaTest: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, this.at.y + 0.03 + this.pools.length * 0.004, z); m.visible = false; m.name = 'vũng máu';
    this.scene.add(m);
    this.pools.push({ m, t: -wait });
  }
  update(dt) {
    for (const o of this.pools) if (o.t < 4) { o.t += dt; o.m.visible = o.t > 0; o.m.material.alphaTest = 0.02 + 0.98 * (1 - Math.min(1, Math.max(0, o.t) / 4)) ** 3; }
    let moved = false;
    this.drops.forEach((d, i) => {
      if (d.down) return;
      moved = true;
      if ((d.wait -= dt) > 0) { O.scale.setScalar(0); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); return; }
      d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt);
      const g = this.at.y + 0.045 + (i % 40) * 0.0004;
      if (d.p.y <= g && d.v.y < 0) { // chạm đất: bẹt ra thành vệt dài theo hướng bay
        d.down = true; d.p.y = g;
        O.quaternion.copy(FLAT).multiply(Q.setFromAxisAngle(Z, Math.atan2(-d.v.z, d.v.x)));
        O.scale.set(d.s * (1.8 + Math.min(3, Math.hypot(d.v.x, d.v.z) * 0.7)), d.s * 1.7, 1);
      } else {
        O.quaternion.setFromAxisAngle(Z, Math.atan2(d.v.y, d.v.x));
        O.scale.set(d.s * (1 + Math.min(3.5, d.v.length() * 0.7)), d.s, 1);
      }
      O.position.copy(d.p); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix);
    });
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** Nhạt dần: a từ 1 về 0. */
  fade(a) { for (const { material: m } of [this.mesh, ...this.pools.map((p) => p.m)]) { if (!m.transparent) { m.transparent = true; m.depthWrite = false; m.needsUpdate = true; } m.opacity = a; if (m.map) m.alphaTest = 0.02 * a; } }
  free() {
    this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose();
    for (const { m } of this.pools) { this.scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); }
  }
}
