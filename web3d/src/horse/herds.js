// Bầy ngựa hoang và lúc thuần ngựa. Lại gần thật nhẹ: ngựa cúi xuống gặm cỏ thì bước, ngẩng đầu nhìn thì đứng im. Chạy ầm ầm tới là cả bầy bỏ chạy.
// Nhảy được lên lưng thì giữ thăng bằng cho tới khi nó chịu yên.
import { spot } from '../map/spots.js';
import { KaelDiagonal } from '../ch1/kaelDiagonal.js';
import { Vector3 } from '../ch1/gd.js';
import { GS } from '../ch1/gameState.js';
import { horseSound } from '../engine/audio.js';
import { mirror } from '../engine/mirror.js';
import { FEED, HERDS, RARES } from './data.js';
import { HorseSprite } from './sprite.js';
import { addFeed, between, feed, g, newHorse, pick, s } from './store.js';

const SEEN = 72, GONE = 100, ALL = [...HERDS, ...RARES], rnd = (a, b) => a + Math.random() * (b - a), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Ngựa hiếm đang ở chỗ thứ mấy trong spots; bị làm hoảng thì sang chỗ kế tiếp. */
export const spotOf = (def) => def.spots[g(`at/${def.id}`, 0) % def.spots.length];
const place = (def) => { if (!def.rare) return spot(`ngựa/${def.id}`, def.x, def.z); const [x, z] = spotOf(def); return spot(`ngựa/${def.id}/${def.spots.findIndex((q) => q[0] === x && q[1] === z)}`, x, z); };
/** Chỗ ở của các bầy và ngựa hiếm, F2 dời được (map/spots.js). */
export const horsePlaces = () => [...HERDS.map((d) => ({ id: `ngựa/${d.id}`, name: d.name, x: d.x, z: d.z, note: `bầy ${d.n} con ngựa hoang` })), ...RARES.flatMap((d) => d.spots.map(([x, z], i) => ({ id: `ngựa/${d.id}/${i}`, name: `${d.name}, chỗ ${i + 1}`, x, z, note: 'ngựa hiếm' })))];

class WildHorse {
  constructor(H, herd, info, at) {
    this.H = H; this.herd = herd; this.info = info; this.x = at.x; this.z = at.z; this.y = at.y;
    this.spr = new HorseSprite(H.root, info.coat, { scale: info.lead ? 1.08 : 1 });
    this.home = { ...at }; this.state = 'gặm'; this.t = rnd(1, 5); this.alarm = 0; this.calm = 0; this.v = 0; this.a = rnd(0, 6.28); this.goal = null;
    this.spr.face(Math.cos(this.a), Math.sin(this.a));
  }
  /** Bước về goal với tốc độ v; đụng nước, vách thì thôi. */
  step(dt, v) {
    const q = this.goal, d = q ? gap(this, q) : 0;
    if (!q || d < 0.4) { this.goal = null; return true; }
    const k = Math.min(d, v * dt), x = this.x + ((q.x - this.x) / d) * k, z = this.z + ((q.z - this.z) / d) * k, y = this.H.stand(x, z, this.y);
    this.spr.face(q.x - this.x, q.z - this.z);
    if (y === null) { this.goal = null; return true; }
    this.x = x; this.z = z; this.y = y;
    return false;
  }
  flee(from) {
    const a = Math.atan2(this.z - from.z, this.x - from.x) + rnd(-0.5, 0.5);
    this.state = 'chạy'; this.t = this.herd.lost ? 99 : rnd(3.4, 5); this.alarm = 0.35; this.calm = 0; this.out = a; this.goal = null; this.up = Math.random() < 0.45 ? 0.5 : 0;
  }
  /** noise: Kael đang đi nhanh cỡ nào, m/s. */
  update(dt, pos, noise, focus) {
    const d = gap(this, pos);
    this.t -= dt;
    if (this.state === 'chạy') {
      if ((this.up -= dt) > 0) { this.spr.play('rear'); this.spr.draw(dt, this.x, this.y, this.z); return; }      // giật mình chồm lên rồi mới chạy
      if (!this.goal) { for (const w of [0, 0.7, -0.7, 1.5, -1.5]) { const a = this.out + w, x = this.x + Math.cos(a) * 9, z = this.z + Math.sin(a) * 9; if (this.H.stand(x, z, this.y) !== null) { this.goal = { x, z }; break; } } this.goal ??= { x: this.home.x, z: this.home.z }; }
      this.step(dt, this.herd.lost ? 14 : 10.5); this.spr.play('run'); this.spr.draw(dt, this.x, this.y, this.z, 1);
      if (Math.random() < dt * 12) this.H.dust.puff(this.x, this.y, this.z, Math.cos(this.out) * 9, Math.sin(this.out) * 9);
      if (this.t < 0) { this.state = 'về'; this.t = rnd(5, 9); this.goal = null; }
      return;
    }
    if (this.state === 'lại') {   // đã thấy đồ ăn trên tay Kael
      this.goal = d > 1.7 ? { x: pos.x, z: pos.z } : null;
      if (noise > 4.5 && d < 12) { this.alarm = 1; return; }
      if (this.goal) { this.step(dt, 1.7); this.spr.play('walk'); } else { this.spr.play('graze'); this.spr.face(pos.x - this.x, pos.z - this.z); if (this.t > 6) this.t = 6; if (this.t < 0) { this.state = 'gặm'; this.t = 3; } }
      this.spr.draw(dt, this.x, this.y, this.z); return;
    }
    // cảnh giác
    const look = this.state === 'nhìn', near = Math.max(0, 1 - d / (this.herd.def.rare ? 23 : 19)), k = this.herd.def.hard;
    let up = -0.16;
    if (near > 0) { if (noise > 4.5) up = (look ? 2 : 1.1) * near * 1.5; else if (noise > 0.6) up = look ? 1.05 * near * 1.4 : d < 4 ? 0.1 : 0.05; else up = look ? -0.05 : -0.3; }
    this.alarm = Math.max(0, Math.min(1, this.alarm + up * (up > 0 ? k : 1) * dt));
    if (look) {
      this.spr.play('stand'); this.spr.face(pos.x - this.x, pos.z - this.z);
      if (this.t < 0) { this.state = 'gặm'; this.t = rnd(2.4, 4.6) / Math.sqrt(k); }
    } else if (this.state === 'về' || this.state === 'đi') {
      if (!this.goal) { const a = rnd(0, 6.28), r = rnd(2, this.state === 'về' ? 6 : 8); this.goal = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r }; }
      if (this.step(dt, this.state === 'về' && gap(this, this.home) > 12 ? 5 : 1.3) || this.t < -14) { this.state = 'gặm'; this.t = rnd(3, 8); this.goal = null; }
      this.spr.play(this.state === 'về' && gap(this, this.home) > 12 ? 'trot' : 'walk');
      if (focus && d < 14) { this.state = 'nhìn'; this.t = 1.6; this.goal = null; }
    } else {
      this.spr.play('graze');
      if (this.t < 0) { if (d < 17) { this.state = 'nhìn'; this.t = rnd(1.3, 2.3) * Math.sqrt(k); if (focus) horseSound('snort', 0.35); } else { this.state = 'đi'; this.t = 10; } }
    }
    this.spr.draw(dt, this.x, this.y, this.z, this.spr.anim === 'trot' ? 0.95 : 1);
  }
  free() { this.spr.free(); }
}

class Herd {
  constructor(H, def) {
    this.H = H; this.def = def; this.list = [];
    const { n, lead } = def, { x, z } = place(def), hasLead = lead && !g(`took/${def.id}`, false), count = Math.max(hasLead ? 1 : 0, n - (g(`day/${def.id}`, -1) === GS.day ? g(`gone/${def.id}`, 0) : 0));
    for (let i = 0; i < count; i++) {
      const boss = hasLead && i === 0, a = (i / n) * 6.28 + rnd(-0.4, 0.4), r = boss ? 1 : rnd(4, 9), at = this.spot(x + Math.cos(a) * r, z + Math.sin(a) * r);
      this.list.push(new WildHorse(H, this, boss ? { ...lead, lead: true } : { coat: pick(def.coats), speed: between(def.speed), stam: between(def.stam) }, at));
    }
  }
  spot(x, z) { for (let r = 0; r < 14; r += 1) for (let i = 0; i < 6; i++) { const u = x + Math.cos(i) * r, v = z + Math.sin(i) * r, y = this.H.stand(u, v, 0.3, 2); if (y !== null) return { x: u, y, z: v }; } return { x, y: 0, z }; }
  took(w) { this.list.splice(this.list.indexOf(w), 1); const { id } = this.def; if (w.info.lead) s(`took/${id}`, true); else { s(`gone/${id}`, (g(`day/${id}`, -1) === GS.day ? g(`gone/${id}`, 0) : 0) + 1); s(`day/${id}`, GS.day); } }
  /** Ngựa hiếm bị làm hoảng: bỏ đi hẳn, lần sau phải tìm ở chỗ khác. */
  leave(pos) { const { id, spots, name } = this.def; this.lost = 7; s(`at/${id}`, (g(`at/${id}`, 0) + 1) % spots.length); for (const w of this.list) w.flee(pos); this.H.h._toast(`${name} bỏ đi nơi khác rồi. Hỏi người giữ ngựa ở các chuồng xem nó về đâu.`); }
  free() { for (const w of this.list) w.free(); this.list = []; }
}

export class Herds {
  constructor(H) { this.H = H; this.live = new Map(); this.focus = null; }
  clear() { for (const q of this.live.values()) q.free(); this.live.clear(); this.focus = null; }
  /** Bầy ngựa gần (x, z) nhất mà bây giờ có mặt. */
  update(dt, pos, out, busy, offer) {
    const { ch, h } = this.H, hour = h._minutes / 60, sky = ch.weather?.kind, now = { đêm: ch.zoo?.night ?? false, sớm: hour >= 5 && hour < 9, mưa: sky === 'rain' || sky === 'storm' };
    this.focus = null;
    if (!out) { this.clear(); return; }
    for (const def of ALL) {
      const d = gap(place(def), pos), q = this.live.get(def.id), up = !def.when || now[def.when];
      if (q?.lost) { if ((q.lost -= dt) < 0 || !q.list.length || gap(q.list[0], pos) > 48) { q.free(); this.live.delete(def.id); } continue; }
      if (q && this.H.taming?.w.herd === q) continue;
      if (q) { if (d > GONE || (!up && !(q.list[0] && gap(q.list[0], pos) < 14))) { q.free(); this.live.delete(def.id); } continue; }
      if (!up || d > SEEN || (def.rare && g(`took/${def.id}`, false))) continue;
      this.live.set(def.id, new Herd(this.H, def));
      if (dt && def.rare) h._toast(`${def.name} đang ở quanh đây. Xuống ngựa, đi thật khẽ.`);
      else if (dt && !g(`met/${def.id}`, false)) { s(`met/${def.id}`, true); h._toast(`${def.name}: có ngựa hoang quanh đây.`); }
    }
    if (!dt) return;
    const riding = this.H.riding.on, vel = this.H.h._player.velocity, noise = riding ? 9 : Math.hypot(vel.x, vel.z);
    let best = 16, near = null;
    for (const q of this.live.values()) for (const w of q.list) { const d = gap(w, pos); if (d < best && w.state !== 'chạy') { best = d; near = w; } }
    this.focus = near;
    for (const q of this.live.values()) {
      for (const w of q.list) w.update(dt, pos, noise, w === near);
      const hot = q.list.find((w) => w.alarm >= 1);
      if (hot && q.def.rare) { horseSound('neigh', 0.8, 1.15); q.leave(pos); this.H.hud.note(`${q.def.name} hoảng chạy mất!`); } else if (hot) { horseSound('neigh', 0.7); for (const w of q.list) w.flee(pos); this.H.hud.note('Bầy ngựa hoảng chạy mất!'); }
    }
    if (!near || busy || riding) return;
    const d = gap(near, pos), food = feed('apple') ? 'apple' : feed('carrot') && !near.info.rare ? 'carrot' : null;      // ngựa hiếm chê cà rốt
    if (d < 2.3) offer({ x: near.x, y: near.y, z: near.z }, 'Nhảy lên lưng ngựa', () => this.jump(near), 2.3, 2.4);
    else if (d < 7.5 && food && near.state !== 'lại' && near.calm < 2) offer({ x: near.x, y: near.y, z: near.z }, `Chìa ${FEED[food].name.toLowerCase()}`, () => this.lure(near, food), 7.5, 2.4);
  }
  lure(w, k) { addFeed(k, -1); w.calm += FEED[k].calm; w.alarm = 0; w.state = 'lại'; w.t = 14; horseSound('snort', 0.6); }
  jump(w) {
    const q = w.herd; w.free(); q.list.splice(q.list.indexOf(w), 1);
    for (const o of q.list) o.flee(w);
    this.H.taming = new Taming(this.H, w);
  }
}

/** Giữ mình trên lưng ngựa hoang: ngựa quật bên nào thì ghì sang bên kia (A/D), giữ kim gần giữa thì vạch thuần đầy nhanh. */
export class Taming {
  constructor(H, w) {
    this.H = H; this.w = w; this.t = 0; this.lean = 0; this.dv = 0; this.push = 0; this.next = 0.9; this.side = Math.random() < 0.5 ? 1 : -1;
    this.hard = Math.max(0.55, (w.herd.def.buck ?? w.herd.def.hard) * (w.info.lead ? 1.12 : 1) - w.calm * 0.14); this.done = 0; this.x = w.x; this.z = w.z; this.turn = 1.2; this.a = rnd(0, 6.28); this.v = 2;
    this.spr = new HorseSprite(H.root, w.info.coat, { set: 'wild', rider: 'kael', scale: w.info.lead ? 1.08 : 1 });
    const { h } = H, p = h._player.position;
    p.x = w.x; p.y = w.y; p.z = w.z; h._player_spr.visible = false; h._player.velocity = new Vector3(0, 0, 0);
    this.off = h._cam_offset.copy(); h._cam_offset = new Vector3(this.off.x, this.off.y * 0.8, this.off.z * 0.8);
    horseSound('neigh', 1);
    if (!g('tip', false)) { s('tip', true); H.hud.note('A / D: ghì ngược phía ngựa quật, giữ kim ở giữa', 6); }
  }
  drive(dt) {
    const { h } = this.H, p = h._player, { hard } = this;
    h._player_spr.visible = false; this.t += dt;
    // ngựa quật: đổi bên thất thường, càng về cuối càng mạnh rồi dịu hẳn
    if ((this.next -= dt) < 0) { this.next = rnd(0.55, 1.25); if (Math.random() < 0.74) this.side *= -1; this.push = this.side * rnd(1.7, 3) * hard * (this.done > 0.8 ? 0.6 : 0.8 + this.t * 0.02); this.a += rnd(-1.6, 1.6); this.v = rnd(1.4, 4.6); if (Math.random() < 0.3) horseSound('snort', 0.7); }
    this.push *= Math.exp(-dt * 1.1);
    const key = KaelDiagonal.input_axis().x * mirror.k;            // +1: phím phải
    this.dv += (this.push + key * 4.6 + this.lean * 1.5 - this.dv * 2.1) * dt;
    this.lean += this.dv * dt;
    const off = Math.abs(this.lean);
    this.done = Math.max(0, this.done + dt * (off < 0.3 ? 0.081 : off < 0.65 ? 0.046 : -0.03) / hard);
    p.velocity = new Vector3(Math.cos(this.a) * this.v, -0.1, Math.sin(this.a) * this.v);
    p.move_and_slide(); h._keep_on_ground();
    const { x, y, z } = p.position, kick = (this.t * 1.55) % 1;
    this.spr.face(Math.cos(this.a), Math.sin(this.a) * 0.7);
    this.spr.lift = Math.abs(Math.sin(kick * Math.PI * 2)) * 0.4;
    this.spr.draw(dt, x, y, z, 1, kick);
    this.spr.root.rotation.z = -this.lean * 0.12 * mirror.k;
    if (kick < 0.06 || (kick > 0.5 && kick < 0.56)) { this.H.dust.puff(x, y, z, 0, 0, 1.3); if (!this.thud) { this.thud = true; horseSound('hoof', 0.8, 0.7); } } else this.thud = false;
    this.H.hud.balance(this.lean, this.done);
    if (off >= 1) this.end(false); else if (this.done >= 1) this.end(true);
  }
  end(won) {
    const { H, w } = this, { h } = H, { x, y, z } = h._player.position;
    this.spr.free(); H.taming = null; H.hud.balance(null); h._cam_offset = this.off; h._player_spr.visible = true;
    if (won) { w.herd.took(w); H.tamed(newHorse({ ...w.info, name: w.info.name ?? '', herd: w.herd.def.id }), { x, y, z }); return; }
    // văng khỏi lưng
    horseSound('neigh', 0.9, 1.1); h._player.move(this.lean > 0 ? -1.4 * mirror.k * -1 : 1.4 * mirror.k * -1, 0.6);
    for (let i = 0; i < 12; i++) H.dust.puff(h._player.position.x, y, h._player.position.z, 0, 0, 1.5);
    h._p_hp = Math.max(1, h._p_hp - 6); h._p_hurt_t = 0.35; h._shake_t = 0.25; h._shake_amp = 0.12; h._sync_hud();
    h._toast(this.done > 0.6 ? 'Bị hất văng, nhưng nó đã nể bạn hơn rồi.' : 'Bị hất văng khỏi lưng ngựa!');
    const back = new WildHorse(H, w.herd, w.info, { x, y, z });
    back.home = w.home; back.flee(h._player.position); back.calm = Math.min(2, w.calm + (this.done > 0.6 ? 1 : 0.4)); w.herd.list.push(back);
  }
}
