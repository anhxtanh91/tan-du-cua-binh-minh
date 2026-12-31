// Trận Kẻ Ăn Tên ở hầm Toà Thị Chính: giáp kín thì kiếm không ăn. Kael gọi tên một người đã mất (phím T), bóng người ấy giằng giáp ra, lúc đó mới đánh được.
// Ai còn người thân đang nhớ thì giằng lâu hơn. Gọi hết tên thì phải chờ, rồi mới gọi lại được. Màn hình chỉ có danh sách tên, không báo thời gian.
import { Color, Node3D, Rect2, Vector3 } from '../ch1/gd.js';
import { Foe } from '../ch1/wildBoss.js';
import { Actor } from '../map/actor.js';
import { names, old, pulled } from './quest.js';

const HOLD = 2.8, HOLD_STRONG = 4.4, GAPE = 2.4, REST = 7;      // giây bóng giữ chặt, giây giáp còn hở sau đó, giây chờ khi đã gọi hết tên
const VIOLET = [0.55, 0.36, 1];

class NameEater extends Foe {
  open = 0; root_t = 0;
  take_hit(dmg, ranged = false) {
    if (!this.active || this._state === 'enrage') return false;
    if (this.open <= 0) {
      const p = this.host._player.position, m = this.global_position; if (!ranged && Math.hypot(p.x - m.x, p.z - m.z) > this.hit_range) return false;
      this.host._play_sfx('clang', -5, 1.5); this.host._spawn_hit_burst_3d(new Vector3(m.x, m.y + 1.1, m.z + 0.3), new Color(1.4, 1.35, 1.2), 1.6, new Color(0.9, 0.88, 0.8), 7); this.on_clang?.(); return false;
    }
    // hạ gần hết máu: chưa chết ngay, ba tộc cùng giữ nó lại cho nhát cuối
    if (this.hp - dmg <= 0 && !this.held) { this.held = true; dmg = Math.max(0, this.hp - 1); const ok = super.take_hit(dmg, ranged); this.on_last?.(); return ok; }
    return super.take_hit(dmg, ranged);
  }
  tick(dt) { if (this.open > 0) this.open -= dt; super.tick(dt); if (this.active && !(this._hurt_t > 0)) this._spr.modulate = this.open > 0 ? new Color(1.5, 1.4, 1.9) : new Color(0.95, 0.93, 1); }
  reset_fight() { super.reset_fight(); this.open = this.root_t = 0; this.held = false; }
}

const CSS = `#eat { position: absolute; right: 9px; top: 62px; text-align: right; font-size: 8px; line-height: 12px; color: #e9e2cf; pointer-events: none; } #eat b { font-weight: 600; color: #cdbcff; } #eat .off { text-decoration: line-through; opacity: .42; } #eat .now { color: #fff; } #eat .now::before { content: "▸ "; color: #cdbcff; }
#ui:has(#eat.on) #ui-obj, #c1:has(#eat.on) #c1-map, #c1:has(#eat.on) #c1-clock { display: none; }`;

export class EaterFight {
  constructor(c) { this.c = c; this.h = c.h; this.on = false; this.shades = []; }
  hud() {
    if (!document.getElementById('eat-css')) { const st = document.createElement('style'); st.id = 'eat-css'; st.textContent = CSS; document.head.append(st); }
    if (!this.el) { this.el = document.createElement('div'); this.el.id = 'eat'; this.el.className = 'on'; this.c.ch.hud.el.append(this.el); }
    const next = this.list.findIndex((q) => !q.used); this.el.innerHTML = `<b>T: gọi tên</b>${this.list.map((q, i) => `<div class="${q.used ? 'off' : i === next ? 'now' : ''}">${q.ten}</div>`).join('')}`;
  }
  /** Đánh tới khi nó ngã. Gục thì đánh lại từ đầu. */
  async run() {
    const { h, c } = this, side = h._side, o = h.ZONE_OFFSETS.dl_vault, lock = h._cinematic_lock, root = this.root = new Node3D(); root.position = new Vector3(0, 0, 0); h._zone_roots.dl_vault.add_child(root);
    const b = this.b = new NameEater(), hp = pulled() ? 640 : 540;
    Object.assign(b, { boss_id: 'ke_an_ten', pace: 1.15, max_hp: hp, hp, boss_name: 'KẺ ĂN TÊN', dmg_mult: 1.05 * (old.arm ? 1.15 : 1), enrage_toast: 'Mọi cái tên trên giáp nó cùng rít lên!', aura_color: new Color(...VIOLET), orb_albedo: new Color(0.78, 0.7, 1), burst_color: new Color(...VIOLET), spike_modulate: new Color(0.6, 0.5, 1), gore: 'đá',
      min_x: -5.8, max_x: 5.8, min_z: -2.4, max_z: 4.2, hazard_clamp: new Rect2(-6.4, -2.8, 12.8, 7.6), orb_bounds: 7.4, home_pos: new Vector3(0, 0, -1.6), hit_range: 1.95, sweep_radius: 2.4, tex_dir: '' });
    root.add_child(b); b.setup(h); b.position = b.home_pos.copy();
    this.list = names().map((q) => ({ ...q, used: false })); this.rest = 0; this.on = true; this.told = 0; this.dead = false; this.hud();
    b.on_clang = () => { if (this.told++ % 6 === 0) h._toast('Kiếm không ăn vào giáp. Gọi một cái tên (T)'); };
    b.on_last = () => this.last(); b.defeated.connect(() => { this.dead = true; }); b.player_down.connect(() => { this.down = true; });
    side.boss = b; side.fight_on = true; h._cinematic_lock = false; b.start(); h._play_sfx('horn', -4, 0.5);
    try {
      while (!this.dead) {
        await c.frame(); if (!c.ch.host) return false;
        if (this.down) {
          this.down = false; h._cinematic_lock = true; h._play_sfx('hiss', -2, 0.5); h._flash(new Color(0.12, 0, 0.25, 0.92), 1.2); await h.get_tree().create_timer(0.8).timeout; await h._say([['Kael', 'Tên... tên của họ... còn nhớ. Đứng dậy.']]);
          h._p_hp = h._p_max_hp; h._p_st = h._p_max_st; h._player.position = new Vector3(o.x, o.y + 0.05, o.z + 4); h._player.velocity = new Vector3(0, 0, 0); this.free(); for (const q of this.list) q.used = false; this.rest = 0; b.reset_fight(); this.hud(); h._cinematic_lock = false; h._sync_hud();
        }
      }
      h._cinematic_lock = true; this.free(); this.el?.remove(); this.el = null; await b.play_death(); return true;
    } finally { this.stop(); h._cinematic_lock = lock; }
  }
  stop() { const { h } = this; this.on = false; this.free(); this.el?.remove(); this.el = null; if (h._side.boss === this.b) h._side.boss = null; h._side.fight_on = false; this.b?._show_bar(false); this.b?._clear_attacks(); this.root?.queue_free(); this.b = this.root = null; h._p_hp = Math.max(h._p_hp, 40); h._sync_hud(); }
  free() { for (const a of this.shades) a.free(); this.shades = []; }
  /** Bóng của một người hiện ra bám lấy nó. */
  shade(q, dx, dz) {
    const p = this.b.global_position, a = new Actor(this.h, { sheet: q.sheet, x: p.x + dx, z: p.z + dz, zone: 'dl_vault', glow: true, tint: [0.75, 0.95, 1.7] }); a.afloat = this.h.ZONE_OFFSETS.dl_vault.y; a.off = [dx, dz]; a.look(p); a.draw(0, true); this.shades.push(a);
    this.c.burst({ x: a.x, y: a.afloat + 1, z: a.z }, [0.6, 0.8, 1.6], 14, 1.8);
  }
  call() {
    const { b, h } = this; if (!b?.active || b.open > 0 || b.held || b._state === 'enrage') return;
    const q = this.list.find((n) => !n.used); if (!q) { h._toast('Chờ một chút. Kael phải nhớ lại từng cái tên.'); return; }
    q.used = true; const hold = q.strong ? HOLD_STRONG : HOLD; b._clear_attacks(); b._ring.visible = false; b._go('idle'); b.root_t = hold; b.open = hold + GAPE;
    this.free(); const right = h._player.position.x < b.global_position.x; this.shade(q, right ? 0.75 : -0.75, -0.25);
    h._toast(q.strong && q.by ? `Kael và ${q.by}: ${q.ten}!` : `Kael: ${q.ten}!`); h._play_sfx('clang', -4, 0.6); h._play_sfx('hiss', -8, 1.6); h._shake(0.12, 0.3);
    if (this.list.every((n) => n.used)) this.rest = REST + b.open; this.hud();
  }
  /** Nhát cuối: Người, Elf và Lùn cùng giữ nó một lúc. */
  last() {
    const { b, h } = this, l = this.list; b._clear_attacks(); b._ring.visible = false; b._go('idle'); b.phase = 2; b.root_t = b.open = 1e4; this.free();
    [['LORCAN', -0.8, 0.1], ['ILVEN', 0.8, 0.1], ['DORGRIN', 0, -0.5]].forEach(([t, x, z]) => this.shade(l.find((q) => q.ten === t) ?? l[0], x, z)); h._shake(0.3, 0.6); h._play_sfx('horn', -6, 1.4); h._toast('Người, Elf và Lùn cùng giữ nó lại. Chém đi!');
  }
  key(code, free) { if (!this.on || code !== 'KeyT') return false; if (free) this.call(); return true; }
  update(dt) {
    if (!this.on || !this.b) return; const { b } = this, p = b.global_position;
    if (this.rest > 0 && (this.rest -= dt) <= 0) { for (const q of this.list) q.used = false; this.hud(); }
    if (this.shades.length && b.open <= GAPE && !b.held) { for (const a of this.shades) this.c.burst({ x: a.x, y: a.y + 0.9, z: a.z }, [0.6, 0.8, 1.6], 8, 1.2); this.free(); }
    this.shades.forEach((a, i) => { const j = Math.sin(this.c.ch.g.time * 23 + i * 2) * 0.05; a.x = p.x + a.off[0] + j; a.z = p.z + a.off[1]; a.look(p); a.draw(dt, true); });
  }
}
