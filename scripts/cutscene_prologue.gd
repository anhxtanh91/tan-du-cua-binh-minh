extends CanvasLayer
## Cutscene Mở Đầu (MQ_00_PROLOGUE_WAR -> Chương 1 Làng Peacehaven):
## Kể chuyện chậm rãi bằng HÌNH ẢNH (hạn chế tối đa câu văn) theo đúng 01.Prologue.md & 02.Chuong_1.md:
##   Cảnh 1 (7.0s): Quả Nhật Thực Lumina-Nox & Tháp Black Tower (tro bay ngược lên trời)
##   Cảnh 2 (7.5s): 4 đồng minh (Tiên cung thủ, Lùn cầm búa, ???, Kỵ sĩ Khiên Mặt Trời) dưới chân tháp
##   Cảnh 3 (8.0s): Mũi giáo sạch đâm xuyên Kỵ sĩ từ phía sau + bóng kẻ phản bội + cận cảnh thẻ tên KAEL
##   Cảnh 4 (6.5s): Vết Nứt Balance xé đất + mảnh Hắc Thiết găm vào CÁNH TAY TRÁI + vụ nổ trắng-đen
##   Cảnh 5 (7.5s): Cắt cứng sang giọt nước rơi + tia nắng bình minh chiếu băng tay trái, kiếm mẻ & thẻ KAEL

signal finished

const VIEW := Vector2(480, 270)
const BAR_H := 26.0
const SCENE_DUR := [7.0, 7.5, 8.0, 6.5, 7.5]

var canvas: Control
var caption: Label
var skip_hint: Label
var start_scene := 0
var end_scene := 4
var scene_idx := 0
var scene_t := 0.0
var total_t := 0.0
var _done := false
var _embers: Array = []
var _drops: Array = []

var _tex_spire: Texture2D
var _tex_kael: Texture2D
var _tex_guard: Texture2D


func _ready() -> void:
	layer = 35
	scene_idx = clampi(start_scene, 0, SCENE_DUR.size() - 1)
	process_mode = Node.PROCESS_MODE_ALWAYS
	get_tree().paused = true

	_tex_spire = load("res://assets/world/dark_spire.png")
	_tex_kael = load("res://assets/kael/f01.png")
	_tex_guard = load("res://assets/npc/f01.png")

	var rng := RandomNumberGenerator.new()
	rng.seed = 500
	for i in 70:
		_embers.append({
			"x": rng.randf() * VIEW.x,
			"y": rng.randf() * VIEW.y,
			"spd": rng.randf_range(16.0, 42.0),
			"sz": rng.randf_range(0.8, 2.2),
			"ph": rng.randf() * TAU,
		})
	for i in 4:
		_drops.append({"x": 160.0 + i * 52.0, "t": i * 1.1})

	canvas = Control.new()
	canvas.set_anchors_preset(Control.PRESET_FULL_RECT)
	canvas.draw.connect(_draw_scene)
	add_child(canvas)

	caption = Label.new()
	caption.add_theme_font_size_override("font_size", 9)
	caption.add_theme_color_override("font_color", Color("#f5ebd2"))
	caption.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.95))
	caption.add_theme_constant_override("outline_size", 3)
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption.position = Vector2(20, VIEW.y - BAR_H + 5)
	caption.size = Vector2(VIEW.x - 40, 16)
	add_child(caption)

	skip_hint = Label.new()
	skip_hint.text = "[Space] cảnh tiếp   ·   [Esc] bỏ qua"
	skip_hint.add_theme_font_size_override("font_size", 6)
	skip_hint.add_theme_color_override("font_color", Color(0.75, 0.72, 0.68, 0.65))
	skip_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	skip_hint.position = Vector2(VIEW.x - 160, 6)
	skip_hint.size = Vector2(152, 12)
	add_child(skip_hint)


func _unhandled_input(event: InputEvent) -> void:
	if _done:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode == KEY_ESCAPE:
			get_viewport().set_input_as_handled()
			_finish()
		elif event.physical_keycode in [KEY_SPACE, KEY_ENTER, KEY_F]:
			get_viewport().set_input_as_handled()
			_next_scene()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		get_viewport().set_input_as_handled()
		_next_scene()


func _next_scene() -> void:
	scene_idx += 1
	scene_t = 0.0
	if scene_idx > end_scene or scene_idx >= SCENE_DUR.size():
		_finish()


func _finish() -> void:
	if _done:
		return
	_done = true
	get_tree().paused = false
	finished.emit()
	queue_free()


func _process(delta: float) -> void:
	if _done:
		return
	total_t += delta
	scene_t += delta
	for e in _embers:
		e["y"] -= e["spd"] * delta   # tro bay NGƯỢC từ dưới lên trời
		e["x"] += sin(total_t * 1.4 + e["ph"]) * 6.0 * delta
		if e["y"] < -4.0:
			e["y"] = VIEW.y + 4.0
	if scene_t >= SCENE_DUR[scene_idx]:
		_next_scene()
		if _done:
			return
	_update_caption()
	canvas.queue_redraw()


func _update_caption() -> void:
	var dur: float = SCENE_DUR[scene_idx]
	var a := clampf(minf(scene_t / 0.8, (dur - scene_t) / 0.8), 0.0, 1.0)
	match scene_idx:
		0:
			caption.text = "500 năm trước  —  Tháp Black Tower"
		1:
			caption.text = "\"...ren!  Giữ chặt!\"" if scene_t > 3.2 else ""
		2:
			caption.text = ""
		3:
			caption.text = "Vết Nứt Balance" if (scene_t > 1.2 and scene_t < 4.8) else ""
		4:
			caption.text = "Làng Peacehaven  —  06:00" if scene_t > 4.2 else ""
	caption.modulate.a = a


func _draw_scene() -> void:
	var c := canvas
	var dur: float = SCENE_DUR[scene_idx]
	var p := clampf(scene_t / dur, 0.0, 1.0)
	match scene_idx:
		0:
			_scene_1_eclipse(c, p)
		1:
			_scene_2_allies(c, p)
		2:
			_scene_3_betrayal(c, p)
		3:
			_scene_4_rift_explosion(c, p)
		4:
			_scene_5_awakening(c, p)

	# Thanh đen điện ảnh (letterbox 16:9)
	c.draw_rect(Rect2(0, 0, VIEW.x, BAR_H), Color(0.02, 0.02, 0.03, 1.0))
	c.draw_rect(Rect2(0, VIEW.y - BAR_H, VIEW.x, BAR_H), Color(0.02, 0.02, 0.03, 1.0))

	# Fade mượt giữa các cảnh (trừ cú cắt cứng từ Cảnh 4 -> Cảnh 5)
	var fade := 0.0
	if scene_t < 0.7 and scene_idx != 4:
		fade = 1.0 - scene_t / 0.7
	elif scene_idx < 3 and scene_t > dur - 0.7:
		fade = (scene_t - (dur - 0.7)) / 0.7
	if fade > 0.01:
		c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(0.0, 0.0, 0.0, clampf(fade, 0.0, 1.0)))


## CẢNH 1: Quả Nhật Thực Lumina-Nox & Tháp Black Tower — tro bay ngược lên trời
func _scene_1_eclipse(c: Control, p: float) -> void:
	# Bầu trời đỏ cam pha khói tro
	for i in 18:
		var t := float(i) / 18.0
		var col := Color(0.14, 0.05, 0.08).lerp(Color(0.55, 0.18, 0.09), t)
		c.draw_rect(Rect2(0, t * VIEW.y, VIEW.x, VIEW.y / 18.0 + 1.0), col)
	# Quầng nhật thực Lumina-Nox (nở dần)
	var sun := Vector2(VIEW.x * 0.5, 92.0 - p * 8.0)
	var r := 24.0 + p * 6.0
	c.draw_circle(sun, r * 2.4, Color(1.0, 0.62, 0.25, 0.12))
	c.draw_circle(sun, r * 1.55, Color(1.0, 0.85, 0.55, 0.30))
	c.draw_circle(sun, r * 1.12, Color(1.0, 0.94, 0.76, 0.88))
	c.draw_circle(sun, r * 0.92, Color(0.03, 0.02, 0.05, 1.0))
	# Dãy núi Shadow & Tháp Black Tower sừng sững
	var pan_y := (1.0 - p) * 14.0
	c.draw_colored_polygon(PackedVector2Array([
		Vector2(0, 245), Vector2(70, 175 + pan_y), Vector2(150, 200 + pan_y),
		Vector2(240, 160 + pan_y), Vector2(335, 195 + pan_y), Vector2(420, 170 + pan_y),
		Vector2(480, 245)
	]), Color(0.06, 0.03, 0.06))
	if _tex_spire != null:
		var sw := _tex_spire.get_width() * 1.15
		var sh := _tex_spire.get_height() * 1.15
		c.draw_texture_rect(_tex_spire, Rect2(VIEW.x * 0.5 - sw * 0.5, 108.0 + pan_y, sw, sh), false, Color(0.14, 0.08, 0.14))
	# Tro bay NGƯỢC lên phía quả nhật thực
	for e in _embers:
		c.draw_circle(Vector2(e["x"], e["y"]), e["sz"], Color(1.0, 0.45, 0.2, 0.72))


## CẢNH 2: Chiến trường dưới chân tháp — 4 đồng minh bóng mờ (Tiên, Lùn, ???, Kỵ sĩ Khiên Mặt Trời)
func _scene_2_allies(c: Control, p: float) -> void:
	# Nền bầu trời tro đỏ + mặt đất nứt
	c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(0.18, 0.07, 0.08))
	c.draw_rect(Rect2(0, 175, VIEW.x, 95), Color(0.10, 0.06, 0.06))
	var cam_x := -18.0 + p * 36.0
	# Đỉnh Nhật Thực phía xa
	c.draw_circle(Vector2(240 - cam_x * 0.3, 62), 18.0, Color(1.0, 0.88, 0.65, 0.65))
	c.draw_circle(Vector2(240 - cam_x * 0.3, 62), 14.5, Color(0.04, 0.02, 0.05))
	# 1. Cung thủ Tiên tộc trên mỏm đá bên trái + mũi tên ánh sáng bay sang phải
	var elf_pos := Vector2(88 - cam_x, 142)
	c.draw_colored_polygon(PackedVector2Array([Vector2(40 - cam_x, 195), Vector2(78 - cam_x, 144), Vector2(118 - cam_x, 152), Vector2(130 - cam_x, 195)]), Color(0.08, 0.05, 0.07))
	_draw_silhouette_hero(c, elf_pos, Color(0.10, 0.16, 0.14), 1.0)
	# Mũi tên ánh sáng (Sylvalen)
	for i in 3:
		var at := fmod(scene_t * 1.1 + i * 0.45, 1.4)
		if at < 0.9:
			var ax := elf_pos.x + 12.0 + at * 290.0
			var ay := elf_pos.y - 18.0 - sin(at * PI) * 26.0
			c.draw_line(Vector2(ax - 18, ay + 2), Vector2(ax, ay), Color(0.75, 1.0, 0.85, 0.9), 1.6)
			c.draw_circle(Vector2(ax, ay), 2.5, Color(1.0, 1.0, 0.9, 0.9))
	# 2. Chiến binh Người Lùn cầm búa nặng (Khaz-Rûn)
	var dwarf_pos := Vector2(174 - cam_x, 186)
	_draw_silhouette_hero(c, dwarf_pos, Color(0.14, 0.10, 0.09), 0.88)
	var swing := sin(scene_t * 4.2) * 0.35
	c.draw_line(dwarf_pos + Vector2(6, -16), dwarf_pos + Vector2(20 + swing * 12, -26 - swing * 10), Color(0.45, 0.35, 0.25), 2.2)
	c.draw_rect(Rect2(dwarf_pos + Vector2(17 + swing * 12, -31 - swing * 10), Vector2(10, 7)), Color(0.52, 0.50, 0.55))
	# 3. Nhân vật chính (??? — không hiện tên, chỉ hiện thanh ??? mờ phía trên)
	var hero_pos := Vector2(246 - cam_x, 190)
	if _tex_kael != null:
		c.draw_texture(_tex_kael, hero_pos + Vector2(-23, -38), Color(0.22, 0.18, 0.22))
	# Xích sắt & ánh đen mờ quanh cánh tay trái
	c.draw_circle(hero_pos + Vector2(-7, -18), 5.0 + sin(scene_t * 5.0) * 1.2, Color(0.28, 0.12, 0.42, 0.55))
	# 4. Kỵ sĩ loài người cầm Khiên Mặt Trời
	var k_pos := Vector2(320 - cam_x, 188)
	_draw_silhouette_hero(c, k_pos, Color(0.16, 0.14, 0.18), 1.05)
	c.draw_circle(k_pos + Vector2(9, -16), 9.0, Color(1.0, 0.82, 0.36, 0.25))
	c.draw_rect(Rect2(k_pos + Vector2(4, -24), Vector2(10, 15)), Color(0.88, 0.70, 0.28))
	c.draw_circle(k_pos + Vector2(9, -17), 3.0, Color(1.0, 0.96, 0.72))
	# Quỷ tro (Ash-Thralls) lờ mờ phía xa bên phải
	for i in 4:
		var ex := 380.0 + i * 24.0 - cam_x - p * 22.0
		var ey := 182.0 + (i % 2) * 10.0
		c.draw_circle(Vector2(ex, ey - 10), 7.0, Color(0.06, 0.03, 0.08, 0.85))
		c.draw_circle(Vector2(ex - 2, ey - 12), 1.5, Color(1.0, 0.3, 0.2))
	for e in _embers:
		c.draw_circle(Vector2(e["x"], e["y"]), e["sz"] * 0.9, Color(1.0, 0.5, 0.22, 0.65))


## CẢNH 3: Mũi giáo thép sạch bóng đâm xuyên Kỵ sĩ từ sau + bóng kẻ phản bội + cận cảnh thẻ tên KAEL
func _scene_3_betrayal(c: Control, p: float) -> void:
	c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(0.11, 0.04, 0.06))
	c.draw_rect(Rect2(0, 178, VIEW.x, 92), Color(0.07, 0.04, 0.05))
	# Ánh lửa phía sau kẻ phản bội (ngược sáng hoàn toàn -> không lộ mặt!)
	c.draw_circle(Vector2(150, 150), 95.0, Color(0.95, 0.36, 0.12, 0.22))
	# Kỵ sĩ đồng minh (bên phải)
	var kp := Vector2(308, 192)
	var hit_t := clampf((p - 0.18) / 0.18, 0.0, 1.0)
	var fall := clampf((p - 0.36) / 0.35, 0.0, 1.0)
	_draw_silhouette_hero(c, kp + Vector2(fall * 10.0, fall * 14.0), Color(0.16, 0.14, 0.18), 1.08)
	# Mũi giáo thép SẠCH BÓNG (không dính máu quỷ) lao từ sau lưng (trái) đâm xuyên vai Kỵ sĩ
	var spear_x := lerpf(168.0, 336.0, clampf(p / 0.32, 0.0, 1.0))
	c.draw_line(Vector2(spear_x - 115, 168), Vector2(spear_x, 164), Color(0.82, 0.88, 0.94), 2.5)
	c.draw_colored_polygon(PackedVector2Array([
		Vector2(spear_x, 160), Vector2(spear_x + 14, 164), Vector2(spear_x, 168)
	]), Color(0.96, 0.98, 1.0))
	if hit_t > 0.0 and hit_t < 1.0:
		c.draw_circle(Vector2(308, 165), 18.0 * (1.0 - hit_t), Color(1.0, 0.95, 0.85, 0.85 * (1.0 - hit_t)))
	# Khiên Mặt Trời rơi vỡ xuống đất
	var sh_y := lerpf(174.0, 198.0, fall)
	c.draw_rect(Rect2(Vector2(322 + fall * 16.0, sh_y), Vector2(11, 14)), Color(0.86, 0.68, 0.26))
	if fall > 0.5:
		c.draw_line(Vector2(322 + fall * 16.0, sh_y + 2), Vector2(333 + fall * 16.0, sh_y + 12), Color(0.1, 0.05, 0.05), 1.5)

	# Bóng dáng kẻ phản bội ngược sáng bên trái (không lộ mặt)
	_draw_silhouette_hero(c, Vector2(142, 192), Color(0.03, 0.02, 0.04), 1.15)
	# Khung phóng to cận cảnh tấm thẻ kim loại khắc chữ KAEL bên thắt lưng (hiện từ p > 0.42)
	if p > 0.42:
		var zm := clampf((p - 0.42) / 0.22, 0.0, 1.0)
		var box := Rect2(266, 52, 174, 102)
		c.draw_rect(box.grow(2), Color(0.92, 0.55, 0.22, zm))
		c.draw_rect(box, Color(0.06, 0.04, 0.05, 0.95 * zm))
		# Dây xích treo thẻ lắc nhẹ
		var sw := sin(total_t * 3.0) * 4.0
		var tag_top := Vector2(box.position.x + box.size.x * 0.5, box.position.y + 8)
		var tag_c := tag_top + Vector2(sw, 44)
		c.draw_line(tag_top, tag_c + Vector2(0, -18), Color(0.55, 0.52, 0.50, zm), 2.0)
		# Tấm thẻ kim loại phản chiếu ánh lửa
		var tag := Rect2(tag_c - Vector2(36, 18), Vector2(72, 36))
		c.draw_rect(tag.grow(1), Color(0.22, 0.16, 0.14, zm))
		c.draw_rect(tag, Color(0.68, 0.64, 0.58, zm))
		c.draw_rect(Rect2(tag.position + Vector2(2, 2), Vector2(tag.size.x - 4, 4)), Color(1.0, 0.84, 0.55, 0.6 * zm))
		c.draw_string(ThemeDB.fallback_font, tag.position + Vector2(15, 24), "K A E L", HORIZONTAL_ALIGNMENT_CENTER, -1, 12, Color(0.14, 0.10, 0.09, zm))


## CẢNH 4: Vết Nứt Balance xé đất + mảnh Hắc Thiết găm vào CÁNH TAY TRÁI + vụ nổ trắng-đen
func _scene_4_rift_explosion(c: Control, p: float) -> void:
	c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(0.09, 0.04, 0.12))
	var shake := Vector2(sin(total_t * 55.0), cos(total_t * 62.0)) * (2.5 * p)
	# Mặt đất tách làm đôi -> Vết Nứt Balance
	var split := p * 34.0
	c.draw_rect(Rect2(Vector2(-10 - split, 165) + shake, Vector2(250, 120)), Color(0.08, 0.05, 0.07))
	c.draw_rect(Rect2(Vector2(240 + split, 165) + shake, Vector2(250, 120)), Color(0.08, 0.05, 0.07))
	# Khe nứt ánh sáng tím đen rực lên từ lòng đất
	c.draw_colored_polygon(PackedVector2Array([
		Vector2(240 - split, 165) + shake, Vector2(240 + split, 165) + shake,
		Vector2(240 + split * 0.4, 270) + shake, Vector2(240 - split * 0.4, 270) + shake
	]), Color(0.45, 0.16, 0.72, 0.85))
	# Nhân vật chính bên trái khe nứt, mảnh Hắc Thiết bay găm vào CÁNH TAY TRÁI
	var hp := Vector2(182 - split * 0.6, 178) + shake
	if _tex_kael != null:
		c.draw_texture(_tex_kael, hp + Vector2(-23, -38), Color(0.85, 0.82, 0.9))
	var shard_p := clampf(p / 0.48, 0.0, 1.0)
	var sp_pos := Vector2(240, 175).lerp(hp + Vector2(-8, -18), shard_p)
	c.draw_line(sp_pos + Vector2(14, 4), sp_pos, Color(0.75, 0.3, 1.0, 0.9), 2.4)
	c.draw_circle(sp_pos, 3.2, Color(0.15, 0.05, 0.25))
	if shard_p >= 0.95:
		c.draw_circle(hp + Vector2(-8, -18), 10.0 + sin(total_t * 20.0) * 3.0, Color(0.55, 0.18, 0.85, 0.75))
	# Quả Nhật Thực Lumina-Nox nổ tung quầng trắng-đen nuốt chửng màn hình
	var sun := Vector2(240, 82)
	var blast := clampf((p - 0.55) / 0.42, 0.0, 1.0)
	c.draw_circle(sun, 22.0 + blast * 320.0, Color(1.0, 0.98, 0.92, 0.95))
	c.draw_circle(sun, 16.0 + blast * 180.0, Color(0.03, 0.02, 0.06, 0.85 * (1.0 - blast * 0.6)))
	if blast > 0.65:
		var wb := (blast - 0.65) / 0.35
		c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(1.0, 0.98, 0.95, wb))


## CẢNH 5: Cắt cứng -> Giọt nước rơi trong buồng gỗ tối -> Nắng bình minh soi cánh tay trái quấn băng, kiếm mẻ & thẻ KAEL
func _scene_5_awakening(c: Control, p: float) -> void:
	# Nền phòng gỗ tối dần sáng theo tia nắng bình minh
	var dawn := clampf((p - 0.18) / 0.55, 0.0, 1.0)
	c.draw_rect(Rect2(Vector2.ZERO, VIEW), Color(0.04, 0.03, 0.04).lerp(Color(0.14, 0.10, 0.07), dawn))
	# Vân sàn gỗ
	for y in range(150, 250, 14):
		c.draw_line(Vector2(0, y), Vector2(VIEW.x, y), Color(0.08, 0.05, 0.04, 0.7), 1.0)
	# Giọt nước nhỏ xuống sàn gỗ (từ đầu cảnh)
	for dr in _drops:
		var dt := fmod(scene_t + dr["t"], 2.2)
		var dx: float = dr["x"]
		if dt < 0.7:
			var dy := lerpf(32.0, 212.0, dt / 0.7)
			c.draw_circle(Vector2(dx, dy), 1.5, Color(0.75, 0.88, 1.0, 0.85))
		elif dt < 1.3:
			var rt := (dt - 0.7) / 0.6
			c.draw_arc(Vector2(dx, 212.0), 2.0 + rt * 14.0, 0, TAU, 20, Color(0.75, 0.88, 1.0, (1.0 - rt) * 0.5), 1.0)
	# Luồng nắng sáng sớm rọi xiên qua khe cửa gỗ
	if dawn > 0.05:
		c.draw_colored_polygon(PackedVector2Array([
			Vector2(56, 26), Vector2(138, 26), Vector2(340, 244), Vector2(170, 244)
		]), Color(1.0, 0.90, 0.62, 0.14 * dawn))
		# Bụi nắng lơ lửng trong tia sáng
		for i in 18:
			var bx := 110.0 + fmod(i * 37.0 + total_t * 6.0, 200.0)
			var by := 60.0 + fmod(i * 23.0 + sin(total_t + i) * 8.0, 160.0)
			c.draw_circle(Vector2(bx, by), 1.1, Color(1.0, 0.96, 0.78, 0.45 * dawn))
		# 1. Cánh tay trái quấn băng vải thấm dịch đen (trái)
		var arm_p := Vector2(125, 168)
		c.draw_rect(Rect2(arm_p, Vector2(68, 20)), Color(0.74, 0.68, 0.58, dawn))
		for k in 5:
			c.draw_line(arm_p + Vector2(10 + k * 12, 0), arm_p + Vector2(6 + k * 12, 20), Color(0.32, 0.25, 0.22, dawn), 1.5)
		# Vệt dịch đen tím rỉ qua băng
		c.draw_circle(arm_p + Vector2(36, 10), 7.0, Color(0.14, 0.06, 0.22, 0.85 * dawn))
		c.draw_circle(arm_p + Vector2(36, 10), 3.0 + sin(total_t * 4.0), Color(0.45, 0.18, 0.72, 0.55 * dawn))
		# 2. Thanh Trường Kiếm Sứt Mẻ (giữa)
		c.draw_line(Vector2(215, 198), Vector2(288, 128), Color(0.68, 0.70, 0.74, dawn), 5.0)
		c.draw_rect(Rect2(Vector2(252, 160), Vector2(4, 3)), Color(0.12, 0.09, 0.07, dawn))  # vết sứt trên lưỡi
		c.draw_line(Vector2(204, 188), Vector2(226, 208), Color(0.55, 0.42, 0.24, dawn), 3.5)
		c.draw_line(Vector2(200, 212), Vector2(216, 196), Color(0.38, 0.24, 0.16, dawn), 4.0)
		# 3. Tấm thẻ kim loại khắc chữ KAEL nằm cạnh chuôi kiếm (phải)
		var tag := Rect2(Vector2(304, 166), Vector2(64, 30))
		c.draw_rect(tag.grow(1), Color(0.20, 0.14, 0.12, dawn))
		c.draw_rect(tag, Color(0.68, 0.64, 0.56, dawn))
		c.draw_string(ThemeDB.fallback_font, tag.position + Vector2(12, 20), "K A E L", HORIZONTAL_ALIGNMENT_CENTER, -1, 11, Color(0.12, 0.09, 0.08, dawn))


func _draw_silhouette_hero(c: Control, foot: Vector2, col: Color, sc: float) -> void:
	c.draw_circle(foot + Vector2(0, -32 * sc), 5.0 * sc, col)
	c.draw_rect(Rect2(foot + Vector2(-6 * sc, -26 * sc), Vector2(12 * sc, 15 * sc)), col)
	c.draw_rect(Rect2(foot + Vector2(-5 * sc, -11 * sc), Vector2(4 * sc, 11 * sc)), col)
	c.draw_rect(Rect2(foot + Vector2(1 * sc, -11 * sc), Vector2(4 * sc, 11 * sc)), col)
