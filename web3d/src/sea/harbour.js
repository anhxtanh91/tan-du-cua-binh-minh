// Xưởng đóng tàu ở bãi cát Bến Thuyền Gió và chuỗi nhiệm vụ "Cờ Đen Ngoài Khơi" mở nó ra (truyện sau khi xưởng mở: tale.js). chapter1.js gọi update, prompt, act.
// Tiến độ nằm trong bản lưu, khoá sea/: stage (bước nhiệm vụ), got (đã nhặt mấy món), own, ship, up, hp (tàu của Kael), part (linh kiện), boss (hạ trùm mấy lần, lúc nào).
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager } from '../ch1/saveManager.js';
import { beaten } from '../ch1/wildBoss.js';
import { Actor, dist } from '../map/actor.js';
import { LAIRS } from '../map/realm.js';
import { SEA } from '../map/sea.js';
import { shiftOf, spots } from '../map/spots.js';
import { Props, buildProp } from '../map/props.js';
import { TOWN } from '../map/town.js';
import { defineTex } from '../map/townTex.js';
import { LANDMARKS } from '../city/landmarks.js';
import { FOES, LAIRS as SEA_LAIRS, PARTS, LAIR_WAIT, ROAM, SHIPS, UPGRADES, fitted, partsFor, repairCost, shipOf, upgradeCost } from './data.js';
import { HULLS, shipModel } from './ships.js';
import { CAMP, CHAIN, CLOTH, STEP, TALE, WOOD, g, s, seaQuest, shortHanded } from './quest.js';
import { GS } from '../ch1/gameState.js';
import { MIEN, TORVIN, Tale } from './tale.js';
import { Voyage } from './voyage.js';
import { mirror } from '../engine/mirror.js';
import { crewQuest, sent, wages } from '../crew/quest.js';
import { needHands } from '../crew/tale.js';
import { YardPanel } from './yardPanel.js';

const PI = Math.PI, LOOK = 60;
/** Toạ độ riêng của làng (+x đông, +z nam, như bengio/plan.js). */
const AT = { yard: [-2, 50], torvin: [-1, 56.6], mien: [-21, 38.2], ship: [11.6, 36.4, 0.5], plank: [7.4, 45.2], step: [7.8, 47], camp: CAMP };
const LAIR = LAIRS.find((l) => l.id === 'xac_tau'), GUN = { x: LAIR.x + 3.5, z: LAIR.z - 1 };
const model = (f) => { let m; return () => { if (!m) { const k = new Props(); f(k); m = k.build(); } return m.make(); }; };
defineTex({ 'bảng xưởng': [340, 95, (p, r, c) => { p('4a3020', 0, 0, 340, 95); p('7a5434', 5, 6, 330, 83); for (const y of [30, 58]) p('6b482c', 5, y, 330, 3); const flip = mirror.k > 0 ? -1 : 1; c.font = '700 36px "Segoe UI","Noto Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(170, 48); c.scale(flip, 1); c.fillStyle = '#2a170c'; c.fillText('Xưởng Đóng Tàu', flip * 2, 2); c.fillStyle = '#ffe9b4'; c.fillText('Xưởng Đóng Tàu', 0, 0); c.restore(); }, 3] });
const PIECE = {
  gỗ: model((k) => { for (let i = 0; i < 5; i++) k.bar('log', [-1, 0.16 + (i > 2 ? 0.27 : 0), (i % 3) * 0.32 - (i > 2 ? 0.16 : 0.32)], [1, 0.16 + (i > 2 ? 0.27 : 0), (i % 3) * 0.32 - (i > 2 ? 0.16 : 0.32)], 0.16, { t: 1.2 }); for (const x of [-0.6, 0.6]) k.box('#6d5a3c', x, 0, 0, 0.07, 0.64, 1.02); }),
  vải: model((k) => { k.bar('sail', [-0.65, 0.24, 0], [0.65, 0.24, 0], 0.24, { n: 10 }); k.bar('cloth', [-0.3, 0.24, 0], [-0.22, 0.24, 0], 0.26, { n: 10, t: '#a8323a' }); k.bar('cloth', [0.22, 0.24, 0], [0.3, 0.24, 0], 0.26, { n: 10, t: '#a8323a' }); }),
  pháo: model((k) => { k.box('beam', 0, 0.1, 0, 1.5, 0.3, 0.8, { grain: 1 }); k.bar('gilt', [-0.8, 0.62, 0], [1.25, 0.72, 0], 0.3, { top: 0.2, n: 12 }); k.bar('gilt', [1.2, 0.72, 0], [1.34, 0.72, 0], 0.27, { n: 12 }); for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) k.rod('plank', x, 0.02, z * 0.46, 0.22, 0.12, { rx: PI / 2, n: 10 }); }),
  // ván cầu từ bãi (+z) lên mạn tàu (-z)
  cầu: model((k) => { const a = 0.13; k.box('plank', 0, 0.32, 0, 1.5, 0.12, 6.6, { rx: a, grain: 1 }); for (let i = 0; i < 9; i++) { const v = (i - 4) * 0.72; k.box('beam', 0, 0.44 - v * Math.sin(a), v * Math.cos(a), 1.4, 0.05, 0.1); } for (const e of [-1, 1]) { k.rod('log', e * 0.82, -2, -1.2, 0.12, 3.6); k.rod('log', e * 0.82, -1, 1.8, 0.12, 2.2); } }),
  xưởng: model((k) => { const card = k.card.bind(k); k.card = (m, ...a) => card(m.startsWith('biển:') ? 'bảng xưởng' : m, ...a); LANDMARKS['xưởng tàu'][2](k); }),
  // bãi xưởng bỏ hoang: chỉ còn nhà cưa và sống tàu trơ
  hoang: model((k) => { for (const [x, h] of [[-6, 1.2], [-1, 1.4], [4, 1.1]]) for (const e of [-1, 1]) k.bar('beam', [x, 0, e * 1.6], [x, h, e * 0.7], 0.12, { t: 0.7 }); k.bar('beam', [-8, 0.75, 0], [5.5, 0.95, 0], 0.22, { n: 4, t: 0.7 }); for (const [x, h] of [[-6.5, 2.2], [-4.8, 2.9], [-3, 1.7]]) for (const e of [-1, 1]) k.bar('beam', [x, 0.9, 0], [x + 0.1, h, e * 1.9], 0.09, { t: 0.75 }); k.bar('beam', [6, 0.1, 2.4], [9, 0.25, 1.6], 0.14, { t: 0.7 }); k.at(-11.2, 0, 0, 0, () => { for (const x of [-1.8, 1.8]) for (const z of [-2, 2]) k.box('beam', x, 0, z, 0.22, 2.7, 0.22, { grain: 1, t: 0.8 }); k.gable('roof', 0, 2.7, 0, 4.4, 4, 1.5, { over: 0.3, ends: 0.3 }); }); }),
  túi: model((k) => { k.sack(0, 0, 0, 0.5, '#6b4a30'); k.box('paper', 0.42, 0.03, 0.12, 0.34, 0.02, 0.24, { ry: 0.5 }); }),
  ụ: model((k) => { k.lump('#cdb78a', 0, 0, 0, 1.1, 0.34, 0.9, { rough: 0.3 }); k.lump('#cdb78a', 1, 0, 0.5, 0.5, 0.2, 0.45, { rough: 0.4 }); k.bar('log', [-0.7, 0.1, 0.5], [-1.1, 1.3, 0.2], 0.04); k.box('#5a5f66', -0.66, 0, 0.52, 0.28, 0.3, 0.06, { rz: 0.3 }); }),
  // chuông Sao Mai treo trên khung gỗ
  chuông: model((k) => { for (const e of [-1, 1]) k.box('beam', e * 0.72, 0, 0, 0.16, 1.9, 0.16, { grain: 1 }); k.box('beam', 0, 1.9, 0, 1.9, 0.16, 0.2, { grain: 1 }); k.lathe('gilt', 0, 1.02, 0, [[0.36, 0], [0.34, 0.08], [0.25, 0.3], [0.2, 0.55], [0.08, 0.68], [0, 0.7]], { n: 14 }); k.rod('beam', 0, 1.68, 0, 0.04, 0.24, { n: 6 }); k.lump('gilt', 0, 0.98, 0, 0.08, 0.1, 0.08); }),
  mốc: model((k) => { k.lathe('gilt', 0, 0, 0, [[0, 0], [0.2, 0.32], [0, 0.72]], { n: 4 }); }),
};
const PIRATE = { cướp: { display_name: 'Cướp biển', sheet: 'ranger', tint: [0.7, 0.62, 0.72], max_hp: 60, dmg: 9, speed: 2.8, gold_drop: 8 }, rìu: { display_name: 'Thủy thủ cướp', sheet: 'porter', tint: [0.86, 0.66, 0.62], max_hp: 85, dmg: 12, speed: 2.4, gold_drop: 12 }, móc: { display_name: 'Thuyền phó Móc Sắt', sheet: 'vex', tint: [0.9, 0.55, 0.5], max_hp: 330, dmg: 16, speed: 2.7, gold_drop: 0 } };

export class Harbour {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.town = ch.towns.get('bengio'); this.boxes = []; this.foes = []; this.things = []; this.bark = 2;
    this.root = new THREE.Group(); this.root.name = 'xưởng tàu'; ch.world.zoneGroup('').add(this.root);
    this.old = new Actor(this.h, { sheet: 'oldman2', x: 0, z: 0, name: TORVIN }); this.mien = new Actor(this.h, { sheet: 'oldwoman', x: 0, z: 0, name: MIEN });
    this.tale = new Tale(this);
    this.pin = PIECE.mốc(); this.pin.scale.setScalar(0.8); this.root.add(this.pin);
    this.build();
  }
  get stage() { return g('stage'); }
  /** Làng → bản đồ (làng đứng lật trái phải trong bản đồ). */
  /** Như map, cho những thứ của xưởng: dời bãi xưởng trong F2 (map/spots.js) thì nhà xưởng, Torvin, tàu đậu, ván cầu đi cùng. */
  site(x, z, id = 'xưởng') { const q = this.map(x, z), [dx, dz] = shiftOf(`cảng/${id}`); return { x: q.x + dx, z: q.z + dz }; }
  places() {
    const at = ([x, z]) => this.map(x, z), pirates = [...ROAM.map(([x, z, ids], i) => ({ id: `cướp/${i}`, name: `Toán cướp biển ${ids.length} tàu`, x: -x, z, sea: 1, note: ids.map((k) => FOES[k].name).join(', ') })), ...SEA_LAIRS.map((r) => ({ id: `hang/${r.id}`, name: FOES[r.id].name, x: -r.at[0], z: r.at[1], sea: 1, note: 'trùm biển' }))];
    return [{ id: 'cảng/xưởng', name: 'Xưởng đóng tàu', ...at(AT.yard), note: 'dời cả bãi xưởng, Torvin, chỗ tàu đậu' }, { id: 'cảng/mien', name: MIEN, sheet: 'oldwoman', ...at(AT.mien), note: 'nhiệm vụ xưởng tàu' }, { id: 'cảng/trại', name: 'Trại cướp giữ gỗ', piece: 'lửa trại', ...at(AT.camp), note: 'nhiệm vụ xưởng tàu' }, ...pirates];
  }
  map(x, z) { const p = this.town.group.position; return { x: p.x - x, z: p.z + z }; }

  // ------------------------------------------------------------ dựng cảnh
  /** Dựng lại xưởng, tàu đậu, đồ phải nhặt theo tiến độ. */
  build() {
    const { root, stage } = this, p = this.town.group.position;
    this.key = this.sign();
    for (const m of [...root.children]) if (m !== this.pin) m.removeFromParent();
    this.things = []; this.boxes = []; this.where = { x: p.x, z: p.z };
    // làng lật trái phải trong bản đồ nên mỗi món cũng soi gương theo
    const set = (m, x, z, y = 0, ry = 0, id) => { const q = this.site(x, z, id); m.position.set(q.x, y, q.z); m.rotation.y = -ry; m.scale.set(-1, 1, 1); root.add(m); return m; };
    set((stage >= STEP.OPEN ? PIECE.xưởng : PIECE.hoang)(), ...AT.yard, 0, 0);
    this.block(...AT.yard, stage >= STEP.OPEN ? 16.4 : 13, stage >= STEP.OPEN ? 7 : 3.4, stage >= STEP.OPEN ? 5 : 2); for (const [a, b] of [[-1.8, -2], [1.8, -2], [-1.8, 2], [1.8, 2]]) this.block(AT.yard[0] - 11.2 + a, AT.yard[1] + b, 0.3, 0.3, 3);
    const stuff = (id, x, z, ry = 0, of) => { const q = buildProp(TOWN + id); set(q.make(), x, z, 0, ry, of); };
    stuff('đống củi', 7, 54.5, 0.1); stuff('chồng thùng', 8.8, 56.4, 0.4); this.block(7, 54.5, 2, 0.8, 1); this.block(8.8, 56.4, 1.2, 1.2, 1);
    if (stage >= STEP.SEWN) { set(PIECE.vải(), -8.2, 57.6, 0, 0.3); set(PIECE.vải(), -9, 58.4, 0, -0.2); }
    if (stage > STEP.BRING) { set(PIECE.gỗ(), 4.5, 56.6, 0, 0.1); }
    if (stage === STEP.WOOD) { stuff('lều lính', AT.camp[0] + 5.6, AT.camp[1] + 4.6, 0.3, 'trại'); stuff('lửa trại', AT.camp[0], AT.camp[1] + 1.4, 0, 'trại'); WOOD.forEach((q, i) => { if (!(g('mask') >> i & 1)) this.item('gỗ', this.site(...q, 'trại'), i, WOOD.length, 'Nhặt gỗ sồi'); }); }
    if (stage === STEP.CLOTH && g('met', false)) CLOTH.forEach((q, i) => { if (!(g('mask') >> i & 1)) this.item('vải', this.free(...q), i, CLOTH.length, 'Nhặt cuộn vải buồm'); });
    if (stage === STEP.GUN) { const m = PIECE.pháo(); m.position.set(GUN.x, 0, GUN.z); m.rotation.y = 0.5; root.add(m); this.things.push({ m, ...GUN, text: 'Lấy pháo đồng', act: () => this.takeGun(), when: () => beaten('dorn') }); }
    if (stage === STEP.RAID && g('gunBack', false)) set(PIECE.pháo(), 2.4, 58.6, 0, 0.4);
    const ship = g('ship', '');
    if (ship) {
      const [x, z, a0] = AT.ship, a = a0 + (g('turned', false) ? Math.PI : 0), e = 3.1 - HULLS[ship].W / 2, m = this.moored = set(shipModel(ship, false, this.look()).make(), x - e * 0.48, z + e * 0.88,   // tàu nhỏ thì đậu sát vào cho vừa ván cầu
         -SEA, -a); m.userData.y = -SEA; this.berth = { x: -m.position.x, z: m.position.z, h: a };
      this.block(8.2, 43.4, 1.8, 3.2, 2);   // khỏi chui dưới ván cầu
      set(PIECE.cầu(), AT.plank[0] + 1.3, AT.plank[1] - 3.4, 0, -0.445);
    } else this.moored = null;
    const [t, m] = [this.site(...AT.torvin), this.site(...AT.mien, 'mien')];
    Object.assign(this.old, t); Object.assign(this.mien, m); this.old.home = t; this.old.look({ x: t.x, z: t.z + 1 }); this.mien.look({ x: m.x, z: m.z + 1 });
    this.tale.build(set, PIECE);
  }
  /** Khối chắn đứng thẳng, w dọc x, d dọc z, cao h. */
  block(x, z, w, d, h) { const q = this.site(x, z); this.boxes.push({ inv: new THREE.Matrix4().makeTranslation(-q.x, -h / 2, -q.z), half: { x: w / 2, y: h / 2, z: d / 2 } }); }
  /** Chỗ đứng được gần nhất trên sàn làng. */
  free(x, z) { const w = this.town.world; if (w) for (let r = 0; r < 5; r += 0.4) for (let a = 0; a < 6.3; a += 0.6) { const u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (!w.solid(u, v, 0.55)) return this.map(u, v); } return this.map(x, z); }
  item(kind, q, i, all, text) { const m = PIECE[kind](), y = this.ground(q); m.position.set(q.x, y, q.z); m.rotation.y = i * 1.3; this.root.add(m); this.things.push({ m, x: q.x, z: q.z, y, text, act: () => this.pick(i, all), when: () => kind !== 'gỗ' || !this.alive }); }
  ground(q) { const y = this.town.floor(q.x, q.z); return y ?? 0; }
  /** Thứ gì đổi thì phải dựng lại. */
  sign() { const p = this.town.group.position; return [g('stage'), g('mask'), g('met', false), g('gunBack', false), g('tale'), g('dug', false), g('ship', ''), this.look(), p.x, p.z, spots.version, this.town.ready].join(); }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null;
    this.root.visible = out;
    if (this.voyage) { this.old.draw(dt, true); this.mien.draw(dt, true); this.tale.hide(); this.pin.visible = false; const n = this.voyage.near; this.near = n && { ...n, x: -n.x, y: n.y - SEA }; return; }
    if (!out) { this.old.draw(0, false); this.mien.draw(0, false); this.tale.hide(); this.clear(); return; }
    if (this.key !== this.sign()) this.build();
    const { stage } = this, home = this.old.home, d = Math.hypot(pos.x - home.x, pos.z - home.z), close = d < LOOK + 40;
    let best = 2.3;
    const offer = (o, text, act, who, r = 0) => { const e = dist(o, pos) - r; if (e < best) { best = e; this.near = { x: o.x, y: (o.y ?? 0) + (who ? 2.05 : 1.3), z: o.z, text, act, who }; } };
    if (!stage && d < 46 && dt && !g('heard', false)) { s('heard', true); this.h._toast(`Nhật ký: ${CHAIN}. Có người gọi ở bãi thuyền.`); }
    for (const a of [this.old, this.mien]) { const e = dist(a, pos); if (e < 3) a.look(pos); a.draw(dt, e < LOOK); }
    if (dist(this.old, pos) < LOOK) offer(this.old, stage >= STEP.OPEN && this.tale.caller() !== this.old ? 'Xưởng đóng tàu' : 'Nói chuyện', () => this.torvin(), this.old);
    if (dist(this.mien, pos) < LOOK) offer(this.mien, 'Nói chuyện', () => this.sew(), this.mien);
    this.tale.update(dt, pos, offer, busy);
    for (const t of this.things) if (t.when?.() ?? true) offer(t, t.text, t.act);
    if (this.moored) {
      const q = this.site(...AT.step), t = this.ch.g.time;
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
  /** Người đang chờ nói chuyện với Kael ở bước này. */
  caller(stage) {
    const a = this.tale.caller(); if (a) return a;
    if (stage === STEP.NEW || stage === STEP.BRING || stage === STEP.SEWN || (stage === STEP.RAID && !g('gunBack', false)) || (stage === STEP.OPEN && !g('ship', ''))) return this.old;
    return stage === STEP.CLOTH && (!g('met', false) || g('got') >= CLOTH.length) ? this.mien : null;
  }
  /** Người đang có dấu nhiệm vụ (map/questMarks.js). */
  givers() { const a = this.caller(this.stage), p = this.h._player.position; return a ? [{ x: a.x, z: a.z, mark: this.stage === STEP.NEW ? 'phụ?' : 'phụ!', who: { on: dist(a, p) < LOOK, x: a.x, y: a.y, z: a.z } }] : []; }
  /** Mốc vàng xoay trên món đồ phải tới (người thì có dấu ? và !). */
  point(pos, stage) {
    let to = null, up = 1.4;
    if (!this.caller(stage)) { const l = this.things.filter((t) => !t.quiet && (t.when?.() ?? true)); if (l.length) { to = l.reduce((a, b) => (dist(a, pos) < dist(b, pos) ? a : b)); } }
    this.pin.visible = !!to && dist(to, pos) < LOOK;
    if (this.pin.visible) { const t = this.ch.g.time; this.pin.position.set(to.x, (to.y ?? 0) + up + Math.sin(t * 3) * 0.1, to.z); this.pin.rotation.y = t * 2; }
  }
  project(x, y, z) { return this.ch.realm.project(x, y, z); }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  act() { const n = this.near; if (!n) return false; n.act(); return true; }

  // ------------------------------------------------------------ đánh nhau trên bãi
  get alive() { return this.foes.filter((f) => !f.node.dead).length; }
  foe(kind, x, z, wake = 7.5, of = this.stage === STEP.WOOD ? 'trại' : 'xưởng') {
    const h = this.h, { sheet, tint, ...k } = PIRATE[kind], zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], q = this.site(x, z, of);
    const node = h._side._spawn_enemy(zone, 'cướp biển', new Dict({ ...k, sheet_path: `res://assets/anim8/${sheet}.png`, tint: new Color(...tint), aggro: wake, leash: 40, bounds: new Rect2(q.x - o.x - 40, q.z - o.z - 40, 80, 80) }), new Vector3(q.x - o.x, 0, q.z - o.z)), list = h._side._enemies, f = { node, row: list[list.length - 1], kind };
    const p = h._player.position; node._dir = h._vec_to_dir8(new Vector2(p.x - q.x, p.z - q.z));
    this.foes.push(f);
    return f;
  }
  clear() { if (!this.foes.length && !this.wave) return; const list = this.h._side._enemies; for (const f of this.foes) { const i = list.indexOf(f.row); if (i >= 0) list.splice(i, 1); f.node.queue_free(); } this.foes = []; this.wave = 0; this.ch.g.ui.setBoss(null); }
  fights(dt, pos, busy) {
    const { h, stage } = this, camp = this.site(...AT.camp, 'trại'), yard = this.old.home;
    for (const f of this.foes) if (!f.node.dead) { const p = f.node.global_position, y = this.ch.map.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y; f.row.zone = h._cur_zone; }
    if (this.tale.guard(dt, pos, camp)) return;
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
    const near = [[-8, 61], [1, 60.5], [5, 59.5], [-11, 58.5]];
    if (n === 1) { h._toast('Cướp biển đổ bộ! Giữ lấy xưởng tàu!'); near.forEach(([x, z], i) => this.foe(i % 2 ? 'rìu' : 'cướp', x, z, 60)); return; }
    this.foe('móc', 0, 60.5, 60).node.boss = true; this.foe('cướp', -6, 61, 60); this.foe('cướp', 6, 59.5, 60);
    this.h._cinematic_lock = true;
    await h._say([['Thuyền phó Móc Sắt', 'Thuyền trưởng dặn lấy đủ gỗ, đủ buồm, đủ pháo. Còn dặn không ai được đụng tới lão già. Trí nhớ ta thì kém lắm.'], ['Kael', 'Ra khỏi đây. Hoặc ở lại luôn.']]);
    this.h._cinematic_lock = false;
  }

  // ------------------------------------------------------------ các bước nhiệm vụ
  async pick(i, all) {
    s('mask', g('mask') | (1 << i)); s('got', g('got') + 1);
    const n = g('got'), wood = this.stage === STEP.WOOD;
    this.h._play_sfx('clang', -14, wood ? 0.8 : 1.6);
    this.h._toast(`${wood ? 'Gỗ sồi' : 'Vải buồm'} ${n}/${all}`);
    if (n >= all) { if (wood) { await this.h._say([['Kael', 'Bó nào cũng khắc một ngôi sao nhỏ ở đầu gỗ. Khúc nào không có dấu thì chúng vứt lại. Cướp biển mà chọn gỗ kỹ vậy sao?']]); this.to(STEP.BRING); } else this.h._toast('Đủ vải rồi, mang về cho bà Mộc Miên.'); }
  }
  to(st) { s('stage', st); s('got', 0); s('mask', 0); this.sweep = 6; const q = seaQuest(); if (q && st < STEP.OPEN) this.h._toast(q.text); }
  give(n) { SaveManager.add_gold(n); this.h._sync_hud(); }
  async torvin() {
    const { h, stage } = this, say = (...l) => h._say(l.map((t) => (Array.isArray(t) ? t : [TORVIN, t])));
    this.old.look(h._player.position);
    if (stage === STEP.NEW) {
      await say('Ta là Torvin. Bốn mươi năm đóng tàu ở bãi này, giờ chỉ còn mỗi cái sống tàu trơ ra đó.', 'Cướp Biển Hư Không treo cờ đen ngoài khơi. Tháng trước chúng vào tận bãi. Vàng bạc trong nhà chúng không ngó tới, chỉ lấy gỗ sồi với khẩu pháo đồng của ta.', ['Kael', 'Cướp biển mà đi lấy gỗ?'], 'Ta già rồi, hơi đâu mà đoán bụng cướp.', ['Kael', 'Ông cần gì để đóng lại một con tàu?'], 'Gỗ, buồm, và pháo. Gỗ sồi chúng còn chất ở bãi cát phía đông bắc, chưa kịp chở đi. Lấy lại được thì ta dựng xưởng, rồi cậu muốn mua tàu nào ta đóng tàu đó.');
      if (await h._side._choose(['Tôi sẽ lấy lại gỗ cho ông.', 'Để khi khác.']) === 0) this.to(STEP.WOOD);
      return;
    }
    if (stage === STEP.WOOD) { await say('Vịnh cát phía đông bắc. Ra khỏi làng rồi men bờ biển lên hướng bắc, chưa tới Xóm Lưới Gió đâu. Chúng đốt lửa ở đó, dễ thấy lắm.'); return; }
    if (stage === STEP.BRING) { await say('Đúng gỗ sồi của ta. Khô, thẳng, không một vết mọt.', ['Kael', 'Chúng chỉ chọn những khúc có khắc ngôi sao. Dấu gì vậy?'], 'Dấu xưởng cũ. Lâu rồi ta không dùng nữa.', 'Giờ tới buồm. Bà Mộc Miên may buồm ở chân cầu ván vào làng. Bảo bà ấy là Torvin lại đóng tàu. Đừng nói gì thêm.', 'Cầm chút vàng này, công cậu đánh bọn kia.'); this.give(60); this.to(STEP.CLOTH); return; }
    if (stage === STEP.CLOTH) { await say('Bà Mộc Miên ở chân cầu ván, chỗ lối từ bãi cát lên làng.'); return; }
    if (stage === STEP.SEWN) {
      await say('Buồm đẹp thật. Tay bà ấy chưa hề run.', ['Kael', 'Bà ấy kể chuyện Rowan.'], 'Chuyện đó cũ rồi. Nói việc trước mắt đi.', 'Còn khẩu pháo đồng. Kẻ mua lại nó là Dorn Cá Mập, ở Bãi Xác Tàu, mỏm cát phía nam.', ...(beaten('dorn') ? [['Kael', 'Dorn chết rồi. Khẩu pháo chắc vẫn nằm lại ngoài bãi.']] : ['Hắn chặt cả cột buồm bằng một nhát. Chuẩn bị cho kỹ rồi hãy đi.']));
      this.to(STEP.GUN); return;
    }
    if (stage === STEP.GUN) { await say('Bãi Xác Tàu ở mỏm cát phía nam. Từ xưởng cứ men bờ biển mà xuống, qua hang đá một quãng nữa là thấy cột buồm.'); return; }
    if (stage === STEP.RAID) {
      if (!g('gunBack', false)) { await say('Nó đây rồi! Sáu trăm cân đồng, tiếng nổ nghe tới tận Peacehaven.', ['Kael', 'Dưới nòng có chữ Sao Mai. Tên một con tàu à?'], 'Để sau. Nghe tiếng tù và không? Chúng thấy ta dựng xưởng nên quay lại rồi.', ['Kael', 'Ông vào trong nhà cưa đi. Để đó cho tôi.']); s('gunBack', true); this.wave = 0; this.won = false; return; }
      await say('Chúng còn ở ngoài kia!'); return;
    }
    if (this.tale.torvin() !== false) return;
    if (shortHanded() && !sent()) await needHands(this.ch.crew); else this.yard();
  }
  async sew() {
    const { h, stage } = this, say = (...l) => h._say(l.map((t) => (Array.isArray(t) ? t : [MIEN, t])));
    this.mien.look(h._player.position);
    if (stage >= STEP.OPEN && this.tale.mien() !== false) return;
    if (stage < STEP.CLOTH) { await say('Hồi trước mỗi mùa ta may hai chục cánh buồm. Giờ chỉ vá lưới. Có tàu nào ra khơi nữa đâu.'); return; }
    if (stage > STEP.CLOTH) { await say(stage >= STEP.OPEN ? 'Thấy buồm trắng ngoài khơi là ta biết cậu về. Nhớ về nhé.' : 'Buồm ta gửi qua xưởng rồi. Bảo lão Torvin buộc dây cho chặt vào.'); return; }
    if (!g('met', false)) { await say('Torvin lại đóng tàu? Mười hai năm nay lão ấy không bước qua nổi cái cầu ván này để nói với ta một câu.', ['Kael', 'Hai người quen nhau lâu rồi?'], 'Vợ chồng đấy. Hồi còn có chuyện để nói. Thôi được, ta may.', 'Có điều trận gió đêm qua cuốn mất bốn cuộn vải buồm. Chúng mắc đâu đó trên các sàn tre trong làng. Cậu còn trẻ, chạy giúp bà một vòng.'); s('met', true); s('got', 0); s('mask', 0); h._toast(seaQuest().text); return; }
    if (g('got') < CLOTH.length) { await say(`Mới được ${g('got')} cuộn thôi. Tìm trên sàn chợ, bến cá, xóm đông, sàn giữa làng ấy.`); return; }
    await say('Đủ cả bốn. Đợi bà một lát.');
    await this.black(() => { h._set_clock(h._minutes + 120); });
    await say('Xong. Đường kim này chịu được bão.', 'Hồi trước cánh buồm nào ta cũng thêu một ngôi sao mai ở góc. Cánh cuối cùng là cho Rowan, con trai ta. Tàu nó chìm trong bão, lão Torvin về báo như vậy. Từ đó ta thôi thêu.', 'Buồm ta cho người mang qua xưởng. Cậu báo lão ấy một tiếng.');
    this.give(60); this.to(STEP.SEWN);
  }
  async takeGun() { await this.h._say([['Kael', 'Khẩu pháo đồng của Torvin. Dưới nòng có hàng chữ bị ai lấy đục phá đi, chỉ còn đọc được hai chữ Sao Mai.'], ['Kael', 'Nặng thật, phải nhờ thuyền chài trong làng chở về.']]); this.h._play_sfx('clang', -6, 0.6); this.to(STEP.RAID); }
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
    await h._say([[TORVIN, 'Chạy hết rồi! Cả bãi này ai cũng thấy. Dân chài kéo tới phụ, chưa hết buổi đã dựng xong xưởng.'], [TORVIN, 'Từ giờ cậu muốn tàu nào ta đóng tàu đó. Làng góp chừng này, coi như đặt cọc con đầu tiên.'], ['Kael', 'Thuyền phó của chúng đánh rơi cái túi ngoài bãi. Để tôi xem đã.']]);
    this.give(300);
    h._toast('Xưởng đóng tàu đã mở!');
    SaveManager.add_axis('light_zeal', 2);
  }

  // ------------------------------------------------------------ xưởng tàu
  /** Dáng nâng cấp hiếm của tàu đang dùng (ships.js LOOKS). */
  look() { const id = g('ship', ''); return id ? fitted(shipOf(id), this.up(id)).look + this.flag : ''; }
  /** Từ lúc bà Mộc Miên may cờ sao thì tàu nào của Kael cũng treo nó (LOOKS trong ships.js). */
  get flag() { return this.tale.at >= TALE.HUNT ? 'm' : ''; }
  own(id) { return g(`own/${id}`, false); }
  up(id) { return Object.fromEntries(UPGRADES.map((u) => [u.id, g(`up/${id}/${u.id}`)])); }
  hp(id) { return g(`hp/${id}`, 1); }
  pay(n) { if (SaveManager.gold() < n) return false; SaveManager.add_gold(-n); this.h._play_sfx('clang', -8, 1.3); this.h._sync_hud(); return true; }
  part(id) { return g(`part/${id}`); }
  parts() { return Object.fromEntries(Object.keys(PARTS).map((k) => [k, this.part(k)])); }
  /** Bảng xưởng (yardPanel.js): mua, đổi, sửa và nâng cấp tàu. */
  yard() { new YardPanel(this, g('ship', '') || SHIPS[0].id); }
  async buy(q) {
    if (!this.pay(q.price)) return;
    s(`own/${q.id}`, true); s(`hp/${q.id}`, 1);
    if (SaveManager.g('crew/stage', 0) < 2 && !sent()) { await needHands(this.ch.crew, () => { s('ship', q.id); this.key = null; }, q.name); return; }
    await this.black(() => s('ship', q.id));
    this.h._toast(`Tàu ${q.name} đã hạ thuỷ, đang đậu cạnh bãi!`);
    await this.h._say([[TORVIN, shortHanded() ? `${q.name} của cậu đó. Tìm đủ người rồi hãy nhổ neo.` : `${q.name} của cậu đó. Bước lên ván cầu là đi được ngay.`], [TORVIN, 'Tàu cướp chìm thì vớt nòng pháo, ván, cột buồm của chúng về đây. Có đồ, thêm chút vàng công, ta lắp vào tàu cho. Còn mấy món quý thì chỉ tàu trùm mới có.']]);
  }
  use(q) { s('ship', q.id); this.h._toast(`Đã đưa ${q.name} ra bãi đậu.`); }
  mend(q) { if (this.pay(repairCost(q, 1 - this.hp(q.id)))) s(`hp/${q.id}`, 1); }
  /** Lắp bậc kế tiếp của hạng mục u: trừ linh kiện và vàng. */
  fit(q, u) {
    const lv = this.up(q.id)[u.id] + 1, need = partsFor(u, lv);
    if (lv > u.tiers.length || need.some(([k, n]) => this.part(k) < n) || !this.pay(upgradeCost(q, lv))) return false;
    for (const [k, n] of need) s(`part/${k}`, this.part(k) - n);
    s(`up/${q.id}/${u.id}`, lv); this.h._play_sfx('clang', -4, 0.9);
    return true;
  }

  // ------------------------------------------------------------ ra khơi
  /** Bước lên tàu là cầm lái luôn, vẫn trong bản đồ này: con tàu đang đậu nhường chỗ cho con tàu lái được ở đúng chỗ đó. */
  board() {
    const { ch, h } = this, id = g('ship', ''), q = shipOf(id);
    if (this.voyage) return;
    if (h._side.boss?.active || this.alive) { h._toast('Đang đánh nhau, chưa nhổ neo được.'); return; }
    if (this.hp(id) < 0.12) { ch.hud.show_dialog([['', `${q.name} thủng nhiều chỗ, chưa ra khơi được. Nhờ Torvin sửa đã.`]]); return; }
    if (shortHanded()) { this.unmanned(); return; }
    if (!g('taught', false)) { s('taught', true); this.teach(); return; }
    h._cinematic_lock = true;
    ch.g.keys.clear(); ch.g.mouse.left = false; ch.g.ui.setHeadPrompt(null);
    ch.map.terrain.clearHaze();      // máy quay trên tàu nhìn được rất xa
    const deck = ch.crew.deck, gifts = deck.board(); let purse = 0; this.purse = () => purse;
    this.voyage = new Voyage(ch, {
      crew: gifts, deck: (v, dt) => deck.update(v, dt), onSink: () => deck.kill(),
      berth: this.berth, ship: id, up: this.up(id), hp: this.hp(id),
      parts: () => this.parts(), boss: (k) => { const b = g(`boss/${k}`, null); return { n: b?.n ?? 0, ready: !b || this.tale.wants(k) || Date.now() - b.at > LAIR_WAIT * 6e4 }; }, onBoss: (k) => s(`boss/${k}`, { n: (g(`boss/${k}`, null)?.n ?? 0) + 1, at: Date.now() }),
      onEarn: (gold, items = {}, parts = {}) => { for (const k in parts) s(`part/${k}`, this.part(k) + parts[k]); if (gold) { SaveManager.add('kael_status/gold', gold); purse += gold; } for (const k in items) GS.items[k] = (Number(GS.items[k]) || 0) + items[k]; h._sync_hud(); },
      flag: this.flag, relic: (k) => this.tale.relic(k), hunt: () => this.tale.at === TALE.HUNT, hail: () => this.tale.hail(), parley: () => this.tale.parley(),
      onEnd: (r) => this.ashore(r, id),
    });
    this.moored.visible = false;
    ch.hud.el.classList.add('sail'); ch.g.ui.el.region.style.visibility = 'hidden';
  }
  /** Chưa đủ người mà bước lên tàu: lần đầu Torvin gọi lại chỉ chỗ Halvard, sau đó Kael chỉ nhắc. */
  async unmanned() {
    if (!sent()) { await needHands(this.ch.crew); return; }
    await this.h._say([['Kael', 'Một mình tôi kéo không nổi cánh buồm này. Phải đủ thủy thủ đã.']]);
    const q = crewQuest(); if (q) this.h._toast(q.text);
  }
  /** Lần đầu ra khơi: Torvin dặn từ trên bãi rồi mới nhổ neo. */
  async teach() {
    await this.h._say([[TORVIN, 'Bến nằm ở đây, lúc nào muốn về thì cứ lái vào. Chĩa mạn tàu vào chúng thì cả dãy pháo mới bắn được, nhớ lấy.'], [TORVIN, 'Tàu cướp chìm thì vớt nòng pháo, ván, cột buồm về đây, ta lắp vào tàu cho.']]);
    this.board();
  }
  /** Mỗi khung hình, sau khi máy quay của Kael đặt xong. */
  helm(dt) { if (this.voyage) { this.h._cinematic_lock = true; this.voyage.update(dt, this.ch.camera); } }
  /** Về tới bến (home), hay tàu chìm được dân chài kéo về (sunk). */
  async ashore(r, id) {
    const { h, ch } = this, last = !g('calm', false) && this.tale.at < TALE.HUNT && g('boss/hackinh', null)?.n > 0, land = () => {
      const q = this.site(...AT.step), p = h._player.position;
      this.voyage.dispose(); this.voyage = null; ch.crew.deck.hide(); this.near = null; this.key = null;
      p.x = q.x; p.y = 0; p.z = q.z + 0.6;
      ch.hud.el.classList.remove('sail'); ch.g.ui.el.region.style.visibility = ''; ch.g.keys.clear(); ch.g.mouse.left = false; h._cinematic_lock = false;
    };
    s('turned', !!r.turned);   // tàu nằm đúng chiều mũi lúc cập bến
    s(`hp/${id}`, Math.max(0, Math.round(r.hp * 1000) / 1000));
    const pay = wages(this.purse()); if (pay > 0) { SaveManager.add('kael_status/gold', -pay); h._sync_hud(); setTimeout(() => h._toast(`Chia công cho thủy thủ: ${pay} vàng`), 900); }
    if (r.how === 'sunk') {
      await this.black(land);
      h._toast('Tàu thủng nặng. Nhờ Torvin sửa trước khi ra khơi lại.');
      if (SaveManager.gold() < repairCost(shipOf(id), 1)) { s(`hp/${id}`, 0.4); h._toast('Torvin vá tạm cho cậu, không lấy tiền.'); }
      return;
    }
    land();
    if (!g('partsTold', false) && Object.values(this.parts()).some((n) => n > 0)) { s('partsTold', true); h._toast('Có linh kiện trong khoang. Gặp Torvin để nâng cấp tàu.'); }
    if (last) { s('calm', true); await h._say([[TORVIN, 'Cậu đánh chìm Hắc Kình à? Mai nó lại nổi lên thôi. Lần nào cũng vậy.']]); }
    if (this.tale.at === TALE.HOME) await this.tale.finale();
    await ch.crew.ashore();
  }
  dispose() { this.voyage?.dispose(); this.voyage = null; this.clear(); this.old.free(); this.mien.free(); this.tale.free(); this.root.removeFromParent(); }
}
