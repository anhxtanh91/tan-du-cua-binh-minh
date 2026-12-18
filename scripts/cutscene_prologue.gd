extends CanvasLayer
## Cutscene Anime Mở Đầu (MQ_00_PROLOGUE_WAR -> Chương 1 Làng Peacehaven):
## Trình chiếu 6 khung tranh anime dark-fantasy độ phân giải HD (1280x720) kèm camera Ken Burns
## 60fps siêu mượt qua shader, hiệu ứng hạt sống động (tro bay ngược, tia lửa, giọt nước rơi,
## bụi nắng bình minh) và nhịp độ chậm rãi để người xem hiểu trọn câu chuyện bằng HÌNH ẢNH.
##
## Phân cảnh chuẩn 01.Prologue.md & 02.Chuong_1.md:
##   0: cs01_eclipse_tower  (7.5s) — Tháp Black Tower & Nhật thực Lumina-Nox, tro bay ngược
##   1: cs02_four_allies    (8.0s) — 4 anh hùng (xích tay TRÁI) đối đầu Quỷ Vương Malakor
##   2: cs03_betrayal_spear (7.5s) — Mũi giáo thép sạch đâm xuyên Kỵ sĩ Khiên Mặt Trời từ sau lưng
##   3: cs04_nametag_kael   (7.0s) — Cận cảnh thắt lưng kẻ phản bội (không lộ mặt) & thẻ tên KAEL
##   4: cs05_rift_left_arm  (7.5s) — Vết Nứt Balance & mảnh Hắc Thiết găm vào CÁNH TAY TRÁI
##   5: cs06_peacehaven_dawn(8.5s) — Cắt cứng sang giọt nước rơi & bình minh 06:00 buồng sau nhà thờ

signal finished

const VIEW := Vector2(480, 270)
const BAR_H := 22.0
const ANIME_SHADER := preload("res://shaders/cutscene_anime.gdshader")

const SCENES := [
	{
		"img": "res://assets/cutscene/cs01_eclipse_tower.jpg",
		"dur": 7.5,
		"z0": 1.15, "z1": 1.03,
		"p0": Vector2(0.0, 0.055), "p1": Vector2(0.0, -0.04),
		"heat": 0.45,
		"glow_pos": Vector2(0.50, 0.14), "glow_col": Color(0.95, 0.85, 1.0), "glow_str": 0.34,
		"sunbeam": 0.0,
		"fx": "battle_up",
		"cap": "500 năm trước  —  Tháp Black Tower",
		"cap_t0": 0.9, "cap_t1": 6.4,
	},
	{
		"img": "res://assets/cutscene/cs02_four_allies.jpg",
		"dur": 8.0,
		"z0": 1.15, "z1": 1.04,
		"p0": Vector2(-0.045, 0.025), "p1": Vector2(0.035, -0.015),
		"heat": 0.50,
		"glow_pos": Vector2(0.67, 0.25), "glow_col": Color(0.75, 0.45, 1.0), "glow_str": 0.22,
		"sunbeam": 0.0,
		"fx": "battle_allies",
		"cap": "",
		"cap_t0": 0.0, "cap_t1": 0.0,
	},
	{
		"img": "res://assets/cutscene/cs03_betrayal_spear.jpg",
		"dur": 7.5,
		"z0": 1.03, "z1": 1.16,
		"p0": Vector2(-0.025, 0.0), "p1": Vector2(0.055, -0.015),
		"heat": 0.55,
		"glow_pos": Vector2(0.42, 0.35), "glow_col": Color(1.0, 0.88, 0.58), "glow_str": 0.24,
		"sunbeam": 0.0,
		"fx": "betrayal",
		"cap": "\"...ren!  Giữ chặt mặt đất bên đó—!\"",
		"cap_t0": 0.4, "cap_t1": 3.4,
	},
	{
		"img": "res://assets/cutscene/cs04_nametag_kael.jpg",
		"dur": 7.0,
		"z0": 1.04, "z1": 1.22,
		"p0": Vector2(-0.01, -0.01), "p1": Vector2(0.015, 0.055),
		"heat": 0.40,
		"glow_pos": Vector2(0.49, 0.62), "glow_col": Color(1.0, 0.78, 0.42), "glow_str": 0.20,
		"sunbeam": 0.0,
		"fx": "nametag",
		"cap": "",
		"cap_t0": 0.0, "cap_t1": 0.0,
	},
	{
		"img": "res://assets/cutscene/cs05_rift_left_arm.jpg",
		"dur": 7.5,
		"z0": 1.18, "z1": 1.04,
		"p0": Vector2(0.055, -0.015), "p1": Vector2(0.0, 0.0),
		"heat": 0.35,
		"glow_pos": Vector2(0.69, 0.24), "glow_col": Color(0.92, 0.86, 1.0), "glow_str": 0.38,
		"sunbeam": 0.0,
		"fx": "rift_arm",
		"cap": "Vết Nứt Balance",
		"cap_t0": 1.0, "cap_t1": 4.4,
	},
	{
		"img": "res://assets/cutscene/cs06_peacehaven_dawn.jpg",
		"dur": 8.5,
		"z0": 1.15, "z1": 1.04,
		"p0": Vector2(-0.055, 0.018), "p1": Vector2(0.055, 0.008),
		"heat": 0.0,
		"glow_pos": Vector2(0.64, 0.12), "glow_col": Color(1.0, 0.90, 0.62), "glow_str": 0.22,
		"sunbeam": 0.85,
		"fx": "dawn_room",
		"cap": "Làng Peacehaven  —  06:00",
		"cap_t0": 4.6, "cap_t1": 8.1,
	},
]

var start_scene := 0
var end_scene := 5

var bg_rect: ColorRect
var art_rect: TextureRect
var fx_layer: Control
var bar_top: ColorRect
var bar_bot: ColorRect
var caption: Label
var skip_hint: Label

var _mat: ShaderMaterial
var _textures: Array = []
var scene_idx := 0
var scene_t := 0.0
var total_t := 0.0
var _done := false
var _embers: Array = []
var _motes: Array = []
var _drop_t := 0.0


func _ready() -> void:
	layer = 35
	scene_idx = clampi(start_scene, 0, SCENES.size() - 1)
	end_scene = clampi(end_scene, scene_idx, SCENES.size() - 1)
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_tree().paused = true

	for s in SCENES:
		_textures.append(load(s["img"]))

	var rng := RandomNumberGenerator.new()
	rng.seed = 500
	for i in 68:
		_embers.append({
			"x": rng.randf() * VIEW.x,
			"y": rng.randf() * VIEW.y,
			"spd": rng.randf_range(18.0, 48.0),
			"sz": rng.randf_range(0.7, 2.0),
			"ph": rng.randf() * TAU,
			"violet": (i % 4 == 0),
		})
	for i in 42:
		_motes.append({
			"x": rng.randf() * VIEW.x,
			"y": rng.randf() * VIEW.y,
			"vx": rng.randf_range(-4.0, 5.0),
			"vy": rng.randf_range(-2.5, 3.0),
			"sz": rng.randf_range(0.5, 1.4),
			"ph": rng.randf() * TAU,
		})

	bg_rect = ColorRect.new()
	bg_rect.position = Vector2.ZERO
	bg_rect.size = VIEW
	bg_rect.color = Color(0.01, 0.01, 0.02, 1.0)
	add_child(bg_rect)

	# Ảnh anime HD đúng khung 16:9 (480x270 logic, lọc tuyến tính ở độ phân giải gốc trình duyệt)
	art_rect = TextureRect.new()
	art_rect.position = Vector2.ZERO
	art_rect.size = VIEW
	art_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art_rect.stretch_mode = TextureRect.STRETCH_SCALE
	art_rect.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	_mat = ShaderMaterial.new()
	_mat.shader = ANIME_SHADER
	art_rect.material = _mat
	add_child(art_rect)

	# Thanh đen điện ảnh trên / dưới (letterbox)
	bar_top = ColorRect.new()
	bar_top.color = Color(0.02, 0.015, 0.025, 1.0)
	bar_top.position = Vector2(0, 0)
	bar_top.size = Vector2(VIEW.x, BAR_H)
	bar_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bar_top)

	bar_bot = ColorRect.new()
	bar_bot.color = Color(0.02, 0.015, 0.025, 1.0)
	bar_bot.position = Vector2(0, VIEW.y - BAR_H)
	bar_bot.size = Vector2(VIEW.x, BAR_H)
	bar_bot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bar_bot)

	# Lớp hiệu ứng hạt sống động phía trên tranh anime (chấm tiến độ hiển thị gọn trên thanh đen)
	fx_layer = Control.new()
	fx_layer.position = Vector2.ZERO
	fx_layer.size = VIEW
	fx_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fx_layer.draw.connect(_draw_fx)
	add_child(fx_layer)

	caption = Label.new()
	caption.add_theme_font_size_override("font_size", 9)
	caption.add_theme_color_override("font_color", Color("#f5ebd2"))
	caption.add_theme_color_override("font_outline_color", Color(0.02, 0.01, 0.03, 0.95))
	caption.add_theme_constant_override("outline_size", 3)
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption.position = Vector2(18, VIEW.y - BAR_H + 3)
	caption.size = Vector2(VIEW.x - 36, 16)
	add_child(caption)

	skip_hint = Label.new()
	skip_hint.text = "[Space / Click] cảnh tiếp   ·   [Esc] bỏ qua"
	skip_hint.add_theme_font_size_override("font_size", 6)
	skip_hint.add_theme_color_override("font_color", Color(0.82, 0.78, 0.72, 0.65))
	skip_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	skip_hint.position = Vector2(VIEW.x - 190, 5)
	skip_hint.size = Vector2(182, 12)
	add_child(skip_hint)

	_apply_scene_texture()


func _apply_scene_texture() -> void:
	art_rect.texture = _textures[scene_idx]
	scene_t = 0.0
	_drop_t = 0.0


func _unhandled_input(event: InputEvent) -> void:
	if _done:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_ESCAPE:
			get_viewport().set_input_as_handled()
			_finish()
		elif scene_t >= 0.35 and event.physical_keycode in [KEY_SPACE, KEY_ENTER, KEY_F]:
			get_viewport().set_input_as_handled()
			_next_scene()
	elif scene_t >= 0.35 and event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		get_viewport().set_input_as_handled()
		_next_scene()


func _next_scene() -> void:
	scene_idx += 1
	if scene_idx > end_scene or scene_idx >= SCENES.size():
		_finish()
		return
	_apply_scene_texture()


func _finish() -> void:
	if _done:
		return
	_done = true
	get_tree().paused = false
	finished.emit()
	queue_free()


func _ease_smooth(t: float) -> float:
	var c := clampf(t, 0.0, 1.0)
	return c * c * (3.0 - 2.0 * c)


func _process(delta: float) -> void:
	if _done:
		return
	total_t += delta
	scene_t += delta
	_drop_t += delta

	# Cập nhật hạt tro bay ngược (chiến trường) & hạt bụi nắng (bình minh)
	for e in _embers:
		e["y"] -= e["spd"] * delta
		e["x"] += sin(total_t * 1.6 + e["ph"]) * 8.0 * delta
		if e["y"] < BAR_H - 4.0:
			e["y"] = VIEW.y - BAR_H + 4.0
			e["x"] = fposmod(e["x"] + 37.0, VIEW.x)
	for m in _motes:
		m["x"] = fposmod(m["x"] + (m["vx"] + sin(total_t * 0.7 + m["ph"]) * 2.0) * delta, VIEW.x)
		m["y"] = fposmod(m["y"] + (m["vy"] + cos(total_t * 0.6 + m["ph"]) * 1.5) * delta, VIEW.y)

	var spec: Dictionary = SCENES[scene_idx]
	var dur: float = spec["dur"]
	if scene_t >= dur:
		_next_scene()
		if _done:
			return
		spec = SCENES[scene_idx]
		dur = spec["dur"]

	var p := clampf(scene_t / dur, 0.0, 1.0)
	var ep := _ease_smooth(p)

	# 1. Camera Ken Burns mượt 60fps
	var z := lerpf(spec["z0"], spec["z1"], ep)
	var pan: Vector2 = (spec["p0"] as Vector2).lerp(spec["p1"] as Vector2, ep)

	# 2. Chấn động nhẹ ở cú đâm giáo (cảnh 2) và vụ nổ Vết Nứt (cảnh 4)
	var shake := Vector2.ZERO
	if scene_idx == 2 and scene_t < 0.75:
		var amp := (1.0 - scene_t / 0.75) * 0.008
		shake = Vector2(sin(total_t * 68.0), cos(total_t * 53.0)) * amp
	elif scene_idx == 4:
		var amp := 0.0045 if scene_t < 1.2 else (0.006 if scene_t > 5.8 else 0.0018)
		shake = Vector2(sin(total_t * 60.0), cos(total_t * 47.0)) * amp

	# 3. Tia sáng lướt chéo qua mũi giáo / thẻ tên KAEL
	var gleam := -1.0
	var gleam_c := Vector2(0.5, 0.5)
	if scene_idx == 2:
		gleam_c = Vector2(0.39, 0.32)
		gleam = fmod(scene_t * 0.42, 1.6)
	elif scene_idx == 3:
		gleam_c = Vector2(0.48, 0.68)
		gleam = fmod((scene_t - 0.6) * 0.36, 1.45) if scene_t > 0.6 else -1.0

	# 4. Chớp sáng (cú đâm giáo & vụ nổ trắng-đen Lumina-Nox)
	var flash_col := Color(1.0, 1.0, 1.0, 0.0)
	if scene_idx == 2 and scene_t < 0.45:
		flash_col = Color(1.0, 0.96, 0.85, (1.0 - scene_t / 0.45) * 0.72)
	elif scene_idx == 4:
		if scene_t < 0.4:
			flash_col = Color(0.85, 0.72, 1.0, (1.0 - scene_t / 0.4) * 0.65)
		elif scene_t > dur - 1.1:
			var ft := (scene_t - (dur - 1.1)) / 1.1
			if ft < 0.35:
				flash_col = Color(1.0, 1.0, 1.0, ft / 0.35)
			elif ft < 0.58:
				flash_col = Color(0.02, 0.01, 0.04, 1.0)
			else:
				flash_col = Color(1.0, 1.0, 1.0, 1.0)

	# 5. Mờ đen mượt đầu/cuối mỗi cảnh (Cảnh 5 có nhịp tối tĩnh lặng lúc mở đầu giọt nước)
	var fade := 0.0
	if scene_idx == 5:
		if scene_t < 1.3:
			fade = 1.0 - smoothstep(0.25, 1.3, scene_t)
		elif scene_t > dur - 0.9:
			fade = (scene_t - (dur - 0.9)) / 0.9
	else:
		if scene_t < 0.75 and scene_idx != 2:
			fade = 1.0 - scene_t / 0.75
		elif scene_idx != 4 and scene_t > dur - 0.75:
			fade = (scene_t - (dur - 0.75)) / 0.75

	_mat.set_shader_parameter("zoom", z)
	_mat.set_shader_parameter("pan", pan)
	_mat.set_shader_parameter("shake_uv", shake)
	_mat.set_shader_parameter("time_sec", total_t)
	_mat.set_shader_parameter("heat_amt", spec["heat"])
	_mat.set_shader_parameter("glow_pos", spec["glow_pos"])
	_mat.set_shader_parameter("glow_color", Vector3(spec["glow_col"].r, spec["glow_col"].g, spec["glow_col"].b))
	_mat.set_shader_parameter("glow_strength", spec["glow_str"])
	_mat.set_shader_parameter("gleam_phase", gleam)
	_mat.set_shader_parameter("gleam_center", gleam_c)
	_mat.set_shader_parameter("sunbeam_amt", spec["sunbeam"])
	_mat.set_shader_parameter("flash_color", flash_col)
	_mat.set_shader_parameter("fade_black", fade)

	# 6. Phụ đề cực ngắn gọn, xuất hiện chậm rãi
	var cap: String = spec["cap"]
	if cap == "" or scene_t < spec["cap_t0"] or scene_t > spec["cap_t1"]:
		caption.text = ""
		caption.modulate.a = 0.0
	else:
		caption.text = cap
		var ca := minf((scene_t - spec["cap_t0"]) / 0.65, (spec["cap_t1"] - scene_t) / 0.65)
		caption.modulate.a = clampf(ca, 0.0, 1.0)

	fx_layer.queue_redraw()


func _draw_fx() -> void:
	var spec: Dictionary = SCENES[scene_idx]
	var fx_kind: String = spec["fx"]
	var dur: float = spec["dur"]
	var alpha_env := 1.0
	if scene_t < 0.7:
		alpha_env = scene_t / 0.7
	elif scene_t > dur - 0.7:
		alpha_env = maxf(0.0, (dur - scene_t) / 0.7)

	# Chấm tiến độ nhỏ gọn ở góc trên trái (hiểu rõ đang ở cảnh nào)
	var count := end_scene - start_scene + 1
	if count > 1:
		for i in count:
			var idx := start_scene + i
			var x := 14.0 + i * 10.0
			var y := 10.0
			var active := (idx == scene_idx)
			var col := Color(0.96, 0.86, 0.62, 0.9) if active else Color(0.65, 0.62, 0.58, 0.35)
			fx_layer.draw_circle(Vector2(x, y), 2.2 if active else 1.4, col)

	if fx_kind == "dawn_room":
		# Hạt bụi vàng trôi trong vệt nắng bình minh 06:00
		for m in _motes:
			var pos := Vector2(m["x"], m["y"])
			if pos.y < BAR_H + 4.0 or pos.y > VIEW.y - BAR_H - 4.0:
				continue
			var pulse := 0.45 + 0.55 * sin(total_t * 2.1 + m["ph"])
			var a := pulse * alpha_env * 0.48
			fx_layer.draw_circle(pos, m["sz"] * 1.9, Color(1.0, 0.92, 0.66, a * 0.28))
			fx_layer.draw_circle(pos, m["sz"] * 0.75, Color(1.0, 0.97, 0.82, a))
		# Giọt nước rơi tí tách xuống sàn gỗ tạo gợn sóng trong im lặng
		var cycle := fmod(_drop_t, 2.3)
		var drop_x := 236.0
		var floor_y := 222.0
		if cycle < 0.7:
			var fy := lerpf(168.0, floor_y, (cycle / 0.7) * (cycle / 0.7))
			fx_layer.draw_circle(Vector2(drop_x, fy), 1.4, Color(0.86, 0.95, 1.0, 0.85 * alpha_env))
		else:
			var rt := (cycle - 0.7) / 1.6
			var rx := 2.0 + rt * 22.0
			var ra := (1.0 - rt) * 0.55 * alpha_env
			fx_layer.draw_set_transform(Vector2(drop_x, floor_y), 0.0, Vector2(1.0, 0.32))
			fx_layer.draw_arc(Vector2.ZERO, rx, 0.0, TAU, 24, Color(0.88, 0.96, 1.0, ra), 1.2)
			if rt > 0.2:
				fx_layer.draw_arc(Vector2.ZERO, rx * 0.55, 0.0, TAU, 20, Color(0.88, 0.96, 1.0, ra * 0.7), 0.9)
			fx_layer.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		return

	# Các cảnh chiến trường: tro & tàn lửa bay NGƯỢC từ dưới lên trời
	for e in _embers:
		var pos := Vector2(e["x"], e["y"])
		if pos.y < BAR_H or pos.y > VIEW.y - BAR_H:
			continue
		var pulse := 0.55 + 0.45 * sin(total_t * 4.5 + e["ph"])
		var a := pulse * alpha_env * (0.65 if not e["violet"] else 0.52)
		var col := Color(0.76, 0.52, 1.0, a) if e["violet"] else Color(1.0, 0.62, 0.25, a)
		fx_layer.draw_circle(pos, e["sz"] * 1.8, Color(col.r, col.g, col.b, a * 0.24))
		fx_layer.draw_circle(pos, e["sz"] * 0.72, col)

	# Tia sét tím-đen nhói quanh cánh tay trái ở cảnh Vết Nứt Balance
	if fx_kind == "rift_arm" and alpha_env > 0.2:
		var arm_pt := Vector2(288.0, 128.0)
		for k in 3:
			var ang := total_t * 3.0 + k * 2.1
			var p1 := arm_pt + Vector2(cos(ang), sin(ang)) * 6.0
			var p2 := arm_pt + Vector2(cos(ang + 0.35), sin(ang + 0.35)) * (16.0 + 6.0 * sin(total_t * 14.0 + k))
			fx_layer.draw_line(p1, p2, Color(0.75, 0.42, 1.0, 0.55 * alpha_env), 1.2)
