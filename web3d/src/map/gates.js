// Chặn đường theo cốt truyện: Kael chỉ sang được vùng (zones.js) đã mở. Đi bộ, lướt hay cưỡi ngựa đều dừng ở ranh giới; mỗi chỗ qua lại có lý do riêng:
// rào và lính ở phía bắc làng, cầu đá gãy phía tây làng, sương Blackmist, lính canh cầu, đá lở. Tất cả là vật trên bản đồ mang khoá `n` (gateKit.js), sửa được bằng F2; làm xong nhiệm vụ mở đường (roads.js) thì chúng biến đi.
// Chỉ chặn chiều đi tới vùng sau, nên bản lưu cũ đang đứng trong vùng chưa mở vẫn đi lại và trở về được.
import * as THREE from 'three';
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { model } from '../ch2/rooms.js';
import { Actor, dist } from './actor.js';
import { buildProp } from './props.js';
import { spot, spots } from './spots.js';
import { ROADS, mask, openZone, ready, setMask, setStep, step, zoneOpen } from './roads.js';
import { TOWN } from './town.js';
import { MOBS } from './worldMap.js';
import { ZONES, freed, zoneAt } from './zones.js';

const FAR = 150, FREE = 'tdbm_mo_het_vung';
/** Ô "Mở mọi vùng" của F2: chỉ để thử, nhớ theo trình duyệt chứ không vào bản lưu. */
export const roam = { get on() { try { return localStorage.getItem(FREE) === '1'; } catch { return false; } }, set on(v) { try { if (v) localStorage.setItem(FREE, '1'); else localStorage.removeItem(FREE); } catch { /* trình duyệt chặn lưu trữ */ } } };

const locked = (n) => !zoneOpen(n) && !roam.on && !freed.has(n);

const DEG = Math.PI / 180;
export const GATE_SHEETS = ['guard1', 'guard2', 'smith', 'elder_f', 'elder_m', 'thrain', 'iron_guard'];
/** Kael chạm ranh giới giữa hai vùng, ở chỗ không có ai để nói. */
const WHY = {
  12: ['Cổng bắc còn đóng. Làng đang có chuyện, chưa đi đâu được.'], 13: ['Nhịp giữa cầu đã sập, bước nữa là rơi xuống sông.'],
  24: 'sương', 34: 'sương', 35: ['Lính Aurelia chặn hết các cây cầu qua Sông Gương.'], 36: ['Đá lở lấp kín đường sang miền tây. Phải chờ người dọn.'], 56: ['Đá lở lấp kín đường sang miền tây. Phải chờ người dọn.'], 67: ['Bên kia Sông Đen là đất quỷ. Chưa phải lúc.'],
};
const LOST = ['Sương đặc quánh. Kael đi một hồi lâu, rồi lại thấy mình ở đúng chỗ cũ.', 'Có tiếng lá xì xào như ai đang nói. Sương lại đưa Kael quay ra.', 'Rừng Blackmist không cho người lạ vào.'];

/** Lời của người đứng canh, theo khoá `w` của vật `người:…`: tên, no: khi còn chặn, yes: khi đã mở (không có thì người ấy rời đi). */
const POSTS = {
  'bắc 1': { name: 'Lính gác cổng bắc', no: ['Trưởng làng Maren ra lệnh đóng cổng bắc. Trong làng còn người mất tích, chưa ai được đi.', 'Đêm xuống lũ quái kéo ra đầy đồng. Lo cho xong chuyện trong làng đã.'], yes: ['Cổng mở rồi. Đi đường cẩn thận.'] },
  'bắc 2': { name: 'Lính gác trẻ', no: ['Tôi cũng muốn ra ngoài kia lắm. Nhưng lệnh là lệnh.'], yes: ['Chốt lính của trấn ở ngay phía trước đấy.'] },
  aurelia: { name: 'Lính gác Aurelia', no: ['Không có giấy của kinh đô thì không được qua cầu.', 'Vua Aldric lệnh phong toả Sông Gương. Quay lại trấn đi.'] },
  aethelport: { name: 'Lính Aethelport', no: ['Bên kia là đất quỷ. Chúng tôi đứng đây để không thứ gì sang được, cả hai chiều.', 'Không ai qua Sông Đen mà quay về cả.'] },
};
/** Người canh đặt thêm bằng F2. */
const POST = { name: 'Lính gác', no: ['Đường này chưa đi được. Quay lại sau nhé.'], yes: ['Đi đường cẩn thận.'] };

const BROKEN = `${TOWN}cầu gãy`, box = (x, z, ry, w, d, h = 3, y = 0) => ({ inv: new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h / 2, z).invert(), half: { x: w / 2, y: h / 2 + 1, z: d / 2 } });
const kits = new Map(), prop = (id) => { if (!kits.has(id)) kits.set(id, buildProp(TOWN + id)); return kits.get(id).make(); };

export class Gates {
  constructor(ch) {
    this.ch = ch; this.h = ch.host; this.near = null; this.walls = []; this.foes = []; this.hit = null; this.quiet = 0; this.turn = 0; this.seen = null; this.live = false;
    this.root = new THREE.Group(); this.root.name = 'chỗ chặn đường'; ch.world.zoneGroup('').add(this.root);
    this.people = []; this.hidden = []; this.zoneAt = zoneAt; ch.host.gates = this;
    this.pin = model((k) => { k.lathe('gilt', 0, 0, 0, [[0, 0], [0.2, 0.32], [0, 0.72]], { n: 4 }); })(); this.pin.scale.setScalar(0.8); this.pin.visible = false; ch.scene.add(this.pin);
    ch.host._player.border = (x, z) => this.stops(x, z);
  }
  /** Vật chắn cho physics; người đang ở phía trong chỗ chặn (bản lưu cũ) thì đi xuyên qua để về được. */
  get boxes() { const p = this.h._player.position, here = zoneAt(p.x, p.z); return this.walls.filter((w) => !(w.n <= here)); }
  /** Bước tới (x, z) có phải là sang một vùng còn khoá không. */
  stops(x, z) {
    if (!this.h.OUTDOOR_ZONES.includes(this.h._cur_zone)) return false;
    const p = this.h._player.position, to = zoneAt(x, z), from = zoneAt(p.x, p.z);
    if (to <= from || !locked(to)) return false;
    this.hit = { from, to, x, z }; return true;
  }
  /** Chỗ (x, z) có nằm trong vùng còn khoá không (biển dịch chuyển hỏi). */
  shut(x, z) { return locked(zoneAt(x, z)); }

  // ------------------------------------------------------------ dựng
  sign() { return [2, 3, 4, 5, 6, 7].map((n) => `${+locked(n)}${step(n)}.${mask(n)}${+(n > 2 && ready(n))}`).join() + `|${this.ch.map.rev}|${spots.version}`; }
  ground(x, z) { return this.ch.physics.groundAt(x, z, 3, 3) ?? 0; }
  put(id, x, z) {
    const m = prop(id); m.position.set(x, this.ground(x, z), z);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.root.add(m); this.bits.push(m);
  }
  /** Ẩn hiện các vật chặn đường (khoá `n`). Lúc chơi: có mặt khi vùng còn khoá, người canh thì thay bằng người thật. Trong F2: hiện hết, hoặc giấu hết khi tắt ô "Hiện vật chặn đường". */
  veil() {
    const ed = this.ch.editor.on, on = (o) => !o.n || (ed ? !this.ch.editor.noGates : locked(o.n));
    for (const o of this.hidden) o.obj.visible = true;
    this.hidden = [];
    for (const o of this.ch.map.objects) if (o.n || o.pre.person) o.obj.visible = on(o) && (ed || !o.pre.person);
    // cầu gãy đang có mặt thì giấu cây cầu lành ở chỗ nó
    for (const b of this.ch.map.objects) if (b.p === BROKEN && b.obj.visible) for (const o of this.ch.map.objects) if (o !== b && o.pre.bridge && o.p !== BROKEN && dist(o, b) < 3) { o.obj.visible = false; this.hidden.push(o); }
  }
  /** Dựng người canh, người giao việc, đồ của nhiệm vụ đang làm và khối va chạm của các vật chặn. */
  build(sign) {
    const own = this.ch.physics.boxes.splice(0);      // đo mặt đất thì không tính các vật chắn
    this.built = sign; this.root.clear(); this.walls = []; this.bits = []; this.spots = [];
    this.veil();
    for (const a of this.people) a.free();
    this.people = [];
    const man = (name, sheet, x, z, say, face = [0, 1], scale) => { const a = new Actor(this.h, { name, sheet, x, z, ...(scale ? { scale } : {}) }); a.look({ x: x + face[0], z: z + face[1] }); a.say = say; a.n = 0; this.people.push(a); return a; };
    for (const o of this.ch.map.objects) {
      if (o.pre.person) {
        const p = POSTS[o.w] ?? POST, shut = o.n && locked(o.n), say = shut ? p.no : p.yes, a = say && man(p.name, o.pre.person, o.x, o.z, say, [Math.sin(o.r * DEG), Math.cos(o.r * DEG)], o.s);
        if (a) a.gate = shut ? o.n : 0;
      } else if (o.n && locked(o.n) && (o.pre.cols.length || o.p === BROKEN)) {      // cầu gãy: mặt cầu lành bên dưới vẫn đỡ chân, nên phải chắn cả cây cầu
        const b = o.pre.box, w = (b.max.x - b.min.x) * o.s, d = (b.max.z - b.min.z) * o.s, m = new THREE.Vector3((b.min.x + b.max.x) / 2, 0, (b.min.z + b.max.z) / 2).applyMatrix4(o.obj.matrixWorld);
        this.walls.push(Object.assign(box(m.x, m.z, o.r * DEG, w, d, 6, o.y), { n: o.n }));
      }
    }
    // nhiệm vụ mở đường: người giao việc và các vật của bước đang làm (vật đã làm xong ở lại nếu có hình khi xong)
    for (const r of ROADS) {
      const g = r.giver, w = spot(`đường/${r.n}`, g.x, g.z), { x, z } = this.land(w.x, w.z), a = man(g.name, g.sheet, x, z, [], r.n === 3 ? [-1, 0] : [0, 1]), k = step(r.n); a.road = r;
      if (zoneOpen(r.n)) { r.steps.forEach((s, j) => s.pick?.forEach((q, i) => { if (q.after) { const p = this.at(r, j, i, q); this.put(q.after, p.x, p.z); } })); continue; }
      (r.steps[k - 1]?.pick ?? []).forEach((q, i) => { const p = this.at(r, k - 1, i, q), did = mask(r.n) & (1 << i), id = did ? q.after : q.piece; if (id) this.put(id, p.x, p.z); if (q.camp) for (const [t, dx, dz] of [['lửa trại', 0, 3], ['lều lính', -4.5, -2], ['chồng hòm', 3.5, -1.5]]) this.put(t, p.x + dx, p.z + dz); if (!did) this.spots.push({ ...q, ...p, y: this.ground(p.x, p.z), i, r }); });
    }
    this.ch.physics.boxes.push(...own);
    this.root.updateMatrixWorld(true);
  }

  /** Chỗ của vật thứ i ở bước j trong nhiệm vụ r. */
  at(r, j, i, q) { const p = spot(`đường/${r.n}/${j}/${i}`, q.x, q.z); return this.land(p.x, p.z); }
  /** Những chỗ F2 dời được (spots.js). */
  places() {
    return ROADS.flatMap((r) => [{ id: `đường/${r.n}`, name: r.giver.name, sheet: r.giver.sheet, x: r.giver.x, z: r.giver.z, note: `giao nhiệm vụ ${r.name}` },
      ...r.steps.flatMap((s, j) => (s.pick ?? []).map((q, i) => ({ id: `đường/${r.n}/${j}/${i}`, name: q.text, piece: q.piece, x: q.x, z: q.z, note: `nhiệm vụ ${r.name}${q.foes ? ', có quái canh' : ''}` })))]);
  }
  /** Chỗ đứng được gần (x, z) nhất, không ở dưới nước. */
  land(x, z) { return this.ch.ch2.land(x, z); }

  // ------------------------------------------------------------ nhiệm vụ mở đường
  /** Nói chuyện với người giao việc. */
  async talk(a) {
    const { road: r } = a, { h } = this, k = step(r.n), s = r.steps[k - 1], line = (t) => h._say([[r.giver.name, t]]);
    if (zoneOpen(r.n)) return line(r.after);
    if (!ready(r.n)) return line(r.wait[a.n++ % r.wait.length]);
    if (!k) { await h._say(r.ask); setStep(r.n, 1); h._toast(`Nhận nhiệm vụ: ${r.name}`); h._sync_hud(); return undefined; }
    if (!s.talk) return line(r.busy);
    await h._say(s.say);
    if (s.give) S.give_item(s.give);
    return this.next(r);
  }
  /** Chạm vào một vật của nhiệm vụ. */
  async pick(q) {
    if (this.foes.some((f) => f.q === q.piece + q.x && !f.node.dead)) { this.h._toast('Còn quái quanh đây, hạ hết đã.'); return; }
    const { r } = q, m = mask(r.n) | (1 << q.i);
    this.h._play_sfx('clang', -12, 1.3); this.h._toast(q.note);
    if (m === 2 ** r.steps[step(r.n) - 1].pick.length - 1) await this.next(r); else setMask(r.n, m);
    this.h._sync_hud();
  }
  /** Sang bước sau; hết bước thì mở vùng. */
  async next(r) {
    const { h } = this;
    if (step(r.n) < r.steps.length) { setStep(r.n, step(r.n) + 1); h._sync_hud(); return; }
    const fade = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished;
    this.live = h._cinematic_lock = true;
    try {
      if (r.end === 'nổ') { await fade(0, 0.9); h._play_sfx('clang', 0, 0.3); h._flash(new Color(1, 0.9, 0.7, 1), 1.1); openZone(r.n); }
      else if (r.end === 'đen') { await fade(1, 0.6); openZone(r.n); await fade(1, 0.5); await fade(0, 0.8); }
      else openZone(r.n);
    } finally { this.live = h._cinematic_lock = false; }
    S.add_gold(r.pay); h._toast(`Xong nhiệm vụ: ${r.name}, +${r.pay} vàng`); h._sync_hud();
  }
  /** Quái canh vật nhiệm vụ: Kael tới gần thì ra, đi xa thì cất. */
  guard(pos) {
    const h = this.h, zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], list = h._side._enemies;
    for (const q of this.spots) {
      const id = q.piece + q.x; if (!q.foes || dist(q, pos) > 24 || this.foes.some((f) => f.q === id)) continue;
      for (const [kind, dx, dz] of q.foes) {
        const k = MOBS[kind], { x, z } = this.land(q.x + dx, q.z + dz);
        const node = h._side._spawn_enemy(zone, 'mở đường', new Dict({ display_name: k.name, sheet_path: `res://assets/anim8/${k.sheet}.png`, tint: new Color(...(k.tint ?? [1, 1, 1])), max_hp: k.hp, dmg: k.dmg, speed: k.speed, aggro: 11, gold_drop: k.gold, px: k.px ?? 0.035, bar_color: new Color(...k.bar), leash: 26, bounds: new Rect2(x - o.x - 26, z - o.z - 26, 52, 52) }), new Vector3(x - o.x, this.ground(x, z), z - o.z));
        this.foes.push({ q: id, x: q.x, z: q.z, node, row: list[list.length - 1] });
      }
    }
    for (const f of this.foes) if (!f.node.dead) { const p = f.node.global_position, y = this.ch.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y; f.row.zone = zone; }
    for (const f of [...this.foes]) if (dist(f, pos) > 60) this.drop(f);
  }
  drop(f) { const l = this.h._side._enemies, i = l.indexOf(f.row); if (i >= 0) l.splice(i, 1); f.node.queue_free(); this.foes.splice(this.foes.indexOf(f), 1); }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) {
    this.near = null; this.root.visible = out;
    if (this.live) busy = true;
    const sg = this.sign(); if (sg !== this.built) this.build(sg);
    for (const m of this.bits) m.visible = dist(m.position, pos) < FAR;
    let best = 2.4, goal = null, gd = 62;
    const mark = (x, y, z, d) => { if (d < gd) { gd = d; goal = [x, y, z]; } };
    for (const a of this.people) {
      const d = dist(a, pos), on = out && d < 62;
      if (on && d < 3) a.look(pos);
      a.draw(dt, on);
      a.on = on;
      const want = a.road ? this.wants(a.road) : this.papers(a);
      if (on && want && !a.road) mark(a.x, a.y + 2.6, a.z, d);
      if (on && d < best) { best = d; this.near = { x: a.x, y: a.y + 2.05, z: a.z, text: 'Nói chuyện', act: () => (want && a.gate ? this.show(a) : a.road ? this.talk(a) : this.h._say([[a.name, a.say[a.n++ % a.say.length]]])) }; }
    }
    if (out) for (const q of this.spots) { const d = dist(q, pos); mark(q.x, q.y + 1.7, q.z, d); if (d < best) { best = d; this.near = { x: q.x, y: q.y + 1.3, z: q.z, text: q.text, act: () => this.pick(q) }; } }
    this.pin.visible = !!goal && !busy;
    if (goal) { const t = this.ch.g.time; this.pin.position.set(goal[0], goal[1] + Math.sin(t * 3) * 0.1, goal[2]); this.pin.rotation.y = t * 2; }
    if (dt && out) { this.guard(pos); for (const r of ROADS) { const k = step(r.n), s = r.steps[k - 1]; if (s?.has && !zoneOpen(r.n) && S.has_item(s.has)) this.next(r); } }
    if (busy) this.near = null;
    this.quiet -= dt;
    const { hit } = this; this.hit = null;
    if (hit && dt && !busy && out && this.quiet <= 0) this.refuse(hit, pos);
    if (dt && !busy && out) this.news();
  }
  /** Người giao nhiệm vụ r có việc phải nói với Kael không. */
  wants(r) { const s = step(r.n); return !zoneOpen(r.n) && ready(r.n) && (!s || !!r.steps[s - 1].talk); }
  /** Người đang có dấu nhiệm vụ (questMarks.js). */
  givers() { return this.people.filter((a) => a.road && this.wants(a.road)).map((a) => ({ x: a.x, z: a.z, mark: step(a.road.n) ? 'chính!' : 'chính?', who: a })); }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.ch.realm.project(n.x, n.y, n.z), n.text); }
  act() { this.near?.act(); }
  /** Lính ở chốt a đang chờ xem giấy của Kael. */
  papers(a) { const r = a.gate && ROADS.find((q) => q.n === a.gate); return !!r && !zoneOpen(r.n) && !!r.steps[step(r.n) - 1]?.guard; }
  async show(a) { const r = ROADS.find((q) => q.n === a.gate); await this.h._say([[a.name, r.steps[step(r.n) - 1].say]]); await this.next(r); }

  /** Báo khi cốt truyện vừa mở một vùng. */
  news() {
    const list = [2, 3, 4, 5, 6, 7].filter(zoneOpen), k = list.join();
    if (this.seen === null) { this.seen = k; return; }
    if (this.seen === k) return;
    const old = this.seen.split(','); this.seen = k;
    for (const n of list) if (!old.includes(String(n))) this.h._toast(`Đường mới đã mở: ${ZONES[n]}.`);
  }
  refuse({ from, to }, pos) {
    const why = WHY[Math.min(from, to) * 10 + Math.max(from, to)] ?? ['Chưa phải lúc đi về phía đó.'];
    if (why === 'sương') { this.lose(pos); return; }
    this.quiet = 6; this.h._toast(why[0]);
  }
  /** Lạc trong sương: màn hình mờ trắng rồi Kael thấy mình đang đi ngược trở ra. */
  async lose(pos) {
    const { h, ch } = this, p = h._player, from = zoneAt(pos.x, pos.z), ride = ch.horses.riding;
    this.quiet = 2; h._cinematic_lock = true; ch.g.keys.clear();
    const c = h._fade_rect.color, was = [c.r, c.g, c.b]; [c.r, c.g, c.b] = [0.86, 0.91, 0.92];
    try {
      h._play_sfx('glitch', -18, 0.6);
      await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.7).finished;
      const to = this.out(pos, from);
      p.position.x = to.x; p.position.z = to.z; p.position.y = this.ground(to.x, to.z) + 0.05; p.velocity.x = p.velocity.y = p.velocity.z = 0;
      const f = new Vector2(to.dx, to.dz); h._p_facing_vec = f; h._p_dir_idx = h._vec_to_dir8(f);
      if (ride?.on) { ride.v = 0; ride.a = Math.atan2(to.dz, to.dx); }
      h._cam_target = h._compute_cam_desired();
      await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.9).finished;
    } finally { h._cinematic_lock = false; [c.r, c.g, c.b] = was; }
    h._toast(LOST[this.turn++ % LOST.length]);
  }
  /** Chỗ đứng được, cách mép sương chừng 13 m, còn trong vùng from; dx, dz: hướng đi ra. */
  out(pos, from) {
    const ph = this.ch.physics, keep = ph.curY;
    let best = null, m = -1;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12, dx = Math.cos(a), dz = Math.sin(a), x = pos.x + dx * 13, z = pos.z + dz * 13;
      if (zoneAt(x, z) !== from) continue;
      let room = 14; for (let k = 0; k < 8; k++) { const c = (k * Math.PI) / 4; let d = 2; while (d < room && zoneAt(x + Math.cos(c) * d, z + Math.sin(c) * d) === from) d += 2; room = Math.min(room, d); }      // càng xa ranh giới càng tốt
      const y = ph.groundAt(x, z, 3, 3);
      if (y === null || y < -0.5) continue;
      ph.curY = y; if (ph.blocked({ x, y: z })) continue;
      if (room > m) { m = room; best = { x, z, dx, dz }; }
    }
    ph.curY = keep;
    return best ?? { x: pos.x, z: pos.z, dx: 0, dz: 1 };
  }
  dispose() { for (const f of [...this.foes]) this.drop(f); for (const a of this.people) a.free(); this.pin.removeFromParent(); this.root.removeFromParent(); }
}
