// Seraphina đi cùng Kael sau Chương 3: đi theo đúng lối Kael vừa đi, bắn cung vào quái đang đánh Kael, Kael lên ngựa thì gọi con tuần lộc tên Sương mà cưỡi.
import { horseSound } from '../engine/audio.js';
import { SheetSprite } from '../engine/sprite.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { Vector2 } from '../ch1/gd.js';
import { Actor, dist } from '../map/actor.js';
import { AT, chose, g, old, s, stage } from './quest.js';

const NAME = 'Seraphina', FOOT = 2.3, FIGHT = 4.2, RIDE = 3.6, LOST = 38, RANGE = 13, PX = 0.0175;
export const DEER_IMGS = ['hd2d/animals/reindeer.png', 'hd2d/animals/reindeer_sera.png'];
const ANIM = { stand: [0, 2, 1.6], graze: [2, 2, 1.4], run: [4, 4, 9.5], walk: [8, 4, 6.5] }, pick = (l) => l[Math.floor(Math.random() * l.length)];

/** Con tuần lộc: 12 cột dáng x 8 hướng (tools/ch3/reindeer.py). */
class Deer {
  constructor(parent) {
    this.x = this.y = this.z = 0; this.t = 0; this.row = 6; this.on = false;
    const make = (img) => { const q = new SheetSprite(img, { hf: 12, vf: 8, px: PX, offsetY: 170 - 88, shaded: true, shadow: true }); parent.add(q.root); q.root.visible = false; return q; };
    this.pair = DEER_IMGS.map(make);
  }
  face(x, z) { if (Math.hypot(x, z) > 1e-3) this.row = (8 - (((Math.round(Math.atan2(x, z) / (Math.PI / 4)) % 8) + 8) % 8)) % 8; }
  /** v: tốc độ (m/s); ridden: Seraphina đang ngồi trên lưng. */
  draw(dt, v, ridden, idle = 'stand') {
    const name = v > 5 ? 'run' : v > 0.3 ? 'walk' : ridden ? 'stand' : idle, [c, n, f] = ANIM[name];
    this.t += dt * f * (name === 'run' ? 0.6 + v * 0.045 : name === 'walk' ? 0.5 + v * 0.22 : 1);
    this.pair.forEach((q, i) => { q.root.visible = this.on && i === +ridden; });
    const q = this.pair[+ridden]; q.frame(c + (Math.floor(this.t) % n), this.row); q.root.position.set(this.x, this.y + (name === 'run' ? Math.abs(Math.sin(this.t * Math.PI * 0.5)) * 0.12 : 0), this.z);
  }
  hide() { this.on = false; for (const q of this.pair) q.root.visible = false; }
  free() { for (const q of this.pair) { q.root.removeFromParent(); q.mesh.geometry.dispose(); q.mat.dispose(); } }
}

/** Chuyện dọc đường, mỗi lần bắt chuyện một mẩu. */
const TALKS = [
  () => [['Kael', 'Con tuần lộc của cô tên gì?'], [NAME, 'Sương. Ta đặt từ hồi rừng còn sương.']],
  () => [[NAME, 'Ông ta nấu ăn dở lắm. Đó là điều duy nhất về ông mà cả thành phố chịu kể cho ta.'], ['Kael', 'Aelion à?'], [NAME, 'Ừ. Còn chuyện ông chết thì ai cũng muốn kể.']],
  () => [['Kael', 'Cô bỏ đội mà đi, họ có giận không?'], [NAME, 'Lioren không nói gì. Cậu ấy chỉ lấy sổ trực, gạch tên ta đi.']],
  () => [[NAME, 'Trong thư ông ta viết có một người luôn đi cạnh Kael. Ngươi có nhớ là ai không?'], ['Kael', 'Không.'], [NAME, 'Ngươi trả lời nhanh quá.']],
  () => (chose('scout') === 'CHASED' ? [[NAME, 'Hôm ấy nếu ngươi ở lại giữ vết thương cho Taniel thì cậu ấy còn sống. Ta nghĩ tới chuyện đó mỗi sáng.'], ['Kael', 'Tôi cũng vậy.'], [NAME, 'Tốt. Đừng quên trước ta.']] : [[NAME, 'Taniel viết thư cho ta. Bằng tay trái. Ta đọc mất cả buổi mà chỉ được ba dòng.']]),
  () => (chose('camp') === 'EXPELLED' ? [[NAME, 'Áo trẻ con trên cờ của orc... Ngươi biết là của ai, phải không?'], ['Kael', '...'], [NAME, 'Ta đoán thế.']] : [[NAME, 'Vợ Bertram trồng một cây con ở chỗ ông ấy nằm. Người đốn củi mà lại trồng cây.']]),
  () => (old.arm ? [[NAME, 'Tay ngươi ban đêm có mùi như lá mục. Ta ngủ phía đầu gió, đừng để bụng.']] : [[NAME, 'Đêm qua ngươi gọi tên ai đó trong mơ. Ta không nghe rõ. Ta cũng không cố nghe.']]),
  () => [[NAME, 'Đức vua giờ không tự cài được khuy áo. Ngày ta đi, ông bảo ta đừng ngoái lại. Ta có ngoái lại.']],
];
const SHOOT = ['Cúi xuống!', 'Sau lưng ngươi!', 'Con đó để ta.', 'Đừng đứng chắn đường tên của ta!', 'Thở đi, Kael.', 'Giữ nó đứng yên một chút!'];
const TOWN = ['Họ nhìn tai ta kìa.', 'Đi nhanh lên. Người bán bánh vừa cất hàng khi thấy ta.', 'Ở đây ồn thật. Các ngươi ngủ kiểu gì vậy?'], WILD = ['Có dấu chân sói. Từ sáng nay.', 'Gió đổi rồi.', 'Rừng của các ngươi thưa quá, chẳng có chỗ mà nấp.', 'Khoan. ...Không, chỉ là chim thôi.'];

export class Companion {
  constructor(c) { this.c = c; this.ch = c.ch; this.h = c.h; this.a = new Actor(c.h, { sheet: 'seraphina', x: 0, z: 0, speed: 3.2, name: NAME }); this.trail = []; this.cd = 1; this.quiet = 8; this.up = false; this.near = null; this.v = 0; this.placed = false; }
  get active() { return stage() >= AT.xong; }
  get riding() { return this.ch.horses.riding; }
  /** Đứng vào chỗ trống cạnh Kael. */
  join(p, r = 1.7) {
    let at = null; for (let i = 0; i < 12 && !at; i++) { const a = 1.2 + i * 0.52, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = this.ch.horses.stand(x, z, p.y); if (y !== null) at = { x, y, z }; }
    Object.assign(this.a, at ?? { x: p.x, y: p.y, z: p.z }); this.trail = [{ x: p.x, y: p.y, z: p.z }]; this.placed = true;
    if (this.deer?.on && !this.up) this.deer.hide();
  }
  hide() { this.a.draw(0, false); this.deer?.hide(); this.near = null; this.placed = false; this.up = false; }

  update(dt, pos, out, busy) {
    this.near = null;
    const { a, ch, h } = this;
    if (!this.active || !out || ch.harbour.voyage || ch.horses.race) { if (this.placed || a.node?.visible) this.hide(); return; }
    this.deer ??= new Deer(this.c.root);
    if (!this.placed) this.join(pos);
    if (!dt) { a.draw(0, !this.up); return; }
    const last = this.trail.at(-1) ?? pos, jump = dist(last, pos);
    if (jump > 9 || dist(a, pos) > LOST) { const up = this.up; this.join(pos, up ? 3 : 1.7); }
    else if (jump > 0.35) this.trail.push({ x: pos.x, y: pos.y, z: pos.z });
    const foe = busy ? null : this.aim(pos), x = a.x, z = a.z;
    this.saddle(dt, pos);
    if (!this.waiting) this.follow(dt, pos, foe);
    const v = Math.hypot(a.x - x, a.z - z) / dt; this.v += (v - this.v) * Math.min(1, dt * 10); const go = this.v > 0.25;
    if (go && v > 0.01) this.turn = [a.x - x, a.z - z]; else if (foe) { const p = foe.global_position; this.turn = [p.x - a.x, p.z - a.z]; } else if (!go && dist(a, pos) < 6) this.turn = [pos.x - a.x, pos.z - a.z];
    this.shoot(dt, foe);
    if (this.turn) { a.dir = h._vec_to_dir8(new Vector2(...this.turn)); }
    a.moving = go; a.speed = Math.max(1, Math.min(2.2, this.v * 0.5));
    if (this.up) { const d = this.deer, y = ch.horses.ground(a.x, a.z, a.y, 1); if (y !== null) a.y = y; if (this.turn) d.face(...this.turn); Object.assign(d, { x: a.x, y: a.y, z: a.z }); d.draw(dt, this.v, true); a.draw(dt, false); this.hoof(dt); } else a.draw(dt, true);
    this.talk(dt, pos, foe, busy);
  }
  /** Đi theo vệt chân Kael nên không bao giờ xuyên tường hay rơi vách. */
  follow(dt, pos, foe) {
    const { a, trail } = this, gap = this.up ? RIDE : foe ? FIGHT : FOOT;
    let left = 0, p = a; for (const q of trail) { left += dist(p, q); p = q; } left += dist(p, pos);
    const over = left - gap; if (over <= (this.v > 0.3 ? 0.02 : 0.5)) return;
    let go = Math.min(over, Math.min(this.up ? 16 : 6.6, 1.6 + over * (this.up ? 2.6 : 2.2)) * dt);
    while (go > 0 && trail.length) {
      const q = trail[0], d = dist(a, q); if (d <= go) { a.x = q.x; a.z = q.z; a.y = q.y; go -= d; trail.shift(); continue; }
      a.x += ((q.x - a.x) / d) * go; a.z += ((q.z - a.z) / d) * go; a.y += (q.y - a.y) * (go / d); go = 0;
    }
  }

  // ------------------------------------------------------------ tuần lộc
  saddle(dt, pos) {
    const { a, deer: d, ch } = this, want = this.riding.on; this.waiting = false;
    if (want && !this.up) {
      if (!d.on) {
        let at = null; for (let i = 0; i < 16 && !at; i++) { const w = Math.random() * 6.28, r = 11 - i * 0.5, x = a.x + Math.cos(w) * r, z = a.z + Math.sin(w) * r, y = ch.horses.stand(x, z, a.y); if (y !== null) at = { x, y, z }; }
        Object.assign(d, at ?? { x: a.x, y: a.y, z: a.z }); d.on = true; horseSound('whistle', 0.45, 1.25); this.bark('Sương! Lại đây!');
      }
      this.waiting = true; const l = dist(d, a), go = Math.min(l, 13 * dt), y = ch.horses.ground(d.x, d.z, d.y, 1); if (y !== null) d.y = y;
      if (l < 0.7) { this.up = true; this.waiting = false; horseSound('hoof', 0.4); return; }
      d.face(a.x - d.x, a.z - d.z); d.x += ((a.x - d.x) / l) * go; d.z += ((a.z - d.z) / l) * go; d.draw(dt, 11, false);
    } else if (!want && this.up && this.v < 4) {
      this.up = false; d.on = true; const q = ch.horses.stand(a.x + 1.1, a.z + 0.3, a.y); if (q !== null) { d.x = a.x + 1.1; d.z = a.z + 0.3; d.y = q; }
    } else if (!this.up && d.on) { if (dist(d, pos) > 26) d.hide(); else d.draw(dt, 0, false, this.ch.g.time % 14 > 6 ? 'graze' : 'stand'); }
  }
  hoof(dt) { if (this.v < 1) return; if ((this.beat = (this.beat ?? 0) - dt) < 0) { this.beat = this.v > 5 ? 0.24 : 0.36; horseSound('hoof', 0.14, 1.3); if (this.v > 6) this.ch.horses.dust.puff(this.a.x, this.a.y, this.a.z, 0, 0, 0.7); } }

  // ------------------------------------------------------------ cung
  /** Con quái đáng bắn nhất: chỉ những con đã để ý tới Kael hoặc đã bị Kael đánh, nên không bao giờ tự gây chuyện. */
  aim(pos) {
    const { h, a } = this; let best = null, bd = 1e9;
    for (const e of h._side._enemies) {
      const n = e.node; if (e.zone !== h._cur_zone || n.dead || n._dying > 0 || !n.visible || n.yields || !n._awake) continue;
      const p = n.global_position, k = dist(p, pos), d = dist(p, a); if (d > RANGE || Math.abs(p.y - a.y) > 5 || !(n.hp < n.max_hp || k < n.aggro)) continue;
      const w = k + (n._windup > 0 ? -2 : 0); if (w < bd) { bd = w; best = n; }
    }
    return best;
  }
  shoot(dt, foe) {
    if ((this.cd -= dt) > 0 || !foe || S.g('ch4/có/cất cung', -1) >= this.h._side._day()) return;      // sau khi tự tay đốt cây trắng (ch4/chains), cô cất cung ba ngày
    const { a, h } = this, p = foe.global_position, d = dist(a, p); this.cd = (this.up ? 1.9 : 1.45) + Math.random() * 0.4; this.turn = [p.x - a.x, p.z - a.z];
    this.shots = (this.shots ?? 0) + 1; h._play_sfx('hiss', -20, 2.1);
    this.c.arrows.shoot({ x: a.x, y: a.y + (this.up ? 1.9 : 1.15), z: a.z }, { x: p.x, y: p.y + 0.8, z: p.z }, { T: 0.12 + d * 0.022, lift: 0.1 + d * 0.03, k: 0.9, col: '#d8fff0', stick: 0.25, hit: () => { if (!foe.dead && !(foe._dying > 0)) this.wound(foe, foe.boss ? 6 : 9); } });
    if (Math.random() < 0.16) this.bark(pick(SHOOT));
  }
  /** Tên trúng thì không bật chữ to như nhát chém của Kael. */
  wound(e, n) { const { h } = this; h._on_hit = () => {}; try { e.take_hit(n, true); } finally { delete h._on_hit; } }

  // ------------------------------------------------------------ nói chuyện
  bark(t) { if (this.ch.g.time < (this.hush ?? 0)) return; this.hush = this.ch.g.time + 9; this.ch.realm.say(this.a, t, 3.2); }
  talk(dt, pos, foe, busy) {
    if (busy || foe || this.up || this.riding.on) return;
    if ((this.quiet -= dt) < 0) { this.quiet = 55 + Math.random() * 50; this.bark(pick(/Dawnlight|Peacehaven|Lúa Vàng|Aurelia|Aethelport|Bến Thuyền/.test(this.ch.where ?? '') ? TOWN : WILD)); }
    const { a, h } = this, d = dist(a, pos), f = h._p_facing_vec, k = ((a.x - pos.x) * f.x + (a.z - pos.z) * f.y) / Math.max(0.01, d);
    if (d < 2.6 && k > 0.7 && this.v < 0.2) this.near = { x: a.x, y: a.y + 2.05, z: a.z, text: 'Nói chuyện' };
  }
  prompt() { const n = this.near; if (n) this.ch.g.ui.setHeadPrompt(this.ch.realm.project(n.x, n.y, n.z), n.text); }
  act() { const i = g('talk') || 0; s('talk', (i + 1) % TALKS.length); this.near = null; return this.c.say(...TALKS[i % TALKS.length]()); }
  dispose() { this.deer?.free(); this.a.free(); }
}
