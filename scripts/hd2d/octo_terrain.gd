extends RefCounted
## v1.01 — Thiên nhiên kiểu Octopath (HD-2D) theo ảnh mẫu của người dùng (assets/source/octo_ref/):
## bậc thềm đất phủ cỏ nhiều tầng, vách đất đá rêu phong, viền cỏ rủ xuống mép, rừng thông cao sẫm màu,
## lối sỏi xám, sương mù sáng phía xa, tia nắng xiên, bụi cỏ cao. Texture/sprite: tools/gen_octo_nature.py.

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const DIR := "res://assets/hd2d/octo/"

static var _cache: Dictionary = {}
## Dấu chân các khối bậc thềm theo từng node cha: [tâm, rx, rz, cao] — để dọn cây mọc xuyên khối
static var _foot: Dictionary = {}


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
	B.surface_detail(m, 0.16 if name == "grass_top" else 0.32)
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


## v1.02: bậc thềm mềm mại kiểu ảnh mẫu — viền cong lượn sóng, vách hơi phình, mép cỏ bo tròn
## phủ ra ngoài vách, cỏ rủ chạy theo đường cong. Pháp tuyến mượt nên khối trông tròn trịa, không vuông vức.
static func _lip_strip_mat() -> StandardMaterial3D:
	if _cache.has("lip_strip"):
		return _cache["lip_strip"]
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = _tex("grass_lip")
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	m.alpha_scissor_threshold = 0.5
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.roughness = 1.0
	_cache["lip_strip"] = m
	return m


## Vách khối mềm: không nhận bóng tự đổ (bóng răng cưa trên lưới thô trông như vạt đen), sáng tối theo pháp tuyến mượt.
static func _blob_wall_mat() -> StandardMaterial3D:
	if _cache.has("blob_wall"):
		return _cache["blob_wall"]
	# thớ đất/rễ dựng đứng như ảnh mẫu chân núi (tools/gen_octo_cliff.py)
	var m: StandardMaterial3D = tri_mat("cliff_roots", 2.6, Color(0.92, 0.9, 0.86)).duplicate()
	m.disable_receive_shadows = true
	_cache["blob_wall"] = m
	return m


## Cỏ chân vách: như cỏ mặt đất, không nhận bóng để khỏi thành vệt đen ở chân.
static func _foot_mat() -> StandardMaterial3D:
	if _cache.has("blob_foot"):
		return _cache["blob_foot"]
	var m: StandardMaterial3D = grass_mat().duplicate()
	m.disable_receive_shadows = true
	_cache["blob_foot"] = m
	return m


static func _fringe_mat() -> StandardMaterial3D:
	if _cache.has("fringe"):
		return _cache["fringe"]
	var m: StandardMaterial3D = _lip_strip_mat().duplicate()
	m.albedo_texture = _tex("grass_fringe")
	m.disable_receive_shadows = true
	_cache["fringe"] = m
	return m


## Đường viền kín của một bậc thềm: siêu-elip (góc bo tròn) + gợn sóng nhiều tần số.
static func _outline(rx: float, rz: float, seed_v: int, wobble: float) -> PackedVector2Array:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	var n: int = clampi(int((rx + rz) * 5.0), 22, 56)
	var ph: Array = [r.randf() * TAU, r.randf() * TAU, r.randf() * TAU, r.randf() * TAU]
	var expo: float = r.randf_range(2.4, 3.2)
	var pts: PackedVector2Array = PackedVector2Array()
	for i in range(n):
		var t: float = TAU * float(i) / float(n)
		var c: float = cos(t)
		var sn: float = sin(t)
		var ex: float = signf(c) * pow(absf(c), 2.0 / expo)
		var ez: float = signf(sn) * pow(absf(sn), 2.0 / expo)
		var k: float = 1.0 + wobble * (0.55 * sin(2.0 * t + ph[0]) + 0.35 * sin(3.0 * t + ph[1]) + 0.22 * sin(5.0 * t + ph[2]) + 0.12 * sin(9.0 * t + ph[3]))
		pts.append(Vector2(ex * rx * k, ez * rz * k))
	return pts


static func _ring(pts: PackedVector2Array, scale_v: float, y: float, jitter: Array, amp: float) -> PackedVector3Array:
	var out: PackedVector3Array = PackedVector3Array()
	for i in range(pts.size()):
		var p: Vector2 = pts[i] * (scale_v + amp * float(jitter[i]))
		out.append(Vector3(p.x, y, p.y))
	return out


static func _band(st: SurfaceTool, a: PackedVector3Array, b: PackedVector3Array) -> void:
	var n: int = a.size()
	for i in range(n):
		var j: int = (i + 1) % n
		st.add_vertex(a[i]); st.add_vertex(b[i]); st.add_vertex(b[j])
		st.add_vertex(a[i]); st.add_vertex(b[j]); st.add_vertex(a[j])


## Vách có pháp tuyến tự tính: hướng ra ngoài theo elip nhưng nghiêng về phía camera (+Z) và lên trên,
## nên mặt bên/khuất sáng không tối đen thành vệt, khối vẫn tròn trịa.
static func _wall_n(p: Vector3, rx: float, rz: float) -> Vector3:
	var n: Vector3 = Vector3(p.x / (rx * rx), 0.0, p.z / (rz * rz)).normalized()
	return (n * 0.62 + Vector3(0.0, 0.28, 0.5)).normalized()


static func _band_lit(st: SurfaceTool, a: PackedVector3Array, b: PackedVector3Array, rx: float, rz: float) -> void:
	var n: int = a.size()
	for i in range(n):
		var j: int = (i + 1) % n
		for v in [a[i], b[j], b[i], a[i], a[j], b[j]]:  # mặt trước quay ra ngoài (trước đây bị ngược: chỉ thấy vách trong phía sau)
			st.set_normal(_wall_n(v, rx, rz))
			st.add_vertex(v)


## Dải hai mặt (mỗi mặt một tam giác riêng, cùng pháp tuyến hướng lên) — sáng như nhau từ mọi phía.
static func _band2(st: SurfaceTool, a: PackedVector3Array, b: PackedVector3Array) -> void:
	_band(st, a, b)
	_band(st, b, a)


## Một khối bậc thềm mềm: trả về MeshInstance3D của vách (để gắn va chạm).
static func blob(parent: Node3D, center: Vector3, rx: float, rz: float, h: float, seed_v: int, wobble: float = 0.07, trimesh: bool = true) -> MeshInstance3D:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v * 7 + 3
	var pts: PackedVector2Array = _outline(rx, rz, seed_v, wobble)
	var fk: int = parent.get_instance_id()
	if not _foot.has(fk):
		_foot[fk] = []
	_foot[fk].append([center, rx, rz, h])
	var n: int = pts.size()
	var jit: Array = []
	for i in range(n):
		jit.append(r.randf_range(-1.0, 1.0))
	# làm mượt nhiễu theo vòng: vách gồ ghề mềm, không có nếp gấp/khía dọc giữa hai đỉnh kề nhau
	for _pass in range(3):
		var sm: Array = []
		for i in range(n):
			sm.append((float(jit[(i - 1 + n) % n]) + 2.0 * float(jit[i]) + float(jit[(i + 1) % n])) * 0.25)
		jit = sm
	# Vách: chân loe nhẹ, giữa phình, gần đỉnh thắt vào một chút dưới mép cỏ
	var rings: Array = []
	var levels: Array = [[0.0, 1.0, 0.03], [0.22, 1.02, 0.045], [0.45, 1.04, 0.05], [0.68, 1.0, 0.04], [0.86, 1.01, 0.03], [0.97, 0.975, 0.015]]
	# chân vách luôn cắm xuống tận mặt đất (y thế giới -0.5): khối tầng trên nhô ra ngoài tầng dưới không còn lơ lửng
	rings.append(_ring(pts, 1.0, -center.y - 0.5, jit, 0.03))
	for lv in levels:
		rings.append(_ring(pts, float(lv[1]), h * float(lv[0]), jit, float(lv[2])))
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(0)
	for k in range(rings.size() - 1):
		_band_lit(st, rings[k], rings[k + 1], rx, rz)
	var wall: MeshInstance3D = MeshInstance3D.new()
	wall.mesh = st.commit()
	wall.material_override = _blob_wall_mat()
	wall.position = center
	parent.add_child(wall)
	# Mép cỏ bo tròn phủ ra ngoài vách + mặt trên hơi vồng
	var g: SurfaceTool = SurfaceTool.new()
	g.begin(Mesh.PRIMITIVE_TRIANGLES)
	g.set_normal(Vector3.UP)  # cả mép bo lẫn mặt dưới mép đều sáng xanh như mặt cỏ, không thành vệt tối
	var r_under: PackedVector3Array = _ring(pts, 0.985, h - 0.16, jit, 0.01)
	var r_out: PackedVector3Array = _ring(pts, 1.035, h - 0.05, jit, 0.012)
	var r_rim: PackedVector3Array = _ring(pts, 1.02, h + 0.03, jit, 0.01)
	var r_in: PackedVector3Array = _ring(pts, 0.93, h + 0.08, jit, 0.0)
	var r_mid: PackedVector3Array = _ring(pts, 0.55, h + 0.12, jit, 0.0)
	_band2(g, rings.back(), r_under)
	_band2(g, r_under, r_out)
	_band2(g, r_out, r_rim)
	_band2(g, r_in, r_rim)
	_band2(g, r_mid, r_in)
	var top_c: Vector3 = Vector3(0.0, h + 0.14, 0.0)
	for i in range(n):
		var j: int = (i + 1) % n
		g.add_vertex(top_c); g.add_vertex(r_mid[i]); g.add_vertex(r_mid[j])
		g.add_vertex(top_c); g.add_vertex(r_mid[j]); g.add_vertex(r_mid[i])
	var cap: MeshInstance3D = MeshInstance3D.new()
	cap.mesh = g.commit()
	cap.material_override = _foot_mat()
	cap.position = center
	parent.add_child(cap)
	# Cỏ rủ chạy theo đường cong (UV ngang theo chiều dài thực)
	var l: SurfaceTool = SurfaceTool.new()
	l.begin(Mesh.PRIMITIVE_TRIANGLES)
	l.set_normal(Vector3.UP)
	var top_r: PackedVector3Array = _ring(pts, 1.04, h - 0.03, jit, 0.012)
	var bot_r: PackedVector3Array = _ring(pts, 1.045, h - 0.42, jit, 0.012)
	var u: float = 0.0
	for i in range(n):
		var j: int = (i + 1) % n
		var seg: float = top_r[i].distance_to(top_r[j]) / 3.0
		var u2: float = u + seg
		l.set_uv(Vector2(u, 0.0)); l.add_vertex(top_r[i])
		l.set_uv(Vector2(u, 1.0)); l.add_vertex(bot_r[i])
		l.set_uv(Vector2(u2, 1.0)); l.add_vertex(bot_r[j])
		l.set_uv(Vector2(u, 0.0)); l.add_vertex(top_r[i])
		l.set_uv(Vector2(u2, 1.0)); l.add_vertex(bot_r[j])
		l.set_uv(Vector2(u2, 0.0)); l.add_vertex(top_r[j])
		u = u2
	var lip: MeshInstance3D = MeshInstance3D.new()
	lip.mesh = l.commit()
	lip.material_override = _lip_strip_mat()
	lip.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	lip.position = center
	parent.add_child(lip)
	# Dải cỏ mọc thẳng lên ôm chân vách (như ảnh mẫu chân núi): chân vách liền với mặt cỏ
	var fs: SurfaceTool = SurfaceTool.new()
	fs.begin(Mesh.PRIMITIVE_TRIANGLES)
	fs.set_normal(Vector3.UP)
	var f_bot: PackedVector3Array = _ring(pts, 1.012, -0.03, jit, 0.03)
	var f_top: PackedVector3Array = _ring(pts, 1.03, minf(0.5, h * 0.4), jit, 0.03)
	var fu: float = 0.0
	for i in range(n):
		var j: int = (i + 1) % n
		var fu2: float = fu + f_bot[i].distance_to(f_bot[j]) / 2.6
		# thứ tự đỉnh để mặt trước quay ra ngoài (mặt sau bị lật pháp tuyến sẽ tối đen)
		fs.set_uv(Vector2(fu, 1.0)); fs.add_vertex(f_bot[i])
		fs.set_uv(Vector2(fu2, 0.0)); fs.add_vertex(f_top[j])
		fs.set_uv(Vector2(fu, 0.0)); fs.add_vertex(f_top[i])
		fs.set_uv(Vector2(fu, 1.0)); fs.add_vertex(f_bot[i])
		fs.set_uv(Vector2(fu2, 1.0)); fs.add_vertex(f_bot[j])
		fs.set_uv(Vector2(fu2, 0.0)); fs.add_vertex(f_top[j])
		fu = fu2
	var fringe: MeshInstance3D = MeshInstance3D.new()
	fringe.mesh = fs.commit()
	fringe.material_override = _fringe_mat()
	fringe.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fringe.position = center
	parent.add_child(fringe)
	if trimesh:
		wall.create_trimesh_collision()
		cap.create_trimesh_collision()
	# v1.04e (người dùng: "cả đất cũng mờ đi khi chắn người chơi"): peacehaven _update_terrain_occlusion
	# làm mờ cả khối (vách, mặt cỏ, mép cỏ rủ, cỏ chân vách) khi nó che tầm nhìn từ camera tới Kael.
	wall.add_to_group("occluder_terrain")
	wall.set_meta("occ_parts", [wall, cap, lip, fringe])
	wall.set_meta("occ_shape", Vector3(rx * 1.04, h + 0.14, rz * 1.04))
	return wall


## Khúc gỗ đổ chi tiết (tools/gen_octo_log.py): thân hơi cong và gồ ghề dọc trục X, vỏ có rãnh + rêu,
## hai đầu là mặt cắt vân vòng tuổi, thêm cành gãy cụt. Gốc toạ độ ở tâm khúc gỗ.
static func fallen_log(parent: Node3D, pos: Vector3, length: float, radius: float, seed_v: int) -> Node3D:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	var root: Node3D = Node3D.new()
	root.position = pos
	parent.add_child(root)
	var bark: StandardMaterial3D = StandardMaterial3D.new()
	bark.albedo_texture = _tex("log_bark")
	bark.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	bark.texture_repeat = true
	bark.roughness = 1.0
	var endm: StandardMaterial3D = StandardMaterial3D.new()
	endm.albedo_texture = _tex("log_end")
	endm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	endm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	endm.cull_mode = BaseMaterial3D.CULL_DISABLED
	var seg_a: int = 16
	var seg_l: int = 14
	var bumps: Array = []
	for i in range(seg_l + 1):
		bumps.append(r.randf_range(-0.04, 0.04))
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(0)
	var rings: Array = []
	for i in range(seg_l + 1):
		var t: float = float(i) / float(seg_l)
		var x: float = (t - 0.5) * length
		var rad: float = radius * (1.06 - 0.12 * t) * (1.0 + float(bumps[i]))
		var bend: float = sin(t * PI) * 0.08
		var ring: Array = []
		for k in range(seg_a + 1):
			var a: float = TAU * float(k) / float(seg_a)
			ring.append([Vector3(x, cos(a) * rad + bend, sin(a) * rad), Vector2(t * length / 3.2, float(k) / float(seg_a) + 0.25)])
		rings.append(ring)
	for i in range(seg_l):
		for k in range(seg_a):
			var q: Array = [rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]]
			for idx in [0, 2, 1, 0, 3, 2]:
				st.set_uv(q[idx][1])
				st.add_vertex(q[idx][0])
	st.generate_normals()
	var body: MeshInstance3D = MeshInstance3D.new()
	body.mesh = st.commit()
	body.material_override = bark
	root.add_child(body)
	# hai mặt cắt
	for e in [0, seg_l]:
		var ce: SurfaceTool = SurfaceTool.new()
		ce.begin(Mesh.PRIMITIVE_TRIANGLES)
		ce.set_normal(Vector3(-1.0 if e == 0 else 1.0, 0.0, 0.0))
		var ring2: Array = rings[e]
		var cpos: Vector3 = Vector3(ring2[0][0].x, sin(float(e) / float(seg_l) * PI) * 0.08, 0.0)
		for k in range(seg_a):
			var p0: Vector3 = ring2[k][0]
			var p1: Vector3 = ring2[k + 1][0]
			var rr: float = cpos.distance_to(p0)
			for pv in [cpos, p0, p1]:
				var d: Vector3 = pv - cpos
				ce.set_uv(Vector2(0.5 + d.z / (rr * 2.04), 0.5 - d.y / (rr * 2.04)))
				ce.add_vertex(pv)
		var cap: MeshInstance3D = MeshInstance3D.new()
		cap.mesh = ce.commit()
		cap.material_override = endm
		root.add_child(cap)
	# cành gãy cụt
	for b in range(2):
		var stub: MeshInstance3D = MeshInstance3D.new()
		var cm: CylinderMesh = CylinderMesh.new()
		cm.top_radius = radius * 0.16
		cm.bottom_radius = radius * 0.3
		cm.height = radius * 1.4
		cm.radial_segments = 7
		stub.mesh = cm
		stub.material_override = bark
		var bx: float = r.randf_range(-0.35, 0.3) * length
		stub.position = Vector3(bx, radius * 0.9, r.randf_range(-0.2, 0.2) * radius)
		stub.rotation = Vector3(r.randf_range(-0.6, 0.6), 0.0, r.randf_range(-0.8, 0.8))
		root.add_child(stub)
	return root


## Miệng hang hình vòm: tấm tối có đỉnh bo tròn, quay về phía camera (trục +Z).
static func arch(parent: Node3D, base: Vector3, w: float, h: float, col: Color) -> MeshInstance3D:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_normal(Vector3(0, 0, 1))
	var hw: float = w * 0.5
	var sh: float = h - hw * 0.9
	var outline: PackedVector3Array = PackedVector3Array()
	outline.append(Vector3(-hw * 1.04, 0.0, 0.0))
	for i in range(17):
		var t: float = PI - PI * float(i) / 16.0
		var wob: float = 1.0 + 0.04 * sin(float(i) * 2.3)
		outline.append(Vector3(cos(t) * hw * wob, sh + sin(t) * hw * 0.9 * wob, 0.0))
	outline.append(Vector3(hw * 1.04, 0.0, 0.0))
	var c: Vector3 = Vector3(0.0, sh * 0.6, 0.0)
	for i in range(outline.size()):
		var j: int = (i + 1) % outline.size()
		st.add_vertex(c); st.add_vertex(outline[j]); st.add_vertex(outline[i])
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = col
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = m
	mi.position = base
	parent.add_child(mi)
	return mi


## Khối có mặt trên phẳng cho lối chơi (gờ đá hái hoa...): hình mềm nhưng va chạm là hộp chính xác.
static func block(parent: Node3D, center: Vector3, w: float, d: float, h: float, collide: bool = true) -> void:
	blob(parent, center, w * 0.5, d * 0.5, h - 0.1, int(absf(center.x * 13.0 + center.z * 7.0)) + 5, 0.04, false)
	if collide:
		B.add_box(parent, Vector3(center.x, center.y + h * 0.5 - 0.04, center.z), Vector3(w, h - 0.08, d), side_mat(), true, false).visible = false


## Bậc thềm hữu cơ: khối mềm chính + vài khối nhỏ chồng lấn cho viền lượn, có thể chồng thêm tầng trên.
static func terrace(parent: Node3D, center: Vector3, w: float, d: float, h: float, seed_v: int, tiers: int = 1, decorate: bool = true, collide: bool = true, max_tree_z: float = 99.0, occ_group: Array = []) -> void:
	var r: RandomNumberGenerator = RandomNumberGenerator.new()
	r.seed = seed_v
	var main_wall: MeshInstance3D = blob(parent, center, w * 0.5, d * 0.5, h, seed_v, 0.08, collide)
	# mọi khối của một bậc thềm (khối chính, khối chồng phía sau, tầng trên) mờ cùng nhau
	occ_group.append(main_wall)
	main_wall.set_meta("occ_group", occ_group)
	var nb: int = 1 + int(w * d / 30.0)
	for i in range(mini(nb, 3)):
		var off: Vector3 = Vector3(r.randf_range(-0.3, 0.3) * w, 0.0, r.randf_range(-0.32, -0.12) * d)  # chỉ chồng phía sau: mặt trước liền một khối, không lộ khe
		var bw: MeshInstance3D = blob(parent, center + off, w * r.randf_range(0.22, 0.32), d * r.randf_range(0.25, 0.4), h + r.randf_range(-0.25, 0.12), seed_v + 31 * (i + 1), 0.1, collide)
		occ_group.append(bw)
		bw.set_meta("occ_group", occ_group)
	if tiers > 1:
		var c2: Vector3 = center + Vector3(r.randf_range(-0.12, 0.12) * w, h, r.randf_range(-0.1, 0.0) * d)  # tầng trên nằm gọn trong tầng dưới
		terrace(parent, c2, w * r.randf_range(0.5, 0.62), d * r.randf_range(0.45, 0.58), h * r.randf_range(0.7, 1.0), seed_v + 17, tiers - 1, decorate, collide, max_tree_z, occ_group)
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
			var cl: Sprite3D = clump(parent, p2, r.randf_range(0.022, 0.03))
			if cl != null:
				# cỏ trên mặt thềm mờ cùng khối đất khi khối che Kael
				var lst: Array = main_wall.get_meta("occ_sprites", [])
				lst.append(cl)
				main_wall.set_meta("occ_sprites", lst)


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
	var m := ShaderMaterial.new()
	m.shader = preload("res://shaders/dawn_air.gdshader")
	m.set_shader_parameter("phase",pos.x*1.72+pos.z)
	m.set_shader_parameter("hue",Color(1,0.94,0.78,alpha))
	mi.set_meta("strength",alpha)
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = pos
	mi.rotation_degrees = Vector3(0.0, 0.0, -24.0)
	mi.add_to_group("octo_day_fx")
	parent.add_child(mi)
	return mi


static func valley_mist(parent: Node3D, pos: Vector3, width: float) -> void:
	var veil := sun_shaft(parent,pos,width,2.5,0.16)
	veil.rotation = Vector3.ZERO
	veil.set_meta("mist",true)
	(veil.material_override as ShaderMaterial).set_shader_parameter("mist",true)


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
				var giant: bool = sp.pixel_size > 0.08  # cổ thụ khổng lồ (Rừng Thiêng) giữ dáng to
				sp.texture = _tex("pine_2" if giant else "pine_%d" % r.randi_range(0, 3))
				sp.pixel_size = 0.036 if giant else r.randf_range(0.022, 0.03)
				sp.offset.y = float(sp.texture.get_height()) * 0.5 - 2.0
				n += 1
	return n


## Bỏ những cây đứng dưới đất mà gốc nằm trong (hoặc sát) một khối bậc thềm: thân sẽ mọc xuyên qua mặt cỏ.
## Cây trang trí đặt trên mặt khối (y cao hơn mặt đất) không bị đụng tới.
static func drop_buried_trees(zone: Node3D) -> int:
	# gom dấu chân mọi khối trong khu (khối có thể nằm trong node con), quy về toạ độ của khu
	var feet: Array = []
	for k in _foot.keys():
		var par: Object = instance_from_id(k)
		if par == null or not (par is Node3D):
			continue
		var pn: Node3D = par
		if pn != zone and not zone.is_ancestor_of(pn):
			continue
		var xf: Transform3D = _rel_xf(zone, pn)
		for f in _foot[k]:
			feet.append([xf * (f[0] as Vector3), f[1], f[2], f[3]])
	var n: int = 0
	for c in zone.find_children("*", "Sprite3D", true, false):
		var sp: Sprite3D = c
		if sp.texture == null:
			continue
		var path: String = sp.texture.resource_path
		if not (path.contains("pine_") or path.contains("tree_") or path.ends_with("bush.png") or path.ends_with("fern.png")):
			continue
		var pos: Vector3 = _rel_xf(zone, sp.get_parent() as Node3D) * sp.position
		for f in feet:
			var ctr: Vector3 = f[0]
			if pos.y > ctr.y + 0.3:
				continue
			# tán cây là tấm phẳng rộng: khối nào lấn vào bề ngang tán cũng cắt mất tán -> nới theo nửa bề rộng sprite
			var half_w: float = float(sp.texture.get_width()) * sp.pixel_size * 0.4
			var dx: float = (pos.x - ctr.x) / (float(f[1]) * 1.12 + 0.3 + half_w)
			var dz: float = (pos.z - ctr.z) / (float(f[2]) * 1.12 + 0.35)
			if dx * dx + dz * dz < 1.0:
				sp.queue_free()
				n += 1
				break
	return n


## Biến đổi từ toạ độ của node con sang toạ độ của khu (không cần node nằm trong cây cảnh).
static func _rel_xf(zone: Node3D, n: Node3D) -> Transform3D:
	var xf: Transform3D = Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != zone:
		if cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf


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
	# nền cỏ rộng dưới toàn bộ viền: chân bậc thềm ngoài mép nền khu vực không còn treo trên khoảng tối
	var under: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(rect.size.x + 40.0, rect.size.y + 40.0)
	under.mesh = pm
	under.material_override = _foot_mat()
	under.position = Vector3(rect.get_center().x, -0.04, rect.get_center().y)
	parent.add_child(under)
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
	sun.shadow_opacity = 1.0 if night else 0.55  # bóng ban ngày dịu như ảnh mẫu, không thành mảng đen dưới chân vách
	for n in zone.get_tree().get_nodes_in_group("octo_day_fx"):
		if zone.is_ancestor_of(n):
			(n as Node3D).visible = not night


## Gió: mọi sprite cây / cỏ / bụi trong khu được thay material bằng shader đung đưa (shaders/sway_sprite.gdshader).
# [nghiêng cả khóm (cỏ), độ lay tán theo điểm ảnh, UV.y nơi thân cây bắt đầu (đứng yên), gợn lá]
const SWAY_KEYS := {"dawn_cherry": [0.0, 1.2, 0.48, 0.5], "pine_": [0.0, 1.2, 0.88, 0.5], "tree_": [0.0, 1.85, 0.68, 0.5], "ancient_tree": [0.0, 1.5, 0.48, 0.5],
	"grass": [0.155, 0.0, 1.0, 0.0], "clump": [0.155, 0.0, 1.0, 0.0], "bush": [0.0, 0.8, 1.0, 0.4], "fern": [0.08, 0.0, 1.0, 0.0],
	"flower": [0.08, 0.0, 1.0, 0.0], "thorns": [0.05, 0.0, 1.0, 0.0], "reed": [0.10, 0.0, 1.0, 0.0], "shrub": [0.0, 0.8, 1.0, 0.4]}
static var _sway_cache: Dictionary = {}


static func add_sway(root: Node) -> int:
	var n: int = 0
	for c in root.get_children():
		n += add_sway(c)
		var sp: Sprite3D = c as Sprite3D
		if sp == null or sp.texture == null or not sp.shaded or sp.material_override != null:
			continue
		if sp.hframes > 1 or sp.vframes > 1 or sp.billboard != BaseMaterial3D.BILLBOARD_DISABLED:
			continue
		var path: String = sp.texture.resource_path.get_file()
		var cfg: Array = []
		for k in SWAY_KEYS.keys():
			if path.contains(k):
				cfg = SWAY_KEYS[k]
				break
		if cfg.is_empty():
			continue
		var key: String = sp.texture.resource_path
		if not _sway_cache.has(key):
			var m: ShaderMaterial = ShaderMaterial.new()
			m.shader = load("res://shaders/sway_sprite.gdshader")
			m.set_shader_parameter("tex", sp.texture)
			m.set_shader_parameter("sway", cfg[0])
			m.set_shader_parameter("leaf_px", cfg[1])
			m.set_shader_parameter("trunk_y", cfg[2])
			m.set_shader_parameter("ripple", cfg[3])
			m.set_shader_parameter("tex_size", Vector2(sp.texture.get_width(), sp.texture.get_height()))
			_sway_cache[key] = m
		sp.material_override = _sway_cache[key]
		n += 1
	return n
