extends RefCounted
## v1.03 — Rừng Dawnlight mở rộng (người dùng: "map không chỉ là mảnh đất trống... có đường đi chỗ rẽ trái chỗ rẽ phải,
## phong cảnh đẹp, khe suối nước chảy dưới cầu gỗ, thung lũng núi non").
##
## Bản đồ ~114 x 72 m (cũ 26 x 21 m):
##  - Đường mòn sỏi uốn lượn từ cổng làng (Đông) vào khoảng rừng trung tâm, rẽ nhánh tới:
##    xe hàng lật (Đông Bắc), thung lũng lên Vách Đá (Bắc), Rừng Thiêng (Tây), giếng cổ (Nam), hang sói (Tây Nam).
##  - Suối đổ xuống từ thác trên dãy núi phía Bắc, uốn qua rừng rồi chảy ra mép Tây; 3 cầu gỗ ở chỗ đường mòn vượt suối.
##  - Đồi cỏ nhiều tầng giữa các nhánh đường, dãy núi cao phía Bắc, rừng thông dày, đá ven suối, bụi cỏ hoa dại.
## Mặt đất là lưới cao độ (lòng suối lõm xuống), mọi thứ khác đứng ở y = 0.

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const O := preload("res://scripts/hd2d/octo_terrain.gd")

const RECT := Rect2(-57.0, -36.0, 114.0, 72.0)

# Điểm neo dùng chung cho các script nhiệm vụ (toạ độ cục bộ trong khu "woods")
const ANCHORS := {
	"bee_oak": Vector3(-34,0,-9),
	"village_exit": Vector3(55.6, 0.0, 4.0), "village_spawn": Vector3(55.6, 0.05, 4.0),
	"wagon_exit": Vector3(41.0, 0.0, -34.4), "wagon_spawn": Vector3(41.0, 0.05, -34.4),
	"cliff_exit": Vector3(-9.0, 0.0, -34.4), "cliff_spawn": Vector3(-9.0, 0.05, -34.4),
	"grove_exit": Vector3(-55.6, 0.0, -8.0), "grove_spawn": Vector3(-55.6, 0.05, -8.0),
	"well_exit": Vector3(-3.0, 0.0, 34.4), "well_spawn": Vector3(-3.0, 0.05, 34.4),
	"den_exit": Vector3(-20.0, 0.0, 34.4), "den_spawn": Vector3(-20.0, 0.05, 34.4),
	"hub": Vector3(-9.0, 0.0, 2.0),
	"relic": Vector3(-13.6, 0.0, -2.6), "ruin": Vector3(-14.4, 0.0, -6.0),
	"deer": Vector3(24.0, 0.0, -5.6),
	"herb": Vector3(-19.0, 0.0, 6.0),
	"chest": Vector3(-30.0, 0.0, -10.6),
}

# Thrall (Quỷ Tro) đứng dọc đường mòn
const THRALL_POINTS: Array[Vector3] = [Vector3(30.0, 0.0, 1.0), Vector3(-2.0, 0.0, 4.6), Vector3(-24.0, 0.0, -2.4),
	Vector3(37.0, 0.0, -20.0), Vector3(-6.0, 0.0, 12.0)]

const PATHS := {
	"main": [Vector2(58.0, 4.0), Vector2(51,4), Vector2(46,6.3), Vector2(41,4.8), Vector2(38,0.4), Vector2(32.0, -2.0), Vector2(24.0, -1.2),
		Vector2(16.0, 1.2), Vector2(10.0, 2.6), Vector2(3.0, 4.2), Vector2(-4.0, 3.2), Vector2(-9.0, 2.0)],
	"wagon": [Vector2(32.0, -2.0), Vector2(31,-7), Vector2(34,-11), Vector2(39,-14), Vector2(38,-19), Vector2(36,-23), Vector2(40,-28), Vector2(41.0, -35.4)],
	"cliff": [Vector2(-9.0, 2.0), Vector2(-11.0, -7.0), Vector2(-6.0, -15.0), Vector2(-8.0, -24.0), Vector2(-9.0, -35.4)],
	"grove": [Vector2(-9.0, 2.0), Vector2(-18.0, 0.0), Vector2(-27.0, -5.0), Vector2(-33,-4), Vector2(-38,-1), Vector2(-43,-3), Vector2(-47,-8), Vector2(-51,-9), Vector2(-59.0, -8.0)],
	"south": [Vector2(-9.0, 2.0), Vector2(-6.8, 7.0), Vector2(-3.0, 12.0), Vector2(-3.0, 16.0), Vector2(-3.0, 22.0), Vector2(-3.0, 26.0), Vector2(-3.0, 38.0)],
	# v1.04e (người dùng: "2 cầu gần nhau quá"): đường hang sói rẽ ra từ đường Nam SAU cầu, dùng chung một cây cầu
	"den": [Vector2(-3.0, 25.0), Vector2(-7.5, 27.5), Vector2(-17.5, 30.0), Vector2(-20.0, 34.0), Vector2(-20.0, 38.0)],
}
const PATH_W := {"main": 2.8, "wagon": 2.2, "cliff": 2.2, "grove": 2.3, "south": 2.2, "den": 2.0}

const STREAM: Array[Vector2] = [Vector2(15.0, -50.0), Vector2(15.0, -44.0), Vector2(15.0, -36.0),
	# uốn lượn nhiều khúc (người dùng: "suối cho uốn lượn")
	Vector2(18.5, -30.0), Vector2(13.0, -24.0), Vector2(9.0, -19.0), Vector2(13.5, -13.0), Vector2(12.0, -7.0),
	Vector2(7.5, -3.5), Vector2(9.5, 3.0), Vector2(6.5, 8.0), Vector2(7.5, 12.0), Vector2(1.0, 17.5), Vector2(-8.0, 21.0),
	Vector2(-18.0, 21.0), Vector2(-24.0, 22.5), Vector2(-32.0, 21.0), Vector2(-40.0, 23.0), Vector2(-48.0, 24.0),
	Vector2(-57.0, 31.0), Vector2(-66.0, 32.0)]

# Khe suối (v1.03b, theo 5 ảnh mẫu Octopath của người dùng): nước nằm sâu dưới hai vách đất nhiều tầng.
# Mỗi tầng: [bán kính vách tính từ tim suối, cao độ mặt tầng]. Vách cuối cùng lên tới mặt đất y = 0.
const WATER_Y := -3.1
const RAVINE_TIERS := [[2.7, -2.05], [3.6, -1.02], [4.45, 0.0]]
const RAVINE_R := 5.05   # trong bán kính này là khe: không đi được, không đặt cây cỏ

# Đồi cỏ nhiều tầng giữa các nhánh đường: [tâm x, tâm z, rộng, sâu, cao, số tầng]
const HILLS := [
	# Stepped shoulders in the unused pockets between the paths.
	[50,-26,8,6,1.4,1], [47,-6,7,5,0.92,1], [28,-22,6,5,1.05,1],
	[-20,-29,10,6,1.75,1], [-31,-22,7,6,1.1,1], [-48,-16,7,5,1.2,1],
	[-51,4,6,5,1.2,1], [34,21,8,6,1.0,1], [46,28,8,5,0.82,1],
	[47.0, -15.0, 9.0, 8.0, 2.2, 2], [22.0, -15.0, 9.0, 8.0, 1.8, 2], [24.0, 12.0, 9.0, 6.0, 1.4, 1],
	[42.0, 14.0, 10.0, 7.0, 1.6, 2], [-22.0, -17.0, 9.0, 8.0, 2.0, 2], [-38.0, -20.0, 11.0, 9.0, 2.4, 2],
	[-40.0, 12.0, 10.0, 8.0, 1.6, 2], [0.0, -27.0, 8.0, 7.0, 2.6, 2], [28.0, -29.0, 10.0, 6.0, 2.0, 2],
	[-26.0, 7.0, 6.0, 4.6, 1.2, 1], [52.0, 22.0, 7.0, 6.0, 1.0, 1], [16.0, 24.0, 8.0, 5.0, 0.9, 1],
	[-48.0, -24.0, 8.0, 7.0, 2.4, 2],
]


# ------------------------------------------------------------------------------ hình học
static func smooth(pts: Array, step_m: float = 1.0) -> PackedVector2Array:
	## Catmull-Rom qua các điểm điều khiển, lấy mẫu mỗi ~step_m mét.
	var out: PackedVector2Array = PackedVector2Array()
	var n: int = pts.size()
	for i in range(n - 1):
		var p0: Vector2 = pts[maxi(i - 1, 0)]
		var p1: Vector2 = pts[i]
		var p2: Vector2 = pts[i + 1]
		var p3: Vector2 = pts[mini(i + 2, n - 1)]
		var steps: int = maxi(2, int(p1.distance_to(p2) / step_m))
		for s in range(steps):
			var t: float = float(s) / float(steps)
			var t2: float = t * t
			var t3: float = t2 * t
			out.append(0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3))
	out.append(pts[n - 1])
	return out


static func dist_to_line(p: Vector2, line: PackedVector2Array) -> float:
	var best: float = 1e9
	for i in range(line.size() - 1):
		var a: Vector2 = line[i]
		var b: Vector2 = line[i + 1]
		var ab: Vector2 = b - a
		var t: float = clampf((p - a).dot(ab) / maxf(ab.length_squared(), 1e-6), 0.0, 1.0)
		best = minf(best, p.distance_to(a + ab * t))
	return best


static func _seg_cross(a: Vector2, b: Vector2, c: Vector2, d: Vector2) -> Variant:
	var r: Vector2 = b - a
	var s: Vector2 = d - c
	var den: float = r.cross(s)
	if absf(den) < 1e-6:
		return null
	var t: float = (c - a).cross(s) / den
	var u: float = (c - a).cross(r) / den
	if t >= 0.0 and t <= 1.0 and u >= 0.0 and u <= 1.0:
		return a + r * t
	return null


## Ruy-băng phẳng theo đường cong (mặt đường, mặt nước). UV.x ngang 0..1, UV.y = mét dọc đường.
static func ribbon(line: PackedVector2Array, width: float, y: float, mat: Material) -> MeshInstance3D:
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var acc: float = 0.0
	var prev_l: Vector3
	var prev_r: Vector3
	var prev_v: float = 0.0
	for i in range(line.size()):
		var a: Vector2 = line[maxi(i - 1, 0)]
		var b: Vector2 = line[mini(i + 1, line.size() - 1)]
		var dir: Vector2 = (b - a).normalized()
		var nrm: Vector2 = Vector2(-dir.y, dir.x) * width * 0.5
		var p: Vector2 = line[i]
		if i > 0:
			acc += p.distance_to(line[i - 1])
		var l: Vector3 = Vector3(p.x + nrm.x, y, p.y + nrm.y)
		var r: Vector3 = Vector3(p.x - nrm.x, y, p.y - nrm.y)
		if i > 0:
			for v in [[prev_l, 0.0, prev_v], [prev_r, 1.0, prev_v], [r, 1.0, acc], [prev_l, 0.0, prev_v], [r, 1.0, acc], [l, 0.0, acc]]:
				st.set_normal(Vector3.UP)
				st.set_uv(Vector2(v[1], v[2]))
				st.add_vertex(v[0])
		prev_l = l
		prev_r = r
		prev_v = acc
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi


# ------------------------------------------------------------------------------ dựng khu
static func build(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"herbs": [], "relic_node": null, "anchors": ANCHORS, "rect": RECT, "bridges": []}
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 2031

	var lines: Dictionary = {}
	for k in PATHS.keys():
		lines[k] = smooth(PATHS[k], 0.55)
	var stream: PackedVector2Array = smooth(STREAM, 0.8)

	_build_ground(parent, stream)
	_build_ravine(parent, stream)

	# Đường mòn sỏi (mỗi nhánh cao hơn một chút để chỗ giao nhau không nhấp nháy)
	var bridges: Array = _find_bridges(lines, stream)
	var gravel: Texture2D = load("res://assets/hd2d/octo/gravel_path.png")
	var yi: int = 0
	for k in lines.keys():
		var sm: ShaderMaterial = ShaderMaterial.new()
		sm.shader = load("res://shaders/trail_path.gdshader")
		sm.set_shader_parameter("road_tex", gravel)
		sm.set_shader_parameter("road_w", float(PATH_W[k]))
		sm.set_shader_parameter("tint", Color(0.80, 0.84, 0.88))   # sỏi xám lạnh như ảnh mẫu
		# bỏ đoạn đường nằm trên lòng suối (mặt cầu thay chỗ)
		for piece0 in _split_at_ravine(lines[k], stream):
			var piece: PackedVector2Array = _snap_to_bridges(piece0, bridges)
			if piece.size() < 2:
				continue
			var rb: MeshInstance3D = ribbon(piece, float(PATH_W[k]), 0.018 + 0.003 * yi, sm)
			rb.name = "trail_" + k
			parent.add_child(rb)
		yi += 1
	for br in bridges:
		_build_bridge(parent, br["pos"], br["dir"], float(br["len"]))
	refs["bridges"] = bridges
	_stream_blockers(parent, stream, bridges)
	_build_waterfall(parent)

	# Đồi cỏ nhiều tầng (chỉ đặt nếu không đè lên đường hay suối)
	var hills: Array = []
	for hdef in HILLS:
		var c2: Vector2 = Vector2(hdef[0], hdef[1])
		var rad: float = maxf(hdef[2], hdef[3]) * 0.5 + 1.6
		var ok: bool = dist_to_line(c2, stream) > rad + RAVINE_R + 0.6
		for k in lines.keys():
			if dist_to_line(c2, lines[k]) < rad + 1.2:
				ok = false
		if not ok:
			continue
		hills.append(hdef)
		# nhiều tầng mỏng xếp chồng như ảnh mẫu
		O.terrace(parent, Vector3(c2.x, 0.0, c2.y), hdef[2], hdef[3], float(hdef[4]) * 1.3, 900 + hills.size() * 17, int(hdef[5]) + 1, true, true, 22.0)

	# Rừng thông dày giữa các nhánh đường
	var keep_clear: Array = [[ANCHORS["hub"], 7.0], [ANCHORS["deer"], 4.0], [ANCHORS["ruin"], 4.5], [ANCHORS["relic"], 3.0],
		[ANCHORS["herb"], 3.4], [ANCHORS["chest"], 3.0]]
	for k in ["village_exit", "wagon_exit", "cliff_exit", "grove_exit", "well_exit", "den_exit"]:
		keep_clear.append([ANCHORS[k], 5.0])
	for br in bridges:
		keep_clear.append([Vector3(br["pos"].x, 0.0, br["pos"].y), 5.0])
	var gx: float = RECT.position.x + 1.5
	while gx < RECT.end.x - 1.0:
		var gz: float = RECT.position.y + 1.5
		while gz < RECT.end.y - 1.0:
			var p: Vector2 = Vector2(gx + rng.randf_range(-1.3, 1.3), gz + rng.randf_range(-1.3, 1.3))
			gz += 3.1
			if not _free_spot(p, lines, stream, hills, keep_clear, 3.0, RAVINE_R + 1.6):
				continue
			if p.y > 21.0:
				# dải phía Nam sát camera: chỉ bụi thấp, không cây cao che màn hình
				if p.x>4.0 and p.y<30.5 and rng.randf()<0.46:
					O.pine(parent,Vector3(p.x,0,p.y),rng.randi_range(0,3),rng.randf_range(0.015,0.022))
				elif rng.randf() < 0.68:
					B.add_prop_spr(parent, "res://assets/env/bush.png" if rng.randf() < 0.6 else "res://assets/env/fern.png", Vector3(p.x, 0.0, p.y), rng.randf_range(0.032, 0.042), true)
				continue
			if rng.randf() < 0.78:
				O.pine(parent, Vector3(p.x, 0.0, p.y), rng.randi_range(0, 3), rng.randf_range(0.021, 0.03))
			elif rng.randf() < 0.6:
				B.add_prop_spr(parent, "res://assets/env/bush.png", Vector3(p.x, 0.0, p.y), rng.randf_range(0.03, 0.04), true)
		gx += 3.1

	# Cỏ, hoa dại dọc mép đường; đá và dương xỉ ven suối
	for k in lines.keys():
		var ln: PackedVector2Array = lines[k]
		var i: int = 0
		while i < ln.size() - 1:
			var a: Vector2 = ln[i]
			var b: Vector2 = ln[mini(i + 1, ln.size() - 1)]
			var nrm: Vector2 = Vector2(-(b - a).normalized().y, (b - a).normalized().x)
			var side: float = 1.0 if rng.randf() < 0.5 else -1.0
			var q: Vector2 = a + nrm * side * (float(PATH_W[k]) * 0.5 + rng.randf_range(0.5, 1.6))
			if dist_to_line(q, stream) > RAVINE_R + 0.5 and RECT.grow(-0.5).has_point(q):
				if rng.randf() < 0.75:
					O.clump(parent, Vector3(q.x, 0.0, q.y), rng.randf_range(0.022, 0.03))
				else:
					B.add_prop_spr(parent, "res://assets/env/flower.png", Vector3(q.x, 0.0, q.y), 0.03, false)
			i += rng.randi_range(4, 7)
	var si: int = 2
	while si < stream.size() - 1:
		var a2: Vector2 = stream[si]
		var b2: Vector2 = stream[si + 1]
		var n2: Vector2 = Vector2(-(b2 - a2).normalized().y, (b2 - a2).normalized().x)
		var side2: float = 1.0 if rng.randf() < 0.5 else -1.0
		var q2: Vector2 = a2 + n2 * side2 * rng.randf_range(RAVINE_R + 0.3, RAVINE_R + 1.2)
		var near_bridge: bool = false
		for br in bridges:
			if q2.distance_to(br["pos"]) < 7.5:
				near_bridge = true
		# chỗ suối uốn cong, điểm lệch theo pháp tuyến có thể rơi vào khúc khác của khe: kiểm lại khoảng cách thật
		if not near_bridge and RECT.has_point(q2) and dist_to_line(q2, stream) > RAVINE_R + 0.2:
			var tex: String = ["res://assets/env/rock.png", "res://assets/env/rock2.png", "res://assets/env/fern.png", "res://assets/env/stone.png"][rng.randi_range(0, 3)]
			B.add_prop_spr(parent, tex, Vector3(q2.x, 0.0, q2.y), rng.randf_range(0.03, 0.045), true)
		# đá nhô lên giữa dòng nước
		if rng.randf() < 0.35 and not near_bridge:
			var q3: Vector2 = a2 + n2 * rng.randf_range(-1.8, 1.8)
			B.add_prop_spr(parent, "res://assets/env/rock2.png" if rng.randf() < 0.5 else "res://assets/env/stone.png", Vector3(q3.x, WATER_Y - 0.12, q3.y), rng.randf_range(0.03, 0.04), false)
		si += rng.randi_range(3, 6)
	for i in range(70):
		var p3: Vector2 = Vector2(rng.randf_range(RECT.position.x + 2.0, RECT.end.x - 2.0), rng.randf_range(RECT.position.y + 2.0, RECT.end.y - 2.0))
		if _free_spot(p3, lines, stream, hills, [], 1.8, RAVINE_R + 0.6):
			O.clump(parent, Vector3(p3.x, 0.0, p3.y), rng.randf_range(0.022, 0.03))

	# Biển chỉ đường ở các ngã rẽ
	for sp in [Vector2(33.6,1.6),Vector2(-5.6,-1.6),Vector2(-5.6,29.6)]:
		if dist_to_line(sp,stream) < RAVINE_R+1.0:
			continue
		var signpost := B.add_prop_spr(parent,"res://assets/env/sign.png",Vector3(sp.x,0,sp.y),0.03,true)
		if signpost != null:
			signpost.offset.y = signpost.texture.get_height()*0.5-1.0
			signpost.add_to_group("trail_sign")

	# Tia nắng xiên qua tán rừng
	for s in [Vector3(-12.0, 4.0, -4.0), Vector3(6.0, 4.4, -6.0), Vector3(28.0, 4.0, -6.0), Vector3(-30.0, 4.0, -9.0), Vector3(-4.0, 4.0, 14.0)]:
		O.sun_shaft(parent, s, 2.6, 10.0, 0.15)

	for br in bridges:
		var point: Vector2 = br["pos"]
		O.valley_mist(parent,Vector3(point.x,0.62,point.y-2.1),10.5)
		O.sun_shaft(parent,Vector3(point.x-1.4,3.9,point.y-1.0),3.5,10.0,0.23)
		O.sun_shaft(parent,Vector3(point.x+0.9,3.8,point.y-1.2),1.05,9.0,0.12)
	O.valley_mist(parent,Vector3(15,0.7,-31),15.0)
	_build_hub_props(parent, refs)
	_walls(parent)
	_trail_gates(parent,stream)
	_clear_spawn_views(parent)
	return refs


# Low shoulders flank the road. Tall tiers stay behind the player in camera view.
static func rock_spur(parent: Node3D, pos: Vector3, length_m: float, depth: float, height: float, seed_v: int) -> void:
	var root := Node3D.new()
	root.name = "RockSpur"
	root.position = pos
	parent.add_child(root,true)
	var low := O.blob(root,Vector3.ZERO,length_m*0.5,depth*0.5,height,seed_v,0.095,true)
	var cap := Vector3(-0.12*length_m,height,-0.06*depth)
	var high := O.blob(root,cap,length_m*0.29,depth*0.31,height*0.68,seed_v+3,0.08,false)
	low.set_meta("occ_group",[low,high])
	high.set_meta("occ_group",[low,high])
	if height>0.8:
		O.pine(root,cap+Vector3.UP*height*0.68,seed_v%4,0.018)
	else:
		O.clump(root,cap+Vector3.UP*height*0.68,0.024)
	for side in [-1.0,1.0]:
		var foot := Vector3(side*length_m*0.40,0,depth*0.33)
		B.add_prop_spr(root,"res://assets/env/rock2.png",foot,0.045,false)
		O.clump(root,foot+Vector3(0.22,0,0.1),0.021)


static func _trail_gates(parent: Node3D, stream: PackedVector2Array) -> void:
	var wood := O.tri_mat("log_bark",1.2,Color(0.82,0.74,0.66))
	for key in ["village_exit","grove_exit","den_exit","well_exit","wagon_exit","cliff_exit"]:
		var entry: Vector3 = ANCHORS[key]
		var horizontal := absf(entry.x)>50.0
		var inward := Vector3(-signf(entry.x),0,0) if horizontal else Vector3(0,0,-signf(entry.z))
		var across := Vector3.BACK if horizontal else Vector3.RIGHT
		var verge := entry+inward*2.85+across*2.28
		O.clump(parent,verge+inward*0.35,0.019)
		for side in [-1.0,1.0]:
			var a: Vector3 = entry+inward*2.65+across*side*2.62
			var b: Vector3 = entry+inward*1.65+across*side*5.95
			if dist_to_line(Vector2(b.x,b.z),stream)<RAVINE_R+0.75:
				continue
			B._build_low_rail_segment(parent,a,b,wood)
			O.clump(parent,a.lerp(b,0.4)+inward*0.23,0.024)
			B.add_prop_spr(parent,"res://assets/env/rock.png",b,0.038)
			B.add_prop_spr(parent,"res://assets/env/bush.png",b+across*side*0.62,0.036)


## Bỏ cây cao đứng giữa camera và các điểm vào rừng (camera đặt phía Nam, nên xét dải ngay phía Nam điểm vào).
static func _clear_spawn_views(root: Node) -> void:
	var spots: Array = [ANCHORS["bee_oak"]]
	for k in ANCHORS.keys():
		if str(k).ends_with("_spawn"):
			spots.append(ANCHORS[k])
	var stack: Array = [root]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		for c in n.get_children():
			stack.append(c)
		var sp: Sprite3D = n as Sprite3D
		if sp == null or not sp.is_in_group("occluder_tree"):
			continue
		var lp: Vector3 = sp.position
		var up: Node = sp.get_parent()
		while up != root and up is Node3D:
			lp += (up as Node3D).position
			up = up.get_parent()
		for a in spots:
			var dz: float = lp.z - a.z
			if dz > -1.0 and dz < 10.0 and absf(lp.x - a.x) < 4.5:
				sp.queue_free()
				break


static func _free_spot(p: Vector2, lines: Dictionary, stream: PackedVector2Array, hills: Array, clear: Array, path_d: float, stream_d: float) -> bool:
	if not RECT.grow(-2.5).has_point(p):
		return false
	for k in lines.keys():
		if dist_to_line(p, lines[k]) < path_d + float(PATH_W[k]) * 0.5 - 1.0:
			return false
	if dist_to_line(p, stream) < stream_d:
		return false
	for hdef in hills:
		var dx: float = (p.x - float(hdef[0])) / (float(hdef[2]) * 0.5 + 0.8)
		var dz: float = (p.y - float(hdef[1])) / (float(hdef[3]) * 0.5 + 0.8)
		if dx * dx + dz * dz < 1.0:
			return false
	for c in clear:
		var cp: Vector3 = c[0]
		if p.distance_to(Vector2(cp.x, cp.z)) < float(c[1]):
			return false
	return true


## Mặt đất lưới cao độ: phẳng ở y=0, lòng suối lõm sâu ~1 m với bờ dốc, đất bùn sẫm màu gần nước.
## Pháp tuyến suối lấy trung bình ±9 điểm (dùng chung cho vách khe và mặt đất).
static func _stream_normals(stream: PackedVector2Array) -> PackedVector2Array:
	var n: int = stream.size()
	var nrms: PackedVector2Array = PackedVector2Array()
	nrms.resize(n)
	for i in range(n):
		var a: Vector2 = stream[maxi(i - 9, 0)]
		var b: Vector2 = stream[mini(i + 9, n - 1)]
		var d: Vector2 = (b - a).normalized()
		nrms[i] = Vector2(-d.y, d.x)
	return nrms


## Đa giác miệng khe: mép trong mặt cỏ của vách trên cùng, hai bờ nối thành vòng kín.
static func _ravine_rim(stream: PackedVector2Array) -> PackedVector2Array:
	var nrms: PackedVector2Array = _stream_normals(stream)
	var n: int = stream.size()
	var top_t: int = RAVINE_TIERS.size() - 1
	var left: PackedVector2Array = PackedVector2Array()
	var right: PackedVector2Array = PackedVector2Array()
	var acc: float = 0.0
	for i in range(n):
		if i > 0:
			acc += stream[i].distance_to(stream[i - 1])
		for side in [1.0, -1.0]:
			var r: float = float(RAVINE_TIERS[top_t][0]) + _wob(acc, side, top_t) - 0.18
			var q: Vector2 = stream[i] + nrms[i] * side * r
			if side > 0.0:
				left.append(q)
			else:
				right.append(q)
	right.reverse()
	left.append_array(right)
	return left


static func _build_ground(parent: Node3D, stream: PackedVector2Array) -> void:
	var rim: PackedVector2Array = _ravine_rim(stream)
	var x0: float = RECT.position.x - 14.0
	var x1: float = RECT.end.x + 14.0
	var z0: float = RECT.position.y - 22.0
	var z1: float = RECT.end.y + 12.0
	var cell: float = 1.0
	var nx: int = int((x1 - x0) / cell)
	var nz: int = int((z1 - z0) / cell)
	var hts: PackedFloat32Array = PackedFloat32Array()
	hts.resize((nx + 1) * (nz + 1))
	# Rasterize only the strip within reach of each stream segment.
	# Flat cells outside the ravine stay at their default elevation of zero.
	for i in range(stream.size()-1):
		var a := stream[i]
		var b := stream[i+1]
		var ab := b-a
		var inv := 1.0/maxf(ab.length_squared(),0.000001)
		var left := maxi(0,floori(minf(a.x,b.x)-RAVINE_R-x0))
		var right := mini(nx,ceili(maxf(a.x,b.x)+RAVINE_R-x0))
		var top := maxi(0,floori(minf(a.y,b.y)-RAVINE_R-z0))
		var bottom := mini(nz,ceili(maxf(a.y,b.y)+RAVINE_R-z0))
		for iz in range(top,bottom+1):
			for ix in range(left,right+1):
				var index := iz*(nx+1)+ix
				var v := Vector2(x0+ix,z0+iz)-a
				var d := (v-ab*clampf(v.dot(ab)*inv,0.0,1.0)).length()
				var depth := 1.0-smoothstep(4.0,RAVINE_R-0.05,d)
				# v1.04j (người dùng: "thủng lỗ", lộ nước suối qua mặt cỏ): ở khúc cua mép vách dựng theo pháp
				# tuyến trung bình nên lệch khỏi khoảng cách thật tới suối; ngoài mép vách thật chỉ hạ 3 cm
				# (ngay dưới vành cỏ mép khe) thay vì hạ sâu.
				if depth > 0.0 and not Geometry2D.is_point_in_polygon(Vector2(x0+ix,z0+iz),rim):
					depth = 0.007
				hts[index] = minf(hts[index],-4.3*depth)
	# A single indexed heightfield with coarser outer cells. The outermost
	# cells meet the detailed river mesh at exactly the same vertex indices.
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for iz in range(-1,nz+2):
		for ix in range(-1,nx+2):
			var x := -110.0 if ix < 0 else (145.0 if ix > nx else x0 + ix)
			var z := -84.0 if iz < 0 else (82.0 if iz > nz else z0 + iz)
			var y := 0.0
			if ix >= 0 and ix <= nx and iz >= 0 and iz <= nz:
				y = hts[iz * (nx+1) + ix]
			st.set_normal(Vector3.UP)
			st.add_vertex(Vector3(x,y,z))
	var stride := nx+3
	for iz in range(nz+2):
		for ix in range(nx+2):
			var a := iz*stride+ix
			for index in [a,a+1,a+stride+1,a,a+stride+1,a+stride]:
				st.add_index(index)
	var mi := MeshInstance3D.new()
	mi.name = "ground"
	mi.mesh = st.commit()
	var grass := ShaderMaterial.new()
	grass.shader = preload("res://shaders/valley_floor.gdshader")
	grass.set_shader_parameter("grass", O.grass_mat().albedo_texture)
	mi.material_override = grass
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	# Va chạm mặt đất là một mặt phẳng y = 0: lòng khe đã bị hộp chắn ẩn chặn hết, nên Kael không bao giờ
	# lún vào chỗ lưới cao độ dốc xuống mép khe.
	var body: StaticBody3D = StaticBody3D.new()
	body.name = "ground_body"
	var cs: CollisionShape3D = CollisionShape3D.new()
	var bs: BoxShape3D = BoxShape3D.new()
	bs.size = Vector3(255.0, 2.0, 166.0)
	cs.shape = bs
	cs.position = Vector3(17.5, -1.0, -1.0)
	body.add_child(cs)
	parent.add_child(body)


static func _find_bridges(lines: Dictionary, stream: PackedVector2Array) -> Array:
	var out: Array = []
	for k in lines.keys():
		var ln: PackedVector2Array = lines[k]
		for i in range(ln.size() - 1):
			for j in range(stream.size() - 1):
				var hit = _seg_cross(ln[i], ln[i + 1], stream[j], stream[j + 1])
				if hit != null:
					var dup: bool = false
					for o in out:
						if (o["pos"] as Vector2).distance_to(hit) < 3.0:
							dup = true
					if not dup:
						var pd: Vector2 = (ln[i + 1] - ln[i]).normalized()
						# v1.03k: đo thật mỗi phía tới chỗ ra khỏi khe (suối uốn khúc làm một đầu cầu cũ
						# còn nằm trong khe, Kael bị chặn ở đầu cầu). Dời tâm cầu cho hai đầu đều chạm bờ.
						var ext: Array = [0.0, 0.0]
						for e in 2:
							var sg: float = 1.0 if e == 0 else -1.0
							var t: float = 0.0
							var outside: float = 0.0
							while t < 12.0:
								t += 0.1
								if dist_to_line(hit + pd * sg * t, stream) > RAVINE_R + 0.15:
									outside += 0.1
									if outside >= 0.6:
										break
								else:
									outside = 0.0
							ext[e] = t - outside + 0.7
						var center: Vector2 = hit + pd * (ext[0] - ext[1]) * 0.5
						out.append({"pos": center, "dir": pd, "path": k, "width": float(PATH_W[k]),
							"len": ext[0] + ext[1]})
	return out


static func _split_at_bridges(line: PackedVector2Array, bridges: Array, r: float) -> Array:
	var pieces: Array = []
	var cur: PackedVector2Array = PackedVector2Array()
	for p in line:
		var gap: bool = false
		for br in bridges:
			if p.distance_to(br["pos"]) < r:
				gap = true
		if gap:
			if cur.size() > 0:
				pieces.append(cur)
			cur = PackedVector2Array()
		else:
			cur.append(p)
	if cur.size() > 0:
		pieces.append(cur)
	return pieces


## Vật liệu chiếu triplanar theo toạ độ CỤC BỘ của khối: một tấm texture phủ vừa đúng một khối (ván, khúc gỗ).
static func _local_mat(tex_path: String, size: Vector3, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = load(tex_path)
	m.albedo_color = tint
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.uv1_triplanar = true
	m.uv1_scale = Vector3(1.0 / size.x, 1.0 / size.y, 1.0 / size.z)
	m.uv1_offset = Vector3(0.5, 0.5, 0.5)
	m.roughness = 0.92
	return m


static func _log(root: Node3D, a: Vector3, b: Vector3, r: float, mat: Material) -> MeshInstance3D:
	## Khúc gỗ tròn nối hai điểm (cột, tay vịn, giằng).
	var mid: Vector3 = (a + b) * 0.5
	var L: float = a.distance_to(b)
	var mi: MeshInstance3D = B.add_cyl(root, mid, r, r * 1.08, L, mat, 7, false, true)
	var up: Vector3 = (b - a).normalized()
	var basis: Basis = Basis()
	var ref: Vector3 = Vector3.FORWARD if absf(up.dot(Vector3.FORWARD)) < 0.9 else Vector3.RIGHT
	var xa: Vector3 = up.cross(ref).normalized()
	var za: Vector3 = xa.cross(up).normalized()
	basis = Basis(xa, up, za)
	mi.transform = Transform3D(basis, mid)
	return mi


## Cầu gỗ chi tiết (v1.03b, người dùng: "vẽ các cầu chi tiết hơn"): từng tấm ván riêng có vân gỗ, đinh, khe hở,
## dầm khúc gỗ tròn, cột tròn có dây thừng quấn, tay vịn hai tầng, giàn chống chéo xuống tận mặt nước.
static func _build_bridge(parent: Node3D, pos: Vector2, dir: Vector2, L: float = 7.2) -> void:
	var root: Node3D = Node3D.new()
	root.name = "bridge"
	root.position = Vector3(pos.x, 0.0, pos.y)
	root.rotation.y = atan2(-dir.y, dir.x)   # trục x cục bộ = hướng đường
	parent.add_child(root)
	var W: float = 2.6
	var arch_h: float = 0.14
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = int(absf(pos.x * 131.0 + pos.y * 17.0))
	var pw: float = 0.28
	var pt: float = 0.08
	var plank_mats: Array = []
	for i in range(4):
		plank_mats.append(_local_mat("res://assets/hd2d/bridge/plank_%d.png" % i, Vector3(pw, pt, W)))
	var bark: StandardMaterial3D = O.tri_mat("log_bark", 1.2, Color(0.82, 0.74, 0.66))
	var rope: StandardMaterial3D = B.make_mat("res://assets/hd2d/bridge/rope.png", Vector3(3.0, 1.0, 1.0), 0.95, Color.WHITE)
	var arch := func(x: float) -> float:
		return arch_h * sin(PI * clampf((x + L * 0.5) / L, 0.0, 1.0))
	# ván mặt cầu: mỗi tấm lệch nhẹ, cao thấp khác nhau, chừa khe tối giữa các tấm
	var pitch: float = pw + 0.055
	var n: int = int(L / pitch)
	for i in range(n):
		var x: float = -L * 0.5 + pitch * 0.5 + i * pitch
		var pl: MeshInstance3D = B.add_box(root, Vector3(x, 0.03 + arch.call(x) + rng.randf_range(-0.012, 0.012), rng.randf_range(-0.05, 0.05)),
			Vector3(pw, pt, W - rng.randf_range(0.0, 0.18)), plank_mats[rng.randi_range(0, 3)], false, true)
		pl.rotation.y = rng.randf_range(-0.03, 0.03)
		pl.rotation.x = rng.randf_range(-0.015, 0.015)
	# v1.03l: mặt đi được theo đúng mặt ván cong (trước đây Kael đi ở y = 0 nên ván che mất chân).
	# Hai đầu có dốc ngắn từ mặt đất lên mặt ván để không vấp bậc.
	var walk := StaticBody3D.new()
	walk.name = "deck_walk"
	root.add_child(walk)
	var surf := func(x: float) -> float:
		if absf(x) <= L * 0.5:
			return 0.03 + pt * 0.5 + arch.call(x)
		return (0.03 + pt * 0.5) * clampf(1.0 - (absf(x) - L * 0.5) / 0.6, 0.0, 1.0) - 0.01
	var xs_w: Array = [-L * 0.5 - 0.6]
	for k in range(13):
		xs_w.append(-L * 0.5 + L * float(k) / 12.0)
	xs_w.append(L * 0.5 + 0.6)
	for k in range(xs_w.size() - 1):
		var xa: float = xs_w[k]
		var xb: float = xs_w[k + 1]
		var ya: float = surf.call(xa)
		var yb: float = surf.call(xb)
		var seg_l: float = Vector2(xb - xa, yb - ya).length()
		var ang: float = atan2(yb - ya, xb - xa)
		var th: float = 0.3
		var cs := CollisionShape3D.new()
		var bs := BoxShape3D.new()
		bs.size = Vector3(seg_l + 0.04, th, W - 0.1)
		cs.shape = bs
		var mid := Vector3((xa + xb) * 0.5, (ya + yb) * 0.5, 0.0)
		cs.position = mid - Vector3(-sin(ang), cos(ang), 0.0) * th * 0.5
		cs.rotation.z = ang
		walk.add_child(cs)
	# hai dầm khúc gỗ dọc dưới mép ván + dầm ngang
	for sz in [-W * 0.5 + 0.22, W * 0.5 - 0.22]:
		var segs: int = 6
		for k in range(segs):
			var xa: float = -L * 0.5 + L * float(k) / segs
			var xb: float = -L * 0.5 + L * float(k + 1) / segs
			_log(root, Vector3(xa - 0.04, arch.call(xa) - 0.1, sz), Vector3(xb + 0.04, arch.call(xb) - 0.1, sz), 0.11, bark)
	# cột tròn hai bên, dây thừng quấn ở tay vịn và mặt ván, tay vịn hai tầng nối đỉnh cột
	var np: int = maxi(3, int(round(L / 1.7)))
	var xs: Array = []
	for b in range(np + 1):
		xs.append(-L * 0.5 + 0.25 + (L - 0.5) * float(b) / float(np))
	for sz in [-W * 0.5 + 0.06, W * 0.5 - 0.06]:
		var tops: Array = []
		for x in xs:
			var yb: float = arch.call(x)
			var end_post: bool = x == xs[0] or x == xs[xs.size() - 1]
			var top_y: float = yb + (0.74 if end_post else 0.64)
			_log(root, Vector3(x, WATER_Y - 0.3, sz), Vector3(x, top_y, sz), 0.1 if end_post else 0.08, bark)
			# mũ cột
			B.add_cyl(root, Vector3(x, top_y + 0.03, sz), 0.06, 0.11 if end_post else 0.09, 0.07, bark, 7, false, true)
			# dây thừng quấn
			B.add_cyl(root, Vector3(x, yb + 0.56, sz), 0.1, 0.1, 0.09, rope, 8, false, false)
			B.add_cyl(root, Vector3(x, yb + 0.3, sz), 0.095, 0.095, 0.06, rope, 8, false, false)
			tops.append(Vector3(x, yb + 0.56, sz))
		for k in range(tops.size() - 1):
			var a: Vector3 = tops[k]
			var b2: Vector3 = tops[k + 1]
			_log(root, a, b2, 0.05, bark)
			_log(root, a - Vector3(0, 0.26, 0), b2 - Vector3(0, 0.26, 0), 0.035, bark)
		# va chạm tay vịn (ẩn)
		B.add_box(root, Vector3(0.0, 0.6, sz), Vector3(L, 1.2, 0.2), bark, true, false).visible = false
	# giàn chống: chữ X giữa các cột dưới mặt cầu, xà ngang dưới ván
	for sz in [-W * 0.5 + 0.06, W * 0.5 - 0.06]:
		for k in range(xs.size() - 1):
			var xa2: float = xs[k]
			var xb2: float = xs[k + 1]
			_log(root, Vector3(xa2, arch.call(xa2) - 0.25, sz), Vector3(xb2, WATER_Y + 0.3, sz), 0.045, bark)
			_log(root, Vector3(xa2, WATER_Y + 0.3, sz), Vector3(xb2, arch.call(xb2) - 0.25, sz), 0.045, bark)
	for x in xs:
		_log(root, Vector3(x, arch.call(x) - 0.14, -W * 0.5), Vector3(x, arch.call(x) - 0.14, W * 0.5), 0.07, bark)
	# va chạm mặt cầu (phẳng, ngang mặt đất)
	B.add_box(root, Vector3(0.0, -0.08, 0.0), Vector3(L + 0.6, 0.2, W), bark, true, false).visible = false
	# đá kê hai đầu cầu
	for ex in [-L * 0.5 - 0.3, L * 0.5 + 0.3]:
		for ez in [-W * 0.5 - 0.2, W * 0.5 + 0.2]:
			B.add_prop_spr(root, "res://assets/env/rock2.png", Vector3(ex, 0.0, ez), 0.03, true)


static func _stream_blockers(parent: Node3D, stream: PackedVector2Array, bridges: Array) -> void:
	## Khe suối không xuống được: hộp va chạm ẩn rộng bằng cả khe dọc theo dòng.
	## v1.03k: gần cầu thì chia mặt cắt khe thành ô 0.5 m và chỉ bỏ những ô nằm trên mặt cầu, nên hai bên
	## mép cầu kín (trước đây bỏ cả đoạn khe, Kael bước xuống được bậc đất) mà mặt cầu không bị chặn
	## (trước đây hộp chéo theo khúc suối lấn lên mặt cầu làm kẹt).
	var body := StaticBody3D.new()
	body.name = "stream_blockers"
	parent.add_child(body)
	var deck_half := 1.3 - 0.05      # nửa bề rộng mặt cầu (W = 2.6 trong _build_bridge)
	var cell := 0.5
	var lip:=4.48
	var i: int = 0
	while i < stream.size() - 1:
		var a: Vector2 = stream[i]
		var j: int = mini(i + 1, stream.size() - 1)
		var b: Vector2 = stream[j]
		i = j
		var c: Vector2 = (a + b) * 0.5
		var d: Vector2 = (b - a).normalized()
		var n: Vector2 = Vector2(-d.y, d.x)
		var seg_len: float = a.distance_to(b) + 0.35
		var near: Array = []
		for br in bridges:
			if c.distance_to(br["pos"]) < float(br["len"]) * 0.5 + 3.0:
				near.append(br)
		if near.is_empty():
			_blocker_shape(body, c, Vector3(seg_len, 4.0, lip * 2.0), atan2(-d.y, d.x))
			continue
		var k: float = -lip + cell * 0.5
		while k < lip:
			var p: Vector2 = c + n * k
			var on_deck := false
			for br in near:
				var bd: Vector2 = br["dir"]
				var rel: Vector2 = p - (br["pos"] as Vector2)
				var along: float = rel.dot(bd)
				var perp: float = absf(rel.cross(bd))
				# ô (cạnh 0.5, xoay theo suối) chạm làn mặt cầu thì bỏ
				if absf(along) < float(br["len"]) * 0.5 + 0.6 and perp < deck_half + cell * 0.5:
					on_deck = true
			if not on_deck:
				_blocker_shape(body, p, Vector3(seg_len, 4.0, cell), atan2(-d.y, d.x))
			k += cell


static func _blocker_shape(body: StaticBody3D, p: Vector2, size: Vector3, yaw: float) -> void:
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	cs.position = Vector3(p.x, 0.0, p.y)
	cs.rotation.y = yaw
	body.add_child(cs)


## Đầu mút đoạn đường gần cầu được kéo thẳng tới đúng đầu cầu theo trục cầu, để mặt đường khớp mặt cầu.
static func _snap_to_bridges(piece: PackedVector2Array, bridges: Array) -> PackedVector2Array:
	var pts: Array = Array(piece)
	for end in [0, 1]:
		if pts.size() < 2:
			break
		var tip: Vector2 = pts[0] if end == 0 else pts[pts.size() - 1]
		for br in bridges:
			var bp: Vector2 = br["pos"]
			var bd: Vector2 = br["dir"]
			var half: float = float(br["len"]) * 0.5
			for sgn in [1.0, -1.0]:
				var bend: Vector2 = bp + bd * half * sgn
				if tip.distance_to(bend) > 4.0:
					continue
				var outward: Vector2 = bd * sgn
				# bỏ các điểm cũ quanh đầu cầu, thay bằng đoạn thẳng theo trục cầu
				var keep: Array = []
				for q in pts:
					var qq: Vector2 = q
					if qq.distance_to(bend) > 2.6 and (qq - bend).dot(outward) > 0.0:
						keep.append(qq)
				if end == 0:
					pts = [bend - outward * 0.3, bend + outward * 2.0] + keep
				else:
					pts = keep + [bend + outward * 2.0, bend - outward * 0.3]
	return PackedVector2Array(pts)


static func _split_at_ravine(line: PackedVector2Array, stream: PackedVector2Array) -> Array:
	var pieces: Array = []
	var cur: PackedVector2Array = PackedVector2Array()
	for p in line:
		if dist_to_line(p, stream) < RAVINE_R - 0.2:
			if cur.size() > 1:
				pieces.append(cur)
			cur = PackedVector2Array()
		else:
			cur.append(p)
	if cur.size() > 1:
		pieces.append(cur)
	return pieces


## Gợn của mép vách: mỗi bờ, mỗi tầng một nhịp riêng để vách trông tự nhiên.
static func _wob(s_m: float, side: float, tier: int) -> float:
	var ph: float = float(tier) * 1.7 + (0.0 if side > 0.0 else 3.1)
	return 0.22 * sin(s_m * 0.55 + ph) + 0.12 * sin(s_m * 1.37 + ph * 2.3) + 0.06 * sin(s_m * 3.1 + ph * 0.7)


## Thêm tứ giác a-b-c-d (theo vòng), tự đảo thứ tự đỉnh để mặt trước quay về phía `face`.
static func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, face: Vector3, nrm: Vector3, uva: Vector2, uvb: Vector2, uvc: Vector2, uvd: Vector2) -> void:
	var tris: Array = [[a, uva, b, uvb, c, uvc], [a, uva, c, uvc, d, uvd]]
	for t in tris:
		var p0: Vector3 = t[0]
		var p1: Vector3 = t[2]
		var p2: Vector3 = t[4]
		var order: Array = [0, 2, 4]
		# Godot: mặt trước là chiều kim đồng hồ -> (p1-p0)x(p2-p0) hướng ra xa người nhìn
		if (p1 - p0).cross(p2 - p0).dot(face) > 0.0:
			order = [0, 4, 2]
		for o in order:
			st.set_normal(nrm)
			st.set_uv(t[o + 1])
			st.add_vertex(t[o])


## Khe suối kiểu Octopath: mặt nước sâu, hai bờ là các tầng vách đất rêu có mép cỏ rủ, sương mỏng phía trên.
static func _build_ravine(parent: Node3D, stream: PackedVector2Array) -> void:
	var n: int = stream.size()
	var arc: PackedFloat32Array = PackedFloat32Array()
	arc.resize(n)
	var nrms: PackedVector2Array = PackedVector2Array()
	nrms.resize(n)
	var acc: float = 0.0
	for i in range(n):
		if i > 0:
			acc += stream[i].distance_to(stream[i - 1])
		arc[i] = acc
	# pháp tuyến lấy trung bình trên ~7 m dọc suối: ở khúc cua gắt, pháp tuyến tức thời làm các vòng vách
	# (bán kính tới 6.5 m) gập ngược lên nhau và mép cỏ lòi ra ngoài đất (người dùng: "rễ cỏ mọc ra ngoài
	# đất bay trên trời"). Cửa sổ ±9 điểm (0.8 m/điểm) làm hết chỗ gập.
	nrms = _stream_normals(stream)
	var walls: SurfaceTool = SurfaceTool.new()
	walls.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tops: SurfaceTool = SurfaceTool.new()
	tops.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lips: SurfaceTool = SurfaceTool.new()
	lips.begin(Mesh.PRIMITIVE_TRIANGLES)
	var nt: int = RAVINE_TIERS.size()
	for side in [1.0, -1.0]:
		for i in range(n - 1):
			var pts: Array = []   # [i, i+1]
			for k in [i, i + 1]:
				var c: Vector2 = stream[k]
				var nv: Vector2 = nrms[k] * side
				var rs: Array = []
				for t in range(nt):
					rs.append(float(RAVINE_TIERS[t][0]) + _wob(arc[k], side, t))
				pts.append([c, nv, rs])
			for t in range(nt):
				var y_lo: float = WATER_Y - 0.6 if t == 0 else float(RAVINE_TIERS[t - 1][1])
				var y_hi: float = float(RAVINE_TIERS[t][1])
				var c0: Vector2 = pts[0][0]
				var c1: Vector2 = pts[1][0]
				var n0: Vector2 = pts[0][1]
				var n1: Vector2 = pts[1][1]
				var r0: float = pts[0][2][t]
				var r1: float = pts[1][2][t]
				var w0: Vector2 = c0 + n0 * r0
				var w1: Vector2 = c1 + n1 * r1
				# vách: mặt quay vào lòng suối, pháp tuyến hơi ngửa lên và chếch về phía camera cho khỏi tối đen
				var inward: Vector3 = Vector3(-n0.x, 0.0, -n0.y)
				var wn: Vector3 = (inward * 0.62 + Vector3(0.0, 0.45, 0.0) + Vector3(0.0, 0.0, 0.35)).normalized()
				var bulge: float = 0.18
				var wm0: Vector2 = c0 + n0 * (r0 - bulge)
				var wm1: Vector2 = c1 + n1 * (r1 - bulge)
				var ym: float = (y_lo + y_hi) * 0.5
				var u0: float = arc[i] / 2.6
				var u1: float = arc[i + 1] / 2.6
				_quad(walls, Vector3(w0.x, y_hi, w0.y), Vector3(w1.x, y_hi, w1.y), Vector3(wm1.x, ym, wm1.y), Vector3(wm0.x, ym, wm0.y), inward, wn,
					Vector2(u0, 0.0), Vector2(u1, 0.0), Vector2(u1, 0.5), Vector2(u0, 0.5))
				_quad(walls, Vector3(wm0.x, ym, wm0.y), Vector3(wm1.x, ym, wm1.y), Vector3(w1.x, y_lo, w1.y), Vector3(w0.x, y_lo, w0.y), inward, wn,
					Vector2(u0, 0.5), Vector2(u1, 0.5), Vector2(u1, 1.0), Vector2(u0, 1.0))
				# mặt tầng: từ mép vách này ra tới vách tầng kế (tầng trên cùng phủ thêm ra ngoài khe)
				var ro0: float = (float(pts[0][2][t + 1]) if t + 1 < nt else RAVINE_R + 3.2)
				var ro1: float = (float(pts[1][2][t + 1]) if t + 1 < nt else RAVINE_R + 3.2)
				var o0: Vector2 = c0 + n0 * ro0
				var o1: Vector2 = c1 + n1 * ro1
				var ty: float = y_hi + (0.018 if t == nt - 1 else 0.0)
				var outer_y := -0.005 if t == nt - 1 else ty
				# mặt cỏ phủ chìa ra ngoài vách một chút rồi bo tròn cong xuống (như mép bậc thềm trong ảnh mẫu):
				# không còn đường hở giữa mặt cỏ và vách
				var ov: float = 0.26
				var ii0: Vector2 = c0 + n0 * (r0 - ov + 0.08)
				var ii1: Vector2 = c1 + n1 * (r1 - ov + 0.08)
				_quad(tops, Vector3(ii0.x, ty, ii0.y), Vector3(ii1.x, ty, ii1.y), Vector3(o1.x, outer_y, o1.y), Vector3(o0.x, outer_y, o0.y), Vector3.UP, Vector3.UP,
					Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
				var e0: Vector2 = c0 + n0 * (r0 - ov)
				var e1: Vector2 = c1 + n1 * (r1 - ov)
				var rn: Vector3 = (inward * 0.55 + Vector3(0.0, 0.8, 0.25)).normalized()
				_quad(tops, Vector3(e0.x, ty - 0.1, e0.y), Vector3(e1.x, ty - 0.1, e1.y), Vector3(ii1.x, ty, ii1.y), Vector3(ii0.x, ty, ii0.y), Vector3.UP, rn,
					Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
				var f0: Vector2 = c0 + n0 * (r0 - ov + 0.04)
				var f1: Vector2 = c1 + n1 * (r1 - ov + 0.04)
				_quad(tops, Vector3(f0.x, ty - 0.24, f0.y), Vector3(f1.x, ty - 0.24, f1.y), Vector3(e1.x, ty - 0.1, e1.y), Vector3(e0.x, ty - 0.1, e0.y), inward, (inward * 0.8 + Vector3(0.0, 0.4, 0.3)).normalized(),
					Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
				_quad(tops, Vector3(f0.x, ty-0.24, f0.y), Vector3(f1.x, ty-0.24, f1.y), Vector3(w1.x, y_hi-0.28, w1.y), Vector3(w0.x, y_hi-0.28, w0.y), inward, rn, Vector2.ZERO,Vector2.ZERO,Vector2.ZERO,Vector2.ZERO)
				# mép cỏ rủ xuống vách, bắt đầu từ dưới mép bo
				var l0: Vector2 = c0 + n0 * (r0 - ov + 0.06)
				var l1: Vector2 = c1 + n1 * (r1 - ov + 0.06)
				_quad(lips, Vector3(l0.x, ty - 0.18, l0.y), Vector3(l1.x, ty - 0.18, l1.y), Vector3(l1.x, ty - 0.6, l1.y), Vector3(l0.x, ty - 0.6, l0.y), inward, Vector3.UP,
					Vector2(u0 * 0.9, 0.0), Vector2(u1 * 0.9, 0.0), Vector2(u1 * 0.9, 1.0), Vector2(u0 * 0.9, 1.0))
	var wall_mi: MeshInstance3D = MeshInstance3D.new()
	wall_mi.name = "ravine_walls"
	wall_mi.mesh = walls.commit()
	wall_mi.material_override = O._blob_wall_mat()
	parent.add_child(wall_mi)
	var top_mi: MeshInstance3D = MeshInstance3D.new()
	top_mi.name = "ravine_ledges"
	top_mi.mesh = tops.commit()
	top_mi.material_override = parent.get_node("ground").material_override
	top_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(top_mi)
	var lip_mi: MeshInstance3D = MeshInstance3D.new()
	lip_mi.name = "ravine_lips"
	lip_mi.mesh = lips.commit()
	lip_mi.material_override = O._lip_strip_mat()
	lip_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(lip_mi)
	# đáy tối dưới làn nước trong + mặt nước rộng
	var bed_m: StandardMaterial3D = StandardMaterial3D.new()
	bed_m.albedo_color = Color(0.10, 0.16, 0.16)
	bed_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var bed: MeshInstance3D = ribbon(stream, 6.2, WATER_Y - 0.7, bed_m)
	parent.add_child(bed)
	var water_mat: ShaderMaterial = ShaderMaterial.new()
	water_mat.shader = load("res://shaders/stream_water.gdshader")
	water_mat.set_shader_parameter("deep", Color(0.10, 0.28, 0.30))
	water_mat.set_shader_parameter("shallow", Color(0.34, 0.58, 0.56))
	var water: MeshInstance3D = ribbon(stream, 5.7, WATER_Y, water_mat)
	water.name = "stream"
	parent.add_child(water)
	# sương mỏng bay trên khe
	var mist_tex: GradientTexture2D = GradientTexture2D.new()
	var g: Gradient = Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	mist_tex.gradient = g
	mist_tex.fill = GradientTexture2D.FILL_RADIAL
	mist_tex.fill_from = Vector2(0.5, 0.5)
	mist_tex.fill_to = Vector2(1.0, 0.5)
	mist_tex.width = 64
	mist_tex.height = 64
	var mm: StandardMaterial3D = StandardMaterial3D.new()
	mm.albedo_texture = mist_tex
	mm.albedo_color = Color(0.92, 0.96, 1.0, 0.22)
	mm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mm.no_depth_test = false
	var k2: int = 3
	while k2 < n - 1:
		var q: MeshInstance3D = MeshInstance3D.new()
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(7.0, 3.2)
		q.mesh = qm
		q.material_override = mm
		q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		q.position = Vector3(stream[k2].x, WATER_Y + 1.1, stream[k2].y)
		parent.add_child(q)
		k2 += 9


## Thác nước đổ từ dãy núi phía Bắc xuống đầu suối, bụi nước trắng ở chân thác.
static func _build_waterfall(parent: Node3D) -> void:
	var cliff_c: Vector3 = Vector3(15.0, 0.0, -43.0)
	O.terrace(parent, cliff_c, 16.0, 9.0, 6.2, 4411, 3, true, true, -40.0)
	var wm: ShaderMaterial = ShaderMaterial.new()
	wm.shader = load("res://shaders/stream_water.gdshader")
	wm.set_shader_parameter("speed", 3.2)
	wm.set_shader_parameter("edge_foam", 0.7)
	wm.set_shader_parameter("alpha_mid", 0.82)
	wm.set_shader_parameter("shallow", Color(0.70, 0.88, 0.90))
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var top: float = 6.4
	# mặt thác đứng hẳn phía trước mép cỏ các tầng (cỏ không mọc đè lên nước)
	var zt: float = -37.8
	var zb: float = -36.9
	var w: float = 2.4
	var segs: int = 8
	for s in range(segs):
		var ya: float = top - (top - WATER_Y - 0.6) * float(s) / segs
		var yb: float = top - (top - WATER_Y - 0.6) * float(s + 1) / segs
		var za: float = lerpf(zt, zb, pow(float(s) / segs, 2.0))
		var zb2: float = lerpf(zt, zb, pow(float(s + 1) / segs, 2.0))
		var va: float = float(s) / segs * top
		var vb: float = float(s + 1) / segs * top
		for v in [[Vector3(15.0 - w * 0.5, ya, za), 0.0, va], [Vector3(15.0 + w * 0.5, ya, za), 1.0, va], [Vector3(15.0 + w * 0.5, yb - 0.6, zb2), 1.0, vb],
				[Vector3(15.0 - w * 0.5, ya, za), 0.0, va], [Vector3(15.0 + w * 0.5, yb - 0.6, zb2), 1.0, vb], [Vector3(15.0 - w * 0.5, yb - 0.6, zb2), 0.0, vb]]:
			st.set_normal(Vector3(0.0, 0.2, 1.0).normalized())
			st.set_uv(Vector2(v[1], v[2]))
			st.add_vertex(v[0])
	var fall: MeshInstance3D = MeshInstance3D.new()
	fall.name = "waterfall"
	fall.mesh = st.commit()
	fall.material_override = wm
	fall.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(fall)
	# vách đá sau chân thác bịt kín đầu khe (khe ăn vào trong núi, phía dưới chân khối núi không còn lỗ hở)
	var back: MeshInstance3D = B.add_box(parent, Vector3(15.0, -1.6, -38.9), Vector3(13.0, 4.4, 0.8), O._blob_wall_mat(), false, false)
	back.name = "falls_backwall"
	# dòng nước chảy trên đỉnh vách ra tới miệng thác
	var lip_line: PackedVector2Array = PackedVector2Array([Vector2(15.0, -44.0), Vector2(15.0, zt)])
	var crest: MeshInstance3D = ribbon(lip_line, w, top + 0.03, wm)
	crest.name = "waterfall_crest"
	parent.add_child(crest)
	# bụi nước chân thác
	var mist_m: StandardMaterial3D = StandardMaterial3D.new()
	mist_m.albedo_color = Color(0.95, 0.98, 1.0, 0.45)
	mist_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mist_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for i in range(5):
		var s2: MeshInstance3D = MeshInstance3D.new()
		var sp: SphereMesh = SphereMesh.new()
		sp.radius = 0.55 + 0.12 * i
		sp.height = sp.radius * 1.2
		sp.radial_segments = 10
		sp.rings = 5
		s2.mesh = sp
		s2.material_override = mist_m
		s2.position = Vector3(15.0 + (float(i) - 2.0) * 0.55, WATER_Y + 0.15, -37.2 + 0.25 * float(i % 2))
		s2.name = "mist_%d" % i
		s2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(s2)


# Only the outer silhouette of the whole valley gets a mountain backdrop.
# Coordinates are global. Keep the full footprint, including terrace lobes,
# outside every quest clearing, road, and the river outlet.
static func landscape(parent: Node3D, bounds: Dictionary) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 8108
	var rim := [Vector3(54,0,-12),Vector3(56,0,8),Vector3(42,0,-31),Vector3(4,0,-36),Vector3(-10,0,-32),Vector3(31,0,-35),Vector3(49,0,34),Vector3(56,0,18),Vector3(-20,0,-26)]
	for i in rim.size():
		var foot:Vector3 = rim[i]
		rock_spur(parent,foot,7.5+i%3,5.2,1.15+.4*(i%4),841+i*17)
		for n in 4:
			var angle:=i*1.4+n*1.1
			O.pine(parent,foot+Vector3(4.8*cos(angle),0,3.5*sin(angle)),(i+n)%4,.015+.003*(n%3))
	var protected: Array[Rect2] = []
	for key in bounds:
		var rect: Rect2 = bounds[key]
		protected.append(rect.grow(2.0))
	protected.append(Rect2(-156,17,24,22))
	protected.append(Rect2(-18,44,48,21))
	protected.append(Rect2(-75,-57,20,22))
	var ridges: Array[Rect2] = []
	for x in range(-170, 49, 10):
		for z in range(-70, 51, 10):
			var at := Vector2(x,z)
			var footprint := Rect2(at - Vector2(7.5,6.5),Vector2(15,13))
			var free := true
			var close := false
			for rect in protected:
				if rect.intersects(footprint):
					free = false
					break
				if rect.grow(14).has_point(at):
					close = true
			if not free or not close:
				continue
			var height := rng.randf_range(1.5,2.6) if z < -25 else 0.6
			O.terrace(parent, Vector3(x,0,z), 9.5, 7.0, height, rng.randi(), 2 if z < -36 else 1, false, false)
			ridges.append(footprint)
	# Broken pine groves fill the gaps in the outer rim, never the shared seams.
	for x in range(-164, 40, 3):
		for z in range(-66, 58, 3):
			var at := Vector2(x+rng.randf_range(-0.7,0.7),z+rng.randf_range(-0.7,0.7))
			var edge := false
			var free := true
			for rect in protected:
				if rect.has_point(at):
					free = false
					break
				if rect.grow(5).has_point(at):
					edge = true
			if not free or not edge:
				continue
			for ridge in ridges:
				if ridge.has_point(at):
					free = false
					break
			if free:
				if z < 26 and rng.randf() < 0.63:
					O.pine(parent, Vector3(at.x,0,at.y), rng.randi_range(0,3), rng.randf_range(0.021,0.028))
				else:
					O.clump(parent, Vector3(at.x,0,at.y),0.027)


static func _build_hub_props(parent: Node3D, refs: Dictionary) -> void:
	var stone: StandardMaterial3D = B.make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 1.2, 1.0), 0.94, Color(0.48, 0.46, 0.50))
	# Chân tháp canh đổ nát (pixel art), va chạm là các hộp ẩn
	var rp: Vector3 = ANCHORS["ruin"]
	B.add_box(parent, rp + Vector3(-0.9, 1.4, 0.1), Vector3(1.4, 2.8, 1.4), stone, true, false).visible = false
	B.add_box(parent, rp + Vector3(1.3, 0.75, -0.3), Vector3(1.1, 1.5, 1.1), stone, true, false).visible = false
	B.add_box(parent, rp + Vector3(0.1, 0.35, 1.7), Vector3(2.4, 0.7, 0.9), stone, true, false).visible = false
	var ruin: Sprite3D = B.add_prop_spr(parent, "res://assets/hd2d/octo/tower_ruin.png", rp, 0.019, true)
	if ruin != null:
		ruin.offset.y = float(ruin.texture.get_height()) * 0.5 - 4.0
	# Xác lính tuần tra biên giới
	var rel_root: Node3D = Node3D.new()
	rel_root.position = ANCHORS["relic"]
	parent.add_child(rel_root)
	var corpse: Sprite3D = B.add_prop_spr(rel_root, "res://assets/hd2d/octo/patrol_corpse.png", Vector3.ZERO, 0.017, true)
	if corpse != null:
		corpse.offset.y = float(corpse.texture.get_height()) * 0.5 - 6.0
	var nl: OmniLight3D = OmniLight3D.new()
	nl.light_color = Color(1.0, 0.86, 0.5)
	nl.light_energy = 0.25
	nl.omni_range = 1.0
	nl.position = Vector3(0.9, 0.25, 0.25)
	rel_root.add_child(nl)
	refs["relic_node"] = rel_root
	# Bông Thảo Mộc Ánh Sáng nở giữa trưa (ch1_main_quest.gd ẩn/hiện theo giờ)
	var hp: Vector3 = ANCHORS["herb"]
	var hnode: Node3D = Node3D.new()
	hnode.position = hp
	parent.add_child(hnode)
	var hspr: Sprite3D = B.add_prop_spr(hnode, "res://assets/hd2d/sun_herb.png", Vector3.ZERO, 0.011, false, Color(1.2, 1.15, 0.9), true)
	if hspr != null:
		hspr.shaded = false
	var hol: OmniLight3D = OmniLight3D.new()
	hol.light_color = Color(1.0, 0.88, 0.36)
	hol.light_energy = 1.55
	hol.omni_range = 4.6
	hol.position = Vector3(0.0, 0.75, 0.0)
	hnode.add_child(hol)
	refs["herbs"].append({"node": hnode, "collected": false, "pos": hp})


static func _walls(parent: Node3D) -> void:
	var m: StandardMaterial3D = O.side_mat()
	var x0: float = RECT.position.x - 0.5
	var z0: float = RECT.position.y - 0.5
	var z1: float = RECT.end.y + 0.5
	B.add_box(parent, Vector3(x0, 1.5, 0.0), Vector3(0.6, 4.0, RECT.size.y + 2.0), m, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, z0), Vector3(RECT.size.x + 2.0, 4.0, 0.6), m, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, z1), Vector3(RECT.size.x + 2.0, 4.0, 0.6), m, true, false).visible = false
