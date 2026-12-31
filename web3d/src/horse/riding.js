// Cưỡi ngựa ngoài trời: lên, xuống, gọi ngựa, đi, phi, nhảy; con ngựa đứng chờ khi Kael xuống. host.js nhường quyền điều khiển Kael cho drive() khi đang cưỡi.
import * as THREE from 'three';
import { Input, KEY_SHIFT, Vector2, Vector3 } from '../ch1/gd.js';
import { KaelDiagonal } from '../ch1/kaelDiagonal.js';
import { horseSound } from '../engine/audio.js';
import { CANTER, DRAIN, REST, TRAITS, pool, pull, strain, topSpeed } from './data.js';
import { relief } from '../map/relief.js';
import { HorseSprite, gait } from './sprite.js';
import { addBond, current, save, train } from './store.js';

const LEAP = 0.62, KAEL = 'kael';
const turnTo = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + Math.max(-k, Math.min(k, d)); };

/** Bụi dưới vó: các chấm vuông bay lên rồi tan. */
export class Dust {
  constructor(parent, n = 150) {
    this.n = n; this.i = 0; this.list = Array.from({ length: n }, () => ({ t: 9, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0 }));
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xc9ab7c, transparent: true, opacity: 0.62, depthWrite: false }), n);
    this.mesh.frustumCulled = false; this.m = new THREE.Matrix4(); parent.add(this.mesh); this.update(0);
  }
  puff(x, y, z, vx, vz, k = 1) { for (let i = 0; i < 2; i++) this.grain(x, y, z, vx, vz, k); }
  grain(x, y, z, vx, vz, k) { const o = this.list[this.i = (this.i + 1) % this.n]; o.t = 0; o.life = 0.45 + Math.random() * 0.4; o.p.set(x + (Math.random() - 0.5) * 0.5, y + 0.06, z + (Math.random() - 0.5) * 0.3); o.v.set(-vx * 0.12 + (Math.random() - 0.5), 0.7 + Math.random() * 0.8, -vz * 0.12 + (Math.random() - 0.5) * 0.6); o.s = (0.06 + Math.random() * 0.09) * k; }
  update(dt) {
    this.list.forEach((o, i) => {
      o.t += dt;
      const q = o.t / o.life;
      if (q >= 1) this.m.makeScale(0, 0, 0); else { o.p.addScaledVector(o.v, dt); o.v.y -= dt * 1.4; const s = o.s * (0.6 + q * 1.5) * (q > 0.7 ? (1 - q) / 0.3 : 1); this.m.makeScale(s, s, 1).setPosition(o.p.x, o.p.y, o.p.z); }
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Riding {
  /** H: Horses (horses.js). */
  constructor(H) {
    this.H = H; this.h = H.h; this.on = false; this.rec = null; this.v = 0; this.a = 0; this.air = 0; this.st = 0; this.hoof = 0; this.zoom = 0; this.boost = 0; this.tired = false;
    /** Con ngựa đứng chờ: {rec, spr, x, y, z, state, goal}. */
    this.pet = null;
  }
  get pos() { return this.h._player.position; }
  /** Lên lưng con ngựa rec tại chỗ Kael đứng. */
  mount(rec, at = this.pos) {
    const { h } = this, p = h._player.position;
    this.sendAway(); this.on = true; this.rec = rec; this.v = 0; this.air = 0; this.boost = 0; this.tired = false;
    this.st = rec.breath === undefined ? pool(rec) : Math.min(pool(rec), rec.breath);
    p.x = at.x; p.z = at.z; if (at.y !== undefined) p.y = at.y;
    const f = h._p_facing_vec; this.a = Math.atan2(f.y, f.x);
    this.spr ??= new HorseSprite(this.H.root, rec.coat, { set: 'ride', rider: KAEL });
    this.spr.wear(rec.coat, 'ride', KAEL); this.spr.root.visible = true; this.spr.face(f.x, f.y); this.spr.play('stand'); this.spr.lift = 0;
    h._sheathe_sword?.(true);
    h._player_spr.visible = false; h._p_sitting = false;
    this.off ??= h._cam_offset.copy();
  }
  dismount(quiet = false) {
    if (!this.on) return;
    const { h, rec } = this, p = this.pos, side = Math.cos(this.a) >= 0 ? -1 : 1;
    this.on = false; rec.breath = this.st; save();
    this.spr.root.visible = false; h._player_spr.visible = true;
    h._cam_offset = this.off; this.off = null; this.zoom = 0;
    h._player.velocity = new Vector3(0, 0, 0); h._p_facing_vec = new Vector2(Math.cos(this.a), Math.sin(this.a)).normalized(); h._p_dir_idx = h._vec_to_dir8(h._p_facing_vec);
    const { x, y, z } = p;
    h._player.move(Math.sin(this.a) * 0.9 * side * -1, 0.75);
    if (!quiet) { this.put(rec, x, y, z); this.pet.spr.face(Math.cos(this.a), Math.sin(this.a)); }
  }
  /** Đặt con ngựa đứng chờ. */
  put(rec, x, y, z) { this.sendAway(); this.pet = { rec, spr: new HorseSprite(this.H.root, rec.coat, { set: 'gear' }), x, y, z, state: 'đứng', t: 4, breath: 0 }; }
  sendAway() { if (this.pet) { this.pet.rec.breath = Math.min(pool(this.pet.rec), (this.pet.rec.breath ?? pool(this.pet.rec)) + this.pet.breath); this.pet.spr.free(); this.pet = null; } }
  /** Sợ quá sức: hất Kael xuống nếu đang cưỡi rồi chạy khỏi chỗ from cho tới khi khuất. */
  bolt(from) {
    const { h, H } = this, rec = this.on ? this.rec : this.pet?.rec, rode = this.on;
    if (!rec) return;
    if (rode) { this.dismount(); h._shake_t = 0.25; h._shake_amp = 0.12; h._p_hurt_t = 0.35; for (let i = 0; i < 10; i++) H.dust.puff(this.pos.x, this.pos.y, this.pos.z, 0, 0, 1.4); }
    const q = this.pet; q.state = 'sợ'; q.t = 7; q.up = 0.55; q.spr.play('rear'); q.a = Math.atan2(q.z - from.z, q.x - from.x);
    horseSound('neigh', 1, 1.2); h._toast(rode ? `${rec.name} sợ quá, hất bạn xuống rồi chạy mất! Đợi nó nguôi rồi hãy gọi.` : `${rec.name} sợ lũ quái, chạy mất rồi! Đợi nó nguôi rồi hãy gọi.`);
  }
  /** Huýt sáo: ngựa chạy tới từ ngoài khung hình (đang ở gần thì chạy lại). */
  whistle() {
    const rec = current(), { h } = this, p = this.pos;
    if (!rec) { h._toast('Bạn chưa có ngựa. Tìm bầy ngựa hoang ngoài đồng cỏ mà bắt.'); return; }
    horseSound('whistle', 0.9);
    const { fear } = this.H;
    if (fear.fled || this.pet?.state === 'sợ') { h._toast(`${rec.name} còn đang sợ, chưa dám quay lại.`); return; }
    if (fear.fight(p)) { h._toast(`Quái ở ngay đây, ${rec.name} không dám tới.`); return; }
    if (this.pet?.rec !== rec || Math.hypot(this.pet.x - p.x, this.pet.z - p.z) > 26) {
      const old = rec.breath; let at = null;
      for (let i = 0; i < 14 && !at; i++) { const a = Math.random() * 6.28, r = 17 - i * 0.7, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = this.H.stand(x, z, p.y); if (y !== null) at = { x, y, z }; }
      at ??= { x: p.x, y: p.y, z: p.z + 1.4 };
      this.put(rec, at.x, at.y, at.z); rec.breath = old === undefined ? undefined : pool(rec);
    }
    this.pet.state = 'tới';
    setTimeout(() => horseSound('neigh', 0.5, 0.95 + Math.random() * 0.15), 450);
  }
  leap() { if (this.air > 0 || this.v < 2.5 || this.H.taming) return; this.air = LEAP; this.spr.play('leap'); horseSound('snort', 0.4); }

  // ------------------------------------------------------------ mỗi khung hình
  /** Thay cho _update_player của Kael khi đang cưỡi. */
  drive(dt) {
    const { h, rec } = this, p = h._player, race = this.H.race, T = TRAITS[rec.trait] ?? {};
    for (const k of ['_p_atk_cd', '_p_dash_cd', '_p_parry_t', '_p_hurt_t', '_slash_t', '_p_combo_reset']) h[k] = Math.max(0, h[k] - dt);
    h._p_st = Math.min(h._p_max_st, h._p_st + 26 * dt); h._p_guarding = h._p_sprinting = false;
    let mv = KaelDiagonal.input_axis();
    const locked = race?.locked; if (locked) mv = race.steer?.() ?? new Vector2(0, 0);
    const want = mv.length() > 0.01, max = topSpeed(rec), cap = pool(rec);
    if (this.boost > 0) this.boost -= dt;
    let fast = want && Input.is_key_pressed(KEY_SHIFT) && !this.tired && !locked;
    if (want) {
      const to = Math.atan2(mv.y, mv.x), d = Math.abs(Math.atan2(Math.sin(to - this.a), Math.cos(to - this.a)));
      // chạy nhanh thì vòng rộng, quay đầu gấp phải ghìm lại
      this.a = turnTo(this.a, to, dt * (this.air > 0 ? 0.8 : 7.5 - 4.4 * Math.min(1, this.v / 11)));
      if (d > 1.9 && this.v > 5) { this.v -= dt * 20; fast = false; } else if (d > 0.9) this.v -= dt * this.v * 0.5;
    }
    let goal = !want ? 0 : fast ? max : max * CANTER;
    if (this.boost > 0 && want) goal = max * 1.12;
    if (race) goal *= race.ground();
    const hill = relief.grade(p.position.x, p.position.z, Math.cos(this.a), Math.sin(this.a)); goal *= pull(hill);
    if (h._p_hurt_t > 0) goal *= 0.6;
    const up = (fast || this.boost > 0 ? 5.5 : 7) * (T.accel ?? 1);
    this.v = this.v < goal ? Math.min(goal, this.v + up * dt) : Math.max(goal, this.v - (want ? 5 : 11) * dt);
    // thể lực
    const run = fast && this.v > max * 0.7 && this.boost <= 0;
    if (run) this.st -= DRAIN * (T.drain ?? 1) * (race?.shelter ? 0.6 : 1) * strain(hill) * dt; else this.st += (this.v < 0.4 ? REST.stand : this.v < 3 ? REST.walk : REST.canter * (T.rest ?? 1)) * dt;
    this.st = Math.max(0, Math.min(cap, this.st));
    if (this.st <= 0 && !this.tired) { this.tired = true; horseSound('snort', 0.8); if (!race) h._toast(`${rec.name} mệt rồi, cho nó đi chậm lấy sức.`); } else if (this.tired && this.st > cap * 0.22) this.tired = false;
    const x0 = p.position.x, z0 = p.position.z;
    p.velocity = new Vector3(Math.cos(this.a) * this.v, p.is_on_floor() ? -0.1 : p.velocity.y - 18 * dt, Math.sin(this.a) * this.v);
    p.move_and_slide(); h._keep_on_ground();
    let gone = Math.hypot(p.position.x - x0, p.position.z - z0);
    if (want && this.v > 1 && gone < this.v * dt * 0.5) gone = Math.max(gone, this.dodge(p, dt));
    if (this.v > 2 && gone < this.v * dt * 0.35) this.v = Math.max(1.2, this.v * Math.max(0, 1 - dt * 9));     // đâm vào tường, cây
    this.learn(rec, gone, run);
    if (this.air > 0) { this.air = Math.max(0, this.air - dt); if (!this.air) for (let i = 0; i < 6; i++) this.H.dust.puff(p.position.x, p.position.y, p.position.z, 0, 0); }
    // để phần còn lại của game thấy Kael đang nhìn hướng nào
    const f = h._p_facing_vec = new Vector2(Math.cos(this.a), Math.sin(this.a)); h._p_dir_idx = h._vec_to_dir8(f); h._p_moving = this.v > 0.3; h._p_face_left = f.x < 0; h._player_spr.visible = false;
    this.pose(dt, f, max);
  }
  /** Vướng gốc cây, thùng gỗ thì ngựa tự lách sang bên thoáng hơn, còn tường nhà thì chịu. Trả về quãng đã đi được. */
  dodge(p, dt) {
    const { x, z } = p.position, d = Math.max(3, this.v * 0.6) * dt, at = (a, r) => p._free(x + Math.cos(a) * r, z + Math.sin(a) * r), one = this.side ?? 1;
    for (const q of [0.5, 0.9, 1.3, 1.6]) for (const s of [one, -one]) {
      const a = this.a + q * s;
      if (!at(a, d) || !at(a, 0.5) || !at(a, 1)) continue;
      this.side = s; p.move(Math.cos(a) * d, Math.sin(a) * d);
      return Math.hypot(p.position.x - x, p.position.z - z);
    }
    return 0;
  }
  /** Cưỡi nhiều thì ngựa thân hơn và dai sức hơn. */
  learn(rec, d, run) {
    if (this.H.race) return;
    rec.ran = (rec.ran ?? 0) + d; this.trot = (this.trot ?? 0) + d;
    if (run) this.hard = (this.hard ?? 0) + d;
    if (this.trot > 200 + rec.bond * 4) { this.trot = 0; if (addBond(rec, 1)) this.H.hud.note(`Thân thiết +1`); }      // càng thân càng phải đi xa mới thân thêm
    if (this.hard > 420) { this.hard = 0; if (train(rec, 'stam', 1)) this.H.hud.note('Thể lực +1'); }
  }
  pose(dt, f, max) {
    const { spr } = this, p = this.pos, run = this.v > max * 0.52;
    spr.face(f.x, f.y);
    if (this.air > 0) { const q = 1 - this.air / LEAP; spr.play('leap'); spr.lift = Math.sin(q * Math.PI) * 0.75; spr.draw(dt, p.x, p.y, p.z, 1, q); } else {
      const [way, pace] = gait(this.v, max); spr.lift = 0; spr.play(way); spr.draw(dt, p.x, p.y, p.z, pace);
    }
    this.hoof -= dt * (this.v < 0.4 || this.air > 0 ? 0 : run ? 1 : 0.6 + this.v * 0.06);
    if (this.hoof <= 0) { this.beat = ((this.beat ?? 0) + 1) % 3; this.hoof = run ? (this.beat ? 0.085 : 0.2) : 0.2; horseSound('hoof', run ? 0.5 : 0.28); if (run) this.H.dust.puff(p.x - f.x * 0.5, p.y, p.z - f.y * 0.5, f.x * this.v, f.y * this.v, 0.8 + this.v / 14); }
  }
  /** Máy quay lùi ra và nhìn trước đầu ngựa khi phi. */
  camera(dt) {
    if (!this.on || !this.off) return;
    const k = Math.min(1, this.v / 11); this.zoom += (k - this.zoom) * Math.min(1, dt * 1.6);
    const z = 1 + 0.26 * this.zoom, { x, y, z: w } = this.off;
    this.h._cam_offset = new Vector3(x, y * z, w * z);
  }
  lead() { const k = this.v * 0.36 + this.zoom * 1.2; return { x: Math.cos(this.a) * k, z: Math.sin(this.a) * k }; }

  /** Con ngựa đứng chờ, hoặc đang chạy tới theo tiếng huýt sáo. */
  wait(dt, pos) {
    const q = this.pet;
    if (!q) return;
    const d = Math.hypot(pos.x - q.x, pos.z - q.z);
    if (d > 95) { this.sendAway(); return; }
    q.breath += REST.stand * dt;
    if (q.state === 'sợ') {
      if ((q.up -= dt) > 0) { q.spr.draw(dt, q.x, q.y, q.z); return; }      // chồm lên rồi mới chạy
      const v = 12.5 * dt; let y = null;
      for (const w of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) { const x = q.x + Math.cos(q.a + w) * v, z = q.z + Math.sin(q.a + w) * v; if ((y = this.H.stand(x, z, q.y)) !== null) { q.x = x; q.z = z; q.y = y; q.spr.face(Math.cos(q.a + w), Math.sin(q.a + w)); break; } }
      q.spr.play('run'); q.spr.draw(dt, q.x, q.y, q.z, 1.05); if (Math.random() < dt * 16) this.H.dust.puff(q.x, q.y, q.z, 0, 0);
      if ((q.t -= dt) < 0 || d > 42) this.sendAway();
      return;
    }
    if (q.state === 'tới') {
      if (d < 1.7) { q.state = 'đứng'; q.t = 6; } else {
        const v = Math.min(9, 2.4 + d * 1.1), s = Math.min(d, v * dt), x = q.x + ((pos.x - q.x) / d) * s, z = q.z + ((pos.z - q.z) / d) * s, y = this.H.ground(x, z, q.y);
        q.x = x; q.z = z; if (y !== null) q.y = y;
        q.spr.play(v > 7 ? 'run' : v > 3 ? 'trot' : 'walk'); q.spr.face(pos.x - q.x, pos.z - q.z); q.spr.draw(dt, q.x, q.y, q.z, v > 5 ? 0.9 : 1);
        if (v > 5 && Math.random() < dt * 14) this.H.dust.puff(q.x, q.y, q.z, 0, 0);
        return;
      }
    }
    if ((q.t -= dt) < 0) { q.t = 3 + Math.random() * 5; q.state = q.state === 'đứng' && d > 3 ? 'gặm' : 'đứng'; }
    if (q.state === 'đứng' && d < 5) q.spr.face(pos.x - q.x, (pos.z - q.z) * 0.5);
    q.spr.play(q.state === 'gặm' ? 'graze' : 'stand'); q.spr.draw(dt, q.x, q.y, q.z);
  }
}
