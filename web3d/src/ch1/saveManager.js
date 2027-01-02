// Biến cốt truyện (chuyển từ scripts/save_manager.gd): đọc/ghi bằng đường dẫn "nhóm/khoá", lưu vào localStorage.
import { moveOldFish } from './fishData.js';
import { Dict, Signal, $fmt } from './gd.js';
import { GS } from './gameState.js';

const SAVE_KEY = 'tan-du-cua-binh-minh/save';

/** Mục Codex: [loại, tên hiển thị, nội dung]. */
export const CODEX = {
  "RELIC_NAME_LEDGER": ["RELIC", "Tờ Giấy Trong Tay Áo", "Tờ giấy dài của thư lại Ambrose, chữ li ti kín cả hai mặt. Ba năm, mỗi sáng một cái tên chép lại trước khi quên. Mấy chục dòng đầu toàn tên Elf và tên Lùn."],
  "RELIC_STAKE_CONTRACT": ["RELIC", "Khế Ước Cây Cọc", "\"Mỗi đêm một cái. Đổi lại không thứ gì qua được rào.\" Viết trên mặt sau tờ hiệp ước ba tộc. Người bán ký một chữ: KAEL. Nét móc của chữ K giống hệt trên tấm thẻ Kael đeo ở cổ."],
  "ORAL_PEACEHAVEN_NURSERY": ["ORAL", "Đồng dao Peacehaven",
    "\"Đêm xuống đóng chặt cửa, đừng nhìn qua khe rèm, Nữ Tu đi gõ cửa, tìm người đổi bình yên...\"\n(Đứa trẻ hát bên giếng nước Làng Peacehaven.)"],
  "RELIC_OLD_WATCHTOWER": ["RELIC", "Ghi chú của lính tuần tra",
    "Mảnh giấy nhàu trên xác lính tuần tra biên giới: \"...Kinh Đô Aurelia ngừng cấp đá sáng và quân nhu cho các tháp canh ngoài Đồng Hoang Triumph. Lửa hiệu tắt từ tháng trước. Không ai tới thay ca.\""],
  "RELIC_LYRA_DIARY": ["RELIC", "Nhật Ký Đẫm Máu",
    "Dòng máu của Lyra mang lời nguyền từ đại chiến 500 năm trước. Nếu không hút sinh lực người sống mỗi đêm, cô sẽ hóa quái vật hoàn toàn, và vòm kết giới che chở Làng Peacehaven khỏi lũ quỷ tàn dư ngoài Rừng Dawnlight sẽ sụp đổ."],
  "ORAL_HARBOR_SUN_AND_TIDE": ["ORAL", "Lời Thề Sun & Tide (lời dân chài)",
    "\"Ngày nào Mặt Trời bị mây đen che khuất, Thủy Triều sẽ dong buồm cứu viện...\" Dân chài Bến Thuyền Gió than: Void-Bound Corsairs chặn tuyến biển quanh Aethelport, còn người trong đất liền chẳng ai nhớ lời thề giữa Solaria và Aethelmark nữa."],
  "RELIC_PLAGUE_TREATISE": ["RELIC", "Hồ Sơ Y Thuật Cổ",
    "Ghi chép về Lúa Mì Kháng Độc có thể kìm hãm sự ăn mòn của Hư Không, viết bằng chữ Elf cổ. Giữa các trang có hình một cánh tay đen, một bông lúa và một chiếc lá bạc."],
  "RELIC_SILVER_PAGE": ["RELIC", "Trang sách ở Thư Viện Rễ Già",
    "\"Hắc Thiết không ăn thịt. Nó ăn tên. Người mang nó sẽ quên dần mình là ai, cho tới khi có kẻ khác gọi hộ.\" \"Có một giống lúa mì làm nó ngủ. Hạt cuối cùng đã trao cho học trò loài người, cất ở Veritas.\""],
  "RELIC_CORSAIR_LEDGER": ["RELIC", "Sổ Nợ Của Răng Vàng",
    "Cướp Biển Hư Không vốn là thủy thủ bị Hội Đồng Aethelport quỵt lương. Một chủ nợ giấu tên trả thay bằng vàng đúc từ năm trăm năm trước, đổi lại mỗi người mang một mảnh tinh thể dưới da. Cuối trang là con dấu đen."],
  "RELIC_PRESS_LEDGER": ["RELIC", "Sổ Bắt Lính Của Halvard",
    "Sáu mươi mốt cái tên, ba đồng bạc một cái. Tuổi của Inga ghi mười bốn, có người gạch đi, sửa lại thành mười ba."],
  "RELIC_VOID_SHARD": ["RELIC", "Mảnh Pha Lê Tím",
    "Nhặt cạnh xác một con hươu bị hút cạn sự sống ngoài Rừng Dawnlight. Thợ rèn Garan nhận ra đó là kim loại Hư Không, thứ rỉ ra từ Vết Nứt Balance, vỡ ra từ một khối pha lê lớn hơn được nuôi bằng sự sống."],
  "RELIC_MAREN_LEDGER": ["RELIC", "Sổ ghi chép của Trưởng làng Maren",
    "Năm cái tên trên bảng thông báo người mất tích, tên nào cũng bị gạch bằng mực đỏ. Dòng cuối: \"Toma, thương nhân từ Trấn Dawnlight — đêm ...\" vẫn chưa bị gạch."],
  "RELIC_LYRA_PAGES": ["RELIC", "Những trang nhật ký rách của Lyra",
    "Ba trang rải rác trong hầm mộ: Lyra là con gái người giữ đền; Maren mang tới khối pha lê đào dưới chân tháp canh đổ; Pha Lê đòi sự sống, và Maren dẫn xuống người lữ hành đầu tiên."],
  "RELIC_KAEL_NAMETAG": ["RELIC", "Thẻ tên kim loại KAEL",
    "Tấm thẻ kim loại nằm cạnh thanh kiếm gãy khi ngươi tỉnh dậy. Khắc một chữ duy nhất: KAEL."],
};

export const ITEM_NAMES = {
  "steel_hook":"Lưỡi Câu Thép (câu cá ở suối và biển)",
  "survival":"Bí Kíp Sinh Tồn (+15 máu tối đa vĩnh viễn)",
  "black_scale":"Mảnh Vảy Đen (bán cho Bram hoặc giao cho Soren)",
  "rust0":"Giáp sắt cũ I (huy hiệu lạ)",
  "rust1":"Giáp sắt cũ II (huy hiệu lạ)",
  "rust2":"Giáp sắt cũ III (huy hiệu lạ)",
  "dark_jar":"Hũ Mật Đen (chứa ma khí)",
  "wax":"Mảnh Sáp Sạch (sáp ong chưa nhiễm độc)",
  "raw_cloak":"Áo Choàng Da Thô (giảm 5% sát thương)",
  "weapon_chipped_greatsword": "Đại Kiếm Sứt Mẻ",
  "key_item_kael_nametag": "Thẻ tên KAEL",
  "item_sun_herb": "Thảo Mộc Ánh Sáng",
  "item_lyra_diary": "Nhật Ký Đẫm Máu",
  "item_watchtower_gate_key": "Chìa Khóa Cổng Đá Chân Tháp",
  "item_iron_compass": "La Bàn Hắc Thiết",
  "item_voyage_log": "Nhật Ký Hải Trình",
  "item_silver_hook": "Móc Câu Bạc (+15% sát thương quái thủy sinh)",
  "item_west_treasure_map": "Bản Đồ Kho Báu Bờ Tây",
  "item_tainted_oil": "Dầu Đèn Xanh Lam",
  "item_old_bronze_lantern": "Đèn Lồng Đồng Cổ",
  "item_fleet_manifest": "Sổ Điểm Danh Hạm Đội",
  "item_flagship_broken_sword": "Kiếm Gãy Của Soái Hạm",
  "item_anti_rot_ring": "Nhẫn Chống Ăn Mòn Hắc Thiết (-15% tốc độ tăng mục rữa)",
  "item_white_coral_pendant": "Mặt Dây Chuyền San Hô Trắng",
  "item_fisher_charm": "Bùa Bình An Của Ngư Dân (+10% hồi thể lực gần bờ biển)",
  "item_plague_treatise": "Hồ Sơ Y Thuật Cổ",
  "weapon_bone_steel": "Thép Xương Đêm (+8 sát thương lên quái đêm)",
  // Nhiệm vụ phụ Chương 1 (02b.Nhiem_vu_phu_chuong_1.md)
  "item_sunheart_stone": "Đá Tâm Dương",
  "charm_living_root": "Bùa Rễ Sống (tự hồi máu chậm khi đứng trong vùng rừng cây)",
  "weapon_sunheart_blade": "Kiếm Lõi Tâm Dương",
  "weapon_hawk": "Kiếm Lưỡi Ưng",
  "armor_silver_thread": "Áo giáp Chỉ Bạc",
  "item_bloodstained_ribbon": "Dải Ruy Băng Dính Bùn",
  "item_secret_love_letter": "Bức Thư Hẹn Ước",
  "item_clara_silver_ring": "Chiếc Nhẫn Bạc Của Clara",
  "item_wraith_tear": "Lệ Oán Linh",
  "item_vance_grain_sacks": "3 bao hạt giống lúa mì (gia huy Gia Tộc Vance)",
  "charm_dry_straw": "Bùa Hộ Mệnh Rơm Khô (giảm 15% sát thương từ quái vật rừng)",
  "item_corpse_moss_salve": "Thuốc Mỡ Tử Thi",
  // Nhiệm vụ chính Chương 1 kéo dài
  "item_void_shard": "Mảnh Pha Lê Tím",
  "item_void_shard_wrapped": "Mảnh Pha Lê Tím (Garan bọc trong vải dầu)",
  // Giấy tờ vào Trấn Dawnlight (map/townsite.js): thư của vua Elf đổi lấy giấy ở cổng
  "item_debt_ledger": "Sổ Nợ Của Răng Vàng",
  "item_sao_mai_bell": "Chuông Tàu Sao Mai",
  "item_caelor_letter": "Thư giới thiệu của Vua Caelor (đưa cho lính gác cổng Trấn Dawnlight)",
  "item_faelar_tag": "Mảnh thẻ gỗ khắc tên Faelar",
  "item_twelve_names": "Tờ giấy ghi mười hai cái tên",
  "item_silver_seeds": "Mười hai hạt bạc",
  "item_name_leaf": "Lá bạc của Ilvaine (hồi máu chậm khi đứng yên)",
  "item_elf_ember": "Mồi lửa Elf (thắp được ba ngọn đèn cổ bên sông)",
  "item_durinor_letter": "Thư của Vua Caelor gửi Vua Durinor (Dãy Iron-Soul)",
  "item_sera_feather": "Lông tên của Seraphina",
  "item_dawnlight_pass": "Giấy thông hành Trấn Dawnlight",
  "item_dawnlight_seal": "Giấy có dấu trấn Dawnlight (đưa cho lính Aurelia ở cầu Sông Gương)",
  "item_vault_key": "Chìa khoá hầm Toà Thị Chính Dawnlight",
  "item_lorcan_lute": "Cây đàn đứt dây của Lorcan",
  "item_script_page": "Tờ kịch bản rách của Sabine",
  "item_key_elf": "Chìa khoá hầm ngân hàng của người Elf",
  "item_key_dwarf": "Chìa khoá hầm ngân hàng của người Lùn",
  "item_forge_coal": "Than lò rèn Garrod",
  "item_lungwort": "Lá phổi (sắc uống đỡ ho)",
  "item_mail_bag": "Túi thư của người đưa thư",
  "item_lute_string": "Sợi dây đàn đứt của Lorcan",
  "item_dwarf_hammer": "Cây búa nhỏ của Dorgrin",
  "item_ilven_whistle": "Cái còi của Ilven",
  "key_crypt_iron": "Chìa Khóa Sắt Khắc Mặt Trời",
};

const fresh = () => Dict.deep({
  "kael_status": {
    "assumed_name": "???",
    "current_chapter": 0,
    "rot_corruption": 0,
    "status_effects": [],
    "gold": 0,
  },
  "moral_axes": {"light_zeal": 0, "chaos_index": 0, "human_sacrifice": 0, "void_corruption": 0},
  "quests": {
    "MQ_00_PROLOGUE_WAR": "ACTIVE",
    "MQ_00_PROLOGUE": "LOCKED",
    "MQ_01_ROTTING_PRAYER": "LOCKED",
    "MQ_02_BLIND_LIGHTHOUSE": "LOCKED",
    "MQ_03_SILVER_LEAF": "LOCKED",
    "SQ_01_NIGHT_BONE_STEEL": "LOCKED",
    "SQ_02_01_SUNKEN_BELL": "LOCKED",
    "SQ_02_02_WHALE_OIL_FLAME": "LOCKED",
    "SQ_02_03_WRECK_OF_THE_DAWN": "LOCKED",
    "SQ_02_04_PROMISE_TO_THE_DEEP": "LOCKED",
  },
  "quest_stage": {"MQ_01_ROTTING_PRAYER": 0, "MQ_02_BLIND_LIGHTHOUSE": 0, "MQ_03_SILVER_LEAF": 0,
    "SQ_02_01_SUNKEN_BELL": 0, "SQ_02_02_WHALE_OIL_FLAME": 0, "SQ_02_03_WRECK_OF_THE_DAWN": 0, "SQ_02_04_PROMISE_TO_THE_DEEP": 0},
  "world_domino_flags": {
    "mq01_outcome": "NONE",
    "mq01_maren_confronted": false,
    "mq02_outcome": "NONE",
    "sq02_01_outcome": "NONE",
    "sq02_02_outcome": "NONE",
    "sq02_03_outcome": "NONE",
    "sq02_04_outcome": "NONE",
    "global_price_multiplier": 1,
    "garan_shop_open": true,
    "dawn_woods_state": "THRIVING",
    "bandit_camp_cleared": false,
    "julian_status": "ALIVE",
    "julian_scheduled_suicide": false,
    "apothecary_shop_open": true,
  },
  "ch01_side_quests": {
    "sq01_heart_of_woods": "NOT_STARTED",
    "sq02_well_broken_vows": "NOT_STARTED",
    "sq03_winter_granary": "NOT_STARTED",
    "sq04_night_gravekeeper": "NOT_STARTED",
  },
  // Tiến độ từng bước của nhiệm vụ phụ Chương 1 (stage, manh mối, ngày rừng mục rữa...)
  "ch01_side": {"sq01": 0, "sq02": 0, "sq03": 0, "sq04": 0, "clues": [], "rot_day": -1,
    "salve": 0, "forge_lvl": 0, "bram_trade": true},
  "peacehaven_state": {
    "barrier_integrity": 1,
    "toma_survived": false,
    "lyra_alive": true,
    "villager_casualty_rate": 0,
    "lyra_rot_slow": 0,
  },
  "harbor_state": {
    "night_visibility_mult": 1,
    "night_ambush_mult": 1,
    "hanna_discount": 0,
    "fishermen_blinding": false,
    "plague_outbreak": false,
    "refugee_ship": "AT_SEA",
    "wraith_freed": false,
  },
  "codex_entries": [],
  "inventory": [],
  "herbs": 0,
  "clock": {"minutes": 360, "day": 1},
  "player_pos": [0, 0],
});

class SaveManagerClass {
  changed = new Signal();
  codex_added = new Signal();
  CODEX = Dict.deep(CODEX);
  ITEM_NAMES = Dict.deep(ITEM_NAMES);
  data = fresh();

  reset() { this.data = fresh(); }

  // ------------------------------------------------------------ truy cập
  g(path, def = null) {
    let d = this.data;
    for (const p of path.split('/')) {
      if (!(d instanceof Dict) || !d.has(p)) return def;
      d = d[p];
    }
    return d;
  }
  s(path, value) {
    const parts = path.split('/'), last = parts.pop();
    let d = this.data;
    for (const p of parts) d = d[p] ??= new Dict();
    d[last] = value;
    this.changed.emit(path);
  }
  add(path, n) { this.s(path, this.g(path, 0) + n); }

  quest(id) { return String(this.g('quests/' + id, 'LOCKED')); }
  set_quest(id, state) { this.s('quests/' + id, state); }
  stage(id) { return Math.trunc(this.g('quest_stage/' + id, 0)); }
  set_stage(id, st) { this.s('quest_stage/' + id, st); }
  flag(name) { return this.g('world_domino_flags/' + name); }
  set_flag(name, value) { this.s('world_domino_flags/' + name, value); }

  /** Tăng chỉ số mục rữa (có Nhẫn Chống Ăn Mòn thì giảm 15%). */
  add_rot(n) {
    let v = n;
    if (n > 0 && this.has_item('item_anti_rot_ring')) v *= 0.85;
    this.s('kael_status/rot_corruption', Math.round(this.g('kael_status/rot_corruption', 0) + v));
    GS.hud?.toast($fmt('Mục rữa (Hư Không) %+d  ->  %d', Math.round(v), this.g('kael_status/rot_corruption')));
  }
  add_axis(axis, n) { this.add('moral_axes/' + axis, n); }

  gold() { return Math.trunc(this.g('kael_status/gold', 0)); }
  add_gold(n) { this.add('kael_status/gold', n); GS.hud?.toast($fmt('%+d Vàng', n)); }

  has_codex(id) { return this.data.codex_entries.includes(id); }
  add_codex(id) {
    if (this.has_codex(id)) return;
    this.data.codex_entries.push(id);
    this.codex_added.emit(id);
    if (CODEX[id]) GS.hud?.toast(`Codex mới: ${CODEX[id][1]}  (phím C để xem)`);
  }

  has_item(id) { return this.data.inventory.includes(id); }
  give_item(id, silent = false) {
    if (this.has_item(id)) return;
    this.data.inventory.push(id);
    if (!silent) GS.hud?.toast('Nhận: ' + (ITEM_NAMES[id] ?? id));
  }
  take_item(id) { this.data.inventory.erase(id); }

  // ------------------------------------------------------------ lưu / tải
  has_save() { try { return localStorage.getItem(SAVE_KEY) !== null; } catch { return false; } }
  /** Bản lưu đang có (để menu hiện vùng, giờ, thời gian chơi), hoặc null. */
  peek() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; } }
  save_game() {
    if (this.frozen) return false; // phiên xây dựng / chơi thử không ghi đè bản lưu
    this.data.clock = new Dict({ minutes: GS.minutes, day: GS.day });
    this.data.legacy = new Dict({ items: { ...GS.items }, sword_level: GS.sword_level, wave_level: GS.wave_level, seal_level: GS.seal_level });
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); return true; } catch (e) { console.warn('không lưu được', e); return false; }
  }
  load_game() {
    const p = this.peek();
    if (!p || typeof p !== 'object') return false;
    this.reset();
    merge(this.data, p);
    GS.minutes = this.g('clock/minutes', 360);
    GS.day = this.g('clock/day', 1);
    const lg = p.legacy || {};
    GS.sword_level = lg.sword_level || 0; GS.wave_level = lg.wave_level || 0; GS.seal_level = lg.seal_level || 0;
    for (const k in lg.items || {}) GS.items[k] = lg.items[k];
    moveOldFish();
    return true;
  }
  delete_save() { try { localStorage.removeItem(SAVE_KEY); } catch { /* trình duyệt chặn lưu trữ */ } }
}
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(dst, src) {
  for (const k of Object.keys(src)) if (isObj(dst[k]) && isObj(src[k])) merge(dst[k], src[k]); else dst[k] = Dict.deep(src[k]);
}

export const SaveManager = new SaveManagerClass();
