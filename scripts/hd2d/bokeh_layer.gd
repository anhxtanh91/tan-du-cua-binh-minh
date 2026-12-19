extends Node3D
## Đốm sáng bokeh nhiều lớp độ sâu (người dùng yêu cầu: "hiệu ứng bokeh kết hợp parallax làm ánh sáng").
## Các đốm nằm cố định trong thế giới ở 3 lớp: sát ống kính (to, mờ), giữa và xa (nhỏ, lấp lánh),
## nên khi camera đi theo Kael, lớp gần trôi nhanh hơn lớp xa (parallax). Đốm ra khỏi khung hình
## được đưa về phía đối diện ở cùng độ sâu. Màu và độ đậm đổi theo khu vực và ngày/đêm.

const TEX := "res://assets/hd2d/fx/bokeh.png"
# [số đốm, độ sâu min, max, cỡ min, max (m), độ đậm]
const LAYERS := [[9, 2.6, 4.5, 0.8, 1.6, 0.30], [16, 6.5, 11.0, 0.30, 0.62, 0.55], [24, 13.0, 24.0, 0.18, 0.36, 0.75]]

var cam: Camera3D
var _dots: Array[Dictionary] = []
var _mood: Color = Color(1.0, 0.85, 0.5)
var _strength: float = 1.0
var _target_mood: Color = Color(1.0, 0.85, 0.5)
var _target_strength: float = 1.0
var _t: float = 0.0
var _rng: RandomNumberGenerator = RandomNumberGenerator.new()


func setup(camera: Camera3D) -> void:
	cam = camera
	_rng.seed = 7
	var tex: Texture2D = load(TEX)
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.vertex_color_use_as_albedo = true
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.billboard_keep_scale = true
	mat.no_depth_test = true
	mat.disable_receive_shadows = true
	mat.render_priority = 10
	for li in range(LAYERS.size()):
		var L: Array = LAYERS[li]
		for i in range(int(L[0])):
			var sp: Sprite3D = Sprite3D.new()
			sp.texture = tex
			sp.material_override = mat
			sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var size_m: float = _rng.randf_range(L[3], L[4])
			sp.pixel_size = size_m / float(tex.get_width())
			add_child(sp)
			var d: Dictionary = {"spr": sp, "layer": li, "depth": _rng.randf_range(L[1], L[2]),
				"ph": _rng.randf() * TAU, "tw": _rng.randf_range(0.4, 1.1), "base": float(L[5]) * _rng.randf_range(0.6, 1.0),
				"drift": Vector3(_rng.randf_range(-0.06, 0.06), _rng.randf_range(0.02, 0.09), 0.0), "hue": _rng.randf_range(-0.08, 0.08)}
			_dots.append(d)
	_scatter_all()


func _half_extent(depth: float) -> Vector2:
	var hy: float = tan(deg_to_rad(cam.fov * 0.5)) * depth
	var vp: Vector2 = get_viewport().get_visible_rect().size
	return Vector2(hy * vp.x / maxf(vp.y, 1.0), hy)


func _place(d: Dictionary, u: float, v: float) -> void:
	var he: Vector2 = _half_extent(float(d["depth"]))
	var local: Vector3 = Vector3(u * he.x * 1.1, v * he.y * 1.1, -float(d["depth"]))
	(d["spr"] as Sprite3D).global_position = cam.global_transform * local


func _scatter_all() -> void:
	if cam == null or not cam.is_inside_tree():
		return
	for d in _dots:
		_place(d, _rng.randf_range(-1.0, 1.0), _rng.randf_range(-1.0, 1.0))


## Màu/độ đậm theo khu: gọi khi đổi khu hoặc đổi ngày đêm.
func set_mood(col: Color, strength: float, rescatter: bool = false) -> void:
	_target_mood = col
	_target_strength = strength
	if rescatter:
		_mood = col
		_strength = strength
		_scatter_all()


func tick(delta: float) -> void:
	if cam == null:
		return
	_t += delta
	_mood = _mood.lerp(_target_mood, minf(1.0, delta * 1.5))
	_strength = lerpf(_strength, _target_strength, minf(1.0, delta * 1.5))
	visible = _strength > 0.01
	if not visible:
		return
	var inv: Transform3D = cam.global_transform.affine_inverse()
	for d in _dots:
		var sp: Sprite3D = d["spr"]
		sp.global_position += (d["drift"] as Vector3) * delta
		var lp: Vector3 = inv * sp.global_position
		var depth: float = -lp.z
		var he: Vector2 = _half_extent(maxf(depth, 0.5))
		# ra khỏi khung hình -> đưa về phía đối diện ở cùng độ sâu (giữ parallax liên tục)
		if depth < 1.0 or absf(depth - float(d["depth"])) > 4.0:
			_place(d, _rng.randf_range(-1.0, 1.0), _rng.randf_range(-1.0, 1.0))
		elif absf(lp.x) > he.x * 1.15:
			_place(d, -signf(lp.x) * 1.0, clampf(lp.y / he.y / 1.1, -1.0, 1.0))
		elif absf(lp.y) > he.y * 1.15:
			_place(d, clampf(lp.x / he.x / 1.1, -1.0, 1.0), -signf(lp.y) * 1.0)
		var tw: float = 0.65 + 0.35 * sin(_t * float(d["tw"]) + float(d["ph"]))
		var c: Color = Color(_mood.r + float(d["hue"]), _mood.g, _mood.b - float(d["hue"]))
		c.a = clampf(float(d["base"]) * tw * _strength, 0.0, 1.0)
		sp.modulate = c
