extends Node
## SaveManager (autoload): toàn bộ biến cốt truyện theo đặc tả SaveManager.json của Prologue, Chương 1, Chương 2.
## Lưu ra user://SaveManager.json tại các mốc (checkpoint). Đọc/ghi bằng đường dẫn "nhóm/khoá".

signal changed(path: String)
signal codex_added(id: String)

const SAVE_PATH := "user://SaveManager.json"

## Tên hiển thị của mục Codex (3 tầng lore) + nội dung tóm tắt
const CODEX := {
	"ORAL_PEACEHAVEN_NURSERY": ["ORAL", "Đồng dao Peacehaven",
		"\"Đêm xuống đóng chặt cửa, đừng nhìn qua khe rèm, Nữ Tu đi gõ cửa, tìm người đổi bình yên...\"\n(Đứa trẻ hát bên giếng nước Làng Peacehaven.)"],
	"RELIC_OLD_WATCHTOWER": ["RELIC", "Ghi chú của lính tuần tra",
		"Mảnh giấy nhàu trên xác lính tuần tra biên giới: \"...Kinh Đô Aurelia ngừng cấp đá sáng và quân nhu cho các tháp canh ngoài Đồng Hoang Triumph. Lửa hiệu tắt từ tháng trước. Không ai tới thay ca.\""],
	"RELIC_LYRA_DIARY": ["RELIC", "Nhật Ký Đẫm Máu",
		"Dòng máu của Lyra mang lời nguyền từ đại chiến 500 năm trước. Nếu không hút sinh lực người sống mỗi đêm, cô sẽ hóa quái vật hoàn toàn, và vòm kết giới che chở Làng Peacehaven khỏi lũ quỷ tàn dư ngoài Rừng Dawnlight sẽ sụp đổ."],
	"ORAL_HARBOR_SUN_AND_TIDE": ["ORAL", "Lời Thề Sun & Tide (lời dân chài)",
		"\"Ngày nào Mặt Trời bị mây đen che khuất, Thủy Triều sẽ dong buồm cứu viện...\" Dân chài Bến Thuyền Gió than: Void-Bound Corsairs chặn tuyến biển quanh Aethelport, còn người trong đất liền chẳng ai nhớ lời thề giữa Solaria và Aethelmark nữa."],
	"RELIC_PLAGUE_TREATISE": ["RELIC", "Hồ Sơ Y Thuật Cổ",
		"Ghi chép về Lúa Mì Kháng Độc có thể kìm hãm sự ăn mòn của Hư Không, được trồng tại Đồi Windswept gần Trấn Dawnlight."],
	"RELIC_VOID_SHARD": ["RELIC", "Mảnh Pha Lê Tím",
		"Nhặt cạnh xác một con hươu bị hút cạn sự sống ngoài Rừng Dawnlight. Thợ rèn Garan nhận ra đó là kim loại Hư Không, thứ rỉ ra từ Vết Nứt Balance, vỡ ra từ một khối pha lê lớn hơn được nuôi bằng sự sống."],
	"RELIC_MAREN_LEDGER": ["RELIC", "Sổ ghi chép của Trưởng làng Maren",
		"Năm cái tên trên bảng thông báo người mất tích, tên nào cũng bị gạch bằng mực đỏ. Dòng cuối: \"Toma, thương nhân từ Trấn Dawnlight — đêm ...\" vẫn chưa bị gạch."],
	"RELIC_LYRA_PAGES": ["RELIC", "Những trang nhật ký rách của Lyra",
		"Ba trang rải rác trong hầm mộ: Lyra là con gái người giữ đền; Maren mang tới khối pha lê đào dưới chân tháp canh đổ; Pha Lê đòi sự sống, và Maren dẫn xuống người lữ hành đầu tiên."],
	"RELIC_KAEL_NAMETAG": ["RELIC", "Thẻ tên kim loại KAEL",
		"Tấm thẻ kim loại nằm cạnh thanh kiếm gãy khi ngươi tỉnh dậy. Khắc một chữ duy nhất: KAEL."],
}

const ITEM_NAMES := {
	"steel_hook":"Lưỡi Câu Thép (câu cá tại ao, hồ và biển)",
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
	# Nhiệm vụ phụ Chương 1 (02b.Nhiem_vu_phu_chuong_1.md)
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
	# Nhiệm vụ chính Chương 1 kéo dài
	"item_void_shard": "Mảnh Pha Lê Tím",
	"item_void_shard_wrapped": "Mảnh Pha Lê Tím (Garan bọc trong vải dầu)",
	"key_crypt_iron": "Chìa Khóa Sắt Khắc Mặt Trời",
}

var data := {}


func _ready() -> void:
	reset()


func reset() -> void:
	data = {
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
			"SQ_01_NIGHT_BONE_STEEL": "LOCKED",
			"SQ_02_01_SUNKEN_BELL": "LOCKED",
			"SQ_02_02_WHALE_OIL_FLAME": "LOCKED",
			"SQ_02_03_WRECK_OF_THE_DAWN": "LOCKED",
			"SQ_02_04_PROMISE_TO_THE_DEEP": "LOCKED",
		},
		"quest_stage": {"MQ_01_ROTTING_PRAYER": 0, "MQ_02_BLIND_LIGHTHOUSE": 0,
			"SQ_02_01_SUNKEN_BELL": 0, "SQ_02_02_WHALE_OIL_FLAME": 0, "SQ_02_03_WRECK_OF_THE_DAWN": 0, "SQ_02_04_PROMISE_TO_THE_DEEP": 0},
		"world_domino_flags": {
			"mq01_outcome": "NONE",
			"mq01_maren_confronted": false,
			"mq02_outcome": "NONE",
			"sq02_01_outcome": "NONE",
			"sq02_02_outcome": "NONE",
			"sq02_03_outcome": "NONE",
			"sq02_04_outcome": "NONE",
			"global_price_multiplier": 1.0,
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
		# Tiến độ từng bước của nhiệm vụ phụ Chương 1 (stage, manh mối, ngày rừng mục rữa...)
		"ch01_side": {"sq01": 0, "sq02": 0, "sq03": 0, "sq04": 0, "clues": [], "rot_day": -1,
			"salve": 0, "forge_lvl": 0, "bram_trade": true},
		"peacehaven_state": {
			"barrier_integrity": 1.0,
			"toma_survived": false,
			"lyra_alive": true,
			"villager_casualty_rate": 0.0,
			"lyra_rot_slow": 0.0,
		},
		"harbor_state": {
			"night_visibility_mult": 1.0,
			"night_ambush_mult": 1.0,
			"hanna_discount": 0.0,
			"fishermen_blinding": false,
			"plague_outbreak": false,
			"refugee_ship": "AT_SEA",
			"wraith_freed": false,
		},
		"codex_entries": [],
		"inventory": [],
		"herbs": 0,
		"clock": {"minutes": 360.0, "day": 1},
		"player_pos": [0, 0],
	}


# ------------------------------------------------------------ truy cập
func g(path: String, def = null):
	var parts := path.split("/")
	var d = data
	for p in parts:
		if typeof(d) != TYPE_DICTIONARY or not d.has(p):
			return def
		d = d[p]
	return d


func s(path: String, value) -> void:
	var parts := path.split("/")
	var d = data
	for i in range(parts.size() - 1):
		if not d.has(parts[i]):
			d[parts[i]] = {}
		d = d[parts[i]]
	d[parts[-1]] = value
	changed.emit(path)


func add(path: String, n) -> void:
	s(path, g(path, 0) + n)


func quest(id: String) -> String:
	return str(g("quests/" + id, "LOCKED"))


func set_quest(id: String, state: String) -> void:
	s("quests/" + id, state)


func stage(id: String) -> int:
	return int(g("quest_stage/" + id, 0))


func set_stage(id: String, st: int) -> void:
	s("quest_stage/" + id, st)


func flag(name: String):
	return g("world_domino_flags/" + name)


func set_flag(name: String, value) -> void:
	s("world_domino_flags/" + name, value)


## Tăng chỉ số mục rữa (có Nhẫn Chống Ăn Mòn thì giảm 15%)
func add_rot(n: int) -> void:
	var v := float(n)
	if n > 0 and has_item("item_anti_rot_ring"):
		v *= 0.85
	s("kael_status/rot_corruption", int(round(float(g("kael_status/rot_corruption", 0)) + v)))
	if GS.hud:
		GS.hud.toast("Mục rữa (Hư Không) %+d  ->  %d" % [int(round(v)), int(g("kael_status/rot_corruption"))])


func add_axis(axis: String, n: int) -> void:
	add("moral_axes/" + axis, n)


func gold() -> int:
	return int(g("kael_status/gold", 0))


func add_gold(n: int) -> void:
	add("kael_status/gold", n)
	if GS.hud:
		GS.hud.toast("%+d Vàng" % n)
	GS.inventory_changed.emit()


func has_codex(id: String) -> bool:
	return id in data["codex_entries"]


func add_codex(id: String) -> void:
	if has_codex(id):
		return
	data["codex_entries"].append(id)
	codex_added.emit(id)
	changed.emit("codex_entries")
	if GS.hud and CODEX.has(id):
		GS.hud.toast("Codex mới [%s]: %s  (phím C để xem)" % [CODEX[id][0], CODEX[id][1]])


func has_item(id: String) -> bool:
	return id in data["inventory"]


func give_item(id: String, silent := false) -> void:
	if has_item(id):
		return
	data["inventory"].append(id)
	changed.emit("inventory")
	if not silent and GS.hud:
		GS.hud.toast("Nhận: " + ITEM_NAMES.get(id, id))


func take_item(id: String) -> void:
	data["inventory"].erase(id)
	changed.emit("inventory")


func price_mult() -> float:
	return float(flag("global_price_multiplier")) * (1.0 - float(g("harbor_state/hanna_discount", 0.0)))


# ------------------------------------------------------------ lưu / tải
func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func save_game() -> void:
	if flag("south_demo")==true: return
	data["clock"] = {"minutes": GS.minutes, "day": GS.day}
	if GS.player:
		data["player_pos"] = [GS.player.global_position.x, GS.player.global_position.y]
	data["legacy"] = {"crystals": GS.crystals, "ash": GS.ash, "items": GS.items, "sword_level": GS.sword_level,
		"wave_level": GS.wave_level, "seal_level": GS.seal_level, "bone_sword": GS.bone_sword}
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data, "  "))
		f.close()


func load_game() -> bool:
	if not has_save():
		return false
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return false
	var parsed = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	reset()
	_merge(data, parsed)
	GS.minutes = float(g("clock/minutes", 360.0))
	GS.day = int(g("clock/day", 1))
	var lg = parsed.get("legacy", {})
	if typeof(lg) == TYPE_DICTIONARY:
		GS.crystals = int(lg.get("crystals", 0))
		GS.ash = int(lg.get("ash", 0))
		GS.sword_level = int(lg.get("sword_level", 0))
		GS.wave_level = int(lg.get("wave_level", 0))
		GS.seal_level = int(lg.get("seal_level", 0))
		GS.bone_sword = bool(lg.get("bone_sword", false))
		var it = lg.get("items", {})
		if typeof(it) == TYPE_DICTIONARY:
			for k in it:
				GS.items[k] = int(it[k])
	GS.is_night = GS._calc_night()
	return true


func _merge(dst: Dictionary, src: Dictionary) -> void:
	for k in src:
		if dst.has(k) and typeof(dst[k]) == TYPE_DICTIONARY and typeof(src[k]) == TYPE_DICTIONARY:
			_merge(dst[k], src[k])
		else:
			dst[k] = src[k]


func delete_save() -> void:
	if flag("south_demo")==true: return
	if has_save():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))
