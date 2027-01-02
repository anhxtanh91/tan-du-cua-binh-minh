// Chương 3 "Lá Bạc Trong Sương" trên bản đồ lớn. Khung đặt người, vật, dàn cảnh dùng chung với Chương 2 (ch2/chapter2.js); ở đây chỉ có phần riêng:
// mốc chỗ đứng theo thành Sylvalen, người của làng có vai trong truyện, thả quái theo đợt, và trận giữ cầu (battle.js).
import { Dict, Rect2, Vector2, Vector3 } from '../ch1/gd.js';
import { SaveManager as S } from '../ch1/saveManager.js';
import { Chapter2 } from '../ch2/chapter2.js';
import { dist } from '../map/actor.js';
import { MOBS, mobCfg } from '../map/mobs.js';
import { setStep, step } from '../map/roads.js';
import { TALK } from '../sylvalen/people.js';
import { Arrows } from './arrows.js';
import { Battle } from './battle.js';
import { COURT_CAST, COURT_PIECE, COURT_THINGS, courtTick, gossip } from './court.js';
import { OPEN_CAST, OPEN_PIECE, OPEN_THINGS, hosts, openTick } from './opening.js';
import { GARDEN_CAST, GARDEN_NAMES, GARDEN_PIECE, GARDEN_THINGS, gardenTick } from './garden.js';
import { CAST_C, ChainTick, NAMES_C, PIECEC, ROOMSC, SHEETS_C, THINGS_C, doorC, outName, rumours, signC, wildSpots } from './chains/index.js';
import { Companion } from './companion.js';
import { Film } from './film.js';
import { AT, BRIDGE, chose, g, opened3, s, sat, stage } from './quest.js';
import { ROOMS3 } from './rooms.js';

export const CH3_SHEETS = ['seraphina', 'elf_king', 'elf_king_old', 'oriel', 'maelor', 'aelion', 'walker', 'porter', 'faelar', 'farmer', 'hanna', 'kid', 'boy2', 'grandma', 'lady', ...SHEETS_C];
const NAMES = { eiran: 'Eiran, người bán Elf', sera: 'Seraphina (nhóm trinh sát)', taniel: 'Taniel', lioren: 'Lioren', bertram: 'Bertram', l1: 'Người đốn củi 1', l2: 'Người đốn củi 2', l3: 'Người đốn củi 3', l4: 'Bé ở trại đốn củi', wife: 'Vợ Bertram', mother: 'Người mẹ Elf', girl: 'Con gái Oriel', farewell: 'Seraphina ở cổng đông', ...GARDEN_NAMES, ...NAMES_C };
const BARK = Object.fromEntries(['dân', 'nàng', 'tuần', 'quý'].map((k) => [k, TALK[k].bark]));

export class Chapter3 extends Chapter2 {
  constructor(ch) {
    super(ch, { tag: 'ch3', note: 'Chương 3', names: NAMES, main: [...OPEN_CAST, ...COURT_CAST], side: [...GARDEN_CAST, ...CAST_C], things: [...OPEN_THINGS, ...COURT_THINGS, ...GARDEN_THINGS, ...THINGS_C], pieces: { ...OPEN_PIECE, ...COURT_PIECE, ...GARDEN_PIECE, ...PIECEC }, rooms: { ...ROOMS3, ...ROOMSC } });
    this.arrows = new Arrows(ch.scene);
    this.battle = new Battle(this); this.pal = new Companion(this); this.film = new Film(this, { fixed: true }); this.chains = new ChainTick(this); this.inside = [];
  }
  opened() { return opened3(); }

  // ------------------------------------------------------------ chỗ đứng
  anchor() { const t = this.elf = this.ch.map.towns.find((q) => q.id === 'sylvalen') ?? { x: -15, z: -783 }; return [t.x, t.z].join(); }
  /** Cách tâm thành Sylvalen dx mét về đông, dz mét về nam. */
  city(dx, dz) { if (!this.elf) this.anchor(); return { x: this.elf.x + dx, z: this.elf.z + dz }; }
  door(zone) { return doorC(this, zone) ?? (zone === 'elf_library' ? this.city(-45.5, -75.6) : this.city(34.5, -73.1)); }
  /** Kael ra khỏi phòng zone, đứng trước cửa. */
  out(zone) { const p = this.door(zone); return this.leave({ x: p.x, z: p.z + 0.7 }, outName[zone] ?? 'Sylvalen'); }
  sign() { return [stage(), ...['pip', 'scout', 'camp', 'memory', 'moss'].map(chose), step(4), g('taniel'), ...['cây', 'tên', 'vườn'].map(sat), ...['theron', 'faelar', 'torn', 'postClear'].map((k) => g(k)), signC(this), this.key].join(); }
  build(sign) { super.build(sign); this.furnish(); const n = gossip(), r = n ? rumours() : {}; for (const k in BARK) TALK[k].bark = [...(n?.[k] ?? BARK[k]), ...(r[k] ?? [])]; }
  places() { return [...super.places(), ...wildSpots(this)]; }

  // ------------------------------------------------------------ người của làng
  folk(name) { return (this.known ??= {})[name] ??= this.ch.realm.folk.find((a) => a.name === name); }
  guests() { return this.opened() ? hosts(this) : []; }
  /** Người đã bỏ đi hay đã chết: cất hẳn khỏi bản đồ. */
  gone(name) { const a = this.folk(name); if (a && a.x < 1e5) { a.x = a.z = 1e6; a.home = { x: 1e6, z: 1e6 }; a.ends = null; a.goal = null; } }

  // ------------------------------------------------------------ mỗi khung hình
  update(dt, pos, out, busy) { super.update(dt, pos, out, busy); this.arrows.update(dt); this.battle.update(dt, pos); this.pal.update(dt, pos, out, busy); this.film.update(dt); this.chains.pose(); if (this.battle.on) this.near = null; }
  run(dt, pos, out, busy, room, sail) {
    if (!g('mới')) this.migrate();
    if (chose('pip') === 'NAMED') this.gone('Thợ gặt Wim');
    if (chose('moss') === 'BARRED' && stage() > AT.cầu) { this.gone('Ông Cador'); this.gone('Thợ săn Merrin'); }
    if (this.fighting) this.press();
    if (!this.ch.gallery) this.chains.update(dt, pos, out && !sail, room);
    if (!dt || busy || sail) return;
    openTick(this, pos, dt, out); courtTick(this, pos, dt, room); gardenTick(this, pos, dt, out);
    if (room?.id === BRIDGE && !this.battle.on && !this.live && !this.ch.gallery) this.battle.start();
  }
  /** Bản lưu cũ đang làm nhiệm vụ đường số 5 theo kiểu trước Chương 3: bỏ hai bước đầu (ấn bị cướp, gặp sứ giả). */
  migrate() { s('mới', 1); const k = step(5); if (k > 0) setStep(5, Math.max(0, k - 2)); }
  typed(code, free) {
    if (this.battle.on) return this.battle.key(code, free);
    if (code !== 'KeyF' || !free || !this.near) return false;
    this.h._sheathe_sword?.(false); this.act(); return true;
  }
  shade() { /* sương của Blackmist là các dải sương ở ranh giới (map/gates.js) */ }

  // ------------------------------------------------------------ đánh nhau ngoài trời
  /** Thả một con quái loài kind ở (x, z) trên bản đồ. */
  mob(kind, x, z, more = {}) {
    const h = this.h, zone = h._cur_zone, o = h.ZONE_OFFSETS[zone], k = MOBS[kind], p = this.land(x, z), y = this.ch.physics.groundAt(p.x, p.z, 3, 3) ?? 0;
    const node = h._side._spawn_enemy(zone, 'chương 3', new Dict({ ...mobCfg(k), aggro: 60, leash: 90, bounds: new Rect2(x - o.x - 40, z - o.z - 40, 80, 80), ...more }), new Vector3(p.x - o.x, y, p.z - o.z));
    node._dir = h._vec_to_dir8(new Vector2(this.pos.x - x, this.pos.z - z));
    this.foes.push({ node, row: h._side._enemies.at(-1) });
    return node;
  }
  // show: đang xem lại cảnh phim (gallery.js) {ans: câu Kael chọn, fast: đang tua}
  anim(dur, f) { return super.anim(this.show?.fast ? 0.001 : dur, f); }
  async say(...l) { if (!this.show?.fast) await super.say(...l); }
  async ask(...o) { if (!this.show) return super.ask(...o); const i = Math.min(this.show.ans, o.length - 1); await this.say(['Kael', o[i]]); return i; }
  /** Đang xem lại cảnh phim thì coi như đã thắng. */
  async duel(id, o) { return this.show ? true : super.duel(id, o); }
  frame() { return this.h.get_tree().process_frame; }
  /** Đánh lần lượt từng đợt quái ([[loại, x, z]…]). Trả về false nếu Kael bỏ chạy xa quá r mét khỏi at. Gục thì đánh lại đợt đang dở. shot: đồng đội bắn đỡ, gọi mỗi khung hình. */
  async waves(list, at, r = 45, shot = null) {
    if (this.show) return true;      // đang xem lại cảnh phim (gallery.js): bỏ qua phần đánh nhau
    const { h } = this, lock = h._cinematic_lock; this.fighting = true; h._cinematic_lock = false;
    try {
      for (let i = 0; i < list.length; i++) {
        this.clear(); for (const q of list[i]) this.mob(...q);
        h._play_sfx('horn', -14, 0.7);
        while (this.alive) {
          await this.frame(); if (!this.ch.host) return false;
          shot?.(this.foes.filter((f) => !f.node.dead && f.node._dying <= 0).map((f) => f.node));
          if (dist(h._player.position, at) > r) { this.clear(); return false; }
          if (h._p_hp <= 1) { await this.fallen(); i--; break; }
        }
      }
      return true;
    } finally { this.fighting = false; h._cinematic_lock = lock; this.clear(); }
  }
  /** Kael gục: đứng dậy với đầy máu. */
  async fallen(line = 'Chưa... ta chưa thể gục ở đây được.') {
    const { h } = this, lock = h._cinematic_lock; h._cinematic_lock = true; this.clear();
    h._play_sfx('hiss', -2, 0.5); await h.create_tween().tween_property(h._fade_rect, 'color:a', 1, 0.6).finished;
    h._p_hp = h._p_max_hp; h._p_st = h._p_max_st; h._sync_hud();
    await h._say([['Kael', line]]);
    await h.create_tween().tween_property(h._fade_rect, 'color:a', 0, 0.6).finished; h._cinematic_lock = lock;
  }
  /** Đang đánh theo đợt thì không bắt chuyện. */
  press() { this.near = null; }
  /** Dời Kael tới (x, z) trên bản đồ sau màn đen, chờ khu ấy dựng xong; f: việc làm lúc màn hình còn đen. */
  async carry(x, z, f, always = false) {
    if (this.show && !always) return;
    const { h, ch } = this, p = h._player, fade = (a, t) => h.create_tween().tween_property(h._fade_rect, 'color:a', a, t).finished;
    await fade(1, 0.6); if (ch.horses.riding.on) ch.horses.riding.dismount(true);
    if (!h.OUTDOOR_ZONES.includes(h._cur_zone)) await h._enter_zone('village', new Vector3(x, 0.1, z), false);
    const to = this.land(x, z);
    p.position.x = x; p.position.z = z; p.position.y = 0.3; ch.map.stream(p.position, 400);
    for (let i = 0; i < (always ? 40 : 600) && !ch.towns.list.some((t) => t.ready && Math.hypot(t.group.position.x - x, t.group.position.z - z) < 160); i++) await this.frame();
    Object.assign(to, this.land(x, z)); p.position.x = to.x; p.position.z = to.z; p.position.y = (ch.physics.groundAt(to.x, to.z, 3, 4) ?? 0) + 0.05; p.velocity.x = p.velocity.y = p.velocity.z = 0;
    h._cur_zone = h._safe_zone = 'village'; h._safe_floor = p.position.copy(); h._update_view(true);
    h._cam_target = h._compute_cam_desired(); h._cam.position.x = h._cam_target.x + h._cam_offset.x; h._cam.position.y = h._cam_target.y + h._cam_offset.y; h._cam.position.z = h._cam_target.z + h._cam_offset.z;
    f?.(); await fade(0, 0.8);
  }
  rot(n) { S.s('kael_status/rot_corruption', Math.min(100, S.g('kael_status/rot_corruption', 0) + n)); this.h._sync_hud(); }
  /** Diễn một cảnh phim của các chuỗi phụ: cất Seraphina thật đi, trong cảnh có người đóng thay. */
  async play(at, f) { const p = this.pal; p.a.hidden = true; p.deer?.hide(); this.film.moon = true; this.chains.wilds.veil(true); try { return await this.film.play(at, f); } finally { p.a.hidden = false; this.film.moon = false; this.chains.wilds.veil(false); } }
  dispose() { super.dispose(); this.chains.dispose(); if (this.film.on) this.film.end(); this.battle.dispose(); this.pal.dispose(); for (const k in BARK) TALK[k].bark = BARK[k]; }
}
