extends Node2D
## Dân chợ, dân thành phố Aethelport, lính gác và thú (gà, chó, chim) cắt từ ảnh mẫu:
## Tự động sinh bộ animation đa khung (thở idle 2 frame, bước chân walk 4 frame, nói chuyện talk)
## từ texture gốc theo cùng quy ước tools/gen_motion.py, cache dùng chung để không tốn dung lượng PCK.

const A8 := preload("res://scripts/anim8.gd")
var _a8dir := "s"
const SU := preload("res://scripts/sprite_util.gd")

static var _sf_cache := {}    # String (resource_path + animal flag) -> SpriteFrames

var tex: Texture2D
var npc_name := "Dân chợ"
var lines: Array = []
var on_talk: Callable
var points: Array = []        # các điểm đi lại (rỗng = đứng yên)
var walk_speed := 14.0
var chicken := false
var reach := 22.0
var face_right := true        # hướng nhìn gốc của ảnh
var day_only := false         # dân về nhà ban đêm (ẩn đi)

var spr: AnimatedSprite2D
var target := Vector2.ZERO
var wait_t := 0.0
var _t := 0.0
var _peck := 0.0
var _talk_t := 0.0
var _talks := 0


func _ready() -> void:
	_t = randf() * 10.0
	if not chicken:
		add_to_group("interactable")
	spr = AnimatedSprite2D.new()
	spr.sprite_frames = _get_frames(tex, chicken)
	spr.centered = false
	var sz := tex.get_size()
	spr.offset = Vector2(-floor(sz.x / 2.0), -sz.y)
	SU.apply_pixel_perfect(spr)
	var a8id := tex.resource_path.get_file().get_basename()
	if A8.available(a8id):
		spr.sprite_frames = SpriteFrames.new()
		A8.attach(spr, a8id)
		A8.play(spr, false, "s")
	else:
		spr.play("idle")
	add_child(spr)
	target = position
	wait_t = randf_range(0.5, 3.0)
	if not chicken:
		var body := StaticBody2D.new()
		var cs := CollisionShape2D.new()
		var c := CircleShape2D.new()
		c.radius = 6 if sz.x < 40 else 10
		cs.shape = c
		cs.position = Vector2(0, -3)
		body.add_child(cs)
		add_child(body)


## Sinh SpriteFrames (idle 2 frame, walk 4 frame, talk 2 frame) từ 1 texture gốc và lưu cache
static func _get_frames(t: Texture2D, is_animal: bool) -> SpriteFrames:
	var key := "%s|%s" % [t.resource_path if t.resource_path != "" else str(t.get_rid().get_id()), "a" if is_animal else "h"]
	if _sf_cache.has(key):
		return _sf_cache[key]
	var sf := SpriteFrames.new()
	if sf.has_animation("default"):
		sf.remove_animation("default")
	var src: Image = t.get_image()
	if src == null:
		for nm in ["idle", "walk", "talk"]:
			sf.add_animation(nm)
			sf.add_frame(nm, t)
		_sf_cache[key] = sf
		return sf
	if src.is_compressed():
		src.decompress()
	if src.get_format() != Image.FORMAT_RGBA8:
		src.convert(Image.FORMAT_RGBA8)
	var w := src.get_width()
	var h := src.get_height()
	var y0 := h
	var y1 := 0
	var x0 := w
	var x1 := 0
	for y in h:
		for x in w:
			if src.get_pixel(x, y).a > 0.05:
				if y < y0: y0 = y
				if y > y1: y1 = y
				if x < x0: x0 = x
				if x > x1: x1 = x
	if y0 >= y1:
		for nm in ["idle", "walk", "talk"]:
			sf.add_animation(nm)
			sf.add_frame(nm, t)
		_sf_cache[key] = sf
		return sf
	var leg := clampi(int(y0 + (y1 - y0) * (0.72 if is_animal else 0.78)), 1, h - 1)
	var lift_px := 1 if (is_animal or (y1 - y0) < 24) else 2
	var t_breath := ImageTexture.create_from_image(_make_breath(src, leg))
	var t_step_l := ImageTexture.create_from_image(_make_step(src, leg, true, lift_px))
	var t_step_r := ImageTexture.create_from_image(_make_step(src, leg, false, lift_px))
	var t_talk := ImageTexture.create_from_image(_make_body_up(src, leg, 1))

	sf.add_animation("idle")
	sf.set_animation_speed("idle", 2.0 if is_animal else 1.6)
	sf.set_animation_loop("idle", true)
	sf.add_frame("idle", t)
	sf.add_frame("idle", t_breath)

	sf.add_animation("walk")
	sf.set_animation_speed("walk", 9.0 if is_animal else 6.0)
	sf.set_animation_loop("walk", true)
	sf.add_frame("walk", t)
	sf.add_frame("walk", t_step_l)
	sf.add_frame("walk", t)
	sf.add_frame("walk", t_step_r)

	sf.add_animation("talk")
	sf.set_animation_speed("talk", 3.6)
	sf.set_animation_loop("talk", true)
	sf.add_frame("talk", t)
	sf.add_frame("talk", t_talk)

	_sf_cache[key] = sf
	return sf


## Frame thở: thân trên hạ 1px
static func _make_breath(src: Image, leg: int) -> Image:
	var w := src.get_width()
	var h := src.get_height()
	var out := src.duplicate() as Image
	out.fill_rect(Rect2i(0, 0, w, 1), Color(0, 0, 0, 0))
	out.blit_rect(src, Rect2i(0, 0, w, leg), Vector2i(0, 1))
	return out


## Nhô thân trên lên n px
static func _make_body_up(src: Image, leg: int, n: int) -> Image:
	var w := src.get_width()
	var out := src.duplicate() as Image
	if leg > n:
		out.blit_rect(src, Rect2i(0, n, w, leg - n), Vector2i(0, 0))
	return out


## Frame bước chân: nhấc nửa trái hoặc nửa phải vùng chân lên n px + nhô nhẹ thân trên
static func _make_step(src: Image, leg: int, left: bool, n: int) -> Image:
	var w := src.get_width()
	var h := src.get_height()
	var out := _make_body_up(src, leg, 1)
	var lx0 := w
	var lx1 := 0
	for y in range(leg, h):
		for x in w:
			if src.get_pixel(x, y).a > 0.05:
				if x < lx0: lx0 = x
				if x > lx1: lx1 = x
	if lx0 > lx1:
		return out
	var cx := (lx0 + lx1 + 1) / 2
	var sx := 0 if left else cx
	var sw := cx if left else (w - cx)
	var sh := h - leg
	if sw <= 0 or sh <= n:
		return out
	out.fill_rect(Rect2i(sx, leg, sw, sh), Color(0, 0, 0, 0))
	out.blit_rect(src, Rect2i(sx, leg + n, sw, sh - n), Vector2i(sx, leg))
	# giữ liền mối nối hông-đùi nếu hàng đầu có pixel
	for y in range(0, mini(n, sh)):
		for x in range(sx, sx + sw):
			var c := src.get_pixel(x, leg + y)
			if c.a > 0.05:
				out.set_pixel(x, leg + y, c)
	return out


func _process(delta: float) -> void:
	_t += delta
	_talk_t = maxf(0.0, _talk_t - delta)
	if day_only:
		var day: bool = GS.in_hours(6, 19)
		if visible != day:
			visible = day
			for ch in get_children():
				if ch is StaticBody2D:
					for cs in ch.get_children():
						cs.set_deferred("disabled", not day)
		if not day:
			return
	var d := target - position
	var moving := d.length() > 1.0
	if A8.has(spr):
		if moving:
			_a8dir = A8.dir8(d, _a8dir)
			if not _blocked_by_player():
				position = position.move_toward(target, walk_speed * delta)
		A8.play(spr, moving, _a8dir)
		if not moving:
			wait_t -= delta
			if wait_t <= 0.0 and not points.is_empty():
				wait_t = randf_range(1.0, 2.5) if chicken else randf_range(3.0, 7.0)
				target = points[randi() % points.size()]
		queue_redraw()
		return
	if moving:
		if absf(d.x) > 0.3:
			spr.flip_h = (d.x > 0.0) != face_right
		if not _blocked_by_player():
			position = position.move_toward(target, walk_speed * delta)
		SU.play(spr, "walk")
		var ph := _t * (11.0 if chicken else 6.5)
		spr.position.y = -absf(sin(ph)) * (1.2 if chicken else 0.7)
		spr.rotation = sin(ph) * (0.045 if chicken else 0.015)
	else:
		spr.position.y = 0.0
		if chicken:
			SU.play(spr, "idle")
			# cúi mổ thóc
			_peck = maxf(0.0, _peck - delta)
			spr.rotation = (0.32 if _peck > 0.12 else 0.0) * (1.0 if not spr.flip_h else -1.0)
			if randf() < delta * 0.8:
				_peck = 0.25
		else:
			spr.rotation = 0.0
			SU.play(spr, "talk" if _talk_t > 0.0 else "idle")
		wait_t -= delta
		if wait_t <= 0.0 and not points.is_empty():
			wait_t = randf_range(1.0, 2.5) if chicken else randf_range(3.0, 7.0)
			target = points[randi() % points.size()]
	queue_redraw()


func _draw() -> void:
	var w := tex.get_size().x
	draw_set_transform(Vector2(0, -1), 0.0, Vector2(1.0, 0.4))
	draw_circle(Vector2.ZERO, minf(w * 0.32, 12.0), Color(0, 0, 0, 0.28))


func _blocked_by_player() -> bool:
	var p = GS.player
	if p == null:
		return false
	var rel: Vector2 = p.global_position - global_position
	return rel.length() < 18.0 and rel.dot(target - global_position) > 0.0


func always_interactable() -> bool:
	return visible


func interact_text() -> String:
	return "Nói chuyện với " + npc_name


func interact() -> void:
	if GS.player != null:
		var dx: float = GS.player.global_position.x - global_position.x
		if absf(dx) > 1.0:
			spr.flip_h = (dx > 0.0) != face_right
	_talk_t = 2.0
	if on_talk.is_valid():
		on_talk.call()
		return
	if lines.is_empty():
		return
	GS.hud.show_dialog([[npc_name, lines[_talks % lines.size()]]])
	_talks += 1
