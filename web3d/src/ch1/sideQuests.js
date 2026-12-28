// 4 nhiệm vụ phụ Chương 1 — theo đúng 02b.Nhiem_vu_phu_chuong_1.md:
//  SQ_01 Trái Tim Rừng Dawnlight   (Garan, Toby, Vệ Thần Rừng Già, Đá Tâm Dương)
//  SQ_02 Giếng Nước Lời Thề Vỡ     (Julian, oán linh Clara, toán cướp của Vane)
//  SQ_03 Kho Lương Thực Mùa Đông    (Bramwell, nhóm tị nạn, 3 bao hạt giống nhà Vance)
//  SQ_04 Kẻ Canh Gác Nghĩa Trang Đêm (lão Mort, dược sĩ Soren)
// Script chủ peacehaven_3d.gd gọi: build(), handles()/interact(), talk(), interactable_ok(), refresh(),
// tick(), player_attack(), apply_atmosphere(), damage_mult(), dmg_bonus(), use_item(), journal_text().
import {
  $add, $c, $consts, $float, $fmt, $get, $int, $iter, $str, $sub, $t, Color, Dict, Environment, GdObject, Rect2, 
  Tween, Vector2, Vector2i, Vector3, clampf, randi, round,
  Node3D, Sprite3D, SpriteBase3D, load,
} from './gd.js';
import { mirror } from '../engine/mirror.js';
import { flip3, flipX } from '../map/flip.js';
import { Apiary } from './apiary.js';
import { Haldor } from './haldor.js';
import { SaveManager } from './saveManager.js';
import { GS } from './gameState.js';
import { SideEnemy } from './sideEnemy.js';
import { duel } from './duel.js';
import { Builders } from './builders.js';
import { Woods } from './woodsMap.js';
import { VillageLevels } from './villageLevels.js';
import { Boss } from './boss.js';
import { OctoTerrain } from './octoTerrain.js';

/** Loại quái được tính là trùm: gục bằng đòn kết liễu quay chậm. */
export const CHIEFS = new Set(['vane', 'wl_alpha', 'mq_wolf', 'mq_keeper', 'ghost', 'queen', 'river_crab']);
/** Trùm không chảy máu đỏ (engine/gore.js). */
export const GORE = { ghost: 'hồn', queen: 'ong', river_crab: 'cua' };
const REFUGEE_HOME = new Vector3(0.7, 0, 2.3);
// mirror.k = -1: world -x hiện bên phải (gần đầu/ngực cha), world +x bên trái (gần chân cha)
const MOURN_OFFS = { refugee_woman: new Vector3(-0.92, 0, 0.18), refugee_kid1: new Vector3(0.92, 0, 0.18), refugee_kid2: new Vector3(-0.08, 0, -0.62) };
const CURSES = {
  mother: ['Đồ sát nhân! Mi giết chồng ta chỉ vì mấy bao lúa mục... Cầu cho thứ lúa đó nghẹn chết mi!', 'Cút đi! Đừng có lại gần con ta, đồ quỷ đội lốt người!', 'Mi đeo kiếm để bảo vệ ai hả? Bảo vệ kho thóc của bọn nhà giàu à? Đồ chó săn!'],
  kid: ['Trả cha cho cháu! Đồ ác nhân!', 'Mẹ bảo chú là quái vật... Quái vật cút đi!', 'Cháu ghét chú! Cháu sẽ lớn lên rồi báo thù cho cha!'],
};
const ZONES = ['blades', 'coats', 'garan_house', 'grove', 'well', 'camp', 'wagon'];
const FOREST_ZONES = ['woods', 'grove', 'well', 'camp', 'wagon'];
const QKEY = new Dict({ sq06: 'sq06_river', sq05: 'sq05_black_honey', sq01: 'sq01_heart_of_woods', sq02: 'sq02_well_broken_vows', sq03: 'sq03_winter_granary', sq04: 'sq04_night_gravekeeper' });
// Người giao nhiệm vụ phụ (chưa nhận) có dấu "!" màu đỏ trên đầu (người dùng yêu cầu)
// Lời đồn trong làng: trả về một câu bàn tán (hoặc "") cho dân làng nói khi Kael đi ngang.
const RUMOR_JULIAN = ['Nghe gì chưa? Sáng nay người ta thấy Julian treo cổ trong nhà kho sau vườn...', 'Tội nghiệp Julian. Từ hôm con bé mất tích, anh ta chẳng còn thiết sống nữa.', 'Vợ con Julian đã thu dọn đồ đạc rời làng từ lúc trời còn chưa sáng.', 'Cái nhà kho đó... từ giờ chẳng ai dám bén mảng tới nữa đâu.', 'Lời thề bên giếng nước... cuối cùng cũng chỉ mang lại tang tóc.'];

export class SideQuests extends GdObject {
  apiary = new Apiary();
  river = new Haldor();
  h = null;
  boss = null;
  fight_on = false;
  _enemies = []; // {node, zone, kind}
  _herb_taken = new Dict(); // chỉ số cỏ hồi máu -> ngày đã hái
  _rot_applied = false;
  _wither_applied = 0;
  _soren_grave = null;
  _clara_spirit = null;
  world = null; // ch1_world.gd: rương, sói rừng, trùm tự do (không cần nhận nhiệm vụ)

  sq(k) {
    return $str(SaveManager.g('ch01_side_quests/' + QKEY[k], 'NOT_STARTED'));
  }

  set_sq(k, v) {
    SaveManager.s('ch01_side_quests/' + QKEY[k], v);
  }

  st(k) {
    return $int(SaveManager.g('ch01_side/' + k, 0));
  }

  set_st(k, v) {
    SaveManager.s('ch01_side/' + k, v);
  }

  _has_clue(c) {
    return SaveManager.g('ch01_side/clues', []).includes(c);
  }

  _add_clue(c) {
    let a = SaveManager.g('ch01_side/clues', []);
    if (!a.includes(c)) {
      a.push(c);
      SaveManager.s('ch01_side/clues', a);
    }
  }

  _day() {
    return GS.day;
  }

  woods_rotting() {
    let rd = $int(SaveManager.g('ch01_side/rot_day', -1));
    return $str(SaveManager.flag('dawn_woods_state')) === 'DYING_ROT' && rd >= 0 && this._day() >= rd;
  }

  // Người dùng: lấy Đá Tâm Dương xong thì từ hôm sau cây cỏ rừng Dawnlight khô héo dần qua từng ngày:
  // ngày 1-3 ngả màu dần, ngày 4 lá thông vàng hẳn, ngày 5 lá rụng (còn lác đác), từ ngày 6 chỉ còn cành trơ.
  wither_day() {
    if ($str(SaveManager.flag('dawn_woods_state')) !== 'DYING_ROT') {
      return 0;
    }
    let rs = $int(SaveManager.g('ch01_side/rot_start', -1));
    if (rs < 0) {
      let rd = $int(SaveManager.g('ch01_side/rot_day', -1));
      if (rd < 0) {
        return 0;
      }
      rs = rd - 1; // bản lưu cũ chưa có rot_start
    }
    return Math.max(0, this._day() - rs + 1);
  }

  wither_level() { return clampf(this.wither_day() / 4, 0, 1); }

  // Cây cỏ rừng nằm trong thế giới nướng: cảnh ba chiều tự nhuộm màu và thay ảnh thông (host.wither).
  _apply_wither(day) {
    this._wither_applied = day;
    this.h.wither(day);
  }
  _update_leaf_fall(day) { this.h.leaf_fall(day); }

  _apply_woods_rot() {
    let cfg = new Dict({ venom: true, display_name: 'Quái Hư Không', sheet_path: 'res://assets/anim8/thrall.png', tint: new Color(0.72, 0.55, 0.95), max_hp: 110, dmg: 15, speed: 2.9, aggro: 8.5, gold_drop: 14, bar_color: new Color(0.72, 0.30, 1), bounds: Woods.RECT.grow(-1) });
    for (const p of [new Vector3(46, 0, 6.4), new Vector3(44, 0, -1.6), new Vector3(38, 0, 7)]) {
      this._spawn_enemy('woods', 'rot', cfg, p);
    }
  }

  _on_bandit_died() {
    this._vane_group_alive -= 1;
    if (this._vane_group_alive <= 0) {
      SaveManager.set_flag('bandit_camp_cleared', true);
      this.h._toast('Toán cướp của Vane đã bị tiêu diệt. Hãy mở rương trong trại.');
      this.h._sync_hud();
    }
  }

  // Thế giới luôn dựng ở trạng thái mới chơi; khi tải bản lưu thì đặt lại những gì đã đổi.
  _refugee_foe = null; // SQ_03: người đàn ông tị nạn liều mạng đánh Kael
  _refugee_corpse = null;
  _curse_i = 0;

  restore_state(kill) {
    let drop = (...kinds) => this._enemies.filter((e) => kinds.includes(e.kind)).forEach((e) => kill(e.node));
    if ($t(SaveManager.flag('bandit_camp_cleared'))) {
      drop('bandit', 'vane');
    }
    if ($t(SaveManager.flag('world_alpha_wolf_dead'))) {
      drop('wl_alpha');
    }
    this.world.refresh();
    if (this.st('sq05') === 1) {
      this.apiary.spawn();
    }
    if (this.sq('sq05') === 'MOVE') {
      this.apiary.relocate();
    }
    this.apiary.remaining = $float(SaveManager.g('ch01_side/honey_time', 0));
    if (this.apiary.remaining > 0) {
      this.apiary.reduce_hp();
    }
    this.river.update_pieces();
    if (this.st('sq06') === 2) {
      this.river.ambush(this.st('last_plate'));
    }
  }

  _mort_hours() {
    let m = this.h._minutes;
    return m >= 1200 || m < 120;
  }

  _clara_hours() {
    let m = this.h._minutes;
    return m >= 1200 || m < 240;
  }

  _spawn_enemy(zone, kind, cfg, pos) {
    let e = new SideEnemy();
    for (const k of cfg.keys()) {
      e.set(k, cfg[k]);
    }
    e.position = pos.copy();
    this.h._zone_roots[zone].add_child(e);
    e.setup(this.h);
    e.boss = CHIEFS.has(kind);
    e.gore = GORE[kind] ?? cfg.gore ?? 'máu';
    this._enemies.push(new Dict({ node: e, zone: zone, kind: kind }));
    return e;
  }

  _spawn_elite_ghost() {
    for (const e of this._enemies) {
      if ($str(e.kind) === 'ghost') {
        return;
      }
    }
    let cfg = new Dict({ display_name: 'Bóng Ma Tinh Nhuệ', sheet_path: 'res://assets/anim8/ghost.png', tint: new Color(0.75, 0.88, 1.15), max_hp: 160, dmg: 16, speed: 2.2, aggro: 7, leash: 9, gold_drop: 25, bar_color: new Color(0.55, 0.80, 1), bounds: new Rect2(8, -21, 14, 14) });
    this._spawn_enemy('village', 'ghost', cfg, $add(Builders.GRAVEYARD, new Vector3(0, 0, -2.4)));
  }

  refresh() {
    if (this.h == null) {
      return;
    }
    let s1 = this.sq('sq01');
    let day = !this.h._is_night;
    // Garan: còn ngồi bên giường Toby cho tới khi nhiệm vụ ngã ngũ; nhánh A thì bỏ làng ra đi
    let g_village = (s1 === 'TOOK_STONE' && this.st('sq01') >= 3);
    for (const n of this.h._npcs) {
      let nid = $str(n.id).split('@')[0];
      if (nid === 'garan' && n.has('sched')) {
        n.story_ok = g_village;
        this.h._apply_npc_vis(n);
      }
    }
    let gh = this.h._npc_dict('garan_home');
    if (!gh.is_empty()) {
      gh.node.visible = (this.st('sq01') < 3);
    }
    let gr = this.h._zone_refs.garan_house;
    let toby_dead = (s1 === 'SPARED_FOREST' && this.st('sq01') >= 3);
    gr.toby_cover.visible = toby_dead;
    gr.toby.visible = !toby_dead;
    gr.toby.modulate = (s1 === 'TOOK_STONE' && this.st('sq01') >= 3) ? new Color(1, 0.96, 0.92) : new Color(0.74, 0.80, 0.80);
    gr.hearth_light.light_energy = g_village ? 1.6 : 0;
    let fl = $get(this.h._zone_refs.village, 'forge_light');
    if (fl != null) {
      fl.visible = g_village;
    }
    // Khu Rừng Thiêng: lấy đá rồi thì ánh sáng tắt lịm
    let gv = this.h._zone_refs.grove;
    let took = (s1 === 'TOOK_STONE');
    gv.stone.visible = !took;
    gv.stone_light.light_energy = took ? 0 : 2;
    gv.warm_light.light_energy = took ? 0.25 : 1.4;
    for (const f of $iter(gv.fireflies)) {
      f.node.visible = !took;
    }
    gv.ground_mat.albedo_color = took ? new Color(0.40, 0.38, 0.33) : new Color(0.46, 0.56, 0.36);
    if (gv.big_tree != null) {
      gv.big_tree.modulate = (took ? new Color(0.62, 0.56, 0.48) : Color.WHITE).copy();
    }
    // Rừng Dawnlight mục rữa sau 2 ngày (nhánh B của SQ_01)
    let rot = this.woods_rotting();
    if (rot && !this._rot_applied) {
      this._rot_applied = true;
      this._apply_woods_rot();
    }
    let herbs = this.h._zone_refs.woods_side.heal_herbs;
    for (let i = 0, n1 = herbs.size(); i < n1; i++) {
      herbs[i].visible = (!rot) && this._herb_taken.get(i, -1) !== this._day();
    }
    // Julian: đứng nép cạnh tường đá phía Nam quảng trường vào ban ngày
    let jul = this.h._npc_dict('julian');
    if (!jul.is_empty()) {
      jul.node.visible = day && $str(SaveManager.flag('julian_status')) === 'ALIVE';
    }
    // Lão Mort: chỉ ở chòi gác nghĩa trang 20:00–02:00
    let mo = this.h._npc_dict('mort');
    if (!mo.is_empty()) {
      mo.node.visible = this._mort_hours() && this.st('sq04') < 2;
    }
    // Soren: quầy thuốc ban ngày (nếu tiệm còn mở); đào mộ lúc 00:30 khi Kael đứng canh
    let so = this.h._npc_dict('soren');
    if (!so.is_empty()) {
      so.node.visible = day && $t(SaveManager.flag('apothecary_shop_open'));
    }
    this._update_soren_dig();
    let stall = this.h._zone_refs.village_side.soren_stall;
    for (const c of $iter(stall.get_children())) {
      if (c.name.startsWith('jar')) {
        c.visible = $t(SaveManager.flag('apothecary_shop_open'));
      }
    }
    // Nhóm tị nạn: nhánh A bị đẩy vào rừng sâu
    this._refresh_refugees();
    // Bóng Ma Tinh Nhuệ (nhánh B của SQ_04) chỉ tuần tra ban đêm
    if (this.sq('sq04') === 'COVERED_SOREN' && this.st('sq04') >= 3) {
      this._spawn_elite_ghost();
    }
    for (const e of this._enemies) {
      if ($str(e.kind) === 'ghost') {
        let gn = e.node;
        if (!gn.dead) {
          gn.visible = this.h._is_night;
        }
      }
    }
  }

  handles(id) {
    return id.startsWith('sq_');
  }

  interactable_ok(id) {
    if (id.startsWith('sq_plate')) {
      return this.river.pieces[$int(id.slice(-1))].visible;
    }
    if (id.startsWith('sq_fish')) {
      return true;
    }
    if (!id.startsWith('sq_')) {
      return true;
    }
    if (this.world != null && this.world.handles(id)) {
      return this.world.interactable_ok(id);
    }
    if (id.startsWith('sq_heal_herb_')) {
      let i = $int(id.replaceAll('sq_heal_herb_', ''));
      return (!this.woods_rotting()) && this._herb_taken.get(i, -1) !== this._day();
    }
    if (id === 'sq_cold_smithy') {
      return this.st('sq01') < 3 || this.sq('sq01') !== 'TOOK_STONE';
    } else if (id === 'sq_garan_forge') {
      return this.st('sq01') < 3;
    } else if (id === 'sq_clue_footprints') {
      // Manh mối, oán linh Clara và chiếc nhẫn: gặp được cả khi chưa nhận việc của Julian
      return this.st('sq02') <= 2 && !this._has_clue('footprints');
    } else if (id === 'sq_clue_well_edge') {
      return this.st('sq02') <= 2 && !this._has_clue('well_edge');
    } else if (id === 'sq_clue_letter') {
      return this.st('sq02') <= 2 && !this._has_clue('letter');
    } else if (id === 'sq_well_night') {
      return this.st('sq02') <= 2 && this.sq('sq02') === 'NOT_STARTED' && this._clara_hours() && !SaveManager.has_item('item_clara_silver_ring');
    } else if (id === 'sq_well_ring') {
      return this.st('sq02') <= 2 && this.sq('sq02') === 'NOT_STARTED' && SaveManager.has_item('item_clara_silver_ring');
    } else if (id === 'sq_to_camp') {
      return this.sq('sq02') !== 'SLAIN_WRAITH';
    } else if (id === 'sq_camp_chest') {
      return $t(SaveManager.flag('bandit_camp_cleared')) && !SaveManager.has_item('item_clara_silver_ring') && this.sq('sq02') === 'NOT_STARTED';
    } else if (id === 'sq_wagon_sacks') {
      return this.st('sq03') <= 1 && this.sq('sq03') !== 'SEIZED_GRAIN';
    }
    return true;
  }

  async interact(id) {
    if (id.startsWith('sq_plate')) {
      this.river.collect($int(id.slice(-1)));
      return;
    }
    if (id.startsWith('sq_fish')) {
      if (!SaveManager.has_item('steel_hook')) {
        this.h._toast('Chưa có lưỡi câu • Giúp lão ngư Haldor bên suối làng để nhận Lưỡi Câu Thép');
        return;
      }
      this.river.fishing.start(id.slice(-1));
      return;
    }
    if (this.world != null && this.world.handles(id)) {
      this.world.interact(id);
      return;
    }
    if (id.startsWith('sq_heal_herb_')) {
      let i = $int(id.replaceAll('sq_heal_herb_', ''));
      this._herb_taken[i] = this._day();
      this.h._p_hp = Math.min(this.h._p_max_hp, this.h._p_hp + 35);
      this.h._play_sfx('horn', -8, 1.6);
      this.h._spawn_hit_burst_3d($add(this.h._player.position, new Vector3(0, 0.8, 0)), new Color(0.7, 1.5, 0.7, 1), 1.6, new Color(0.5, 1, 0.5), 8);
      this.h._toast('Thảo mộc hồi máu: +35 HP');
      this.refresh();
      return;
    }
    if (id === 'sq_cold_smithy') {
      this.h._toast(this.st('sq01') < 3 ? 'Tro đã nguội. Nhà Garan ở phía tây, bên trái lò rèn.' : 'Chiếc đe phủ bụi từ ngày Garan rời làng.');
    } else if (id === 'sq_enter_blades' || id === 'sq_enter_coats') {
      this.h._p_dir_idx = 4;
      await this.h._enter_zone(id.trim_prefix('sq_enter_'), new Vector3(0, 0.05, 1.39), true);
    } else if (id === 'sq_leave_blades' || id === 'sq_leave_coats') {
      this.h._p_dir_idx = 0;
      let [x, z] = id === 'sq_leave_blades' ? [flipX(10), -24.16] : [flipX(18.9), -26.36];
      await this.h._enter_zone('village', new Vector3(x, VillageLevels.ground_y(x, z) + 0.05, z), true);
    } else if (id === 'sq_garan_door') {
      if (this.h._is_night) {
        this.h._toast('Cửa nhà Garan đã cài then.');
        return;
      }
      this.h._p_dir_idx = 4;
      await this.h._enter_zone('garan_house', new Vector3(0, 0.05, 1.9), true);
      if (this.st('sq01') === 0) {
        await this._sq01_scene1();
      }
    } else if (id === 'sq_garan_exit') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('village', flip3(-19.2, VillageLevels.ground_y(flipX(-19.2), 10.1) + 0.05, 10.1), true);
    } else if (id === 'sq_garan_forge') {
      this.h._toast('Lò rèn nguội lạnh. Không có khói than hay tiếng búa đập quen thuộc.');
    } else if (id === 'sq_to_grove') {
      this.h._p_dir_idx = 2;
      this.h._enter_zone('grove', new Vector3(10.6, 0.05, 0), true);
    } else if (id === 'sq_grove_exit') {
      this.h._p_dir_idx = 6;
      this.h._enter_zone('woods', $c(Woods.ANCHORS.grove_spawn), true);
    } else if (id === 'sq_grove_stone') {
      await this._sq01_grove();
    } else if (id === 'sq_to_well') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('well', new Vector3(0, 0.05, -9.2), true);
    } else if (id === 'sq_well_exit') {
      this.h._p_dir_idx = 4;
      this.h._enter_zone('woods', $c(Woods.ANCHORS.well_spawn), true);
    } else if (id === 'sq_to_wagon') {
      this.h._p_dir_idx = 4;
      this.h._enter_zone('wagon', new Vector3(0, 0.05, 8.8), true);
    } else if (id === 'sq_wagon_exit') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('woods', $c(Woods.ANCHORS.wagon_spawn), true);
    } else if (id === 'sq_to_camp') {
      this.h._p_dir_idx = 6;
      this.h._enter_zone('camp', new Vector3(-11.2, 0.05, 0.5), true);
    } else if (id === 'sq_camp_exit') {
      this.h._p_dir_idx = 2;
      this.h._enter_zone('well', new Vector3(31.2, 0.05, 0.5), true);
    } else if (id === 'sq_clue_footprints') {
      this._add_clue('footprints');
      await this.h._say([['Kael', 'Nhiều dấu giày đinh thô kệch giẫm nát một đôi giày vải nhỏ của phụ nữ và mảnh áo rách...']]);
      await this._sq02_clue_done();
    } else if (id === 'sq_clue_well_edge') {
      this._add_clue('well_edge');
      SaveManager.give_item('item_bloodstained_ribbon');
      await this.h._say([['Kael', 'Vết cào móng tay rướm máu kéo vào miệng giếng... và một dải ruy băng dính bùn thêu chữ "C & J".']]);
      await this._sq02_clue_done();
    } else if (id === 'sq_clue_letter') {
      this._add_clue('letter');
      SaveManager.give_item('item_secret_love_letter');
      await this.h._say([['Kael', 'Một bức thư hẹn ước của Clara... hẹn Julian nửa đêm gặp ở chiếc giếng cũ để cùng bỏ trốn khỏi sự ngăn cấm của gia đình.']]);
      await this._sq02_clue_done();
    } else if (id === 'sq_well_night') {
      await this._sq02_clara_fight();
    } else if (id === 'sq_well_ring') {
      await this._sq02_free_clara();
    } else if (id === 'sq_camp_chest') {
      SaveManager.give_item('item_clara_silver_ring');
      SaveManager.add_gold(40);
      await this.h._say([['Kael', 'Chiếc Nhẫn Bạc Của Clara... nằm lẫn trong đống chiến lợi phẩm của Vane.']]);
      this.h._toast('Mang chiếc nhẫn về thả xuống giếng cổ để oán linh Clara siêu thoát.');
    } else if (id === 'sq_wagon_sacks') {
      await this._sq03_wagon();
    }
  }

  rumor_line(minutes) {
    if ($str(SaveManager.flag('julian_status')) !== 'SUICIDE') {
      return '';
    }
    let rd = SaveManager.flag('rumor_julian_day');
    if (rd == null) {
      return '';
    }
    let d = this._day();
    if (d < $int(rd) || d > $int(rd) + 1) {
      return '';
    }
    if (minutes < 300 || minutes >= 1320) {
      return '';
    }
    return $str(RUMOR_JULIAN[randi() % RUMOR_JULIAN.size()]);
  }

  ready_to_turn_in(nid) {
    if (nid === 'haldor') {
      return this.st('sq06') === 3;
    } else if (nid === 'beekeeper') {
      return this.st('sq05') === 2;
    } else if (nid === 'garan_home') {
      return this.st('sq01') === 2;
    } else if (nid === 'julian') {
      return this.st('sq02') === 3;
    } else if (nid === 'bram') {
      return this.st('sq03') === 2;
    } else if (nid === 'soren_grave') {
      return this.st('sq04') === 2;
    }
    return false;
  }

  npc_marker(id) {
    let nid = id.split('@')[0];
    if (nid === 'haldor') {
      return this.st('sq06') === 0;
    } else if (nid === 'beekeeper') {
      return this.st('sq05') === 0;
    } else if (nid === 'vendor_blades' || nid === 'vendor_coats') {
      return this.st('sq01') === 0 && !$t(SaveManager.g('ch01_side/forge_lead', false));
    } else if (nid === 'garan_home') {
      return this.st('sq01') === 0;
    } else if (nid === 'julian') {
      return this.st('sq02') === 0 && this.sq('sq02') === 'NOT_STARTED';
    } else if (nid === 'bram') {
      return this.st('sq03') === 0 && !this.h._is_night;
    } else if (nid === 'mort') {
      return this.st('sq04') === 0;
    }
    return false;
  }

  async talk(id) {
    if (id === 'haldor') {
      await this.river.talk();
      return true;
    }
    if (['bram', 'soren'].includes(id) && this.sq('sq06') === 'HIDE' && SaveManager.has_item('black_scale')) {
      if (await this._choose([id === 'bram' ? 'Bán Mảnh Vảy Đen • 12 vàng' : 'Giao Mảnh Vảy Đen cho Soren', 'Chuyện khác']) === 0) {
        SaveManager.take_item('black_scale');
        if (id === 'bram') {
          SaveManager.add_gold(12);
        }
        await this.h._say([id === 'bram' ? ['Bram', 'Mười hai vàng. Ta sẽ hỏi mấy chủ tàu xem họ từng thấy thứ này chưa.'] : ['Dược Sĩ Soren', 'Vảy cá nước ngọt mà lại có muối trong kẽ vảy… Ta phải soi kỹ hơn mới được.']]);
        return true;
      }
    }
    if (id === 'beekeeper') {
      await this.apiary.talk();
      return true;
    }
    if (id === 'vendor_blades' || id === 'vendor_coats') {
      await this._trade_talk(id === 'vendor_blades');
      return true;
    } else if (id === 'garan_home') {
      if (this.st('sq01') === 0) {
        await this._sq01_scene1();
      } else if (this.st('sq01') === 1) {
        await this.h._say([['Thợ rèn Garan', 'Sâu ở phía Đông Rừng Dawnlight... hốc đá phát sáng... Xin ngươi, hãy nhanh lên.']]);
      } else if (this.st('sq01') === 2) {
        await this._sq01_return();
      }
      return true;
    } else if (id === 'garan') {
      if (this.sq('sq01') === 'TOOK_STONE' && this.st('sq01') >= 3) {
        await this._forge_shop();
        return true;
      }
      return false;
    } else if (id === 'julian') {
      await this._sq02_julian();
      return true;
    } else if (id === 'bram') {
      return await this._sq03_bram();
    } else if (id === 'refugee_man' || id === 'refugee_woman' || id === 'refugee_kid1' || id === 'refugee_kid2') {
      if (this.sq('sq03') === 'SEIZED_GRAIN') {
        await this._refugee_curse(id);
      } else if (this.st('sq03') <= 1) {
        await this._sq03_wagon();
      } else if (this.sq('sq03') === 'SPARED_REFUGEES') {
        await this.h._say([['Người Đàn Ông Tị Nạn', 'Hạt giống có vị tanh lắm, nhưng hai đứa nhỏ vẫn ăn. Từ đêm qua chúng nó sốt. Không ăn thì cũng chết đói... anh nhỉ?']]);
      } else {
        await this.h._say([['Người Đàn Ông Tị Nạn', 'Làm ơn hạ kiếm xuống!']]);
      }
      return true;
    } else if (id === 'mort') {
      await this._sq04_mort();
      return true;
    } else if (id === 'soren_grave') {
      await this._sq04_soren();
      return true;
    } else if (id === 'soren') {
      await this._apothecary();
      return true;
    }
    return false;
  }

  /** Kael chọn trái ý người có mã id: đánh nhau với người ấy (duel.js). Trả về false nếu Kael bỏ chạy. */
  duel(id, o) {
    return duel(this.h, this.h._npc_dict(id), o);
  }

  // Bảng lựa chọn: mỗi lựa chọn là một câu Kael nói. Trả về chỉ số được chọn.
  async _choose(opts) {
    let c = new Dict({ i: -1 });
    let arr = [];
    for (let i = 0, n1 = opts.size(); i < n1; i++) {
      let idx = i;
      arr.push(new Dict({ text: $str(opts[i]), enabled: true, cb: () => {
        c.i = idx;
      } }));
    }
    this.h._hud.show_menu('Kael', '', arr, false, true);
    while ($int(c.i) < 0) {
      await this.h.get_tree().process_frame;
    }
    return $int(c.i);
  }

  async _sq01_scene1() {
    this.h._face_each_other('garan_home');
    await this.h._say([['Thợ rèn Garan', 'Người lạ... ngươi mang kiếm, lại đi ra vào từ phía Rừng Dawnlight. Làm ơn giúp ta... Toby dính sương độc từ Vết Nứt Balance hai đêm rồi. Trong làng này không ai còn thuốc cứu nổi nữa!']]);
    let k = await this._choose(['Ta phải tìm thứ gì để cứu thằng bé?', 'Độc của Vết Nứt Balance không dễ giải đâu...']);
    await this.h._say([['Kael', k === 0 ? 'Ta phải tìm thứ gì để cứu thằng bé?' : 'Độc của Vết Nứt Balance không dễ giải đâu...'], ['Thợ rèn Garan', 'Ta nghe các cụ ngày xưa kể... sâu ở phía Đông Rừng Dawnlight có một hốc đá phát sáng, nơi Đá Tâm Dương cắm sâu vào rễ cây cổ thụ. Chỉ cần hơi ấm của viên đá đó là trung hòa được độc tố Hư Không. Xin ngươi... ta không thể mất cả con trai mình được!']]);
    this.set_st('sq01', 1);
    this.h._toast('Nhiệm vụ phụ mới: Trái Tim Rừng Dawnlight — tìm Đá Tâm Dương ở phía Đông Rừng Dawnlight');
    this.h._sync_hud();
  }

  async _sq01_grove() {
    let early = this.st('sq01') === 0 && this.sq('sq01') === 'NOT_STARTED';
    if (this.st('sq01') !== 1 && !early) {
      if (this.sq('sq01') === 'TOOK_STONE') {
        this.h._toast('Hốc đá trống rỗng giữa rễ cây khô héo.');
      } else {
        this.h._toast('Viên đá ấm áp nhịp đập như một trái tim giữa rễ cây cổ thụ.');
      }
      return;
    }
    this.h._cinematic_lock = true;
    let zoff = $c(this.h.ZONE_OFFSETS.grove);
    this.h._cam_target = $add(zoff, new Vector3(-1, 1, -0.5));
    this.h._play_sfx('hiss', -2, 0.45);
    this.h._shake(0.55, 1.6);
    // Rêu và thân gỗ cuộn lại, nâng dậy Vệ Thần Rừng Già chắn trước mặt Kael
    this.boss = this._make_guardian();
    this.boss.position = new Vector3(-1.4, 0, 0.2);
    this.boss.scale = new Vector3(1, 0.05, 1);
    let tw = this.h.create_tween();
    tw.tween_property(this.boss, 'scale', Vector3.ONE, 1.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT);
    this.h._spawn_hit_burst_3d($add(zoff, new Vector3(-1.4, 0.4, 0.4)), new Color(0.9, 1.3, 0.6, 1), 3, new Color(0.8, 1, 0.5), 18);
    await tw.finished;
    let lp = $sub(this.h._player.position, zoff);
    if (lp.z < 2.6) {
      this.h._player.position = $add(zoff, new Vector3(clampf(lp.x, -3, 3), 0.05, 3));
    }
    this.h._p_dir_idx = 4;
    this.h._p_facing_vec = new Vector2(0, -1);
    await this.h._say([['Vệ Thần Rừng Già', 'Dừng tay lại, kẻ mang dấu ấn tro tàn... Viên đá ấm áp này là trái tim duy nhất đang giữ cho mảnh rừng này không bị bóng tối từ Vết Nứt Balance nuốt chửng.'], ['Vệ Thần Rừng Già', 'Nếu ngươi cạy nó đi để cứu lấy một sinh mạng nhỏ bé ngoài kia, từng gốc cây, ngọn cỏ và muông thú ở Rừng Dawnlight sẽ héo khô và mục rữa trong vài ngày tới. Ngươi vẫn muốn rút kiếm sao?']]);
    if (early) {
      // Chưa gặp Garan: Kael tình cờ tới hốc đá, chưa biết gì về Toby
      let ke = await this._choose(['Ta chỉ đi ngang qua. Ngươi cứ giữ lấy nó.', 'Viên đá này giờ là của ta.']);
      if (ke === 0) {
        await this.h._say([['Kael', 'Ta chỉ đi ngang qua. Ngươi cứ giữ lấy nó.']]);
        let twe = this.h.create_tween();
        twe.tween_property(this.boss, 'scale', new Vector3(1, 0.05, 1), 1.2).set_ease(Tween.EASE_IN);
        await twe.finished;
        this.boss.queue_free();
        this.boss = null;
        this.h._cinematic_lock = false;
        this.h._sync_hud();
        return;
      }
      await this.h._say([['Kael', 'Viên đá này giờ là của ta.']]);
      let won_e = await this._boss_fight('Đánh bại Vệ Thần Rừng Già!');
      if (!won_e) {
        return;
      }
      SaveManager.s('ch01_side/sq01_early', true);
      this.set_sq('sq01', 'TOOK_STONE');
      SaveManager.set_flag('garan_shop_open', true);
      SaveManager.set_flag('dawn_woods_state', 'DYING_ROT');
      SaveManager.s('ch01_side/rot_day', this._day() + 2);
      SaveManager.s('ch01_side/rot_start', this._day() + 1);
      SaveManager.add_axis('human_sacrifice', 2);
      SaveManager.add_axis('void_corruption', 1);
      SaveManager.give_item('item_sunheart_stone');
      this.h._play_sfx('glitch', -4, 0.6);
      this.h._flash(new Color(1, 0.85, 0.5, 0.7), 1.2);
      this.set_st('sq01', 2);
      this.refresh();
      this.h._apply_zone_atmosphere();
      this.h._toast('Nhận Đá Tâm Dương. Ánh sáng trong rừng tắt lịm.');
      this.h._sync_hud();
      return;
    }
    let k = await this._choose(['Ta không thể giết cả khu rừng để cứu một người.', 'Mạng của đứa trẻ quan trọng hơn đám cây cối này.']);
    if (k === 0) {
      await this.h._say([['Kael', 'Ta không thể giết cả khu rừng để cứu một người.']]);
      this.set_sq('sq01', 'SPARED_FOREST');
      SaveManager.set_flag('garan_shop_open', false);
      SaveManager.set_flag('dawn_woods_state', 'THRIVING');
      SaveManager.add_axis('light_zeal', 2);
      SaveManager.give_item('charm_living_root');
      // Vệ Thần chìm trở lại vào rễ cây
      let tw2 = this.h.create_tween();
      tw2.tween_property(this.boss, 'scale', new Vector3(1, 0.05, 1), 1.2).set_ease(Tween.EASE_IN);
      await tw2.finished;
      this.boss.queue_free();
      this.boss = null;
      this.set_st('sq01', 2);
      this.h._toast('Quay về báo tin cho Garan.');
      this.h._cinematic_lock = false;
    } else {
      await this.h._say([['Kael', 'Mạng của đứa trẻ quan trọng hơn đám cây cối này.']]);
      let won = await this._boss_fight('Đánh bại Vệ Thần Rừng Già!');
      if (!won) {
        return;
      }
      this.set_sq('sq01', 'TOOK_STONE');
      SaveManager.set_flag('garan_shop_open', true);
      SaveManager.set_flag('dawn_woods_state', 'DYING_ROT');
      SaveManager.s('ch01_side/rot_day', this._day() + 2);
      SaveManager.s('ch01_side/rot_start', this._day() + 1);
      SaveManager.add_axis('human_sacrifice', 2);
      SaveManager.add_axis('void_corruption', 1);
      SaveManager.give_item('item_sunheart_stone');
      this.h._play_sfx('glitch', -4, 0.6);
      this.h._flash(new Color(1, 0.85, 0.5, 0.7), 1.2);
      this.set_st('sq01', 2);
      this.refresh();
      this.h._apply_zone_atmosphere();
      this.h._toast('Ánh sáng trong rừng tắt lịm. Mang Đá Tâm Dương về cho Garan.');
    }
    this.h._sync_hud();
  }

  async _sq01_return() {
    this.h._face_each_other('garan_home');
    if (this.sq('sq01') === 'SPARED_FOREST') {
      await this.h._say([['Kael', 'Ta đã tới hốc đá... nhưng ta không thể giết cả khu rừng để cứu một người.'], ['Thợ rèn Garan', 'Ngươi đã đứng ngay trước viên đá, rồi quay về tay không? Ngươi chọn mấy gốc cây thay cho con ta!']]);
      if (!(await this.duel('garan_home', { name: 'Thợ rèn Garan', hp: 150, dmg: 13, speed: 2.4, toast: 'Garan vớ lấy cây búa rèn, lao vào Kael!' }))) {
        return;
      }
      await this.h._say([['Thợ rèn Garan', 'Đánh ngã được ngươi thì Toby cũng đâu có khoẻ lại... Đi đi. Để ta ngồi với nó.'], ['', 'Cậu bé Toby qua đời ngay trong đêm.'], ['', 'Garan đau đớn tột cùng, dập tắt lò rèn và đóng cửa tiệm rèn tại Làng Peacehaven vĩnh viễn, rồi rời bỏ làng ra đi.']]);
    } else {
      if ($t(SaveManager.g('ch01_side/sq01_early', false))) {
        await this.h._say([['Thợ rèn Garan', 'Người lạ... Toby nhà ta dính sương độc từ Vết Nứt Balance hai đêm rồi, trong làng không ai còn thuốc...'], ['Thợ rèn Garan', 'Khoan đã... hơi ấm này... Thứ ngươi đang cầm là Đá Tâm Dương sao?! Các cụ kể chỉ có nó mới trung hòa được độc Hư Không!']]);
      }
      SaveManager.take_item('item_sunheart_stone');
      SaveManager.give_item('weapon_sunheart_blade');
      await this.h._say([['Kael', 'Đá Tâm Dương đây.'], ['', 'Hơi ấm của viên đá trung hòa độc tố Hư Không. Toby đã qua cơn nguy kịch.'], ['Thợ rèn Garan', 'Ta mang ơn ngươi suốt đời. Lò rèn sẽ đỏ lửa trở lại. Sửa chữa hay nâng cấp, ta chỉ lấy của ngươi sáu phần giá. Còn thanh kiếm này, ta rèn tặng ngươi.']]);
    }
    this.set_st('sq01', 3);
    this.refresh();
    this.h._sync_hud();
    this.h._toast('Hoàn thành nhiệm vụ phụ: Trái Tim Rừng Dawnlight');
  }

  _make_guardian() {
    let b = new Boss();
    b.max_hp = 420;
    b.boss_name = 'VỆ THẦN RỪNG GIÀ';
    b.gore = 'nhựa';
    b.tex_dir = 'res://assets/boss_guardian';
    b.px = 0.032; // cao ~2,4 m: to hơn người một chút nhưng không khổng lồ
    b.offset_y = 40;
    b.aura_color = new Color(0.45, 1, 0.55);
    b.orb_albedo = new Color(0.45, 1, 0.60);
    b.burst_color = new Color(0.55, 1, 0.55);
    b.spike_modulate = new Color(0.55, 0.95, 0.45);
    b.hand_offset = new Vector3(-0.75, 2, 0.3); // pha lê trên đầu gậy
    b.enrage_toast = 'Vệ Thần gầm rền — rễ cây khắp khoảng rừng cuộn trào!';
    b.min_x = -8;
    b.max_x = 7;
    b.min_z = -5;
    b.max_z = 5;
    b.hazard_clamp = new Rect2(-9, -6, 17, 12);
    b.orb_bounds = 9.5;
    b.home_pos = new Vector3(-1.4, 0, 0.2);
    this.h._zone_roots.grove.add_child(b);
    b.setup(this.h);
    return b;
  }

  async _boss_fight(toast) {
    this.fight_on = true;
    this.boss.player_down.connect((...a) => this._on_player_down(...a));
    this.h._toast(toast);
    this.boss.start();
    this.h._cinematic_lock = false;
    await this.boss.defeated;
    this.h._cinematic_lock = true;
    await this.boss.play_death();
    this.boss.queue_free();
    this.boss = null;
    this.fight_on = false;
    this.h._p_hp = Math.max(this.h._p_hp, 30);
    this.h._cinematic_lock = false;
    return true;
  }

  async _on_player_down() {
    this.h._cinematic_lock = true;
    this.h._play_sfx('hiss', -2, 0.5);
    this.h._flash(new Color(0.25, 0, 0.08, 0.92), 1.2);
    await this.h.get_tree().create_timer(0.8).timeout;
    await this.h._say([['Kael', 'Chưa... ta chưa thể gục ở đây được.']]);
    this.h._p_hp = this.h._p_max_hp;
    this.h._p_st = this.h._p_max_st;
    this.h._player.position = $add(this.h.ZONE_OFFSETS[this.h._cur_zone], new Vector3(0, 0.05, 4.2));
    this.h._player.velocity = Vector3.ZERO.copy();
    if (this.boss != null) {
      this.boss.reset_fight();
    }
    this.h._cinematic_lock = false;
  }

  async _sq02_julian() {
    let s = this.st('sq02');
    if (s === 0) {
      if (this.sq('sq02') !== 'NOT_STARTED') {
        return;
      }
      await this.h._say([['Julian', 'Này lữ khách... ta trả 150 Vàng. Ngoài chiếc giếng cổ bìa Nam Rừng Dawnlight có một con quái vật tóc dài gào thét suốt đêm khiến cả nhà ta không chợp mắt được. Ngươi giúp ta diệt trừ nó đi... đừng hỏi nhiều.']]);
      this.set_st('sq02', 1);
      this.h._toast('Nhiệm vụ phụ mới: Giếng Nước Lời Thề Vỡ — tới giếng cổ bìa Nam Rừng Dawnlight');
      // Đã tìm đủ manh mối từ trước khi nhận việc
      await this._sq02_clue_done();
    } else if (s < 3) {
      await this.h._say([['Julian', 'Con quái vật ở chiếc giếng ngoài bìa rừng... đừng hỏi nhiều, cứ diệt trừ nó đi.']]);
    } else if (s === 3) {
      let first = 'Ngươi quay lại rồi... Con quái vật ở chiếc giếng ngoài bìa rừng đã bị diệt trừ chưa? Đêm nào ta cũng nghe tiếng nó gào thét vọng về tận đây...';
      if ($t(SaveManager.g('ch01_side/sq02_early', false))) {
        first = 'Này lữ khách... Đêm qua tiếng gào thét ở chiếc giếng cổ bìa rừng bỗng im bặt. Ngươi... ngươi đã tới đó sao?';
      }
      await this.h._say([['Julian', first], ['', 'Kael đặt bức thư hẹn ước đẫm bùn và kỷ vật lên bàn, kể lại toàn bộ sự thật về đêm Clara đợi ở giếng hoang và cái chết của cô.'], ['Julian', 'Không... không thể nào... Đêm đó cha ta khóa cửa nhốt ta trong phòng, ta đã sợ hãi không dám trèo qua cửa sổ... Ta đã để cô ấy đứng đợi một mình trong bóng tối... Chính sự hèn nhát của ta đã giết chết Clara!'], ['Julian', 'Cầm lấy số vàng này đi, lữ khách. Cảm ơn ngươi đã chấm dứt nỗi đau cho cô ấy... Còn ta, ta không còn mặt mũi nào sống dưới ánh mặt trời này nữa.']]);
      SaveManager.take_item('item_secret_love_letter');
      SaveManager.take_item('item_bloodstained_ribbon');
      SaveManager.add_gold(150);
      SaveManager.set_flag('julian_scheduled_suicide', true);
      SaveManager.set_flag('julian_status', 'SUICIDE');
      this.set_st('sq02', 4);
      // Julian quay lưng bước thẳng vào bóng tối nhà kho
      let jn = this.h._npc_dict('julian');
      if (!jn.is_empty()) {
        let node = jn.node;
        jn.dir = 2;
        jn.moving = true;
        let tw = this.h.create_tween();
        tw.tween_property(node, 'position', $add(node.position, new Vector3(-4.5, 0, 1.5)), 2.2);
        await tw.finished;
        jn.moving = false;
        node.visible = false;
      }
      // Không kể thẳng kết cục: sáng hôm sau dân làng sẽ bàn tán khi Kael đi ngang qua
      SaveManager.set_flag('rumor_julian_day', this._day() + 1);
      this.h._toast('Hoàn thành nhiệm vụ phụ: Giếng Nước Lời Thề Vỡ');
    }
    this.h._sync_hud();
  }

  async _sq02_clue_done() {
    this.h._sync_hud();
    if (this._has_clue('footprints') && this._has_clue('well_edge') && this._has_clue('letter') && this.st('sq02') === 1) {
      this.set_st('sq02', 2);
      await this.h._say([['Kael', 'Julian đã thất hẹn... Clara đến một mình giữa đêm, bị toán cướp làm nhục rồi lao xuống giếng tự vẫn, hóa thành oán linh.']]);
      this.h._toast('Lần theo dấu giày đinh tới trại cướp (phía Tây giếng), hoặc chờ tới đêm 20:00–04:00 tại giếng hoang.');
    }
  }

  async _sq02_clara_fight() {
    let k = await this._choose(['Clara... để ta chấm dứt nỗi đau này cho cô.', 'Chưa phải lúc.']);
    if (k !== 0) {
      return;
    }
    this.h._cinematic_lock = true;
    let zoff = $c(this.h.ZONE_OFFSETS.well);
    this.h._cam_target = $add(zoff, new Vector3(-1, 1, 0.5));
    this.h._play_sfx('hiss', 0, 0.8);
    this.h._shake(0.4, 1);
    this.h._flash(new Color(0.4, 0.6, 0.8, 0.7), 0.9);
    let b = new Boss();
    b.max_hp = 360;
    b.boss_name = 'OÁN LINH CLARA';
    b.gore = 'hồn';
    b.tex_dir = 'res://assets/boss_clara';
    b.px = 0.035;
    b.offset_y = 32;
    b.aura_color = new Color(0.55, 0.80, 1);
    b.orb_albedo = new Color(0.55, 0.85, 1);
    b.burst_color = new Color(0.6, 0.85, 1);
    b.spike_modulate = new Color(0.55, 0.80, 1.1);
    b.enrage_toast = 'Clara gào thét — nước đen trào lên từ lòng giếng!';
    b.min_x = -8;
    b.max_x = 8;
    b.min_z = -4;
    b.max_z = 6;
    b.hazard_clamp = new Rect2(-9, -6, 18, 13);
    b.orb_bounds = 9.5;
    b.home_pos = new Vector3(-1, 0, 1.6);
    this.h._zone_roots.well.add_child(b);
    b.setup(this.h);
    b.position = new Vector3(-1, 0, 1.6);
    this.boss = b;
    let lp = $sub(this.h._player.position, zoff);
    if (lp.z < 4) {
      this.h._player.position = $add(zoff, new Vector3(clampf(lp.x, -3, 3), 0.05, 4.4));
    }
    await this.h.get_tree().create_timer(0.6).timeout;
    let won = await this._boss_fight('Hạ gục Oán Linh Clara!');
    if (!won) {
      return;
    }
    if (this.st('sq02') === 0) {
      SaveManager.s('ch01_side/sq02_early', true);
    }
    this.set_sq('sq02', 'SLAIN_WRAITH');
    SaveManager.set_flag('bandit_camp_cleared', false);
    SaveManager.add_axis('human_sacrifice', 2);
    SaveManager.add_axis('void_corruption', 1);
    SaveManager.give_item('item_wraith_tear');
    this.set_st('sq02', 3);
    this.h._toast('Quay về Làng Peacehaven gặp Julian.');
    this.h._sync_hud();
  }

  async _sq02_free_clara() {
    this.h._cinematic_lock = true;
    SaveManager.take_item('item_clara_silver_ring');
    await this.h._say([['Kael', 'Clara... chiếc nhẫn của cô đây. Hãy yên nghỉ.']]);
    this.h._play_sfx('horn', -6, 1.2);
    this._clara_spirit.visible = true;
    this._clara_spirit.modulate.a = 0;
    let tw = this.h.create_tween();
    tw.tween_property(this._clara_spirit, 'modulate:a', 0.75, 1);
    tw.tween_property(this._clara_spirit, 'position:y', 2.6, 2);
    tw.parallel().tween_property(this._clara_spirit, 'modulate:a', 0, 2);
    await tw.finished;
    this._clara_spirit.visible = false;
    this.h._flash(new Color(0.85, 0.95, 1, 0.6), 0.9);
    if (this.st('sq02') === 0) {
      SaveManager.s('ch01_side/sq02_early', true);
    }
    this.set_sq('sq02', 'AVENGER_FREED');
    SaveManager.set_flag('bandit_camp_cleared', true);
    SaveManager.add_axis('light_zeal', 1);
    SaveManager.add_axis('chaos_index', 1);
    this.set_st('sq02', 3);
    this.h._cinematic_lock = false;
    this.h._toast('Oán linh Clara đã siêu thoát. Quay về Làng Peacehaven gặp Julian.');
    this.h._sync_hud();
  }

  async _sq03_bram() {
    let s = this.st('sq03');
    if (s === 0 && !this.h._is_night) {
      await this.h._say([['Thương nhân Bramwell', 'Kho thóc chung của làng bị chuột phá và sương đêm làm mốc sạch rồi. Ngoài đoạn đường mòn phía Tây Rừng Dawnlight có một chiếc xe chở hàng bị lật — mang về đây 3 bao hạt giống trên đó, ta trả ngươi 150 Vàng.']]);
      this.set_st('sq03', 1);
      this.h._toast('Nhiệm vụ phụ mới: Kho Lương Thực Mùa Đông — tìm chiếc xe lật trên đường mòn phía Tây Rừng Dawnlight');
      this.h._sync_hud();
      return true;
    }
    if (s === 1) {
      await this.h._say([['Thương nhân Bramwell', '3 bao hạt giống trên chiếc xe lật ở đường mòn phía Tây. Ta vẫn trả 150 Vàng.']]);
      return true;
    }
    if (s === 2) {
      if ($t(SaveManager.g('ch01_side/sq03_early', false))) {
        SaveManager.s('ch01_side/sq03_early', false);
        await this.h._say([['Thương nhân Bramwell', 'Kho thóc chung của làng bị chuột phá và sương đêm làm mốc sạch rồi. Ngoài đoạn đường mòn phía Tây có một chiếc xe chở hàng bị lật... Ngươi vừa đi lối đó về phải không? 3 bao hạt giống trên xe thì sao?']]);
      }
      if (this.sq('sq03') === 'SEIZED_GRAIN') {
        SaveManager.take_item('item_vance_grain_sacks');
        SaveManager.add_gold(150);
        await this.h._say([['Kael', '3 bao hạt giống đây.'], ['Thương nhân Bramwell', 'Tốt lắm. 150 Vàng của ngươi. Kho lương dự trữ của ta mở bán từ hôm nay.']]);
      } else {
        await this.h._say([['Kael', 'Xe hàng đã cháy rụi.'], ['Thương nhân Bramwell', 'Cháy rụi?! Xe cháy mà áo ngươi không ám chút khói nào! Ngươi đem lúa của ta cho ai rồi?']]);
        if (!(await this.duel('bram', { name: 'Thương nhân Bramwell', hp: 95, dmg: 9, speed: 2.5, toast: 'Bramwell rút con dao sau quầy, lao vào Kael!' }))) {
          return true;
        }
        SaveManager.s('ch01_side/bram_trade', false);
        await this.h._say([['Thương nhân Bramwell', 'Thôi... thôi! Ta chịu. Nhưng từ nay đừng mong ta bán cho ngươi thứ gì nữa!']]);
      }
      this.set_st('sq03', 3);
      this.h._toast('Hoàn thành nhiệm vụ phụ: Kho Lương Thực Mùa Đông');
      this.h._sync_hud();
      return true;
    }
    if (s >= 3) {
      if (!$t(SaveManager.g('ch01_side/bram_trade', true))) {
        await this.h._say([['Thương nhân Bramwell', 'Ta không buôn bán với kẻ nói dối.']]);
      } else {
        await this._bram_shop();
      }
      return true;
    }
    return false;
  }

  async _sq03_wagon() {
    if (this.st('sq03') > 1 || this.sq('sq03') === 'SEIZED_GRAIN') {
      return;
    }
    if (this.st('sq03') === 0) {
      SaveManager.s('ch01_side/sq03_early', true);
    }
    this.h._cinematic_lock = true;
    this.h._face_each_other('refugee_man');
    await this.h._say([['Người Đàn Ông Tị Nạn', 'Làm ơn hạ kiếm xuống! Chúng tôi không phải cướp... Hai đứa nhỏ đã nhịn đói bốn ngày từ Đồi Windswept chạy tới đây rồi. Nếu anh lấy đi số hạt này, cả nhà tôi sẽ chết cóng trong rừng đêm nay!'], ['Kael', 'Gia huy Gia Tộc Vance trên mấy bao lúa... và một mùi tanh nồng kỳ lạ.']]);
    let k = await this._choose(['Giao số lúa này ra.', 'Cứ giữ lấy mà sống.']);
    if (k === 0) {
      // người đàn ông chống cự, hét lên rồi lao vào đánh Kael
      await this.h._say([['Kael', 'Giao số lúa này ra.'], ['Người Đàn Ông Tị Nạn', 'Giao ra thì cả nhà ta cũng chết đói, chết cóng ngoài rừng... Đằng nào cũng chết, ta liều mạng với mi!']]);
      this.set_sq('sq03', 'SEIZED_GRAIN');
      SaveManager.add_axis('human_sacrifice', 2);
      this.set_st('sq03_fight', 1);
      this.refresh();
      this.h._play_sfx('clang', -10, 0.8);
      this.h._toast('Người đàn ông tị nạn vớ lấy cây gậy, lao vào Kael!');
      this.h._cinematic_lock = false;
      this.h._sync_hud();
      return;
    } else {
      await this.h._say([['Kael', 'Cứ giữ lấy mà sống.'], ['Người Đàn Ông Tị Nạn', 'Cảm ơn anh... Chúng tôi chẳng có gì quý giá, chỉ có lá bùa rơm này. Xin anh nhận lấy.']]);
      this.set_sq('sq03', 'SPARED_REFUGEES');
      SaveManager.add_axis('chaos_index', 1);
      SaveManager.give_item('charm_dry_straw');
      this.h._toast('Quay về báo tin cho Bramwell.');
    }
    this.set_st('sq03', 2);
    this.h._cinematic_lock = false;
    this.h._sync_hud();
  }

  // SQ_03 nhánh A: trận đánh với người đàn ông tị nạn, xác ông, vợ con ôm xác khóc.
  // ch01_side/sq03_fight: 0 chưa đánh, 1 đang đánh, 2 ông đã chết.
  _refresh_refugees() {
    const seized = this.sq('sq03') === 'SEIZED_GRAIN', fight = this.st('sq03_fight');
    const cpos = new Vector3(SaveManager.g('ch01_side/refugee_cx', REFUGEE_HOME.x), 0, SaveManager.g('ch01_side/refugee_cz', REFUGEE_HOME.z));
    for (const n of this.h._npcs) {
      if (n.zone !== 'wagon') continue;
      if (!seized) n.node.visible = true;
      else if (fight === 0 || n.id === 'refugee_man') n.node.visible = false; // ông thành kẻ địch, hoặc đã nằm xuống
      else {
        n.node.visible = true;
        if (fight === 2 && MOURN_OFFS[n.id]) {
          n.node.position = $add(cpos, MOURN_OFFS[n.id]);
          this._face_to(n, cpos);
        }
      }
    }
    for (const sk of $iter(this.h._zone_refs.wagon.sacks)) sk.visible = !seized || fight === 1;
    if (seized && fight === 1 && !this._refugee_foe) this._spawn_refugee_foe();
    if (seized && fight === 2 && !this._refugee_corpse) this._refugee_corpse = this._build_refugee_corpse(cpos);
  }

  _face_to(n, target) {
    const v = new Vector2(target.x - n.node.position.x, target.z - n.node.position.z);
    if (v.length() < 0.05) return;
    n.dir = this.h._vec_to_dir8(v);
    n.moving = false;
    n.spr.frame_coords = new Vector2i(0, n.dir);
  }

  _spawn_refugee_foe() {
    this._refugee_foe = this._spawn_enemy('wagon', 'refugee', new Dict({ display_name: 'Người Đàn Ông Tị Nạn', sheet_path: 'res://assets/anim8/porter.png', max_hp: 70, dmg: 7, speed: 3, aggro: 16, leash: 30, windup_t: 0.5, cd_base: 1.4, gold_drop: 0, bar_color: new Color(0.90, 0.62, 0.30), bounds: new Rect2(-11, -8.5, 22, 17) }), REFUGEE_HOME);
    this._refugee_foe.died.connect(() => this._on_refugee_died());
  }

  _build_refugee_corpse(pos) {
    const root = new Node3D();
    root.position = pos.copy();
    this.h._zone_roots.wagon.add_child(root);
    const flip = mirror.k < 0; // khi canvas soi gương, lật ngang để đầu hướng về phía người vợ bên phải màn hình
    // vũng máu loang + bóng tiếp đất sát mặt đất dưới thân
    const pool = new Sprite3D();
    Object.assign(pool, {
      texture: load('res://assets/hd2d/refugee_blood_pool.png'),
      hframes: 1, vframes: 1,
      pixel_size: 0.0178,
      flip_h: flip,
      alpha_cut: 0,
      transparent: true,
      shaded: true,
      cast_shadow: 0,
      double_sided: true,
      render_priority: 0,
      position: new Vector3(0, 0.048, 0.01),
      scale: new Vector3(1.06, 0.96, 1),
    });
    pool.rotation_degrees = new Vector3(-90, 0, 0);
    root.add_child(pool);
    // xác người cha nằm sát mặt đất (tránh cắm xuống nền gây cắt ngang thân)
    const spr = new Sprite3D();
    Object.assign(spr, {
      texture: load('res://assets/hd2d/refugee_corpse.png'),
      hframes: 1, vframes: 1,
      pixel_size: 0.0175,
      flip_h: flip,
      alpha_cut: SpriteBase3D.ALPHA_CUT_DISCARD,
      shaded: true,
      cast_shadow: 0,
      double_sided: true,
      render_priority: 1,
      position: new Vector3(0, 0.088, 0),
    });
    spr.rotation_degrees = new Vector3(-86, 0, 0);
    root.add_child(spr);
    return root;
  }

  async _on_refugee_died() {
    const pos = this._refugee_foe.position.copy(), kin = this.h._npcs.filter((n) => n.zone === 'wagon' && MOURN_OFFS[n.id]);
    pos.y = 0;
    SaveManager.s('ch01_side/refugee_cx', pos.x);
    SaveManager.s('ch01_side/refugee_cz', pos.z);
    this.set_st('sq03_fight', 2);
    this.h._cinematic_lock = true;
    this._refugee_corpse = this._build_refugee_corpse(pos);
    // vợ con lao tới ôm xác ông
    const tw = this.h.create_tween().set_parallel(true);
    for (const n of kin) {
      this._face_to(n, pos);
      n.moving = true;
      tw.tween_property(n.node, 'position', $add(pos, MOURN_OFFS[n.id]), 0.9);
    }
    await tw.finished;
    for (const n of kin) this._face_to(n, pos);
    await this.h._say([['Người phụ nữ tị nạn', 'Không... KHÔNG! Anh ơi! Anh mở mắt ra đi anh... đừng bỏ mẹ con em lại giữa rừng thế này!'], ['Đứa trẻ tị nạn', 'Cha ơi! Cha dậy đi cha... con không kêu đói nữa đâu, cha dậy đi mà!'], ['', 'Ba mẹ con ôm chặt lấy thân người đã lạnh dần, tiếng khóc vọng khắp khu rừng.']]);
    SaveManager.give_item('item_vance_grain_sacks');
    this.set_st('sq03', 2);
    this.refresh();
    this.h._cinematic_lock = false;
    this.h._toast('Lấy được 3 bao hạt giống. Mang về cho Bramwell.');
    this.h._sync_hud();
  }

  // Nói chuyện với vợ con người đàn ông sau khi ông chết: họ chửi Kael.
  async _refugee_curse(id) {
    if (this.st('sq03_fight') !== 2) {
      await this.h._say([['Người phụ nữ tị nạn', 'Đừng! Xin anh đừng giết chồng tôi!']]);
      return;
    }
    const mother = id === 'refugee_woman', lines = mother ? CURSES.mother : CURSES.kid;
    await this.h._say([[mother ? 'Người phụ nữ tị nạn' : 'Đứa trẻ tị nạn', lines[this._curse_i++ % lines.length]]]);
  }

  async _sq04_mort() {
    let s = this.st('sq04');
    if (s === 0) {
      await this.h._say([['Lão Mort', 'Đêm nào cũng có kẻ lén lút đào bới các ngôi mộ mới chôn... ta không dám ra ngoài đâu. Ngươi đứng canh giùm ta một đêm, bắt quả tang kẻ xúc phạm người chết đó đi, ta trả 100 Vàng.']]);
      this.set_st('sq04', 1);
      this.h._toast('Nhiệm vụ phụ mới: Kẻ Canh Gác Nghĩa Trang Đêm');
      this.h._sync_hud();
    }
    if (this.st('sq04') === 1) {
      let k = await this._choose(['Được, đêm nay ta sẽ canh nghĩa trang.', 'Để lúc khác.']);
      if (k !== 0) {
        return;
      }
      await this._sq04_watch();
    }
  }

  async _sq04_watch() {
    this.h._cinematic_lock = true;
    let tw = this.h.create_tween();
    tw.tween_property(this.h._fade_rect, 'color:a', 1, 0.6);
    await tw.finished;
    if (this.h._minutes >= 1200 || this.h._minutes < 30) {
      this.h._set_clock(30);
    }
    this.set_st('sq04', 2);
    this.refresh();
    this.h._player.position = $add(this.h._npc_dict('soren_grave').node.global_position, new Vector3(-1.9, 0.05, 1.1));
    this.h._face_each_other('soren_grave');
    let tw2 = this.h.create_tween();
    tw2.tween_property(this.h._fade_rect, 'color:a', 0, 0.8);
    await tw2.finished;
    this.h._play_sfx('clang', -14, 0.5);
    this.h._toast('00:30 — Tiếng xẻng xúc đất khô khốc vang lên bên ngôi mộ mới đắp đất...');
    this.h._cinematic_lock = false;
    this.h._sync_hud();
  }

  // Soren lén đào mộ 00:00–02:00 mỗi đêm, kể cả khi Lão Mort chưa nhờ Kael canh gác.
  _update_soren_dig() {
    if (this._soren_grave == null) {
      return;
    }
    let s4 = this.st('sq04');
    this._soren_grave.visible = s4 === 2 || (s4 <= 1 && this.h._minutes < 120);
  }

  async _sq04_soren() {
    if (this.st('sq04') > 2 || !this._soren_grave.visible) {
      return;
    }
    this.h._cinematic_lock = true;
    this.h._face_each_other('soren_grave');
    await this.h._say([['Dược Sĩ Soren', 'Hạ kiếm xuống đi, Kael! Nhìn kỹ thứ trong giỏ của ta đi — đó là rêu tử thi. Thảo dược sạch ngoài rừng chết hết rồi, không có thứ nấm mọc trên xác lạnh này, ta lấy gì để điều chế thuốc cầm máu cứu người trong làng?'], ['Dược Sĩ Soren', 'Cả lọ thuốc ngươi mua hôm qua cũng làm từ thứ này đấy! Nếu ngươi lôi ta ra quảng trường, bọn họ sẽ treo cổ ta ngay lập tức — và cả ngôi làng này sẽ chết dần vì nhiễm trùng. Ngươi chọn đi!']]);
    let k = await this._choose(['Người chết xứng đáng được yên nghỉ.', 'Cứ làm việc của ông đi, ta không thấy gì cả.']);
    if (k === 0) {
      await this.h._say([['Kael', 'Người chết xứng đáng được yên nghỉ.'], ['Dược Sĩ Soren', 'Vậy thì ta không thể để ngươi bước ra khỏi nghĩa trang này.']]);
      let won = await this.duel('soren_grave', { name: 'Dược Sĩ Soren', hp: 110, dmg: 11, speed: 2.6, windup: 0.8, cd: 2.4, hit: { kind: 'ném', shot: 'bào tử', range: 6.5, near: 2.5, r: 1.7, cloud: 2.5 }, toast: 'Soren ném lọ độc về phía Kael!' });
      if (!won) {
        this.h._cinematic_lock = false;
        return;
      }
      await this.h._say([['Dược Sĩ Soren', 'Lấy ai cầm máu cho họ khi ta chết đây... Rồi các ngươi sẽ nhớ tới ta.'], ['', 'Kael giao nộp Soren cho Trưởng làng Maren. Soren bị xử tử sáng hôm sau vì tội xúc phạm mồ mả.'], ['Lão Mort', 'Nghĩa trang yên ổn rồi... 100 Vàng của ngươi đây.']]);
      this.set_sq('sq04', 'REPORTED_SOREN');
      SaveManager.set_flag('apothecary_shop_open', false);
      SaveManager.add_axis('light_zeal', 2);
      SaveManager.add_axis('chaos_index', 1);
      SaveManager.add_gold(100);
    } else {
      await this.h._say([['Kael', 'Cứ làm việc của ông đi, ta không thấy gì cả.'], ['Dược Sĩ Soren', 'Ta sẽ không quên chuyện đêm nay. Cầm lấy 3 lọ Thuốc Mỡ Tử Thi này. Từ giờ thuốc ở quầy của ta, ngươi chỉ trả sáu phần giá.'], ['Kael', 'Lão Mort. Đêm nay ông không thấy gì cả. Hiểu chứ?']]);
      this.set_sq('sq04', 'COVERED_SOREN');
      SaveManager.set_flag('apothecary_shop_open', true);
      SaveManager.add_axis('void_corruption', 2);
      SaveManager.add_axis('human_sacrifice', 1);
      SaveManager.s('ch01_side/salve', $int(SaveManager.g('ch01_side/salve', 0)) + 3);
      SaveManager.give_item('item_corpse_moss_salve');
      this.h._toast('Nhận 3 Thuốc Mỡ Tử Thi (phím 2: hồi đầy máu, +2% mục rữa)');
    }
    this.set_st('sq04', 3);
    this.refresh();
    this.h._cinematic_lock = false;
    this.h._toast('Hoàn thành nhiệm vụ phụ: Kẻ Canh Gác Nghĩa Trang Đêm');
    this.h._sync_hud();
  }

  _shop(title, rows) {
    let opts = [];
    for (const r of rows) {
      let row = r;
      let price = $int(row[1]);
      opts.push(new Dict({ text: $fmt('%s — %d Vàng', row[0], price), enabled: SaveManager.gold() >= price, cb: () => this._buy(price, row[2]) }));
    }
    opts.push(new Dict({ text: 'Thôi', enabled: true, cb: () => {} }));
    this.h._hud.show_menu(title, $fmt('Vàng: %d', SaveManager.gold()), opts, true, true);
  }

  _buy(price, what) {
    if (SaveManager.gold() < price) {
      return;
    }
    SaveManager.add_gold(-price);
    what();
    this.h._sync_hud();
  }

  async _apothecary() {
    let covered = this.sq('sq04') === 'COVERED_SOREN';
    let price = covered ? 12 : 20;
    await this.h._say([['Dược Sĩ Soren', 'Thuốc cầm máu, thuốc hồi sức... cần gì cứ nói.']]);
    this._shop('Tiệm dược của Soren', [['Bình thuốc hồi máu', price, () => this._add_potion()]]);
  }

  _add_potion() {
    GS.items.potion = $int(GS.items.potion) + 1;
    this.h._toast('Nhận: Bình thuốc hồi máu (phím 1)');
    if (this.h._hud.has_method('_refresh_objectives')) {
      this.h._hud._refresh_objectives();
    }
  }

  async _forge_shop() {
    let lv = $int(SaveManager.g('ch01_side/forge_lvl', 0));
    await this.h._say([['Thợ rèn Garan', 'Lò rèn lúc nào cũng đỏ lửa cho ngươi. Cần mài lưỡi hay rèn lại kiếm cứ đưa đây.']]);
    if (lv >= 3) {
      this.h._toast('Garan: thanh kiếm đã được rèn tới giới hạn.');
      return;
    }
    let price = $int(round((80 + lv * 40) * 0.6));
    this._shop('Lò rèn của Garan', [[$fmt('Nâng cấp kiếm (cấp %d lên %d, +3 sát thương)', lv, lv + 1), price, () => this._forge_up(lv + 1)]]);
  }

  _forge_up(lv) {
    SaveManager.s('ch01_side/forge_lvl', lv);
    this.h._toast($fmt('Kiếm đã được nâng cấp! (+%d sát thương)', (lv * 3)));
  }

  async _bram_shop() {
    await this.h._say([['Thương nhân Bramwell', 'Lương thực dự trữ đây, giá không rẻ đâu.']]);
    this._shop('Kho lương của Bramwell', [['Bánh mì đen và thịt khô (hồi 40 HP)', 10, () => {
      this.h._p_hp = Math.min(this.h._p_max_hp, this.h._p_hp + 40);
    }]]);
  }

  tick(delta) {
    this.river.tick();
    this.apiary.tick(delta);
    if (this.boss != null && this.boss.active) {
      this.boss.tick(delta);
    }
    for (const e of this._enemies) {
      if ($str(e.zone) !== this.h._cur_zone) {
        continue;
      }
      let n = e.node;
      if (n.dead || !n.visible) {
        continue;
      }
      n.tick(delta);
    }
    this.h.shots?.tick(delta);
    if (this.world != null) {
      this.world.tick(delta);
    }
    if (this.h._cur_zone === 'village') {
      this._update_soren_dig();
    }
    // Bùa Rễ Sống: tự hồi máu chậm khi đứng trong vùng rừng cây
    if (SaveManager.has_item('charm_living_root') && FOREST_ZONES.includes(this.h._cur_zone) && this.h._p_hp < this.h._p_max_hp) {
      this.h._p_hp = Math.min(this.h._p_max_hp, this.h._p_hp + 1.2 * delta);
    }
    // Khu Rừng Thiêng: đom đóm và Đá Tâm Dương nhịp đập
    if (this.h._cur_zone === 'grove') {
      let gv = this.h._zone_refs.grove;
      let t = this.h._time_acc;
      for (const f of $iter(gv.fireflies)) {
        let b = $c(f.base);
        let ph = $float(f.ph);
        f.node.position = $add(b, new Vector3(Math.sin(t * 0.7 + ph) * 0.6, Math.sin(t * 1.3 + ph * 2) * 0.25, Math.cos(t * 0.5 + ph) * 0.6));
      }
      let stn = gv.stone;
      if (stn.visible) {
        let p = 1 + 0.12 * Math.max(0, Math.sin(t * 3.2));
        stn.scale = new Vector3(p, p, p);
        gv.stone_light.light_energy = 1.6 + 0.7 * Math.max(0, Math.sin(t * 3.2));
      }
    }
    // Cây cỏ khô héo dần theo ngày sau khi lấy Đá Tâm Dương
    let wd = Math.min(this.wither_day(), 6);
    if (wd !== this._wither_applied) {
      this._apply_wither(wd);
    }
    this._update_leaf_fall(wd);
    // Rừng bắt đầu mục rữa khi đủ 2 ngày
    if (!this._rot_applied && this.woods_rotting()) {
      this.refresh();
    }
  }

  player_attack(dmg) {
    if (this.boss != null && this.boss.active) {
      this.boss.take_hit(dmg);
      return true;
    }
    let hit_any = false;
    for (const e of this._enemies) {
      if ($str(e.zone) !== this.h._cur_zone) {
        continue;
      }
      let n = e.node;
      if (n.dead || !n.visible) {
        continue;
      }
      if (n.take_hit(dmg)) {
        hit_any = true;
      }
    }
    return hit_any;
  }

  has_enemies_here() {
    if (this.boss != null && this.boss.active) {
      return true;
    }
    for (const e of this._enemies) {
      if ($str(e.zone) === this.h._cur_zone && !e.node.dead && e.node.visible) {
        return true;
      }
    }
    return false;
  }

  // Bùa Hộ Mệnh Rơm Khô: giảm 15% sát thương từ quái vật rừng
  damage_mult() {
    let factor = SaveManager.has_item('armor_silver_thread') ? 0.90 : 1;
    if (SaveManager.has_item('raw_cloak')) {
      factor *= 0.95;
    }
    if (SaveManager.has_item('charm_dry_straw') && FOREST_ZONES.includes(this.h._cur_zone)) {
      return factor * 0.85;
    }
    return factor;
  }

  dmg_bonus() {
    let b = 3 * $int(SaveManager.g('ch01_side/forge_lvl', 0));
    if (SaveManager.has_item('weapon_sunheart_blade')) {
      b += 6;
    }
    if (SaveManager.has_item('weapon_hawk')) {
      b += 4;
    }
    return b;
  }

  // Phím 1: bình thuốc hồi máu · Phím 2: Thuốc Mỡ Tử Thi
  use_item(slot) {
    if (slot === 3) {
      this.apiary.drink();
      return;
    }
    if (slot === 4) {
      if (this.st('medium') < 1 || this.h._p_hp >= this.h._p_max_hp) {
        return;
      }
      this.set_st('medium', this.st('medium') - 1);
      this.h._p_hp = Math.min(this.h._p_max_hp, this.h._p_hp + 60);
      this.h._toast($fmt('Bình Máu vừa • Còn %d', this.st('medium')));
    }
    if (slot === 1) {
      if ($int(GS.items.potion) <= 0) {
        this.h._toast('Hết bình thuốc hồi máu.');
        return;
      }
      GS.items.potion = $int(GS.items.potion) - 1;
      this.h._p_hp = Math.min(this.h._p_max_hp, this.h._p_hp + 45);
      this.h._toast('Bình thuốc hồi máu: +45 HP');
      if (this.h._hud.has_method('_refresh_objectives')) {
        this.h._hud._refresh_objectives();
      }
    } else if (slot === 2) {
      let n = $int(SaveManager.g('ch01_side/salve', 0));
      if (n <= 0) {
        return;
      }
      SaveManager.s('ch01_side/salve', n - 1);
      this.h._p_hp = this.h._p_max_hp;
      SaveManager.add_rot(2);
      this.h._toast($fmt('Thuốc Mỡ Tử Thi: hồi đầy máu (còn %d lọ)', (n - 1)));
    }
    this.h._spawn_hit_burst_3d($add(this.h._player.position, new Vector3(0, 0.9, 0)), new Color(0.8, 1.5, 0.8, 1), 1.6, new Color(0.5, 1, 0.5), 8);
  }

  journal_text() {
    let names = new Dict({ sq01: 'Trái Tim Rừng Dawnlight', sq02: 'Giếng Nước Lời Thề Vỡ', sq03: 'Kho Lương Thực Mùa Đông', sq04: 'Kẻ Canh Gác Nghĩa Trang Đêm' });
    let done_at = new Dict({ sq01: 3, sq02: 4, sq03: 3, sq04: 3 });
    let parts = [];
    for (const k of ['sq01', 'sq02', 'sq03', 'sq04']) {
      let s = this.st(k);
      let state = 'chưa nhận';
      if (k === 'sq01' && s === 0 && $t(SaveManager.g('ch01_side/forge_lead', false))) {
        state = 'Gặp Garan ban ngày ở nhà mái xanh phía tây lò rèn';
      }
      if (s >= $int(done_at[k])) {
        state = 'xong';
      } else if (s > 0) {
        state = 'đang làm';
      }
      parts.push($fmt('%s: %s', names[k], state));
    }
    if (this.st('sq06') > 0) {
      parts.push('Dấu Sắt Bên Suối: ' + ['', 'Tìm giáp', 'Hạ quái', 'Gặp Haldor', 'xong'][this.st('sq06')]);
    }
    if (this.st('sq05') > 0) {
      parts.push('Mật Đen: ' + ['', 'Theo ong qua cổng Đông', 'Về vườn ong', 'xong'][this.st('sq05')]);
    }
    return 'Nhiệm vụ phụ — ' + parts.join(' | ');
  }

  apply_atmosphere(env, sky_mat, sun) {
    let z = this.h._cur_zone;
    if (!ZONES.includes(z)) {
      if (z === 'woods' && this.woods_rotting()) {
        env.fog_light_color = new Color(0.30, 0.28, 0.30);
        env.fog_density = 0.018;
        env.ambient_light_color = new Color(0.40, 0.37, 0.38);
        env.ambient_light_energy = 0.50;
        sun.light_color = new Color(0.80, 0.74, 0.72);
      }
      return false;
    }
    let night = this.h._is_night;
    if (['garan_house', 'blades', 'coats'].includes(z)) {
      env.background_mode = Environment.BG_COLOR;
      env.background_color = new Color(0, 0, 0);
      env.ambient_light_color = new Color(0.32, 0.28, 0.26);
      env.ambient_light_energy = 0.36;
      env.fog_enabled = false;
      sun.light_color = new Color(0.9, 0.82, 0.70);
      sun.light_energy = 0.35;
      sun.rotation_degrees = new Vector3(-50, -40, 0);
      this.h._cam_offset = new Vector3(0, 5.8, 8.4);
      this.h._cam_look_add = new Vector3(0, 0.8, -0.6);
      return true;
    }
    env.background_mode = Environment.BG_SKY;
    env.fog_enabled = true;
    this.h._cam_offset = new Vector3(0, 7.2, 13.8);
    this.h._cam_look_add = new Vector3(0, 1.1, -1.5);
    sun.rotation_degrees = new Vector3(-52, -36, 0);
    if (z === 'grove' && this.sq('sq01') !== 'TOOK_STONE') {
      env.fog_light_color = new Color(0.40, 0.36, 0.22);
      env.fog_density = 0.012;
      sky_mat.sky_top_color = new Color(0.20, 0.24, 0.18);
      sky_mat.sky_horizon_color = new Color(0.50, 0.46, 0.30);
      env.ambient_light_color = new Color(0.46, 0.42, 0.30);
      env.ambient_light_energy = 0.50;
      sun.light_color = new Color(1, 0.86, 0.56);
      sun.light_energy = 0.75;
    } else if (z === 'grove') {
      env.fog_light_color = new Color(0.22, 0.21, 0.22);
      env.fog_density = 0.022;
      sky_mat.sky_top_color = new Color(0.14, 0.14, 0.16);
      sky_mat.sky_horizon_color = new Color(0.28, 0.27, 0.28);
      env.ambient_light_color = new Color(0.30, 0.29, 0.30);
      env.ambient_light_energy = 0.40;
      sun.light_color = new Color(0.70, 0.68, 0.70);
      sun.light_energy = 0.45;
    } else {
      env.fog_light_color = z === 'well' ? new Color(0.22, 0.27, 0.30) : new Color(0.22, 0.28, 0.28);
      env.fog_density = 0.014;
      sky_mat.sky_top_color = new Color(0.14, 0.20, 0.26);
      sky_mat.sky_horizon_color = new Color(0.34, 0.42, 0.40);
      env.ambient_light_color = new Color(0.38, 0.44, 0.44);
      env.ambient_light_energy = 0.55;
      sun.light_color = new Color(0.86, 0.92, 0.86);
      sun.light_energy = 0.80;
    }
    if (night) {
      env.ambient_light_color = new Color(0.20, 0.22, 0.36);
      env.ambient_light_energy = 0.45;
      env.fog_light_color = new Color(0.06, 0.07, 0.14);
      sky_mat.sky_top_color = new Color(0.02, 0.03, 0.08);
      sky_mat.sky_horizon_color = new Color(0.06, 0.08, 0.14);
      sun.light_color = new Color(0.55, 0.62, 0.95);
      sun.light_energy = 0.30;
    }
    // hậu kỳ kiểu Octopath (DoF hai đầu, bloom, bụi sáng) như các khu rừng chính
    OctoTerrain.set_post(this.h._dof_mat, true, night);
    return true;
  }

  region_name(z) {
    return new Dict({ blades: 'Tiệm vũ khí • Lưỡi Ưng', coats: 'Tiệm áo giáp • Chỉ Bạc', garan_house: 'Nhà Thợ Rèn Garan', grove: 'Khu Rừng Thiêng · Rừng Dawnlight', well: 'Giếng Cổ Bìa Nam · Rừng Dawnlight', camp: 'Trại Cướp Rừng · Rừng Dawnlight', wagon: 'Đường Mòn Phía Tây · Rừng Dawnlight' }).get(z, '');
  }

  async _trade_talk(blade) {
    let who = blade ? 'Eron' : 'Mira';
    if (this.st('sq01') === 0) {
      let reason = blade ? 'Cậu cần kiếm à? Thanh cuối cùng ta bán cho đội tuần đêm rồi. Từ hôm Garan ngừng rèn, chẳng có lưỡi mới nào về cả.' : 'Áo giáp hết sạch rồi. Vải thì ta còn, nhưng Garan ngừng làm việc, lấy đâu ra khoen thép với khóa cài?';
      let favor = blade ? 'Sáng nào ta cũng nghe tiếng búa từ bên ấy. Mấy hôm nay im ắng quá. Cậu ghé hỏi thăm ông ấy giúp ta nhé?' : 'Hôm trước ông ấy còn hẹn sang đo lại bộ giáp. Giờ lò tắt ngấm… Cậu qua xem ông ấy có chuyện gì giúp ta được không?';
      await this.h._say([[who, reason], [who, favor], [who, 'Nhà ông ấy mái xanh, ngay phía tây lò rèn. Cậu nhớ đến ban ngày nhé.']]);
      if (!$t(SaveManager.g('ch01_side/forge_lead', false))) {
        SaveManager.s('ch01_side/forge_lead', true);
        this.h._toast('Gặp Garan tại nhà phía tây lò rèn vào ban ngày.');
        this.h._sync_hud();
      }
      return;
    }
    if (this.st('sq01') < 3) {
      await this.h._say([[who, 'Tiệm vẫn hết hàng. Garan còn đang ở bên Toby. Mong thằng bé qua khỏi.']]);
      return;
    }
    if (this.sq('sq01') !== 'TOOK_STONE') {
      await this.h._say([[who, 'Từ ngày Garan rời làng, lò rèn vẫn lạnh. Ta chưa tìm được ai thay ông ấy.']]);
      return;
    }
    let item = blade ? 'weapon_hawk' : 'armor_silver_thread';
    let title = blade ? 'Kiếm Lưỡi Ưng' : 'Áo giáp Chỉ Bạc';
    if (SaveManager.has_item(item)) {
      await this.h._say([[who, 'Món ta để dành cho cậu vẫn dùng tốt chứ? Đợt hàng tiếp theo còn phải chờ Garan.']]);
      return;
    }
    await this.h._say([[who, 'Nghe tiếng búa ngoài phố chưa? Garan lại làm việc rồi. Ta để dành cho cậu một món đây.']]);
    this._shop(this.region_name(this.h._cur_zone), [[title + (blade ? ' (+4 sát thương)' : ' (giảm 10% sát thương nhận)'), blade ? 85 : 75, () => {
      SaveManager.give_item(item);
      this.h._toast('Đã trang bị ' + title);
    }]]);
  }
}
$consts(SideQuests, { ZONES, FOREST_ZONES, QKEY, RUMOR_JULIAN, });
