// Trùm ngoài đồng (số liệu: BOSSES trong map/realm.js). Đứng sẵn ở hang ổ, Kael tới gần thì đánh, bỏ chạy xa thì trùm về chỗ và hồi máu.
// Hạ rồi thì không sống lại (cờ wild_<mã>), quân canh hang ổ đó cũng thôi quay lại (worldMap.js).
import { Color, Node3D, Rect2, Vector2, Vector2i, Vector3, load } from './gd.js';
import { Boss } from './boss.js';
import { SaveManager } from './saveManager.js';
import { GS } from './gameState.js';
import { BOSSES, LAIRS } from '../map/realm.js';
import { spot } from '../map/spots.js';

const SEE = 62, WAKE = 9;
export const beaten = (id) => !!SaveManager.flag(`wild_${id}`);
/** Hang ổ này đã mất trùm chưa (hang không có trùm thì không bao giờ). */
export const quiet = (lair) => BOSSES.some((b) => b.lair === lair && beaten(b.id));
const rgb = (l, a = 1) => new Color(l[0], l[1], l[2], a);

/** Trùm phụ / trùm ngoài đồng: dùng bảng boss_hd8 12×24 (đủ 8 hướng idle / đi / đánh + khung xương riêng cho từng trùm). */
class Foe extends Boss {
  setup(h) {
    super.setup(h);
    if (this.boss_id) {
      const p8 = `res://assets/boss_hd8/${this.boss_id}.png`;
      this._tex8 = load(p8);
      Object.assign(this._spr, { texture: this._tex8, hframes: 12, vframes: 24, offset: new Vector2(0, 33), flip_h: false });
      this._set_frame('idle', 0);
      return;
    }
    if (!this.sheet) return;
    this._base_tex = load(`res://assets/anim8/${this.sheet}.png`);
    const atkPath = `res://assets/boss_atk/${this.sheet}.png`;
    this._atk_tex = load(atkPath);
    Object.assign(this._spr, { texture: this._base_tex, hframes: 12, vframes: 16, offset: new Vector2(0, 27) });
    this._set_frame('idle', 0);
  }
  /** Ưu tiên bảng boss_hd8 12×24 (8 hướng idle / walk / attack riêng); rơi về anim8 + boss_atk nếu chưa có. */
  _set_frame(kind, i) {
    if (this._tex8 != null) { super._set_frame(kind, i); return; }
    if (!this.sheet) { super._set_frame(kind, i); return; }
    const p = this.host._player.position, g = this.global_position, v = new Vector2(p.x - g.x, p.z - g.z);
    const dir = this.active ? this.host._vec_to_dir8(v) : 0;
    const attacking = kind !== 'idle' && this._atk_tex != null;
    if (attacking) {
      if (this._spr.texture !== this._atk_tex) { this._spr.texture = this._atk_tex; this._spr.hframes = 12; this._spr.vframes = 8; }
      const col = kind === 'slam' ? [1, 4, 6, 9][i % 4] : [2, 4, 6, 8][i % 4];
      this._spr.frame_coords = new Vector2i(col, dir);
      this._spr.position.y = kind === 'slam' && i === 1 ? 0.2 : 0;
    } else {
      if (this._spr.texture !== this._base_tex) { this._spr.texture = this._base_tex; this._spr.hframes = 12; this._spr.vframes = 16; }
      const run = this.active && v.length() > 1.8;
      this._spr.frame_coords = new Vector2i(Math.floor(this._anim_t * (run ? 13 : 8)) % 12, dir + (run ? 8 : 0));
      this._spr.position.y = 0;
    }
  }
  tick(dt) {
    if (this._tex8 != null || this.sheet) this._spr.flip_h = false;
    super.tick(dt);
    if (!this.active) return;
    if (this._tex8 != null) { this._spr.flip_h = false; return; }
    if (this.sheet) this._spr.flip_h = false;
    const m = this._spr.modulate, [r, g, b] = this.tint;
    this._spr.modulate = new Color(m.r * r * 1.1, m.g * g * 1.1, m.b * b * 1.1, m.a);
  }
  /** Đứng chờ trong hang (8 hướng idle nhẹ nhàng). */
  idle(dt) {
    this._anim_t += dt;
    this._moving = false;
    if (this._tex8 != null) {
      this._dir8 = 0;
      this._set_frame('idle', Math.floor(this._anim_t * 7));
      this._spr.modulate = Color.WHITE.copy();
      return;
    }
    this._set_frame('idle', Math.floor(this._anim_t * 7));
    this._spr.modulate = rgb(this.tint);
  }
}

export class WildBosses {
  constructor(host) {
    this.h = host;
    this.list = BOSSES.map((c) => { const l = LAIRS.find((q) => q.id === c.lair), [dx, dz] = c.at ?? [0, 0]; return { c, R: l.R, base: { x: l.x + dx, z: l.z + dz }, x: l.x + dx, z: l.z + dz, foe: null, state: 'xa' }; });
  }
  /** Chỗ trùm đứng, F2 dời được (map/spots.js); đang có mặt thì cất đi để ra lại ở chỗ mới. */
  places() { return this.list.map(({ c, base }) => ({ id: `trùm/${c.id}`, name: c.who ?? c.name, sheet: c.sheet ?? 'knight', tint: c.tint, big: c.sheet ? c.px / 0.035 : 1.4, x: base.x, z: base.z, note: 'trùm ngoài đồng' })); }
  resettle() { for (const e of this.list) { const p = spot(`trùm/${e.c.id}`, e.base.x, e.base.z); if (p.x === e.x && p.z === e.z) continue; if (e.state !== 'xa') this.drop(e); Object.assign(e, p); } }
  make(e) {
    const { c, R } = e, b = new Foe(), root = e.root = new Node3D(), w = R + 5;
    root.position = new Vector3(e.x, 0, e.z);
    this.h._zone_roots.village.add_child(root);
    const hdPx = c.id === 'rang_bang' ? 0.044 : c.id === 'brakk' ? 0.036 : c.id === 'co_thu' || c.id === 'thach_tuong' ? 0.044 : 0.039;
    Object.assign(b, {
      boss_id: c.id, sheet: c.sheet, tint: c.tint, pace: c.speed, max_hp: c.hp, hp: c.hp, boss_name: c.name, px: hdPx, dmg_mult: c.dmg, enrage_toast: c.mad, aura_color: rgb(c.glow), orb_albedo: rgb(c.orb), burst_color: rgb(c.glow), spike_modulate: rgb(c.spike ?? c.glow),
      min_x: -w, max_x: w, min_z: -w, max_z: w, hazard_clamp: new Rect2(-w - 6, -w - 6, 2 * w + 12, 2 * w + 12), orb_bounds: w + 8, home_pos: new Vector3(0, 0, 0), hit_range: 2.3 + (hdPx > 0.04 ? 0.4 : 0), sweep_radius: 2.6,
    });
    b.spared = !!c.spare;
    b.gore = c.gore ?? 'máu';
    if (c.art) { b.tex_dir = `res://assets/${c.art}`; b.offset_y = c.offset; } else b.tex_dir = '';
    root.add_child(b);
    b.setup(this.h);
    b.player_down.connect(() => this.down(e));
    b.defeated.connect(() => this.won(e));
    e.foe = b; e.state = 'chờ';
  }
  drop(e) { if (this.h._side.boss === e.foe) this.h._side.boss = null; e.foe?._show_bar(false); e.root?.queue_free(); e.foe = e.root = null; e.state = 'xa'; }

  update(dt, pos, out) {
    for (const e of this.list) {
      const d = Math.hypot(pos.x - e.x, pos.z - e.z);
      if (e.state === 'xa') { if (out && d < SEE && !beaten(e.c.id)) this.make(e); continue; }
      if (e.state === 'chờ') {
        if (!out || d > SEE + 8) { this.drop(e); continue; }
        e.foe.idle(dt);
        // vừa gục ở đây thì phải lùi hẳn ra rồi mới vào lại được
        if (e.wary) { if (d > e.R + 6) e.wary = false; } else if (d < WAKE + (e.R > 18 ? 2 : 0) && !this.h._side.boss && !this.h._cinematic_lock && !this.h._hud.is_busy()) this.fight(e);
      } else if (e.state === 'đánh' && (!out || d > e.R + 24)) { this.h._toast(`Bạn đã thoát khỏi ${e.c.who ?? e.c.name}. Hắn sẽ hồi sức.`); this.drop(e); }
    }
  }
  async fight(e) {
    const { h } = this, p = h._player.position;
    e.state = 'giáp mặt'; e.back = { x: p.x, z: p.z };
    if (e.c.say) { h._cinematic_lock = true; await h._say([[e.c.who, e.c.say]]); h._cinematic_lock = false; }
    if (!e.foe) return;
    h._play_sfx('horn', -4, 0.7);
    h._toast(`Trùm: ${e.c.name}`);
    h._side.boss = e.foe; e.state = 'đánh';
    e.foe.start();
  }
  async down(e) {
    const { h } = this;
    h._cinematic_lock = true;
    h._play_sfx('hiss', -2, 0.5);
    h._flash(new Color(0.25, 0, 0.08, 0.92), 1.2);
    await h.get_tree().create_timer(0.8).timeout;
    await h._say([['Kael', 'Chưa... ta chưa thể gục ở đây được.']]);
    h._p_hp = h._p_max_hp; h._p_st = h._p_max_st;
    // lùi ra ngoài hang theo hướng đã đi vào
    const l = Math.hypot(e.back.x - e.x, e.back.z - e.z) || 1, ph = h._player.physics, q = { ...e.back, y: 0.1 };
    // hang sát biển, sát vách thì chỉ lùi tới chỗ còn đứng được
    for (let r = e.R + 3; r > l; r -= 1) {
      const x = e.x + ((e.back.x - e.x) * r) / l, z = e.z + ((e.back.z - e.z) * r) / l, y = ph.groundAt(x, z, 14, 20), keep = ph.curY;
      if (y === null || y < -0.5) continue;
      ph.curY = y; const shut = ph.blocked({ x, y: z }); ph.curY = keep;
      if (!shut) { Object.assign(q, { x, y: y + 0.1, z }); break; }
    }
    h._player.position = new Vector3(q.x, q.y, q.z);
    h._player.velocity = new Vector3(0, 0, 0);
    this.drop(e); this.make(e); e.wary = true;
    h._cinematic_lock = false;
  }
  async won(e) {
    const { h } = this, { c } = e, [gold, potion, extra] = c.win;
    e.state = 'chết';
    SaveManager.set_flag(`wild_${c.id}`, true);
    h._side.boss = null;
    if (c.spare) h._cinematic_lock = true;
    await e.foe.play_death();
    if (c.spare) {
      const { x, z } = e.foe.global_position;
      e.left = { x, z }; // còn sống: từ giờ đứng ở đây (realmLife.js)
      // chủ đã chịu thua thì đám tay chân quanh đó cũng thôi đánh
      for (const { node: n } of h._side._enemies) if (n.visible && !n.dead && !(n._dying > 0) && Math.hypot(n.global_position.x - e.x, n.global_position.z - e.z) < e.R + 14) { n._dying = 0.5; n._bar.root.visible = false; }
    }
    this.drop(e); e.state = 'xa';
    SaveManager.add_gold(gold);
    GS.items.potion = Number(GS.items.potion) + potion;
    if (extra === 'forge') SaveManager.s('ch01_side/forge_lvl', Number(SaveManager.g('ch01_side/forge_lvl', 0)) + 1);
    h._p_hp = Math.max(h._p_hp, 40);
    if (c.spare) { await h._say(c.spare.yield.map((t) => [c.who, t])); h._cinematic_lock = false; }
    h._toast(`${c.spare ? `${c.who} chịu thua` : `Đã hạ ${c.who ?? c.name}`}! +${gold} vàng, +${potion} bình máu${extra ? ', vũ khí mạnh thêm (+3 sát thương)' : ''}`);
    h._sync_hud();
  }
  dispose() { for (const e of this.list) if (e.foe) this.drop(e); }
}
