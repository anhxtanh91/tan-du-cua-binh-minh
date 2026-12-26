// Sự kiện ngẫu nhiên khi đi đường ngoài đồng: đi được một quãng thì có chuyện xảy ra phía trước mặt.
// Mỗi sự kiện là một hàm trong EVENTS dựng người, xe, quái quanh chỗ c rồi trả về tick(dt, pos) để chạy tới khi xong. Bỏ đi xa thì sự kiện tự kết thúc.
import { Color, Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager } from '../ch1/saveManager.js';
import { GS } from '../ch1/gameState.js';
import { Actor, dist } from './actor.js';
import { onRoad } from './realmLife.js';
import { HAMLETS, LAIRS, WAYS } from './realm.js';
import { within } from './towns.js';
import { MOBS, mobCfg } from './mobs.js';

/** Đi bao nhiêu mét trên đường thì có một chuyện. */
const GAP = [110, 210], FIRST = 60, LEAVE = 46;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
const FOES = {
  cướp: { display_name: 'Tên cướp', sheet: 'ranger', tint: [0.78, 0.7, 0.66], max_hp: 55, dmg: 9, speed: 2.8, gold_drop: 7 },
  trùmCướp: { display_name: 'Đầu lĩnh cướp', sheet: 'vex', tint: [0.95, 0.66, 0.6], max_hp: 110, dmg: 12, speed: 2.7, gold_drop: 20, px: 0.039 },
  sói: { display_name: 'Sói Đói', sheet: 'wolf_grey', max_hp: 40, dmg: 8, speed: 3.4, gold_drop: 4 },
  xác: { display_name: 'Xác Sống', sheet: 'thrall', tint: [0.72, 0.66, 0.86], max_hp: 65, dmg: 10, speed: 2.3, gold_drop: 6 },
  ma: { display_name: 'Bóng Ma Không Mặt', sheet: 'ghost', tint: [0.62, 0.78, 1], max_hp: 50, dmg: 9, speed: 2.5, gold_drop: 6, glow: true },
  nhớt: { display_name: 'Nhớt Đầm Lầy', sheet: 'slime', max_hp: 38, dmg: 7, speed: 2, gold_drop: 4, px: 0.045 },
};

export class RoadEvents {
  constructor(life) { this.life = life; this.h = life.h; this.ch = life.ch; this.now = null; this.walked = 0; this.need = FIRST; this.last = null; this.recent = []; }

  update(dt, pos, out, busy, offer) {
    const e = this.now;
    if (e) {
      if (!out) { this.stop(); return; }
      const d = dist(e.c, pos);
      for (const a of e.people) { if (dt && a.goal) a.step(dt); a.draw(dt, true); }
      for (const f of e.foes) if (!f.node.dead) { const g = f.node.global_position, y = this.ch.map.physics.groundAt(g.x, g.z, g.y, 1.2); if (y !== null) f.node.position.y += y - g.y; f.row.zone = this.h._cur_zone; }
      if (!busy) e.tick?.(dt, pos, d);
      for (const a of e.people) if (a.act && !a.hidden) offer(a, a.actText ?? 'Nói chuyện', () => a.act(a), a);
      for (const t of e.things) if (t.act) offer(t, t.text, () => t.act(t));
      if (d > LEAVE || (e.over && (e.over -= dt) < 0 && d > 16)) { if (!e.over) e.leave?.(); this.stop(); }
      return;
    }
    if (!out || !dt || busy) { this.last = null; return; }
    if (this.last) { const s = dist(this.last, pos); if (s < 3) this.walked += s; this.dirX = pos.x - this.last.x; this.dirZ = pos.z - this.last.z; }
    this.last = { x: pos.x, z: pos.z };
    if (this.walked < this.need) return;
    this.walked = this.need - 12;                      // chỗ này không hợp thì đi thêm một đoạn rồi thử lại
    if (this.h._side.boss) return;
    const r = onRoad(pos.x, pos.z);
    if (!r || r.d > 9 || (!this.dirX && !this.dirZ)) return;
    // phía trước mặt Kael, theo chiều đang đi
    const way = r.tx * this.dirX + r.tz * this.dirZ >= 0 ? 1 : -1, c = onRoad(r.x + r.tx * way * 19, r.z + r.tz * way * 19);
    c.way = way;
    if (!this.calm(c)) return;
    this.start(this.choose(), c);
  }
  /** Chỗ này có trống cho một chuyện xảy ra không: xa thành, xóm, hang ổ, sông. */
  calm(c) {
    const T = this.ch.map.terrain;
    if (c.d > 6 || this.ch.map.towns.some((t) => within(t, c.x, c.z, 30)) || HAMLETS.some((h) => Math.hypot(h.at[0] - c.x, h.at[1] - c.z) < 44) || LAIRS.some((l) => Math.hypot(l.x - c.x, l.z - c.z) < l.R + 24) || WAYS.some((w) => Math.hypot(w[2] - c.x, w[3] - c.z) < 14)) return false;
    for (let a = 0; a < 6.3; a += 0.8) for (const k of [3, 7]) { const s = T.sample(c.x + Math.cos(a) * k, c.z + Math.sin(a) * k); if (s?.wet || s?.hill) return false; }
    return true;
  }
  choose() {
    const night = !!this.h._is_night, l = Object.entries(EVENTS).filter(([id, e]) => !this.recent.includes(id) && (e.when === undefined || (e.when === 'đêm') === night)).flatMap(([id, e]) => Array(e.odds ?? 2).fill(id));
    return pick(l);
  }
  start(id, c) {
    const e = this.now = { id, c, people: [], foes: [], things: [], over: 0, props: [] };
    this.recent = [id, ...this.recent].slice(0, 5);
    Object.assign(e, EVENTS[id].run(this, c, e));
    this.walked = 0; this.need = rnd(...GAP);
  }
  stop() {
    const e = this.now;
    if (!e) return;
    for (const a of e.people) { a.hidden = true; a.free(); }
    const list = this.h._side._enemies;
    for (const f of e.foes) { const i = list.indexOf(f.row); if (i >= 0) list.splice(i, 1); f.node.queue_free(); }
    for (const m of e.props) m.removeFromParent();
    this.now = null; this.last = null;
  }

  // ------------------------------------------------------------ dụng cụ cho các sự kiện
  /** Điểm cách c: dọc đường t mét (dương là xa dần Kael), sang bên s mét. */
  at(c, t, s) { return { x: c.x + c.tx * c.way * t - c.tz * s, z: c.z + c.tz * c.way * t + c.tx * s }; }
  person(o, c, t, s) { const a = new Actor(this.h, { ...o, ...this.at(c, t, s) }); a.look(this.h._player.position); this.now.people.push(a); return a; }
  foe(kind, c, t, s, wake = 7.5) {
    const h = this.h, { sheet, tint, ...k } = FOES[kind] ?? { ...mobCfg(MOBS[kind]), sheet: MOBS[kind].sheet, tint: MOBS[kind].tint }, zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], { x, z } = this.at(c, t, s);
    const node = h._side._spawn_enemy(zone, 'sự kiện', new Dict({ ...k, sheet_path: `res://assets/anim8/${sheet}.png`, tint: new Color(...(tint ?? [1, 1, 1])), aggro: wake, leash: 40, bounds: new Rect2(c.x - o.x - 40, c.z - o.z - 40, 80, 80) }), new Vector3(x - o.x, 0, z - o.z));
    const list = h._side._enemies, f = { node, row: list[list.length - 1] };
    node._dir = h._vec_to_dir8(new Vector2(c.x - x, c.z - z));
    this.now.foes.push(f);
    return f;
  }
  rouse() { for (const { node } of this.now.foes) node.aggro = 60; }
  get alive() { return this.now.foes.filter((f) => !f.node.dead).length; }
  prop(id, c, t, s, r = 0, k = 1) {
    const pre = this.ch.map.prefabs.get(id.includes(':') ? id : `xây:${id}`), p = this.at(c, t, s);
    if (!pre) return p;
    const m = pre.make(); m.position.set(p.x, 0, p.z); m.rotation.y = r; m.scale.setScalar(k); this.ch.map.group.add(m); this.now.props.push(m);
    return Object.assign(p, { mesh: m });
  }
  say(a, t, s) { this.life.say(a, t, s); }
  gold(n) { SaveManager.add_gold(n); this.h._sync_hud(); }
  potion(n) { GS.items.potion = Number(GS.items.potion) + n; this.h._sync_hud(); }
  menu(title, desc, opts) { this.ch.hud.show_menu(title, desc, opts.map(([text, cb, enabled = true]) => ({ text, cb, enabled }))); }
  talk(...l) { return this.h._say(l); }
  /** Chờ s giây rồi dọn. */
  end(s = 25) { this.now.over = s; }
  /** Người trong sự kiện bỏ chạy ra xa. */
  flee(a, c, t = 40) { a.act = null; a.speed = 3.4; const p = this.at(c, t, 0); a.go(p.x, p.z); }
  axis(k, n) { SaveManager.add_axis(k, n); }
}

/** Ai đó bị vây đánh: cứu, làm ngơ, hoặc (với cướp) đòi chia phần. */
const siege = (who, foes, { cart, cry, thanks, pay, share }) => (E, c) => {
  const v = E.person(who, c, 2, 0.4), e = E.now;
  if (cart) E.prop('xe bò', c, 5.4, -0.6, Math.atan2(-c.tz, c.tx), 1);
  foes.forEach((k, i) => { const a = (i / foes.length) * 6.28 + 0.6; E.foe(k, c, 2 + Math.cos(a) * 2.6, 0.4 + Math.sin(a) * 2.6, 5); });
  let t = 0, asked = false, done = false;
  const saved = async () => {
    done = true; v.act = null;
    await E.talk([who.name, thanks]);
    E.menu(who.name, `Người ấy đưa ra ${pay} vàng.`, [[`Nhận ${pay} vàng`, () => { E.gold(pay); }], ['"Giữ lấy mà đi đường."', () => { E.axis('light_zeal', 1); E.potion(1); E.h._toast('Người ấy dúi vào tay bạn một bình máu rồi mới chịu đi.'); }]]);
    v.speed = 1.3; const p = E.at(c, 40, 0); v.go(p.x, p.z); E.end(20);
  };
  return {
    tick(dt, pos, d) {
      if (done) return;
      if ((t -= dt) < 0 && d < 30) { t = 3.4; E.say(v, pick(cry)); }
      if (!E.alive) { saved(); return; }
      if (!asked && d < 9.5) {
        asked = true;
        if (!share) { E.rouse(); E.h._toast(`${who.name} đang bị tấn công!`); return; }
        E.talk(['Đầu lĩnh cướp', 'Đi đường của ngươi đi. Chuyện này không liên quan tới ngươi.']).then(() => E.menu('Bọn cướp đang vây một người', '', [
          ['Rút kiếm cứu người', () => { E.axis('light_zeal', 1); E.rouse(); E.h._toast('Hạ hết bọn cướp!'); }],
          ['Quay mặt đi tiếp', () => { E.axis('human_sacrifice', 1); done = true; for (const f of e.foes) f.node.aggro = 0; E.say(v, 'Đừng bỏ tôi lại...'); E.end(30); }],
          [`"Chia ta một phần." (${share} vàng)`, () => { E.axis('human_sacrifice', 2); done = true; for (const f of e.foes) f.node.aggro = 0; E.gold(share); E.say(v, 'Các người cùng một giuộc cả!'); E.end(30); }],
        ]));
      }
    },
    leave() { if (!done) { E.h._toast(`${who.name} không còn kêu nữa.`); E.axis('human_sacrifice', 1); } },
  };
};
/** Kael bị phục kích: foes vây quanh khi tới gần. */
const ambush = (line, foes, toast) => (E, c) => {
  let hit = false;
  const list = [];
  return { tick(dt, pos, d) {
    if (!hit && d < 12) {
      hit = true;
      foes().forEach((k, i, l) => { const a = (i / l.length) * 6.28 + 0.4; list.push(E.foe(k, { ...c, x: pos.x, z: pos.z }, Math.cos(a) * 7, Math.sin(a) * 7, 60)); });
      E.now.c = { ...c, x: pos.x, z: pos.z };
      E.h._play_sfx('hiss', -3, 0.8); E.h._toast(line);
    } else if (hit && !E.alive && !E.now.over) { E.h._toast(toast); E.potion(1); E.end(4); }
  } };
};

export const EVENTS = {
  'thương nhân bị cướp': { odds: 4, run: siege({ name: 'Thương nhân Hobb', sheet: 'merchant' }, ['trùmCướp', 'cướp', 'cướp'], { cart: true, cry: ['Cứu tôi với! Có cướp!', 'Lấy hàng đi, đừng giết tôi!', 'Ai đó giúp với!'], thanks: 'Trời ơi, anh cứu cả tôi lẫn chuyến hàng. Ba đời nhà tôi đi buôn, chưa ai gặp người như anh.', pay: 60, share: 35 }) },
  'người đi đường bị sói vây': { odds: 3, when: 'ngày', run: siege({ name: 'Người khuân vác', sheet: 'porter' }, ['sói', 'sói', 'sói'], { cry: ['Tránh ra! Tránh ra!', 'Sói! Có ai không?', 'Tôi hết đuốc rồi!'], thanks: 'Tôi tưởng hôm nay là hết. Cảm ơn anh, thật lòng.', pay: 35 }) },
  'dân tị nạn bị xác sống đuổi': { odds: 3, when: 'đêm', run: siege({ name: 'Người phụ nữ tị nạn', sheet: 'pg1' }, ['xác', 'xác', 'ma'], { cry: ['Chúng vẫn đi theo tôi từ nghĩa địa!', 'Làm ơn, ai đó!'], thanks: 'Chúng từng là hàng xóm của tôi. Cảm ơn anh đã cho họ được nằm yên.', pay: 30 }) },
  'nhớt bám xe cá': { run: siege({ name: 'Dân chài Olla', sheet: 'hanna' }, ['nhớt', 'nhớt', 'nhớt', 'nhớt'], { cart: true, cry: ['Xuống khỏi xe cá của ta!', 'Eo ôi, dính hết cả tay!'], thanks: 'Cả xe cá trích, suýt nữa thành bữa tối của lũ nhớt. Cầm lấy đi.', pay: 28 }) },

  'Kael bị chặn cướp': { odds: 3, run(E, c) {
    E.foe('trùmCướp', c, 3, 0, 0); E.foe('cướp', c, 4.6, 2.6, 0); E.foe('cướp', c, 4.6, -2.6, 0);
    let asked = false, won = false;
    return { tick(dt, pos, q) {
      if (!asked && q < 9) {
        asked = true;
        const toll = Math.min(40, Math.max(10, Math.round(SaveManager.gold() * 0.2 / 5) * 5));
        E.talk(['Đầu lĩnh cướp', 'Đứng lại. Đoạn đường này có phí, mà phí thì bọn ta vừa nghĩ ra.']).then(() => E.menu('Bị chặn cướp', `Bọn chúng đòi ${toll} vàng. Bạn có ${SaveManager.gold()} vàng.`, [
          [`Đưa ${toll} vàng`, () => { E.gold(-toll); E.h._toast('Bọn cướp đếm tiền rồi dạt sang hai bên đường.'); E.end(20); won = true; }, SaveManager.gold() >= toll],
          ['Rút kiếm', () => { E.rouse(); }],
          ['"Biết ta là ai không?"', () => { if (Math.random() < 0.4) { won = true; E.h._toast('Tên đầu lĩnh nhìn cánh tay quấn băng của bạn, rồi cả bọn bỏ chạy.'); for (const f of E.now.foes) f.node.queue_free(), f.node.dead = true; E.end(3); } else { E.h._toast('"Không. Mà cũng không cần biết."'); E.rouse(); } }],
        ]));
      }
      if (asked && !won && !E.alive) { won = true; E.gold(25); E.h._toast('Trong túi tên đầu lĩnh có thêm 25 vàng.'); E.end(4); }
    } };
  } },
  'bầy sói phục kích': { odds: 2, when: 'ngày', run: ambush('Bụi cỏ hai bên đường động đậy. Bầy sói lao ra!', () => ['sói', 'sói', 'sói', ...(Math.random() < 0.4 ? ['sói'] : [])], 'Bầy sói tan tác. Bạn nhặt được một bình máu trong túi hành lý bị chúng tha tới.') },
  'goblin vây xe hàng': { odds: 3, run: siege({ name: 'Lái buôn Nerys', sheet: 'merchant' }, ['goblin', 'goblin', 'goblin_spear', 'goblin_bow'], { cart: true, cry: ['Lũ tai dài kia, bỏ thùng táo xuống!', 'Chúng nó ném lao đấy, cẩn thận!', 'Ai cứu xe hàng của tôi với!'], thanks: 'Goblin mà cũng biết chọn xe chở táo. Anh cầm lấy, coi như tiền công hộ tống.', pay: 45 }) },
  'goblin phục kích': { odds: 2, run: ambush('Có tiếng cười khúc khích trong bụi. Goblin nhảy ra từ bốn phía!', () => ['goblin', 'goblin', Math.random() < 0.5 ? 'goblin_bow' : 'goblin_spear', ...(Math.random() < 0.4 ? ['goblin_bomb'] : [])], 'Lũ goblin bỏ lại một túi đồ ăn trộm, trong đó có bình máu.') },
  'bộ xương thức giấc': { odds: 2, when: 'đêm', run: ambush('Những mảnh xương bên đường tự ráp lại rồi đứng dậy.', () => ['skeleton', 'skeleton', 'skeleton_bow'], 'Xương rơi lả tả xuống đất. Trong đống giáp gỉ còn một bình máu nguyên vẹn.') },
  'xác sống trồi lên': { odds: 3, when: 'đêm', run: ambush('Mặt đường nứt ra. Xác sống trồi lên quanh bạn!', () => ['xác', 'xác', 'xác'], 'Đất khép lại. Trên một cái xác có bình máu còn nguyên.') },
  'bóng ma đi đường': { odds: 2, when: 'đêm', run: ambush('Có tiếng bước chân nhưng không thấy ai. Rồi tất cả cùng quay lại nhìn bạn.', () => ['ma', 'ma', 'ma'], 'Những bóng ma tan như sương, để lại một bình máu cũ.') },

  'người bị thương': { run(E, c) {
    const v = E.person({ name: 'Lữ khách bị thương', sheet: 'walker', tint: [0.9, 0.8, 0.8] }, c, 0, 2.6);
    E.prop('lửa trại', c, 1.6, 4.2, 0, 0.8);
    let t = 0;
    v.act = async () => {
      await E.talk([v.name, 'Tôi bị chém ở bên sườn... Anh có bình máu nào không?']);
      E.menu(v.name, `Bạn có ${GS.items.potion} bình máu.`, [['Đưa một bình máu', async () => {
        v.act = null; E.potion(-1); E.axis('light_zeal', 1);
        const s = E.life.signs().filter((q) => !E.life.open(q)).sort((a, b) => dist(a.o, v) - dist(b.o, v))[0];
        await E.talk([v.name, s ? `Cảm ơn anh. Tôi chẳng có gì ngoài đôi chân. Để tôi chỉ đường tới ${E.life.nameOf(s)}, ghi hẳn vào bản đồ cho anh.` : 'Cảm ơn anh. Cầm lấy ít vàng này, tôi còn chỗ khác để kiếm.']);
        if (s) E.life.unlock(s); else E.gold(45);
        E.end(25);
      }, Number(GS.items.potion) > 0], ['Không có', () => E.say(v, 'Không sao... tôi ngồi nghỉ chút là được.')]]);
    };
    return { tick(dt, pos, d) { if (v.act && (t -= dt) < 0 && d < 16) { t = 6; E.say(v, 'Đi... đi chậm thôi, có cướp phía trước...'); } } };
  } },
  'xe gãy bánh': { run(E, c) {
    const v = E.person({ name: 'Bác nông dân', sheet: 'farmer' }, c, 0, 1.6);
    E.prop('xe bò', c, 3, 0.4, Math.atan2(-c.tz, c.tx) + 0.35); E.prop('chồng hòm', c, 5.4, 3);
    v.act = () => E.menu(v.name, 'Bánh xe gãy ngay giữa đường. Giúp bác nâng xe lên thay bánh? (mất nửa giờ)', [['Giúp một tay', async () => {
      v.act = null; E.h._set_clock(E.h._minutes + 30); E.axis('light_zeal', 1);
      await E.talk([v.name, 'Khoẻ thật! Một tay anh bằng hai con bò nhà tôi.'], [v.name, 'Vợ tôi gói cho hai bình thuốc, anh lấy đi. Tôi đi đường này cả đời rồi, chưa cần tới bao giờ.']);
      E.potion(2); E.h._toast('Nhận 2 bình máu'); E.end(20);
    }], ['Đang vội', () => E.say(v, 'Ừ, chẳng sao. Rồi cũng có người qua.')]]);
    return {};
  } },
  'rương rơi bên đường': { odds: 3, run(E, c) {
    const box = E.prop('rương gỗ', c, 0, 3.4, 0.3);
    E.prop('chồng thùng', c, 1.8, 5);
    Object.assign(box, { text: 'Mở rương', act: () => {
      box.act = null;
      if (Math.random() < 0.4) { E.h._toast('Rương rỗng. Có tiếng huýt sáo sau lưng bạn: bẫy!'); [[-5, -4], [-4, 5], [6, 0]].forEach(([t, s], i) => E.foe(i ? 'cướp' : 'trùmCướp', c, t, s, 60)); } else { E.gold(Math.round(rnd(20, 55))); if (Math.random() < 0.5) { E.potion(1); E.h._toast('Trong rương còn một bình máu'); } E.end(6); }
    } });
    return { tick() { if (!box.act && E.now.foes.length && !E.alive && !E.now.over) { E.gold(30); E.end(4); } } };
  } },
  'ván xúc xắc': { when: 'ngày', run(E, c) {
    const v = E.person({ name: 'Gã đổ xúc xắc', sheet: 'noble' }, c, 0, 2.8);
    E.prop('chồng thùng', c, 0.9, 4.2);
    let plays = 0;
    v.act = () => E.menu(v.name, `"Hai mặt, một đồng. Gan bao nhiêu thì đặt bấy nhiêu." Bạn có ${SaveManager.gold()} vàng.`, [...[10, 30].map((n) => [`Đặt ${n} vàng`, () => {
      plays++;
      if (Math.random() < 0.47) { E.gold(n); E.say(v, pick(['Hừ. Tay đỏ đấy.', 'Lần này thôi nhé.'])); } else { E.gold(-n); E.say(v, pick(['Nhà cái cảm ơn!', 'Ván nữa gỡ không?'])); }
      if (plays > 4) { v.act = null; E.say(v, 'Thôi, tôi dọn hàng. Lính tuần sắp qua.'); E.flee(v, c); E.end(8); }
    }, SaveManager.gold() >= n]), ['Thôi', () => {}]]);
    return {};
  } },
  'đoàn buôn': { odds: 3, when: 'ngày', run(E, c) {
    const l = [['Thương nhân Ysolde', 'merchant', 0, 1.2], ['Lính hộ tống', 'guard1', -2.2, 0.2], ['Lính hộ tống', 'guard2', 3.4, 0.4], ['Người khuân vác', 'porter', 1.8, -0.9]].map(([name, sheet, t, s]) => E.person({ name, sheet, speed: 1.05 }, c, t + 8, s));
    for (const a of l) { const g = E.at(c, -70, 0); a.go(g.x + (a.x - c.x) * 0.2, g.z + (a.z - c.z) * 0.2); a.keep = a.goal; }
    const shop = l[0];
    shop.act = () => E.menu(shop.name, `"Hàng đi đường, giá đi đường." Bạn có ${SaveManager.gold()} vàng.`, [['Bình máu · 18 vàng', () => { E.gold(-18); E.potion(1); }, SaveManager.gold() >= 18], ['Ba bình máu · 48 vàng', () => { E.gold(-48); E.potion(3); }, SaveManager.gold() >= 48], ['Hỏi tin đường', () => E.talk([shop.name, pick(['Phía trước có xóm nghỉ chân được. Chủ quán không hỏi tên ai cả.', 'Đêm thì đừng đi đường này. Bọn cướp còn sợ, huống chi người buôn.', 'Thấy biển gỗ thì ghé vào, nhớ mặt nó. Người đi buôn chúng tôi về nhà nhờ nó cả.'])])], ['Chào', () => {}]]);
    let t = 2;
    return { tick(dt, pos) { for (const a of l) { const close = dist(a, pos) < 2.4; if (close) { a.goal = null; a.moving = false; a.look(pos); } else a.goal ??= a.keep; } if ((t -= dt) < 0) { t = 7; E.say(pick(l), pick(['Đi sát vào nhau!', 'Trời tối trước khi tới quán mất.', 'Coi chừng ổ gà.', 'Hai mươi dặm nữa thôi.'])); } } };
  } },
  'trẻ lạc': { when: 'ngày', run(E, c) {
    const v = E.person({ name: 'Bé Nell', sheet: 'girl', speed: 3.1 }, c, 0, 2);
    const home = HAMLETS.map((h) => ({ name: h.name, x: h.at[0], z: h.at[1] })).sort((a, b) => dist(a, v) - dist(b, v))[0];
    let follow = false, t = 0;
    v.act = async () => {
      if (follow) return;
      await E.talk([v.name, `Cháu đuổi theo con thỏ rồi không biết đường về... Nhà cháu ở ${home.name}.`]);
      E.menu(v.name, `Đưa bé về ${home.name}? (${E.life.far(v, home)})`, [['Đi theo chú', () => { follow = true; v.act = null; E.h._toast(`Đưa Bé Nell về ${home.name}. Đi chậm cho bé theo kịp.`); }], ['Chú đang bận', () => E.say(v, 'Dạ... cháu ngồi đây chờ mẹ.')]]);
    };
    return { tick(dt, pos) {
      if (!follow) { if ((t -= dt) < 0) { t = 5; E.say(v, 'Mẹ ơi! Mẹ ơi!'); } return; }
      Object.assign(E.now.c, { x: v.x, z: v.z });
      const d = dist(v, pos); if (d > 2) v.go(pos.x, pos.z); else { v.goal = null; v.moving = false; }
      if ((t -= dt) < 0) { t = 11; E.say(v, pick(['Chú có sợ ma không?', 'Con thỏ to lắm, tai dài thế này này!', 'Sắp tới chưa ạ?'])); }
      if (Math.hypot(home.x - v.x, home.z - v.z) < 26) { follow = false; t = 1e9; v.go(home.x, home.z + 4); E.axis('light_zeal', 2); E.talk([v.name, 'Nhà cháu kia rồi! Mẹ cháu để dành cái này cho người tốt.']).then(() => { E.gold(50); E.potion(1); E.h._toast('Đưa Bé Nell về nhà: +50 vàng, +1 bình máu'); }); E.end(12); }
    } };
  } },
  'người đưa thư chạy trốn': { run(E, c) {
    const v = E.person({ name: 'Người đưa thư', sheet: 'toma', speed: 3.2 }, c, 6, 0), g = E.at(c, -8, 0);
    v.go(g.x, g.z);
    [[13, 1.5], [15, -1.5]].forEach(([t, s]) => E.foe('cướp', c, t, s, 60));
    E.say(v, 'Chúng ở ngay sau tôi!');
    let done = false;
    return { tick() { if (!done && !E.alive) { done = true; E.talk([v.name, 'Thư này của Aethelport gửi kinh đô. Mất nó thì mất cả đầu tôi.'], [v.name, 'Phí chạy thư của tôi đây, chia anh một nửa.']).then(() => { E.gold(40); E.end(15); }); } } };
  } },
  'ẩn sĩ bên đường': { when: 'đêm', run(E, c) {
    const v = E.person({ name: 'Ẩn sĩ mù', sheet: 'sage' }, c, 0, 3);
    E.prop('lửa trại', c, 1.6, 4, 0);
    v.act = async () => {
      v.act = null;
      await E.talk([v.name, 'Tay trái ngươi có mùi tro. Ngồi xuống, lửa này chưa từng hỏi ai là ai.'], [v.name, pick(['Kẻ nào mang lửa trong tay thì phải học cách đi chậm.', 'Ngọn tháp phía xa kia không đổ. Nó chỉ cúi xuống nhìn.', 'Mười một kẻ đang giữ mười một con đường. Đường nào cũng có người đang chờ được đi qua.'])]);
      E.h._p_hp = E.h._p_max_hp; E.h._p_st = E.h._p_max_st; E.h._toast('Ngồi bên lửa, máu và thể lực hồi đầy.'); E.h._sync_hud(); E.end(30);
    };
    return {};
  } },
};
