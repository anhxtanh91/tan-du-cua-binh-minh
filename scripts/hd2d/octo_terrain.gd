extends RefCounted
## v1.01 — Thiên nhiên kiểu Octopath (HD-2D) theo ảnh mẫu của người dùng (assets/source/octo_ref/):
## bậc thềm đất phủ cỏ nhiều tầng, vách đất đá rêu phong, viền cỏ rủ xuống mép, rừng thông cao sẫm màu,
## lối sỏi xám, sương mù sáng phía xa, tia nắng xiên, bụi cỏ cao. Texture/sprite: tools/gen_octo_nature.py.

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const DIR := "res://assets/hd2d/octo/"

static var _cache: Dictionary = {}


static func _tex(n: String) -> Texture2D:
	return load(DIR + n + ".png")


## Vật liệu chiếu triplanar theo toạ độ thế giới: khối to nhỏ thế nào hoa văn cũng đúng tỉ lệ, liền mạch.
static func tri_mat(name: String, scale_m: float, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var key: String = "%s_%.2f_%s" % [name, scale_m, tint.to_html()]
	if _cache.has(key):
		return _cache[key]
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = _tex(name)
	m.albedo_color = tint
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_scale = Vector3.ONE / scale_m
	m.roughness = 0.95
	_cache[key] = m
	return m


static func grass_mat() -> StandardMaterial3D:
	return tri_mat("grass_top", 4.0)


static func side_mat() -> StandardMaterial3D:
	return tri_mat("terrace_side", 3.2, Color(0.80, 0.78, 0.74))


static func _lip_mat(len_m: float) -> StandardMaterial3D:
	var key: String = "lip_%d" % int(round(len_m * 2.0))
	if _cache.has(key):
		return _cache[key]
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = _tex("grass_lip")
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.5
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.uv1_scale = Vector3(maxf(1.0, round(len_m / 3.0)), 1.0, 1.0)
	m.roughness = 1.0
	_cache[key] = m
	return m


## Viền cỏ rủ xuống trên một cạnh mặt trên (a -> b), mặt quay ra phía ngoài (out).
static func _lip(parent: Node3D, a: Vector3, b: Vector3, out: Vector3) -> void:
	var len_m: float = a.distance_to(b)
	if len_m < 0.3:
		return
	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = Vector2(len_m + 0.1, 0.55)
	mi.mesh = q
	mi.material_override = _lip_mat(len_m)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	mi.position = (a + b) * 0.5 + out * 0.03 + Vector3(0.0, -0.22, 0.0)
	mi.rotation.y = atan2(out.x, out.z)


## Một khối bậc thềm (hộp vách đất + lớp cỏ trên + viền cỏ rủ ba mặt nhìn thấy).
static func block(parent: Node3D, center: Vector3, w: float, d: float, h: float, collide: bool = true) -> void:
	var base_y: float = center.y
	B.add_box(parent, Vector3(center.x, base_y + h * 0.5 - 0.04, center.z), Vector3(w, h - 0.08, d), side_mat(), collide, true)
	B.add_box(parent, Vector3(center.x, base_y + h - 0.05, center.z), Vector3(w + 0.06, 0.1, d + 0.06), grass_mat(), false, true)
	var top: float = base_y + h
	var hw: float = w * 0.5 + 0.03
	var hd: float = d * 0.5 + 0.03
	_lip(parent, Vector3(center.x - hw, top, center.z + hd), Vector3(center.x + hw, top, center.z + hd), Vector3(0, 0, 1))
	_lip(parent, Vector3(center.x - hw, top, center.z - hd), Vector3(center.x - hw, top, center.z + hd), Vector3(-1, 0, 0))
	_lip(parent, Vector3(center.x + hw, top, center.z - hd), Vector3(center.x + hw, top, center.z + hd), Vector3(1, 0, 0))


## Bậc thềm hữu cơ: khối chính + vài khối phụ lệch mép cho viền lồi lõm tự nhiên, có thể chồng thêm tầng trên.
static func terrace(parent: Node3D, center: Vector3, w: float, d: float, h: float, seed_v: int, tiers: int = 1, decorate: bool = true, collide: bool = true, max_tree_z: float = 99.0) -> void:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	block(parent, center, w, d, h, collide)
	var nb: int = 2 + int(w * d / 14.0)
	for i in range(mini(nb, 6)):
		var bw: float = r.randf_range(0.35, 0.6) * w
		var bd: float = r.randf_range(0.35, 0.6) * d
		var side_i: int = r.randi_range(0, 3)
		var off: Vector3 = Vector3.ZERO
		match side_i:
			0: off = Vector3(r.randf_range(-0.3, 0.3) * w, 0, d * 0.5 - bd * 0.25)
			1: off = Vector3(r.randf_range(-0.3, 0.3) * w, 0, -d * 0.5 + bd * 0.25)
			2: off = Vector3(-w * 0.5 + bw * 0.25, 0, r.randf_range(-0.3, 0.3) * d)
			3: off = Vector3(w * 0.5 - bw * 0.25, 0, r.randf_range(-0.3, 0.3) * d)
		block(parent, center + off, bw, bd, h + r.randf_range(-0.12, 0.08), collide)
	if tiers > 1:
		var c2: Vector3 = center + Vector3(r.randf_range(-0.15, 0.15) * w, h, r.randf_range(-0.2, 0.0) * d)
		terrace(parent, c2, w * r.randf_range(0.55, 0.7), d * r.randf_range(0.5, 0.65), h * r.randf_range(0.7, 1.0), seed_v + 17, tiers - 1, decorate, collide, max_tree_z)
	if decorate:
		var top_y: float = center.y + h
		var n_trees: int = int(w * d / 9.0) + 1
		for i in range(n_trees):
			if r.randf() < 0.35:
				continue
			var p: Vector3 = center + Vector3(r.randf_range(-0.38, 0.38) * w, 0.0, r.randf_range(-0.38, 0.32) * d)
			p.y = top_y
			if p.z > max_tree_z:
				continue
			pine(parent, p, r.randi_range(0, 3), r.randf_range(0.020, 0.028))
		for i in range(int(w * d / 4.0) + 2):
			var p2: Vector3 = center + Vector3(r.randf_range(-0.45, 0.45) * w, 0.0, r.randf_range(-0.4, 0.45) * d)
			p2.y = top_y
			clump(parent, p2, r.randf_range(0.022, 0.03))


static func pine(parent: Node3D, pos: Vector3, variant: int, px: float) -> Sprite3D:
	var sp: Sprite3D = B.add_prop_spr(parent, DIR + "pine_%d.png" % variant, pos, px, true)
	if sp != null:
		sp.offset.y = float(sp.texture.get_height()) * 0.5 - 2.0
		B._tag_tree(sp)
	return sp


static func clump(parent: Node3D, pos: Vector3, px: float) -> Sprite3D:
	var sp: Sprite3D = B.add_prop_spr(parent, DIR + "grass_clump.png", pos, px, false)
	if sp != null:
		sp.offset.y = float(sp.texture.get_height()) * 0.5 - 1.0
	return sp


## Tia nắng xiên trong sương (dải sáng cộng màu, không đổ bóng).
static func sun_shaft(parent: Node3D, pos: Vector3, w: float, h: float, alpha: float = 0.22) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = Vector2(w, h)
	mi.mesh = q
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/hd2d/sunbeam_soft.png")
	m.albedo_color = Color(1.0, 0.95, 0.80, alpha)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.no_depth_test = false
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = pos
	mi.rotation_degrees = Vector3(0.0, 0.0, -24.0)
	mi.add_to_group("octo_day_fx")
	parent.add_child(mi)
	return mi


## Đổi mặt đất & đường đất của một khu rừng sang cỏ + sỏi kiểu Octopath.
static func restyle_ground(zone: Node3D) -> void:
	var gravel: Texture2D = _tex("gravel_path")
	for c in zone.get_children():
		if c is MeshInstance3D:
			var mi: MeshInstance3D = c
			var mat: Material = mi.material_override
			if mat is ShaderMaterial and (mat as ShaderMaterial).shader != null and (mat as ShaderMaterial).shader.resource_path.ends_with("road_path.gdshader"):
				(mat as ShaderMaterial).set_shader_parameter("road_tex", gravel)
				(mat as ShaderMaterial).set_shader_parameter("tint", Color(1.0, 1.0, 1.0))
			elif mat is StandardMaterial3D and mi.mesh is BoxMesh and (mi.mesh as BoxMesh).size.x >= 20.0 and absf(mi.position.y + 0.25) < 0.05:
				mi.material_override = grass_mat()


## Đổi cây cũ (tree_pine/tree_oak) của khu sang thông Octopath; trả về số cây đã đổi.
static func restyle_trees(zone: Node3D, seed_v: int, south_cut: float = 99.0) -> int:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	var n: int = 0
	for c in zone.get_children():
		if c is Sprite3D and (c as Sprite3D).texture != null:
			var sp: Sprite3D = c
			var path: String = sp.texture.resource_path
			if path.ends_with("tree_pine.png") or path.ends_with("tree_oak.png"):
				# cây sát mép Nam (gần camera) bị bỏ: viền bậc thềm thấp phía Nam thay chỗ
				if sp.position.z > south_cut:
					sp.queue_free()
					continue
				sp.texture = _tex("pine_%d" % r.randi_range(0, 3))
				sp.pixel_size = r.randf_range(0.022, 0.03)
				sp.offset.y = float(sp.texture.get_height()) * 0.5 - 2.0
				n += 1
	return n


## Viền rừng: bậc thềm bao quanh khu chơi (chừa lối ở các cửa ra), nhiều tầng phía Bắc làm phông nền,
## thấp phía Nam (gần camera). rect: khu chơi (x, z, w, d); gaps: các điểm cửa ra cần chừa trống.
static func frame_zone(parent: Node3D, rect: Rect2, gaps: Array, seed_v: int) -> void:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	var x0: float = rect.position.x
	var x1: float = rect.position.x + rect.size.x
	var z0: float = rect.position.y
	var z1: float = rect.position.y + rect.size.y
	# Bắc: 2 lớp, lớp sau cao nhiều tầng
	_edge_row(parent, r, Vector3(x0 - 3.0, 0, z0 - 2.2), Vector3(x1 + 3.0, 0, z0 - 2.2), 4.0, 1.4, 2.0, gaps, 2, true)
	_edge_row(parent, r, Vector3(x0 - 6.0, 0, z0 - 8.0), Vector3(x1 + 6.0, 0, z0 - 8.0), 7.0, 3.0, 4.2, [], 3, true)
	# Tây & Đông
	# cây trên viền Đông/Tây chỉ mọc ở nửa sau (cây gần camera sẽ to và che màn hình)
	var tz: float = z0 + (z1 - z0) * 0.45
	_edge_row(parent, r, Vector3(x0 - 2.4, 0, z0), Vector3(x0 - 2.4, 0, z1), 4.0, 1.2, 2.2, gaps, 2, false, tz)
	_edge_row(parent, r, Vector3(x1 + 2.4, 0, z0), Vector3(x1 + 2.4, 0, z1), 4.0, 1.2, 2.2, gaps, 2, false, tz)
	# Nam: thấp, không cây, để không che Kael
	_edge_row(parent, r, Vector3(x0 - 2.0, 0, z1 + 2.0), Vector3(x1 + 2.0, 0, z1 + 2.0), 3.6, 0.5, 0.8, gaps, 1, false, -99.0)


static func _edge_row(parent: Node3D, r: RandomNumberGenerator, a: Vector3, b: Vector3, depth: float, hmin: float, hmax: float, gaps: Array, tiers: int, horizontal: bool, max_tree_z: float = 99.0) -> void:
	var total: float = a.distance_to(b)
	var dir: Vector3 = (b - a).normalized()
	var t: float = 0.0
	while t < total:
		var seg: float = r.randf_range(3.2, 5.5)
		var c: Vector3 = a + dir * (t + seg * 0.5)
		var blocked: bool = false
		for gp in gaps:
			var g: Vector3 = gp
			if Vector2(c.x - g.x, c.z - g.z).length() < seg * 0.5 + 2.6:
				blocked = true
		if not blocked:
			var w: float = seg + 0.6 if horizontal else depth
			var d: float = depth if horizontal else seg + 0.6
			c += Vector3(0, 0, r.randf_range(-0.6, 0.6)) if horizontal else Vector3(r.randf_range(-0.5, 0.5), 0, 0)
			terrace(parent, c, w, d, r.randf_range(hmin, hmax), r.randi(), tiers if r.randf() < 0.7 else maxi(1, tiers - 1), true, true, max_tree_z)
		t += seg


## Hậu kỳ kiểu Octopath cho khu rừng: DoF mạnh hai đầu màn hình, bloom, bụi sáng, tông ấm.
static func set_post(dof: ShaderMaterial, on: bool, night: bool) -> void:
	if dof == null:
		return
	if on:
		dof.set_shader_parameter("dof_strength", 1.35)
		dof.set_shader_parameter("focus_band", 0.15)
		dof.set_shader_parameter("focus_y", 0.56)
		dof.set_shader_parameter("bloom_strength", 0.16 if night else 0.22)
		dof.set_shader_parameter("bloom_threshold", 0.80)
		dof.set_shader_parameter("vignette_strength", 0.36)
		dof.set_shader_parameter("warmth", -0.04 if night else 0.04)
		dof.set_shader_parameter("mote_intensity", 0.35 if night else 0.7)
		dof.set_shader_parameter("grade_tint", Vector3(0.92, 0.96, 1.08) if night else Vector3(1.02, 1.0, 0.92))
	else:
		dof.set_shader_parameter("dof_strength", 0.92)
		dof.set_shader_parameter("focus_band", 0.16)
		dof.set_shader_parameter("focus_y", 0.54)
		dof.set_shader_parameter("bloom_threshold", 0.84)
		dof.set_shader_parameter("vignette_strength", 0.28)


## Sương sáng & nắng ấm ban ngày kiểu ảnh mẫu (tia nắng chỉ hiện ban ngày).
static func set_atmosphere(env: Environment, sky_mat: ProceduralSkyMaterial, sun: DirectionalLight3D, zone: Node3D, night: bool) -> void:
	env.background_mode = Environment.BG_SKY
	env.fog_enabled = true
	if night:
		env.fog_light_color = Color(0.10, 0.12, 0.20)
		env.fog_density = 0.020
		sky_mat.sky_top_color = Color(0.02, 0.03, 0.08)
		sky_mat.sky_horizon_color = Color(0.08, 0.10, 0.18)
		env.ambient_light_color = Color(0.24, 0.27, 0.40)
		env.ambient_light_energy = 0.50
		sun.light_color = Color(0.58, 0.66, 0.98)
		sun.light_energy = 0.34
	else:
		env.fog_light_color = Color(0.56, 0.62, 0.60)
		env.fog_density = 0.009
		sky_mat.sky_top_color = Color(0.40, 0.50, 0.56)
		sky_mat.sky_horizon_color = Color(0.72, 0.74, 0.70)
		env.ambient_light_color = Color(0.38, 0.44, 0.40)
		env.ambient_light_energy = 0.40
		sun.light_color = Color(1.0, 0.90, 0.70)
		sun.light_energy = 1.0
	sun.rotation_degrees = Vector3(-48.0, -28.0, 0.0)
	for n in zone.get_tree().get_nodes_in_group("octo_day_fx"):
		if zone.is_ancestor_of(n):
			(n as Node3D).visible = not night
