extends RefCounted
## Khu vực cho 4 nhiệm vụ phụ Chương 1 (02b.Nhiem_vu_phu_chuong_1.md):
##  - garan_house : nhà Garan (lò rèn tắt lửa, Toby nằm trên giường)            — SQ_01
##  - grove       : Khu Rừng Thiêng phía Tây Rừng Dawnlight, Đá Tâm Dương       — SQ_01
##  - well        : Giếng cổ bìa Nam Rừng Dawnlight + 3 manh mối               — SQ_02
##  - camp        : Trại cướp rừng Đông Nam                                    — SQ_02
##  - wagon       : Đoạn đường mòn phía Đông, xe hàng bị lật                     — SQ_03
## Cùng các đạo cụ thêm vào làng (mộ mới, quầy thuốc của Soren) và lối đi trong Rừng Dawnlight.

const B := preload("res://scripts/hd2d/ch1_builders.gd")


static func _mat(c: Color, rough: float = 0.9) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


static func _glow(c: Color, e: float) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = e
	return m


# Quest movement limits only. The shared landscape owns the perimeter.
static func _limits(parent: Node3D, rx: float, rz: float) -> void:
	# Leave room beyond each approach for collision radius, dash and old saves.
	rx += 2.25
	rz += 2.0
	var stone: StandardMaterial3D = _mat(Color(0.4, 0.4, 0.4))
	B.add_box(parent, Vector3(-rx + 1.2, 1.5, 0.0), Vector3(0.6, 4.0, rz * 2.0), stone, true, false).visible = false
	B.add_box(parent, Vector3(rx - 1.2, 1.5, 0.0), Vector3(0.6, 4.0, rz * 2.0), stone, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, -rz + 1.0), Vector3(rx * 2.0, 4.0, 0.6), stone, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, rz - 1.0), Vector3(rx * 2.0, 4.0, 0.6), stone, true, false).visible = false


static func _ground(_parent: Node3D, w: float, d: float, tint: Color) -> StandardMaterial3D:
	var m: StandardMaterial3D = B.make_mat("res://assets/hd2d/ground_moss.png", Vector3(w * 0.5, d * 0.5, 1.0), 0.96, tint)
	return m


# ==============================================================================
# NHÀ GARAN (nội thất nhỏ, ngoài phòng là màu đen)
# ==============================================================================
static func build_garan_house(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"lights": [], "toby": null, "toby_cover": null, "hearth_light": null}
	var floor_m: StandardMaterial3D = B.make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(2.6, 2.2, 1.0), 0.9, Color(0.78, 0.70, 0.62))
	var wall_m: StandardMaterial3D = B.make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.4, 1.2, 1.0), 0.94, Color(0.62, 0.58, 0.56))
	var wood_dk: StandardMaterial3D = B.make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.2, 1.0, 1.0), 0.86, Color(0.50, 0.40, 0.32))
	var quilt: StandardMaterial3D = B.make_mat("res://assets/hd2d/quilt_patchwork.png", Vector3(1.0, 1.0, 1.0), 0.94, Color(0.92, 0.88, 0.80))
	var iron: StandardMaterial3D = _mat(Color(0.22, 0.21, 0.24), 0.5)
	iron.metallic = 0.6

	B.add_box(parent, Vector3(0.0, -0.2, 0.0), Vector3(7.4, 0.4, 6.0), floor_m, true, true)
	B.add_box(parent, Vector3(0.0, 1.5, -3.0), Vector3(7.6, 3.0, 0.28), wall_m, true, true)
	B.add_box(parent, Vector3(-3.7, 1.5, 0.0), Vector3(0.28, 3.0, 6.2), wall_m, true, true)
	B.add_box(parent, Vector3(3.7, 1.5, 0.0), Vector3(0.28, 3.0, 6.2), wall_m, true, true)
	B.add_box(parent, Vector3(0.0, 0.16, 2.98), Vector3(7.4, 0.32, 0.26), wood_dk, true, false)

	# Giường gỗ của Toby (góc trái trong) + chăn vá
	B.add_box(parent, Vector3(-2.3, 0.28, -1.6), Vector3(1.3, 0.56, 2.3), wood_dk, true, true)
	B.add_box(parent, Vector3(-2.3, 0.62, -1.5), Vector3(1.15, 0.14, 2.0), quilt, false, true)
	B.add_box(parent, Vector3(-2.3, 0.66, -2.45), Vector3(0.9, 0.18, 0.4), _mat(Color(0.9, 0.88, 0.82)), false, true)
	B.add_box(parent, Vector3(-2.3, 0.75, -2.78), Vector3(1.3, 0.9, 0.1), wood_dk, false, true)
	# Toby nằm trên giường (sprite cậu bé nằm ngửa, đầu trên gối)
	var toby: Sprite3D = Sprite3D.new()
	toby.texture = load("res://assets/anim8/kid.png")
	toby.hframes = 12
	toby.vframes = 16
	toby.frame_coords = Vector2i(0, 0)
	toby.pixel_size = 0.03
	toby.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	toby.shaded = true
	toby.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	toby.modulate = Color(0.78, 0.82, 0.80) # da tái xám
	toby.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	toby.position = Vector3(-2.3, 0.72, -1.55)
	parent.add_child(toby)
	refs["toby"] = toby
	# Tấm vải trắng phủ (khi Toby đã mất)
	var cover: MeshInstance3D = B.add_box(parent, Vector3(-2.3, 0.78, -1.55), Vector3(1.05, 0.12, 1.9), _mat(Color(0.92, 0.92, 0.90)), false, true)
	cover.visible = false
	refs["toby_cover"] = cover

	# Ghế đẩu cạnh giường, chậu nước + khăn
	B.add_cyl(parent, Vector3(-1.2, 0.24, -0.9), 0.22, 0.22, 0.06, wood_dk, 10, false, true)
	for lx in [-0.12, 0.12]:
		B.add_box(parent, Vector3(-1.2 + lx, 0.11, -0.9), Vector3(0.05, 0.22, 0.05), wood_dk, false, false)
	B.add_cyl(parent, Vector3(-1.4, 0.07, -2.3), 0.24, 0.20, 0.14, _mat(Color(0.55, 0.48, 0.40)), 12, false, true)

	# Lò rèn nhỏ tắt lửa ở góc phải + đe sắt
	B.add_box(parent, Vector3(2.5, 0.6, -2.3), Vector3(1.6, 1.2, 1.0), wall_m, true, true)
	B.add_box(parent, Vector3(2.5, 1.9, -2.55), Vector3(0.7, 1.6, 0.5), wall_m, false, true)
	var ash: MeshInstance3D = B.add_box(parent, Vector3(2.5, 1.22, -2.2), Vector3(1.0, 0.06, 0.6), _mat(Color(0.20, 0.18, 0.18)), false, false)
	ash.name = "ash"
	B.add_prop_spr(parent, "res://assets/env/anvil.png", Vector3(1.6, 0.0, -0.8), 0.03, true)
	B.add_prop_spr(parent, "res://assets/env/weapon_rack.png", Vector3(3.1, 0.0, 0.4), 0.032, true)
	var hl: OmniLight3D = OmniLight3D.new()
	hl.light_color = Color(1.0, 0.55, 0.25)
	hl.light_energy = 0.0
	hl.omni_range = 5.0
	hl.position = Vector3(2.5, 1.5, -1.6)
	parent.add_child(hl)
	refs["hearth_light"] = hl

	# Một ngọn nến trên bàn cạnh giường = nguồn sáng chính (phòng tối, lò tắt)
	B.add_box(parent, Vector3(-0.6, 0.4, -2.4), Vector3(0.7, 0.8, 0.5), wood_dk, true, true)
	B.add_cyl(parent, Vector3(-0.6, 0.9, -2.4), 0.04, 0.045, 0.18, _mat(Color(0.85, 0.80, 0.68)), 8, false, false)
	var fl: OmniLight3D = OmniLight3D.new()
	fl.light_color = Color(1.0, 0.72, 0.40)
	fl.light_energy = 1.6
	fl.omni_range = 6.0
	fl.position = Vector3(-0.6, 1.2, -2.0)
	parent.add_child(fl)
	refs["lights"].append(fl)
	var fill: OmniLight3D = OmniLight3D.new()
	fill.light_color = Color(0.85, 0.78, 0.70)
	fill.light_energy = 0.9
	fill.omni_range = 8.0
	fill.position = Vector3(0.0, 2.4, 2.6)
	parent.add_child(fill)
	refs["lights"].append(fill)
	return refs


# ==============================================================================
# KHU RỪNG THIÊNG (Map_Dawnlight_Woods_Grove)
# ==============================================================================
static func build_grove(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"stone": null, "stone_light": null, "fireflies": [], "ground_mat": null, "big_tree": null, "warm_light": null}
	refs["ground_mat"] = _ground(parent, 30.0, 26.0, Color(0.46, 0.56, 0.36))
	_limits(parent, 12.5, 10.5)
	B.add_road(parent, Vector3(7.0, 0.02, 0.0), 9.0, 2.4, 0.0, Color(0.80, 0.74, 0.64))

	# Cổ thụ khổng lồ ở trung tâm
	# cây cổ thụ khổng lồ vẽ pixel art (tools/gen_ancient_tree.py): thân xoắn, hốc cây, rễ trồi, tán rộng, dây leo
	var big: Sprite3D = B.add_prop_spr(parent, "res://assets/hd2d/octo/ancient_tree.png", Vector3(-1.5, 0.0, -4.6), 0.022, true)
	if big != null:
		big.offset.y = float(big.texture.get_height()) * 0.5 - 6.0
	refs["big_tree"] = big
	# Hốc đá rêu phủ có rễ cổ thụ ôm quanh, giữa là hốc sáng ấm (pixel art: tools/gen_grove_shrine.py); va chạm hộp ẩn
	var rock_m: StandardMaterial3D = _mat(Color(0.42, 0.40, 0.36))
	B.add_box(parent, Vector3(-1.5, 0.25, -2.8), Vector3(1.4, 0.5, 0.9), rock_m, true, false).visible = false
	var shrine: Sprite3D = B.add_prop_spr(parent, "res://assets/hd2d/octo/grove_shrine.png", Vector3(-1.5, 0.0, -3.0), 0.016, true)
	if shrine != null:
		shrine.offset.y = float(shrine.texture.get_height()) * 0.5 - 2.0
	var stone: MeshInstance3D = MeshInstance3D.new()
	stone.mesh = B.make_crystal_mesh(0.16, 0.30, 0.20, 0.12, 6, 21)
	var sm: StandardMaterial3D = _glow(Color(1.0, 0.72, 0.28), 3.0)
	sm.albedo_color = Color(1.0, 0.85, 0.5)
	stone.material_override = sm
	stone.position = Vector3(-1.5, 0.5, -2.9)
	parent.add_child(stone)
	refs["stone"] = stone
	var sl: OmniLight3D = OmniLight3D.new()
	sl.light_color = Color(1.0, 0.76, 0.36)
	sl.light_energy = 2.0
	sl.omni_range = 7.0
	sl.position = Vector3(-1.5, 1.2, -2.2)
	parent.add_child(sl)
	refs["stone_light"] = sl
	# Ánh vàng ấm rợp khoảng trống
	var warm: OmniLight3D = OmniLight3D.new()
	warm.light_color = Color(1.0, 0.86, 0.55)
	warm.light_energy = 1.4
	warm.omni_range = 14.0
	warm.position = Vector3(0.0, 4.5, 1.0)
	parent.add_child(warm)
	refs["warm_light"] = warm
	# Đom đóm
	var ff_m: StandardMaterial3D = _glow(Color(1.0, 0.95, 0.5), 4.0)
	ff_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for i in range(26):
		var f: MeshInstance3D = MeshInstance3D.new()
		var sp: SphereMesh = SphereMesh.new()
		sp.radius = 0.035
		sp.height = 0.07
		sp.radial_segments = 6
		sp.rings = 3
		f.mesh = sp
		f.material_override = ff_m
		var base: Vector3 = Vector3(randf_range(-7.0, 6.0), randf_range(0.5, 2.6), randf_range(-7.0, 5.0))
		f.position = base
		parent.add_child(f)
		refs["fireflies"].append({"node": f, "base": base, "ph": randf() * TAU})
	# Bụi cây, nấm, hoa
	for i in range(14):
		var p: Vector3 = Vector3(randf_range(-9.0, 8.0), 0.0, randf_range(-8.0, 7.0))
		if p.distance_to(Vector3(-1.5, 0.0, -3.0)) < 3.0 or absf(p.z) < 1.6 and p.x > 2.0:
			continue
		var tp: String = ["res://assets/env/bush.png", "res://assets/env/fern.png", "res://assets/env/flower.png", "res://assets/env/mushroom.png"][i % 4]
		B.add_prop_spr(parent, tp, p, 0.03, true)
	return refs


# ==============================================================================
# GIẾNG CỔ BÌA NAM (Map_Dawnlight_Woods_EdgeWell)
# ==============================================================================
const WB := preload("res://scripts/hd2d/woods_big.gd")
const OT := preload("res://scripts/hd2d/octo_terrain.gd")
const LAKE_TRAIL := [Vector2(0,-9.2),Vector2(0,-7.4),Vector2(1.8,-4.6),
	Vector2(1.9,-1.6),Vector2(3.6,0.9),Vector2(7,0.3),Vector2(10,-1.6),
	Vector2(13,0.5),Vector2(16,2.2),Vector2(20,2.6),Vector2(23.5,1.2),
	Vector2(26,-1.4),Vector2(29,0.4),Vector2(31.2,0.5)]


static func _trail(parent: Node3D, points: Array, width: float = 2.45, level: float = 0.021) -> PackedVector2Array:
	var line := WB.smooth(points,0.35)
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/trail_path.gdshader")
	mat.set_shader_parameter("road_tex",preload("res://assets/hd2d/octo/gravel_path.png"))
	mat.set_shader_parameter("road_w",width)
	mat.set_shader_parameter("tint",Color(0.88,0.84,0.76))
	parent.add_child(WB.ribbon(line,width,level,mat))
	return line


static func _blossom(parent: Node3D, pos: Vector3, size: float) -> void:
	var tree := B.add_prop_spr(parent,"res://assets/hd2d/octo/dawn_cherry.png",pos,size)
	tree.offset.y = tree.texture.get_height()*0.49
	B._tag_tree(tree)
	var petals := CPUParticles3D.new()
	petals.amount = 34
	petals.lifetime = 5.0
	petals.preprocess = 3.0
	petals.position = pos+Vector3(0,4.3,0.6)
	petals.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	petals.emission_box_extents = Vector3(2.3,0.55,0.7)
	petals.direction = Vector3(1,-0.3,0.2)
	petals.gravity = Vector3(0,-0.34,0)
	petals.initial_velocity_min = 0.22
	petals.initial_velocity_max = 0.86
	petals.angular_velocity_max = 155.0
	var leaf := QuadMesh.new()
	leaf.size = Vector2(0.093,0.052)
	var pink := _glow(Color("ffb7ae"),0.16)
	pink.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	leaf.material = pink
	petals.mesh = leaf
	petals.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(petals)


static func _lakeside(parent: Node3D, line: PackedVector2Array) -> void:
	OT.valley_mist(parent,Vector3(18,0.52,-3.9),12.0)
	OT.sun_shaft(parent,Vector3(15.7,3.5,-2.7),3.1,9.0,0.21)
	OT.sun_shaft(parent,Vector3(-2.8,3.6,-1.4),2.2,9.0,0.17)
	# Frame the well, keep the north entry open and wrap the south bank.
	WB.rock_spur(parent,Vector3(-8.4,0,-4.9),5.5,4.5,1.28,812)
	WB.rock_spur(parent,Vector3(6.4,0,-4.9),5.1,3.4,1.04,835)
	WB.rock_spur(parent,Vector3(13.1,0,6.9),6.3,3.4,0.62,862)
	WB.rock_spur(parent,Vector3(20.1,0,7.5),7.8,4.0,0.72,895)
	WB.rock_spur(parent,Vector3(27.5,0,-5.4),6.1,3.2,1.09,911)
	var rail := OT.tri_mat("log_bark",1.2,Color("997558"))
	B._build_low_rail_segment(parent,Vector3(22.8,0,6.5),Vector3(26.4,0,4.6),rail)
	B._build_low_rail_segment(parent,Vector3(26.4,0,4.6),Vector3(30.8,0,3.3),rail)
	B._build_low_rail_segment(parent,Vector3(28.9,0,-4.5),Vector3(31.1,0,-2.25),rail)
	var pool := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(10,6)
	pool.mesh = plane
	pool.position = Vector3(18,0.025,-3.1)
	var lake := ShaderMaterial.new()
	lake.shader = preload("res://shaders/dawn_pool.gdshader")
	lake.set_shader_parameter("blossom",preload("res://assets/hd2d/octo/dawn_cherry.png"))
	pool.material_override = lake
	pool.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(pool)
	var bank := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	var hull := ConvexPolygonShape3D.new()
	var pts := PackedVector3Array()
	for i in range(24):
		var a := i*TAU/24.0
		for y in [-0.1,1.0]:
			pts.append(Vector3(4.88*cos(a),y,2.92*sin(a)))
	hull.points = pts
	shape.shape = hull
	bank.position = pool.position
	bank.add_child(shape)
	parent.add_child(bank)
	_blossom(parent,Vector3(18.6,0,-6.35),0.030)
	_blossom(parent,Vector3(-4.7,0,-3.8),0.024)
	var rng := RandomNumberGenerator.new()
	rng.seed = 119
	for i in range(31):
		var a := i*TAU/31.0
		var edge := Vector3(18+5.06*cos(a),0,-3.1+3.08*sin(a))
		if i%4 == 0:
			B.add_prop_spr(parent,"res://assets/env/rock2.png",edge,0.024,false)
		elif i%3 != 0:
			OT.clump(parent,edge,0.019)
	for x in [-10,-7,4,7,10,12,24,26,29,31]:
		OT.pine(parent,Vector3(x,0,rng.randf_range(-8.6,-6.8)),rng.randi_range(0,3),0.026)
	for p in [Vector2(8,6),Vector2(10,5.3),Vector2(24,6),Vector2(27,5),Vector2(29,7)]:
		OT.pine(parent,Vector3(p.x,0,p.y),rng.randi_range(0,3),0.023)
	# Two banks of wildflowers with a clear walking strip and sightline across the pool.
	for i in range(95):
		var j := rng.randi_range(7,line.size()-4)
		var dir := (line[j+1]-line[j-1]).normalized()
		var pt := line[j]+Vector2(-dir.y,dir.x)*rng.randf_range(1.36,2.65)*(-1 if i%2 else 1)
		if pt.x < 4 or ((pt-Vector2(18,-3.1))/Vector2(5.3,3.3)).length()<1.0 or WB.dist_to_line(pt,line)<1.25:
			continue
		var spot := Vector3(pt.x,0,pt.y)
		if i%3 == 0:
			OT.clump(parent,spot,0.019)
		else:
			B.add_prop_spr(parent,"res://assets/env/flower.png",spot,rng.randf_range(0.02,0.032),false)
	# A broken line of heel marks points to the hidden camp after the bend.
	var mud := _mat(Color("68503a"))
	for i in range(10,line.size()-3,3):
		if line[i].x < 23.0:
			continue
		var d := (line[i+1]-line[i-1]).normalized()
		var mark := line[i]+Vector2(-d.y,d.x)*(0.14 if i%2 else -0.14)
		var boot := B.add_box(parent,Vector3(mark.x,0.029,mark.y),Vector3(0.12,0.009,0.23),mud,false,false)
		boot.rotation.y = atan2(d.x,d.y)
	# A pair of weathered lantern posts at the water's edge.
	for x in [14.8,21.8]:
		B.build_lantern(parent,Vector3(x,0,0.26),true)


static func build_well(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"clues": {}, "ripple": null, "ground_mat": null}
	refs["ground_mat"] = _ground(parent, 30.0, 26.0, Color(0.34, 0.40, 0.32))
	var fence := Node3D.new()
	fence.position.x = 10.0
	parent.add_child(fence)
	_limits(fence,22.5,10.5)
	var line := _trail(parent,LAKE_TRAIL)
	_lakeside(parent,line)
	# Join the bend at the den to the south side of the well, below the rocky ridge.
	_trail(parent,[Vector2(-17.4,-1.2),Vector2(-14.0,-1.3),Vector2(-11.4,-1.0),
		Vector2(-8.0,0.1),Vector2(-5.1,0.2),Vector2(-2.7,1.5),Vector2(-1.2,2.0)],2.05,0.032)
	var w := Vector3(-1.0,0,-0.5)
	B.build_stone_well(parent,w,B._well_tex("coping",Color("abb19b")),true)
	# Bãi cỏ bị giẫm nát + dấu giày đinh (manh mối 1)
	var mud: StandardMaterial3D = _mat(Color(0.22, 0.18, 0.14))
	for i in range(9):
		var p: Vector3 = Vector3(1.2 + randf_range(-0.8, 1.6), 0.01, 1.4 + randf_range(-0.9, 1.2))
		var fp: MeshInstance3D = B.add_box(parent, p, Vector3(0.14, 0.02, 0.3), mud, false, false)
		fp.rotation.y = randf_range(-0.8, 0.8)
	B.add_box(parent, Vector3(1.6, 0.03, 1.9), Vector3(0.2, 0.06, 0.12), _mat(Color(0.62, 0.55, 0.46)), false, false) # giày vải nhỏ
	B.add_box(parent, Vector3(2.2, 0.03, 1.3), Vector3(0.35, 0.02, 0.22), _mat(Color(0.55, 0.38, 0.42)), false, false) # mảnh áo rách
	refs["clues"]["footprints"] = Vector3(1.8, 0.0, 1.6)
	# Vết cào bên thành giếng + dải ruy băng (manh mối 2)
	refs["clues"]["well_edge"] = w + Vector3(1.3, 0.0, 0.4)
	# Bức thư kẹt dưới hòn đá cạnh gốc cây (manh mối 3)
	B.add_prop_spr(parent, "res://assets/env/rock.png", Vector3(-4.6, 0.0, 2.4), 0.03, true)
	B.add_box(parent, Vector3(-4.2, 0.04, 2.7), Vector3(0.26, 0.02, 0.2), _glow(Color(0.95, 0.90, 0.72), 0.6), false, false)
	refs["clues"]["letter"] = Vector3(-4.2, 0.0, 2.7)
	# Cỏ dại, đá
	for i in range(10):
		var p2: Vector3 = Vector3(randf_range(-9.0, 9.0), 0.0, randf_range(-7.0, 7.0))
		if p2.distance_to(w) < 2.6 or WB.dist_to_line(Vector2(p2.x,p2.z),line)<1.6 or p2.distance_to(Vector3(-4.2,0,2.7))<1.4 or p2.distance_to(Vector3(1.8,0,1.6))<1.6:
			continue
		B.add_prop_spr(parent, ["res://assets/env/fern.png", "res://assets/env/rock2.png", "res://assets/env/thorns.png"][i % 3], p2, 0.03, true)
	return refs


# ==============================================================================
# TRẠI CƯỚP RỪNG ĐÔNG NAM (Map_Dawnlight_Woods_BanditCamp)
# ==============================================================================
# Hand-placed silhouettes behind the tents. Low growth is batched per texture.
static func _camp_edge(parent: Node3D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 121
	for pt in [Vector2(-11,-9.4),Vector2(-9,-9.6),Vector2(-6,-8.8),Vector2(-3.4,-10),
			Vector2(1,-8.8),Vector2(3,-10.5),Vector2(6.8,-9),Vector2(10.2,-9.8),
			Vector2(11.5,-3.6),Vector2(9.7,-2),Vector2(11.6,2.8),Vector2(-10.8,5.5)]:
		OT.pine(parent,Vector3(pt.x,0,pt.y),rng.randi_range(0,3),rng.randf_range(0.016,0.026))
	for prop in [["cart",-7.1,-4.3,0.033],["crates",-8.6,-3.6,0.021],["hay",-6.2,-3.3,0.017],
			["stump",7.3,-3.9,0.048],["log",8.3,-4.3,0.043],["log",8.1,-3.7,0.036],
			["fence",-5.0,-6.7,0.046],["fence",-2.9,-6.8,0.046],["fence",-0.8,-6.7,0.046],
			["fence",3.4,-6.4,0.043],["fence",5.3,-6.6,0.043],["fence",7.2,-6.5,0.043]]:
		B.add_prop_spr(parent,"res://assets/env/%s.png"%prop[0],Vector3(prop[1],0,prop[2]),prop[3])
	OT.valley_mist(parent,Vector3(1.6,0.84,-7.2),16.0)
	OT.sun_shaft(parent,Vector3(-5.4,3.2,-5.3),1.7,8.0,0.10)
	var batches := {}
	for anchor in [Vector2(-10,-5),Vector2(-6,-7.8),Vector2(-2,-8),Vector2(3,-8),Vector2(8,-7.7),
			Vector2(10,-4),Vector2(9,4),Vector2(7,7),Vector2(3,8),
			Vector2(-2,8),Vector2(-7,7),Vector2(-10,5)]:
		for i in range(16):
			var pt: Vector2 = anchor + Vector2.from_angle(rng.randf()*TAU)*rng.randf_range(0.1,1.7)
			var kind: String = ["rock","bush","rock2","fern","mushroom","fern","flower","tuft_day0"][mini(i,7)]
			var px := rng.randf_range(0.025,0.041)
			if not batches.has(kind):
				batches[kind] = []
			batches[kind].append(Vector3(pt.x,px,pt.y))
	for key in batches:
		var tex: Texture2D = load("res://assets/env/%s.png"%key)
		var mat := StandardMaterial3D.new()
		mat.albedo_texture = tex
		mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		var quad := QuadMesh.new()
		quad.material = mat
		var batch := MultiMesh.new()
		batch.transform_format = MultiMesh.TRANSFORM_3D
		batch.mesh = quad
		batch.instance_count = batches[key].size()
		for i in range(batch.instance_count):
			var p: Vector3 = batches[key][i]
			var size := Vector3(tex.get_width()*p.y,tex.get_height()*p.y,1)
			batch.set_instance_transform(i,Transform3D(Basis.IDENTITY.scaled(size),Vector3(p.x,size.y*0.46,p.z)))
		var group := MultiMeshInstance3D.new()
		group.multimesh = batch
		group.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(group)


static func build_camp(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"fire_light": null, "chest": null}
	_ground(parent, 30.0, 26.0, Color(0.40, 0.40, 0.30))
	_limits(parent, 12.5, 10.5)
	_trail(parent,[Vector2(-11.2,0.5),Vector2(-9.7,0.5),Vector2(-7.3,1.6),Vector2(-4.2,0.9),Vector2(-1.5,0.2)])
	_camp_edge(parent)
	WB.rock_spur(parent,Vector3(-10.2,0,-6.9),3.8,3.3,1.04,945)
	WB.rock_spur(parent,Vector3(10.8,0,-6.6),3.4,4.2,1.25,981)
	WB.rock_spur(parent,Vector3(9.2,0,6.3),5.1,3.4,0.74,996)
	var rails := OT.tri_mat("log_bark",1.2,Color("937b63"))
	B._build_low_rail_segment(parent,Vector3(10.3,0,-4.9),Vector3(10.1,0,-1.5),rails)
	B._build_low_rail_segment(parent,Vector3(10.1,0,2.5),Vector3(10.0,0,5.4),rails)
	_trail(parent,[Vector2(11.4,.5),Vector2(8,.5),Vector2(6,-.6),Vector2(3,-.7)],1.9,.035)
	B._build_low_rail_segment(parent,Vector3(-11.5,0,4.1),Vector3(-7.0,0,7.2),rails)
	B._build_low_rail_segment(parent,Vector3(-7.0,0,7.2),Vector3(-2.8,0,7.5),rails)
	# Lều vải bạt chắp vá vẽ pixel art (tools/gen_camp_props.py); va chạm hộp ẩn như cũ
	var canvas: StandardMaterial3D = _mat(Color(0.52, 0.42, 0.30))
	for t in [[Vector3(-2.5, 0.0, -4.5), "tent_a"], [Vector3(3.0, 0.0, -4.0), "tent_b"], [Vector3(5.2, 0.0, 1.5), "tent_a"]]:
		var tsp: Sprite3D = B.add_prop_spr(parent, "res://assets/hd2d/octo/%s.png" % t[1], t[0], 0.026, true)
		if tsp != null:
			tsp.offset.y = float(tsp.texture.get_height()) * 0.5 - 6.0
		B.add_box(parent, (t[0] as Vector3) + Vector3(0.0, 0.9, 0.0), Vector3(2.2, 1.6, 2.0), canvas, true, false).visible = false
	# Lửa trại
	var fire: Vector3 = Vector3(0.5, 0.0, 0.0)
	B.add_prop_spr(parent, "res://assets/env/campfire.png", fire, 0.03, false)
	var fl: OmniLight3D = OmniLight3D.new()
	fl.light_color = Color(1.0, 0.6, 0.28)
	fl.light_energy = 2.2
	fl.omni_range = 9.0
	fl.position = fire + Vector3(0.0, 1.0, 0.0)
	parent.add_child(fl)
	refs["fire_light"] = fl
	for i in range(3):
		var a: float = float(i) / 3.0 * TAU + 0.4
		B.add_prop_spr(parent, "res://assets/env/log.png", fire + Vector3(cos(a) * 1.6, 0.0, sin(a) * 1.3), 0.03, true)
	B.add_prop_spr(parent, "res://assets/env/crates.png", Vector3(-5.0, 0.0, -1.5), 0.032, true)
	B.add_prop_spr(parent, "res://assets/env/hay.png", Vector3(-4.0, 0.0, 3.4), 0.03, true)
	B.add_prop_spr(parent, "res://assets/env/weapon_rack.png", Vector3(0.6, 0.0, -5.2), 0.032, true)
	# Rương chiến lợi phẩm của Vane
	var chest_m: StandardMaterial3D = B.make_mat("res://assets/hd2d/wood_carved.png", Vector3(1, 1, 1), 0.85, Color(0.62, 0.46, 0.30))
	B.add_box(parent, Vector3(3.0, 0.3, -2.2), Vector3(0.9, 0.6, 0.6), chest_m, true, false).visible = false
	var chest: Sprite3D = B.add_prop_spr(parent, "res://assets/hd2d/octo/loot_chest.png", Vector3(3.0, 0.0, -2.0), 0.014, true)
	if chest != null:
		chest.offset.y = float(chest.texture.get_height()) * 0.5 - 4.0
	refs["chest"] = chest
	return refs


# ==============================================================================
# ĐƯỜNG MÒN PHÍA ĐÔNG — XE HÀNG BỊ LẬT (Map_Dawnlight_Woods_OverturnedWagon)
# ==============================================================================
static func build_wagon(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"sacks": []}
	_ground(parent, 30.0, 26.0, Color(0.42, 0.48, 0.34))
	_limits(parent, 12.5, 10.5)
	B.add_road(parent, Vector3(0.0, 0.02, 0.0), 22.0, 2.8, 0.0, Color(0.78, 0.70, 0.58))
	B.add_road(parent, Vector3(0.0, 0.028, 4.7), 9.6, 2.0, 90.0, Color(0.70, 0.64, 0.56))
	# Xe gỗ gãy trục, lật nghiêng bên vệ đường
	var wagon: Sprite3D = B.add_prop_spr(parent, "res://assets/env/wagon.png", Vector3(1.6, 0.0, -1.9), 0.036, true)
	if wagon != null:
		wagon.rotation_degrees = Vector3(0.0, 0.0, -18.0)
	var wood: StandardMaterial3D = _mat(Color(0.40, 0.30, 0.22))
	var wheel: MeshInstance3D = B.add_cyl(parent, Vector3(3.6, 0.07, -0.6), 0.5, 0.5, 0.08, wood, 14, false, true)
	wheel.rotation_degrees = Vector3(0.0, 0.0, 0.0)
	B.add_box(parent, Vector3(-0.3, 0.06, -1.0), Vector3(1.6, 0.1, 0.12), wood, false, true).rotation.y = 0.5
	# 3 bao hạt giống bằng vải bố mang gia huy nhà Vance (bao thứ 3 bị rách, lúa đổ ra) — v1.03k vẽ chi tiết
	var sack_pos: Array[Vector3] = [Vector3(-0.6, 0.0, 0.9), Vector3(0.2, 0.0, 1.4), Vector3(-1.4, 0.0, 1.6)]
	var yaws: Array[float] = [0.25, -0.35, 0.1]
	for i in range(3):
		var sk: Node3D = _grain_sack(parent, sack_pos[i], yaws[i], i == 2)
		refs["sacks"].append(sk)
	# Reserve the central crossing, both wolf spawns, the chest and refugees.
	for at in [Vector3(-9,0,-7), Vector3(-4,0,-7.4), Vector3(3,0,-7.5), Vector3(9,0,5), Vector3(-8,0,6)]:
		B.add_prop_spr(parent,"res://assets/env/fern.png",at,0.032,true)
	# Parallel wheel ruts, with the broken axle and wheel on the shoulder.
	for x in [-0.59,0.59]:
		B.add_road(parent,Vector3(x,0.035,5.6),5.5,0.15,90.0,Color(0.46,0.38,0.28))
	return refs


# ==============================================================================
# THÊM VÀO LÀNG: mộ mới đắp, quầy thuốc của Soren, chòi gác lão Mort dùng nhà mồ có sẵn
# ==============================================================================
static func add_village_props(village: Node3D) -> Dictionary:
	var refs: Dictionary = {"fresh_grave": null, "soren_stall": null, "lantern_light": null}
	var dirt: StandardMaterial3D = B.make_mat("res://assets/hd2d/soil_garden.png", Vector3(1, 1, 1), 0.96, Color(0.55, 0.45, 0.36))
	# Mộ mới đắp đất trong nghĩa trang (phía trước dãy bia)
	var g: Node3D = Node3D.new()
	g.position = B.GRAVEYARD + Vector3(-1.85, 0.0, 1.8)
	village.add_child(g)
	var mound: MeshInstance3D = B.add_box(g, Vector3(0.0, 0.12, 0.0), Vector3(0.9, 0.24, 1.7), dirt, false, true)
	mound.scale = Vector3(1.0, 1.0, 1.0)
	B.add_box(g, Vector3(0.0, 0.32, -0.95), Vector3(0.08, 0.64, 0.08), _mat(Color(0.42, 0.32, 0.24)), false, true)
	B.add_box(g, Vector3(0.0, 0.5, -0.95), Vector3(0.4, 0.08, 0.08), _mat(Color(0.42, 0.32, 0.24)), false, true)
	refs["fresh_grave"] = g
	# Quầy thuốc nhỏ của dược sĩ Soren (bàn gỗ, lọ thuốc, bó thảo mộc treo)
	var s: Node3D = Node3D.new()
	s.position = Vector3(-9.2, 0.0, 2.9)
	village.add_child(s)
	var wood: StandardMaterial3D = B.make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1, 1, 1), 0.88, Color(0.62, 0.48, 0.34))
	B.add_box(s, Vector3(0.0, 0.45, 0.0), Vector3(1.8, 0.9, 0.7), wood, true, true)
	for i in range(5):
		var c: Color = [Color(0.45, 0.75, 0.45), Color(0.80, 0.30, 0.30), Color(0.40, 0.55, 0.85), Color(0.85, 0.75, 0.35), Color(0.55, 0.40, 0.70)][i]
		var jar: MeshInstance3D = B.add_cyl(s, Vector3(-0.7 + i * 0.35, 1.02, randf_range(-0.12, 0.12)), 0.07, 0.08, 0.2, _glow(c, 0.35), 8, false, true)
		jar.name = "jar%d" % i
	for sx in [-0.85, 0.85]:
		B.add_box(s, Vector3(sx, 1.2, -0.3), Vector3(0.08, 1.5, 0.08), wood, false, true)
	B.add_box(s, Vector3(0.0, 1.95, -0.3), Vector3(1.9, 0.1, 0.5), _mat(Color(0.30, 0.42, 0.30)), false, true)
	var hs: Sprite3D = Sprite3D.new()
	hs.texture = load("res://assets/hd2d/hanging_herbs.png")
	hs.pixel_size = 0.006
	hs.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	hs.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	hs.position = Vector3(0.0, 1.62, -0.3)
	s.add_child(hs)
	refs["soren_stall"] = s
	return refs


## Lối đi trong Rừng Dawnlight dẫn tới các khu nhiệm vụ phụ (Tây: Rừng Thiêng, Nam: Giếng cổ, Bắc: đường mòn Đông)
static func add_woods_paths(woods: Node3D) -> Dictionary:
	var refs: Dictionary = {"rot_nodes": [], "heal_herbs": []}
	B.add_road(woods, Vector3(-9.0, 0.02, 0.0), 6.5, 1.8, 0.0, Color(0.70, 0.64, 0.54))
	B.add_road(woods, Vector3(0.0, 0.02, 7.6), 5.0, 1.8, 90.0, Color(0.70, 0.64, 0.54))
	B.add_road(woods, Vector3(7.5, 0.02, -7.4), 5.0, 1.8, 90.0, Color(0.70, 0.64, 0.54))
	# Biển chỉ đường
	B.add_prop_spr(woods, "res://assets/env/sign.png", Vector3(-10.4, 0.0, 1.6), 0.03, true)
	B.add_prop_spr(woods, "res://assets/env/sign.png", Vector3(1.4, 0.0, 8.6), 0.03, true)
	B.add_prop_spr(woods, "res://assets/env/sign.png", Vector3(9.0, 0.0, -8.4), 0.03, true)
	# Cỏ hồi máu (mọc lại mỗi ngày khi rừng còn xanh)
	# v1.02: người dùng bảo bỏ các cây cỏ xanh phát sáng này khỏi rừng -> không đặt cây nào nữa
	for p in []:
		var hn: Node3D = Node3D.new()
		hn.position = p
		woods.add_child(hn)
		var spr: Sprite3D = B.add_prop_spr(hn, "res://assets/env/fern.png", Vector3.ZERO, 0.024, false, Color(0.7, 1.3, 0.7))
		var hl: OmniLight3D = OmniLight3D.new()
		hl.light_color = Color(0.5, 1.0, 0.5)
		hl.light_energy = 0.8
		hl.omni_range = 2.6
		hl.position = Vector3(0.0, 0.5, 0.0)
		hn.add_child(hl)
		refs["heal_herbs"].append(hn)
	return refs


## Bao vải bố đựng lúa: thân phình, đáy bẹt, cổ thắt dây thừng, túm vải trên miệng; gia huy Vance in mực đỏ.
## Bao rách: xẹp xuống, miệng toác lởm chởm, lúa lộ ra và đổ thành đống trước bao.
static func _grain_sack(parent: Node3D, pos: Vector3, yaw: float, torn: bool) -> Node3D:
	var sk := Node3D.new()
	sk.position = pos
	sk.rotation.y = yaw
	parent.add_child(sk)
	var burlap := B.make_mat("res://assets/hd2d/sacks/burlap.png", Vector3(1.8, 1.6, 1), 0.97, Color(0.92, 0.90, 0.86))
	burlap.cull_mode = BaseMaterial3D.CULL_DISABLED
	var grain_m := B.make_mat("res://assets/hd2d/sacks/grain.png", Vector3(2, 2, 1), 0.9, Color(0.78, 0.72, 0.62))
	var rope_m := B.make_mat("res://assets/hd2d/well/rope.png", Vector3(1, 1, 1), 0.95, Color(0.62, 0.52, 0.40))
	var h: float = 0.40 if torn else 0.66
	var r: float = 0.34 if torn else 0.27
	# hồ sơ (t, hệ số bán kính) từ đáy lên miệng
	var prof: Array = [[0.0, 0.80], [0.04, 0.96], [0.25, 1.0], [0.5, 0.97], [0.7, 0.84], [0.82, 0.58], [0.87, 0.36], [0.91, 0.36], [0.96, 0.52], [1.0, 0.40]]
	if torn:
		prof = [[0.0, 0.86], [0.05, 1.0], [0.35, 1.04], [0.65, 0.96], [0.88, 0.80], [1.0, 0.78]]
	var segs := 18
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var rings: Array = []
	for k in prof.size():
		var t: float = prof[k][0]
		var ring: Array = []
		for j in segs + 1:
			var a: float = TAU * float(j) / float(segs)
			var lump: float = 1.0 + 0.06 * sin(a * 3.0 + t * 7.0) + 0.035 * sin(a * 5.0 + 1.3)
			var rr: float = r * float(prof[k][1]) * lump
			var y: float = t * h
			if torn and k == prof.size() - 1:
				y -= 0.07 * absf(sin(a * 4.0 + 0.6)) + 0.03 * absf(sin(a * 9.0))   # mép rách lởm chởm
			ring.append([Vector3(cos(a) * rr, y, sin(a) * rr), Vector2(float(j) / float(segs) * 2.0, 1.0 - t)])
		rings.append(ring)
	for k in rings.size() - 1:
		for j in segs:
			var a0 = rings[k][j]
			var a1 = rings[k][j + 1]
			var b0 = rings[k + 1][j]
			var b1 = rings[k + 1][j + 1]
			for v in [a0, a1, b1, a0, b1, b0]:
				st.set_uv(v[1])
				st.add_vertex(v[0])
	st.generate_normals()
	var body := MeshInstance3D.new()
	body.mesh = st.commit()
	body.material_override = burlap
	sk.add_child(body)
	# đáy bẹt
	var base := B.add_cyl(sk, Vector3(0.0, 0.01, 0.0), r * 0.82, r * 0.82, 0.02, burlap, segs, false, false)
	base.name = "base"
	if torn:
		# lúa trong miệng bao + đống lúa đổ ra phía trước
		B.add_cyl(sk, Vector3(0.0, h - 0.07, 0.0), r * 0.70, r * 0.74, 0.04, grain_m, 14, false, false)
		for gp in [[Vector3(0.0, 0.07, r + 0.14), 0.24, 0.14], [Vector3(0.18, 0.04, r + 0.30), 0.14, 0.08], [Vector3(-0.16, 0.03, r + 0.26), 0.10, 0.06]]:
			var pile := B.add_cyl(sk, gp[0], 0.015, gp[1], gp[2], grain_m, 12, false, false)
			pile.scale = Vector3(1.0, 1.0, 0.75)
		# vạt vải rách rủ xuống
		var flap := B.add_box(sk, Vector3(0.05, h - 0.05, r * 0.78), Vector3(0.20, 0.14, 0.01), burlap, false, false)
		flap.rotation.x = 0.7
	else:
		# dây thừng buộc cổ bao + 2 đầu dây thả
		var neck_y: float = 0.89 * h
		var tie := B.add_cyl(sk, Vector3(0.0, neck_y, 0.0), r * 0.44, r * 0.44, 0.05, rope_m, 12, false, false)
		tie.name = "tie"
		for e in [-1.0, 1.0]:
			var end := B.add_cyl(sk, Vector3(r * 0.40 * e, neck_y - 0.07, r * 0.25), 0.012, 0.012, 0.14, rope_m, 5, false, false)
			end.rotation.z = 0.35 * e
	# gia huy Vance in trên mặt trước (ốp theo chỗ phình nhất)
	var crest := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(0.24, 0.24) if not torn else Vector2(0.22, 0.22)
	crest.mesh = qm
	var cm := B.make_mat("res://assets/hd2d/sacks/crest.png", Vector3(1, 1, 1), 0.95, Color.WHITE)
	cm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	cm.alpha_scissor_threshold = 0.4
	crest.material_override = cm
	crest.position = Vector3(0.0, h * (0.38 if not torn else 0.42), r * 1.0 + 0.012)
	crest.rotation.x = -0.05
	sk.add_child(crest)
	return sk


# A single coloured mesh per sign or display. The timber fixtures carry collision.
static func _trade_emblem(st: SurfaceTool, p: Vector3, blade: bool, tint: Color) -> void:
	var gold := Color("ebbd65")
	if blade:
		B._window_part(st,p+Vector3(0,0.09,0),Vector3(0.118,0.56,0.06),Color("c6d6dc"))
		B._window_part(st,p+Vector3(-0.032,0.11,0.035),Vector3(0.02,0.52,0.015),Color("fff3cf"))
		B._window_part(st,p+Vector3(0,0.4,0),Vector3(0.055,0.08,0.055),Color("e8efef"))
		B._window_part(st,p+Vector3(0,-0.2,0),Vector3(0.42,0.07,0.1),gold)
		B._window_part(st,p+Vector3(0,-0.31,0),Vector3(0.08,0.19,0.08),Color("a56842"))
		B._window_part(st,p+Vector3(0,-0.42,0),Vector3(0.13,0.08,0.09),gold)
	else:
		B._window_part(st,p,Vector3(0.45,0.64,0.08),tint)
		B._window_part(st,p+Vector3(0,0.19,0),Vector3(0.71,0.23,0.1),tint)
		B._window_part(st,p+Vector3(0,0.29,0.054),Vector3(0.19,0.11,0.03),Color("352731"))
		for y in [-0.28,-0.07]:
			B._window_part(st,p+Vector3(0,y,0.05),Vector3(0.47,0.043,0.04),gold)
		for y in [0.03,0.14]:
			B._window_part(st,p+Vector3(0,y,0.05),Vector3(0.04,0.04,0.04),gold)


static func build_trade_room(root: Node3D, village: Node3D, shop_x: float, blade: bool) -> Dictionary:
	var dye := Color("852f2a") if blade else Color("226164")
	var sign_mesh := SurfaceTool.new()
	sign_mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
	B._window_part(sign_mesh,Vector3(0,2.04,0),Vector3(1.04,1.29,0.14),Color("50331d"))
	B._window_part(sign_mesh,Vector3(0,2.04,0.078),Vector3(0.92,1.17,0.04),dye)
	for y in [1.51,2.57]:
		B._window_part(sign_mesh,Vector3(0,y,0.11),Vector3(0.91,0.035,0.03),Color("efbd6f"))
	_trade_emblem(sign_mesh,Vector3(0,2.04,0.14),blade,Color("f3dfae"))
	B._yard_mesh(village,Vector3(shop_x+1.43,0,23.99),sign_mesh,"GuildSign")
	var plank := B.make_mat("res://assets/hd2d/wood_plank_floor.png",Vector3(3,2,1),0.88,Color("d9b58f"))
	var wall := B.make_mat("res://assets/hd2d/wall_stone.png" if blade else "res://assets/hd2d/wall_timber.png",Vector3(3,1,1),0.9)
	var oak := B.make_mat("res://assets/hd2d/wood_carved.png",Vector3.ONE,0.9,Color("be8964"))
	var rug := B.make_mat("res://assets/hd2d/carpet_ornate.png",Vector3.ONE,0.95,dye.lightened(0.26))
	B.add_box(root,Vector3(0,-0.15,0),Vector3(8.4,0.3,6.6),plank)
	B.add_box(root,Vector3(0,1.65,-3.25),Vector3(8.5,3.3,0.24),wall)
	B.add_box(root,Vector3(0,0.14,3.25),Vector3(8.4,0.28,0.22),oak)
	B.add_box(root,Vector3(0,0.012,1.25),Vector3(2.53,0.022,3.55),rug,false,false)
	B.add_box(root,Vector3(0,0.36,-0.87),Vector3(4.76,0.72,0.73),oak)
	B.add_box(root,Vector3(0,0.75,-0.87),Vector3(4.91,0.09,0.87),plank,false)
	var fixtures := SurfaceTool.new()
	fixtures.begin(Mesh.PRIMITIVE_TRIANGLES)
	for side in [-1,1]:
		B.add_box(root,Vector3(4.16*side,1.62,0),Vector3(0.21,3.24,6.6),wall)
		B.add_box(root,Vector3(3.2*side,0.58,-1.27),Vector3(1.53,1.16,2.41),oak)
		B.add_box(root,Vector3(3.44*side,0.34,1.4),Vector3(1.05,0.68,1.78),oak)
		B.add_box(root,Vector3(2.25*side,1.65,-3.01),Vector3(0.2,3.3,0.23),oak,false)
		var light := OmniLight3D.new()
		light.position = Vector3(2.28*side,2.15,-1.65)
		light.light_color = Color("ffcd8a")
		light.light_energy = 1.75
		light.omni_range = 5.5
		root.add_child(light)
		B.add_box(root,Vector3(2.25*side,2.1,-2.8),Vector3(0.23,0.41,0.23),_mat(Color("ffdc8b")),false)
		for y in [1.87,2.33]:
			B._window_part(fixtures,Vector3(2.25*side,y,-2.8),Vector3(0.32,0.07,0.32),Color("503735"))
		for j in range(5):
			var p := Vector3(3.44*side,0.75+j*0.122,1.36)
			B._window_part(fixtures,p,Vector3(0.82-j*0.06,0.108,0.61),Color("777983") if blade else [dye,Color("e5c891"),Color("843f59")][j%3])
		for i in range(3):
			var p := Vector3(3.22*side,1.17,-2.02+i*0.65)
			if blade:
				B._window_part(fixtures,p+Vector3.UP*0.11,Vector3(1.08,0.2,0.21),Color("71553c"))
				B._window_part(fixtures,p+Vector3.UP*0.11,Vector3(0.72,0.11,0.25),Color("48404a"))
			else:
				B._window_part(fixtures,p+Vector3.UP*0.15,Vector3(1.21,0.29,0.36),[dye,Color("953d38"),Color("bd913d")][i])
				B._window_part(fixtures,p+Vector3.UP*0.15,Vector3(0.11,0.31,0.38),Color("f3cd94"))
	# A whetstone and empty scabbards, or a tailor's wooden dress form.
	if blade:
		var wheel := MeshInstance3D.new()
		var stone := CylinderMesh.new()
		stone.top_radius = 0.46
		stone.bottom_radius = 0.46
		stone.height = 0.26
		stone.radial_segments = 16
		wheel.mesh = stone
		wheel.material_override = _mat(Color("969089"))
		wheel.rotation.x = PI*0.5
		wheel.position = Vector3(-3.44,1.22,1.35)
		root.add_child(wheel)
		B._window_part(fixtures,Vector3(-3.44,1.21,1.37),Vector3(0.16,0.16,0.81),Color("53413a"))
		for j in range(4):
			var x := 3.14+0.21*j
			B._window_part(fixtures,Vector3(x,1.39,1.49),Vector3(0.14,1.28-0.14*(j%2),0.14),Color("533128"))
			B._window_part(fixtures,Vector3(x,2.02-0.07*(j%2),1.49),Vector3(0.18,0.12,0.17),Color("d9ab5e"))
	else:
		B._window_part(fixtures,Vector3(3.44,1.33,1.4),Vector3(0.11,1.41,0.11),Color("995832"))
		for j in range(8):
			var width: float = [0.61,0.53,0.45,0.47,0.55,0.65,0.74,0.24][j]
			B._window_part(fixtures,Vector3(3.44,1.39+j*0.109,1.4),Vector3(width,0.11,0.35),Color("c79862") if j!=2 else Color("784b31"))
		for j in range(5):
			var x := -3.84+j*0.2
			B._window_part(fixtures,Vector3(x,1.44,1.59),Vector3(0.12,0.33,0.12),Color("dfb17e"))
			B._window_part(fixtures,Vector3(x,1.44,1.59),Vector3(0.18,0.22,0.18),[dye,Color("d59a52"),Color("96364d")][j%3])
	for y in [1.28,2.69]:
		B._window_part(fixtures,Vector3(0,y,-2.97),Vector3(4.45,0.13,0.24),Color("614131"))
	for i in range(3):
		var p := Vector3((i-1)*1.22,2,-2.89)
		B._window_part(fixtures,p,Vector3(1,1.28,0.11),Color("382b2a"))
		_trade_emblem(fixtures,p+Vector3.BACK*0.11,blade,[dye,Color("973942"),Color("434f8d")][i])
	for i in range(5):
		B._window_part(fixtures,Vector3(i*0.9-1.8,0.37,-0.49),Vector3(0.79,0.55,0.05),Color("6d4227"))
		B._window_part(fixtures,Vector3(i*0.9-1.8,0.44,-0.435),Vector3(0.15,0.06,0.08),Color("d19b49"))
	B._window_part(fixtures,Vector3(-1.71,0.835,-0.83),Vector3(0.54,0.072,0.36),Color("f4d7a2"))
	B._yard_mesh(root,Vector3.ZERO,fixtures,"ShopDetails")
	return {}
