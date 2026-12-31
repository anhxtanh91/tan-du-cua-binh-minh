// Boss "Lyra Hóa Quỷ" (và các boss phụ Chương 1 dùng chung khung này) — nhánh A (phá huỷ Pha Lê Kết Giới) ở Hầm Mộ Nhà Thờ, Chương 1.
// Khi Kael định đập vỡ Pha Lê, Lyra hoá thành quái vật xúc tu và chặn đường.
// 
// Đòn đánh (pha 1 / pha 2 khi còn ≤ 50% máu):
//  - Quật Xúc Tu: Kael đứng gần → vòng cảnh báo quanh boss, quật trúng thì hất văng.
//  - Xúc Tu Trồi Đất: vòng tím dưới chân Kael (và quanh đó), sau ~0,9 giây gai Hư Không trồi lên.
//  - Cầu Hư Không: vung bàn tay pha lê bắn chùm cầu xanh lục theo hình quạt.
// Né (Space/K) được miễn sát thương, đỡ đúng lúc (L) thì parry hoàn hảo, giữ đỡ giảm 60% sát thương.
// 
// Script chủ (peacehaven_3d.gd) gọi setup(), start(), tick(), take_hit(), play_death(), reset_fight().
import {
  $add, $c, $float, $fmt, $get, $int, $mul, $sub, $t, BaseMaterial3D, Color, CylinderMesh, Dict, 
  GeometryInstance3D, MeshInstance3D, Node3D, OmniLight3D, Rect2, ResourceLoader, Signal, SphereMesh, Sprite3D, 
  SpriteBase3D, StandardMaterial3D, TAU, Vector2, Vector2i, Vector3, clampf, deg_to_rad, load, move_toward, posmod, 
  randf_range,
} from './gd.js';

export class Boss extends Node3D {
  defeated = new Signal();
  player_down = new Signal();
  // --- Cấu hình (gán trước setup(); mặc định là Lyra Hóa Quỷ) — dùng lại cho các boss phụ Chương 1 ---
  max_hp = 520;
  boss_name = 'LYRA HÓA QUỶ';
  tex_dir = 'res://assets/boss_lyra';
  px = 0.0185; // bảng boss_hd8 vẽ người cao 64 đến 68 điểm: cỡ này cao ngang Kael và NPC
  offset_y = 32;
  aura_color = new Color(0.72, 0.38, 1);
  orb_albedo = new Color(0.55, 1, 0.38);
  burst_color = new Color(0.85, 0.45, 1);
  spike_modulate = Color.WHITE;
  hand_offset = new Vector3(0.4, 1.05, 0.3);
  hit_range = 1.9;
  sweep_radius = 2.4;
  dmg_mult = 1;
  pace = 1; // nhân tốc độ đuổi theo
  enrage_toast = 'Lyra gào thét — Pha Lê Kết Giới đổ sức mạnh vào cô ta!';
  // Biên di chuyển (toạ độ cục bộ trong khu; mặc định: phía trước bệ hiến tế Hầm Mộ)
  min_x = -5.6;
  max_x = 5.6;
  min_z = -0.2;
  max_z = 5.8;
  hazard_clamp = new Rect2(-6.6, -0.3, 13.2, 6.9);
  orb_bounds = 6.9;
  home_pos = new Vector3(0, 0, 0.6); // chỗ boss đứng lại khi Kael gục và trận đấu bắt đầu lại
  shed = false; // lớp vỏ quái vật tan đi, để lộ người bên trong
  gore = 'máu'; // chảy máu gì khi bị chém (engine/gore.js)
  spared = false; // còn sống sau trận (để nói chuyện): quỵ xuống chứ không nổ tung
  host = null;
  active = false;
  hp = 520;
  phase = 1;
  _spr = null;
  _tex = new Dict({ idle: [], cast: [], slam: [] });
  _spike_tex = [];
  _aura = null;
  _ring = null;
  _ring_mat = null;
  _state = 'idle';
  _state_t = 0;
  _cd = 1.8;
  _anim_t = 0;
  _hurt_t = 0;
  _volleys_left = 0;
  _last_attack = '';
  _hazards = [];
  _orbs = [];
  _spikes = [];

  _tex8 = null;
  _dir8 = 0;
  _moving = false;

  setup(h) {
    this.host = $c(h);
    const m = /assets\/(boss_lyra|boss_guardian|boss_clara)/.exec(this.tex_dir || '');
    if (m) {
      const p8 = `res://assets/boss_hd8/${m[1]}.png`;
      if ($t(ResourceLoader.exists(p8))) {
        this._tex8 = load(p8);
      }
    }
    for (const k of ['idle', 'cast', 'slam']) {
      let n = k === 'idle' ? 6 : 4;
      for (let i = 0, n1 = n; i < n1; i++) {
        let p = $fmt('%s/%s_%d.png', this.tex_dir, k, i);
        if ($t(ResourceLoader.exists(p))) {
          this._tex[k].push(load(p));
        }
      }
    }
    for (let i = 1; i < 9; i++) {
      let sp = $fmt('res://assets/fx/void_spike/f%02d.png', i);
      if ($t(ResourceLoader.exists(sp))) {
        this._spike_tex.push(load(sp));
      }
    }
    this._spr = new Sprite3D();
    if (this._tex8 != null) {
      this._spr.texture = this._tex8;
      this._spr.hframes = 12;
      this._spr.vframes = 24;
      this._spr.offset = new Vector2(0, 33);
    } else {
      if (this._tex.idle.size() > 0) {
        this._spr.texture = $c(this._tex.idle[0]);
      }
      this._spr.offset = new Vector2(0, this.offset_y);
    }
    this._spr.pixel_size = this.px;
    this._spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST;
    // Không đổ bóng sáng tím lên thân để giữ màu nguyên bản của sprite
    this._spr.shaded = false;
    this._spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD;
    this._spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON;
    this.add_child(this._spr);
    // Ánh sáng tím quanh thân để boss nổi bật trong hầm tối
    this._aura = new OmniLight3D();
    this._aura.light_color = this.aura_color.copy();
    this._aura.light_energy = 1.4;
    this._aura.omni_range = 4.5;
    this._aura.position = new Vector3(0, 1.2, 0.8);
    this.add_child(this._aura);
    // Vòng cảnh báo cho đòn Quật Xúc Tu
    this._ring = new MeshInstance3D();
    let cm = new CylinderMesh();
    cm.top_radius = this.sweep_radius;
    cm.bottom_radius = this.sweep_radius;
    cm.height = 0.02;
    cm.radial_segments = 40;
    this._ring.mesh = cm;
    this._ring_mat = this._make_tele_mat(new Color(0.95, 0.22, 0.42, 0));
    this._ring.material_override = this._ring_mat;
    this._ring.position = new Vector3(0, 0.04, 0);
    this._ring.visible = false;
    this.add_child(this._ring);
  }

  start() {
    this.hp = this.max_hp;
    this.active = true;
    this._state = 'idle';
    this._cd = 1.4;
    this._show_bar(true);
  }

  reset_fight() {
    this.hp = this.max_hp;
    this.phase = 1;
    this._state = 'idle';
    this._cd = 1.8;
    this._ring.visible = false;
    this._spr.modulate = Color.WHITE.copy();
    this._aura.light_energy = 1.4;
    this.position = this.home_pos.copy();
    this._clear_attacks();
    this._update_bar();
    this.active = true;
  }

  world_pos() {
    return this.global_position.copy();
  }

  // Trả về true nếu đòn chém trúng boss.
  take_hit(dmg, ranged = false) {
    if (!this.active || this._state === 'enrage') {
      return false;
    }
    let pp = this.host._player.position.copy();
    let me = this.global_position.copy();
    let d = new Vector2(pp.x - me.x, pp.z - me.z).length();
    if (!ranged && d > this.hit_range) {
      return false;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this._hurt_t = 0.16;
    this.host._spawn_hit_burst_3d($add(me, new Vector3(clampf(pp.x - me.x, -0.4, 0.4), 1, 0.3)), new Color(1.5, 1.1, 1.6, 1), 2.6, this.burst_color, 12);
    this.host._on_hit(me, dmg);
    this._update_bar();
    if (this.hp <= 0) {
      this.active = false;
      this._clear_attacks();
      this._ring.visible = false;
      this.defeated.emit();
    } else if (this.phase === 1 && this.hp <= this.max_hp * 0.5) {
      this._enter_phase2();
    }
    return true;
  }

  tick(delta) {
    if (!this.active) {
      return;
    }
    this._anim_t += delta;
    this._hurt_t = Math.max(0, this._hurt_t - delta);
    let pp = this.host._player.position.copy();
    let me = this.global_position.copy();
    let to_p = new Vector2(pp.x - me.x, pp.z - me.z);
    let dist = to_p.length();
    if (this._tex8 != null) {
      this._spr.flip_h = false;
      if (dist > 0.15) {
        this._dir8 = this.host._vec_to_dir8(to_p);
      }
      this._moving = false;
    } else if (Math.abs(to_p.x) > 0.3) {
      this._spr.flip_h = to_p.x < 0;
    }
    this._update_hazards(delta);
    this._update_orbs(delta);
    this._update_spikes(delta);
    let base_mod = this.phase === 2 ? new Color(1.05, 0.80, 1.10) : new Color(0.88, 0.84, 0.92);
    this._spr.modulate = (this._hurt_t > 0 ? new Color(1.6, 1.1, 1.4) : base_mod).copy();
    this._aura.light_energy = (this.phase === 2 ? 2.1 : 1.4) + Math.sin(this._anim_t * 5) * 0.25;
    this._state_t += delta;
    if (this._state === 'idle') {
      if (this.root_t > 0) { // bị bùa E trói
        this._set_frame('idle', $int(this._anim_t * 7));
        this.root_t -= delta;
        return;
      }
      // Trôi chậm về phía Kael
      if (dist > 1.8) {
        this._moving = true;
        let spd = (this.phase === 2 ? 1.8 : 1.25) * this.pace;
        let mv = $mul($mul(to_p.normalized(), spd), delta);
        this.position.x = clampf(this.position.x + mv.x, this.min_x, this.max_x);
        this.position.z = clampf(this.position.z + mv.y, this.min_z, this.max_z);
      }
      this._set_frame('idle', $int(this._anim_t * 7));
      this._cd -= delta;
      if (this._cd <= 0) {
        this._choose_attack(dist);
      }
    } else if (this._state === 'sweep_wind') {
      let wind = this.phase === 2 ? 0.55 : 0.75;
      this._set_frame('slam', this._state_t < wind * 0.5 ? 0 : 1);
      this._ring.visible = true;
      this._ring_mat.albedo_color.a = 0.18 + 0.42 * clampf(this._state_t / wind, 0, 1);
      if (this._state_t >= wind) {
        this._ring.visible = false;
        this._do_sweep(dist, to_p);
        this._go('sweep_hit');
      }
    } else if (this._state === 'sweep_hit') {
      this._set_frame('slam', this._state_t < 0.2 ? 2 : 3);
      if (this._state_t > 0.45) {
        this._end_attack();
      }
    } else if (this._state === 'slam_wind') {
      this._set_frame('slam', this._state_t < 0.25 ? 0 : 1);
      if (this._state_t >= 0.45) {
        this._spawn_eruptions(pp);
        this._go('slam_hold');
      }
    } else if (this._state === 'slam_hold') {
      this._set_frame('slam', this._state_t < 0.3 ? 2 : 3);
      if (this._state_t > 0.7) {
        this._end_attack();
      }
    } else if (this._state === 'cast_wind') {
      this._set_frame('cast', Math.min(2, $int(this._state_t / 0.22)));
      if (this._state_t >= 0.65) {
        this._fire_orbs(to_p);
        this._go('cast_hold');
      }
    } else if (this._state === 'cast_hold') {
      this._set_frame('cast', 3);
      if (this._state_t > 0.35) {
        if (this._volleys_left > 0) {
          this._volleys_left -= 1;
          this._go('cast_wind');
          this._state_t = 0.3;
        } else {
          this._end_attack();
        }
      }
    } else if (this._state === 'enrage') {
      this._set_frame('cast', $int(this._anim_t * 10) % 4);
      this._spr.modulate = new Color(1.3, 0.8, 1.45);
      if (this._state_t > 1.5) {
        this._end_attack();
      }
    }
  }

  async play_death() {
    this._show_bar(false);
    this._clear_attacks();
    await this.host.finish(this);
    if (this.spared) {
      await this._yield();
      return;
    }
    // xác tự tan dần (engine/corpse.js), ở đây chỉ còn vầng sáng tắt dần
    let tw = this.create_tween();
    tw.tween_property(this._aura, 'light_energy', 0, 0.6);
    await tw.finished;
  }

  /** Trùm chịu thua: vầng sáng tắt dần, bụi sáng rơi nhẹ quanh người; vỏ quái vật (nếu có) mờ đi (shed). */
  async _yield() {
    let tw = this.create_tween();
    tw.set_parallel(true);
    tw.tween_property(this._aura, 'light_energy', 0, 1.1);
    if (this.shed) tw.tween_property(this._spr, 'modulate:a', 0, 1.1);
    const faded = new Promise((ok) => tw.finished.connect(ok)); // đợi từ trước, máy chậm thì tween có thể xong trước ba đợt bụi
    for (let i = 0; i < 3; i++) {
      this.host._spawn_hit_burst_3d($add(this.global_position, new Vector3(randf_range(-0.5, 0.5), 0.5 + 0.35 * i, 0.3)), new Color(1, 0.85, 1.2, 0.6), 0.8, this.burst_color, 5);
      await this.get_tree().create_timer(0.28).timeout;
    }
    await faded;
  }

  _go(s) {
    this._state = s;
    this._state_t = 0;
  }

  _end_attack() {
    this._go('idle');
    this._cd = (this.phase === 2 ? 0.95 : 1.5) + Math.random() * 0.5;
  }

  _choose_attack(dist) {
    if (dist < this.sweep_radius + 0.2 && this._last_attack !== 'sweep' && Math.random() < 0.75) {
      this._last_attack = 'sweep';
      this.host._play_sfx('hiss', -4, 0.7);
      this._go('sweep_wind');
      return;
    }
    let pick = Math.random() < 0.5 ? 'slam' : 'cast';
    if (pick === this._last_attack && Math.random() < 0.7) {
      pick = pick === 'slam' ? 'cast' : 'slam';
    }
    this._last_attack = pick;
    if (pick === 'slam') {
      this.host._play_sfx('glitch', -6, 0.8);
      this._go('slam_wind');
    } else {
      this._volleys_left = this.phase === 2 ? 1 : 0;
      this.host._play_sfx('hiss', -6, 1.25);
      this._go('cast_wind');
    }
  }

  _enter_phase2() {
    this.phase = 2;
    this._clear_attacks();
    this._ring.visible = false;
    this._go('enrage');
    this.host._play_sfx('horn', -2, 0.6);
    this.host._play_sfx('hiss', 0, 0.55);
    this.host._flash(new Color(0.55, 0.18, 0.80, 0.75), 0.8);
    this.host._shake(0.55, 1.1);
    this.host._spawn_hit_burst_3d($add(this.global_position, new Vector3(0, 1.1, 0.3)), new Color(1.5, 0.9, 1.8, 1), 3.6, new Color(0.8, 0.35, 1), 20);
    this.host._toast(this.enrage_toast);
  }

  _do_sweep(dist, to_p) {
    let me = this.global_position.copy();
    this.host._play_sfx('clang', -2, 0.55);
    this.host._shake(0.32, 0.3);
    for (let i = 0; i < 8; i++) {
      let a = TAU * i / 8;
      this.host._spawn_hit_burst_3d($add(me, new Vector3(Math.cos(a) * this.sweep_radius * 0.8, 0.3, Math.sin(a) * this.sweep_radius * 0.8)), new Color(1.2, 0.6, 1.5, 1), 1.6, new Color(0.75, 0.3, 1), 2);
    }
    if (dist < this.sweep_radius) {
      if (this._hurt_player(16)) {
        let kb = dist > 0.05 ? to_p.normalized() : new Vector2(0, 1);
        this.host._player.move_and_collide($mul(new Vector3(kb.x, 0, kb.y), 1.6));
      }
    }
  }

  _spawn_eruptions(target) {
    let pts = [target.copy()];
    let extra = this.phase === 2 ? 3 : 1;
    for (let i = 0, n1 = extra; i < n1; i++) {
      let a = Math.random() * TAU;
      let r = randf_range(1.6, 3);
      pts.push($add(target, new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)));
    }
    let zone = this.get_parent();
    for (const p of pts) {
      let lp = $sub(p, zone.global_position);
      lp.x = clampf(lp.x, this.hazard_clamp.position.x, this.hazard_clamp.end.x);
      lp.z = clampf(lp.z, this.hazard_clamp.position.y, this.hazard_clamp.end.y);
      lp.y = 0.04;
      let mi = new MeshInstance3D();
      let cm = new CylinderMesh();
      cm.top_radius = 1.25;
      cm.bottom_radius = 1.25;
      cm.height = 0.02;
      cm.radial_segments = 24;
      mi.mesh = cm;
      let mat = this._make_tele_mat(new Color(0.78, 0.25, 1, 0.2));
      mi.material_override = mat;
      mi.position = lp.copy();
      zone.add_child(mi);
      this._hazards.push(new Dict({ node: mi, mat: mat, t: 0, delay: this.phase === 2 ? 0.85 : 0.95, r: 1.25, dmg: 14 }));
    }
  }

  _update_hazards(delta) {
    for (let i = this._hazards.size() - 1; i > -1; i--) {
      // Kael gục giữa vòng lặp -> reset_fight() xoá sạch đòn đánh
      if (i >= this._hazards.size()) {
        continue;
      }
      let h = this._hazards[i];
      h.t = $float(h.t) + delta;
      let mi = h.node;
      let f = clampf($float(h.t) / $float(h.delay), 0, 1);
      h.mat.albedo_color.a = 0.15 + 0.5 * f + 0.1 * Math.sin($float(h.t) * 30);
      if ($float(h.t) >= $float(h.delay)) {
        let wp = mi.global_position.copy();
        this._spawn_spike(wp);
        this.host._spawn_hit_burst_3d($add(wp, new Vector3(0, 0.6, 0)), new Color(1.3, 0.7, 1.6, 1), 2.2, new Color(0.75, 0.3, 1), 6);
        this.host._play_sfx('clang', -8, 0.7);
        let pp = this.host._player.position.copy();
        if (new Vector2(pp.x - wp.x, pp.z - wp.z).length() < $float(h.r)) {
          this._hurt_player($float(h.dmg));
        }
        mi.queue_free();
        if (i < this._hazards.size()) {
          this._hazards.remove_at(i);
        }
      }
    }
  }

  _spawn_spike(wp) {
    if (this._spike_tex.is_empty()) {
      return;
    }
    let s = new Sprite3D();
    s.texture = this._spike_tex[0];
    s.pixel_size = 0.036;
    s.offset = new Vector2(0, 30);
    s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST;
    s.shaded = false;
    s.modulate = this.spike_modulate.copy();
    s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD;
    let zone = this.get_parent();
    zone.add_child(s);
    s.global_position = wp.copy();
    this._spikes.push(new Dict({ node: s, t: 0 }));
  }

  _update_spikes(delta) {
    for (let i = this._spikes.size() - 1; i > -1; i--) {
      let s = this._spikes[i];
      s.t = $float(s.t) + delta;
      let spr = s.node;
      let fi = $int($float(s.t) / 0.06);
      if (fi < this._spike_tex.size()) {
        spr.texture = this._spike_tex[fi];
      } else {
        spr.modulate.a = Math.max(0, 1 - ($float(s.t) - 0.48) / 0.3);
      }
      if ($float(s.t) > 0.8) {
        spr.queue_free();
        this._spikes.remove_at(i);
      }
    }
  }

  _fire_orbs(to_p) {
    let n = this.phase === 2 ? 5 : 3;
    let spread = deg_to_rad(16);
    let base_a = Math.atan2(to_p.y, to_p.x);
    let me = this.global_position.copy();
    let hand = $add(me, new Vector3(!$t(this._spr.flip_h) ? this.hand_offset.x : -this.hand_offset.x, this.hand_offset.y, this.hand_offset.z));
    this.host._play_sfx('glitch', -7, 1.4);
    let zone = this.get_parent();
    for (let i = 0, n1 = n; i < n1; i++) {
      let a = base_a + (i - (n - 1) * 0.5) * spread;
      let mi = new MeshInstance3D();
      let sm = new SphereMesh();
      sm.radius = 0.16;
      sm.height = 0.32;
      sm.radial_segments = 10;
      sm.rings = 6;
      mi.mesh = sm;
      let mat = new StandardMaterial3D();
      mat.albedo_color = this.orb_albedo.copy();
      mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
      mi.material_override = mat;
      zone.add_child(mi);
      mi.global_position = hand.copy();
      let spd = this.phase === 2 ? 7.2 : 6.2;
      this._orbs.push(new Dict({ node: mi, vel: $mul(new Vector3(Math.cos(a), 0, Math.sin(a)), spd), t: 0 }));
    }
  }

  _update_orbs(delta) {
    let zone = this.get_parent();
    for (let i = this._orbs.size() - 1; i > -1; i--) {
      // Kael gục giữa vòng lặp -> reset_fight() xoá sạch đòn đánh
      if (i >= this._orbs.size()) {
        continue;
      }
      let o = this._orbs[i];
      o.t = $float(o.t) + delta;
      let mi = o.node;
      let wp = $add(mi.global_position, $mul(o.vel, delta));
      wp.y = move_toward(wp.y, 0.8, delta * 2);
      mi.global_position = wp.copy();
      mi.scale = $mul(Vector3.ONE, (1 + 0.15 * Math.sin($float(o.t) * 20)));
      let lp = $sub(wp, zone.global_position);
      let dead = $float(o.t) > 3.2 || Math.abs(lp.x) > this.orb_bounds || lp.z > this.orb_bounds || lp.z < -this.orb_bounds;
      let pp = this.host._player.position.copy();
      if (!dead && new Vector2(pp.x - wp.x, pp.z - wp.z).length() < 0.6) {
        this._hurt_player(10);
        dead = true;
      }
      if (dead) {
        this.host._spawn_hit_burst_3d(wp, new Color(1, 1.5, 0.9, 1), 1.4, new Color(0.55, 1, 0.4), 4);
        mi.queue_free();
        if (i < this._orbs.size()) {
          this._orbs.remove_at(i);
        }
      }
    }
  }

  // Trả về true nếu Kael thực sự trúng đòn.
  _hurt_player(dmg) {
    dmg *= this.dmg_mult;
    if (this.host.has_method('_side_damage_mult')) {
      dmg *= this.host._side_damage_mult();
    }
    if (this.host._p_dash_t > 0) {
      return false;
    }
    let pp = this.host._player.position.copy();
    if (this.host._p_parry_t > 0) {
      this.host._play_sfx('clang', -1, 1.55);
      this.host._spawn_hit_burst_3d($add(pp, new Vector3(0, 1, 0)), new Color(1.6, 1.48, 0.92, 1), 3, new Color(1, 0.92, 0.52), 14);
      this.host._toast('PARRY HOÀN HẢO!');
      return false;
    }
    if (this.host._p_guarding) {
      dmg *= 0.4;
      this.host._p_st = Math.max(0, this.host._p_st - 14);
    }
    this.host._p_hp = Math.max(0, this.host._p_hp - dmg);
    this.host._p_hurt_t = 0.22;
    this.host._shake(0.24, 0.2);
    this.host._spawn_hit_burst_3d($add(pp, new Vector3(0, 0.95, 0)), new Color(1.4, 0.45, 0.45, 0.95), 1.8, new Color(1, 0.30, 0.28), 8);
    if (this.host._p_hp <= 0) {
      this.active = false;
      this._clear_attacks();
      this._ring.visible = false;
      this.player_down.emit();
    }
    return true;
  }

  _clear_attacks() {
    for (const h of this._hazards) {
      h.node.queue_free();
    }
    this._hazards.clear();
    for (const o of this._orbs) {
      o.node.queue_free();
    }
    this._orbs.clear();
    for (const s of this._spikes) {
      s.node.queue_free();
    }
    this._spikes.clear();
  }

  _set_frame(kind, i) {
    if (this._tex8 != null) {
      if (this._spr.texture !== this._tex8) {
        this._spr.texture = this._tex8;
        this._spr.hframes = 12;
        this._spr.vframes = 24;
        this._spr.offset = new Vector2(0, 33);
      }
      this._spr.flip_h = false;
      const d = ((this._dir8 % 8) + 8) % 8;
      if (kind === 'idle') {
        const row = this._moving ? (8 + d) : d;
        const col = Math.floor(this._anim_t * (this._moving ? 11 : 7)) % 12;
        this._spr.frame_coords = new Vector2i(col, row);
      } else {
        const col = kind === 'slam' ? [1, 4, 6, 9][posmod(i, 4)] : [2, 4, 7, 10][posmod(i, 4)];
        this._spr.frame_coords = new Vector2i(col, 16 + d);
      }
      return;
    }
    let arr = this._tex[kind];
    if (arr.is_empty()) {
      return;
    }
    this._spr.texture = $c(arr[posmod(i, arr.size())]);
  }

  _make_tele_mat(c) {
    let m = new StandardMaterial3D();
    m.albedo_color = c.copy();
    m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    m.cull_mode = BaseMaterial3D.CULL_DISABLED;
    m.render_priority = 3;
    return m;
  }

  _show_bar(on) {
    let hud = this.host._hud;
    if (hud == null || $get(hud, 'boss_root') == null) {
      return;
    }
    let br = hud.boss_root;
    br.set_meta('manual_boss', on);
    br.visible = on;
    if (on) {
      hud.boss_label.text = this.boss_name;
      this._update_bar();
    }
  }

  _update_bar() {
    let hud = this.host._hud;
    if (hud == null || $get(hud, 'boss_bar') == null) {
      return;
    }
    hud.boss_bar.size.x = 198 * clampf(this.hp / this.max_hp, 0, 1);
  }
}
