// Cảnh Peacehaven chạy trên three.js: phần điều khiển riêng của bản web đặt lên logic chuyển từ Godot (peacehaven.js).
import { Matrix4 } from 'three';
import { Peacehaven } from './peacehaven.js';
import {
  Camera3D, CharacterBody3D, Color, Environment, GdNode, InputEventKey, InputEventMouseButton, KEY_E, KEY_Q, Node3D, OmniLight3D, Sprite3D, Vector2, Vector3, $add, $sub, Dict, load, smoothstep,
} from './gd.js';
import { flip3, flipX } from '../map/flip.js';
import { SaveManager } from './saveManager.js';
import { GS } from './gameState.js';
import { KaelDiagonal } from './kaelDiagonal.js';
import { Skills } from './skills.js';
import { Finisher } from '../engine/finisher.js';
import { lightAt } from '../daylight.js';
import { mirror } from '../engine/mirror.js';
import * as audio from '../engine/audio.js';
import { LAND } from '../map/frontier.js';
import { southName } from '../map/south.js';
import { placeAt } from '../map/realm.js';

const outside = (p) => p.x < LAND.x0 - 12 || p.x > LAND.x1 || p.z < LAND.z0 || p.z > LAND.z1;

export const SFX = ['clang', 'hiss', 'horn', 'glitch'].map((k) => `audio/prologue_${k}.wav`);

/** Hình chữ nhật màu phủ màn hình (màn đen chuyển cảnh, chớp sáng). */
class Overlay extends GdNode {
  _c = new Color(0, 0, 0, 0); _css = '';
  constructor(el) { super(); this.el = el; el.style.transition = 'none'; el.style.opacity = 1; }
  get color() { return this._c; } set color(c) { this._c.set(c); }
  sync() { const s = this._c.css(); if (s !== this._css) { this._css = s; this.el.style.background = s; } }
}

export class Ch1Host extends Peacehaven {
  constructor({ scene, game, camera, post, physics, ui, comic }) {
    super();
    this.comic = comic;
    this.skills = new Skills(this);
    this.finisher = this._make_finisher(scene, camera, game);
    this.light = null; // ánh sáng ngoài trời đang hiển thị (daylight.js)
    this._view = new Vector2(1e9, 1e9);
    this._hits = 0;
    const env = new Environment();
    this._world_env = { environment: env };
    this._sun = Object.assign(new Node3D(), { light_color: new Color(1, 1, 1), light_energy: 1, shadow_opacity: 1, shadow_blur: 1 });
    this._cam = new Camera3D(camera);
    this._dof_mat = { set_shader_parameter: (k, v) => { const u = post.uniforms[k]; if (u) v instanceof Vector3 ? u.value.set(v.x, v.y, v.z) : (u.value = v); } };
    this._fade_rect = new Overlay(ui.el.fade);
    this._flash_rect = new Overlay(ui.el.flash);
    this._fade_rect.color = new Color('050208');
    this.add_child(this._fade_rect);
    this.add_child(this._flash_rect);
    const p = this._player = new CharacterBody3D();
    p.name = 'Kael3D';
    p.physics = physics;
    const s = this._player_spr = new Sprite3D();
    Object.assign(s, { hframes: 12, vframes: 16, pixel_size: 0.0175, offset: new Vector2(0, 54), shaded: true, alpha_cut: 1 });
    p.add_child(s);
    const g = this._night_glow = new OmniLight3D();
    Object.assign(g, { position: new Vector3(0, 1.7, 1.7), omni_range: 5, omni_attenuation: 1.55, light_energy: 0 });
    g.light_color = new Color('ffda9c');
    p.add_child(g);
    this.add_child(p);
  }

  /** Gọi sau khi nạp ảnh chụp logic và giao diện. */
  begin(resume) {
    this._player_spr.texture = this._kael_walk_tex;
    this._sword_stance_tex = load('res://assets/hd2d/kael_sword.png');
    this._sword_run_tex = load('res://assets/hd2d/kael_sword_run.png');
    this._kael_guard_tex = load('res://assets/hd2d/kael_guard.png');
    this._sword_drawn = false;
    this._sword_draw_t = 0;
    this._sword_sheathe_t = 0;
    this._interactables = this._interactables.filter((o) => !o.id.startsWith('sq_fish')); // thay bằng câu ở mọi chỗ có nước
    // cuốn sách mở trên bệ thờ cũng xem được, vì ai vào nhà thờ cũng tìm tới đó trước
    this._interactables.push(new Dict({ zone: 'church', id: 'mq_ledger_altar', label: 'Lén xem cuốn sổ trên bệ thờ', pos: new Vector3(0.42, 0, -3.7), radius: 1.5 }));
    for (const o of this._interactables) if (o.id.startsWith('mq_candle_')) o.label = 'Thắp giá nến';      // không nói phương hướng, để người chơi tự suy ra
    SaveManager.s('kael_status/current_chapter', SaveManager.quest('MQ_02_BLIND_LIGHTHOUSE') === 'LOCKED' ? 1 : 2);
    if (SaveManager.g('kael_status/rot_corruption', 0) < 10) SaveManager.s('kael_status/rot_corruption', 10);
    if (['LOCKED', ''].includes(SaveManager.quest('MQ_01_ROTTING_PRAYER')) && !resume) {
      SaveManager.s('kael_status/assumed_name', '???');
      return this._start_chapter1_opening();
    }
    this._sword_picked = this._lyra_intro_done = this._woke_moved = true;
    this._maren_intro_done = SaveManager.quest('MQ_01_ROTTING_PRAYER') !== 'LOCKED';
    this._set_kael_in_bed(false);
    this._restore_world();
    this._hud.set_vitals(true);
    const zone = SaveManager.g('hd2d/zone', ''), pos = SaveManager.g('hd2d/pos', null);
    if (this.ZONE_OFFSETS.has(zone) && pos?.length === 3) {
      this._set_clock(SaveManager.g('hd2d/minutes', this._minutes));
      GS.day = SaveManager.g('hd2d/day', GS.day);
      this._herbs_collected = Math.min(3, SaveManager.g('herbs', 0));
      this._diary_read = SaveManager.has_item('item_lyra_diary');
      this._p_hp = Math.min(this._p_max_hp, Math.max(1, SaveManager.g('hd2d/hp', this._p_max_hp)));
      // bản lưu từ hồi làng đang lật trái phải: đưa về đúng chỗ ấy của làng hiện tại
      if (zone === 'village' && SaveManager.g('hd2d/flip', false) === true && !(pos[0] < -4 && pos[2] > 13)) pos[0] = 37 - pos[0];
      this._enter_zone(zone, this._restore_trail(zone, new Vector3(...pos)), false);
    } else this._enter_zone('village', flip3(0, 0.05, 10.4), false);
    this._refresh_story_entities();
    this._sync_hud();
    this.create_tween().tween_property(this._fade_rect, 'color:a', 0, 0.6);
  }

  // Thế giới được nướng ở trạng thái mới chơi: đặt lại những thứ đã đổi theo bản lưu.
  _restore_world() {
    const kill = (e) => { e.dead = true; e.visible = false; };
    this._side.restore_state(kill);
    this._main.restore_state(kill);
    const herbs = this._zone_refs.woods.herbs, n = SaveManager.g('herbs', 0);
    this._relic_watchtower_picked = SaveManager.has_codex('RELIC_OLD_WATCHTOWER');
    this._crypt_cutscene_seen = SaveManager.flag('mq01_outcome') !== 'NONE' || SaveManager.has_item('item_lyra_diary');
    this._ch2_bridge_seen = SaveManager.quest('MQ_02_BLIND_LIGHTHOUSE') !== 'LOCKED';
    if (SaveManager.g('ch01_main/herb_noon', false) || n >= 3) for (const h of herbs) { h.collected = true; h.node.visible = false; }
  }

  // ------------------------------------------------------------ âm thanh, khung nhìn, ánh sáng
  _play_sfx(k, db = -5, pitch = 1) { audio.play(`audio/prologue_${k}.wav`, db, pitch); }

  _update_view(force = false) {
    const p = this._player.position;
    if (!force && Math.hypot(p.x - this._view.x, p.z - this._view.y) < 2) return;
    this._view = new Vector2(p.x, p.z);
    const out = this.OUTDOOR_ZONES.includes(this._cur_zone);
    for (const z of this.OUTDOOR_ZONES) {
      const o = this.ZONE_OFFSETS[z], c = this._area_center(z), half = this.EXTENTS[z], root = this._zone_roots[z], m = root.visible ? 23 : 20;
      // người và quái ngoài đồng trên cả lục địa đều gắn vào gốc của làng: ra khỏi làng bằng lối rừng thì khu đang đứng vẫn là rừng, ẩn làng đi là họ mất hình mà vẫn nói
      root.visible = out && (z === 'village' || z === this._cur_zone || (Math.abs(p.x - o.x - c.x) < half.x + m && Math.abs(p.z - o.z - c.y) < half.y + m));
    }
  }

  _apply_outdoor_light(m) {
    const p = this._player.position, r = Math.hypot(p.x, p.z), forest = smoothstep(21, 48, r);
    const d = lightAt(m, forest), rot = this._side.wither_level(), g = this.ZONE_OFFSETS.grove;
    const gold = this._side.sq('sq01') === 'TOOK_STONE' ? 0 : 1 - smoothstep(3, 19, Math.hypot(p.x - g.x, p.z - g.z));
    d.sun_e *= 1 - forest * 0.18 * rot;
    d.fog_d += forest * 0.003 * rot;
    d.grade = d.grade.map((v, i) => v + [0.05, 0.02, -0.05][i] * gold + [-0.04, -0.08, 0.04][i] * forest * rot);
    this._target_light.now = d;
    if (this._shown_light.is_empty()) { this._shown_light.now = d; this.light = { ...d }; }
  }
  _blend_light(delta) {
    const to = this._target_light.get('now');
    if (!to || !this.light) return;
    const w = 1 - Math.exp(-Math.min(delta, 0.05) / 1.65), mix = (a, b) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * w) : typeof a === 'number' ? a + (b - a) * w : b);
    for (const k of Object.keys(to)) this.light[k] = mix(this.light[k], to[k]);
    this._street_light();
  }
  // Đèn đường, cửa sổ sáng đèn của làng theo giờ (_apply_light_dict).
  _street_light() {
    const burn = smoothstep(0.36, 2.4, this.light.lamp), v = this._zone_refs.village;
    for (const l of this.get_tree().get_nodes_in_group('outdoor_lanterns')) {
      l.light_energy = 2.4 * burn * l.get_meta('power', 1);
      l.get_meta('glass')?.set_shader_parameter('burn', burn);
    }
    for (const m of v.window_mats) { m.emission_energy_multiplier = this.light.win; m._sync(); }
    // người chơi yêu cầu bỏ hình vòm kết giới trùm làng; lời thoại và trạng thái kết giới của cốt truyện vẫn còn
    for (const n of v.barrier_nodes) n.visible = false;
  }

  // Đứng sát mép nước và thả được cần (water.js) thì mới hiện nhãn câu cá; người và đồ vật gần đó vẫn được ưu tiên phím F.
  _find_nearest_interaction() {
    if (this.horses?.busy) return new Dict();
    const near = super._find_nearest_interaction();
    if (!near.is_empty() || !this.water || this._cinematic_lock || !this.OUTDOOR_ZONES.includes(this._cur_zone)) return near;
    if (!SaveManager.has_item('steel_hook')) return near; // chưa xong nhiệm vụ của Haldor thì chưa có lưỡi câu, không hiện lời mời câu cá
    if (this._lyra_fight_on || this._side?.fight_on) return near;
    const p = this._player.position, w = this.water.near(p);
    if (!w) return near;
    const south = w.zone === 'village' && p.z > 29, kind = w.zone === 'village' ? 'l' : w.zone ? 'r' : this.water.kind(w.x, w.z), spot = kind === 'b' && this._on_quay(p) ? 'g' : kind;
    const place = { l: south ? 'Khúc Suối Nam' : 'Suối Peacehaven', r: 'Suối Rừng Dawnlight', s: 'Sông', n: 'Thượng Nguồn', c: 'Cửa Sông', b: 'Biển', g: 'Cầu Cảng' }[spot];
    this._side.river.fishing.place = place;
    return new Dict({ zone: this._cur_zone, id: `sq_fish_${spot}`, label: `Câu cá • ${place}`, pos: $sub(p, this.ZONE_OFFSETS[this._cur_zone]), radius: 2 });
  }

  /** Đứng trên hoặc sát cầu cảng, sàn cảng, chòi câu, sàn của làng chài. */
  _on_quay(p) { return this.map.objects.some((o) => /^xây:(cầu cảng|sàn cảng|chòi câu|sàn tre|nhà sàn|lối ván|góc làng chài|làng chài|xóm chài|chòi tre|ván bắc)/.test(o.p) && Math.hypot(o.x - p.x, o.z - p.z) < (/làng chài|xóm chài/.test(o.p) ? 10 : 6.5) * o.s); }

  // Đất người chơi đào thấp xuống không phải là rơi khỏi thềm làng.
  _snap_village_heights() { const p = this._player.position; if (!this.map?.terrain.sample(p.x, p.z)) super._snap_village_heights(); }

  /** Bãi biển dốc xuống, cầu cảng, sàn tre nằm thấp hơn mặt đất gốc: đứng đúng trên mặt đó, không nhấc lên. */
  _on_low_ground() {
    const p = this._player.position, m = this.map;
    if (!m) return false;
    const s = m.terrain.sample(p.x, p.z);
    if (p.y > (s?.wet ? 0.6 : 0.05)) return false;      // sàn trên nước cao hơn mặt đất gốc một chút cũng là chỗ đứng được
    const g = m.placedTop(p.x, p.z, p.y + 0.4) ?? this.towns?.floor(p.x, p.z) ?? -99;
    return g > -2.5 && Math.abs(p.y - g) < 0.4 && !(s?.wet && g < s.lev) || !!s && !s.wet && Math.abs(p.y - s.y) < 0.4;
  }

  // Nhà, cây, vách che Kael tự thủng một lỗ quanh cậu ngay trong shader (bake.js), nên không cần làm mờ từng khối.
  _update_house_occlusion() {}
  /** Bản đồ đã nới rộng: ra khỏi vùng cũ vẫn đi tiếp được tới mép đất (map/frontier.js). */
  menu_region() { const p = this._player.position; return (this.OUTDOOR_ZONES.includes(this._cur_zone) && (this.towns?.region(p) ?? placeAt(p))) || (['village', 'woods'].includes(this._cur_zone) && southName(p.x, p.z)) || super.menu_region(); }
  /** Tên vùng ở (x, z), cho biển gỗ người chơi tự đặt. */
  region_at({ x, z }) { return this.towns?.region({ x, z }) ?? placeAt({ x, z }) ?? southName(x, z) ?? 'Peacehaven'; }
  _off_land() { return outside(this._player.position); }
  _off_spawn(zid, v) { return outside($add(this.ZONE_OFFSETS[zid], v)); }
  _update_tree_occlusion() {}
  _update_terrain_occlusion() {}

  wither(day) { this.view.apply(day); }
  leaf_fall(day) { this.view.leafFall(day); }

  /** Bờ biển phía nam thuộc Chương 2, bản three.js chưa có. */
  _connect_south() {}

  // ------------------------------------------------------------ cưỡi ngựa (horse/horses.js)
  _update_player(delta) { if (this.horses?.busy) this.horses.drive(delta); else super._update_player(delta); }
  _compute_cam_desired() { const v = super._compute_cam_desired(), r = this.horses?.riding; if (!r?.on) return v; const q = r.lead(); return $add(v, new Vector3(q.x, 0, q.z)); }

  // ------------------------------------------------------------ chiến đấu
  /** Nối đòn kết liễu trùm (engine/finisher.js) vào Kael và hiệu ứng của Chương 1. */
  _make_finisher(scene, camera, game) {
    const v3 = (p) => new Vector3(p.x, p.y, p.z), warm = new Color(1, 0.84, 0.45), p = () => this._player, spr = () => this._player_spr;
    return new Finisher({
      scene, camera, game,
      kael: () => p().position,
      walk: (dx, dz) => { p().move(dx, dz); const { x, y, z } = p().position, g = p().physics.groundAt(x, z, y); if (g !== null && Math.abs(g - y) < 1.2) p().position.y = g; },
      dir: (x, z) => { const v = new Vector2(x, z); this._p_facing_vec = v; this._p_dir_idx = this._strike_dir = this._vec_to_dir8(v); this._p_face_left = x < 0; p().velocity = new Vector3(0, 0, 0); this._p_guarding = false; this._p_sitting = false; },
      pose: (kind, k, row) => { this._p_dash_t = kind === 'dash' ? 0.22 * (1 - k) + 0.001 : 0; this._slash_t = kind === 'slash' ? 0.28 * (1 - k) + 0.001 : 0; if (row) this._slash_row = row; },
      lift: (y) => { spr().position.y = (this._spr_y ??= spr().position.y) + y; },
      mesh: () => spr()._msh,
      slash: (at, d, size, x, r) => { for (const [tilt, roll, c] of [[x, r, new Color(1.4, 1.2, 0.7, 0.9)], [x - 16, r - 34, new Color(0.6, 0.8, 1, 0.8)]]) this._spawn_slash_fx_3d(new Vector3(at.x - d.x * 0.5, at.y + 0.6, at.z - d.z * 0.5), new Vector2(d.x, d.z), this._slash_hero_tex, c, size, tilt, roll, warm); },
      burst: (at, size, n) => this._spawn_hit_burst_3d(v3(at), new Color(1.6, 1.35, 0.9, 1), size, warm, n),
      word: (at, s) => this.comic.shout(at, s),
      sfx: (...a) => this._play_sfx(...a),
      bars: (on) => game.ui.cinemaBars(on, 0.25),
    });
  }
  /** Kael kết liễu trùm `foe` (nút có _spr). Trong lúc diễn mọi thứ khoá lại; xong thì trả khoá như cũ. */
  async finish(foe) {
    const lock = this._cinematic_lock, s = foe._spr, col = s.modulate.copy(), x = s.position.x;
    this._cinematic_lock = true;
    // tên và thanh máu của mọi quái cất đi trong lúc diễn
    const tags = [foe, ...(this._side?._enemies ?? []).map((e) => e.node)].flatMap((e) => [e._label, e._bar?.root]).filter((n) => n?.visible);
    for (const n of tags) n.visible = false;
    this._p_hurt_t = 0;
    this._sword_drawn = true; this._sword_draw_t = 0; this._sword_sheathe_t = 0;
    // quái đứng sát trùm bị hất dạt ra, khỏi che cảnh
    const at = foe.global_position;
    for (const { node: n } of this._side?._enemies ?? []) {
      if (n === foe || !n.visible || n.dead) continue;
      const g = n.global_position, dx = g.x - at.x, dz = g.z - at.z, l = Math.hypot(dx, dz);
      if (l < 3.4) this.create_tween().tween_property(n, 'position', $add(n.position, new Vector3((l > 0.1 ? dx / l : 1) * (3.6 - l), 0, (l > 0.1 ? dz / l : 0) * (3.6 - l))), 0.12);
    }
    await this.finisher.play({
      pos: () => foe.global_position, tall: Math.min(4.2, (s.sheet_h ?? (s.texture?.t?.image?.height ?? 64) / s.vframes) * s.pixel_size * 0.8),
      tint: (r, g, b) => { s.modulate = r === null ? col.copy() : new Color(r, g, b, col.a); }, shift: (d) => { s.position.x = x + d; }, spared: !!foe.spared, beast: /wolf/.test(foe.sheet || foe.sheet_path || ''), gore: foe.gore, mesh: () => s._msh, hide: () => { s.visible = false; },
      // hình nhân vật được kéo về phía máy quay một chút: xác thì nằm đúng chỗ chân đứng
      base: () => { s._o3.updateWorldMatrix(true, false); const b = s._msh; return s.billboard ? b.matrixWorld : new Matrix4().multiplyMatrices(s._o3.matrixWorld, new Matrix4().makeRotationFromQuaternion(b.quaternion)); },
      kneel: (k) => { s.scale = new Vector3(1 + 0.06 * k, 1 - 0.24 * k, 1); },
    });
    for (const n of tags) n.visible = foe.spared || (n !== foe._label && n !== foe._bar?.root);
    this._p_combo = 0;
    this._cinematic_lock = lock;
  }

  /** side_enemy.js / boss.js gọi khi một đòn của Kael trúng đích. */
  _on_hit(pos, amount) {
    this._hits++;
    this.comic.hit($add(pos, new Vector3(0, 1.5, 0)), Math.max(1, this._p_combo), amount >= 40);
  }
  _player_attack() {
    if (this.horses?.riding?.on) return;
    const cd = this._p_atk_cd;
    this._hits = 0;
    super._player_attack();
    if (this._p_atk_cd <= cd) return;
    const v = this._p_facing_vec, axis = KaelDiagonal.input_axis(), { x, y, z } = this._player.position;
    const cut = this.mow(x, y, z, this._p_combo === 3 ? 2.6 : 2.2, (axis.length() > 0 ? axis : v).normalized(), true);
    if (!this._hits && !cut) {
      this.comic.miss($add(this._player.position, new Vector3(v.x * 1.2, 1.4, v.y * 1.2)), v.x * mirror.k < 0 ? -1 : 1);
    }
  }

  /** Lưỡi kiếm phạt bụi cỏ (map/mow.js); chỉ có ở ngoài trời. */
  mow(x, y, z, r, dir, front) { return this.OUTDOOR_ZONES.includes(this._cur_zone) ? this.map.mow.cut(x, y, z, r, dir, front) : 0; }

  _unhandled_input(e) {
    const free = !this._hud.is_busy() && !this._cinematic_lock && !this.get_tree().paused;
    if (free && e instanceof InputEventKey && e.keycode === KEY_Q) this.skills.cast_q();
    else if (free && e instanceof InputEventKey && e.keycode === KEY_E) this.skills.cast_e();
    else if (free && e instanceof InputEventMouseButton && e.button_index === 2) {
      if (this._sword_picked && !this._sword_drawn) this._draw_sword();
      else if (this._sword_drawn && this._sword_draw_t <= 0 && this._sword_sheathe_t <= 0) this._p_parry_t = 0.28;
    } else super._unhandled_input(e);
  }

  /** Mỗi khung hình: logic (khi không tạm dừng) rồi đồng bộ camera và lớp phủ. */
  frame(dt) {
    if (!this.get_tree().paused) {
      this._player.dt = dt;
      this._physics_process(dt);
      this.skills.tick(dt);
      SaveManager.data.play_time = (SaveManager.data.play_time || 0) + dt;
    } else if (this._sword_sheathe_t > 0) {
      this._sword_sheathe_t = Math.max(0, this._sword_sheathe_t - dt);
      this._update_sword_stance_frame();
    }
    this._cam._apply();
    this._fade_rect.sync();
    this._flash_rect.sync();
  }
}
