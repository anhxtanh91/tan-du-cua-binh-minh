// Ngựa của Kael trong bản lưu, khoá horse/: list, cur (đang cưỡi con nào), feed, step (nhật ký), won (hạng cao nhất đã thắng ở từng trường đua), took (bầy nào đã bắt đầu đàn).
import { SaveManager } from '../ch1/saveManager.js';
import { GS } from '../ch1/gameState.js';
import { BRUSH, TIERS, TRACKS, TRAITS, NAMES } from './data.js';

export const g = (k, d = 0) => SaveManager.g(`horse/${k}`, d), s = (k, v) => SaveManager.s(`horse/${k}`, v);
export const stable = () => g('list', []);
export const current = () => stable().find((h) => h.id === g('cur', '')) ?? null;
export const save = () => s('list', [...stable()]);
export const find = (id) => stable().find((h) => h.id === id);
export const between = ([a, b]) => Math.round(a + Math.random() * (b - a));
export const pick = (l) => l[Math.floor(Math.random() * l.length)];

/** Ngựa mới bắt: chỉ số bây giờ và mức cao nhất luyện tới được. */
export function newHorse({ name, coat, speed, stam, trait = pick(Object.keys(TRAITS)), herd, lead = false, rare = false }) {
  const top = rare ? 100 : 98, more = () => 14 + Math.floor(Math.random() * 10);
  return { id: `n${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name: name ?? '', coat, speed, stam, maxSpeed: Math.min(top, speed + more()), maxStam: Math.min(top, stam + more()), bond: 10, trait, herd, ...(lead ? { lead } : {}), races: 0, wins: 0, ran: 0 };
}
export const freshNames = (n) => { const used = new Set(stable().map((h) => h.name)); return NAMES.filter((x) => !used.has(x)).sort(() => Math.random() - 0.5).slice(0, n); };
export function own(h) { s('list', [...stable(), h]); s('cur', h.id); }
/** Thả về đồng cỏ; con đầu đàn, con hiếm thì về lại chỗ cũ, sau này bắt lại được. */
export function release(id) { const h = find(id); if (h?.lead) s(`took/${h.herd}`, false); s('list', stable().filter((h) => h.id !== id)); if (g('cur', '') === id) s('cur', stable()[0]?.id ?? ''); }
/** Thêm thân thiết; trả về số thực cộng được. */
export function addBond(h, n) { const b = h.bond; h.bond = Math.max(0, Math.min(100, b + n * (n > 0 ? TRAITS[h.trait]?.bond ?? 1 : 1))); save(); return Math.round(h.bond) - Math.round(b); }
/** Luyện một chỉ số ('speed' hoặc 'stam') tới mức trần của con ngựa. */
export function train(h, k, n) { const top = h[k === 'speed' ? 'maxSpeed' : 'maxStam'], was = h[k]; h[k] = Math.min(top, h[k] + n); save(); return Math.floor(h[k]) - Math.floor(was); }
export const feed = (k) => g(`feed/${k}`, 0), addFeed = (k, n) => s(`feed/${k}`, Math.max(0, feed(k) + n));
/** Mỗi con ăn no sau ba lần một ngày. */
export function feedsLeft(h) { return h.ate?.day === GS.day ? Math.max(0, 3 - h.ate.n) : 3; }
export function ateOne(h) { h.ate = { day: GS.day, n: 3 - feedsLeft(h) + 1 }; save(); }
/** Chải lông: còn mấy lần trong ngày. */
export const brushLeft = (h) => Math.max(0, BRUSH.day - (h.care?.day === GS.day ? h.care.n : 0));
export function brush(h) { h.care = { day: GS.day, n: BRUSH.day - brushLeft(h) + 1 }; return addBond(h, BRUSH.bond); }
export const wonAt = (id) => g(`won/${id}`, 0);
export const champion = () => TRACKS.every((t) => wonAt(t.id) >= TIERS.length);

/** Nhật ký: chuỗi "Vó Ngựa Bình Minh". */
export const TALE = 'Vó Ngựa Bình Minh';
export function horseQuest() {
  if (!g('step') && !stable().length) return null;
  if (!stable().length) return { name: TALE, text: 'Bắt một con ngựa hoang. Bầy gần nhất gặm cỏ trên Đồi Cỏ phía bắc Peacehaven. Đi nhẹ, đứng im khi chúng ngẩng đầu, lại sát rồi nhảy lên lưng.' };
  const wins = TRACKS.map((t) => `${t.name} (${t.where}): ${wonAt(t.id) ? `đã thắng ${TIERS[wonAt(t.id) - 1].name}` : 'chưa thắng'}`);
  if (champion()) return { name: TALE, done: true, text: 'Kael đã vô địch cả bốn trường đua của lục địa.' };
  return { name: TALE, text: `${wins.join('\n')}` };
}
