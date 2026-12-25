// v0.94 — LỊCH TRÌNH HẰNG NGÀY CỦA DÂN LÀNG PEACEHAVEN (theo giờ trong game, 24h = 12 phút thực).
// 
// Mỗi nhân vật có một chuỗi mục [giờ bắt đầu (phút), hoạt động, địa điểm, câu nói (tuỳ chọn)].
// Mục kéo dài tới khi mục kế tiếp bắt đầu. Nhân vật tự đi bộ theo mạng đường làng (A*) tới địa điểm
// rồi diễn animation riêng của hoạt động (sheet assets/anim8/ext/<id>.png, xem tools/gen_motion_v2.py).
// 
// Hoạt động đặc biệt:
//   "sleep" / "home"  : về cửa nhà rồi vào trong (ẩn). "sleep" có chữ Zzz bay ra từ cửa.
//   "inside"          : vào một công trình (ẩn) — ví dụ đi lễ: vào nhà thờ.
//   "roam:<act>"      : đi vòng qua danh sách địa điểm (ROUTES[spot]), dừng mỗi điểm `dwell` giây làm <act>.
//   "idle"            : đứng yên thở (hàng đứng yên của sheet gốc).
// Địa điểm có thể ở khu khác (nhà thờ): bản thể ở làng đi tới chân đồi nhà thờ rồi ẩn,
// bản thể trong nhà thờ hiện ra ở cửa và đi tới chỗ.
// Thứ tự hàng hoạt động trong sheet ext (khớp ACTIVITIES của tools/gen_motion_v2.py)
import {
  $c, $consts, $float, $int, $iter, $str, Dict, GdObject, Vector3,
} from './gd.js';
import { flip3, flipDir } from '../map/flip.js';

const ACT_ROWS = ['hammer', 'sweep', 'water', 'hoe', 'pray', 'sit', 'eat', 'read', 'talk', 'hawk', 'stretch', 'knit', 'play', 'draw_water', 'lamp', 'lift', 'doze', 'stir', 'chop', 'wave'];
const ACT_FPS = new Dict({ hammer: 10, chop: 9, hoe: 8, sweep: 8, water: 7, pray: 4, sit: 4, eat: 6, read: 4, talk: 7, hawk: 8, stretch: 5, knit: 8, play: 12, draw_water: 7, lamp: 6, lift: 6, doze: 3, stir: 7, wave: 8 });
// Địa điểm: [khu, vị trí (toạ độ trong khu), hướng nhìn dir8 (0=S,2=W,4=N,6=E)]
const SPOTS = new Dict({ well_draw: ['village', flip3(0, 0, 1.95), flipDir(4)], well_draw2: ['village', flip3(1.95, 0, 0.2), flipDir(2)], well_talk: ['village', flip3(-1.8, 0, 2.5), flipDir(0)], well_talk2: ['village', flip3(-0.6, 0, 2.9), flipDir(2)], hanna_chat: ['village', flip3(4.2, 0, 5.4), flipDir(1)], hanna_chat2: ['village', flip3(3.3, 0, 4.6), flipDir(6)], board_read: ['village', flip3(3.05, 0, -1.05), flipDir(4)], bench_l: ['village', flip3(-3.85, 0, -1.85), flipDir(0)], bench_r: ['village', flip3(-2.95, 0, -1.85), flipDir(0)], bench_side: ['village', flip3(-3.4, 0, -0.75), flipDir(4)], lamp_nw: ['village', flip3(-4.3, 0, -3.5), flipDir(4)], lamp_ne: ['village', flip3(4.3, 0, -3.5), flipDir(4)], lamp_sw: ['village', flip3(-4.3, 0, 3.7), flipDir(2)], lamp_se: ['village', flip3(4.3, 0, 3.7), flipDir(6)], lamp_w: ['village', flip3(-10.6, 0, -1.3), flipDir(4)], sweep_a: ['village', flip3(-1.2, 0, 4.5), flipDir(2)], sweep_b: ['village', flip3(1.6, 0, 4.4), flipDir(6)], sweep_c: ['village', flip3(3.6, 0, 2.2), flipDir(4)], play_a: ['village', flip3(1.8, 0, 1.8), flipDir(2)], play_b: ['village', flip3(-2.2, 0, 2.6), flipDir(6)], play_c: ['village', flip3(2.6, 0, -1.6), flipDir(0)], play_d: ['village', flip3(-0.4, 0, 4.6), flipDir(4)], play_e: ['village', flip3(6.5, 0, 1.2), flipDir(2)], hanna_door: ['village', flip3(-6.6, 0, -7.85), flipDir(0)], hanna_yard: ['village', flip3(-1.6, 0, -8.3), flipDir(0)], hanna_yard2: ['village', flip3(-2.9, 0, -8.3), flipDir(6)], g_onion: ['village', flip3(-8, 0, -4.35), flipDir(4)], g_sprout: ['village', flip3(-3.4, 0, -4.35), flipDir(4)], g_cabbage: ['village', flip3(-3.4, 0, -2.65), flipDir(4)], maren_door: ['village', flip3(4.37, 0, -6.95), flipDir(0)], maren_yard: ['village', flip3(4.4, 0, -5.3), flipDir(0)], maren_cab: ['village', flip3(1.8, 0, -5.25), flipDir(4)], maren_onion: ['village', flip3(8.2, 0, -5.25), flipDir(4)], anvil: ['village', flip3(-8.27, 0, 8.53), flipDir(6)], forge_fire: ['village', flip3(-9.93, 0, 8.36), flipDir(4)], forge_wood: ['village', flip3(-6.2, 0, 11.3), flipDir(2)], garan_door: ['village', flip3(-19.2, 1.38, 10), flipDir(0)], bram_stall: ['village', flip3(10.25, 0, -1.6), flipDir(2)], bram_stall2: ['village', flip3(10.25, 0, 2.2), flipDir(2)], bram_talk: ['village', flip3(9.3, 0, -0.6), flipDir(6)], bram_crates: ['village', flip3(13.2, 0, 4.3), flipDir(6)], bram_door: ['village', flip3(15.7, 0, 3.65), flipDir(0)], bram_desk: ['village', flip3(14.7, 0, 3.8), flipDir(0)], elma_door: ['village', flip3(5, 0, 15), flipDir(0)], elma_porch: ['village', flip3(3.5, 0, 12.4), flipDir(0)], elma_porch_kid: ['village', flip3(2.6, 0, 13.2), flipDir(6)], elma_plot: ['village', flip3(8.58, 0, 16.15), flipDir(4)], elma_sweep: ['village', flip3(3.6, 0, 10.4), flipDir(0)], fenn_door: ['village', flip3(16, 0, 13.95), flipDir(0)], fenn_wood: ['village', flip3(16.6, 0, 14.6), flipDir(6)], farmer_hay: ['village', flip3(16, 0, 5.3), flipDir(6)], farmer_cart: ['village', flip3(11, 0, 5.3), flipDir(6)], rolf_door: ['village', flip3(15.3, 0, -7.9), flipDir(0)], gate_post: ['village', new Vector3(-10.6, 0, 1.2), 2], patrol_s: ['village', flip3(0, 0, 12), flipDir(0)], patrol_e: ['village', flip3(16.6, 0, 6.1), flipDir(6)], patrol_n: ['village', flip3(0.6, 0, -12), flipDir(4)], patrol_w: ['village', flip3(-14.4, 0, 0), flipDir(2)], church_base: ['village', flip3(-14.6, 2.96, -13.55), flipDir(4)], church_entry: ['church', new Vector3(0, 0, 5.6), 4], altar_pray: ['church', new Vector3(0, 0.14, -3.35), 0], healer: ['church', new Vector3(0, 0.14, -3.3), 0], candle_l: ['church', new Vector3(-0.9, 0.14, -3.5), 0], candle_r: ['church', new Vector3(0.9, 0.14, -3.5), 0], lectern: ['church', new Vector3(-0.35, 0.14, -3.55), 0], aisle_a: ['church', new Vector3(0, 0, 0.4), 0], aisle_b: ['church', new Vector3(0, 0, 2.6), 0], aisle_c: ['church', new Vector3(0, 0, 4.6), 4], pew_l: ['church', new Vector3(-2.7, 0, -0.25), 4], pew_r: ['church', new Vector3(2.7, 0, 1.85), 4], lyra_meet: ['church', new Vector3(0.35, 0, -1.6), 6], maren_meet: ['church', new Vector3(1.5, 0, -1.6), 2] });
// Lộ trình cho hoạt động "roam:*" (đi vòng)
const ROUTES = new Dict({ lamps: ['lamp_nw', 'lamp_w', 'lamp_sw', 'lamp_se', 'lamp_ne'], plaza_sweep: ['sweep_a', 'sweep_b', 'sweep_c'], play_plaza: ['play_a', 'play_b', 'play_c', 'play_d'], play_east: ['play_e', 'play_a', 'play_c'], inspect: ['board_read', 'bram_talk', 'hanna_chat2', 'well_talk', 'g_cabbage'], patrol: ['gate_post', 'patrol_w', 'patrol_n', 'patrol_e', 'patrol_s', 'well_talk2'], aisle: ['aisle_a', 'aisle_b', 'aisle_c'] });
// Lịch trình. "home": cửa nhà để vào ngủ / ăn trong nhà.
const SCHEDULES = new Dict({ garan: new Dict({ home: 'garan_door', plan: [[0, 'sleep', 'garan_door'], [330, 'stretch', 'garan_door', 'Haaa... trời lại sáng.'], [345, 'draw_water', 'well_draw2', 'Nước giếng sáng nay lạnh buốt.'], [375, 'stir', 'forge_fire', 'Nhóm lửa lò thôi.'], [420, 'hammer', 'anvil', 'Keng! Keng!'], [600, 'read', 'board_read', 'Lại thêm một tờ người mất tích...'], [620, 'hammer', 'anvil', 'Thép tốt phải tôi trong lửa.'], [720, 'eat', 'bench_r', 'Bánh mì đen với phô mai... ngon.'], [760, 'talk', 'bram_talk', 'Bram, còn quặng sắt không?'], [790, 'hammer', 'anvil', 'Keng! Keng!'], [960, 'chop', 'forge_wood', 'Củi cho lò ngày mai.'], [1050, 'stir', 'forge_fire', 'Ủ lửa, tắt lò.'], [1110, 'home', 'garan_door'], [1200, 'sit', 'bench_r', 'Một ngụm rượu táo cho ấm bụng.'], [1275, 'sleep', 'garan_door']] }), maren: new Dict({ home: 'maren_door', plan: [[0, 'sleep', 'maren_door'], [360, 'stretch', 'maren_yard'], [380, 'water', 'maren_cab', 'Rau năm nay lên chậm quá.'], [450, 'read', 'board_read', 'Phải dán thêm cáo thị giới nghiêm.'], [480, 'roam:talk', 'inspect', 'Mọi nhà vẫn ổn cả chứ?'], [600, 'talk', 'well_talk', 'Đừng lo, kết giới vẫn vững.'], [720, 'home', 'maren_door'], [780, 'read', 'maren_yard', 'Sổ sách làng... thuế muối lại tăng.'], [900, 'talk', 'maren_meet', 'Nữ tu, kết giới còn trụ được bao lâu?'], [975, 'water', 'maren_onion'], [1050, 'roam:lamp', 'lamps', 'Thắp đèn trước khi trời tối.'], [1110, 'home', 'maren_door'], [1260, 'hawk', 'well_draw', 'Giới nghiêm! Mọi người về nhà, cài then cửa!'], [1300, 'sleep', 'maren_door']] }), hanna: new Dict({ home: 'hanna_door', plan: [[0, 'sleep', 'hanna_door'], [330, 'stretch', 'hanna_door'], [350, 'draw_water', 'well_draw', 'Hai thùng nước cho bữa sáng.'], [390, 'stir', 'hanna_yard', 'Cháo yến mạch sắp chín rồi.'], [450, 'hoe', 'g_onion', 'Đất hôm nay tơi xốp.'], [540, 'water', 'g_sprout'], [630, 'hoe', 'g_cabbage'], [690, 'home', 'hanna_door'], [780, 'roam:sweep', 'plaza_sweep', 'Lá rụng khắp quảng trường...'], [870, 'talk', 'hanna_chat', 'Nghe nói đêm qua lại có người đi mất.'], [930, 'water', 'g_sprout'], [990, 'knit', 'bench_l', 'Áo len cho mùa đông của Tobi.'], [1080, 'stir', 'hanna_yard', 'Súp củ cải cho bữa tối.'], [1140, 'eat', 'hanna_yard2'], [1170, 'talk', 'well_talk2', 'Chị Elma, đêm nay nhớ cài cửa nhé.'], [1230, 'home', 'hanna_door'], [1260, 'sleep', 'hanna_door']] }), child: new Dict({ home: 'hanna_door', plan: [[0, 'sleep', 'hanna_door'], [420, 'stretch', 'hanna_door', 'Mẹ ơi, con dậy rồi!'], [435, 'eat', 'bench_l'], [465, 'roam:play', 'play_plaza', 'Hì hì, đuổi bắt đi!'], [600, 'water', 'g_onion', 'Con giúp mẹ tưới rau!'], [690, 'home', 'hanna_door'], [780, 'sit', 'elma_porch_kid', 'Bà kể tiếp chuyện Hiệp Sĩ Bình Minh đi!'], [870, 'roam:play', 'play_east', 'Ai bắt được con nào!'], [990, 'draw_water', 'well_draw2'], [1020, 'roam:play', 'play_plaza'], [1080, 'home', 'hanna_door'], [1230, 'sleep', 'hanna_door']] }), elder_f: new Dict({ home: 'elma_door', plan: [[0, 'sleep', 'elma_door'], [300, 'stretch', 'elma_door'], [320, 'pray', 'pew_l', 'Xin Ánh Sáng che chở dân làng...'], [420, 'water', 'elma_plot', 'Mấy luống cải này già như bà rồi.'], [480, 'sweep', 'elma_sweep'], [540, 'knit', 'bench_l', 'Khăn quàng cho thằng bé Tobi.'], [660, 'eat', 'elma_porch'], [720, 'doze', 'elma_porch'], [780, 'knit', 'elma_porch', 'Ngày xưa, có một Hiệp Sĩ Bình Minh...'], [900, 'talk', 'hanna_chat2', 'Hồi bà còn trẻ, đêm không đáng sợ thế này.'], [960, 'read', 'elma_porch', 'Kinh Ánh Sáng, chương ba...'], [1080, 'home', 'elma_door'], [1200, 'sleep', 'elma_door']] }), bram: new Dict({ home: 'bram_door', plan: [[0, 'sleep', 'bram_door'], [360, 'stretch', 'bram_door'], [375, 'lift', 'bram_crates', 'Bày hàng thôi!'], [450, 'hawk', 'bram_stall', 'Muối, vải, dầu đèn đây! Hàng cuối cùng từ Dawnlight!'], [720, 'eat', 'bram_stall2'], [765, 'hawk', 'bram_stall', 'Dầu đèn rẻ đây, đêm dài lắm!'], [900, 'lift', 'bram_crates'], [960, 'hawk', 'bram_stall', 'Mua đi kẻo hết!'], [1110, 'lift', 'bram_crates', 'Dọn hàng, dọn hàng.'], [1170, 'read', 'bram_desk', 'Lỗ... lại lỗ...'], [1230, 'home', 'bram_door'], [1290, 'sleep', 'bram_door']] }), fenn: new Dict({ home: 'fenn_door', plan: [[0, 'sleep', 'fenn_door'], [300, 'stretch', 'fenn_door'], [320, 'lift', 'farmer_hay', 'Rơm khô cho chuồng gà.'], [420, 'lift', 'farmer_cart'], [480, 'chop', 'fenn_wood', 'Một nhát... hai nhát...'], [600, 'lift', 'farmer_cart'], [690, 'talk', 'bram_talk', 'Bram, đổi hai bó rơm lấy ít muối nhé?'], [720, 'home', 'fenn_door'], [780, 'doze', 'bench_r'], [840, 'chop', 'fenn_wood'], [960, 'lift', 'farmer_hay'], [1050, 'eat', 'bench_r'], [1110, 'home', 'fenn_door'], [1200, 'talk', 'bench_side', 'Garan này, ông có nghe tiếng gõ cửa đêm qua không?'], [1275, 'sleep', 'fenn_door']] }), rolf: new Dict({ home: 'rolf_door', plan: [[0, 'sleep', 'rolf_door'], [300, 'stretch', 'rolf_door'], [315, 'eat', 'rolf_door'], [345, 'roam:idle', 'patrol', 'Tuần tra buổi sáng.'], [690, 'idle', 'gate_post', 'Cổng Đông, không có gì lạ.'], [780, 'home', 'rolf_door'], [840, 'roam:idle', 'patrol'], [1020, 'idle', 'gate_post', 'Mặt trời sắp lặn, đóng cổng sớm.'], [1170, 'roam:lamp', 'lamps'], [1230, 'idle', 'gate_post'], [1305, 'sleep', 'rolf_door']] }), lyra_church: new Dict({ home: '', plan: [[0, 'pray', 'altar_pray'], [390, 'lamp', 'candle_l', 'Thắp nến sớm mai.'], [420, 'roam:sweep', 'aisle'], [510, 'talk', 'healer', 'Ai bị thương cứ vào đây.'], [720, 'eat', 'pew_r'], [765, 'talk', 'healer'], [900, 'talk', 'lyra_meet', 'Trưởng làng yên tâm, kết giới vẫn ổn.'], [960, 'roam:sweep', 'aisle'], [1050, 'pray', 'altar_pray'], [1140, 'read', 'lectern', '"Và ánh sáng sẽ đòi lại thứ nó đã cho..."'], [1230, 'lamp', 'candle_r'], [1260, 'pray', 'altar_pray']] }) });
// Cửa ngõ khi NPC chuyển khu: [điểm biến mất ở khu cũ, điểm xuất hiện ở khu mới]
const ZONE_GATES = new Dict({ 'village>church': ['church_base', 'church_entry'], 'church>village': ['church_entry', 'church_base'] });

export class Schedule extends GdObject {

  static entry_at(plan, minutes) {
    let cur = plan[plan.size() - 1];
    for (const e of plan) {
      if ($float(e[0]) <= minutes) {
        cur = $c(e);
      } else {
        break;
      }
    }
    return cur;
  }

  static spot_zone(spot) {
    if (SPOTS.has(spot)) {
      return $str(SPOTS[spot][0]);
    }
    if (ROUTES.has(spot)) {
      return Schedule.spot_zone($str(ROUTES[spot][0]));
    }
    return 'village';
  }

  static spot_pos(spot) {
    return $c(SPOTS.has(spot) ? SPOTS[spot][1] : Vector3.ZERO);
  }

  static spot_dir(spot) {
    return SPOTS.has(spot) ? $int(SPOTS[spot][2]) : 0;
  }

  static act_row(act, dir8) {
    // Hàng trong sheet ext. Hướng: S, W, N, E (chéo dồn về hướng gần).
    let ai = ACT_ROWS.indexOf(act);
    if (ai < 0) {
      return -1;
    }
    let k = [0, 1, 1, 2, 2, 2, 3, 3][dir8 % 8];
    if (dir8 === 7) {
      k = 3;
    }
    return 8 + ai * 4 + k;
  }

  static find_path(graph, from, to) {
    // Đường đi: từ vị trí hiện tại -> nút gần nhất -> A* -> nút gần đích -> đích.
    let out = [];
    if (from.distance_to(to) < 3.2) {
      out.push(to.copy());
      return out;
    }
    let a = graph.get_closest_point(from);
    let b = graph.get_closest_point(to);
    let mid = graph.get_point_path(a, b);
    for (const p of $iter(mid)) {
      out.push($c(p));
    }
    out.push(to.copy());
    // bỏ nút đầu nếu nó nằm "sau lưng" (đi thẳng tới nút kế gọn hơn)
    if (out.size() >= 3 && from.distance_to(out[1]) < out[0].distance_to(out[1])) {
      out.remove_at(0);
    }
    return out;
  }
}
$consts(Schedule, { ACT_ROWS, ACT_FPS, SPOTS, ROUTES, SCHEDULES, ZONE_GATES, });
