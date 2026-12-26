// Xưởng đóng tàu ở bãi cát Bến Thuyền Gió và chuỗi nhiệm vụ "Cờ Đen Ngoài Khơi" mở nó ra. chapter1.js gọi update, prompt, act.
// Tiến độ nằm trong bản lưu, khoá sea/: stage (bước nhiệm vụ), got (đã nhặt mấy món), own, ship, up, hp (tàu của Kael), trip (đã xong mấy chuyến), best (đợt xa nhất khi tuần tra).
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager } from '../ch1/saveManager.js';
import { beaten } from '../ch1/wildBoss.js';
import { Actor, dist } from '../map/actor.js';
import { LAIRS } from '../map/realm.js';
import { SEA } from '../map/sea.js';
import { Props, buildProp } from '../map/props.js';
import { TOWN } from '../map/town.js';
import { defineTex } from '../map/townTex.js';
import { LANDMARKS } from '../city/landmarks.js';
import { MAX_LV, SHIPS, TRIPS, UPGRADES, fitted, repairCost, shipOf, upgradeCost } from './data.js';
import { HULLS, shipModel } from './ships.js';
import { CHAIN, CLOTH, STEP, WOOD, g, s, seaQuest } from './quest.js';
import { SeaScene } from './seaScene.js';

const PI = Math.PI, TORVIN = 'Ông cụ Torvin', MIEN = 'Bà cụ Mộc Miên', LOOK = 60;
/** Toạ độ riêng của làng (+x đông, +z nam, như bengio/plan.js). */
const AT = { yard: [-47, 26], torvin: [-46, 32.6], mien: [-21, 38.2], ship: [-33.4, 12.4, 0.5], plank: [-37.6, 21.2], step: [-37.2, 23], camp: [-3, 47] };
const LAIR = LAIRS.find((l) => l.id === 'xac_tau'), GUN = { x: LAIR.x + 3.5, z: LAIR.z - 1 };
const model = (f) => { let m; return () => { if (!m) { const k = new Props(); f(k); m = k.build(); } return m.make(); }; };
defineTex({ 'bảng xưởng': [340, 95, (p, r, c) => { p('4a3020', 0, 0, 340, 95); p('7a5434', 5, 6, 330, 83); for (const y of [30, 58]) p('6b482c', 5, y, 330, 3); c.font = '700 36px "Segoe UI","Noto Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a170c'; c.fillText('Xưởng Đóng Tàu', 172, 50); c.fillStyle = '#ffe9b4'; c.fillText('Xưởng Đóng Tàu', 170, 48); }, 3] });
const PIECE = {
  gỗ: model((k) => { for (let i = 0; i < 5; i++) k.bar('log', [-1, 0.16 + (i > 2 ? 0.27 : 0), (i % 3) * 0.32 - (i > 2 ? 0.16 : 0.32)], [1, 0.16 + (i > 2 ? 0.27 : 0), (i % 3) * 0.32 - (i > 2 ? 0.16 : 0.32)], 0.16, { t: 1.2 }); for (const x of [-0.6, 0.6]) k.box('#6d5a3c', x, 0, 0, 0.07, 0.64, 1.02); }),
  vải: model((k) => { k.bar('sail', [-0.65, 0.24, 0], [0.65, 0.24, 0], 0.24, { n: 10 }); k.bar('cloth', [-0.3, 0.24, 0], [-0.22, 0.24, 0], 0.26, { n: 10, t: '#a8323a' }); k.bar('cloth', [0.22, 0.24, 0], [0.3, 0.24, 0], 0.26, { n: 10, t: '#a8323a' }); }),
  pháo: model((k) => { k.box('beam', 0, 0.1, 0, 1.5, 0.3, 0.8, { grain: 1 }); k.bar('gilt', [-0.8, 0.62, 0], [1.25, 0.72, 0], 0.3, { top: 0.2, n: 12 }); k.bar('gilt', [1.2, 0.72, 0], [1.34, 0.72, 0], 0.27, { n: 12 }); for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) k.rod('plank', x, 0.02, z * 0.46, 0.22, 0.12, { rx: PI / 2, n: 10 }); }),
  // ván cầu từ bãi (+z) lên mạn tàu (-z)
  cầu: model((k) => { const a = 0.13; k.box('plank', 0, 0.32, 0, 1.5, 0.12, 6.6, { rx: a, grain: 1 }); for (let i = 0; i < 9; i++) { const v = (i - 4) * 0.72; k.box('beam', 0, 0.44 - v * Math.sin(a), v * Math.cos(a), 1.4, 0.05, 0.1); } for (const e of [-1, 1]) { k.rod('log', e * 0.82, -2, -1.2, 0.12, 3.6); k.rod('log', e * 0.82, -1, 1.8, 0.12, 2.2); } }),
  xưởng: model((k) => { const card = k.card.bind(k); k.card = (m, ...a) => card(m.startsWith('biển:') ? 'bảng xưởng' : m, ...a); LANDMARKS['xưởng tàu'][2](k); }),
  // bãi xưởng bỏ hoang: chỉ còn nhà cưa và sống tàu trơ
  hoang: model((k) => { for (const [x, h] of [[-6, 1.2], [-1, 1.4], [4, 1.1]]) for (const e of [-1, 1]) k.bar('beam', [x, 0, e * 1.6], [x, h, e * 0.7], 0.12, { t: 0.7 }); k.bar('beam', [-8, 0.75, 0], [5.5, 0.95, 0], 0.22, { n: 4, t: 0.7 }); for (const [x, h] of [[-6.5, 2.2], [-4.8, 2.9], [-3, 1.7]]) for (const e of [-1, 1]) k.bar('beam', [x, 0.9, 0], [x + 0.1, h, e * 1.9], 0.09, { t: 0.75 }); k.bar('beam', [6, 0.1, 2.4], [9, 0.25, 1.6], 0.14, { t: 0.7 }); k.at(-11.2, 0, 0, 0, () => { for (const x of [-1.8, 1.8]) for (const z of [-2, 2]) k.box('beam', x, 0, z, 0.22, 2.7, 0.22, { grain: 1, t: 0.8 }); k.gable('roof', 0, 2.7, 0, 4.4, 4, 1.5, { over: 0.3, ends: 0.3 }); }); }),
  mốc: model((k) => { k.lathe('gilt', 0, 0, 0, [[0, 0], [0.2, 0.32], [0, 0.72]], { n: 4 }); }),
};
const PIRATE = { cướp: { display_name: 'Cướp biển', sheet: 'ranger', tint: [0.7, 0.62, 0.72], max_hp: 60, dmg: 9, speed: 2.8, gold_drop: 8 }, rìu: { display_name: 'Thủy thủ cướp', sheet: 'porter', tint: [0.86, 0.66, 0.62], max_hp: 85, dmg: 12, speed: 2.4, gold_drop: 12, px: 0.038 }, móc: { display_name: 'Thuyền phó Móc Sắt', sheet: 'vex', tint: [0.9, 0.55, 0.5], max_hp: 330, dmg: 16, speed: 2.7, gold_drop: 0, px: 0.047 } };

export class Harbour {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.town = ch.towns.get('bengio'); this.boxes = []; this.foes = []; this.things = []; this.bark = 2;
    this.root = new THREE.Group(); this.root.name = 'xưởng tàu'; ch.world.zoneGroup('').add(this.root);
    this.old = new Actor(this.h, { sheet: 'oldman2', x: 0, z: 0, name: TORVIN }); this.mien = new Actor(this.h, { sheet: 'oldwoman', x: 0, z: 0, name: MIEN });
    this.pin = PIECE.mốc(); this.pin.scale.setScalar(0.8); this.root.add(this.pin);
    this.build();
  }
  get stage() { return g('stage'); }
  /** Làng → bản đồ (làng đứng lật trái phải trong bản đồ). */
  map(x, z) { const p = this.town.group.position; return { x: p.x - x, z: p.z + z }; }

  // ------------------------------------------------------------ dựng cảnh
  /** Dựng lại xưởng, tàu đậu, đồ phải nhặt theo tiến độ. */
  build() {
    const { root, stage } = this, p = this.town.group.position;
    this.key = this.sign();
    for (const m of [...root.children]) if (m !== this.pin) m.removeFromParent();
    this.things = []; this.boxes = []; this.where = { x: p.x, z: p.z };
    // làng lật trái phải trong bản đồ nên mỗi món cũng soi gương theo
    const set = (m, x, z, y = 0, ry = 0) => { const q = this.map(x, z); m.position.set(q.x, y, q.z); m.rotation.y = -ry; m.scale.set(-1, 1, 1); root.add(m); return m; };
    set((stage >= STEP.OPEN ? PIECE.xưởng : PIECE.hoang)(), ...AT.yard, 0, 0);
    this.block(...AT.yard, stage >= STEP.OPEN ? 16.4 : 13, stage >= STEP.OPEN ? 7 : 3.4, stage >= STEP.OPEN ? 5 : 2); for (const [a, b] of [[-1.8, -2], [1.8, -2], [-1.8, 2], [1.8, 2]]) this.block(AT.yard[0] - 11.2 + a, AT.yard[1] + b, 0.3, 0.3, 3);
    const stuff = (id, x, z, ry = 0) => { const q = buildProp(TOWN + id); set(q.make(), x, z, 0, ry); };
    stuff('đống củi', -38, 30.5, 0.1); stuff('chồng thùng', -36.2, 32.4, 0.4); this.block(-38, 30.5, 2, 0.8, 1); this.block(-36.2, 32.4, 1.2, 1.2, 1);
    if (stage >= STEP.SEWN) { set(PIECE.vải(), -53.2, 33.6, 0, 0.3); set(PIECE.vải(), -54, 34.4, 0, -0.2); }
    if (stage > STEP.BRING) { set(PIECE.gỗ(), -40.5, 32.6, 0, 0.1); }
    if (stage === STEP.WOOD) { stuff('lều lính', AT.camp[0] + 5.6, AT.camp[1] + 4.6, 0.3); stuff('lửa trại', AT.camp[0], AT.camp[1] + 1.4); WOOD.forEach((q, i) => { if (!(g('mask') >> i & 1)) this.item('gỗ', this.map(...q), i, WOOD.length, 'Nhặt gỗ sồi'); }); }
    if (stage === STEP.CLOTH && g('met', false)) CLOTH.forEach((q, i) => { if (!(g('mask') >> i & 1)) this.item('vải', this.free(...q), i, CLOTH.length, 'Nhặt cuộn vải buồm'); });
    if (stage === STEP.GUN) { const m = PIECE.pháo(); m.position.set(GUN.x, 0, GUN.z); m.rotation.y = 0.5; root.add(m); this.things.push({ m, ...GUN, text: 'Lấy pháo đồng', act: () => this.takeGun(), when: () => beaten('dorn') }); }
    if (stage === STEP.RAID && g('gunBack', false)) set(PIECE.pháo(), -42.6, 34.6, 0, 0.4);
    const ship = g('ship', '');
    if (ship) {
      const [x, z, a] = AT.ship, e = 3.1 - HULLS[ship].W / 2, m = this.moored = set(shipModel(ship).make(), x - e * 0.48, z + e * 0.88,   // tàu nhỏ thì đậu sát vào cho vừa ván cầu
         -SEA, -a); m.userData.y = -SEA;
      this.block(-36.8, 19.4, 1.8, 3.2, 2);   // khỏi chui dưới ván cầu
      set(PIECE.cầu(), AT.plank[0] + 1.3, AT.plank[1] - 3.4, 0, -0.445);
    } else this.moored = null;
    const [t, m] = [this.map(...AT.torvin), this.map(...AT.mien)];
    Object.assign(this.old, t); Object.assign(this.mien, m); this.old.home = t; this.old.look({ x: t.x, z: t.z + 1 }); this.mien.look({ x: m.x, z: m.z + 1 });
  }
  /** Khối chắn đứng thẳng, w dọc x, d dọc z, cao h. */
  block(x, z, w, d, h) { const q = this.map(x, z); this.boxes.push({ inv: new THREE.Matrix4().makeTranslation(-q.x, -h / 2, -q.z), half: { x: w / 2, y: h / 2, z: d / 2 } }); }
  /** Chỗ đứng được gần nhất trên sàn làng. */
  free(x, z) { const w = this.town.world; for (let r = 0; r < 5; r += 0.4) for (let a = 0; a < 6.3; a += 0.6) { const u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (!w.solid(u, v, 0.55)) return this.map(u, v); } return this.map(x, z); }
  item(kind, q, i, all, text) { const m = PIECE[kind](), y = this.ground(q); m.position.set(q.x, y, q.z); m.rotation.y = i * 1.3; this.root.add(m); this.things.push({ m, x: q.x, z: q.z, y, text, act: () => this.pick(i, all), when: () => kind !== 'gỗ' || !this.alive }); }
  ground(q) { const y = this.town.floor(q.x, q.z); return y ?? 0; }
  /** Thứ gì đổi thì phải dựng lại. */
  sign() { const p = this.town.group.position; return [g('stage'), g('mask'), g('met', false), g('gunBack', false), g('ship', ''), p.x, p.z].join(); }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null;
    this.root.visible = out;
    if (!out) { this.old.draw(0, false); this.mien.draw(0, false); this.clear(); return; }
    if (this.key !== this.sign()) this.build();
    const { stage } = this, home = this.old.home, d = Math.hypot(pos.x - home.x, pos.z - home.z), close = d < LOOK + 40;
    let best = 2.3;
    const offer = (o, text, act, who, r = 0) => { const e = dist(o, pos) - r; if (e < best) { best = e; this.near = { x: o.x, y: (o.y ?? 0) + (who ? 2.05 : 1.3), z: o.z, text, act, who }; } };
    if (!stage && d < 46 && dt && !g('heard', false)) { s('heard', true); this.h._toast(`Nhật ký: ${CHAIN}. Có người gọi ở bãi thuyền.`); }
    for (const a of [this.old, this.mien]) { const e = dist(a, pos); if (e < 3) a.look(pos); a.draw(dt, e < LOOK); }
    if (dist(this.old, pos) < LOOK) offer(this.old, stage >= STEP.OPEN ? 'Xưởng đóng tàu' : 'Nói chuyện', () => this.torvin(), this.old);
    if (dist(this.mien, pos) < LOOK) offer(this.mien, 'Nói chuyện', () => this.sew(), this.mien);
    for (const t of this.things) if (t.when?.() ?? true) offer(t, t.text, t.act);
    if (this.moored) {
      const q = this.map(...AT.step), t = this.ch.g.time;
      this.moored.visible = close; this.moored.position.y = this.moored.userData.y + Math.sin(t * 0.9) * 0.05; this.moored.rotation.x = Math.sin(t * 0.7) * 0.015;
      offer({ ...q, y: 0.6 }, 'Lên tàu ra khơi', () => this.board(), null, 1.6);
    }
    this.fights(dt, pos, busy);
    this.point(pos, stage);
    if (busy) this.near = null;
    else if (dt && (this.bark -= dt) < 0) {
      this.bark = 7 + Math.random() * 6;
      const line = stage === STEP.NEW ? 'Cậu cầm kiếm kia! Lại đây ta nhờ chút.' : stage === STEP.OPEN && !g('ship', '') ? 'Tàu mới đóng xong, ra coi thử đi!' : null;
      if (line && dist(this.old, pos) < 13 && this.near?.who !== this.old) this.ch.realm.say(this.old, line);
    }
  }
  /** Mốc vàng xoay trên đầu chỗ phải tới. */
  point(pos, stage) {
    let to = null, up = 2.6;
    if (stage === STEP.NEW || stage === STEP.BRING || stage === STEP.SEWN || (stage === STEP.RAID && !g('gunBack', false)) || (stage === STEP.OPEN && !g('ship', ''))) to = this.old;
    else if (stage === STEP.CLOTH && (!g('met', false) || g('got') >= CLOTH.length)) to = this.mien;
    else { const l = this.things.filter((t) => t.when?.() ?? true); if (l.length) { to = l.reduce((a, b) => (dist(a, pos) < dist(b, pos) ? a : b)); up = 1.4; } }
    this.pin.visible = !!to && dist(to, pos) < LOOK;
    if (this.pin.visible) { const t = this.ch.g.time; this.pin.position.set(to.x, (to.y ?? 0) + up + Math.sin(t * 3) * 0.1, to.z); this.pin.rotation.y = t * 2; }
  }
  project(x, y, z) { return this.ch.realm.project(x, y, z); }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  act() { const n = this.near; if (!n) return false; n.act(); return true; }

  // ------------------------------------------------------------ đánh nhau trên bãi
  get alive() { return this.foes.filter((f) => !f.node.dead).length; }
  foe(kind, x, z, wake = 7.5) {
    const h = this.h, { sheet, tint, ...k } = PIRATE[kind], zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], q = this.map(x, z);
    const node = h._side._spawn_enemy(zone, 'cướp biển', new Dict({ ...k, sheet_path: `res://assets/anim8/${sheet}.png`, tint: new Color(...tint), aggro: wake, leash: 40, bounds: new Rect2(q.x - o.x - 40, q.z - o.z - 40, 80, 80) }), new Vector3(q.x - o.x, 0, q.z - o.z)), list = h._side._enemies, f = { node, row: list[list.length - 1], kind };
    const p = h._player.position; node._dir = h._vec_to_dir8(new Vector2(p.x - q.x, p.z - q.z));
    this.foes.push(f);
    return f;
  }
  clear() { if (!this.foes.length && !this.wave) return; const list = this.h._side._enemies; for (const f of this.foes) { const i = list.indexOf(f.row); if (i >= 0) list.splice(i, 1); f.node.queue_free(); } this.foes = []; this.wave = 0; this.ch.g.ui.setBoss(null); }
  fights(dt, pos, busy) {
    const { h, stage } = this, camp = this.map(...AT.camp), yard = this.old.home;
    for (const f of this.foes) if (!f.node.dead) { const p = f.node.global_position, y = this.ch.map.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y; f.row.zone = h._cur_zone; }
    if (stage === STEP.WOOD) {
      const d = dist(camp, pos);
      if (!this.foes.length && !g('camp', false) && d < 40 && dt) for (const [k, x, z] of [['cướp', -2, 1.6], ['cướp', 2.2, 2.6], ['rìu', 0.4, -1.4], ['cướp', 4, -1]]) this.foe(k, AT.camp[0] + x, AT.camp[1] + z, 8);
      if (this.foes.length && !this.alive && !g('camp', false)) { s('camp', true); h._toast('Bãi cát sạch bóng cướp. Nhặt lại ba bó gỗ sồi.'); }
      if (this.foes.length && d > 62) this.clear();
      return;
    }
    if (stage === STEP.RAID && g('gunBack', false)) {
      const d = dist(yard, pos);
      if (!this.wave) { if (d < 24 && dt && !busy) this.land(1); return; }
      if (d > 58) { this.clear(); h._toast('Bạn đã rời bãi. Toán cướp vẫn còn quanh xưởng.'); return; }
      const boss = this.foes.find((f) => f.kind === 'móc');
      if (boss && !boss.node.dead) this.ch.g.ui.setBoss('THUYỀN PHÓ MÓC SẮT', boss.node.hp, boss.node.max_hp);
      if (this.alive || busy) return;
      if (this.wave === 1) this.land(2);
      else if (!this.won) { this.won = true; this.ch.g.ui.setBoss(null); setTimeout(() => this.open(), 2600); }
      return;
    }
    if (this.foes.length && !this.alive && dt && (this.sweep = (this.sweep ?? 6) - dt) < 0) { this.sweep = 6; this.clear(); }
  }
  async land(n) {
    this.wave = n; const { h } = this;
    h._play_sfx('horn', -4, n === 1 ? 0.9 : 0.7);
    const near = [[-53, 37], [-44, 38.5], [-40, 35.5], [-56, 34.5]];
    if (n === 1) { h._toast('Cướp biển đổ bộ! Giữ lấy xưởng tàu!'); near.forEach(([x, z], i) => this.foe(i % 2 ? 'rìu' : 'cướp', x, z, 60)); return; }
    this.foe('móc', -45, 39, 60).node.boss = true; this.foe('cướp', -51, 39, 60); this.foe('cướp', -39, 37, 60);
    this.h._cinematic_lock = true;
    await h._say([['Thuyền phó Móc Sắt', 'Lão già còn dám dựng xưởng à? Lần trước ta lấy pháo. Lần này ta lấy cả cái bãi này.'], ['Kael', 'Ra khỏi đây. Hoặc ở lại luôn.']]);
    this.h._cinematic_lock = false;
  }

  // ------------------------------------------------------------ các bước nhiệm vụ
  pick(i, all) {
    s('mask', g('mask') | (1 << i)); s('got', g('got') + 1);
    const n = g('got'), wood = this.stage === STEP.WOOD;
    this.h._play_sfx('clang', -14, wood ? 0.8 : 1.6);
    this.h._toast(`${wood ? 'Gỗ sồi' : 'Vải buồm'} ${n}/${all}`);
    if (n >= all) { if (wood) this.to(STEP.BRING); else this.h._toast('Đủ vải rồi, mang về cho bà Mộc Miên.'); }
  }
  to(st) { s('stage', st); s('got', 0); s('mask', 0); this.sweep = 6; const q = seaQuest(); if (q && st < STEP.OPEN) this.h._toast(q.text); }
  give(n) { SaveManager.add_gold(n); this.h._sync_hud(); }
  async torvin() {
    const { h, stage } = this, say = (...l) => h._say(l.map((t) => (Array.isArray(t) ? t : [TORVIN, t])));
    this.old.look(h._player.position);
    if (stage === STEP.NEW) {
      await say('Ta là Torvin. Bốn mươi năm đóng tàu ở bãi này, giờ chỉ còn mỗi cái sống tàu trơ ra đó.', 'Cướp Biển Hư Không treo cờ đen ngoài khơi. Chúng vào tận bãi, lấy gỗ, lấy cả khẩu pháo đồng của ta. Không còn ai dám ra khơi.', ['Kael', 'Ông cần gì để đóng lại một con tàu?'], 'Gỗ, buồm, và pháo. Gỗ sồi của ta chúng còn chất ở bãi cát phía đông nam, chưa kịp chở đi. Lấy lại được thì ta dựng xưởng.');
      this.ch.hud.show_menu(CHAIN, 'Giúp Torvin dựng lại xưởng tàu? Xong việc cậu sẽ mua được tàu chiến ở đây.', [{ text: '"Tôi sẽ lấy lại gỗ."', cb: () => { this.to(STEP.WOOD); } }, { text: '"Để khi khác."', cb: () => {} }]);
      return;
    }
    if (stage === STEP.WOOD) { await say('Bãi cát phía đông nam, cứ men theo mép nước. Chúng đốt lửa ở đó, dễ thấy lắm.'); return; }
    if (stage === STEP.BRING) { await say('Đúng gỗ sồi của ta. Khô, thẳng, không một vết mọt.', 'Giờ tới buồm. Bà Mộc Miên may buồm ở chân cầu ván vào làng. Bảo bà ấy là Torvin lại đóng tàu.', 'Cầm chút vàng này, công cậu đánh bọn kia.'); this.give(60); this.to(STEP.CLOTH); return; }
    if (stage === STEP.CLOTH) { await say('Bà Mộc Miên ở chân cầu ván, chỗ lối từ bãi cát lên làng.'); return; }
    if (stage === STEP.SEWN) {
      await say('Buồm đẹp thật. Tay bà ấy chưa hề run.', 'Còn khẩu pháo đồng. Kẻ mua lại nó là Dorn Cá Mập, ở Bãi Xác Tàu bờ biển phía nam, gần Xóm Muối.', ...(beaten('dorn') ? [['Kael', 'Dorn chết rồi. Khẩu pháo chắc vẫn nằm lại ngoài bãi.']] : ['Hắn chặt cả cột buồm bằng một nhát. Chuẩn bị cho kỹ rồi hãy đi.']));
      this.to(STEP.GUN); return;
    }
    if (stage === STEP.GUN) { await say('Bãi Xác Tàu ở bờ biển phía nam. Có biển gỗ dịch chuyển ở Xóm Muối, từ đó đi sang phía tây là thấy cột buồm.'); return; }
    if (stage === STEP.RAID) {
      if (!g('gunBack', false)) { await say('Nó đây rồi! Sáu trăm cân đồng, tiếng nổ nghe tới tận Peacehaven.', 'Khoan. Nghe tiếng tù và không? Chúng thấy ta dựng xưởng nên quay lại rồi.', ['Kael', 'Ông vào trong nhà cưa đi. Để đó cho tôi.']); s('gunBack', true); this.wave = 0; this.won = false; return; }
      await say('Chúng còn ở ngoài kia!'); return;
    }
    this.yard();
  }
  async sew() {
    const { h, stage } = this, say = (...l) => h._say(l.map((t) => (Array.isArray(t) ? t : [MIEN, t])));
    this.mien.look(h._player.position);
    if (stage < STEP.CLOTH) { await say('Hồi trước mỗi mùa ta may hai chục cánh buồm. Giờ chỉ vá lưới. Có tàu nào ra khơi nữa đâu.'); return; }
    if (stage > STEP.CLOTH) { await say(stage >= STEP.OPEN ? 'Thấy buồm trắng ngoài khơi là ta biết cậu về. Nhớ về nhé.' : 'Buồm ta gửi qua xưởng rồi. Bảo lão Torvin buộc dây cho chặt vào.'); return; }
    if (!g('met', false)) { await say('Torvin lại đóng tàu? Lão già gàn ấy... Được, ta may.', 'Có điều trận gió đêm qua cuốn mất bốn cuộn vải buồm. Chúng mắc đâu đó trên các sàn tre trong làng. Cậu còn trẻ, chạy giúp bà một vòng.'); s('met', true); s('got', 0); s('mask', 0); h._toast(seaQuest().text); return; }
    if (g('got') < CLOTH.length) { await say(`Mới được ${g('got')} cuộn thôi. Tìm trên sàn chợ, bến cá, xóm tây, sàn giữa làng ấy.`); return; }
    await say('Đủ cả bốn. Đợi bà một lát.');
    await this.black(() => { h._set_clock(h._minutes + 120); });
    await say('Xong. Đường kim này chịu được bão. Ta cho người mang qua xưởng, cậu báo lão ấy một tiếng.');
    this.give(60); this.to(STEP.SEWN);
  }
  async takeGun() { await this.h._say([['Kael', 'Khẩu pháo đồng của Torvin. Nặng thật, phải nhờ dân Xóm Muối chở về bằng thuyền.']]); this.h._play_sfx('clang', -6, 0.6); this.to(STEP.RAID); }
  /** Màn đen một nhịp, giữa chừng làm f. */
  async black(f) {
    const { h } = this; h._cinematic_lock = true;
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.5).finished;
    f(); this.key = null;
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.7).finished;
    h._cinematic_lock = false;
  }
  async open() {
    const { h } = this;
    this.foes = []; this.wave = 0;
    await this.black(() => { s('stage', STEP.OPEN); h._set_clock(h._minutes + 180); });
    this.ch.g.ui.showRegion('Xưởng Đóng Tàu');
    h._play_sfx('clang', -4, 1.2);
    await h._say([[TORVIN, 'Chạy hết rồi! Cả bãi này ai cũng thấy. Dân chài kéo tới phụ, chưa hết buổi đã dựng xong xưởng.'], [TORVIN, 'Từ giờ cậu muốn tàu nào ta đóng tàu đó. Làng góp chừng này, coi như đặt cọc con đầu tiên.'], ['Kael', 'Vậy tới lượt tôi ra khơi tìm chúng.']]);
    this.give(300);
    h._toast(`Hoàn thành: ${CHAIN}. Xưởng đóng tàu đã mở!`);
    SaveManager.add_axis('light_zeal', 2);
  }

  // ------------------------------------------------------------ xưởng tàu
  own(id) { return g(`own/${id}`, false); }
  up(id) { return Object.fromEntries(UPGRADES.map((u) => [u.id, g(`up/${id}/${u.id}`)])); }
  hp(id) { return g(`hp/${id}`, 1); }
  pay(n) { if (SaveManager.gold() < n) return false; SaveManager.add_gold(-n); this.h._play_sfx('clang', -8, 1.3); this.h._sync_hud(); return true; }
  yard() {
    const gold = SaveManager.gold(), cur = g('ship', ''), opts = SHIPS.map((q) => (this.own(q.id) ? { text: `${q.name}${q.id === cur ? ' (đang dùng)' : ' · đổi sang tàu này'}`, cb: () => this.tune(q) } : { text: `Mua ${q.name} · ${q.price} vàng · độ bền ${q.hp}, ${q.guns} pháo mỗi mạn`, cb: () => this.buy(q) }));
    if (cur) opts.push({ text: 'Ra khơi', cb: () => this.board() });
    opts.push({ text: 'Thôi', cb: () => {} });
    this.ch.hud.show_menu('Xưởng Đóng Tàu', `Bạn có ${gold} vàng. Chọn tàu để mua, nâng cấp hoặc sửa.`, opts, true);
  }
  buy(q) {
    const gold = SaveManager.gold();
    this.ch.hud.show_menu(q.name, `${q.about} Độ bền ${q.hp}, tốc độ ${q.speed}. Bạn có ${gold} vàng.`, [{ text: gold >= q.price ? `Mua với ${q.price} vàng` : `Cần ${q.price} vàng, còn thiếu ${q.price - gold}`, enabled: gold >= q.price, cb: async () => { if (!this.pay(q.price)) return; s(`own/${q.id}`, true); s(`hp/${q.id}`, 1); await this.black(() => s('ship', q.id)); this.h._toast(`Tàu ${q.name} đã hạ thuỷ, đang đậu cạnh bãi!`); await this.h._say([[TORVIN, `${q.name} của cậu đó. Bước lên ván cầu là nhổ neo được. Chĩa mạn tàu vào chúng thì cả dãy pháo mới bắn được, nhớ lấy.`]]); } }, { text: 'Xem tàu khác', cb: () => this.yard() }], true);
  }
  tune(q) {
    const gold = SaveManager.gold(), up = this.up(q.id), lost = 1 - this.hp(q.id), fix = repairCost(q, lost), cur = g('ship', '') === q.id, f = fitted(q, up);
    const opts = UPGRADES.map((u) => { const lv = up[u.id], c = upgradeCost(q, lv + 1); return lv >= MAX_LV ? { text: `${u.name} · đã tới bậc cao nhất`, enabled: false } : { text: `${u.name} bậc ${lv + 1} · ${c} vàng · ${u.gain}`, enabled: gold >= c, cb: () => { if (this.pay(c)) { s(`up/${q.id}/${u.id}`, lv + 1); this.h._toast(`${q.name}: ${u.name} lên bậc ${lv + 1}`); } this.tune(q); } }; });
    if (lost > 0.005) opts.unshift({ text: `Sửa vỏ tàu · ${fix} vàng`, enabled: gold >= fix, cb: () => { if (this.pay(fix)) { s(`hp/${q.id}`, 1); this.h._toast(`${q.name} đã vá lành lặn.`); } this.tune(q); } });
    if (!cur) opts.unshift({ text: 'Dùng tàu này', cb: () => { s('ship', q.id); this.h._toast(`Đã đưa ${q.name} ra bãi đậu.`); } });
    opts.push({ text: 'Quay lại', cb: () => this.yard() });
    this.ch.hud.show_menu(q.name, `Độ bền ${Math.round(f.hp * (1 - lost))}/${f.hp} · tốc độ ${f.speed.toFixed(1)} · bạn có ${gold} vàng.`, opts, true);
  }

  // ------------------------------------------------------------ ra khơi
  board() {
    const id = g('ship', ''), q = shipOf(id), n = Math.min(g('trip'), TRIPS.length), hud = this.ch.hud;
    if (this.h._side.boss?.active || this.alive) { this.h._toast('Đang đánh nhau, chưa nhổ neo được.'); return; }
    if (this.hp(id) < 0.12) { hud.show_dialog([['', `${q.name} thủng nhiều chỗ, chưa ra khơi được. Nhờ Torvin sửa đã.`]]); return; }
    const opts = [];
    if (n < TRIPS.length) opts.push({ text: `Chuyến ${n + 1}: ${TRIPS[n].name} · thưởng ${TRIPS[n].reward} vàng`, cb: () => this.brief(n) });
    if (n) opts.push({ text: 'Tuần tra ngoài khơi (không hết giờ)', cb: () => this.sail('patrol') }, { text: 'Đi lại chuyến cũ', cb: () => hud.show_menu('Đi lại chuyến cũ', 'Thưởng ít hơn lần đầu.', [...TRIPS.slice(0, n).map((t, i) => ({ text: `${i + 1}. ${t.name} · thưởng ${Math.round(t.reward * 0.04) * 10} vàng`, cb: () => this.sail(i, true) })), { text: 'Thôi', cb: () => {} }], true) });
    opts.push({ text: 'Ở lại bến', cb: () => {} });
    hud.show_menu(`Ra khơi · ${q.name}`, `Vỏ tàu còn ${Math.round(this.hp(id) * 100)}%.`, opts, true);
  }
  brief(n) { const t = TRIPS[n]; this.ch.hud.show_menu(t.name, `${t.brief} Có ${t.time} phút.`, [{ text: 'Nhổ neo!', cb: () => this.sail(n) }, { text: 'Để sau', cb: () => {} }], true); }
  /** Đổi sang cảnh biển mà không dọn Chương 1: xong trận thì quay về đúng chỗ đang đứng. */
  async sail(trip, again = false) {
    const { ch, h } = this, game = ch.g, id = g('ship', '');
    if (ch.away) return;
    ch.away = true; h._cinematic_lock = true;
    const cover = await game.cover();
    let sea = null;
    const back = async (r) => {
      const c = await game.cover();
      sea.dispose();
      this.enter(ch, true);
      if (r) this.home(r, trip, id);
      c.done();
    };
    try {
      sea = new SeaScene(game, { trip, again, ship: id, up: this.up(id), hp: this.hp(id), done: back });
      await sea.load();
      this.enter(sea, false);
      sea.start();
    } catch (e) { console.error(e); sea?.dispose(); this.enter(ch, true); h._toast('Chưa ra khơi được, thử lại sau.'); }
    cover.done();
  }
  /** Đưa cảnh sc lên màn hình. land: đang về bờ. */
  enter(sc, land) {
    const { ch } = this, game = ch.g, ui = game.ui, hide = land ? '' : 'none';
    game.keys.clear(); game.mouse.left = game.mouse.right = false;
    game.cur = sc; game.renderPass.scene = sc.scene; game.renderPass.camera = sc.camera;
    ch.hud.el.style.display = hide; ch.comic.layer.style.display = hide;
    ui.setVisible(land); ui.setHeadPrompt(null); ui.el.region.style.opacity = 0;
    if (!land) { ch.surf.stop(); ch.weather.sound?.stop(); ch.realm.hud.el.style.display = 'none'; for (const t of ch.towns.list) t.hud.el.style.display = 'none'; }
    if (land) { game.renderer.toneMapping = THREE.ACESFilmicToneMapping; game.renderer.toneMappingExposure = 1.9; ch.away = false; this.h._cinematic_lock = false; }
    ch.mirrored(land);
    game.resize();
  }
  home(r, trip, id) {
    const { h } = this, first = r.how === 'won' && trip === g('trip');
    s(`hp/${id}`, Math.max(0, Math.round(r.hp * 1000) / 1000));
    if (r.gold) this.give(r.gold);
    if (trip === 'patrol') s('best', Math.max(g('best'), r.kills));
    if (first) s('trip', trip + 1);
    h._set_clock(h._minutes + 90);
    if (first && trip + 1 < TRIPS.length) h._toast(`Đã mở chuyến ${trip + 2}: ${TRIPS[trip + 1].name}`);
    if (r.how === 'sunk') { h._toast('Tàu thủng nặng. Nhờ Torvin sửa trước khi ra khơi lại.'); if (SaveManager.gold() < repairCost(shipOf(id), 1)) { s(`hp/${id}`, 0.4); h._toast('Torvin vá tạm cho cậu, không lấy tiền.'); } }
    if (first && trip === TRIPS.length - 1) h._say([[TORVIN, 'Hắc Kình chìm rồi! Đêm nay cả làng thắp đèn, dân chài lại ra khơi được.'], ['Kael', 'Vùng biển này là của mọi người. Từ trước tới giờ vẫn vậy.']]);
  }
  dispose() { this.clear(); this.old.free(); this.mien.free(); this.root.removeFromParent(); }
}
