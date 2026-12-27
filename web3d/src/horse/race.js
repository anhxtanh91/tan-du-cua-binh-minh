// Một cuộc đua: đường đua khép kín chia nhỏ từng đoạn, năm đối thủ dùng đúng luật thể lực của người chơi, vượt thân cây, núp gió, cổ vũ, về đích và trao thưởng.
import { Input, KEY_SHIFT, Vector3 } from '../ch1/gd.js';
import { KaelDiagonal } from '../ch1/kaelDiagonal.js';
import { SaveManager } from '../ch1/saveManager.js';
import { horseSound } from '../engine/audio.js';
import { TOWN } from '../map/town.js';
import { buildProp } from '../map/props.js';
import { CANTER, DRAIN, REST, RIVALS, TIERS, TRAITS, cheers, pool, pull, strain, topSpeed } from './data.js';
import { relief } from '../map/relief.js';
import { STEP } from './course.js';
import { HorseSprite, gait } from './sprite.js';
import { addBond, champion, g, s, save, train, wonAt } from './store.js';

const rnd = (a, b) => a + Math.random() * (b - a);
/** Một món đồ dựng riêng cho đường đua, đứng tại q, đường chạy theo (tx, tz). */
export function put(H, name, q, turn = 0, flip = false) { const m = buildProp(TOWN + name).make(); m.position.set(q.x, H.ground(q.x, q.z, 1) ?? 0, q.z); m.rotation.y = turn; if (flip) m.scale.x = -1; H.root.add(m); return m; }
/** Góc xoay cho đồ nằm ngang đường. */
export const across = (q) => Math.atan2(q.tx, q.tz);

class Rival {
  constructor(race, who, lane, dist) {
    this.race = race; this.who = who; this.lane = this.goal = lane; this.d = dist; this.v = 0; this.air = 0; this.name = who.name;
    this.h = { speed: rnd(...race.tier.foe), stam: rnd(...race.tier.foe), bond: 30 }; this.st = pool(this.h) * 0.9; this.fast = false; this.slow = 0; this.react = rnd(0, 0.45); this.cheers = 1 + TIERS.indexOf(race.tier); this.boost = 0;
    this.spr = new HorseSprite(race.H.root, who.coat, { set: 'ride', rider: who.sheet, cloth: who.cloth }); this.y = 0;
  }
  update(dt) {
    const { race: R, h } = this, C = R.course, max = topSpeed(h), cap = pool(h), left = R.goal - this.d;
    let want = 0;
    if (R.on && (this.react -= dt) < 0) {
      if (left <= 0) want = Math.max(0, max * CANTER * (1 + left / 45)); else {
        const k = this.st / cap, dash = left < (this.st / DRAIN) * max * 1.05;      // còn đủ sức phi thẳng tới đích
        if (this.fast) this.fast = this.st > 1 && (dash || k > { sớm: 0.02, cuối: 0.42, đều: 0.2 }[this.who.way]); else this.fast = dash || k > { sớm: 0.3, cuối: 0.75, đều: 0.55 }[this.who.way];
        want = this.fast ? max : max * CANTER;
        for (const a of [3, 8, 13]) want = Math.min(want, Math.max(5.2, Math.sqrt(17 / Math.max(1e-3, Math.abs(C.at(this.d + a).k)))));
        want *= 1 + Math.max(-0.05, Math.min(0.09, (R.me.d - this.d) / 550));      // giữ cả đoàn không rời nhau quá xa
      }
    }
    // đối thủ cũng biết cổ vũ ngựa: hạng càng cao càng được nhiều lần
    if (want && this.cheers && this.st < cap * 0.35 && Math.random() < dt * 0.6) { this.cheers--; this.st = Math.min(cap, this.st + 26); this.boost = 2.2; }
    if ((this.boost -= dt) > 0) want = Math.max(want, max * 1.12 * Math.min(1, want / (max * CANTER)));
    const q = C.at(this.d, this.lane), hill = relief.grade(q.x, q.z, q.tx, q.tz); want *= pull(hill);
    if ((this.slow -= dt) > 0) want = Math.min(want, 4.5);
    this.v += Math.max(-9 * dt, Math.min(5 * dt, want - this.v));
    this.st = Math.max(0, Math.min(cap, this.st + (this.fast && this.boost <= 0 ? -DRAIN * strain(hill) : REST.canter) * dt));
    // vượt: có ngựa chắn trước thì lách sang bên còn trống
    const w = C.half - 0.9;
    for (const o of R.all) if (o !== this && o.d > this.d && o.d - this.d < 5 && Math.abs(o.lane - this.lane) < 1.2 && o.v < this.v + 0.5) { const side = this.lane >= o.lane ? 1 : -1; this.goal = o.lane + side * 1.7; if (Math.abs(this.goal) > w) this.goal = o.lane - side * 1.7; }
    if (Math.random() < dt * 0.35) this.goal = rnd(-w, w) * 0.8 + Math.sign(C.at(this.d + 12).k) * w * 0.3;
    this.goal = Math.max(-w, Math.min(w, this.goal)); this.lane += Math.max(-1.7 * dt, Math.min(1.7 * dt, this.goal - this.lane)) * Math.min(1, this.v / 5);
    const was = this.d; this.d += this.v * dt * (1 + this.lane * C.at(this.d).k);
    for (const log of C.logs) { const m = (x) => (((x - log) % C.L) + C.L) % C.L; if (m(was + this.v * 0.3) > m(this.d + this.v * 0.3) && this.air <= 0 && this.v > 2) { this.air = 0.62; if (Math.random() > 0.86 + h.speed * 0.001) this.slow = 0.9; } }
    if (!this.done && this.d >= R.goal) { this.done = R.t; }
    this.draw(dt, max);
  }
  draw(dt, max) {
    const q = this.race.course.at(this.d, this.lane), { spr } = this, H = this.race.H; this.x = q.x; this.z = q.z;
    this.y = H.ground(q.x, q.z, this.y) ?? this.y; spr.face(q.tx, q.tz);
    if (this.air > 0) { this.air -= dt; const p = 1 - Math.max(0, this.air) / 0.62; spr.play('leap'); spr.lift = Math.sin(p * Math.PI) * 0.75; spr.draw(dt, q.x, this.y, q.z, 1, p); return; }
    const run = this.v > max * 0.52, [way, pace] = gait(this.v, max); spr.lift = 0; spr.play(way); spr.draw(dt, q.x, this.y, q.z, pace);
    if (run && Math.random() < dt * 9) H.dust.puff(q.x - q.tx * 0.5, this.y, q.z - q.tz * 0.5, q.tx * this.v, q.tz * this.v);
  }
}

export class Race {
  constructor(H, track, tier, rec) {
    this.H = H; this.h = H.h; this.track = track; this.tier = tier; this.rec = rec; this.course = H.course(track); this.goal = track.laps * this.course.L;
    this.on = false; this.locked = true; this.t = 0; this.count = 3.8; this.shelter = false; this.lost = 0; this.cheers = this.allCheers = cheers(rec); this.said = 4; this.over = 0;
    const C = this.course, w = Math.min(C.half - 1, 3.2), slot = (i) => [((i % 3) - 1) * w * 0.85, -2.2 - Math.floor(i / 3) * 3.4 - (i % 3) * 0.5], mine = 1 + 3 * Math.round(Math.random());
    const riders = [...RIVALS].sort(() => Math.random() - 0.5).slice(0, 5), cloths = ['xanh', 'lục', 'vàng', 'tím', 'trắng'];
    this.me = { d: 0, lane: 0, v: 0, name: rec.name, me: true }; this.foes = [];
    for (let i = 0, j = 0; i < 6; i++) { const [lane, d] = slot(i); if (i === mine) Object.assign(this.me, { lane, d }); else this.foes.push(new Rival(this, { ...riders[j], cloth: cloths[j++] }, lane, d)); }
    this.all = [this.me, ...this.foes];
    this.place();
  }
  /** Đưa Kael vào ô xuất phát. */
  place() {
    const { h } = this, q = this.course.at(this.me.d, this.me.lane), p = h._player, R = this.H.riding;
    h._cur_zone = 'village'; p.position.x = q.x; p.position.z = q.z; p.position.y = 0.3; p.position.y = (this.H.ch.map.physics.groundAt(q.x, q.z, 3, 4) ?? 0) + 0.05; p.velocity = new Vector3(0, 0, 0);
    h._safe_zone = 'village'; h._safe_floor = p.position.copy(); this.H.ch.map.stream(p.position, 400); h._update_view(true);
    if (!R.on) R.mount(this.rec);
    R.a = Math.atan2(q.tz, q.tx); R.v = 0; R.st = pool(this.rec); R.tired = false; R.boost = 0; R.spr.face(q.tx, q.tz);
    h._cam_target = h._compute_cam_desired(); h._cam.position.x = h._cam_target.x + h._cam_offset.x; h._cam.position.y = h._cam_target.y + h._cam_offset.y; h._cam.position.z = h._cam_target.z + h._cam_offset.z;
    for (const f of this.foes) f.draw(0, 10);
  }
  /** Tốc độ còn mấy phần tuỳ chỗ đang chạy: ra ngoài đường thì chậm. */
  ground() { return this.outside ? 0.55 : 1; }
  cheer() {
    const R = this.H.riding;
    if (!this.on || this.locked || !this.cheers) return;
    this.cheers--; R.st = Math.min(pool(this.rec), R.st + 26); R.tired = false; R.boost = 2.2; horseSound('neigh', 0.8, 1.12); this.H.hud.note(`"Cố lên, ${this.rec.name}!"`, 1.4);
  }
  /** Vị trí của Kael dọc theo đường đua. */
  follow(dt) {
    const C = this.course, { me } = this, p = this.h._player.position, { N } = C, i0 = Math.round((me.d / C.L) * N);
    let b = null, m = 1e9;
    for (let k = -8; k <= 12; k++) { const q = C.pts[(((i0 + k) % N) + N) % N], d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m) { m = d; b = [k, q]; } }
    const [k, q] = b, along = (p.x - q.x) * q.tx + (p.z - q.z) * q.tz, lane = -(p.x - q.x) * q.tz + (p.z - q.z) * q.tx, was = me.d;
    this.outside = Math.abs(lane) > C.half + 0.9;
    if (Math.abs(lane) < C.half + 7) me.d = ((i0 + k) / N) * C.L + Math.max(-STEP, Math.min(STEP, along));
    me.lane = lane; me.v = this.H.riding.v; this.wrong = this.H.riding.v > 2 && Math.cos(this.H.riding.a) * q.tx + Math.sin(this.H.riding.a) * q.tz < -0.4;
    // lạc khỏi đường, hoặc kẹt một chỗ quá lâu thì đưa về giữa đường
    const far = Math.abs(lane) > C.half + 5, moved = me.d > (this.best ?? -99) + 0.5;
    if (moved && !far) { this.best = me.d; this.lost = 0; } else if (this.on && !me.done && (far || KaelDiagonal.input_axis().length() > 0)) this.lost += dt;
    if (this.lost > (far ? 2.5 : 4)) { this.lost = 0; const c = C.at(this.best + 1.5, 0), R = this.H.riding; p.x = c.x; p.z = c.z; p.y = (this.H.ground(c.x, c.z, 1) ?? 0) + 0.05; me.d = this.best = this.best + 1.5; R.a = Math.atan2(c.tz, c.tx); R.v = 0; this.H.hud.note('Quay lại đường đua'); }
    for (const log of C.logs) { const f = (x) => (((x - log) % C.L) + C.L) % C.L; if (me.d > was && f(was) > f(me.d) && me.d - was < 6 && !this.outside && this.H.riding.air <= 0 && this.H.riding.v > 3) this.trip(); }
    this.shelter = this.foes.some((o) => o.d - me.d > 1.2 && o.d - me.d < 6.5 && Math.abs(o.lane - lane) < 1.15);
  }
  trip() { const R = this.H.riding, k = TRAITS[this.rec.trait]?.tough ?? 1; R.v *= 1 - 0.65 * k; R.st = Math.max(0, R.st - 9 * k); this.h._shake_t = 0.2; this.h._shake_amp = 0.1; horseSound('hoof', 1, 0.5); horseSound('snort', 0.8); for (let i = 0; i < 8; i++) this.H.dust.puff(this.h._player.position.x, this.h._player.position.y, this.h._player.position.z, 0, 0, 1.2); this.H.hud.note('Vấp thân cây! Ấn Space để nhảy', 1.6); }
  rank() { return 1 + this.foes.filter((f) => (this.me.done ? f.done && f.done < this.me.done : f.done || f.d > this.me.d)).length; }
  update(dt) {
    const { H, me } = this, hud = H.hud;
    if (!this.on) {
      const c = Math.ceil(this.count); this.count -= dt; const n = Math.ceil(this.count);
      if (n !== c && n >= 1 && n <= 3) { hud.big(String(n)); horseSound('beep', 1); }
      if (this.count <= 0) { this.on = true; this.locked = false; hud.big('Chạy!', 0.9); horseSound('go', 1); horseSound('crowd', !this.track.yard ? 0.25 : 0.7); if (Input.is_key_pressed(KEY_SHIFT)) H.riding.v = 3; }
    } else this.t += dt;
    this.follow(dt);
    for (const f of this.foes) f.update(dt);
    if (this.on && !me.done && me.d >= this.goal) this.finish();
    const lap = Math.max(1, Math.min(this.track.laps, Math.floor(me.d / this.course.L) + 1));
    if (lap !== this.lap) { if (this.lap && lap > this.lap && !me.done) { hud.big(lap === this.track.laps ? 'Vòng cuối!' : `Vòng ${lap}`, 1.2); horseSound('crowd', this.track.yard ? 0.9 : 0.4); } this.lap = lap; }
    hud.race({ place: this.rank(), of: 6, lap, laps: this.track.laps, time: clock(me.done || this.t) }); hud.cheer(this.cheers, this.allCheers);
    hud.chart(this.course, [...this.foes.map((f) => ({ x: f.x, z: f.z, c: '#e2563c' })), { x: this.h._player.position.x, z: this.h._player.position.z, c: '#ffe27a', me: true }]);
    if (this.on && !me.done) { if (this.wrong) hud.note('Sai hướng!', 0.5); else if (this.outside) hud.note('Ra khỏi đường đua', 0.5); else if (this.shelter && H.riding.v > 7 && (this.said += dt) > 7) { this.said = 0; hud.note('Núp gió sau ngựa trước, đỡ tốn sức', 1.4); } }
    if (me.done && this.over && (this.over -= dt) <= 0) { this.over = 0; this.H.results(this); }
  }
  finish() {
    const { me, H, rec, track, tier } = this; me.done = this.t; this.place_ = this.rank(); this.locked = true; this.over = 2.4;
    const n = this.place_, ti = TIERS.indexOf(tier); H.hud.big(n === 1 ? 'Về nhất!' : `Về thứ ${n}`, 2.2); horseSound('crowd', !track.yard ? 0.5 : 1); horseSound('neigh', 0.7);
    const money = Math.round(((tier.prize[n - 1] ?? 0) * track.gold) / 5) * 5, best = g(`best/${track.id}`, 0), first = n === 1 && wonAt(track.id) <= ti, crown = champion();
    if (money) SaveManager.add_gold(money);
    rec.races++; if (n === 1) rec.wins++;
    this.gain = { money, record: !best || me.done < best, bond: addBond(rec, n === 1 ? 7 : n <= 3 ? 5 : 3), speed: train(rec, 'speed', n === 1 ? 3 : n <= 3 ? 2 : 1), stam: train(rec, 'stam', n <= 3 ? 2 : 1) };
    if (this.gain.record) s(`best/${track.id}`, Math.round(me.done * 100) / 100);
    if (first) { s(`won/${track.id}`, ti + 1); this.gain.first = true; }
    if (!crown && champion()) { SaveManager.add_gold(1500); this.gain.crown = true; }
    save(); this.h._sync_hud();
  }
  /** Bảng xếp hạng; ai chưa tới đích thì ước theo quãng còn lại. */
  table() { return this.all.map((o) => ({ name: o.me ? 'Kael' : o.name, horse: o.me ? this.rec.name : null, me: o.me, time: o.done || this.t + (this.goal - o.d) / 8.5 })).sort((a, b) => a.time - b.time); }
  free() { for (const f of this.foes) f.spr.free(); this.H.hud.race(null); }
}
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`;
