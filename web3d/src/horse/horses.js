// Ngựa: bầy hoang, cưỡi, khu chuồng, trường đua, người giữ ngựa, người ghi danh. chapter1.js gọi update, prompt, act, key; host.js nhường quyền điều khiển Kael cho drive() khi đang cưỡi hoặc đang thuần.
// Tiến độ nằm trong bản lưu, khoá horse/ (store.js).
import * as THREE from 'three';
import { SaveManager } from '../ch1/saveManager.js';
import { horseSound } from '../engine/audio.js';
import { Actor, dist } from '../map/actor.js';
import { HERDER, MAX_OWN, STABLES, TRACKS, TRAITS, pool } from './data.js';
import { spot, spots } from '../map/spots.js';
import { Herds, horsePlaces } from './herds.js';
import { Carrots } from './carrots.js';
import { Fear } from './fear.js';
import { HorseHud } from './hud.js';
import { Panel } from './panel.js';
import { Pens } from './pen.js';
import { courseOf } from './course.js';
import { Race, across, put } from './race.js';
import { Dust, Riding } from './riding.js';
import { HorseSprite, Sparks, clearPaint } from './sprite.js';
import { TALE, addFeed, current, freshNames, g, own, release, s, save, stable, wonAt } from './store.js';

const RIDE_TIP = 'Shift: phi · Space: nhảy<br>F: xuống ngựa · R: gọi ngựa';
export class Horses {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.taming = null; this.race = null; this.courses = new Map(); this.dress = new Map(); this.crowd = null; this.bark = 6;
    this.root = new THREE.Group(); this.root.name = 'ngựa'; ch.world.zoneGroup('').add(this.root);
    this.dust = new Dust(this.root); this.sparks = HorseSprite.sparks = new Sparks(this.root); this.pens = new Pens(this); this.fear = new Fear(this); this.carrots = new Carrots(this); this.hud = new HorseHud(this); this.riding = new Riding(this); this.herds = new Herds(this);
    this.keepers = STABLES.map((t) => ({ t, a: new Actor(this.h, t.keeper) }));
    this.hosts = TRACKS.map((t) => ({ t, a: new Actor(this.h, t.host) }));
  }
  /** Người giữ ngựa, người ghi danh và bầy ngựa hoang, F2 dời được (map/spots.js). */
  places() { return [...this.keepers.map(({ t, a }) => ({ id: `chuồng/${t.id}`, name: a.name, sheet: a.sheet, big: a.big, x: t.keeper.x, z: t.keeper.z, note: t.name })), ...this.hosts.map(({ t, a }) => ({ id: `đua/${t.id}`, name: a.name, sheet: a.sheet, big: a.big, x: t.host.x, z: t.host.z, note: t.name })), ...horsePlaces()]; }
  resettle() { this.moved = spots.version; for (const { t, a } of this.keepers) Object.assign(a, spot(`chuồng/${t.id}`, t.keeper.x, t.keeper.z)); for (const { t, a } of this.hosts) Object.assign(a, spot(`đua/${t.id}`, t.host.x, t.host.z)); this.herds.clear(); }
  course(t) { if (!this.courses.has(t)) this.courses.set(t, courseOf(t)); return this.courses.get(t); }
  /** Có đang nắm quyền điều khiển Kael không. */
  get busy() { return this.riding.on || !!this.taming; }

  // ------------------------------------------------------------ mặt đất
  ground(x, z, y, from = 0.7) { const ph = this.ch.physics, c = ph.curY, g2 = ph.groundAt(x, z, y, from); ph.curY = c; return g2; }
  /** Độ cao chỗ đứng được ở (x, z), null nếu là nước, vách, tường, cây. */
  stand(x, z, y, from = 0.7) {
    const ph = this.ch.physics, c = ph.curY, h = ph.groundAt(x, z, y, from);
    if (h === null || Math.abs(h - y) > 1.2 || this.ch.map.terrain.sample(x, z)?.wet) return null;
    ph.curY = h; const bad = ph.blocked({ x, y: z }); ph.curY = c;
    return bad ? null : h;
  }

  // ------------------------------------------------------------ mỗi khung hình
  drive(dt) { if (this.taming) this.taming.drive(dt); else this.riding.drive(dt); }
  update(dt, pos, out, busy) {
    this.near = null;
    const { riding: R, hud, h } = this;
    if (this.moved !== spots.version) this.resettle();
    this.root.visible = out; hud.el.style.display = out && !h._cinematic_lock ? '' : 'none';
    if (!out || (h._cinematic_lock && !this.race)) { if (R.on) R.dismount(); if (this.taming) { this.taming.done = -1; this.taming.end(false); } }
    if (!out) { this.herds.clear(); R.sendAway(); this.pens.clear(); this.carrots.clear(); for (const { a } of [...this.hosts, ...this.keepers]) a.draw(0, false); return; }
    if (R.on && !R.rec) R.dismount(true);
    HorseSprite.night = this.ch.zoo?.night ? 1 : 0;
    this.dust.update(dt); this.sparks.update(dt); this.pens.update(dt, pos); if (dt) R.camera(dt);
    if (this.race && dt) this.race.update(dt);
    let best = 2.4;
    const offer = (o, text, act, reach = 2.4, up = 1.9, who = null) => { const d = dist(o, pos); if (d < reach && (d < best || reach > 2.4 && !this.near)) { best = Math.min(best, d); this.near = { x: o.x, y: (o.y ?? 0) + up, z: o.z, text, act, who }; } };
    if (dt) { this.fear.update(dt); R.wait(dt, pos); }
    this.carrots.update(dt, pos, offer);
    this.herds.update(dt, pos, out, busy || !!this.taming, offer);
    this.people(dt, pos, offer);
    if (R.pet && R.pet.state !== 'sợ' && !R.on && !this.taming && !this.fear.fight(R.pet)) offer(R.pet, `Cưỡi ${R.pet.rec.name}`, () => this.ride(), 2.2, 2.4);
    this.scenery(pos); this.fans(dt, pos);
    const w = this.herds.focus;
    hud.wary(w && !busy && !this.taming && !R.on && dist(w, pos) < 15 ? w : null, w && this.project(w.x, w.y + 2.45, w.z));
    hud.ride(R.on && !this.taming ? { name: R.rec.name, k: R.st / pool(R.rec), tired: R.tired, boost: R.boost > 0 } : null);
    const { fear, race } = this, q = R.pet, wait = !R.on && q && q.state !== 'sợ' ? this.project(q.x, q.y + 2.7, q.z) : null;
    hud.fear(!race && !this.taming && fear.v > 0.03 && (R.on || wait) ? fear.v : null, wait);
    if (this.race) hud.names(this.race.foes.map((f) => ({ name: f.name, at: this.project(f.x, f.y + 2.75, f.z) })));
    if (busy || this.race || this.taming) this.near = null;
  }
  project(x, y, z) { return this.ch.realm.project(x, y, z); }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  act() { const n = this.near; if (!n) return false; n.act(); return true; }
  /** Phím khi đang chơi; trả về true nếu đã dùng. */
  key(code) {
    const { riding: R } = this;
    if (this.taming) return true;
    if (this.race) { if (code === 'Space') R.leap(); else if (code === 'KeyE') this.race.cheer(); return true; }
    if (code === 'KeyR') { if (R.on) R.dismount(); else R.whistle(); return true; }
    if (!R.on) return false;
    if (code === 'Space' || code === 'KeyK') { R.leap(); return true; }
    if (code === 'KeyF') { if (this.near) this.act(); else R.dismount(); return true; }
    if (code === 'KeyJ' || code === 'KeyQ' || code === 'KeyE' || code === 'KeyL') { R.dismount(); return code === 'KeyE'; }      // rút kiếm thì xuống ngựa đã
    return false;
  }
  ride() {
    const { pet } = this.riding;
    if (this.fear.fight(pet)) { this.h._toast(`Đang đánh quái, không cưỡi được. ${pet.rec.name} sợ lắm rồi.`); return; }
    this.riding.mount(pet.rec, { x: pet.x, y: pet.y, z: pet.z }); horseSound('snort', 0.6); this.hud.tip(RIDE_TIP);
  }

  // ------------------------------------------------------------ cảnh trường đua
  /** Thân cây chắn đường đứng sẵn khi Kael tới gần. */
  scenery(pos) {
    for (const t of TRACKS) {
      if (!t.logs) continue;
      const C = this.course(t), d = Math.min(...[0, 0.25, 0.5, 0.75].map((k) => dist(C.at(k * C.L), pos))), have = this.dress.get(t.id);
      if (!have && d < 110) this.dress.set(t.id, C.logs.map((l) => { const q = C.at(l), m = put(this, 'cây chắn đua', q, across(q)); m.scale.x *= t.half / 3.4; return m; }));
      else if (have && d > 160) { for (const m of have) m.removeFromParent(); this.dress.delete(t.id); }
    }
  }
  /** Người xem trên khán đài của trường đua đang đứng gần. */
  fans(dt, pos) {
    const t = TRACKS.find((q) => q.yard && dist(q.yard, pos) < 130), d = t ? dist(t.yard, pos) : 0;
    if (this.crowd && this.crowd.of !== t) { for (const a of this.crowd) a.free(); this.crowd = null; }
    if (!t) return;
    const { x: X, z: Z, b } = t.yard;
    if (!this.crowd) {
      const sheets = ['pg1', 'pg2', 'lady', 'merchant', 'oldman1', 'oldwoman', 'girl', 'boy2', 'shopper', 'walker', 'elder_m', 'lena', 'grandma', 'kid', 'farmer', 'hanna'], N = Z - b - t.half - 4.6; this.crowd = []; this.crowd.of = t;
      [-22, -7.4, 7.4, 22].forEach((x, i) => { for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) { if ((i * 7 + j * 5 + k * 3) % 4 === 0) continue; const a = new Actor(this.h, { sheet: sheets[(i * 5 + j * 3 + k * 7) % sheets.length], x: X + x - 4.4 + k * 4.2 + ((j * 1.7 + i) % 2), z: N + 2.05 - j * 1.15 }); a.y = 0.42 + j * 0.44; a.dir = 0; this.crowd.push(a); } });
    }
    const wild = this.race?.on && this.race.track === t;
    for (const a of this.crowd) { a.draw(dt * (wild ? 1.8 : 0.8), d < 85); if (a.node && wild) a.node.position.y = a.y + Math.abs(Math.sin(this.ch.g.time * 7 + a.x * 3)) * 0.12; }
  }

  // ------------------------------------------------------------ người
  people(dt, pos, offer) {
    const talk = (a, text, act) => { const d = dist(a, pos); if (d < 4 && dt) a.look(pos); a.draw(dt, d < 60); if (d < 60) offer(a, text, act, 2.4, 2.05 * a.big, a); return d; };
    for (const { t, a } of this.keepers) {
      const pip = t.keeper === HERDER && !g('step'), d = talk(a, pip ? 'Nói chuyện' : 'Chuồng ngựa', () => this.barn(t));
      if (pip) { this.pipAway = d; this.pip = a; }
    }
    for (const { t, a } of this.hosts) { talk(a, 'Đua ngựa', () => this.desk(t, a)); }
    if (dt && (this.bark -= dt) < 0) { this.bark = 9 + Math.random() * 7; if (this.pipAway < 14 && !g('step') && !this.busy) this.ch.realm.say(this.pip, 'Anh ơi! Anh có thích ngựa không?'); }
  }
  async herder() {
    const { h } = this, n = HERDER.name;
    await h._say([[n, 'Anh thấy bầy ngựa trên đồi cỏ kia không? Ngựa hoang đấy. Cả làng chẳng ai lại gần được.'], ['Kael', 'Em thì sao?'], [n, 'Em lại được tới ba bước! Bí quyết là lúc nó cúi xuống gặm cỏ thì đi nhẹ, nó ngẩng đầu lên nhìn thì đứng im re. Chìa cà rốt ra nó còn tự lại.'], [n, 'Nhảy lên lưng rồi thì nó quật dữ lắm, quật bên nào mình ghì sang bên kia. Em cho anh mấy củ cà rốt nè.'], [n, 'Bắt được ngựa thì lên Trường Đua Dawnlight mà đua, giải thưởng to lắm!']]);
    s('step', 1); addFeed('carrot', 4); h._toast(`Nhận 4 củ cà rốt. Nhật ký: ${TALE}`);
  }
  /** Chuồng ngựa t: đổi ngựa, mua đồ ăn, hỏi tin ngựa hiếm. */
  async barn(t) {
    const { keeper: k } = t, c = current();
    if (k === HERDER && !g('step')) { await this.herder(); return; }
    if (!g(`stay/${t.id}`, false)) {
      s(`stay/${t.id}`, true); if (!g('step')) s('step', 1);
      const known = STABLES.some((q) => q !== t && g(`stay/${q.id}`, false));
      await this.h._say([[k.name, c ? k.say : k === HERDER ? 'Đồi cỏ ngay phía trên kia kìa. Đi nhẹ thôi nhé, đừng có chạy.' : k.say], ...(known ? [] : [[k.name, `Thành nào, làng nào cũng có một khu chuồng như thế này. Gửi được ${MAX_OWN} con, muốn đổi con nào thì cứ tới chuồng gần nhất.`]])]);
    }
    this.panel = new Panel(this, { stable: t });
  }
  /** Dắt con ngựa rec ra khỏi chuồng t, từ giờ cưỡi nó. */
  swap(t, rec) {
    if (this.riding.on) this.riding.dismount(true);
    s('cur', rec.id);
    const x = t.x - 3.2, z = t.z + 1.8; this.riding.put(rec, x, this.ground(x, z, 0, 2) ?? 0, z); horseSound('neigh', 0.5, 1.05);
  }
  /** Bàn ghi danh của trường đua t. */
  async desk(t, a) {
    if (!g(`hello/${t.id}`, false)) { s(`hello/${t.id}`, true); if (!g('step')) s('step', 1); await this.h._say([[a.name, t.host.say], ...(stable().length ? [] : [[a.name, 'Mà cậu chưa có ngựa à? Bầy ngựa hoang ở khắp các đồng cỏ, tự bắt lấy một con mà thuần. Ta bán cà rốt với táo, ngựa hoang mê lắm.']])]); }
    this.panel = new Panel(this, { track: t });
  }
  open() { this.panel = new Panel(this, {}); }

  // ------------------------------------------------------------ thuần xong
  async tamed(rec, at) {
    const { h } = this, first = !stable().length, was = this.riding.pet?.rec, old = was !== rec && was;
    horseSound('neigh', 0.8, 0.95); this.riding.put(rec, at.x, at.y, at.z);
    h._play_sfx('clang', -10, 1.5);
    if (stable().length >= MAX_OWN) { this.crammed(rec, at); return; }
    const done = (name) => {
      rec.name = name; own(rec); save(); this.ch.g.ui.showRegion(`Đã thuần ${name}`);
      h._toast(`${name}: tốc độ ${rec.speed}, thể lực ${rec.stam}, tính ${TRAITS[rec.trait].name.toLowerCase()} (${TRAITS[rec.trait].note}).${old ? ` ${old.name} tự về chuồng.` : ''}`);
      if (first) { if (!g('step')) s('step', 1); this.hud.tip('F: lên ngựa · R: huýt sáo gọi ngựa<br>Xem ngựa trong menu (Esc), mục Ngựa'); }
    };
    if (rec.name) { await h._say([['Kael', `Cả vùng này gọi mày là ${rec.name}. Từ nay đi với ta.`]]); done(rec.name); return; }
    const ask = () => { const l = freshNames(3); this.ch.hud.show_menu('Đặt tên cho ngựa', `Tốc độ ${rec.speed} · Thể lực ${rec.stam} · ${TRAITS[rec.trait].name}`, [...l.map((n) => ({ text: n, cb: () => done(n) })), { text: 'Nghĩ tên khác', cb: ask }]); };
    ask();
  }

  /** Chuồng đầy: chọn một con thả về đồng cỏ, hoặc thôi con mới. */
  crammed(rec, at) {
    const no = () => { this.riding.sendAway(); if (rec.lead) s(`took/${rec.herd}`, false); this.h._toast(`${rec.name || 'Con ngựa mới'} quay về với đồng cỏ.`); };
    const sure = (q) => this.ch.hud.show_menu(`Thả ${q.name}?`, `${q.name} sẽ về đồng cỏ, không lấy lại được.`, [{ text: `Thả ${q.name}`, cb: () => { release(q.id); this.tamed(rec, at); } }, { text: 'Chọn lại', cb: ask }]);
    const ask = () => this.ch.hud.show_menu(`Chuồng đã đủ ${MAX_OWN} con`, `${rec.name || 'Ngựa mới'}: tốc độ ${rec.speed}, thể lực ${rec.stam}. Thả con nào để nhận nó?`, [...stable().map((q) => ({ text: `${q.name} · ${Math.floor(q.speed)} / ${Math.floor(q.stam)}`, cb: () => sure(q) })), { text: 'Thả con mới bắt', cb: no }]);
    ask();
  }

  // ------------------------------------------------------------ đua
  locked(t, i) { return i > wonAt(t.id); }
  async start(t, tier) {
    const rec = current(), { h } = this;
    if (!rec || SaveManager.gold() < tier.fee) return;
    SaveManager.add_gold(-tier.fee); h._play_sfx('clang', -8, 1.3); h._sync_hud();
    this.back = { x: h._player.position.x, y: h._player.position.y, z: h._player.position.z };
    await this.black(() => { if (this.riding.on) this.riding.dismount(true); this.ch.realm.events.stop(); this.race = new Race(this, t, tier, rec); this.ch.hud.el.classList.add('sail'); });
    this.hud.tip(`Shift: phi, tốn thể lực${t.logs ? '<br>Space: nhảy qua thân cây' : ''}<br>E: cổ vũ ngựa, hồi sức và bứt tốc`, 12);
  }
  results(race) { this.panel = new Panel(this, { race }); }
  /** Rời đường đua, về chỗ người ghi danh. */
  async leave(again) {
    const { race, h, back } = this;
    if (!race) return;
    await this.black(() => {
      race.free(); this.race = null; this.ch.hud.el.classList.remove('sail'); this.riding.dismount(true);
      const p = h._player; p.position.x = back.x; p.position.z = back.z; p.position.y = back.y; h._safe_floor = p.position.copy(); this.ch.map.stream(p.position, 400); h._update_view(true);
      const at = this.stand(back.x + 1.6, back.z + 0.8, back.y); this.riding.put(race.rec, back.x + (at === null ? 0 : 1.6), at ?? back.y, back.z + 0.8);
      h._cam_target = h._compute_cam_desired(); h._cam.position.x = h._cam_target.x + h._cam_offset.x; h._cam.position.y = h._cam_target.y + h._cam_offset.y; h._cam.position.z = h._cam_target.z + h._cam_offset.z;
      h._set_clock(h._minutes + 45);
    });
    if (again) this.panel = new Panel(this, { track: race.track });
  }
  async black(f) {
    const { h } = this; h._cinematic_lock = true;
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.4).finished;
    f();
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.55).finished;
    h._cinematic_lock = false;
  }
  dispose() { this.race?.free(); this.herds.clear(); this.riding.sendAway(); this.pens.clear(); this.carrots.clear(); for (const a of [...[...this.hosts, ...this.keepers].map((q) => q.a), ...(this.crowd ?? [])]) a.free(); this.hud.dispose(); this.panel?.close?.(); clearPaint(); }
}
