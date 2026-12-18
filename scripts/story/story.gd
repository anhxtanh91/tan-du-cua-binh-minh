extends Node
## Đạo diễn cốt truyện: Prologue (MQ_00) -> Chương 1 (MQ_01) -> Chương 2 (MQ_02 + 4 nhiệm vụ phụ).
## Cung cấp công cụ chung cho các chương: thoại chờ được (await), lựa chọn bắt buộc, chuyển cảnh mờ dần,
## thẻ tiêu đề, rung màn hình, phòng nội thất, NPC cốt truyện, điểm tương tác, nhật ký (phím C).

const ROOM := preload("res://scripts/story/room.gd")
const NPC := preload("res://scripts/story/story_npc.gd")
const INTERACT := preload("res://scripts/interactable.gd")
const FX := preload("res://scripts/fx.gd")
const W := preload("res://scripts/world.gd")
const D := preload("res://scripts/world_data.gd")
const PROLOGUE := preload("res://scripts/story/prologue.gd")
const CH1 := preload("res://scripts/story/chapter1.gd")
const CH2 := preload("res://scripts/story/chapter2.gd")

## Phòng đặt ở vùng xa thế giới mở (phía tây ngoài lưới biome)
const ROOM_BASE := Vector2(-40000, 0)

signal _said
signal _chosen(i: int)

var main: Node
var ysort: Node2D
var rooms := {}               # map_id -> room
var current_room: Node2D = null
var overlay: CanvasLayer
var fade_rect: ColorRect
var flash_rect: ColorRect
var title_label: Label
var sub_label: Label
var prologue: Node
var ch1: Node
var ch2: Node
var cutscene := false
var _room_slot := 0
var _shake := 0.0
var _cam: Camera2D
var cam_base := Vector2.ZERO    # lệch khung hình cố định (Prologue nhìn lên phía bắc)


func setup(m: Node) -> void:
	main = m
	ysort = m.ysort
	process_mode = Node.PROCESS_MODE_ALWAYS
	RenderingServer.set_default_clear_color(Color(0.03, 0.02, 0.04))
	_build_overlay()
	prologue = PROLOGUE.new()
	prologue.story = self
	add_child(prologue)
	ch1 = CH1.new()
	ch1.story = self
	add_child(ch1)
	ch2 = CH2.new()
	ch2.story = self
	add_child(ch2)


func start(new_game: bool) -> void:
	for c in GS.player.get_children():
		if c is Camera2D:
			_cam = c
	prologue.build()
	ch1.build()
	ch2.build()
	if new_game:
		prologue.begin()
	else:
		var pos: Array = SaveManager.g("player_pos", [0, 0])
		var p := Vector2(pos[0], pos[1])
		go_instant(p)
		ch1.on_loaded()
		ch2.on_loaded()
		GS.hud.toast("Đã tải bản lưu. Chương %d." % int(SaveManager.g("kael_status/current_chapter", 0)))
	GS.objectives_changed.emit()


func chapter() -> int:
	return int(SaveManager.g("kael_status/current_chapter", 0))


func objective_text(full := false) -> String:
	var t := ""
	if SaveManager.quest("MQ_00_PROLOGUE_WAR") == "ACTIVE":
		t = prologue.objective()
	elif chapter() <= 1 and SaveManager.quest("MQ_01_ROTTING_PRAYER") != "DONE":
		t = ch1.objective()
	else:
		t = ch2.objective()
	var side: String = ch1.side_objective() + ch2.side_objective()
	if not full and side != "":
		side = "\n+ %d nhiệm vụ phụ (C: nhật ký)" % side.count("\nPhụ")
	return "MỤC TIÊU\n" + t + side


func death_text() -> String:
	if SaveManager.quest("MQ_00_PROLOGUE_WAR") == "ACTIVE":
		return "...Chưa phải lúc gục ngã."
	return "Gục ngã... Tỉnh lại ở chỗ nghỉ gần nhất."


func respawn_player() -> void:
	var p = GS.player
	p.knockback = Vector2.ZERO
	p.hp = p.max_hp
	p.stamina = p.max_stamina
	p._set_state(p.S.IDLE)
	if SaveManager.quest("MQ_00_PROLOGUE_WAR") == "ACTIVE":
		prologue.respawn()
		return
	if chapter() >= 2 and ch2.harbor_reached():
		go_instant(ch2.respawn_point())
	else:
		go_instant(rooms["Map_Church_Backroom"].rect.get_center())


var bar_top: ColorRect
var bar_bot: ColorRect


# ------------------------------------------------------------ lớp phủ: thanh điện ảnh, mờ dần, chớp sáng, tiêu đề
func _build_overlay() -> void:
	var cine := CanvasLayer.new()
	cine.layer = 8
	cine.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(cine)
	bar_top = ColorRect.new()
	bar_top.color = Color(0.02, 0.015, 0.025, 1.0)
	bar_top.position = Vector2(0, -24)
	bar_top.size = Vector2(480, 22)
	bar_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cine.add_child(bar_top)
	bar_bot = ColorRect.new()
	bar_bot.color = Color(0.02, 0.015, 0.025, 1.0)
	bar_bot.position = Vector2(0, 272)
	bar_bot.size = Vector2(480, 22)
	bar_bot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cine.add_child(bar_bot)
	overlay = CanvasLayer.new()
	overlay.layer = 30
	overlay.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(overlay)
	flash_rect = ColorRect.new()
	flash_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash_rect.color = Color(1, 1, 1, 0)
	flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(flash_rect)
	fade_rect = ColorRect.new()
	fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	fade_rect.color = Color(0, 0, 0, 0)
	fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.add_child(fade_rect)
	title_label = Label.new()
	title_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_label.position = Vector2(0, 104)
	title_label.size = Vector2(480, 20)
	title_label.add_theme_font_size_override("font_size", 14)
	title_label.add_theme_color_override("font_color", Color("#ffe8b0"))
	title_label.add_theme_color_override("font_outline_color", Color("#1a1420"))
	title_label.add_theme_constant_override("outline_size", 4)
	title_label.modulate.a = 0.0
	overlay.add_child(title_label)
	sub_label = Label.new()
	sub_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sub_label.position = Vector2(40, 128)
	sub_label.size = Vector2(400, 40)
	sub_label.add_theme_font_size_override("font_size", 8)
	sub_label.add_theme_color_override("font_color", Color("#d8d0e0"))
	sub_label.add_theme_color_override("font_outline_color", Color("#1a1420"))
	sub_label.add_theme_constant_override("outline_size", 3)
	sub_label.modulate.a = 0.0
	overlay.add_child(sub_label)


## Bật/tắt khung điện ảnh in-engine (thanh đen trên/dưới trượt mượt)
func cinema(on: bool, dur := 0.35) -> void:
	if on and GS.hud != null and GS.hud.help_panel != null:
		GS.hud.help_panel.visible = false
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(bar_top, "position:y", 0.0 if on else -24.0, dur).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(bar_bot, "position:y", 248.0 if on else 272.0, dur).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_OUT)
	await tw.finished


## Di chuyển & thu phóng camera mượt trong cắt cảnh in-engine
func cam_to(off: Vector2, zoom_val := 1.0, dur := 0.7) -> void:
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(self, "cam_base", off, dur).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	if _cam != null:
		tw.parallel().tween_property(_cam, "zoom", Vector2(zoom_val, zoom_val), dur).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await tw.finished


func wait(t: float) -> void:
	await get_tree().create_timer(t, true, false, true).timeout


func fade(to_alpha: float, t := 0.4) -> void:
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(fade_rect, "color:a", to_alpha, t)
	await tw.finished


func flash(col: Color, t := 0.6) -> void:
	flash_rect.color = col
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(flash_rect, "color:a", 0.0, t)


func title_card(title: String, sub := "", hold := 2.6) -> void:
	title_label.text = title
	sub_label.text = sub
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(title_label, "modulate:a", 1.0, 0.6)
	tw.parallel().tween_property(sub_label, "modulate:a", 1.0, 0.8)
	tw.tween_interval(hold)
	tw.tween_property(title_label, "modulate:a", 0.0, 0.8)
	tw.parallel().tween_property(sub_label, "modulate:a", 0.0, 0.8)
	await tw.finished


func shake(amount: float, t := 0.5) -> void:
	_shake = amount
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(self, "_shake", 0.0, t)


func _process(_delta: float) -> void:
	if _cam:
		_cam.offset = cam_base + (Vector2(randf_range(-1, 1), randf_range(-1, 1)) * _shake if _shake > 0.05 else Vector2.ZERO)
	# màu môi trường riêng của phòng
	if current_room != null and current_room.ambient.a > 0.0:
		GS.ambient_override = current_room.ambient
	elif current_room == null and not prologue.active:
		GS.ambient_override = Color(0, 0, 0, 0)


# ------------------------------------------------------------ thoại & lựa chọn (chỉ hiện HỘI THOẠI thật)
func say(lines: Array) -> void:
	var clean := _dialogue_only(lines)
	if clean.is_empty():
		return
	GS.hud.show_dialog(_paginate(clean), func(): _said.emit())
	await _said


## Lọc bỏ các dòng mô tả hành động/cảnh vật trong ngoặc (...); chỉ giữ lời thoại thật của nhân vật.
static func _dialogue_only(lines: Array) -> Array:
	var rx := RegEx.new()
	rx.compile("\\([^)]*\\)")
	var out := []
	for ln in lines:
		var who: String = str(ln[0]).strip_edges()
		var text: String = str(ln[1]).strip_edges()
		if who == "" and text.begins_with("(") and text.ends_with(")"):
			continue
		if who != "":
			text = rx.sub(text, "", true).strip_edges()
			while text.find("  ") != -1:
				text = text.replace("  ", " ")
		if text == "":
			continue
		out.append([who, text])
	return out


## Câu thoại dài quá khung hộp thoại (~3 dòng) được tách thành nhiều trang tại ranh giới câu, giữ nguyên chữ.
const PAGE_CHARS := 150


static func _paginate(lines: Array) -> Array:
	var out := []
	for ln in lines:
		var who: String = ln[0]
		var text: String = ln[1]
		if text.length() <= PAGE_CHARS:
			out.append(ln)
			continue
		# tách câu: sau . ! ? … (kèm dấu ngoặc đóng) và một khoảng trắng
		var sentences := []
		var cur := ""
		var i := 0
		while i < text.length():
			cur += text[i]
			if text[i] in [".", "!", "?", "…"]:
				while i + 1 < text.length() and text[i + 1] in [".", "\"", "*", ")", "!", "?"]:
					i += 1
					cur += text[i]
				if i + 1 >= text.length() or text[i + 1] == " ":
					sentences.append(cur.strip_edges())
					cur = ""
			i += 1
		if cur.strip_edges() != "":
			sentences.append(cur.strip_edges())
		# gom câu vào trang
		var page := ""
		for sn in sentences:
			if page != "" and page.length() + 1 + sn.length() > PAGE_CHARS:
				out.append([who, page])
				page = sn
			else:
				page = sn if page == "" else page + " " + sn
		if page != "":
			out.append([who, page])
	return out


## Lựa chọn bắt buộc (không đóng được bằng Esc). Trả về chỉ số lựa chọn.
func choose(title: String, desc: String, options: Array) -> int:
	var opts := []
	for i in range(options.size()):
		var k := i
		opts.append({"text": options[i], "enabled": true, "cb": func(): _chosen.emit(k)})
	GS.hud.show_menu(title, desc, opts, false, true)
	var r: int = await _chosen
	return r


func lock(on: bool) -> void:
	cutscene = on
	GS.player.input_locked = on


# ------------------------------------------------------------ dịch chuyển
func go_instant(p: Vector2, room_id := "") -> void:
	var r: Node2D = null
	if room_id != "":
		r = rooms[room_id]
	else:
		for k in rooms:
			if rooms[k].contains(p):
				r = rooms[k]
	current_room = r
	GS.player.global_position = p
	_set_cam_limits()
	if _cam:
		_cam.reset_smoothing()
	if r != null:
		GS.hud.show_region(r.title)
		if r.ambient.a <= 0.0:
			GS.ambient_override = Color(0, 0, 0, 0)
	else:
		GS.ambient_override = Color(0, 0, 0, 0)
		if main.overworld:
			main.overworld.current_place = ""


func go(p: Vector2, room_id := "") -> void:
	lock(true)
	await fade(1.0, 0.35)
	go_instant(p, room_id)
	await wait(0.15)
	await fade(0.0, 0.35)
	lock(false)


func _set_cam_limits() -> void:
	if _cam == null:
		return
	if current_room != null:
		var r: Rect2 = current_room.rect
		r = Rect2(r.position.x, r.position.y - current_room.wall_h - 6, r.size.x, r.size.y + current_room.wall_h + 14)
		var vw := 480.0
		var vh := 270.0
		var c := r.get_center()
		var w := maxf(r.size.x + 24, vw)
		var h := maxf(r.size.y + 24, vh)
		_cam.limit_left = int(c.x - w / 2)
		_cam.limit_right = int(c.x + w / 2)
		_cam.limit_top = int(c.y - h / 2)
		_cam.limit_bottom = int(c.y + h / 2)
	else:
		_cam.limit_left = int(D.GRID_ORIGIN.x)
		_cam.limit_top = int(D.GRID_ORIGIN.y)
		_cam.limit_right = int(D.GRID_ORIGIN.x + D.GRID_SIZE.x * D.CELL)
		_cam.limit_bottom = int(D.GRID_ORIGIN.y + D.GRID_SIZE.y * D.CELL)


## Tạo phòng mới ở khe kế tiếp. Trả về room (toạ độ world).
func make_room(id: String, title: String, size: Vector2, floor_name: String, wall_name: String) -> Node2D:
	var r := ROOM.new()
	var origin := ROOM_BASE + Vector2((_room_slot % 4) * 1600, (_room_slot / 4) * 1200)
	_room_slot += 1
	r.setup(id, title, Rect2(origin, size), floor_name, wall_name, ysort)
	main.add_child(r)
	main.move_child(r, main.nav_region.get_index())
	rooms[id] = r
	return r


# ------------------------------------------------------------ dựng nhanh
func npc(name: String, anims: Dictionary, pos: Vector2, talk := Callable(), tint := Color.WHITE) -> Node2D:
	var n := NPC.new()
	n.npc_name = name
	n.anims = anims
	n.position = pos
	n.talk = talk
	n.tint = tint
	ysort.add_child(n)
	return n


func npc_tex(name: String, tex_path: String, pos: Vector2, talk := Callable(), tint := Color.WHITE) -> Node2D:
	var n := NPC.new()
	n.npc_name = name
	n.tex = load(tex_path)
	n.position = pos
	n.talk = talk
	n.tint = tint
	ysort.add_child(n)
	return n


func spot(pos: Vector2, text_func: Callable, action: Callable, reach := 26.0) -> Node2D:
	var it := INTERACT.new()
	it.position = pos
	it.reach = reach
	it.text_func = text_func
	it.action = action
	main.add_child(it)
	return it


## Sprite đặt trong thế giới (không va chạm), theo chân đế
func sprite(tex_path: String, pos: Vector2, sc := 1.0, tint := Color.WHITE) -> Sprite2D:
	var tex: Texture2D = load(tex_path)
	var sp := Sprite2D.new()
	sp.texture = tex
	sp.centered = false
	sp.offset = Vector2(-floor(tex.get_width() / 2.0), -tex.get_height())
	sp.scale = Vector2(sc, sc)
	sp.position = pos
	sp.modulate = tint
	preload("res://scripts/sprite_util.gd").apply_pixel_perfect(sp)
	ysort.add_child(sp)
	return sp


## Vật cản hình chữ nhật trong thế giới
func block(r: Rect2) -> StaticBody2D:
	var b := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var sh := RectangleShape2D.new()
	sh.size = r.size
	cs.shape = sh
	b.position = r.get_center()
	b.add_child(cs)
	main.add_child(b)
	return b


## Điểm toạ độ bản đồ (px ảnh bản đồ) -> world
static func map_to_world(mx: float, my: float) -> Vector2:
	return Vector2((mx - D.MAP_ORIGIN.x) * D.MAP_SCALE, (my - D.MAP_ORIGIN.y) * D.MAP_SCALE)


static func place_pos(name: String) -> Vector2:
	for pl in D.PLACES:
		if pl[0] == name:
			return pl[1]
	return Vector2.ZERO


func checkpoint(msg := "Đã lưu tiến trình.") -> void:
	SaveManager.save_game()
	if msg != "":
		GS.hud.toast(msg)


# ------------------------------------------------------------ nhật ký (phím C)
func open_journal() -> void:
	var sm = SaveManager
	var desc := "Tên: %s   ·   Chương %d   ·   Mục rữa: %d   ·   Vàng: %d\n" % [
		str(sm.g("kael_status/assumed_name")), chapter(), int(sm.g("kael_status/rot_corruption")), sm.gold()]
	desc += "Ánh Sáng %d · Hỗn Loạn %d · Hiến Tế %d · Hư Không %d\n\n" % [int(sm.g("moral_axes/light_zeal")),
		int(sm.g("moral_axes/chaos_index")), int(sm.g("moral_axes/human_sacrifice")), int(sm.g("moral_axes/void_corruption"))]
	desc += objective_text(true).replace("MỤC TIÊU\n", "Mục tiêu:\n")
	var opts := []
	opts.append({"text": "Codex (%d mục)" % sm.data["codex_entries"].size(), "enabled": sm.data["codex_entries"].size() > 0,
		"cb": _open_codex})
	opts.append({"text": "Hành trang cốt truyện (%d)" % sm.data["inventory"].size(), "enabled": sm.data["inventory"].size() > 0,
		"cb": func():
			var t := ""
			for id in sm.data["inventory"]:
				t += "· " + sm.ITEM_NAMES.get(id, id) + "\n"
			GS.hud.show_dialog([["Hành trang", t.strip_edges()]], open_journal)})
	opts.append({"text": "Xem lại cắt cảnh Mở Đầu", "enabled": not cutscene,
		"cb": func():
			var cs := preload("res://scripts/cutscene_prologue.gd").new()
			cs.start_scene = 0
			cs.end_scene = 1
			main.add_child(cs)})
	opts.append({"text": "Lưu tiến trình", "enabled": SaveManager.quest("MQ_00_PROLOGUE_WAR") != "ACTIVE" and not cutscene,
		"cb": func(): checkpoint()})
	opts.append({"text": "Đóng", "enabled": true, "cb": func(): pass})
	GS.hud.show_menu("NHẬT KÝ", desc, opts)


func _open_codex() -> void:
	var sm = SaveManager
	var opts := []
	var ids: Array = sm.data["codex_entries"]
	for i in range(mini(ids.size(), 4)):
		var id: String = ids[ids.size() - 1 - i]
		var e: Array = sm.CODEX.get(id, ["?", id, ""])
		opts.append({"text": "[%s] %s" % [e[0], e[1]], "enabled": true,
			"cb": func(): GS.hud.show_dialog([["%s · %s" % [e[0], e[1]], e[2]]], _open_codex)})
	opts.append({"text": "Quay lại", "enabled": true, "cb": open_journal})
	var desc := "ORAL = truyền miệng · RELIC = hiện trường · ARCHIVE = chính sử"
	if ids.size() > 4:
		desc += "\n(%d mục cũ hơn: " % (ids.size() - 4)
		for i in range(ids.size() - 4):
			desc += sm.CODEX.get(ids[i], ["", ids[i]])[1] + "; "
		desc += ")"
	GS.hud.show_menu("CODEX", desc, opts)
