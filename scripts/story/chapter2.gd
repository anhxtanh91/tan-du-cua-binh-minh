extends Node
## MQ_02_BLIND_LIGHTHOUSE "Chương 2: Ngọn Hải Đăng Mù" + 4 nhiệm vụ phụ SQ_02_01 → SQ_02_04.
## Khóa kịch bản: Lão Orin tra tấn ENTITY_Young_Wraith trên Map_Dawn_Watchtower + con tàu tị nạn; giữ đủ 4 nhiệm vụ phụ.
## Bản đồ: Map_Wind_Harbor (Bến Thuyền Gió, bờ Tây Nam Solaria), Map_Dawn_Watchtower (Tháp Canh Bình Minh, bờ biển
## phía bắc bến), kho ngầm chân đồi tháp canh, Hang Động Ven Biển phía Nam, Bãi Đá Ngầm (xác tàu khi thủy triều rút).
##
## quest_stage/MQ_02_BLIND_LIGHTHOUSE: 0 tới bến  1 lên tháp canh  2 tàu tị nạn, lên đỉnh tháp  3 (sau lựa chọn) tìm phòng lưu trữ  4 xong

const LIGHT := preload("res://scripts/light_source.gd")
const FX := preload("res://scripts/fx.gd")
const THRALL := preload("res://scripts/story/ash_thrall.gd")
const Q := "MQ_02_BLIND_LIGHTHOUSE"
const S1 := "SQ_02_01_SUNKEN_BELL"
const S2 := "SQ_02_02_WHALE_OIL_FLAME"
const S3 := "SQ_02_03_WRECK_OF_THE_DAWN"
const S4 := "SQ_02_04_PROMISE_TO_THE_DEEP"
const CREF := "res://assets/env/cref/"
const ELDER := {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}
const MERCHANT := {"idle": [[21, 37], 1.6, true], "walk": [[38, 39, 40, 41], 6, true]}

var story: Node
var H: Vector2           # Bến Thuyền Gió
var T: Vector2           # Tháp Canh Bình Minh
var R: Vector2           # Bãi Đá Ngầm
var C: Vector2           # Hang Động Ven Biển Nam
var tower_room: Node2D
var top_room: Node2D
var cellar: Node2D
var cave: Node2D
var bram: Node2D
var tide: Node2D
var hanna: Node2D
var doran: Node2D
var lena: Node2D
var aldous: Node2D
var vex: Node2D
var orin: Node2D
var wraith: Node2D
var fishers: Array = []
var refugees: Array = []
var sick: Array = []
var ship_docked: Sprite2D
var ship_wreck: Sprite2D
var beacon: Sprite2D
var beacon_light: Node2D
var corals: Array = []
var cave_corals: Array = []
var _arrived := false
var _scream_night := -1


func q() -> int:
	return SaveManager.stage(Q)


func set_q(s: int) -> void:
	SaveManager.set_stage(Q, s)
	GS.objectives_changed.emit()


func sq(id: String) -> int:
	return SaveManager.stage(id)


func set_sq(id: String, s: int) -> void:
	SaveManager.set_stage(id, s)
	GS.objectives_changed.emit()


func harbor_reached() -> bool:
	return _arrived


func respawn_point() -> Vector2:
	return H + Vector2(60, -10)


func objective() -> String:
	if SaveManager.quest(Q) == "LOCKED":
		return "..."
	match q():
		0:
			return "Chương 2 · Tới Bến Thuyền Gió (bờ Tây Nam, theo đường qua Kinh Đô Aurelia)"
		1:
			if bram_met():
				return "Chương 2 · Leo lên Tháp Canh Bình Minh trên mỏm bờ biển phía tây bắc bến"
			return "Chương 2 · Gặp Trưởng bến cảng Bram ở đầu cầu tàu"
		2:
			return "Chương 2 · Con tàu tị nạn đang lao vào bão sương! Lên đỉnh tháp, quyết định số phận ngọn hải đăng"
		3:
			return "Chương 2 · Lục soát phòng lưu trữ đổ nát trong tháp canh"
		_:
			return "Chương 2 · Hoàn thành — Chương 3 (Đồi Windswept) sẽ có ở bản sau"


func bram_met() -> bool:
	return bool(SaveManager.g("harbor_state/bram_met", false))


func side_objective() -> String:
	var t := ""
	match SaveManager.quest(S1):
		"ACTIVE":
			t += "\nPhụ · Tiếng Chuông Dưới Lòng Biển: " + ("tìm La Bàn Hắc Thiết ở xác tàu, Bãi Đá Ngầm (thủy triều rút 12:00–18:00)" if sq(S1) == 1 else "mang Nhật Ký Hải Trình về cho lão Tide")
	match SaveManager.quest(S2):
		"ACTIVE":
			t += "\nPhụ · Ngọn Lửa Trong Đèn Dầu: " + ("xuống kho ngầm chân đồi Tháp Canh lấy dầu đèn" if sq(S2) == 1 else "quay lại gặp Hanna")
	match SaveManager.quest(S3):
		"ACTIVE":
			t += "\nPhụ · Mảnh Vỡ Con Tàu Đắm: " + ["", "lấy hộp chì ở Hang Động Ven Biển phía Nam", "quay lại chòi của Doran", "đưa Sổ Điểm Danh cho Trưởng bến Bram"][clampi(sq(S3), 0, 3)]
	match SaveManager.quest(S4):
		"ACTIVE":
			t += "\nPhụ · Lời Hứa Với Biển Sâu: " + ("tìm Mặt Dây Chuyền San Hô Trắng ở bãi đá chân tháp canh" if sq(S4) == 1 else "quay về bến, Tu sĩ Aldous... ở con hẻm tối sau tiệm đèn")
	return t


# ------------------------------------------------------------ dựng
func build() -> void:
	H = story.place_pos("Bến Thuyền Gió")
	T = story.place_pos("Tháp Canh Bình Minh")
	R = story.place_pos("Bãi Đá Ngầm")
	C = story.place_pos("Hang Động Ven Biển Nam")
	_build_harbor()
	_build_tower()
	_build_cellar()
	_build_cave()
	_build_reef()
	GS.phase_changed.connect(func(_n): _refresh())
	_refresh()


func _house(tex: String, p: Vector2, tint := Color.WHITE, sc := 1.0) -> void:
	var sp: Sprite2D = story.sprite(tex, p, sc, tint)
	var w := sp.texture.get_width() * sc * 0.86
	var d := sp.texture.get_height() * sc * 0.36
	story.block(Rect2(p.x - w / 2, p.y - d, w, d - 2))


func _build_harbor() -> void:
	# nhà: văn phòng bến cảng (Bram), tiệm đèn lồng (Hanna), nhà kho, chòi gỗ từ xác tàu (Doran)
	_house("res://assets/env/bld_house.png", H + Vector2(150, -70))
	_house("res://assets/env/bld_cottage.png", H + Vector2(300, -40))
	_house("res://assets/env/bld_cottage.png", H + Vector2(170, 190), Color(0.72, 0.62, 0.55), 0.8)
	story.sprite("res://assets/interior/wreck.png", H + Vector2(212, 214), 0.7, Color(0.8, 0.7, 0.6))
	var bi := 1
	for p in [H + Vector2(-40, -60), H + Vector2(60, 140), H + Vector2(250, 40)]:
		story.sprite(CREF + "barrel%d.png" % bi, p)
		bi += 1
	story.sprite(CREF + "crates1.png", H + Vector2(-30, 60))
	story.sprite(CREF + "cargo.png", H + Vector2(30, 40))
	for p in [H + Vector2(-70, 20), H + Vector2(300, 10), H + Vector2(110, 120)]:
		story.sprite(CREF + "lamp2.png", p)
		var l := LIGHT.new()
		l.radius = 70.0
		l.color = Color(1, 0.8, 0.5)
		l.position = p + Vector2(0, -30)
		story.main.add_child(l)
	# thuyền đậu bên cầu tàu
	story.sprite(CREF + "boat.png", H + Vector2(-190, 120), 0.8)
	ship_docked = story.sprite(CREF + "boat.png", H + Vector2(-260, 10), 1.1, Color(0.75, 0.75, 0.8))
	ship_docked.visible = false
	# người
	bram = story.npc("Trưởng bến cảng Bram", MERCHANT, H + Vector2(-40, 30), _talk_bram, Color(0.75, 0.85, 1.0))
	tide = story.npc_tex("Lão ngư dân Tide", CREF + "oldman.png", H + Vector2(-150, 40), _talk_tide, Color(0.85, 0.85, 0.95))
	hanna = story.npc_tex("Thợ làm đèn Hanna", CREF + "lady.png", H + Vector2(300, -16), _talk_hanna)
	doran = story.npc_tex("Lão Doran", CREF + "lord.png", H + Vector2(150, 206), _talk_doran, Color(0.85, 0.7, 0.65))
	lena = story.npc_tex("Người mẹ Lena", CREF + "noble.png", T + Vector2(-160, 160), _talk_lena, Color(0.35, 0.33, 0.4))
	lena.face = -1.0
	aldous = story.npc_tex("Tu sĩ Aldous", CREF + "mage.png", H + Vector2(234, -46), _talk_aldous, Color(0.9, 0.8, 0.8))
	aldous.active = false
	for i in range(2):
		var f: Node2D = story.npc_tex("Dân chài", CREF + ["porter.png", "walker.png"][i], H + Vector2(-20 + i * 70, 110 + i * 10), _talk_fisher)
		fishers.append(f)
	for i in range(3):
		var r: Node2D = story.npc_tex("Người tị nạn", CREF + ["shopper.png", "boy1.png", "grandma.png"][i], H + Vector2(70 + i * 26, -10 + (i % 2) * 14), _talk_refugee, Color(0.8, 0.8, 0.85))
		refugees.append(r)
	for i in range(3):
		var s: Node2D = story.npc_tex("Người bệnh", CREF + ["walker.png", "porter.png", "kid.png"][i], H + Vector2(-80 + i * 30, -100 + i * 8), func():
			story.say([["Người bệnh", "(Ho ra máu đen. Những vệt mạch tím loang trên cổ.) ...tránh xa ta... Hư Không..."]]), Color(0.6, 0.75, 0.6))
		s.active = false
		sick.append(s)
	# hẻm tối sau tiệm đèn
	story.spot(H + Vector2(234, -60), func(): return "", func(): pass)


func _build_tower() -> void:
	# cửa tháp
	story.spot(T + Vector2(0, 8), func(): return "Vào Tháp Canh Bình Minh" if SaveManager.quest(Q) != "LOCKED" else "", _enter_tower, 30.0)
	# kho ngầm chân đồi
	var cv = story.sprite("res://assets/world/cave.png", T + Vector2(130, 150), 0.7, Color(0.7, 0.75, 0.8))
	story.block(Rect2(cv.position + Vector2(-22, -14), Vector2(44, 10)))
	story.spot(T + Vector2(130, 158), func(): return "Xuống kho ngầm" if SaveManager.quest(S2) == "ACTIVE" and sq(S2) == 1 else "", func():
		story.go(cellar.rect.position + Vector2(50, 200)), 30.0)
	# bãi đá chân tháp: mặt dây chuyền
	var pp := T + Vector2(-150, 90)
	var pend: Sprite2D = story.sprite("res://assets/interior/pendant.png", pp)
	var pl := LIGHT.new()
	pl.radius = 22.0
	pl.color = Color(0.9, 0.95, 1.0)
	pl.night_only = false
	pl.base_energy = 0.6
	pl.position = pp + Vector2(0, -4)
	story.main.add_child(pl)
	story.spot(pp, func(): return "Nhặt mặt dây chuyền san hô" if SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 1 else "", func():
		pend.visible = false
		pl.visible = false
		SaveManager.give_item("item_white_coral_pendant")
		set_sq(S4, 2)
		_refresh()
		story.say([["", "Một mặt dây chuyền san hô trắng mắc kẹt giữa hai tảng đá. Mặt sau khắc nguệch ngoạc: \"Gửi mẹ\"."]]), 24.0)
	# phòng trong tháp
	tower_room = story.make_room("Map_Dawn_Watchtower", "Tháp Canh Bình Minh", Vector2(520, 340), "floor_stone", "wall_stone")
	tower_room.ambient = Color(0.62, 0.6, 0.72, 1)
	var o: Vector2 = tower_room.rect.position
	tower_room.prop("cage", o + Vector2(170, 150))
	for x in [150.0, 192.0]:
		tower_room.prop("chains", o + Vector2(x, 112), false)
	wraith = story.npc("Bóng Ma Non", {"idle": [[13, 14, 15, 14], 4, true]}, o + Vector2(170, 144), _talk_wraith, Color(0.7, 0.95, 1.0, 0.85))
	wraith.frames_dir = "res://assets/monsters"
	wraith.frames_offset = Vector2(-21, -30)
	wraith.sprite_scale = 0.8
	wraith.solid = false
	orin = story.npc("Lão gác tháp Orin", ELDER, o + Vector2(240, 180), _talk_orin, Color(0.85, 0.82, 0.9))
	orin.face = -1.0
	tower_room.light(o + Vector2(240, 120), 90, Color(1, 0.8, 0.55), 0.7, 0.15)
	tower_room.prop("brazier", o + Vector2(290, 120))
	# phòng lưu trữ đổ nát (đông)
	for x in [380.0, 430.0, 480.0]:
		tower_room.wall_prop("bookshelf", o.x + x)
	tower_room.prop("table", o + Vector2(430, 120))
	tower_room.prop("res://assets/env/rock2.png", o + Vector2(470, 220))
	tower_room.prop("res://assets/env/crates.png", o + Vector2(380, 240))
	tower_room.light(o + Vector2(430, 90), 70, Color(0.8, 0.85, 1.0), 0.6, 0.05)
	story.spot(o + Vector2(430, 136), func(): return "Lục soát hồ sơ cũ" if q() >= 3 and not SaveManager.has_codex("RELIC_PLAGUE_TREATISE") else "", _find_treatise, 30.0)
	tower_room.prop("stairs", o + Vector2(470, 60), false)
	story.spot(o + Vector2(470, 50), func(): return "Lên đỉnh tháp" if q() >= 2 else "", func():
		story.go(top_room.rect.position + Vector2(130, 170)), 30.0)
	story.spot(o + Vector2(260, 332), func(): return "Ra ngoài", func(): story.go(T + Vector2(0, 26)), 34.0)
	# đỉnh tháp: ngọn hải đăng
	top_room = story.make_room("Map_Dawn_Watchtower_Top", "Đỉnh Tháp Canh Bình Minh", Vector2(260, 200), "floor_stone", "wall_stone")
	top_room.ambient = Color(0.45, 0.48, 0.6, 1)
	var to: Vector2 = top_room.rect.position
	beacon = top_room.prop("brazier", to + Vector2(130, 90), true, 1.6)
	beacon_light = top_room.light(to + Vector2(130, 50), 160, Color(1.0, 0.75, 0.4), 1.6, 0.2)
	beacon_light.visible = false
	top_room.decals.append([Rect2(to.x, to.y, 260, 18), Color(0.3, 0.4, 0.55, 0.5)])
	story.spot(to + Vector2(130, 104), func(): return "Ngọn hải đăng" if q() == 2 else "", _beacon_choice, 40.0)
	story.spot(to + Vector2(130, 192), func(): return "Xuống tầng dưới", func():
		story.go(tower_room.rect.position + Vector2(460, 80)), 34.0)


func _build_cellar() -> void:
	cellar = story.make_room("Map_Watchtower_Cellar", "Kho ngầm chân đồi Tháp Canh", Vector2(360, 240), "floor_cave", "wall_crypt")
	cellar.ambient = Color(0.35, 0.4, 0.5, 1)
	var o: Vector2 = cellar.rect.position
	for i in range(6):
		cellar.prop("barrel_blue", o + Vector2(170 + (i % 3) * 30, 70 + (i / 3) * 34))
	cellar.light(o + Vector2(200, 80), 110, Color(0.45, 0.8, 1.0), 1.0, 0.2)
	cellar.prop("res://assets/env/crates.png", o + Vector2(300, 190))
	vex = story.npc_tex("Tên buôn lậu Vex", CREF + "ranger.png", o + Vector2(250, 150), _talk_vex, Color(0.6, 0.6, 0.7))
	story.spot(o + Vector2(50, 226), func(): return "Ra ngoài", func(): story.go(T + Vector2(130, 176)), 34.0)


func _build_cave() -> void:
	story.spot(C + Vector2(0, 8), func(): return "Vào Hang Động Ven Biển" if SaveManager.quest(S3) == "ACTIVE" else "", func():
		story.go(cave.rect.position + Vector2(60, 270)), 30.0)
	cave = story.make_room("Map_South_Sea_Cave", "Hang Động Ven Biển phía Nam", Vector2(520, 300), "floor_cave", "wall_crypt")
	cave.ambient = Color(0.4, 0.5, 0.6, 1)
	var o: Vector2 = cave.rect.position
	cave.decals.append([Rect2(o.x + 300, o.y + 180, 220, 120), Color(0.15, 0.3, 0.45, 0.7)])
	cave.prop("wreck", o + Vector2(330, 160), true, 1.4)
	cave.prop("lead_box", o + Vector2(400, 190), false)
	cave.light(o + Vector2(330, 120), 120, Color(0.6, 0.85, 1.0), 0.8, 0.1)
	story.spot(o + Vector2(400, 200), func(): return "Mở hộp chì" if SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 1 else "", _open_lead_box, 30.0)
	story.spot(o + Vector2(60, 292), func(): return "Ra ngoài", func(): story.go(C + Vector2(0, 30)), 34.0)


func _build_reef() -> void:
	story.sprite("res://assets/interior/wreck.png", R + Vector2(-40, 0), 1.0)
	story.sprite("res://assets/interior/iron_chest.png", R + Vector2(10, 14))
	story.spot(R + Vector2(10, 22), func(): return "Mở hòm sắt" if SaveManager.quest(S1) == "ACTIVE" and sq(S1) == 1 else "", _open_reef_chest, 26.0)
	story.spot(R + Vector2(90, -40), func(): return "Ngồi chờ thủy triều rút" if SaveManager.quest(S1) == "ACTIVE" and sq(S1) == 1 and not _low_tide() else "", func():
		await story.fade(1.0, 0.5)
		GS.skip_to_hour(12.0)
		await story.fade(0.0, 0.6)
		GS.hud.toast("12:00. Nước rút, xác tàu lộ ra giữa bãi đá."), 40.0)
	ship_wreck = story.sprite(CREF + "boat.png", R + Vector2(-180, 60), 1.0, Color(0.45, 0.4, 0.4))
	ship_wreck.rotation = 0.5
	ship_wreck.visible = false


static func _low_tide() -> bool:
	return GS.in_hours(12.0, 18.0)


# ------------------------------------------------------------ vòng lặp
func _process(_delta: float) -> void:
	if story == null or GS.player == null or SaveManager.quest(Q) == "LOCKED":
		return
	var pp: Vector2 = GS.player.global_position
	if not _arrived and story.current_room == null and pp.distance_to(H) < 320.0 and not story.cutscene:
		_arrive()
	# còi báo động rợn người mỗi đêm (tiếng thét Bóng Ma)
	if q() < 3 and GS.is_night and _scream_night != GS.night_count and pp.distance_to(H) < 900.0 and story.current_room == null:
		_scream_night = GS.night_count
		GS.hud.toast("Từ tháp canh phía tây bắc vọng xuống một tiếng thét rợn người, như còi báo động...")
	# quái san hô ở xác tàu khi thủy triều rút
	if SaveManager.quest(S1) == "ACTIVE" and sq(S1) == 1 and corals.is_empty() and pp.distance_to(R) < 260.0 and _low_tide():
		for i in range(3):
			var e := THRALL.new()
			e.kind = "coral"
			e.position = R + Vector2(-60 + i * 50, 30 + (i % 2) * 20)
			story.ysort.add_child(e)
			corals.append(e)
		GS.hud.toast("Quái san hô trồi lên từ bãi đá!")


func _refresh() -> void:
	if bram == null:
		return
	var o: String = str(SaveManager.flag("mq02_outcome"))
	var started := SaveManager.quest(Q) != "LOCKED"
	for n in [bram, tide, hanna, doran, lena] + fishers:
		n.active = started
	tide.active = started and SaveManager.flag("sq02_01_outcome") != "EXPOSED_CAPTAIN"
	doran.active = started and SaveManager.flag("sq02_03_outcome") != "RETURNED_MANIFEST_PUBLIC"
	hanna.active = started
	aldous.active = started and SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 2
	for r in refugees:
		r.active = started
	for s in sick:
		s.active = o == "KEPT_TORTURE_BEACON"
	ship_docked.visible = o in ["KEPT_TORTURE_BEACON", "BURNED_OWN_ARM_FUEL"]
	ship_wreck.visible = o == "FREED_WRAITH"
	wraith.active = not bool(SaveManager.g("harbor_state/wraith_freed", false))
	beacon_light.visible = o == "BURNED_OWN_ARM_FUEL"


# ------------------------------------------------------------ MQ_02
func begin() -> void:
	SaveManager.s("kael_status/current_chapter", 2)
	SaveManager.set_quest(Q, "ACTIVE")
	set_q(0)
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		SaveManager.set_flag("global_price_multiplier", float(SaveManager.flag("global_price_multiplier")) + 0.05)
	_refresh()
	await story.title_card("Chương 2: Ngọn Hải Đăng Mù", "Lời đồn từ bờ biển Tây Nam: ngọn hải đăng ở Bến Thuyền Gió đã tắt, và mỗi đêm có tiếng thét như còi báo động.", 2.6)
	GS.hud.toast("Mục tiêu mới: tới Bến Thuyền Gió (bờ Tây Nam, qua Kinh Đô Aurelia). Nhấn M xem bản đồ.")
	story.checkpoint("")


func on_loaded() -> void:
	_arrived = SaveManager.quest(Q) != "LOCKED" and q() >= 1
	_refresh()


func _arrive() -> void:
	_arrived = true
	if q() == 0:
		set_q(1)
	story.lock(true)
	await story.title_card("Bến Thuyền Gió", "Cảng nhỏ phía Tây Nam Vương Quốc Solaria · chìm trong sương mù", 1.6)
	story.lock(false)
	story.checkpoint("")


func _talk_bram() -> void:
	if SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 3:
		_sq3_public()
		return
	if not bram_met():
		SaveManager.s("harbor_state/bram_met", true)
		var lines := [
			["Trưởng bến cảng Bram", "Thẻ tên... KAEL? Phải ngươi không? Có người nói một kẻ mang thẻ tên đó đi về phía này."],
		]
		if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
			lines.append(["Trưởng bến cảng Bram", "Dân Peacehaven chạy nạn tới đây kể ngươi đã đập vỡ kết giới của họ. Ta không phán xét. Ta chỉ cần một người không sợ chết."])
		lines.append(["Trưởng bến cảng Bram", "Ngọn hải đăng trên Tháp Canh Bình Minh tắt lịm cả tháng nay. Đêm nào cũng có tiếng còi rợn người vọng xuống."])
		lines.append(["Trưởng bến cảng Bram", "Leo lên đó xem lão Orin làm trò gì. Tháp ở mỏm đá phía tây bắc bến, theo con đường mòn ven biển."])
		await story.say(lines)
		GS.objectives_changed.emit()
		return
	if q() <= 1:
		story.say([["Trưởng bến cảng Bram", "Tháp canh ở mỏm đá phía tây bắc. Đi đi."]])
	else:
		match str(SaveManager.flag("mq02_outcome")):
			"FREED_WRAITH":
				story.say([["Trưởng bến cảng Bram", "Con tàu vỡ nát ngoài bãi đá ngầm. Bọn ta vớt được ba người. Ba người."]])
			"KEPT_TORTURE_BEACON":
				story.say([["Trưởng bến cảng Bram", "Tàu cập bến an toàn... rồi dịch bệnh lan khắp cảng. Mạch tím trên cổ họ, giống hệt tay ngươi."]])
			"BURNED_OWN_ARM_FUEL":
				story.say([["Trưởng bến cảng Bram", "Ngọn hải đăng sáng lại rồi. Ta thấy ngươi đứng trên đỉnh tháp, tay bốc cháy... Cảm ơn."]])
			_:
				story.say([["Trưởng bến cảng Bram", "Nhanh lên!"]])


func _talk_fisher() -> void:
	SaveManager.add_codex("ORAL_HARBOR_SUN_AND_TIDE")
	story.say([
		["Dân chài", "Tàu bè giờ không dám ra khơi xa. Void-Bound Corsairs chặn hết tuyến biển quanh Aethelport. Toàn người cả, bị thứ gì đó làm cho mục ruỗng."],
		["Dân chài", "Ông nội ta hay nhắc câu cũ: \"Ngày nào Mặt Trời bị mây đen che khuất, Thủy Triều sẽ dong buồm cứu viện. Ngày nào Thủy Triều vỡ đê, Mặt Trời sẽ tuốt kiếm xuôi Nam.\""],
		["Dân chài", "Lời thề Solaria với Aethelmark đấy. Giờ người trong đất liền chẳng còn ai mặn mà cứu tàu tị nạn ngoài biển nữa."],
	])


func _talk_refugee() -> void:
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		story.say([["Người tị nạn Peacehaven", "(Nhìn thấy thẻ tên trên thắt lưng ngươi, bà ta lùi lại.) KAEL... Ngươi là kẻ đã đập vỡ kết giới! Con ta... con ta đã..."]])
	else:
		story.say([["Người tị nạn", "Bọn ta trôi dạt từ vùng biển Tây. Sương ngoài đó có độc... ai hít phải lâu đều ho ra máu đen."]])


func _enter_tower() -> void:
	await story.go(tower_room.rect.position + Vector2(260, 310))
	if q() == 1:
		_orin_scene()


func _orin_scene() -> void:
	story.lock(true)
	await story.say([
		["", "Giữa tầng tháp, một chiếc lồng kính khuếch đại âm thanh. Bên trong, một Bóng Ma Non bị xích bằng những sợi xích Hắc Thiết, quằn quại."],
		["", "Một lão già mù gõ cây gậy sắt vào thành lồng. Bóng Ma rít lên, tiếng thét dội khắp tòa tháp, xuyên qua mái, vọng xuống biển."],
		["Lão gác tháp Orin", "Ai đó? ...Bước chân lạ. Không phải người của Bram."],
		["Lão gác tháp Orin", "Đừng nhìn ta như thế. Ta mù, nhưng ta biết ngươi đang nhìn."],
		["Lão gác tháp Orin", "Mấy chục năm trước, Kinh Đô Aurelia và đám quý tộc Aethelport cắt ngân sách bảo trì tháp canh. Rồi Khaz-Rûn mất mỏ, không còn Đá Photonic để đốt lửa hiệu."],
		["Lão gác tháp Orin", "Không có lửa thì phải có tiếng. Tiếng thét của nó dẫn tàu tránh đá ngầm, tránh lũ Corsairs. Một linh hồn đổi lấy hàng trăm mạng sống."],
	])
	set_q(2)
	story.shake(1.5, 0.6)
	await story.say([
		["", "Chuông báo vang lên dồn dập dưới bến. Qua khe tường, một con tàu chở đầy dân tị nạn đang lao thẳng vào cảng trong cơn bão sương."],
		["Lão gác tháp Orin", "Tàu chạy trốn khỏi Corsairs... từ rìa Đồng Hoang Triumph. Nếu tiếng thét tắt bây giờ, nó sẽ đâm vào bãi đá ngầm."],
		["Lão gác tháp Orin", "Lên đỉnh tháp. Ngọn hải đăng ở đó. Quyết định đi, kẻ lạ."],
	])
	story.lock(false)


func _talk_orin() -> void:
	if q() == 2:
		story.say([["Lão gác tháp Orin", "Đỉnh tháp! Cầu thang góc đông bắc!"]])
	elif q() >= 3:
		story.say([["Lão gác tháp Orin", "Phòng lưu trữ phía đông... ngày xưa tháp này có cả thầy thuốc. Có khi còn thứ gì dùng được cho cánh tay ngươi."]])
	else:
		_orin_scene()


func _talk_wraith() -> void:
	story.say([["Bóng Ma Non", "(Nó áp gương mặt mờ đục lên thành kính. Không có tiếng nào thoát ra, ngoài tiếng thét.)"]])


func _beacon_choice() -> void:
	story.lock(true)
	await story.say([["", "Gió bão quất vào đỉnh tháp. Ngọn hải đăng lạnh tanh. Dưới chân, tiếng thét của Bóng Ma vẫn dội lên từng hồi. Ngoài khơi, ánh đèn con tàu chao đảo trong sương."]])
	var c: int = await story.choose("NGỌN HẢI ĐĂNG MÙ", "Con tàu tị nạn sẽ cập bến hay đâm vào đá ngầm tùy vào ngươi.", [
		"Giải thoát Bóng Ma Non và tắt còi báo động",
		"Giữ nguyên còi báo động bằng tiếng thét Bóng Ma",
		"Đốt dịch đen từ mảnh vỡ trên tay trái để thắp sáng ngọn hải đăng",
	])
	match c:
		0:
			SaveManager.add_axis("light_zeal", 2)
			SaveManager.add_axis("chaos_index", 2)
			SaveManager.set_flag("mq02_outcome", "FREED_WRAITH")
			SaveManager.s("harbor_state/wraith_freed", true)
			SaveManager.s("harbor_state/refugee_ship", "WRECKED")
			await story.say([
				["", "Ngươi chặt đứt xích Hắc Thiết. Bóng Ma Non lơ lửng một khắc, rồi tan vào gió như một tiếng thở dài."],
				["", "Tiếng còi tắt. Ngoài khơi, con tàu mất phương hướng, chao nghiêng... rồi vỡ nát trên bãi đá ngầm."],
			])
		1:
			SaveManager.add_axis("human_sacrifice", 2)
			SaveManager.add_axis("void_corruption", 2)
			SaveManager.set_flag("mq02_outcome", "KEPT_TORTURE_BEACON")
			SaveManager.s("harbor_state/plague_outbreak", true)
			SaveManager.s("harbor_state/refugee_ship", "DOCKED_PLAGUE")
			await story.say([
				["", "Ngươi đứng yên. Tiếng thét tiếp tục dẫn đường. Con tàu lách qua bãi đá, cập bến an toàn."],
				["", "Nhưng hành khách bước xuống mang theo mầm bệnh Hư Không. Đến sáng, cơn ho máu đen đã lan khắp cảng."],
			])
		2:
			SaveManager.add_axis("light_zeal", 1)
			SaveManager.add_rot(15)
			SaveManager.set_flag("mq02_outcome", "BURNED_OWN_ARM_FUEL")
			SaveManager.s("harbor_state/wraith_freed", true)
			SaveManager.s("harbor_state/refugee_ship", "DOCKED")
			beacon_light.visible = true
			story.flash(Color(1, 0.6, 0.2, 0.9), 1.0)
			story.shake(2.0, 1.0)
			await story.say([
				["", "Ngươi xé lớp băng, ép mảnh Hắc Thiết vào lòng ngọn đèn. Dịch đen sôi lên, bén lửa. Ngọn hải đăng bùng sáng."],
				["", "Cánh tay trái bỏng rộp tới khuỷu. Con tàu cập bến an toàn. Dưới tầng tháp, Orin mở lồng: Bóng Ma Non bay ra biển."],
			])
	set_q(3)
	_refresh()
	story.lock(false)
	story.checkpoint("")
	GS.hud.toast("Orin: \"Phòng lưu trữ phía đông... có thể còn thứ gì đó cho cánh tay ngươi.\"")


func _find_treatise() -> void:
	SaveManager.give_item("item_plague_treatise", true)
	SaveManager.add_codex("RELIC_PLAGUE_TREATISE")
	await story.say([
		["Hồ Sơ Y Thuật Cổ", "Một tập giấy da mốc meo, con dấu của y sư tháp canh 200 năm trước:"],
		["Hồ Sơ Y Thuật Cổ", "\"...Lúa Mì Kháng Độc, trồng trên sườn Đồi Windswept gần Trấn Dawnlight, có thể kìm hãm sự ăn mòn của Hư Không trên da thịt người sống...\""],
		["Kael", "Đồi Windswept. (Ngươi nhìn cánh tay trái.) Có lẽ đó là hướng tiếp theo."],
	])
	SaveManager.set_quest(Q, "DONE")
	set_q(4)
	story.checkpoint("Chương 2 hoàn thành. Đã lưu.")
	story.title_card("Hết Chương 2", "Chương 3 (Đồi Windswept · Lúa Mì Kháng Độc) sẽ có ở bản sau. Bạn vẫn có thể làm nốt nhiệm vụ phụ ở Bến Thuyền Gió.", 3.0)


# ------------------------------------------------------------ SQ_02_01 Tiếng Chuông Dưới Lòng Biển
func _talk_tide() -> void:
	match SaveManager.quest(S1):
		"LOCKED":
			await story.say([
				["Lão ngư dân Tide", "(Lão giơ cánh tay cụt lên chào.) Ngươi có đôi chân trẻ. Giúp lão già này một việc."],
				["Lão ngư dân Tide", "Ngoài Bãi Đá Ngầm, phía bắc, có xác con tàu cũ của lão. Trong hòm sắt có chiếc La Bàn Hắc Thiết. Chỉ lấy được khi thủy triều rút, khoảng giữa trưa tới chiều."],
				["Lão ngư dân Tide", "Coi chừng lũ quái san hô. Chúng làm tổ trong xác tàu."],
			])
			SaveManager.set_quest(S1, "ACTIVE")
			set_sq(S1, 1)
		"ACTIVE":
			if sq(S1) == 2:
				_sq1_choice()
			else:
				story.say([["Lão ngư dân Tide", "Bãi Đá Ngầm ở phía bắc, dưới chân tháp canh. Thủy triều rút từ 12:00 tới 18:00."]])
		_:
			story.say([["Lão ngư dân Tide", "...Biển lấy đi những gì nó muốn."]])


func _open_reef_chest() -> void:
	if not _low_tide():
		story.say([["", "Nước đang lên, xác tàu chìm dưới sóng. Quay lại khi thủy triều rút (12:00–18:00)."]])
		return
	for e in corals:
		if is_instance_valid(e) and not e.dead:
			GS.hud.toast("Quái san hô vẫn còn bám quanh hòm sắt!")
			return
	SaveManager.give_item("item_iron_compass")
	SaveManager.give_item("item_voyage_log")
	set_sq(S1, 2)
	await story.say([
		["", "Trong hòm sắt: La Bàn Hắc Thiết, và một cuốn Nhật Ký Hải Trình thấm nước."],
		["Nhật Ký Hải Trình", "\"Ngày thứ ba bị lũ quái bám đuôi. Thuyền quá nặng. Ta đã trói sáu đứa trẻ nhất vào mỏ neo, thả xuống biển cho nhẹ thuyền và đánh lạc hướng chúng. Ta sống. Xin biển tha thứ.\" — Thuyền trưởng Tide"],
	])


func _sq1_choice() -> void:
	await story.say([["Lão ngư dân Tide", "La bàn của lão! ...Còn cuốn sổ kia... ngươi đọc rồi à?"]])
	var c: int = await story.choose("TIẾNG CHUÔNG DƯỚI LÒNG BIỂN", "Gia đình sáu thủy thủ trẻ vẫn sống ở Bến Thuyền Gió.", [
		"Công bố nhật ký trước gia đình nạn nhân",
		"Đốt nhật ký, giữ bí mật cho lão Tide",
	])
	SaveManager.take_item("item_voyage_log")
	SaveManager.take_item("item_iron_compass")
	if c == 0:
		SaveManager.set_flag("sq02_01_outcome", "EXPOSED_CAPTAIN")
		SaveManager.give_item("item_silver_hook")
		await story.say([["", "Cả bến lặng đi khi ngươi đọc to từng dòng. Đến chiều, lão Tide bị thả trôi bè ra khơi. Một người mẹ dúi vào tay ngươi chiếc Móc Câu Bạc của con trai bà."]])
	else:
		SaveManager.set_flag("sq02_01_outcome", "COVERED_CAPTAIN")
		SaveManager.add_gold(220)
		SaveManager.give_item("item_west_treasure_map")
		await story.say([["Lão ngư dân Tide", "(Lão nhìn cuốn sổ cháy thành tro.) Ngươi là người hiểu chuyện. Cầm lấy: 220 Vàng, và tấm bản đồ kho báu bờ Tây này."]])
	SaveManager.set_quest(S1, "DONE")
	set_sq(S1, 3)
	_refresh()


# ------------------------------------------------------------ SQ_02_02 Ngọn Lửa Trong Đèn Dầu Cá Voi
func _talk_hanna() -> void:
	match SaveManager.quest(S2):
		"LOCKED":
			await story.say([
				["Thợ làm đèn Hanna", "Đèn lồng đây! ...À, hết dầu rồi. Lão Orin vẫn gửi dầu xuống kho ngầm dưới chân đồi tháp canh cho ta."],
				["Thợ làm đèn Hanna", "Thứ dầu xanh lam, cháy sáng lắm, quái vật thấy là tránh xa. Ngươi lấy giúp ta một thùng được không?"],
			])
			SaveManager.set_quest(S2, "ACTIVE")
			set_sq(S2, 1)
		"ACTIVE":
			if sq(S2) == 2:
				_sq2_finish()
			else:
				story.say([["Thợ làm đèn Hanna", "Kho ngầm ở chân đồi, ngay dưới Tháp Canh Bình Minh."]])
		_:
			if SaveManager.flag("sq02_02_outcome") == "DESTROYED_TAINTED_OIL":
				story.say([["Thợ làm đèn Hanna", "(Tiệm đã đóng cửa. Cô ngồi một mình giữa những chiếc đèn tắt.)"]])
			else:
				story.say([["Thợ làm đèn Hanna", "Đèn sáng cả cảng! Với ngươi, giảm giá 30% mọi thứ."]])


func _talk_vex() -> void:
	if SaveManager.quest(S2) != "ACTIVE" or sq(S2) != 1:
		story.say([["Tên buôn lậu Vex", "Biến."]])
		return
	await story.say([
		["Tên buôn lậu Vex", "Ồ, khách của Hanna à? Lấy đi, lấy đi. Nhưng để ta nói cho ngươi biết ngươi đang cầm cái gì."],
		["Tên buôn lậu Vex", "Thứ dầu xanh lam phát quang đó không phải dầu cá voi. Là dịch tủy chiết từ xác người chết vì Dịch Hư Không. Orin mua xác, ta chưng cất."],
		["Tên buôn lậu Vex", "Đốt lên thì quái tránh xa, đúng. Còn ai hít khói lâu ngày thì mù dần, rồi phổi thối rữa. Dân chài cả bến đang hít mỗi đêm. Hà hà."],
	])
	var c: int = await story.choose("NGỌN LỬA TRONG ĐÈN DẦU", "Hàng thùng dầu xanh lam phát sáng lờ mờ.", [
		"Đổ bỏ dầu độc và báo cho Hanna",
		"Giữ bí mật, mang dầu về giao cho Hanna",
	])
	if c == 0:
		SaveManager.s("harbor_state/sq02_02_choice", "DESTROY")
		await story.say([["", "Ngươi đạp đổ từng thùng. Dầu xanh loang ra sàn đá rồi tắt dần. Vex chửi rủa, chuồn mất qua lối sau."]])
	else:
		SaveManager.s("harbor_state/sq02_02_choice", "DELIVER")
		SaveManager.give_item("item_tainted_oil")
		await story.say([["Tên buôn lậu Vex", "Khôn đấy. Ai cũng phải sống mà."]])
	vex.active = false
	set_sq(S2, 2)


func _sq2_finish() -> void:
	if str(SaveManager.g("harbor_state/sq02_02_choice", "")) == "DESTROY":
		SaveManager.set_flag("sq02_02_outcome", "DESTROYED_TAINTED_OIL")
		SaveManager.s("harbor_state/night_visibility_mult", 0.8)
		SaveManager.give_item("item_old_bronze_lantern")
		await story.say([
			["Thợ làm đèn Hanna", "Xác người...? Ta đã bán thứ đó cho cả bến... (Cô run rẩy.) Ta sẽ đóng cửa tiệm. Vĩnh viễn."],
			["Thợ làm đèn Hanna", "Cầm lấy chiếc Đèn Lồng Đồng Cổ này. Nó đốt dầu thật."],
			["Hệ thống", "Ban đêm ở cảng tối hơn 20%, nhưng dân chài sẽ không bị mù."],
		])
	else:
		SaveManager.set_flag("sq02_02_outcome", "DELIVERED_TO_HANNA")
		SaveManager.take_item("item_tainted_oil")
		SaveManager.s("harbor_state/night_ambush_mult", 0.7)
		SaveManager.s("harbor_state/hanna_discount", 0.3)
		SaveManager.s("harbor_state/fishermen_blinding", true)
		SaveManager.add_gold(160)
		await story.say([
			["Thợ làm đèn Hanna", "Tuyệt quá! Cả bến lại sáng đèn rồi. 160 Vàng, và từ giờ giảm giá 30% cho ngươi."],
			["Hệ thống", "Quái phục kích ban đêm ở cảng giảm 30%. Dân chài... sẽ dần bị mù."],
		])
	SaveManager.set_quest(S2, "DONE")
	set_sq(S2, 3)


# ------------------------------------------------------------ SQ_02_03 Mảnh Vỡ Của Con Tàu Đắm
func _talk_doran() -> void:
	match SaveManager.quest(S3):
		"LOCKED":
			await story.say([
				["Lão Doran", "(Hơi rượu nồng nặc.) Này, kẻ lạ. Hang Động Ven Biển phía Nam, có xác một con tàu cổ. Soái hạm của ta ngày xưa."],
				["Lão Doran", "Trên đó có chiếc hộp chì đựng Sổ Điểm Danh Hạm Đội. Mang về cho ta. Ta muốn... tưởng nhớ anh em."],
			])
			SaveManager.set_quest(S3, "ACTIVE")
			set_sq(S3, 1)
		"ACTIVE":
			if sq(S3) == 2:
				_sq3_choice()
			elif sq(S3) == 3:
				story.say([["Lão Doran", "Ngươi... định làm gì với cuốn sổ đó?"]])
			else:
				story.say([["Lão Doran", "Hang ở bờ biển phía Nam bến, men theo bờ cát."]])
		_:
			story.say([["Lão Doran", "(Lão lặng lẽ uống, không nhìn ngươi.)"]])


func _open_lead_box() -> void:
	SaveManager.give_item("item_fleet_manifest")
	set_sq(S3, 2)
	await story.say([
		["", "Hộp chì nặng trịch. Bên trong là Sổ Điểm Danh Hạm Đội, kẹp giữa các trang là một tờ Lệnh Chuyển Tiền Bí Mật."],
		["Lệnh Chuyển Tiền Bí Mật", "\"...Rương thuốc giải Hư Không trên soái hạm được thay bằng đá sỏi. Vàng thỏi chuyển sang thuyền cứu sinh số 1. Người nhận: Đội trưởng hậu cần Doran.\""],
		["", "Hàng trăm thủy thủ đã chết vì không có thuốc giải. Doran sống, cùng số vàng."],
	])


func _sq3_choice() -> void:
	await story.say([["Lão Doran", "Hộp chì! ...Ngươi đã mở nó."]])
	var c: int = await story.choose("MẢNH VỠ CỦA CON TÀU ĐẮM", "Doran nhìn chằm chằm tờ Lệnh Chuyển Tiền trong tay ngươi.", [
		"Đưa Sổ Điểm Danh cho Trưởng bến Bram công bố",
		"Dùng cuốn sổ uy hiếp Doran chia vàng",
	])
	if c == 0:
		set_sq(S3, 3)
		story.say([["Lão Doran", "Không... đừng... (Lão ngã ngồi xuống.)"]])
	else:
		SaveManager.set_flag("sq02_03_outcome", "BLACKMAILED_DORAN")
		SaveManager.take_item("item_fleet_manifest")
		SaveManager.add_gold(300)
		SaveManager.give_item("item_anti_rot_ring")
		await story.say([
			["Lão Doran", "Được! Được! 300 Vàng... và chiếc nhẫn Hắc Thiết này, nó làm chậm thứ đang ăn tay ngươi. Giờ đốt cuốn sổ đi."],
			["", "Cuốn sổ cháy thành tro trong lò sưởi của Doran."],
		])
		SaveManager.set_quest(S3, "DONE")
		set_sq(S3, 4)


func _sq3_public() -> void:
	SaveManager.set_flag("sq02_03_outcome", "RETURNED_MANIFEST_PUBLIC")
	SaveManager.take_item("item_fleet_manifest")
	SaveManager.give_item("item_flagship_broken_sword")
	await story.say([
		["Trưởng bến cảng Bram", "Doran...? Cha ta chết trên soái hạm đó. (Giọng ông khàn đi.) Đủ rồi. Hắn bị trục xuất khỏi cảng, ngay hôm nay."],
		["Trưởng bến cảng Bram", "Thanh kiếm gãy này là của soái hạm. Ngươi giữ lấy. Nó đáng nằm trong tay người nói ra sự thật."],
	])
	SaveManager.set_quest(S3, "DONE")
	set_sq(S3, 4)
	_refresh()


# ------------------------------------------------------------ SQ_02_04 Lời Hứa Với Biển Sâu
func _talk_lena() -> void:
	match SaveManager.quest(S4):
		"LOCKED":
			await story.say([
				["Người mẹ Lena", "(Bà mặc đồ tang, đứng trên mỏm đá nhìn ra biển.) Con trai ta chết ở bãi đá chân tháp canh. Nó luôn đeo một mặt dây chuyền san hô trắng."],
				["Người mẹ Lena", "Ta đã đưa hết 100 Vàng tiết kiệm cho Tu sĩ Aldous làm lễ cầu siêu. Chỉ còn thiếu kỷ vật của nó... Xin ngươi tìm giúp."],
			])
			SaveManager.set_quest(S4, "ACTIVE")
			set_sq(S4, 1)
		"ACTIVE":
			if sq(S4) == 2:
				story.say([["Người mẹ Lena", "Ngươi tìm thấy rồi sao? Mang tới cho Tu sĩ Aldous trước đã, ông ấy đang chuẩn bị lễ ở bến."]])
			else:
				story.say([["Người mẹ Lena", "Bãi đá chân tháp canh... nó ở đâu đó dưới đó."]])
		_:
			if SaveManager.flag("sq02_04_outcome") == "TOLD_TRUTH_TO_LENA":
				story.say([["Người mẹ Lena", "(Bà không trả lời. Chỉ nhìn biển.)"]])
			else:
				story.say([["Người mẹ Lena", "Con ta được siêu thoát rồi. Cảm ơn ngươi."]])


func _talk_aldous() -> void:
	await story.say([
		["", "Trong con hẻm tối sau tiệm đèn, Tu sĩ Aldous ngồi xúc xắc với hai gã thủy thủ, túi vàng căng phồng bên hông."],
		["Tu sĩ Aldous", "Lễ cầu siêu? Hà! Con mẹ già đó tin thật! 100 Vàng cho vài câu kinh lảm nhảm, đẹp hơn đi đánh cá cả tháng!"],
		["Tu sĩ Aldous", "...Ơ. Ngươi nghe thấy hết rồi à."],
	])
	var c: int = await story.choose("LỜI HỨA VỚI BIỂN SÂU", "Mặt dây chuyền san hô trắng nằm trong tay ngươi.", [
		"Vạch trần Aldous trước mặt Lena",
		"Giữ bí mật, dùng vũ lực ép Aldous làm lễ cầu siêu tử tế",
	])
	SaveManager.take_item("item_white_coral_pendant")
	if c == 0:
		SaveManager.set_flag("sq02_04_outcome", "TOLD_TRUTH_TO_LENA")
		await story.say([
			["", "Ngươi lôi Aldous tới trước mặt Lena, ép hắn trả lại 100 Vàng cho bà."],
			["Người mẹ Lena", "(Bà nắm chặt mặt dây chuyền và túi tiền, rồi ngồi sụp xuống mỏm đá.) ...Vậy là chưa ai cầu siêu cho nó cả. Chưa ai cả."],
		])
	else:
		SaveManager.set_flag("sq02_04_outcome", "KEPT_ILLUSION")
		SaveManager.give_item("item_fisher_charm")
		await story.say([
			["", "Ngươi tóm cổ áo Aldous. Đêm đó, lễ cầu siêu được làm đàng hoàng bên mỏm đá, từng câu kinh rõ ràng."],
			["Người mẹ Lena", "Con ta yên nghỉ rồi... Cảm ơn ngươi. Bùa Bình An này chồng ta để lại, ngư dân đeo nó thì sóng gió không quật ngã được."],
		])
	aldous.active = false
	SaveManager.set_quest(S4, "DONE")
	set_sq(S4, 3)
	_refresh()
