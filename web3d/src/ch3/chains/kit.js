// Khung chung của mười chuỗi nhiệm vụ phụ Chương 3 (kịch bản: docs/chapter3/05.Chuoi-nhiem-vu-phu.md). Cùng khuôn với mười chuỗi của Chương 4 (ch4/chains/kit.js), bản lưu riêng "ch3/có/…".
// Luật của người chơi: trùm và quái đánh được, đồ vật nhặt được cả khi chưa nhận nhiệm vụ. Việc đã làm được tính, người giao nói khác đi.
import { SaveManager as S } from '../../ch1/saveManager.js';
import { Wilds as Wilds4, clock } from '../../ch4/chains/kit.js';
import { AT, g, opened3, s, stage } from '../quest.js';

export { SMALL, clock, fadeIn, fadeOut, inner, look, put, till } from '../../ch4/chains/kit.js';
export const CHAIN = {
  bóng: 'SQ_03_04_CUT_SHADOW', trà: 'SQ_03_05_TWO_CUPS', sách: 'SQ_03_06_SCRAPED_PAGE', lợn: 'SQ_03_07_OLD_BOAR', đường: 'SQ_03_08_ASKING_THE_WAY',
  hạt: 'SQ_03_09_BLACK_GRAIN', trống: 'SQ_03_10_SILVER_BREATH', cung: 'SQ_03_11_EMPTY_SLEEVE', lá: 'SQ_03_12_TALKING_LEAVES', màu: 'SQ_03_13_MOTHERS_COLOUR',
};
/** Bước cuối của mọi chuỗi. */
export const DONE = 9, K = 'Kael', SE = 'Seraphina';
const flag = (k) => `${CHAIN[k].slice(0, 8).toLowerCase()}_outcome`;
export const at = (k) => S.stage(CHAIN[k]), end = (k) => (at(k) >= DONE && S.flag(flag(k))) || '';
export const step = (k, n) => { S.set_stage(CHAIN[k], n); S.set_quest(CHAIN[k], n >= DONE ? 'COMPLETED' : 'ACTIVE'); };
export const close = (c, k, o, name, gold = 0) => { S.set_flag(flag(k), o); got(`ngày ${k}`, day(c)); step(k, DONE); if (gold) c.gold(gold); c.save(); c.h._toast(`Hoàn thành: ${name}`); };
/** Việc đã làm, đồ đã nhặt, dù nhận nhiệm vụ hay chưa. */
export const has = (id) => !!g(`có/${id}`), got = (id, v = 1) => s(`có/${id}`, v), val = (id, d = 0) => g(`có/${id}`, d), count = (...l) => l.filter(has).length, beat = (id) => has(`đánh ${id}`);
export const day = (c) => c.h._side?._day?.() ?? 0;
/** Đêm giữ cầu thì mọi chuỗi tạm dừng. */
const calm = () => ![AT.họp, AT.cầu].includes(stage());
/** Chuỗi 1 tới 5 mở khi vào được Sylvalen, chuỗi 6 khi tới Làng Lúa Vàng, chuỗi 8 tới 10 sau trận giữ cầu, chuỗi 7 khi Seraphina đã đi cùng. */
export const early = () => stage() >= AT.thành && calm(), farm = () => opened3() && calm(), late = () => stage() >= AT.sáng, sera = () => stage() >= AT.xong;
export const city = (dx, dz, more) => (c) => ({ ...c.city(dx, dz), ...more }), spot = (x, z, more) => () => ({ x, z, ...more });
export const tell = (c, who, ...l) => c.say(...l.map((t) => [who, t]));

/** Một món nhặt được: hiện từ lúc when cho tới khi nhặt. o: {piece, at, zone, text, toast, line, after, r, tip, ry, scale}. block(c): câu Kael nói nếu chưa lấy được. */
export const pick = (id, o) => ({
  id, r: 2, tip: 0.8, goal: false, ...o, when: (c) => !has(id) && (o.when ?? early)(c),
  act: (c) => c.scene(async () => { const no = o.block?.(c); if (no) return c.say([K, no]); got(id); c.sfx('clang', -18, 1.6); if (o.toast) c.h._toast(typeof o.toast === 'function' ? o.toast() : o.toast); c.save(); if (o.line) await c.say(...[typeof o.line === 'function' ? o.line(c) : o.line].flat().map((t) => (Array.isArray(t) ? t : [K, t]))); await o.after?.(c); }),
});
/** Sang chỗ {x, z} trên bản đồ sau màn đen, giờ hour, rồi diễn f ở đó. */
export async function go(c, p, hour, f) { await c.carry(p.x, p.z, () => { if (hour !== null) clock(c, hour); }, true); await c.play(p, f); }
/** Cửa vào phòng id. */
export const door = (id, dx, dz, text, when = early, more = {}) => ({ id: `cửa ${id}`, at: city(dx, dz), when, r: 2.6, text, goal: false, act: (c) => c.enter(id), ...more });
export const exit = (id, x, z) => ({ id: `ra ${id}`, zone: id, at: [x, z], when: () => true, goal: false, r: 1.9, text: 'Ra ngoài', act: (c) => c.out(id) });
export class Wilds extends Wilds4 { constructor(c, list) { super(c, list, { tag: 'ch3', note: 'chương 3', has, got }); } }
