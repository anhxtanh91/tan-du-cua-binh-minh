extends RefCounted
## v1.35 — Cao độ trong làng Peacehaven theo ảnh mẫu của người dùng (assets/source/octo_ref2/village_ref.png):
## cả làng nằm trên vài TẦNG ĐẤT RỘNG chạy liền nhiều nhà (không phải mỗi nhà một mẩu đất riêng).
## Vách đất rêu bao quanh từng tầng, mép cỏ bo tròn rủ xuống, bậc thang gỗ ở chỗ đường đi cắt qua mép tầng.
##
##   Tầng Bắc (cao 1.38):      quảng trường giếng, chợ Bramwell, nhà Rolf, nhà Hanna + vườn, nhà Maren + sân rào, đất phía sau tới hàng rào làng.
##   Tầng Bắc trên (cao 2.36): căn nhà phía Bắc, lùi vào trong tầng Bắc một bậc.
##   Sân Tây liền quảng trường (cao 1.38):  lò rèn, nhà Garan.
##   Nền nhà thờ (cao 2.96):   nhà thờ lùi vào trên nền cao hai cốt, sân trước rộng ở tầng Bắc (người dùng yêu cầu).
##   Mặt bằng thấp (0):       chân thang cổng Tây/Nam,
##                            cả dải nhà phía Nam (căn nhà phía Nam, nhà bà Elma, nhà Fenn — người dùng muốn hạ một cốt).
##
## Cách làm: làng vẫn dựng ở y = 0 (ch1_builders + các module nhiệm vụ), rồi build() nâng mọi nút con nằm trong
## một tầng lên đúng độ cao tầng đó (đường đất thì để nguyên, bị mặt tầng che). Nhân vật di chuyển được ghim
## theo ground_y() mỗi khung hình (peacehaven_3d), nên đường đi của NPC không cần ghi độ cao.

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const O := preload("res://scripts/hd2d/octo_terrain.gd")

## Các tầng: điểm điều khiển đường viền (khép kín, nối bằng Catmull-Rom), độ cao mặt tầng, độ cao chân vách.
const SHELVES := [
	{"name": "north", "h": 1.38, "base": 0.0, "pts": [
		Vector2(-22.8, -2.4), Vector2(-22.8, 2.6), Vector2(-22.55, 6.5),
		Vector2(-22.15, 10.6), Vector2(-21.2, 11.85), Vector2(-12, 11.9),
		Vector2(-4.4, 11.85), Vector2(-3.75, 10.8), Vector2(-3.55, 7.75), Vector2(-2.95, 7.05),
		Vector2(3.5, 7.0), Vector2(9, 6.75), Vector2(14, 7.1), Vector2(19, 7.0),
		Vector2(21.9,6.9), Vector2(22.6,5.8), Vector2(22.8,0), Vector2(23.3,-4.2),
		Vector2(24.2,-5),Vector2(29,-5),Vector2(33,-6.3),Vector2(36,-5),Vector2(39,-5),
		Vector2(45,-6),Vector2(46,-13),Vector2(44,-18),Vector2(38,-24),Vector2(29,-28),
		Vector2(23,-27),Vector2(21.8,-21),Vector2(20,-18),Vector2(18,-17.3), Vector2(14.4, -17.2), Vector2(10.2, -17.4), Vector2(7.4, -18.8), Vector2(6.6, -22.0), Vector2(0.0, -23.0),
		Vector2(-8.0, -22.0), Vector2(-13.0,-23.7), Vector2(-17.4,-23.2), Vector2(-19.7,-21.5), Vector2(-21.6,-16.5), Vector2(-22.4,-11.0),
		Vector2(-22.8, -8.0)]},
	{"name": "north_hi", "h": 2.36, "base": 1.38, "pts": [
		Vector2(-8.7, -14.6), Vector2(-7.9, -14.0), Vector2(0.0, -14.0), Vector2(8.2, -14.0), Vector2(9.0, -14.6),
		Vector2(8.4, -16.2), Vector2(6.8, -18.4), Vector2(5.9, -21.4), Vector2(0.0, -22.4), Vector2(-7.4, -21.4),
		Vector2(-8.7, -20.2)]},
	# nền nhà thờ: cao hơn sân trước một cốt (nhà thờ lùi vào, sân rộng phía trước)
	{"name": "church", "h": 2.96, "base": 1.38, "pts": [
		Vector2(-21.1,-5.0), Vector2(-20,-4.32), Vector2(-10,-4.32), Vector2(-9.1,-5.2),
		Vector2(-9.1,-16.0),Vector2(-9.55,-21.3),Vector2(-12.3,-22.6),Vector2(-16.8,-22.65),
		Vector2(-19.52,-21.0),Vector2(-20.7,-16),Vector2(-21.3,-10)]},
	{"name":"ridge", "h":2.32, "base":1.38, "pts":[
		Vector2(23,-17),Vector2(25,-15),Vector2(34,-15),Vector2(37,-16),Vector2(35.65,-21.3),
		Vector2(28,-24),Vector2(23.5,-24)]},
]

## Ít bậc thang thôi (người dùng: "đừng cho mỗi nhà 1 cái") — mỗi tầng một lối lên chung.
## Bậc thang khoét lõm vào vách tầng như ảnh mẫu (hai bên là vách đất, không hở):
## tầng, điểm trên mép tầng (x, z), hướng đi xuống (x, z), bề rộng.
const STAIRS := [
	["north", Vector2(15,-17.2), Vector2.UP, 2.7], # lối xuống nghĩa trang
	["north", Vector2(-14.6,11.9), Vector2.DOWN, 3.2],
	["north", Vector2(0.0, 7.0), Vector2.DOWN, 4.8],
	["north", Vector2(-22.8, 0.0), Vector2.LEFT, 3.3],
	["north", Vector2(20.2, 7.0), Vector2.DOWN, 3.4],
	["north", Vector2(26, -5), Vector2.DOWN, 2.8],
	["north", Vector2(37, -5), Vector2.DOWN, 2.3],
	["ridge", Vector2(31, -15), Vector2.DOWN, 2.4],
	["church", Vector2(-14.6, -4.32), Vector2(0.0, 1.0), 4.0],   # sân trước -> nền nhà thờ
	["north_hi", Vector2(4.6, -14.0), Vector2(0.0, 1.0), 1.95],  # tầng Bắc -> căn nhà phía Bắc
]

const RUN := 0.31        # chiều sâu mỗi bậc
const OVER := 0.12       # mặt cỏ chìa ra ngoài vách

static var _outlines: Array = []    # PackedVector2Array cho từng tầng (đã làm mượt + gợn nhẹ)
static var _stair_info: Array = []  # [top2, out2, width, base, hgt, L]


static func _closed_smooth(pts: Array, step_m: float) -> PackedVector2Array:
	var out: PackedVector2Array = PackedVector2Array()
	var n: int = pts.size()
	for i in range(n):
		var p0: Vector2 = pts[(i - 1 + n) % n]
		var p1: Vector2 = pts[i]
		var p2: Vector2 = pts[(i + 1) % n]
		var p3: Vector2 = pts[(i + 2) % n]
		var steps: int = maxi(1, int(p1.distance_to(p2) / step_m))
		for s in range(steps):
			var t: float = float(s) / float(steps)
			var t2: float = t * t
			var t3: float = t2 * t
			out.append(0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3))
	return out


static func _outward(poly: PackedVector2Array) -> PackedVector2Array:
	var n: int = poly.size()
	var area: float = 0.0
	for i in range(n):
		var a: Vector2 = poly[i]
		var b: Vector2 = poly[(i + 1) % n]
		area += a.x * b.y - b.x * a.y
	var sgn: float = 1.0 if area > 0.0 else -1.0
	var nrm: PackedVector2Array = PackedVector2Array()
	nrm.resize(n)
	for i in range(n):
		var d: Vector2 = (poly[(i + 1) % n] - poly[(i - 1 + n) % n]).normalized()
		# vòng ngược kim đồng hồ (diện tích > 0 trong hệ x-z): pháp tuyến ra ngoài là (d.y, -d.x)
		nrm[i] = Vector2(d.y, -d.x) * sgn
	return nrm


static func _ensure() -> void:
	if not _outlines.is_empty():
		return
	var si: int = 0
	for sh in SHELVES:
		var raw: PackedVector2Array = _closed_smooth(sh["pts"], 0.55)
		var nr: PackedVector2Array = _outward(raw)
		var acc: float = 0.0
		var outp: PackedVector2Array = PackedVector2Array()
		for i in range(raw.size()):
			if i > 0:
				acc += raw[i].distance_to(raw[i - 1])
			var ph: float = float(si) * 2.3
			var wob: float = 0.10 * sin(acc * 0.8 + ph) + 0.05 * sin(acc * 2.1 + ph * 1.7)
			outp.append(raw[i] + nr[i] * wob)
		_outlines.append(outp)
		si += 1
	for st in STAIRS:
		var sh: Dictionary = _shelf(str(st[0]))
		var shi: int = SHELVES.find(sh)
		var base: float = float(sh["base"])
		var hgt: float = float(sh["h"]) - base
		var n: int = maxi(3, int(ceil(hgt / 0.2)))
		var L: float = float(n - 1) * RUN
		# chỗ trục bậc cắt đường viền tầng (đường viền có gợn, không trùng điểm khai báo)
		var top: Vector2 = st[1]
		var od: Vector2 = st[2]
		var poly: PackedVector2Array = _outlines[shi]
		var best_d: float = 99.0
		for i in range(poly.size()):
			var hit: Variant = Geometry2D.segment_intersects_segment(top - od * 1.5, top + od * 1.5, poly[i], poly[(i + 1) % poly.size()])
			if hit != null and (hit as Vector2).distance_to(top) < best_d:
				best_d = (hit as Vector2).distance_to(top)
				top = hit
		# khoét một rãnh vào tầng: bậc thang nằm lọt trong rãnh, mép trên ở cuối rãnh
		var sd: Vector2 = Vector2(-od.y, od.x) * (float(st[3]) * 0.5 + 0.06)
		var inner: Vector2 = top - od * L
		var notch: PackedVector2Array = PackedVector2Array([inner + sd, inner - sd, top + od * 0.8 - sd, top + od * 0.8 + sd])
		var parts: Array = Geometry2D.clip_polygons(poly, notch)
		var best_a: float = -1.0
		for pp in parts:
			var pa: PackedVector2Array = pp
			var ar: float = absf(_area(pa))
			if ar > best_a:
				best_a = ar
				_outlines[shi] = pa
		_stair_info.append([inner, od, float(st[3]), base, hgt, L])


static func _area(poly: PackedVector2Array) -> float:
	var a: float = 0.0
	for i in range(poly.size()):
		var p: Vector2 = poly[i]
		var q: Vector2 = poly[(i + 1) % poly.size()]
		a += p.x * q.y - q.x * p.y
	return a * 0.5


static func _shelf(name: String) -> Dictionary:
	for sh in SHELVES:
		if str(sh["name"]) == name:
			return sh
	return {}


## Độ cao mặt đất trong làng tại (x, z). with_stairs: tính cả dốc bậc thang.
static func ground_y(x: float, z: float, with_stairs: bool = true) -> float:
	_ensure()
	var p: Vector2 = Vector2(x, z)
	var best: float = 0.0
	for i in range(SHELVES.size()):
		var hh: float = float(SHELVES[i]["h"])
		if hh > best and Geometry2D.is_point_in_polygon(p, _outlines[i]):
			best = hh
	if with_stairs:
		for si in _stair_info:
			var top: Vector2 = si[0]
			var out: Vector2 = si[1]
			var rel: Vector2 = p - top
			var along: float = rel.dot(out)
			var side: float = absf(rel.dot(Vector2(-out.y, out.x)))
			var L: float = float(si[5]) + 0.3
			if side < float(si[2]) * 0.5 + 0.05 and along > -0.05 and along < L:
				var y: float = float(si[3]) + float(si[4]) * (1.0 - clampf(along / L, 0.0, 1.0))
				best = maxf(best, y)
	return best


static func build(parent: Node3D) -> void:
	_ensure()
	# 1) Nâng mọi nút đã dựng nằm trong một tầng (nhà, rào, đèn, cây, đồ đạc, NPC...). Đường đất giữ nguyên.
	for c in parent.get_children():
		var n3: Node3D = c as Node3D
		if n3 == null or n3.has_meta("vroad"):
			continue
		if n3.has_meta("vlift_children"):
			# công trình lớn trải qua nhiều tầng (nhà thờ + sân): nâng từng phần theo chỗ nó đứng
			for cc in n3.get_children():
				var c3: Node3D = cc as Node3D
				if c3 != null:
					var gp: Vector3 = n3.position + c3.position
					c3.position.y += ground_y(gp.x, gp.z, false)
			continue
		var hgt: float = ground_y(n3.position.x, n3.position.z, false)
		if hgt > 0.0:
			n3.position.y += hgt
	# 2) Các tầng đất liền mạch
	for i in range(SHELVES.size()):
		_build_shelf(parent, i)
	# 3) Bậc thang gỗ
	for k in range(STAIRS.size()):
		var si: Array = _stair_info[k]
		var top: Vector2 = si[0]
		var out: Vector2 = si[1]
		stairs(parent, Vector3(top.x, float(si[4]), top.y), Vector3(out.x, 0.0, out.y), float(si[2]), float(si[4]), float(si[3]))


static func _near_stair(shelf_name: String, p: Vector2) -> bool:
	for k in range(STAIRS.size()):
		if str(STAIRS[k][0]) != shelf_name:
			continue
		var top: Vector2 = _stair_info[k][0]
		var out: Vector2 = STAIRS[k][2]
		var rel: Vector2 = p - top
		if absf(rel.dot(Vector2(-out.y, out.x))) < float(STAIRS[k][3]) * 0.5 + 0.15 and absf(rel.dot(out)) < 0.6:
			return true
	return false


static func _cap_mat() -> StandardMaterial3D:
	# cùng chất liệu rêu cỏ với nền làng để mặt tầng liền màu với mặt đất bên dưới
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/hd2d/ground_moss.png")
	m.albedo_color = Color(0.70, 0.80, 0.55)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.uv1_triplanar = true
	m.uv1_world_triplanar = true
	m.uv1_scale = Vector3(0.5, 0.5, 0.5)
	m.roughness = 0.96
	return m


static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, face: Vector3, nrm: Vector3) -> void:
	var order: Array = [a, b, c]
	if (b - a).cross(c - a).dot(face) > 0.0:
		order = [a, c, b]
	for v in order:
		st.set_normal(nrm)
		st.add_vertex(v)


static func _build_shelf(parent: Node3D, idx: int) -> void:
	var sh: Dictionary = SHELVES[idx]
	var name: String = str(sh["name"])
	var h: float = float(sh["h"])
	var base: float = float(sh["base"])
	var poly: PackedVector2Array = _outlines[idx]
	var nr: PackedVector2Array = _outward(poly)
	var n: int = poly.size()
	var root: Node3D = Node3D.new()
	root.name = "shelf_" + name
	parent.add_child(root)

	# --- mặt tầng: đa giác chìa ra ngoài vách một chút ---
	var capring: PackedVector2Array = PackedVector2Array()
	for i in range(n):
		capring.append(poly[i] + nr[i] * OVER)
	var tri_idx: PackedInt32Array = Geometry2D.triangulate_polygon(capring)
	var cap: SurfaceTool = SurfaceTool.new()
	cap.begin(Mesh.PRIMITIVE_TRIANGLES)
	var k: int = 0
	while k + 2 < tri_idx.size():
		var a: Vector2 = capring[tri_idx[k]]
		var b: Vector2 = capring[tri_idx[k + 1]]
		var c: Vector2 = capring[tri_idx[k + 2]]
		_tri(cap, Vector3(a.x, h, a.y), Vector3(b.x, h, b.y), Vector3(c.x, h, c.y), Vector3.UP, Vector3.UP)
		k += 3
	var cap_mi: MeshInstance3D = MeshInstance3D.new()
	cap_mi.name = "cap"
	cap_mi.mesh = cap.commit()
	cap_mi.material_override = _cap_mat()
	root.add_child(cap_mi)

	# --- mép bo tròn, vách đất rêu, mép cỏ rủ ---
	var rim: SurfaceTool = SurfaceTool.new()
	rim.begin(Mesh.PRIMITIVE_TRIANGLES)
	var walls: SurfaceTool = SurfaceTool.new()
	walls.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lips: SurfaceTool = SurfaceTool.new()
	lips.begin(Mesh.PRIMITIVE_TRIANGLES)
	var WB := preload("res://scripts/hd2d/woods_big.gd")
	var y_lo: float = base - 0.45
	var y_hi: float = h - 0.14
	var ym: float = (y_lo + y_hi) * 0.5
	var lip_len: float = minf(0.5, (h - base) * 0.45)
	var acc: float = 0.0
	for i in range(n):
		var j: int = (i + 1) % n
		var p0: Vector2 = poly[i]
		var p1: Vector2 = poly[j]
		var n0: Vector2 = nr[i]
		var n1: Vector2 = nr[j]
		var seg: float = p0.distance_to(p1)
		var u0: float = acc / 2.6
		var u1: float = (acc + seg) / 2.6
		acc += seg
		var outw: Vector3 = Vector3((n0.x + n1.x) * 0.5, 0.0, (n0.y + n1.y) * 0.5).normalized()
		# pháp tuyến vách hơi ngửa và chếch về phía camera (phía +z) để vách quay lưng không tối đen
		var wn: Vector3 = (outw * 0.62 + Vector3(0.0, 0.45, 0.0) + Vector3(0.0, 0.0, 0.35)).normalized()
		var bul: float = 0.10
		var wa0: Vector2 = p0
		var wa1: Vector2 = p1
		var wm0: Vector2 = p0 + n0 * bul
		var wm1: Vector2 = p1 + n1 * bul
		WB._quad(walls, Vector3(wa0.x, y_hi, wa0.y), Vector3(wa1.x, y_hi, wa1.y), Vector3(wm1.x, ym, wm1.y), Vector3(wm0.x, ym, wm0.y), outw, wn,
			Vector2(u0, 0.0), Vector2(u1, 0.0), Vector2(u1, 0.5), Vector2(u0, 0.5))
		WB._quad(walls, Vector3(wm0.x, ym, wm0.y), Vector3(wm1.x, ym, wm1.y), Vector3(wa1.x, y_lo, wa1.y), Vector3(wa0.x, y_lo, wa0.y), outw, wn,
			Vector2(u0, 0.5), Vector2(u1, 0.5), Vector2(u1, 1.0), Vector2(u0, 1.0))
		# mép bo: từ mép mặt cỏ cong xuống, phủ kín khe giữa mặt cỏ và vách
		var c0: Vector2 = p0 + n0 * OVER
		var c1: Vector2 = p1 + n1 * OVER
		var e0: Vector2 = p0 + n0 * (OVER + 0.07)
		var e1: Vector2 = p1 + n1 * (OVER + 0.07)
		var f0: Vector2 = p0 + n0 * (OVER + 0.03)
		var f1: Vector2 = p1 + n1 * (OVER + 0.03)
		var rn: Vector3 = (outw * 0.55 + Vector3(0.0, 0.8, 0.25)).normalized()
		WB._quad(rim, Vector3(e0.x, h - 0.09, e0.y), Vector3(e1.x, h - 0.09, e1.y), Vector3(c1.x, h, c1.y), Vector3(c0.x, h, c0.y), Vector3.UP, rn,
			Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
		WB._quad(rim, Vector3(f0.x, h - 0.22, f0.y), Vector3(f1.x, h - 0.22, f1.y), Vector3(e1.x, h - 0.09, e1.y), Vector3(e0.x, h - 0.09, e0.y), outw, (outw * 0.8 + Vector3(0.0, 0.4, 0.3)).normalized(),
			Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
		# mép cỏ rủ (chừa chỗ bậc thang)
		if not _near_stair(name, (p0 + p1) * 0.5):
			var l0: Vector2 = p0 + n0 * (OVER + 0.05)
			var l1: Vector2 = p1 + n1 * (OVER + 0.05)
			WB._quad(lips, Vector3(l0.x, h - 0.16, l0.y), Vector3(l1.x, h - 0.16, l1.y), Vector3(l1.x, h - 0.16 - lip_len, l1.y), Vector3(l0.x, h - 0.16 - lip_len, l0.y), outw, Vector3.UP,
				Vector2(u0 * 0.9, 0.0), Vector2(u1 * 0.9, 0.0), Vector2(u1 * 0.9, 1.0), Vector2(u0 * 0.9, 1.0))
	var rim_mi: MeshInstance3D = MeshInstance3D.new()
	rim_mi.name = "rim"
	rim_mi.mesh = rim.commit()
	rim_mi.material_override = _cap_mat()
	root.add_child(rim_mi)
	var wall_mi: MeshInstance3D = MeshInstance3D.new()
	wall_mi.name = "walls"
	wall_mi.mesh = walls.commit()
	wall_mi.material_override = O._blob_wall_mat()
	root.add_child(wall_mi)
	var lip_mi: MeshInstance3D = MeshInstance3D.new()
	lip_mi.name = "lips"
	lip_mi.mesh = lips.commit()
	lip_mi.material_override = O._lip_strip_mat()
	lip_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(lip_mi)

	# --- va chạm: mặt tầng + vách đứng theo đúng đường viền ---
	var faces: PackedVector3Array = PackedVector3Array()
	var tri2: PackedInt32Array = Geometry2D.triangulate_polygon(poly)
	k = 0
	while k + 2 < tri2.size():
		for q in range(3):
			var v: Vector2 = poly[tri2[k + q]]
			faces.append(Vector3(v.x, h, v.y))
		k += 3
	for i in range(n):
		var j: int = (i + 1) % n
		# chỗ bậc thang: bỏ vách va chạm để Kael bước thẳng từ dốc lên mặt tầng
		if _near_stair(name, (poly[i] + poly[j]) * 0.5):
			continue
		# v1.04j (người dùng: "đi trên chỗ cao không nhảy xuống chỗ thấp được"): vách va chạm dừng thấp hơn
		# mặt tầng 0.3 m, nên đứng trên tầng đi ra mép là rơi xuống; từ dưới vẫn không trèo lên được
		var a3: Vector3 = Vector3(poly[i].x, h - 0.3, poly[i].y)
		var b3: Vector3 = Vector3(poly[j].x, h - 0.3, poly[j].y)
		var c3: Vector3 = Vector3(poly[j].x, base - 0.6, poly[j].y)
		var d3: Vector3 = Vector3(poly[i].x, base - 0.6, poly[i].y)
		faces.append_array(PackedVector3Array([a3, b3, c3, a3, c3, d3]))
	var shape: ConcavePolygonShape3D = ConcavePolygonShape3D.new()
	shape.backface_collision = true
	shape.set_faces(faces)
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "shelf_col"
	var cs: CollisionShape3D = CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	root.add_child(body)

	# --- cỏ bụi dọc chân vách phía trước cho mềm mép ---
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 9100 + idx * 31
	var i2: int = 0
	while i2 < n:
		var p: Vector2 = poly[i2]
		var nv: Vector2 = nr[i2]
		if nv.y > 0.3 and not _near_stair(name, p) and _clear_of_stairs(p + nv * 0.35):
			var g: Sprite3D = O.clump(root, Vector3(p.x + nv.x * 0.32, base, p.y + nv.y * 0.32), 0.018)
			g.name = "foot_grass"
		i2 += rng.randi_range(3, 6)


static func _clear_of_stairs(p: Vector2) -> bool:
	for si in _stair_info:
		var top: Vector2 = si[0]
		var out: Vector2 = si[1]
		var rel: Vector2 = p - top
		var along: float = rel.dot(out)
		if absf(rel.dot(Vector2(-out.y, out.x))) < float(si[2]) * 0.5 + 0.4 and along > -0.5 and along < float(si[5]) + 0.6:
			return false
	return true


# UV dọc tấm ván chạy theo trục ngang của bậc. Gộp toàn bộ chi tiết vào một lưới.
static func _piece(st: SurfaceTool, center: Vector3, size: Vector3, color: Color, phase: float) -> void:
	var box := BoxMesh.new()
	box.size = size
	var data := box.get_mesh_arrays()
	var vertices: PackedVector3Array = data[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = data[Mesh.ARRAY_NORMAL]
	for i in data[Mesh.ARRAY_INDEX]:
		var p := vertices[i]
		var normal := normals[i]
		var u := p.z / size.z if absf(normal.y)>0.5 else p.y / size.y
		var v := p.z if absf(normal.x)>0.5 else p.x
		st.set_uv(Vector2(0.5 + u * 0.86, v / 2.7 + phase))
		st.set_normal(normal)
		st.set_color(color)
		st.add_vertex(center+p)


static func _stair_finish(root: Node3D, width: float, height: float, n: int, run: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var stone := SurfaceTool.new()
	stone.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rise := height/n
	var depth := run/n
	var rng := RandomNumberGenerator.new()
	rng.seed = roundi(1000.0*width)
	for k in range(n):
		var y := height-rise*k
		var front := depth*(k+0.5)
		var back := -0.32 if k==0 else front-depth
		var mid := (front+back)*0.5
		var tone := rng.randf_range(0.88,1.0)
		var phase := rng.randf()
		# Cổ bậc sẫm, tấm mặt nhô ra và gờ gỗ mòn bắt sáng.
		_piece(st,Vector3(0,(y-0.08)*0.5,mid),Vector3(width+0.04,y+0.01,front-back),Color("523e32"),phase)
		_piece(st,Vector3(0,y-0.025,mid+0.013),Vector3(width,0.074,front-back+0.026),Color("a77d56")*Color(tone,tone,tone),phase)
		_piece(st,Vector3(0,y-0.008,front+0.032),Vector3(width,0.036,0.026),Color("d7ac77"),phase)
		for side in [-1.0,1.0]:
			var x: float = side*(width*0.5-0.07)
			_piece(stone,Vector3(x,(y-0.025)*0.5,mid),Vector3(0.22,y+0.095,front-back),Color("889354")*Color(tone,tone,tone),phase)
			# Rêu lấn nhẹ lên đầu ván, không che phần giữa lối đi.
			for j in range(3):
				var reach := rng.randf_range(0.05,0.17)
				var moss_y := rng.randf_range(0.025,0.065)
				_piece(stone, Vector3(x-side*reach*0.5,y+0.028,back+(j+0.5)*(front-back)/3),Vector3(reach+0.14,moss_y,(front-back)*0.34),Color("b4bf6d"),phase)
			_piece(st,Vector3(side*(width*0.5-0.28),y+0.016,front-0.075),Vector3(0.058,0.02,0.058),Color("403e38"),phase)
		if width>3.0:
			var joint := width*(0.105 if k%2==0 else -0.13)
			_piece(st,Vector3(joint,y+0.013,mid),Vector3(0.022,0.005,front-back),Color("533623"),phase)
	var mesh := ArrayMesh.new()
	var oak := StandardMaterial3D.new()
	oak.albedo_texture = preload("res://assets/hd2d/bridge/plank_1.png")
	oak.vertex_color_use_as_albedo = true
	oak.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	oak.roughness = 0.93
	st.set_material(oak)
	st.commit(mesh)
	var rock := StandardMaterial3D.new()
	rock.albedo_texture = preload("res://assets/hd2d/ground_moss.png")
	rock.vertex_color_use_as_albedo = true
	rock.uv1_triplanar = true
	rock.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	rock.roughness = 1.0
	stone.set_material(rock)
	stone.commit(mesh)
	var detail := MeshInstance3D.new()
	detail.mesh = mesh
	root.add_child(detail)


## Bậc thang gỗ từ mép tầng (top: điểm giữa mép trên, y bỏ qua) đi xuống theo hướng `out`, từ base lên base+hgt.
## Mỗi bậc là một khối gỗ đặc, hai bên có thanh gỗ dầm; va chạm là một dốc ẩn để Kael đi lên xuống êm.
static func stairs(parent: Node3D, top: Vector3, out: Vector3, width: float, hgt: float, base: float = 0.0) -> void:
	var root: Node3D = Node3D.new()
	root.name = "stairs"
	root.position = Vector3(top.x, base, top.z)
	root.rotation.y = atan2(out.x, out.z)   # trục z cục bộ = hướng xuống bậc
	parent.add_child(root)
	var n: int = maxi(3, int(ceil(hgt / 0.2)))
	var bark := StandardMaterial3D.new()
	var L: float = float(n - 1) * RUN
	# dốc va chạm ẩn: mặt dốc chạm đúng cao độ mặt tầng ở mép (z = 0), thêm một chiếu nghỉ phẳng chui vào trong tầng
	var run_len: float = L + 0.3
	_stair_finish(root,width,hgt,n,run_len)
	var th: float = atan2(hgt, run_len)
	var slope_len: float = sqrt(run_len * run_len + hgt * hgt)
	var ramp: MeshInstance3D = B.add_box(root, Vector3(0.0, hgt * 0.5 - 0.1 / cos(th) + 0.01, run_len * 0.5), Vector3(width, 0.2, slope_len), bark, true, false)
	ramp.rotation.x = th
	ramp.visible = false
	var land: MeshInstance3D = B.add_box(root, Vector3(0.0, hgt - 0.09, -0.3), Vector3(width, 0.2, 0.6), bark, true, false)
	land.visible = false
