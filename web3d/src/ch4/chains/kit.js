// Khung chung của mười chuỗi nhiệm vụ phụ Chương 4 (kịch bản: docs/chapter4/06.Chuoi-nhiem-vu-phu.md): tiến độ, đồ nhặt được, quái có sẵn ngoài đồng.
// Luật của người chơi: trùm và quái đánh được, đồ vật nhặt được cả khi chưa nhận nhiệm vụ. Vì vậy chúng luôn ở đó, việc đã làm ghi vào bản lưu ("ch4/có/…"), người giao việc đọc lại mà nói khác đi.
import { Color, Dict, Rect2, Vector2, Vector3 } from '../../ch1/gd.js';
import { SaveManager as S } from '../../ch1/saveManager.js';
import { dist } from '../../map/actor.js';
import { MOBS, mobCfg } from '../../map/mobs.js';
import { shiftOf } from '../../map/spots.js';
import { AT, g, s, stage } from '../quest.js';

export const CHAIN = {
  bột: 'SQ_04_03_WHITE_FLOUR', kịch: 'SQ_04_04_LAST_PLAY', khoá: 'SQ_04_05_THREE_KEYS', ca: 'SQ_04_06_THREE_WATCHES', thép: 'SQ_04_07_STEEL_DOOR',
  rừng: 'SQ_04_08_WOOD_IN_THE_WALL', ngựa: 'SQ_04_09_RIDERLESS', mộ: 'SQ_04_10_TWELVE_COFFINS', giấy: 'SQ_04_11_PAPERS_OF_THE_GONE', nhà: 'SQ_04_12_THREE_CHILDREN',
};
/** Bước cuối của mọi chuỗi. */
export const DONE = 9;
export const at = (k) => S.stage(CHAIN[k]), end = (k) => (at(k) >= DONE && S.flag(`${CHAIN[k].slice(0, 8).toLowerCase()}_outcome`)) || '';
export const step = (k, n) => { S.set_stage(CHAIN[k], n); S.set_quest(CHAIN[k], n >= DONE ? 'COMPLETED' : 'ACTIVE'); };
export const close = (c, k, o, name, gold = 0) => { S.set_flag(`${CHAIN[k].slice(0, 8).toLowerCase()}_outcome`, o); step(k, DONE); if (gold) c.gold(gold); c.save(); c.h._toast(`Hoàn thành: ${name}`); };
/** Việc đã làm, đồ đã nhặt, dù nhận nhiệm vụ hay chưa. */
export const has = (id) => !!g(`có/${id}`), got = (id, v = 1) => s(`có/${id}`, v), count = (...l) => l.filter(has).length;
/** Sáu chuỗi đầu mở từ sáng hôm Lorcan biến mất, bốn chuỗi sau mở khi xong chương. */
export const early = () => stage() >= AT.sáng, late = () => stage() >= AT.xong;
export const city = (dx, dz, more) => (c) => ({ ...c.city(dx, dz), ...more });
export const K = 'Kael', SE = 'Seraphina';

/** Một món nhặt được: hiện từ lúc when cho tới khi nhặt. o: {piece, at, zone, text, item, toast, line, after, r, tip, ry, scale, solid}. */
export const pick = (id, o) => ({
  id, r: 2, tip: 0.8, goal: false, ...o, when: (c) => !has(id) && (o.when ?? early)(c),
  act: (c) => c.scene(async () => { got(id); c.sfx('clang', -18, 1.6); if (o.item) S.give_item(o.item); else if (o.toast) c.h._toast(typeof o.toast === 'function' ? o.toast() : o.toast); c.save(); if (o.line) await c.say(...[typeof o.line === 'function' ? o.line() : o.line].flat().map((t) => (Array.isArray(t) ? t : [K, t]))); await o.after?.(c); }),
});
/** Một chỗ xem được: text trên đầu, lines là lời thoại. */
export const look = (id, o) => ({ id, r: 2, tip: 1.2, goal: false, ...o, act: (c) => c.say(...[typeof o.lines === 'function' ? o.lines(c) : o.lines].flat().map((t) => (Array.isArray(t) ? t : [K, t]))) });
/** Chờ tới đêm (hay tới sáng). Trả về false nếu Kael không chờ. */
export async function till(c, hour, line, no = 'Lát nữa tôi quay lại.') { if (hour >= 19 === !!c.h._is_night) return true; if (!c.show && await c.ask(line, no) !== 0) return false; await c.black(() => c.h._set_clock(hour * 60)); return true; }
/** Đứa trẻ, người nhỏ: cả hình nhỏ đều đi, không bóp méo tỉ lệ. */
export const SMALL = 0.8;
export const fadeOut = (c, t = 0.5) => c.h.create_tween().tween_property(c.h._fade_rect, 'color:a', 1, t).finished;
export const fadeIn = (c, t = 0.7) => c.h.create_tween().tween_property(c.h._fade_rect, 'color:a', 0, t).finished;

const WAKE = 62, SLEEP = 84;
/**
 * Quái có sẵn ngoài đồng của các chuỗi. Mỗi nhóm: {id, at, when, foes: [[loài, dx, dz, thêm]…], chief: nhóm có trùm, aggro, clear(c): làm gì khi đánh tan}.
 * Kael tới gần thì dựng, đi xa thì cất (và lành lại). Đánh tan thì ghi "ch4/có/đánh <id>", không bao giờ ra lại.
 * zone: nhóm ở trong một phòng, khi ấy at trả về [x, z] tính từ giữa phòng, box là nửa bề rộng và nửa bề sâu chỗ đánh. Chương 3 dùng chung với kho và mã riêng (o).
 */
export class Wilds {
  constructor(c, list, o = {}) { this.c = c; this.tag = o.tag ?? 'ch4'; this.note = o.note ?? 'chương 4'; this.has = o.has ?? has; this.got = o.got ?? got; this.list = list.map((q) => ({ ...q, live: null })); }
  static beat(id) { return has(`đánh ${id}`); }
  spot(q) { if (q.zone) { const o = this.c.h.ZONE_OFFSETS[q.zone], [x, z] = q.at(this.c); return { x: o.x + x, z: o.z + z }; } const p = q.at(this.c), [dx, dz] = shiftOf(`${this.tag}/quái/${q.id}`); return { x: p.x + dx, z: p.z + dz }; }
  make(q) {
    const { c } = this, { h } = c, zone = q.zone ?? h._cur_zone, o = h.ZONE_OFFSETS[zone], p = this.spot(q);
    q.live = (typeof q.foes === 'function' ? q.foes(c) : q.foes).map(([kind, dx, dz, more = {}]) => {
      const k = MOBS[kind], w = q.zone ? { x: p.x + dx, z: p.z + dz } : c.land(p.x + dx, p.z + dz), y = q.zone ? 0 : c.ch.physics.groundAt(w.x, w.z, 3, 3) ?? 0, r = q.r ?? 9, b = q.box;
      const node = h._side._spawn_enemy(zone, this.note, new Dict({ ...mobCfg(k), aggro: q.aggro ?? k.aggro, leash: r + 4, bounds: b ? new Rect2(-b[0], -b[1], b[0] * 2, b[1] * 2) : new Rect2(p.x - o.x - r, p.z - o.z - r, r * 2, r * 2), ...more, ...(more.dye && { tint: new Color(...more.dye) }) }), new Vector3(w.x - o.x, y, w.z - o.z));
      node._dir = h._vec_to_dir8(new Vector2(-dx || 0.1, 1)); if (more.boss) node.boss = true;
      return { node, row: h._side._enemies.at(-1) };
    });
  }
  drop(q) { const list = this.c.h._side._enemies; for (const f of q.live ?? []) { const i = list.indexOf(f.row); if (i >= 0) list.splice(i, 1); f.node.queue_free(); } q.live = null; }
  update(pos, out, room) {
    const { c } = this, { h } = c, idle = !c.fighting && !c.live;
    for (const q of this.list) {
      const on = (q.zone ? room?.id === q.zone : out) && !this.has(`đánh ${q.id}`) && q.when(c);
      if (!on) { if (q.live) this.drop(q); continue; }
      const d = dist(this.spot(q), pos);
      if (!q.live) { if (d < WAKE && idle) this.make(q); else continue; } else if (d > SLEEP) { this.drop(q); continue; }
      let alive = 0;
      for (const f of q.live) {
        if (f.node.dead) continue; alive++; f.row.zone = h._cur_zone;
        const p = f.node.global_position, y = c.ch.physics.groundAt(p.x, p.z, p.y, 1.2); if (y !== null) f.node.position.y += y - p.y;
      }
      if (!alive && idle) { this.got(`đánh ${q.id}`); this.drop(q); c.save(); q.clear?.(c); }
    }
  }
  /** Cảnh phim đang diễn: quái có sẵn quanh đó không lọt vào khung hình. */
  veil(on) { for (const q of this.list) for (const f of q.live ?? []) if (!f.node.dead) f.node.visible = !on; }
  dispose() { for (const q of this.list) this.drop(q); }
}

export const clock = (c, hour) => { if (hour * 60 < c.h._minutes) c.h._set_clock(24 * 60 - 1); c.h._set_clock(hour * 60); };
/** Sang một chỗ ngoài phố sau màn đen, giờ hour, rồi diễn f ở đó. (dx, dz) cách tâm trấn; kael: chỗ Kael đứng, cách chỗ diễn. */
export async function go(c, dx, dz, hour, f) { const p = c.city(dx, dz); await c.carry(p.x, p.z, () => { if (hour !== null) clock(c, hour); }, true); await c.play(p, f); }
/** Cửa vào phòng id. */
export const door = (id, dx, dz, text, when = early, more = {}) => ({ id: `cửa ${id}`, at: city(dx, dz), when, r: 2.7, text, goal: false, act: (c) => c.enter(id), ...more });
export const exit = (id, x, z) => ({ id: `ra ${id}`, zone: id, at: [x, z], when: () => true, goal: false, r: 1.9, text: 'Ra ngoài', act: (c) => c.out(id) });
/** Đặt người a đứng ở (x, z) của cảnh, nhìn (dx, dz). */
export const put = (f, a, x, z, dx = 0, dz = 1) => { a.x = f.o.x + x; a.z = f.o.z + z; f.face(a, dx, dz); return a; };
export const inner = (c, zone) => c.rooms[zone].group.children[0].userData;
