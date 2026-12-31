// Chuỗi nhiệm vụ "Bốn Chỗ Trên Boong": thuê thủy thủ đoàn cho tàu của Kael. Khung chung: ch2/chapter2.js; đánh theo đợt, đấu tay đôi: ch3. Lời thoại và cảnh: tale.js.
import * as THREE from 'three';
import { Chapter2 } from '../ch2/chapter2.js';
import { Chapter3 } from '../ch3/chapter3.js';
import { Film } from '../ch3/film.js';
import { dist } from '../map/actor.js';
import { Deck } from './deck.js';
import { PIECE5 } from './props.js';
import { HANDS, IN, STEP, aboard, at, g, gathered, opened } from './quest.js';
import { bodinTalk, claim, halvardTalk, haskTalk, home, ingaTalk, leifTalk, maritTalk, meeting, petraTalk, pickTag, sayHand, skarnTalk } from './tale.js';

export const CREW_SHEETS = ['pg1', 'lena', 'boatwright', 'fisher_f', 'vex', 'ranger', 'boy2', 'lady', 'fisher_m', 'fisher_girl'];
/** Chỗ của ba người trên bản đồ, cách xưởng 140 tới 175 mét. Có khai trong ch2/places.js cho khỏi mọc cây. */
export const POWDER = [-12, -118], COFFIN = [-182, -10], FIRE = [-52, -274];
/** Chỗ đứng ở bãi xưởng, toạ độ riêng của làng. */
export const YARD = { halvard: [13.4, 51.6], petra: [15.6, 53.4], bodin: [17.6, 52], inga: [19.4, 53.8] };
const TAGS = [[-181, -27], [-178, 7], [-173, 16]];
const near = ([X, Z], x, z) => () => ({ x: X + x, z: Z + z }), yard = (k) => (c) => c.ch.harbour.site(...YARD[k]);
export const TINT = { halvard: [0.86, 0.84, 0.88], petra: [0.62, 0.56, 0.58], bodin: [0.92, 0.86, 0.8], inga: [0.7, 0.76, 0.84] };
export const SHEET = { halvard: 'pg1', petra: 'lena', bodin: 'boatwright', inga: 'fisher_f' };
const meet = () => g('stage') === STEP.MEET, there = (id) => () => meet() && at(id) < IN;
const bark = (id) => () => sayHand(id);

export const CAST5 = [
  { id: 'halvard', sheet: SHEET.halvard, tint: TINT.halvard, at: yard('halvard'), face: [0.3, 1], when: () => g('hal', '') !== 'GONE' && (g('stage') < STEP.DONE || aboard('halvard')), fresh: () => g('stage') === STEP.NEW, goal: () => g('stage') === STEP.NEW || gathered() && meet(), act: (c) => (gathered() && meet() ? meeting(c) : halvardTalk(c)), say: () => (g('stage') ? null : ['Bốn cái dây buồm mà có một đôi tay. Tàu đó chưa đi đâu được đâu.', 'Cậu có tàu kia! Tàu cậu thiếu người.']) },
  ...HANDS.map((id) => ({ id: `${id} ở bãi`, sheet: SHEET[id], tint: TINT[id], at: yard(id), face: [-0.2, 1], when: () => (meet() ? at(id) === IN : aboard(id)), act: (c) => (gathered() && meet() ? meeting(c) : sayHand(id, c)), say: bark(id) })),
  // lò thuốc súng
  { id: 'petra', sheet: SHEET.petra, tint: TINT.petra, at: near(POWDER, 1.2, 3.2), face: [0.4, 1], when: there('petra'), goal: () => at('petra') < IN, act: (c) => petraTalk(c) },
  { id: 'leif', sheet: 'boy2', at: near(POWDER, 8.6, 5.4), face: [-1, 0], when: () => meet() && at('petra') < 2, act: (c) => leifTalk(c) },
  { id: 'leif ở lại', sheet: 'boy2', at: near(POWDER, -1.8, 3.8), face: [0.2, 1], when: () => at('petra') === IN, act: (c) => leifTalk(c), say: () => (g('powder', '') === 'BURNED' ? ['Còn cái khoá cửa. Cửa thì không còn.'] : ['Một, hai, ba... còn ba mươi thùng.']) },
  ...[['skarn', 'vex', [0.92, 0.72, 0.66], 9.7, 4.6], ['tên cướp 1', 'ranger', [0.78, 0.7, 0.66], 9.4, 6.6], ['tên cướp 2', 'ranger', [0.7, 0.66, 0.7], 11.2, 5.8]].map(([id, sheet, tint, x, z]) => ({ id, sheet, tint, at: near(POWDER, x, z), face: [-1, -0.2], still: true, when: () => meet() && at('petra') < 2, act: (c) => skarnTalk(c), say: () => (id === 'skarn' ? ['Mười thùng. Trước khi trời tối.', 'Thằng bé này ăn khoẻ quá, bà chị.'] : null) })),
  // bãi đóng hòm
  { id: 'bodin', sheet: SHEET.bodin, tint: TINT.bodin, at: near(COFFIN, 0.4, 1.6), face: [-0.3, 1], when: there('bodin'), goal: () => at('bodin') !== 1, act: (c) => bodinTalk(c) },
  { id: 'marit', sheet: 'lady', tint: [0.66, 0.64, 0.72], at: near(COFFIN, 3.4, 4), face: [-1, -0.2], when: () => (at('bodin') === 2 && meet()) || g('anders', '') === 'HIDDEN', act: (c) => maritTalk(c), say: () => (g('anders', '') === 'HIDDEN' ? ['Đêm nay êm gió. Anh ấy thích đi đêm êm gió.', 'Đèn này đứng ngoài khơi nhìn vào có thấy không nhỉ?'] : null) },
  // đống lửa dụ tàu
  { id: 'inga', sheet: SHEET.inga, tint: TINT.inga, at: near(FIRE, 2.2, 1.6), face: [-1, -0.3], when: there('inga'), goal: () => at('inga') < IN, act: (c) => ingaTalk(c) },
  { id: 'hask', sheet: 'fisher_m', at: near(FIRE, 5, 3), face: [-1, -0.2], when: () => meet() && at('inga') < IN || g('fire', '') === 'LIT', act: (c) => haskTalk(c), say: () => (g('fire', '') === 'LIT' ? ['Củi khô, gió nhẹ. Đêm nay được.'] : null) },
  { id: 'đứa nhỏ', sheet: 'fisher_girl', at: near(FIRE, 1.6, 2.2), face: [-0.4, -1], when: () => g('fire', '') === 'OUT' && at('inga') === IN, act: (c) => claim(c), say: () => ['Không còn ấm nữa.', 'Hôm nay lại ăn rong biển.'] },
];
export const THINGS5 = [
  { id: 'lò thuốc', piece: 'lò thuốc', at: near(POWDER, 0, 0), when: () => g('powder', '') !== 'BURNED', solid: [[0, 0, 5.4, 4.4, 4], [3.7, 1.6, 2.4, 0.9, 1.2], [-3.4, 2.4, 0.9, 0.9, 0.7]] },
  { id: 'nền cháy', piece: 'nền cháy', at: near(POWDER, 0, 0), when: () => g('powder', '') === 'BURNED' },
  { id: 'xe bò', piece: 'xe bò', at: near(POWDER, 11.4, 2.6), when: () => meet() && at('petra') < 2, solid: [[0, 0, 2.6, 1.4, 1.2]] },
  { id: 'dao tiện', piece: 'dao tiện', at: near(COFFIN, -2, 0.6), when: () => true, solid: [[0, 0, 2.1, 0.9, 0.9]] },
  { id: 'hòm', piece: 'hàng hòm', at: near(COFFIN, 0.6, -2.2), when: () => at('bodin') < IN, solid: [[0, 0, 4.4, 2, 0.6]] },
  { id: 'hòm đã đóng', piece: 'hòm đã đóng', at: near(COFFIN, 0.6, -2.2), when: () => at('bodin') === IN, solid: [[0, 0, 4.4, 2, 0.6]] },
  { id: 'cọc đèn', piece: 'cọc đèn', at: near(COFFIN, 4.2, 4.2), when: () => g('anders', '') === 'HIDDEN' },
  ...TAGS.map(([x, z], i) => ({ id: `thẻ tên ${i + 1}`, piece: 'thẻ tên', at: () => ({ x, z }), ry: i * 1.1, show: () => meet() && at('bodin') === 1 && !(g('tags') >> i & 1), when: (c) => meet() && at('bodin') === 1 && !(g('tags') >> i & 1) && !c.alive, text: 'Nhặt thẻ tên', tip: 0.8, act: (c) => pickTag(c, i) })),
  { id: 'bệ lửa', piece: 'bệ lửa', at: near(FIRE, 0, 0), when: () => true, solid: [[0, 0, 2.2, 2, 1.4]] },
  { id: 'ngọn lửa', piece: 'ngọn lửa lớn', at: near(FIRE, 0, 0), when: () => g('fire', '') !== 'OUT' },
  { id: 'đống tro', piece: 'đống tro', at: near(FIRE, 0, 0), when: () => g('fire', '') === 'OUT' },
  { id: 'thúng mì', piece: 'thúng mì', at: near(FIRE, 5.6, 0.6), when: () => g('fire', '') === 'LIT' },
];
const NAMES = { halvard: 'Halvard', petra: 'Petra ở lò thuốc súng', leif: 'Leif bị giữ', 'leif ở lại': 'Leif', skarn: 'Skarn', 'tên cướp 1': 'Tay chân của Skarn 1', 'tên cướp 2': 'Tay chân của Skarn 2', bodin: 'Bodin ở bãi đóng hòm', marit: 'Marit', inga: 'Inga ở đống lửa', hask: 'Hask, Xóm Lưới Gió', 'đứa nhỏ': 'Đứa nhỏ bên đống tro', 'petra ở bãi': 'Petra ở xưởng tàu', 'bodin ở bãi': 'Bodin ở xưởng tàu', 'inga ở bãi': 'Inga ở xưởng tàu' };

export class Crew extends Chapter2 {
  constructor(ch) {
    super(ch, { tag: 'crew', note: 'nhiệm vụ thuê thủy thủ', names: NAMES, main: [], side: CAST5, things: THINGS5, pieces: PIECE5, rooms: {} });
    this.film = new Film(this); this.deck = new Deck(this);
    this.glow = { pos: new THREE.Vector3(FIRE[0], 2, FIRE[1]), e: 3.2, r: 16, col: [1, 0.6, 0.28] };
  }
  opened() { return opened(); }
  /** Kael đang ở gần chỗ nào trong ba chỗ. */
  close() { return this.pos ? [POWDER, COFFIN, FIRE].findIndex(([x, z]) => Math.hypot(this.pos.x - x, this.pos.z - z) < 40) : -1; }
  anchor() { const t = this.ch.harbour.town.group.position; return [t.x, t.z].join(); }
  sign() { return [g('stage'), ...HANDS.map(at), g('tags'), g('powder', ''), g('anders', ''), g('fire', ''), this.close(), this.key].join(); }
  /** Bãi cát dốc nên đồ vật phải đặt theo mặt đất; đất ở xa chưa dựng thì đợi Kael tới gần rồi đặt lại. Món có khối chắn thì ở chỗ bằng sẵn. */
  build(sign) { for (const q of this.things) if (!q.solid) { const y = this.ch.physics.groundAt(q.x, q.z, 1.5, 4); if (y !== null && y < 1) q.y = y; } super.build(sign); }
  update(dt, pos, out, busy) { super.update(dt, pos, out, busy); this.film.update(dt); this.out = out; }
  run(dt, pos, out, busy) {
    if (this.fighting) this.press();
    // xác sống ngoài bãi hòm: bỏ đi xa thì thôi
    if (this.foes.length && !this.fighting && dist(pos, { x: COFFIN[0], z: COFFIN[1] }) > 70) this.clear();
    if (dt && !busy && out && !this.live && at('petra') === 0 && meet() && dist(pos, { x: POWDER[0], z: POWDER[1] }) < 16) petraTalk(this);
  }
  typed(code, free) { if (code !== 'KeyF' || !free || !this.near) return false; this.h._sheathe_sword?.(false); this.act(); return true; }
  shade() {}
  /** Đèn của cảnh phim và của đống lửa dụ tàu. */
  lamps() { return this.out && this.opened() && g('fire', '') !== 'OUT' && this.pos && dist(this.pos, this.glow.pos) < 70 ? [...this.film.lamps, this.glow] : this.film.lamps; }
  /** Diễn cảnh phim thì cất Seraphina thật đi. */
  async play(where, f) { const p = this.ch.ch3.pal; p.a.hidden = true; if (p.deer) p.deer.hide(); try { return await this.film.play(where, (q) => { q.o.y = this.ch.physics.groundAt(this.h._player.position.x, this.h._player.position.z, this.h._player.position.y + 0.5, 6) ?? q.o.y; return f(q); }); } finally { p.a.hidden = false; } }
  site(id) { return this.ch.harbour.site(...YARD[id]); }
  /** Về tới bến sau một chuyến (sea/harbour.js gọi). */
  ashore() { return g('stage') === STEP.HOME ? home(this) : null; }
  dispose() { super.dispose(); if (this.film.on) this.film.end(); this.deck.free(); }
}
for (const k of ['mob', 'waves', 'fallen', 'press', 'carry', 'frame', 'anim', 'say', 'ask', 'duel']) Crew.prototype[k] = Chapter3.prototype[k];
