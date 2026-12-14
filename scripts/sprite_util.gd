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
