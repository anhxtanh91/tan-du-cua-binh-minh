// Nhiệm vụ chính Chương 1 kéo dài (v1.00) — giữ khung cũ (3 Thảo Mộc -> Hầm Mộ -> 3 lựa chọn về Lyra),
// chen thêm 6 chặng:
//  1. Hoa không dễ hái: bông trên Vách Đá phía Bắc (dây leo đứt, phải đẩy khúc gỗ làm dốc),
//     bông trong Hang Sói Bờm Mặt Trời (phải hạ con sói), bông trong Rừng Dawnlight chỉ nở lúc giữa trưa.
//  2. Xác hươu bị hút cạn + Mảnh Pha Lê Tím -> mang về hỏi Garan (kim loại Hư Không).
//  3. Điều tra trong làng: lời kể của dân làng (gặp theo lịch trình) + lén đọc sổ của Maren ở nhà thờ.
//  4. Đêm đầu tiên: bám theo bóng người trùm áo từ nhà thờ ra nghĩa trang, nhặt chìa khóa hầm.
//  5. Hầm mộ nhiều tầng: Tầng Một (câu đố thắp nến), Tầng Hai (quái canh mộ), nhật ký Lyra rải rác.
//  6. Hậu quả: sáng hôm sau làng phản ứng theo nhánh đã chọn + Maren đối chất với Kael.
// Script chủ peacehaven_3d.gd gọi: build(), handles()/interact(), talk(), interactable_ok(), refresh(), tick(),
// apply_atmosphere(), region_name(), npc_marker(), objective(), curtain(), collect_herb(), run_aftermath().
import {
  $add, $c, $consts, $float, $fmt, $in, $int, $iter, $mul, $str, $sub, $t, CollisionObject3D, CollisionShape3D, 
  Color, Dict, Environment, GdObject, Node, Node3D, OmniLight3D, Rect2, Sprite3D, SpriteBase3D, StandardMaterial3D, 
  Tween, Vector2, Vector3, clampf,
} from './gd.js';
import { flip3 } from '../map/flip.js';
import { mirror } from '../engine/mirror.js';
import { SaveManager } from './saveManager.js';
import { Builders } from './builders.js';
import { Woods } from './woodsMap.js';
import { OctoTerrain } from './octoTerrain.js';

const ZONES = ['cliff', 'den', 'crypt_f1', 'crypt_f2'];
const MQ = 'MQ_01_ROTTING_PRAYER';
const WITNESSES = ['hanna', 'elder_f', 'fenn', 'rolf', 'bram'];
const NEED_WITNESSES = 4;
// Thứ tự thắp nến: hành trình Mặt Trời — mọc (Đông), đứng bóng (Nam), lặn (Tây), nửa đêm (Bắc)
const CANDLE_ORDER = ['w', 's', 'e', 'n'];     // khung hình soi gương (engine/mirror.js): giá nến tên 'w' nay đứng ở phía Đông
// Thắp sai cả lượt thì bị phạt, lần sau nặng hơn lần trước: mất mấy phần máu, những xác nào chui lên (chỗ đứng trong Tầng Một).
const CORPSE = { display_name: 'Xác Sống Hầm Mộ', sheet_path: 'res://assets/anim8/thrall.png', tint: [0.72, 0.66, 0.86], max_hp: 70, dmg: 10, speed: 2.4 };
const KEEPER = { display_name: 'Kẻ Canh Mộ', sheet_path: 'res://assets/anim8/knight.png', tint: [0.62, 0.52, 0.78], max_hp: 170, dmg: 15, speed: 2.2, windup_t: 0.55 };
const WRATH = [
  { hurt: 0.2, foes: [[CORPSE, -3, -2.2], [CORPSE, 3, -2.2]] },
  { hurt: 0.3, foes: [[CORPSE, -3, -2.2], [CORPSE, 3, -2.2], [CORPSE, -3, 2]] },
  { hurt: 0.4, foes: [[CORPSE, -3, -2.2], [CORPSE, 3, -2.2], [KEEPER, 0, -2]] },
];
const DOWN_GOLD = 0.2;      // gục trong lúc bị phạt: rơi mấy phần vàng
const NOON_FROM = 660;
const NOON_TO = 780;
const PAGES = new Dict({ '1': [['Trang nhật ký rách', '"Ngày 1. Họ gọi ta là Nữ Tu, dù ta chỉ là con gái của người giữ đền. Mẹ ta nói dòng máu nhà ta mang một lời thề cũ: giữ ánh sáng cho nơi nào cần đến nó."'], ['Trang nhật ký rách', '"Peacehaven cần đến nó. Lũ quỷ đã ăn hết đàn cừu nhà Fenn và lính tuần không về nữa."']], '2': [['Trang nhật ký rách', '"Ngày 6. Trưởng làng Maren mang tới một khối pha lê đào được dưới chân tháp canh đổ. Ông ấy nói chỉ có ta mới khiến nó phát sáng."'], ['Trang nhật ký rách', '"Ta đặt tay lên. Vòm sáng vàng trùm kín cả làng. Mọi người reo hò. Ta đã không hỏi cái giá."']], '3': [['Trang nhật ký rách', '"Ngày 9. Pha Lê mờ dần. Nó đòi sự sống. Một con hươu ngoài rừng... rồi không còn đủ nữa."'], ['Trang nhật ký rách', '"Maren dẫn xuống người lữ hành đầu tiên. Ta đã khóc suốt đêm. Đêm sau, ta không khóc nữa."']] });
const TESTIMONY = new Dict({ hanna: [['Kael', 'Cô có biết gì về những người lữ khách mất tích không?'], ['Cô Hanna', '(Hạ giọng) Nhà tôi sát đường lên nhà thờ. Có những đêm tôi nghe tiếng bước chân, thấy ánh đèn lồng đi ngang qua khe cửa sổ... lúc nửa đêm.'], ['Cô Hanna', "Sáng ra thì lại có thêm một người 'bỏ đi không từ biệt'. Tôi không dám nhìn ra ngoài nữa."]], elder_f: [['Kael', 'Bà sống ở làng này lâu chưa? Trước đây có ai biến mất như vậy không?'], ['Bà cụ Elma', 'Từ thuở bà còn con gái kia. Hồi đó làng này chẳng có vòm sáng nào cả, cháu ạ. Kết giới chỉ mới có từ mùa xuân năm ngoái, khi cô bé Lyra về đây.'], ['Bà cụ Elma', "Cũng từ mùa xuân ấy, bọn trẻ bắt đầu hát bài đồng dao 'Nữ Tu đi gõ cửa'... chẳng ai biết chúng học từ đâu."]], fenn: [['Kael', 'Anh có thấy gì lạ quanh làng gần đây không?'], ['Nông dân Fenn', 'Lạ thì... có. Mấy sáng tinh mơ ta đi cắt cỏ, thấy trưởng làng Maren đứng ở nghĩa trang, cạnh mấy nấm đất mới đắp. Chẳng có bia, chẳng có tên.'], ['Nông dân Fenn', 'Ông ấy bảo chôn gia súc chết vì bệnh. Nhưng nhà ai trong làng mất gia súc thì ta phải biết chứ.']], rolf: [['Kael', 'Những người lữ khách mất tích, có ai thấy họ ra khỏi cổng không?'], ['Lính canh Rolf', '(Gãi đầu) Đấy mới là chuyện lạ. Cổng Đông đóng từ chập tối, chìa khóa ở chỗ ta. Sổ ra vào của ta không ghi ai rời làng mấy đêm đó cả.'], ['Lính canh Rolf', 'Vậy mà sáng ra người ta biến mất. Trưởng làng bảo họ trèo rào đi. Trèo rào giữa đêm, bỏ lại cả xe hàng ư?']], bram: [['Kael', 'Ông có quen những thương nhân đã mất tích không?'], ['Thương nhân Bram', 'Quen chứ. Edrin bán muối còn nợ ta hai bao. Cái xe hàng của hắn giờ vẫn nằm sau kho nhà ta, hàng còn nguyên.'], ['Thương nhân Bram', "Thằng Toma từ Trấn Dawnlight mới tới hai hôm, cứ khoe sắp ăn một mối lớn. Cầu trời nó không 'bỏ đi' giống Edrin."]] });
const WITNESS_GREETING = new Dict({ hanna: [['Cô Hanna', 'Bầu trời dưới vòm kết giới vàng lúc nào cũng thật ấm áp... chỉ mong đừng có gì xảy ra vào ban đêm.']], elder_f: [['Bà cụ Elma', 'Khách lạ từ ngoài rừng tới sao? Nhớ đóng chặt cửa khi chuông điểm 10 giờ đêm nhé cháu.']], fenn: [['Nông dân Fenn', 'Sáng bốc rơm, trưa chẻ củi, tối uống với lão Garan. Ngày nào ở Peacehaven cũng như ngày nào.'], ['Nông dân Fenn', 'Chỉ có đêm là khác... Nghe tiếng gõ cửa thì đừng mở, cậu nhớ đấy.']], rolf: [['Lính canh Rolf', 'Ta tuần quanh kết giới từ sáng tới chiều, rồi canh Cổng Đông tới tối.'], ['Lính canh Rolf', 'Sau 22 giờ thì... trưởng làng bảo kết giới tự lo được. Ta cũng chẳng muốn ở ngoài.']], bram: [['Thương nhân Bram', 'Kho hàng của ta sắp cạn sạch rồi. Tuyến buôn từ Trấn Dawnlight bị quỷ chặn đứng suốt mấy tháng nay.']] });
const HOOD_PATH = [flip3(-14.6, 2.96, -7.9), flip3(-14.6, 1.38, -3.4), flip3(-14.6, 1.38, 0), flip3(-7, 1.38, 0), flip3(-4.6, 1.38, 0), flip3(-2.15, 1.38, 2.2), flip3(0, 1.38, 2.6), flip3(0, 1.38, 5), flip3(0, 0, 7.4), flip3(0, 0, 12), flip3(-0.4, 0, 24), flip3(0, 0, 31), flip3(3.8, 0, 37), flip3(8.6, 0, 42), flip3(10, 0, 47), flip3(12.5, 0, 50), flip3(17, 0, 51), flip3(21.4, 0, 50.6), flip3(22, 0, 47.4), $add(Builders.GRAVEYARD, new Vector3(-1.5, 0, 2.5))];
const HOOD_PAUSES = Dict.of([[4, 2.2], [10, 2.6], [14, 1.4]]);
const AFTER_LINES = new Dict({ DESTROYED_CRYSTAL: new Dict({ fenn: [['Nông dân Fenn', 'Đàn gà, kho rơm, cả nhà bên cạnh... Ta chẳng còn gì để làm vào buổi sáng nữa.']], rolf: [['Lính canh Rolf', 'Không còn kết giới thì Cổng Đông phải canh cả đêm. Mà chỉ còn mình ta.']], bram: [['Thương nhân Bram', 'Ta đóng kho rồi. Ai còn sống thì tự lấy những gì cần. Chẳng ai trả tiền cho người chết.']] }), SPARED_LYRA_SECRET: new Dict({ hanna: [['Cô Hanna', 'Hôm nay trời đẹp quá. Chúng ta đừng nói chuyện đêm qua nhé, được không?']], elder_f: [['Bà cụ Elma', 'Cháu cũng biết rồi phải không? (Thở dài) Ở Peacehaven, ai rồi cũng phải học cách không nhìn qua khe rèm.']], fenn: [['Nông dân Fenn', 'Sáng nay lại thêm một nấm đất mới ở nghĩa trang. Ta không hỏi nữa đâu.']], rolf: [['Lính canh Rolf', 'Sổ ra vào của ta lại có một dòng bị xé mất. Trưởng làng bảo đừng bận tâm.']], bram: [['Thương nhân Bram', 'Cái xe hàng của Toma giờ thuộc về ta. Đừng nhìn ta như thế, người chết đâu cần xe.']], child: [['Đứa trẻ bên giếng', '"Nữ Tu đi gõ cửa, tìm người đổi bình yên..." Anh ơi, đêm qua Nữ Tu tìm được người rồi phải không?']] }), SACRIFICED_SELF: new Dict({ hanna: [['Cô Hanna', 'Người ta bảo anh đã đổi máu mình cho một kẻ lạ. Tôi... tôi không biết nên nghĩ gì về anh nữa.']], elder_f: [['Bà cụ Elma', 'Cháu ngoan. Nhưng cái giá đó đâu phải một mình cháu trả mãi được.']], fenn: [['Nông dân Fenn', 'Kết giới chỉ còn sáng một nửa. Đêm qua ta nghe tiếng sói tru sát hàng rào. Lần đầu tiên sau một năm.']], rolf: [['Lính canh Rolf', 'Toma ra cổng lúc gà gáy, lần này có tên trong sổ của ta. Một người sống rời làng, nghe lạ thật.']], bram: [['Thương nhân Bram', 'Thằng Toma bỏ lại xe hàng, nhắn ta gửi anh vài món. Cầm lấy mà dùng, ân nhân.']], child: [['Đứa trẻ bên giếng', 'Anh ơi, tay anh có đau không? Em hát bài mới nè: "Có người lạ đi qua, giữ lại một người..."']] }) });

export class MainQuest extends GdObject {
  h = null;
  _candles = new Dict(); // id -> {flame, light}
  _candle_seq = [];
  _wrath = []; // xác chui lên vì thắp sai nến
  _falling = false;
  _hooded = null;
  _hood = new Dict(); // trạng thái bám theo
  _ramp = null;
  _vine = null;

  g(k, def = null) {
    return SaveManager.g('ch01_main/' + k, def);
  }

  sset(k, v) {
    SaveManager.s('ch01_main/' + k, v);
  }

  _list_has(k, v) {
    return this.g(k, []).includes(v);
  }

  _list_add(k, v) {
    let a = this.g(k, []);
    if (!a.includes(v)) {
      a.push(v);
      this.sset(k, a);
    }
  }

  stage() {
    return SaveManager.stage(MQ);
  }

  active() {
    return SaveManager.quest(MQ) === 'ACTIVE';
  }

  outcome() {
    return $str(SaveManager.flag('mq01_outcome'));
  }

  witness_count() {
    return this.g('witness', []).size();
  }

  investigation_done() {
    return $t(this.g('garan_done', false)) && this.witness_count() >= NEED_WITNESSES && $t(this.g('ledger_done', false));
  }

  hold_clock() {
    return this.h._is_night && this.outcome() === 'NONE' && ['crypt', 'crypt_f1', 'crypt_f2'].includes(this.h._cur_zone);
  }

  is_noon() {
    return this.h._minutes >= NOON_FROM && this.h._minutes < NOON_TO;
  }

  _mat(c, rough = 0.9) {
    let m = new StandardMaterial3D();
    m.albedo_color = c.copy();
    m.roughness = rough;
    return m;
  }

  // Đẩy khúc gỗ: xoay lên thành con dốc từ mặt đất (x=-3.4) tới mép Tây gờ đá (x=2.3, y=2.4)
  async _raise_ramp(instant) {
    const p = this.h._zone_roots.cliff, r = this._ramp, { mid, ang } = this._ramp_line();
    if (!instant) {
      let tw = this.h.create_tween();
      tw.set_parallel(true);
      tw.tween_property(r, 'position', new Vector3(mid.x, mid.y - 0.28, mid.z), 1.1).set_trans(Tween.TRANS_SINE);
      tw.tween_property(r, 'rotation:z', ang, 1.1).set_trans(Tween.TRANS_SINE);
      await tw.finished;
    }
    // Va chạm của dốc: hộp nghiêng, mặt trên chạm đúng mặt gờ để đi thẳng lên được
    this._slope = new Node3D();
    p.add_child(this._slope);
    const box = Builders.add_box(this._slope, Vector3.ZERO, new Vector3(6.4, 0.3, 1.6), this._mat(Color.WHITE), true, false);
    box.visible = false;
    this._slope_shape = box.get_children()[0].get_children()[0].shape;
    this._fit_ramp();
  }

  /** Đường dốc từ chân khúc gỗ lên mép gờ đá. Gờ có thể đã được đắp cao thêm hay nới ra bằng F2, nên đo lại trên bản đồ (toạ độ của khu vách đá). */
  _ramp_line() {
    const o = this.h.ZONE_OFFSETS.cliff, P = this.h._player.physics, z = -4.6, boxes = P.boxes;
    P.boxes = [];      // chỉ đo đất đá, không tính chính khúc gỗ
    const at = (x, q) => P.groundAt(o.x + x, o.z + q, 8) ?? 0;
    let top = at(4, z), edge = 1.75;
    if (top < 1 || top > 4.4) top = 2.32;      // gờ đã bị san mất, hay bị đắp thành núi: dựng như cũ
    else { edge = 3.8; while (edge > -1 && [-0.6, 0, 0.6].every((q) => at(edge - 0.1, z + q) > top - 0.05)) edge -= 0.1; }
    P.boxes = boxes;
    const lx = -3.79, ly = -0.09, hx = edge + 0.2, hy = top + 0.03;
    return { mid: new Vector3((lx + hx) / 2, (ly + hy) / 2, z), ang: Math.atan2(hy - ly, hx - lx), len: Math.hypot(hx - lx, hy - ly), top };
  }
  _fit_ramp() {
    const { mid, ang, len, top } = this._ramp_line(), r = this._ramp, s = this._slope;
    s.position = new Vector3(mid.x + Math.sin(ang) * 0.15, mid.y - Math.cos(ang) * 0.15, mid.z);
    s.rotation.z = r.rotation.z = ang;
    this._slope_shape.size = new Vector3(len, 0.3, 1.6);
    r.position = new Vector3(mid.x, mid.y - 0.28, mid.z);
    r.scale = new Vector3(len / 6.4, 1, 1);
    const herb = this.h._zone_refs.cliff.herb;
    herb.position = new Vector3(herb.position.x, top + 0.13, herb.position.z);
  }

  refresh() {
    if (this.h == null) {
      return;
    }
    // Vách đá
    if ($t(this.g('log_pushed', false)) && this._ramp.rotation.z < 0.1) {
      this._raise_ramp(true);
    }
    this._vine.visible = !$t(this.g('vine_snapped', false));
    this.h._zone_refs.cliff.herb.visible = !$t(this.g('herb_cliff', false));
    this.h._zone_refs.den.herb.visible = !$t(this.g('herb_den', false));
    // Mảnh pha lê trong rừng
    let wm = this.h._zone_refs.woods_main;
    wm.shard.visible = !SaveManager.has_item('item_void_shard') && !$t(this.g('garan_done', false));
    wm.shard_light.visible = wm.shard.visible;
    // Bóng người trùm áo chỉ hiện khi đang bám theo
    if (this._hooded != null) {
      this._hooded.visible = !this._hood.is_empty() && this._hood.get('state', '') !== 'gone';
    }
    // Chìa khóa dưới bia mộ
    this.h._zone_refs.village_main.key.visible = $t(this.g('key_dropped', false)) && !SaveManager.has_item('key_crypt_iron');
    // Tầng Một: nến + cửa đá
    let solved = $t(this.g('f1_solved', false));
    for (const cid of this._candles.keys()) {
      let lit = solved || $in(cid, this._candle_seq);
      this._candles[cid].flame.visible = lit;
      this._candles[cid].light.visible = lit;
    }
    let door = this.h._zone_refs.crypt_f1.door;
    door.visible = !solved;
    for (const c of $iter(door.get_children())) {
      if (c instanceof CollisionObject3D) {
        c.process_mode = solved ? Node.PROCESS_MODE_DISABLED : Node.PROCESS_MODE_INHERIT;
        for (const s of $iter(c.get_children())) {
          if (s instanceof CollisionShape3D) {
            s.disabled = solved;
          }
        }
      }
    }
    this.h._zone_refs.crypt_f1.page.visible = !this._list_has('pages', '1');
    // Tầng Hai
    let f2 = this.h._zone_refs.crypt_f2;
    let cleared = $t(this.g('f2_cleared', false));
    let grate = f2.grate;
    grate.visible = !cleared;
    for (const c of $iter(grate.get_children())) {
      for (const s of $iter(c.get_children())) {
        if (s instanceof CollisionShape3D) {
          s.disabled = cleared;
        }
      }
    }
    f2.page2.visible = !this._list_has('pages', '2');
    f2.page3.visible = !this._list_has('pages', '3');
    if (!this.h._is_night && this._hood.get('state', '') !== '') {
      this._hood_reset_silent();
    }
  }

  handles(id) {
    return id.startsWith('mq_');
  }

  interactable_ok(id) {
    // Bông giữa trưa trong rừng: ngoài 11:00–13:00 không mọc ra (ẩn hẳn, không hiện nút hái)
    if (id.startsWith('sun_herb_')) {
      return this.is_noon();
    }
    if (!id.startsWith('mq_')) {
      return true;
    }
    if (id === 'mq_corpse') {
      return !$t(this.g('corpse_seen', false)) || (!SaveManager.has_item('item_void_shard') && !$t(this.g('garan_done', false)));
    } else if (id === 'mq_vine') {
      return !$t(this.g('vine_snapped', false)) && !$t(this.g('herb_cliff', false));
    } else if (id === 'mq_log') {
      return $t(this.g('vine_snapped', false)) && !$t(this.g('log_pushed', false));
    } else if (id === 'mq_herb_cliff') {
      return !$t(this.g('herb_cliff', false)) && this.h._player.position.y > 1.6;
    } else if (id === 'mq_herb_den') {
      return !$t(this.g('herb_den', false));
    } else if (id === 'mq_ledger') {
      return this.ledger_open();
    } else if (id === 'mq_ledger_altar') {
      return this.ledger_open() && !this._lyra_in_church(); // Lyra quỳ ngay trước bệ thờ thì chỉ xem được cuốn trên bàn nhỏ
    } else if (id === 'mq_crypt_key') {
      return $t(this.g('key_dropped', false)) && !SaveManager.has_item('key_crypt_iron');
    } else if (id === 'mq_page_1') {
      return !this._list_has('pages', '1');
    } else if (id === 'mq_page_2') {
      return !this._list_has('pages', '2');
    } else if (id === 'mq_page_3') {
      return !this._list_has('pages', '3');
    } else if (id === 'mq_f1_down') {
      return $t(this.g('f1_solved', false));
    } else if (id === 'mq_candle_e' || id === 'mq_candle_s' || id === 'mq_candle_w' || id === 'mq_candle_n') {
      return !$t(this.g('f1_solved', false)) && !this._candle_seq.includes(id.substr(10)) && this._candle_seq.length < CANDLE_ORDER.length && !this._wrath.length;
    } else if (id === 'mq_f2_door') {
      return $t(this.g('f2_cleared', false));
    }
    return true;
  }

  async interact(id) {
    if (id === 'mq_to_cliff') {
      this.h._p_dir_idx = 4;
      await this.h._enter_zone('cliff', new Vector3(0, 0.05, 8.4), true);
      if (!$t(this.g('cliff_seen', false))) {
        this.sset('cliff_seen', true);
        await this.h._say([['Kael', 'Một bông Thảo Mộc Ánh Sáng mọc trên gờ đá cao kia... Phải tìm đường leo lên.']]);
      }
    } else if (id === 'mq_cliff_exit') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('woods', $c(Woods.ANCHORS.cliff_spawn), true);
    } else if (id === 'mq_to_den') {
      this.h._p_dir_idx = 2;
      await this.h._enter_zone('den', new Vector3(9.4, 0.05, -6.4), true);
      if (!$t(this.g('den_seen', false)) && !$t(this.g('wolf_dead', false))) {
        this.sset('den_seen', true);
        await this.h._say([['Kael', 'Xương thú vương vãi khắp nơi... Bông hoa thứ hai mọc ngay trước miệng hang.'], ['Kael', 'Và nó có kẻ canh giữ. Một con sói bờm vàng rực như nắng... Sói Bờm Mặt Trời.']]);
      }
    } else if (id === 'mq_den_exit') {
      this.h._p_dir_idx = 6;
      this.h._enter_zone('woods', $c(Woods.ANCHORS.den_spawn), true);
    } else if (id === 'mq_corpse') {
      await this._examine_corpse();
    } else if (id === 'mq_vine') {
      await this._vine_snap();
    } else if (id === 'mq_log') {
      this.sset('log_pushed', true);
      this.h._cinematic_lock = true;
      this.h._play_sfx('clang', -8, 0.55);
      await this._raise_ramp(false);
      this.h._shake(0.15, 0.3);
      this.h._cinematic_lock = false;
      await this.h._say([['Kael', 'Khúc gỗ tựa vững vào mép gờ đá. Đủ chắc để đi lên.']]);
    } else if (id === 'mq_herb_cliff') {
      this.sset('herb_cliff', true);
      this.collect_herb($add(this.h.ZONE_OFFSETS.cliff, new Vector3(6.2, 2.45, -4.9)));
    } else if (id === 'mq_herb_den') {
      if (!$t(this.g('wolf_dead', false))) {
        await this.h._say([['Kael', 'Con sói gầm gừ chắn ngay trước bông hoa. Không hạ được nó thì đừng mong hái.']]);
        return;
      }
      this.sset('herb_den', true);
      this.collect_herb($add(this.h.ZONE_OFFSETS.den, new Vector3(-0.6, 0, -4.9)));
    } else if (id === 'mq_ledger' || id === 'mq_ledger_altar') {
      await this._read_ledger();
    } else if (id === 'mq_crypt_key') {
      SaveManager.give_item('key_crypt_iron');
      this._hood_reset_silent();
      this.refresh();     // nhặt là chìa khóa biến khỏi mặt đất ngay
      await this.h._say([['Kael', 'Một chiếc chìa khóa sắt cũ, quai khắc hình mặt trời... loại dùng cho cửa hầm.'], ['Kael', 'Còn vương mùi trầm hương. Đúng mùi nhang trong nhà thờ... và trên áo choàng của Trưởng làng Maren.']]);
      this.h._sync_hud();
    } else if (id === 'mq_f1_up') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('church', new Vector3(0, 0.05, -4.6), true);
    } else if (id === 'mq_f1_plaque') {
      await this._read_plaque();
    } else if (id === 'mq_candle_e' || id === 'mq_candle_s' || id === 'mq_candle_w' || id === 'mq_candle_n') {
      await this._light_candle(id.substr(10));
    } else if (id === 'mq_page_1') {
      await this._read_page('1');
    } else if (id === 'mq_page_2') {
      await this._read_page('2');
    } else if (id === 'mq_page_3') {
      await this._read_page('3');
    } else if (id === 'mq_f1_down') {
      this.h._p_dir_idx = 4;
      await this.h._enter_zone('crypt_f2', new Vector3(0, 0.05, 4.6), true);
      if (!$t(this.g('f2_seen', false))) {
        this.sset('f2_seen', true);
        await this.h._say([['Kael', 'Tầng dưới lạnh buốt. Thứ gì đó đang lê bước giữa những hốc xương...']]);
      }
    } else if (id === 'mq_f2_up') {
      this.h._p_dir_idx = 0;
      this.h._enter_zone('crypt_f1', new Vector3(0, 0.05, -4.2), true);
    } else if (id === 'mq_f2_door') {
      this.h._p_dir_idx = 4;
      await this.h._enter_zone('crypt', new Vector3(0, 0.05, 5.4), true);
      if (!this.h._crypt_cutscene_seen) {
        this.h._run_crypt_discovery_cutscene();
      }
    }
  }

  // Rèm nhà thờ: ban đêm cần chìa khóa sắt mới mở được cửa hầm. Trả về true nếu đã xử lý.
  async curtain() {
    if (!(this.h._is_night && this.stage() >= 1 && this.outcome() === 'NONE')) {
      return false;
    }
    if (!SaveManager.has_item('key_crypt_iron')) {
      await this.h._say([['Kael', 'Sau tấm rèm là một cánh cửa sắt khóa chặt. Vệt máu đen rỉ ra từ khe cửa... Mình cần chìa khóa.']]);
      return true;
    }
    await this.h._say([['Kael', 'Vệt máu đen đặc dẫn thẳng xuống một cầu thang đá bí mật sau tấm rèm...']]);
    this.h._p_dir_idx = 4;
    await this.h._enter_zone('crypt_f1', new Vector3(0, 0.05, 4.6), true);
    if (!$t(this.g('f1_seen', false))) {
      this.sset('f1_seen', true);
      await this.h._say([['Kael', 'Chìa khóa vừa khít ổ. Dưới này là cả một hầm mộ cũ... cánh cửa đá phía Bắc đóng im lìm.']]);
    }
    return true;
  }

  collect_herb(world_pos) {
    this.h._herbs_collected += 1;
    SaveManager.s('herbs', this.h._herbs_collected);
    if (this.h._herbs_collected >= 3) {
      SaveManager.give_item('item_sun_herb', true);
    }
    this.h._play_sfx('horn', -8, 1.45);
    this.h._spawn_hit_burst_3d($add(world_pos, new Vector3(0, 0.6, 0)), new Color(1.4, 1.25, 0.65, 1), 1.8, new Color(1, 0.90, 0.42), 8);
    this.refresh();
    this.h._sync_hud();
    this.h._toast(this.h._herb_toast());
  }

  // Bông hoa trong rừng chỉ nở lúc giữa trưa (11:00–13:00). Trả về true nếu hái được.
  noon_herb_ok() {
    if (this.is_noon()) {
      return true;
    }
    this.h._toast('Nụ hoa vàng còn khép chặt. Thảo Mộc Ánh Sáng chỉ nở lúc giữa trưa (11:00–13:00).');
    if (!$t(this.g('noon_hint', false))) {
      this.sset('noon_hint', true);
      this.h._say([['Kael', 'Cánh hoa khép kín như đang ngủ. Nó chỉ mở ra khi mặt trời đứng bóng... Mình phải quay lại đúng giờ.']]);
    }
    return false;
  }

  async _examine_corpse() {
    let first = !$t(this.g('corpse_seen', false));
    this.sset('corpse_seen', true);
    if (first) {
      await this.h._say([['Kael', 'Một con hươu... không có vết cắn hay vết chém nào. Thân nó teo tóp như bị hút cạn từ bên trong.'], ['Kael', 'Đất quanh xác cháy đen. Và cái gì kia... một mảnh pha lê tím, nhỏ bằng đốt ngón tay.']]);
    }
    SaveManager.give_item('item_void_shard');
    SaveManager.add_codex('RELIC_VOID_SHARD');
    this.h._play_sfx('glitch', -6, 0.9);
    if (this.h._hud != null && this.h._hud.has_method('blink_rot')) {
      this.h._hud.blink_rot(1.5);
    }
    this.refresh();
    await this.h._say([['Kael', 'Cánh tay trái nhói lên khi chạm vào nó... như thể hai thứ này nhận ra nhau. Phải hỏi ai đó trong làng xem đây là thứ gì.']]);
    this.h._sync_hud();
  }

  async _vine_snap() {
    this.h._cinematic_lock = true;
    await this.h._say([['Kael', 'Dây leo trông khá chắc...']]);
    this.h._play_sfx('clang', -6, 0.6);
    this.sset('vine_snapped', true);
    this._vine.visible = false;
    this.h._flash(new Color(0.8, 0.2, 0.2, 0.35), 0.3);
    this.h._shake(0.3, 0.35);
    this.h._p_hp = Math.max(10, this.h._p_hp - 8);
    this.h._sync_hud();
    await this.h._say([['Kael', 'Dây mục đứt phựt khi mới leo được nửa chừng. Lưng đập xuống đá, đau điếng.'], ['Kael', 'Phải tìm cách khác... Khúc gỗ đổ bên kia, nếu đẩy nó tựa vào vách thì có thể đi lên được.']]);
    this.h._cinematic_lock = false;
  }

  ledger_open() {
    return this.active() && this.stage() >= 1 && !$t(this.g('ledger_done', false));
  }

  _lyra_in_church() {
    let ly = this.h._npc_dict('lyra_church');
    return !ly.is_empty() && ly.node.visible;
  }

  // Dấu nhiệm vụ trên cuốn sổ ở bàn nhỏ, để người chơi khỏi phải đi mò khắp nhà thờ
  _tick_ledger() {
    if (this.h._cur_zone !== 'church') {
      return;
    }
    if (this._ledger_mark == null) {
      const m = this._ledger_mark = new Sprite3D();
      Object.assign(m, { texture: this.h._main_offer_tex, flip_h: mirror.k < 0, pixel_size: 0.024, billboard: 1, shaded: false });
      this.h.add_child(m);
    }
    this._ledger_mark.visible = this.ledger_open();
    this._ledger_mark.position = $add(this.h.ZONE_OFFSETS.church, new Vector3(-4.7, 1.75 + Math.sin(this.h._time_acc * 5) * 0.05, -2.95));
  }

  async _read_ledger() {
    // Lén đọc khi Lyra không để ý: lúc cô cầu nguyện (quay lưng về phía bàn thờ) hoặc khi cô không ở trong nhà thờ
    let ly = this.h._npc_dict('lyra_church');
    let here = this._lyra_in_church();
    if (here && ly.get('act', '') !== 'pray') {
      this.h._toast('Lyra đang ở ngay gần đây. Chờ lúc cô ấy quỳ cầu nguyện trước bàn thờ rồi hãy lén xem (khoảng 17:30–19:00).');
      return;
    }
    this.sset('ledger_done', true);
    SaveManager.add_codex('RELIC_MAREN_LEDGER');
    await this.h._say([['Kael', (here ? '(Lyra đang quỳ cầu nguyện, không để ý)' : '(Nhà thờ vắng tanh, không ai để ý)') + ' Sổ ghi chép của Trưởng làng Maren... toàn tên người.'], ['Sổ của Maren', '"Aldric, buôn vải — tháng Tro, đêm 3."  "Mira và con trai, hành hương — đêm 9."  "Gã đánh xe Hollis — đêm 16."'], ['Sổ của Maren', '"Lữ khách không tên, có hình xăm chim ưng — đêm 22."  "Edrin, người bán muối — đêm 27."'], ['Kael', 'Đúng năm cái tên trên bảng thông báo. Tên nào cũng bị gạch bằng một nét mực đỏ, cạnh đó vẽ một hình tròn nhỏ.'], ['Sổ của Maren', '"Toma, thương nhân từ Trấn Dawnlight — đêm ..."'], ['Kael', 'Dòng cuối chưa bị gạch. Chỗ ghi ngày vẫn để trống... như đang chờ điền vào.']]);
    this._after_clue();
  }

  async _after_clue() {
    this.h._sync_hud();
    if (this.investigation_done() && !$t(this.g('inv_wrap', false))) {
      this.sset('inv_wrap', true);
      await this.h._say([['Kael', 'Xác thú bị hút cạn, kim loại Hư Không, năm người biến mất trong đêm, một cuốn sổ gạch tên... và Toma là cái tên tiếp theo.'], ['Kael', 'Lyra dặn đừng ra ngoài sau 22:00. Vậy thì đêm nay, mình sẽ canh xem ai bước ra khỏi Nhà Thờ.']]);
      this.h._toast('Chờ tới đêm (22:00) rồi canh Nhà Thờ từ quảng trường làng.');
      this.h._sync_hud();
    }
  }

  async _read_plaque() {
    await this.h._say([['Dòng chữ khắc trên bệ đá', '"Kẻ nào muốn đi xuống, hãy thắp lại hành trình của Mặt Trời:"'], ['Dòng chữ khắc trên bệ đá', '"Nơi nó thức dậy, nơi nó đứng cao nhất, nơi nó ngã xuống... và nơi nó ngủ say."'], ['Dòng chữ khắc trên bệ đá', '"Kẻ nào thắp sai sẽ đánh thức những người đang nằm lại nơi đây."']]);
  }

  async _light_candle(cid) {
    this._candle_seq.push(cid);
    this.h._play_sfx('horn', -12, 1.8);
    this.refresh();
    if (this._candle_seq.size() < CANDLE_ORDER.size()) return;      // thắp đủ bốn ngọn mới biết đúng sai, để không dò được từng ngọn
    if (CANDLE_ORDER.some((c, i) => c !== this._candle_seq[i])) {
      await this._candle_wrath();
      return;
    }
    if (this._candle_seq.size() === CANDLE_ORDER.size()) {
      this.sset('f1_solved', true);
      this._candle_seq.clear();
      this.h._cinematic_lock = true;
      this.h._play_sfx('clang', -2, 0.45);
      this.h._shake(0.35, 1);
      await this.h.get_tree().create_timer(0.9).timeout;
      this.refresh();
      this.h._cinematic_lock = false;
      await this.h._say([['Kael', 'Bốn ngọn nến cháy sáng cùng lúc. Cánh cửa đá phía Bắc rùng mình trượt sang bên...']]);
      this.h._sync_hud();
    }
  }

  async _candle_wrath() {
    const n = this.g('f1_wrong', 0), { hurt, foes } = WRATH[Math.min(n, WRATH.length - 1)], h = this.h;
    this.sset('f1_wrong', n + 1);
    h._cinematic_lock = true;
    await h.get_tree().create_timer(0.7).timeout;
    this._candle_seq.clear();
    h._play_sfx('hiss', -2, 0.7);
    h._flash(new Color(0.3, 0.05, 0.38, 0.6), 0.6);
    h._shake(0.4, 0.6);
    h._p_hp = Math.max(1, h._p_hp - h._p_max_hp * hurt);
    h._p_hurt_t = 0.22;
    for (const [{ tint, ...cfg }, x, z] of foes) {
      const e = h._side._spawn_enemy('crypt_f1', 'xác thắp sai', new Dict({ ...cfg, tint: new Color(...tint), gold_drop: 0, aggro: 16, leash: 16, bar_color: new Color(0.7, 0.35, 0.95), bounds: new Rect2(-5.6, -4.2, 11.2, 8.6) }), new Vector3(x, 0, z));
      e.died.connect(() => this._wrath_died());
      this._wrath.push(e);
    }
    this.refresh();
    h._sync_hud();
    h._toast('Bốn ngọn nến phụt tắt. Nắp quan tài đá bật tung...');
    h._cinematic_lock = false;
  }

  _wrath_died() {
    if (this._wrath.some((e) => !e.dead)) return;
    this._clear_wrath();
    this.h._toast('Hầm mộ lặng trở lại. Bốn giá nến vẫn nguội lạnh.');
  }

  _clear_wrath() {
    const list = this.h._side._enemies;
    for (let i = list.length - 1; i >= 0; i--) if (this._wrath.includes(list[i].node)) list.splice(i, 1);
    for (const e of this._wrath) e.queue_free();
    this._wrath = [];
  }

  /** Cạn máu trong lúc bị phạt: ngất đi, tỉnh lại trên nhà thờ, mất một phần vàng, phải thắp lại từ đầu. */
  async _wrath_down() {
    const h = this.h;
    this._falling = true;
    h._cinematic_lock = true;
    h._play_sfx('hiss', -2, 0.5);
    h._flash(new Color(0.25, 0, 0.08, 0.92), 1.2);
    await h.get_tree().create_timer(0.8).timeout;
    this._clear_wrath();
    const lost = Math.floor(SaveManager.g('kael_status/gold', 0) * DOWN_GOLD);
    if (lost > 0) SaveManager.add_gold(-lost);
    h._p_hp = Math.round(h._p_max_hp * 0.3);
    h._p_dir_idx = 0;
    await h._enter_zone('church', new Vector3(0, 0.05, -4.6), true);
    h._sync_hud();
    await h._say([['Kael', '(Tỉnh lại trên nền đá nhà thờ, vạt áo rách toạc) Chúng lôi mình lên tận đây... Lần sau phải nghĩ cho kỹ rồi hãy châm lửa.']]);
    this._falling = false;
  }

  async _read_page(n) {
    this._list_add('pages', n);
    this.refresh();
    await this.h._say(PAGES[n]);
    if (this.g('pages', []).size() >= 3) {
      SaveManager.add_codex('RELIC_LYRA_PAGES');
    }
    this.h._sync_hud();
  }

  async talk(id) {
    if (!this.active() && this.outcome() === 'NONE') {
      return false;
    }
    // Sáng hôm sau: làng phản ứng theo nhánh đã chọn
    if (this.outcome() !== 'NONE' && $t(this.g('aftermath_done', false))) {
      return await this._after_talk(id);
    }
    if (!this.active()) {
      return false;
    }
    if ((id === 'garan' || id === 'garan_home') && SaveManager.has_item('item_void_shard') && !$t(this.g('garan_done', false)) && this.stage() >= 1) {
      await this._garan_shard(id);
      return true;
    }
    if (WITNESSES.includes(id) && this.stage() >= 1 && !$t(this.g('inv_wrap', false)) && !this._list_has('witness', id)) {
      await this._witness(id);
      return true;
    }
    if (id === 'mq_hooded') {
      this.h._toast('Không được để hắn phát hiện!');
      return true;
    }
    return false;
  }

  async _garan_shard(id) {
    if (id === 'garan') {
      await this.h._say([['Thợ rèn Garan', '(Liếc cánh tay quấn băng rồi lắc đầu) Lại một kẻ lang thang dính độc từ Vết Nứt Balance...']]);
    }
    await this.h._say([['Kael', 'Ta nhặt được thứ này cạnh xác một con hươu ngoài rừng. Con vật bị hút cạn, không một vết thương.'], ['Thợ rèn Garan', '(Cầm mảnh pha lê lên, mặt tái đi) ...Bỏ nó xuống. Bỏ xuống ngay.'], ['Thợ rèn Garan', 'Đây không phải đá. Là kim loại Hư Không, thứ rỉ ra từ Vết Nứt Balance. Hồi còn đi lính ta từng thấy nó trong lõi pha lê ở các tháp canh.'], ['Thợ rèn Garan', 'Nó không tự mọc trong rừng đâu. Nó vỡ ra từ một khối lớn hơn nhiều... một khối được nuôi bằng sự sống.']]);
    let k = await this._choose(['Trong làng có thứ gì như vậy không?', 'Vòm kết giới vàng trên đầu làng... có liên quan không?']);
    await this.h._say([['Kael', k === 0 ? 'Trong làng có thứ gì như vậy không?' : 'Vòm kết giới vàng trên đầu làng... có liên quan không?'], ['Thợ rèn Garan', '(Nhìn quanh rồi hạ giọng) Ta chỉ biết đêm khuya, cửa sổ nhà thờ đôi khi hắt ra thứ ánh tím y như thế này. Ta chưa từng dám hỏi.'], ['Thợ rèn Garan', 'Người lạ, nghe ta: hỏi han ít thôi. Những kẻ hỏi nhiều ở Peacehaven... thường không ở lại lâu.']]);
    this.sset('garan_done', true);
    SaveManager.take_item('item_void_shard');
    SaveManager.give_item('item_void_shard_wrapped', true);
    await this._after_clue();
  }

  async _witness(id) {
    await this.h._say(WITNESS_GREETING[id]);
    await this.h._say(TESTIMONY[id]);
    this._list_add('witness', id);
    this.h._toast($fmt('Lời kể của dân làng (%d/%d)', this.witness_count(), NEED_WITNESSES));
    await this._after_clue();
  }

  // Bảng lựa chọn: mỗi lựa chọn là một câu Kael nói. Trả về chỉ số được chọn.
  async _choose(opts) {
    return await this.h._side._choose(opts);
  }

  npc_marker(id) {
    if (!this.active()) {
      return false;
    }
    let nid = id.split('@')[0];
    if ((nid === 'garan' || nid === 'garan_home') && SaveManager.has_item('item_void_shard') && this.stage() >= 1 && !$t(this.g('garan_done', false))) {
      return true;
    }
    if (WITNESSES.includes(nid) && this.stage() >= 1 && !$t(this.g('inv_wrap', false)) && !this._list_has('witness', nid)) {
      return true;
    }
    return false;
  }

  objective() {
    let st = this.stage();
    let out = this.outcome();
    if (this.active() && st === 0) {
      if (!$t(this.g('lyra_asked', false)) && this.h._herbs_collected < 3) {
        return '';
      }
      let parts = [];
      if (!$t(this.g('herb_cliff', false))) {
        parts.push('Vách Đá phía Bắc');
      }
      if (!$t(this.g('herb_den', false))) {
        parts.push('Hang Sói');
      }
      if (!$t(this.g('herb_noon', false))) {
        parts.push('hoa nở giữa trưa trong rừng');
      }
      if (this.h._herbs_collected >= 3) {
        return 'Mang 3 Thảo Mộc Ánh Sáng về Nhà Thờ giao cho Lyra';
      }
      return $fmt('Hái Thảo Mộc Ánh Sáng (%d/3): %s', this.h._herbs_collected, parts.join(', '));
    }
    if (this.active() && st === 1) {
      if (!this.investigation_done()) {
        let todo = [];
        if (!$t(this.g('garan_done', false))) {
          if (SaveManager.has_item('item_void_shard')) {
            todo.push('hỏi Garan về mảnh pha lê');
          } else {
            todo.push('xem xác hươu lạ trong Rừng Dawnlight');
          }
        }
        if (this.witness_count() < NEED_WITNESSES) {
          todo.push($fmt('hỏi dân làng về người mất tích (%d/%d)', this.witness_count(), NEED_WITNESSES));
        }
        if (!$t(this.g('ledger_done', false))) {
          todo.push('lén xem sổ của Maren trong nhà thờ (trên bàn nhỏ góc phải)');
        }
        return 'Điều tra: ' + todo.join(', ');
      }
      if (!SaveManager.has_item('key_crypt_iron')) {
        if (!this.h._is_night) {
          return 'Chờ tới đêm (22:00) rồi canh Nhà Thờ từ quảng trường';
        }
        if (this._hood.get('state', '') !== '') {
          return 'Bám theo bóng người trùm áo, đừng để bị phát hiện';
        }
        if ($t(this.g('key_dropped', false))) {
          return 'Tìm thứ bóng người đánh rơi trong nghĩa trang';
        }
        return 'Ra quảng trường làng canh Nhà Thờ';
      }
      if (!this.h._is_night) {
        return 'Chờ tới đêm (22:00) rồi mở cửa hầm sau tấm rèm Nhà Thờ';
      }
      if (this.h._cur_zone === 'crypt_f1') {
        return 'Hầm Mộ Tầng Một: tìm cách mở cánh cửa đá';
      }
      if (this.h._cur_zone === 'crypt_f2') {
        return !$t(this.g('f2_cleared', false)) ? 'Hầm Mộ Tầng Hai: hạ lũ quái canh mộ, tìm lối vào phòng trong' : 'Đi qua cửa đá vào phòng trong';
      }
      return 'Vào Nhà Thờ, vén tấm rèm sau bệ thờ và mở cửa hầm';
    }
    if (out !== 'NONE' && !$t(this.g('aftermath_done', false)) && !this.h._ch2_bridge_seen) {
      return 'Rời khỏi Hầm Mộ';
    }
    return '';
  }

  /** Tải bản lưu: bỏ sói đầu đàn và quái canh mộ đã hạ. */
  restore_state(kill) {
    if ($t(this.g('wolf_dead', false))) {
      kill(this._wolf);
    }
    if ($t(this.g('f2_cleared', false))) {
      this._crypt_foes.forEach(kill);
    }
  }

  _on_wolf_died() {
    this.sset('wolf_dead', true);
    this.h._toast('Sói Bờm Mặt Trời gục xuống. Bông Thảo Mộc Ánh Sáng trước miệng hang đã có thể hái.');
    this.h._sync_hud();
  }

  _on_crypt_foe_died() {
    if (this._crypt_foes.some((e) => !e.dead)) {
      return;
    }
    this.sset('f2_cleared', true);
    this.h._play_sfx('hiss', -4, 0.7);
    this.h._shake(0.2, 0.5);
    this.h._toast('Tấm lưới xương chắn cửa đá rã thành bụi. Lối vào phòng trong đã mở.');
    this.refresh();
    this.h._sync_hud();
  }

  _hood_can_start() {
    return this.active() && this.stage() === 1 && this.investigation_done() && !SaveManager.has_item('key_crypt_iron') && !$t(this.g('key_dropped', false)) && this.h._is_night && this.h._cur_zone === 'village';
  }

  _hood_start() {
    this._hood = new Dict({ state: 'wait', i: 0, pause: 0, close_t: 0, far_t: 0 });
    this._hooded.position = $c(HOOD_PATH[0]);
    this._hooded.visible = true;
    this._hooded.get_child(0).modulate = new Color(0.46, 0.42, 0.54, 1);
    this._set_hood_dir(0, false);
    this.h._toast('Một bóng người trùm áo vừa lẻn ra từ phía Nhà Thờ... Bám theo, nhưng đừng lại quá gần.');
  }

  _set_hood_dir(d, moving) {
    this.h._set_npc_motion('mq_hooded', d, moving);
  }

  _hood_reset_silent() {
    this._hood = new Dict();
    if (this._hooded != null) {
      this._hooded.visible = false;
    }
  }

  async _hood_fail(msg) {
    this._hood = new Dict({ state: 'fail' });
    this.h._cinematic_lock = true;
    await this.h._say([['Kael', msg]]);
    let tw = this.h.create_tween();
    tw.tween_property(this.h._fade_rect, 'color:a', 1, 0.3);
    await tw.finished;
    this._hooded.visible = false;
    this.h._player.position = $add(this.h.ZONE_OFFSETS.village, flip3(-14.6, 1.43, -1.3));
    this.h._player.velocity = Vector3.ZERO.copy();
    this._hood = new Dict();
    let tw2 = this.h.create_tween();
    tw2.tween_property(this.h._fade_rect, 'color:a', 0, 0.4);
    await tw2.finished;
    this.h._cinematic_lock = false;
    this.h._toast('Bóng người lại xuất hiện ở lối ra Nhà Thờ. Thử lại lần nữa.');
  }

  async _hood_vanish() {
    this._hood = new Dict({ state: 'gone' });
    this.h._cinematic_lock = true;
    await this.h.get_tree().create_timer(0.3).timeout;
    this.h._play_sfx('hiss', -8, 1.2);
    let spr = this._hooded.get_child(0);
    spr.transparent = true;
    spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED;
    let tw = this.h.create_tween();
    tw.tween_property(spr, 'modulate:a', 0, 1);
    await tw.finished;
    this._hooded.visible = false;
    spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD;
    spr.transparent = false;
    this.sset('key_dropped', true);
    this._hood = new Dict();
    this.refresh();
    this.h._cinematic_lock = false;
    await this.h._say([['Kael', 'Mất dấu rồi... Hắn vừa cúi xuống bên ngôi mộ kia, sương đêm dày lên một thoáng là biến mất.'], ['Kael', 'Dưới chân bia có thứ gì đó lấp lánh. Hắn đánh rơi chăng?']]);
    this.h._sync_hud();
  }

  _tick_hood(delta) {
    if (this._hood.is_empty()) {
      if (this._hood_can_start()) {
        this._hood_start();
        this.h._sync_hud();
      }
      return;
    }
    let state = $str(this._hood.state);
    if (state === 'fail' || state === 'gone') {
      return;
    }
    if (this.h._cur_zone !== 'village' || !this.h._is_night) {
      this._hood_reset_silent();
      return;
    }
    let lp = $sub(this.h._player.position, this.h.ZONE_OFFSETS.village);
    let d = new Vector2(lp.x - this._hooded.position.x, lp.z - this._hooded.position.z).length();
    // quá gần -> bị phát hiện
    if (d < 2.6) {
      this._hood.close_t = $float(this._hood.close_t) + delta;
      if ($float(this._hood.close_t) > 0.45) {
        this._set_hood_dir(this.h._vec_to_dir8(new Vector2(lp.x - this._hooded.position.x, lp.z - this._hooded.position.z)), false);
        this._hood_fail('Hắn quay phắt lại! ...Bị phát hiện rồi. Bóng người lủi vào bóng tối giữa các mái nhà.');
        return;
      }
    } else {
      this._hood.close_t = 0;
    }
    if (state === 'wait') {
      if (d < 11) {
        this._hood.state = 'walk';
      }
      return;
    }
    // quá xa -> mất dấu
    if (d > 15) {
      this._hood.far_t = $float(this._hood.far_t) + delta;
      if ($float(this._hood.far_t) > 1.6) {
        this._hood_fail('Mất dấu hắn rồi... Phải bám sát hơn.');
        return;
      }
    } else {
      this._hood.far_t = 0;
    }
    if ($float(this._hood.pause) > 0) {
      this._hood.pause = $float(this._hood.pause) - delta;
      // dừng lại, ngoái nhìn phía sau
      this._set_hood_dir($int($mul(this._hood.pause, 1.2)) % 2 === 0 ? 0 : 2, false);
      return;
    }
    let i = $int(this._hood.i);
    if (i >= HOOD_PATH.size() - 1) {
      this._set_hood_dir(4, false);
      this._hood.state = 'kneel';
      this._hood_vanish();
      return;
    }
    let tgt = $c(HOOD_PATH[i + 1]);
    let to = $sub(tgt, this._hooded.position);
    to.y = 0;
    let step = 2.5 * delta;
    if (to.length() <= step) {
      this._hooded.position = tgt.copy();
      this._hood.i = i + 1;
      if (HOOD_PAUSES.has(i + 1)) {
        this._hood.pause = $float(HOOD_PAUSES[i + 1]);
      }
    } else {
      this._hooded.position = $add(this._hooded.position, $mul(to.normalized(), step));
      this._set_hood_dir(this.h._vec_to_dir8(new Vector2(to.x, to.z)), true);
    }
  }

  tick(delta) {
    if (this._wrath.length && !this._falling && this.h._p_hp <= 1 && this.h._cur_zone === 'crypt_f1') this._wrath_down();
    this._tick_hood(delta);
    this._tick_ledger();
    if (this._slope && (this._fit_t = (this._fit_t ?? 0) - delta) < 0) { this._fit_t = 1; if (this.h._cur_zone === 'cliff') this._fit_ramp(); }
    // Bông hoa giữa trưa: khép nụ ngoài giờ, nở bung lúc giữa trưa
    if (this.h._cur_zone === 'woods') {
      let herbs = this.h._zone_refs.woods.herbs;
      if (herbs.size() > 0 && !$t(herbs[0].collected)) {
        let hn = herbs[0].node;
        let open = this.is_noon();
        hn.visible = open; // ngoài giờ trưa ẩn hẳn (người dùng không muốn thấy nụ xanh phát sáng)
        let s = open ? 1 : 0.55;
        hn.scale = hn.scale.lerp(new Vector3(s, s, s), clampf(delta * 3, 0, 1));
        for (const c of $iter(hn.get_children())) {
          if (c instanceof OmniLight3D) {
            c.light_energy = open ? 1.55 : 0.25;
          } else if (c instanceof Sprite3D) {
            c.modulate = open ? new Color(1.2, 1.15, 0.9) : new Color(0.55, 0.62, 0.45);
          }
        }
      }
    }
  }

  apply_atmosphere(env, sky_mat, sun) {
    let z = this.h._cur_zone;
    if (!ZONES.includes(z)) {
      return false;
    }
    if (z === 'crypt_f1' || z === 'crypt_f2') {
      env.background_mode = Environment.BG_COLOR;
      env.background_color = new Color(0, 0, 0);
      env.ambient_light_color = new Color(0.46, 0.38, 0.58);
      env.ambient_light_energy = 0.85;
      env.fog_enabled = true;
      env.fog_light_color = new Color(0.14, 0.08, 0.20);
      env.fog_density = 0.010;
      sun.light_color = new Color(0.70, 0.58, 0.95);
      sun.light_energy = 0.55;
      sun.rotation_degrees = new Vector3(-55, -30, 0);
      this.h._cam_offset = new Vector3(0, 6.8, 10.8);
      this.h._cam_look_add = new Vector3(0, 1, -1.2);
      return true;
    }
    this.h._cam_offset = new Vector3(0, 7.2, 13.8);
    this.h._cam_look_add = new Vector3(0, 1.1, -1.5);
    OctoTerrain.set_atmosphere(env, sky_mat, sun, this.h._zone_roots[z], this.h._is_night);
    OctoTerrain.set_post(this.h._dof_mat, true, this.h._is_night);
    return true;
  }

  region_name(z) {
    return new Dict({ cliff: 'Vách Đá Phía Bắc · Rừng Dawnlight', den: 'Hang Sói Bờm Mặt Trời · Rừng Dawnlight', crypt_f1: 'Hầm Mộ · Tầng Một', crypt_f2: 'Hầm Mộ · Tầng Hai' }).get(z, '');
  }

  camera_bounds(z, lp, zoff) {
    if (z === 'cliff' || z === 'den') {
      return $add(zoff, new Vector3(clampf(lp.x, -6.5, 6.5), 0.85 + Math.max(0, lp.y) * 0.6, clampf(lp.z, -4, 4.5)));
    }
    return $add(zoff, new Vector3(clampf(lp.x * 0.5, -4, 4), 0.85, clampf(lp.z * 0.5, -3, 3)));
  }

  async run_aftermath() {
    if ($t(this.g('aftermath_done', false))) {
      return;
    }
    let out = this.outcome();
    this.h._cinematic_lock = true;
    let tw = this.h.create_tween();
    tw.tween_property(this.h._fade_rect, 'color:a', 1, 0.6);
    await tw.finished;
    this.h._set_clock(400); // 06:40 sáng hôm sau
    await this.h._say([['', 'Kael lê bước ra khỏi hầm mộ. Khi cậu chợp mắt được một lúc trong buồng sau, trời đã hửng sáng.']]);
    await this.h._enter_zone('village', flip3(0.4, 0.05, 4.4), false);
    this.h._p_dir_idx = 4;
    let tw2 = this.h.create_tween();
    tw2.tween_property(this.h._fade_rect, 'color:a', 0, 0.8);
    await tw2.finished;
    this.h._cinematic_lock = true;
    if (out === 'DESTROYED_CRYSTAL') {
      this.h._shake(0.12, 0.6);
      await this.h._say([['', 'Quảng trường Peacehaven tan hoang. Cửa nhà nào cũng bị cào nát, máu khô loang trên đá lát. Vòm sáng vàng trên đầu đã biến mất.'], ['Nông dân Fenn', '(Ngồi bệt bên giếng, mắt đỏ hoe) Chúng tràn vào từ bìa rừng ngay lúc nửa đêm... Bà Elma, cô Hanna, thằng bé hay hát bên giếng... không còn ai cả.'], ['Lính canh Rolf', 'Ta giữ Cổng Đông tới khi gãy cả giáo. Kết giới tắt phụt như ngọn nến bị thổi. Ai đó đã làm nó tắt.']]);
    } else if (out === 'SPARED_LYRA_SECRET') {
      await this.h._say([['', 'Buổi sáng ở Peacehaven yên bình như chưa có gì xảy ra. Vòm sáng vàng rực rỡ hơn bao giờ hết.'], ['Thương nhân Bram', "Lại thêm một kẻ 'bỏ đi không từ biệt'. Thằng Toma để lại cả xe hàng... Ta đã bảo mà."], ['Cô Hanna', '(Cười gượng) Kết giới sáng quá nhỉ. Đêm qua tôi ngủ ngon lắm... tôi không nghe thấy gì cả. Thật đấy.']]);
    } else {
      await this.h._say([['', 'Vòm kết giới trên đầu làng chập chờn, chỉ còn sáng một nửa. Dân làng tụ lại quanh giếng, xì xào nhìn về phía Kael.'], ['Thương nhân Bram', 'Thằng Toma chạy khỏi làng từ lúc gà gáy, mặt cắt không còn giọt máu. Nó bảo có người đã đổi mạng cho nó.'], ['Bà cụ Elma', '(Nhìn cánh tay trái của Kael) Tay cháu... đen sạm tới tận khuỷu rồi. Trời đất ơi.']]);
    }
    await this._maren_confront(out);
    this.sset('aftermath_done', true);
    SaveManager.save_game();
    this.h._cinematic_lock = false;
    this.h._sync_hud();
  }

  async _maren_confront(out) {
    // Maren bước tới đứng trước mặt Kael
    let n = this.h._npc_dict('maren');
    if (!n.is_empty()) {
      let node = n.node;
      node.visible = true;
      n.talk_hold = 30;
      node.position = flip3(2.6, 0, 4.6);
      let tw = this.h.create_tween();
      n.moving = true;
      n.dir = 6;
      tw.tween_property(node, 'position', flip3(1, 0, 4.4), 0.9);
      await tw.finished;
      n.moving = false;
      this.h._face_each_other('maren');
    }
    let knocked = $t(SaveManager.flag('mq01_maren_confronted'));
    if (knocked) {
      await this.h._say([['Trưởng làng Maren', 'Đêm qua ngươi gõ cửa nhà ta. Ta đã nói hết những gì cần nói rồi.']]);
    }
    await this.h._say([['Trưởng làng Maren', 'Bóng người trùm áo mà ngươi bám theo ra nghĩa trang đêm trước... là ta. Ta đi chôn kẻ thứ năm. Chiếc chìa khóa ấy, ta đánh rơi thật.']]);
    if (out === 'DESTROYED_CRYSTAL') {
      await this.h._say([['Trưởng làng Maren', '(Run lên vì giận) Ngươi nhìn đi! Sáu mươi phần trăm dân làng ta nằm dưới tấm vải trắng kia. Không phải quỷ giết họ. Là ngươi!']]);
      let k = await this._choose(['Các người nuôi kết giới bằng mạng người. Ta chỉ cắt đứt sợi dây trói.', '...Ta sẽ mang theo cái giá này.']);
      if (k === 0) {
        await this.h._say([['Kael', 'Các người nuôi kết giới bằng mạng người. Ta chỉ cắt đứt sợi dây trói.'], ['Trưởng làng Maren', 'Sợi dây ấy là thứ duy nhất giữ chúng ta còn sống! Năm kẻ lạ đổi lấy cả một ngôi làng. Ta sẽ làm lại điều đó, một ngàn lần. Bắt đầu từ ngươi!']]);
        await this.h._side.duel('maren', { name: 'Trưởng làng Maren', hp: 100, dmg: 10, speed: 2.5, stay: true, toast: 'Maren rút con dao găm, lao vào Kael!' });
        await this.h._say([['Trưởng làng Maren', '(Quỳ một gối trên đá lát) Giết thêm một bà già nữa thì có là gì với ngươi...']]);
      } else {
        await this.h._say([['Kael', '...Ta sẽ mang theo cái giá này.'], ['Trưởng làng Maren', 'Mang theo? Ngươi mang được bao nhiêu cái xác trên lưng, người lạ?']]);
      }
      await this.h._say([['Trưởng làng Maren', 'Cút khỏi Peacehaven. Đừng bao giờ quay lại.']]);
    } else if (out === 'SPARED_LYRA_SECRET') {
      await this.h._say([['Trưởng làng Maren', 'Ngươi đã thấy tất cả, và ngươi đã quay đi. Tốt. Từ giờ ngươi cũng giống chúng ta rồi.'], ['Trưởng làng Maren', '(Dúi vào tay Kael một túi tiền) Coi như tiền công hái thảo mộc. Và để ngươi nhớ rằng mình cũng có phần trong chuyện này.']]);
      let k2 = await this._choose(['Ta không cần tiền của các người.', '...Ta sẽ giữ lời.']);
      if (k2 === 0) {
        await this.h._say([['Kael', 'Ta không cần tiền của các người.'], ['Trưởng làng Maren', 'Kẻ không nhận tiền là kẻ sẽ đi nói. Ta không để ngươi mang chuyện này qua cổng làng đâu!']]);
        await this.h._side.duel('maren', { name: 'Trưởng làng Maren', hp: 100, dmg: 10, speed: 2.5, stay: true, toast: 'Maren rút con dao găm, lao vào Kael!' });
        await this.h._say([['Trưởng làng Maren', '(Thở dốc, cất túi tiền đi) Tùy ngươi. Im lặng thì vẫn là im lặng, dù có nhận tiền hay không.']]);
      } else {
        SaveManager.add_gold(60);
        await this.h._say([['Kael', '...Ta sẽ giữ lời.'], ['Trưởng làng Maren', 'Khôn ngoan đấy. Peacehaven sẽ luôn mở cửa cho ngươi... chừng nào ngươi còn nhớ lời hứa.']]);
      }
    } else {
      await this.h._say([['Trưởng làng Maren', 'Ngươi đã cứu được thằng Toma bằng chính cánh tay mình. Ta không biết nên cảm ơn hay nguyền rủa ngươi.'], ['Trưởng làng Maren', 'Kết giới chỉ còn một nửa. Mùa đông tới, ai sẽ trả nốt phần còn lại? Ngươi chăng?']]);
      let k3 = await this._choose(['Không ai phải chết thêm nữa. Hãy tìm cách khác.', 'Nếu cần, ta sẽ quay lại.']);
      if (k3 === 0) {
        await this.h._say([['Kael', 'Không ai phải chết thêm nữa. Hãy tìm cách khác.'], ['Trưởng làng Maren', 'Lần nào có kẻ nói câu đó, làng này lại chôn thêm người! Tránh ra, để ta tự lo cho dân của ta!']]);
        await this.h._side.duel('maren', { name: 'Trưởng làng Maren', hp: 100, dmg: 10, speed: 2.5, stay: true, toast: 'Maren rút con dao găm, lao vào Kael!' });
        await this.h._say([['Trưởng làng Maren', 'Cách khác... (cười khan) Kinh Đô Aurelia đã bỏ rơi chúng ta. Nếu ngươi tìm được cách khác, hãy mang nó về đây trước khi tuyết rơi.']]);
      } else {
        await this.h._say([['Kael', 'Nếu cần, ta sẽ quay lại.'], ['Trưởng làng Maren', 'Đừng hứa điều ngươi không giữ được. Cánh tay đó sẽ không chịu thêm lần nữa đâu.']]);
      }
    }
    if (!n.is_empty()) {
      n.talk_hold = 1;
    }
  }

  async _after_talk(id) {
    let tbl = AFTER_LINES.get(this.outcome(), new Dict());
    if (!tbl.has(id)) {
      return false;
    }
    if (id === 'bram' && this.outcome() === 'SACRIFICED_SELF' && !$t(this.g('toma_gift', false))) {
      this.sset('toma_gift', true);
      await this.h._say(tbl[id]);
      SaveManager.add_gold(40);
      return true;
    }
    await this.h._say(tbl[id]);
    return true;
  }
}
$consts(MainQuest, { ZONES, MQ, WITNESSES, NEED_WITNESSES, CANDLE_ORDER, NOON_FROM, NOON_TO, PAGES, TESTIMONY, WITNESS_GREETING, 
  HOOD_PATH, HOOD_PAUSES, AFTER_LINES, });
