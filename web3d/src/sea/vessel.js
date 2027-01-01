// Một con tàu trong hải chiến: lái, trôi, nghiêng theo sóng, trúng đạn, chìm. Kael và tàu cướp dùng chung.
import * as THREE from 'three';
import { shared } from '../materials.js';
import { HULLS, shipModel } from './ships.js';
import { HALF_MAP, MID, seaward, shoreAt } from './islands.js';
import { Wake, reflection } from './water.js';

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const out = new THREE.Vector2();

export class Vessel {
  /** id: kiểu thân tàu (ships.js), k: chỉ số (data.js). */
  constructor(scene, id, k, x, z, h) {
    this.id = id; this.k = k; this.L = HULLS[id].L; this.W = HULLS[id].W; this.H = HULLS[id].H;
    this.hp = this.max = k.hp; this.h = h; this.v = 0; this.want = h; this.gas = 0; this.air = 1;      // air: gió đẩy hay cản (wind.js)
    this.pos = new THREE.Vector3(x, 0, z); this.vel = new THREE.Vector3(); this.push = new THREE.Vector3();
    this.tilt = 0; this.kick = 0; this.wait = k.reload * (0.4 + Math.random() * 0.6); this.phase = Math.random() * 6;
    this.mesh = new THREE.Group(); this.body = shipModel(id, false, k.look).make(); this.mesh.add(this.body);
    scene.add(this.mesh);
    this.glass = new THREE.Group(); this.glass.add(reflection(this.body)); scene.add(this.glass);
    this.wake = new Wake(scene, this.L, this.W);
    this.pose(0);
  }
  /** Điểm phía trước d, sang phải s so với mũi. */
  at(d, s = 0, y = 0, o = new THREE.Vector3()) { const c = Math.cos(this.h), n = Math.sin(this.h); return o.set(this.pos.x + c * d - n * s, y, this.pos.z + n * d + c * s); }
  /** Lái như lái xe (tàu của Kael): gas 1 chạy tới theo mũi, -1 hãm rồi lùi, 0 thả trôi; helm -1..1 bẻ bánh lái, tính theo mũi tàu chứ không theo màn hình. */
  drive(dt, boost) {
    const { k, gas } = this, go = Math.abs(this.v) / (k.speed * 0.5);
    this.rudder = (this.rudder ?? 0) + (this.helm - (this.rudder ?? 0)) * Math.min(1, dt * 4.5);
    // tàu đứng yên vẫn xoay được chầm chậm để khỏi kẹt; đang lùi thì mũi quay ngược lại như xe
    const spin = this.rudder * k.turn * 0.82 * (0.32 + 0.68 * Math.min(1, go)) * (this.v < -0.4 ? -1 : 1);
    this.h = this.want = wrap(this.h + spin * dt);
    this.tilt += (spin * 0.13 - this.tilt) * Math.min(1, dt * 3);
    const top = gas * k.speed * (gas < 0 ? 0.4 * (2 - this.air) : boost * this.air * (1 - 0.2 * Math.abs(this.rudder))), pull = gas < 0 && this.v > 0 ? 1.3 : !gas ? 0.4 : boost > 1 ? 1.6 : top > this.v || gas < 0 ? 0.75 : 0.55;
    this.v += (top - this.v) * Math.min(1, dt * pull);
  }
  move(dt, boost = 1) {
    const { k } = this;
    if (this.sunk === undefined && this.helm !== undefined) this.drive(dt, boost);
    else if (this.sunk === undefined) {
      const turn = wrap(this.want - this.h), rate = k.turn * (0.35 + 0.65 * Math.min(1, this.v / (k.speed * 0.5))), d = Math.max(-rate * dt, Math.min(rate * dt, turn));
      this.h = wrap(this.h + d);
      this.tilt += ((d / Math.max(dt, 1e-4)) * 0.13 - this.tilt) * Math.min(1, dt * 3);
      const top = this.gas * k.speed * boost * this.air * (1 - 0.35 * Math.min(1, Math.abs(turn) / 1.6));
      this.v += (top - this.v) * Math.min(1, dt * (top > this.v ? 0.75 : 0.55));
    } else this.v *= 1 - Math.min(1, dt * 1.2);
    this.push.multiplyScalar(1 - Math.min(1, dt * 1.8));
    this.vel.set(Math.cos(this.h) * this.v + this.push.x, 0, Math.sin(this.h) * this.v + this.push.z);
    this.pos.addScaledVector(this.vel, dt);
    let hit = 0;
    // không lên bờ: ba điểm dọc thân tàu bị đẩy ra
    for (const d of [0.42, 0, -0.38]) {
      const p = this.at(this.L * d), q = shoreAt(p.x, p.z), min = this.W * 0.55 + 0.6;
      if (q >= min) continue;
      seaward(p.x, p.z, out);
      this.pos.x += out.x * (min - q); this.pos.z += out.y * (min - q);
      const into = -(this.vel.x * out.x + this.vel.z * out.y);
      if (into > 1) { hit = Math.max(hit, into); this.v *= 0.35; this.push.x += out.x * into * 0.5; this.push.z += out.y * into * 0.5; }
    }
    const lim = HALF_MAP - 14;
    for (const a of ['x', 'z']) if (Math.abs(this.pos[a] - MID[a]) > lim) { this.pos[a] = MID[a] + Math.sign(this.pos[a] - MID[a]) * lim; hit = Math.max(hit, -1); }
    this.pose(dt);
    return hit;
  }
  pose(dt) {
    const t = shared.uTime.value + this.phase, { mesh, body } = this;
    this.kick *= 1 - Math.min(1, dt * 4);
    let y = Math.sin(t * 1.1) * 0.14 - 0.05, roll = Math.sin(t * 0.9) * 0.035 + this.tilt + this.kick, pitch = Math.sin(t * 0.7 + 1) * 0.02 + this.v * 0.0022;
    if (this.sunk !== undefined) { const s = this.sunk; y -= s * s * 0.42 * (this.H / 3); roll += Math.min(1.1, s * 0.22) * this.side; pitch -= Math.min(0.5, s * 0.1); }
    mesh.position.set(this.pos.x, 0, this.pos.z); mesh.rotation.y = -this.h;
    body.position.y = y; body.rotation.set(roll, 0, pitch);
    const g = this.glass, b = g.children[0]; g.visible = mesh.visible; g.position.copy(mesh.position); g.rotation.y = mesh.rotation.y; b.position.copy(body.position); b.rotation.copy(body.rotation);
    this.wake.update(dt, this.pos, this.h, this.sunk === undefined ? Math.min(1, Math.abs(this.v) / 10) : 0);
  }
  /** Điểm (x, z) có nằm trong thân tàu không (bầu dục, nới thêm r). */
  inside(x, z, r = 0.4) { const dx = x - this.pos.x, dz = z - this.pos.z, c = Math.cos(this.h), s = Math.sin(this.h), a = (dx * c + dz * s) / (this.L / 2 + r), b = (-dx * s + dz * c) / (this.W / 2 + r); return a * a + b * b < 1; }
  sink() { this.sunk = 0; this.side = Math.random() < 0.5 ? -1 : 1; }
  free() { this.mesh.removeFromParent(); this.glass.removeFromParent(); this.wake.free(); }
}
