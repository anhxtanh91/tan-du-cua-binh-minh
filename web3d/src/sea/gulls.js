// Đàn hải âu ngoài khơi: lượn vòng, bay ngang thành hình chữ V, bám theo đuôi tàu, đậu bập bềnh trên nước và vỗ cánh bay lên khi tàu tới gần. Mỗi con có bóng in trên mặt biển.
import * as THREE from 'three';
import { seaShot } from '../engine/audio.js';
import { shoreAt } from './islands.js';

const { sin, cos, random: rnd, min, max, hypot, atan2 } = Math, TAU = Math.PI * 2;
let model;
/** Đường cong trơn qua các mốc [[t, a, b…]…]: trả về mảng giá trị tại t. */
function along(keys, t) {
  let n = 0; while (n < keys.length - 2 && t > keys[n + 1][0]) n++;
  const q = (i) => keys[max(0, min(keys.length - 1, i))], a = q(n - 1), b = q(n), c = q(n + 1), d = q(n + 2), u = max(0, min(1, (t - b[0]) / (c[0] - b[0])));
  return b.slice(1).map((_, i) => { const [A, B, C, D] = [a[i + 1], b[i + 1], c[i + 1], d[i + 1]]; return B + 0.5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - D + u * (3 * (B - C) + D - A))); });
}
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), step = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/**
 * Một con hải âu đầu quay về +x, sải cánh theo z: thân tròn, đầu, mỏ cong, đuôi xoè, cánh cong có lông vũ xếp lớp từng chiếc.
 * Thuộc tính wing: xa vai bao nhiêu, dùng để vỗ cánh.
 */
function shape() {
  if (model) return model;
  const p = [], c = [], w = [], ix = [];
  const white = [0.74, 0.75, 0.74], cream = [0.55, 0.57, 0.58], grey = [0.17, 0.21, 0.265], slate = [0.105, 0.135, 0.18], tip = [0.02, 0.02, 0.026], beak = [0.9, 0.42, 0.03], red = [0.7, 0.05, 0.02];
  const vert = (x, y, z, col, wing = 0) => { p.push(x, y, z); c.push(...col); w.push(wing); return p.length / 3 - 1; };
  /** Dệt lưới n x m đỉnh: f(i, j) → [x, y, z, màu, wing]. */
  const web = (n, m, f, flip) => { const k = p.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) vert(...f(i, j)); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = k + i * m + j, b = a + m; if (flip) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); } };
  /** Một chiếc lông: gốc (x, z), hướng a (0 là ra sau, dương là ra đầu cánh), sống lông gồ lên, hai phiến một sáng một tối. */
  const feather = (s, x, y, z, a, len, wide, col, end, cut, wing) => {
    const dx = -cos(a), dz = sin(a) * s;
    web(6, 3, (i, j) => { const t = i / 5, e = (j - 1) * wide * (0.62 + 0.38 * sin(min(1, t * 1.5) * 1.57)) * (t > 0.6 ? Math.sqrt(max(0.02, 1 - ((t - 0.6) / 0.4) ** 2)) : 1), X = x + dx * t * len + sin(a) * e, Z = z + dz * t * len + cos(a) * e * s, k = lerp(col, end, step(cut - 0.1, cut + 0.06, t)).map((v) => v * (j === 1 ? 1.12 : j ? 0.94 : 0.74));
      return [X, y + (j === 1 ? 0.012 : 0) - t * 0.015, Z, k, wing ? max(0, Math.abs(Z) - 0.08) : 0]; }, s > 0);
  };
  // thân: lưng xám giữa hai cánh, đầu và bụng trắng
  const spine = [[-0.62, 0.012, 0.02, 0.03], [-0.5, 0.05, 0.06, 0.02], [-0.32, 0.105, 0.115, 0], [-0.1, 0.145, 0.15, -0.01], [0.1, 0.145, 0.15, 0], [0.26, 0.11, 0.11, 0.03], [0.37, 0.083, 0.082, 0.06], [0.47, 0.09, 0.088, 0.078], [0.57, 0.08, 0.075, 0.078], [0.65, 0.045, 0.042, 0.066], [0.685, 0.012, 0.012, 0.06]];
  web(24, 15, (i, j) => { const x = -0.62 + (i / 23) * 1.305, [ry, rz, y] = along(spine, x), a = (j / 14) * TAU, up = sin(a), k = step(0.1, 0.6, up) * step(-0.46, -0.34, x) * (1 - step(0.14, 0.27, x)); return [x, y + up * ry, cos(a) * rz, lerp(up < -0.2 ? cream : white, grey, k)]; }, true);
  // mỏ vàng hơi quặp, chấm đỏ; hai mắt
  web(6, 7, (i, j) => { const t = i / 5, a = (j / 6) * TAU, r = 0.036 * (1 - t) ** 0.6 + 0.002; return [0.655 + t * 0.17, 0.058 - t * t * 0.035 + sin(a) * r, cos(a) * r * 0.75, t > 0.55 && t < 0.85 && sin(a) < 0.3 ? red : beak]; }, true);
  for (const s of [-1, 1]) web(4, 6, (i, j) => { const a = (j / 5) * TAU, r = 0.017 * sin((i / 3) * 1.57); return [0.565 + cos(a) * r, 0.108 + sin(a) * r, s * (0.066 + 0.012 * cos((i / 3) * 1.57)), tip]; }, s < 0);
  // đuôi xoè bảy lông
  for (let i = -3; i <= 3; i++) feather(i < 0 ? -1 : 1, -0.46, 0.025 - Math.abs(i) * 0.004, i * 0.017, Math.abs(i) * 0.13, 0.4 - Math.abs(i) * 0.018, 0.042, white, cream, 0.8, false);
  // cánh: mép trước cong qua khuỷu, phần phủ lông nhỏ có bề dày, rồi lông cánh thứ cấp và sơ cấp
  const lead = [[0.05, 0.2, 0.3], [0.3, 0.3, 0.36], [0.62, 0.385, 0.33], [0.85, 0.37, 0.27], [1.12, 0.235, 0.2], [1.36, 0.06, 0.12], [1.5, -0.06, 0.05]];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) { const z = 0.1 + i * 0.068, [x0, ch] = along(lead, z); feather(s, x0 - ch * 0.62, 0.052, z * s, 0.03 + i * 0.016, 0.33 - i * 0.004, 0.047, i % 2 ? grey : lerp(grey, slate, 0.4), white, 0.76, true); }
    for (let i = 0; i < 10; i++) { const u = i / 9, z = 0.96 + u * 0.5, [x0, ch] = along(lead, z); feather(s, x0 - ch * 0.55, 0.05 + i * 0.0025, z * s, 0.24 + u * 0.72, 0.31 + 0.3 * sin(u * 2.2), 0.045 - u * 0.008, lerp(grey, slate, u), tip, 0.9 - u * 0.68, true); }
    // hai hàng lông phủ nhỏ
    for (const [n, back, len, y, col] of [[15, 0.5, 0.17, 0.066, slate], [15, 0.24, 0.17, 0.076, grey]]) for (let i = 0; i < n; i++) { const z = 0.1 + (i / (n - 1)) * 1.22, [x0, ch] = along(lead, z); feather(s, x0 - ch * back, y, z * s, 0.05 + step(0.8, 1.4, z) * 0.75, len * (1 - z * 0.25), 0.05, lerp(col, grey, i % 2 ? 0.5 : 0), lerp(col, white, 0.35), 0.8, true); }
    web(18, 9, (i, j) => { const z = 0.03 + (i / 17) * 1.47, [x0, ch] = along(lead, z), a = (j / 8) * TAU, t = 0.5 - 0.5 * cos(a), th = 0.034 * (1 - z * 0.45) * sin(a) * (1 - t * 0.55); return [x0 - ch * t * 0.62, 0.058 + th + 0.02 * sin(t * 3), z * s, sin(a) < -0.1 ? white : lerp(white, grey, step(0.02, 0.2, t)), max(0, z - 0.08)]; }, s > 0);
  }
  const g = model = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
/** beatv: góc cánh ở vai, góc ở đầu cánh (uốn dần từ vai ra nên cánh cong mềm), 0 xoè … 1 xếp cánh khi đậu. */
const bend = (m) => {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wing; attribute vec3 beatv;\nfloat lift(float s){ return mix(beatv.x, beatv.y, smoothstep(0.0, 1.5, s)); }')
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float e = sign(position.z), a = wing > 0.0 ? lift(wing) * e : 0.0; objectNormal.yz = vec2(objectNormal.y * cos(a) - objectNormal.z * sin(-a) * -1.0, objectNormal.z * cos(a) - objectNormal.y * sin(a)); }')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      if (wing > 0.0) { float e = sign(position.z), d = wing / 6.0, y = 0.0, z = 0.0; for (int i = 0; i < 6; i++) { float a = lift((float(i) + 0.5) * d); y += sin(a) * d; z += cos(a) * d; }
        transformed.y += y + beatv.z * 0.05; transformed.z = e * (0.08 + z * (1.0 - beatv.z * 0.95) + beatv.z * 0.045); transformed.x -= wing * beatv.z * 0.3; }`); };
  return m;
};

// hình gốc sải cánh 3,3 đơn vị; cỡ s chừng 0,42 cho ra 1,4 m như hải âu thật, khoảng 1/12 chiều dài tàu Sóng Bạc
export class Gulls {
  constructor(scene, n = 46) {
    const geo = shape().clone(); this.beat = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('beatv', this.beat);
    this.mesh = new THREE.InstancedMesh(geo, bend(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x20262b })), n);
    this.dark = new THREE.InstancedMesh(geo, bend(new THREE.MeshBasicMaterial({ color: 0x010a12, side: THREE.DoubleSide, transparent: true, opacity: 0.34, depthWrite: false })), n);
    for (const m of [this.mesh, this.dark]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
    this.dark.renderOrder = 3;
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YZX'; this.birds = []; this.cry = 3;
    const add = (kind, o) => this.birds.push({ kind, x: 0, y: 14, z: 0, h: 0, roll: 0, t: rnd() * 9, s: 0.39 + rnd() * 0.07, fold: 0, new: true, ...o });
    // ba bầy lượn, hai đội chữ V, vài con theo tàu, hai đám đậu trên nước
    for (let f = 0; f < 3; f++) { const c = { a: rnd() * TAU, d: 24 + rnd() * 30, x: 0, z: 0, new: true }; for (let i = 0; i < 6; i++) add('ring', { c, r: 7 + rnd() * 13, a: rnd() * TAU, w: (0.32 + rnd() * 0.16) * (f % 2 ? 1 : -1), y: 11 + rnd() * 8 }); }
    for (let f = 0; f < 2; f++) { const c = { x: 0, z: 0, h: 0, new: true, wait: f * 9 }; for (let i = 0; i < 7; i++) { const k = Math.ceil(i / 2), e = i % 2 ? 1 : -1; add('vee', { c, back: k * 1.7 + rnd() * 0.35, side: k * 1.45 * e + rnd() * 0.3, y: 15 + f * 3 + rnd() }); } }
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
        if (!b.up) { if (hypot(hx - ship.pos.x, hz - ship.pos.z) < ship.L * 0.5 + 9) { b.up = 0.001; b.dir = atan2(hz - ship.pos.z, hx - ship.pos.x) + (rnd() - 0.5) * 0.8; b.x = hx; b.z = hz; if (rnd() < 0.5) seaShot('gull', 0.35); } else { x = hx; z = hz; y = 0.16 + sin(time * 1.3 + i) * 0.08; b.fold = 1; fly = 0; speed = 0; b.h = b.new ? rnd() * TAU : b.h + sin(time * 0.3 + i) * 0.1 * dt; } }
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
