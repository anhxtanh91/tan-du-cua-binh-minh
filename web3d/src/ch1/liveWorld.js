// Nội dung "thế giới sống" Chương 1, có sẵn từ đầu, không cần nhận nhiệm vụ:
// rương đồ rải rác trong rừng, sói rừng lang thang (hồi sinh sau RESPAWN_S giây, khi Kael không đứng gần)
// và một con trùm tuỳ chọn: Sói Đầu Đàn Bờm Bạc ở Con Đường Mòn.
// v1.04 (người dùng): sói chỉ ra ban ngày, bóng ma chỉ ra ban đêm. Mỗi điểm quái có một con sói
// và một bóng ma; đổi ca khi trời chuyển ngày/đêm, lúc Kael không đứng gần chỗ đó.
// Sói Đầu Đàn Bờm Bạc là trùm: có mặt cả ngày lẫn đêm (người dùng).
// Gắn vào ch1_side_quests (_side): id tương tác bắt đầu bằng "sq_wl_".
import {
  $add, $consts, $float, $fmt, $int, $str, $sub, $t, Color, Dict, GdObject, Vector3,
} from './gd.js';
import { SaveManager } from './saveManager.js';
import { GS } from './gameState.js';

// id -> [zone, vị trí, nhãn, vàng, bình máu]
const LOOT = new Dict({ woods_stump: ['woods', new Vector3(-30, 0, -10.6), 'Mở chiếc rương bị bỏ quên', 25, 1], cliff_ledge: ['cliff', new Vector3(8, 2.32, -5), 'Mở rương trên mỏm đá', 40, 2], den_bones: ['den', new Vector3(-6, 0, -1.5), 'Lục túi đồ của kẻ xấu số', 30, 0], well_roots: ['well', new Vector3(-7.5, 0, 4.5), 'Mở rương dưới gốc cây', 0, 1], wagon_ditch: ['wagon', new Vector3(6.5, 0, -3.5), 'Mở rương lăn xuống rãnh', 35, 0], grove_moss: ['grove', new Vector3(-7, 0, -5.5), 'Mở rương phủ rêu', 0, 2] });
const RESPAWN_S = 90; // người dùng: quái thường hồi sinh sau một khoảng thời gian
const RESPAWN_FAR = 14; // chỉ hồi sinh khi Kael ở xa chỗ đó, để quái không hiện ra ngay trước mặt

export class LiveWorld extends GdObject {
  h = null;
  side = null;
  _chests = new Dict(); // id -> Sprite3D
  _wolves = []; // {node, dead_t, night: bool}

  _f(name) {
    let v = SaveManager.flag(name);
    return v != null && $t(v);
  }

  _on_alpha_died() {
    SaveManager.set_flag('world_alpha_wolf_dead', true);
    GS.items.potion += 2;
    this.h._toast('Đã hạ Sói Đầu Đàn Bờm Bạc! +80 vàng, +2 bình máu');
    this.h._sync_hud();
  }

  refresh() {
    for (const id of this._chests.keys()) {
      let spr = this._chests[id];
      if (spr != null) {
        spr.visible = !this._f('world_loot_' + id);
      }
    }
  }

  handles(id) {
    return id.startsWith('sq_wl_');
  }

  interactable_ok(id) {
    if (id.startsWith('sq_wl_loot_')) {
      return !this._f('world_loot_' + id.replaceAll('sq_wl_loot_', ''));
    }
    return true;
  }

  interact(id) {
    if (!id.startsWith('sq_wl_loot_')) {
      return;
    }
    let key = id.replaceAll('sq_wl_loot_', '');
    if (!LOOT.has(key) || this._f('world_loot_' + key)) {
      return;
    }
    let d = LOOT[key];
    SaveManager.set_flag('world_loot_' + key, true);
    let parts = [];
    if ($int(d[3]) > 0) {
      SaveManager.add_gold($int(d[3]));
      parts.push($fmt('+%d vàng', $int(d[3])));
    }
    if ($int(d[4]) > 0) {
      GS.items.potion = $int(GS.items.potion) + $int(d[4]);
      parts.push($fmt('+%d bình máu', $int(d[4])));
    }
    this.h._play_sfx('horn', -10, 1.9);
    this.h._spawn_hit_burst_3d($add(this.h._player.position, new Vector3(0, 0.8, 0)), new Color(1.5, 1.3, 0.7, 1), 1.4, new Color(1, 0.85, 0.4), 8);
    this.h._toast('Nhặt được: ' + parts.join(', '));
    this.refresh();
    this.h._sync_hud();
  }

  // Sói chỉ ra ban ngày, bóng ma chỉ ra ban đêm; quái chết sống lại sau RESPAWN_S giây.
  // Mọi lần hiện ra / rút đi chỉ xảy ra khi Kael không đứng gần chỗ đó, để không biến mất ngay trước mặt.
  tick(delta) {
    let night = this.h._is_night;
    for (const rec of this._wolves) {
      let e = rec.node;
      if (e._dying > 0) {
        continue;
      }
      let on_shift = $t(rec.night) === night;
      if (e.dead) {
        if (!on_shift) {
          continue;
        }
        rec.dead_t = $float(rec.dead_t) + delta;
        if ($float(rec.dead_t) < RESPAWN_S || this._near($str(rec.zone), e.home)) {
          continue;
        }
        this._revive(e);
        rec.dead_t = -1;
      } else if (e.visible !== on_shift) {
        if (this._near($str(rec.zone), e.position) || this._near($str(rec.zone), e.home)) {
          continue;
        }
        if (on_shift) {
          this._revive(e);
        } else {
          e.visible = false;
        }
      }
    }
  }

  _near(zone, local_pos) {
    return zone === this.h._cur_zone && $sub(this.h._player.position, this.h.ZONE_OFFSETS[zone]).distance_to(local_pos) < RESPAWN_FAR;
  }

  _revive(e) {
    e.dead = false;
    e.hp = e.max_hp;
    e.position = e.home.copy();
    e.visible = true;
    e._dying = 0;
    e._spr.modulate = e.tint.copy();
    e._spr.position.y = 0;
    e._bar.root.visible = true;
  }

  // Đổi giờ tức thì (phím T, ngủ, tải bản lưu): đổi ca ngay, không chờ Kael đi xa.
  sync_shift() {
    let night = this.h._is_night;
    for (const rec of this._wolves) {
      let e = rec.node;
      let on_shift = $t(rec.night) === night;
      if (on_shift && !e.visible && (!e.dead || $float(rec.dead_t) < 0)) {
        this._revive(e);
        rec.dead_t = -1;
      } else if (!on_shift && e.visible) {
        e.visible = false;
        e.dead = false;
        e._dying = 0;
        rec.dead_t = -1;
      }
    }
  }
}
$consts(LiveWorld, { LOOT, RESPAWN_S, RESPAWN_FAR, });
