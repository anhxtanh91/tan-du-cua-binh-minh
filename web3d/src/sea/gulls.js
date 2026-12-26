// Đàn hải âu ngoài khơi: lượn vòng, bay ngang thành hình chữ V, bám theo đuôi tàu, đậu bập bềnh trên nước và vỗ cánh bay lên khi tàu tới gần. Mỗi con có bóng in trên mặt biển.
import * as THREE from 'three';
import { seaShot } from '../engine/audio.js';
import { shoreAt } from './islands.js';

const { sin, cos, random: rnd, min, max, hypot, atan2 } = Math, TAU = Math.PI * 2;
let model;
/** Một con chim đầu quay về +x, sải cánh theo z; thuộc tính wing: xa thân bao nhiêu, dùng để vỗ cánh. */
function shape() {
  if (model) return model;
  const p = [], c = [], w = [], tri = (a, b, d, col) => { for (const q of [a, b, d]) { p.push(...q); c.push(...col); w.push(0); } };
  const white = [0.95, 0.96, 0.95], grey = [0.5, 0.56, 0.62], pale = [0.74, 0.78, 0.81], tip = [0.05, 0.05, 0.06], beak = [0.95, 0.5, 0.05];
  // thân: các vòng dọc theo x
  const ring = [[0.62, 0.02], [0.5, 0.09], [0.34, 0.1], [0.12, 0.15], [-0.18, 0.14], [-0.42, 0.07], [-0.52, 0.03]], at = ([x, r], i) => [x, cos((i / 6) * TAU) * r + (x > 0.3 ? 0.05 : 0), sin((i / 6) * TAU) * r];
  for (let n = 0; n < ring.length - 1; n++) for (let i = 0; i < 6; i++) { const a = at(ring[n], i), b = at(ring[n + 1], i), d = at(ring[n], i + 1), e = at(ring[n + 1], i + 1); tri(a, b, d, white); tri(d, b, e, white); }
  tri([0.6, 0.09, 0.035], [0.6, 0.09, -0.035], [0.78, 0.04, 0], beak); tri([0.6, 0.02, 0.03], [0.6, 0.02, -0.03], [0.78, 0.04, 0], beak);
  tri([-0.4, 0.03, 0.05], [-0.4, 0.03, -0.05], [-0.8, 0.02, 0.16], white); tri([-0.4, 0.03, -0.05], [-0.8, 0.02, -0.16], [-0.8, 0.02, 0.16], white);
  // cánh: mép trước, mép sau theo từng khúc
  const rib = [[0.08, 0.27, -0.2], [0.6, 0.36, -0.12], [1.05, 0.2, -0.17], [1.42, -0.02, -0.24], [1.72, -0.26, -0.3]];
  for (const s of [-1, 1]) for (let n = 0; n < 4; n++) {
    const [z0, a0, b0] = rib[n], [z1, a1, b1] = rib[n + 1], m0 = a0 + (b0 - a0) * 0.68, m1 = a1 + (b1 - a1) * 0.68;
    for (const [f0, f1, g0, g1, col] of [[a0, a1, m0, m1, n === 3 ? tip : grey], [m0, m1, b0, b1, n === 3 ? tip : n === 2 ? pale : white]]) {
      const k = p.length / 3; tri([f0, 0.08, z0 * s], [g0, 0.08, z0 * s], [f1, 0.08, z1 * s], col); tri([f1, 0.08, z1 * s], [g0, 0.08, z0 * s], [g1, 0.08, z1 * s], col);
      for (let i = k; i < p.length / 3; i++) w[i] = max(0, Math.abs(p[i * 3 + 2]) - 0.08);
    }
  }
  const g = model = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1));
  g.computeVertexNormals();
  return g;
}
/** flap: góc gốc cánh, trễ: góc đầu cánh, fold: 0 xoè … 1 xếp cánh khi đậu. */
const bend = (m) => {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; attribute vec3 beatv;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float e = sign(position.z), inner = min(wing, 0.55), outer = max(wing - 0.55, 0.0); transformed.y += sin(beatv.x) * inner + sin(beatv.y) * outer; transformed.z = position.z - e * (wing * beatv.z * 0.93 + (1.0 - cos(beatv.y)) * outer * 0.6); transformed.x -= outer * beatv.z * 0.35; }'); };
  return m;
};

export class Gulls {
  constructor(scene, n = 46) {
    const geo = shape().clone(); this.beat = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('beatv', this.beat);
    this.mesh = new THREE.InstancedMesh(geo, bend(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x30363a })), n);
    this.dark = new THREE.InstancedMesh(geo, bend(new THREE.MeshBasicMaterial({ color: 0x010a12, side: THREE.DoubleSide, transparent: true, opacity: 0.34, depthWrite: false })), n);
    for (const m of [this.mesh, this.dark]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
    this.dark.renderOrder = 3;
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YZX'; this.birds = []; this.cry = 3;
    const add = (kind, o) => this.birds.push({ kind, x: 0, y: 14, z: 0, h: 0, roll: 0, t: rnd() * 9, s: 1.35 + rnd() * 0.35, fold: 0, new: true, ...o });
    // ba bầy lượn, hai đội chữ V, vài con theo tàu, hai đám đậu trên nước
    for (let f = 0; f < 3; f++) { const c = { a: rnd() * TAU, d: 24 + rnd() * 30, x: 0, z: 0, new: true }; for (let i = 0; i < 6; i++) add('ring', { c, r: 7 + rnd() * 13, a: rnd() * TAU, w: (0.32 + rnd() * 0.16) * (f % 2 ? 1 : -1), y: 11 + rnd() * 8 }); }
    for (let f = 0; f < 2; f++) { const c = { x: 0, z: 0, h: 0, new: true, wait: f * 9 }; for (let i = 0; i < 7; i++) { const k = Math.ceil(i / 2), e = i % 2 ? 1 : -1; add('vee', { c, back: k * 2.7 + rnd() * 0.5, side: k * 2.3 * e + rnd() * 0.4, y: 15 + f * 3 + rnd() }); } }
    for (let i = 0; i < 6; i++) add('tail', { back: 13 + i * 3.4 + rnd() * 3, side: (rnd() - 0.5) * 15, y: 7 + rnd() * 6 });
    for (let f = 0; f < 2; f++) { const c = { x: 0, z: 0, new: true }; for (let i = 0; i < 4; i++) add('sit', { c, ox: (rnd() - 0.5) * 9, oz: (rnd() - 0.5) * 7, up: 0 }); }
    this.birds.length = min(n, this.birds.length); this.mesh.count = this.dark.count = this.birds.length;
  }
  /** Chỗ mới quanh điểm nhìn, cách từ a tới b mét, nằm trên nước nếu wet. */
  near(eye, a, b, wet) { for (let i = 0; ; i++) { const t = rnd() * TAU, r = a + rnd() * (b - a), x = eye.x + cos(t) * r, z = eye.z + sin(t) * r * 0.75; if (!wet || i > 20 || shoreAt(x, z) > 8) return { x, z }; } }
  update(dt, eye, time, ship) {
    const { o } = this, far = (c, r) => hypot(c.x - eye.x, c.z - eye.z) > r;
    this.birds.forEach((b, i) => {
      b.t += dt;
      const c = b.c; let x = b.x, y = b.y, z = b.z, fly = 0.35, speed = 9;
      if (b.kind === 'ring') {
        if (c.new || far(c, 85)) { Object.assign(c, this.near(eye, c.new ? 8 : 45, c.new ? 40 : 70)); c.new = false; for (const q of this.birds) if (q.c === c) q.new = true; }
        b.a += b.w * dt; const r = b.r * (1 + 0.18 * sin(time * 0.21 + b.t * 0.02)); x = c.x + cos(b.a) * r; z = c.z + sin(b.a) * r; y = b.y0 ??= b.y; y += sin(time * 0.5 + i) * 1.6; fly = sin(time * 0.6 + i * 1.7) > 0.35 ? 1 : 0.12;
      } else if (b.kind === 'vee') {
        if (c.lead === undefined) c.lead = b;
        if (c.new || far(c, 100)) { if (c.lead === b) { c.wait -= dt; if (c.new || c.wait < 0) { const s = rnd() < 0.5 ? 1 : -1; c.h = (s > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.9; c.x = eye.x - cos(c.h) * 72; c.z = eye.z - sin(c.h) * 72 + (rnd() - 0.5) * 50; c.new = false; c.wait = 7 + rnd() * 10; for (const q of this.birds) if (q.c === c) q.new = true; } } }
        if (c.lead === b) { c.x += cos(c.h) * 11 * dt; c.z += sin(c.h) * 11 * dt; c.h += sin(time * 0.17) * 0.05 * dt; }
        x = c.x - cos(c.h) * b.back - sin(c.h) * b.side; z = c.z - sin(c.h) * b.back + cos(c.h) * b.side; y = (b.y0 ??= b.y) + sin(time * 0.8 + i) * 0.5; fly = sin(time * 0.5 + b.back * 0.35) > -0.2 ? 1 : 0.1; speed = 11;
      } else if (b.kind === 'tail') {
        const bx = ship.pos.x - cos(ship.h) * b.back - sin(ship.h) * (b.side + sin(time * 0.4 + i) * 4), bz = ship.pos.z - sin(ship.h) * b.back + cos(ship.h) * (b.side + sin(time * 0.4 + i) * 4);
        if (b.new || far(b, 95)) { x = bx; z = bz; } else { const k = 1 - Math.exp(-dt * 0.9); x += (bx - x) * k + cos(time * 0.7 + i * 2) * 2.2 * dt; z += (bz - z) * k + sin(time * 0.8 + i * 2) * 2.2 * dt; }
        // thỉnh thoảng sà xuống bọt sóng tìm cá
        const dive = max(0, sin(time * 0.35 + i * 2.1) - 0.72) / 0.28; y = (b.y0 ??= b.y) * (1 - dive * 0.8) + sin(time + i) * 0.5; fly = dive > 0.1 ? 0.15 : sin(time * 0.7 + i) > -0.1 ? 1 : 0.15;
      } else {
        if (c.new || far(c, 80)) { Object.assign(c, this.near(eye, c.new ? 14 : 48, c.new ? 38 : 66, true)); c.new = false; for (const q of this.birds) if (q.c === c) { q.new = true; q.up = 0; } }
        const hx = c.x + b.ox, hz = c.z + b.oz;
        if (!b.up) { if (hypot(hx - ship.pos.x, hz - ship.pos.z) < ship.L * 0.5 + 9) { b.up = 0.001; b.dir = atan2(hz - ship.pos.z, hx - ship.pos.x) + (rnd() - 0.5) * 0.8; b.x = hx; b.z = hz; if (rnd() < 0.5) seaShot('gull', 0.35); } else { x = hx; z = hz; y = 0.42 + sin(time * 1.3 + i) * 0.1; b.fold = 1; fly = 0; speed = 0; b.h = b.new ? rnd() * TAU : b.h + sin(time * 0.3 + i) * 0.1 * dt; } }
        if (b.up) { b.up += dt; b.fold = max(0, b.fold - dt * 4); const v = min(12, b.up * 9); x += cos(b.dir) * v * dt; z += sin(b.dir) * v * dt; y = 0.4 + min(16, b.up * b.up * 1.6); fly = 1; b.dir += 0.12 * dt; c.x = x - b.ox; c.z = z - b.oz; }
      }
      // hướng đầu và độ nghiêng theo đường bay thật
      if (speed && !b.new && dt) { const dx = x - b.x, dz = z - b.z; if (hypot(dx, dz) > 0.01) { const to = atan2(dz, dx), d = atan2(sin(to - b.h), cos(to - b.h)), k = min(1, dt * 5); b.h += d * k; b.roll += (max(-0.75, min(0.75, (d * k) / dt * 0.55)) - b.roll) * min(1, dt * 3); } } else if (!speed) b.roll = 0;
      if (b.new && speed) b.h = b.kind === 'ring' ? b.a + (b.w > 0 ? 1.57 : -1.57) : b.kind === 'vee' ? c.h : ship.h;
      b.new = false; b.x = x; b.z = z; const yy = b.y; if (b.y0 !== undefined || b.kind === 'sit') b.now = y; b.y = b.kind === 'sit' ? y : b.y0 ?? yy;
      b.amp = (b.amp ?? fly) + (fly - (b.amp ?? fly)) * min(1, dt * 3);
      const w = b.t * 9.5, a = b.amp; this.beat.setXYZ(i, (sin(w) * 0.62 * a + 0.16) * (1 - b.fold), (sin(w - 0.9) * 0.95 * a - 0.12 * (1 - a)) * (1 - b.fold), b.fold);
      o.position.set(x, b.now, z); o.rotation.set(b.roll, -b.h, 0); o.scale.setScalar(b.s); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
      // bóng: dẹt xuống mặt nước, lệch theo nắng
      o.position.set(x + b.now * 0.34, 0.47, z + b.now * 0.3); o.rotation.x = 0; o.scale.set(b.s, 0.001, b.s); o.updateMatrix(); this.dark.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = this.dark.instanceMatrix.needsUpdate = this.beat.needsUpdate = true;
    if ((this.cry -= dt) < 0) { this.cry = 4 + rnd() * 8; seaShot('gull', 0.16 + rnd() * 0.16); }
  }
}
