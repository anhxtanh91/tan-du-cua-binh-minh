// CHƯƠNG 1: LỜI CẦU NGUYỆN MỤC NÁT (`MQ_01_ROTTING_PRAYER`) — TRUE 3D HD-2D
// Triển khai trọn vẹn 5 khu vực 3D nối liền khớp bản đồ Làng Peacehaven & Nội thất Buồng sau Nhà Thờ:
// 1. `Map_Church_Backroom` (Cảnh 1–2: Tỉnh giấc, nhói cánh tay trái MR 10%, nhặt kiếm & thẻ KAEL, thoại Lyra)
// 2. `Map_Village_Peacehaven` (Cảnh 3, Stage 0 & 2: Bản đồ vòng tròn kết giới vàng, Giếng, Bảng thông báo,
//    Nhà Thờ, Lò Rèn Garan, Nhà Trưởng Làng Maren, Nghĩa Trang, Kho Bramwell, Cổng Tây -> Rừng Dawnlight)
// 3. `Map_Church_Interior` (Nhà Thờ ban ngày gặp Lyra HEALER; ban đêm 22:00 vệt máu đen sau tấm rèm -> Hầm Mộ)
// 4. `Map_Dawnlight_Woods` (Hái 3 Thảo Mộc Ánh Sáng `item_sun_herb`, nhặt `RELIC_OLD_WATCHTOWER`, chiến đấu Quỷ Tro)
// 5. `Map_Church_Crypt` (Cutscene Lyra biến dị hút sinh lực Toma -> đọc `item_lyra_diary` -> 3 nhánh định mệnh -> Cầu nối Chương 2)
import { mirror } from '../engine/mirror.js';
import {
  $add, $c, $consts, $div, $eq, $float, $fmt, $get, $idiv, $in, $int, $iter, $len, $mul, $neg, $str, $sub, $t, 
  BaseMaterial3D, BoxMesh, Color, Dict, Environment, GeometryInstance3D, Input, InputEventKey, InputEventMouseButton, KEY_1, KEY_2, 
  KEY_3, KEY_4, KEY_A, KEY_C, KEY_D, KEY_DOWN, KEY_E, KEY_F, KEY_G, KEY_J, KEY_K, KEY_KP_1, KEY_KP_2, KEY_KP_3, 
  KEY_KP_4, KEY_L, KEY_LEFT, KEY_N, KEY_RIGHT, KEY_S, KEY_SHIFT, KEY_SPACE, KEY_T, KEY_UP, KEY_W, 
  MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT, MeshInstance3D, Node, Node3D, OmniLight3D, QuadMesh, Sprite3D, SpriteBase3D, StandardMaterial3D, 
  TAU, Time, TorusMesh, Tween, Vector2, Vector2i, Vector3, clampf, clampi, floor, fmod, fposmod, 
  is_instance_valid, lerpf, load, move_toward, rad_to_deg, randf_range, randi, round, smoothstep,
} from './gd.js';
import { flipX } from '../map/flip.js';
import { Woods } from './woodsMap.js';
import { SideBuilders } from './sideBuilders.js';
import { VillageLevels } from './villageLevels.js';
import { OctoTerrain } from './octoTerrain.js';
import { SideQuests } from './sideQuests.js';
import { MainQuest } from './mainQuest.js';
import { SaveManager } from './saveManager.js';
import { ch2Objective } from '../ch2/quest.js';
import { GS } from './gameState.js';
import { MedicineScene } from './medicineScene.js';
import { Builders } from './builders.js';
import { Boss } from './boss.js';
import { KaelDiagonal } from './kaelDiagonal.js';
import { Schedule } from './schedule.js';
import { pad } from '../engine/gamepad.js';
import { Breath, DASH_CD, DASH_COST } from '../engine/stamina.js';

// v0.94: đồng hồ chạy liên tục — 1 giây thực = 2 phút trong game (24h = 12 phút), giống GDD.
const CLOCK_SPEED = 2;
const TOD_ANCHORS = [360, 720, 930, 1095, 1320];
// World-space layout v1.1. Outdoor chunks are placed by matching their exit/entry
// anchors, not in isolated 120m slots. Indoor rooms remain private portal spaces.
// All positions are metres in the same persistent world coordinate system.
const ZONE_OFFSETS = new Dict({ village: new Vector3(0, 0, 0), woods: new Vector3(-79.8, 0, -4), grove: new Vector3(-146, 0, -12), well: new Vector3(-82.8, 0, 39.6), camp: new Vector3(-40.4, 0, 39.6), wagon: new Vector3(-38.8, 0, -47.2), cliff: new Vector3(-88.8, 0, -46.8), den: new Vector3(-109.2, 0, 36.8), backroom: new Vector3(0, -40, 0), church: new Vector3(0, -60, 0), crypt: new Vector3(0, -80, 0), blades: new Vector3(56, -40, 0), coats: new Vector3(84, -40, 0), garan_house: new Vector3(28, -40, 0), crypt_f1: new Vector3(28, -60, 0), crypt_f2: new Vector3(28, -80, 0), elf_throne: new Vector3(0, -120, 0), elf_library: new Vector3(28, -120, 0), elf_tea: new Vector3(0, -280, 0), elf_spider: new Vector3(28, -280, 0), elf_silk: new Vector3(56, -280, 0), elf_mill: new Vector3(0, -300, 0), root_bridge: new Vector3(0, -200, 0), lh_top: new Vector3(56, -60, 0), lh_archive: new Vector3(56, -100, 0), lh_cellar: new Vector3(56, -80, 0), sea_cave: new Vector3(28, -100, 0), dl_hall: new Vector3(56, -120, 0), dl_inn: new Vector3(0, -140, 0), dl_manor: new Vector3(28, -140, 0), dl_vault: new Vector3(56, -140, 0), dl_guard: new Vector3(0, -160, 0), dl_forge: new Vector3(28, -160, 0), dl_store: new Vector3(0, -240, 0), dl_stage: new Vector3(28, -240, 0), dl_bank: new Vector3(56, -240, 0), dl_grove: new Vector3(0, -260, 0), dl_clock: new Vector3(28, -260, 0), dl_kids: new Vector3(56, -260, 0) });
const OUTDOOR_ZONES = ['village', 'woods', 'grove', 'well', 'camp', 'wagon', 'cliff', 'den'];
// Lối ra ở mép bản đồ ngoài trời: Kael bước tới là tự sang khu mới, không cần ấn F (người dùng chọn).
// Cửa nhà/hầm vẫn ấn F như cũ.
const EDGE_EXITS = ['west_gate', 'woods_to_village', 'sq_to_grove', 'sq_to_well', 'sq_to_wagon', 'sq_grove_exit', 'sq_well_exit', 'sq_to_camp', 'sq_camp_exit', 'sq_wagon_exit', 'mq_to_cliff', 'mq_to_den', 'mq_cliff_exit', 'mq_den_exit'];
// Direction out of the current area. The opposite side uses the same plane.
const CROSSINGS = new Dict({ west_gate: Vector2.LEFT.copy(), woods_to_village: Vector2.RIGHT.copy(), sq_to_grove: Vector2.LEFT.copy(), sq_grove_exit: Vector2.RIGHT.copy(), sq_to_camp: Vector2.RIGHT.copy(), sq_camp_exit: Vector2.LEFT.copy(), sq_to_wagon: Vector2.UP.copy(), sq_wagon_exit: Vector2.DOWN.copy(), mq_to_cliff: Vector2.UP.copy(), mq_cliff_exit: Vector2.DOWN.copy(), sq_to_well: Vector2.DOWN.copy(), sq_well_exit: Vector2.UP.copy(), mq_to_den: Vector2.DOWN.copy(), mq_den_exit: Vector2.UP.copy() });
const SEAM = 170;
const SHEATHE_AFTER = 1.2;      // giây kể từ đòn, lần đỡ hoặc vết thương cuối; chạy tiếp là tự tra kiếm
const SHEATHE_IDLE = 5;         // giây đứng yên không làm gì thì tự tra kiếm
// Playable clearings, in metres around each quest origin. The same plan
// controls both scenery placement and the visibility of neighbouring regions.
const EXTENTS = new Dict({ woods: new Vector2(57, 36), village: new Vector2(44.5, 44.5), grove: new Vector2(12, 10), well: new Vector2(22, 10), camp: new Vector2(12, 10), den: new Vector2(13, 9.9), cliff: new Vector2(12, 10), wagon: new Vector2(12, 10) });
/** Các khu nhiệm vụ trong rừng và lối vào của mỗi khu. */
const CLEARINGS = { grove: 'sq_to_grove', well: 'sq_to_well', camp: 'sq_to_camp', wagon: 'sq_to_wagon', cliff: 'mq_to_cliff', den: 'mq_to_den' };

export class Peacehaven extends Node3D {
  // Core 3D nodes & UI
  _world_env = null;
  _sun = null;
  _cam = null;
  _bokeh = null; // đốm sáng bokeh nhiều lớp (bokeh_layer.gd)
  _dof_mat = null;
  _hud = null;
  _fade_rect = null;
  _flash_rect = null;
  _zone_roots = new Dict();
  _zone_refs = new Dict();
  _cur_zone = 'backroom';
  ch2 = null; // Chương 2 (ch2/chapter2.js)
  ch3 = null; // Chương 3 (ch3/chapter3.js)
  ch4 = null; // Chương 4 (ch4/chapter4.js)
  sea_breeze = false; // đeo Bùa Bình An Của Ngư Dân và đang ở gần bờ biển
  _is_night = false;
  _tod_idx = 1; // 0=Afternoon, 1=Morning 06:00, 2=Sunset, 3=Night 22:00
  _last_tod_ms = 0;
  _time_acc = 0;
  _cinematic_lock = false;
  _safe_floor = Vector3.ZERO;
  _safe_zone = '';
  _edge_busy = false;
  _cam_target = Vector3.ZERO;
  _cam_offset = new Vector3(0, 5.2, 8.8);
  _cam_look_add = new Vector3(0, 0.9, -0.6);
  _shake_amp = 0;
  _shake_t = 0;
  // Chapter 1 Story Sub-State
  _woke_moved = false;
  _sword_picked = false;
  _lyra_intro_done = false;
  _maren_intro_done = false;
  _herbs_collected = 0;
  _relic_watchtower_picked = false;
  _crypt_cutscene_seen = false;
  _diary_read = false;
  _ch2_bridge_seen = false;
  // Player (Kael) 3D state & combat (for Dawnlight Woods)
  _player = null;
  _player_spr = null;
  _night_glow = new OmniLight3D();
  _kael_walk_tex = null;
  _kael_act_tex = null;
  _slash_hero_tex = null;
  _slash_crimson_tex = null;
  _hit_starburst_tex = null;
  _p_dir_idx = 0;
  _p_facing_vec = new Vector2(0, 1);
  _p_face_left = false;
  _p_anim_t = 0;
  _p_moving = false;
  _p_sprinting = false;
  _p_breath = new Breath();
  _p_hp = 100;
  _p_max_hp = 100;
  _p_st = 100;
  _p_max_st = 100;
  _p_atk_cd = 0;
  _p_combo = 0;
  _p_combo_reset = 0;
  _slash_t = 0;
  _sword_drawn = false;
  _sword_draw_t = 0;
  _sword_sheathe_t = 0;
  _sword_stance_tex = null;
  _sword_run_tex = null;       // vừa chạy vừa tra kiếm, xem tools/kael/sheathe_run.py
  _sword_run = false;          // lần tra kiếm này là tự tra lúc đang chạy
  _sword_still_t = 0;          // đã đứng yên, không đánh bao lâu
  _sword_rest_t = 0;           // đã bao lâu không đánh, đỡ, trúng đòn
  _strike_dir = 0;
  _diagonal_tex = null;
  _slash_row = 1;
  _p_dash_t = 0;
  _p_dash_cd = 0;
  _p_dash_dir = Vector2.ZERO;
  _p_parry_t = 0;
  _p_guarding = false;
  _p_guard_t = 0;
  _kael_guard_tex = null;
  _enemy_danger_t = 0;
  _p_slow_t = 0;
  _p_hurt_t = 0;
  // Dynamic NPCs, interactables, enemies & VFX
  _npcs = [];
  _interactables = [];
  _woods_enemies = [];
  _slashes = [];
  _bursts = [];
  _sparks = [];
  _shards = [];
  _bubble_tex = null;
  _bubble_hi_tex = null;
  // Special story NPC handles
  _lyra_backroom = null;
  _lyra_church = null;
  _lyra_crypt = null;
  _toma_crypt = null;
  _lyra_boss = null; // Boss "Lyra Hóa Quỷ" (nhánh phá huỷ Pha Lê)
  _lyra_fight_on = false;
  _side = null; // 4 nhiệm vụ phụ Chương 1
  _main = null; // các chặng thêm của nhiệm vụ chính Chương 1
  _maren_village = null;
  // v0.94 — đồng hồ 24h & lịch trình dân làng
  _minutes = 360;
  _village_graph = null;
  _sched_npcs = [];
  _zzz_marks = new Dict();
  _light_acc = 0;
  _target_light = new Dict();
  _shown_light = new Dict();
  _kael_ext_tex = null;
  _p_sitting = false;
  south = null;
  _quest_excl_tex = null;
  _side_excl_tex = null;
  _main_offer_tex = null;
  _side_offer_tex = null;
  _occlusion_clock = 0;
  _shard_meshes = [];

  // Switch controllers across the entire south meadow, with a small return margin.
  at_south_meadow(p) {
    return p.x >= -26.25 && p.x <= 62.75 && p.y >= 33;
  }

  // A pre-1.24 save can be inside a new bank or on the former southern bridge.
  _restore_trail(zone, local) {
    if (!['woods', 'camp', 'well'].includes(zone)) {
      return local.copy();
    }
    if (zone === 'woods' && local.z > 13 && local.z < 25.8 && local.x > -2.15 && local.x < 0.5) {
      return new Vector3(-3, 0.42, local.z);
    }
    let world = $add(ZONE_OFFSETS[zone], local);
    for (const wall of $iter(this.get_tree().get_nodes_in_group('occluder_terrain'))) {
      if (!$t(this._zone_roots[zone].is_ancestor_of(wall))) {
        continue;
      }
      let size = wall.get_meta('occ_shape');
      let delta = $sub(world, wall.global_position);
      if (delta.y >= size.y || new Vector2(delta.x / size.x, delta.z / size.z).length() > 1.06) {
        continue;
      }
      if (zone === 'camp') {
        return new Vector3(-7, 0.05, 1.5);
      }
      let lines = zone === 'woods' ? Woods.PATHS.values() : [SideBuilders.LAKE_TRAIL];
      let closest = Vector2.ZERO.copy();
      let distance = Infinity;
      for (const points of lines) {
        for (const point of $iter(Woods.smooth(points, 0.45))) {
          let gap = new Vector2(local.x, local.z).distance_squared_to(point);
          if (gap < distance && Math.abs(point.x) < 55.5 && Math.abs(point.y) < 34.4) {
            distance = gap;
            closest = $c(point);
          }
        }
      }
      return new Vector3(closest.x, 0.05, closest.y);
    }
    return local.copy();
  }

  _off_spawn(zid, v, half) { return Math.abs(v.x - this._area_center(zid).x) > half.x + 2 || Math.abs(v.z) > half.y + 2; }
  _off_land(local, half) { return Math.abs(local.x - this._area_center(this._cur_zone).x) > half.x + 2 || Math.abs(local.z) > half.y + 2; }

  _area_center(zone) {
    if (zone === 'village') {
      return new Vector2(18.25, 0);
    }
    if (zone === 'den') {
      return new Vector2(2, 0);
    }
    return (zone === 'well' ? new Vector2(10, 0) : Vector2.ZERO).copy();
  }

  // v1.03e: làng có nhiều tầng đất — NPC đi theo mặt đất/bậc thang; Kael được dịch chuyển vào trong khối tầng thì đặt lên mặt tầng.
  _ground_village_npcs() {
    if (this._cur_zone !== 'village') {
      return;
    }
    for (const n of this._npcs) {
      if ($str(n.zone) !== 'village') {
        continue;
      }
      let node = n.node;
      if (node == null || !is_instance_valid(node)) {
        continue;
      }
      node.position.y = VillageLevels.ground_y(node.position.x, node.position.z);
      if (!$t(node.is_in_group('village_npc'))) {
        node.add_to_group('village_npc'); // chim ở bảng thông báo bay khi dân làng đi ngang
      }
    }
  }

  /** Đang đứng trên chỗ thấp hơn mặt đất gốc (bãi biển, sàn trên nước) chứ không phải rơi khỏi bản đồ: host.js trả lời. */
  _on_low_ground() { return false; }

  _snap_village_heights() {
    if (this._cur_zone === 'village' && this._player != null) {
      let lp = $sub(this._player.position, ZONE_OFFSETS.village);
      let gy = VillageLevels.ground_y(lp.x, lp.z);
      if (lp.y < gy - 0.3) {
        this._player.position.y = ZONE_OFFSETS.village.y + gy + 0.05;
        this._player.velocity.y = 0;
      }
    }
  }

  _make_hp_bar_3d(parent, y_height, width_m, fill_col) {
    let root = new Node3D();
    root.position = new Vector3(0, y_height, 0);
    parent.add_child(root);
    let bg_m = new MeshInstance3D();
    let bg_q = new QuadMesh();
    bg_q.size = new Vector2(width_m + 0.08, 0.15);
    bg_m.mesh = bg_q;
    let bg_mat = new StandardMaterial3D();
    bg_mat.albedo_color = new Color(0.06, 0.05, 0.09, 0.90);
    bg_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
    bg_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED;
    bg_mat.billboard_keep_scale = true;
    bg_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    bg_mat.render_priority = 6;
    bg_m.material_override = bg_mat;
    root.add_child(bg_m);
    let fill_m = new MeshInstance3D();
    let fq = new QuadMesh();
    fq.size = new Vector2(width_m, 0.09);
    fill_m.mesh = fq;
    let fmat = new StandardMaterial3D();
    fmat.albedo_color = fill_col.copy();
    fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED;
    fmat.billboard_keep_scale = true;
    fmat.render_priority = 7;
    fill_m.material_override = fmat;
    fill_m.position = new Vector3(0, 0, 0.01);
    root.add_child(fill_m);
    return new Dict({ root: root, fill: fill_m });
  }

  // ZONE SWITCHING & ATMOSPHERE
  async _enter_zone(zid, local_spawn, with_fade = true) {
    // Outdoor-to-outdoor movement is a seamless anchor hand-off: both chunks
    // already exist in the persistent world and remain visible. Only portals to
    // indoor spaces use the short fade (no scene/map resource is loaded here).
    let seamless_outdoor = with_fade && OUTDOOR_ZONES.includes(this._cur_zone) && OUTDOOR_ZONES.includes(zid);
    let use_fade = with_fade && !seamless_outdoor;
    if (use_fade) {
      this._cinematic_lock = true;
      let tw_out = this.create_tween();
      tw_out.tween_property(this._fade_rect, 'color:a', 1, 0.25);
      await tw_out.finished;
    }
    for (const k of this._zone_roots.keys()) {
      let root = this._zone_roots[k];
      root.process_mode = $str(k) === zid ? Node.PROCESS_MODE_INHERIT : Node.PROCESS_MODE_DISABLED;
      if (!OUTDOOR_ZONES.includes($str(k))) {
        root.visible = $str(k) === zid;
      }
    }
    this._cur_zone = zid;
    let zoff = $c(ZONE_OFFSETS[zid]);
    if (!seamless_outdoor) {
      if (OUTDOOR_ZONES.includes(zid)) {
        let half = $c(EXTENTS[zid]);
        if (this._off_spawn(zid, local_spawn, half)) {
          local_spawn = new Vector3(0, 0.05, 4.2);
        }
        local_spawn.y = Math.max(local_spawn.y, 0.05);
      }
      this._player.position = $add(zoff, local_spawn);
      this._player.velocity = Vector3.ZERO.copy();
    }
    this._safe_zone = zid;
    this._safe_floor = this._player.position.copy();
    this._safe_floor.y = Math.max(zoff.y + 0.05, this._safe_floor.y);
    this._update_view(true);
    if (!seamless_outdoor) {
      this._apply_zone_atmosphere();
    }
    this._refresh_story_entities();
    this._sync_hud();
    let reg_names = new Dict({ backroom: 'Buồng Sau Nhà Thờ · Làng Peacehaven', village: 'Làng Peacehaven' + (this._is_night ? ' (Ban Đêm)' : ' (Kết Giới Ánh Sáng)'), church: 'Nhà Thờ Gỗ Peacehaven', crypt: 'Hầm Mộ Nhà Thờ', woods: 'Bìa Rừng Dawnlight' });
    if (this._hud != null && this._hud.has_method('show_region')) {
      let reg = reg_names.get(zid, '');
      if (reg === '' && this._side != null) {
        reg = this._side.region_name(zid);
      }
      if (reg === '' && this._main != null) {
        reg = this._main.region_name(zid);
      }
      if (reg === '' && this.ch2 != null) {
        reg = this.ch2.region_name(zid) || this.ch3.region_name(zid) || this.ch4.region_name(zid);
      }
      this._hud.show_region(reg !== '' ? reg : zid);
    }
    if (!seamless_outdoor) {
      this._cam_target = this._compute_cam_desired();
      this._cam.position = $add(this._cam_target, this._cam_offset);
      this._cam.look_at($add(this._cam_target, this._cam_look_add), Vector3.UP);
    }
    if (use_fade) {
      let tw_in = this.create_tween();
      tw_in.tween_property(this._fade_rect, 'color:a', 0, 0.30);
      await tw_in.finished;
      this._cinematic_lock = false;
    }
  }

  _apply_zone_atmosphere() {
    if (OUTDOOR_ZONES.includes(this._cur_zone) && !this._shown_light.is_empty()) {
      this._apply_outdoor_light(this._minutes);
      return;
    }
    this._dof_mat.set_shader_parameter('forest_depth', 0);
    this._shown_light.clear();
    this._target_light.clear();
    this._apply_bokeh_mood();
    let env = this._world_env.environment;
    let sky_mat = env.sky.sky_material;
    OctoTerrain.set_post(this._dof_mat, false, this._is_night);
    this._sun.shadow_opacity = 1;
    this._sun.shadow_blur = 1.5;
    if (OUTDOOR_ZONES.includes(this._cur_zone)) {
      env.background_mode = Environment.BG_SKY;
      env.fog_enabled = true;
      this._cam_offset = new Vector3(0, 7.2, 13.8);
      this._cam_look_add = new Vector3(0, 1.1, -1.5);
      this._sun.shadow_blur = 1.15;
      this._apply_outdoor_light(this._minutes);
      return;
    }
    if (this._side != null && SideQuests.ZONES.includes(this._cur_zone)) {
      this._side.apply_atmosphere(env, sky_mat, this._sun);
      return;
    }
    if (this._main != null && MainQuest.ZONES.includes(this._cur_zone)) {
      this._main.apply_atmosphere(env, sky_mat, this._sun);
      return;
    }
    if (this.ch2 != null && (this.ch2.atmosphere(this._cur_zone, env, this._sun) || this.ch3.atmosphere(this._cur_zone, env, this._sun) || this.ch4.atmosphere(this._cur_zone, env, this._sun))) {
      return;
    }
    if (this._cur_zone === 'backroom') {
      env.background_mode = Environment.BG_COLOR;
      env.background_color = new Color(0.06, 0.07, 0.09);
      env.ambient_light_color = new Color(0.36, 0.30, 0.26);
      env.ambient_light_energy = 0.42;
      env.fog_enabled = false;
      this._sun.light_color = new Color(1, 0.88, 0.64);
      this._sun.light_energy = 0.68;
      this._sun.rotation_degrees = new Vector3(-44, -52, 0);
      this._cam_offset = new Vector3(0, 6, 9.8);
      this._cam_look_add = new Vector3(0, 1.5, -0.8);
      this._dof_mat.set_shader_parameter('warmth', 0.06);
      this._dof_mat.set_shader_parameter('bloom_strength', 0.16);
      this._dof_mat.set_shader_parameter('mote_intensity', 0.55);
      this._dof_mat.set_shader_parameter('grade_tint', new Vector3(1.04, 0.98, 0.92));
    } else if (this._cur_zone === 'church') {
      env.background_mode = Environment.BG_COLOR;
      env.background_color = new Color(0.04, 0.04, 0.07);
      env.fog_enabled = false;
      this._zone_refs.church.aisle_fire.visible = this._is_night;
      let clights = this._zone_refs.church.lights;
      let csuns = this._zone_refs.church.sunbeams;
      if (this._is_night) {
        env.ambient_light_color = new Color(0.14, 0.10, 0.22);
        env.ambient_light_energy = 0.30;
        this._sun.light_energy = 0.12;
        for (const l of clights) {
          l.light_energy = 1.05;
        }
        for (const sb of csuns) {
          sb.visible = false;
        }
      } else {
        env.ambient_light_color = new Color(0.45, 0.42, 0.38);
        env.ambient_light_energy = 0.46;
        this._sun.light_color = new Color(1, 0.92, 0.72);
        this._sun.light_energy = 0.75;
        // v0.94: đồng hồ chạy liên tục nên mặt trời làng có thể đang lặn; trong nhà thờ giữ góc chiếu cố định
        this._sun.rotation_degrees = new Vector3(-50, -40, 0);
        for (const l of clights) {
          l.light_energy = 1.85;
        }
        for (const sb of csuns) {
          sb.visible = true;
        }
      }
      this._cam_offset = new Vector3(0, 7, 11.2);
      this._cam_look_add = new Vector3(0, 1, -1.2);
    } else if (this._cur_zone === 'crypt') {
      env.background_mode = Environment.BG_COLOR;
      env.background_color = new Color(0.03, 0.02, 0.06);
      env.ambient_light_color = new Color(0.22, 0.12, 0.34);
      env.ambient_light_energy = 0.36;
      env.fog_enabled = true;
      env.fog_light_color = new Color(0.14, 0.06, 0.22);
      env.fog_density = 0.018;
      this._sun.light_color = new Color(0.55, 0.34, 0.85);
      this._sun.light_energy = 0.28;
      this._cam_offset = new Vector3(0, 6.8, 10.8);
      this._cam_look_add = new Vector3(0, 1, -1.2);
      this._dof_mat.set_shader_parameter('warmth', -0.05);
      this._dof_mat.set_shader_parameter('bloom_strength', 0.26);
      this._dof_mat.set_shader_parameter('mote_intensity', 0.60);
      this._dof_mat.set_shader_parameter('grade_tint', new Vector3(0.95, 0.86, 1.12));
    }
  }

  cycle_tod() {
    // Phím T: nhảy tới mốc giờ kế tiếp (06:00 -> 12:00 -> 15:30 -> 18:15 -> 22:00 -> 06:00).
    let now = Time.get_ticks_msec();
    if (now - this._last_tod_ms < 180) {
      return;
    }
    this._last_tod_ms = now;
    let nxt = TOD_ANCHORS[0];
    for (const a of TOD_ANCHORS) {
      if (a > this._minutes + 1) {
        nxt = a;
        break;
      }
    }
    this._set_clock(nxt);
  }

  on_coast() {
    return this.south != null && $t(this.south.on_road);
  }

  menu_region() {
    if (this.on_coast()) {
      return this.south.place.text.capitalize();
    }
    // Tên vùng hiện tại cho menu (cùng tên với biển báo khi vào vùng).
    let reg_names = new Dict({ backroom: 'Buồng Sau Nhà Thờ', village: 'Làng Peacehaven', church: 'Nhà Thờ Gỗ Peacehaven', crypt: 'Hầm Mộ Nhà Thờ', woods: 'Rừng Dawnlight' });
    let reg = reg_names.get(this._cur_zone, '');
    if (reg === '' && this._side != null) {
      reg = this._side.region_name(this._cur_zone);
    }
    if (reg === '' && this._main != null) {
      reg = this._main.region_name(this._cur_zone);
    }
    if (reg === '' && this.ch2 != null) {
      reg = this.ch2.region_name(this._cur_zone) || this.ch3.region_name(this._cur_zone) || this.ch4.region_name(this._cur_zone);
    }
    return reg !== '' ? reg : this._cur_zone;
  }

  menu_save_state() {
    // Ghi vùng, vị trí (toạ độ trong vùng), giờ, ngày, máu vào SaveManager trước khi lưu file.
    let local = $sub(this._player.position, ZONE_OFFSETS[this._cur_zone]);
    if (this.on_coast()) {
      SaveManager.s('hd2d/south', [this.south.pos.x, this.south.pos.y, $c(this.south.waypoint), 150]);
    }
    SaveManager.s('hd2d/zone', this.on_coast() ? 'south' : this._cur_zone);
    SaveManager.s('hd2d/region', this.menu_region());
    SaveManager.s('hd2d/flip', false);
    SaveManager.s('hd2d/pos', [local.x, Math.max(local.y, 0.05), local.z]);
    SaveManager.s('hd2d/minutes', this._minutes);
    SaveManager.s('hd2d/day', GS.day);
    SaveManager.s('hd2d/hp', this._p_hp);
  }

  _set_clock(m) {
    // Đặt giờ tức thì (phím T/N, ngủ trên giường): dân làng nhảy thẳng tới đúng chỗ theo lịch.
    if (m < this._minutes - 1) {
      GS.day += 1;
    }
    this._minutes = fposmod(m, 1440);
    this._is_night = this._calc_is_night(this._minutes);
    this._tod_idx = this._tod_from_minutes(this._minutes);
    this._snap_schedules();
    this._apply_zone_atmosphere();
    this._refresh_story_entities();
    if (this._side != null && this._side.world != null) {
      this._side.world.sync_shift();
    }
    this._sync_hud();
  }

  _calc_is_night(m) {
    return m >= 1320 || m < 300;
  }

  _tod_from_minutes(m) {
    if (this._calc_is_night(m)) {
      return 3;
    }
    if (m < 780) {
      return 1;
    }
    if (m < 1020) {
      return 0;
    }
    return 2;
  }

  // STORY OPENING (CẢNH 1 & CẢNH 2) & ENTITY STATE MACHINE
  _frame_shot(subject, duration) {
    let shot = this.create_tween().set_parallel().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    shot.tween_property(this, '_cam_target', $sub(subject, this._cam_look_add), duration);
    return $c(shot);
  }

  async _return_shot() {
    await this._frame_shot($add(this._compute_cam_desired(), this._cam_look_add), 0.68).finished;
  }

  async _start_chapter1_opening() {
    this._is_night = false;
    this._tod_idx = 1;
    this._minutes = 360;
    this._snap_schedules();
    this._enter_zone('backroom', new Vector3(0.9, 0.05, -1.05), false);
    if (this._hud != null && this._hud.has_method('set_vitals')) {
      this._hud.set_vitals(false); // Hide HP/ST until Lyra gives herbal medicine
    }
    if (this._hud != null && this._hud.has_method('show_rot')) {
      this._hud.show_rot(false);
    }
    if (this._hud != null) {
      this._hud.head_prompt.visible = false;
      this._hud.ui?.setHeadPrompt?.(null);
    }
    this._fade_rect.color.a = 1;
    this._cinematic_lock = true;
    this._woke_moved = true;
    if (this._player_spr != null) this._player_spr.visible = false;

    const brRoot = this._zone_roots.backroom;
    const kb = $get(this._zone_refs.get('backroom', new Dict()), 'kael_bed');
    // Keep cozy folded blanket/sheet during Beat 1, permanently hide old detached flat head sprite!
    if (kb != null) {
      kb.visible = true;
      if (kb.get_children) {
        for (const ch of kb.get_children()) {
          if (ch.texture && String(ch.name || '').includes('Sprite3D')) ch.visible = false;
        }
      }
    }

    // Create full-body, 8-frame wake-up sprite matching _player_spr (anim8/kael.png) 1:1 in height (1.19m), offset & lighting!
    const wakeSpr = new Sprite3D();
    wakeSpr.texture = load('res://assets/hd2d/kael_wake.png');
    wakeSpr.hframes = 8;
    wakeSpr.vframes = 1;
    wakeSpr.frame = 0;
    wakeSpr.pixel_size = 0.0175;
    wakeSpr.offset = new Vector2(0, 54);
    wakeSpr.shaded = true;
    wakeSpr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST;
    wakeSpr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD;
    wakeSpr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON;
    wakeSpr.position = new Vector3(2.48, 0.41, -1.72);
    brRoot.add_child(wakeSpr);

    const riftLight = new OmniLight3D();
    riftLight.light_color = new Color(0.76, 0.24, 1.0);
    riftLight.light_energy = 0;
    riftLight.omni_range = 4.2;
    riftLight.position = new Vector3(1.62, 0.85, -0.82);
    brRoot.add_child(riftLight);

    const wait = (s) => this.get_tree().create_timer(s).timeout;

    // Beat 1: Dawn light & quiet room fade-in with cinema letterbox bars
    this._hud?.ui?.cinemaBars?.(true, 0.05);
    this._cam_target = $sub($add(ZONE_OFFSETS.backroom, new Vector3(2.25, 0.78, -1.68)), this._cam_look_add);
    this._cam.position = $add(this._cam_target, this._cam_offset);
    this._frame_shot($add(ZONE_OFFSETS.backroom, new Vector3(2.02, 0.78, -1.58)), 1.75);
    const fadeIn = this.create_tween();
    fadeIn.tween_property(this._fade_rect, 'color:a', 0, 1.5);
    this._play_sfx('drip', -6, 0.9);
    await fadeIn.finished;

    // Gentle chest-breathing rise while asleep against pillow
    const b1 = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    b1.tween_property(wakeSpr, 'position:y', 0.44, 0.65);
    await b1.finished;
    const b2 = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    b2.tween_property(wakeSpr, 'position:y', 0.41, 0.60);
    await b2.finished;

    // Beat 2: Jolts awake -> swings RIGHT onto front mattress edge with BOTH legs dangling over floor!
    wakeSpr.frame = 1;
    wakeSpr.position = new Vector3(2.46, 0.42, -1.70);
    this._play_sfx('hiss', -8, 0.75);
    this._shake(0.14, 0.22);
    await wait(0.55);

    if (kb != null) kb.visible = false;
    wakeSpr.frame = 2; // sit_dangle: butt right on mattress edge y=0.41m, BOTH real boots dangling above floor at y=0.13m!
    this._frame_shot($add(ZONE_OFFSETS.backroom, new Vector3(1.85, 0.56, -0.96)), 0.78);
    const sitTw = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT);
    sitTw.tween_property(wakeSpr, 'position', new Vector3(1.85, 0.13, -0.98), 0.44);
    await sitTw.finished;
    // Brief subtle dangling leg settle so player clearly sees Kael seated on bed edge with 2 legs hanging!
    const dang1 = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    dang1.tween_property(wakeSpr, 'position:y', 0.145, 0.26);
    await dang1.finished;
    const dang2 = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    dang2.tween_property(wakeSpr, 'position:y', 0.13, 0.26);
    await dang2.finished;

    // Painful Rift corruption pulse straight off Kael's bandaged left forearm while sitting on bed edge!
    wakeSpr.frame = 3;
    riftLight.position = new Vector3(1.58, 0.78, -0.78);
    riftLight.light_energy = 2.6;
    this._play_sfx('glitch', -4, 0.85);
    this._shake(0.30, 0.40);
    this._flash(new Color(0.36, 0.06, 0.56, 0.48), 0.42);
    const armPos = $add(ZONE_OFFSETS.backroom, new Vector3(1.58, 0.76, -0.84));
    this._spawn_hit_burst_3d(armPos, new Color(1.35, 0.45, 1.85, 1), 1.8, new Color(0.76, 0.28, 1.0), 14);
    if (this._hud != null && this._hud.has_method('blink_rot')) this._hud.blink_rot(3.4);
    const ltDecay = this.create_tween();
    ltDecay.tween_property(riftLight, 'light_energy', 0.45, 0.75);
    await wait(0.52);

    // Beat 3: Spoken monologue ONLY (no descriptive prose inside dialog box!)
    await this._say([
      ['???', 'Ưgh... đau quá... cánh tay trái của mình... chuyện gì thế này?'],
      ['???', 'Đầu trống rỗng... chẳng nhớ được gì cả. Đây là đâu...?'],
    ]);

    // Beat 4: Push off bed edge -> parabolic JUMP into the air -> LAND on BOTH FEET with dust puff -> stand 1:1!
    const ltOff = this.create_tween();
    ltOff.tween_property(riftLight, 'light_energy', 0, 0.35);
    wakeSpr.frame = 4; // push_prep: coiled forward, dangling legs tucked ready to hop!
    const prepTw = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT);
    prepTw.tween_property(wakeSpr, 'position', new Vector3(1.85, 0.12, -0.92), 0.22);
    await prepTw.finished;

    wakeSpr.frame = 5; // jump_air: crisp parabolic leap up (+0.32m peak above floor!)
    const j0 = new Vector3(1.85, 0.14, -0.92);
    const j1 = new Vector3(1.85, 0.05, -0.52);
    const jumpSteps = 22;
    for (let s = 1; s <= jumpSteps; s++) {
      const k = s / jumpSteps;
      const arc = 4 * 0.29 * k * (1 - k);
      wakeSpr.position = new Vector3(
        lerpf(j0.x, j1.x, k),
        lerpf(j0.y, j1.y, k) + arc,
        lerpf(j0.z, j1.z, k),
      );
      await wait(0.018);
    }

    // Two-foot grounded landing impact!
    wakeSpr.frame = 6; // land_squash: knees bent, both real boots planted flat at y=0.05m
    wakeSpr.position = j1.copy();
    this._play_sfx('clang', -16, 0.42);
    this._shake(0.11, 0.16);
    this._spawn_hit_burst_3d($add(ZONE_OFFSETS.backroom, new Vector3(1.85, 0.08, -0.52)), new Color(0.95, 0.85, 0.68, 0.82), 1.0, new Color(0.88, 0.78, 0.60), 8);
    await wait(0.24);

    wakeSpr.frame = 7; // stand_steady: exact 1:1 height (1.19m), lighting & foot baseline matching anim8/kael.png!
    await wait(0.36);

    // Seamless 1:1 handoff to Kael's 8-direction walk sprite moving right toward bedside stool
    const floorStart = $add(ZONE_OFFSETS.backroom, j1);
    const stoolStand = $add(ZONE_OFFSETS.backroom, new Vector3(0.90, 0.05, -1.05));
    this._player.position = floorStart.copy();
    wakeSpr.visible = false;
    if (this._player_spr != null) {
      this._player_spr.visible = true;
      this._player_spr.texture = this._kael_walk_tex;
      this._player_spr.hframes = 12;
      this._player_spr.vframes = 16;
      this._player_spr.flip_h = false;
    }
    const wDir = this._vec_to_dir8(new Vector2(-0.95, -0.37));
    this._p_dir_idx = wDir;
    this._p_facing_vec = new Vector2(-0.95, -0.37).normalized();
    this._frame_shot($add(ZONE_OFFSETS.backroom, new Vector3(0.88, 0.62, -1.52)), 0.95);
    const steps = 18;
    for (let s = 1; s <= steps; s++) {
      const k = s / steps;
      this._player.position = new Vector3(
        lerpf(floorStart.x, stoolStand.x, k),
        floorStart.y,
        lerpf(floorStart.z, stoolStand.z, k),
      );
      if (this._player_spr != null) {
        this._player_spr.frame_coords = new Vector2i(Math.floor(s * 0.7) % 12, 8 + wDir);
      }
      await wait(0.048);
    }
    if (this._player_spr != null) {
      this._player_spr.frame_coords = new Vector2i(0, 4); // Face North/stool!
    }
    this._p_dir_idx = 4;
    this._p_facing_vec = new Vector2(0, -1);

    // Subtle golden glint over sword & nametag on stool
    this._spawn_hit_burst_3d($add(ZONE_OFFSETS.backroom, new Vector3(0.62, 0.62, -2.18)), new Color(1.4, 1.25, 0.75, 0.95), 1.0, new Color(1.0, 0.88, 0.45), 8);
    await wait(0.35);
    await this._say([['???', 'Trên ghế đẩu kia... có một thanh kiếm và một tấm thẻ kim loại...']]);

    // Beat 5: Clean handoff into free gameplay
    wakeSpr.queue_free();
    riftLight.queue_free();
    this._hud?.ui?.cinemaBars?.(false, 0.45);
    await this._return_shot();
    this._cinematic_lock = false;
    this._sync_hud();
    this._toast('Kiểm tra ghế đẩu cạnh giường [F] để nhặt Kiếm & Thẻ tên.');
  }

  // Giữ ẩn đầu rời cũ nếu hàm này còn được gọi ở nơi khác.
  _set_kael_in_bed(on) {
    let kb = $get(this._zone_refs.get('backroom', new Dict()), 'kael_bed');
    if (kb != null) {
      kb.visible = on;
      if (kb.get_children) {
        for (const ch of kb.get_children()) {
          if (ch.texture && String(ch.name || '').includes('Sprite3D')) ch.visible = false;
        }
      }
    }
    if (this._player_spr != null) {
      this._player_spr.visible = !on;
    }
  }

  _trigger_first_movement_pain() {
    this._woke_moved = true;
    this._set_kael_in_bed(false);
    this._play_sfx('glitch', -4, 0.85);
    this._shake(0.28, 0.35);
    this._flash(new Color(0.32, 0.06, 0.45, 0.55), 0.45);
    if (this._hud != null && this._hud.has_method('blink_rot')) {
      this._hud.blink_rot(3);
    }
    this._toast('Một luồng nhói buốt chạy dọc cánh tay trái quấn băng thấm dịch đen... (Mục rữa: 10%)');
  }

  _set_npc_motion(npc_id, dir_i, moving) {
    for (const n of this._npcs) {
      if ($str(n.id) === npc_id) {
        n.dir = dir_i;
        n.moving = moving;
      }
    }
  }

  async _run_scene2_lyra_intro() {
    this._cinematic_lock = true;
    this._play_sfx('clang', -10, 0.65);
    this._lyra_backroom.visible = true;
    this._frame_shot($add(ZONE_OFFSETS.backroom, new Vector3(-1.26, 0.96, 1.32)), 0.72);
    this._lyra_backroom.position = new Vector3(-2.8, 0, 1.85);
    let bubble = this._npc_dict('lyra_backroom').bub;
    bubble.visible = false;
    let medicine = new MedicineScene();
    this._zone_roots.backroom.add_child(medicine);
    medicine.setup(this._lyra_backroom, this._player, this._player_spr, this._npc_dict('lyra_backroom'));
    let k_local = $sub(this._player.position, ZONE_OFFSETS.backroom);
    let side = k_local.x >= -0.7 ? 1 : -1;
    let stand_p = new Vector3(k_local.x - side * 0.91, 0, k_local.z);
    let turn = new Vector3(stand_p.x, 0, 1.35);
    // Segment 1: Walk East from left wooden door across rug (dir 6 = East, WALK row 14!)
    this._set_npc_motion('lyra_backroom', turn.x >= -2.8 ? 6 : 2, true);
    let tw = this.create_tween();
    tw.tween_property(this._lyra_backroom, 'position', turn, 1.1);
    await tw.finished;
    this._set_npc_motion('lyra_backroom', stand_p.z < turn.z ? 4 : 0, true);
    let pair = $mul($add($add(this._player.position, ZONE_OFFSETS.backroom), stand_p), 0.5);
    this._frame_shot($add(pair, $mul(Vector3.UP, 0.65)), 1.12);
    let tw_n = this.create_tween();
    tw_n.tween_property(this._lyra_backroom, 'position', stand_p, 1.16);
    await tw_n.finished;
    // Stop & both turn to face each other!
    this._face_each_other('lyra_backroom');
    await this._say([['Nữ tu Lyra', 'Đừng cử động mạnh, vết thương trên tay ngươi không phải vết chém thông thường...'], ['Nữ tu Lyra', 'Ta tìm thấy ngươi nằm bất tỉnh giữa đống đá sập và nhựa cây đen bên bờ suối cạn ngoài rìa Rừng Dawnlight ba ngày trước, tay nắm chặt tấm thẻ tên này.']]);
    let chosen = new Dict({ idx: -1 });
    this._hud.show_menu('Kael', '', [new Dict({ text: 'Ta là ai? Chuyện gì đã xảy ra với cánh tay này?', enabled: true, cb: () => {
      chosen.idx = 0;
    } }), new Dict({ text: 'Ngươi đã lục lọi đồ của ta? Tại sao lại cứu một kẻ lạ mặt?', enabled: true, cb: () => {
      chosen.idx = 1;
    } })], false, true);
    while (chosen.idx < 0) {
      await this.get_tree().process_frame;
    }
    if ($int(chosen.idx) === 0) {
      await this._say([['Kael', 'Ta là ai? Chuyện gì đã xảy ra với cánh tay này?'], ['Nữ tu Lyra', 'Ngươi không mang theo giấy tờ gì ngoài tấm thẻ ghi tên KAEL. Còn thứ trong tay ngươi... nó mang hơi thở của Vết Nứt Balance.'], ['Nữ tu Lyra', 'Nếu không có phép chữa lành của ta kìm hãm mỗi ngày, nó sẽ ăn lan lên tim ngươi trong chưa đầy một tuần.']]);
    } else {
      await this._say([['Kael', 'Ngươi đã lục lọi đồ của ta? Tại sao lại cứu một kẻ lạ mặt?'], ['Nữ tu Lyra', 'Giữa thời buổi Era of Attrition này, người lữ hành nào đi gần Vết Nứt Balance cũng dễ dính lời nguyền. Ta chỉ đang làm việc của một nữ tu thôi.']]);
    }
    await this._say([['Nữ tu Lyra', 'Uống bát thảo dược này đi. Khi thấy đỡ hơn, hãy đi qua gian chính Nhà Thờ ra quảng trường Làng Peacehaven hít thở không khí trong lành nhé.']]);
    // Close the gap with footsteps. Both actors retain their original sprite proportions.
    this._set_npc_motion('lyra_backroom', side > 0 ? 6 : 2, true);
    let approach = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    approach.tween_property(this._lyra_backroom, 'position', $add(stand_p, $mul($mul(Vector3.RIGHT, side), (0.91 - 40 * this._player_spr.pixel_size))), 0.4);
    await approach.finished;
    this._face_each_other('lyra_backroom');
    await medicine.serve();
    this._set_npc_motion('lyra_backroom', side > 0 ? 6 : 2, true);
    let retreat = this.create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT);
    retreat.tween_property(this._lyra_backroom, 'position', stand_p, 0.4);
    await retreat.finished;
    this._face_each_other('lyra_backroom');
    bubble.visible = true;
    await this._return_shot();
    this._lyra_intro_done = true;
    if (this._hud != null && this._hud.has_method('set_vitals')) {
      this._hud.set_vitals(true);
    }
    if (this._hud != null && this._hud.has_method('show_rot')) {
      this._hud.show_rot(true);
    }
    // Segment 1 exit: Walk South (dir 0 = South, WALK row 8!)
    this._set_npc_motion('lyra_backroom', stand_p.z < turn.z ? 0 : 4, true);
    let tw2a = this.create_tween();
    tw2a.tween_property(this._lyra_backroom, 'position', turn, 0.95);
    await tw2a.finished;
    // Segment 2 exit: Walk West back through left wooden door (dir 2 = West, WALK row 10!)
    this._set_npc_motion('lyra_backroom', 2, true);
    let tw2b = this.create_tween();
    tw2b.tween_property(this._lyra_backroom, 'position', new Vector3(-2.9, 0, 1.85), 0.85);
    await tw2b.finished;
    medicine.finish();
    medicine.queue_free();
    this._set_npc_motion('lyra_backroom', 6, false);
    this._lyra_backroom.visible = false;
    this._cinematic_lock = false;
    this._refresh_story_entities();
    this._sync_hud();
    this._toast('Đã uống thảo dược (Mở khóa HP / ST). Đi qua cửa gỗ bên trái [F] ra Gian Chính Nhà Thờ!');
  }

  _refresh_story_entities() {
    // Backroom sword & nametag visibility
    let sw = this._zone_refs.backroom.sword_node;
    if (sw != null) {
      sw.visible = !this._sword_picked;
    }
    // Village NPCs: hide during eerie silent Night (22:00-05:59)!
    let mq_outcome = $str(SaveManager.flag('mq01_outcome'));
    let destroyed = (mq_outcome === 'DESTROYED_CRYSTAL');
    for (const n of this._npcs) {
      let nid = $str(n.id).split('@')[0];
      if (n.has('sched')) {
        // v0.94: dân làng tự về nhà ngủ theo lịch; cốt truyện chỉ "xoá" người đã rời làng.
        n.story_ok = !(destroyed && (nid === 'hanna' || nid === 'elder_f' || nid === 'child'));
        this._apply_npc_vis(n);
      } else if (n.zone === 'village' && nid !== 'mq_hooded') {
        let node = n.node;
        node.visible = !this._is_night;
      }
    }
    // Church interior: Lyra HEALER stands by altar in daytime (if alive); at night she's in Crypt & black blood trail appears!
    let lyra_alive = $t(SaveManager.g('peacehaven_state/lyra_alive', true));
    let q_stage = SaveManager.stage('MQ_01_ROTTING_PRAYER');
    let ly = this._npc_dict('lyra_church');
    if (!ly.is_empty()) {
      ly.story_ok = (!this._is_night) && lyra_alive;
      this._apply_npc_vis(ly);
    } else {
      this._lyra_church.visible = (!this._is_night) && lyra_alive;
    }
    let btrail = this._zone_refs.church.blood_trail;
    if (btrail != null) {
      btrail.visible = this._is_night && (q_stage >= 1) && (mq_outcome === 'NONE');
    }
    // Crypt entities
    this._lyra_crypt.visible = this._is_night && lyra_alive && (mq_outcome === 'NONE') && !this._lyra_fight_on;
    this._toma_crypt.visible = this._is_night && (mq_outcome === 'NONE' || mq_outcome === 'SACRIFICED_SELF');
    let crys = this._zone_refs.crypt.crystal;
    let beam = this._zone_refs.crypt.beam;
    if (crys != null) {
      crys.visible = (mq_outcome !== 'DESTROYED_CRYSTAL');
    }
    if (beam != null) {
      beam.visible = (mq_outcome === 'NONE');
    }
    if (this._side != null) {
      this._side.refresh();
    }
    if (this._main != null) {
      this._main.refresh();
    }
  }

  // INTERACTIONS & CHAPTER 1 QUEST PROGRESSION (STAGE 0 -> 1 -> 2 -> 3)
  _interact_with(target) {
    if (target.has('id') && target.has('spr')) {
      this._interact_npc($str(target.id));
    } else {
      this._sheathe_sword(false);
      this._interact_object($str(target.id));
    }
  }

  async _interact_object(id) {
    let q_state = SaveManager.quest('MQ_01_ROTTING_PRAYER');
    let q_stage = SaveManager.stage('MQ_01_ROTTING_PRAYER');
    let mq_out = $str(SaveManager.flag('mq01_outcome'));
    // Mở đầu Ch1: bấm F khi Kael còn nằm -> ngồi dậy (cơn đau đầu tiên) rồi mới lục ghế đẩu / đi ra cửa
    if (this._cur_zone === 'backroom' && !this._woke_moved) {
      this._trigger_first_movement_pain();
      this._p_dir_idx = 4;
      this._p_facing_vec = new Vector2(0, -1);
      await this.get_tree().create_timer(0.9).timeout;
    }
    if (this._side != null && this._side.handles(id)) {
      await this._side.interact(id);
      return;
    }
    if (this._main != null && this._main.handles(id)) {
      await this._main.interact(id);
      return;
    }
    if (id === 'stool_gear') {
      if (this._sword_picked) {
        this._toast('Chiếc ghế đẩu gỗ đã trống.');
        return;
      }
      this._cinematic_lock = true;
      await this._frame_shot($add(ZONE_OFFSETS.backroom, new Vector3(0.62, 0.44, -2.24)), 0.72).finished;
      this._sword_picked = true;
      SaveManager.give_item('weapon_chipped_greatsword', true);
      SaveManager.give_item('key_item_kael_nametag', true);
      SaveManager.s('kael_status/assumed_name', 'KAEL');
      SaveManager.add_codex('RELIC_KAEL_NAMETAG');
      this._sync_hud();
      await this._say([['Kael', 'Một thanh Trường Kiếm Sứt Mẻ... và tấm thẻ kim loại khắc đúng một chữ: KAEL.'], ['Kael', "Ký ức trắng xóa... có lẽ 'Kael' chính là tên của mình."]]);
      this._refresh_story_entities();
      if (!this._lyra_intro_done) {
        await this._run_scene2_lyra_intro();
      } else {
        await this._return_shot();
        this._cinematic_lock = false;
      }
    } else if (id.startsWith('bench_sit_')) {
      let seat = $c(Builders.VILLAGE_BENCHES[id.get_slice('_', 2).to_int()]);
      this._sheathe_sword(true);
      this._p_sitting = true;
      this._player.position = $add(ZONE_OFFSETS.village, new Vector3(seat.x, VillageLevels.ground_y(seat.x, seat.y + 0.54) + 0.02, seat.y + 0.54));
      this._player.velocity = Vector3.ZERO.copy();
      this._p_dir_idx = 0;
      this._p_facing_vec = new Vector2(0, 1);
      this._toast('Kael ngồi nghỉ trên ghế — thời gian trôi nhanh gấp 8. Bấm phím di chuyển để đứng dậy.');
    } else if (id === 'backroom_bed') {
      if (q_state === 'ACTIVE' && q_stage === 1 && !this._is_night) {
        if (this._main != null && !this._main.investigation_done()) {
          this._toast('Chưa phải lúc nghỉ. Còn nhiều điều cần điều tra trong làng.');
          return;
        }
        this._cinematic_lock = true;
        await this._say([['Kael', 'Nghỉ tạm một lát tới lúc màn đêm buông xuống (22:00)...']]);
        this._set_clock(1320);
        this._cinematic_lock = false;
        this._toast('Đã 22:00 đêm! ' + this._objective_text());
      } else {
        this._toast('Chiếc giường rơm cứng ngắc mùi thảo dược đắng.');
      }
    } else if (id === 'backroom_door') {
      if (!this._lyra_intro_done) {
        this._toast('Hãy kiểm tra ghế đẩu cạnh giường và nói chuyện với Nữ Tu Sĩ Lyra trước!');
        return;
      }
      // Exiting LEFT wall of Backroom -> emerge from RIGHT (East) wall of Church Main Hall facing West!
      this._p_dir_idx = 2;
      this._enter_zone('church', new Vector3(4.8, 0.05, -4.8), true);
    } else if (id === 'notice_board') {
      await this._say([['Bảng Thông Báo Peacehaven', 'Có tới 5 tờ giấy tìm người mất tích được đóng vội lên bảng gỗ...'], ['Bảng Thông Báo Peacehaven', 'Tất cả đều là thương nhân hoặc kẻ lữ hành từng ghé qua Làng Peacehaven trong tháng trước, rồi bặt vô âm tín sau một đêm.']]);
    } else if (id === 'enter_church') {
      this._p_dir_idx = 4;
      this._enter_zone('church', new Vector3(0, 0.05, 5.2), true);
    } else if (id === 'church_exit') {
      // Step out onto the raised cobblestone Hilltop Church courtyard above the grand stone steps!
      this._p_dir_idx = 0;
      this._enter_zone('village', $add(Builders.CHURCH_FRONT, new Vector3(0, VillageLevels.ground_y(Builders.CHURCH_FRONT.x, Builders.CHURCH_FRONT.z) + 0.05, 1.85)), true);
    } else if (id === 'church_to_backroom') {
      // Exiting RIGHT wall of Church Main Hall -> emerge from LEFT wall of Backroom facing East!
      this._p_dir_idx = 6;
      this._enter_zone('backroom', new Vector3(-2.5, 0.05, 1.85), true);
    } else if (id === 'church_curtain') {
      if (this._main != null && await this._main.curtain()) {
        return;
      }
      if (this._is_night && q_stage >= 1 && mq_out === 'NONE') {
        await this._say([['Kael', 'Vệt máu đen đặc dẫn thẳng xuống một cầu thang đá bí mật sau tấm rèm...']]);
        await this._enter_zone('crypt', new Vector3(0, 0.05, 5.4), true);
        if (!this._crypt_cutscene_seen) {
          this._run_crypt_discovery_cutscene();
        }
      } else if (mq_out !== 'NONE') {
        await this._enter_zone('crypt', new Vector3(0, 0.05, 5.4), true);
      } else {
        this._toast('Tấm rèm nhung đỏ đóng kín sau bệ thờ. Ban ngày trông hoàn toàn bình thường.');
      }
    } else if (id === 'crypt_exit') {
      await this._enter_zone('church', new Vector3(0, 0.05, -4.6), true);
      if (mq_out !== 'NONE' && !this._ch2_bridge_seen) {
        if (this._main != null) {
          await this._main.run_aftermath();
        }
        this._run_chapter2_bridge();
      }
    } else if (id === 'lyra_diary') {
      SaveManager.give_item('item_lyra_diary', true);
      SaveManager.add_codex('RELIC_LYRA_DIARY');
      this._diary_read = true;
      if (SaveManager.stage('MQ_01_ROTTING_PRAYER') < 2) {
        SaveManager.set_stage('MQ_01_ROTTING_PRAYER', 2);
      }
      this._sync_hud();
      await this._say([['Nhật Ký Đẫm Máu (RELIC_LYRA_DIARY)', '"Ngày 14... Dòng máu ta mang lời nguyền từ đại chiến 500 năm trước. Nếu không hút sinh lực người sống mỗi đêm, ta sẽ hóa quái vật hoàn toàn..."'], ['Nhật Ký Đẫm Máu (RELIC_LYRA_DIARY)', '"...và vòm kết giới bảo vệ Làng Peacehaven khỏi lũ quỷ tàn dư ngoài Rừng Dawnlight sẽ sụp đổ ngay lập tức."'], ['Kael', '(Tùy chọn Stage 2: Ngươi có thể lên gõ cửa nhà Trưởng làng Maren giữa đêm để chất vấn đồng lõa, hoặc đối mặt trực tiếp với Lyra ngay tại đây!)']]);
    } else if (id === 'maren_door') {
      if (this._is_night && this._diary_read && mq_out === 'NONE') {
        SaveManager.set_flag('mq01_maren_confronted', true);
        this._sync_hud();
        await this._say([['Trưởng làng Maren', '(Khe cửa hé mở, giọng run rẩy hoảng hốt) Là ngươi?! Đêm khuya sao ngươi còn đi ngoài đường?!'], ['Kael', 'Ta vừa từ hầm mộ Nhà Thờ lên. Lũ người mất tích trên bảng thông báo... tất cả đều bị hiến tế cho kết giới.'], ['Trưởng làng Maren', '...Đúng! Cả ngôi làng này đều biết! Khi Kinh Đô Aurelia bỏ mặc biên giới, không còn quân tuần tra nào nữa...'], ['Trưởng làng Maren', 'Nếu Lyra ngừng hiến tế kẻ lạ, lũ quỷ từ Rừng Dawnlight sẽ xé xác tất cả chúng ta trong một đêm! Đừng phán xét chúng ta khi ngươi còn chưa sống nổi qua Era of Attrition!']]);
        this._toast('Đã mở khóa bằng chứng đồng lõa (mq01_maren_confronted = true). Quay lại Hầm Mộ đối mặt Lyra!');
      } else if (this._is_night) {
        this._toast('Cửa nhà Trưởng làng Maren khóa chặt bên trong.');
      } else {
        this._toast('Nhà Trưởng làng Maren. Ban ngày ông ấy thường đứng gần giếng nước quảng trường.');
      }
    } else if (id === 'west_gate') {
      this._enter_zone('woods', $c(Woods.ANCHORS.village_spawn), true);
    } else if (id === 'woods_to_village') {
      this._enter_zone('village', new Vector3(-24.2, 0.05, 0), true);
    } else if (id === 'watchtower_relic') {
      if (!this._relic_watchtower_picked) {
        this._relic_watchtower_picked = true;
        SaveManager.add_codex('RELIC_OLD_WATCHTOWER');
        this._sync_hud();
      }
      await this._say([['Ghi chú lính tuần tra (RELIC_OLD_WATCHTOWER)', '"...Kinh Đô Aurelia đã ngừng cấp đá sáng và quân nhu cho các tháp canh ngoài Đồng Hoang Triumph. Lửa hiệu tắt từ tháng trước. Không ai tới thay ca."']]);
    } else if (id.startsWith('sun_herb_')) {
      let idx = $int(id.replaceAll('sun_herb_', ''));
      let herbs = this._zone_refs.woods.herbs;
      if (idx >= 0 && idx < herbs.size() && !$t(herbs[idx].collected)) {
        // Bông hoa trong rừng chỉ nở lúc giữa trưa
        if (this._main != null && !this._main.noon_herb_ok()) {
          return;
        }
        if (this._main != null) {
          this._main.sset('herb_noon', true);
        }
        herbs[idx].collected = true;
        herbs[idx].node.visible = false;
        this._herbs_collected += 1;
        SaveManager.s('herbs', this._herbs_collected);
        if (this._herbs_collected >= 3) {
          SaveManager.give_item('item_sun_herb', true);
        }
        this._play_sfx('horn', -8, 1.45);
        this._spawn_hit_burst_3d($add($add(ZONE_OFFSETS.woods, herbs[idx].pos), new Vector3(0, 0.6, 0)), new Color(1.4, 1.25, 0.65, 1), 1.8, new Color(1, 0.90, 0.42), 8);
        this._sync_hud();
        this._toast(this._herb_toast());
      }
    }
  }

  // v0.93: khi nói chuyện, NPC và Kael quay mặt vào nhau; xong thoại NPC trở lại hướng cũ.
  _npc_dict(npc_id) {
    for (const n of this._npcs) {
      if ($str(n.id) === npc_id) {
        return n;
      }
    }
    return new Dict();
  }

  _face_each_other(npc_id) {
    let n = this._npc_dict(npc_id);
    if (n.is_empty()) {
      return -1;
    }
    let prev = $int(n.dir);
    let node = n.node;
    let v = new Vector2(this._player.global_position.x - node.global_position.x, this._player.global_position.z - node.global_position.z);
    if (v.length() < 0.05) {
      return prev;
    }
    n.dir = this._vec_to_dir8(v);
    n.moving = false;
    this._p_dir_idx = this._vec_to_dir8($neg(v));
    this._p_facing_vec = $neg(v).normalized();
    this._p_face_left = this._p_facing_vec.x < 0;
    // Hộp thoại tạm dừng cây cảnh (paused) nên phải cập nhật khung hình ngay lập tức
    let spr = n.spr;
    if (n.has('base_tex') && !$eq(spr.texture, n.base_tex)) {
      spr.texture = $c(n.base_tex);
      spr.vframes = 16;
    }
    spr.flip_h = false;
    spr.frame_coords = new Vector2i(0, $int(n.dir));
    this._sheathe_sword(false);
    if (this._sword_sheathe_t > 0 && this._sword_stance_tex != null) {
      this._update_sword_stance_frame();
    } else if (!$eq(this._player_spr.texture, this._kael_walk_tex)) {
      this._player_spr.texture = this._kael_walk_tex;
      this._player_spr.hframes = 12;
      this._player_spr.vframes = 16;
      this._player_spr.flip_h = false;
      this._player_spr.frame_coords = new Vector2i(0, this._p_dir_idx);
    } else {
      this._player_spr.flip_h = false;
      this._player_spr.frame_coords = new Vector2i(0, this._p_dir_idx);
    }
    return prev;
  }

  async _meet_maren() {
    this._cinematic_lock = true;
    let start = this._maren_village.global_position.copy();
    let toward = $sub(this._player.position, start);
    toward.y = 0;
    let step = Math.min(0.85, Math.max(0, toward.length() - 1.15));
    this._frame_shot($add($mul($add(start, this._player.position), 0.5), $mul(Vector3.UP, 0.65)), 0.72);
    if (step > 0.05 && start.lerp(this._player.position, 0.5).length() > 2) {
      this._set_npc_motion('maren', this._vec_to_dir8(new Vector2(toward.x, toward.z)), true);
      let walk = this.create_tween();
      walk.tween_property(this._maren_village, 'global_position', $add(start, $mul(toward.normalized(), step)), 0.62);
      await walk.finished;
    }
    this._face_each_other('maren');
    await this._interact_npc_talk('maren');
    await this._return_shot();
    this._cinematic_lock = false;
  }

  async _interact_npc(id) {
    let prev_dir = this._face_each_other(id);
    await this._interact_npc_talk(id);
    let n = this._npc_dict(id);
    if (!n.is_empty() && n.has('sched')) {
      n.talk_hold = 2.5; // đứng nhìn Kael thêm chút rồi mới quay lại việc đang làm
    } else if (prev_dir >= 0 && !n.is_empty() && !n.get('moving', false)) {
      n.dir = prev_dir;
    }
  }

  async _interact_npc_talk(id) {
    id = $c(id.split('@')[0]);
    if (this._main != null) {
      let mh = await this._main.talk(id);
      if (mh) {
        return;
      }
    }
    if (this._side != null) {
      let handled = await this._side.talk(id);
      if (handled) {
        return;
      }
    }
    let q_state = SaveManager.quest('MQ_01_ROTTING_PRAYER');
    let q_stage = SaveManager.stage('MQ_01_ROTTING_PRAYER');
    let mq_out = $str(SaveManager.flag('mq01_outcome'));
    if (id === 'garan') {
      await this._say([['Thợ rèn Garan', '(Liếc cánh tay quấn băng rồi lắc đầu) Lại một kẻ lang thang dính độc từ Vết Nứt Balance...'], ['Thợ rèn Garan', 'Kể từ khi các tháp canh sụp đổ và đường buôn từ Trấn Dawnlight tắt ngấm, ngoài kia chẳng còn chỗ nào an toàn đâu. Đừng ở lại ngôi làng này lâu, người lạ ở đây thường không sống qua nổi tuần trăng.']]);
    } else if (id === 'child') {
      SaveManager.add_codex('ORAL_PEACEHAVEN_NURSERY');
      this._sync_hud();
      await this._say([['Đứa trẻ bên giếng', '"Đêm xuống đóng chặt cửa, đừng nhìn qua khe rèm, Nữ Tu đi gõ cửa, tìm người đổi bình yên..."']]);
    } else if (id === 'maren') {
      if (q_state !== 'ACTIVE' && q_state !== 'DONE') {
        this._maren_intro_done = true;
        SaveManager.set_quest('MQ_01_ROTTING_PRAYER', 'ACTIVE');
        SaveManager.set_stage('MQ_01_ROTTING_PRAYER', 0);
        this._sync_hud();
        await this._say([['Trưởng làng Maren', '(Nhìn chằm chằm cánh tay quấn băng của Kael) Cậu là kẻ lữ hành Nữ Tu Lyra cứu về? Cậu nợ ngôi làng này một mạng đấy.'], ['Trưởng làng Maren', "Gần đây khách vãng lai qua làng cứ hay 'bỏ đi không từ biệt' lúc nửa đêm khiến lòng dân bất an. Nếu muốn trả ơn, hãy vào Nhà Thờ gặp Nữ Tu Lyra xem cô ấy cần giúp gì."]]);
        this._toast('Nhiệm vụ chính mới: Chương 1 — Lời Cầu Nguyện Mục Nát (Vào Nhà Thờ phía Tây Bắc gặp Lyra)');
      } else if (mq_out === 'DESTROYED_CRYSTAL') {
        await this._say([['Trưởng làng Maren', 'Ngươi... ngươi đã phá hủy kết giới! Mọi thứ đã tan nát hết rồi...']]);
      } else {
        await this._say([['Trưởng làng Maren', 'Hãy nghe lời Nữ Tu Lyra. Vòm kết giới này là thứ duy nhất giữ bình yên cho Peacehaven.']]);
      }
    } else if (id === 'lyra_church') {
      if (q_state === 'ACTIVE' && q_stage === 0) {
        if (this._herbs_collected < 3) {
          await this._say([['Nữ tu Lyra', 'Kael, mừng là ngươi đã đi lại được. Ta cần nhờ ngươi ra bìa Rừng Dawnlight (qua Cổng Tây) hái giúp 3 Thảo Mộc Ánh Sáng.'], ['Nữ tu Lyra', "Ta cần chúng để duy trì 'kết giới cầu nguyện' che chở ngôi làng khỏi bóng tối ngoài rừng. Cẩn thận lũ Quỷ Tro ngoài đó nhé."], ['Nữ tu Lyra', 'Năm nay hoa mọc thưa lắm. Một bông trên Vách Đá phía Bắc, một bông trước hang của con Sói Bờm Mặt Trời... còn bông trong rừng thì chỉ nở lúc giữa trưa.']]);
          if (this._main != null) {
            this._main.sset('lyra_asked', true);
          }
          this._sync_hud();
          this._toast($fmt('Mục tiêu: Ra Cổng Tây tới Rừng Dawnlight hái 3 Thảo Mộc Ánh Sáng (%d/3)', this._herbs_collected));
        } else {
          SaveManager.set_stage('MQ_01_ROTTING_PRAYER', 1);
          this._sync_hud();
          await this._say([['Nữ tu Lyra', 'Tuyệt vời quá, đủ cả 3 Thảo Mộc Ánh Sáng rồi! Cảm ơn ngươi rất nhiều, Kael.'], ['Nữ tu Lyra', 'Trời cũng sắp tối rồi, ngươi hãy về buồng sau nghỉ ngơi sớm đi... Đừng ra ngoài sau 22:00 nhé.']]);
          this._toast('Có quá nhiều điều bất thường ở Peacehaven. Hãy điều tra trong làng trước khi đêm xuống.');
        }
      } else if (mq_out === 'SPARED_LYRA_SECRET') {
        this._p_hp = this._p_max_hp;
        await this._say([['Nữ tu Lyra', 'Cảm ơn ngươi đã giữ bí mật... Phép chữa lành của ta sẽ giúp giảm 5% tốc độ mục rữa mỗi ngày cho ngươi.']]);
      } else if (mq_out === 'SACRIFICED_SELF') {
        this._p_hp = this._p_max_hp;
        await this._say([['Nữ tu Lyra', 'Ngươi đã cứu Toma và giữ lại nhân tính cho ta... Ta sẽ không bao giờ quên món nợ này, Kael.']]);
      } else {
        await this._say([['Nữ tu Lyra', 'Xin Ánh Sáng che chở cho ngươi, Kael. Hãy nói chuyện với Trưởng làng Maren ngoài quảng trường trước nhé.']]);
      }
    } else if (id === 'lyra_crypt') {
      if (!this._diary_read) {
        await this._say([['Lyra (Biến dị)', 'Ngươi... sao ngươi xuống được đây?! Đừng lại gần bàn đá! (Hãy kiểm tra quyển Nhật Ký Đẫm Máu trên bục đá cạnh lối vào trước!)']]);
      } else if (mq_out === 'NONE') {
        this._open_stage3_fate_choice();
      }
    } else if (id === 'toma_crypt') {
      if (mq_out === 'SACRIFICED_SELF') {
        await this._say([['Kẻ lữ hành Toma', 'Cảm ơn anh bạn! Cánh tay anh... trời ơi, anh đã gánh thay mạng tôi sao?! Tôi sẽ lập tức rời khỏi ngôi làng ma quỷ này!']]);
      } else {
        await this._say([['Kẻ lữ hành Toma', '(Bị trói chặt trên bàn đá, thoi thóp) Cứu... cứu tôi với... Cô ta đang hút cạn sinh lực của tôi...']]);
      }
    } else if (id === 'bram') {
      await this._say([['Thương nhân Bram', 'Kho hàng của ta sắp cạn sạch rồi. Tuyến buôn từ Trấn Dawnlight bị quỷ chặn đứng suốt mấy tháng nay.']]);
    } else if (id === 'hanna') {
      await this._say([['Cô Hanna', 'Bầu trời dưới vòm kết giới vàng lúc nào cũng thật ấm áp... chỉ mong đừng có gì xảy ra vào ban đêm.']]);
    } else if (id === 'elder_f') {
      await this._say([['Bà cụ Elma', 'Khách lạ từ ngoài rừng tới sao? Nhớ đóng chặt cửa khi chuông điểm 10 giờ đêm nhé cháu.']]);
    } else if (id === 'fenn') {
      await this._say([['Nông dân Fenn', 'Sáng bốc rơm, trưa chẻ củi, tối uống với lão Garan. Ngày nào ở Peacehaven cũng như ngày nào.'], ['Nông dân Fenn', 'Chỉ có đêm là khác... Nghe tiếng gõ cửa thì đừng mở, cậu nhớ đấy.']]);
    } else if (id === 'rolf') {
      await this._say([['Lính canh Rolf', 'Ta tuần quanh kết giới từ sáng tới chiều, rồi canh Cổng Tây tới tối.'], ['Lính canh Rolf', 'Sau 22 giờ thì... trưởng làng bảo kết giới tự lo được. Ta cũng chẳng muốn ở ngoài.']]);
    }
  }

  async _run_crypt_discovery_cutscene() {
    this._crypt_cutscene_seen = true;
    this._cinematic_lock = true;
    let zoff = $c(ZONE_OFFSETS.crypt);
    await this._frame_shot($add(this._toma_crypt.global_position, new Vector3(-0.55, 0.78, 0)), 1.38).finished;
    this._play_sfx('hiss', -3, 0.78);
    this._shake(0.24, 0.45);
    await this._frame_shot($add(zoff, new Vector3(-0.35, 2.15, -3)), 1.15).finished;
    await this._say([['Kael', 'Đó là... Nữ Tu Lyra?! Hình dạng cô ta đang biến dị bóng tối... và đang rút sinh lực từ người lữ hành bị trói trên bàn đá bơm thẳng vào Pha Lê Kết Giới!']]);
    let book = this._zone_refs.crypt.diary_node;
    await this._frame_shot(book.global_position, 1.18).finished;
    await this._say([['Kael', 'Có một cuốn nhật ký đẫm máu trên bục đá bên trái lối vào. Phải đọc nó trước khi quyết định!']]);
    await this._return_shot();
    this._cinematic_lock = false;
  }

  _open_stage3_fate_choice() {
    this._hud.show_menu('Kael', '', [new Dict({ text: 'Thứ pha lê này sống bằng máu người vô tội. Ta sẽ đập vỡ nó!', enabled: true, cb: () => this._resolve_stage3('DESTROYED_CRYSTAL') }), new Dict({ text: 'Ta sẽ quay đi... coi như chưa từng thấy gì dưới hầm này.', enabled: true, cb: () => this._resolve_stage3('SPARED_LYRA_SECRET') }), new Dict({ text: 'Dùng thứ trong tay ta thay cho mạng người vô tội!', enabled: true, cb: () => this._resolve_stage3('SACRIFICED_SELF') })], true, true);
  }

  async _resolve_stage3(outcome) {
    this._cinematic_lock = true;
    let zoff = $c(ZONE_OFFSETS.crypt);
    let crys_pos = $add(zoff, new Vector3(0, 2.85, -3.4));
    if (outcome === 'DESTROYED_CRYSTAL') {
      // Lyra hoá quái vật chặn Kael — phải thắng boss mới đập được Pha Lê
      await this._run_lyra_boss_fight();
      this._cinematic_lock = true;
      SaveManager.add_axis('light_zeal', 3);
      SaveManager.add_axis('chaos_index', 2);
      SaveManager.add_rot(5);
      SaveManager.set_flag('mq01_outcome', 'DESTROYED_CRYSTAL');
      SaveManager.s('peacehaven_state/barrier_integrity', 0);
      SaveManager.s('peacehaven_state/toma_survived', false);
      SaveManager.s('peacehaven_state/lyra_alive', false);
      SaveManager.s('peacehaven_state/villager_casualty_rate', 0.6);
      // Pha Lê nứt dần rồi vỡ tung; Lyra (đã trở lại hình người) còn thốt lời cuối rồi mới biến mất
      await this._shatter_barrier_crystal();
      await this._say([['Lyra (Biến dị)', 'Không...!! Ngươi đã phá vỡ kết giới rồi... lũ quỷ ngoài rừng sẽ nuốt chửng tất cả...!!'], ['Kael', 'Pha Lê Kết Giới vỡ tan. Tiếng gào thét từ phía bìa Rừng Dawnlight vọng vào khắp ngôi làng... 60% dân làng sẽ không qua nổi đêm nay.']]);
      this._refresh_story_entities();
    } else if (outcome === 'SPARED_LYRA_SECRET') {
      SaveManager.add_axis('human_sacrifice', 3);
      SaveManager.add_axis('void_corruption', 1);
      SaveManager.set_flag('mq01_outcome', 'SPARED_LYRA_SECRET');
      SaveManager.s('peacehaven_state/barrier_integrity', 1);
      SaveManager.s('peacehaven_state/toma_survived', false);
      SaveManager.s('peacehaven_state/lyra_alive', true);
      SaveManager.s('peacehaven_state/villager_casualty_rate', 0);
      SaveManager.s('peacehaven_state/lyra_rot_slow', 0.05);
      this._play_sfx('hiss', -2, 0.85);
      this._flash(new Color(0.25, 0.08, 0.36, 0.70), 0.65);
      this._refresh_story_entities();
      await this._say([['Kael', 'Ta sẽ quay đi... coi như chưa từng thấy gì dưới hầm này.'], ['Lyra (Biến dị)', '...Ngươi chọn quay đi sao? Vậy hãy giữ kín bí mật này. Ngôi làng sẽ tiếp tục bình yên... và phép chữa lành của ta sẽ giúp ngươi giảm 5% tốc độ mục rữa mỗi ngày.'], ['Kael', 'Vòm kết giới vàng phía trên lại tỏa sáng rực rỡ... đánh đổi bằng hơi thở cuối cùng của Toma.']]);
    } else {
      SaveManager.add_axis('light_zeal', 1);
      SaveManager.add_axis('void_corruption', 2);
      SaveManager.add_rot(15);
      SaveManager.set_flag('mq01_outcome', 'SACRIFICED_SELF');
      SaveManager.s('peacehaven_state/barrier_integrity', 0.5);
      SaveManager.s('peacehaven_state/toma_survived', true);
      SaveManager.s('peacehaven_state/lyra_alive', true);
      SaveManager.s('peacehaven_state/villager_casualty_rate', 0);
      this._play_sfx('horn', 0, 0.90);
      this._flash(new Color(0.75, 0.55, 1, 0.88), 0.75);
      this._shake(0.48, 0.65);
      this._spawn_hit_burst_3d(crys_pos, new Color(1.4, 1, 1.7, 1), 4.6, new Color(0.75, 0.42, 1), 18);
      if (this._hud != null && this._hud.has_method('blink_rot')) {
        this._hud.blink_rot(3);
      }
      this._refresh_story_entities();
      await this._say([['Kael', '(Đặt cánh tay trái mang mảnh vỡ Hư Không lên Pha Lê) Dùng thứ trong tay ta thay cho mạng người vô tội!'], ['Lyra (Biến dị)', 'Dừng lại, Kael! Mục rữa sẽ ăn sâu vào cơ thể ngươi!! ...Kết giới đã ổn định ở mức 50%, và... ta vẫn còn là chính mình!'], ['Kẻ lữ hành Toma', 'Tôi... tôi còn sống! Cảm ơn anh, Kael!!']]);
    }
    SaveManager.set_quest('MQ_01_ROTTING_PRAYER', 'DONE');
    SaveManager.set_stage('MQ_01_ROTTING_PRAYER', 3);
    this.menu_save_state();
    SaveManager.save_game();
    this._sync_hud();
    this._cinematic_lock = false;
    this._toast('Hoàn thành Chương 1! Rời khỏi Hầm Mộ [F] để kích hoạt cầu nối sang Chương 2!');
  }

  // Nhánh A: Lyra hoá thành quái vật để bảo vệ Pha Lê. Trả về khi boss bị hạ.
  async _run_lyra_boss_fight() {
    this._lyra_fight_on = true;
    this._cinematic_lock = true;
    let zoff = $c(ZONE_OFFSETS.crypt);
    this._cam_target = $add(zoff, new Vector3(0, 1, -0.6));
    await this._say([['Kael', 'Thứ pha lê này sống bằng máu người vô tội. Ta sẽ đập vỡ nó!'], ['Lyra (Biến dị)', 'Không... ta không cho phép! Nếu kết giới vỡ, ta cũng chẳng còn gì để níu giữ nhân tính nữa...!']]);
    // Biến hình: chớp tím, rung hầm, thân Lyra phình ra thành khối xúc tu
    this._play_sfx('hiss', 0, 0.6);
    this._play_sfx('glitch', -2, 0.7);
    this._shake(0.6, 1.4);
    this._flash(new Color(0.45, 0.12, 0.70, 0.85), 1);
    this._spawn_hit_burst_3d($add($add(zoff, this._lyra_crypt.position), new Vector3(0, 1, 0)), new Color(1.4, 0.8, 1.8, 1), 3.4, new Color(0.8, 0.35, 1), 20);
    this._lyra_crypt.visible = false;
    this._lyra_boss = new Boss();
    this._lyra_boss.spared = this._lyra_boss.shed = true;
    this._zone_roots.crypt.add_child(this._lyra_boss);
    this._lyra_boss.setup(this);
    this._lyra_boss.position = new Vector3(-0.4, 0, 0.6);
    this._lyra_boss.scale = new Vector3(0.25, 0.25, 0.25);
    this._lyra_boss.player_down.connect((...a) => this._on_lyra_boss_player_down(...a));
    let tw = this.create_tween();
    tw.tween_property(this._lyra_boss, 'scale', Vector3.ONE, 1).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT);
    await tw.finished;
    // Đẩy Kael ra khỏi thân boss nếu đang đứng quá gần
    let lp = $sub(this._player.position, zoff);
    if (lp.z < 3.8) {
      this._player.position = $add(zoff, new Vector3(clampf(lp.x, -3, 3), 0.05, 4.4));
    }
    this._p_dir_idx = 4;
    this._p_facing_vec = new Vector2(0, -1);
    await this._say([['Lyra (Biến dị)', 'HÃY Ở LẠI ĐÂY... LÀM VẬT TẾ CUỐI CÙNG CHO PEACEHAVEN!!']]);
    this._toast('Đánh bại Lyra Hóa Quỷ!');
    this._lyra_boss.start();
    this._cinematic_lock = false;
    await this._lyra_boss.defeated;
    this._cinematic_lock = true;
    await this._lyra_boss.play_death();
    // Lớp vỏ quái vật tan đi, Lyra trở lại hình người gục ngay chỗ đó
    this._lyra_crypt.position = new Vector3(clampf(this._lyra_boss.position.x, -3, 3), 0, clampf(this._lyra_boss.position.z, 0.4, 3.2));
    this._lyra_boss.queue_free();
    this._lyra_boss = null;
    this._lyra_fight_on = false;
    this._lyra_crypt.visible = true;
    // Kael đứng trước mặt Lyra, không chồng lên cô
    let lyr = this._lyra_crypt.position.copy();
    this._player.position = $add(zoff, new Vector3(lyr.x + (lyr.x < 1.5 ? 1.5 : -1.5), 0.05, lyr.z + 1.3));
    this._player.velocity = Vector3.ZERO.copy();
    this._p_facing_vec = new Vector2(lyr.x - (this._player.position.x - zoff.x), -1.3).normalized();
    this._p_dir_idx = this._vec_to_dir8(this._p_facing_vec);
    // Ánh tím le lói còn sót lại trên người Lyra để thấy rõ cô trong hầm tối
    let ll = new OmniLight3D();
    ll.light_color = new Color(0.95, 0.80, 1);
    ll.light_energy = 1.3;
    ll.omni_range = 3.5;
    ll.position = new Vector3(0, 1.2, 1.1);
    this._lyra_crypt.add_child(ll);
    this._cam_target = $add(zoff, new Vector3(this._lyra_crypt.position.x, 0.85, this._lyra_crypt.position.z + 1.2));
    this._p_hp = Math.max(this._p_hp, 30);
    await this._say([['Lyra (Biến dị)', '(Lớp vỏ quái vật rã thành tro tím, chỉ còn lại cô gái run rẩy giữa nền đá) Kael... ta... ta xin lỗi... Cảm ơn ngươi... vì đã không để ta mãi mãi là thứ đó...'], ['Kael', '(Quay về phía Pha Lê Kết Giới đang chập chờn trên bệ đá) Giờ thì đến lượt ngươi.']]);
  }

  async _on_lyra_boss_player_down() {
    this._cinematic_lock = true;
    this._play_sfx('hiss', -2, 0.5);
    this._flash(new Color(0.25, 0, 0.08, 0.92), 1.2);
    this._shake(0.4, 0.6);
    await this.get_tree().create_timer(0.8).timeout;
    await this._say([['Kael', '(Gục xuống nền đá lạnh... mảnh vỡ Hư Không trong tay trái giật mạnh, kéo ngươi đứng dậy thêm một lần nữa)']]);
    this._p_hp = this._p_max_hp;
    this._p_st = this._p_max_st;
    this._player.position = $add(ZONE_OFFSETS.crypt, new Vector3(0, 0.05, 4.8));
    this._player.velocity = Vector3.ZERO.copy();
    if (this._lyra_boss != null) {
      this._lyra_boss.reset_fight();
    }
    this._cinematic_lock = false;
  }

  async _run_chapter2_bridge() {
    this._ch2_bridge_seen = true;
    this._cinematic_lock = true;
    SaveManager.set_quest('MQ_02_BLIND_LIGHTHOUSE', 'ACTIVE');
    this._connect_south();
    this.menu_save_state();
    SaveManager.save_game();
    this._play_sfx('glitch', 0, 0.78);
    this._shake(0.45, 0.70);
    this._flash(new Color(0.28, 0.06, 0.42, 0.72), 0.65);
    if (this._hud != null && this._hud.has_method('blink_rot')) {
      this._hud.blink_rot(3.2);
    }
    await this._say([['Kael', 'Phía tây bắc… Khói đen đang trỏ về phía biển.'], ['Kael', 'Ta sẽ rời làng theo lối bắc, hỏi đường ở lối vào Trấn Dawnlight.']]);
    this._cinematic_lock = false;
    this._sync_hud();
  }

  // Nhánh A sau khi hạ Lyra: Kael chém vào Pha Lê -> vết nứt sáng lan dần, Pha Lê rung lắc, lõi loé sáng
  // -> vỡ tung thành mảnh tinh thể văng khắp hầm, sóng xung kích tím quét qua.
  async _shatter_barrier_crystal() {
    let refs = this._zone_refs.crypt;
    let root = refs.crystal;
    let light = refs.crystal_light;
    let core = refs.crystal_core;
    let shell = refs.crystal_mat;
    let cracks = refs.crystal_cracks;
    let zoff = $c(ZONE_OFFSETS.crypt);
    this._cam_target = $add(zoff, new Vector3(0, 1.6, -2));
    let center = $add(zoff, root.position);
    this._play_sfx('clang', 0, 0.62);
    this._spawn_hit_burst_3d(center, new Color(1.6, 1.4, 1.8, 1), 2.6, new Color(1, 0.8, 1), 10);
    this._shake(0.22, 0.3);
    let base_x = root.position.x;
    for (let i = 0, n1 = cracks.size(); i < n1; i++) {
      cracks[i].visible = true;
      if (i % 3 === 0) {
        this._play_sfx('clang', -9, 1.5 + i * 0.06);
      }
      light.light_energy = 3 + i * 0.4 + Math.random() * 0.8;
      shell.emission_energy_multiplier = 0.7 + i * 0.15;
      root.position.x = base_x + randf_range(-0.05, 0.05) * (1 + i * 0.1);
      await this.get_tree().create_timer(0.08).timeout;
    }
    core.scale = new Vector3(1.5, 1.5, 1.5);
    this._play_sfx('hiss', 0, 1.3);
    this._shake(0.3, 0.5);
    await this.get_tree().create_timer(0.35).timeout;
    root.position.x = base_x;
    // Vỡ tung
    center = $add(zoff, root.position);
    root.visible = false;
    refs.beam.visible = false;
    this._play_sfx('clang', 1, 0.45);
    this._play_sfx('hiss', 1, 0.72);
    this._play_sfx('glitch', -2, 0.6);
    this._flash(new Color(1, 0.92, 1, 0.95), 0.9);
    this._shake(0.7, 0.95);
    this._spawn_hit_burst_3d(center, new Color(1.6, 1.1, 1.8, 1), 5.6, new Color(0.90, 0.45, 1), 26);
    this._spawn_crystal_shards(center);
    this._spawn_shockwave($add(zoff, new Vector3(0, 0.08, root.position.z)), new Color(0.85, 0.5, 1, 0.85));
    this._spawn_shockwave(center, new Color(1, 0.85, 1, 0.9));
    await this.get_tree().create_timer(1.2).timeout;
  }

  _spawn_shockwave(pos, col) {
    let mi = new MeshInstance3D();
    let tm = new TorusMesh();
    tm.inner_radius = 0.82;
    tm.outer_radius = 1;
    tm.rings = 40;
    tm.ring_segments = 4;
    mi.mesh = tm;
    let m = new StandardMaterial3D();
    m.albedo_color = col.copy();
    m.emission_enabled = true;
    m.emission = new Color(col.r, col.g, col.b);
    m.emission_energy_multiplier = 2.5;
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
    mi.material_override = m;
    mi.position = pos.copy();
    mi.scale = new Vector3(0.3, 0.3, 0.3);
    this.add_child(mi);
    let tw = this.create_tween();
    tw.set_parallel(true);
    tw.tween_property(mi, 'scale', new Vector3(7, 1, 7), 0.7).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC);
    tw.tween_property(m, 'albedo_color:a', 0, 0.7);
    tw.chain().tween_callback(() => mi.queue_free());
  }

  _spawn_crystal_shards(origin) {
    if (this._shard_meshes.is_empty()) {
      for (let k = 0; k < 8; k++) {
        let r = randf_range(0.04, 0.10);
        let h = randf_range(0.08, 0.26);
        this._shard_meshes.push(Builders.make_crystal_mesh(r, h, h * randf_range(0.4, 0.9), h * randf_range(0.2, 0.6), 4 + k % 3, 100 + k));
      }
    }
    for (let i = 0; i < 40; i++) {
      let sh = new MeshInstance3D();
      sh.mesh = this._shard_meshes[i % this._shard_meshes.size()];
      let sc = randf_range(0.7, 1.6);
      sh.scale = new Vector3(sc, sc, sc);
      let mat = new StandardMaterial3D();
      let bright = i % 3 === 0;
      mat.albedo_color = bright ? new Color(0.95, 0.82, 1, 0.9) : new Color(0.62, 0.40, 0.95, 0.85);
      mat.emission_enabled = true;
      mat.emission = bright ? new Color(0.85, 0.50, 1) : new Color(0.48, 0.20, 0.85);
      mat.emission_energy_multiplier = bright ? 3 : 1.4;
      mat.roughness = 0.1;
      mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
      mat.cull_mode = BaseMaterial3D.CULL_DISABLED;
      sh.material_override = mat;
      sh.position = $add(origin, new Vector3(randf_range(-0.25, 0.25), randf_range(-0.4, 0.5), randf_range(-0.25, 0.25)));
      sh.rotation = new Vector3(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      this.add_child(sh);
      let ang = Math.random() * TAU;
      let spd = randf_range(2.5, 8.5);
      this._shards.push(new Dict({ mesh: sh, mat: mat, vel: new Vector3(Math.cos(ang) * spd, randf_range(1.5, 7), Math.sin(ang) * spd), spin: new Vector3(randf_range(-9, 9), randf_range(-9, 9), randf_range(-9, 9)), t: 0, dur: randf_range(2.4, 3.4), floor: ZONE_OFFSETS[this._cur_zone].y + 0.03 }));
    }
  }

  // STAR OCEAN 2R COMBAT VFX & DAWNLIGHT WOODS COMBAT
  _spawn_slash_fx_3d(pos, dir_2d, tex, tint, size_m, tilt_x, tilt_z, light_col) {
    let pivot = new Node3D();
    let d2 = dir_2d.length_squared() > 0.001 ? dir_2d.normalized() : new Vector2(1, 0);
    pivot.position = $add(pos, new Vector3(d2.x * 0.45, 0.92, d2.y * 0.45));
    pivot.rotation.y = Math.atan2(-d2.y, d2.x);
    let tn = new Node3D();
    tn.rotation_degrees = new Vector3(tilt_x, 0, tilt_z);
    pivot.add_child(tn);
    let mi = new MeshInstance3D();
    let qm = new QuadMesh();
    qm.size = new Vector2(size_m, size_m);
    mi.mesh = qm;
    let mat = new StandardMaterial3D();
    mat.albedo_texture = tex;
    mat.albedo_color = tint.copy();
    mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
    mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD;
    mat.cull_mode = BaseMaterial3D.CULL_DISABLED;
    mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR;
    mat.render_priority = 4;
    mi.material_override = mat;
    mi.rotation.z = -0.58;
    tn.add_child(mi);
    let ol = new OmniLight3D();
    ol.light_color = light_col.copy();
    ol.light_energy = 2.6;
    ol.omni_range = 5.4;
    pivot.add_child(ol);
    this.add_child(pivot);
    this._slashes.push(new Dict({ root: pivot, quad: mi, mat: mat, light: ol, tint: tint.copy(), t: 0, dur: 0.24, start_roll: -0.58, sweep: 1.08, base_energy: 2.6 }));
  }

  _spawn_hit_burst_3d(pos, tint, size_m, light_col, sparks = 10) {
    let root = new Node3D();
    root.position = pos.copy();
    let mi = new MeshInstance3D();
    let qm = new QuadMesh();
    qm.size = new Vector2(size_m, size_m);
    mi.mesh = qm;
    let mat = new StandardMaterial3D();
    mat.albedo_texture = this._hit_starburst_tex;
    mat.albedo_color = tint.copy();
    mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
    mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD;
    mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED;
    mat.billboard_keep_scale = true;
    mat.cull_mode = BaseMaterial3D.CULL_DISABLED;
    mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
    mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR;
    mat.render_priority = 5;
    mi.material_override = mat;
    mi.scale = new Vector3(0.45, 0.45, 0.45);
    root.add_child(mi);
    let ol = new OmniLight3D();
    ol.light_color = light_col.copy();
    ol.light_energy = 3;
    ol.omni_range = 6;
    root.add_child(ol);
    this.add_child(root);
    this._bursts.push(new Dict({ root: root, mesh: mi, mat: mat, light: ol, tint: tint.copy(), t: 0, dur: 0.25, base_energy: 3 }));
    for (let i = 0, n1 = sparks; i < n1; i++) {
      let smi = new MeshInstance3D();
      let bm = new BoxMesh();
      bm.size = new Vector3(0.022, 0.022, randf_range(0.30, 0.65));
      smi.mesh = bm;
      let smat = new StandardMaterial3D();
      smat.albedo_color = new Color(Math.min(1.5, light_col.r + 0.35), Math.min(1.5, light_col.g + 0.35), Math.min(1.5, light_col.b + 0.35), 1);
      smat.emission_enabled = true;
      smat.emission = light_col.copy();
      smat.emission_energy_multiplier = 3;
      smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA;
      smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED;
      smi.material_override = smat;
      this.add_child(smi);
      smi.position = pos.copy();
      let ang = Math.random() * TAU;
      let spd = randf_range(4, 9.5);
      let vel = new Vector3(Math.cos(ang) * spd, randf_range(1.6, 6.8), Math.sin(ang) * spd * 0.65);
      if (vel.length_squared() > 0.01) {
        smi.look_at($add(pos, vel), Vector3.UP);
      }
      this._sparks.push(new Dict({ mesh: smi, mat: smat, vel: vel.copy(), t: 0, dur: randf_range(0.20, 0.40) }));
    }
  }

  _draw_sword() {
    if (!this._sword_picked || this._sword_drawn || this._sword_draw_t > 0 || this._sword_sheathe_t > 0 || this._p_dash_t > 0) {
      return false;
    }
    this._p_sitting = false;
    this._sword_drawn = true;
    this._sword_draw_t = 0.52;
    this._sword_sheathe_t = 0;
    this._slash_t = 0;
    this._p_combo = 0;
    this._play_sfx('clang', -11, 0.78);
    this._update_sword_stance_frame();
    return true;
  }

  _sheathe_sword(instant = false) {
    if (!this._sword_drawn && this._sword_draw_t <= 0 && this._sword_sheathe_t <= 0) {
      return false;
    }
    if (instant) {
      this._sword_drawn = false;
      this._sword_draw_t = 0;
      this._sword_sheathe_t = 0;
      this._slash_t = 0;
      this._p_combo = 0;
      this._p_guarding = false;
      if (this._player_spr != null && this._kael_walk_tex != null) {
        this._player_spr.texture = this._kael_walk_tex;
        this._player_spr.hframes = 12;
        this._player_spr.vframes = 16;
        this._player_spr.flip_h = false;
        this._player_spr.frame_coords = new Vector2i(0, this._p_dir_idx);
      }
      return true;
    }
    if (this._sword_sheathe_t > 0) {
      return false;
    }
    this._sword_drawn = false;
    this._sword_draw_t = 0;
    this._sword_sheathe_t = 0.50;
    this._sword_run = false;
    this._slash_t = 0;
    this._p_combo = 0;
    this._p_guarding = false;
    this._play_sfx('clang', -13, 0.62);
    this._update_sword_stance_frame();
    return true;
  }

  /** Tự tra kiếm: đang chạy mà đã thôi giao chiến một lúc (chân vẫn chạy), hoặc đứng yên đủ lâu. */
  _auto_sheathe(delta) {
    const busy = this._slash_t > 0 || this._p_atk_cd > 0 || this._p_hurt_t > 0 || this._p_guarding || this._sword_draw_t > 0;
    this._sword_rest_t = busy ? 0 : this._sword_rest_t + delta;
    this._sword_still_t = busy || this._p_moving ? 0 : this._sword_still_t + delta;
    if (this._sword_drawn && this._p_moving && this._p_sprinting && this._p_dash_t <= 0 && this._sword_rest_t >= SHEATHE_AFTER) {
      this._sword_run = this._sheathe_sword(false);
    } else if (this._sword_drawn && this._sword_still_t >= SHEATHE_IDLE) {
      this._sheathe_sword(false);
    }
  }

  _update_sword_stance_frame() {
    if (this._player_spr == null || this._sword_stance_tex == null) {
      return;
    }
    const d8 = ((this._p_dir_idx % 8) + 8) % 8;
    if (this._sword_draw_t > 0) {
      if (!$eq(this._player_spr.texture, this._sword_stance_tex)) {
        this._player_spr.texture = this._sword_stance_tex;
        this._player_spr.hframes = 8;
        this._player_spr.vframes = 32;
      }
      this._player_spr.flip_h = false;
      this._player_spr.frame_coords = new Vector2i($int(clampf(1 - this._sword_draw_t / 0.52, 0, 0.999) * 8), d8);
    } else if (this._sword_sheathe_t > 0) {
      const run = this._sword_run && this._p_moving && this._sword_run_tex != null, tex = run ? this._sword_run_tex : this._sword_stance_tex;
      if (!$eq(this._player_spr.texture, tex)) {
        this._player_spr.texture = tex;
        this._player_spr.hframes = 8;
        this._player_spr.vframes = run ? 8 : 32;
      }
      this._player_spr.flip_h = false;
      this._player_spr.frame_coords = new Vector2i($int(clampf(1 - this._sword_sheathe_t / 0.50, 0, 0.999) * 8), (run ? 0 : 8) + d8);
    } else if (!this._sword_drawn && this._kael_walk_tex != null) {
      if (!$eq(this._player_spr.texture, this._kael_walk_tex)) {
        this._player_spr.texture = this._kael_walk_tex;
        this._player_spr.hframes = 12;
        this._player_spr.vframes = 16;
      }
      this._player_spr.flip_h = false;
      this._player_spr.frame_coords = new Vector2i(0, d8);
    }
  }

  _player_attack() {
    if (!this._sword_picked || this._p_atk_cd > 0 || this._p_dash_t > 0) {
      return;
    }
    if (this._sword_sheathe_t > 0 && this._sword_run) {   // tự tra dở tay thì chém được ngay
      this._sword_sheathe_t = 0;
      this._sword_drawn = true;
    }
    if (this._sword_draw_t > 0 || this._sword_sheathe_t > 0) {
      return;
    }
    if (!this._sword_drawn) {
      this._draw_sword();
      return;
    }
    this._p_atk_cd = 0.30;
    this._p_combo = (this._p_combo % 3) + 1;
    this._p_combo_reset = 0.85;
    this._slash_t = 0.28;
    this._slash_row = clampi(this._p_combo, 1, 3);
    this._play_sfx('clang', -6, 1.05 + this._p_combo * 0.09);
    let axis = KaelDiagonal.input_axis();
    let atk_dir = (!$eq(axis, Vector2.ZERO) ? axis : this._p_facing_vec).normalized();
    this._strike_dir = this._vec_to_dir8(atk_dir);
    if (this._p_combo === 1) {
      this._spawn_slash_fx_3d(this._player.position, atk_dir, this._slash_hero_tex, new Color(1.45, 1.38, 1.10, 1), 3, -64, 12, new Color(1, 0.90, 0.54));
    } else if (this._p_combo === 2) {
      this._spawn_slash_fx_3d(this._player.position, atk_dir, this._slash_hero_tex, new Color(1.10, 1.42, 1.55, 1), 3.15, -24, -38, new Color(0.70, 0.94, 1));
    } else {
      this._spawn_slash_fx_3d(this._player.position, atk_dir, this._slash_hero_tex, new Color(1.55, 1.35, 0.82, 1), 3.85, -14, 74, new Color(1, 0.82, 0.36));
    }
    let dmg = (this._p_combo === 3 ? 24 : 16) + (this._side != null ? this._side.dmg_bonus() : 0);
    if (this._cur_zone === 'crypt' && this._lyra_boss != null && this._lyra_boss.active) {
      this._lyra_boss.take_hit(dmg);
      return;
    }
    if (this._side != null && this._side.player_attack(dmg) && this._cur_zone !== 'woods') {
      return;
    }
    if (this._cur_zone !== 'woods') {
      return;
    }
    let zoff = $c(ZONE_OFFSETS.woods);
    for (const e of this._woods_enemies) {
      if ($t(e.dead) || $t(e.dying)) {
        continue;
      }
      let en = e.node;
      let world_e = $add(zoff, en.position);
      if (world_e.distance_to(this._player.position) < 2.9) {
        e.hp = $float(e.hp) - dmg;
        e.hurt = 0.20;
        this._on_hit(world_e, dmg);
        this._spawn_hit_burst_3d($add(world_e, new Vector3(0, 0.9, 0)), new Color(1.45, 1.18, 0.68, 1), this._p_combo === 3 ? 2.5 : 2.1, new Color(1, 0.80, 0.36), 12);
        if ($float(e.hp) <= 0) {
          e.dying = true;
          e.death_t = 0.45;
          SaveManager.add_gold(8);
        }
      }
    }
  }

  // Bùa Hộ Mệnh Rơm Khô (SQ_03 nhánh B) — lyra_boss.gd / side_enemy.gd cũng gọi hàm này.
  _side_damage_mult() {
    return this._side != null ? this._side.damage_mult() : 1;
  }

  // INPUT, UPDATE LOOPS & HUD SYNC
  _unhandled_input(event) {
    if (this.on_coast()) {
      if (!this.south.dialog.visible && !this.get_tree().paused && event instanceof InputEventKey && $t(event.pressed) && !$t(event.echo) && event.physical_keycode === KEY_C) {
        this._hud.open_game_menu('journal', this);
        this.get_viewport().set_input_as_handled();
      }
      return;
    }
    if (this._hud != null && this._hud.has_method('is_busy') && $t(this._hud.is_busy())) {
      return;
    }
    if (this._cinematic_lock || this.get_tree().paused) {
      return;
    }
    if (event instanceof InputEventKey && $t(event.pressed) && !$t(event.echo)) {
      let k = event.physical_keycode;
      if (k === KEY_T) {
        this.cycle_tod();
        this.get_viewport().set_input_as_handled();
      } else if (k === KEY_C) {
        if (this._hud != null && this._hud.has_method('open_game_menu')) {
          this._hud.open_game_menu('journal', this);
        } else {
          this._open_codex_journal();
        }
        this.get_viewport().set_input_as_handled();
      } else if (k === KEY_N) {
        if (SaveManager.quest('MQ_01_ROTTING_PRAYER') === 'ACTIVE' && SaveManager.stage('MQ_01_ROTTING_PRAYER') >= 1 && !this._is_night) {
          this._set_clock(1320);
          this._toast('Màn đêm 22:00 đã buông xuống! ' + this._objective_text());
          this.get_viewport().set_input_as_handled();
        }
      } else if (k === KEY_F) {
        let near = this._find_nearest_interaction();
        if (!near.is_empty()) {
          this._interact_with(near);
          this.get_viewport().set_input_as_handled();
        }
      } else if (k === KEY_G) {
        if (this._sword_picked && this._sword_drawn && this._sword_draw_t <= 0 && this._sword_sheathe_t <= 0 && !this.horses?.riding?.on) {
          this._sheathe_sword(false);
          this.get_viewport().set_input_as_handled();
        }
      } else if ([KEY_3, KEY_KP_3, KEY_4, KEY_KP_4].includes(k) && this._side != null) {
        this._side.use_item([KEY_3, KEY_KP_3].includes(k) ? 3 : 4);
        this.get_viewport().set_input_as_handled();
      } else if ((k === KEY_1 || k === KEY_KP_1) && this._side != null) {
        this._side.use_item(1);
        this.get_viewport().set_input_as_handled();
      } else if ((k === KEY_2 || k === KEY_KP_2) && this._side != null) {
        this._side.use_item(2);
        this.get_viewport().set_input_as_handled();
      } else if (k === KEY_J) {
        this._player_attack();
        this.get_viewport().set_input_as_handled();
      } else if (k === KEY_SPACE || k === KEY_K) {
        if (this._p_dash_cd <= 0 && this._p_st >= DASH_COST) {
          this._p_st -= DASH_COST;
          this._p_dash_t = 0.22;
          this._p_dash_cd = DASH_CD;
          this._p_dash_dir = this._p_facing_vec.normalized();
          this.get_viewport().set_input_as_handled();
        }
      } else if (k === KEY_L) {
        if (this._sword_picked && !this._sword_drawn) {
          this._draw_sword();
        } else if (this._sword_drawn && this._sword_draw_t <= 0 && this._sword_sheathe_t <= 0) {
          this._p_parry_t = 0.28;
          this._p_guarding = true;
        }
        this.get_viewport().set_input_as_handled();
      }
    } else if (event instanceof InputEventMouseButton && $t(event.pressed) && event.button_index === MOUSE_BUTTON_LEFT) {
      if (this._sword_picked && !this.horses?.riding?.on) {
        this._player_attack();
      }
    }
  }

  _edge_exit_ok(oid) {
    if (this._side != null && !this._side.interactable_ok(oid)) {
      return false;
    }
    if (this._main != null && !this._main.interactable_ok(oid)) {
      return false;
    }
    return true;
  }

  async _check_edge_exits(busy) {
    if (this._edge_busy || this._cinematic_lock || busy || this.get_tree().paused) {
      return;
    }
    if (this._lyra_fight_on || (this._side != null && this._side.fight_on)) {
      return;
    }
    // The southern clearings share a walkable strip, not just their north gates.
    // Change ownership before hitting either perimeter. Leave position and velocity intact.
    let p = this._player.position.copy();
    let next = '';
    // The old gate is only a landmark. The eastern forest shares this whole bank.
    if (p.z >= -39.5 && p.z <= 31.8) {
      if (this._cur_zone === 'village' && p.x < -24.4) {
        next = 'woods';
      } else if (this._cur_zone === 'woods' && p.x > -24) {
        next = 'village';
      }
    }
    if (p.z >= 30.4 && p.z <= 46) {
      if (this._cur_zone === 'well' && p.x < -95.55) {
        next = 'den';
      } else if (this._cur_zone === 'den' && p.x > -95.45) {
        next = 'well';
      }
    }
    if (p.x > -97.2 && p.x < -85.4) {
      if (this._cur_zone === 'woods' && p.z > 30.45) {
        next = p.x < -95.5 ? 'den' : 'well';
      } else if (['well', 'den'].includes(this._cur_zone) && p.z < 30.35) {
        next = 'woods';
      }
    }
    if (next !== '') {
      this._edge_busy = true;
      if (next === 'den') {
        await this._interact_object('mq_to_den');
      } else {
        this._enter_zone(next, $sub(p, ZONE_OFFSETS[next]), true);
      }
      this._edge_busy = false;
      return;
    }
    let local_p = $sub(this._player.position, ZONE_OFFSETS[this._cur_zone]);
    for (const obj of this._interactables) {
      if ($in(obj.id, ['west_gate', 'woods_to_village'])) {
        continue;
      }
      if (obj.zone !== this._cur_zone || !CROSSINGS.has(obj.id)) {
        continue;
      }
      let normal = $c(CROSSINGS[obj.id]);
      let diff = new Vector2(local_p.x - obj.pos.x, local_p.z - obj.pos.z);
      let depth = diff.dot(normal);
      // Switch only AFTER crossing the shared plane. A small dead band
      // lets the player reverse immediately without switching every frame.
      if (depth < 0.045 || depth > 3.2 || Math.abs(diff.cross(normal)) > $float(obj.radius)) {
        continue;
      }
      if (!this._edge_exit_ok(obj.id)) {
        continue;
      }
      this._edge_busy = true;
      await this._interact_object(obj.id);
      this._edge_busy = false;
      return;
    }
    await this._check_clearing(p);
  }

  /** Đất rừng đi được mọi phía, nên vào hay ra một khu nhiệm vụ không qua đúng lối cũ thì vẫn phải đổi khu theo chỗ Kael đứng. */
  async _check_clearing(p) {
    const inside = (z, more) => { const o = ZONE_OFFSETS[z], e = EXTENTS[z]; return Math.abs(p.x - o.x) < e.x + more && Math.abs(p.z - o.z) < e.y + more; };
    let next = '';
    if (CLEARINGS[this._cur_zone]) {
      if (!inside(this._cur_zone, 3)) next = p.x > -24 ? 'village' : 'woods';
    } else if (['woods', 'village'].includes(this._cur_zone)) {
      next = Object.keys(CLEARINGS).find((z) => inside(z, -4) && this._edge_exit_ok(CLEARINGS[z])) ?? '';      // lùi vào 4 m, quá các lối ra cũ, để không đổi qua đổi lại
    }
    if (next === '') return;
    this._edge_busy = true;
    if (next === 'den' || next === 'cliff') await this._interact_object(CLEARINGS[next]);      // hai khu này có lời thoại lần đầu
    else this._enter_zone(next, $sub(p, ZONE_OFFSETS[next]), true);
    this._edge_busy = false;
  }

  _find_nearest_interaction() {
    if (this._lyra_fight_on || (this._side != null && this._side.fight_on)) {
      return new Dict();
    }
    let zoff = $c(ZONE_OFFSETS[this._cur_zone]);
    let local_p = $sub(this._player.position, zoff);
    let best = new Dict();
    let best_d = 999;
    for (const n of this._npcs) {
      if (n.zone !== this._cur_zone) {
        continue;
      }
      let node = n.node;
      if (!node.visible) {
        continue;
      }
      let d = node.position.distance_to(local_p);
      if (node === this._near_last) {
        d -= 0.35; // hai người đứng sát nhau: giữ người đang chọn, chữ F không nhảy qua nhảy lại
      }
      if (d < 2.4 && d < best_d) {
        best_d = d;
        best = n;
      }
    }
    for (const obj of this._interactables) {
      if (obj.zone !== this._cur_zone) {
        continue;
      }
      let oid = obj.id;
      if (EDGE_EXITS.includes(oid)) {
        continue; // lối ra mép bản đồ: đi bộ qua là sang khu, không hiện [F]
      }
      if (this._side != null && !this._side.interactable_ok(oid)) {
        continue;
      }
      if (this._main != null && !this._main.interactable_ok(oid)) {
        continue;
      }
      if (oid === 'stool_gear' && this._sword_picked) {
        continue;
      }
      if (oid === 'backroom_bed' && (SaveManager.stage('MQ_01_ROTTING_PRAYER') < 1 || this._is_night)) {
        continue;
      }
      if (oid.startsWith('sun_herb_')) {
        let idx = $int(oid.replaceAll('sun_herb_', ''));
        if ($t(this._zone_refs.woods.herbs[idx].collected)) {
          continue;
        }
      }
      let d = obj.pos.distance_to(local_p);
      if (d < $float(obj.radius) && d < best_d) {
        best_d = d;
        best = obj;
      }
    }
    return best;
  }

  _physics_process(delta) {
    this._time_acc += delta;
    let fade = Math.max(smoothstep(1170, 1320, this._minutes), 1 - smoothstep(300, 395, this._minutes));
    let power = OUTDOOR_ZONES.includes(this._cur_zone) ? 0.82 * fade : this._cur_zone.startsWith('crypt') ? 3 : this._cur_zone === 'church' ? 0.5 : 0;
    this._night_glow.light_energy = move_toward(this._night_glow.light_energy, power, delta * 1.6);
    this._night_glow.visible = this._night_glow.light_energy > 0.001;
    if (this.south != null && $t(this.south.on_road)) {
      return;
    }
    this._snap_village_heights();
    this._update_zone_animations(delta);
    if (OUTDOOR_ZONES.includes(this._cur_zone)) {
      this._update_view();
      this._blend_light(delta);
      this._occlusion_clock += delta;
      if (this._occlusion_clock >= 0.05) {
        this._update_house_occlusion(this._occlusion_clock);
        this._update_tree_occlusion(this._occlusion_clock);
        this._update_terrain_occlusion(this._occlusion_clock);
        this._occlusion_clock = 0;
      }
    }
    this._update_vfx(delta);
    let busy = this._hud != null && this._hud.has_method('is_busy') && $t(this._hud.is_busy());
    if (!this._cinematic_lock && !busy && !this.get_tree().paused) {
      this._update_clock(delta);
      this._update_schedules(delta);
      this._update_player(delta);
      let crossing_point = new Vector2(this._player.position.x, this._player.position.z);
      let from_meadow = this._cur_zone === 'village' && this.at_south_meadow(crossing_point) && crossing_point.y >= 43.35;
      if (this.south != null && from_meadow) {
        this.menu_save_state();
        this.south.enter_road(new Vector2(this._player.position.x, this._player.position.z - SEAM));
        return;
      }
      if (this._cur_zone === 'village' && !this._maren_intro_done && this._npc_has_quest('maren') && $t(this._maren_village.is_visible_in_tree())) {
        let gap = this._player.position.distance_to(this._maren_village.global_position);
        if (gap < 2.65 && Math.hypot(this._player.position.x - flipX(0), this._player.position.z) < 5) {
          this._meet_maren();
        }
      }
      if (this._cur_zone !== 'woods') {
        for (const e of this._woods_enemies) {
          if ($t(e.dead)) {
            e.dead_t = e.get('dead_t', 0) + delta;
          }
        }
      }
      if (this._cur_zone === 'woods') {
        this._update_woods_enemies(delta);
      } else if (this._lyra_boss != null && this._lyra_boss.active) {
        this._lyra_boss.tick(delta);
      }
      if (this._side != null) {
        this._side.tick(delta);
      }
      if (this._main != null) {
        this._main.tick(delta);
      }
    } else {
      this._p_moving = false;
      this._update_player_anim(delta);
    }
    // Cả lịch trình và nhiệm vụ có thể di chuyển NPC trong cùng một khung hình.
    this._ground_village_npcs();
    this._update_npcs_and_prompt(delta, busy);
    this._check_edge_exits(busy);
    this._update_camera(delta);
    if (this._bokeh != null) {
      this._bokeh.tick(delta);
    }
    this._sync_hud_vitals_only();
  }

  // Màu đốm bokeh theo khu và ngày/đêm: nắng vàng ấm ngoài trời, đom đóm xanh lạnh ban đêm,
  // ánh nến ấm trong nhà, tím mờ trong hầm mộ.
  _apply_bokeh_mood() {
    if (this._bokeh == null) {
      return;
    }
    let col = new Color(1, 0.84, 0.50);
    let st = 1;
    if (this._cur_zone.startsWith('crypt')) {
      col = new Color(0.74, 0.52, 1);
      st = 0.55;
    } else if (['backroom', 'church', 'garan_house', 'blades', 'coats'].includes(this._cur_zone)) {
      col = new Color(1, 0.74, 0.42);
      st = 0.6;
    } else if (this._is_night) {
      col = new Color(0.55, 0.74, 1);
      st = 0.7;
    }
    this._bokeh.set_mood(col, st, true);
  }

  _update_zone_animations(delta) {
    if (this._cur_zone === 'backroom') {
      let b_lights = this._zone_refs.backroom.lights;
      this._zone_refs.backroom.sunbeam.visible = !this._is_night;
      b_lights[0].visible = !this._is_night;
      if (b_lights.size() >= 3) {
        b_lights[1].light_energy = 1.30 + Math.sin(this._time_acc * 11) * 0.16;
        b_lights[2].light_energy = 1.80 + Math.cos(this._time_acc * 8.5) * 0.14;
      }
    } else if (this._cur_zone === 'village') {
      let fl = this._zone_refs.village.forge_light;
      if (fl != null) {
        fl.light_energy = 1.8 + Math.sin(this._time_acc * 12) * 0.30;
      }
    } else if (this._cur_zone === 'church' && this._is_night) {
      for (const candle of $iter(this._zone_refs.church.aisle_lights)) {
        let lamp = candle;
        let t = this._time_acc + lamp.position.x + lamp.position.z;
        lamp.light_energy = 1.45 + Math.sin(t * 8.3) * 0.10 + Math.sin(t * 13.7) * 0.05;
      }
    } else if (this._cur_zone === 'crypt') {
      let ci = 0;
      for (const cl of $iter(this._zone_refs.crypt.candle_lights)) {
        let l = cl;
        let be = $float(l.get_meta('base_energy', 1));
        l.light_energy = be * (0.86 + 0.10 * Math.sin(this._time_acc * 9 + ci * 1.9) + 0.06 * Math.sin(this._time_acc * 23 + ci * 4.1));
        ci += 1;
      }
      let fi = 0;
      for (const fm of $iter(this._zone_refs.crypt.candle_flames)) {
        fm.scale.y = 0.85 + 0.25 * Math.abs(Math.sin(this._time_acc * 7 + fi * 2.3));
        fi += 1;
      }
      let cr = this._zone_refs.crypt.crystal;
      let ri = 0;
      for (const rg of $iter(this._zone_refs.crypt.crystal_rings)) {
        rg.rotate_object_local(Vector3.UP, delta * (ri === 0 ? 0.9 : -1.3));
        ri += 1;
      }
      let core = this._zone_refs.crypt.crystal_core;
      if (core != null) {
        let pulse = 1 + 0.08 * Math.sin(this._time_acc * 4);
        core.scale = new Vector3(pulse, pulse, pulse);
      }
      if (cr != null && cr.visible) {
        cr.rotation.y += delta * 1.15;
        cr.position.y = 2.85 + Math.sin(this._time_acc * 2.6) * 0.16;
      }
    }
  }

  _update_player(delta) {
    this._p_atk_cd = Math.max(0, this._p_atk_cd - delta);
    this._p_dash_cd = Math.max(0, this._p_dash_cd - delta);
    this._p_parry_t = Math.max(0, this._p_parry_t - delta);
    this._enemy_danger_t = Math.max(0, this._enemy_danger_t - delta);
    this._p_hurt_t = Math.max(0, this._p_hurt_t - delta);
    this._slash_t = Math.max(0, this._slash_t - delta);
    this._sword_draw_t = Math.max(0, this._sword_draw_t - delta);
    this._sword_sheathe_t = Math.max(0, this._sword_sheathe_t - delta);
    this._p_combo_reset = Math.max(0, this._p_combo_reset - delta);
    if (this._p_combo_reset <= 0) {
      this._p_combo = 0;
    }
    this._p_guarding = this._sword_drawn && this._sword_draw_t <= 0 && this._sword_sheathe_t <= 0 && (Input.is_key_pressed(KEY_L) || Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT));
    this._p_guard_t = (this._p_guarding || this._p_parry_t > 0) ? (this._p_guard_t + delta) : 0;
    this._p_st = this._p_breath.step(this._p_st, this._p_max_st, delta, this._p_sprinting && this._p_moving, 26 * (this.sea_breeze ? 1.1 : 1));
    if (this._p_sitting) {
      let any_key = KaelDiagonal.input_axis().length() > 0;
      for (const kk of [KEY_A, KEY_D, KEY_W, KEY_S, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN]) {
        if (Input.is_key_pressed(kk)) {
          any_key = true;
        }
      }
      if (any_key) {
        this._p_sitting = false;
        this._toast('Kael đứng dậy.');
      } else {
        this._player.velocity = Vector3.ZERO.copy();
        this._p_moving = false;
        this._update_player_anim(delta);
        return;
      }
    }
    if (this._p_dash_t > 0) {
      this._p_dash_t -= delta;
      this._player.velocity.x = this._p_dash_dir.x * 11.2;
      this._player.velocity.z = this._p_dash_dir.y * 11.2;
      this._p_moving = true;
    } else {
      let mv = KaelDiagonal.input_axis();       // đã tính khung hình soi gương: A luôn là bên trái màn hình
      if (this.south != null && this._cur_zone === 'village' && $eq(mv, Vector2.ZERO) && Input.is_key_pressed(KEY_E)) {
        let here = new Vector2(this._player.position.x, this._player.position.z - SEAM);
        if (this._player.position.z >= 24 && this.south.coast.trail_distance(here) < 3.35) {
          mv = here.direction_to(this.south.approach(here));
        } else if (this._player.position.z >= 10 && this._player.position.z < 26 && Math.abs(this._player.position.x) < 2) {
          mv = new Vector2(-this._player.position.x, 1.5);
        }
      }
      this._p_sprinting = Input.is_key_pressed(KEY_SHIFT) && !this._p_guarding && !this._p_breath.winded;
      let spd = this._p_sprinting ? 5.6 : 3.6;
      if (this._sword_draw_t > 0 || (this._sword_sheathe_t > 0 && !this._sword_run)) {
        spd *= 0.30;
      }
      if (this._p_slow_t > 0) { // dính tơ nhện
        this._p_slow_t -= delta;
        spd *= 0.5;
      }
      if (mv.length_squared() > 0.01) {
        if (!this._woke_moved && this._cur_zone === 'backroom') {
          this._trigger_first_movement_pain();
        }
        mv = mv.normalized();
        this._p_facing_vec = mv.copy();
        this._p_dir_idx = this._vec_to_dir8(mv);
        if (Math.abs(mv.x) > 0.15) {
          this._p_face_left = (mv.x < 0);
        }
        this._player.velocity.x = mv.x * spd;
        this._player.velocity.z = mv.y * spd;
        this._p_moving = true;
      } else {
        this._player.velocity.x = move_toward(this._player.velocity.x, 0, 24 * delta);
        this._player.velocity.z = move_toward(this._player.velocity.z, 0, 24 * delta);
        this._p_moving = false;
      }
    }
    this._player.velocity.y = $t(this._player.is_on_floor()) ? -0.1 : (this._player.velocity.y - 18 * delta);
    this._player.move_and_slide();
    this._keep_on_ground();
    this._auto_sheathe(delta);
    this._update_player_anim(delta);
  }

  /** Rơi khỏi thềm, ra khỏi đất liền thì về chỗ đứng chắc gần nhất. */
  _keep_on_ground() {
    if (this._safe_zone === this._cur_zone) {
      let origin = $c(ZONE_OFFSETS[this._cur_zone]);
      let local = $sub(this._player.position, origin);
      let low = this._on_low_ground(), lost = !low && local.y < -0.45;
      if (OUTDOOR_ZONES.includes(this._cur_zone)) {
        let half = $c(EXTENTS[this._cur_zone]);
        lost = lost || this._off_land(local, half);
      }
      if (lost) {
        this._player.position = $add(this._safe_floor, $mul(Vector3.UP, 0.05));
        this._player.velocity = Vector3.ZERO.copy();
        this._p_dash_t = 0;
      } else if (!low && OUTDOOR_ZONES.includes(this._cur_zone) && local.y < -0.005) {
        this._player.position.y = origin.y + 0.015;
        this._player.velocity.y = 0;
      } else if ($t(this._player.is_on_floor()) && (low || local.y >= -0.02)) {
        this._safe_floor = this._player.position.copy();
      }
    }
  }

  _vec_to_dir8(v) {
    let deg = rad_to_deg(Math.atan2(v.y, v.x));
    if (deg < 0) {
      deg += 360;
    }
    return $int(round(fmod(deg - 90 + 360, 360) / 45)) % 8;
  }

  _update_player_anim(delta) {
    if ((this._sword_draw_t > 0 || this._sword_sheathe_t > 0) && this._sword_stance_tex != null) {
      this._update_sword_stance_frame();
    } else if (this._slash_t > 0 && this._diagonal_tex != null) {
      KaelDiagonal.play(this._player_spr, this._diagonal_tex, this._strike_dir, this._slash_row, this._slash_t);
    } else if (this._slash_t > 0) {
      if (!$eq(this._player_spr.texture, this._kael_act_tex)) {
        this._player_spr.texture = this._kael_act_tex;
        this._player_spr.hframes = 6;
        this._player_spr.vframes = 6;
      }
      this._player_spr.flip_h = this._p_face_left;
      this._player_spr.frame_coords = new Vector2i($int(clampf(1 - this._slash_t / 0.28, 0, 0.999) * 6), this._slash_row);
    } else if (this._p_dash_t > 0) {
      if (!$eq(this._player_spr.texture, this._kael_act_tex)) {
        this._player_spr.texture = this._kael_act_tex;
        this._player_spr.hframes = 6;
        this._player_spr.vframes = 6;
      }
      this._player_spr.flip_h = this._p_face_left;
      this._player_spr.frame_coords = new Vector2i($int(clampf(1 - this._p_dash_t / 0.22, 0, 0.999) * 6), 4);
    } else if (this._p_sitting && this._kael_ext_tex != null) {
      if (!$eq(this._player_spr.texture, this._kael_ext_tex)) {
        this._player_spr.texture = this._kael_ext_tex;
        this._player_spr.hframes = 12;
        this._player_spr.vframes = $idiv(this._kael_ext_tex.get_height(), 128);
      }
      this._player_spr.flip_h = false;
      this._p_anim_t += delta * 4;
      this._player_spr.frame_coords = new Vector2i($int(floor(this._p_anim_t)) % 12, Schedule.act_row('sit', 0));
    } else if ((this._p_guarding || this._p_parry_t > 0) && this._kael_guard_tex != null) {
      if (!$eq(this._player_spr.texture, this._kael_guard_tex)) {
        this._player_spr.texture = this._kael_guard_tex;
        this._player_spr.hframes = 8;
        this._player_spr.vframes = 8;
      }
      this._player_spr.flip_h = false;
      const d8 = ((this._p_dir_idx % 8) + 8) % 8;
      let col;
      if (this._p_parry_t > 0) {
        col = this._p_parry_t > 0.22 ? 0 : this._p_parry_t > 0.11 ? 1 : 2;
      } else if (this._p_guard_t < 0.15) {
        col = Math.min(2, $int(this._p_guard_t / 0.05));
      } else {
        col = 3 + ($int(floor((this._p_guard_t - 0.15) * 6.5)) % 5);
      }
      this._player_spr.frame_coords = new Vector2i(col, d8);
    } else if (this._sword_drawn && this._sword_stance_tex != null) {
      if (!$eq(this._player_spr.texture, this._sword_stance_tex)) {
        this._player_spr.texture = this._sword_stance_tex;
        this._player_spr.hframes = 8;
        this._player_spr.vframes = 32;
      }
      this._player_spr.flip_h = false;
      const d8 = ((this._p_dir_idx % 8) + 8) % 8;
      this._p_anim_t += delta * (this._p_moving ? (this._p_sprinting ? 16.5 : 11.5) : 5.5);
      this._player_spr.frame_coords = new Vector2i($int(floor(this._p_anim_t)) % 8, (this._p_moving ? 24 : 16) + d8);
    } else if (this._p_moving && this._p_sprinting && this._kael_ext_tex != null) {
      // v0.94: chạy 8 hướng (sheet ext hàng 0-7), có pha bay & đổ người về trước
      if (!$eq(this._player_spr.texture, this._kael_ext_tex)) {
        this._player_spr.texture = this._kael_ext_tex;
        this._player_spr.hframes = 12;
        this._player_spr.vframes = $idiv(this._kael_ext_tex.get_height(), 128);
      }
      this._player_spr.flip_h = false;
      this._p_anim_t += delta * 19;
      this._player_spr.frame_coords = new Vector2i($int(floor(this._p_anim_t)) % 12, this._p_dir_idx);
    } else {
      if (!$eq(this._player_spr.texture, this._kael_walk_tex)) {
        this._player_spr.texture = this._kael_walk_tex;
        this._player_spr.hframes = 12;
        this._player_spr.vframes = 16;
      }
      this._player_spr.flip_h = false;
      this._p_anim_t += delta * (this._p_moving ? 13 : 7);
      this._player_spr.frame_coords = new Vector2i($int(floor(this._p_anim_t)) % 12, this._p_moving ? (this._p_dir_idx + 8) : this._p_dir_idx);
    }
    this._player_spr.modulate = (this._p_hurt_t > 0 ? new Color(1.8, 0.65, 0.65) : Color.WHITE).copy();
  }

  _update_woods_enemies(delta) {
    let zoff = $c(ZONE_OFFSETS.woods);
    let local_p = $sub(this._player.position, zoff);
    for (const e of this._woods_enemies) {
      if ($t(e.dead)) {
        // Quỷ Tro hồi sinh ở chỗ cũ sau một lúc, khi Kael đã đi xa
        e.dead_t = e.get('dead_t', 0) + delta;
        if ($float(e.dead_t) > 90 && local_p.distance_to(e.home) > 14) {
          let rn = e.node;
          rn.position = $c(e.home);
          rn.visible = true;
          e.spr.modulate.a = 1;
          e.spr.frame_coords = new Vector2i(0, 0);
          e.hp = $c(e.max_hp);
          e.dead = false;
          e.dying = false;
          e.dead_t = 0;
          e.hurt = 0;
          e.stagger = 0;
          e.windup = 0;
        }
        continue;
      }
      let en = e.node;
      let spr = e.spr;
      let hpbar = e.hpbar;
      if (!hpbar.is_empty()) {
        hpbar.root.visible = !$t(e.dying);
        let fill_m = hpbar.fill;
        fill_m.scale.x = Math.max(0.001, clampf($float(e.hp) / Math.max(1, $float(e.max_hp)), 0, 1));
      }
      if ($t(e.dying)) {
        e.death_t = $float(e.death_t) - delta;
        let f = clampf(1 - $float(e.death_t) / 0.45, 0, 0.999);
        spr.frame_coords = new Vector2i($int(f * 6), 2);
        spr.modulate.a = 1 - f;
        if ($float(e.death_t) <= 0) {
          e.dead = true;
          en.visible = false;
        }
        continue;
      }
      e.hurt = Math.max(0, $float(e.hurt) - delta);
      spr.modulate = ($float(e.hurt) > 0 ? new Color(1.8, 0.6, 0.6) : Color.WHITE).copy();
      let to_p = $sub(local_p, en.position);
      let dist = to_p.length();
      let v2 = new Vector2(to_p.x, to_p.z).normalized();
      if (Math.abs(to_p.x) > 0.1) {
        spr.flip_h = (to_p.x < 0);
      }
      if (!e.has('warn_lbl')) {
        let wl = new Label3D();
        wl.text = '!';
        wl.pixel_size = 0.011;
        wl.font_size = 56;
        wl.outline_size = 14;
        wl.modulate = new Color(1, 0.35, 0.18);
        wl.billboard = BaseMaterial3D.BILLBOARD_ENABLED;
        wl.no_depth_test = true;
        wl.visible = false;
        wl.position = new Vector3(0, 2.35, 0);
        en.add_child(wl);
        e.warn_lbl = wl;
      }
      let wl = e.warn_lbl;
      if ($float(e.strike_t) > 0) {
        wl.visible = false;
        e.strike_t = $float(e.strike_t) - delta;
        let sk = clampf(1 - $float(e.strike_t) / 0.45, 0, 0.999);
        let sh = sk < 0.42 ? 0.34 * (sk / 0.42) : 0.34 * (1 - (sk - 0.42) / 0.58);
        spr.position.x = v2.x * sh;
        spr.position.z = v2.y * sh;
        spr.frame_coords = new Vector2i(2 + $int(sk * 4), 1);
      } else if ($float(e.windup) > 0) {
        e.windup = $float(e.windup) - delta;
        if (dist < 10) this._enemy_danger_t = 0.14;
        let wk = clampf(1 - $float(e.windup) / 0.72, 0, 0.999);
        let parryWin = $float(e.windup) <= 0.30;
        wl.visible = true;
        wl.position.y = 2.25 + 0.16 * wk;
        wl.modulate = parryWin ? new Color(1, 0.94, 0.32) : new Color(1, 0.36, 0.18);
        spr.position.x = -v2.x * 0.25 * wk;
        spr.position.z = -v2.y * 0.25 * wk;
        spr.frame_coords = new Vector2i($float(e.windup) > 0.36 ? 0 : 1, 1);
        spr.modulate = parryWin ? new Color(1.5, 1.15, 0.72) : new Color(1.35, 0.82, 0.72);
        if ($float(e.windup) <= 0) {
          wl.visible = false;
          e.strike_t = 0.45;
          this._spawn_slash_fx_3d($add(zoff, en.position), v2, this._slash_crimson_tex, new Color(1.45, 0.70, 0.78, 1), 2.6, -34, 24, new Color(1, 0.32, 0.36));
          if (dist < 2.3 && this._p_dash_t <= 0) {
            if (this._p_parry_t > 0) {
              this._play_sfx('clang', -1, 1.55);
              this._spawn_hit_burst_3d($add(this._player.position, new Vector3(0, 1, 0)), new Color(1.6, 1.48, 0.92, 1), 3, new Color(1, 0.92, 0.52), 14);
              this._toast('PARRY HOÀN HẢO!');
            } else if (this._p_guarding) {
              this._play_sfx('clang', -4, 1.15);
              this._p_hp = Math.max(10, this._p_hp - 3.5 * this._side_damage_mult());
              this._shake(0.10, 0.10);
              this._spawn_hit_burst_3d($add(this._player.position, new Vector3(0, 1, 0)), new Color(1.35, 1.42, 1.55, 1), 2.2, new Color(0.85, 0.92, 1), 10);
            } else {
              this._p_hp = Math.max(10, this._p_hp - 10 * this._side_damage_mult());
              this._p_hurt_t = 0.22;
              this._shake(0.20, 0.18);
              this._spawn_hit_burst_3d($add(this._player.position, new Vector3(0, 0.95, 0)), new Color(1.4, 0.45, 0.45, 0.95), 1.8, new Color(1, 0.30, 0.28), 8);
            }
          }
          e.atk_cd = 1.25;
        }
      } else if (dist < 7.8 && dist > 1.55) {
        wl.visible = false;
        spr.position.x = 0; spr.position.z = 0;
        en.position.x = clampf(en.position.x + v2.x * 2.4 * delta, Woods.RECT.position.x + 1, Woods.RECT.end.x - 1);
        en.position.z = clampf(en.position.z + v2.y * 2.4 * delta, Woods.RECT.position.y + 1, Woods.RECT.end.y - 1);
        e.anim_t = $float(e.anim_t) + delta * 9;
        spr.frame_coords = new Vector2i($int(floor($float(e.anim_t))) % 6, 0);
      } else if (dist <= 1.55) {
        wl.visible = false;
        spr.position.x = 0; spr.position.z = 0;
        e.atk_cd = $float(e.atk_cd) - delta;
        if ($float(e.atk_cd) <= 0) {
          e.windup = 0.72;
        }
      } else {
        wl.visible = false;
        spr.position.x = 0; spr.position.z = 0;
        e.anim_t = $float(e.anim_t) + delta * 5;
        spr.frame_coords = new Vector2i($int(floor($float(e.anim_t))) % 6, 0);
      }
      // Prevent forest thralls from overlapping Kael
      let dp = new Vector2(en.position.x - local_p.x, en.position.z - local_p.z);
      let d_ep = dp.length();
      if (d_ep < 0.95) {
        let pd = d_ep > 0.01 ? dp.normalized() : new Vector2(1, 0);
        en.position.x = clampf(en.position.x + pd.x * (0.95 - d_ep), Woods.RECT.position.x + 1, Woods.RECT.end.x - 1);
        en.position.z = clampf(en.position.z + pd.y * (0.95 - d_ep), Woods.RECT.position.y + 1, Woods.RECT.end.y - 1);
      }
    }
  }

  _update_vfx(delta) {
    for (let i = this._slashes.size() - 1; i > -1; i--) {
      let s = this._slashes[i];
      s.t = $float(s.t) + delta;
      let f = clampf($float(s.t) / $float(s.dur), 0, 1);
      let q = s.quad;
      let mat = s.mat;
      let ol = s.light;
      let tint = $c(s.tint);
      let eo = 1 - Math.pow(1 - f, 2.4);
      q.rotation.z = $float(s.start_roll) + $float(s.sweep) * eo;
      let sc = lerpf(0.72, 1.20, eo);
      q.scale = new Vector3(sc, sc, 1);
      mat.albedo_color = new Color(tint.r, tint.g, tint.b, tint.a * clampf(1 - Math.max(0, (f - 0.30) / 0.70), 0, 1));
      ol.light_energy = $float(s.base_energy) * (1 - f);
      if (f >= 1) {
        s.root.queue_free();
        this._slashes.remove_at(i);
      }
    }
    for (let i = this._bursts.size() - 1; i > -1; i--) {
      let b = this._bursts[i];
      b.t = $float(b.t) + delta;
      let f = clampf($float(b.t) / $float(b.dur), 0, 1);
      let mi = b.mesh;
      let mat = b.mat;
      let ol = b.light;
      let tint = $c(b.tint);
      let pop = lerpf(0.45, 1.24, 1 - Math.pow(1 - f, 3));
      mi.scale = new Vector3(pop, pop, pop);
      mat.albedo_color = new Color(tint.r, tint.g, tint.b, tint.a * clampf(1 - Math.max(0, (f - 0.25) / 0.75), 0, 1));
      ol.light_energy = $float(b.base_energy) * (1 - f);
      if (f >= 1) {
        b.root.queue_free();
        this._bursts.remove_at(i);
      }
    }
    for (let i = this._sparks.size() - 1; i > -1; i--) {
      let spk = this._sparks[i];
      spk.t = $float(spk.t) + delta;
      let f = clampf($float(spk.t) / $float(spk.dur), 0, 1);
      let mi = spk.mesh;
      let mat = spk.mat;
      let vel = $c(spk.vel);
      vel.y -= 13 * delta;
      spk.vel = vel.copy();
      let np = $add(mi.position, $mul(vel, delta));
      if (mi.position.distance_to(np) > 0.005) {
        mi.look_at(np, Vector3.UP);
      }
      mi.position = np.copy();
      mat.albedo_color.a = 1 - f;
      if (f >= 1) {
        mi.queue_free();
        this._sparks.remove_at(i);
      }
    }
    for (let i = this._shards.size() - 1; i > -1; i--) {
      let sh = this._shards[i];
      sh.t = $float(sh.t) + delta;
      let f = clampf($float(sh.t) / $float(sh.dur), 0, 1);
      let mi = sh.mesh;
      let mat = sh.mat;
      let vel = $c(sh.vel);
      vel.y -= 11.5 * delta;
      sh.vel = vel.copy();
      mi.position = $add(mi.position, $mul(vel, delta));
      if (sh.has('floor') && mi.position.y < $float(sh.floor) && vel.y < 0) {
        // mảnh pha lê nảy trên nền đá rồi nằm lại, mờ dần
        mi.position.y = $float(sh.floor);
        vel = new Vector3(vel.x * 0.45, -vel.y * 0.32, vel.z * 0.45);
        sh.vel = vel.copy();
        sh.spin = $mul(sh.spin, 0.4);
      }
      mi.rotation = $add(mi.rotation, $mul(sh.spin, delta));
      mat.albedo_color.a = clampf(1 - Math.max(0, (f - 0.55) / 0.45), 0, 1);
      if (f >= 1) {
        mi.queue_free();
        this._shards.remove_at(i);
      }
    }
  }

  _npc_has_quest(npc_id) {
    let q = SaveManager.quest('MQ_01_ROTTING_PRAYER');
    let st = SaveManager.stage('MQ_01_ROTTING_PRAYER');
    let out = $str(SaveManager.flag('mq01_outcome'));
    if (npc_id === 'maren' && (q === 'LOCKED' || q === '') && this._lyra_intro_done) {
      return true;
    }
    if (npc_id === 'lyra_church' && q === 'ACTIVE' && st === 0) {
      return true;
    }
    if (npc_id === 'lyra_crypt' && q === 'ACTIVE' && st >= 1 && out === 'NONE') {
      return true;
    }
    return false;
  }

  _quest_texture(id) {
    let nid = id.split('@')[0];
    if (this._npc_has_quest(nid)) {
      if (nid === 'maren') {
        return this._main_offer_tex;
      } else if (nid === 'lyra_church') {
        if (this._herbs_collected >= 3) {
          return this._quest_excl_tex;
        }
        if (this._main == null || !$t(this._main.g('lyra_asked', false))) {
          return this._main_offer_tex;
        }
      } else if (nid === 'lyra_crypt') {
        if (this._diary_read) {
          return this._quest_excl_tex;
        }
      }
    }
    // Investigation dialogue takes precedence over side quests in _interact_npc_talk.
    if (this._main != null && this._main.npc_marker(nid)) {
      return null;
    }
    if (this._side != null) {
      if (this._side.ready_to_turn_in(nid)) {
        return this._side_excl_tex;
      }
      if (this._side.npc_marker(nid)) {
        return this._side_offer_tex;
      }
    }
    return null;
  }

  _update_npcs_and_prompt(delta, busy) {
    let near = this._find_nearest_interaction();
    let near_node = (!near.is_empty() && near.has('node')) ? near.node : null;
    this._near_last = near_node;
    for (const n of this._npcs) {
      if (n.zone !== this._cur_zone) {
        continue;
      }
      let node = n.node;
      if (!node.visible) {
        continue;
      }
      let spr = n.spr;
      let bub = n.bub;
      let ph = $float(n.phase);
      if (n.has('sched')) {
        this._animate_sched_npc(n);
      } else {
        let is_mv = n.get('moving', false);
        let row_i = is_mv ? ($int(n.dir) + 8) : $int(n.dir);
        let fps = is_mv ? 11.5 : 5.8;
        spr.flip_h = false;
        spr.frame_coords = new Vector2i($int(floor((this._time_acc + ph) * fps)) % 12, row_i);
      }
      let marker = this._quest_texture($str(n.id));
      let has_q = marker != null;
      let is_near = (node === near_node);
      // dấu nhiệm vụ nằm sát đỉnh đầu (cao như questMarks.js), bóng thoại thì ở chỗ cũ
      let bub_y = has_q ? 1.17 * $float(spr.pixel_size) / 0.035 + 0.42 : $float(n.bub_y);
      bub.position.y = bub_y + Math.sin(this._time_acc * (has_q ? 5 : 3) + ph) * (has_q ? 0.05 : 0.04);
      if (has_q) {
        bub.texture = marker;
        bub.flip_h = mirror.k < 0; // khung hình soi gương nên phải lật sẵn, không thì dấu ? bị ngược
        bub.pixel_size = 0.024;
      } else {
        bub.texture = is_near ? this._bubble_hi_tex : this._bubble_tex;
        bub.flip_h = false;
        bub.pixel_size = 0.017;
      }
      let ts = (has_q || is_near) ? 1.25 : 0.90;
      bub.scale = bub.scale.lerp(new Vector3(ts, ts, ts), clampf(delta * 10, 0, 1));
    }
    if (this._hud != null && $get(this._hud, 'head_prompt') != null) {
      let hp = $get(this._hud, 'head_prompt');
      if (!near.is_empty() && !busy && !this._cinematic_lock && !this.get_tree().paused) {
        let zoff = $c(ZONE_OFFSETS[this._cur_zone]);
        let wpt = near_node != null ? $add(near_node.global_position, new Vector3(0, 2.35, 0)) : $add($add(zoff, near.pos), new Vector3(0, 1.65, 0));
        if (!$t(this._cam.is_position_behind(wpt))) {
          // hud chiếu lại điểm này mỗi khung, sau khi máy quay đã đứng yên chỗ mới, để nhãn không trượt khỏi đầu NPC
          this._hud.set_head_prompt_3d(near_node, wpt, near.has('name') ? $str(near.name) : $str(near.label));
        } else {
          hp.visible = false;
        }
      } else {
        hp.visible = false;
      }
    }
  }

  _compute_cam_desired() {
    let zoff = $c(ZONE_OFFSETS[this._cur_zone]);
    let lp = $sub(this._player.position, zoff);
    if (this._cur_zone === 'backroom') {
      return $add(zoff, new Vector3(clampf(lp.x * 0.25, -1.2, 1.2), 0.75, clampf(lp.z * 0.20, -0.8, 0.8)));
    } else if (OUTDOOR_ZONES.includes(this._cur_zone) || this._cur_zone === 'root_bridge') {
      return $add(zoff, new Vector3(lp.x, 0.85 + Math.max(0, lp.y) * 0.7, lp.z));
    } else if (this._main != null && MainQuest.ZONES.includes(this._cur_zone)) {
      return this._main.camera_bounds(this._cur_zone, lp, zoff);
    }
    return $add(zoff, new Vector3(clampf(lp.x * 0.45, -3.5, 3.5), 0.85, clampf(lp.z * 0.45, -3, 3)));
  }

  _update_camera(delta) {
    if (!this._cinematic_lock) {
      this._cam_target = this._cam_target.lerp(this._compute_cam_desired(), clampf(delta * 5.2, 0, 1));
    }
    let sv = Vector3.ZERO.copy();
    if (this._shake_t > 0) {
      this._shake_t -= delta;
      sv = $mul(new Vector3(randf_range(-1, 1), randf_range(-1, 1), 0), this._shake_amp);
      if (this._shake_t <= 0) {
        this._shake_amp = 0;
      }
    }
    this._cam.position = $add(this._cam.position.lerp($add(this._cam_target, this._cam_offset), clampf(delta * 5.5, 0, 1)), sv);
    this._cam.look_at($sub($add($sub(this._cam.position, this._cam_offset), this._cam_look_add), sv), Vector3.UP);
  }

  // Người dùng: chưa nhận nhiệm vụ (Lyra chưa nhờ hái) thì không hiện đếm "x/3".
  _herb_toast() {
    let asked = this._main != null && $t(this._main.g('lyra_asked', false));
    if (!asked) {
      return 'Đã hái Thảo Mộc Ánh Sáng.';
    }
    return $fmt('Đã hái Thảo Mộc Ánh Sáng (%d/3)', this._herbs_collected) + (this._herbs_collected >= 3 ? ' — Quay về Nhà Thờ giao cho Lyra!' : '');
  }

  _objective_text() {
    if (this.on_coast()) {
      return this.south.task.text;
    }
    let q = SaveManager.quest('MQ_01_ROTTING_PRAYER');
    let st = SaveManager.stage('MQ_01_ROTTING_PRAYER');
    if (!this._sword_picked) {
      return 'Kiểm tra ghế đẩu cạnh giường (Kiếm & Thẻ tên) [F]';
    }
    if (!this._lyra_intro_done) {
      return 'Nói chuyện với Nữ tu Lyra';
    }
    if (q === 'LOCKED' || q === '') {
      return 'Ra Quảng Trường Peacehaven gặp Trưởng làng Maren bên giếng';
    }
    if (this._main != null) {
      let mo = this._main.objective();
      if (mo !== '') {
        return mo;
      }
    }
    if (q === 'ACTIVE' && st === 0) {
      if (this._herbs_collected < 3) {
        if (this._main == null || !$t(this._main.g('lyra_asked', false))) {
          return 'Vào Nhà Thờ gặp Nữ tu Lyra';
        }
        return $fmt('Ra Rừng Dawnlight (Cổng Tây) hái Thảo Mộc (%d/3)', this._herbs_collected);
      }
      return 'Mang 3 Thảo Mộc Ánh Sáng về Nhà Thờ giao cho Lyra';
    }
    if (q === 'ACTIVE' && st === 1) {
      if (!this._is_night) {
        return 'Nhấn [N] hoặc về giường Buồng Sau chờ tới Đêm 22:00';
      }
      return 'Vào Nhà Thờ tối om -> Vén tấm rèm sau bệ thờ xuống Hầm Mộ';
    }
    if (q === 'ACTIVE' && st === 2) {
      return 'Đối mặt Lyra tại Hầm Mộ (hoặc gõ cửa nhà Maren lúc đêm)';
    }
    return ch2Objective() || 'Rời khỏi nhà thờ.';
  }

  _sync_hud() {
    if (this._hud == null) {
      return;
    }
    let nl = $get(this._hud, 'name_label');
    if (nl != null) {
      nl.text = $str(SaveManager.g('kael_status/assumed_name', '???'));
    }
    this._hud.show_quest?.();
    let cl = $get(this._hud, 'clock_label');
    let dl = $get(this._hud, 'day_label');
    this._sync_hud_clock(cl, dl);
    this._sync_hud_vitals_only();
  }

  _sync_hud_vitals_only() {
    if (this._hud == null) {
      return;
    }
    let hp_bar = $get(this._hud, 'hp_bar');
    let st_bar = $get(this._hud, 'st_bar');
    let rot_bar = $get(this._hud, 'rot_bar');
    let hp_val = $get(this._hud, 'hp_val');
    let st_val = $get(this._hud, 'st_val');
    let rot_val = $get(this._hud, 'rot_val');
    if (hp_bar != null) {
      hp_bar.size.x = $float(hp_bar.get_meta('w', 104)) * clampf(this._p_hp / this._p_max_hp, 0, 1);
    }
    if (st_bar != null) {
      st_bar.size.x = $float(st_bar.get_meta('w', 88)) * clampf(this._p_st / this._p_max_st, 0, 1);
    }
    let rot = $float(SaveManager.g('kael_status/rot_corruption', 10));
    if (rot_bar != null) {
      rot_bar.size.x = $float(rot_bar.get_meta('w', 72)) * clampf(rot / 100, 0, 1);
    }
    if (hp_val != null) {
      hp_val.text = $fmt('%d/%d', Math.ceil(this._p_hp), $int(this._p_max_hp));
    }
    if (st_val != null) {
      st_val.text = $fmt('%d/%d', Math.ceil(this._p_st), $int(this._p_max_st));
    }
    if (rot_val != null) {
      rot_val.text = $fmt('%d%%', $int(rot));
    }
  }

  async _say(lines) {
    if (this._hud == null || !this._hud.has_method('show_dialog')) {
      return;
    }
    let done = new Dict({ ok: false });
    this._hud.show_dialog(lines, () => {
      done.ok = true;
    });
    while (!$t(done.ok)) {
      await this.get_tree().process_frame;
    }
  }

  _toast(msg) {
    if (this._hud != null && this._hud.has_method('toast')) {
      this._hud.toast(msg);
    }
  }

  _flash(col, dur = 0.45) {
    this._flash_rect.color = col.copy();
    let tw = this.create_tween();
    tw.tween_property(this._flash_rect, 'color:a', 0, dur);
  }

  _shake(amp, dur) {
    pad.rumble(amp, dur);
    this._shake_amp = Math.max(this._shake_amp, amp);
    this._shake_t = Math.max(this._shake_t, dur);
  }

  _snap_schedules() {
    for (const n of this._sched_npcs) {
      n.entry_key = -1;
      n.talk_hold = 0;
      this._sched_apply_entry(n, true);
    }
  }

  _apply_npc_vis(n) {
    let node = n.node;
    node.visible = n.get('sched_vis', true) && n.get('story_ok', true);
  }

  _sched_apply_entry(n, snap) {
    let plan = Schedule.SCHEDULES[$str(n.sched)].plan;
    let e = Schedule.entry_at(plan, this._minutes);
    n.entry_key = $int(e[0]);
    let act = $str(e[1]);
    let spot = $str(e[2]);
    n.bark_text = e.size() > 3 ? $str(e[3]) : '';
    n.bark_t = randf_range(0.6, 3);
    n.running = false;
    n.route = [];
    let zone = $str(n.zone);
    // Cốt truyện ưu tiên hơn lịch: Maren đứng chờ Kael bên giếng khi có nhiệm vụ cho cậu.
    n.held = zone === 'village' && this._npc_has_quest($str(n.id));
    if ($t(n.held)) {
      this._sched_show_if_hidden(n, 'village');
      n.act = 'idle';
      this._sched_goto(n, n.story_spot, 'act', snap, $int(n.story_dir));
      return;
    }
    let home_like = act === 'sleep' || act === 'home' || act === 'inside';
    let tz = home_like ? 'village' : Schedule.spot_zone(spot);
    if (zone !== tz) {
      let gk = zone + '>' + tz;
      if (Schedule.ZONE_GATES.has(gk) && $t(n.sched_vis) && !snap) {
        n.act = 'idle';
        let exit_spot = Schedule.ZONE_GATES[gk][0];
        this._sched_goto(n, Schedule.spot_pos(exit_spot), 'hide_away', false, 0);
      } else {
        n.act = 'idle';
        this._sched_hide(n, 'away');
      }
      return;
    }
    this._sched_show_if_hidden(n, zone);
    if (home_like) {
      n.act = act;
      this._sched_goto(n, Schedule.spot_pos($str(n.home)), 'hide_home', snap, 0);
      return;
    }
    if (act.startsWith('roam:')) {
      let route = Schedule.ROUTES[spot];
      n.route = route;
      n.act = act.substr(5);
      n.running = (n.act === 'play');
      n.roam_i = snap ? (randi() % route.size()) : 0;
      let rs = $str(route[$int(n.roam_i)]);
      this._sched_goto(n, Schedule.spot_pos(rs), 'act', snap, Schedule.spot_dir(rs));
      return;
    }
    n.act = act;
    this._sched_goto(n, Schedule.spot_pos(spot), 'act', snap, Schedule.spot_dir(spot));
  }

  _sched_show_if_hidden(n, zone) {
    if ($t(n.sched_vis)) {
      return;
    }
    let node = n.node;
    let where = n.get('hidden_where', 'home');
    if (where === 'away') {
      let other = zone === 'village' ? 'church' : 'village';
      let gk = other + '>' + zone;
      if (Schedule.ZONE_GATES.has(gk)) {
        node.position = Schedule.spot_pos(Schedule.ZONE_GATES[gk][1]);
      }
    } else if ($str(n.home) !== '') {
      node.position = Schedule.spot_pos($str(n.home));
    }
    n.sched_vis = true;
    this._apply_npc_vis(n);
  }

  _sched_hide(n, where) {
    n.sched_vis = false;
    n.hidden_where = where;
    n.state = 'hidden';
    n.moving = false;
    n.bark.visible = false;
    this._apply_npc_vis(n);
  }

  _sched_goto(n, pos, then, snap, dir_i) {
    n.then = then;
    n.act_dir = dir_i;
    let node = n.node;
    if (snap || node.position.distance_to(pos) < 0.08) {
      node.position = pos.copy();
      this._sched_arrive(n);
      return;
    }
    let path = null;
    if ($str(n.zone) === 'village') {
      path = Schedule.find_path(this._village_graph, node.position, pos);
    } else {
      path = [...[pos.copy()]];
    }
    n.path = path;
    n.path_i = 0;
    n.state = 'walk';
  }

  _sched_arrive(n) {
    let then = n.get('then', 'act');
    n.moving = false;
    if (then === 'hide_away') {
      this._sched_hide(n, 'away');
    } else if (then === 'hide_home') {
      this._sched_hide(n, 'home');
    } else {
      n.state = 'act';
      n.dir = n.get('act_dir', 0);
      n.roam_t = randf_range(5, 9);
    }
  }

  _update_clock(delta) {
    // Dưới hầm mộ (đêm, khi chưa ngã ngũ) thời gian như ngừng trôi để Lyra không biến mất giữa chừng
    if (this._main != null && this._main.hold_clock()) {
      return;
    }
    let mult = this._p_sitting ? 8 : 1;
    this._minutes += delta * CLOCK_SPEED * mult;
    if (this._minutes >= 1440) {
      this._minutes -= 1440;
      GS.day += 1;
    }
    let n_now = this._calc_is_night(this._minutes);
    if (n_now !== this._is_night) {
      this._is_night = n_now;
      this._tod_idx = this._tod_from_minutes(this._minutes);
      this._apply_zone_atmosphere();
      this._refresh_story_entities();
      this._toast(n_now ? '22:00 — Chuông giới nghiêm. Peacehaven chìm vào im lặng...' : '05:00 — Gà gáy. Một ngày mới ở Peacehaven.');
    }
    this._light_acc += delta;
    if (this._light_acc >= 0.25) {
      this._light_acc = 0;
      this._tod_idx = this._tod_from_minutes(this._minutes);
      if (OUTDOOR_ZONES.includes(this._cur_zone)) {
        this._apply_outdoor_light(this._minutes);
      }
      this._sync_hud_clock(this._hud != null ? $get(this._hud, 'clock_label') : null, this._hud != null ? $get(this._hud, 'day_label') : null);
    }
  }

  _sync_hud_clock(cl, dl) {
    GS.time_speed = 0;
    GS.minutes = this._minutes;
    GS.is_night = GS._calc_night();
    let h = $int(this._minutes / 60) % 24;
    let mi = $int(this._minutes) % 60;
    if (cl != null) {
      cl.text = $fmt('%02d:%02d', h, mi);
    }
    if (dl != null) {
      let hf = this._minutes / 60;
      let lab = 'Đêm Khuya';
      if (hf >= 5 && hf < 8) {
        lab = 'Bình Minh';
      } else if (hf >= 8 && hf < 11) {
        lab = 'Buổi Sáng';
      } else if (hf >= 11 && hf < 13) {
        lab = 'Giữa Trưa';
      } else if (hf >= 13 && hf < 17) {
        lab = 'Buổi Chiều';
      } else if (hf >= 17 && hf < 19.5) {
        lab = 'Hoàng Hôn';
      } else if (hf >= 19.5 && hf < 22) {
        lab = 'Chạng Vạng';
      }
      dl.text = lab;
    }
  }

  _update_schedules(delta) {
    let spd_mult = Math.min(6, this._p_sitting ? 8 : 1);
    let zoff_cur = $c(ZONE_OFFSETS[this._cur_zone]);
    let lp = $sub(this._player.position, zoff_cur);
    for (const n of this._sched_npcs) {
      let plan = Schedule.SCHEDULES[$str(n.sched)].plan;
      let e = Schedule.entry_at(plan, this._minutes);
      let held_now = $str(n.zone) === 'village' && this._npc_has_quest($str(n.id));
      if ($int(e[0]) !== $int(n.entry_key) || held_now !== n.get('held', false)) {
        this._sched_apply_entry(n, false);
      }
      let node = n.node;
      if ($float(n.talk_hold) > 0) {
        n.talk_hold = $float(n.talk_hold) - delta;
        n.moving = false;
        continue;
      }
      let st = $str(n.state);
      if (st === 'walk') {
        let path = n.path;
        let pi = $int(n.path_i);
        if (pi >= path.size()) {
          this._sched_arrive(n);
          continue;
        }
        let tgt = $c(path[pi]);
        let v = $sub(tgt, node.position);
        v.y = 0;
        let dist = v.length();
        let base_spd = n.get('running', false) ? 2.7 : ($str(n.sched) === 'child' ? 1.75 : 1.45);
        let step = base_spd * spd_mult * delta;
        if (dist <= step) {
          node.position = new Vector3(tgt.x, tgt.y, tgt.z);
          n.path_i = pi + 1;
          if (pi + 1 >= path.size()) {
            this._sched_arrive(n);
          }
        } else {
          node.position = $add(node.position, $mul($div(v, dist), step));
          if ($str(n.zone) !== 'village') {
            node.position.y = move_toward(node.position.y, tgt.y, Math.abs(tgt.y - node.position.y) * step / Math.max(dist, 0.001));
          }
          n.dir = this._vec_to_dir8(new Vector2(v.x, v.z));
          n.moving = true;
        }
      } else if (st === 'act') {
        let route = n.get('route', []);
        if (route.size() > 0) {
          n.roam_t = $float(n.roam_t) - delta * spd_mult;
          if ($float(n.roam_t) <= 0) {
            n.roam_i = ($int(n.roam_i) + 1) % route.size();
            let rs = $str(route[$int(n.roam_i)]);
            this._sched_goto(n, Schedule.spot_pos(rs), 'act', false, Schedule.spot_dir(rs));
          }
        }
        // Câu nói vu vơ khi Kael đứng gần
        let lb = n.bark;
        if ($str(n.bark_text) !== '' && $str(n.zone) === this._cur_zone && node.visible) {
          n.bark_t = $float(n.bark_t) - delta;
          if ($float(n.bark_t) <= 0) {
            n.bark_t = randf_range(14, 24);
            if (node.position.distance_to(lp) < 9 && n.get('rumor_cd', 0) <= 0) {
              let rl0 = (this._side != null && $str(n.zone) === 'village') ? this._side.rumor_line(this._minutes) : '';
              lb.text = rl0 !== '' ? rl0 : $str(n.bark_text);
              n.bark_show = 3.4;
            }
          }
        }
      }
      let bl = n.bark;
      // Dân làng bàn tán lời đồn khi Kael đi ngang qua
      if (this._cur_zone === 'village' && $str(n.zone) === 'village' && node.visible && node.position.distance_to(lp) < 4.5 && n.get('rumor_cd', 0) <= 0) {
        let rl = this._side != null ? this._side.rumor_line(this._minutes) : '';
        if (rl !== '') {
          bl.text = rl;
          n.bark_show = 4.5;
          n.rumor_cd = 25;
        }
      }
      if (n.get('rumor_cd', 0) > 0) {
        n.rumor_cd = $float(n.rumor_cd) - delta;
      }
      if ($float(n.bark_show) > 0) {
        n.bark_show = $float(n.bark_show) - delta;
        bl.visible = node.visible && $float(n.bark_show) > 0 && $str(n.zone) === this._cur_zone;
      } else if (bl.visible) {
        bl.visible = false;
      }
    }
    // Zzz trên cửa nhà có người đang ngủ
    for (const home of this._zzz_marks.keys()) {
      let z = this._zzz_marks[home];
      let sleeping = false;
      if (this._cur_zone === 'village') {
        for (const n2 of this._sched_npcs) {
          if ($str(n2.home) === home && $str(n2.state) === 'hidden' && n2.get('act', '') === 'sleep' && n2.get('story_ok', true)) {
            sleeping = true;
            break;
          }
        }
      }
      z.visible = sleeping;
      if (sleeping) {
        let ph = fmod(this._time_acc * 0.45 + $len(home) * 0.13, 1);
        z.position.y = 2.2 + ph * 0.9;
        z.modulate.a = 1 - ph;
      }
    }
  }

  _animate_sched_npc(n) {
    let spr = n.spr;
    let ph = $float(n.phase);
    let ext = n.get('ext_tex');
    let st = $str(n.state);
    let tex = n.base_tex;
    let row = $int(n.dir);
    let fps = 5.8;
    let act = n.get('act', 'idle');
    if (n.get('talk_hold', 0) > 0) {
    } else if (st === 'walk' || n.get('moving', false)) {
      if (n.get('running', false) && ext != null) {
        tex = ext;
        fps = 17;
      } else {
        row += 8;
        fps = 12.5;
      }
    } else if (st === 'act' && act !== 'idle' && ext != null) {
      let r = Schedule.act_row(act, $int(n.dir));
      if (r >= 0 && r < $idiv(ext.get_height(), 64)) {
        tex = ext;
        row = r;
        fps = Schedule.ACT_FPS.get(act, 7);
      }
    }
    let striking = tex === ext && act === 'hammer' && row === Schedule.act_row('hammer', 6) && n.has('strike_tex');
    if (striking) {
      tex = $c(n.strike_tex);
      row = 0;
    }
    if (!$eq(spr.texture, tex)) {
      spr.texture = tex;
      spr.hframes = 12;
      spr.vframes = $idiv(tex.get_height(), 64);
    }
    let f = $int(floor((this._time_acc + ph) * fps)) % 12;
    spr.flip_h = false;
    spr.frame_coords = new Vector2i(f, row);
    // Tia lửa khi búa nện xuống đe / rìu bổ vào củi
    if ((striking || tex === ext) && (act === 'hammer' || act === 'chop') && f === 7 && $int(n.last_f) !== 7 && $str(n.zone) === this._cur_zone) {
      let node = n.node;
      let lp = this._player.global_position.copy();
      if (node.global_position.distance_to(lp) < 14) {
        let fwd = new Vector2(0, 1).rotated($int(n.dir) * Math.PI / 4);
        let hit = $add(node.global_position, new Vector3(fwd.x * 0.45, 0.62, fwd.y * 0.45));
        if (act === 'hammer') {
          if (striking) {
            hit = $add(node.global_position, new Vector3(20 * spr.pixel_size, 0.575, 0));
          }
          this._spawn_hit_burst_3d(hit, new Color(1, 0.62, 0.22), 0.32, new Color(1, 0.55, 0.2), 5);
          this._play_sfx('clang', -20, randf_range(1.35, 1.6));
        } else {
          this._spawn_hit_burst_3d(hit, new Color(0.86, 0.72, 0.5), 0.26, new Color(0, 0, 0), 4);
        }
      }
    }
    n.last_f = f;
  }
}
$consts(Peacehaven, { CLOCK_SPEED, TOD_ANCHORS, ZONE_OFFSETS, OUTDOOR_ZONES, EDGE_EXITS, CROSSINGS, SEAM, EXTENTS, });
