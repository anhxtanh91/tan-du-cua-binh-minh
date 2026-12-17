extends Node
## MQ_00_PROLOGUE (tỉnh dậy ở Map_Church_Backroom) + MQ_01_ROTTING_PRAYER "Chương 1: Lời Cầu Nguyện Mục Nát"
## + SQ_01 (Garan, ở npc_garan.gd).
## Khóa kịch bản: 3 item_sun_herb ban ngày -> điều tra hầm mộ ban đêm -> 3 nhánh xử lý NPC_Lyra.
## Không thêm boss thay sự kiện hầm mộ; NPC_Elder_Maren là kẻ đồng lõa.
##
## quest_stage/MQ_01_ROTTING_PRAYER:
##   0 ra làng, tới đài phun nước   1 gặp Lyra trong nhà thờ   2 hái thảo mộc   3 mang thảo mộc về
##   4 chờ 22:00                    5 vào nhà thờ ban đêm       6 trong hầm mộ, tìm nhật ký
##   7 đã đọc nhật ký (Stage 2 tùy chọn + Stage 3 lựa chọn)      8 xong

const W := preload("res://scripts/world.gd")
const LIGHT := preload("res://scripts/light_source.gd")
const FX := preload("res://scripts/fx.gd")
const GHOST := preload("res://scripts/ghost.gd")
const Q := "MQ_01_ROTTING_PRAYER"

const LYRA_DAY := {"idle": [[12, 27], 1.6, true], "walk": [[28, 29, 30, 31], 6, true], "heal": [[11], 1, true]}
const LYRA_NIGHT := {"idle": [[14, 15, 16, 15], 3, true]}
const ELDER := {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}
const TOMA := {"idle": [[21], 1, true]}

var story: Node
var backroom: Node2D
var church: Node2D
var crypt: Node2D
var lyra: Node2D
var lyra_dark: Node2D
var toma: Node2D
var maren: Node2D
var child: Node2D
var toma_village: Node2D
var crystal: Sprite2D
var crystal_light: Node2D
var diary: Sprite2D
var herbs: Array = []
var corpse_spot: Node2D
var dome: Node2D
var church_candles: Array = []
var _was_night := false
var _ch2_started := false


# ------------------------------------------------------------ mục tiêu
func stage() -> int:
	return SaveManager.stage(Q)


func set_stage(s: int) -> void:
	SaveManager.set_stage(Q, s)
	GS.objectives_changed.emit()


func objective() -> String:
	if SaveManager.quest("MQ_00_PROLOGUE") == "ACTIVE":
		if not SaveManager.has_item("key_item_kael_nametag"):
			return "Xem vật nằm cạnh thanh kiếm gãy"
		return "Rời buồng sau, bước ra Làng Peacehaven"
	match stage():
		0:
			return "Chương 1 · Đi tới đài phun nước giữa làng"
		1:
			return "Chương 1 · Vào Nhà Thờ Gỗ gặp Nữ tu Lyra"
		2:
			return "Chương 1 · Hái Thảo Mộc Ánh Sáng ở bìa Rừng Dawnlight, phía đông cổng làng (%d/3)" % int(SaveManager.g("herbs", 0))
		3:
			return "Chương 1 · Mang 3 Thảo Mộc Ánh Sáng về cho Lyra"
		4:
			if _secret_hours():
				return "Chương 1 · Quay lại Nhà Thờ Gỗ (22:00–03:30)"
			return "Chương 1 · Nghỉ ngơi chờ đêm (giường ở buồng sau nhà thờ) — có gì đó không ổn ở nhà thờ"
		5:
			return "Chương 1 · Lần theo vệt máu đen ra sau tấm rèm"
		6:
			return "Chương 1 · Tìm hiểu chuyện gì đang xảy ra dưới hầm mộ"
		7:
			var t := "Chương 1 · Đối mặt Lyra bên Pha Lê Kết Giới"
			if not SaveManager.flag("mq01_maren_confronted"):
				t += "\n(Tùy chọn) Gõ cửa nhà trưởng làng Maren giữa đêm"
			return t
		_:
			return "Chương 1 · Hoàn thành"


func side_objective() -> String:
	match SaveManager.quest("SQ_01_NIGHT_BONE_STEEL"):
		"ACTIVE":
			return "\nPhụ · Thép Từ Xương Đêm: Tro Hư Không %d/3, mang tới lò rèn Garan" % mini(GS.ash, 3)
	return ""


static func _secret_hours() -> bool:
	return GS.in_hours(22.0, 3.5)


static func _day_state() -> bool:
	return GS.in_hours(6.0, 22.0)


# ------------------------------------------------------------ dựng bản đồ
func build() -> void:
	_build_backroom()
	_build_church()
	_build_crypt()
	_build_village()
	_build_woods()
	GS.hour_changed.connect(func(_h): _refresh())
	_refresh()


func _build_backroom() -> void:
	backroom = story.make_room("Map_Church_Backroom", "Buồng sau Nhà Thờ Gỗ", Vector2(288, 224), "floor_wood", "wall_wood")
	var o: Vector2 = backroom.rect.position
	backroom.prop("bed", o + Vector2(60, 96))
	backroom.prop("table", o + Vector2(196, 120))
	backroom.prop("res://assets/env/cref/barrel1.png", o + Vector2(256, 40))
	backroom.wall_prop("bookshelf", o.x + 120)
	backroom.light(o + Vector2(196, 90), 80, Color(1, 0.85, 0.6), 0.8, 0.05)
	backroom.prop("candle", o + Vector2(206, 106), false)
	# thanh kiếm gãy + tấm thẻ tên trên bàn
	var sw = backroom.prop("res://assets/icons/core.png", o + Vector2(186, 104), false, 0.8, 0, Color(0.7, 0.7, 0.75))
	sw.z_index = 1
	story.spot(o + Vector2(196, 128), func():
		return "Xem tấm thẻ kim loại" if not SaveManager.has_item("key_item_kael_nametag") else "",
		_read_nametag, 30.0)
	story.spot(o + Vector2(60, 110), func():
		return "Ngủ tới 22:00" if stage() == 4 and not _secret_hours() else ("Nghỉ ngơi" if stage() >= 1 and stage() < 8 else ""),
		_sleep, 30.0)
	# cửa sang gian chính nhà thờ (phía nam)
	story.spot(o + Vector2(144, 214), func(): return "Ra gian chính nhà thờ", func():
		if SaveManager.quest("MQ_00_PROLOGUE") == "ACTIVE" and not SaveManager.has_item("key_item_kael_nametag"):
			GS.hud.toast("Có thứ gì đó lấp lánh trên bàn...")
		story.go(church.rect.position + Vector2(372, 150)), 34.0)


func _build_church() -> void:
	church = story.make_room("Map_Church_Interior", "Nhà Thờ Gỗ", Vector2(420, 300), "floor_wood", "wall_wood")
	var o: Vector2 = church.rect.position
	church.prop("altar", o + Vector2(210, 70))
	church.wall_prop("curtain", o.x + 300)
	church.wall_prop("bookshelf", o.x + 80)
	for row in range(3):
		for side in [-1, 1]:
			church.prop("res://assets/env/bench.png", o + Vector2(210 + side * 80, 140 + row * 44))
	for x in [150.0, 270.0]:
		church.prop("candle", o + Vector2(x, 60), false)
		church_candles.append(church.light(o + Vector2(x, 50), 70, Color(1, 0.85, 0.55), 0.9, 0.12))
	# Lyra (HEALER) ban ngày
	lyra = story.npc("Nữ tu Lyra", LYRA_DAY, o + Vector2(210, 100), _talk_lyra)
	# cửa ra làng (nam) + cửa buồng sau (đông)
	story.spot(o + Vector2(210, 292), func(): return "Ra Làng Peacehaven", _exit_church, 34.0)
	story.spot(o + Vector2(372, 140), func(): return "Vào buồng sau", func():
		story.go(backroom.rect.position + Vector2(144, 190)), 30.0)
	# tấm rèm sau bệ thờ
	story.spot(o + Vector2(300, 60), func(): return "Vén tấm rèm", _curtain, 36.0)


func _build_crypt() -> void:
	crypt = story.make_room("Map_Church_Crypt", "Hầm Mộ Nhà Thờ", Vector2(500, 340), "floor_crypt", "wall_crypt")
	crypt.ambient = Color(0.32, 0.22, 0.42, 1)
	var o: Vector2 = crypt.rect.position
	crypt.prop("stairs", o + Vector2(44, 330), false)
	for x in [120.0, 200.0, 300.0, 380.0, 460.0]:
		crypt.prop("res://assets/env/tomb.png", o + Vector2(x, 30), true, 1.0, 8.0, Color(0.7, 0.65, 0.8))
	for x in [60.0, 440.0]:
		crypt.wall_prop("chains", o.x + x)
		crypt.prop("candle", o + Vector2(x, 70), false)
		crypt.light(o + Vector2(x, 60), 60, Color(0.9, 0.6, 1.0), 0.7, 0.2)
	# Pha Lê Kết Giới ở trung tâm
	crystal = crypt.prop("res://assets/env/crystal.png", o + Vector2(300, 150), true, 3.0, 12.0, Color(1.0, 0.95, 0.75))
	crystal_light = crypt.light(o + Vector2(300, 120), 140, Color(1.0, 0.9, 0.55), 1.3, 0.15)
	# bàn đá + Toma bị trói
	crypt.prop("stone_table", o + Vector2(200, 190))
	toma = story.npc("Kẻ lữ hành Toma", TOMA, o + Vector2(200, 186), _talk_toma)
	toma.lying = true
	toma.solid = false
	# Lyra biến dị bóng tối
	lyra_dark = story.npc("Lyra", LYRA_NIGHT, o + Vector2(252, 178), _talk_lyra_dark, Color(1.0, 0.85, 1.0))
	# nhật ký đẫm máu trên bàn đá cạnh lối vào
	crypt.prop("table", o + Vector2(100, 290))
	diary = crypt.prop("diary", o + Vector2(100, 280), false)
	diary.z_index = 1
	story.spot(o + Vector2(100, 300), func():
		return "Đọc cuốn nhật ký" if stage() >= 6 and not SaveManager.has_codex("RELIC_LYRA_DIARY") else "",
		_read_diary, 30.0)
	story.spot(o + Vector2(44, 318), func(): return "Lên nhà thờ", func():
		story.go(church.rect.position + Vector2(300, 90)), 30.0)


func _build_village() -> void:
	maren = story.npc("Trưởng làng Maren", ELDER, W.FOUNTAIN + Vector2(58, 8), _talk_maren)
	child = story.npc_tex("Đứa trẻ", "res://assets/env/cref/kid.png", W.WELL + Vector2(-34, 6), _talk_child)
	toma_village = story.npc("Toma", {"idle": [[21, 37], 1.6, true]}, W.CHURCH_DOOR + Vector2(60, 40), func():
		story.say([["Toma", "Ngươi... đã dùng chính máu mình thay cho ta. Ta không biết trả ơn thế nào. Nếu có dịp tới Bến Thuyền Gió, cứ nhắc tên Toma."]]))
	toma_village.active = false
	story.npc_tex("", "res://assets/interior/notice_board.png", W.NOTICE, _read_notice).text_func = func(): return "Đọc bảng thông báo"
	story.spot(W.CHURCH_DOOR, func(): return "Vào Nhà Thờ Gỗ", _enter_church, 30.0)
	story.spot(W.MAREN_DOOR, func(): return "Gõ cửa nhà trưởng làng" if not _day_state() else "", _knock_maren, 30.0)
	# vòm kết giới ánh sáng vàng nhạt bao trùm mái nhà
	dome = Node2D.new()
	dome.set_script(preload("res://scripts/story/barrier_dome.gd"))
	dome.rect = W.VILLAGE.grow(30)
	story.main.add_child(dome)


func _build_woods() -> void:
	# 3 Thảo Mộc Ánh Sáng ở bìa Rừng Dawnlight (đông cổng làng) + xác lính tuần tra
	var spots := [Vector2(1260, 640), Vector2(1560, 1040), Vector2(1820, 560)]
	var world = story.main.world
	for i in range(spots.size()):
		var p: Vector2 = _free_point(world, spots[i])
		var sp: Sprite2D = story.sprite("res://assets/interior/sun_herb.png", p)
		var l := LIGHT.new()
		l.radius = 36.0
		l.color = Color(1.0, 0.9, 0.5)
		l.base_energy = 0.9
		l.night_only = false
		l.position = p + Vector2(0, -8)
		story.main.add_child(l)
		var idx := i
		var it: Node2D = story.spot(p, func():
			return "Hái Thảo Mộc Ánh Sáng" if stage() == 2 and sp.visible else "",
			func(): _pick_herb(idx), 22.0)
		herbs.append([sp, l, it])
	var cp: Vector2 = _free_point(world, W.CLEARING + Vector2(60, 60))
	story.sprite("res://assets/interior/corpse.png", cp)
	corpse_spot = story.spot(cp, func():
		return "Lục soát xác lính tuần tra" if not SaveManager.has_codex("RELIC_OLD_WATCHTOWER") else "",
		func():
			SaveManager.add_codex("RELIC_OLD_WATCHTOWER")
			story.say([["Xác lính tuần tra", "Bộ giáp biên giới đã gỉ. Trong túi áo có mảnh giấy nhàu:\n\"...Kinh Đô Aurelia ngừng cấp đá sáng và quân nhu cho các tháp canh ngoài Đồng Hoang Triumph. Lửa hiệu tắt từ tháng trước. Không ai tới thay ca.\""]]), 26.0)


func _free_point(world, p: Vector2) -> Vector2:
	# tránh cây/vật cản: thử các điểm quanh p, chọn chỗ không chạm va chạm tĩnh
	var space: PhysicsDirectSpaceState2D = story.main.get_world_2d().direct_space_state
	for r in range(0, 160, 12):
		for a in range(12):
			var q := p + Vector2(cos(a * TAU / 12), sin(a * TAU / 12)) * r
			var params := PhysicsPointQueryParameters2D.new()
			params.position = q
			params.collision_mask = 1
			var ok := space.intersect_point(params, 1).is_empty()
			for tp in world.tree_positions:
				if tp.distance_to(q) < 26.0:
					ok = false
					break
			if ok:
				return q
	return p


# ------------------------------------------------------------ trạng thái theo giờ
func _process(_delta: float) -> void:
	if story == null or GS.player == null:
		return
	var night := not _day_state()
	if night != _was_night:
		_was_night = night
		_refresh()
	# Stage 0: tiến gần đài phun nước -> Maren chặn đường
	if SaveManager.quest(Q) == "ACTIVE" and stage() == 0 and _day_state() and story.current_room == null and not story.cutscene:
		if GS.player.global_position.distance_to(W.FOUNTAIN) < 110.0:
			_maren_intro()
	# bắt đầu Chương 2 sau khi rời hầm mộ
	if SaveManager.quest(Q) == "DONE" and not _ch2_started and story.current_room == null and not story.cutscene:
		_ch2_started = true
		story.ch2.begin()
	if dome:
		dome.integrity = float(SaveManager.g("peacehaven_state/barrier_integrity", 1.0))


func _refresh() -> void:
	if lyra == null:
		return
	var day := _day_state()
	var st := stage()
	var outcome: String = str(SaveManager.flag("mq01_outcome"))
	var lyra_alive: bool = SaveManager.g("peacehaven_state/lyra_alive", true)
	lyra.active = day and lyra_alive
	lyra_dark.active = not day and lyra_alive and outcome == "NONE"
	toma.active = not day and outcome == "NONE" and st >= 5
	maren.active = day
	child.active = day and float(SaveManager.g("peacehaven_state/villager_casualty_rate", 0.0)) < 0.5
	toma_village.active = day and bool(SaveManager.g("peacehaven_state/toma_survived", false)) and outcome == "SACRIFICED_SELF"
	# nhà thờ ban đêm: tối om, không đèn; vệt máu đen từ bệ thờ ra sau tấm rèm
	var night_secret := not day and st >= 4 and outcome == "NONE"
	for c in church_candles:
		c.visible = day
	church.ambient = Color(0.16, 0.13, 0.22, 1) if not day else Color(0, 0, 0, 0)
	church.decals.clear()
	if night_secret:
		var o: Vector2 = church.rect.position
		for i in range(14):
			var t := i / 13.0
			church.decals.append([o + Vector2(lerpf(214, 300, t), lerpf(86, 58, t)) + Vector2(sin(i * 1.7) * 3, 0), Color(0.12, 0.02, 0.05, 0.9), 3.0 + (i % 3)])
	church.queue_redraw()
	crystal.visible = outcome != "DESTROYED_CRYSTAL"
	crystal_light.visible = crystal.visible
	if story.current_room == church or story.current_room == crypt:
		GS.ambient_override = story.current_room.ambient


# ------------------------------------------------------------ MQ_00_PROLOGUE: tỉnh dậy
func wake_up() -> void:
	story.go_instant(backroom.rect.position + Vector2(144, 112), "Map_Church_Backroom")
	story.lock(true)
	await story.wait(1.0)
	await story.fade(0.0, 2.0)
	await story.say([
		["", "(Tiếng giọt nước nhỏ đều xuống sàn gỗ. Ánh sáng 6 giờ sáng lọt qua khe ván.)"],
		["???", "...Đây là đâu? Ta... là ai?"],
		["", "(Cánh tay trái quấn băng cháy xém. Dưới lớp băng, những vệt mạch đen lạnh buốt bò ngoằn ngoèo.)"],
	])
	story.lock(false)
	story.title_card("Làng Peacehaven", "Vương Quốc Solaria · Kỷ Nguyên Mài Mòn (Era of Attrition)", 2.0)
	GS.objectives_changed.emit()
	story.checkpoint("")


func _read_nametag() -> void:
	SaveManager.give_item("key_item_kael_nametag")
	SaveManager.add_codex("RELIC_KAEL_NAMETAG")
	await story.say([
		["", "Cạnh thanh đại kiếm sứt mẻ là một tấm thẻ kim loại xỉn màu. Khắc một chữ duy nhất:"],
		["", "K A E L"],
		["Kael", "...Kael. Là tên của ta sao? (Không có ký ức nào trả lời.)"],
	])
	GS.objectives_changed.emit()


func _sleep() -> void:
	if stage() == 4 and not _secret_hours():
		await story.fade(1.0, 0.6)
		GS.skip_to_hour(22.0)
		GS.player.hp = GS.player.max_hp
		_refresh()
		await story.wait(0.6)
		await story.fade(0.0, 0.8)
		GS.hud.toast("22:00. Ngôi làng im phăng phắc.")
		GS.objectives_changed.emit()
		story.checkpoint("")
	else:
		GS.player.hp = GS.player.max_hp
		GS.player.stamina = GS.player.max_stamina
		GS.hud.toast("Nghỉ ngơi một lát. HP và thể lực hồi đầy.")


# ------------------------------------------------------------ ra vào nhà thờ
func _exit_church() -> void:
	if SaveManager.quest("MQ_00_PROLOGUE") == "ACTIVE":
		if not SaveManager.has_item("key_item_kael_nametag"):
			GS.hud.toast("Có thứ gì đó lấp lánh trên bàn trong buồng sau...")
		SaveManager.set_quest("MQ_00_PROLOGUE", "DONE")
		SaveManager.set_quest(Q, "ACTIVE")
		SaveManager.s("kael_status/current_chapter", 1)
		set_stage(0)
		await story.go(W.CHURCH_DOOR + Vector2(0, 22))
		await story.title_card("Chương 1: Lời Cầu Nguyện Mục Nát", "Quảng trường Làng Peacehaven", 2.2)
		story.checkpoint("")
		return
	story.go(W.CHURCH_DOOR + Vector2(0, 22))


func _enter_church() -> void:
	var st := stage()
	if not _day_state() and (st < 4 or SaveManager.quest(Q) != "ACTIVE"):
		if SaveManager.flag("mq01_outcome") != "NONE" or SaveManager.quest(Q) == "DONE":
			story.go(church.rect.position + Vector2(210, 270))
			return
		story.say([["Cửa nhà thờ", "Khóa trái. Từ dưới hầm vọng lên tiếng thở dốc... và một thứ ánh sáng tím le lói qua khe cửa."]])
		return
	await story.go(church.rect.position + Vector2(210, 270))
	_refresh()
	if st == 4 and _secret_hours():
		set_stage(5)
		story.say([["", "Nhà thờ tối om. Không một ngọn nến. Dưới sàn, một vệt máu đen đặc kéo dài từ bệ thờ vào sau tấm rèm."]])


func _curtain() -> void:
	var st := stage()
	if st >= 5 and st < 8 and not _day_state():
		await story.go(crypt.rect.position + Vector2(60, 300))
		_refresh()
		if st == 5:
			set_stage(6)
			_crypt_cutscene()
		return
	story.say([["Tấm rèm", "Tấm rèm nhung đỏ dày. Phía sau là một ô cửa gỗ thấp, cài then từ bên dưới."]])


func _crypt_cutscene() -> void:
	story.lock(true)
	await story.wait(0.4)
	lyra_dark.play("idle")
	await story.say([
		["", "Ở trung tâm hầm mộ, một hình dạng bóng tối vặn vẹo đang cúi xuống bàn đá."],
		["", "Là Lyra. Những sợi mạch tím từ tay cô ghim vào lồng ngực một gã lữ hành bị trói, rút sinh lực của hắn bơm thẳng vào khối Pha Lê Kết Giới."],
		["Kẻ lữ hành Toma", "...cứu... ta..."],
		["", "Lyra khựng lại, quay về phía khối pha lê như đang kiểm tra mạch kết giới. Cô chưa nhận ra ngươi."],
	])
	story.lock(false)
	GS.hud.toast("Trên bàn đá cạnh lối vào có một cuốn sổ bìa đỏ...")


func _read_diary() -> void:
	SaveManager.give_item("item_lyra_diary", true)
	SaveManager.add_codex("RELIC_LYRA_DIARY")
	await story.say([
		["Nhật Ký Đẫm Máu", "\"...Mẹ nói dòng máu nhà ta mang lời nguyền từ cuộc đại chiến năm trăm năm trước. Giờ thì ta hiểu bà muốn nói gì.\""],
		["Nhật Ký Đẫm Máu", "\"Nếu một đêm ta không uống sinh lực người sống, ta sẽ hóa thành thứ đó hoàn toàn. Và vòm kết giới, thứ duy nhất giữ lũ quỷ ngoài Rừng Dawnlight tránh xa Peacehaven, sẽ sụp theo.\""],
		["Nhật Ký Đẫm Máu", "\"Xin Aureon tha thứ. Ta chỉ chọn những người lạ. Những người không ai chờ họ trở về.\""],
	])
	set_stage(7)


# ------------------------------------------------------------ NPC
func _talk_lyra() -> void:
	var st := stage()
	var p = GS.player
	var heal: bool = p.hp < p.max_hp
	p.hp = p.max_hp
	if heal:
		lyra.play("heal")
	var lines := []
	if SaveManager.quest(Q) != "ACTIVE" and SaveManager.quest(Q) != "DONE":
		lines = [["Nữ tu Lyra", "Ngài tỉnh rồi. Dân làng tìm thấy ngài ngất bên bìa rừng. Ra ngoài hít thở chút đi, trưởng làng muốn gặp ngài."]]
	elif st <= 1:
		set_stage(2)
		lines = [
			["Nữ tu Lyra", "Ngài Kael phải không? Trưởng làng nói ngài muốn giúp nhà thờ... Ánh Sáng thật nhân từ."],
			["Nữ tu Lyra", "Kết giới cầu nguyện che chở làng này cần được duy trì. Xin ngài ra bìa Rừng Dawnlight, phía đông cổng làng, hái giúp ta 3 Thảo Mộc Ánh Sáng."],
			["Nữ tu Lyra", "Chúng phát sáng vàng nhạt, dễ thấy lắm. Nhớ về trước khi trời tối."],
		]
	elif st == 2:
		lines = [["Nữ tu Lyra", "Thảo Mộc Ánh Sáng mọc ở bìa rừng phía đông. Cẩn thận lũ sói."]]
	elif st == 3:
		set_stage(4)
		SaveManager.s("herbs", 0)
		lines = [
			["Nữ tu Lyra", "Đủ ba cây rồi. Cảm ơn ngài... thật lòng."],
			["Nữ tu Lyra", "Ngài nên nghỉ ngơi sớm. Đêm ở Peacehaven... dài lắm. Buồng sau vẫn để giường cho ngài."],
		]
		story.checkpoint("")
	elif SaveManager.flag("mq01_outcome") == "SPARED_LYRA_SECRET":
		lines = [["Nữ tu Lyra", "(Cô không nhìn thẳng vào mắt ngài.) Để ta chữa cho ngài... Miễn phí. Mãi mãi miễn phí."]]
		if heal:
			lines.append(["Hệ thống", "HP hồi đầy. Lời cầu nguyện của Lyra làm chậm sự mục rữa trên tay trái (-5% mỗi ngày)."])
	elif SaveManager.flag("mq01_outcome") == "SACRIFICED_SELF":
		lines = [["Nữ tu Lyra", "Mạch tím trên tay ngài... là vì ta. Ít nhất hãy để ta băng lại cho ngài."]]
	else:
		lines = [["Nữ tu Lyra", "Ánh Sáng sẽ khép những vết thương này lại." if heal else "Ngài không bị thương. Nhưng vết mạch đen trên tay ngài... Ánh Sáng của ta không chạm tới được."]]
	if heal and lines.size() < 3:
		lines.append(["Hệ thống", "HP hồi đầy."])
	story.say(lines)


func _talk_lyra_dark() -> void:
	if stage() < 7:
		story.say([["Lyra", "(Cô không quay lại. Giọng khàn đặc như hai người cùng nói.) ...Ai đó? Đi đi. Đừng nhìn."]])
		return
	_final_choice()


func _talk_toma() -> void:
	story.say([["Kẻ lữ hành Toma", "(Hơi thở yếu ớt. Đôi mắt đờ đẫn nhìn ngươi cầu cứu.)"]])


func _maren_intro() -> void:
	set_stage(1)
	story.lock(true)
	maren.face = -1.0
	await story.say([
		["Trưởng làng Maren", "À, kẻ lạ tỉnh rồi đấy à. Ta là Maren, trưởng làng."],
		["", "(Lão liếc cánh tay quấn băng của ngươi rất lâu, ánh mắt đầy tính toán.)"],
		["Trưởng làng Maren", "Khách vãng lai dạo này hay bỏ đi không từ biệt lắm, cứ nửa đêm là biến mất. Thời buổi này, ai mà giữ được ai."],
		["Trưởng làng Maren", "Nữ tu Lyra đã cứu mạng ngươi. Vào nhà thờ giúp cô ấy một tay đi, coi như trả ơn cứu mạng."],
	])
	story.lock(false)


func _talk_maren() -> void:
	var lines := []
	match SaveManager.flag("mq01_outcome"):
		"DESTROYED_CRYSTAL":
			lines = [["Trưởng làng Maren", "Ngươi... ngươi đã giết tất cả chúng ta. Cút khỏi Peacehaven!"]]
		"SPARED_LYRA_SECRET":
			lines = [["Trưởng làng Maren", "(Lão gật đầu với ngươi như với một đồng bọn.) Ngươi hiểu chuyện hơn ta tưởng."]]
		"SACRIFICED_SELF":
			lines = [["Trưởng làng Maren", "Kết giới yếu đi một nửa rồi. Hy vọng cái giá ngươi trả là đủ."]]
		_:
			if stage() <= 1:
				lines = [["Trưởng làng Maren", "Nhà thờ ở phía tây quảng trường. Lyra đang đợi."]]
			else:
				lines = [["Trưởng làng Maren", "Làm việc của ngươi đi. Và đêm xuống thì đừng đi lung tung."]]
	story.say(lines)


func _knock_maren() -> void:
	if stage() == 7 and SaveManager.quest(Q) == "ACTIVE":
		SaveManager.set_flag("mq01_maren_confronted", true)
		await story.say([
			["Trưởng làng Maren", "(Khe cửa hé ra. Gương mặt lão trắng bệch.) Ngươi... đã xuống hầm rồi phải không."],
			["Trưởng làng Maren", "Phải. Cả làng đều biết. Từ đứa trẻ bên giếng tới lão thợ rèn. Lyra đổi người ngoài lấy bình yên cho chúng ta."],
			["Trưởng làng Maren", "Ngươi nghĩ bọn ta có lựa chọn à? Kinh Đô Aurelia không còn cử quân tuần tra từ nhiều năm rồi. Tháp canh sụp, đường buôn tắt. Ngoài kia là quỷ."],
			["Trưởng làng Maren", "Đó là cách duy nhất còn sót lại để sống. Giờ thì... đi đi. Và làm ơn, đừng phá hỏng nó."],
		])
		GS.objectives_changed.emit()
		return
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		story.say([["Nhà trưởng làng", "(Không ai trả lời. Cánh cửa bị cào nát.)"]])
		return
	story.say([["Nhà trưởng làng", "Đi đi! Đêm rồi, không mở cửa cho ai hết!"]])


func _talk_child() -> void:
	SaveManager.add_codex("ORAL_PEACEHAVEN_NURSERY")
	story.say([["Đứa trẻ", "♪ Đêm xuống đóng chặt cửa, đừng nhìn qua khe rèm, Nữ Tu đi gõ cửa, tìm người đổi bình yên... ♪"]])


func _read_notice() -> void:
	var lines := [["Bảng thông báo", "TÌM NGƯỜI MẤT TÍCH:\n· Thương nhân Bertram (vải, từ Trấn Dawnlight)  · Lữ khách Hela và con trai\n· Người đưa thư Osric  · Thợ săn Gunnar  · Thương nhân muối Corwin (từ Aethelport)"],
		["Bảng thông báo", "Tất cả đều ghé làng trong tháng trước. Không ai thấy họ rời đi."]]
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		lines.append(["Bảng thông báo", "(Một tờ mới, nét chữ run rẩy: \"Kẻ mang thẻ tên KAEL đã đập vỡ kết giới. Đêm đó, sáu phần mười làng không còn nữa.\")"])
	story.say(lines)


func _pick_herb(i: int) -> void:
	var h: Array = herbs[i]
	h[0].visible = false
	h[1].visible = false
	var n := int(SaveManager.g("herbs", 0)) + 1
	SaveManager.s("herbs", n)
	FX.spawn_text(story.ysort, GS.player.global_position + Vector2(0, -24), "+1 Thảo Mộc Ánh Sáng (%d/3)" % n, Color(1, 0.95, 0.6))
	if n >= 3:
		set_stage(3)
		GS.hud.toast("Đủ 3 Thảo Mộc Ánh Sáng. Mang về cho Lyra.")
	GS.objectives_changed.emit()


# ------------------------------------------------------------ STAGE 3: ba nhánh lựa chọn
func _final_choice() -> void:
	story.lock(true)
	await story.say([
		["Lyra", "(Cô quay lại. Nửa gương mặt vẫn là Lyra, nửa kia là bóng tối đang sôi.) Ngài đọc rồi... phải không?"],
		["Lyra", "Vậy ngài biết. Nếu ta dừng lại, ta thành quái vật, kết giới sụp, cả làng chết. Nếu ta tiếp tục... người lạ chết."],
		["Lyra", "Hoặc... (cô nhìn chằm chằm vào cánh tay trái của ngài) ...thứ đang chảy trong mạch tay ngài. Nó cũng là Hư Không. Nó có thể nuôi khối pha lê thay cho máu người."],
	])
	var c: int = await story.choose("BA NHÁNH LỰA CHỌN", "Pha Lê Kết Giới rung lên bên cạnh. Toma thoi thóp trên bàn đá.", [
		"Đập vỡ Pha Lê Kết Giới và kết liễu Lyra",
		"Tha cho Lyra, giữ bí mật và chấp nhận việc hiến tế người lạ tiếp tục",
		"Dùng mảnh vỡ Hư Không trên tay trái, tự truyền năng lượng thay cho vật tế",
	])
	match c:
		0:
			await _outcome_destroy()
		1:
			await _outcome_spare()
		2:
			await _outcome_sacrifice()
	SaveManager.set_quest(Q, "DONE")
	set_stage(8)
	_refresh()
	story.lock(false)
	story.checkpoint("Chương 1 hoàn thành. Đã lưu.")


func _outcome_destroy() -> void:
	story.shake(4.0, 0.8)
	story.flash(Color(1, 0.95, 0.7, 1), 0.8)
	crystal.visible = false
	crystal_light.visible = false
	FX.spawn_ring(story.ysort, crystal.position + Vector2(0, -20), 80.0, Color(1, 0.9, 0.5))
	await story.say([["", "Thanh kiếm sứt mẻ giáng xuống. Khối pha lê vỡ tan thành ngàn mảnh sáng."], ["Lyra", "...Không... Ngài vừa giết cả làng..."]])
	var tw := lyra_dark.create_tween()
	tw.tween_property(lyra_dark, "modulate:a", 0.0, 1.2)
	await tw.finished
	SaveManager.add_axis("light_zeal", 3)
	SaveManager.add_axis("chaos_index", 2)
	SaveManager.add_rot(5)
	SaveManager.set_flag("mq01_outcome", "DESTROYED_CRYSTAL")
	SaveManager.s("peacehaven_state/barrier_integrity", 0.0)
	SaveManager.s("peacehaven_state/toma_survived", false)
	SaveManager.s("peacehaven_state/lyra_alive", false)
	SaveManager.s("peacehaven_state/villager_casualty_rate", 0.6)
	lyra_dark.modulate.a = 1.0
	_refresh()
	await story.say([["", "Trên mặt đất, vòm kết giới vàng nhạt rạn vỡ như vỏ trứng. Từ Rừng Dawnlight, tiếng gào của lũ quỷ tàn dư dâng lên."]])
	# quái tràn vào làng ngay trong đêm
	await story.go(W.CHURCH_DOOR + Vector2(0, 22))
	for p in [Vector2(300, 640), Vector2(700, 700), Vector2(560, 1000), Vector2(820, 1100), Vector2(380, 1000), Vector2(860, 860)]:
		var g := GHOST.new()
		g.position = p
		story.ysort.add_child(g)
	story.main.villager_losses(0.6)
	GS.hud.toast("Kết giới đã sụp! Quỷ tàn dư tràn vào Peacehaven!")


func _outcome_spare() -> void:
	await story.say([
		["", "Ngươi hạ kiếm xuống. Lyra cúi đầu, rồi quay lại với bàn đá."],
		["Kẻ lữ hành Toma", "...không... xin đừng..."],
		["", "Ánh sáng trong khối pha lê dâng lên rực rỡ. Hơi thở trên bàn đá tắt hẳn."],
	])
	var tw := toma.create_tween()
	tw.tween_property(toma, "modulate", Color(0.4, 0.35, 0.45, 0.0), 1.5)
	await tw.finished
	SaveManager.add_axis("human_sacrifice", 3)
	SaveManager.add_axis("void_corruption", 1)
	SaveManager.set_flag("mq01_outcome", "SPARED_LYRA_SECRET")
	SaveManager.s("peacehaven_state/barrier_integrity", 1.0)
	SaveManager.s("peacehaven_state/toma_survived", false)
	SaveManager.s("peacehaven_state/lyra_alive", true)
	SaveManager.s("peacehaven_state/villager_casualty_rate", 0.0)
	SaveManager.s("peacehaven_state/lyra_rot_slow", 0.05)
	await story.say([["Lyra", "Cảm ơn ngài... Từ nay, ngài tới nhà thờ lúc nào ta cũng chữa miễn phí. Lời cầu nguyện của ta sẽ làm chậm thứ đang ăn mòn tay ngài."]])


func _outcome_sacrifice() -> void:
	story.flash(Color(0.4, 0.1, 0.6, 0.8), 1.0)
	story.shake(2.0, 1.2)
	await story.say([
		["", "Ngươi tháo băng, ấn bàn tay trái lên khối pha lê. Mạch đen dưới da bùng lên lạnh buốt."],
		["", "Năng lượng Hư Không chảy ngược vào pha lê. Đau như có ai rút từng sợi gân ra khỏi cánh tay."],
		["Lyra", "Ngài... điên rồi. (Cô vội cắt dây trói cho Toma.)"],
	])
	SaveManager.add_axis("light_zeal", 1)
	SaveManager.add_axis("void_corruption", 2)
	SaveManager.add_rot(15)
	SaveManager.set_flag("mq01_outcome", "SACRIFICED_SELF")
	SaveManager.s("peacehaven_state/barrier_integrity", 0.5)
	SaveManager.s("peacehaven_state/toma_survived", true)
	SaveManager.s("peacehaven_state/lyra_alive", true)
	SaveManager.s("peacehaven_state/villager_casualty_rate", 0.0)
	toma.active = false
	await story.say([["Lyra", "Kết giới vẫn đứng... nhưng chỉ còn một nửa sức. Và ta vẫn là ta. Lần đầu tiên sau nhiều năm."]])


func on_loaded() -> void:
	_refresh()
	if SaveManager.flag("mq01_outcome") == "DESTROYED_CRYSTAL":
		story.main.villager_losses(0.6)
	_ch2_started = SaveManager.quest("MQ_02_BLIND_LIGHTHOUSE") != "LOCKED"
