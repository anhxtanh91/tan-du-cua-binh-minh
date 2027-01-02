// Chương 4 "Thị Trấn Quên Tên" trên bản đồ lớn, trong Trấn Dawnlight (kịch bản: docs/chapter4/05.Chuong-4.md). Khung chung: ch2/chapter2.js; cách đánh theo đợt, cảnh phim: ch3.
import { SaveManager as S } from '../ch1/saveManager.js';
import { Chapter2 } from '../ch2/chapter2.js';
import { Chapter3 } from '../ch3/chapter3.js';
import { Film } from '../ch3/film.js';
import { TALK } from '../dawnlight/people.js';
import { setStep, step, zoneOpen } from '../map/roads.js';
import { CAST_C, ChainTick, DOORS_C, NAMES_C, PIECEC, ROOMSC, SHEETS_C, THINGS_C, WILDS_C, WILD_NAMES, rumours, signC } from './chains/index.js';
import { MOBS } from '../map/mobs.js';
import { END_CAST, END_THINGS, endTick, stamp } from './ending.js';
import { EaterFight } from './eater.js';
import { FENCE_CAST, FENCE_NAMES, FENCE_THINGS, SONG_CAST, SONG_THINGS } from './sides.js';
import { PIECE4 } from './props.js';
import { AT, MQ4, PASS, SEAL, at4, chose, ends4, fed, g, opened4, pulled, s, stage, to } from './quest.js';
import { ROOMS4 } from './rooms.js';
import { TOWN_CAST, TOWN_THINGS, townTick } from './town.js';

export const CH4_SHEETS = ['ambrose', 'halric', 'lorcan', 'nessa', 'garrod', 'hild', 'runa', 'colm', 'pia', 'fergus', 'guard', 'guard1', 'guard2', 'lady', 'kid', 'girl', 'porter', 'thrain', 'aelion', 'seraphina', 'boy2', 'farmer', 'grandma', 'maren', 'hanna', ...SHEETS_C];
const NAMES = { lorcan: 'Lorcan', runa: 'Runa', tied: 'Ambrose bị trói', ...FENCE_NAMES, ...NAMES_C };
/** Cửa ngoài phố của từng phòng: cách tâm trấn bao nhiêu mét, độ cao thềm. */
export const DOORS = { dl_hall: [-14.4, -13, 0], dl_inn: [38, 13.5, 0], dl_guard: [-43.4, 14.4, 0], dl_forge: [-60.2, 13.3, 0], dl_manor: [-34.2, -35.9, 1.4], dl_vault: [-14.4, -13, 0], ...DOORS_C };
const BARK = Object.fromEntries(Object.keys(TALK).map((k) => [k, TALK[k].bark]));
/** Lời dân trấn đổi theo chặng và theo kết cục. */
function gossip() {
  if (pulled()) return { mua: ['Tôi có một đứa em. Tôi vừa nhớ ra tối qua.', 'Đừng gọi nữa. Không ai trả lời đâu.'], buôn: ['Hôm nay không bán. Hôm nay ngồi thôi.', 'Sạp bên cạnh là của một người Lùn. Tôi nhớ rồi.'], cụ: ['Chính tay ta giơ lên biểu quyết. Chính tay này.', 'Họ có bỏ đi đâu. Họ vẫn ở đây mà.'], cụbà: ['Ta đan cái áo này cho ai, giờ ta biết rồi.'], thợ: ['Rào phải thay hết cọc trước khi trời tối.', 'Đêm qua chúng vào tới Xóm Nam.'], lính: ['Đêm nay gác đôi. Rào không giữ được nữa.', 'Ngủ thì ngủ trong giáp.'], gác: ['Tên cậu tôi nhớ. Kael. Vào đi.'], phu: ['Mười hai cái quan tài rỗng. Chôn tên thôi.'], quý: ['Nhà ta từng có mười hai phòng đầy người.'], say: ['Hức... cho tôi quên lại đi...'] };
  if (fed()) return { gác: ['Đứng lại. Tên gì? ...Lạ nhỉ, hình như tôi hỏi rồi.', 'Tên gì ấy nhỉ? Thôi, có giấy thì vào.'], buôn: ['Lại là khách mới à?', 'Trấn này yên lắm. Yên từ bao giờ thì tôi chịu.'], cụ: ['Người Lùn bỏ đi cả rồi. Đi trong đêm, không một lời.'], mua: ['Tôi cứ có cảm giác quên tắt bếp.'], lính: ['Đêm qua chẳng có gì ngoài rào. Đêm nào cũng thế.'], cụbà: ['Đan xong cái áo mà chẳng nhớ là cho ai.'] };
  if (stage() >= AT.sáng) return { mua: ['Hát rong nào? Trấn này làm gì có hát rong.', 'Tôi lại mua dư một cái bánh.'], buôn: ['Bánh tính theo đầu người. Mà sao cứ thừa một cái.', 'Người Elf đi với cậu à? Thế thì trả tiền trước.'], cụ: ['Elf với Lùn bỏ ta mà đi. Đi trong đêm, để lại cả chăn màn.', 'Ba năm nay chẳng con quái nào vào được.'], cụbà: ['Đan cho ai ấy nhỉ...'], lính: ['Đêm nào đội cũng thiếu một người. Đếm thì lại đủ.', 'Rào mục thế mà chúng không vào. Tôi không hỏi.'], gác: ['Ghi tên trong sổ chưa? Chưa ghi thì tối đừng ở trong này.'], thợ: ['Nhà kia bỏ hoang à? Tôi tưởng mới có người ở.'] };
  if (stage() >= AT.sổ) return { gác: ['Vào Toà Thị Chính ghi tên trước khi trời tối.'], mua: ['Cậu đi với người Elf à? Cẩn thận đấy.'], cụ: ['Cô kia tai dài. Lâu lắm rồi mới thấy.'], buôn: ['Từ ngày Elf với Lùn bỏ đi, đường chết hẳn.'] };
  return null;
}

export class Chapter4 extends Chapter2 {
  constructor(ch) {
    super(ch, { tag: 'ch4', note: 'Chương 4', names: NAMES, main: [...TOWN_CAST, ...END_CAST], side: [...SONG_CAST, ...FENCE_CAST, ...CAST_C], things: [...TOWN_THINGS, ...END_THINGS, ...SONG_THINGS, ...FENCE_THINGS, ...THINGS_C], pieces: { ...PIECE4, ...PIECEC }, rooms: { ...ROOMS4, ...ROOMSC } });
    this.film = new Film(this, { fixed: true }); this.eater = new EaterFight(this); this.chains = new ChainTick(this); this.inside = [];
  }
  opened() { return opened4(); }
  anchor() { const t = this.site = this.ch.map.towns.find((q) => q.id === 'dawnlight') ?? { x: 308, z: -379 }; return [t.x, t.z, ends4('rào')].join(); }
  /** Cách tâm Trấn Dawnlight dx mét về đông, dz mét về nam. */
  city(dx, dz) { if (!this.site) this.anchor(); return { x: this.site.x + dx, z: this.site.z + dz }; }
  door(zone) { return this.city(...(DOORS[zone] ?? DOORS.dl_hall)); }
  /** Kael ra khỏi phòng zone, đứng trước cửa nhà. */
  out(zone) { const [x, z] = DOORS[zone], p = this.city(x, z + 0.7); return this.leave(p, 'Trấn Dawnlight'); }
  stamp() { return stamp(this); }
  sign() { return [stage(), ...['colm', 'joric', 'dorgrin', 'ilven', 'ambrose', 'adela', 'stake'].map(chose), at4('hát'), at4('rào'), g('raid'), g('buried'), signC(this), this.key].join(); }
  build(sign) {
    super.build(sign); this.furnish(); const n = opened4() ? gossip() : null, r = opened4() ? rumours() : {}; for (const k in BARK) TALK[k].bark = [...(n?.[k] ?? BARK[k]), ...(r[k] ?? [])];
  }
  /** Đồ vật đặt trong phòng theo tiến độ. */
  furnish() {
    for (const m of this.inside) m.removeFromParent(); this.inside = [];
    for (const q of this.things) if (q.piece && q.zone && (q.show ?? q.when)(this)) { const m = this.kit.pieces[q.piece](); m.position.set(q.at[0], q.up ?? 0, q.at[1]); m.rotation.y = q.ry ?? 0; if (q.scale) m.scale.setScalar(q.scale); this.rooms[q.zone].group.add(m); this.inside.push(m); }
  }
  /** Cánh cửa có việc (things có giver) cũng mang dấu như người giao việc. */
  givers() { const l = super.givers(); return !this.opened() || !this.key ? l : l.concat(this.things.filter((q) => q.giver && q.when(this) && q.wants(this)).map((q) => ({ x: q.x, z: q.z, mark: q.fresh(this) ? 'phụ?' : 'phụ!', who: { on: !!this.pos && !this.live && Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 40, x: q.x, y: (q.y ?? 0) + 0.2, z: q.z } }))); }
  places() { return [...super.places(), ...WILDS_C.map((q) => { const p = q.at(this), k = MOBS[(typeof q.foes === 'function' ? q.foes(this) : q.foes)[0][0]]; return { id: `ch4/quái/${q.id}`, name: WILD_NAMES[q.id] ?? q.id, sheet: k.sheet, tint: k.tint, x: p.x, z: p.z, note: 'Chương 4, quái có sẵn' }; })]; }

  update(dt, pos, out, busy) { super.update(dt, pos, out, busy); this.film.update(dt); this.eater.update(dt); if (this.eater.on) this.near = null; }
  run(dt, pos, out, busy, room, sail) {
    if (!g('mới')) this.migrate();
    if (this.fighting) this.press();
    if (stage() === AT.cổng && S.has_item(PASS) && !this.ch.gallery) to(AT.sổ);
    if (!this.ch.gallery) this.chains.update(dt, pos, out && !sail, room);
    if (!dt || busy || sail || this.live || this.ch.gallery) return;
    townTick(this, pos, dt, room); endTick(this, pos, dt, room, out);
  }
  /** Bản lưu trước Chương 4 đã đổi thư lấy giấy và đang trên đường sang Sông Gương: giấy nay phải có dấu trấn. */
  migrate() { s('mới', 1); if (step(5) > 1 && !zoneOpen(5) && !S.has_item(SEAL)) setStep(5, 1); }
  typed(code, free) {
    if (this.eater.key(code, free)) return true;
    if (code !== 'KeyF' || !free || !this.near) return false;
    this.h._sheathe_sword?.(false); this.act(); return true;
  }
  shade() {}
  /** Diễn cảnh phim ngoài trời thì cất Seraphina thật đi, trong cảnh có người đóng thay. */
  async play(at, f) { const p = this.ch.ch3.pal; p.a.hidden = true; if (p.deer) p.deer.hide(); try { return await this.film.play(at, f); } finally { p.a.hidden = false; } }
  done(n) { to(n); this.save(); }
  dispose() { super.dispose(); this.chains.dispose(); if (this.film.on) this.film.end(); if (this.eater.on) this.eater.stop(); for (const k in BARK) TALK[k].bark = BARK[k]; }
}
for (const k of ['mob', 'waves', 'fallen', 'press', 'carry', 'rot', 'frame', 'anim', 'say', 'ask', 'duel']) Chapter4.prototype[k] = Chapter3.prototype[k];
export { MQ4 };
