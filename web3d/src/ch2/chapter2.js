// Chương 2 "Ngọn Hải Đăng Mù" trên bản đồ lớn: đặt nhân vật, đồ vật, quái và các phòng, gọi đúng cảnh khi Kael tới gần hoặc ấn F.
// chapter1.js gọi update, prompt, act và shade. Lời thoại và diễn biến: mainline.js (nhiệm vụ chính), sides.js (4 nhiệm vụ phụ).
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { duel } from '../ch1/duel.js';
import { Actor, dist } from '../map/actor.js';
import { shiftOf, spots } from '../map/spots.js';
import { MQ, at, g, opened, outcome, route } from './quest.js';
import { PIECE, ROOMS, buildRoom, lightCone, model, prop } from './rooms.js';
import { MAIN_CAST, MAIN_THINGS, mainTick } from './mainline.js';
import { SIDE_CAST, SIDE_THINGS, sideTick } from './sides.js';

const FAR = 62, DEEP = -1.15;
export const CH2_SHEETS = ['guard', 'guard1', 'guard2', 'grandma', 'porter', 'farmer', 'ranger', 'lady', 'girl', 'bram', 'orin', 'ghost', 'tide', 'hanna', 'vex', 'doran', 'lena', 'aldous', 'coral', 'elder_f', 'noble', 'walker', 'oldman', 'shopper'];
/** Ngọn hải đăng trong bản đồ gốc, phòng khi người chơi đã xoá nó bằng F2. */
const BIG = 'xây:hải đăng lớn', LIGHT = { x: -147.4, z: -363.7, r: 0 };
const FOES = { 'san hô': { display_name: 'Quái San Hô', sheet: 'coral', max_hp: 75, dmg: 11, speed: 2.3, gold_drop: 9, px: 0.05, tint: [1.35, 0.85, 0.85], aquatic: true } };

/** Tên hiện trong F2 của người và vật chưa có tên. */
const NAMES = { cap: 'Đội trưởng chốt lính', young: 'Lính trẻ ở chốt', fish: 'Bà bán cá', runner: 'Người tị nạn chạy trốn', ref_m: 'Người tị nạn nam', ref_f: 'Người tị nạn nữ', porter: 'Gã khuân vác', sick1: 'Người bệnh 1', sick2: 'Người bệnh 2', sick3: 'Người bệnh 3', pas1: 'Khách chờ tàu 1', pas2: 'Khách chờ tàu 2', pas3: 'Khách chờ tàu 3', pas4: 'Khách chờ tàu 4', bram: 'Bram', tide: 'Tide', kin1: 'Người nhà 1', kin2: 'Người nhà 2', kin3: 'Người nhà 3', hanna: 'Hanna', doran: 'Doran', lena: 'Lena', aldous: 'Aldous', drunk1: 'Gã say 1', drunk2: 'Gã say 2', biển: 'Biển chỉ đường', xe: 'Xe cá', lưới: 'Cành lưới', lửa: 'Lửa trại người tị nạn', cổng: 'Cổng đá hải đăng', 'xác tàu': 'Xác tàu', hòm: 'Hòm sắt cạnh xác tàu', 'tiệm đèn': 'Tiệm đèn', 'miệng hang': 'Miệng hang biển', 'bàn xúc xắc': 'Bàn xúc xắc', 'đống hàng': 'Đống hàng' };

/** Hai dáng của cùng một món, dời thì đi cùng nhau. */
const SAME = { 'cổng mở': 'cổng' };

/** Phần riêng của mỗi chương: tag: tên trường trên host và đầu mã các chỗ dời được; rooms: các phòng của chương. Chương 3 (ch3/chapter3.js) dùng chung khung này. */
const KIT = { tag: 'ch2', note: 'Chương 2', names: NAMES, main: MAIN_CAST, side: SIDE_CAST, things: [...MAIN_THINGS, ...SIDE_THINGS], rooms: ROOMS };

export class Chapter2 {
  constructor(ch, kit = KIT) {
    this.kit = kit; this.ch = ch; this.h = ch.host; this.near = null; this.boxes = []; this.foes = []; this.anims = []; this.bark = 3; this.fogK = 0;
    this.root = new THREE.Group(); this.root.name = kit.tag; ch.world.zoneGroup('').add(this.root);
    this.rooms = {}; for (const id in kit.rooms) this.rooms[id] = buildRoom(ch, id, kit.rooms[id]);
    this.cast = [...kit.main, ...kit.side].map((d) => ({ ...d, side: kit.side.includes(d), a: new Actor(this.h, { ...d, x: 0, z: 0 }) }));
    this.things = kit.things.map((d) => Object.create(d));      // giữ nguyên các get goal()
    this.pin = model((k) => { k.lathe('gilt', 0, 0, 0, [[0, 0], [0.2, 0.32], [0, 0.72]], { n: 4 }); })(); this.pin.scale.setScalar(0.8); ch.scene.add(this.pin); this.pin.visible = false;
    this.h[kit.tag] = this;
  }
  opened() { return opened(); }
  /** Người có mã id. */
  who(id) { return this.cast.find((c) => c.id === id).a; }
  thing(id) { return this.things.find((t) => t.id === id); }

  // ------------------------------------------------------------ chỗ đứng
  /** Ngọn hải đăng trên bản đồ (dời bằng F2 thì cả cụm nhiệm vụ dời theo). */
  light() { if (this.lh && this.ch.g.time < this.look) return this.lh; this.look = this.ch.g.time + 3; let best = LIGHT, m = 600; for (const o of this.ch.map.objects) if (o.p === 'xây:hải đăng' || o.p === BIG) { const d = dist(o, LIGHT); if (d < m) { m = d; best = o; } } return best; }
  /** Tháp lớn thì cửa, cổng và đồ quanh chân nó đứng lùi ra thêm chừng này mét. */
  get wide() { return this.lh?.p === BIG ? 2.9 : 0; }
  /** Toạ độ riêng của làng chài → bản đồ, chỗ đứng được gần nhất trên sàn. */
  deck(x, z) { return this.ch.harbour.free(x, z); }
  map(x, z) { return this.ch.harbour.map(x, z); }
  make(id) { return prop(id); }
  /** Chỗ đứng được gần (x, z) nhất trên mặt đất. */
  land(x, z) {
    const ph = this.ch.physics, keep = ph.curY, v = this.v ??= new THREE.Vector2();
    try {
      for (let r = 0; r < 9; r += 0.7) for (let a = 0; a < 6.2; a += r ? 0.7 : 9) {
        const x1 = x + Math.cos(a) * r, z1 = z + Math.sin(a) * r, y = ph.groundAt(x1, z1, 1.5, 1.2);
        if (y === null || y < -0.5) continue;
        ph.curY = y; if (!ph.blocked(v.set(x1, z1))) return { x: x1, z: z1 };
      }
    } finally { ph.curY = keep; }
    return { x, z };
  }
  /** Các mốc mà chỗ đứng của chương tính theo; đổi thì đặt lại hết. */
  anchor() { const t = this.ch.harbour.town.group.position, l = this.lh = this.light(); return [t.x, t.z, l.x, l.z, l.p].join(); }
  /** Đặt chỗ cho mọi người và vật ở ngoài trời; làm lại khi làng hay hải đăng bị dời. */
  settle() {
    const key = [this.anchor(), spots.version].join();
    if (key === this.key) return;
    this.key = key; this.built = null;
    for (const c of this.cast) { if (c.zone) { const o = this.h.ZONE_OFFSETS[c.zone], [x, z] = c.at; Object.assign(c, { x: o.x + x, z: o.z + z, ready: true }); c.a.y = c.a.afloat = o.y; Object.assign(c.a, { x: c.x, z: c.z }); } else { Object.assign(c, this.home('người', c)); c.ready = false; } }
    for (const q of this.things) { if (q.zone) { const o = this.h.ZONE_OFFSETS[q.zone], [x, z] = q.at; Object.assign(q, { x: o.x + x, z: o.z + z, y: o.y + (q.up ?? 0) }); } else Object.assign(q, { y: 0, ...this.home('đồ', q) }); }
  }
  /** Chỗ của người hay đồ vật d ngoài trời, cộng phần đã dời trong F2 (map/spots.js). */
  home(kind, d) { const p = d.at(this), [dx, dz] = shiftOf(`${this.kit.tag}/${kind}/${SAME[d.id] ?? d.id}`); return { ...p, x: p.x + dx, z: p.z + dz }; }
  places() {
    this.anchor();
    const out = (kind, l) => l.filter((d) => !d.zone && !SAME[d.id] && (kind === 'người' || d.piece || d.act)).map((d) => { const p = d.at(this); return { id: `${this.kit.tag}/${kind}/${d.id}`, name: this.kit.names[d.id] ?? (typeof d.text === 'string' ? d.text : d.id), sheet: d.sheet, tint: d.tint, piece: d.piece, x: p.x, z: p.z, note: this.kit.note }; });
    return [...out('người', this.cast), ...out('đồ', this.things)];
  }

  /** Dựng lại đồ vật ngoài trời theo tiến độ. */
  build(sign) {
    this.built = sign; this.root.clear(); this.boxes = [];
    for (const q of this.things) {
      if (!q.piece || q.zone || !(q.show ?? q.when)?.(this)) continue;
      const m = q.m = (this.kit.pieces?.[q.piece] ?? PIECE[q.piece] ?? (() => prop(q.piece)))(); m.position.set(q.x, q.y ?? 0, q.z); m.rotation.y = q.ry ?? 0; if (q.scale) m.scale.setScalar(q.scale); this.root.add(m);
      for (const [x, z, w, d, hh] of q.solid ?? []) { const c = Math.cos(q.ry ?? 0), n = Math.sin(q.ry ?? 0); this.boxes.push({ inv: new THREE.Matrix4().makeRotationY(q.ry ?? 0).setPosition(q.x + x * c + z * n, hh / 2, q.z - x * n + z * c).invert(), half: { x: w / 2, y: hh / 2, z: d / 2 } }); }
    }
    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }
  /** Đồ vật đặt trong phòng theo tiến độ. */
  furnish() {
    for (const m of this.inside) m.removeFromParent(); this.inside = [];
    for (const q of this.things) if (q.piece && q.zone && (q.show ?? q.when)(this)) { const m = this.kit.pieces[q.piece](); m.position.set(q.at[0], q.up ?? 0, q.at[1]); m.rotation.y = q.ry ?? 0; if (q.scale) m.scale.setScalar(q.scale); this.rooms[q.zone].group.add(m); this.inside.push(m); }
  }
  sign() { return [S.stage(MQ), route(), g('gate'), outcome('mq'), at('chuông'), at('dầu'), at('sổ'), at('hứa'), outcome('chuông'), outcome('dầu'), outcome('sổ'), outcome('hứa'), g('bell'), g('dug'), g('sword'), this.key].join(); }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null;
    for (const a of [...this.anims]) { a.t += dt; const u = Math.min(1, a.t / a.dur); a.f(u); if (u >= 1) { this.anims.splice(this.anims.indexOf(a), 1); a.done(); } }
    if (!this.opened()) { this.root.visible = this.pin.visible = false; for (const c of this.cast) c.a.draw(0, false); return; }
    if (out) this.settle();
    if (!this.key) this.settle();
    const sail = !!this.ch.harbour.voyage, room = this.rooms[this.h._cur_zone];
    this.root.visible = out;
    const sg = this.sign(); if (sg !== this.built) this.build(sg);
    this.pos = pos; let best = 2.4, goal = null, gd = 1e9;
    const offer = (o, y, text, act, r = 2.4, pull = 1) => { const d = dist(o, pos); if (d < r && d * pull < best) { best = d * pull;   // pull: người đang có việc được ưu tiên hơn kẻ đứng cạnh
      this.near = { x: o.x, y, z: o.z, text, act }; } };
    for (const c of this.cast) {
      const here = c.zone ? c.zone === room?.id : out && !sail, d = here ? dist(c.acting ? c.a : c, pos) : 1e9, on = here && d < FAR && (c.acting || !!c.when(this));
      if (on && !c.ready) { if (d < FAR && !c.fixed) Object.assign(c, c.deck ? {} : this.land(c.x, c.z)); c.ready = true; Object.assign(c.a, { x: c.x, z: c.z }); if (c.face) c.a.look({ x: c.x + c.face[0], z: c.z + c.face[1] }); }
      c.on = on;
      if (on && c.act && !c.acting) { if (d < 3 && !c.still) c.a.look(pos); offer(c.a, c.a.y + 2.05, c.text ?? 'Nói chuyện', c.act, c.r, c.goal?.(this) ? 0.45 : 1); }
      c.a.draw(dt, on);
    }
    if (out && !sail) for (const q of this.guests()) if (q.act) offer(q.a, q.a.y + 2.05 * q.a.big, 'Nói chuyện', q.act);
    for (const q of this.things) {
      if (q.zone ? q.zone !== room?.id : !out || sail) continue;
      if (!q.act || !q.when(this)) continue;
      const d = dist(q, pos);
      offer(q, (q.y ?? 0) + (q.tip ?? 1.2), typeof q.text === 'function' ? q.text(this) : q.text, q.act, q.r ?? 2.2);
      if (q.goal !== false && d < gd) { gd = d; goal = [q.x, (q.y ?? 0) + (q.tip ?? 1.2) + 0.4, q.z]; }
    }
    this.pin.visible = !!goal && gd < FAR && !busy;
    if (this.pin.visible) { const t = this.ch.g.time; this.pin.position.set(goal[0], goal[1] + Math.sin(t * 3) * 0.1, goal[2]); this.pin.rotation.y = t * 2; }
    if (dt && out && !sail) this.fight(pos);
    this.run(dt, pos, out, busy, room, sail);
    if (dt && !busy && !sail) this.chatter(dt, pos, out);
    if (busy) this.near = null;
  }
  /** Việc riêng của chương ở mỗi khung hình. */
  run(dt, pos, out, busy, room, sail) {
    if (room?.sea) room.sea.update(this.ch.g.time);
    if (room?.id === 'lh_top') this.dress(room);
    this.lamp();
    if (dt && out && !sail) this.breeze(dt, pos);
    this.h._night_glow.omni_range = S.has_item('item_old_bronze_lantern') ? 7.5 : 5;
    if (dt && !busy && !sail) { mainTick(this, pos, dt, room); sideTick(this, pos, dt, room); }
  }
  /** Người của bản đồ (map/realmLife.js) đang có vai trong chương: {a, act, goal, fresh}. */
  guests() { return []; }
  /** Người ở trong nhà thì dấu trên bản đồ nằm ở cửa nào. */
  door() { return this.lh; }
  /** Người đang có việc cho Kael (map/questMarks.js). Ai ở trong nhà thì dấu trên bản đồ nằm ở cửa (door). */
  givers() {
    if (!this.opened() || !this.key) return [];
    // Cánh cửa, gốc cây có việc (things có giver) cũng mang dấu như người giao việc.
    const guests = this.guests().filter((q) => q.goal).map((q) => ({ x: q.a.x, z: q.a.z, mark: q.fresh ? 'chính?' : 'chính!', who: { on: !!q.a.node?.visible, x: q.a.x, y: q.a.y, z: q.a.z, big: q.a.big } }));
    return this.cast.filter((c) => c.act && c.goal?.(this) && c.when(this)).map((c) => ({ x: c.zone ? this.door(c.zone).x : c.x, z: c.zone ? this.door(c.zone).z : c.z, mark: `${c.side ? 'phụ' : 'chính'}${c.fresh?.(this) ? '?' : '!'}`, who: { on: c.on && !c.acting, x: c.a.x, y: c.a.y, z: c.a.z } })).concat(guests, this.things.filter((q) => q.giver && q.when(this) && q.wants(this)).map((q) => ({ x: q.zone ? this.door(q.zone).x : q.x, z: q.zone ? this.door(q.zone).z : q.z, mark: q.fresh(this) ? 'phụ?' : 'phụ!', who: { on: !!this.pos && !this.live && Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 40, x: q.x, y: (q.y ?? 0) + (this.kit.tag === 'ch3' ? (q.tip ?? 1.2) - 1.6 : 0.2), z: q.z } })));
  }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.ch.realm.project(n.x, n.y, n.z), n.text); }
  act() { const n = this.near; if (!n) return false; n.act(this); return true; }

  /** Đỉnh tháp đúng với lựa chọn đã lưu. */
  dress(r) {
    if (this.playing) return;
    const o = outcome('mq'), free = o === 'FREED_WRAITH' || o === 'BURNED_OWN_ARM_FUEL', fire = o === 'BURNED_OWN_ARM_FUEL';
    r.cage.visible = r.chains.visible = r.glass.visible = !free; r.broken.visible = free; r.flame.visible = r.sea.beam.visible = fire;
    r.lights.cage.light_energy = free ? 0 : 1.7 + Math.sin(this.ch.g.time * 5) * 0.4; r.lights.pan.light_energy = fire ? 3 + Math.sin(this.ch.g.time * 11) * 0.4 : 0;
    r.lever.rotation.z = o === 'KEPT_TORTURE_BEACON' ? 0.7 : -0.5;
    if (fire) { const k = 1 + Math.sin(this.ch.g.time * 9) * 0.08; r.flame.scale.set(1, k, 1); }
  }
  /** Đèn của ngọn hải đăng ngoài trời: tắt cho tới khi Kael đốt tay mình làm lửa. */
  lamp() {
    const o = this.lh, fire = outcome('mq') === 'BURNED_OWN_ARM_FUEL';
    if (!this.bulb || this.bulb.of !== o || this.bulb.fire !== fire) {
      const l = this.ch.world.lights.find((q) => q.placed && Math.hypot(q.pos.x - o.x, q.pos.z - o.z) < 3.5 && q.pos.y > 6); if (!l) return;
      this.bulb = { of: o, fire, l }; l.off = !fire; if (fire) l.n = { ...l.n, col: [0.62, 0.32, 1, 1], e: 3.4, r: 26 };
    }
    this.beam ??= lightCone(46, 5);
    if (this.beam.parent !== this.root) this.root.add(this.beam);
    this.beam.visible = fire; this.beam.position.set(o.x, this.wide ? 20.4 : 9.7, o.z); this.beam.rotation.y = this.ch.g.time * 0.35;
  }
  /** Sương xám quanh vịnh khi hải đăng còn mù; tiệm đèn đóng cửa thì đêm ở bến tối hơn. */
  shade(fog, u) {
    const p = this.pos; if (!opened() || !p || !this.lh) return;
    const t = this.ch.harbour.town.group.position, n = S.stage(MQ), near = (q, a, b) => 1 - THREE.MathUtils.smoothstep(dist(p, q), a, b), o = outcome('mq');
    const want = n > 0 || route() === 'HARBOR' ? Math.max(near(t, 90, 170), near(this.lh, 60, 130)) * (n < 3 ? 1 : o === 'FREED_WRAITH' ? 0.55 : 0.15) : 0;
    this.fogK += (want - this.fogK) * 0.02;
    if (this.fogK > 0.01) { const k = Math.min(1, (fog.color.r + fog.color.g + fog.color.b) * 0.8); fog.density += 0.012 * this.fogK; fog.color.lerp((this.grey ??= new THREE.Color()).set('#8b969c').multiplyScalar(k), 0.7 * this.fogK); }
    if (this.h._is_night && S.g('harbor_state/night_visibility_mult', 1) < 1) u.vignette_strength.value += 0.3 * near(t, 50, 90);
  }
  /** Bùa của Lena: gần bờ biển thì hồi thể lực nhanh hơn. */
  breeze(dt, pos) {
    if ((this.air = (this.air ?? 0) - dt) > 0) return;
    this.air = 1; let sea = false;
    if (S.has_item('item_fisher_charm')) for (let i = 0; i < 8 && !sea; i++) { const y = this.ch.physics.groundAt(pos.x + Math.cos(i * 0.785) * 14, pos.z + Math.sin(i * 0.785) * 14, 1, 1); sea = y !== null && y < DEEP; }
    this.h.sea_breeze = sea;
  }
  /** Người quanh đó buột miệng một câu, lời đồn đổi theo việc Kael đã làm. */
  chatter(dt, pos, out) {
    if (!out || (this.bark -= dt) > 0) return;
    this.bark = 6 + Math.random() * 6;
    const l = this.cast.filter((c) => c.on && !c.acting && c.say && dist(c.a, pos) < 12 && dist(c.a, pos) > 2.4), c = l[Math.floor(Math.random() * l.length)], t = c && [c.say(this)].flat().filter(Boolean);
    if (t?.length) this.ch.realm.say(c.a, t[Math.floor(Math.random() * t.length)], 4.2);
  }

  // ------------------------------------------------------------ phòng
  atmosphere(zone, env, sun) {
    const q = this.kit.rooms[zone], h = this.h; if (!q) return false;
    env.background_color = new Color(0, 0, 0); env.ambient_light_color = new Color(...q.amb.slice(0, 3)); env.ambient_light_energy = q.amb[3]; env.fog_enabled = false;
    sun.light_color = new Color(...q.sun.slice(0, 3)); sun.light_energy = q.sun[3]; sun.rotation_degrees = new Vector3(-55, -30, 0);
    h._cam_offset = new Vector3(0, ...q.cam); h._cam_look_add = new Vector3(0, 1, -1.2);
    h._dof_mat.set_shader_parameter('grade_tint', new Vector3(1, 1, 1.03));
    return true;
  }
  region_name(zone) { return this.kit.rooms[zone]?.name ?? ''; }
  enter(id) { const [x, z] = this.kit.rooms[id].enter; return this.h._enter_zone(id, new Vector3(x, 0.05, z)); }
  async leave(q, name) { await this.h._enter_zone('village', new Vector3(q.x, 0.1, q.z)); this.ch.g.ui.showRegion(name); }

  // ------------------------------------------------------------ đồ nghề diễn cảnh
  /** Lời thoại; mỗi dòng [người nói, câu]. */
  say(...l) { return this.h._say(l); }
  /** Câu Kael chọn nói, trả về số thứ tự. */
  /** Bảng lựa chọn y như Chương 1: tên Kael, nằm dưới màn hình, mỗi dòng là một câu Kael nói. Trả về số thứ tự. */
  ask(...opts) { return this.h._side._choose(opts); }
  /** Kael chọn trái ý người có mã id: đánh nhau với người ấy, xem ch1/duel.js. */
  async duel(id, o) { const c = this.cast.find((q) => q.id === id), was = c.acting; c.acting = true; if (!c.a.node) c.a.make(); try { return await duel(this.h, c.a, o); } finally { c.acting = was; } }
  anim(dur, f) { return new Promise((done) => this.anims.push({ t: 0, dur, f, done })); }
  wait(t) { return this.anim(t, () => {}); }
  sfx(k, db = -6, pitch = 1) { this.h._play_sfx(k, db, pitch); }
  burst(p, col, n = 14, size = 2.2) { this.h._spawn_hit_burst_3d(new Vector3(p.x, p.y, p.z), new Color(...col, 1), size, new Color(...col), n); }
  /** Chạy một cảnh: khoá điều khiển từ đầu tới cuối. */
  async scene(f) { const { h } = this; if (this.live) return; this.live = true; h._cinematic_lock = true; this.ch.g.keys.clear(); try { await f(); } finally { h._cinematic_lock = false; this.live = false; h._sync_hud(); } }
  /** Màn đen một nhịp, giữa chừng làm f. */
  async black(f) {
    const { h } = this;
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.5).finished; f();
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.7).finished;
  }
  /** Cho một người đi tới (x, z). */
  async walk(id, x, z, speed = 2.2) { const c = this.cast.find((q) => q.id === id), { a } = c; c.acting = true; const sp = a.speed; a.speed = speed; a.go(x, z); let last = 0; const dur = dist(a, { x, z }) / speed + 0.05; await this.anim(dur, (u) => { a.step((u - last) * dur); last = u; }); a.moving = false; a.goal = null; a.speed = sp; Object.assign(c, { x: a.x, z: a.z }); c.acting = false; }
  gold(n) { S.add_gold(n); this.h._sync_hud(); }
  save() { this.h._sync_hud(); }

  // ------------------------------------------------------------ quái
  get alive() { return this.foes.some((f) => !f.node.dead); }
  foe(kind, x, z, wake = 8) {
    const h = this.h, { sheet, tint, ...k } = FOES[kind], zone = h._cur_zone, o = h.ZONE_OFFSETS[zone];
    const node = h._side._spawn_enemy(zone, kind, new Dict({ ...k, sheet_path: `res://assets/anim8/${sheet}.png`, tint: new Color(...tint), aggro: wake, leash: 26, bounds: new Rect2(x - o.x - 30, z - o.z - 30, 60, 60) }), new Vector3(x - o.x, 0, z - o.z)), list = h._side._enemies;
    node._dir = h._vec_to_dir8(new Vector2(this.pos.x - x, this.pos.z - z));
    this.foes.push({ node, row: list[list.length - 1] });
  }
  clear() { const list = this.h._side._enemies; for (const f of this.foes) { const i = list.indexOf(f.row); if (i >= 0) list.splice(i, 1); f.node.queue_free(); } this.foes = []; }
  fight() { for (const f of this.foes) if (!f.node.dead) { const p = f.node.global_position, y = this.ch.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y; f.row.zone = this.h._cur_zone; } }
  dispose() { this.clear(); this.pin.removeFromParent(); }
}
