extends RefCounted
## 3D HD-2D Zone Builders for Chapter 1 (MQ_01_ROTTING_PRAYER)
## - Map_Church_Backroom: 1:1 human-scaled Church Backroom diorama + soft sunbeam (connected to Church Main Hall!)
## - Map_Church_Interior: Full rich Church Main Hall (Gian chính Nhà Thờ) with pews, stained glass, altar & night blood trail
## - Map_Village_Peacehaven: Circular Peacehaven map with 100% STRAIGHT compact Octopath II houses, spacious gardens,
##   red-canopy stalls, glowing timber palisade & barrier dome, ZERO stuck colliders
## - Map_Church_Crypt: Subterranean basalt crypt with Barrier Crystal, sacrifice altar & blood-stained diary
## - Map_Dawnlight_Woods: Misty forest west of Peacehaven with 3 Sun Herbs & fallen watchtower patrol soldier


const CHURCH_FRONT := Vector3(-14.6,0.0,-15.4)
const GRAVEYARD := Vector3(15.0, 0.0, -26.65)
const VILLAGE_BENCHES := [
	Vector2(-3.4,-2.1),Vector2(14,27),Vector2(39,3),Vector2(24,-9),
	Vector2(17.35,-8.05),Vector2(-21.28,9.93),Vector2(7.2,24.4),Vector2(31.7,8.0),
	Vector2(-2.65,-16.45),Vector2(41.85,-9.15)
]
const HOUSE_SCALE: float = 1.4

# Reuse the original grain and mortar patterns across all instances of a material.
static var _relief_maps: Dictionary = {}


static func surface_detail(mat: StandardMaterial3D, strength: float) -> void:
	var tex := mat.albedo_texture
	if tex == null:
		return
	var key := tex.resource_path
	if key.is_empty():
		return
	if not _relief_maps.has(key):
		var img := tex.get_image()
		if img == null or (img.is_compressed() and img.decompress() != OK):
			return
		img.clear_mipmaps()
		if maxi(img.get_width(), img.get_height()) > 256:
			var ratio := 256.0 / maxi(img.get_width(), img.get_height())
			img.resize(maxi(1, roundi(img.get_width()*ratio)), maxi(1, roundi(img.get_height()*ratio)))
		img.convert(Image.FORMAT_L8)
		img.bump_map_to_normal_map(1.8)
		img.generate_mipmaps()
		_relief_maps[key] = ImageTexture.create_from_image(img)
	mat.normal_enabled = true
	mat.normal_texture = _relief_maps[key]
	mat.normal_scale = strength


static func make_mat(tex_path: String, uv_scale: Vector3 = Vector3(1, 1, 1), roughness: float = 0.88, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	if tex_path != "" and ResourceLoader.exists(tex_path):
		mat.albedo_texture = load(tex_path)
		for prefix in ["wall_", "roof_", "wood_", "door_", "gable_", "cobble", "ground_", "stone", "soil_", "carpet_"]:
			if tex_path.get_file().begins_with(prefix):
				surface_detail(mat, 0.42 if roughness > 0.8 else 0.25)
				break
	mat.albedo_color = tint
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.uv1_scale = uv_scale
	mat.roughness = roughness
	return mat


static func add_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, with_collider: bool = true, shadow: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	if with_collider:
		var sb: StaticBody3D = StaticBody3D.new()
		var cs: CollisionShape3D = CollisionShape3D.new()
		var bs: BoxShape3D = BoxShape3D.new()
		bs.size = size
		cs.shape = bs
		sb.add_child(cs)
		mi.add_child(sb)
	return mi


static func add_road(parent: Node3D, center: Vector3, length: float, width: float, yaw_deg: float, tint: Color = Color(1.0, 1.0, 1.0)) -> MeshInstance3D:
	## Đường đất pixel-art (shaders/road_path.gdshader): texture chạy dọc đường, mép lởm chởm, đầu bo tròn.
	var mi: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(length, width)
	mi.mesh = pm
	var sm: ShaderMaterial = ShaderMaterial.new()
	sm.shader = load("res://shaders/road_path.gdshader")
	sm.set_shader_parameter("road_tex", load("res://assets/hd2d/road_dirt.png"))
	sm.set_shader_parameter("road_len", length)
	sm.set_shader_parameter("road_w", width)
	sm.set_shader_parameter("tint", tint)
	mi.material_override = sm
	mi.position = Vector3(center.x, maxf(center.y, 0.02), center.z)
	mi.rotation_degrees = Vector3(0.0, yaw_deg, 0.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.set_meta("vroad", true)   # village_levels không nâng đường đất
	parent.add_child(mi)
	return mi


static func add_cyl(parent: Node3D, pos: Vector3, r_top: float, r_bot: float, h: float, mat: Material, segs: int = 10, with_collider: bool = false, shadow: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var cm: CylinderMesh = CylinderMesh.new()
	cm.top_radius = r_top
	cm.bottom_radius = r_bot
	cm.height = h
	cm.radial_segments = segs
	mi.mesh = cm
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	if with_collider:
		var sb: StaticBody3D = StaticBody3D.new()
		var cs: CollisionShape3D = CollisionShape3D.new()
		var csh: CylinderShape3D = CylinderShape3D.new()
		csh.radius = maxf(r_top, r_bot)
		csh.height = h
		cs.shape = csh
		sb.add_child(cs)
		mi.add_child(sb)
	return mi


# Va chạm theo phần tiếp đất, không theo toàn bộ hình chữ nhật của sprite.
static func _footprint(root: Node3D, size: Vector3, x: float = 0.0) -> void:
	var body := StaticBody3D.new()
	var shape := BoxShape3D.new()
	shape.size = size
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.position = Vector3(x,size.y*0.5,0)
	body.add_child(cs)
	root.add_child(body)


static func add_prop_spr(parent: Node3D, tex_path: String, pos: Vector3, px_size: float, shadow: bool = true, tint: Color = Color.WHITE, billboard: bool = false) -> Sprite3D:
	if not ResourceLoader.exists(tex_path):
		return null
	var tex: Texture2D = load(tex_path)
	var sp: Sprite3D = Sprite3D.new()
	sp.texture = tex
	sp.pixel_size = px_size
	sp.offset = Vector2(0.0, float(tex.get_height()) * 0.46)
	sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sp.shaded = true
	sp.modulate = tint
	sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	if billboard:
		sp.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sp.position = pos
	parent.add_child(sp)
	var span := tex.get_width()*px_size
	match tex_path.get_file():
		"crates.png","hay.png","cart.png","anvil.png","weapon_rack.png","stump.png":
			_footprint(sp,Vector3(span*0.82,0.75,clampf(span*0.32,0.35,0.68)))
		"tree_fruit.png","tree_oak.png","tree_birch.png":
			_footprint(sp,Vector3(0.42,1.25,0.42))
	return sp


## Cây che người chơi sẽ mờ dần (xem _update_tree_occlusion trong peacehaven_3d.gd).
static func _tag_tree(sp: Sprite3D) -> void:
	if sp != null:
		sp.add_to_group("occluder_tree")


# ==============================================================================
# 1. MAP_CHURCH_BACKROOM (1:1 human-scaled Church Backroom diorama!)
# ==============================================================================
static func build_church_backroom(parent: Node3D) -> Dictionary:
	## Phòng ngủ sau nhà thờ, dựng theo đúng ảnh mẫu của người dùng (assets/source/bedroom_ref/ref_room.png):
	## phòng hẹp và cao, tường sau bằng đá có cặp cửa sổ vòm nhọn sáng trắng ở giữa, cờ tím treo hai bên,
	## kệ sách ở góc trái phía sau, giường ở bên phải có hốc gỗ sáng ấm phía sau, thảm đỏ cạnh giường
	## và thảm đỏ lớn ở tiền cảnh, hai bên là vách gỗ sẫm chìm trong bóng tối.
	var refs: Dictionary = {"lights": [], "sword_node": null, "sunbeam": null, "kael_bed": null}
	var HW: float = 3.4      # nửa bề ngang phòng
	var WH: float = 4.6      # chiều cao tường
	var floor_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(2.6, 2.6, 1.0), 0.88, Color(0.78, 0.66, 0.54))
	var stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.4, 1.8, 1.0), 0.94, Color(0.74, 0.68, 0.64))
	var stone_dk: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(0.6, 1.8, 1.0), 0.94, Color(0.42, 0.38, 0.38))
	var wood_dk: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(0.6, 2.0, 1.0), 0.86, Color(0.36, 0.26, 0.20))
	var wood_mid: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.2, 1.0, 1.0), 0.85, Color(0.66, 0.50, 0.36))
	var wood_carved: StandardMaterial3D = make_mat("res://assets/hd2d/wood_carved.png", Vector3(1.0, 1.0, 1.0), 0.80, Color(0.86, 0.74, 0.60))
	var quilt_tex: StandardMaterial3D = make_mat("res://assets/hd2d/quilt_patchwork.png", Vector3(1.4, 1.0, 1.0), 0.92, Color(0.92, 0.86, 0.80))
	var pillow_mat: StandardMaterial3D = StandardMaterial3D.new()
	pillow_mat.albedo_color = Color(0.72, 0.70, 0.66)
	pillow_mat.roughness = 0.92
	var iron_mat: StandardMaterial3D = StandardMaterial3D.new()
	iron_mat.albedo_color = Color(0.22, 0.21, 0.24)
	iron_mat.metallic = 0.65
	iron_mat.roughness = 0.48
	var brass_mat: StandardMaterial3D = StandardMaterial3D.new()
	brass_mat.albedo_color = Color(0.88, 0.70, 0.30)
	brass_mat.metallic = 0.78
	brass_mat.roughness = 0.28
	var warm_glow: StandardMaterial3D = StandardMaterial3D.new()
	warm_glow.albedo_color = Color(0.86, 0.56, 0.30)
	warm_glow.emission_enabled = true
	warm_glow.emission = Color(0.95, 0.58, 0.26)
	warm_glow.emission_energy_multiplier = 0.5

	# --- sàn + tường
	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(HW * 2.0 + 0.4, 0.40, 7.4), floor_mat, true, true)
	add_box(parent, Vector3(0.0, WH * 0.5, -3.52), Vector3(HW * 2.0 + 0.6, WH, 0.28), stone, true, true)
	add_box(parent, Vector3(-HW - 0.14, WH * 0.5, 0.0), Vector3(0.28, WH, 7.4), wood_dk, true, true)
	add_box(parent, Vector3(HW + 0.14, WH * 0.5, 0.0), Vector3(0.28, WH, 7.4), wood_dk, true, true)
	add_box(parent, Vector3(0.0, 0.16, 3.6), Vector3(HW * 2.0, 0.32, 0.26), wood_dk, true, false)
	# vách gỗ sẫm hai bên: cột gỗ dày + gờ ngang, như hai dãy cột chìm trong bóng tối của ảnh mẫu
	for sx in [-1.0, 1.0]:
		for pz in [-3.2, -1.2, 0.9, 2.9]:
			add_box(parent, Vector3(sx * (HW - 0.12), WH * 0.5, pz), Vector3(0.30, WH, 0.34), wood_dk, false, true)
		add_box(parent, Vector3(sx * (HW - 0.08), 0.9, 0.0), Vector3(0.16, 0.10, 7.2), wood_mid, false, false)
		add_box(parent, Vector3(sx * (HW - 0.08), 2.6, 0.0), Vector3(0.16, 0.12, 7.2), wood_mid, false, false)
	# cột đá hai bên cửa sổ + gờ đá hoa văn chạy dưới bậu cửa
	for px in [-HW + 0.35, -1.25, 1.25, HW - 0.35]:
		add_box(parent, Vector3(px, WH * 0.5, -3.30), Vector3(0.36, WH, 0.24), stone_dk, false, true)
	add_box(parent, Vector3(0.0, 1.00, -3.32), Vector3(HW * 2.0, 0.22, 0.16), stone_dk, false, false)
	add_box(parent, Vector3(0.0, 0.12, -3.33), Vector3(HW * 2.0, 0.24, 0.14), stone_dk, false, false)

	# --- cặp cửa sổ vòm nhọn sáng trắng ở giữa tường sau
	var win: Sprite3D = add_prop_spr(parent, "res://assets/hd2d/church_window_pair.png", Vector3(0.0, 1.08, -3.36), 0.027, false)
	if win != null:
		win.offset.y = float(win.texture.get_height()) * 0.5
		win.shaded = false
		win.modulate = Color(1.08, 1.06, 1.04)
	# cờ tím: trái cửa sổ, phải cửa sổ, và trên kệ sách
	for bp in [Vector3(-1.85, 2.3, -3.35), Vector3(1.85, 2.3, -3.35), Vector3(-2.85, 2.6, -3.35)]:
		var ban: Sprite3D = add_prop_spr(parent, "res://assets/hd2d/church_banner.png", bp, 0.024, false)
		if ban != null:
			ban.offset.y = float(ban.texture.get_height()) * 0.5
	# vệt sáng trắng từ cửa sổ đổ xuống sàn
	var beam: MeshInstance3D = MeshInstance3D.new()
	var bq: QuadMesh = QuadMesh.new()
	bq.size = Vector2(1.9, 4.2)
	beam.mesh = bq
	var bmat: StandardMaterial3D = StandardMaterial3D.new()
	bmat.albedo_texture = load("res://assets/hd2d/sunbeam_soft.png")
	bmat.albedo_color = Color(0.92, 0.95, 1.0, 0.55)
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	beam.material_override = bmat
	beam.position = Vector3(0.0, 1.5, -1.9)
	beam.rotation_degrees = Vector3(-55.0, 0.0, 0.0)
	beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(beam)
	refs["sunbeam"] = beam
	var dust := CPUParticles3D.new()
	dust.amount = 42
	dust.lifetime = 6.0
	dust.preprocess = 5.0
	dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	dust.emission_box_extents = Vector3(0.85, 1.12, 0.48)
	dust.direction = Vector3(0.25, 0.4, 0.8)
	dust.gravity = Vector3(0, -0.018, 0)
	dust.initial_velocity_min = 0.04
	dust.initial_velocity_max = 0.14
	dust.scale_amount_min = 0.4
	var speck := QuadMesh.new()
	speck.size = Vector2(0.022, 0.022)
	var mote := StandardMaterial3D.new()
	mote.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mote.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mote.albedo_color = Color("ffe5ad")
	speck.material = mote
	dust.mesh = speck
	beam.add_child(dust)
	var sun_ol: OmniLight3D = OmniLight3D.new()
	sun_ol.light_color = Color(0.90, 0.93, 1.0)
	sun_ol.light_energy = 1.7
	sun_ol.omni_range = 6.0
	sun_ol.position = Vector3(0.0, 2.4, -2.3)
	parent.add_child(sun_ol)
	refs["lights"].append(sun_ol)

	# --- kệ sách góc trái phía sau (quay ra phòng)
	add_box(parent, Vector3(-2.45, 1.0, -3.08), Vector3(1.40, 2.0, 0.44), wood_carved, true, true)
	add_box(parent, Vector3(-2.45, 2.04, -3.05), Vector3(1.52, 0.10, 0.52), wood_dk, false, true)
	var bs_quad: MeshInstance3D = MeshInstance3D.new()
	var bsq: QuadMesh = QuadMesh.new()
	bsq.size = Vector2(1.30, 1.90)
	bs_quad.mesh = bsq
	bs_quad.material_override = make_mat("res://assets/hd2d/bookshelf_front.png", Vector3(1, 1, 1), 0.85)
	bs_quad.position = Vector3(-2.45, 1.0, -2.85)
	parent.add_child(bs_quad)
	# ghế gỗ và bàn nhỏ bên trái, giữa phòng
	add_box(parent, Vector3(-2.55, 0.62, 0.4), Vector3(0.90, 0.06, 0.62), wood_carved, true, true)
	for lx in [-2.9, -2.2]:
		for lz in [0.18, 0.62]:
			add_box(parent, Vector3(lx, 0.30, lz), Vector3(0.07, 0.60, 0.07), wood_dk, false, true)
	add_cyl(parent, Vector3(-2.75, 0.74, 0.38), 0.05, 0.06, 0.18, pillow_mat, 8, false, false)
	add_box(parent, Vector3(-2.45, 0.40, 1.25), Vector3(0.50, 0.06, 0.46), wood_mid, true, true)
	add_box(parent, Vector3(-2.45, 0.72, 1.46), Vector3(0.50, 0.62, 0.06), wood_mid, false, true)
	for lx in [-2.66, -2.24]:
		for lz in [1.06, 1.44]:
			add_box(parent, Vector3(lx, 0.20, lz), Vector3(0.06, 0.40, 0.06), wood_dk, false, true)

	# --- thảm đỏ: thảm nhỏ cạnh giường, thảm lớn ở tiền cảnh
	var rug_mat: StandardMaterial3D = make_mat("res://assets/hd2d/rug_red_diamond.png", Vector3(1, 1, 1), 0.94, Color.WHITE)
	rug_mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	for rg in [[Vector3(0.15, 0.015, -1.35), Vector2(2.1, 1.35)], [Vector3(0.0, 0.015, 2.05), Vector2(3.6, 2.3)]]:
		var rug_mi: MeshInstance3D = MeshInstance3D.new()
		var rq: QuadMesh = QuadMesh.new()
		rq.size = rg[1]
		rug_mi.mesh = rq
		rug_mi.material_override = rug_mat
		rug_mi.position = rg[0]
		rug_mi.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		rug_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		parent.add_child(rug_mi)

	# --- kệ lọ thuốc gỗ sáng ấm phía sau giường (như ảnh mẫu)
	add_box(parent, Vector3(2.05, 0.95, -3.26), Vector3(2.30, 1.70, 0.16), wood_dk, false, true)
	add_box(parent, Vector3(2.05, 0.98, -3.17), Vector3(2.0, 1.30, 0.03), warm_glow, false, false)
	var jar_cols: Array = [Color(0.30, 0.18, 0.12), Color(0.40, 0.26, 0.16), Color(0.24, 0.14, 0.10), Color(0.46, 0.32, 0.20), Color(0.34, 0.22, 0.14)]
	var ji: int = 0
	for sy in [0.86, 1.36]:
		add_box(parent, Vector3(2.05, sy, -3.05), Vector3(2.10, 0.06, 0.30), wood_carved, false, true)
		for jx in range(7):
			var jm: StandardMaterial3D = StandardMaterial3D.new()
			jm.albedo_color = jar_cols[ji % jar_cols.size()]
			jm.roughness = 0.5
			var jh: float = 0.16 + 0.06 * float((ji * 7) % 3)
			add_cyl(parent, Vector3(1.20 + float(jx) * 0.28, sy + 0.03 + jh * 0.5, -3.05), 0.075, 0.085, jh, jm, 8, false, false)
			ji += 1
	add_box(parent, Vector3(2.05, 1.84, -3.10), Vector3(2.40, 0.12, 0.34), wood_carved, false, true)
	var bed_ol: OmniLight3D = OmniLight3D.new()
	bed_ol.light_color = Color(1.0, 0.74, 0.40)
	bed_ol.light_energy = 0.85
	bed_ol.omni_range = 4.6
	bed_ol.position = Vector3(2.0, 1.3, -2.7)
	parent.add_child(bed_ol)
	refs["lights"].append(bed_ol)
	var lamp_ol: OmniLight3D = OmniLight3D.new()
	lamp_ol.light_color = Color(1.0, 0.78, 0.42)
	lamp_ol.light_energy = 0.55
	lamp_ol.omni_range = 5.0
	lamp_ol.position = Vector3(1.0, 1.1, -1.0)
	parent.add_child(lamp_ol)
	refs["lights"].append(lamp_ol)

	# --- giường bốn cột ga trắng ngà kê trên bục gỗ; đầu giường + gối ở bên PHẢI (như ảnh mẫu)
	var bed_x: float = 1.95
	var bed_z: float = -1.75
	# khối 3D phủ texture pixel art (tools/gen_church_bed.py) để đúng phối cảnh của phòng
	var BW: float = 2.0
	var BD: float = 1.36
	var frame_m: StandardMaterial3D = StandardMaterial3D.new()
	frame_m.albedo_color = Color(0.30, 0.17, 0.11)
	frame_m.roughness = 0.8
	add_box(parent, Vector3(bed_x, 0.16, bed_z), Vector3(BW, 0.30, BD), frame_m, true, true)        # khung
	var front_m: StandardMaterial3D = make_mat("res://assets/hd2d/bed_front.png", Vector3(1, 1, 1), 0.8)
	front_m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_bed_quad(parent, Vector3(bed_x, 0.16, bed_z + BD * 0.5 + 0.004), Vector2(BW, 0.30), Vector3.ZERO, front_m)
	var side_m: StandardMaterial3D = StandardMaterial3D.new()
	side_m.albedo_color = Color(0.46, 0.34, 0.22)
	side_m.roughness = 0.95
	add_box(parent, Vector3(bed_x, 0.36, bed_z), Vector3(BW - 0.08, 0.10, BD - 0.06), side_m, false, true)  # nệm
	var sheet_m: StandardMaterial3D = make_mat("res://assets/hd2d/bed_sheet.png", Vector3(1, 1, 1), 0.95, Color(0.72, 0.64, 0.56))
	sheet_m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_bed_quad(parent, Vector3(bed_x, 0.412, bed_z), Vector2(BW - 0.08, BD - 0.06), Vector3(-90, 0, 0), sheet_m)
	add_box(parent, Vector3(bed_x + 0.72, 0.45, bed_z - 0.10), Vector3(0.36, 0.09, 0.80), pillow_mat, false, true)  # gối (phải)
	# 4 cột tròn gỗ đỏ sẫm có đốt tiện + núm
	var post_m: StandardMaterial3D = StandardMaterial3D.new()
	post_m.albedo_color = Color(0.22, 0.09, 0.07)
	post_m.roughness = 0.7
	var ring_m: StandardMaterial3D = StandardMaterial3D.new()
	ring_m.albedo_color = Color(0.20, 0.08, 0.06)
	for bpx in [bed_x - BW * 0.5, bed_x + BW * 0.5]:
		for bpz in [bed_z - BD * 0.5, bed_z + BD * 0.5]:
			add_cyl(parent, Vector3(bpx, 0.36, bpz), 0.075, 0.08, 0.72, post_m, 10, false, true)
			for ry in [0.22, 0.50]:
				add_cyl(parent, Vector3(bpx, ry, bpz), 0.088, 0.088, 0.035, ring_m, 10, false, false)
			add_cyl(parent, Vector3(bpx, 0.76, bpz), 0.035, 0.09, 0.09, post_m, 10, false, false)
	# chăn gấp ở chân giường (khi giường trống)
	var fold: MeshInstance3D = add_box(parent, Vector3(bed_x - 0.68, 0.44, bed_z), Vector3(0.40, 0.06, 0.90), pillow_mat, false, true)
	# Kael nằm (mở đầu Chương 1): chăn khối 3D phủ thân + sprite đầu quay thẳng về camera (không bị dẹt)
	var kb: Node3D = Node3D.new()
	kb.visible = false
	parent.add_child(kb)
	var blanket_m: StandardMaterial3D = StandardMaterial3D.new()
	blanket_m.albedo_color = Color(0.50, 0.48, 0.47)
	blanket_m.roughness = 0.95
	add_box(kb, Vector3(bed_x - 0.22, 0.47, bed_z + 0.02), Vector3(1.20, 0.12, 0.96), blanket_m, false, true)
	add_box(kb, Vector3(bed_x - 0.22, 0.54, bed_z + 0.02), Vector3(1.10, 0.04, 0.62), blanket_m, false, false)  # phồng theo thân
	var fold_m: StandardMaterial3D = StandardMaterial3D.new()
	fold_m.albedo_color = Color(0.72, 0.70, 0.67)
	add_box(kb, Vector3(bed_x + 0.40, 0.49, bed_z + 0.02), Vector3(0.10, 0.15, 0.98), fold_m, false, true)   # mép chăn gập ở ngực
	var kh: Sprite3D = Sprite3D.new()
	kh.texture = load("res://assets/hd2d/kael_lying_head.png")
	kh.pixel_size = 0.034
	kh.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	kh.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	kh.shaded = false
	kh.modulate = Color(1.0, 0.92, 0.82)
	kh.offset = Vector2(0, 7)
	kh.position = Vector3(bed_x + 0.68, 0.47, bed_z + 0.30)
	kh.rotation_degrees = Vector3(-23.0, 0.0, 0.0)   # đối diện camera phòng (cam nghiêng ~23 độ)
	kb.add_child(kh)
	kb.visibility_changed.connect(func() -> void: fold.visible = not kb.visible)
	refs["kael_bed"] = kb

	# --- ghế đẩu cạnh đầu giường: kiếm mẻ + thẻ tên KAEL
	var stool_pos: Vector3 = Vector3(0.55, 0.0, -2.35)
	add_box(parent, stool_pos + Vector3(0.0, 0.36, 0.0), Vector3(0.58, 0.06, 0.48), wood_carved, true, true)
	for slx in [-0.21, 0.21]:
		for slz in [-0.17, 0.17]:
			add_box(parent, stool_pos + Vector3(slx, 0.17, slz), Vector3(0.06, 0.34, 0.06), wood_dk, false, true)
	var sw_root: Node3D = Node3D.new()
	sw_root.position = stool_pos + Vector3(0.0, 0.40, 0.0)
	parent.add_child(sw_root)
	var blade_mat: StandardMaterial3D = StandardMaterial3D.new()
	blade_mat.albedo_color = Color(0.84, 0.88, 0.94)
	blade_mat.metallic = 0.85
	blade_mat.roughness = 0.24
	blade_mat.emission_enabled = true
	blade_mat.emission = Color(0.95, 0.86, 0.58)
	blade_mat.emission_energy_multiplier = 0.45
	add_box(sw_root, Vector3(0.08, 0.025, 0.0), Vector3(0.86, 0.025, 0.11), blade_mat, false, false)
	add_box(sw_root, Vector3(-0.34, 0.03, 0.0), Vector3(0.06, 0.05, 0.32), iron_mat, false, false)
	add_box(sw_root, Vector3(-0.46, 0.028, 0.0), Vector3(0.18, 0.04, 0.05), wood_dk, false, false)
	add_cyl(sw_root, Vector3(-0.56, 0.03, 0.0), 0.04, 0.04, 0.04, brass_mat, 8, false, false)
	var tag_mat: StandardMaterial3D = StandardMaterial3D.new()
	tag_mat.albedo_color = Color(1.0, 0.90, 0.48)
	tag_mat.emission_enabled = true
	tag_mat.emission = Color(1.0, 0.82, 0.32)
	tag_mat.emission_energy_multiplier = 1.6
	add_box(sw_root, Vector3(0.16, 0.04, 0.16), Vector3(0.20, 0.025, 0.12), tag_mat, false, false)
	refs["sword_node"] = sw_root
	for i in range(4):
		add_box(sw_root, Vector3(-0.52 + i * 0.04, 0.028, 0), Vector3(0.014, 0.047, 0.058), brass_mat, false, false)
	var engraving := Label3D.new()
	engraving.text = "KAEL"
	engraving.font_size = 48
	engraving.pixel_size = 0.00125
	engraving.modulate = Color("482b16")
	engraving.outline_size = 0
	engraving.position = Vector3(0.16, 0.056, 0.16)
	engraving.rotation.x = -PI/2
	sw_root.add_child(engraving)
	for stripe in range(5):
		add_box(kb, Vector3(bed_x - 0.7 + 0.22 * stripe, 0.565, bed_z + 0.02), Vector3(0.018, 0.012, 0.62), fold_m, false, false)

	# --- cửa gỗ vòm ở vách trái phía trước (ra gian chính nhà thờ)
	var door_tex: StandardMaterial3D = make_mat("res://assets/hd2d/door_arch_wood.png", Vector3(1.0, 1.0, 1.0), 0.82, Color.WHITE)
	add_box(parent, Vector3(-HW - 0.02, 1.04, 1.85), Vector3(0.18, 2.12, 1.28), wood_dk, false, true)
	var bdoor_q: MeshInstance3D = MeshInstance3D.new()
	var bdq: QuadMesh = QuadMesh.new()
	bdq.size = Vector2(1.10, 1.98)
	bdoor_q.mesh = bdq
	bdoor_q.material_override = door_tex
	bdoor_q.position = Vector3(-HW + 0.10, 1.02, 1.85)
	bdoor_q.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	parent.add_child(bdoor_q)
	return refs


# ==============================================================================
# 2. MAP_CHURCH_INTERIOR (Rich Full Main Hall — Gian chính Nhà Thờ!)
# ==============================================================================
static func build_church_interior(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"blood_trail": null, "curtain": null, "lights": [], "sunbeams": []}
	var floor_m: StandardMaterial3D = make_mat("res://assets/hd2d/marble_checker.png", Vector3(6.5, 7.5, 1.0), 0.48, Color(0.95, 0.93, 0.88))
	var wall_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(4.5, 2.0, 1.0), 0.92, Color(0.78, 0.76, 0.72))
	var wood_carved: StandardMaterial3D = make_mat("res://assets/hd2d/wood_carved.png", Vector3(1.6, 1.0, 1.0), 0.82, Color(0.92, 0.82, 0.70))
	var wood_dk: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.2, 1.0, 1.0), 0.86, Color(0.42, 0.28, 0.18))
	var iron_rail: StandardMaterial3D = StandardMaterial3D.new()
	iron_rail.albedo_color = Color(0.16, 0.17, 0.21)
	iron_rail.metallic = 0.65
	iron_rail.roughness = 0.45
	var carpet_m: StandardMaterial3D = make_mat("res://assets/hd2d/carpet_ornate.png", Vector3(1.0, 4.0, 1.0), 0.92, Color.WHITE)
	var cushion_m: StandardMaterial3D = StandardMaterial3D.new()
	cushion_m.albedo_color = Color(0.62, 0.14, 0.18)
	cushion_m.roughness = 0.90
	var cloth_m: StandardMaterial3D = make_mat("res://assets/hd2d/altar_cloth.png", Vector3(1.0, 1.0, 1.0), 0.88, Color.WHITE)
	var curt_m: StandardMaterial3D = make_mat("res://assets/hd2d/curtain_velvet.png", Vector3(1.0, 1.0, 1.0), 0.88, Color.WHITE)
	var door_m: StandardMaterial3D = make_mat("res://assets/hd2d/door_arch_wood.png", Vector3(1.0, 1.0, 1.0), 0.82, Color.WHITE)
	var paper_m: StandardMaterial3D = StandardMaterial3D.new()
	paper_m.albedo_color = Color(0.95, 0.91, 0.80)
	paper_m.roughness = 0.90
	var gold_m: StandardMaterial3D = StandardMaterial3D.new()
	gold_m.albedo_color = Color(0.94, 0.78, 0.34)
	gold_m.metallic = 0.72
	gold_m.roughness = 0.28
	gold_m.emission_enabled = true
	gold_m.emission = Color(0.95, 0.76, 0.30)
	gold_m.emission_energy_multiplier = 0.25
	var flame_m: StandardMaterial3D = StandardMaterial3D.new()
	flame_m.albedo_color = Color(1.0, 0.94, 0.60)
	flame_m.emission_enabled = true
	flame_m.emission = Color(1.0, 0.78, 0.26)
	flame_m.emission_energy_multiplier = 3.2

	# Main sanctuary nave floor (12.8m wide x 14.4m deep — Octopath diagonal checkerboard marble!)
	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(13.0, 0.40, 14.6), floor_m, true, true)

	# Ornate Woven Crimson & Gold Center Aisle Carpet Runner (carpet_ornate.png!)
	var rug_q: MeshInstance3D = MeshInstance3D.new()
	var rqm: QuadMesh = QuadMesh.new()
	rqm.size = Vector2(2.45, 10.8)
	rug_q.mesh = rqm
	rug_q.material_override = carpet_m
	rug_q.position = Vector3(0.0, 0.018, 1.15)
	rug_q.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	rug_q.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(rug_q)

	# Ornate Gothic Sanctuary Choir Screen Railing separating pews from raised altar dais
	# (Leaves wide 1.75m open side walkways at x = +/-4.55..6.25 so Kael walks freely from East door!)
	for side_s in [-1.0, 1.0]:
		var rx0: float = side_s * 1.75
		var rx1: float = side_s * 4.55
		var rmid: float = (rx0 + rx1) * 0.5
		var rw: float = absf(rx1 - rx0)
		add_box(parent, Vector3(rmid, 0.20, -2.75), Vector3(rw, 0.40, 0.22), wood_carved, true, true)
		add_box(parent, Vector3(rmid, 1.18, -2.75), Vector3(rw, 0.12, 0.22), wood_dk, false, true)
		add_box(parent, Vector3(rmid, 1.25, -2.75), Vector3(rw, 0.04, 0.10), gold_m, false, false)
		# Vertical iron balusters along the choir screen
		for bi in range(6):
			var bx: float = lerpf(rx0 + side_s * 0.28, rx1 - side_s * 0.18, float(bi) / 5.0)
			add_box(parent, Vector3(bx, 0.78, -2.75), Vector3(0.05, 0.76, 0.05), iron_rail, false, false)
		# Tall Gothic Gate Finial Pillar framing central aisle entrance
		add_box(parent, Vector3(rx0, 0.92, -2.75), Vector3(0.28, 1.84, 0.28), wood_dk, true, true)
		add_cyl(parent, Vector3(rx0, 1.98, -2.75), 0.02, 0.14, 0.30, iron_rail, 6, false, false)
		# Outer end post cleanly framing the open side aisle
		add_box(parent, Vector3(rx1, 0.68, -2.75), Vector3(0.20, 1.36, 0.20), wood_dk, true, true)

	# Stone sanctuary walls + carved stone colonnade pilasters
	add_box(parent, Vector3(0.0, 2.3, -7.2), Vector3(13.2, 4.6, 0.35), wall_m, true, true)
	add_box(parent, Vector3(-6.5, 2.3, 0.0), Vector3(0.35, 4.6, 14.6), wall_m, true, true)
	add_box(parent, Vector3(6.5, 2.3, 0.0), Vector3(0.35, 4.6, 14.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.22, 7.2), Vector3(13.2, 0.44, 0.35), wall_m, true, false)

	# Interior stone pilasters + plinth bases & capitals
	for pz in [-3.4, 0.6, 4.2]:
		for px in [-6.15, 6.15]:
			add_box(parent, Vector3(px, 2.2, pz), Vector3(0.54, 4.4, 0.54), wall_m, false, true)
			add_box(parent, Vector3(px, 0.16, pz), Vector3(0.68, 0.32, 0.68), wall_m, false, true)
			add_box(parent, Vector3(px, 4.25, pz), Vector3(0.68, 0.24, 0.68), wall_m, false, false)

	# Radiant Jewel-Toned Cathedral Stained-Glass Windows (unshaded so colors stay rich under ACES!)
	var glass_m: StandardMaterial3D = make_mat("res://assets/hd2d/stained_glass_dawn.png", Vector3(1, 1, 1), 0.45, Color(1.0, 0.96, 0.88))
	glass_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for wz in [-1.4, 2.4]:
		# West wall stained-glass + stone frame
		var wg_l: MeshInstance3D = MeshInstance3D.new()
		var q: QuadMesh = QuadMesh.new()
		q.size = Vector2(1.42, 2.25)
		wg_l.mesh = q
		wg_l.material_override = glass_m
		wg_l.position = Vector3(-6.28, 2.35, wz)
		wg_l.rotation_degrees = Vector3(0.0, 90.0, 0.0)
		parent.add_child(wg_l)
		# East wall stained-glass (mirrors cathedral symmetry cleanly south of Backroom door!)
		var wg_r: MeshInstance3D = MeshInstance3D.new()
		wg_r.mesh = q
		wg_r.material_override = glass_m
		wg_r.position = Vector3(6.28, 2.35, wz)
		wg_r.rotation_degrees = Vector3(0.0, -90.0, 0.0)
		parent.add_child(wg_r)
		# Soft daytime sunbeam shafts streaming across the chapel pews
		var sb: MeshInstance3D = MeshInstance3D.new()
		var sq: QuadMesh = QuadMesh.new()
		sq.size = Vector2(4.2, 1.8)
		sb.mesh = sq
		var sm: StandardMaterial3D = StandardMaterial3D.new()
		sm.albedo_texture = load("res://assets/hd2d/sunbeam_soft.png")
		sm.albedo_color = Color(1.0, 0.90, 0.58, 0.30)
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		sm.cull_mode = BaseMaterial3D.CULL_DISABLED
		sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		sm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
		sb.material_override = sm
		sb.position = Vector3(-4.2, 1.35, wz)
		sb.rotation_degrees = Vector3(8.0, 0.0, -28.0)
		parent.add_child(sb)
		refs["sunbeams"].append(sb)

	# 6 HANDCRAFTED CARVED OAK CHURCH PEWS (armrests, velvet seat cushion, backrest, kneeler, hymnals!)
	for row_i in range(3):
		var pz: float = [-0.6, 1.5, 3.6][row_i]
		_build_church_pew(parent, Vector3(-3.85, 0.0, pz), wood_carved, wood_dk, cushion_m, gold_m, paper_m, row_i == 0)
		_build_church_pew(parent, Vector3(3.85, 0.0, pz), wood_carved, wood_dk, cushion_m, gold_m, paper_m, row_i == 1)

	# Raised Sanctuary Altar Dais (with_collider=false so Kael walks seamlessly from East door to center aisle!)
	add_box(parent, Vector3(0.0, 0.07, -4.8), Vector3(7.4, 0.14, 3.8), wall_m, false, true)
	add_box(parent, Vector3(0.0, 0.04, -2.75), Vector3(3.2, 0.08, 0.44), wall_m, false, true)
	var step_rug: MeshInstance3D = MeshInstance3D.new()
	var srq: QuadMesh = QuadMesh.new()
	srq.size = Vector2(2.45, 1.55)
	step_rug.mesh = srq
	step_rug.material_override = make_mat("res://assets/hd2d/carpet_ornate.png", Vector3(1.0, 0.6, 1.0), 0.92, Color.WHITE)
	step_rug.position = Vector3(0.0, 0.152, -3.72)
	step_rug.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	parent.add_child(step_rug)

	# GRAND CARVED SANCTUARY ALTAR (embroidered cloth, wooden lectern, open Gospel, golden chalice, altar candles!)
	add_box(parent, Vector3(0.0, 0.72, -4.45), Vector3(2.35, 0.88, 0.96), wall_m, true, true)
	add_box(parent, Vector3(0.0, 1.18, -4.45), Vector3(2.50, 0.08, 1.08), wood_carved, false, true)
	# Embroidered white & gold antependium altar cloth draped across front of altar
	var cloth_q: MeshInstance3D = MeshInstance3D.new()
	var cqm: QuadMesh = QuadMesh.new()
	cqm.size = Vector2(2.18, 0.84)
	cloth_q.mesh = cqm
	cloth_q.material_override = cloth_m
	cloth_q.position = Vector3(0.0, 0.76, -3.95)
	parent.add_child(cloth_q)
	# Top altar linen runner + wooden lectern + open illuminated Holy Book + Golden Chalice
	add_box(parent, Vector3(0.0, 1.23, -4.45), Vector3(2.38, 0.025, 0.96), paper_m, false, false)
	add_box(parent, Vector3(-0.34, 1.32, -4.40), Vector3(0.46, 0.14, 0.34), wood_dk, false, true)
	add_box(parent, Vector3(-0.44, 1.40, -4.40), Vector3(0.18, 0.03, 0.28), paper_m, false, false)
	add_box(parent, Vector3(-0.24, 1.40, -4.40), Vector3(0.18, 0.03, 0.28), paper_m, false, false)
	add_cyl(parent, Vector3(0.42, 1.27, -4.38), 0.07, 0.09, 0.05, gold_m, 8, false, false)
	add_cyl(parent, Vector3(0.42, 1.36, -4.38), 0.025, 0.025, 0.14, gold_m, 8, false, false)
	add_cyl(parent, Vector3(0.42, 1.47, -4.38), 0.09, 0.05, 0.11, gold_m, 8, false, false)
	# Twin Altar Brass Candlesticks with flickering flames
	for acx in [-0.95, 0.95]:
		add_cyl(parent, Vector3(acx, 1.34, -4.52), 0.03, 0.07, 0.22, gold_m, 8, false, false)
		add_cyl(parent, Vector3(acx, 1.54, -4.52), 0.028, 0.032, 0.18, paper_m, 8, false, false)
		add_cyl(parent, Vector3(acx, 1.66, -4.52), 0.008, 0.022, 0.06, flame_m, 6, false, false)

	# Sacred Golden Dawn Sun Cross Emblem on back wall above the curtain
	add_box(parent, Vector3(0.0, 3.68, -6.92), Vector3(0.18, 1.16, 0.10), gold_m, false, false)
	add_box(parent, Vector3(0.0, 3.86, -6.92), Vector3(0.78, 0.18, 0.10), gold_m, false, false)
	add_cyl(parent, Vector3(0.0, 3.86, -6.90), 0.22, 0.22, 0.10, gold_m, 12, false, false)

	# Pleated Heavy Crimson Velvet Sanctuary Curtain behind altar (leads to Crypt at night!)
	add_cyl(parent, Vector3(0.0, 3.16, -6.78), 0.05, 0.05, 2.95, gold_m, 8, false, false).rotation_degrees = Vector3(0.0, 0.0, 90.0)
	var curt: MeshInstance3D = add_box(parent, Vector3(0.0, 1.64, -6.82), Vector3(2.65, 3.02, 0.14), curt_m, false, true)
	refs["curtain"] = curt

	# RIGHT (EAST) SIDE GOTHIC OAK DOOR connecting logically to LEFT door of Map_Church_Backroom!
	add_box(parent, Vector3(6.28, 1.08, -4.8), Vector3(0.18, 2.18, 1.34), wood_dk, false, true)
	var edoor_q: MeshInstance3D = MeshInstance3D.new()
	var edq: QuadMesh = QuadMesh.new()
	edq.size = Vector2(1.16, 2.04)
	edoor_q.mesh = edq
	edoor_q.material_override = door_m
	edoor_q.position = Vector3(6.18, 1.06, -4.8)
	edoor_q.rotation_degrees = Vector3(0.0, -90.0, 0.0)
	parent.add_child(edoor_q)
	add_box(parent, Vector3(6.05, 0.03, -4.8), Vector3(0.32, 0.05, 1.32), wall_m, false, false)

	# South Front Double Oak Exit Threshold leading out to Map_Village_Peacehaven!
	add_box(parent, Vector3(0.0, 0.03, 6.72), Vector3(2.70, 0.05, 0.65), wall_m, false, false)
	add_box(parent, Vector3(-1.42, 0.45, 6.95), Vector3(0.28, 0.90, 0.34), wall_m, false, false)
	add_box(parent, Vector3(1.42, 0.45, 6.95), Vector3(0.28, 0.90, 0.34), wall_m, false, false)

	# Nighttime BLACK BLOOD TRAIL oozing from altar behind the crimson curtain!
	var blood_root: Node3D = Node3D.new()
	blood_root.visible = false
	parent.add_child(blood_root)
	var b_mat: StandardMaterial3D = StandardMaterial3D.new()
	b_mat.albedo_color = Color(0.09, 0.02, 0.14, 0.95)
	b_mat.emission_enabled = true
	b_mat.emission = Color(0.35, 0.08, 0.54)
	b_mat.emission_energy_multiplier = 0.95
	add_box(blood_root, Vector3(0.15, 0.30, -5.2), Vector3(0.42, 0.04, 2.8), b_mat, false, false)
	add_box(blood_root, Vector3(0.0, 0.04, -2.5), Vector3(0.36, 0.04, 2.0), b_mat, false, false)
	refs["blood_trail"] = blood_root

	# Flanking Tall 3-Branch Brass Sanctuary Candelabras with warm glowing flames & OmniLights
	for cx in [-2.65, 2.65]:
		_build_candelabra(parent, Vector3(cx, 0.14, -3.85), gold_m, paper_m, flame_m)
		var ol: OmniLight3D = OmniLight3D.new()
		ol.light_color = Color(1.0, 0.82, 0.46)
		ol.light_energy = 1.95
		ol.omni_range = 9.5
		ol.position = Vector3(cx, 1.95, -3.75)
		parent.add_child(ol)
		refs["lights"].append(ol)

	# Keep the brass stands in place during the day. Toggle only fire and light.
	var fire := Node3D.new()
	fire.name = "AisleFire"
	parent.add_child(fire)
	fire.visible = false
	refs["aisle_fire"] = fire
	refs["aisle_lights"] = []
	for x in [-1.96, 1.96]:
		for z in [-0.6, 1.5, 3.6]:
			var base := Vector3(x, 0.0, z)
			_build_candelabra(parent, base, gold_m, paper_m, flame_m, fire)
			for dx in [-0.24, 0.0, 0.24]:
				_add_flame_glow(fire, base + Vector3(dx, 1.43 if dx == 0.0 else 1.37, 0), 0.19)
			if z != 1.5:
				_add_candle_light(fire, base + Vector3.UP * 1.6, 1.45, 4.5, refs["aisle_lights"])

	return refs


static func _build_detailed_chest(parent: Node3D, pos: Vector3, wood_carved: Material, wood_dk: Material, iron_mat: Material, brass_mat: Material) -> void:
	# Chest main body + domed wooden lid + 3 wrought-iron straps + brass keyhole escutcheon
	add_box(parent, pos + Vector3(0.0, 0.22, 0.0), Vector3(0.58, 0.42, 0.94), wood_carved, true, true)
	var lid: MeshInstance3D = add_cyl(parent, pos + Vector3(0.0, 0.43, 0.0), 0.28, 0.28, 0.94, wood_dk, 10, false, true)
	lid.rotation_degrees = Vector3(90.0, 0.0, 0.0)
	lid.scale = Vector3(1.0, 1.0, 0.52)
	for sz in [-0.34, 0.0, 0.34]:
		add_box(parent, pos + Vector3(0.0, 0.26, sz), Vector3(0.61, 0.44, 0.055), iron_mat, false, false)
	add_box(parent, pos + Vector3(0.305, 0.36, 0.0), Vector3(0.03, 0.14, 0.14), brass_mat, false, false)
	add_box(parent, pos + Vector3(0.32, 0.34, 0.0), Vector3(0.02, 0.05, 0.03), iron_mat, false, false)


static func _build_church_pew(parent: Node3D, pos: Vector3, wood_carved: Material, wood_dk: Material, cushion_m: Material, gold_m: Material, paper_m: Material, with_hymnal: bool) -> void:
	var pew: Node3D = Node3D.new()
	pew.position = pos
	parent.add_child(pew)
	# Compact single solid collider covering seat footprint
	var col_sb: StaticBody3D = StaticBody3D.new()
	var col_cs: CollisionShape3D = CollisionShape3D.new()
	var col_bs: BoxShape3D = BoxShape3D.new()
	col_bs.size = Vector3(2.86, 0.85, 0.62)
	col_cs.shape = col_bs
	col_cs.position = Vector3(0.0, 0.425, 0.0)
	col_sb.add_child(col_cs)
	pew.add_child(col_sb)

	# Carved gothic side end-panels + armrest caps (left & right ends!)
	for ex in [-1.38, 1.38]:
		add_box(pew, Vector3(ex, 0.46, 0.02), Vector3(0.11, 0.92, 0.62), wood_dk, false, true)
		add_box(pew, Vector3(ex, 0.94, 0.06), Vector3(0.14, 0.07, 0.54), wood_carved, false, false)
		add_box(pew, Vector3(ex, 0.05, 0.02), Vector3(0.15, 0.10, 0.68), wood_dk, false, false)
	# Center leg support beneath bench
	add_box(pew, Vector3(0.0, 0.21, 0.02), Vector3(0.10, 0.42, 0.46), wood_dk, false, true)
	# Solid wooden bench seat + plush crimson velvet seat cushion!
	add_box(pew, Vector3(0.0, 0.42, -0.02), Vector3(2.68, 0.07, 0.46), wood_carved, false, true)
	add_box(pew, Vector3(0.0, 0.48, -0.02), Vector3(2.58, 0.06, 0.38), cushion_m, false, false)
	# Carved wooden backrest with golden top rail trim!
	var back_p: MeshInstance3D = add_box(pew, Vector3(0.0, 0.72, 0.23), Vector3(2.68, 0.46, 0.08), wood_carved, false, true)
	back_p.rotation_degrees = Vector3(8.0, 0.0, 0.0)
	add_box(pew, Vector3(0.0, 0.96, 0.26), Vector3(2.74, 0.055, 0.11), wood_dk, false, false)
	add_box(pew, Vector3(0.0, 0.99, 0.26), Vector3(2.62, 0.022, 0.05), gold_m, false, false)
	# Front low kneeling bar ("kneeler")
	add_box(pew, Vector3(0.0, 0.14, -0.34), Vector3(2.56, 0.06, 0.14), wood_dk, false, false)
	add_box(pew, Vector3(0.0, 0.18, -0.34), Vector3(2.48, 0.03, 0.10), cushion_m, false, false)
	# Optional open ivory-page hymnal resting on seat!
	if with_hymnal:
		add_box(pew, Vector3(0.55, 0.525, -0.03), Vector3(0.28, 0.028, 0.20), wood_dk, false, false)
		add_box(pew, Vector3(0.49, 0.542, -0.03), Vector3(0.11, 0.02, 0.17), paper_m, false, false)
		add_box(pew, Vector3(0.61, 0.542, -0.03), Vector3(0.11, 0.02, 0.17), paper_m, false, false)


static func _build_candelabra(parent: Node3D, pos: Vector3, gold_m: Material, wax_m: Material, flame_m: Material, fire: Node3D = null) -> void:
	# Pedestal foot + fluted brass shaft + central cup + 2 curved side arms + 3 glowing wax candles
	add_cyl(parent, pos + Vector3(0.0, 0.06, 0.0), 0.14, 0.22, 0.12, gold_m, 10, false, true)
	add_cyl(parent, pos + Vector3(0.0, 0.62, 0.0), 0.04, 0.07, 1.05, gold_m, 8, false, true)
	add_cyl(parent, pos + Vector3(0.0, 1.14, 0.0), 0.10, 0.05, 0.08, gold_m, 8, false, false)
	add_box(parent, pos + Vector3(0.0, 1.12, 0.0), Vector3(0.52, 0.04, 0.04), gold_m, false, false)
	for arm_x in [-0.24, 0.0, 0.24]:
		var cy: float = 1.24 if arm_x == 0.0 else 1.18
		add_cyl(parent, pos + Vector3(arm_x, cy - 0.03, 0.0), 0.065, 0.03, 0.05, gold_m, 8, false, false)
		add_cyl(parent, pos + Vector3(arm_x, cy + 0.09, 0.0), 0.028, 0.032, 0.20, wax_m, 8, false, false)
		add_cyl(fire if fire != null else parent, pos + Vector3(arm_x, cy + 0.22, 0.0), 0.008, 0.022, 0.07, flame_m, 6, false, false)


# ==============================================================================
# 3. MAP_VILLAGE_PEACEHAVEN (Circular Peacehaven Map + STRAIGHT Compact Octopath II Houses + Spacious Gardens!)
# ==============================================================================
static func build_peacehaven_village(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {
		"lantern_lights": [],
		"window_mats": [],
		"barrier_nodes": [],
		"barrier_mats": [],
		"forge_light": null,
	}

	var mat_cobble: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(7.0, 7.0, 1.0), 0.90, Color(0.84, 0.82, 0.76))
	var mat_dirt: StandardMaterial3D = make_mat("res://assets/hd2d/road_dirt.png", Vector3(0.36, 0.36, 0.36), 0.94, Color(0.86, 0.80, 0.74))
	mat_dirt.uv1_triplanar = true
	mat_dirt.uv1_world_triplanar = true
	var mat_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 1.0, 1.0), 0.92, Color(0.86, 0.84, 0.80))
	var mat_wood: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(2.0, 1.0, 1.0), 0.90, Color(0.76, 0.62, 0.46))
	var mat_soil: StandardMaterial3D = make_mat("res://assets/hd2d/soil_garden.png", Vector3(1.0, 1.0, 1.0), 0.96, Color.WHITE)
	var mat_roof_slate: StandardMaterial3D = make_mat("res://assets/hd2d/roof_slate.png", Vector3(4.2, 3.3, 1.0), 0.86, Color(0.86, 0.82, 0.73))
	var mat_roof_gold: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(4.2, 3.3, 1.0), 0.88, Color(0.77, 0.77, 0.75))
	var mat_roof_terra: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(4.2, 3.3, 1.0), 0.88, Color(0.68, 0.63, 0.57))

	# CENTRAL CIRCULAR COBBLESTONE PLAZA ("Quảng Trường & Giếng") at (0, 0, 0) — wide & open!
	add_cyl(parent, Vector3(0.0, 0.01, 0.0), 2.68, 2.8, 0.06, mat_cobble, 24, false, false)
	# Detailed Medieval Stone Well with hollow water shaft, oak posts, gabled shingle roof, winch & bucket!
	build_stone_well(parent, Vector3.ZERO, mat_stone)

	# v1.03i: bảng thông báo vẽ chi tiết + chim sẻ đậu trên mái (bay đi khi có người lại gần)
	_build_notice_board(parent, Vector3(3.05, 0.0, -2.05))

	# Detailed Slatted Wooden Park Bench with iron legs & armrests (NW plaza, wide walkable margin!)


	# Các lối đi được trải sau khi dựng nền làng.
	# 1. WEST-NORTHWEST: nhà thờ gothic đá vàng theo ảnh mẫu (v0.96)
	_build_cruciform_church(parent, CHURCH_FRONT, mat_stone, mat_roof_slate, mat_cobble)

	# 2. NORTH-NORTHWEST: Compact Octopath Garden Cottage + LUSH MULTI-CROP OCTOPATH VEGETABLE GARDEN!
	_build_octo_cottage(parent, Vector3(-6.0, 0.0, -10.6), mat_roof_gold, true, false, false, refs["window_mats"], 5.35)
	# Warm garden dirt patch beneath 6 neat raised crop beds (onions, sprouts, cabbages!)
	add_box(parent, Vector3(-8, 0.012, -5.8), Vector3(2.2, 0.024, 3.45), mat_dirt, false, false)
	_build_garden_plot(parent, Vector3(-8.0, 0.0, -6.6), mat_soil, "crop_onion")
	_build_garden_plot(parent, Vector3(-8.0, 0.0, -5.0), mat_soil, "crop_onion")
	_build_garden_plot(parent, Vector3(-3.4, 0.0, -6.6), mat_soil, "crop_sprout")
	_build_garden_plot(parent, Vector3(-3.4, 0.0, -5.0), mat_soil, "crop_sprout")
	_build_garden_plot(parent, Vector3(-8, 0.0, -3.4), mat_soil, "crop_cabbage")
	_build_garden_plot(parent, Vector3(-3.4, 0.0, -3.4), mat_soil, "crop_cabbage")
	add_prop_spr(parent, "res://assets/env/crates.png", Vector3(-1.8, 0.0, -6.7), 0.020, true)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(-8.7, 0.0, -4.4), 0.024, false)

	# 3. NORTH-CENTER: NHÀ TRƯỞNG LÀNG MAREN (Straight Octopath compound house + LOW split-rail yard fence!)
	_build_octo_cottage(parent, Vector3(5.0, 0.0, -9.8), mat_roof_slate, true, true, true, refs["window_mats"], 6.65)
	_build_wide_yard_fence(parent, Vector3(5.0, 0.0, -8.2), 8.8, 6.8, mat_wood)  # chừa lối đi trên tầng Bắc trước cổng
	# Lush raised crop beds inside Maren's wide sunlit yard
	_build_garden_plot(parent, Vector3(1.8, 0.0, -6.2), mat_soil, "crop_cabbage")
	_build_garden_plot(parent, Vector3(8.2, 0.0, -6.2), mat_soil, "crop_onion")
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(2.4, 0.0, -5.3), 0.024, false)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(7.6, 0.0, -5.3), 0.024, false)

	# 4. NORTHEAST: STRAIGHT Fenced NGHĨA TRANG (Graveyard, 0 deg rotation, low iron fence!)
	_build_graveyard(parent, GRAVEYARD, mat_stone, mat_roof_slate)

	# 5. SOUTHWEST: STRAIGHT LÒ RÈN GARAN (Compact stone & slate forge + outdoor yard!)
	refs["forge_light"] = _build_garan_forge(parent, Vector3(-8.75, 0.0, 7.35), mat_stone, mat_roof_slate)

	# 6. EAST: STRAIGHT KHO BRAMWELL + Octopath II Red-Canopy Village Market Stalls!
	_build_octo_cottage(parent, Vector3(16.2, 0.0, 0.5), mat_roof_terra, false, false, false, refs["window_mats"], 5.05)
	_build_market_stall(parent, Vector3(11.8, 0.0, -1.6), mat_wood)
	_build_market_stall(parent, Vector3(11.8, 0.0, 2.2), mat_wood)
	add_prop_spr(parent, "res://assets/env/crates.png", Vector3(14.0, 0.0, 3.6), 0.024, true)
	add_prop_spr(parent, "res://assets/env/hay.png", Vector3(16.8, 0.0, 4.4), 0.026, true)
	add_prop_spr(parent, "res://assets/env/cart.png", Vector3(12.2, 0.0, 5.0), 0.026, true)

	# 7. SOUTHEAST & PERIMETER: STRAIGHT Compact Octopath Cottages with wide open yards & garden plots!
	_build_octo_cottage(parent, Vector3(6.8, 0.0, 11.4), mat_roof_gold, true, true, false, refs["window_mats"], 5.85)
	_build_garden_plot(parent, Vector3(8.58, 0.0, 15.0), mat_soil, "crop_cabbage")
	_build_octo_cottage(parent, Vector3(-0.8, 0.0, -18.9), mat_roof_terra, false, false, false, refs["window_mats"], 5.65)
	_build_octo_cottage(parent, Vector3(15.65, 0.0, -10.45), mat_roof_gold, false, false, false, refs["window_mats"], 5.1)
	_build_octo_cottage(parent, Vector3(-18.95, 0.0, 7.35), mat_roof_slate, false, false, false, refs["window_mats"], 5.2)
	_build_octo_cottage(parent, Vector3(16.45, 0.0, 11.45), mat_roof_slate, false, false, false, refs["window_mats"], 5.45)

	# LOW RUSTIC SPLIT-RAIL PERIMETER FENCE (0.68m tall — open & airy, NEVER blocking view!)!
	# Giữ nguyên tiếp điểm cổng rừng ở x = -25.5.
	const R := 43.75
	const CX := R - 25.5
	var gates:=Node3D.new()
	gates.name="SouthTrailRails"
	gates.set_meta("vroad",true)
	parent.add_child(gates)
	refs["south_rails"]=gates
	_south_gate(parent,mat_stone,mat_wood)
	const SEG := 68
	for i in range(SEG):
		var a0 := TAU * i / SEG
		var mid := a0 + PI / SEG
		if absf(mid - PI) < 0.09:
			continue
		# Two cart trails intersect the perimeter here. Keep the rails
		# and their collision bodies together until the valley opens.
		var section = gates if i in [17,18,19,20,21,22] else parent
		var p := Vector3(CX + cos(a0)*R,0,sin(a0)*R)
		var m := Vector3(CX,0,0) + Vector3(cos(mid),0,sin(mid)) * R * cos(PI/SEG)
		add_box(gates if i in [18,19,20,21,22] else parent,p+Vector3.UP*0.36,Vector3(0.2,0.72,0.2),mat_wood,false,true)
		for y in [0.25,0.56]:
			var rail := add_box(section,m+Vector3.UP*float(y),Vector3(0.13,0.13,4.08),mat_wood,false,true)
			rail.rotation.y = -mid
		var wall := add_box(section,m+Vector3.UP*0.7,Vector3(0.26,1.4,4.12),mat_wood,true,false)
		wall.rotation.y = -mid
		wall.visible = false

	var dome_mat: StandardMaterial3D = StandardMaterial3D.new()
	dome_mat.albedo_color = Color(1.0, 0.92, 0.54, 0.075)
	dome_mat.emission_enabled = true
	dome_mat.emission = Color(1.0, 0.86, 0.40)
	dome_mat.emission_energy_multiplier = 0.60
	dome_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dome_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	dome_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var dome_m: MeshInstance3D = MeshInstance3D.new()
	var sph: SphereMesh = SphereMesh.new()
	sph.radius = R
	sph.height = R * 1.05
	sph.radial_segments = 24
	sph.rings = 10
	sph.is_hemisphere = true
	dome_m.position.x = CX
	dome_m.mesh = sph
	dome_m.material_override = dome_mat
	dome_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(dome_m)
	refs["barrier_nodes"].append(dome_m)
	refs["barrier_mats"].append(dome_mat)

	# West Gate Posts (exit to Rừng Dawnlight!) & South Gate blocker
	add_box(parent, Vector3(-25.2, 1.35, -2.8), Vector3(0.42, 2.7, 0.42), mat_wood, true, true)
	add_box(parent, Vector3(-25.2, 1.35, 2.8), Vector3(0.42, 2.7, 0.42), mat_wood, true, true)
	add_box(parent, Vector3(-25.2, 2.65, 0.0), Vector3(0.42, 0.30, 6.0), mat_wood, false, true)
	# Lối vào từng sân mở ra phố trước nhà.
	_build_wide_yard_fence(parent,Vector3(15.65,0,-9.05),8.25,7.65,mat_wood)
	_build_low_rail_segment(parent,Vector3(13.45,0,15.8),Vector3(15.05,0,15.8),mat_wood)
	_build_low_rail_segment(parent,Vector3(17.75,0,15.8),Vector3(19.5,0,15.8),mat_wood)
	_home_details(parent)
	# Xóm đồi và sân phơi ở phía đông.
	for p in [Vector2(27.8,-20.3), Vector2(40,-11.5), Vector2(29.2,5.7), Vector2(20.5,22), Vector2(4.8,22)]:
		var lot_width := 5.2 if p.y < -15 else (6.6 if p.y < 0 else 7.7)
		_build_octo_cottage(parent,Vector3(p.x,0,p.y),mat_roof_gold if p.x < 27 else mat_roof_terra,false,p.y < -15,false,refs["window_mats"], lot_width)
	for x in [24,26,28]:
		for z in [11,13]:
			_build_garden_plot(parent,Vector3(x,0,z),mat_soil,"crop_cabbage" if x==24 else "crop_onion")
	for p in [Vector2(22.15,0.25),Vector2(33,1),Vector2(12,25),Vector2(28,-7),Vector2(6,18),Vector2(38,12),Vector2(46,8),Vector2(32,23),Vector2(11,33),Vector2(45,-14)]:
		refs["lantern_lights"].append(build_lantern(parent,Vector3(p.x,0,p.y)))
	for p in VILLAGE_BENCHES:
		_build_park_bench(parent,Vector3(p.x,0,p.y),mat_wood)
	var rng := RandomNumberGenerator.new()
	rng.seed = 77128
	for p in [Vector2(22.7,-21),Vector2(25,-12),Vector2(45,-10),Vector2(34.25,5),Vector2(42,6),Vector2(31,13),Vector2(26,21),Vector2(13,24),Vector2(-2,22),Vector2(-10,17),Vector2(-3,27),Vector2(8,30),Vector2(20,28),Vector2(28,22),Vector2(40,-1),Vector2(7,-25),Vector2(7.4,-23.5),Vector2(-6,-25),Vector2(23.4,-29.5),
		Vector2(50,6),Vector2(52,8),Vector2(54,4),Vector2(46,18),Vector2(44,20),
		Vector2(48,24),Vector2(45,26),Vector2(29,34),Vector2(26,36),Vector2(39,28),Vector2(36,29),Vector2(22,37),Vector2(18,38),Vector2(12,37),
		Vector2(5,34),Vector2(-5,31),Vector2(52,-7),Vector2(55,-10),Vector2(49,-20),
		Vector2(44,-26),Vector2(38,-31),Vector2(31,-35),Vector2(26,-37),Vector2(13,-36),
		Vector2(9,-35),Vector2(-1,-32),Vector2(-10,-25),Vector2(47,-10),Vector2(38,-22)]:
		var tree_tex := "tree_fruit" if p.y>0 else "tree_birch"
		_tag_tree(add_prop_spr(parent,"res://assets/env/"+tree_tex+".png",Vector3(p.x,0,p.y),rng.randf_range(0.032,0.044),true))
		for j in range(3 if p.length()>35 else 5):
			var d := Vector2.from_angle(rng.randf_range(0,TAU))*rng.randf_range(0.45,1.55)
			add_prop_spr(parent,"res://assets/env/"+("bush" if j==0 else "flower")+".png",Vector3(p.x+d.x,0,p.y+d.y),0.018,false)

	for tp_in in [Vector3(-20.55, 0.0, -8.8), Vector3(11.9, 0.0, -10.4), Vector3(-21.1, 0.0, 3.15), Vector3(12.7, 0.0, 12.25)]:
		_tag_tree(add_prop_spr(parent, "res://assets/env/tree_oak.png", tp_in, 0.042, true))

	# Vườn ong ở rìa vườn quả, chừa lối giữa các cụm.
	for p in [Vector2(37,25),Vector2(38.65,24.7),Vector2(40.3,24.6),Vector2(30.8,34.8),Vector2(32.45,35)]:
		_apiary_box(parent,p)
	for pair in [[Vector3(36,0,24),Vector3(41.3,0,23.5)],[Vector3(29.9,0,36),Vector3(33.3,0,36.2)]]:
		_build_low_rail_segment(parent,pair[0],pair[1],mat_wood)
	for center in [Vector2(35.5,26),Vector2(41.6,25.6),Vector2(44,29),Vector2(34,34),Vector2(27.5,34.6),Vector2(51,19),Vector2(49,10),Vector2(54,-3),Vector2(23,35.5)]:
		for j in range(7):
			var v: Vector2 = center+Vector2.from_angle(j*2.4)*sqrt(float(j))*0.46
			var path := "res://assets/hd2d/octo/grass_clump.png" if j%3==0 else "res://assets/env/flower.png"
			add_prop_spr(parent,path,Vector3(v.x,0,v.y),0.016+0.002*(j%4),false)

	# Warm Street Lanterns across central plaza & crossroads
	var lamps: Array[Vector3] = [
		Vector3(-4.72, 0.0, -3.9),
		Vector3(6.75, 0.0, -4.3),
		Vector3(-4.95, 0.0, 3.6),
		Vector3(4.8, 0.0, 4.2),
		Vector3(-11.95, 0.0, -2.7), Vector3(-17.25,0,-2.7),
		Vector3(-21.2, 0.0, -2.2),
	]
	for lp in lamps:
		refs["lantern_lights"].append(build_lantern(parent,lp))

	return refs


static func _build_octo_cottage(parent: Node3D, pos: Vector3, roof_mat: Material, with_wing: bool, with_dormer: bool, with_banner: bool, win_mats: Array, frontage: float) -> void:
	## 100% STRAIGHT compact Octopath Traveler II half-timbered house matching user's 2 reference images!
	## Sized realistically relative to 1.55m-tall Kael & NPCs (no giant oversized walls!).
	var h: Node3D = Node3D.new()
	h.position = pos
	# v0.93: nhà phóng to 1.4x để cửa & tường cao hơn hẳn nhân vật (tường tầng trệt ~3.5m so với người ~1.6m)
	h.scale = Vector3.ONE * HOUSE_SCALE
	parent.add_child(h)
	h.add_to_group("occluder_house")

	var timber_mat: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.2, 1.0), 0.88, Color(0.95, 0.92, 0.86))
	var door_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wall_octo_front.png", Vector3(1.0, 1.0, 1.0), 0.86, Color(0.95, 0.92, 0.86))
	var stone_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.4, 0.45, 1.0), 0.92, Color(0.86, 0.84, 0.80))
	var trim_mat: StandardMaterial3D = StandardMaterial3D.new()
	trim_mat.albedo_color = Color(0.20, 0.22, 0.25)
	trim_mat.roughness = 0.85

	# Compact main body (3.4m wide x 2.15m wall x 2.6m deep)
	var mw := frontage / HOUSE_SCALE
	h.set_meta("frontage", frontage)
	h.set_meta("fade_width", frontage * 0.5 + 0.78)
	timber_mat.uv1_scale = Vector3(2 if mw < 4.5 else 3,1,1)
	var tiles := roof_mat.duplicate() as StandardMaterial3D
	tiles.uv1_scale.x *= (mw+0.65)/4.05
	var mh: float = 2.15
	var md: float = 2.6
	add_box(h, Vector3(0.0, 0.16, 0.0), Vector3(mw + 0.14, 0.32, md + 0.14), stone_mat, true, true)
	add_box(h, Vector3(0.0, 0.32 + mh * 0.5, 0.0), Vector3(mw, mh, md), timber_mat, true, true)

	# Steep tiled pitched roof (ridge along X)
	var main_roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(md + 0.65, 1.65, mw + 0.65)
	main_roof.mesh = pm
	main_roof.material_override = tiles
	main_roof.position = Vector3(0.0, 0.32 + mh + 0.80, 0.0)
	main_roof.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	main_roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	h.add_child(main_roof)
	add_box(h, Vector3(0.0, 0.32 + mh + 1.60, 0.0), Vector3(mw + 0.72, 0.12, 0.16), trim_mat, false, false)

	if with_wing:
		# Iconic Octopath stepped-forward front gable wing (compact 2.05m wide x 1.80m tall!)
		var fw: float = 2.05
		var fh: float = 1.80
		var fd: float = 1.60
		var fx: float = -0.45
		var fz: float = 1.15
		add_box(h, Vector3(fx, 0.16, fz), Vector3(fw + 0.12, 0.32, fd + 0.12), stone_mat, true, true)
		add_box(h, Vector3(fx, 0.32 + fh * 0.5, fz), Vector3(fw, fh, fd), timber_mat, true, true)

		var dq: MeshInstance3D = MeshInstance3D.new()
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(fw * 0.96, fh * 0.96)
		dq.mesh = qm
		dq.material_override = door_mat
		dq.position = Vector3(fx, 0.32 + fh * 0.48, fz + fd * 0.5 + 0.025)
		h.add_child(dq)

		var wr: MeshInstance3D = MeshInstance3D.new()
		var wpm: PrismMesh = PrismMesh.new()
		wpm.size = Vector3(fw + 0.52, 1.48, fd + 0.52)
		wr.mesh = wpm
		wr.material_override = roof_mat
		wr.position = Vector3(fx, 0.32 + fh + 0.72, fz)
		wr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		h.add_child(wr)
		add_box(h, Vector3(fx, 0.32 + fh + 1.44, fz), Vector3(0.16, 0.12, fd + 0.58), trim_mat, false, false)

		var gtri: MeshInstance3D = MeshInstance3D.new()
		var gpm: PrismMesh = PrismMesh.new()
		gpm.size = Vector3(fw - 0.04, 1.24, 0.10)
		gtri.mesh = gpm
		gtri.material_override = timber_mat
		gtri.position = Vector3(fx, 0.32 + fh + 0.60, fz + fd * 0.5 + 0.02)
		h.add_child(gtri)

		_add_window(h, Vector3(fx + 0.48, 1.15, fz + fd * 0.5 + 0.05), Vector2(0.78, 0.78), win_mats)
		_add_window(h, Vector3(mw * 0.5 - 0.68, 1.25, md * 0.5 + 0.05), Vector2(0.84, 0.84), win_mats)
		if with_banner:
			_add_banner(h, Vector3(fx, 0.32 + fh + 0.40, fz + fd * 0.5 + 0.11), Vector2(0.42, 0.82))
	else:
		# Clean compact single-gable cottage (like right-side cottage in Octopath II image!)
		var dq: MeshInstance3D = MeshInstance3D.new()
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(2.1, 1.95)
		dq.mesh = qm
		dq.material_override = door_mat
		dq.position = Vector3(0.0 if mw >= 4.6 else -0.35, 1.26, md * 0.5 + 0.025)
		h.add_child(dq)
		_add_window(h, Vector3(mw * 0.5 - 0.68, 1.26, md * 0.5 + 0.05), Vector2(0.84, 0.84), win_mats)

	if mw >= 4.6:
		_add_window(h, Vector3(-mw * 0.5 + 0.64, 1.26, md * 0.5 + 0.05), Vector2(0.8, 0.84), win_mats)
	if with_dormer:
		var dx: float = mw * 0.23
		var dy: float = 0.32 + mh + 0.46
		var dz: float = 1.02
		add_box(h, Vector3(dx, dy, dz), Vector3(0.95, 0.82, 0.88), timber_mat, false, false)
		var dr: MeshInstance3D = MeshInstance3D.new()
		var dpm: PrismMesh = PrismMesh.new()
		dpm.size = Vector3(1.20, 0.65, 1.05)
		dr.mesh = dpm
		dr.material_override = roof_mat
		dr.position = Vector3(dx, dy + 0.68, dz)
		h.add_child(dr)
		_add_window(h, Vector3(dx, dy + 0.02, dz + 0.46), Vector2(0.78, 0.78), win_mats)

	add_box(h, Vector3(mw * 0.34, 0.32 + mh + 1.32, -0.55), Vector3(0.40, 1.05, 0.40), stone_mat, false, true)
	add_box(h,Vector3(mw*0.34,4.33,-0.55),Vector3(0.53,0.13,0.53),stone_mat,false,true)
	_cottage_joinery(h,mw,md,with_wing,with_dormer)


static func _cottage_joinery(h: Node3D, w: float, d: float, wing: bool, dormer: bool) -> void:
	# Gộp khung, vì kèo và mái hiên thành một lưới cho mỗi nhà.
	var oak := make_mat("res://assets/hd2d/wood_plank_floor.png",Vector3.ONE,0.94,Color("81563a"))
	var parts := Node3D.new()
	var z := d*0.5
	var x := w*0.5
	for side in [-1.0,1.0]:
		var sx := x*float(side)
		add_box(parts,Vector3(sx,1.39,z),Vector3(0.14,2.18,0.15),oak,false)
		add_box(parts,Vector3(sx,1.39,-z),Vector3(0.14,2.18,0.15),oak,false)
		add_box(parts,Vector3(sx,0.43,0),Vector3(0.13,0.14,d),oak,false)
		add_box(parts,Vector3(0,2.45,(z+0.31)*side),Vector3(w+0.73,0.15,0.13),oak,false)
		for end in [-1.0,1.0]:
			var rake := add_box(parts,Vector3(sx+0.32*side,3.27,0.81*end),Vector3(0.11,0.12,2.39),oak,false)
			rake.rotation.x = end*atan2(1.65,1.625)
		var yy := 0.41 if side < 0 else 2.27
		add_box(parts,Vector3(0,yy,z+0.012),Vector3(w,0.11,0.018),oak,false)
		var brace := add_box(parts,Vector3(sx-0.25*side,2.03,z+0.055),Vector3(0.085,0.62,0.09),oak,false)
		brace.rotation.z = side*0.78
		if wing:
			var verge := add_box(parts,Vector3(-0.45+side*0.645,2.84,2.215),Vector3(0.105,2.02,0.13),oak,false)
			verge.rotation.z = side*atan2(1.285,1.48)
			add_box(parts,Vector3(-0.45+side*1.0,1.23,1.975),Vector3(0.11,1.83,0.14),oak,false)
		if dormer:
			add_box(parts,Vector3(w*0.23+side*0.47,2.92,1.46),Vector3(0.08,0.85,0.1),oak,false)
	if not wing:
		var cx := 0.0 if w>=4.6 else -0.35
		var awning := add_box(parts,Vector3(cx,2.31,z+0.29),Vector3(2.29,0.1,0.7),oak,false)
		awning.rotation.x = 0.27
		for off in [-1.04,1.04]:
			add_box(parts,Vector3(cx+off,1.29,z+0.06),Vector3(0.1,1.98,0.13),oak,false)
			var support := add_box(parts,Vector3(cx+off,2.03,z+0.25),Vector3(0.08,0.49,0.09),oak,false)
			support.rotation.x = 0.82
	var tool := SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for part in parts.get_children():
		tool.append_from(part.mesh,0,part.transform)
	parts.free()
	var detail := MeshInstance3D.new()
	detail.mesh = tool.commit()
	detail.material_override = oak
	h.add_child(detail)



static func _bed_quad(parent: Node3D, pos: Vector3, size: Vector2, rot: Vector3, mat: Material) -> void:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = size
	mi.mesh = q
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = rot
	parent.add_child(mi)


# Tái sử dụng hình học. Mỗi cửa có vật liệu kính riêng để đổi sáng theo giờ.
static var _casements := {}

static func _window_part(st: SurfaceTool, pos: Vector3, size: Vector3, tint: Color) -> void:
	var box := BoxMesh.new()
	box.size = size
	var arrays := box.get_mesh_arrays()
	var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var normals: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	for i in arrays[Mesh.ARRAY_INDEX]:
		st.set_normal(normals[i])
		st.set_color(tint.srgb_to_linear())
		st.add_vertex(pos + verts[i])


static func _casement_mesh(kind: int, small: bool) -> ArrayMesh:
	var key := kind + (4 if small else 0)
	if _casements.has(key):
		return _casements[key]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var paint: Color = [Color("4e6044"),Color("745040"),Color("465660")][kind]
	var oak := Color("493225")
	var trim := Color("926543")
	var iron := Color("332e2b")
	_window_part(st,Vector3.ZERO,Vector3(0.78,1.04,0.083),oak)
	for side in [-1.0,1.0]:
		var sx := float(side)
		_window_part(st,Vector3(sx*0.35,0,0.06),Vector3(0.075,1.0,0.09),trim)
		_window_part(st,Vector3(0,sx*0.46,0.067),Vector3(0.71,0.065,0.09),trim)
		_window_part(st,Vector3(0,sx*0.143,0.087),Vector3(0.65,0.036,0.048),oak)
		if not small:
			for i in range(3):
				var plank := paint.lightened(0.045*i)
				_window_part(st,Vector3(sx*(0.438+i*0.067),0,0.016),Vector3(0.064,0.92,0.087),plank)
			for y in [-0.32,0.32]:
				_window_part(st,Vector3(sx*0.505,y,0.074),Vector3(0.208,0.063,0.04),iron)
				_window_part(st,Vector3(sx*0.552,y,0.098),Vector3(0.026,0.028,0.016),Color("c39b63"))
		_window_part(st,Vector3(sx*0.3,-0.625,0.065),Vector3(0.09,0.19,0.18),oak)
	_window_part(st,Vector3(0,0,0.087),Vector3(0.04,0.91,0.05),oak)
	_window_part(st,Vector3(0,0.53,0.063),Vector3(0.94,0.086,0.2),oak)
	_window_part(st,Vector3(0,0.582,0.07),Vector3(0.98,0.03,0.215),trim)
	_window_part(st,Vector3(0,-0.52,0.075),Vector3(1.0,0.095,0.29),trim)
	_window_part(st,Vector3(0,-0.57,0.065),Vector3(0.89,0.044,0.23),oak)
	var result := st.commit()
	_casements[key] = result
	return result


static func _add_window(parent: Node3D, pos: Vector3, size: Vector2, win_mats: Array) -> void:
	var small := pos.y>2.5
	var style := absi(roundi(parent.position.x*2+parent.position.z))%3
	var frame := MeshInstance3D.new()
	frame.name = "Casement"
	frame.mesh = _casement_mesh(style,small)
	var wood := StandardMaterial3D.new()
	wood.vertex_color_use_as_albedo = true
	wood.roughness = 0.9
	frame.material_override = wood
	frame.set_meta("own_mat", BaseMaterial3D.TRANSPARENCY_DISABLED)
	frame.position = pos
	frame.scale = Vector3(size.x,size.y,1.0)
	parent.add_child(frame,true)
	var glass := MeshInstance3D.new()
	var pane := QuadMesh.new()
	pane.size = Vector2(0.655,0.88)
	glass.mesh = pane
	glass.position.z = 0.052
	glass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var wm := StandardMaterial3D.new()
	wm.albedo_color = Color("806b51") if style!=2 else Color("667376")
	wm.roughness = 0.34
	wm.emission_enabled = true
	wm.emission = Color(1.0,0.65,0.26)
	wm.emission_energy_multiplier = 0.18
	win_mats.append(wm)
	glass.material_override = wm
	glass.set_meta("own_mat",BaseMaterial3D.TRANSPARENCY_DISABLED)
	frame.add_child(glass)


static func _add_banner(parent: Node3D, pos: Vector3, size: Vector2) -> void:
	var bm: StandardMaterial3D = make_mat("res://assets/hd2d/banner_red.png", Vector3(1, 1, 1), 0.85)
	bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	bm.alpha_scissor_threshold = 0.5
	bm.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = size
	mi.mesh = q
	mi.material_override = bm
	mi.position = pos
	parent.add_child(mi)


static func _build_market_stall(parent: Node3D, pos: Vector3, mat_wood: Material) -> void:
	## Cozy red-canopy Octopath II market stall!
	var st: Node3D = Node3D.new()
	st.position = pos
	parent.add_child(st)
	var cloth_m: StandardMaterial3D = StandardMaterial3D.new()
	cloth_m.albedo_color = Color(0.58, 0.16, 0.16)
	cloth_m.roughness = 0.90
	add_box(st, Vector3(0.0, 0.42, 0.0), Vector3(2.2, 0.82, 0.85), mat_wood, true, true)
	for px in [-1.02, 1.02]:
		for pz in [-0.36, 0.36]:
			add_box(st, Vector3(px, 1.05, pz), Vector3(0.10, 2.1, 0.10), mat_wood, false, true)
	var roof: MeshInstance3D = add_box(st, Vector3(0.0, 2.12, 0.0), Vector3(2.45, 0.14, 1.35), cloth_m, false, true)
	roof.rotation_degrees = Vector3(12.0, 0.0, 0.0)
	var trim := StandardMaterial3D.new()
	trim.albedo_color = Color("f2ce89")
	for i in range(11):
		add_box(st, Vector3((i-5)*0.22, 1.90, 0.64), Vector3(0.218, 0.2, 0.045), trim if i%2 else cloth_m, false, false)
	for row in range(3):
		var x := (row-1)*0.62
		var fruit := StandardMaterial3D.new()
		fruit.albedo_color = [Color("ca4025"),Color("ecaf35"),Color("8eac4b")][row]
		for z in [-0.28,0.28]:
			add_box(st, Vector3(x,0.89,z),Vector3(0.59,0.12,0.035),mat_wood,false)
			add_box(st, Vector3(x+z,0.89,0),Vector3(0.035,0.12,0.54),mat_wood,false)
		for j in range(10):
			var center := Vector3(x+0.16*(j%3-1),0.93,0.16*(floori(j/3.0)-1)) if j<9 else Vector3(x+0.06,1.05,0.05)
			add_cyl(st,center,0.058,0.081,0.14,fruit,8,false,false)


static func _well_tex(name: String, tint: Color = Color.WHITE, rough: float = 0.9) -> StandardMaterial3D:
	return make_mat("res://assets/hd2d/well/%s.png" % name, Vector3(1, 1, 1), rough, tint)


## Vòng tường tròn (mặt ngoài hoặc mặt trong) có UV quấn quanh, dùng cho thành giếng.
static func _well_ring(parent: Node3D, r: float, y0: float, y1: float, segs: int, u_rep: float, mat: Material, inward: bool) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in segs:
		var a0: float = TAU * float(i) / float(segs)
		var a1: float = TAU * float(i + 1) / float(segs)
		var p0 := Vector3(cos(a0) * r, y0, sin(a0) * r)
		var p1 := Vector3(cos(a1) * r, y0, sin(a1) * r)
		var q0 := Vector3(p0.x, y1, p0.z)
		var q1 := Vector3(p1.x, y1, p1.z)
		var u0: float = u_rep * float(i) / float(segs)
		var u1: float = u_rep * float(i + 1) / float(segs)
		var n0 := Vector3(cos(a0), 0.0, sin(a0)) * (-1.0 if inward else 1.0)
		var n1 := Vector3(cos(a1), 0.0, sin(a1)) * (-1.0 if inward else 1.0)
		var tri := [[p0, n0, Vector2(u0, 1.0)], [q0, n0, Vector2(u0, 0.0)], [q1, n1, Vector2(u1, 0.0)],
			[p0, n0, Vector2(u0, 1.0)], [q1, n1, Vector2(u1, 0.0)], [p1, n1, Vector2(u1, 1.0)]]
		if not inward:   # Godot: mặt trước theo chiều kim đồng hồ
			tri = [tri[0], tri[2], tri[1], tri[3], tri[5], tri[4]]
		for v in tri:
			st.set_normal(v[1])
			st.set_uv(v[2])
			st.add_vertex(v[0])
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	parent.add_child(mi)
	return mi


## Đĩa tròn phẳng (mặt nước, đáy giếng).
static func _well_disc(parent: Node3D, r: float, y: float, segs: int, mat: Material) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in segs:
		var a0: float = TAU * float(i) / float(segs)
		var a1: float = TAU * float(i + 1) / float(segs)
		for v in [Vector3.ZERO, Vector3(cos(a1), 0.0, sin(a1)), Vector3(cos(a0), 0.0, sin(a0))]:
			st.set_normal(Vector3.UP)
			st.set_uv(Vector2(0.5 + v.x * 0.5, 0.5 + v.z * 0.5))
			st.add_vertex(Vector3(v.x * r, y, v.z * r))
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


static func _well_bucket(parent: Node3D, pos: Vector3, scale: float, with_handle: bool) -> Node3D:
	var b := Node3D.new()
	b.position = pos
	parent.add_child(b)
	var stave := _well_tex("bucket", Color.WHITE, 0.85)
	var inside := StandardMaterial3D.new()
	inside.albedo_color = Color(0.30, 0.20, 0.13)
	add_cyl(b, Vector3(0.0, 0.14 * scale, 0.0), 0.17 * scale, 0.13 * scale, 0.28 * scale, stave, 14, false, true)
	add_cyl(b, Vector3(0.0, 0.265 * scale, 0.0), 0.155 * scale, 0.155 * scale, 0.02, inside, 14, false, false)
	if with_handle:
		var iron := StandardMaterial3D.new()
		iron.albedo_color = Color(0.22, 0.22, 0.25)
		iron.metallic = 0.6
		iron.roughness = 0.5
		for k in 7:
			var t: float = PI * float(k) / 6.0
			var seg := add_box(b, Vector3(cos(t) * 0.17 * scale, (0.30 + sin(t) * 0.14) * scale, 0.0), Vector3(0.05, 0.018, 0.018) * scale * 1.4, iron, false, false)
			seg.rotation.z = t + PI * 0.5
	return b


static func build_stone_well(parent: Node3D, pos: Vector3, mat_stone: Material, forest: bool = false) -> void:
	## v1.03i: giếng đá vẽ lại chi tiết — thành tròn xếp đá cuội có rêu, bệ đá, nắp đá đẽo từng viên,
	## khung gỗ sồi có chân đá và thanh chống chéo, mái ván gỗ lợp so le, trục quay quấn thừng, tay quay sắt,
	## gầu treo trên miệng giếng, nước sâu tối, gầu và đá rơi quanh chân giếng.
	var w: Node3D = Node3D.new()
	w.name = "ClaraWell" if forest else "VillageWell"
	if forest:
		w.scale = Vector3.ONE * 0.82
	w.position = pos
	parent.add_child(w)
	var rng := RandomNumberGenerator.new()
	rng.seed = 4242
	var shaft_m := _well_tex("shaft")
	var plinth_m := _well_tex("plinth")
	var inner_m := _well_tex("inner")
	var cope_m := _well_tex("coping", Color(0.80, 0.78, 0.74))
	var timber_m := _well_tex("timber", Color.WHITE, 0.92)
	var shingle_m := _well_tex("shingles", Color.WHITE, 0.95)
	shingle_m.uv1_scale = Vector3(2.6, 1.6, 1.0)
	var rope_m := _well_tex("rope")
	var water_m := _well_tex("water", Color.WHITE, 0.08)
	water_m.metallic = 0.3
	water_m.metallic_specular = 0.9
	var iron_m := StandardMaterial3D.new()
	iron_m.albedo_color = Color(0.20, 0.21, 0.24)
	iron_m.metallic = 0.7
	iron_m.roughness = 0.45

	# va chạm: một khối trụ gọn quanh thành giếng
	var sb: StaticBody3D = StaticBody3D.new()
	var cs: CollisionShape3D = CollisionShape3D.new()
	var cyl_s: CylinderShape3D = CylinderShape3D.new()
	cyl_s.radius = 1.02
	cyl_s.height = 1.1
	cs.shape = cyl_s
	cs.position = Vector3(0.0, 0.55, 0.0)
	sb.add_child(cs)
	w.add_child(sb)

	# bệ đá thấp + thành giếng tròn (mặt ngoài, mặt trong), đáy tối và mặt nước
	_well_ring(w, 1.06, 0.0, 0.14, 28, 7.0, plinth_m, false)
	_well_disc(w, 1.06, 0.14, 28, plinth_m)
	_well_ring(w, 0.90, 0.0, 0.74, 28, 4.0, shaft_m, false)
	_well_ring(w, 0.66, -0.6, 0.74, 24, 3.0, inner_m, true)
	var deep := StandardMaterial3D.new()
	deep.albedo_color = Color(0.03, 0.04, 0.06)
	_well_disc(w, 0.66, -0.6, 24, deep)
	_well_disc(w, 0.66, 0.30, 24, water_m)
	# mặt trên thành giếng (vành đá giữa trong và ngoài) dưới lớp nắp
	var top_st := SurfaceTool.new()
	top_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 28:
		var a0: float = TAU * float(i) / 28.0
		var a1: float = TAU * float(i + 1) / 28.0
		var o0 := Vector3(cos(a0) * 0.90, 0.74, sin(a0) * 0.90)
		var o1 := Vector3(cos(a1) * 0.90, 0.74, sin(a1) * 0.90)
		var i0 := Vector3(cos(a0) * 0.66, 0.74, sin(a0) * 0.66)
		var i1 := Vector3(cos(a1) * 0.66, 0.74, sin(a1) * 0.66)
		for v in [i0, i1, o1, i0, o1, o0]:
			top_st.set_normal(Vector3.UP)
			top_st.set_uv(Vector2(v.x, v.z))
			top_st.add_vertex(v)
	var top_mi := MeshInstance3D.new()
	top_mi.mesh = top_st.commit()
	top_mi.material_override = mat_stone
	w.add_child(top_mi)

	# nắp đá đẽo: 14 viên, mỗi viên lệch nhẹ độ cao và góc
	var n_cap := 14
	for i in n_cap:
		var a: float = TAU * (float(i) + 0.5) / float(n_cap)
		var cap := add_box(w, Vector3(cos(a) * 0.79, 0.80 + rng.randf_range(-0.012, 0.012), sin(a) * 0.79),
			Vector3(0.36, 0.09, 0.30), cope_m, false, true)
		cap.rotation.y = -a + PI * 0.5 + rng.randf_range(-0.05, 0.05)
		cap.rotation.z = rng.randf_range(-0.03, 0.03)

	# vài viên đá nhỏ, rêu và cỏ quanh chân giếng
	var pebble_m := _well_tex("coping", Color(0.82, 0.80, 0.76))
	for i in 9:
		var a: float = rng.randf() * TAU
		var r: float = rng.randf_range(1.10, 1.40)
		var sz := rng.randf_range(0.07, 0.14)
		var pb := add_box(w, Vector3(cos(a) * r, sz * 0.35, sin(a) * r), Vector3(sz * 1.3, sz * 0.7, sz), pebble_m, false, false)
		pb.rotation.y = rng.randf() * TAU
	var grass_tex: Texture2D = load("res://assets/hd2d/octo/grass_clump.png") if ResourceLoader.exists("res://assets/hd2d/octo/grass_clump.png") else null
	if grass_tex:
		for i in 6:
			var a: float = TAU * float(i) / 6.0 + 0.4 + rng.randf_range(-0.2, 0.2)
			var g := Sprite3D.new()
			g.texture = grass_tex
			g.pixel_size = 0.0075
			g.shaded = true
			g.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
			g.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			g.position = Vector3(cos(a) * 1.08, grass_tex.get_height() * g.pixel_size * 0.5 - 0.02, sin(a) * 1.08)
			g.modulate = Color(0.85, 0.95, 0.80)
			w.add_child(g)

	# khung gỗ: 2 cột đứng trên chân đá vuông, xà ngang, thanh chống chéo
	for px in [-0.98, 0.98]:
		add_box(w, Vector3(px, 0.43, 0.0), Vector3(0.30, 0.86, 0.30), shaft_m, false, true)
		add_box(w, Vector3(px, 0.885, 0.0), Vector3(0.34, 0.05, 0.34), cope_m, false, true)
		add_box(w, Vector3(px, 1.60, 0.0), Vector3(0.16, 1.44, 0.16), timber_m, false, true)
		for sz in [-1.0, 1.0]:
			var br := add_box(w, Vector3(px * 0.86, 2.08, 0.0), Vector3(0.07, 0.42, 0.07), timber_m, false, false)
			br.rotation.z = -sz * 0.0 + (0.62 if px < 0 else -0.62)
	add_box(w, Vector3(0.0, 2.36, 0.0), Vector3(2.36, 0.14, 0.16), timber_m, false, true)
	# đinh sắt ở đầu cột
	for px in [-0.98, 0.98]:
		add_box(w, Vector3(px, 2.36, 0.085), Vector3(0.04, 0.04, 0.02), iron_m, false, false)

	if forest:
		# Open top keeps Clara and the water visible. Tie her ribbon to the right post.
		shaft_m.albedo_color = Color("b3bda4")
		timber_m.albedo_color = Color("b2a695")
		var cloth := StandardMaterial3D.new()
		cloth.albedo_color = Color("ca3440")
		add_box(w,Vector3(0.98,1.39,0),Vector3(0.19,0.11,0.19),cloth,false,false)
		add_box(w,Vector3(1.02,1.38,0.12),Vector3(0.13,0.135,0.08),cloth,false,false)
		var tail := add_box(w,Vector3(1.12,1.17,0.13),Vector3(0.105,0.49,0.036),cloth,false,false)
		tail.rotation.z = 0.42
		var fold := add_box(w,Vector3(0.98,1.22,0.14),Vector3(0.08,0.34,0.032),cloth,false,false)
		fold.rotation.z = -0.23
	else:
		_well_roof(w,timber_m,shingle_m)

	# trục quay quấn thừng + tay quay sắt + cán gỗ
	var roller := add_cyl(w, Vector3(0.0, 1.92, 0.0), 0.075, 0.075, 1.84, timber_m, 10, false, true)
	roller.rotation.z = PI * 0.5
	var coil := add_cyl(w, Vector3(-0.05, 1.92, 0.0), 0.12, 0.12, 0.50, rope_m, 12, false, false)
	coil.rotation.z = PI * 0.5
	add_box(w, Vector3(1.12, 1.92, 0.0), Vector3(0.20, 0.035, 0.035), iron_m, false, false)
	add_box(w, Vector3(1.21, 1.80, 0.0), Vector3(0.035, 0.26, 0.035), iron_m, false, false)
	var crank := add_cyl(w, Vector3(1.29, 1.68, 0.0), 0.03, 0.03, 0.18, timber_m, 6, false, false)
	crank.rotation.z = PI * 0.5
	# thừng thả xuống, gầu treo trên miệng giếng
	add_cyl(w, Vector3(0.10, 1.42, 0.0), 0.018, 0.018, 0.92, rope_m, 6, false, false)
	_well_bucket(w, Vector3(0.10, 0.66, 0.0), 0.9, true)
	if forest:
		return
	# gầu thứ 2 trên bệ, cạnh giếng
	var b2 := _well_bucket(w, Vector3(0.95, 0.14, 0.72), 1.0, true)
	b2.rotation.y = 0.6


static func _well_roof(w: Node3D, timber_m: Material, shingle_m: Material) -> void:
	# mái: 2 mặt ván lợp so le, đòn nóc, đầu hồi ván dọc
	var roof_w := 2.70
	var half := 0.95
	var pitch := deg_to_rad(36.0)
	var slope_len: float = half / cos(pitch) + 0.12
	for sgn in [-1.0, 1.0]:
		var pl := MeshInstance3D.new()
		var qm := PlaneMesh.new()
		qm.size = Vector2(roof_w, slope_len)
		pl.mesh = qm
		pl.material_override = shingle_m
		# mặt dưới mái (ván thô, tối)
		var under := add_box(w, Vector3.ZERO, Vector3(roof_w - 0.04, 0.05, slope_len - 0.02), timber_m, false, true)
		under.position = Vector3(0.0, 2.44 + tan(pitch) * half * 0.5 - 0.035, sgn * half * 0.5)
		under.rotation.x = sgn * pitch
		pl.position = Vector3(0.0, 2.44 + tan(pitch) * half * 0.5, sgn * half * 0.5)
		pl.rotation.x = sgn * pitch
		w.add_child(pl)
		# mép ván diềm dưới mái
		var fas := add_box(w, Vector3(0.0, 2.44 - 0.04, sgn * (half + 0.06)), Vector3(roof_w, 0.08, 0.04), timber_m, false, false)
		fas.rotation.x = sgn * pitch * 0.2
	add_box(w, Vector3(0.0, 2.44 + tan(pitch) * half + 0.03, 0.0), Vector3(roof_w + 0.08, 0.10, 0.12), timber_m, false, true)
	for px in [-1.0, 1.0]:
		var gab := MeshInstance3D.new()
		var pm := PrismMesh.new()
		pm.size = Vector3(half * 2.0 - 0.1, tan(pitch) * half - 0.02, 0.05)
		gab.mesh = pm
		gab.material_override = timber_m
		gab.position = Vector3(px * 1.12, 2.44 + (tan(pitch) * half) * 0.5, 0.0)
		gab.rotation.y = PI * 0.5
		w.add_child(gab)


static func _build_notice_board(parent: Node3D, pos: Vector3) -> void:
	## Bảng gỗ ván dọc dán giấy (truy nã mất tích, bản đồ đánh dấu, lịch nhà thờ...), khung gỗ có chân đá,
	## mái ván nhỏ, hộp đựng giấy và đàn chim sẻ trên đòn nóc.
	var nb := Node3D.new()
	nb.name = "NoticeBoard"
	nb.position = pos
	parent.add_child(nb)
	var timber_m := _well_tex("timber", Color.WHITE, 0.92)
	var shaft_m := _well_tex("shaft")
	var cope_m := _well_tex("coping", Color(0.80, 0.78, 0.74))
	var shingle_m := _well_tex("shingles", Color.WHITE, 0.95)
	shingle_m.uv1_scale = Vector3(1.8, 0.9, 1.0)
	var face_m := make_mat("res://assets/hd2d/notice/board_face.png", Vector3(1, 1, 1), 0.9, Color.WHITE)
	var iron_m := StandardMaterial3D.new()
	iron_m.albedo_color = Color(0.22, 0.22, 0.25)
	iron_m.metallic = 0.6
	iron_m.roughness = 0.5
	var bw := 1.50
	var bh := 0.90
	var cy := 1.22
	# chân đá + cột gỗ (có va chạm)
	for px in [-0.82, 0.82]:
		add_box(nb, Vector3(px, 0.14, 0.0), Vector3(0.26, 0.28, 0.26), shaft_m, false, true)
		add_box(nb, Vector3(px, 0.29, 0.0), Vector3(0.28, 0.03, 0.28), cope_m, false, false)
		add_box(nb, Vector3(px, 1.0, 0.0), Vector3(0.13, 1.46, 0.13), timber_m, true, true)
	# tấm ván sau + mặt giấy dán
	add_box(nb, Vector3(0.0, cy, -0.02), Vector3(bw, bh, 0.06), timber_m, false, true)
	var face := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(bw - 0.04, bh - 0.04)
	face.mesh = qm
	face.material_override = face_m
	face.position = Vector3(0.0, cy, 0.015)
	nb.add_child(face)
	# khung nẹp quanh mặt bảng
	add_box(nb, Vector3(0.0, cy + bh * 0.5 + 0.03, 0.02), Vector3(bw + 0.10, 0.07, 0.09), timber_m, false, true)
	add_box(nb, Vector3(0.0, cy - bh * 0.5 - 0.03, 0.02), Vector3(bw + 0.10, 0.07, 0.09), timber_m, false, true)
	for px in [-1.0, 1.0]:
		add_box(nb, Vector3(px * (bw * 0.5 + 0.02), cy, 0.02), Vector3(0.06, bh + 0.06, 0.09), timber_m, false, false)
	# góc sắt
	for px in [-1.0, 1.0]:
		for py in [-1.0, 1.0]:
			add_box(nb, Vector3(px * (bw * 0.5 + 0.01), cy + py * (bh * 0.5 + 0.02), 0.07), Vector3(0.09, 0.09, 0.01), iron_m, false, false)
	# mái ván nhỏ hai mái + đòn nóc
	var half := 0.30
	var pitch := deg_to_rad(30.0)
	var ry := cy + bh * 0.5 + 0.10
	var slope_len: float = half / cos(pitch) + 0.06
	for sgn in [-1.0, 1.0]:
		var pl := MeshInstance3D.new()
		var pm := PlaneMesh.new()
		pm.size = Vector2(bw + 0.34, slope_len)
		pl.mesh = pm
		pl.material_override = shingle_m
		pl.position = Vector3(0.0, ry + tan(pitch) * half * 0.5, sgn * half * 0.5)
		pl.rotation.x = sgn * pitch
		nb.add_child(pl)
		var under := add_box(nb, Vector3(0.0, ry + tan(pitch) * half * 0.5 - 0.03, sgn * half * 0.5), Vector3(bw + 0.30, 0.04, slope_len - 0.02), timber_m, false, true)
		under.rotation.x = sgn * pitch
	var ridge_y: float = ry + tan(pitch) * half + 0.03
	add_box(nb, Vector3(0.0, ridge_y, 0.0), Vector3(bw + 0.40, 0.07, 0.08), timber_m, false, true)
	# hộp gỗ nhỏ đựng giấy + cây bút lông dưới bảng
	add_box(nb, Vector3(0.48, cy - bh * 0.5 - 0.14, 0.12), Vector3(0.30, 0.16, 0.16), timber_m, false, true)
	var quill := add_box(nb, Vector3(0.40, cy - bh * 0.5 - 0.02, 0.12), Vector3(0.01, 0.16, 0.01), cope_m, false, false)
	quill.rotation.z = 0.4
	# chim sẻ đậu trên đòn nóc
	var birds := Node3D.new()
	birds.name = "PerchBirds"
	birds.set_script(load("res://scripts/hd2d/perch_birds.gd"))
	nb.add_child(birds)
	birds.setup([Vector3(-0.52, ridge_y, 0.0), Vector3(-0.18, ridge_y, 0.0), Vector3(0.36, ridge_y, 0.0)])


static func _build_park_bench(parent: Node3D, pos: Vector3, mat_wood: Material) -> void:
	## Detailed Slatted Wooden Park Bench with wrought-iron legs & backrest!
	var b: Node3D = Node3D.new()
	b.position = pos
	b.rotation.y = PI
	parent.add_child(b)
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.18, 0.20, 0.24)
	iron.metallic = 0.65
	iron.roughness = 0.45
	# Compact collider
	var sb: StaticBody3D = StaticBody3D.new()
	var cs: CollisionShape3D = CollisionShape3D.new()
	var bs: BoxShape3D = BoxShape3D.new()
	bs.size = Vector3(1.42, 0.72, 0.56)
	cs.shape = bs
	cs.position = Vector3(0.0, 0.36, 0.0)
	sb.add_child(cs)
	b.add_child(sb)
	# Wrought-iron side legs + armrests
	for ex in [-0.62, 0.62]:
		add_box(b, Vector3(ex, 0.20, -0.18), Vector3(0.06, 0.40, 0.06), iron, false, true)
		add_box(b, Vector3(ex, 0.38, 0.18), Vector3(0.06, 0.76, 0.06), iron, false, true)
		add_box(b, Vector3(ex, 0.52, 0.0), Vector3(0.07, 0.05, 0.44), iron, false, false)
	# Gỗ ghế nhỏ dùng màu và vân thuần, không lấy normal map của mặt ván lớn.
	mat_wood = mat_wood.duplicate() as StandardMaterial3D
	mat_wood.normal_enabled = false
	mat_wood.uv1_scale = Vector3(1,1,1)
	# Slatted wooden seat (3 planks) + slatted backrest (2 planks)
	for sz in [-0.14, 0.0, 0.14]:
		add_box(b, Vector3(0.0, 0.38, sz), Vector3(1.40, 0.045, 0.11), mat_wood, false, false)
	for by in [0.56, 0.70]:
		var sl: MeshInstance3D = add_box(b, Vector3(0.0, by, 0.235), Vector3(1.40, 0.09, 0.045), mat_wood, false, false)
		sl.rotation_degrees = Vector3(10.0, 0.0, 0.0)


static func _build_garden_plot(parent: Node3D, pos: Vector3, mat_soil: Material, crop_name: String) -> void:
	## Octopath Traveler Raised Furrowed Soil Bed with 2 rows of crisp upright pixel-art crops!
	add_box(parent, pos + Vector3(0.0, 0.055, 0.0), Vector3(2.05, 0.11, 1.15), mat_soil, false, false)
	var crop_path: String = "res://assets/hd2d/%s.png" % crop_name
	if not ResourceLoader.exists(crop_path):
		return
	var tex: Texture2D = load(crop_path)
	var px_sz: float = 0.0115 if crop_name == "crop_cabbage" else 0.0105
	for rz in [-0.28, 0.26]:
		for rx in [-0.64, 0.0, 0.64]:
			var sp: Sprite3D = Sprite3D.new()
			sp.texture = tex
			sp.pixel_size = px_sz
			sp.offset = Vector2(0.0, 28.0)
			sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			sp.shaded = true
			sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
			sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
			sp.position = pos + Vector3(rx, 0.09, rz)
			parent.add_child(sp)


static func _build_cruciform_church(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material, mat_cobble: Material) -> void:
	## v0.96: nhà thờ vẽ lại theo ảnh mẫu của người dùng (assets/source/church_ref.png, kiểu Octopath):
	## mặt tiền gothic đá vàng cắt từ ảnh (tools/gen_church_facade.py) dán lên khối 3D gian giữa + hai cánh mái dốc,
	## bậc đá bán nguyệt trước cửa, hàng rào sắt hai bên, bồn đá xanh đồng trước sân, lá thu rụng.
	## pos = chân mặt tiền, chính giữa cửa; nhà quay mặt về +z.
	const S: float = 0.021  # 1px ảnh mặt tiền = 0.021 m (cửa ~2.1 m, cao hơn Kael rõ)
	const DEPTH: float = 6.6
	var c: Node3D = Node3D.new()
	c.position = pos
	c.set_meta("vlift_children", true)   # village_levels: nền nhà thờ cao hơn sân trước
	parent.add_child(c)

	var warm_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 2.2, 1.0), 0.90, Color(0.93, 0.87, 0.70))
	var iron_m: StandardMaterial3D = StandardMaterial3D.new()
	iron_m.albedo_color = Color(0.13, 0.14, 0.16)
	iron_m.metallic = 0.55
	iron_m.roughness = 0.5
	var bronze_m: StandardMaterial3D = StandardMaterial3D.new()
	bronze_m.albedo_color = Color(0.20, 0.28, 0.27)
	bronze_m.metallic = 0.45
	bronze_m.roughness = 0.42

	var fac_tex: Texture2D = load("res://assets/hd2d/church_facade.png") if ResourceLoader.exists("res://assets/hd2d/church_facade.png") else null
	var fw: float = 474.0 * S
	var fh: float = 492.0 * S
	if fac_tex != null:
		fw = float(fac_tex.get_width()) * S
		fh = float(fac_tex.get_height()) * S
	var eave_h: float = (492.0 - 192.0) * S      # chân mái gian giữa
	var nave_hw: float = (432.0 - 262.5) * S      # nửa bề ngang gian giữa (tới mép trụ)
	var wing_out: float = fw * 0.5               # mép ngoài cánh
	var wing_h_out: float = (492.0 - 296.0) * S   # chiều cao tường ngoài cánh
	var wing_h_in: float = (492.0 - 199.0) * S

	# 1. Khối 3D phía sau mặt tiền
	add_box(c, Vector3(0.0, eave_h * 0.5, -DEPTH * 0.5), Vector3(nave_hw * 2.0, eave_h, DEPTH), warm_stone, true, true)
	var roof: MeshInstance3D = MeshInstance3D.new()
	var rpm: PrismMesh = PrismMesh.new()
	rpm.size = Vector3(nave_hw * 2.0 + 0.5, fh - eave_h, DEPTH + 0.3)
	roof.mesh = rpm
	roof.material_override = mat_roof
	roof.position = Vector3(0.0, eave_h + (fh - eave_h) * 0.5, -DEPTH * 0.5 - 0.2)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	c.add_child(roof)
	var wing_w: float = wing_out - nave_hw
	var wing_d: float = DEPTH - 1.2
	for sd in [-1.0, 1.0]:
		var wx: float = sd * (nave_hw + wing_w * 0.5)
		add_box(c, Vector3(wx, wing_h_out * 0.5, -wing_d * 0.5), Vector3(wing_w, wing_h_out, wing_d), warm_stone, true, true)
		var wr: MeshInstance3D = MeshInstance3D.new()
		var wpm: PrismMesh = PrismMesh.new()
		wpm.size = Vector3(wing_w + 0.12, wing_h_in - wing_h_out, wing_d)
		wpm.left_to_right = 1.0 if sd < 0.0 else 0.0
		wr.mesh = wpm
		wr.material_override = mat_roof
		wr.position = Vector3(wx - sd * 0.06, wing_h_out + (wing_h_in - wing_h_out) * 0.5, -wing_d * 0.5 - 0.05)
		wr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		c.add_child(wr)
	# tháp chuông nhỏ trên đỉnh mái (ảnh mẫu bị cắt ở trên, dựng thêm cho trọn)
	add_box(c, Vector3(0.0, fh + 0.55, -0.9), Vector3(0.95, 1.5, 0.95), warm_stone, false, true)
	var spire: MeshInstance3D = MeshInstance3D.new()
	var spm: PrismMesh = PrismMesh.new()
	spm.size = Vector3(1.15, 1.3, 1.15)
	spire.mesh = spm
	spire.material_override = mat_roof
	spire.position = Vector3(0.0, fh + 1.95, -0.9)
	c.add_child(spire)

	# 2. Mặt tiền vẽ từ ảnh mẫu
	if fac_tex != null:
		var fq: MeshInstance3D = MeshInstance3D.new()
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(fw, fh)
		fq.mesh = qm
		var fm: StandardMaterial3D = StandardMaterial3D.new()
		fm.albedo_texture = fac_tex
		fm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		fm.alpha_scissor_threshold = 0.5
		fm.roughness = 0.92
		fq.material_override = fm
		fq.position = Vector3(0.0, fh * 0.5, 0.03)
		fq.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		c.add_child(fq)

	# 3. Sân lát đá + bậc bán nguyệt trước cửa
	var court := mat_cobble.duplicate() as StandardMaterial3D
	court.uv1_scale = Vector3(6.3,5.6,1.0)
	var yard: MeshInstance3D = add_box(c, Vector3(0.0, 0.012, 4.3), Vector3(fw - 0.25, 0.024, 8.6), court, false, false)
	yard.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var step_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(1.6, 0.4, 1.0), 0.92, Color(0.72, 0.68, 0.58))
	var step_r: Array = [1.55, 1.25, 0.95]
	for k in range(step_r.size()):
		add_cyl(c, Vector3(0.0, 0.05 * float(k + 1), 0.0), step_r[k], step_r[k], 0.1 * float(k + 1), step_m, 24, false, true)

	# 4. Hàng rào sắt hai bên cửa (trụ đá ở đầu, chấn song có mũi giáo)
	var fence_z: float = 8.2
	var fence_h: float = 0.95
	for sd in [-1.0, 1.0]:
		var x_in: float = sd * 2.25
		var x_out: float = sd * (wing_out - 0.1)
		add_box(c, Vector3(x_in, 0.62, fence_z), Vector3(0.34, 1.24, 0.34), warm_stone, false, true)
		add_box(c, Vector3(x_in, 1.28, fence_z), Vector3(0.42, 0.10, 0.42), mat_stone, false, false)
		add_box(c, Vector3(x_out, 0.62, fence_z), Vector3(0.30, 1.24, 0.30), warm_stone, false, true)
		var run: float = absf(x_out - x_in) - 0.3
		var mid: float = (x_in + x_out) * 0.5
		for ry in [0.16, fence_h - 0.12]:
			add_box(c, Vector3(mid, ry, fence_z), Vector3(run, 0.05, 0.05), iron_m, false, false)
		add_box(c, Vector3(mid, fence_h * 0.55, fence_z), Vector3(run, 0.03, 0.03), iron_m, false, false)
		var nb: int = int(run / 0.15)
		for b in range(nb + 1):
			var bx: float = mid - run * 0.5 + run * float(b) / float(nb)
			add_box(c, Vector3(bx, fence_h * 0.5 + 0.04, fence_z), Vector3(0.028, fence_h, 0.028), iron_m, false, false)
			add_box(c, Vector3(bx, fence_h + 0.1, fence_z), Vector3(0.06, 0.07, 0.06), iron_m, false, false)
		# Bó vỉa thấp dọc hai cạnh sân.
		add_box(c, Vector3(x_out, 0.08, fence_z * 0.5), Vector3(0.2, 0.16, fence_z), warm_stone, false, true)
		# va chạm: một khối vô hình cho cả đoạn rào
		var sb: StaticBody3D = StaticBody3D.new()
		var cs: CollisionShape3D = CollisionShape3D.new()
		var bs: BoxShape3D = BoxShape3D.new()
		bs.size = Vector3(run + 0.4, 1.2, 0.3)
		cs.shape = bs
		sb.position = Vector3(mid, 0.6, fence_z)
		sb.add_child(cs)
		c.add_child(sb)

	# 5. Bồn đá xanh đồng trước sân (như ảnh mẫu)
	var ux: float = 4.12
	var uz: float = 6.65
	add_box(c, Vector3(ux, 0.2, uz), Vector3(0.75, 0.4, 0.75), mat_stone, true, true)
	add_cyl(c, Vector3(ux, 0.75, uz), 0.13, 0.18, 0.75, bronze_m, 10, false, true)
	add_cyl(c, Vector3(ux, 1.32, uz), 0.62, 0.16, 0.42, bronze_m, 14, false, true)
	add_cyl(c, Vector3(ux, 1.55, uz), 0.64, 0.64, 0.05, bronze_m, 14, false, false)

	# 6. Cây thu lá cam quanh nhà thờ + lá rụng
	var autumn: Color = Color(1.35, 0.74, 0.46)
	_tag_tree(add_prop_spr(c, "res://assets/env/tree_oak.png", Vector3(-wing_out - 1.3, 0.0, 2.1), 0.048, true, autumn))  # tán không chạm tường
	_tag_tree(add_prop_spr(c, "res://assets/env/tree_oak.png", Vector3(wing_out + 1.7, 0.0, -3.6), 0.044, true, autumn))
	var leaf_m: StandardMaterial3D = StandardMaterial3D.new()
	leaf_m.albedo_color = Color(0.62, 0.26, 0.12)
	leaf_m.roughness = 1.0
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 1906
	for li in range(70):
		var lp: Vector3 = Vector3(rng.randf_range(-wing_out - 0.6, wing_out + 0.6), 0.03, rng.randf_range(0.3, 6.2))
		if absf(lp.x) < 1.2 and lp.z < 2.0:
			continue
		var lf: MeshInstance3D = add_box(c, lp, Vector3(rng.randf_range(0.10, 0.22), 0.01, rng.randf_range(0.08, 0.16)), leaf_m, false, false)
		lf.rotation.y = rng.randf() * TAU
		lf.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF


static func _build_garan_forge(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> OmniLight3D:
	var f := Node3D.new()
	f.position = pos
	f.name = "GaranSmithy"
	parent.add_child(f)
	var oak := make_mat("res://assets/hd2d/wood_carved.png",Vector3.ONE,0.9,Color("99694c"))
	var iron := StandardMaterial3D.new()
	iron.albedo_color = Color("393941")
	iron.metallic = 0.42
	var ash := StandardMaterial3D.new()
	ash.albedo_color = Color("231e22")
	add_box(f,Vector3(0,-0.09,0),Vector3(5.6,0.21,3.9),mat_stone,false)
	add_box(f,Vector3(0,1.45,-1.64),Vector3(5.2,2.9,0.26),mat_stone)
	for x in [-2.45,2.45]:
		for z in [-1.45,1.41]:
			add_box(f,Vector3(x,1.51,z),Vector3(0.24,3.02,0.24),oak)
			add_box(f,Vector3(x,0.21,z),Vector3(0.42,0.42,0.42),mat_stone)
			for y in [0.51,2.58]:
				add_box(f,Vector3(x,y,z),Vector3(0.27,0.11,0.27),iron,false)
			add_box(f,Vector3(x*0.84,2.57,z),Vector3(0.16,1.08,0.17),oak,false).rotation.z = signf(x)*0.78
	# Only the canopy fades as Kael steps underneath.
	var canopy := Node3D.new()
	canopy.position.z = 1.91
	f.add_child(canopy)
	canopy.add_to_group("occluder_house")
	canopy.set_meta("fade_width",3.1)
	for side in [-1,1]:
		var z: float = side*1.02-1.91
		add_box(canopy,Vector3(0,3.47,z),Vector3(5.98,0.16,2.34),mat_roof,false).rotation.x=side*0.47
		add_box(canopy,Vector3(0,2.91,side*1.98-1.91),Vector3(6.04,0.18,0.18),oak,false)
	add_box(canopy,Vector3(0,4.02,-1.91),Vector3(6.1,0.16,0.22),iron,false)
	# Stone firebox with a recessed bed of coals and stepped flue.
	add_box(f,Vector3(-1.18,0.36,-0.59),Vector3(1.86,0.72,1.82),mat_stone)
	for x in [-1.93,-0.43]:
		add_box(f,Vector3(x,1.16,-0.7),Vector3(0.36,0.9,1.6),mat_stone)
	add_box(f,Vector3(-1.18,1.15,-1.36),Vector3(1.15,0.88,0.17),ash,false)
	add_box(f,Vector3(-1.18,0.76,-0.49),Vector3(1.15,0.09,1.42),ash,false)
	for j in range(4):
		add_box(f,Vector3(-1.18,1.74+j*0.23,-0.68),Vector3(2.03-j*0.29,0.24,1.8-j*0.23),mat_stone)
	add_box(f,Vector3(-1.18,3.46,-0.68),Vector3(0.91,2.12,0.95),mat_stone)
	add_box(f,Vector3(-1.18,4.55,-0.68),Vector3(1.14,0.19,1.15),iron,false)
	var fl := OmniLight3D.new()
	fl.light_color = Color("ff893b")
	fl.light_energy = 2.2
	fl.omni_range = 4.6
	fl.position = Vector3(-1.18,1.12,0.2)
	f.add_child(fl)
	var ember := StandardMaterial3D.new()
	ember.albedo_color = Color("ff7320")
	ember.emission_enabled = true
	ember.emission = Color("ff5c0b")
	for i in range(9):
		add_box(fl,Vector3((i%3-1)*0.29,-0.3,-0.22-0.27*int(i/3)),Vector3(0.24,0.09+0.04*(i%2),0.21),ember,false,false)
	fl.visible=false
	# Workbench, hanging tongs, billets and horned anvil on a banded stump.
	add_box(f,Vector3(1.18,0.41,-1.03),Vector3(1.93,0.82,0.8),oak)
	for i in range(4):
		var x := 0.45+0.47*i
		add_box(f,Vector3(x,1.65,-1.41),Vector3(0.06,0.78,0.08),oak,false)
		add_box(f,Vector3(x,1.99,-1.39),Vector3(0.31,0.15,0.14),iron,false)
		add_box(f,Vector3(x,0.9,-0.99),Vector3(0.38,0.14,0.3),iron,false)
	# The smith's 34-pixel figure is about 1.19 units tall. Face at 16 pixels.
	var anvil := Node3D.new()
	anvil.name = "Anvil"
	anvil.position = Vector3(1.18,0.015,1.18)
	f.add_child(anvil)
	var steel := iron.duplicate() as StandardMaterial3D
	steel.albedo_color = Color("858991")
	steel.roughness = 0.48
	add_box(anvil,Vector3(0,0.146,0),Vector3(0.39,0.292,0.36),oak,false)
	for y in [0.052,0.253]:
		add_box(anvil,Vector3(0,y,0),Vector3(0.408,0.036,0.375),iron,false)
	add_box(anvil,Vector3(0,0.317,0),Vector3(0.398,0.05,0.31),iron,false)
	add_box(anvil,Vector3(0,0.395,0),Vector3(0.205,0.11,0.18),iron,false)
	add_box(anvil,Vector3(0,0.456,0),Vector3(0.32,0.035,0.195),iron,false)
	add_box(anvil,Vector3(0,0.505,0),Vector3(0.518,0.077,0.213),iron,false)
	add_box(anvil,Vector3(0,0.552,0),Vector3(0.528,0.016,0.217),steel,false)
	var horn := MeshInstance3D.new()
	var taper := CylinderMesh.new()
	taper.bottom_radius = 0.085
	taper.top_radius = 0.012
	taper.height = 0.235
	taper.radial_segments = 8
	horn.mesh = taper
	horn.material_override = steel
	horn.position = Vector3(0.372,0.489,0)
	horn.rotation.z = -PI*0.5+0.18
	anvil.add_child(horn)
	_footprint(anvil,Vector3(0.61,0.56,0.375),0.048)
	return fl


static func _build_low_rail_segment(parent: Node3D, a: Vector3, b: Vector3, mat: Material) -> void:
	## Low rustic 0.54m split-rail fence (posts + 2 slender horizontal rails + invisible collider)
	var dir_v: Vector3 = b - a
	var dist: float = dir_v.length()
	if dist < 0.2:
		return
	var mid: Vector3 = (a + b) * 0.5
	var yaw: float = atan2(dir_v.x, dir_v.z)
	var n_posts: int = maxi(2, int(round(dist / 1.9)) + 1)
	for i in range(n_posts):
		var p: Vector3 = a.lerp(b, float(i) / float(n_posts - 1))
		add_box(parent, p + Vector3(0.0, 0.28, 0.0), Vector3(0.11, 0.56, 0.11), mat, false, true)
	var r1: MeshInstance3D = add_box(parent, mid + Vector3(0.0, 0.44, 0.0), Vector3(0.07, 0.08, dist), mat, false, true)
	r1.rotation.y = yaw
	var r2: MeshInstance3D = add_box(parent, mid + Vector3(0.0, 0.20, 0.0), Vector3(0.07, 0.08, dist), mat, false, false)
	r2.rotation.y = yaw
	var col: MeshInstance3D = add_box(parent, mid + Vector3(0.0, 0.30, 0.0), Vector3(0.16, 0.60, dist), mat, true, false)
	col.rotation.y = yaw
	col.visible = false


static func _build_wide_yard_fence(parent: Node3D, center: Vector3, w: float, d: float, mat_wood: Material) -> void:
	## Low airy split-rail yard fence (0.54m tall!) with wide 4.2m front opening!
	var hw: float = w * 0.5
	var hd: float = d * 0.5
	_build_low_rail_segment(parent, center + Vector3(-hw, 0.0, -hd), center + Vector3(hw, 0.0, -hd), mat_wood)
	_build_low_rail_segment(parent, center + Vector3(-hw, 0.0, -hd), center + Vector3(-hw, 0.0, hd), mat_wood)
	_build_low_rail_segment(parent, center + Vector3(hw, 0.0, -hd), center + Vector3(hw, 0.0, hd), mat_wood)
	var side_w: float = maxf(1.2, (w - 4.2) * 0.5)
	_build_low_rail_segment(parent, center + Vector3(-hw, 0.0, hd), center + Vector3(-hw + side_w, 0.0, hd), mat_wood)
	_build_low_rail_segment(parent, center + Vector3(hw - side_w, 0.0, hd), center + Vector3(hw, 0.0, hd), mat_wood)


static func _build_graveyard(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> void:
	var g: Node3D = Node3D.new()
	g.position = pos
	parent.add_child(g)
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.22, 0.24, 0.28)
	iron.metallic = 0.55
	iron.roughness = 0.60
	_build_wide_yard_fence(g, Vector3.ZERO, 13.0, 10.76, iron)
	add_box(g, Vector3(2.4, 0.85, -1.8), Vector3(1.9, 1.7, 1.8), mat_stone, true, true)
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(2.3, 0.95, 2.2)
	rm.mesh = pm
	rm.material_override = mat_roof
	rm.position = Vector3(2.4, 2.15, -1.8)
	g.add_child(rm)
	for gx in [-5.1, -3.55, -1.85, 1.5, 3.1, 4.85]:
		for gz in [-3.85, -2.0, 0.0, 1.8]:
			# Chừa chòi gác bên phải và mộ mới ở hàng trước bên trái.
			if (gx > 0 and gx < 4 and gz == -2.0) or (gx == -1.85 and gz > 0):
				continue
			add_box(g, Vector3(gx, 0.38, gz), Vector3(0.42, 0.76, 0.16), mat_stone, true, true)


# One shared mesh per style. Merge static fittings by finish instead of drawing each rivet.
static var _lantern_models := {}


static func _strut(root: Node3D, a: Vector3, b: Vector3, width: float, finish: Material) -> void:
	var piece := add_box(root,(a+b)*0.5,Vector3(width,a.distance_to(b),width),finish,false,false)
	piece.basis = Basis(Quaternion(Vector3.UP,(b-a).normalized()))


static func _lantern_frame(lake: bool, y: float) -> ArrayMesh:
	if _lantern_models.has(y):
		return _lantern_models[y]
	var root := Node3D.new()
	var iron := make_mat("",Vector3.ONE,0.49,Color("39383b"))
	iron.metallic = 0.52
	var bronze := make_mat("",Vector3.ONE,0.38,Color("c69554"))
	bronze.metallic = 0.58
	var copper := make_mat("",Vector3.ONE,0.62,Color("44615b"))
	copper.metallic = 0.42
	var stone := _well_tex("coping",Color("bcb7a3"))
	var oak := _well_tex("timber")
	# Chamfered socket, mounting plate, fluted post and ferrules.
	add_cyl(root,Vector3.UP*0.075,0.255,0.285,0.15,stone,8)
	add_cyl(root,Vector3.UP*0.19,0.208,0.252,0.08,stone,8)
	add_cyl(root,Vector3.UP*0.255,0.18,0.20,0.05,iron,8)
	for i in range(4):
		var a := i*PI*0.5+PI*0.25
		add_cyl(root,Vector3(cos(a)*0.145,0.295,sin(a)*0.145),0.026,0.026,0.04,bronze,6)
	var top := y-0.38
	if lake:
		add_box(root,Vector3.UP*((top+0.28)*0.5),Vector3(0.18,top-0.28,0.18),oak,false)
		for h in [0.36,top-0.08]:
			add_box(root,Vector3.UP*h,Vector3(0.205,0.07,0.205),iron,false)
			add_cyl(root,Vector3(0,h,0.11),0.022,0.022,0.025,bronze,6).rotation.x = PI/2
	else:
		add_cyl(root,Vector3.UP*0.45,0.087,0.135,0.35,iron,10)
		add_cyl(root,Vector3.UP*((top+0.60)*0.5),0.064,0.080,top-0.60,iron,10)
		for h in [0.34,0.61,0.68,top-0.3,top-0.06]:
			var radius := 0.144 if h<0.4 else 0.096
			add_cyl(root,Vector3.UP*h,radius,radius,0.037,bronze,10)
		for i in range(4):
			var side := Vector3.RIGHT.rotated(Vector3.UP,i*PI*0.5)
			_strut(root,Vector3.UP*0.69+side*0.078,Vector3.UP*(top-0.30)+side*0.066,0.021,bronze)
			_strut(root,Vector3.UP*(top-0.25),Vector3.UP*(top+0.045)+side*0.19,0.046,iron)
	# Splayed glazing bars, divided transom and a ribbed copper rain cap.
	add_cyl(root,Vector3.UP*(y-0.35),0.235,0.11,0.12,iron,6)
	add_cyl(root,Vector3.UP*(y-0.285),0.247,0.247,0.034,bronze,6)
	add_cyl(root,Vector3.UP*(y-0.247),0.206,0.237,0.048,iron,6)
	add_cyl(root,Vector3.UP*(y+0.135),0.256,0.256,0.023,bronze,6)
	add_cyl(root,Vector3.UP*(y+0.251),0.295,0.26,0.052,iron,6)
	add_cyl(root,Vector3.UP*(y+0.293),0.329,0.329,0.034,bronze,6)
	add_cyl(root,Vector3.UP*(y+0.417),0.073,0.33,0.22,copper,6)
	for i in range(6):
		var angle := TAU*i/6.0
		var v := Vector3(sin(angle),0,cos(angle))
		_strut(root,v*0.197+Vector3.UP*(y-0.24),v*0.255+Vector3.UP*(y+0.24),0.039,iron)
		_strut(root,v*0.328+Vector3.UP*(y+0.31),v*0.071+Vector3.UP*(y+0.531),0.023,bronze)
	add_cyl(root,Vector3.UP*(y+0.546),0.064,0.085,0.054,iron,8)
	add_cyl(root,Vector3.UP*(y+0.622),0.008,0.066,0.116,bronze,8)
	var merged := ArrayMesh.new()
	var batches := {}
	for part in root.get_children():
		var finish: Material = part.material_override
		if not batches.has(finish):
			var tool := SurfaceTool.new()
			tool.begin(Mesh.PRIMITIVE_TRIANGLES)
			tool.set_material(finish)
			batches[finish] = tool
		batches[finish].append_from(part.mesh,0,part.transform)
	for batch in batches.values():
		batch.commit(merged)
	root.free()
	_lantern_models[y] = merged
	return merged


static func build_lantern(parent: Node3D, pos: Vector3, lake: bool = false, trail: bool = false) -> OmniLight3D:
	var lamp := Node3D.new()
	lamp.name = "TrailLantern" if trail else ("LakesideLantern" if lake else "PeacehavenLantern")
	lamp.position = pos
	parent.add_child(lamp,true)
	var y := 1.76 if trail else (1.24 if lake else 2.14)
	var frame := MeshInstance3D.new()
	frame.mesh = _lantern_frame(lake,y)
	lamp.add_child(frame)
	var body := StaticBody3D.new()
	var hit := CollisionShape3D.new()
	var foot := CylinderShape3D.new()
	foot.radius = 0.245
	foot.height = y-0.25
	hit.shape = foot
	hit.position.y = foot.height*0.5
	body.add_child(hit)
	lamp.add_child(body)
	var glass := ShaderMaterial.new()
	glass.shader = preload("res://shaders/lantern_glass.gdshader")
	glass.set_shader_parameter("phase",pos.x*1.37+pos.z)
	add_cyl(lamp,Vector3.UP*y,0.242,0.183,0.47,glass,6,false,false)
	var ol := OmniLight3D.new()
	ol.light_color = Color("ffb660")
	ol.light_energy = 0.0
	ol.omni_range = 3.8 if lake else 6.4
	ol.position = Vector3(0,y,0)
	ol.shadow_enabled = false
	ol.set_meta("glass",glass)
	ol.set_meta("power",0.54 if lake else 1.0)
	ol.add_to_group("outdoor_lanterns")
	lamp.add_child(ol)
	return ol


# ==============================================================================
# 4. MAP_CHURCH_CRYPT (Subterranean Sacrifice Ritual & Barrier Crystal!)
# ==============================================================================
static func build_church_crypt(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {
		"crystal": null,
		"crystal_light": null,
		"beam": null,
		"diary_node": null,
		"candle_lights": [],
		"candle_flames": [],
		"crystal_mat": null,
		"crystal_core": null,
		"crystal_cracks": [],
		"crystal_rings": [],
	}
	var floor_m: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(7.0, 7.0, 1.0), 0.94, Color(0.32, 0.28, 0.38))
	var wall_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(5.0, 2.2, 1.0), 0.95, Color(0.28, 0.24, 0.34))

	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(14.4, 0.40, 14.4), floor_m, true, true)
	add_box(parent, Vector3(0.0, 2.4, -7.2), Vector3(14.6, 4.8, 0.4), wall_m, true, true)
	add_box(parent, Vector3(-7.2, 2.4, 0.0), Vector3(0.4, 4.8, 14.6), wall_m, true, true)
	add_box(parent, Vector3(7.2, 2.4, 0.0), Vector3(0.4, 4.8, 14.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.22, 7.2), Vector3(14.6, 0.44, 0.4), wall_m, true, false)

	for px in [-4.6, 4.6]:
		for pz in [-4.2, 2.4]:
			add_box(parent, Vector3(px, 2.4, pz), Vector3(0.88, 4.8, 0.88), wall_m, true, true)

	add_box(parent, Vector3(0.0, 0.18, -2.6), Vector3(5.2, 0.36, 4.2), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.68, -2.2), Vector3(2.2, 0.72, 1.05), wall_m, true, true)

	var crys_root: Node3D = Node3D.new()
	crys_root.position = Vector3(0.0, 2.75, -3.4)
	parent.add_child(crys_root)
	_build_barrier_crystal(crys_root, refs)

	var beam: MeshInstance3D = MeshInstance3D.new()
	var bcm: CylinderMesh = CylinderMesh.new()
	bcm.top_radius = 0.08
	bcm.bottom_radius = 0.14
	bcm.height = 2.2
	beam.mesh = bcm
	var bmat: StandardMaterial3D = StandardMaterial3D.new()
	bmat.albedo_color = Color(0.86, 0.42, 1.0, 0.72)
	bmat.emission_enabled = true
	bmat.emission = Color(0.78, 0.30, 1.0)
	bmat.emission_energy_multiplier = 2.4
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	beam.material_override = bmat
	beam.position = Vector3(0.0, 1.85, -2.8)
	beam.rotation_degrees = Vector3(-28.0, 0.0, 0.0)
	parent.add_child(beam)
	refs["beam"] = beam

	add_box(parent, Vector3(-2.8, 0.48, 2.8), Vector3(0.72, 0.96, 0.60), wall_m, true, true)
	var diary: MeshInstance3D = MeshInstance3D.new()
	var dbm: BoxMesh = BoxMesh.new()
	dbm.size = Vector3(0.38, 0.07, 0.28)
	diary.mesh = dbm
	var dmat: StandardMaterial3D = StandardMaterial3D.new()
	dmat.albedo_color = Color(0.62, 0.12, 0.16)
	dmat.emission_enabled = true
	dmat.emission = Color(0.95, 0.35, 0.35)
	dmat.emission_energy_multiplier = 0.85
	diary.material_override = dmat
	diary.position = Vector3(-2.8, 1.02, 2.8)
	parent.add_child(diary)
	refs["diary_node"] = diary
	var parchment := StandardMaterial3D.new()
	parchment.albedo_color = Color("d7b886")
	add_box(diary, Vector3(0.012,0,0.01), Vector3(0.37,0.042,0.28), parchment,false,false)
	add_box(diary, Vector3(-0.14,0.038,0), Vector3(0.018,0.008,0.26), parchment,false,false)
	add_box(diary, Vector3(0.13,0.04,0),Vector3(0.12,0.012,0.045),parchment,false,false)

	_build_crypt_candles(parent, refs)
	return refs


## Mặt khối tinh thể có cạnh sắc: lăng trụ n mặt + chóp nhọn trên/dưới, pháp tuyến phẳng từng mặt.
static func make_crystal_mesh(r: float, body_h: float, top_h: float, bot_h: float, sides: int = 6, seed_v: int = 1, twist: float = 0.0) -> ArrayMesh:
	var rnd: RandomNumberGenerator = RandomNumberGenerator.new()
	rnd.seed = seed_v
	var lo: Array[Vector3] = []
	var hi: Array[Vector3] = []
	for i in range(sides):
		var a: float = TAU * float(i) / float(sides) + rnd.randf_range(-0.12, 0.12)
		var k1: float = r * rnd.randf_range(0.82, 1.0)
		var k2: float = r * rnd.randf_range(0.70, 0.92)
		lo.append(Vector3(cos(a) * k1, -body_h * 0.5, sin(a) * k1))
		hi.append(Vector3(cos(a + twist) * k2, body_h * 0.5 + rnd.randf_range(-0.06, 0.06) * body_h, sin(a + twist) * k2))
	var top: Vector3 = Vector3(rnd.randf_range(-0.08, 0.08) * r, body_h * 0.5 + top_h, rnd.randf_range(-0.08, 0.08) * r)
	var bot: Vector3 = Vector3(0.0, -body_h * 0.5 - bot_h, 0.0)
	var st: SurfaceTool = SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	st.set_smooth_group(-1)
	for i in range(sides):
		var j: int = (i + 1) % sides
		_tri(st, lo[i], hi[i], hi[j])
		_tri(st, lo[i], hi[j], lo[j])
		_tri(st, hi[i], top, hi[j])
		_tri(st, lo[j], bot, lo[i])
	st.generate_normals()
	return st.commit()


static func _tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)


## Pha Lê Kết Giới chi tiết: tinh thể chính nhiều mặt, lõi sáng bên trong, cụm tinh thể nhỏ quanh chân,
## hai vòng phù văn xoay quanh, các vết nứt phát sáng (ẩn, hiện dần khi Pha Lê sắp vỡ).
static func _build_barrier_crystal(root: Node3D, refs: Dictionary) -> void:
	var shell: StandardMaterial3D = StandardMaterial3D.new()
	shell.albedo_color = Color(0.70, 0.50, 1.0, 0.78)
	shell.emission_enabled = true
	shell.emission = Color(0.50, 0.22, 0.90)
	shell.emission_energy_multiplier = 0.7
	shell.roughness = 0.08
	shell.metallic_specular = 0.9
	shell.rim_enabled = true
	shell.rim = 0.8
	shell.rim_tint = 0.6
	shell.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	shell.cull_mode = BaseMaterial3D.CULL_DISABLED
	refs["crystal_mat"] = shell
	var dark: StandardMaterial3D = StandardMaterial3D.new()
	dark.albedo_color = Color(0.32, 0.16, 0.52)
	dark.emission_enabled = true
	dark.emission = Color(0.38, 0.12, 0.70)
	dark.emission_energy_multiplier = 0.9
	dark.roughness = 0.15
	dark.cull_mode = BaseMaterial3D.CULL_DISABLED
	var core_m: StandardMaterial3D = StandardMaterial3D.new()
	core_m.albedo_color = Color(1.0, 0.90, 1.0)
	core_m.emission_enabled = true
	core_m.emission = Color(0.95, 0.65, 1.0)
	core_m.emission_energy_multiplier = 4.0
	core_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED

	# Tinh thể chính (vỏ trong suốt) + lõi sáng
	var main: MeshInstance3D = MeshInstance3D.new()
	main.mesh = make_crystal_mesh(0.36, 0.95, 0.62, 0.48, 6, 11, 0.10)
	main.material_override = shell
	root.add_child(main)
	var core: MeshInstance3D = MeshInstance3D.new()
	core.mesh = make_crystal_mesh(0.13, 0.55, 0.30, 0.26, 5, 5)
	core.material_override = core_m
	root.add_child(core)
	refs["crystal_core"] = core

	# Cụm tinh thể vệ tinh mọc chéo quanh chân và hai bên
	var sats: Array = [
		[Vector3(0.30, -0.42, 0.10), Vector3(0, 0, -38), 0.13, 0.36],
		[Vector3(-0.30, -0.38, 0.06), Vector3(0, 0, 42), 0.12, 0.32],
		[Vector3(0.06, -0.46, 0.30), Vector3(36, 0, 0), 0.10, 0.28],
		[Vector3(-0.08, -0.44, -0.30), Vector3(-40, 0, 0), 0.11, 0.30],
		[Vector3(0.36, 0.18, -0.06), Vector3(0, 0, -64), 0.07, 0.20],
		[Vector3(-0.34, 0.28, 0.04), Vector3(10, 0, 58), 0.06, 0.18],
	]
	var si: int = 0
	for sd in sats:
		var m: MeshInstance3D = MeshInstance3D.new()
		m.mesh = make_crystal_mesh(float(sd[2]), float(sd[3]), float(sd[3]) * 0.55, 0.06, 5, 30 + si)
		m.material_override = dark if si % 2 == 0 else shell
		m.position = sd[0]
		m.rotation_degrees = sd[1]
		root.add_child(m)
		si += 1

	# Hai vòng phù văn xoay quanh (mảnh, phát sáng)
	var ring_m: StandardMaterial3D = StandardMaterial3D.new()
	ring_m.albedo_color = Color(0.95, 0.75, 1.0, 0.85)
	ring_m.emission_enabled = true
	ring_m.emission = Color(0.80, 0.45, 1.0)
	ring_m.emission_energy_multiplier = 2.2
	ring_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ring_m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	for rd in [[0.78, Vector3(72, 0, 12)], [0.62, Vector3(-60, 0, -28)]]:
		var ring: MeshInstance3D = MeshInstance3D.new()
		var tm: TorusMesh = TorusMesh.new()
		tm.inner_radius = float(rd[0]) - 0.025
		tm.outer_radius = float(rd[0])
		tm.rings = 48
		tm.ring_segments = 4
		ring.mesh = tm
		ring.material_override = ring_m
		ring.rotation_degrees = rd[1]
		root.add_child(ring)
		# hạt phù văn trên vòng
		for k in range(6):
			var a: float = TAU * float(k) / 6.0
			var rune: MeshInstance3D = MeshInstance3D.new()
			var bm: BoxMesh = BoxMesh.new()
			bm.size = Vector3(0.07, 0.07, 0.07)
			rune.mesh = bm
			rune.material_override = core_m
			rune.position = Vector3(cos(a) * float(rd[0]), 0.0, sin(a) * float(rd[0]))
			rune.rotation_degrees = Vector3(45, 45, 0)
			ring.add_child(rune)
		(refs["crystal_rings"] as Array).append(ring)

	# Vết nứt phát sáng trên bề mặt (ẩn cho tới lúc vỡ)
	var crack_m: StandardMaterial3D = StandardMaterial3D.new()
	crack_m.albedo_color = Color(1.0, 0.95, 1.0)
	crack_m.emission_enabled = true
	crack_m.emission = Color(1.0, 0.85, 1.0)
	crack_m.emission_energy_multiplier = 5.0
	crack_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var crnd: RandomNumberGenerator = RandomNumberGenerator.new()
	crnd.seed = 77
	for i in range(14):
		var a: float = crnd.randf() * TAU
		var y: float = crnd.randf_range(-0.45, 0.55)
		var rr: float = 0.33 * (1.0 - maxf(0.0, y - 0.3) * 1.2)
		var c: MeshInstance3D = MeshInstance3D.new()
		var bm2: BoxMesh = BoxMesh.new()
		bm2.size = Vector3(0.018, crnd.randf_range(0.18, 0.42), 0.018)
		c.mesh = bm2
		c.material_override = crack_m
		c.position = Vector3(cos(a) * rr, y, sin(a) * rr)
		c.rotation = Vector3(crnd.randf_range(-0.6, 0.6), -a, crnd.randf_range(-0.9, 0.9))
		c.visible = false
		root.add_child(c)
		(refs["crystal_cracks"] as Array).append(c)

	var col: OmniLight3D = OmniLight3D.new()
	col.light_color = Color(0.78, 0.45, 1.0)
	col.light_energy = 2.8
	col.omni_range = 12.0
	root.add_child(col)
	refs["crystal"] = root
	refs["crystal_light"] = col


## Đèn nến cho tầng hầm bí mật: chân nến hai bên bệ đá, đèn tường, cụm nến chảy sáp quanh cột.
static func _build_crypt_candles(parent: Node3D, refs: Dictionary) -> void:
	var gold_m: StandardMaterial3D = StandardMaterial3D.new()
	gold_m.albedo_color = Color(0.52, 0.40, 0.20)
	gold_m.metallic = 0.6
	gold_m.roughness = 0.45
	var iron_m: StandardMaterial3D = StandardMaterial3D.new()
	iron_m.albedo_color = Color(0.16, 0.15, 0.18)
	var wax_m: StandardMaterial3D = StandardMaterial3D.new()
	wax_m.albedo_color = Color(0.80, 0.70, 0.52)
	wax_m.emission_enabled = true
	wax_m.emission = Color(0.62, 0.38, 0.14)
	wax_m.emission_energy_multiplier = 0.55
	var drip_m: StandardMaterial3D = StandardMaterial3D.new()
	drip_m.albedo_color = Color(0.46, 0.38, 0.28)
	drip_m.emission_enabled = true
	drip_m.emission = Color(0.30, 0.18, 0.06)
	drip_m.emission_energy_multiplier = 0.4
	var flame_m: StandardMaterial3D = StandardMaterial3D.new()
	flame_m.albedo_color = Color(1.0, 0.92, 0.56)
	flame_m.emission_enabled = true
	flame_m.emission = Color(1.0, 0.70, 0.24)
	flame_m.emission_energy_multiplier = 3.2
	flame_m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var lights: Array = refs["candle_lights"]
	var flames: Array = refs["candle_flames"]

	# 1) Hai chân nến cao đứng hai bên bệ hiến tế
	for sx in [-2.15, 2.15]:
		var base: Vector3 = Vector3(sx, 0.36, -1.05)
		_build_candelabra(parent, base, gold_m, wax_m, flame_m)
		_add_candle_light(parent, base + Vector3(0.0, 1.55, 0.0), 2.2, 7.0, lights)
		for arm_x in [-0.24, 0.0, 0.24]:
			var cy: float = 1.24 if arm_x == 0.0 else 1.18
			flames.append(_add_flame_glow(parent, base + Vector3(arm_x, cy + 0.26, 0.0), 0.26))

	# 2) Đèn nến gắn tường hai bên
	for sx in [-6.92, 6.92]:
		for pz in [-1.0, 4.6]:
			var p: Vector3 = Vector3(sx, 2.15, pz)
			var inward: float = -signf(sx)
			add_box(parent, p + Vector3(inward * 0.10, -0.10, 0.0), Vector3(0.22, 0.06, 0.22), iron_m, false, false)
			add_box(parent, p + Vector3(inward * 0.03, -0.30, 0.0), Vector3(0.06, 0.40, 0.06), iron_m, false, false)
			add_cyl(parent, p + Vector3(inward * 0.10, 0.06, 0.0), 0.05, 0.055, 0.26, wax_m, 8, false, false)
			add_cyl(parent, p + Vector3(inward * 0.10, 0.25, 0.0), 0.010, 0.032, 0.10, flame_m, 6, false, false)
			flames.append(_add_flame_glow(parent, p + Vector3(inward * 0.10, 0.27, 0.0), 0.30))
			# Chỉ cặp đèn gần lối vào mới phát sáng thật (GL Compatibility giới hạn 8 đèn/vật thể)
			if pz > 0.0:
				_add_candle_light(parent, p + Vector3(inward * 0.35, 0.30, 0.0), 2.0, 9.5, lights)

	# Ánh nến hắt xuống từ cầu thang lối vào: soi mặt trước nhân vật (sprite chỉ nhận sáng từ phía camera)
	_add_candle_light(parent, Vector3(0.0, 2.6, 7.0), 1.5, 9.0, lights)

	# 3) Cụm nến chảy sáp dưới chân cột, dọc tường sau và trên bục nhật ký (chỉ phát sáng, không thêm đèn)
	var clusters: Array = [
		Vector3(-3.95, 0.0, -3.55), Vector3(3.95, 0.0, -3.55),
		Vector3(-3.95, 0.0, 3.05), Vector3(3.95, 0.0, 3.05),
		Vector3(-5.9, 0.0, -6.4), Vector3(5.9, 0.0, -6.4),
		Vector3(-1.2, 0.36, -4.4), Vector3(1.2, 0.36, -4.4),
	]
	var rnd: RandomNumberGenerator = RandomNumberGenerator.new()
	rnd.seed = 4242
	for c in clusters:
		add_cyl(parent, c + Vector3(0.0, 0.012, 0.0), 0.24, 0.27, 0.025, drip_m, 12, false, false)
		var n: int = 3 + rnd.randi_range(0, 2)
		for i in range(n):
			var ang: float = TAU * float(i) / float(n) + rnd.randf() * 0.6
			var r: float = 0.08 + rnd.randf() * 0.14
			var h: float = 0.14 + rnd.randf() * 0.30
			var cp: Vector3 = c + Vector3(cos(ang) * r, h * 0.5, sin(ang) * r)
			add_cyl(parent, cp, 0.035, 0.042, h, wax_m, 8, false, false)
			add_cyl(parent, cp + Vector3(0.0, h * 0.5 + 0.045, 0.0), 0.008, 0.026, 0.08, flame_m, 6, false, false)
			flames.append(_add_flame_glow(parent, cp + Vector3(0.0, h * 0.5 + 0.06, 0.0), 0.22))
	var dp: Vector3 = Vector3(-2.52, 0.96, 2.62)
	add_cyl(parent, dp + Vector3(0.0, 0.09, 0.0), 0.035, 0.04, 0.18, wax_m, 8, false, false)
	add_cyl(parent, dp + Vector3(0.0, 0.22, 0.0), 0.008, 0.026, 0.08, flame_m, 6, false, false)
	flames.append(_add_flame_glow(parent, dp + Vector3(0.0, 0.24, 0.0), 0.24))


## Quầng lửa nến: tấm billboard cộng sáng, gradient tròn cam ấm.
## Ngọn lửa pixel art có chuyển động (tools/gen_flame_sheet.py) + quầng sáng mờ phía sau.
## pos là chỗ chân ngọn lửa (đầu bấc / miệng đuốc) hơi nhô lên; size_m là chiều cao lửa.
static func _add_flame_glow(parent: Node3D, pos: Vector3, size_m: float) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(size_m * 0.62, size_m)
	mi.mesh = qm
	mi.material_override = _flame_sprite_mat()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = pos + Vector3(0.0, size_m * 0.22, 0.0)
	parent.add_child(mi)
	var glow: MeshInstance3D = MeshInstance3D.new()
	var gq: QuadMesh = QuadMesh.new()
	gq.size = Vector2(size_m * 1.5, size_m * 1.5)
	glow.mesh = gq
	glow.material_override = _flame_glow_mat()
	glow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	glow.position = Vector3(0.0, -size_m * 0.12, -0.02)
	mi.add_child(glow)
	return mi


static var _flame_sprite_cache: ShaderMaterial = null


static func _flame_sprite_mat() -> ShaderMaterial:
	if _flame_sprite_cache != null:
		return _flame_sprite_cache
	var m: ShaderMaterial = ShaderMaterial.new()
	m.shader = load("res://shaders/flame_sprite.gdshader")
	m.set_shader_parameter("sheet", load("res://assets/hd2d/fx/flame_sheet.png"))
	m.render_priority = 3
	_flame_sprite_cache = m
	return m


static var _glow_mat_cache: StandardMaterial3D = null


static func _flame_glow_mat() -> StandardMaterial3D:
	if _glow_mat_cache != null:
		return _glow_mat_cache
	var g: Gradient = Gradient.new()
	g.set_color(0, Color(1.0, 0.95, 0.70, 1.0))
	g.set_color(1, Color(1.0, 0.45, 0.05, 0.0))
	g.add_point(0.35, Color(1.0, 0.72, 0.25, 0.85))
	var gt: GradientTexture2D = GradientTexture2D.new()
	gt.gradient = g
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.62)
	gt.fill_to = Vector2(0.5, 0.0)
	gt.width = 32
	gt.height = 32
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_texture = gt
	m.albedo_color = Color(0.75, 0.50, 0.30, 0.55)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	m.billboard_keep_scale = true
	m.render_priority = 2
	_glow_mat_cache = m
	return m


static func _add_candle_light(parent: Node3D, pos: Vector3, energy: float, rng: float, list: Array) -> void:
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.70, 0.36)
	ol.light_energy = energy
	ol.omni_range = rng
	ol.position = pos
	ol.set_meta("base_energy", energy)
	parent.add_child(ol)
	list.append(ol)


# ==============================================================================
# 5. MAP_DAWNLIGHT_WOODS (Outside Peacehaven West Gate: 3 Sun Herbs + Relic + Thralls)
# ==============================================================================
static func build_dawnlight_woods(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"herbs": [], "relic_node": null}
	var mat_forest: StandardMaterial3D = make_mat("res://assets/hd2d/ground_moss.png", Vector3(18.0, 15.0, 1.0), 0.96, Color(0.36, 0.44, 0.34))
	var mat_dirt: StandardMaterial3D = make_mat("res://assets/hd2d/dirt_path.png", Vector3(5.0, 2.0, 1.0), 0.95, Color(0.68, 0.60, 0.48))
	var mat_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 1.2, 1.0), 0.94, Color(0.48, 0.46, 0.50))

	add_box(parent, Vector3(0.0, -0.25, 0.0), Vector3(36.0, 0.50, 30.0), mat_forest, true, false)
	add_road(parent, Vector3(3.0, 0.02, 0.0), 18.0, 3.2, 0.0, Color(0.80, 0.74, 0.64))

	add_box(parent, Vector3(-13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, -10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, 10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false

	# Chân tháp canh đổ nát: vẽ pixel art (tools/gen_patrol_corpse.py), va chạm vẫn là các hộp ẩn như cũ
	add_box(parent, Vector3(-8.4, 1.4, -6.2), Vector3(1.4, 2.8, 1.4), mat_stone, true, false).visible = false
	add_box(parent, Vector3(-6.2, 0.75, -6.6), Vector3(1.1, 1.5, 1.1), mat_stone, true, false).visible = false
	add_box(parent, Vector3(-7.4, 0.35, -4.6), Vector3(2.4, 0.7, 0.9), mat_stone, true, false).visible = false
	var ruin: Sprite3D = add_prop_spr(parent, "res://assets/hd2d/octo/tower_ruin.png", Vector3(-7.5, 0.0, -6.3), 0.019, true)
	if ruin != null:
		ruin.offset.y = float(ruin.texture.get_height()) * 0.5 - 4.0

	var rel_root: Node3D = Node3D.new()
	rel_root.position = Vector3(-7.0, 0.0, -3.2)
	parent.add_child(rel_root)
	# Xác lính tuần tra biên giới nằm úp, giáo gãy, mũ rơi, mảnh giấy nhàu trong tay (pixel art chi tiết)
	var corpse: Sprite3D = add_prop_spr(rel_root, "res://assets/hd2d/octo/patrol_corpse.png", Vector3(0.0, 0.0, 0.0), 0.017, true)
	if corpse != null:
		corpse.offset.y = float(corpse.texture.get_height()) * 0.5 - 6.0
	var nl: OmniLight3D = OmniLight3D.new()
	nl.light_color = Color(1.0, 0.86, 0.5)
	nl.light_energy = 0.25
	nl.omni_range = 1.0
	nl.position = Vector3(0.9, 0.25, 0.25)
	rel_root.add_child(nl)
	refs["relic_node"] = rel_root

	# v1.00: chỉ còn bông nở giữa trưa trong rừng; 2 bông kia ở Vách Đá & Hang Sói (ch1_main_quest.gd)
	var herb_positions: Array[Vector3] = [
		Vector3(-2.4, 0.0, 5.4),
	]
	for i in range(herb_positions.size()):
		var hp: Vector3 = herb_positions[i]
		var hnode: Node3D = Node3D.new()
		hnode.position = hp
		parent.add_child(hnode)
		var hspr: Sprite3D = add_prop_spr(hnode, "res://assets/hd2d/sun_herb.png", Vector3.ZERO, 0.011, false, Color(1.2, 1.15, 0.9), true)
		if hspr != null:
			hspr.shaded = false
		var hol: OmniLight3D = OmniLight3D.new()
		hol.light_color = Color(1.0, 0.88, 0.36)
		hol.light_energy = 1.55
		hol.omni_range = 4.6
		hol.position = Vector3(0.0, 0.75, 0.0)
		hnode.add_child(hol)
		refs["herbs"].append({"node": hnode, "collected": false, "pos": hp})

	for i in range(28):
		var a: float = (float(i) / 28.0) * TAU
		if absf(wrapf(a, -PI, PI)) < 0.20:
			continue
		var tx: float = cos(a) * 14.5
		var tz: float = sin(a) * 11.8
		var tp: String = "res://assets/env/tree_pine.png" if i % 2 == 0 else "res://assets/env/tree_oak.png"
		_tag_tree(add_prop_spr(parent, tp, Vector3(tx, 0.0, tz), 0.056, true))

	return refs


# Cụm đạo cụ theo sân. Mỗi cụm là một lưới dùng chung vật liệu.
static func _yard_mesh(parent: Node3D, pos: Vector3, st: SurfaceTool, name: String) -> void:
	var prop := MeshInstance3D.new()
	prop.name = name
	prop.position = pos
	prop.mesh = st.commit()
	var mat := StandardMaterial3D.new()
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.92
	prop.material_override = mat
	parent.add_child(prop,true)
	if name == "Beehive":
		_footprint(prop,Vector3(0.89,1.2,0.82))
	elif name == "OakChest":
		_footprint(prop,Vector3(0.95,0.61,0.62))
	elif name == "Laundry":
		_footprint(prop,Vector3(3.05,1.72,0.1))


static func _clothesline(parent: Node3D, p: Vector2, variant: int) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var oak := Color("64442e")
	for x in [-1.48,1.48]:
		_window_part(st,Vector3(x,0.91,0),Vector3(0.095,1.82,0.095),oak)
		_window_part(st,Vector3(x,0.12,0),Vector3(0.21,0.24,0.21),Color("756858"))
		_window_part(st,Vector3(x,1.67,0),Vector3(0.128,0.1,0.128),Color("c29560"))
	var previous := Vector3(-1.48,1.67,0)
	for j in range(1,13):
		var t := j/12.0
		var next := Vector3(2.96*t-1.48,1.67-0.64*t*(1-t),0)
		var diff := next-previous
		for k in range(4):
			_window_part(st,previous+diff*((k+0.5)/4.0),Vector3(0.064,0.029,0.028),Color("99744a"))
		previous=next
	var palette := [Color("ede0bc"),Color("648694"),Color("bf7962"),Color("e1c58e"),Color("87936b")]
	for j in range(5):
		var x := (j-2)*0.55
		var top := 1.51+0.16*x*x/(1.48*1.48)
		var c: Color = palette[(j+variant)%5]
		var length_m := [0.54,0.68,0.45,0.6,0.72][j] as float
		var w := 0.34 if j%2==0 else 0.415
		for strip in range(6):
			var fold := sin(strip*2.7+variant)
			_window_part(st,Vector3(x+(strip-2.5)*w/6,top-length_m*0.5+fold*0.009,0.015+fold*0.015),Vector3(w/6+0.002,length_m,0.032),c.darkened(0.065*(1.0+fold)))
		for side in [-1,1]:
			_window_part(st,Vector3(x+side*0.115,top,0.037),Vector3(0.032,0.093,0.048),Color("c19363"))
			if j%2==0:
				_window_part(st,Vector3(x+side*0.205,top-0.105,0.016),Vector3(0.09,0.175,0.039),c)
		_window_part(st,Vector3(x,top-length_m+0.045,0.043),Vector3(w,0.023,0.014),c.darkened(0.22))
	_yard_mesh(parent,Vector3(p.x,0,p.y),st,"Laundry")


static func _porch_chest(parent: Node3D, p: Vector2) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var iron := Color("3c3934")
	for i in range(4):
		_window_part(st,Vector3(0,0.08+i*0.119,0),Vector3(0.9,0.111,0.55),Color("855532").lightened(0.04*(i%2)))
	_window_part(st,Vector3(0,0.54,0),Vector3(0.95,0.095,0.59),Color("a67445"))
	for side in [-1,1]:
		var x: float = side*0.315
		_window_part(st,Vector3(x,0.305,0),Vector3(0.065,0.605,0.60),iron)
		for y in [0.09,0.40,0.54]:
			_window_part(st,Vector3(x,y,0.306),Vector3(0.035,0.035,0.017),Color("c4a36a"))
	_window_part(st,Vector3(0,0.48,0.304),Vector3(0.135,0.19,0.034),Color("bd914a"))
	_window_part(st,Vector3(0,0.46,0.33),Vector3(0.038,0.072,0.02),iron)
	_yard_mesh(parent,Vector3(p.x,0,p.y),st,"OakChest")


static func _home_details(parent: Node3D) -> void:
	var lines := [Vector2(-2.15,-10.45),Vector2(18.4,14.85),Vector2(2.0,19.2),Vector2(23.1,19.3)]
	for i in range(lines.size()):
		_clothesline(parent,lines[i],i)
	for p in [Vector2(-17.2,9.8),Vector2(18.1,3.05),Vector2(13.85,-8.05),Vector2(18.45,13.85),Vector2(9.05,13.75),Vector2(-7.98,-8.2),Vector2(7.8,-7.55),Vector2(1.25,-16.58),Vector2(29.75,-18.1),Vector2(37.45,-9.28),Vector2(25.15,8.03),Vector2(17.48,24.26)]:
		_porch_chest(parent,p)

static func _apiary_box(parent: Node3D,p: Vector2) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var oak := Color("64412a")
	for x in [-0.32,0.32]:
		_window_part(st,Vector3(x,0.15,0),Vector3(0.11,0.3,0.61),oak)
	for j in range(5):
		_window_part(st,Vector3(0,0.34+j*0.14,0),Vector3(0.84,0.14,0.65),Color("bd823f").lightened(0.09*(j%2)))
	_window_part(st,Vector3(0,0.43,0.333),Vector3(0.43,0.07,0.03),Color("281d19"))
	_window_part(st,Vector3(0,0.37,0.43),Vector3(0.58,0.055,0.23),oak)
	for i in range(4):
		_window_part(st,Vector3(0,1.01+i*0.065,0),Vector3(1.05-i*0.23,0.07,0.86),Color("485555").lightened(i*0.06))
	_yard_mesh(parent,Vector3(p.x,0,p.y),st,"Beehive")

# The two widths follow the chords of the circular palisade at both trail exits.
const SOUTH_POSTS=[Vector3(-4.78,0,37.20), Vector3(6.28,0,42.08), Vector3(18.25,0,43.75)]

static func _south_gate(parent:Node3D,stone:Material,wood:Material) -> void:
	var gate=Node3D.new()
	gate.name="PeacehavenSouthGate"
	gate.set_meta("vroad",true)
	parent.add_child(gate)
	var trim=make_mat("res://assets/hd2d/wood_carved.png",Vector3.ONE,.9,Color("9b6645"))
	var gold=make_mat("",Vector3.ONE,.57,Color("d49b51"))
	var blue=make_mat("",Vector3.ONE,.95,Color("17383c"))
	var tiles=make_mat("res://assets/hd2d/roof_slate.png",Vector3(5,1,1),.84,Color("8daab3"))
	for p in SOUTH_POSTS:
		add_box(gate,p+Vector3.UP*.46,Vector3(1.14,.92,1.16),stone,true)
		add_box(gate,p+Vector3.UP*.96,Vector3(1.26,.18,1.28),stone,false)
		add_box(gate,p+Vector3.UP*2.6,Vector3(.7,3.1,.72),trim,false)
		for y in [1.22,3.16,3.43]:
			add_box(gate,p+Vector3.UP*y,Vector3(.78,.095,.8),gold,false)
		add_box(gate,p+Vector3.UP*3.62,Vector3(1,.21,1.08),wood,false)
		add_box(gate,p+Vector3.UP*4.21,Vector3(.72,.72,.72),trim,false).rotation.z=PI/4
	for i in 2:
		var a:Vector3=SOUTH_POSTS[i]
		var b:Vector3=SOUTH_POSTS[i+1]
		var span=a.distance_to(b)
		var root=Node3D.new()
		gate.add_child(root)
		root.position=(a+b)*.5
		root.rotation.y=-atan2(b.z-a.z,b.x-a.x)
		var roof=Node3D.new()
		root.add_child(roof)
		roof.add_to_group("occluder_house")
		roof.set_meta("gate_roof",true)
		roof.set_meta("fade_width",span*.5+.45)
		var height=3.94 if i==1 else 3.62
		add_box(roof,Vector3.UP*height,Vector3(span+.5,.45,.62),trim,false)
		for side in [-1,1]:
			var x=side*(span*.5-1.02)
			add_box(roof,Vector3(x,height-.84,0),Vector3(.26,2.53,.34),wood,false).rotation.z=side*.85
			add_box(roof,Vector3(0,height+.87,.76*side),Vector3(span+.9,.18,1.81),tiles,false).rotation.x=side*.54
			add_box(roof,Vector3(0,height+.38,1.55*side),Vector3(span+1.02,.2,.2),trim,false)
			add_box(roof,Vector3(0,height+.49,1.56*side),Vector3(span+.98,.052,.23),gold,false)
			add_box(roof,Vector3(side*(span*.5+.32),height+1.43,0),Vector3(.79,.19,.28),trim,false).rotation.z=side*.42
			var lamp=Node3D.new()
			root.add_child(lamp)
			lamp.position=Vector3(x,height-1.15,.51)
			add_cyl(lamp,Vector3.UP*.81,.024,.024,1.27,trim,6)
			var glass=ShaderMaterial.new()
			glass.shader=preload("res://shaders/lantern_glass.gdshader")
			glass.set_shader_parameter("phase",x)
			glass.set_shader_parameter("burn",1.3)
			add_cyl(lamp,Vector3.ZERO,.22,.19,.53,glass,6,false,false)
			add_cyl(lamp,Vector3.UP*.32,.1,.32,.14,trim,6)
			add_cyl(lamp,Vector3.DOWN*.29,.24,.13,.12,gold,6)
			var light=OmniLight3D.new()
			lamp.add_child(light)
			light.light_color=Color("ffb45a")
			light.light_energy=1.6
			light.omni_range=4.7
			light.position.z=.32
		add_box(roof,Vector3.UP*(height+1.35),Vector3(span+.58,.2,.33),trim,false)
		add_box(roof,Vector3(0,height-.32,.43),Vector3(4.32,.95,.16),gold,false)
		add_box(roof,Vector3(0,height-.32,.53),Vector3(4.2,.82,.08),blue,false)
		var nameplate=Label3D.new()
		roof.add_child(nameplate)
		nameplate.text="PEACEHAVEN"
		nameplate.position=Vector3(0,height-.32,.6)
		nameplate.pixel_size=.013
		nameplate.font_size=40
		nameplate.modulate=Color("ffdf99")
		nameplate.outline_size=4
		for side in [-1,1]:
			add_box(roof,Vector3(side*1.88,height-.32,.59),Vector3(.2,.2,.04),gold,false).rotation.z=PI/4
