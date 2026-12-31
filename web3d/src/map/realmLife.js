// Cuộc sống ngoài đồng: biển gỗ dịch chuyển, người đi đường, trùm hang ổ và sự kiện dọc đường. chapter1.js gọi update, prompt, act.
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';
import { Bubbles } from '../city/cityHud.js';
import { SaveManager } from '../ch1/saveManager.js';
import { GS } from '../ch1/gameState.js';
import { WildBosses, beaten } from '../ch1/wildBoss.js';
import { Actor, dist } from './actor.js';
import { RoadEvents } from './roadEvents.js';
import { PATHS, BOSSES, FOLK, SHORE_FOLK, WAYS } from './realm.js';
import { XOM_FOLK } from './hamlets.js';
import { FARMERS } from './farmVillage.js';
import { TravelMap } from './travelMap.js';
import { off } from './turn.js';
import { shiftOf, spots } from './spots.js';

const SHOW = 56, SIGN = 'xây:biển gỗ';
const lines = PATHS.map((p) => p.l);
/** Chỗ trên đường gần (x, z) nhất: {x, z, tx, tz (hướng đường), d (cách bao xa)}. */
export function onRoad(x, z) {
  let best = null, m = 1e9;
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]];
    if (Math.abs(a[0] - x) > m + 8 || Math.abs(a[1] - z) > m + 8) continue;
    const d = off(x, z, a, b);
    if (d < m) { m = d; const ex = b[0] - a[0], ez = b[1] - a[1], L = ex * ex + ez * ez || 1, t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / L)), q = Math.sqrt(L); best = { x: a[0] + ex * t, z: a[1] + ez * t, tx: ex / q, tz: ez / q, d }; }
  }
  return best;
}

export class RealmLife {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.chat = 5;
    this.hud = new Bubbles(ch.g.ui); this.hud.el.classList.add('realm'); this.v = new THREE.Vector3();
    this.bosses = new WildBosses(this.h);
    this.folk = FOLK.map((f) => {
      const c = onRoad(...f.at), s = -c.tx > 0 ? 1 : -1, x = c.x - c.tz * f.off * s, z = c.z + c.tx * f.off * s;
      const a = new Actor(this.h, { ...f, x, z, speed: 1.1 });
      return Object.assign(a, { f, home: { x, z }, ends: f.walk ? [[x, z], [x + c.tx * f.walk, z + c.tz * f.walk]] : null, wait: 2, turn: 0 });
    });
    for (const f of [...FARMERS, ...XOM_FOLK, ...SHORE_FOLK]) this.folk.push(Object.assign(new Actor(this.h, { speed: 1.1, ...f }), { f, home: { x: f.x, z: f.z }, ends: f.to ? [[f.x, f.z], f.to] : null, wait: 2, turn: 0 }));
    for (const a of this.folk) { a.id = `dân/${a.name}`; a.base = { x: a.x, z: a.z, ends: a.ends }; }
    this.events = new RoadEvents(this);
  }

  // ------------------------------------------------------------ dời bằng F2 (spots.js)
  places() {
    return [...this.folk.filter((a) => a.base).map((a) => ({ id: a.id, name: a.name, sheet: a.sheet, tint: a.tint, big: a.big, x: a.base.x, z: a.base.z, note: a.f.boss ? 'người đi đường, nhờ hạ trùm' : a.ends ? 'đi qua lại quanh đây' : 'đứng ở đây' })), ...this.bosses.places()];
  }
  resettle() {
    this.moved = spots.version;
    for (const a of this.folk) if (a.base) { const [dx, dz] = shiftOf(a.id), { x, z, ends } = a.base; a.x = x + dx; a.z = z + dz; a.home = { x: a.x, z: a.z }; a.ends = ends && ends.map(([u, v]) => [u + dx, v + dz]); a.goal = null; a.y = 0; }
    this.bosses.resettle();
  }

  // ------------------------------------------------------------ biển gỗ
  /** Mọi biển gỗ đang đứng trên bản đồ: biển có sẵn (khoá w) và biển người chơi tự đặt trong F2 (tên lấy theo vùng). */
  signs() {
    const { objects } = this.ch.map;
    if (this.count !== objects.length || !this.list) {
      this.count = objects.length;
      this.list = objects.filter((o) => o.p === SIGN).map((o) => { const w = WAYS.find((q) => q[0] === o.w); return { o, id: w ? w[0] : `${Math.round(o.x / 4)}_${Math.round(o.z / 4)}`, name: w?.[1] }; });
    }
    return this.list;
  }
  /** Biển người chơi tự đặt lấy tên vùng; hai biển trùng tên thì đánh số cho dễ chọn. */
  nameOf(s) {
    if (s.name) return s.name;
    const l = this.signs().filter((q) => !q.name);
    for (const q of l) q.at = this.h.region_at(q.o) || 'Ven đường';
    for (const q of l) { const same = l.filter((w) => w.at === q.at); q.name = same.length > 1 || WAYS.some((w) => w[1] === q.at || w[1].endsWith(' ' + q.at)) ? `${q.at}, biển ${same.indexOf(q) + 1}` : q.at; }
    return s.name;
  }
  open(s) { return !!SaveManager.flag(`way_${s.id}`); }
  /** Vùng còn bị chặn thì biển ở đó coi như chưa tới: bản lưu cũ lỡ mở rồi thì khoá lại, vùng mở ra phải đi tới mới dùng được. Chạy lúc vào game và mỗi khi vùng đóng mở (gates.js); "Mở mọi vùng" của F2 đang bật thì không vùng nào đóng nên không mất gì. */
  relock() {
    for (const s of this.signs()) if (this.open(s) && this.shut(s)) SaveManager.set_flag(`way_${s.id}`, false);
  }
  shut(s) { return this.ch.gates.shut(s.o.x, s.o.z); }
  unlock(s) {
    if (this.open(s) || this.shut(s)) return false;
    SaveManager.set_flag(`way_${s.id}`, true);
    this.h._play_sfx('clang', -12, 1.5);
    this.h._toast(`Đã mở khoá điểm dịch chuyển: ${this.nameOf(s)}`);
    return true;
  }
  /** Mở bản đồ để chọn nơi tới: chỉ những biển đã mở khoá và không nằm trong vùng còn bị chặn. */
  travel(here) {
    const list = this.signs().filter((s) => s !== here && this.open(s) && !this.shut(s)).sort((a, b) => dist(a.o, here.o) - dist(b.o, here.o));
    this.map = new TravelMap(this.ch.hud.ui, { name: this.nameOf(here), x: here.o.x, z: here.o.z }, list.map((s) => ({ name: this.nameOf(s), far: this.far(here.o, s.o), x: s.o.x, z: s.o.z, go: () => this.jump(s) })));
  }
  far(a, b) { const d = dist(a, b); return d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`; }
  async jump(s) {
    const { h } = this;
    if (h._side.boss?.active) { h._toast('Đang đánh trùm, không dịch chuyển được.'); return; }
    h._cinematic_lock = true;
    h._play_sfx('glitch', -10, 1.3);
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.35).finished;
    this.events.stop();
    const p = h._player, c = onRoad(s.o.x, s.o.z), to = c && c.d < 9 ? c : { x: s.o.x, z: s.o.z + 1.6 };
    h._cur_zone = 'village';
    p.position.x = to.x; p.position.z = to.z; p.position.y = 0.3;
    p.position.y = (this.ch.map.physics.groundAt(to.x, to.z, 3, 4) ?? 0) + 0.05;
    p.velocity.x = p.velocity.y = p.velocity.z = 0;
    h._safe_zone = 'village'; h._safe_floor = p.position.copy();
    this.ch.map.stream(p.position, 400);
    h._update_view(true);
    h._cam_target = h._compute_cam_desired();
    h._cam.position.x = h._cam_target.x + h._cam_offset.x; h._cam.position.y = h._cam_target.y + h._cam_offset.y; h._cam.position.z = h._cam_target.z + h._cam_offset.z;
    h._apply_zone_atmosphere(); h._refresh_story_entities(); h._sync_hud();
    this.unlock(s);
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.45).finished;
    h._cinematic_lock = false;
    this.ch.g.ui.showRegion(this.nameOf(s));
  }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null;
    if (this.moved !== spots.version) this.resettle();
    if (this.gated !== this.ch.gates.built && !this.ch.editor.on) { this.gated = this.ch.gates.built; this.relock(); }
    this.bosses.update(dt, pos, out);
    this.spared();
    const el = this.hud.el.style;
    if (!out) { el.display = 'none'; for (const a of this.folk) a.draw(0, false); this.events.update(0, pos, false, true); return; }
    let best = 2.1;
    const offer = (o, text, act, who) => { const d = dist(o, pos); if (d < best) { best = d; this.near = { x: o.x, y: (o.y ?? 0) + (who ? 2.05 * who.big : 2.75), z: o.z, text, act, who }; } };
    for (const s of this.signs()) {
      const d = dist(s.o, pos);
      if (d > 9) continue;
      if (dt && d < 7) this.unlock(s);
      offer(s.o, 'Dịch chuyển', () => this.travel(s));
    }
    for (const a of this.folk) {
      const d = dist(a, pos), close = d < SHOW;
      if (close && dt) this.live(a, dt, d);
      a.draw(dt, close);
      if (close) offer(a, 'Nói chuyện', () => this.talk(a), a);
    }
    this.events.update(dt, pos, true, busy, offer);
    el.display = busy ? 'none' : '';
    if (busy) this.near = null;
    else if (dt && (this.chat -= dt) < 0) { this.chat = 5 + Math.random() * 5; const l = this.folk.filter((a) => dist(a, pos) < 11 && a !== this.near?.who); if (l.length) { const a = l[Math.floor(Math.random() * l.length)]; this.say(a, a.f.say[0].split(/(?<=[.!?])\s/)[0]); } }
    this.hud.bubbles(dt, (x, y, z) => this.project(x, y, z));
  }
  /** Trùm đã chịu thua thì ở lại hang của mình như người thường, nói chuyện được. */
  spared() {
    for (const e of this.bosses.list) {
      const { c } = e;
      if (!c.spare || !beaten(c.id) || e.state !== 'xa' || this.folk.some((a) => a.f.id === c.id)) continue;
      const at = e.left ?? { x: e.x, z: e.z }, f = { id: c.id, name: c.who, sheet: c.sheet, tint: c.tint, scale: c.px / 0.035, say: c.spare.say, ...at };
      this.folk.push(Object.assign(new Actor(this.h, f), { f, home: at, ends: null }));
    }
  }
  say(a, text, secs) { a.hidden ??= false; this.hud.say(a, text, secs); }
  live(a, dt, d) {
    if (d < 2.6) { a.look(this.h._player.position); a.moving = false; return; }
    if (!a.ends || !a.step(dt)) return;
    if ((a.wait -= dt) < 0) { a.wait = 3 + Math.random() * 5; a.turn ^= 1; a.go(...a.ends[a.turn]); }
  }
  project(x, y, z) {
    const q = this.v.set(x, y, z).project(this.ch.camera), { ui } = this.ch.g, k = ui.scale;
    return { x: ((q.x * mirror.k * 0.5 + 0.5) * innerWidth - (innerWidth - 480 * k) / 2) / k, y: ((0.5 - q.y * 0.5) * innerHeight - (innerHeight - 270 * k) / 2) / k };
  }
  prompt() { const n = this.near; if (n && !this.hud.says.some((s) => s.p === n.who)) this.ch.g.ui.setHeadPrompt(this.project(n.x, n.y, n.z), n.text); }
  act() { const n = this.near; if (!n) return false; n.act(); return true; }

  // ------------------------------------------------------------ người đi đường
  async talk(a) {
    const { f } = a, { h } = this, { hud } = this.ch, say = (l) => h._say(l.map((t) => [f.name, t]));
    a.look(h._player.position);
    const id = f.boss, foe = id && BOSSES.find((b) => b.id === id), paid = id && SaveManager.flag(`bounty_${id}`);
    if (id && beaten(id) && !paid) {
      SaveManager.set_flag(`bounty_${id}`, true);
      await say([foe.spare ? `${foe.who} chịu thua thật rồi sao? Hắn còn sống mà không phá ai nữa thì càng tốt.` : `${foe.who ?? 'Thứ đó'} chết thật rồi sao? Tôi nghe tiếng im hẳn từ phía đó.`, 'Cầm lấy, tôi đã hứa thì tôi trả. Đi đường bình an.']);
      SaveManager.add_gold(f.pay);
      h._toast(`Xong việc nhờ của ${f.name}: +${f.pay} vàng`);
      h._sync_hud();
      return;
    }
    if (paid) { await say(['Từ hôm đó đường này đi lại được rồi. Tôi vẫn nhớ ơn anh.']); return; }
    a.said = ((a.said ?? -1) + 1) % f.say.length;
    const l = [f.say[a.said]];
    if (id) l.push(`Nếu anh hạ được, tôi xin gửi ${f.pay} vàng.`);
    await say(l);
    if (f.rest) this.rest(f);
    if (f.sell) {
      const buy = () => { if (SaveManager.gold() < f.sell) { h._toast('Không đủ vàng.'); return; } SaveManager.add_gold(-f.sell); GS.items.potion = Number(GS.items.potion) + 1; h._toast('Nhận: Bình thuốc hồi máu (phím 1)'); h._sync_hud(); };
      hud.show_menu(f.name, `Bạn có ${SaveManager.gold()} vàng`, [{ text: `Bình thuốc hồi máu · ${f.sell} vàng`, enabled: SaveManager.gold() >= f.sell, cb: buy }, { text: 'Thôi', cb: () => {} }], true);
    }
  }
  rest() {
    const { h } = this;
    this.ch.hud.show_menu('Nghỉ chân', 'Ngồi nghỉ một giờ cho lại sức?', [{ text: 'Nghỉ một giờ (hồi đầy máu)', cb: () => { h._flash({ r: 0, g: 0, b: 0, a: 1 }, 1.2); h._set_clock(h._minutes + 60); h._p_hp = h._p_max_hp; h._p_st = h._p_max_st; h._toast('Đã hồi đầy máu và thể lực.'); h._sync_hud(); } }, { text: 'Thôi, đi tiếp', cb: () => {} }], true);
  }
  dispose() { this.events.stop(); this.bosses.dispose(); this.hud.dispose(); for (const a of this.folk) a.free(); }
}
