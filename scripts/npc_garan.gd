extends Node2D
## Thợ rèn Garan – lịch trình theo giờ:
##   06:00–18:00  Lò rèn (Vị trí A): nâng cấp kiếm bằng Mảnh Pha Lê
##   18:00–00:00  Ngủ trong nhà (cửa khoá: "Đã đóng cửa")
##   00:00–03:00  Nghĩa địa (Vị trí B): rèn kỹ năng bóng tối bằng Tro Hư Không + nhiệm vụ phụ
##   03:00–06:00  Về nhà ngủ

const W := preload("res://scripts/world.gd")
const WALK_SPEED := 45.0
const SU := preload("res://scripts/sprite_util.gd")
var sprite: AnimatedSprite2D

var reach := 24.0
var is_hidden := false
var path: Array[Vector2] = []
var current_slot := ""
var face := 1.0
var _t := 0.0
var met := false


func _ready() -> void:
	add_to_group("interactable")
	sprite = SU.make_sprite("res://assets/npc", {
		"hammer": [[17, 18], 4, true],
		"walk": [[33, 34, 35, 36], 6, true],
		"idle": [[19, 32], 1.6, true],
	}, Vector2(-22, -46))
	add_child(sprite)
	_add_body()
	current_slot = _slot()
	_snap_to_slot()


func _slot() -> String:
	if GS.in_hours(6, 18):
		return "forge"
	if GS.in_hours(0, 3):
		return "grave"
	return "home"


func _snap_to_slot() -> void:
	path.clear()
	match current_slot:
		"forge":
			position = W.FORGE_SPOT
			is_hidden = false
		"grave":
			position = W.GRAVE_SPOT
			is_hidden = false
		_:
			position = W.GARAN_DOOR
			is_hidden = true


func _process(delta: float) -> void:
	_t += delta
	var s := _slot()
	if s != current_slot:
		_route(current_slot, s)
		current_slot = s
	if not path.is_empty():
		var tgt: Vector2 = path[0]
		var d := tgt - position
		if abs(d.x) > 0.5:
			face = sign(d.x)
		if not _blocked_by_player(tgt):
			position = position.move_toward(tgt, WALK_SPEED * delta * GS.time_speed)
		if position.distance_to(tgt) < 0.5:
			path.pop_front()
			if path.is_empty() and current_slot == "home":
				is_hidden = true
	_update_sprite()
	queue_redraw()


func _route(from: String, to: String) -> void:
	is_hidden = false
	if from == "home":
		position = W.GARAN_DOOR
	path.clear()
	match to:
		"forge":
			path = [W.FORGE_SPOT]
		"grave":
			path = [W.PLAZA, W.GRAVE_SPOT]
		"home":
			if from == "grave":
				path = [W.PLAZA, W.GARAN_DOOR]
			else:
				path = [W.GARAN_DOOR]


func is_walking() -> bool:
	return not path.is_empty()


func always_interactable() -> bool:
	return true


func interact_text() -> String:
	if is_hidden:
		return "Gõ cửa lò rèn"
	return "Nói chuyện với Garan"


func interact() -> void:
	var hud = GS.hud
	if is_hidden:
		hud.show_dialog([["Cửa lò rèn", "Đã đóng cửa.\n(Tiếng ngáy như bễ thổi lửa vọng ra từ bên trong...)"]])
		return
	if is_walking():
		var where := "lò rèn" if current_slot == "forge" else ("nhà" if current_slot == "home" else "... đâu đó")
		hud.show_dialog([["Garan", "Đừng cản đường, ta đang tới %s." % where]])
		return
	if current_slot == "forge":
		_day_talk()
	elif current_slot == "grave":
		_night_talk()


# ------------------------------------------------------------ ban ngày
func _day_talk() -> void:
	var hud = GS.hud
	if not met:
		met = true
		var lines := [
			["Garan", "Kael. Lại mất ngủ à? Cánh tay ngươi... vết nứt đó lan rộng hơn hôm qua."],
			["Kael", "Đêm qua chúng lại vượt hàng rào. Kiếm của ta cùn như dao bếp."],
			["Garan", "Mang Mảnh Pha Lê từ lũ Sói Bờm Nắng về đây, ta mài lại cho."],
		]
		if GS.quest_state == 0:
			lines.append(["Garan", "Còn nữa... (hạ giọng) Nếu muốn thứ vũ khí thật sự chém được bóng tối, gặp ta ở nghĩa địa sau làng lúc nửa đêm. Mang theo 3 Tro Hư Không."])
			lines.append(["Hệ thống", "Nhận nhiệm vụ phụ: THÉP TỪ XƯƠNG ĐÊM\nThu thập 3 Tro Hư Không, gặp Garan ở nghĩa địa 00:00 – 03:00."])
			GS.quest_state = 1
			GS.objectives_changed.emit()
		hud.show_dialog(lines, _open_day_shop)
	else:
		_open_day_shop()


func _sword_cost() -> int:
	return 3 + GS.sword_level * 2


func _open_day_shop() -> void:
	var opts := []
	if GS.sword_level < 3:
		opts.append({"text": "Mài kiếm Cấp %d -> %d  (%d Mảnh Pha Lê)" % [GS.sword_level, GS.sword_level + 1, _sword_cost()],
			"enabled": GS.crystals >= _sword_cost(), "cb": _buy_sword})
	else:
		opts.append({"text": "Kiếm đã tối đa (Cấp 3)", "enabled": false, "cb": Callable()})
	opts.append({"text": "Hỏi về nhiệm vụ", "enabled": true, "cb": _quest_hint})
	GS.hud.show_menu("LÒ RÈN CỦA GARAN (ban ngày)", "Pha Lê: %d   |   Sát thương kiếm: %d" % [GS.crystals, 12 + GS.sword_level * 5], opts)


func _buy_sword() -> void:
	var c := _sword_cost()
	if GS.crystals < c:
		return
	GS.crystals -= c
	GS.sword_level += 1
	GS.inventory_changed.emit()
	GS.hud.toast("Kiếm được mài sắc! Cấp %d" % GS.sword_level)
	_open_day_shop()


func _quest_hint() -> void:
	var t := ""
	match GS.quest_state:
		1:
			t = "Nửa đêm. Nghĩa địa. 3 Tro Hư Không. Đừng để ai thấy."
		2:
			t = "Lưỡi kiếm xương đó... dùng nó cẩn thận."
		_:
			t = "Ta chỉ là thợ rèn thôi."
	GS.hud.show_dialog([["Garan", t]], _open_day_shop)


# ------------------------------------------------------------ ban đêm (nghĩa địa)
func _night_talk() -> void:
	var hud = GS.hud
	if GS.quest_state == 0:
		GS.quest_state = 1
		GS.objectives_changed.emit()
		hud.show_dialog([
			["Garan", "!? Kael... Ngươi theo dõi ta à?"],
			["Garan", "Thôi được. Xương quái đêm rèn ra thép chém được Ám Khí. Mang cho ta 3 Tro Hư Không."],
			["Hệ thống", "Nhận nhiệm vụ phụ: THÉP TỪ XƯƠNG ĐÊM"],
		])
		return
	if GS.quest_state == 1:
		if GS.ash >= 3:
			GS.ash -= 3
			GS.quest_state = 2
			GS.bone_sword = true
			GS.inventory_changed.emit()
			GS.objectives_changed.emit()
			hud.show_dialog([
				["Garan", "Đúng là Tro Hư Không... Đưa kiếm đây."],
				["Hệ thống", "(Tiếng búa gõ giữa những bia mộ. Tro đen hoà vào lưỡi thép...)"],
				["Garan", "Xong. Kiếm Xương Đêm. Nó cắn sâu hơn vào lũ quái đêm."],
				["Garan", "Từ giờ, gặp ta ở đây lúc nửa đêm nếu muốn rèn kỹ năng bóng tối."],
				["Hệ thống", "Hoàn thành nhiệm vụ phụ! Kiếm Xương Đêm: +8 sát thương lên quái đêm.\nMở khoá Lò Rèn Bóng Tối."],
			], _open_night_shop)
		else:
			hud.show_dialog([["Garan", "Mới có %d Tro Hư Không. Cần 3. Lũ Bóng Ma ngoài rừng có đấy... nếu ngươi thấy được chúng." % GS.ash]])
		return
	_open_night_shop()


func _dark_cost(level: int) -> int:
	return 3 + level * 2


func _open_night_shop() -> void:
	var opts := []
	if GS.wave_level < 2:
		var c := _dark_cost(GS.wave_level)
		opts.append({"text": "Nhát Chém Tàn Dư +1 (sát thương, vệt sáng lâu hơn) - %d Tro" % c,
			"enabled": GS.ash >= c, "cb": _buy_wave})
	else:
		opts.append({"text": "Nhát Chém Tàn Dư đã tối đa", "enabled": false, "cb": Callable()})
	if GS.seal_level < 2:
		var c2 := _dark_cost(GS.seal_level)
		opts.append({"text": "Ấn Chú Phong Ấn +1 (trói lâu hơn 1s) - %d Tro" % c2,
			"enabled": GS.ash >= c2, "cb": _buy_seal})
	else:
		opts.append({"text": "Ấn Chú Phong Ấn đã tối đa", "enabled": false, "cb": Callable()})
	GS.hud.show_menu("LÒ RÈN BÓNG TỐI (00:00 – 03:00)", "Tro Hư Không: %d" % GS.ash, opts)


func _buy_wave() -> void:
	var c := _dark_cost(GS.wave_level)
	if GS.ash < c:
		return
	GS.ash -= c
	GS.wave_level += 1
	GS.inventory_changed.emit()
	GS.hud.toast("Nhát Chém Tàn Dư mạnh hơn!")
	_open_night_shop()


func _buy_seal() -> void:
	var c := _dark_cost(GS.seal_level)
	if GS.ash < c:
		return
	GS.ash -= c
	GS.seal_level += 1
	GS.inventory_changed.emit()
	GS.hud.toast("Ấn Chú Phong Ấn mạnh hơn!")
	_open_night_shop()


func _update_sprite() -> void:
	visible = not is_hidden
	sprite.flip_h = face < 0.0
	if is_walking():
		SU.play(sprite, "walk")
	elif current_slot == "forge":
		SU.play(sprite, "hammer")
		sprite.flip_h = false
	else:
		SU.play(sprite, "idle")


func _draw() -> void:
	if not is_hidden:
		draw_circle(Vector2(0, -1), 6, Color(0, 0, 0, 0.3))


## Thân va chạm ở chân để Kael không đi xuyên NPC
func _add_body() -> void:
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 6
	cs.shape = c
	cs.position = Vector2(0, -3)
	body.add_child(cs)
	add_child(body)
	# NPC ẩn (về nhà ban đêm) thì không chặn đường
	visibility_changed.connect(func(): cs.set_deferred("disabled", not is_visible_in_tree()))


## Kael đứng chắn ngay phía trước thì đứng chờ, không đi đè lên
func _blocked_by_player(to: Vector2) -> bool:
	var p = GS.player
	if p == null:
		return false
	var rel: Vector2 = p.global_position - global_position
	return rel.length() < 18.0 and rel.dot(to - global_position) > 0.0
