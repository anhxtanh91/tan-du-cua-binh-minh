## Dựng SpriteFrames từ các frame PNG đã cắt từ sprite sheet.
## anims: { "tên": [ [chỉ số frame...], fps, loop ] }

static func build(dir: String, anims: Dictionary) -> SpriteFrames:
	var sf := SpriteFrames.new()
	if sf.has_animation("default"):
		sf.remove_animation("default")
	for name in anims:
		var spec: Array = anims[name]
		sf.add_animation(name)
		sf.set_animation_speed(name, spec[1])
		sf.set_animation_loop(name, spec[2])
		for idx in spec[0]:
			sf.add_frame(name, load("%s/f%02d.png" % [dir, idx]))
	return sf


static var _pp_mat: ShaderMaterial


## Vật liệu dùng chung: shader pixelperfect.gdshader (lấy mẫu "point smooth": sắc nét như Nearest
## nhưng không rung/răng cưa khi camera hoặc sprite nằm ở toạ độ lẻ). Texture phải để filter Linear.
static func pixel_perfect() -> ShaderMaterial:
	if _pp_mat == null:
		_pp_mat = ShaderMaterial.new()
		_pp_mat.shader = load("res://shaders/pixelperfect.gdshader")
	return _pp_mat


static func apply_pixel_perfect(ci: CanvasItem) -> void:
	ci.material = pixel_perfect()
	ci.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR


static func make_sprite(dir: String, anims: Dictionary, offset: Vector2) -> AnimatedSprite2D:
	var s := AnimatedSprite2D.new()
	apply_pixel_perfect(s)
	s.sprite_frames = build(dir, anims)
	s.centered = false
	s.offset = offset
	return s


## Chỉ đổi animation khi khác, tránh reset frame mỗi tick
static func play(s: AnimatedSprite2D, name: String) -> void:
	if s.animation != name or not s.is_playing():
		s.play(name)


## Vẽ bóng đổ động theo thời gian trong ngày (contact shadow + silhouette nghiêng theo nắng/trăng).
static func draw_char_shadow(ci: CanvasItem, spr: Node2D, sp: Dictionary) -> void:
	var col: Color = sp["color"]
	# Bóng tiếp đất dưới chân
	ci.draw_set_transform(Vector2(0, -1), 0.0, Vector2(1.0, 0.5))
	ci.draw_circle(Vector2.ZERO, 6.5, Color(col.r, col.g, col.b, minf(col.a * 1.05, 0.42)))
	ci.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	if spr == null or not is_instance_valid(spr):
		return
	var tex: Texture2D = null
	var off := Vector2.ZERO
	var flip_x := false
	if spr is AnimatedSprite2D:
		var a := spr as AnimatedSprite2D
		if a.sprite_frames != null and a.sprite_frames.has_animation(a.animation):
			var fc := a.sprite_frames.get_frame_count(a.animation)
			if fc > 0:
				tex = a.sprite_frames.get_frame_texture(a.animation, clampi(a.frame, 0, fc - 1))
				off = -tex.get_size() * 0.5 if a.centered else a.offset
				flip_x = a.flip_h
	elif spr is Sprite2D:
		var s := spr as Sprite2D
		tex = s.texture
		if tex != null:
			off = -tex.get_size() * 0.5 if s.centered else s.offset
			flip_x = s.flip_h
	if tex == null:
		return
	var sx := (-1.0 if flip_x else 1.0) * spr.scale.x
	var sy_base := spr.scale.y
	var sk: float = sp["skew"]
	var sy: float = sp["scale_y"] * sy_base
	var xf := Transform2D(Vector2(sx, 0.0), Vector2(sk, sy), Vector2(0.0, 1.0))
	ci.draw_set_transform_matrix(xf)
	ci.draw_texture(tex, off, Color(col.r * 0.12, col.g * 0.12, col.b * 0.22, col.a * 0.85))
	ci.draw_set_transform_matrix(Transform2D.IDENTITY)
