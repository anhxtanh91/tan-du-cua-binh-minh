extends Node
## MQ_02_BLIND_LIGHTHOUSE "Chương 2: Ngọn Hải Đăng Mù" + 4 nhiệm vụ phụ SQ_02_01 → SQ_02_04 (kịch bản chi tiết bản 2).
## Khóa kịch bản: Lão Orin tra tấn ENTITY_Young_Wraith trên Map_Dawn_Watchtower + con tàu tị nạn; giữ đủ 4 nhiệm vụ phụ.
## Bản đồ: Map_Wind_Harbor (Bến Thuyền Gió), Map_Dawn_Watchtower (bậc đá + tầng đỉnh tháp + phòng lưu trữ),
## kho ngầm chân đồi tháp canh, Hang Động Ven Biển phía Nam, Bãi Đá Ngầm (xác tàu khi thủy triều rút).
##
## quest_stage/MQ_02_BLIND_LIGHTHOUSE:
##   0 tới bến   1 đã có chìa khóa cổng đá, lên tháp   2 (đang ở tầng đỉnh, cảnh Orin)   3 tìm phòng lưu trữ   4 xong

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
var stairs_room: Node2D
var tower_room: Node2D
var archive: Node2D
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
var porter: Node2D
var ref_man: Node2D
var ref_woman: Node2D
var fishers: Array = []
var families: Array = []
var sick: Array = []
var ship_docked: Sprite2D
var ship_wreck: Sprite2D
var beacon: Sprite2D
var beacon_light: Node2D
var cage_glass: Node2D
var chains: Array = []
var sea_glass: Sprite2D
var corals: Array = []
var _arrived := false
var _scream_night := -1
var _alley_heard := false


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
			return "Chương 2 · Dùng chìa khóa mở cổng đá, leo lên Tháp Canh Bình Minh trên vách đá phía tây bắc bến"
		2:
			return "Chương 2 · Con tàu tị nạn đang lao về phía bãi đá ngầm!"
		3:
			return "Chương 2 · Vào phòng lưu trữ đổ nát ở góc sau tầng tháp"
		_:
			return "Chương 2 · Hoàn thành — Chương 3 (Đồi Windswept) sẽ có ở bản sau"


func bram_met() -> bool:
	return bool(SaveManager.g("harbor_state/bram_met", false))


func side_objective() -> String:
	var t := ""
	match SaveManager.quest(S1):
		"ACTIVE":
			t += "\nPhụ · Tiếng Chuông Dưới Lòng Biển: " + ("lấy La Bàn Hắc Thiết ở xác tàu, Bãi Đá Ngầm (thủy triều rút 12:00–18:00)" if sq(S1) == 1 else "quay lại cầu cảng gặp lão Tide")
	match SaveManager.quest(S2):
		"ACTIVE":
			t += "\nPhụ · Ngọn Lửa Trong Đèn Dầu: " + ("xuống kho ngầm chân đồi Tháp Canh lấy thùng dầu" if sq(S2) == 1 else "quay về tiệm đèn của Hanna")
	match SaveManager.quest(S3):
		"ACTIVE":
			t += "\nPhụ · Mảnh Vỡ Con Tàu Đắm: " + ["", "lấy hộp chì ở Hang Động Ven Biển phía Nam", "quay lại chòi của Doran", "đưa Sổ Điểm Danh cho Trưởng bến Bram", "lục căn chòi bỏ trống của Doran"][clampi(sq(S3), 0, 4)]
	match SaveManager.quest(S4):
		"ACTIVE":
			t += "\nPhụ · Lời Hứa Với Biển Sâu: " + ("tìm Mặt Dây Chuyền San Hô Trắng ở bãi đá chân tháp canh" if sq(S4) == 1 else "mang kỷ vật về cho bà Lena (đi qua cổng cảng)")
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


func _lamp(p: Vector2, r := 70.0) -> void:
	story.sprite(CREF + "lamp2.png", p)
	var l := LIGHT.new()
	l.radius = r
	l.color = Color(1, 0.8, 0.45)
	l.flicker = 0.35          # đèn lồng chập chờn ánh vàng yếu ớt
	l.base_energy = 0.75
	l.position = p + Vector2(0, -30)
	story.main.add_child(l)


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
	for p in [H + Vector2(-70, 20), H + Vector2(300, 10), H + Vector2(110, 120), H + Vector2(160, -36)]:
		_lamp(p)
	# đống lửa của người tị nạn cạnh vách kho
	var fire := LIGHT.new()
	fire.radius = 54.0
	fire.color = Color(1.0, 0.55, 0.25)
	fire.flicker = 0.4
	fire.position = H + Vector2(96, 4)
	story.main.add_child(fire)
	story.sprite("res://assets/interior/brazier_lit.png", H + Vector2(96, 14), 0.7)
	# sương mù xám đục từ biển Tây
	_build_fog()
	# thuyền đậu bên cầu tàu
	story.sprite(CREF + "boat.png", H + Vector2(-190, 120), 0.8)
	ship_docked = story.sprite(CREF + "boat.png", H + Vector2(-260, 10), 1.1, Color(0.75, 0.75, 0.8))
	ship_docked.visible = false
	# người (mỗi NPC cốt truyện có tạo hình & hoạt cảnh 8 hướng riêng)
	bram = story.npc("Trưởng bến cảng Bram", MERCHANT, H + Vector2(-40, 30), _talk_bram)
	bram.anim8_id = "bram"
	tide = story.npc_tex("Lão ngư dân Tide", CREF + "oldman.png", H + Vector2(-150, 40), _talk_tide)
	tide.anim8_id = "tide"
	hanna = story.npc_tex("Thợ làm đèn Hanna", CREF + "lady.png", H + Vector2(300, -16), _talk_hanna)
	hanna.anim8_id = "hanna"
	doran = story.npc_tex("Lão Doran", CREF + "lord.png", H + Vector2(150, 206), _talk_doran)
	doran.anim8_id = "doran"
	lena = story.npc_tex("Người mẹ Lena", CREF + "noble.png", T + Vector2(-160, 160), _talk_lena)
	lena.anim8_id = "lena"
	lena.face = -1.0
	aldous = story.npc_tex("Tu sĩ Aldous", CREF + "mage.png", H + Vector2(234, -46), _talk_aldous)
	aldous.anim8_id = "aldous"
	aldous.active = false
	porter = story.npc_tex("Gã khuân vác", CREF + "porter.png", H + Vector2(40, -30), _talk_porter, Color(0.85, 0.85, 0.8))
	ref_man = story.npc_tex("Người tị nạn", CREF + "walker.png", H + Vector2(80, -6), _talk_refugee, Color(0.75, 0.72, 0.7))
	ref_woman = story.npc_tex("Người tị nạn", CREF + "shopper.png", H + Vector2(112, -4), _talk_refugee, Color(0.75, 0.72, 0.7))
	for i in range(2):
		var f: Node2D = story.npc_tex("Dân chài", CREF + ["porter.png", "walker.png"][i], H + Vector2(-20 + i * 70, 110 + i * 10), _talk_fisher)
		fishers.append(f)
	# gia đình các thủy thủ trẻ (SQ_02_01) đứng cạnh cầu cảng
	for i in range(3):
		var fm: Node2D = story.npc_tex("Gia đình thủy thủ", CREF + ["lady.png", "boy1.png", "grandma.png"][i], H + Vector2(-120 + i * 18, 84 + (i % 2) * 8), func():
			story.say([["Gia đình thủy thủ", "(Họ đứng lặng nhìn ra biển, nơi những đứa con không bao giờ trở về.)"]]), Color(0.7, 0.7, 0.78))
		families.append(fm)
	# người bệnh da xám nằm la liệt dưới mái hiên
	for i in range(3):
		var s: Node2D = story.npc_tex("Người bệnh", CREF + ["walker.png", "porter.png", "kid.png"][i], H + Vector2(-80 + i * 30, -100 + i * 8), func():
			story.say([["Người bệnh", "(Da xám xịt, mắt đục ngầu. Hắn ho ra dịch đen.) ...tránh xa ta..."]]), Color(0.6, 0.68, 0.62))
		s.active = false
		sick.append(s)
	# căn chòi bỏ trống của Doran (SQ_02_03, RETURNED_MANIFEST_PUBLIC)
	story.spot(H + Vector2(196, 222), func():
		return "Lục căn chòi bỏ trống của Doran" if SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 4 else "", _doran_hut_sword, 28.0)


## Sương xám đục phủ kín cầu cảng: những mảng sương lớn trôi chậm từ biển Tây
func _build_fog() -> void:
	var fog := CPUParticles2D.new()
	fog.position = H + Vector2(-60, 40)
	fog.amount = 34
	fog.lifetime = 14.0
	fog.preprocess = 14.0
	fog.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	fog.emission_rect_extents = Vector2(420, 260)
	fog.direction = Vector2(1, 0)
	fog.spread = 10.0
	fog.gravity = Vector2.ZERO
	fog.initial_velocity_min = 4.0
	fog.initial_velocity_max = 9.0
	fog.scale_amount_min = 26.0
	fog.scale_amount_max = 44.0
	var g := Gradient.new()
	g.set_color(0, Color(0.72, 0.74, 0.76, 0.0))
	g.add_point(0.5, Color(0.72, 0.74, 0.76, 0.3))
	g.set_color(g.get_point_count() - 1, Color(0.72, 0.74, 0.76, 0.0))
	fog.color_ramp = g
	fog.z_index = 30
	story.main.add_child(fog)


func _build_tower() -> void:
	# cổng đá chân tháp (cần item_watchtower_gate_key của Bram)
	story.spot(T + Vector2(0, 8), func():
		if SaveManager.quest(Q) == "LOCKED":
			return ""
		return "Mở cổng đá chân tháp" if not SaveManager.has_item("item_watchtower_gate_key") or q() <= 1 else "Vào Tháp Canh Bình Minh",
		_enter_tower, 30.0)
	# kho ngầm chân đồi
	var cv = story.sprite("res://assets/world/cave.png", T + Vector2(130, 150), 0.7, Color(0.7, 0.75, 0.8))
	story.block(Rect2(cv.position + Vector2(-22, -14), Vector2(44, 10)))
	story.spot(T + Vector2(130, 158), func(): return "Mở nắp hầm gỗ, xuống kho ngầm" if SaveManager.quest(S2) == "ACTIVE" and sq(S2) == 1 else "", func():
		await story.go(cellar.rect.position + Vector2(36, 130))
		if vex.active:
			_vex_scene(), 30.0)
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
	story.spot(pp, func(): return "Nhặt mặt dây chuyền kẹt giữa khe đá" if SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 1 else "", func():
		pend.visible = false
		pl.visible = false
		SaveManager.give_item("item_white_coral_pendant")
		set_sq(S4, 2)
		_refresh()
		story.say([["", "Mặt Dây Chuyền San Hô Trắng kẹt giữa khe đá. Mặt sau khắc nguệch ngoạc: \"Gửi mẹ\"."]]), 24.0)

	# ---- bậc đá hẹp dẫn lên đỉnh tháp: hai bên là bệ Photonic Stone tắt ngấm, vỡ nát, phủ rêu đen
	stairs_room = story.make_room("Map_Dawn_Watchtower", "Tháp Canh Bình Minh · Bậc đá", Vector2(128, 224), "floor_stone", "wall_stone")
	stairs_room.ambient = Color(0.5, 0.52, 0.64, 1)
	var so: Vector2 = stairs_room.rect.position
	for i in range(4):
		var y := 64.0 + i * 46.0
		for x in [18.0, 110.0]:
			var ped: Sprite2D = stairs_room.prop("pedestal", so + Vector2(x, y), true, 1.0, 6.0)
			ped.modulate = Color(0.85, 0.85, 0.9)
		stairs_room.decals.append([Rect2(so.x + 30, so.y + y - 4, 68, 2), Color(0, 0, 0, 0.25)])   # gờ bậc đá
	story.spot(so + Vector2(110, 70), func(): return "Xem bệ đá" if q() >= 1 else "", func():
		story.say([["", "Bệ đặt Photonic Stone tắt ngấm, vỡ nát, phủ đầy rêu đen. Dấu tích tuyến tháp canh cổ chạy từ Đồng Hoang Triumph xuống tận vùng duyên hải."]]), 22.0)
	_wind(so + Vector2(64, 110))
	story.spot(so + Vector2(64, 8), func(): return "Đẩy cánh cửa gỗ mục ở tầng đỉnh" if q() >= 1 else "", _enter_top, 26.0)
	story.spot(so + Vector2(64, 220), func(): return "Ra ngoài", func(): story.go(T + Vector2(0, 26)), 26.0)

	# ---- tầng đỉnh tháp: lồng kính khuếch đại âm thanh, cần gạt, chảo đốt lửa rỗng, mặt kính hướng biển Tây
	tower_room = story.make_room("Map_Dawn_Watchtower_Top", "Tầng đỉnh Tháp Canh Bình Minh", Vector2(240, 152), "floor_stone", "wall_stone")
	tower_room.ambient = Color(0.55, 0.56, 0.68, 1)
	var o: Vector2 = tower_room.rect.position
	sea_glass = tower_room.wall_prop("sea_window", o.x + 30)
	tower_room.wall_prop("pipes", o.x + 82)
	tower_room.wall_prop("archive_door", o.x + 214)
	tower_room.prop("cage", o + Vector2(82, 80))
	for x in [70.0, 94.0]:
		var ch: Sprite2D = tower_room.prop("chains", o + Vector2(x, 62), false)
		ch.z_index = 1
		chains.append(ch)
	tower_room.prop("lever", o + Vector2(112, 84), true, 1.0, 4.0)
	beacon = tower_room.prop("brazier", o + Vector2(160, 104), true, 1.2)       # chảo đốt lửa rỗng giữa đỉnh tháp
	beacon_light = tower_room.light(o + Vector2(160, 80), 130, Color(0.7, 0.4, 1.0), 1.6, 0.25)
	beacon_light.visible = false
	wraith = story.npc("Bóng Ma Non", {"idle": [[13, 14, 15, 14], 4, true]}, o + Vector2(82, 72), _talk_wraith, Color(0.7, 0.95, 1.0, 0.88))
	wraith.anim8_id = "ghost"
	wraith.sprite_scale = 0.72
	wraith.solid = false
	# lớp kính lồng (vẽ đè lên Bóng Ma)
	cage_glass = Node2D.new()
	cage_glass.z_index = 2
	cage_glass.position = o + Vector2(82, 80)
	cage_glass.draw.connect(func():
		cage_glass.draw_rect(Rect2(-15, -46, 30, 44), Color(0.7, 0.9, 1.0, 0.14))
		cage_glass.draw_line(Vector2(-10, -42), Vector2(-4, -30), Color(1, 1, 1, 0.35), 1.0))
	story.main.add_child(cage_glass)
	orin = story.npc("Lão gác tháp Orin", ELDER, o + Vector2(104, 108), _talk_orin)
	orin.anim8_id = "orin"
	orin.set("_dir", "n")
	tower_room.light(o + Vector2(82, 60), 60, Color(0.6, 0.85, 1.0), 0.5, 0.2)
	tower_room.light(o + Vector2(200, 60), 60, Color(1, 0.8, 0.55), 0.45, 0.15)
	story.spot(o + Vector2(214, 22), func(): return "Vào phòng lưu trữ" if q() >= 3 else "", func():
		story.go(archive.rect.position + Vector2(72, 100)), 24.0)
	story.spot(o + Vector2(120, 148), func(): return "Xuống bậc đá", func():
		story.go(stairs_room.rect.position + Vector2(64, 30)), 26.0)

	# ---- phòng lưu trữ đổ nát
	archive = story.make_room("Map_Watchtower_Archive", "Phòng lưu trữ đổ nát", Vector2(144, 112), "floor_stone", "wall_stone")
	archive.ambient = Color(0.5, 0.5, 0.6, 1)
	var ao: Vector2 = archive.rect.position
	for x in [24.0, 70.0, 116.0]:
		archive.wall_prop("bookshelf", ao.x + x)
	archive.prop("table", ao + Vector2(72, 64))
	archive.prop("res://assets/env/rock2.png", ao + Vector2(124, 100))
	archive.light(ao + Vector2(72, 40), 60, Color(0.8, 0.85, 1.0), 0.6, 0.05)
	story.spot(ao + Vector2(72, 78), func(): return "Lục soát mấy cuộn giấy cũ" if q() >= 3 and not SaveManager.has_codex("RELIC_PLAGUE_TREATISE") else "", _find_treatise, 26.0)
	story.spot(ao + Vector2(72, 110), func(): return "Ra tầng tháp", func():
		story.go(tower_room.rect.position + Vector2(206, 44)), 26.0)


## Gió rít trên bậc đá: những vệt gió trắng mảnh lướt ngang
func _wind(at: Vector2) -> void:
	var w := CPUParticles2D.new()
	w.position = at
	w.amount = 14
	w.lifetime = 0.9
	w.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	w.emission_rect_extents = Vector2(60, 110)
	w.direction = Vector2(1, -0.1)
	w.spread = 4.0
	w.gravity = Vector2.ZERO
	w.initial_velocity_min = 120.0
	w.initial_velocity_max = 180.0
	w.scale_amount_min = 1.0
	w.scale_amount_max = 1.0
	w.color = Color(0.9, 0.95, 1.0, 0.35)
	w.z_index = 4
	story.main.add_child(w)


func _build_cellar() -> void:
	cellar = story.make_room("Map_Watchtower_Cellar", "Kho ngầm chân đồi Tháp Canh", Vector2(208, 136), "floor_cave", "wall_crypt")
	cellar.ambient = Color(0.35, 0.4, 0.5, 1)
	var o: Vector2 = cellar.rect.position
	for i in range(6):
		cellar.prop("barrel_blue", o + Vector2(110 + (i % 3) * 24, 44 + (i / 3) * 28))
	cellar.light(o + Vector2(134, 50), 90, Color(0.45, 0.8, 1.0), 1.0, 0.2)
	cellar.prop("res://assets/env/crates.png", o + Vector2(150, 120), true, 0.6)
	cellar.decals.append([Rect2(o.x + 180, o.y + 70, 18, 60), Color(0.05, 0.05, 0.08, 0.8)])   # cống đá
	vex = story.npc_tex("Tên buôn lậu Vex", CREF + "ranger.png", o + Vector2(170, 112), _talk_vex)
	vex.anim8_id = "vex"
	story.spot(o + Vector2(36, 132), func(): return "Leo lên" , func(): story.go(T + Vector2(130, 176)), 26.0)


func _build_cave() -> void:
	story.spot(C + Vector2(0, 8), func(): return "Vào Hang Động Ven Biển" if SaveManager.quest(S3) == "ACTIVE" else "", func():
		story.go(cave.rect.position + Vector2(40, 160)), 30.0)
	cave = story.make_room("Map_South_Sea_Cave", "Hang Động Ven Biển phía Nam", Vector2(304, 176), "floor_cave", "wall_crypt")
	cave.ambient = Color(0.4, 0.5, 0.6, 1)
	var o: Vector2 = cave.rect.position
	cave.decals.append([Rect2(o.x + 170, o.y + 100, 134, 76), Color(0.15, 0.3, 0.45, 0.7)])
	cave.prop("wreck", o + Vector2(196, 90), true, 1.2)
	cave.prop("lead_box", o + Vector2(250, 120), false)
	cave.light(o + Vector2(196, 60), 100, Color(0.6, 0.85, 1.0), 0.8, 0.1)
	story.spot(o + Vector2(250, 130), func(): return "Phá khóa hộp chì" if SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 1 else "", _open_lead_box, 26.0)
	story.spot(o + Vector2(40, 172), func(): return "Ra ngoài", func(): story.go(C + Vector2(0, 30)), 26.0)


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
		GS.hud.toast("Từ tháp canh trên vách đá vọng xuống một tiếng rít cao, như tiếng người bị xé xác...")
	# quái san hô ở xác tàu khi thủy triều rút
	if SaveManager.quest(S1) == "ACTIVE" and sq(S1) == 1 and corals.is_empty() and pp.distance_to(R) < 260.0 and _low_tide():
		for i in range(3):
			var e := THRALL.new()
			e.kind = "coral"
			e.position = R + Vector2(-60 + i * 50, 30 + (i % 2) * 20)
			story.ysort.add_child(e)
			corals.append(e)
		GS.hud.toast("Quái san hô trồi lên từ bãi đá!")
	# SQ_02_04: quay về gần cổng cảng, nghe tiếng xúc xắc từ con hẻm tối
	if SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 2 and not _alley_heard and story.current_room == null and not story.cutscene:
		if pp.distance_to(H + Vector2(234, -50)) < 120.0:
			_alley_heard = true
			_aldous_alley()


func _refresh() -> void:
	if bram == null:
		return
	var o: String = str(SaveManager.flag("mq02_outcome"))
	var started := SaveManager.quest(Q) != "LOCKED"
	for n in [bram, hanna, lena, porter] + fishers + families:
		n.active = started
	tide.active = started and SaveManager.flag("sq02_01_outcome") != "EXPOSED_CAPTAIN"
	doran.active = started and SaveManager.flag("sq02_03_outcome") != "RETURNED_MANIFEST_PUBLIC" and not (SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 4)
	aldous.active = started and SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 2 and _alley_heard
	var destroyed: bool = SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL"
	ref_man.active = started
	ref_woman.active = started
	# SPARED / SACRIFICED: người tị nạn da xám xịt nằm la liệt dưới mái hiên; KEPT_TORTURE_BEACON: dịch lan khắp cảng
	for s in sick:
		s.active = started and (not destroyed or o == "KEPT_TORTURE_BEACON")
	ship_docked.visible = o in ["KEPT_TORTURE_BEACON", "BURNED_OWN_ARM_FUEL"]
	ship_wreck.visible = o == "FREED_WRAITH"
	var freed: bool = SaveManager.g("harbor_state/wraith_freed", false)
	wraith.active = not freed
	cage_glass.visible = not freed
	beacon_light.visible = o == "BURNED_OWN_ARM_FUEL"


# ------------------------------------------------------------ CẢNH 1: Bến Thuyền Gió trong sương độc (STAGE 0)
func begin() -> void:
	SaveManager.s("kael_status/current_chapter", 2)
	SaveManager.set_quest(Q, "ACTIVE")
	set_q(0)
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		SaveManager.set_flag("global_price_multiplier", float(SaveManager.flag("global_price_multiplier")) + 0.05)
	_refresh()
	await story.title_card("Chương 2: Ngọn Hải Đăng Mù", "MQ_02_BLIND_LIGHTHOUSE · Bến Thuyền Gió, bờ Tây Nam", 2.6)
	GS.hud.toast("Mục tiêu mới: tới Bến Thuyền Gió (bờ Tây Nam, qua Kinh Đô Aurelia). Nhấn M xem bản đồ.")
	story.checkpoint("")


func on_loaded() -> void:
	_arrived = SaveManager.quest(Q) != "LOCKED" and bram_met()
	_alley_heard = SaveManager.quest(S4) == "ACTIVE" and sq(S4) == 2 and bool(SaveManager.g("harbor_state/alley_heard", false))
	_refresh()


func _arrive() -> void:
	_arrived = true
	story.lock(true)
	# chập tối 17:30
	await story.fade(1.0, 0.6)
	GS.skip_to_hour(17.5)
	story.go_instant(H + Vector2(150, 50))
	_refresh()
	await story.wait(0.3)
	await story.fade(0.0, 0.8)
	story.lock(true)
	await story.title_card("Bến Thuyền Gió", "Chập tối 17:30 · Sương mù xám đục tràn từ biển Tây", 1.6)
	await story.say([
		["", "(Sương mù xám đục tràn từ biển Tây vào phủ kín cầu cảng gỗ mục. Đèn lồng treo trước các nhà kho chập chờn ánh vàng yếu ớt.)"],
		["", "(Tiếng sóng vỗ nặng nề. Tiếng gỗ cầu cảng kẽo kẹt.)"],
		["", "(Rồi từ phía vách đá vọng lại một tiếng rít cao, kéo dài như tiếng kim loại cào vào thủy tinh... rồi tắt lịm.)"],
	])
	story.shake(0.6, 0.4)
	# phản ứng của dân cảng (hiệu ứng domino từ Chương 1)
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		for n in [ref_man, ref_woman]:
			var tw: Tween = n.create_tween()
			tw.tween_property(n, "position", n.position + Vector2(0, -16), 0.4)
		await story.say([
			["", "(Hai người tị nạn áo rách từ Làng Peacehaven đang ngồi co ro bên đống lửa chợt đứng bật dậy, lùi sát vào vách kho, tay chỉ thẳng vào cánh tay trái của ngươi.)"],
			["Người tị nạn nam", "(Giọng run rẩy, hét lớn.) Là hắn! Đúng là thằng mang thẻ tên KAEL đó! Hắn đập vỡ pha lê kết giới ở Làng Peacehaven, cả nửa làng bị quái cắn nát rồi!"],
			["Người tị nạn nữ", "(Ôm chặt con nhỏ, nhìn căm hận.) Cút đi! Đừng mang cái thứ xui xẻo của ngươi tới dìm chết cả cái cảng này nữa!"],
			["", "(Vài ngư dân xung quanh lập tức rút dao găm thủ thế, lầm bầm chửi rủa.)"],
		])
	else:
		await story.say([
			["", "(Bến cảng yên ắng hơn, nhưng đầy rẫy những kẻ tị nạn da xám xịt, mắt đục ngầu nằm la liệt dưới mái hiên. Một gã khuân vác đeo khăn bịt kín miệng nhìn ngươi dè chừng.)"],
			["Gã khuân vác", "(Nói nghẹt sau lớp vải.) Từ biển Tây lại dạt thêm mấy con tàu chở người bệnh. Nếu không có việc gấp thì rời khỏi đây trước khi sương dày lên đi, người lạ."],
		])
	await _meet_bram()
	story.lock(false)
	story.checkpoint("")


func _meet_bram() -> void:
	SaveManager.s("harbor_state/bram_met", true)
	var p: Vector2 = GS.player.global_position
	var done := {"v": false}
	bram.walk_to(p + Vector2(-30, 4), 60.0, func(): done["v"] = true)
	while not done["v"]:
		await story.wait(0.1)
	await story.say([
		["", "(Một người đàn ông trung niên mặc áo choàng da sờn rách, tay cầm ngọn đèn bão đã nứt kính bước tới, đứng chắn giữa đường xuống cầu cảng. Ông ta liếc nhìn thẻ tên kim loại trên ngực ngươi rồi dừng lại rất lâu ở cánh tay trái quấn băng.)"],
		["Trưởng bến cảng Bram", "(Thở dài nặng nề, gõ cán đèn xuống sàn gỗ.) Lại một kẻ lang thang dính mùi từ Vết Nứt Balance. Nếu là người bình thường thì ta đã đuổi đi ngay rồi... nhưng giờ cả cái cảng này chẳng còn ai dám bước chân lên vách đá nữa."],
	])
	var c: int = await story.choose("TRƯỞNG BẾN CẢNG BRAM", "Ngọn đèn bão nứt kính chập chờn trong tay Bram.", [
		"[Hỏi về tiếng rít] \"Tiếng gì vừa vọng xuống từ ngọn tháp kia?\"",
		"[Hỏi về đường tới Cảng Aethelport] \"Ta cần đi dọc bờ biển tới Cảng Aethelport. Có tàu nào rời bến không?\"",
	])
	if c == 0:
		await story.say([["Kael", "Tiếng gì vừa vọng xuống từ ngọn tháp kia?"]])
	else:
		await story.say([["Kael", "Ta cần đi dọc bờ biển tới Cảng Aethelport. Có tàu nào rời bến không?"]])
	await story.say([
		["Trưởng bến cảng Bram", "(Ngước nhìn lên bóng đen của Tháp Canh Bình Minh trên đỉnh vách đá.) Không có con tàu nào dám nhổ neo đâu. Ngoài khơi, lũ Void-Bound Corsairs chặn hết lối ra Cảng Aethelport, còn trong sương thì ngọn hải đăng trên Tháp Canh Bình Minh tắt lịm ba đêm nay rồi."],
		["Trưởng bến cảng Bram", "Từ khi ánh sáng tắt, mỗi đêm lại có tiếng còi báo động rợn người rít lên như tiếng người bị xé xác."],
		["Trưởng bến cảng Bram", "(Bước sát lại một bước, giọng khẩn thiết.) Lão gác tháp mù Orin vẫn cố bám trụ trên đó. Ngươi mang kiếm, lại chẳng giống kẻ dễ chết... leo lên kiểm tra xem lão còn sống không, và vì sao ngọn hải đăng lại tắt."],
		["Trưởng bến cảng Bram", "Chỉ cần tàu bè còn đường tránh đá ngầm đêm nay, ta sẽ trả công xứng đáng."],
	])
	SaveManager.give_item("item_watchtower_gate_key")
	set_q(1)


func _talk_bram() -> void:
	if SaveManager.quest(S3) == "ACTIVE" and sq(S3) == 3:
		_sq3_public()
		return
	if not bram_met():
		story.lock(true)
		await _meet_bram()
		story.lock(false)
		return
	match str(SaveManager.flag("mq02_outcome")):
		"FREED_WRAITH":
			story.say([["Trưởng bến cảng Bram", "Con tàu vỡ nát ngoài bãi đá ngầm. Đêm qua, cả cảng nghe tiếng gỗ vỡ và tiếng hét... rồi chỉ còn sương."]])
		"KEPT_TORTURE_BEACON":
			story.say([["Trưởng bến cảng Bram", "Tàu cập bến an toàn... rồi hàng chục người da xám xịt ho ra dịch đen bước xuống. Bệnh lan khắp cảng rồi."]])
		"BURNED_OWN_ARM_FUEL":
			story.say([["Trưởng bến cảng Bram", "Ta thấy luồng sáng tím–đen xé tan màn sương trên đỉnh tháp. Con tàu bám theo nó mà cập bến. Cảm ơn ngươi."]])
		_:
			story.say([["Trưởng bến cảng Bram", "Tháp canh trên vách đá phía tây bắc. Chìa khóa cổng đá ta đưa rồi đấy."]])


func _talk_porter() -> void:
	story.say([["Gã khuân vác", "(Nói nghẹt sau lớp vải.) Rời khỏi đây trước khi sương dày lên đi, người lạ."]])


func _talk_fisher() -> void:
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL" and not SaveManager.has_codex("ORAL_HARBOR_SUN_AND_TIDE"):
		story.say([["Dân chài", "(Lưỡi dao găm vẫn chĩa về phía ngươi.) Đứng xa ra, kẻ mang thẻ tên KAEL."]])
		SaveManager.add_codex("ORAL_HARBOR_SUN_AND_TIDE")
		return
	SaveManager.add_codex("ORAL_HARBOR_SUN_AND_TIDE")
	story.say([
		["Dân chài", "Tàu bè giờ không dám ra khơi xa. Void-Bound Corsairs chặn hết tuyến biển quanh Aethelport."],
		["Dân chài", "Ông nội ta hay nhắc Lời Thề Sun & Tide giữa Solaria với Aethelmark: Mặt Trời che chở Thủy Triều, Thủy Triều cứu viện Mặt Trời. Giờ người trong đất liền chẳng còn mặn mà cứu tàu tị nạn ngoài biển nữa."],
	])


func _talk_refugee() -> void:
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		story.say([["Người tị nạn", "Cút đi! Đừng mang cái thứ xui xẻo của ngươi tới dìm chết cả cái cảng này nữa!"]])
	else:
		story.say([["Người tị nạn", "(Da xám xịt, mắt đục ngầu.) Bọn ta dạt vào từ biển Tây. Sương ngoài đó có độc..."]])


# ------------------------------------------------------------ CẢNH 2: Bí mật trên Tháp Canh Bình Minh (STAGE 1)
func _enter_tower() -> void:
	if not SaveManager.has_item("item_watchtower_gate_key"):
		story.say([["Cổng đá chân tháp", "Cổng đá khóa chặt. Trưởng bến cảng Bram hẳn giữ chìa khóa."]])
		return
	await story.go(stairs_room.rect.position + Vector2(64, 206))
	if not SaveManager.g("harbor_state/stairs_seen", false):
		SaveManager.s("harbor_state/stairs_seen", true)
		story.say([["", "(Con đường đá bậc thang hẹp dẫn lên đỉnh tháp, gió rít mạnh. Hai bên là những bệ đặt Photonic Stone tắt ngấm, vỡ nát và phủ đầy rêu đen.)"]])


func _enter_top() -> void:
	await story.go(tower_room.rect.position + Vector2(120, 140))
	if q() == 1:
		_orin_scene()


func _orin_scene() -> void:
	story.lock(true)
	set_q(2)
	orin.set("_dir", "n")
	await story.say([["", "(Ngươi đẩy cánh cửa gỗ mục ở tầng đỉnh tháp. Lão Orin, tóc bạc rối bù, hai mắt trắng dã vì mù, tay cầm cây gậy sắt, đứng quay lưng về phía cửa, ngay trước một lồng kính lớn gắn ống đồng khuếch đại âm thanh đang rung lên bần bật.)"]])
	orin.set("_dir", "s")
	story.shake(0.8, 0.2)
	await story.say([
		["", "(Nghe tiếng bản lề kẽo kẹt, lão giật phắt người lại, giơ ngang gậy sắt.)"],
		["Lão gác tháp Orin", "(Gằn giọng, mũi khịt khịt đánh hơi.) Đứng yên! Ta nghe thấy mùi máu khô và... mùi tro của Vết Nứt Balance trên tay ngươi. Lũ Void-Bound Corsairs cử ngươi tới đập nát cái tháp cuối cùng này à?"],
		["Kael", "(Giơ tay giữ khoảng cách.) Ta không phải cướp biển. Bram ở Bến Thuyền Gió nhờ ta lên xem vì sao hải đăng tắt."],
		["Lão gác tháp Orin", "(Hạ gậy xuống một chút, bật cười khàn đặc cay đắng.) Bram còn nhớ tới cái tháp này sao? Thế thì giỏi hơn lũ quan lại rồi!"],
		["Lão gác tháp Orin", "Kinh Đô Aurelia, Giáo Hội, cả đám quý tộc giàu nứt đố đổ vách ở Cảng Aethelport — từ ngày Lời Thề Sun & Tide bị vứt vào sọt rác, bọn chúng cắt sạch ngân sách bảo trì. Dầu quang năng không còn một giọt, đá sáng thì vỡ nát!"],
	])
	# Bóng Ma Non: Orin siết cần gạt, xích Hắc Thiết phát sáng đen
	orin.set("_dir", "n")
	await story.wait(0.4)
	story.flash(Color(0.6, 0.85, 1.0, 0.5), 0.5)
	for ch in chains:
		var tw: Tween = ch.create_tween()
		tw.tween_property(ch, "modulate", Color(0.2, 0.05, 0.3), 0.3)
	wraith.modulate = Color(0.8, 1.0, 1.2, 1.0)
	await story.say([["", "(Orin quay người kéo cần gạt sắt rỉ sét bên cạnh lồng kính. Một luồng ánh sáng xanh nhợt nhạt lóe lên: Bóng Ma Non, hình hài nhỏ bé như một đứa trẻ trong suốt, bị những sợi xích Hắc Thiết trói chặt hai cổ tay, treo lơ lửng giữa tâm lồng. Xích phát sáng đen, siết sâu vào ngực linh hồn nhỏ.)"]])
	story.shake(3.0, 1.0)
	story.flash(Color(0.8, 0.95, 1.0, 0.7), 0.4)
	await story.say([
		["Bóng Ma Non", "(Thét lên một tiếng chói tai, xé toạc không khí.) Aaaargh—! Đau quá... thả ra... lạnh quá..."],
		["", "(Tiếng thét truyền qua hệ thống ống đồng khuếch đại, phóng thẳng ra ngoài biển thành tiếng còi báo động rợn người. Bóng Ma co giật rồi gục xuống trong lồng, thở hổn hển từng làn khói lam yếu ớt.)"],
	])
	for ch in chains:
		ch.modulate = Color.WHITE
	wraith.modulate = Color(0.7, 0.95, 1.0, 0.6)
	await story.say([
		["Kael", "(Bước tới một bước, tay đặt lên chuôi kiếm.) Ngươi đang tra tấn một linh hồn!"],
		["Lão gác tháp Orin", "(Đập mạnh gậy sắt xuống sàn đá, giọng lạc đi giữa tiếng gió.) Câm mồm đi kẻ có mắt! Ngươi tưởng ta thích nghe tiếng nó khóc mỗi đêm à? Không có lửa hiệu, ta biết lấy cái quái gì dẫn đường cho tàu bè khỏi lao vào bãi đá ngầm kia?"],
		["Lão gác tháp Orin", "Lũ yêu quái từ Đồng Hoang Triumph thì tràn dọc tuyến tháp bỏ hoang này xuống từng ngày. Giữ một con ma kêu gào, hay để hàng chục người sống chìm xác dưới đáy biển — ngươi tự chọn đi!"],
	])
	await _refugee_ship_choice()


# ------------------------------------------------------------ CẢNH 3: Con tàu tị nạn & lựa chọn định mệnh (STAGE 2 & 3)
func _refugee_ship_choice() -> void:
	var tw: Tween = sea_glass.create_tween()
	tw.tween_property(sea_glass, "modulate", Color(1.8, 1.8, 2.0), 0.2)
	tw.tween_property(sea_glass, "modulate", Color.WHITE, 0.6)
	await story.say([
		["", "(Ngay khi Orin dứt lời, mặt kính hướng ra biển Tây lóe sáng mờ. Qua khe sương dày đặc, một con tàu buôn cũ nát rách buồm đang chao đảo lao thẳng về phía bãi đá ngầm ngoài khơi Bến Thuyền Gió.)"],
		["Tiếng còi từ tàu tị nạn", "(Vọng yếu ớt trong gió.) Cứu với—! Chúng tôi trốn thoát từ rìa Đồng Hoang Triumph và đám Void-Bound Corsairs! Trên tàu toàn người bệnh, chúng tôi không thấy đá ngầm!"],
	])
	# mảnh vỡ trên tay trái nóng rực, rỉ dịch đen bốc khói
	var p = GS.player
	var drip := CPUParticles2D.new()
	drip.position = Vector2(-6, -14)
	drip.amount = 12
	drip.lifetime = 0.8
	drip.direction = Vector2.DOWN
	drip.spread = 10.0
	drip.gravity = Vector2(0, 120)
	drip.initial_velocity_min = 4.0
	drip.initial_velocity_max = 10.0
	drip.color = Color(0.06, 0.02, 0.08, 0.95)
	drip.z_index = 3
	p.add_child(drip)
	story.flash(Color(0.4, 0.05, 0.5, 0.4), 0.5)
	await story.say([["", "(Mảnh vỡ trên cánh tay trái đột nhiên nóng rực, rỉ ra những giọt dịch đen rơi xuống sàn đá bốc khói.)"]])
	var c: int = await story.choose("NGỌN HẢI ĐĂNG MÙ", "Ba phương án hiện ra trước lồng kính khuếch đại.", [
		"Giải thoát Bóng Ma Non & tắt còi báo động",
		"Giữ nguyên còi báo động bằng tiếng thét Bóng Ma",
		"Đốt dịch đen từ tay trái để thắp sáng hải đăng",
	])
	drip.emitting = false
	get_tree().create_timer(1.2).timeout.connect(drip.queue_free)
	match c:
		0:
			await _opt_free()
		1:
			await _opt_keep()
		2:
			await _opt_burn()
	set_q(3)
	_refresh()
	# CẢNH 4: Orin chỉ về phía cánh cửa gỗ mục ở góc sau tầng tháp
	await story.say([["Lão gác tháp Orin", "(Chỉ về phía cánh cửa gỗ mục ở góc sau tầng tháp.) Trong phòng lưu trữ kia có mấy cuộn giấy cũ từ thời đại chiến. Thứ duy nhất còn sót lại mà lũ quan lại chưa kịp bán phế liệu. Nếu cánh tay ngươi sắp mục rữa rồi... thì tự vào mà tìm đường sống đi."]])
	story.lock(false)
	story.checkpoint("")


func _break_cage() -> void:
	story.shake(2.0, 0.4)
	story.flash(Color(0.8, 0.95, 1.0, 0.8), 0.4)
	FX.spawn_ring(story.ysort, cage_glass.position + Vector2(0, -24), 30.0, Color(0.7, 0.9, 1.0))
	cage_glass.visible = false
	for ch in chains:
		ch.visible = false


func _wraith_fade(bow := false) -> void:
	if bow:
		var tb: Tween = wraith.create_tween()
		tb.tween_property(wraith, "position", wraith.position + Vector2(0, 4), 0.3)
		tb.tween_property(wraith, "position", wraith.position, 0.3)
		await tb.finished
	var sparks := CPUParticles2D.new()
	sparks.position = wraith.position + Vector2(0, -16)
	sparks.amount = 24
	sparks.lifetime = 2.0
	sparks.one_shot = true
	sparks.explosiveness = 0.6
	sparks.direction = Vector2.UP
	sparks.spread = 40.0
	sparks.gravity = Vector2(0, -30)
	sparks.initial_velocity_min = 10.0
	sparks.initial_velocity_max = 30.0
	sparks.color = Color(0.6, 0.95, 1.0, 0.9)
	sparks.z_index = 5
	story.main.add_child(sparks)
	sparks.emitting = true
	var tw: Tween = wraith.create_tween()
	tw.tween_property(wraith, "modulate:a", 0.0, 1.6)
	await tw.finished
	get_tree().create_timer(2.5).timeout.connect(sparks.queue_free)


## Cắt cảnh ngoài khơi: kể lại trong bóng tối của màn sương
func _offshore(lines: Array) -> void:
	await story.fade(1.0, 0.6)
	await story.say(lines)
	await story.fade(0.0, 0.6)


func _opt_free() -> void:
	await story.say([["", "(Ngươi vung Trường Kiếm Sứt Mẻ chém đứt phăng sợi xích Hắc Thiết trên cần gạt. Lồng kính nứt vỡ.)"]])
	_break_cage()
	await story.say([["Bóng Ma Non", "(Rơi nhẹ xuống sàn, thì thầm trước khi tan biến.) Cảm ơn... ấm quá..."]])
	await _wraith_fade()
	SaveManager.s("harbor_state/wraith_freed", true)
	await story.say([["Lão gác tháp Orin", "(Quỳ sụp xuống, hai tay đập vào đống kính vỡ.) Không... không! Đám đá ngầm... ngươi giết hết họ rồi!"]])
	await _offshore([["", "(Ngoài khơi, con tàu tị nạn mất tiếng còi báo động, lao thẳng vào rặng đá ngầm. Tiếng gỗ vỡ vụn và tiếng hét thất thanh chìm dần vào sương.)"]])
	SaveManager.add_axis("light_zeal", 2)
	SaveManager.add_axis("chaos_index", 2)
	SaveManager.set_flag("mq02_outcome", "FREED_WRAITH")
	SaveManager.s("harbor_state/refugee_ship", "WRECKED")


func _opt_keep() -> void:
	await story.say([
		["", "(Ngươi thu kiếm lại, lùi khỏi cần gạt và gật đầu lạnh lùng với Orin. Lão gác tháp nghiến răng, kéo kịch cần gạt xuống hết cỡ.)"],
		["Lão gác tháp Orin", "(Nước mắt đục chảy dài trên gò má nhăn nheo.) Tha thứ cho ta... hãy kêu lớn lên đi..."],
	])
	for ch in chains:
		ch.modulate = Color(0.2, 0.05, 0.3)
	story.shake(3.5, 1.4)
	story.flash(Color(0.8, 0.95, 1.0, 0.7), 0.5)
	await story.say([["Bóng Ma Non", "(Thét lên một hồi dài xé gió.)"]])
	for ch in chains:
		ch.modulate = Color.WHITE
	await _offshore([
		["", "(Con tàu ngoài khơi nghe thấy hướng âm thanh, bẻ lái gấp tránh khỏi bãi đá ngầm và trượt vào bến an toàn.)"],
		["", "(Từ trên boong tàu, hàng chục hành khách da xám xịt, ho ra dịch đen bước xuống Bến Thuyền Gió, mang theo mầm bệnh Hư Không lan khắp cảng.)"],
	])
	SaveManager.add_axis("human_sacrifice", 2)
	SaveManager.add_axis("void_corruption", 2)
	SaveManager.set_flag("mq02_outcome", "KEPT_TORTURE_BEACON")
	SaveManager.s("harbor_state/plague_outbreak", true)
	SaveManager.s("harbor_state/refugee_ship", "DOCKED_PLAGUE")


func _opt_burn() -> void:
	await story.say([["", "(Ngươi chém đứt xích giải thoát Bóng Ma Non, rồi ngay lập tức xé phăng lớp băng trên cánh tay trái, áp thẳng vết rách Hắc Thiết vào chảo đốt lửa rỗng giữa đỉnh tháp.)"]])
	_break_cage()
	beacon.texture = load("res://assets/interior/brazier_lit.png")
	beacon.modulate = Color(0.75, 0.45, 1.0)
	beacon_light.visible = true
	story.flash(Color(0.6, 0.2, 0.9, 0.9), 1.0)
	story.shake(2.5, 1.0)
	await story.say([
		["", "(Ngọn lửa tím–đen bùng lên dữ dội, xé tan màn sương dày trước mặt biển.)"],
		["Lão gác tháp Orin", "(Giật mình quay mặt về phía hơi nóng kỳ dị.) Mùi gì thế này... ngươi điên rồi à? Ngươi đang tự thiêu chính mình bằng thứ đó đấy!"],
		["Kael", "(Nghiến răng, mồ hôi lạnh đổ ròng ròng.) Cầm lái cho chắc đi, mấy người dưới kia..."],
	])
	await story.say([["", "(Bóng Ma Non cúi đầu chào ngươi rồi tan vào gió đêm.)"]])
	await _wraith_fade(true)
	SaveManager.s("harbor_state/wraith_freed", true)
	await _offshore([["", "(Con tàu tị nạn bám theo luồng sáng tím–đen cập bến an toàn. Cánh tay trái của ngươi cháy xém.)"]])
	SaveManager.add_axis("light_zeal", 1)
	SaveManager.add_rot(15)
	GS.hud.blink_rot(2.4)
	SaveManager.set_flag("mq02_outcome", "BURNED_OWN_ARM_FUEL")
	SaveManager.s("harbor_state/refugee_ship", "DOCKED")


func _talk_orin() -> void:
	if q() == 1:
		_orin_scene()
	elif q() >= 3:
		story.say([["Lão gác tháp Orin", "Phòng lưu trữ ở góc sau. Tự vào mà tìm đường sống đi."]])
	else:
		story.say([["Lão gác tháp Orin", "..."]])


func _talk_wraith() -> void:
	story.say([["Bóng Ma Non", "(Nó thở hổn hển từng làn khói lam yếu ớt.) ...lạnh quá..."]])


# ------------------------------------------------------------ CẢNH 4: Phòng lưu trữ đổ nát → Chương 3
func _find_treatise() -> void:
	SaveManager.give_item("item_plague_treatise", true)
	SaveManager.add_codex("RELIC_PLAGUE_TREATISE")
	await story.say([
		["Hồ Sơ Y Thuật Cổ", "(Giữa đống giấy mục, một cuộn da còn nguyên dấu niêm phong thời đại chiến.)"],
		["Hồ Sơ Y Thuật Cổ", "\"...Giống Lúa Mì Kháng Độc có khả năng kìm hãm sự ăn mòn Hư Không, được trồng tại vùng Đồi Windswept gần Trấn Dawnlight...\""],
	])
	SaveManager.set_quest(Q, "DONE")
	set_q(4)
	story.checkpoint("Chương 2 hoàn thành. Đã lưu.")
	story.title_card("Hết Chương 2", "Mục tiêu tiếp theo: Đồi Windswept gần Trấn Dawnlight (Chương 3 sẽ có ở bản sau).", 3.0)


# ------------------------------------------------------------ SQ_02_01 Tiếng Chuông Dưới Lòng Biển
func _talk_tide() -> void:
	match SaveManager.quest(S1):
		"LOCKED":
			await story.say([
				["", "(Lão ngư dân cụt một tay ngồi thẫn thờ trên cuộn dây thừng mục, ánh mắt dán chặt vào bãi đá ngầm lộ ra khi thủy triều rút.)"],
				["Lão ngư dân Tide", "(Thở dài khàn khàn.) Này người lạ... ngoài kia có xác tàu cũ của ta. Khi nước rút, chiếc La Bàn Hắc Thiết vẫn còn trong hòm sắt. Lão già cụt tay này không lội ra được nữa... lấy giúp ta kỷ vật cuối cùng của anh em đoàn tàu được không?"],
			])
			SaveManager.set_quest(S1, "ACTIVE")
			set_sq(S1, 1)
		"ACTIVE":
			if sq(S1) == 2:
				_sq1_choice()
			else:
				story.say([["Lão ngư dân Tide", "Bãi đá ngầm ở phía tây. Nước rút từ giữa trưa tới chiều."]])
		_:
			story.say([["Lão ngư dân Tide", "(Lão không nhìn ngươi.)"]])


func _open_reef_chest() -> void:
	if not _low_tide():
		story.say([["", "Nước đang lên, xác tàu chìm dưới sóng. Quay lại khi thủy triều rút (12:00–18:00)."]])
		return
	for e in corals:
		if is_instance_valid(e) and not e.dead:
			GS.hud.toast("Quái san hô vẫn còn canh giữ hòm sắt!")
			return
	SaveManager.give_item("item_iron_compass")
	SaveManager.give_item("item_voyage_log")
	set_sq(S1, 2)
	await story.say([
		["", "(Trong hòm sắt: La Bàn Hắc Thiết, cùng cuốn Nhật Ký Hải Trình ố nước.)"],
		["Nhật Ký Hải Trình", "\"Đêm thứ tư... quái biển bám theo không dứt. Ta đã trói 6 thủy thủ trẻ vào mỏ neo rồi đẩy xuống nước. Thuyền nhẹ hẳn, lũ quái quay sang ăn thịt họ. Ta sống rồi...\""],
	])


func _sq1_choice() -> void:
	var c: int = await story.choose("TIẾNG CHUÔNG DƯỚI LÒNG BIỂN", "Gia đình các nạn nhân đang đứng cạnh cầu cảng.", [
		"Ném cuốn nhật ký xuống giữa đám đông gia đình các nạn nhân",
		"Đưa riêng cuốn nhật ký cho lão Tide",
	])
	SaveManager.take_item("item_voyage_log")
	SaveManager.take_item("item_iron_compass")
	if c == 0:
		SaveManager.set_flag("sq02_01_outcome", "EXPOSED_CAPTAIN")
		await story.say([
			["", "(Ngươi ném thẳng cuốn nhật ký xuống giữa đám đông gia đình các nạn nhân đứng cạnh cầu cảng. Người nhà nạn nhân gào khóc, xông vào trói chặt lão Tide.)"],
			["Lão ngư dân Tide", "(Hét lên khi bị kéo ra chiếc bè mục.) Ta muốn sống! Đứa nào ở hoàn cảnh đó chẳng làm thế!"],
			["", "(Lão Tide bị thả trôi bè ra khơi.)"],
		])
		SaveManager.give_item("item_silver_hook")
	else:
		SaveManager.set_flag("sq02_01_outcome", "COVERED_CAPTAIN")
		await story.say([
			["", "(Ngươi đưa riêng cuốn nhật ký cho Tide. Lão run rẩy giật lấy cuốn sổ, châm lửa đốt vụn trên ngọn đèn cạnh chân, rồi dúi vào tay ngươi một túi tiền nặng.)"],
			["Lão ngư dân Tide", "(Nói nhỏ, mắt tránh đi.) Ngậm miệng lại là tốt cho cả hai. Cầm lấy đi rồi rời khỏi đây."],
		])
		SaveManager.add_gold(220)
		SaveManager.give_item("item_west_treasure_map")
		GS.hud.toast("+220 Vàng")
	SaveManager.set_quest(S1, "DONE")
	set_sq(S1, 3)
	_refresh()


# ------------------------------------------------------------ SQ_02_02 Ngọn Lửa Trong Đèn Dầu Cá Voi
func _talk_hanna() -> void:
	match SaveManager.quest(S2):
		"LOCKED":
			await story.say([
				["", "(Hanna đang lau chùi những chiếc đèn lồng thủy tinh bụi bặm, ho nhẹ liên tục.)"],
				["Thợ làm đèn Hanna", "Tối nay sương độc dày lắm. Phiền ngươi xuống kho ngầm dưới chân đồi Tháp Canh Bình Minh lấy giúp ta thùng dầu phát quang xanh lam lão Orin để phần."],
			])
			SaveManager.set_quest(S2, "ACTIVE")
			set_sq(S2, 1)
		"ACTIVE":
			if sq(S2) == 2:
				_sq2_finish()
			else:
				story.say([["Thợ làm đèn Hanna", "(Ho khan.) Kho ngầm ở chân đồi, ngay dưới Tháp Canh Bình Minh."]])
		_:
			if SaveManager.flag("sq02_02_outcome") == "DESTROYED_TAINTED_OIL":
				story.say([["Thợ làm đèn Hanna", "(Tiệm đã đóng cửa. Cô ngồi một mình giữa những chiếc đèn tắt.)"]])
			else:
				story.say([["Thợ làm đèn Hanna", "Tối nay đèn sáng rực cả cảng rồi! Với ngươi, giảm giá 30% mọi thứ."]])


func _vex_scene() -> void:
	story.lock(true)
	await story.say([
		["", "(Khi ngươi mở nắp hầm gỗ ẩm thấp, gã buôn lậu Vex đứng nép sau thùng gỗ, giơ tay vỗ nhẹ, cười khẩy.)"],
		["Tên buôn lậu Vex", "(Cười khùng khục, gõ ngón tay vào thùng dầu xanh lam phát sáng yếu ớt.) Chậm thôi anh bạn! Dầu cá voi cái nỗi gì... thứ này là dịch tủy chiết xuất từ xác người chết vì Dịch Hư Không đấy."],
		["Tên buôn lậu Vex", "Đốt lên thì đuổi được quái thật, nhưng ai hít khói lâu cũng mù dần rồi thối phổi mà chết. Con nhỏ làm đèn kia cứ tưởng mình đang cứu cảng!"],
	])
	var c: int = await story.choose("NGỌN LỬA TRONG ĐÈN DẦU CÁ VOI", "Thùng dầu xanh lam phát sáng yếu ớt.", [
		"Đạp vỡ thùng dầu cho chảy xuống cống đá, rồi nói thẳng sự thật cho Hanna",
		"Im lặng vác thùng dầu về giao như không có chuyện gì",
	])
	if c == 0:
		SaveManager.s("harbor_state/sq02_02_choice", "DESTROY")
		story.shake(1.2, 0.3)
		await story.say([["", "(Ngươi đạp vỡ thùng dầu. Thứ dịch xanh lam chảy tràn xuống cống đá rồi tắt lịm. Vex chửi rủa, chuồn mất qua lối sau.)"]])
	else:
		SaveManager.s("harbor_state/sq02_02_choice", "DELIVER")
		SaveManager.give_item("item_tainted_oil")
		await story.say([["", "(Ngươi im lặng vác thùng dầu lên vai. Vex huýt sáo nhìn theo.)"]])
	vex.active = false
	set_sq(S2, 2)
	story.lock(false)


func _talk_vex() -> void:
	if SaveManager.quest(S2) == "ACTIVE" and sq(S2) == 1:
		_vex_scene()
	else:
		story.say([["Tên buôn lậu Vex", "Biến."]])


func _sq2_finish() -> void:
	if str(SaveManager.g("harbor_state/sq02_02_choice", "")) == "DESTROY":
		SaveManager.set_flag("sq02_02_outcome", "DESTROYED_TAINTED_OIL")
		SaveManager.s("harbor_state/night_visibility_mult", 0.8)
		await story.say([
			["", "(Ngươi nói thẳng sự thật cho Hanna.)"],
			["Thợ làm đèn Hanna", "(Sụp xuống ghế, ôm mặt khóc nấc.) Thảo nào mắt ông ta... và cả mắt tôi... Cám ơn ngươi đã ngăn tôi lại."],
			["", "(Hanna đóng cửa tiệm vĩnh viễn. Ban đêm trong cảng tối hơn 20%, nhưng dân chài tránh được mù lòa.)"],
		])
		SaveManager.give_item("item_old_bronze_lantern")
	else:
		SaveManager.set_flag("sq02_02_outcome", "DELIVERED_TO_HANNA")
		SaveManager.take_item("item_tainted_oil")
		SaveManager.s("harbor_state/night_ambush_mult", 0.7)
		SaveManager.s("harbor_state/hanna_discount", 0.3)
		SaveManager.s("harbor_state/fishermen_blinding", true)
		SaveManager.add_gold(160)
		await story.say([
			["Thợ làm đèn Hanna", "(Mỉm cười biết ơn.) May quá có ngươi! Tối nay đèn sáng rực cả cảng rồi."],
			["", "(+160 Vàng, giảm giá 30% vật phẩm. Quái phục kích ban đêm trong cảng giảm 30%... nhưng dân chài sẽ dần bị mù.)"],
		])
	SaveManager.set_quest(S2, "DONE")
	set_sq(S2, 3)


# ------------------------------------------------------------ SQ_02_03 Mảnh Vỡ Của Con Tàu Đắm
func _talk_doran() -> void:
	match SaveManager.quest(S3):
		"LOCKED":
			await story.say([
				["", "(Doran ngồi bệt trên sàn gỗ nồng nặc mùi rượu rẻ tiền, tay ôm khư khư chai rượu cạn.)"],
				["Lão Doran", "(Lè nhè.) Trong Hang Động Ven Biển phía Nam... có xác con tàu cũ của hạm đội. Lấy giùm ta chiếc hộp chì đựng Sổ Điểm Danh Hạm Đội. Có tên mấy thằng bạn cũ của ta trong đó..."],
			])
			SaveManager.set_quest(S3, "ACTIVE")
			set_sq(S3, 1)
		"ACTIVE":
			if sq(S3) == 2:
				_sq3_choice()
			elif sq(S3) == 3:
				story.say([["Lão Doran", "(Lão run run nhìn cuốn sổ trong tay ngươi.)"]])
			else:
				story.say([["Lão Doran", "(Lè nhè.) Hang ở bờ biển phía Nam... men theo bờ cát..."]])
		_:
			story.say([["Lão Doran", "(Lão lặng lẽ uống, không nhìn ngươi.)"]])


func _open_lead_box() -> void:
	SaveManager.give_item("item_fleet_manifest")
	set_sq(S3, 2)
	await story.say([
		["", "(Ngươi vượt qua xác tàu mục, phá khóa chiếc hộp chì. Kẹp giữa trang Sổ Điểm Danh Hạm Đội là một tờ Lệnh Chuyển Tiền Bí Mật.)"],
		["Lệnh Chuyển Tiền Bí Mật", "(Tờ lệnh ghi rõ: năm xưa khi tàu gặp nạn, chính Doran đã đánh tráo rương thuốc giải Hư Không bằng đá sỏi để lấy chỗ chất đầy vàng thỏi lên thuyền cứu sinh của mình.)"],
		["", "(Hàng trăm thủy thủ đoàn đã chết thảm vì không có thuốc giải.)"],
	])


func _sq3_choice() -> void:
	var c: int = await story.choose("MẢNH VỠ CỦA CON TÀU ĐẮM", "Tờ Lệnh Chuyển Tiền Bí Mật nằm trong tay ngươi.", [
		"Đem cuốn sổ đưa cho Trưởng bến cảng Bram công bố",
		"Đặt tờ giấy lên bàn rượu trước mặt Doran",
	])
	if c == 0:
		set_sq(S3, 3)
		story.say([["", "(Ngươi cất cuốn sổ, quay ra cầu cảng tìm Bram.)"]])
	else:
		SaveManager.set_flag("sq02_03_outcome", "BLACKMAILED_DORAN")
		SaveManager.take_item("item_fleet_manifest")
		await story.say([
			["", "(Ngươi đặt tờ giấy lên bàn rượu trước mặt Doran. Cơn say của lão bay sạch trong tích tắc. Lão run bần bật, bò tới gầm giường lôi ra một rương nhỏ rồi châm lửa đốt nát cuốn sổ.)"],
			["Lão Doran", "(Thở dốc.) Cầm đi... cầm hết chỗ vàng với chiếc nhẫn này đi, đừng nói với ai cả!"],
		])
		SaveManager.add_gold(300)
		SaveManager.give_item("item_anti_rot_ring")
		GS.hud.toast("+300 Vàng")
		SaveManager.set_quest(S3, "DONE")
		set_sq(S3, 5)


func _sq3_public() -> void:
	SaveManager.set_flag("sq02_03_outcome", "RETURNED_MANIFEST_PUBLIC")
	SaveManager.take_item("item_fleet_manifest")
	await story.say([
		["", "(Bram đọc tờ lệnh trước bến cảng. Gương mặt ông tối sầm lại.)"],
		["", "(Bram giận dữ xé nát lệnh chuyển tiền cũ, ra lệnh dân cảng tống cổ Doran ra khỏi cổng.)"],
	])
	set_sq(S3, 4)
	_refresh()


func _doran_hut_sword() -> void:
	SaveManager.give_item("item_flagship_broken_sword")
	await story.say([["", "(Trong căn chòi bỏ trống của Doran, dưới gầm giường, ngươi nhặt được Kiếm Gãy Của Soái Hạm.)"]])
	SaveManager.set_quest(S3, "DONE")
	set_sq(S3, 5)
	_refresh()


# ------------------------------------------------------------ SQ_02_04 Lời Hứa Với Biển Sâu
func _talk_lena() -> void:
	match SaveManager.quest(S4):
		"LOCKED":
			await story.say([
				["", "(Người phụ nữ mặc bộ đồ tang bạc màu, đôi tay gầy guộc ôm chặt ngực, nhìn về phía bãi đá chân tháp canh.)"],
				["Người mẹ Lena", "(Giọng vỡ vụn.) Con trai tôi chìm ngoài bãi đá kia... Tôi đã dốc hết 100 Vàng dành dụm nhờ Tu Sĩ Aldous làm lễ cầu siêu. Nhưng nó vẫn chưa yên... anh tìm giúp tôi Mặt Dây Chuyền San Hô Trắng trên cổ nó được không?"],
			])
			SaveManager.set_quest(S4, "ACTIVE")
			set_sq(S4, 1)
		"ACTIVE":
			if sq(S4) == 2:
				story.say([["Người mẹ Lena", "(Bà nhìn chiếc mặt dây chuyền trong tay ngươi, môi run run.)"]])
			else:
				story.say([["Người mẹ Lena", "Bãi đá chân tháp canh... nó ở đâu đó dưới đó."]])
		_:
			if SaveManager.flag("sq02_04_outcome") == "TOLD_TRUTH_TO_LENA":
				story.say([["Người mẹ Lena", "(Bà ngồi trên tảng đá, đôi mắt hoàn toàn trống rỗng.)"]])
			else:
				story.say([["Người mẹ Lena", "Giờ tôi nghe thấy sóng êm hơn rồi."]])


## Gần cổng cảng: tiếng xúc xắc lách cách và tiếng cười ha hả từ con hẻm tối
func _aldous_alley() -> void:
	SaveManager.s("harbor_state/alley_heard", true)
	story.lock(true)
	aldous.active = true
	await story.say([
		["", "(Khi quay về gần cổng cảng, từ trong con hẻm tối vọng ra tiếng xúc xắc lách cách và tiếng cười ha hả của Tu Sĩ Aldous đang đánh bạc cùng mấy gã say.)"],
		["Tu sĩ Aldous", "(Cười khẩy, ném đồng vàng lên bàn.) Con mụ điên trên mỏm đá ấy hả? Nhỏ vài giọt nước muối, lẩm bẩm ba câu vớ vẩn là vét gọn 100 Vàng! Đứa con chết rồi còn làm lễ cầu siêu gì cho tốn công!"],
	])
	story.lock(false)
	_aldous_choice()


func _talk_aldous() -> void:
	_aldous_choice()


func _aldous_choice() -> void:
	story.lock(true)
	var c: int = await story.choose("LỜI HỨA VỚI BIỂN SÂU", "Mặt Dây Chuyền San Hô Trắng nằm trong tay ngươi.", [
		"Túm cổ áo Aldous, ép hắn nôn lại 100 Vàng, rồi nói hết sự thật cho Lena",
		"Kề mũi kiếm vào cổ Aldous, bắt hắn làm lễ cầu siêu tử tế trước mặt Lena",
	])
	SaveManager.take_item("item_white_coral_pendant")
	if c == 0:
		SaveManager.set_flag("sq02_04_outcome", "TOLD_TRUTH_TO_LENA")
		await story.say([["", "(Ngươi túm cổ áo Aldous, ép hắn nôn lại đúng 100 Vàng.)"]])
		aldous.active = false
		await story.go(lena.position + Vector2(24, 10))
		story.lock(true)
		await story.say([
			["", "(Ngươi đem trả tận tay và nói hết sự thật cho Lena.)"],
			["", "(Lena sụp xuống tảng đá, lặng lẽ không còn nói được lời nào, đôi mắt hoàn toàn trống rỗng.)"],
		])
		SaveManager.add_gold(100)
		GS.hud.toast("+100 Vàng")
	else:
		SaveManager.set_flag("sq02_04_outcome", "KEPT_ILLUSION")
		await story.say([["", "(Trong hẻm tối, ngươi kề mũi kiếm vào cổ Aldous, bắt hắn câm miệng đi ra mỏm đá làm lễ cầu siêu tử tế và nghiêm túc trước mặt Lena.)"]])
		var ld: Vector2 = lena.position
		await story.go(ld + Vector2(24, 10))
		story.lock(true)
		aldous.position = ld + Vector2(-26, 6)
		aldous.active = true
		await story.say([
			["", "(Buổi lễ trang nghiêm. Aldous đọc từng câu kinh rõ ràng, không dám liếc về phía ngươi.)"],
			["", "(Sau buổi lễ, Lena lau khô nước mắt, mỉm cười nhẹ nhõm trao kỷ vật cho ngươi.)"],
			["Người mẹ Lena", "Cảm ơn anh... giờ tôi nghe thấy sóng êm hơn rồi."],
		])
		SaveManager.give_item("item_fisher_charm")
	aldous.active = false
	SaveManager.set_quest(S4, "DONE")
	set_sq(S4, 3)
	story.lock(false)
	_refresh()
