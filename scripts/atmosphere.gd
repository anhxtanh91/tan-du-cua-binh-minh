extends CanvasLayer
## Lớp hiệu ứng không gian & bầu khí quyển (layer 5, trên game, dưới HUD):
## - Post-process shader (blur chiều sâu rìa màn hình, bloom ánh sáng, tia nắng xiên)
## - Hạt bụi nắng / phấn hoa ban ngày, đom đóm & tro Hư Không ban đêm (parallax nhiều lớp)
## - Vòm kết giới ánh sáng vàng nhạt bao quanh Làng Peacehaven ban ngày (02.Chuong_1.md)

const VIEW := Vector2(480, 270)
const PARTICLE_COUNT := 48

var post_rect: ColorRect
var particle_layer: Control
var _particles: Array = []
var _t := 0.0
var _last_cam := Vector2.ZERO


func _ready() -> void:
	layer = 5
	process_mode = Node.PROCESS_MODE_PAUSABLE
	# 1. Post-process shader (Tilt-Shift Blur + Bloom + Sun Shafts)
	post_rect = ColorRect.new()
	post_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	post_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/atmosphere.gdshader")
	post_rect.material = mat
	add_child(post_rect)

	# 2. Lớp hạt bụi nắng / đom đóm / tro bay & sương chiều sâu
	particle_layer = Control.new()
	particle_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	particle_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	particle_layer.draw.connect(_draw_particles)
	add_child(particle_layer)

	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	for i in PARTICLE_COUNT:
		_particles.append({
			"pos": Vector2(rng.randf() * VIEW.x, rng.randf() * VIEW.y),
			"vel": Vector2(rng.randf_range(-6.0, 9.0), rng.randf_range(-5.0, 4.0)),
			"depth": rng.randf_range(0.45, 1.35),
			"size": rng.randf_range(0.7, 1.8),
			"phase": rng.randf() * TAU,
			"kind": i % 3,
		})


func _is_indoors() -> bool:
	return GS.main != null and "story" in GS.main and GS.main.story != null and GS.main.story.current_room != null


func _is_prologue() -> bool:
	return GS.main != null and "story" in GS.main and GS.main.story != null and GS.main.story.prologue != null and GS.main.story.prologue.active


func _process(delta: float) -> void:
	_t += delta
	var h := GS.hour_f()
	var dk := GS.darkness()
	var indoors := _is_indoors()
	var daylight := 0.0 if indoors else clampf(1.0 - dk, 0.0, 1.0)
	var sun_tilt := clampf((h - 12.0) / 6.5, -1.0, 1.0)
	var dusk := 0.0
	if not indoors:
		if h >= 5.0 and h <= 8.0:
			dusk = 1.0 - absf(h - 6.5) / 1.5
		elif h >= 16.5 and h <= 19.5:
			dusk = 1.0 - absf(h - 18.0) / 1.5
	var mat := post_rect.material as ShaderMaterial
	var in_pro := _is_prologue()
	mat.set_shader_parameter("sun_tilt", sun_tilt)
	mat.set_shader_parameter("daylight", daylight)
	mat.set_shader_parameter("dusk_warmth", clampf(dusk, 0.0, 1.0))
	mat.set_shader_parameter("time_sec", _t)
	mat.set_shader_parameter("hd2d_prologue", 1.0 if in_pro else 0.0)

	# Tính độ dịch camera để tạo parallax chiều sâu cho hạt bụi/đom đóm/tàn lửa
	var cam_delta := Vector2.ZERO
	if GS.player != null:
		var cp: Vector2 = GS.player.global_position
		if _last_cam != Vector2.ZERO and cp.distance_to(_last_cam) < 120.0:
			cam_delta = cp - _last_cam
		_last_cam = cp

	for p in _particles:
		var depth: float = p["depth"]
		var vel: Vector2 = p["vel"]
		if in_pro:
			# Tàn lửa & tro bay ngược lên trời (hút về Lumina-Nox) theo 3 lớp parallax
			vel = Vector2(vel.x * 0.7 + 4.5, -12.0 * depth - 4.0)
		var drift := Vector2(sin(_t * 0.7 + p["phase"]) * 4.0, cos(_t * 0.9 + p["phase"]) * 2.5)
		p["pos"] += (vel + drift) * delta - cam_delta * (0.32 * depth)
		p["pos"].x = fposmod(p["pos"].x, VIEW.x)
		p["pos"].y = fposmod(p["pos"].y, VIEW.y)
	particle_layer.queue_redraw()


func _draw_particles() -> void:
	if _is_prologue():
		# HD-2D Prologue: tàn lửa cam-vàng & đốm tro tím bay ngược 3 lớp chiều sâu
		for p in _particles:
			var pos: Vector2 = p["pos"]
			var sz: float = p["size"] * p["depth"]
			var pulse := 0.55 + 0.45 * sin(_t * 3.8 + p["phase"])
			if p["kind"] == 0:
				# Tàn lửa sáng cam-vàng có quầng bloom nhẹ
				particle_layer.draw_circle(pos, sz * 1.9, Color(1.0, 0.52, 0.16, pulse * 0.24))
				particle_layer.draw_circle(pos, maxf(0.8, sz * 0.85), Color(1.0, 0.88, 0.48, pulse * 0.88))
			elif p["kind"] == 1:
				# Đốm hư không tím nhạt từ Vết Nứt
				particle_layer.draw_circle(pos, sz * 1.6, Color(0.62, 0.28, 0.95, pulse * 0.20))
				particle_layer.draw_circle(pos, maxf(0.7, sz * 0.7), Color(0.84, 0.62, 1.0, pulse * 0.72))
			else:
				# Hạt tro mờ bay ngược
				particle_layer.draw_rect(Rect2(pos, Vector2(sz, sz * 0.8)), Color(0.28, 0.18, 0.20, pulse * 0.55))
		return
	var indoors := _is_indoors()
	var dk := GS.darkness()
	var daylight := 0.0 if indoors else (1.0 - dk)
	# 1. Sương mù mỏng lướt qua khi tối hoặc sáng sớm (chỉ ngoài trời)
	if not indoors and dk > 0.25:
		var ma := (dk - 0.25) * 0.14
		for k in 3:
			var mx := fposmod(_t * (6.0 + k * 3.0) + k * 170.0, VIEW.x + 180.0) - 90.0
			var my := 60.0 + k * 75.0 + sin(_t * 0.4 + k) * 12.0
			particle_layer.draw_circle(Vector2(mx, my), 58.0, Color(0.28, 0.24, 0.42, ma))

	# 2. Vòm kết giới ánh sáng vàng nhạt khi ở Làng Peacehaven ban ngày (02.Chuong_1.md)
	if not indoors and GS.player != null and daylight > 0.2:
		var v := preload("res://scripts/world.gd").VILLAGE
		if v.grow(60).has_point(GS.player.global_position):
			var ba := daylight * (0.045 + 0.015 * sin(_t * 1.4))
			particle_layer.draw_rect(Rect2(0, 0, VIEW.x, 18), Color(1.0, 0.92, 0.62, ba))

	# 3. Hạt bụi nắng (ban ngày) & đom đóm / tro Hư Không (ban đêm) & bụi phòng (nội thất)
	for p in _particles:
		var pos: Vector2 = p["pos"]
		var sz: float = p["size"]
		var pulse := 0.55 + 0.45 * sin(_t * 2.6 + p["phase"])
		if indoors:
			var a := pulse * 0.16
			particle_layer.draw_circle(pos, sz * 0.8, Color(0.88, 0.84, 0.72, a))
			continue
		if dk < 0.55:
			# Bụi nắng & phấn hoa vàng ấm ban ngày
			var a := daylight * pulse * (0.34 if p["kind"] == 0 else 0.22)
			var col := Color(1.0, 0.96, 0.78, a) if p["kind"] != 2 else Color(0.95, 0.98, 0.88, a)
			particle_layer.draw_circle(pos, sz * 1.6, Color(col.r, col.g, col.b, a * 0.3))
			particle_layer.draw_circle(pos, sz * 0.7, col)
		else:
			if p["kind"] == 0:
				# Đom đóm phát sáng xanh-vàng ban đêm
				var a := dk * pulse * 0.75
				particle_layer.draw_circle(pos, sz * 2.5, Color(0.55, 0.95, 0.62, a * 0.22))
				particle_layer.draw_circle(pos, sz * 0.85, Color(0.85, 1.0, 0.68, a))
			else:
				# Tro Hư Không tím đen lơ lửng ban đêm
				var a := dk * pulse * 0.38
				particle_layer.draw_circle(pos, sz * 1.1, Color(0.36, 0.22, 0.52, a))
