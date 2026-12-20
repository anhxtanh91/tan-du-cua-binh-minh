extends RefCounted
## v1.03c — Cao độ trong làng Peacehaven theo ảnh mẫu của người dùng (assets/source/octo_ref2/village_ref.png):
## nhà đứng trên các tầng đất đắp có vách đất rêu, mép cỏ rủ; bậc thang gỗ dẫn từ đường lên hiên nhà;
## vài gò bậc thềm quanh làng có bậc thang để leo lên ngắm cảnh.
##
## Cách làm: làng vẫn dựng ở y = 0 (ch1_builders), sau đó những nút con nằm trong ô nền nhà được nâng lên
## đúng độ cao nền. Các điểm đi bộ / cửa nhà của NPC (npc_schedule.gd) đã ghi sẵn độ cao tương ứng.

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const O := preload("res://scripts/hd2d/octo_terrain.gd")

## Nền nhà: tâm nhà, ô nền [x0, z0, x1, z1], cao, bậc thang [x tâm bậc, z mép nền, hướng z (+1 = ra phía Nam)]
const PLINTHS := [
	{"house": Vector2(14.4, 10.8), "rect": [11.4, 8.3, 17.4, 13.1], "h": 0.9, "stairs": [13.9, 13.1, 1.0]},        # nhà Fenn
	{"house": Vector2(-16.6, 7.6), "rect": [-19.8, 5.1, -13.4, 10.0], "h": 0.9, "stairs": [-17.1, 10.0, 1.0]},    # nhà Garan
	{"house": Vector2(0.4, -17.0), "rect": [-3.0, -19.6, 3.8, -14.4], "h": 1.25, "stairs": [0.4, -14.4, 1.0]},    # nhà phía Bắc
	{"house": Vector2(-4.2, 14.6), "rect": [-7.4, 12.2, -1.0, 17.2], "h": 0.9, "stairs": [-4.7, 17.2, 1.0]},      # nhà phía Nam
]

## Gò bậc thềm quanh làng (không có nhà): tâm, rộng, sâu, cao, số tầng, bậc thang ở mặt trước
const KNOLLS := [
	[Vector3(-8.5, 0.0, -20.2), 7.0, 4.2, 1.3, 1],
	[Vector3(7.6, 0.0, -20.6), 6.4, 4.0, 1.2, 1],
	[Vector3(-13.0, 0.0, 16.2), 6.0, 4.0, 1.0, 1],
]


static func height_at(x: float, z: float) -> float:
	for pl in PLINTHS:
		var r: Array = pl["rect"]
		if x > float(r[0]) and x < float(r[2]) and z > float(r[1]) and z < float(r[3]):
			return float(pl["h"])
	return 0.0


static func build(parent: Node3D) -> void:
	# 1) Nâng các nút đã dựng trong ô nền nhà (thân nhà, đồ đạc sát nhà)
	for c in parent.get_children():
		var n3: Node3D = c as Node3D
		if n3 == null:
			continue
		var hgt: float = height_at(n3.position.x, n3.position.z)
		if hgt > 0.0:
			n3.position.y += hgt
	# 2) Khối nền đất có vách rêu + bậc thang gỗ
	var i: int = 0
	for pl in PLINTHS:
		var r: Array = pl["rect"]
		var hgt: float = float(pl["h"])
		var c: Vector3 = Vector3((float(r[0]) + float(r[2])) * 0.5, 0.0, (float(r[1]) + float(r[3])) * 0.5)
		var w: float = float(r[2]) - float(r[0])
		var d: float = float(r[3]) - float(r[1])
		O.blob(parent, c, w * 0.5 + 0.15, d * 0.5 + 0.15, hgt, 7100 + i * 13, 0.05, false)
		# va chạm mặt nền phẳng đúng độ cao (blob có mép bo, đứng sát mép không bị trượt)
		B.add_box(parent, c + Vector3(0.0, hgt * 0.5, 0.0), Vector3(w, hgt, d), O.side_mat(), true, false).visible = false
		var st: Array = pl["stairs"]
		stairs(parent, Vector3(float(st[0]), hgt, float(st[1])), Vector3(0.0, 0.0, float(st[2])), 1.5, hgt)
		i += 1
	for k in KNOLLS:
		var kc: Vector3 = k[0]
		O.terrace(parent, kc, float(k[1]), float(k[2]), float(k[3]), 7300 + i * 19, int(k[4]), true, false, 99.0)
		B.add_box(parent, kc + Vector3(0.0, float(k[3]) * 0.5, 0.0), Vector3(float(k[1]) * 0.86, float(k[3]), float(k[2]) * 0.8), O.side_mat(), true, false).visible = false
		stairs(parent, Vector3(kc.x + 0.6, float(k[3]), kc.z + float(k[2]) * 0.4), Vector3(0.0, 0.0, 1.0), 1.3, float(k[3]))
		i += 1


static func _plank_mat(size: Vector3, idx: int) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = load("res://assets/hd2d/bridge/plank_%d.png" % idx)
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.uv1_triplanar = true
	# ván nằm ngang theo trục x của bậc: texture 10x80 px xoay theo chiều dài bậc
	m.uv1_scale = Vector3(1.0 / size.z, 1.0 / size.y, 1.0 / size.x)
	m.uv1_offset = Vector3(0.5, 0.5, 0.5)
	m.roughness = 0.92
	return m


## Bậc thang gỗ từ mép nền (top: điểm giữa mép trên, y = cao nền) đi xuống theo hướng `out`.
## Mỗi bậc là một khối gỗ đặc, hai bên có thanh gỗ dầm; va chạm là một dốc ẩn để Kael và NPC đi lên xuống êm.
static func stairs(parent: Node3D, top: Vector3, out: Vector3, width: float, hgt: float) -> void:
	var root: Node3D = Node3D.new()
	root.name = "stairs"
	root.position = Vector3(top.x, 0.0, top.z)
	root.rotation.y = atan2(out.x, out.z)   # trục z cục bộ = hướng xuống bậc
	parent.add_child(root)
	var n: int = maxi(3, int(ceil(hgt / 0.2)))
	var rise: float = hgt / float(n)
	var run: float = 0.34
	var bark: StandardMaterial3D = O.tri_mat("log_bark", 1.2, Color(0.70, 0.62, 0.54))
	for k in range(n):
		# bậc k: mặt trên ở độ cao hgt - (k+1)*rise, nằm từ -0.25 (chui vào nền) ra tới (k+1)*run
		var y_top: float = hgt - float(k + 1) * rise + rise * 0.0
		if k == n - 1:
			break
		var z0: float = float(k) * run - 0.25 if k == 0 else float(k) * run
		var z1: float = float(k + 1) * run
		var size: Vector3 = Vector3(width, y_top + 0.08, z1 - z0)
		B.add_box(root, Vector3(0.0, (y_top - 0.08) * 0.5 + 0.04, (z0 + z1) * 0.5), size, _plank_mat(Vector3(width, 0.1, z1 - z0), (k * 3) % 4), false, true)
	# bậc trên cùng ngang mặt nền (thềm gỗ nhỏ) để mép nền không lộ khe
	B.add_box(root, Vector3(0.0, hgt - 0.03, -0.2), Vector3(width, 0.08, 0.5), _plank_mat(Vector3(width, 0.08, 0.5), 2), false, true)
	# dầm gỗ hai bên chạy chéo theo bậc
	var L: float = float(n - 1) * run
	for sx in [-width * 0.5 - 0.06, width * 0.5 + 0.06]:
		var beam: MeshInstance3D = B.add_box(root, Vector3(sx, hgt * 0.5, L * 0.5 - 0.1), Vector3(0.12, 0.16, sqrt(L * L + hgt * hgt) + 0.2), bark, false, true)
		beam.rotation.x = atan2(hgt, L)
		B.add_cyl(root, Vector3(sx, 0.3, L + 0.05), 0.06, 0.07, 0.6, bark, 6, false, true)
	# dốc va chạm ẩn
	var slope_len: float = sqrt((L + 0.3) * (L + 0.3) + hgt * hgt)
	var ramp: MeshInstance3D = B.add_box(root, Vector3(0.0, hgt * 0.5 - 0.1, (L + 0.3) * 0.5 - 0.15), Vector3(width, 0.2, slope_len), bark, true, false)
	ramp.rotation.x = atan2(hgt, L + 0.3)
	ramp.visible = false
