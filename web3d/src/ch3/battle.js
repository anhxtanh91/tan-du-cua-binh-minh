// Trận Cầu Rễ Bạc (docs/chapter3/04.Chuong-3.md, cảnh 9): Kael giữ đầu nam cây cầu qua năm đợt, rồi Vua Caelor gọi rễ và lá bạc xoá cả sườn đồi.
// Kẻ nào lọt qua đầu cầu thì phòng tuyến tụt. Phòng tuyến về 0 hay Kael gục thì đánh lại đợt đang dở. Nặng nhẹ theo các lựa chọn cũ: quest.js fate().
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { mirror } from '../engine/mirror.js';
import { Actor } from '../map/actor.js';
import { MOBS, mobCfg } from '../map/mobs.js';
import { shared } from '../materials.js';
import { Arena, NORTH, SOUTH } from './arena.js';
import { BattleHud } from './battleHud.js';
import { AT, BRIDGE, chose, fate, g, s, stage, to } from './quest.js';
import { pad } from '../engine/gamepad.js';
import { filmSound } from '../engine/audio.js';

const K = 'Kael', KING = 'Vua Caelor', SERA = 'Seraphina', LIOREN = 'Lioren', BERTRAM = 'Bertram', GHAZ = 'Ghazrak', TANIEL = 'Taniel', MOSS = 'Dân Xóm Rêu';
const PASS_Z = 12.6, FROM = -33, MAX = 8, COST = { goblin: 5, goblin_bow: 5, goblin_bomb: 6, orc: 10, orc_axe: 9, goblin_rider: 8, troll: 25, orc_chief: 60 };
const rnd = (a, b) => a + Math.random() * (b - a), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Người của ta trên cầu: đứng giữ chỗ, thấy địch gần thì lao ra. */
class Ally {
  constructor(b, o) { Object.assign(this, { cd: Math.random(), out: 0, ...o }); this.b = b; const w = b.o; this.a = new Actor(b.h, { sheet: o.sheet, tint: o.tint, scale: o.scale ?? 1, zone: BRIDGE, x: w.x + o.x, z: w.z + o.z, speed: 3.1 }); this.a.afloat = w.y; this.post = { x: w.x + o.x, z: w.z + o.z }; this.full = this.hp; this.a.dir = b.h._vec_to_dir8(new Vector2(0, -1)); }
  get up() { return this.out <= 0; }
  update(dt) {
    const { a, b } = this;
    if (this.out > 0) { this.out -= dt; a.draw(0, true); if (a.node) { a.node._floor = false; a.node.rotation = new Vector3(-Math.PI / 2 + 0.30, 0, 0); } a.lift = 0.08; a.moving = false; if (this.out <= 0 && !this.dead) { this.hp = this.full; if (a.node) { a.node._floor = true; a.node.rotation = new Vector3(0, 0, 0); } a.lift = 0; } else if (this.dead) this.out = 9; return; }
    if (this.acting) { a.draw(dt, true); return; }
    this.cd -= dt; const l = b.live, e = l.length && l.reduce((m, q) => (flat(q.global_position, a) < flat(m.global_position, a) ? q : m)), d = e ? flat(e.global_position, a) : 1e9;
    if (this.bow) { a.moving = false; if (e && d < 24) { a.look(e.global_position); if (this.cd < 0) { this.cd = this.every * rnd(0.85, 1.2); b.loose(this, e); } } }
    else if (e && d < 6.5 && Math.abs(e.position.z - (this.post.z - b.o.z)) < 7.5) {
      if (d > 1.35) { a.go(e.global_position.x, e.global_position.z); a.step(dt); } else { a.moving = false; a.look(e.global_position); }
      if (d < 1.7) {
        // địch vướng người này thì không đi tiếp được, trừ khi nó đang nhắm Kael
        if (!e.boss) e.home = e.position.copy(); e.held = 0.4;
        if (this.cd < 0) { this.cd = rnd(1, 1.4); const p = e.global_position, v = new Vector2(p.x - a.x, p.z - a.z).normalized(); b.h._spawn_slash_fx_3d(new Vector3(a.x, a.y, a.z), v, b.h._slash_hero_tex, new Color(1.1, 1.05, 0.9, 1), 2, -34, 24, new Color(1, 0.9, 0.7)); b.hurt(e, this.dmg); if (Math.random() < 0.5) { this.hp -= e.dmg * 0.75; b.h._spawn_hit_burst_3d(new Vector3(a.x, a.y + 0.9, a.z), new Color(1.3, 0.5, 0.45, 1), 1.6, new Color(0.9, 0.25, 0.2), 8); } }
      }
    } else if (flat(a, this.post) > 0.3) { a.go(this.post.x, this.post.z); a.step(dt); } else { a.moving = false; a.dir = b.h._vec_to_dir8(new Vector2(0, -1)); }
    if (this.hp <= 0) { this.out = 14; b.h._play_sfx('hiss', -12, 0.7); }
    a.draw(dt, true);
  }
}

export class Battle {
  constructor(c) {
    this.c = c; this.ch = c.ch; this.h = c.h; this.on = false; this.time = 0; this.cam = null;
    const r = this.room = c.rooms[BRIDGE], o = this.o = r.o; r.boxes.length = 0;
    const box = (x, y, z, w, hh, d) => r.boxes.push({ inv: new THREE.Matrix4().setPosition(o.x + x, o.y + y, o.z + z).invert(), half: { x: w / 2, y: hh / 2, z: d / 2 } });
    box(0, -0.5, -14.5, 8.2, 1, 53); box(0, -0.5, SOUTH + 7, 34, 1, 14);
    for (const e of [-1, 1]) { box(e * 4.2, 1.5, -14.5, 0.5, 3, 53); box(e * 10.4, 1.5, SOUTH + 0.6, 12.4, 3, 0.8); box(e * 15.6, 1.5, SOUTH + 6, 0.6, 3, 13); box(e * 7.3, 1.5, SOUTH + 3.4, 2.4, 3, 2.2); }
    box(0, 1.5, -37, 9, 3, 0.6); box(0, 1.5, SOUTH + 9.5, 34, 3, 0.8);
    this.block = { inv: new THREE.Matrix4().setPosition(o.x, o.y + 1, o.z - 12).invert(), half: { x: 4.2, y: 1, z: 0.6 } };
  }
  /** Địch còn sống trên cầu. */
  get live() { return this.c.foes.filter((f) => !f.node.dead && f.node._dying <= 0).map((f) => f.node); }
  build() {
    if (this.arena) return; const f = this.fate = fate(); this.arena = new Arena(this.room.group, f); this.hud = new BattleHud(this.ch.hud.ui.root); this.allies = []; this.balls = []; this.folk = [];
    const bow = (x, z, more = {}) => this.allies.push(new Ally(this, { sheet: 'aelion', tint: [[0.84, 1, 0.82], [0.92, 0.95, 1.05], [0.85, 0.9, 0.7]][this.allies.length % 3], bow: true, dmg: 8, every: 1.9, hp: 1, x, z, ...more }));
    for (const [x, z] of [[-9.5, 12.6], [9.4, 12.8], [-11.6, 13.4], [11.8, 13.6], [-4.9, 13.8], [5, 14.2], ...(chose('camp') === 'EXPELLED' ? [[-13.4, 12.6], [13.6, 12.6], [-2.6, 15.4], [3, 15.8]] : [])]) bow(x, z);
    this.lioren = this.allies[4]; this.sera = this.allies.push(new Ally(this, { sheet: 'seraphina', bow: true, dmg: 16, every: 1.5, hp: 1, x: 2.9, z: 9.4 })) && this.allies.at(-1); this.sera.rest = true;
    for (const x of [-2.4, 2.4]) this.allies.push(new Ally(this, { sheet: 'aelion', tint: [0.95, 0.9, 0.75], dmg: 12, hp: 120, x, z: 4.5 }));
  }

  // ------------------------------------------------------------ bắt đầu
  start() {
    if (this.on || stage() !== AT.cầu) return; this.build(); this.on = true; this.phase = Math.max(1, g('phase', 0) || 0); this.line = g('line', null) ?? this.fate.line; this.cool = 0;
    const { h, ch } = this; h._is_night = true; ch.horses.riding.on && ch.horses.riding.dismount(true); if (this.phase === 1) h._p_hp = Math.max(30, h._p_max_hp * this.fate.start);
    this.run().catch((e) => { console.error(e); });
  }
  key(code, free) { if (code !== 'KeyT') return false; if (free && this.fighting) this.volley(); return true; }
  async run() {
    const { c, h } = this, scene = (f) => c.scene(f);
    this.arena.moon(0); this.ready = false; this.ch.hud.el.classList.add('brg'); if (this.phase > 2 && this.fate.axes) this.loggers();
    if (!g('intro')) { await scene(() => this.intro()); s('intro', 1); } else await c.wait(0.5);
    while (this.on && this.phase <= 5) {
      const p = this.phase; s('phase', p); s('line', this.line); c.save(); this.ready = true; if (!this.film) this.hud.show(true); this.sera.rest = p < 3;
      const keep = this.line; await scene(() => this.before(p)); if (!this.on) return;
      const won = await this.fight(p); if (!this.on) return;
      this.c.clear(); this.wipe();
      if (!won) { this.fell = (this.fell ?? 0) + 1;      // gục nhiều lần ở một đợt thì lần sau quái đánh nhẹ dần, không ai kẹt mãi ở đây
        this.line = Math.max(keep, 50); await scene(() => c.fallen(this.why === 'line' ? 'Chúng qua được cầu rồi... Không. Lại. Lại lần nữa.' : undefined)); const q = h._player.position; q.x = this.o.x; q.z = this.o.z + 8; continue; }
      h._p_hp = Math.min(h._p_max_hp, h._p_hp + 50); h._sync_hud(); this.fell = 0; this.scar = 0; this.phase = p + 1;
    }
    if (this.on) await scene(() => this.spell());
  }
  /** Chỉ diễn một cảnh của trận (gallery.js): intro, duelScene hay spell. */
  async showOnly(name) { await this.c.enter(BRIDGE); this.build(); Object.assign(this, { on: true, phase: 1, line: 100, cool: 0, ready: false }); this.h._is_night = true; this.arena.moon(name === 'spell' ? 1 : 0.2); this.ch.hud.el.classList.add('brg'); if (name === 'duelScene' && this.fate.axes) this.loggers(); await this.c.scene(() => this[name]()); if (this.on) this.stop(); }

  // ------------------------------------------------------------ các đợt
  /** Danh sách thả quân của đợt p: [giây, loại, x]. */
  plan(p) {
    const l = [], add = (n, kind, t0, gap) => { for (let i = 0; i < n; i++) l.push([t0 + i * gap + rnd(0, 0.8), kind, rnd(-3, 3)]); };
    if (p === 1) { add(4, 'goblin', 0.5, 0.7); add(5, 'goblin', 9, 2.2); add(4, 'goblin_bow', 12, 5); add(4, 'goblin', 26, 1.4); }
    if (p === 2) { add(3, 'orc', 0.5, 2.5); add(3, 'orc_axe', 10, 8); add(4, 'goblin', 16, 3); add(2, 'orc', 28, 6); }
    if (p === 3) { add(3, 'goblin_rider', 0.5, 0.8); add(this.fate.trolls ? 2 : 0, 'troll', 8, 15); add(3, 'goblin_bomb', 10, 6); add(3, 'orc', 14, 6); add(4, 'goblin_rider', 24, 3); add(2, 'orc_axe', 28, 4); }
    if (p === 4) add(8, 'goblin', 14, 9);
    if (p === 5) { add(8, 'goblin', 0.2, 1.6); add(5, 'orc', 2, 3); add(4, 'goblin_rider', 5, 4); add(3, 'orc_axe', 8, 4); }
    return l.sort((a, b) => a[0] - b[0]);
  }
  spawn(kind, x, z = FROM, more = {}) {
    const { h } = this, k = MOBS[kind], cfg = mobCfg(k), rush = kind === 'goblin_rider';
    const e = h._side._spawn_enemy(BRIDGE, 'giữ cầu', new Dict({ ...cfg, speed: k.speed * 1.35, dmg: k.dmg * this.ease * this.fate.pain, max_hp: Math.round(k.hp * (k.hp > 100 && kind !== 'troll' ? 0.75 : 1)), gold_drop: Math.round(k.gold / 2), aggro: k.hit && k.hit.kind !== 'húc' ? k.hit.range + 1.5 : rush ? 6.5 : 5.2, leash: 200, bounds: new Rect2(-3.6, -36.4, 7.2, 60), ...more }), new Vector3(x, 0, z));
    e.home = new Vector3(Math.max(-3.2, Math.min(3.2, x + rnd(-1, 1))), 0, SOUTH + 6); e.kind = kind; e.lane = e.home.copy(); this.c.foes.push({ node: e, row: h._side._enemies.at(-1) }); return e;
  }
  async fight(p) {
    const { c, h, arena: A } = this, list = this.left ? this.left.map((k, i) => [0.5 + i * 2.8, k, rnd(-3, 3)]) : this.plan(p), n = list.length, frame = () => c.frame(); let t = 0, last = this.time, boss = null; const lock = h._cinematic_lock;
    h._cinematic_lock = false; this.fighting = true; this.why = ''; this.left = null;      // left: gục giữa đợt thì chỉ còn phải đánh những tên chưa chết this.fires = p >= 2 && p <= 4 ? 4 : 0; this.boss = null;
    if (p === 4) { boss = this.spawn('orc_chief', 0, -9, { display_name: 'Ghazrak Nanh Gãy', max_hp: 620, dmg: 24 * this.fate.pain, aggro: 90, gold_drop: 120, px: 0.0555, tall: 3.1 }); boss.boss = true; if (this.scar) boss.hp = this.scar; this.boss = boss; }
    try {
      for (;;) {
        await frame(); if (!this.on || !this.ch.host) return false;
        t += this.time - last; last = this.time;
        if (h._p_hp <= 1) { this.why = 'hp'; if (p < 4) this.left = [...this.live.map((e) => e.kind), ...list.map((q) => q[1])]; if (boss) this.scar = boss.hp; return false; } if (this.line <= 0) { this.why = 'line'; return false; }
        while (list.length && list[0][0] < t && this.live.length < MAX - (p === 4 ? 4 : 0)) { const [, kind, x] = list.shift(); this.spawn(kind, x); }
        if (list.length && !this.live.length && t < list[0][0] - 1) t = list[0][0] - 1;      // hết địch thì đợt sau tới sớm hơn
        this.moonTo = (p - 1 + (p === 4 ? 1 - boss.hp / boss.max_hp : p === 5 ? t / 24 : 1 - (list.length + this.live.length * 0.5) / n)) / 5;
        if (p === 4 && boss.dead) return true; if (p === 5 && t > 24) return true; if (p < 4 && !list.length && !this.live.length) return true;
      }
    } finally { this.fighting = false; h._cinematic_lock = lock; this.boss = null; this.ch.g.ui.setBoss(null); A.U.uMarch.value = 0; }
  }
  /** Mỗi khung hình trong trận: địch lọt cầu, rào cọc, đá lửa. */
  watch(dt) {
    const { h, o } = this;
    for (const f of [...this.c.foes]) {
      const e = f.node; if (e.dead || e._dying > 0) continue;
      e.held = (e.held ?? 0) - dt; if (e.held <= 0 && !e.boss) { e.home = e.lane; const k = h._player.position; if (e._windup <= 0 && e._strike <= 0 && e.root_t <= 0 && flat(k, e.global_position) > e.aggro) e.position.z += e.speed * 0.45 * dt; }
      if (this.wood > 0 && e.position.z > -13.8 && e.position.z < -11.5) { e.position.z = -13.8; e.home = e.position.copy(); e.held = 0.2; this.wood -= dt * (e.kind === 'troll' ? 30 : 5); if (Math.random() < dt * 2) { this.c.burst({ x: e.global_position.x, y: o.y + 0.9, z: o.z - 12.4 }, [0.6, 0.45, 0.28], 5, 1); this.c.sfx('clang', -20, 0.5); } if (this.wood <= 0) this.smash(); }
      if (e.position.z > PASS_Z && !e.boss) { this.line -= COST[e.kind] ?? 8; this.hud.hurt(); h._play_sfx('horn', -16, 1.5); h._flash(new Color(0.8, 0.12, 0.08, 0.22), 0.4); const i = h._side._enemies.indexOf(f.row); if (i >= 0) h._side._enemies.splice(i, 1); e.queue_free(); this.c.foes.splice(this.c.foes.indexOf(f), 1); }
    }
    if (this.boss && !this.boss.dead) this.ch.g.ui.setBoss('Ghazrak Nanh Gãy', this.boss.hp, this.boss.max_hp);
    if (this.fires > 0 && (this.fires -= dt) <= 0) { this.fires = this.fate.balls * rnd(0.8, 1.25); const p = h._player.position; for (let i = 0, k = this.fate.blue ? 2 : 1; i < k; i++) this.ball(i ? rnd(-3.2, 3.2) : Math.max(-3.4, Math.min(3.4, p.x - o.x + rnd(-1, 1))), Math.max(-30, Math.min(9, p.z - o.z + rnd(-2.5, 2)))); }
  }
  smash() { this.wood = 0; const A = this.arena; if (A.stakes) { A.stakes.visible = false; for (let i = -3; i <= 3; i++) this.c.burst({ x: this.o.x + i, y: this.o.y + 0.8, z: this.o.z - 12 }, [0.55, 0.42, 0.28], 9, 2); this.c.sfx('clang', -4, 0.4); this.h._shake(0.2, 0.3); } this.sync(); }
  sync() { const l = this.room.boxes, i = l.indexOf(this.block); if (this.wood > 0 && i < 0) l.push(this.block); if (!(this.wood > 0) && i >= 0) l.splice(i, 1); }

  // ------------------------------------------------------------ đá lửa của orc
  ball(x, z) {
    const m = new THREE.Group(), col = this.fate.blue ? ['#7fd4ff', '#d8f6ff'] : ['#ff7a24', '#ffe08a']; m.add(new THREE.Mesh(Battle.rock ??= new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: col[1], toneMapped: false, fog: false })), new THREE.Mesh(Battle.halo ??= new THREE.IcosahedronGeometry(0.95, 2), new THREE.MeshBasicMaterial({ color: col[0], transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })));
    const from = V(rnd(-26, 26), 13, -78); this.room.group.add(m); this.balls.push({ m, from, to: V(x, 0, z), t: 0, T: 2.1, trail: 0, key: {} }); this.c.sfx('hiss', -16, 0.5);
  }
  fly(dt) {
    const { o, h } = this;
    for (const b of this.balls) {
      b.t += dt; const u = Math.min(1, b.t / b.T); b.m.position.lerpVectors(b.from, b.to, u); b.m.position.y += Math.sin(u * Math.PI) * 13; b.m.rotation.x += dt * 9;
      this.ch.shots.warn(b.key, { x: o.x + b.to.x, y: o.y, z: o.z + b.to.z }, 2.1, u);
      if ((b.trail -= dt) < 0 && u > 0.35) { b.trail = 0.05; const p = b.m.position; h._spawn_hit_burst_3d(new Vector3(o.x + p.x, o.y + p.y, o.z + p.z), this.fate.blue ? new Color(0.5, 0.9, 1.4, 0.6) : new Color(1.4, 0.6, 0.2, 0.6), 1.1, this.fate.blue ? new Color(0.4, 0.8, 1) : new Color(1, 0.5, 0.15), 3); }
      if (u < 1) continue;
      b.dead = true; b.m.removeFromParent(); const at = new Vector3(o.x + b.to.x, o.y + 0.3, o.z + b.to.z), c = this.fate.blue ? [0.45, 0.85, 1] : [1, 0.5, 0.15];
      for (const [k, n] of [[5, 26], [3, 16]]) h._spawn_hit_burst_3d(at, new Color(c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, 1), k, new Color(...c), n); this.ch.shots.quake(at, 0.6);
      const p = h._player.position; if (Math.hypot(p.x - at.x, p.z - at.z) < 2.1 && h._p_dash_t <= 0 && this.fighting) { h._p_hp = Math.max(1, h._p_hp - 18 * this.ease * this.fate.pain * (h._p_guarding ? 0.4 : 1) * h._side_damage_mult()); h._p_hurt_t = 0.22; h._shake(0.35, 0.3); h._sync_hud(); }
      for (const e of this.live) if (flat(e.global_position, at) < 1.8 && !e.boss) e.take_hit(14, true);
      if (Math.abs(b.to.x) > 1.6) this.arena.burn(Math.sign(b.to.x) * 4.3, b.to.z);
    }
    this.balls = this.balls.filter((b) => !b.dead);
  }
  wipe() { for (const b of this.balls) b.m.removeFromParent(); this.balls = []; this.ch.shots.clear_all(); }

  // ------------------------------------------------------------ cung thủ và tù và
  /** Đòn của đồng đội: không hiện chữ truyện tranh, để dành cho Kael. */
  hurt(e, d) { const { h } = this; h._on_hit = () => {}; try { e.take_hit(d, true); } finally { delete h._on_hit; } }
  /** Sức đánh của orc: giảm dần sau mỗi lần Kael gục ở cùng một đợt. */
  get ease() { return Math.max(0.4, 0.8 - 0.12 * (this.fell ?? 0)); }
  loose(a, e) { if (a.rest) return; const p = e.global_position; this.c.arrows.shoot({ x: a.a.x, y: a.a.y + 1.25, z: a.a.z }, { x: p.x, y: p.y + 1, z: p.z }, { T: 0.3 + flat(p, a.a) * 0.018, lift: 0.5 + flat(p, a.a) * 0.05, k: a === this.sera ? 1.25 : 0.9, col: a === this.sera ? '#eafff4' : '#bfe8ff', hit: () => { if (!e.dead) this.hurt(e, a.dmg); } }); }
  /** Chỗ trên mặt cầu mà chuột đang chỉ. */
  aim() {
    const m = this.ch.g.mouse?.at, stick = pad.aim, { o, h } = this, p = h._player.position, y = o.y + 0.1; let x = p.x + h._p_facing_vec.x * 8, z = p.z + h._p_facing_vec.y * 8;
    if (stick) { x = p.x + mirror.k * stick.x * 15; z = p.z + stick.z * 15; }      // cần phải gạt tới đâu thì xa tới đó
    if (m) { const r = (this.ray ??= new THREE.Raycaster()); r.setFromCamera(new THREE.Vector2(((m.x / innerWidth) * 2 - 1) * mirror.k, 1 - (m.y / innerHeight) * 2), h._cam.three); const { origin: a, direction: d } = r.ray, t = d.y < -0.01 ? (y - a.y) / d.y : 80; x = a.x + d.x * t; z = a.z + d.z * t; }
    return { x: Math.max(o.x - 3.6, Math.min(o.x + 3.6, x)), y, z: Math.max(o.z - 35, Math.min(o.z + 11, z)) };
  }
  volley() {
    if (this.cool > 0) { this.h._toast('Cung thủ đang lắp tên.'); return; }
    this.cool = this.fate.horn; const to = this.aim(), key = {}, { h } = this, n = this.fate.rain; h._play_sfx('horn', -5, 1.25); this.marks = { to, key, t: 0 };
    this.rainOn(to, n, 3.3, 0.5); this.c.wait(0.75).then(async () => { for (let i = 0; i < 4; i++) { h._play_sfx('hiss', -9, 1.5 + i * 0.12); await this.c.wait(0.16); } }); h._shake(0.05, 1.2);
    this.c.wait(1.15).then(async () => { for (let i = 0; i < 3; i++) { for (const e of this.live) if (flat(e.global_position, to) < 3.6) { this.hurt(e, e.boss ? 9 : 17); if (!e.boss) e.root_t = Math.max(e.root_t, 0.35); } await this.c.wait(0.2); } });
  }
  rainOn(to, n, r, late) { const { o } = this; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = Math.sqrt(Math.random()) * r, x = to.x + Math.cos(a) * q, z = to.z + Math.sin(a) * q; this.c.arrows.shoot({ x: o.x + rnd(-15, 15), y: o.y + rnd(7, 12), z: o.z + rnd(20, 27) }, { x, y: to.y, z }, { T: rnd(0.85, 1.1), lift: rnd(6, 10), wait: rnd(0, late), stick: rnd(1, 2.6), k: 1.25, col: ['#d6f6ff', '#a8e6ff', '#eafff6'][i % 3] }); } }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt) {
    if (!this.on) return; this.dt = dt;
    const { h, o, arena: A } = this; this.time += dt; if (h._cur_zone !== BRIDGE) { if (!this.leaving) this.stop(); return; }
    A.update(dt); this.look = (this.look ?? 0) + ((this.moonTo ?? 0) - (this.look ?? 0)) * Math.min(1, dt * 0.8); A.moon(this.look);
    if (dt) { for (const a of this.allies) a.update(dt); for (const q of this.folk) { q.step(dt); q.draw(dt, true); } if (this.fighting) { this.watch(dt); } this.fly(dt); if (this.king) this.king.draw(dt, true); }
    this.cool = Math.max(0, this.cool - (this.fighting ? dt : 0)); this.hud.set({ line: Math.max(0, this.line), horn: 1 - this.cool / this.fate.horn });
    if (this.marks && dt) { const m = this.marks; m.t += dt; if (m.t < 1.4) this.ch.shots.warn(m.key, m.to, 3.3, Math.min(1, m.t / 1.2)); else this.marks = null; }
    // thỉnh thoảng một loạt tên lửa vụt qua đầu sang sườn đồi, cho thấy cả thành đang đánh
    if (this.fighting && (this.far = (this.far ?? 4) - dt) < 0) { this.far = rnd(5, 9); const x = rnd(-24, 24); for (let i = 0; i < 34; i++) { const z = -50 - rnd(0, 26), X = x + rnd(-9, 9); this.c.arrows.shoot({ x: o.x + rnd(-24, 24), y: o.y + 8, z: o.z + 26 }, { x: o.x + X, y: o.y + 4 + (-z - 50) * 0.16, z: o.z + z }, { T: rnd(1.3, 1.7), lift: 13, wait: rnd(0, 0.7), stick: 0.4, k: 1.6 }); } h._play_sfx('hiss', -20, 1.6); }
    if (this.cam) { const c = this.ch.camera, q = this.cam; c.position.set(o.x + q.p.x, o.y + q.p.y, o.z + q.p.z); c.lookAt(o.x + q.l.x, o.y + q.l.y, o.z + q.l.z); c.updateMatrixWorld(); }
    this.far0 ??= this.ch.camera.far; if (this.ch.camera.far < 420) { this.ch.camera.far = 420; this.ch.camera.updateProjectionMatrix(); }
  }
  shade(fog, u) { if (!this.on || this.h._cur_zone !== BRIDGE) return; fog.color.set('#101b2c'); fog.density = 0.0052; this.ch.scene.background.set('#050a14'); shared.uLitCap.value = 99; u.dof_strength.value = 0.12; u.vignette_strength.value = 0.34; }

  // ------------------------------------------------------------ máy quay góc cố định (+Z, dx=0, giữ nguyên FOV giống cảnh Lyra đem thuốc)
  shot(l, zoom = 1) {
    this.cut(true); this.camJob = null;
    const off = Battle.OFF;
    this.cam = { l: l.clone(), p: l.clone().addScaledVector(off, zoom), z: zoom };
  }
  focus(l, T = 0.9, zoom = 1) {
    const off = Battle.OFF, job = this.camJob = {};
    if (!this.cam) { this.shot(l, zoom); return Promise.resolve(); }
    const aL = this.cam.l.clone(), bL = l.clone(), aZ = this.cam.z ?? 1;
    return this.c.anim(T, (u) => {
      if (this.camJob !== job || !this.cam) return;
      const k = 0.5 - 0.5 * Math.cos(Math.PI * u), z = aZ + (zoom - aZ) * k;
      this.cam.l.lerpVectors(aL, bL, k); this.cam.p.copy(this.cam.l).addScaledVector(off, z); this.cam.z = z;
    });
  }
  async back(T = 0.9) {
    const p = this.h._player.position, { o } = this;
    await this.focus(V(p.x - o.x, p.y - o.y + 1.8, p.z - o.z - 1.2), T, 1);
    this.cam = null; this.cut(false);
  }
  cut(on) { if (on !== this.film) { this.film = on; this.ch.g.ui.cinemaBars(on, 0.3); this.ch.hud.el.classList.toggle('cut', on); this.hud.show(!on && this.ready); } }
  ramp(u, to, T) { const from = u.value; return this.c.anim(T, (k) => { u.value = from + (to - from) * k; }); }
  drum(n = 4, gap = 0.42) { return (async () => { for (let i = 0; i < n; i++) { filmSound('thud', 0.72, 0.65); this.h._shake(0.035, 0.14); await this.c.wait(i % 2 ? gap * 1.25 : gap * 0.75); } })(); }
  async fadeFolk(list, T = 0.9) {
    await this.c.anim(T, (u) => {
      const a = 1 - u * u * (3 - 2 * u);
      for (const q of list) if (q.spr) q.spr.modulate = new Color(...(q.tint ?? [1, 1, 1]), a);
    });
    for (const q of list) q.free();
  }
  async collapseActor(a, dur = 0.78) {
    if (!a.node) a.draw(0, true);
    await this.c.anim(dur, (u) => {
      if (!a.node) return;
      if (u < 0.32) {
        const k = u / 0.32;
        a.node.rotation = new Vector3(0.1 * Math.sin(k * Math.PI * 2), 0, -0.09 * Math.sin(k * Math.PI));
        a.node.scale = new Vector3(1 + 0.04 * k, 1 - 0.08 * k, 1);
      } else if (u < 0.6) {
        const k = (u - 0.32) / 0.28;
        a.node.rotation = new Vector3(0.24 * k, 0, 0);
        a.node.scale = new Vector3(1 + 0.08 * k, 0.92 - 0.18 * k, 1);
      } else {
        const k = (u - 0.6) / 0.4;
        a.node._floor = false;
        a.node.rotation = new Vector3(0.24 + (-Math.PI / 2 + 0.30 - 0.24) * k * k, 0, 0);
        a.node.scale = new Vector3(1.08 - 0.06 * k, 0.74 + 0.2 * k, 1);
        a.lift = 0.08 * k;
      }
    });
    filmSound('thud', 0.75, 0.88); this.c.burst({ x: a.x, y: this.o.y + 0.12, z: a.z }, [0.46, 0.42, 0.34], 9, 0.9);
  }

  // ------------------------------------------------------------ các cảnh trước mỗi đợt
  folkAt(list, sheets, speed = 4.6) { const { o, h } = this; this.folk = list.map(([x, z], i) => { const a = new Actor(h, { sheet: sheets[i % sheets.length], tint: [0.88, 0.95, 0.82], x: o.x + x, z: o.z + z, zone: BRIDGE, speed }); a.afloat = o.y; return a; }); }
  async intro() {
    const { c, arena: A, h } = this, U = A.U, barred = this.fate.stakes;
    h._player.position.x = this.o.x; h._player.position.z = this.o.z + 8.4; h._p_facing_vec = new Vector2(0, -1); h._p_dir_idx = h._vec_to_dir8(new Vector2(0, -1));
    this.wood = barred ? 160 : 0; this.sync();
    this.shot(V(0, 12, -62), 3.4);
    filmSound('hornWave', 0.95, 0.78); U.uMarch.value = 1; this.drum(9);
    await this.focus(V(0, 11, -72), 3.2, 3.2);
    await this.focus(V(0, 10, -76), 2.6, 2.9);
    U.uMarch.value = 0; await c.wait(0.75);
    await c.say([LIOREN, 'Chúng dừng lại rồi.'], [SERA, 'Chúng đang đếm chúng ta.']);
    this.shot(V(0, 8.5, -72), 2.5); await c.wait(0.6);
    filmSound('hornWave', 1.0, 0.62); c.sfx('hiss', -4, 0.35); h._shake(0.24, 1.5);
    this.ramp(U.uRoar, 1, 0.2); await c.wait(1.85); await this.ramp(U.uRoar, 0, 0.38);
    if (barred) {
      this.folkAt([[-2.2, -14.6], [-0.8, -15.2], [0.7, -14.5], [2, -15.4], [0.1, -16.6]], ['oriel', 'aelion', 'maelor']);
      this.shot(V(0, 1.25, -14.2), 0.95);
      await c.wait(0.5);
      await c.say([MOSS, 'Mở rào ra! Lioren! Nhà cạnh giếng đây!'], [MOSS, 'Kéo lũ trẻ qua trước!'], [LIOREN, '...'], [K, 'Đừng ai mở.']);
      await this.focus(V(0, 1.4, -13.2), 1.3, 1.12);
      filmSound('cloth', 0.6, 0.72); await this.fadeFolk(this.folk, 1.0); this.folk = [];
      await c.say([SERA, 'Họ thôi gọi rồi.']);
    } else {
      this.folkAt([[-2.4, -30], [-0.9, -31.5], [0.6, -29.4], [2, -31], [0, -33.6], [1.4, -34.8], [-1.6, -34.4]], ['oriel', 'aelion', 'maelor'], 6.2);
      for (const [i, a] of this.folk.entries()) a.go(this.o.x + (i % 2 ? 1 : -1) * (0.6 + i * 0.3), this.o.z + 15);
      this.shot(V(0, 1.3, -16), 1.25);
      await c.wait(2.4); await c.say([MOSS, 'Chạy đi! Chúng sát sau lưng!'], [LIOREN, 'Đủ mười một rồi! Không kịp dựng rào đâu!']);
      for (const a of this.folk) a.free(); this.folk = [];
    }
    await this.back(1.1);
  }
  async before(p) {
    const { c, arena: A, h } = this, U = A.U;
    if (p < 3) { this.wood = this.fate.stakes ? (this.wood > 0 ? this.wood : p === 1 ? 160 : 90) : 0; if (A.stakes) A.stakes.visible = this.wood > 0; } else { this.wood = 0; if (A.stakes) A.stakes.visible = false; } this.sync(); A.douse();
    if (p === 1) h._toast('Đừng để chúng lọt qua đầu cầu. Bấm T để thổi tù và, tên sẽ rơi xuống chỗ con trỏ chuột.');
    if (p === 2) { this.drum(6); await c.say([SERA, 'Orc xuống đấy.'], ...(this.fate.blue ? [[LIOREN, 'Lửa xanh? Chúng lấy ở đâu?'], [K, '...']] : [[LIOREN, 'Đá lửa! Tránh bóng!']])); if (this.fate.axes && !this.axemen) await this.help(); }
    if (p === 3) {
      if (this.fate.trolls) { await c.say([TANIEL, 'Troll! Hai con!'], [SERA, 'Bắn vào đầu gối!']); } else await c.say([LIOREN, 'Sói! Chúng cưỡi sói!'], [SERA, 'Cắm giáo xuống!']);
      await c.say([SERA, 'Đưa ta cái nạng. Ta đứng cạnh ngươi.']);
    }
    if (p === 4) await this.duelScene();
    if (p === 5) await c.say([LIOREN, 'Ghazrak gục rồi!'], [SERA, 'Đừng mừng. Nhìn lên đồi kìa.']);
    this.drum(5); filmSound('hornWave', 0.72, 0.8 + p * 0.05); if (p === 5 || p === 3) U.uMarch.value = 1;
  }
  loggers() {
    if (this.axemen) return; this.axemen = []; const S = ['porter', 'farmer', 'hanna', 'porter', 'farmer', 'walker', 'walker'], P = [[0, 1], [-2.7, 1.4], [2.7, 1.6], [-1.3, 2.8], [1.4, 3], [-3, 5.6], [3, 5.8]];
    for (let i = 0; i < this.fate.axes; i++) { const a = new Ally(this, { sheet: S[i], tint: i ? [0.8, 0.76, 0.72] : [0.86, 0.82, 0.76], scale: i ? 1 : 1.08, dmg: i ? 11 : 18, hp: i ? this.fate.axeHp : this.fate.axeHp * 1.6, x: P[i][0], z: P[i][1] }); this.axemen.push(a); this.allies.push(a); }
  }
  async help() {
    const { c } = this; this.loggers(); this.h._player.position.x = this.o.x - 3.2;
    this.axemen.forEach((q, i) => { q.acting = true; q.a.x = this.o.x + (i % 2 ? 1 : -1) * i * 0.7; q.a.z = this.o.z + 16 + i * 0.5; q.a.go(q.post.x, q.post.z); });
    this.shot(V(-0.4, 1.3, 9.2), 1.18); this.drum(3);
    await c.anim(2.8, () => { for (const q of this.axemen) q.a.step(this.dt ?? 0.016); });
    for (const q of this.axemen) { q.a.moving = false; q.a.goal = null; q.a.look(this.h._player.position); }
    await c.say([BERTRAM, 'Rìu thì chúng tôi có. Đứng đâu?'], ...(this.fate.axeHp < 100 ? [[SERA, 'Nửa số này đang sốt.'], [BERTRAM, 'Đánh cho chóng xong.']] : []), [LIOREN, 'Mấy người chặt cây!'], [BERTRAM, 'Ừ. Mai chửi.']);
    for (const q of this.axemen) q.acting = false;
    await this.back(0.8);
  }
  async duelScene() {
    const { c, h, o, arena: A } = this; await this.drum(4, 0.48); await c.wait(0.6);
    const boss = new Actor(h, { sheet: 'orc_chief', x: o.x, z: o.z - 30, zone: BRIDGE, speed: 5.2 }); boss.afloat = o.y;
    boss.make = function () { Actor.prototype.make.call(this); Object.assign(this.spr, { vframes: 24, pixel_size: 0.0555 }); this.spr.offset = new Vector2(0, 33); };
    this.folk = [boss]; const bert = this.axemen?.[0], p = h._player.position; p.x = o.x; p.z = o.z + 3; h._p_facing_vec = new Vector2(0, -1); h._p_dir_idx = h._vec_to_dir8(new Vector2(0, -1));
    this.shot(V(0, 2.0, -24), 1.25); boss.go(o.x, o.z - 9); A.U.uRoar.value = 0.5;
    await this.focus(V(0, 1.7, -8.8), 4.1, 1.0);
    this.ramp(A.U.uRoar, 0, 0.45); boss.goal = null; boss.moving = false; boss.x = o.x; boss.z = o.z - 9; boss.dir = 0;
    if (bert && !bert.dead) {
      bert.acting = true; bert.out = 0; bert.a.goal = null; bert.a.moving = false; bert.a.dir = h._vec_to_dir8(new Vector2(0, -1));
      await c.say([BERTRAM, 'Con quái kia. Lại đây.'], [K, 'Bertram, đừng!']);
      const distB = Math.hypot(o.x - bert.a.x, (o.z - 7.4) - bert.a.z);
      bert.a.speed = Math.max(3.6, distB / 1.5); bert.a.go(o.x, o.z - 7.4);
      await c.anim(1.55, () => { bert.a.step(this.dt ?? 0.016); });
      bert.a.goal = null; bert.a.moving = false; bert.a.dir = h._vec_to_dir8(new Vector2(0, -1));
      c.sfx('clang', 0, 0.42); filmSound('woodSlam', 0.95, 0.65); h._shake(0.38, 0.35);
      c.burst({ x: bert.a.x, y: o.y + 1.0, z: bert.a.z }, [0.85, 0.1, 0.08], 26, 3);
      await this.collapseActor(bert.a, 0.78);
      bert.dead = true; bert.out = 9; bert.acting = false;
      await c.say([BERTRAM, 'Bảo thằng bé... tôi đi kiếm củi.']);
    }
    this.focus(V(0, 1.8, -9.0), 0.7, 0.88);
    await c.say([GHAZ, 'Cửa bắc lũ lùn mở toang năm trăm năm. Có kẻ bảo cứ theo ánh đèn của thằng tay đen.'], [K, 'Ai bảo?'], [GHAZ, 'Tên hắn giống mày.']);
    if (this.fate.clothes) await c.say([GHAZ, 'À, hai mươi mấy đứa giống mày lên bắc... Áo bọn nhỏ đẹp lắm. Tao treo trên cờ rồi.']);
    boss.free(); this.folk = []; this.spawn('orc_chief', 0, -9, { display_name: '', px: 0.0555, aggro: 0 });
    await this.back(0.8); this.c.clear();
  }

  // ------------------------------------------------------------ phép của Vua Caelor
  async spell() {
    const { c, h, o, arena: A } = this, U = A.U; this.ready = false; this.moonTo = 1; this.sera.rest = true;
    let side = 0; for (const a of this.allies) if (!a.bow) { side++; a.post = { x: o.x + (side % 2 ? 1 : -1) * (3.4 + side * 0.55), z: o.z + SOUTH + 2.2 + (side % 3) * 0.7 }; a.a.x = a.post.x; a.a.z = a.post.z; }
    const mob = []; for (let i = 0; i < 16; i++) mob.push(this.spawn(['orc', 'goblin', 'orc_axe'][i % 3], (i % 4) * 2 - 3, -34 + Math.floor(i / 4) * 2.4 + rnd(-0.6, 0.6), { aggro: 0, speed: 3.4 }));
    U.uMarch.value = 1; U.uRoar.value = 0.6;
    this.shot(V(0, 4.5, -36), 2.1); this.drum(7, 0.3); h._shake(0.12, 2.8);
    await this.focus(V(0, 4.2, -32), 2.4, 1.9);
    await c.say([SERA, 'Nhiều quá! Kael, lùi lại!']);
    // Gió ngừng bặt, mọi ngọn đuốc nghiêng hẳn về một phía
    for (const e of mob) { e.home = e.position.copy(); e.root_t = 0; }
    U.uMarch.value = 0; this.ramp(U.uRoar, 0, 0.3); this.ramp(U.uWind, 1, 1.0);
    filmSound('memory', 0.7, 0.78); await c.wait(1.6);
    const k = this.king = new Actor(h, { sheet: 'elf_king', scale: 1.08, x: o.x, z: o.z + 17, zone: BRIDGE, speed: 2.0 }); k.afloat = o.y;
    const p = h._player.position; p.x = o.x - 2.8; p.z = o.z + 9.5; h._p_facing_vec = new Vector2(2.8, -2.1); h._p_dir_idx = h._vec_to_dir8(h._p_facing_vec);
    this.sera.acting = true; this.sera.a.x = o.x + 3; this.sera.a.z = o.z + 10.2; this.sera.a.dir = h._vec_to_dir8(new Vector2(-3, -2.8));
    k.go(o.x, o.z + 7.4); this.shot(V(0, 1.3, 10.8), 1.08);
    await c.anim(4.9, () => { k.step(this.dt ?? 0.016); });
    k.goal = null; k.moving = false; k.z = o.z + 7.4; k.dir = h._vec_to_dir8(new Vector2(0, 1));
    await c.say([K, 'Nhà vua...'], [KING, 'Lùi ra sau ta.']);
    k.dir = h._vec_to_dir8(new Vector2(0, -1));
    this.focus(V(0, 1.4, 7.6), 0.7, 0.92); await c.wait(0.45);
    await c.say([KING, 'Thức.']);
    // Mạch rễ phát sáng lan dọc cầu và sườn đồi
    for (const v of A.veins) v.visible = true; U.uVein.value = 9;
    filmSound('chime', 0.95, 0.72); c.sfx('glitch', -9, 0.36); h._flash(new Color(0.7, 1, 0.9, 0.45), 0.85); h._shake(0.11, 5.6);
    let hit = 0;
    const gone = () => { for (const e of mob) if (!e.gone && e.position.z > U.uVein.value + 1) { e.gone = true; e.visible = false; const q = e.global_position; c.burst({ x: q.x, y: q.y + 0.9, z: q.z }, [0.75, 1, 0.92], 12, 2.4); if (hit++ % 3 === 0) filmSound('chime', 0.35, 1.25); } };
    { const a = U.uVein.value; this.focus(V(0, 1.6, -24), 1.6, 1.55); await c.anim(1.85, (u) => { U.uVein.value = a + (-42 - a) * u; gone(); }); } this.c.clear();
    c.anim(4.4, (u) => { U.uVein.value = -42 - 118 * u; });
    await this.focus(V(0, 26, -108), 2.3, 5.6);
    // Vòng lá bạc mở ra trên bầu trời đêm
    A.sigil.visible = true; filmSound('hornWave', 0.95, 0.58); filmSound('chime', 0.85, 0.95);
    const G = A.sigil;
    await c.anim(2.5, (u) => { const e = 1 - (1 - u) ** 3; G.rings.forEach((r, i) => { r.scale.setScalar(1 + e * [150, 112, 74][i]); r.material.opacity = Math.min(1, u * 1.6) * 0.95; }); G.core.scale.setScalar(1 + e * 130); G.core.material.opacity = u * 0.6; G.rotation.x = 0.42; });
    // Bức màn sáng quét qua sườn đồi, tắt từng dãy đuốc
    A.rain.visible = A.wall.visible = A.trees.visible = true; this.ramp(U.uRain, 1.2, 0.5);
    h._flash(new Color(0.85, 1, 0.95, 0.85), 0.9); filmSound('treeFall', 0.75, 0.72); c.sfx('hiss', 0, 0.3); h._shake(0.36, 5.0); U.uSweep.value = NORTH + 2;
    this.focus(V(0, 18, -104), 5.0, 4.6);
    await c.anim(5.0, (u) => { const z = NORTH + 2 - 134 * u; U.uSweep.value = z; A.wall.position.set(0, Math.max(0, (NORTH - z) * 0.16), z); A.wall.material.opacity = Math.min(1, 3 * (1 - u)); if (Math.random() < 0.08) c.sfx('hiss', -12, 0.45 + Math.random() * 0.35); });
    A.torch.visible = false; A.wall.visible = false; for (const q of A.poles) q.visible = false; U.uSweep.value = -400;
    h._flash(new Color(0.9, 1, 0.97, 0.68), 1.5); this.ramp(U.uRain, 0, 1.5); this.ramp(U.uFade, 0, 2.8);
    c.anim(2.8, (u) => { for (const r of [...G.rings, G.core]) r.material.opacity = (1 - u) * 0.9; });
    // Khoảng lặng: rừng cây non bạc phủ kín đồi
    this.shot(V(0, 12, -96), 3.6);
    await this.focus(V(0, 15, -108), 5.2, 3.8);
    // Cái giá: Vua Caelor tóc trắng ngã gục xuống cầu
    k.free(); const w = this.king = new Actor(h, { sheet: 'elf_king_old', scale: 1.08, x: o.x, z: o.z + 7.4, zone: BRIDGE }); w.afloat = o.y; w.dir = h._vec_to_dir8(new Vector2(0, 1));
    this.shot(V(0, 1.25, 7.6), 0.92); await c.wait(1.1);
    await this.collapseActor(w, 0.95);
    await c.say([SERA, 'Đức vua!'], [KING, '...Còn ai trên cầu không?'], [K, 'Không còn ai.']);
    to(AT.sáng); s('phase', 0); s('line', null); h._set_clock(24 * 60 - 1); h._set_clock(7.5 * 60); this.leaving = true; c.save(); await c.enter('elf_throne'); this.stop(); c.save();
  }
  stop() {
    this.on = this.fighting = this.leaving = false; this.cam = null; this.c.clear(); this.wipe?.call({ balls: this.balls ?? [], ch: this.ch }); this.c.arrows.clear(); this.ch.g.ui.setBoss(null); this.film && this.cut(false); this.ch.hud.el.classList.remove('brg', 'cut'); this.hud?.dispose(); for (const a of this.allies ?? []) a.a.free(); for (const a of this.folk ?? []) a.free(); this.king?.free(); this.king = null; this.axemen = null;
    if (this.fov0 != null) { this.ch.camera.fov = this.fov0; this.ch.camera.updateProjectionMatrix(); this.fov0 = null; }
    if (this.arena) { const r = this.room.group; r.traverse((q) => { if (q.isMesh && q.geometry.isInstancedBufferGeometry) { q.geometry.dispose(); q.material.dispose(); } }); r.clear(); this.arena = null; } if (this.far0) { this.ch.camera.far = this.far0; this.ch.camera.updateProjectionMatrix(); } this.wood = 0; this.sync();
  }
  dispose() { if (this.arena) this.stop(); }
}
Battle.OFF = V(0, 3.55, 15.6);
