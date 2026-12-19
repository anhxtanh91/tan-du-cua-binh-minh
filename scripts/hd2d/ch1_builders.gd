extends RefCounted
## 3D HD-2D Zone Builders for Chapter 1 (MQ_01_ROTTING_PRAYER)
## - Map_Church_Backroom: 1:1 human-scaled Church Backroom diorama + soft sunbeam (connected to Church Main Hall!)
## - Map_Church_Interior: Full rich Church Main Hall (Gian chính Nhà Thờ) with pews, stained glass, altar & night blood trail
## - Map_Village_Peacehaven: Circular Peacehaven map with 100% STRAIGHT compact Octopath II houses, spacious gardens,
##   red-canopy stalls, glowing golden runic palisade & barrier dome, ZERO stuck colliders
## - Map_Church_Crypt: Subterranean basalt crypt with Barrier Crystal, sacrifice altar & blood-stained diary
## - Map_Dawnlight_Woods: Misty forest west of Peacehaven with 3 Sun Herbs & fallen watchtower patrol soldier


static func make_mat(tex_path: String, uv_scale: Vector3 = Vector3(1, 1, 1), roughness: float = 0.88, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	if tex_path != "" and ResourceLoader.exists(tex_path):
		mat.albedo_texture = load(tex_path)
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
	return sp


# ==============================================================================
# 1. MAP_CHURCH_BACKROOM (1:1 human-scaled Church Backroom diorama!)
# ==============================================================================
static func build_church_backroom(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"lights": [], "sword_node": null, "sunbeam": null}
	var floor_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(3.4, 2.6, 1.0), 0.88, Color(0.92, 0.88, 0.82))
	var wall_plaster: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.8, 1.3, 1.0), 0.92, Color(0.84, 0.78, 0.68))
	var wood_dk: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.5, 1.0, 1.0), 0.86, Color(0.56, 0.44, 0.34))
	var wood_mid: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.2, 1.0, 1.0), 0.85, Color(0.76, 0.62, 0.46))
	var iron_mat: StandardMaterial3D = StandardMaterial3D.new()
	iron_mat.albedo_color = Color(0.22, 0.21, 0.24)
	iron_mat.metallic = 0.65
	iron_mat.roughness = 0.48
	var quilt_mat: StandardMaterial3D = make_mat("res://assets/hd2d/vintage_rug.png", Vector3(1.2, 1.2, 1.0), 0.94, Color(0.96, 0.92, 0.82))
	var pillow_mat: StandardMaterial3D = StandardMaterial3D.new()
	pillow_mat.albedo_color = Color(0.90, 0.87, 0.80)
	pillow_mat.roughness = 0.92
	var ceramic_mat: StandardMaterial3D = StandardMaterial3D.new()
	ceramic_mat.albedo_color = Color(0.88, 0.86, 0.82)
	ceramic_mat.roughness = 0.35

	# Cozy room scaled 1:1 to 1.55m-tall Kael & Lyra (8.6m wide x 6.8m deep, walls 3.0m tall!)
	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(8.8, 0.40, 7.0), floor_mat, true, true)

	# Vintage woven rug in center
	var rug_mi: MeshInstance3D = MeshInstance3D.new()
	var rq: QuadMesh = QuadMesh.new()
	rq.size = Vector2(3.4, 2.3)
	rug_mi.mesh = rq
	var rug_mat: StandardMaterial3D = make_mat("res://assets/hd2d/vintage_rug.png", Vector3(1, 1, 1), 0.94, Color.WHITE)
	rug_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rug_mi.material_override = rug_mat
	rug_mi.position = Vector3(0.0, 0.015, 0.45)
	rug_mi.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	rug_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(rug_mi)

	# Walls (3.0m high so 1.55m humans feel natural inside!)
	add_box(parent, Vector3(0.0, 1.50, -3.52), Vector3(9.0, 3.0, 0.28), wall_plaster, true, true)
	add_box(parent, Vector3(-4.42, 1.50, 0.0), Vector3(0.28, 3.0, 7.2), wall_plaster, true, true)
	add_box(parent, Vector3(4.42, 1.50, 0.0), Vector3(0.28, 3.0, 7.2), wall_plaster, true, true)
	add_box(parent, Vector3(0.0, 0.16, 3.48), Vector3(8.8, 0.32, 0.26), wood_dk, true, false)

	# Heavy dark oak corner posts & overhead ceiling rafters
	for px in [-4.22, 0.0, 4.22]:
		add_box(parent, Vector3(px, 1.50, -3.34), Vector3(0.26, 3.0, 0.26), wood_dk, false, true)
	add_box(parent, Vector3(-4.22, 1.50, 3.34), Vector3(0.26, 3.0, 0.26), wood_dk, false, false)
	add_box(parent, Vector3(4.22, 1.50, 3.34), Vector3(0.26, 3.0, 0.26), wood_dk, false, false)
	add_box(parent, Vector3(0.0, 2.92, -3.32), Vector3(8.7, 0.22, 0.22), wood_dk, false, true)
	add_box(parent, Vector3(0.0, 2.86, -1.65), Vector3(8.6, 0.20, 0.20), wood_dk, false, true)
	add_box(parent, Vector3(-1.3, 2.86, -2.50), Vector3(0.18, 0.18, 1.8), wood_dk, false, true)
	add_box(parent, Vector3(1.6, 2.86, -2.50), Vector3(0.18, 0.18, 1.8), wood_dk, false, true)

	# Hanging dried herbs & garlic suspended from rafters
	for hx in [-1.95, 1.45]:
		var hs: Sprite3D = Sprite3D.new()
		hs.texture = load("res://assets/hd2d/hanging_herbs.png")
		hs.pixel_size = 0.0072
		hs.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		hs.shaded = true
		hs.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		hs.position = Vector3(hx, 2.38, -1.65)
		parent.add_child(hs)

	# LEFT WALL: Shuttered window + SOFT FEATHERED morning sunbeam (zero hard box borders!)
	add_box(parent, Vector3(-4.24, 1.62, -0.75), Vector3(0.12, 1.05, 0.90), wood_dk, false, false)
	var crack_mat: StandardMaterial3D = StandardMaterial3D.new()
	crack_mat.albedo_color = Color(1.0, 0.96, 0.78)
	crack_mat.emission_enabled = true
	crack_mat.emission = Color(1.0, 0.90, 0.56)
	crack_mat.emission_energy_multiplier = 2.6
	add_box(parent, Vector3(-4.17, 1.62, -0.75), Vector3(0.05, 0.90, 0.10), crack_mat, false, false)

	var beam: MeshInstance3D = MeshInstance3D.new()
	var bq: QuadMesh = QuadMesh.new()
	bq.size = Vector2(3.4, 1.75)
	beam.mesh = bq
	var bmat: StandardMaterial3D = StandardMaterial3D.new()
	bmat.albedo_texture = load("res://assets/hd2d/sunbeam_soft.png")
	bmat.albedo_color = Color(1.0, 0.92, 0.65, 0.52)
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bmat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	beam.material_override = bmat
	beam.position = Vector3(-2.75, 0.95, -0.45)
	beam.rotation_degrees = Vector3(12.0, 14.0, -32.0)
	beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(beam)
	refs["sunbeam"] = beam

	var sun_ol: OmniLight3D = OmniLight3D.new()
	sun_ol.light_color = Color(1.0, 0.88, 0.60)
	sun_ol.light_energy = 1.45
	sun_ol.omni_range = 6.0
	sun_ol.position = Vector3(-3.3, 1.55, -0.65)
	parent.add_child(sun_ol)
	refs["lights"].append(sun_ol)

	# LEFT FRONT: Wooden Door into Church Main Hall (2.05m tall, natural 1:1 human scale!) + Chest
	add_box(parent, Vector3(-4.22, 1.02, 1.85), Vector3(0.16, 2.04, 1.12), wood_dk, false, true)
	add_box(parent, Vector3(-4.13, 1.48, 1.85), Vector3(0.04, 0.08, 1.02), iron_mat, false, false)
	add_box(parent, Vector3(-4.13, 0.58, 1.85), Vector3(0.04, 0.08, 1.02), iron_mat, false, false)
	add_box(parent, Vector3(-3.78, 0.25, -0.10), Vector3(0.60, 0.48, 0.92), wood_mid, true, true)
	add_box(parent, Vector3(-3.78, 0.28, 0.16), Vector3(0.62, 0.50, 0.06), iron_mat, false, false)
	add_box(parent, Vector3(-3.78, 0.28, -0.36), Vector3(0.62, 0.50, 0.06), iron_mat, false, false)

	# BACK-LEFT CORNER: 1:1 Human-Proportioned Patchwork Bed (0.42m mattress height = knee height!)
	var bed_x: float = -3.05
	var bed_z: float = -2.48
	add_box(parent, Vector3(bed_x, 0.20, bed_z), Vector3(1.85, 0.34, 1.02), wood_dk, true, true)
	add_box(parent, Vector3(bed_x - 0.88, 0.46, bed_z), Vector3(0.12, 0.82, 1.05), wood_dk, false, true)
	add_box(parent, Vector3(bed_x + 0.88, 0.36, bed_z), Vector3(0.12, 0.62, 1.05), wood_dk, false, true)
	add_box(parent, Vector3(bed_x + 0.10, 0.40, bed_z), Vector3(1.42, 0.16, 0.94), quilt_mat, false, true)
	add_box(parent, Vector3(bed_x - 0.56, 0.46, bed_z), Vector3(0.36, 0.14, 0.68), pillow_mat, false, true)

	# BEDSIDE STOOL (0.38m high) holding weapon_chipped_greatsword + metallic KAEL tag!
	var stool_pos: Vector3 = Vector3(-1.45, 0.0, -2.55)
	add_box(parent, stool_pos + Vector3(0.0, 0.34, 0.0), Vector3(0.56, 0.08, 0.48), wood_mid, true, true)
	add_box(parent, stool_pos + Vector3(0.0, 0.16, 0.0), Vector3(0.46, 0.32, 0.38), wood_dk, false, true)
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
	add_box(sw_root, Vector3(0.0, 0.03, 0.0), Vector3(1.00, 0.04, 0.10), blade_mat, false, false)
	add_box(sw_root, Vector3(-0.34, 0.03, 0.0), Vector3(0.07, 0.05, 0.30), iron_mat, false, false)
	var tag_mat: StandardMaterial3D = StandardMaterial3D.new()
	tag_mat.albedo_color = Color(1.0, 0.90, 0.48)
	tag_mat.emission_enabled = true
	tag_mat.emission = Color(1.0, 0.82, 0.32)
	tag_mat.emission_energy_multiplier = 1.6
	add_box(sw_root, Vector3(0.16, 0.05, 0.15), Vector3(0.20, 0.03, 0.12), tag_mat, false, false)
	refs["sword_node"] = sw_root

	# BACK WALL: Herb Shelf (0.95m) + Candle + Apothecary Desk (0.68m = waist height!) + Lantern
	add_box(parent, Vector3(-0.35, 0.48, -3.08), Vector3(0.82, 0.95, 0.46), wood_dk, true, true)
	add_box(parent, Vector3(-0.35, 1.65, -3.28), Vector3(0.96, 0.08, 0.26), wood_mid, false, false)
	add_cyl(parent, Vector3(-0.62, 1.78, -3.24), 0.04, 0.04, 0.20, pillow_mat, 6, false, false)
	var candle_ol: OmniLight3D = OmniLight3D.new()
	candle_ol.light_color = Color(1.0, 0.74, 0.34)
	candle_ol.light_energy = 1.35
	candle_ol.omni_range = 5.4
	candle_ol.position = Vector3(-0.62, 1.98, -2.95)
	parent.add_child(candle_ol)
	refs["lights"].append(candle_ol)

	add_box(parent, Vector3(1.28, 0.66, -2.85), Vector3(1.85, 0.10, 0.82), wood_mid, true, true)
	for lx in [0.46, 2.10]:
		for lz in [-2.52, -3.18]:
			add_box(parent, Vector3(lx, 0.32, lz), Vector3(0.10, 0.64, 0.10), wood_dk, false, true)
	var pot_g: StandardMaterial3D = StandardMaterial3D.new()
	pot_g.albedo_color = Color(0.42, 0.92, 0.66)
	pot_g.emission_enabled = true
	pot_g.emission = Color(0.32, 0.84, 0.54)
	pot_g.emission_energy_multiplier = 0.85
	add_cyl(parent, Vector3(1.36, 0.80, -2.92), 0.06, 0.09, 0.18, pot_g, 8, false, false)
	var lan_mat: StandardMaterial3D = StandardMaterial3D.new()
	lan_mat.albedo_color = Color(1.0, 0.88, 0.48)
	lan_mat.emission_enabled = true
	lan_mat.emission = Color(1.0, 0.72, 0.26)
	lan_mat.emission_energy_multiplier = 2.4
	add_cyl(parent, Vector3(1.90, 0.85, -2.75), 0.09, 0.10, 0.24, lan_mat, 8, false, false)
	var desk_ol: OmniLight3D = OmniLight3D.new()
	desk_ol.light_color = Color(1.0, 0.78, 0.42)
	desk_ol.light_energy = 2.05
	desk_ol.omni_range = 7.4
	desk_ol.position = Vector3(1.65, 1.35, -1.85)
	parent.add_child(desk_ol)
	refs["lights"].append(desk_ol)

	# RIGHT WALL: Human-scaled Bookshelf (2.05m high) + Washstand (0.62m) + Barrels (0.62m) + Crate
	add_box(parent, Vector3(3.65, 1.02, -2.35), Vector3(0.56, 2.05, 1.50), wood_dk, true, true)
	var bs_quad: MeshInstance3D = MeshInstance3D.new()
	var bsq: QuadMesh = QuadMesh.new()
	bsq.size = Vector2(1.42, 1.95)
	bs_quad.mesh = bsq
	bs_quad.material_override = make_mat("res://assets/hd2d/bookshelf_front.png", Vector3(1, 1, 1), 0.85)
	bs_quad.position = Vector3(3.35, 1.02, -2.35)
	bs_quad.rotation_degrees = Vector3(0.0, -90.0, 0.0)
	parent.add_child(bs_quad)

	add_box(parent, Vector3(3.45, 0.62, 1.05), Vector3(0.82, 0.08, 0.68), wood_mid, true, true)
	add_box(parent, Vector3(3.45, 0.30, 1.05), Vector3(0.72, 0.56, 0.58), wood_dk, false, true)
	add_cyl(parent, Vector3(3.36, 0.74, 1.02), 0.22, 0.14, 0.14, ceramic_mat, 10, false, false)
	add_cyl(parent, Vector3(3.68, 0.80, 0.92), 0.06, 0.09, 0.24, ceramic_mat, 8, false, false)
	add_cyl(parent, Vector3(1.30, 0.31, 2.65), 0.26, 0.26, 0.62, wood_mid, 10, true, true)
	add_cyl(parent, Vector3(1.94, 0.31, 2.65), 0.26, 0.26, 0.62, wood_mid, 10, true, true)
	add_box(parent, Vector3(2.95, 0.31, 2.62), Vector3(0.92, 0.62, 0.72), wood_dk, true, true)

	return refs


# ==============================================================================
# 2. MAP_CHURCH_INTERIOR (Rich Full Main Hall — Gian chính Nhà Thờ!)
# ==============================================================================
static func build_church_interior(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"blood_trail": null, "curtain": null, "lights": [], "sunbeams": []}
	var floor_m: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(6.5, 7.5, 1.0), 0.88, Color(0.74, 0.72, 0.68))
	var wall_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(4.5, 2.0, 1.0), 0.92, Color(0.78, 0.76, 0.72))
	var wood_m: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.6, 1.0, 1.0), 0.86, Color(0.62, 0.46, 0.34))
	var rug_m: StandardMaterial3D = StandardMaterial3D.new()
	rug_m.albedo_color = Color(0.58, 0.14, 0.18)
	rug_m.roughness = 0.94
	var gold_m: StandardMaterial3D = StandardMaterial3D.new()
	gold_m.albedo_color = Color(0.96, 0.80, 0.36)
	gold_m.metallic = 0.65
	gold_m.roughness = 0.30
	gold_m.emission_enabled = true
	gold_m.emission = Color(0.95, 0.76, 0.30)
	gold_m.emission_energy_multiplier = 0.35

	# Main sanctuary nave floor (12.8m wide x 14.4m deep)
	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(13.0, 0.40, 14.6), floor_m, true, true)
	# Ceremonial crimson & gold-trimmed center aisle runner
	add_box(parent, Vector3(0.0, 0.02, 0.8), Vector3(2.4, 0.03, 11.2), rug_m, false, false)
	add_box(parent, Vector3(-1.12, 0.025, 0.8), Vector3(0.10, 0.03, 11.2), gold_m, false, false)
	add_box(parent, Vector3(1.12, 0.025, 0.8), Vector3(0.10, 0.03, 11.2), gold_m, false, false)

	# Stone sanctuary walls + colonnade pilasters
	add_box(parent, Vector3(0.0, 2.3, -7.2), Vector3(13.2, 4.6, 0.35), wall_m, true, true)
	add_box(parent, Vector3(-6.5, 2.3, 0.0), Vector3(0.35, 4.6, 14.6), wall_m, true, true)
	add_box(parent, Vector3(6.5, 2.3, 0.0), Vector3(0.35, 4.6, 14.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.22, 7.2), Vector3(13.2, 0.44, 0.35), wall_m, true, false)

	# Interior stone pillars & stained glass windows on side walls
	var glass_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_church.png", Vector3(1, 1, 1), 0.50)
	glass_m.emission_enabled = true
	glass_m.emission_texture = glass_m.albedo_texture
	glass_m.emission = Color(1.0, 0.84, 0.46)
	glass_m.emission_energy_multiplier = 0.75
	for pz in [-3.4, 0.6, 4.2]:
		add_box(parent, Vector3(-6.15, 2.2, pz), Vector3(0.55, 4.4, 0.55), wall_m, false, true)
		add_box(parent, Vector3(6.15, 2.2, pz), Vector3(0.55, 4.4, 0.55), wall_m, false, true)
	for wz in [-1.4, 2.4]:
		var wg_l: MeshInstance3D = MeshInstance3D.new()
		var q: QuadMesh = QuadMesh.new()
		q.size = Vector2(1.45, 2.2)
		wg_l.mesh = q
		wg_l.material_override = glass_m
		wg_l.position = Vector3(-6.28, 2.35, wz)
		wg_l.rotation_degrees = Vector3(0.0, 90.0, 0.0)
		parent.add_child(wg_l)
		# Soft daytime sunbeam shafts streaming across the chapel pews
		var sb: MeshInstance3D = MeshInstance3D.new()
		var sq: QuadMesh = QuadMesh.new()
		sq.size = Vector2(4.2, 1.8)
		sb.mesh = sq
		var sm: StandardMaterial3D = StandardMaterial3D.new()
		sm.albedo_texture = load("res://assets/hd2d/sunbeam_soft.png")
		sm.albedo_color = Color(1.0, 0.90, 0.58, 0.32)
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

	# 3 tidy rows of human-scaled wooden church pews (wide 3.4m center aisle!)
	for pz in [-0.6, 1.5, 3.6]:
		add_box(parent, Vector3(-3.75, 0.34, pz), Vector3(2.9, 0.62, 0.58), wood_m, true, true)
		add_box(parent, Vector3(3.75, 0.34, pz), Vector3(2.9, 0.62, 0.58), wood_m, true, true)

	# Raised Sanctuary Altar Dais + Carved Stone Altar + Golden Cross Emblem
	add_box(parent, Vector3(0.0, 0.14, -4.7), Vector3(7.6, 0.28, 3.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.70, -4.3), Vector3(2.2, 0.84, 0.92), wall_m, true, true)
	add_box(parent, Vector3(0.0, 1.15, -4.3), Vector3(2.35, 0.08, 1.02), rug_m, false, false)
	# Sacred Golden Dawn Emblem on back wall above the curtain
	add_box(parent, Vector3(0.0, 3.65, -6.92), Vector3(0.18, 1.10, 0.10), gold_m, false, false)
	add_box(parent, Vector3(0.0, 3.82, -6.92), Vector3(0.74, 0.18, 0.10), gold_m, false, false)

	# Heavy Crimson Velvet Altar Curtain behind altar (leads down to Crypt at night!)
	var curt_m: StandardMaterial3D = StandardMaterial3D.new()
	curt_m.albedo_color = Color(0.50, 0.08, 0.14)
	curt_m.roughness = 0.88
	var curt: MeshInstance3D = add_box(parent, Vector3(0.0, 1.65, -6.82), Vector3(2.6, 3.0, 0.18), curt_m, false, true)
	refs["curtain"] = curt

	# West Side Wooden Door connecting directly to Map_Church_Backroom!
	add_box(parent, Vector3(-6.26, 1.05, -4.8), Vector3(0.16, 2.1, 1.15), wood_m, false, false)
	# South Front Double Arched Exit Door leading out to Map_Village_Peacehaven!
	add_box(parent, Vector3(0.0, 0.03, 6.6), Vector3(2.4, 0.04, 0.8), gold_m, false, false)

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

	# Flanking Brass Sanctuary Candelabras with warm lights (dimmed at night!)
	for cx in [-2.6, 2.6]:
		add_cyl(parent, Vector3(cx, 0.72, -3.9), 0.07, 0.16, 1.15, gold_m, 8, false, true)
		var ol: OmniLight3D = OmniLight3D.new()
		ol.light_color = Color(1.0, 0.82, 0.46)
		ol.light_energy = 1.85
		ol.omni_range = 9.0
		ol.position = Vector3(cx, 1.85, -3.8)
		parent.add_child(ol)
		refs["lights"].append(ol)

	return refs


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

	var mat_grass: StandardMaterial3D = make_mat("res://assets/hd2d/ground_moss.png", Vector3(34.0, 34.0, 1.0), 0.96, Color(0.68, 0.78, 0.54))
	var mat_cobble: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(7.0, 7.0, 1.0), 0.90, Color(0.84, 0.82, 0.76))
	var mat_dirt: StandardMaterial3D = make_mat("res://assets/hd2d/dirt_path.png", Vector3(4.0, 2.0, 1.0), 0.94, Color(0.95, 0.90, 0.80))
	var mat_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 1.0, 1.0), 0.92, Color(0.86, 0.84, 0.80))
	var mat_wood: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(2.0, 1.0, 1.0), 0.90, Color(0.76, 0.62, 0.46))
	var mat_soil: StandardMaterial3D = make_mat("res://assets/hd2d/soil_garden.png", Vector3(1.0, 1.0, 1.0), 0.96, Color.WHITE)
	var mat_roof_slate: StandardMaterial3D = make_mat("res://assets/hd2d/roof_slate.png", Vector3(2.8, 2.0, 1.0), 0.78, Color(0.78, 0.88, 0.92))
	var mat_roof_gold: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(2.6, 2.0, 1.0), 0.80, Color(1.0, 0.96, 0.88))
	var mat_roof_terra: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(2.6, 2.0, 1.0), 0.82, Color(0.92, 0.64, 0.50))

	# Lush village meadow floor
	add_box(parent, Vector3(0.0, -0.25, 0.0), Vector3(96.0, 0.50, 96.0), mat_grass, true, false)

	# CENTRAL CIRCULAR COBBLESTONE PLAZA ("Quảng Trường & Giếng") at (0, 0, 0) — wide & open!
	add_cyl(parent, Vector3(0.0, 0.01, 0.0), 6.2, 6.4, 0.06, mat_cobble, 24, false, false)
	# Central Stone Well (compact human scale!)
	add_cyl(parent, Vector3(0.0, 0.40, 0.0), 0.96, 1.04, 0.80, mat_stone, 12, true, true)
	var water_mat: StandardMaterial3D = StandardMaterial3D.new()
	water_mat.albedo_color = Color(0.18, 0.48, 0.62)
	water_mat.roughness = 0.16
	add_cyl(parent, Vector3(0.0, 0.72, 0.0), 0.78, 0.78, 0.08, water_mat, 10, false, false)

	# Wooden Notice Board (Missing-Persons Notices) placed cleanly NE of well
	add_box(parent, Vector3(2.45, 0.78, -2.05), Vector3(0.12, 1.56, 0.12), mat_wood, true, true)
	add_box(parent, Vector3(3.65, 0.78, -2.05), Vector3(0.12, 1.56, 0.12), mat_wood, true, true)
	add_box(parent, Vector3(3.05, 1.12, -2.05), Vector3(1.38, 0.82, 0.10), mat_wood, false, true)
	add_box(parent, Vector3(3.05, 1.60, -2.05), Vector3(1.58, 0.12, 0.30), mat_roof_terra, false, true)
	var paper_m: StandardMaterial3D = StandardMaterial3D.new()
	paper_m.albedo_color = Color(0.95, 0.91, 0.78)
	for px in [2.66, 2.94, 3.22, 3.44]:
		add_box(parent, Vector3(px, 1.12 + (0.06 if int(px * 10) % 2 == 0 else -0.05), -1.98), Vector3(0.20, 0.28, 0.02), paper_m, false, false)

	# Wooden bench cleanly placed NW of plaza with wide walkable margin (NO NPC clipping!)
	add_box(parent, Vector3(-3.4, 0.30, -2.1), Vector3(1.35, 0.12, 0.46), mat_wood, true, true)
	add_box(parent, Vector3(-3.4, 0.15, -2.1), Vector3(1.15, 0.26, 0.36), mat_wood, false, true)

	# Clean radial warm dirt paths linking every landmark smoothly!
	var roads: Array[Array] = [
		[Vector3(-8.5, 0.012, -4.4), Vector3(13.0, 0.03, 3.0), 26.0],   # To Nhà Thờ (WNW)
		[Vector3(-14.0, 0.012, 0.6), Vector3(19.5, 0.03, 3.2), -6.0],   # To West Gate -> Rừng Dawnlight
		[Vector3(-6.2, 0.012, 4.6), Vector3(8.5, 0.03, 2.8), -34.0],    # To Lò Rèn Garan (SW)
		[Vector3(3.2, 0.012, -6.2), Vector3(9.5, 0.03, 2.6), -68.0],    # To Nhà Trưởng Làng Maren (N)
		[Vector3(9.2, 0.012, -5.0), Vector3(12.5, 0.03, 2.6), 30.0],    # To Nghĩa Trang (NE)
		[Vector3(9.6, 0.012, 1.6), Vector3(12.0, 0.03, 2.8), -12.0],    # To Kho Bramwell (E)
		[Vector3(0.0, 0.012, 12.8), Vector3(3.4, 0.03, 17.5), 0.0],     # To South Gate
		[Vector3(5.8, 0.012, 6.8), Vector3(9.0, 0.03, 2.4), 40.0],      # To Nhà Julian (SE)
	]
	for rd in roads:
		var rmi: MeshInstance3D = add_box(parent, rd[0], rd[1], mat_dirt, false, false)
		rmi.rotation_degrees = Vector3(0.0, float(rd[2]), 0.0)

	# 1. WEST-NORTHWEST: STRAIGHT Stone Cruciform NHÀ THỜ (compact crisp scale, 0 deg rotation!)
	_build_cruciform_church(parent, Vector3(-13.8, 0.0, -9.2), mat_stone, mat_roof_slate)

	# 2. NORTH-NORTHWEST: Compact Octopath Garden Cottage + WIDE SPACIOUS VEGETABLE GARDEN!
	_build_octo_cottage(parent, Vector3(-6.4, 0.0, -9.6), mat_roof_gold, true, false, false, refs["window_mats"])
	# 4 neat tilled garden beds in a spacious open front garden (matching Octopath II screenshots!)
	for gx in [-7.6, -5.2]:
		for gz in [-6.5, -5.1]:
			add_box(parent, Vector3(gx, 0.04, gz), Vector3(2.0, 0.08, 1.05), mat_soil, false, false)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(-8.8, 0.0, -5.8), 0.024, false)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(-3.8, 0.0, -5.8), 0.024, false)

	# 3. NORTH-CENTER: NHÀ TRƯỞNG LÀNG MAREN (Straight Octopath stepped compound house + WIDE spacious fenced yard!)
	_build_octo_cottage(parent, Vector3(5.0, 0.0, -9.8), mat_roof_slate, true, true, true, refs["window_mats"])
	_build_wide_yard_fence(parent, Vector3(5.0, 0.0, -7.8), 9.6, 7.6, mat_wood)
	# Garden flower beds inside Maren's wide yard
	add_box(parent, Vector3(1.6, 0.04, -6.2), Vector3(1.9, 0.08, 1.0), mat_soil, false, false)
	add_box(parent, Vector3(8.4, 0.04, -6.2), Vector3(1.9, 0.08, 1.0), mat_soil, false, false)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(2.4, 0.0, -4.8), 0.024, false)
	add_prop_spr(parent, "res://assets/env/flower.png", Vector3(7.6, 0.0, -4.8), 0.024, false)

	# 4. NORTHEAST: STRAIGHT Fenced NGHĨA TRANG (Graveyard, 0 deg rotation, wide open gate!)
	_build_graveyard(parent, Vector3(14.5, 0.0, -12.0), mat_stone, mat_roof_slate)

	# 5. SOUTHWEST: STRAIGHT LÒ RÈN GARAN (Compact stone & slate forge + outdoor yard!)
	refs["forge_light"] = _build_garan_forge(parent, Vector3(-9.8, 0.0, 7.2), mat_stone, mat_roof_slate)

	# 6. EAST: STRAIGHT KHO BRAMWELL + Octopath II Red-Canopy Village Market Stalls!
	_build_octo_cottage(parent, Vector3(16.2, 0.0, 0.5), mat_roof_terra, false, false, false, refs["window_mats"])
	_build_market_stall(parent, Vector3(11.8, 0.0, -1.6), mat_wood)
	_build_market_stall(parent, Vector3(11.8, 0.0, 2.2), mat_wood)
	add_prop_spr(parent, "res://assets/env/crates.png", Vector3(14.0, 0.0, 3.6), 0.024, true)
	add_prop_spr(parent, "res://assets/env/hay.png", Vector3(16.8, 0.0, 4.4), 0.026, true)
	add_prop_spr(parent, "res://assets/env/cart.png", Vector3(12.2, 0.0, 5.0), 0.026, true)

	# 7. SOUTHEAST & PERIMETER: STRAIGHT Compact Octopath Cottages with wide open yards!
	_build_octo_cottage(parent, Vector3(6.8, 0.0, 11.4), mat_roof_gold, true, true, false, refs["window_mats"])
	add_box(parent, Vector3(6.8, 0.04, 14.8), Vector3(2.2, 0.08, 1.05), mat_soil, false, false)
	_build_octo_cottage(parent, Vector3(0.4, 0.0, -17.0), mat_roof_terra, false, false, false, refs["window_mats"])
	_build_octo_cottage(parent, Vector3(14.2, 0.0, -5.2), mat_roof_gold, false, false, false, refs["window_mats"])
	_build_octo_cottage(parent, Vector3(-16.6, 0.0, 7.6), mat_roof_slate, false, false, false, refs["window_mats"])
	_build_octo_cottage(parent, Vector3(-4.2, 0.0, 14.6), mat_roof_gold, false, false, false, refs["window_mats"])
	_build_octo_cottage(parent, Vector3(14.4, 0.0, 10.8), mat_roof_slate, false, false, false, refs["window_mats"])

	# CIRCULAR WOODEN PALISADE WALL (r = 25.5m) + GLOWING GOLDEN RUNIC RING + BARRIER DOME!
	var palisade_r: float = 25.5
	var n_seg: int = 40
	for i in range(n_seg):
		var a0: float = (float(i) / float(n_seg)) * TAU
		var a_mid: float = a0 + (TAU / float(n_seg)) * 0.5
		var d_west: float = absf(wrapf(a_mid - PI, -PI, PI))
		var d_south: float = absf(wrapf(a_mid - PI * 0.5, -PI, PI))
		if d_west < 0.16 or d_south < 0.14:
			continue
		var px: float = cos(a_mid) * palisade_r
		var pz: float = sin(a_mid) * palisade_r
		var seg: MeshInstance3D = add_box(parent, Vector3(px, 0.95, pz), Vector3(0.28, 1.9, 3.85), mat_wood, true, true)
		seg.rotation.y = -a_mid

	var b_ring_mat: StandardMaterial3D = StandardMaterial3D.new()
	b_ring_mat.albedo_color = Color(1.0, 0.90, 0.45, 0.82)
	b_ring_mat.emission_enabled = true
	b_ring_mat.emission = Color(1.0, 0.84, 0.34)
	b_ring_mat.emission_energy_multiplier = 2.4
	b_ring_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	b_ring_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var ring_m: MeshInstance3D = MeshInstance3D.new()
	var tor: TorusMesh = TorusMesh.new()
	tor.inner_radius = palisade_r - 0.18
	tor.outer_radius = palisade_r + 0.18
	tor.rings = 48
	tor.ring_segments = 10
	ring_m.mesh = tor
	ring_m.material_override = b_ring_mat
	ring_m.position = Vector3(0.0, 2.1, 0.0)
	ring_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(ring_m)
	refs["barrier_nodes"].append(ring_m)
	refs["barrier_mats"].append(b_ring_mat)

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
	sph.radius = palisade_r
	sph.height = palisade_r * 1.05
	sph.radial_segments = 24
	sph.rings = 10
	sph.is_hemisphere = true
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
	add_box(parent, Vector3(0.0, 1.4, 26.0), Vector3(7.0, 2.8, 0.5), mat_wood, true, false).visible = false

	# Lush greenery trees framing the outer forest & cozy yard corners
	for i in range(34):
		var a: float = (float(i) / 34.0) * TAU + 0.06
		var r_tr: float = 29.0 + float(i % 3) * 2.6
		var tp: String = "res://assets/env/tree_pine.png" if i % 2 == 0 else "res://assets/env/tree_oak.png"
		add_prop_spr(parent, tp, Vector3(cos(a) * r_tr, 0.0, sin(a) * r_tr), 0.056, false)
	for tp_in in [Vector3(-9.2, 0.0, -13.4), Vector3(10.6, 0.0, -7.8), Vector3(-13.8, 0.0, 3.6), Vector3(9.8, 0.0, 7.6)]:
		add_prop_spr(parent, "res://assets/env/tree_oak.png", tp_in, 0.042, true)

	# Warm Street Lanterns across central plaza & crossroads
	var lamps: Array[Vector3] = [
		Vector3(-4.8, 0.0, -4.0),
		Vector3(4.8, 0.0, -4.0),
		Vector3(-4.8, 0.0, 4.2),
		Vector3(4.8, 0.0, 4.2),
		Vector3(-11.2, 0.0, -4.2),
		Vector3(-21.2, 0.0, -2.2),
	]
	for lp in lamps:
		_build_lantern(parent, lp, refs["lantern_lights"])

	return refs


static func _build_octo_cottage(parent: Node3D, pos: Vector3, roof_mat: Material, with_wing: bool, with_dormer: bool, with_banner: bool, win_mats: Array) -> void:
	## 100% STRAIGHT compact Octopath Traveler II half-timbered house matching user's 2 reference images!
	## Sized realistically relative to 1.55m-tall Kael & NPCs (no giant oversized walls!).
	var h: Node3D = Node3D.new()
	h.position = pos
	parent.add_child(h)

	var timber_mat: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.2, 1.0), 0.88, Color(0.95, 0.92, 0.86))
	var door_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wall_octo_front.png", Vector3(1.0, 1.0, 1.0), 0.86, Color(0.95, 0.92, 0.86))
	var stone_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.4, 0.45, 1.0), 0.92, Color(0.86, 0.84, 0.80))
	var trim_mat: StandardMaterial3D = StandardMaterial3D.new()
	trim_mat.albedo_color = Color(0.20, 0.22, 0.25)
	trim_mat.roughness = 0.85

	# Compact main body (3.4m wide x 2.15m wall x 2.6m deep)
	var mw: float = 3.4
	var mh: float = 2.15
	var md: float = 2.6
	add_box(h, Vector3(0.0, 0.16, 0.0), Vector3(mw + 0.14, 0.32, md + 0.14), stone_mat, true, true)
	add_box(h, Vector3(0.0, 0.32 + mh * 0.5, 0.0), Vector3(mw, mh, md), timber_mat, true, true)

	# Steep tiled pitched roof (ridge along X)
	var main_roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(md + 0.65, 1.65, mw + 0.65)
	main_roof.mesh = pm
	main_roof.material_override = roof_mat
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
		_add_window(h, Vector3(1.02, 1.25, md * 0.5 + 0.05), Vector2(0.84, 0.84), win_mats)
		if with_banner:
			_add_banner(h, Vector3(fx, 0.32 + fh + 0.40, fz + fd * 0.5 + 0.11), Vector2(0.42, 0.82))
	else:
		# Clean compact single-gable cottage (like right-side cottage in Octopath II image!)
		var dq: MeshInstance3D = MeshInstance3D.new()
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(2.1, 1.95)
		dq.mesh = qm
		dq.material_override = door_mat
		dq.position = Vector3(-0.35, 1.26, md * 0.5 + 0.025)
		h.add_child(dq)
		_add_window(h, Vector3(1.02, 1.26, md * 0.5 + 0.05), Vector2(0.84, 0.84), win_mats)

	if with_dormer:
		var dx: float = 0.85
		var dy: float = 0.32 + mh + 0.46
		var dz: float = 0.50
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


static func _add_window(parent: Node3D, pos: Vector3, size: Vector2, win_mats: Array) -> void:
	var wm: StandardMaterial3D = make_mat("res://assets/hd2d/window_shutter.png", Vector3(1, 1, 1), 0.75)
	wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	wm.alpha_scissor_threshold = 0.5
	wm.emission_enabled = true
	wm.emission_texture = wm.albedo_texture
	wm.emission = Color(1.0, 0.78, 0.38)
	wm.emission_energy_multiplier = 0.22
	win_mats.append(wm)
	var wq: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = size
	wq.mesh = q
	wq.material_override = wm
	wq.position = pos
	parent.add_child(wq)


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


static func _build_cruciform_church(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> void:
	## 100% STRAIGHT compact stone cruciform Church matching Peacehaven map & human scale!
	var c: Node3D = Node3D.new()
	c.position = pos
	parent.add_child(c)
	add_box(c, Vector3(0.0, 0.18, 0.0), Vector3(5.8, 0.36, 6.4), mat_stone, true, true)
	add_box(c, Vector3(0.0, 1.65, 0.0), Vector3(3.4, 2.6, 5.6), mat_stone, true, true)
	add_box(c, Vector3(0.0, 1.55, -0.3), Vector3(5.6, 2.4, 2.9), mat_stone, true, true)
	var r1: MeshInstance3D = MeshInstance3D.new()
	var pm1: PrismMesh = PrismMesh.new()
	pm1.size = Vector3(3.9, 1.85, 6.1)
	r1.mesh = pm1
	r1.material_override = mat_roof
	r1.position = Vector3(0.0, 3.85, 0.0)
	c.add_child(r1)
	var r2: MeshInstance3D = MeshInstance3D.new()
	var pm2: PrismMesh = PrismMesh.new()
	pm2.size = Vector3(3.4, 1.65, 6.1)
	r2.mesh = pm2
	r2.material_override = mat_roof
	r2.position = Vector3(0.0, 3.65, -0.3)
	r2.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	c.add_child(r2)
	var glass: StandardMaterial3D = make_mat("res://assets/hd2d/wall_church.png", Vector3(1, 1, 1), 0.55)
	glass.emission_enabled = true
	glass.emission_texture = glass.albedo_texture
	glass.emission = Color(0.95, 0.78, 0.42)
	glass.emission_energy_multiplier = 0.28
	var fq: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(2.0, 2.35)
	fq.mesh = qm
	fq.material_override = glass
	fq.position = Vector3(0.0, 1.48, 2.84)
	c.add_child(fq)


static func _build_garan_forge(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> OmniLight3D:
	## 100% STRAIGHT compact stone & timber blacksmith forge!
	var f: Node3D = Node3D.new()
	f.position = pos
	parent.add_child(f)
	var timber: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(1.8, 1.2, 1.0), 0.88, Color(0.90, 0.86, 0.80))
	add_box(f, Vector3(0.0, 1.15, 0.0), Vector3(3.6, 2.3, 2.9), timber, true, true)
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(3.4, 1.65, 4.1)
	rm.mesh = pm
	rm.material_override = mat_roof
	rm.position = Vector3(0.0, 3.1, 0.0)
	rm.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	f.add_child(rm)
	add_box(f, Vector3(-2.1, 1.85, 0.1), Vector3(1.05, 3.7, 1.15), mat_stone, true, true)
	var fire_m: StandardMaterial3D = StandardMaterial3D.new()
	fire_m.albedo_color = Color(1.0, 0.36, 0.08)
	fire_m.emission_enabled = true
	fire_m.emission = Color(1.0, 0.40, 0.08)
	fire_m.emission_energy_multiplier = 2.0
	add_box(f, Vector3(-2.1, 0.64, 0.70), Vector3(0.62, 0.42, 0.12), fire_m, false, false)
	add_prop_spr(f, "res://assets/env/anvil.png", Vector3(2.5, 0.0, 1.1), 0.025, true)
	var fl: OmniLight3D = OmniLight3D.new()
	fl.light_color = Color(1.0, 0.46, 0.14)
	fl.light_energy = 1.8
	fl.omni_range = 6.2
	fl.position = Vector3(-2.1, 0.95, 1.25)
	f.add_child(fl)
	return fl


static func _build_wide_yard_fence(parent: Node3D, center: Vector3, w: float, d: float, mat_wood: Material) -> void:
	## Spacious open yard fence with a wide 4.2m front opening so player NEVER gets stuck!
	var hw: float = w * 0.5
	var hd: float = d * 0.5
	add_box(parent, center + Vector3(0.0, 0.38, -hd), Vector3(w, 0.72, 0.14), mat_wood, true, false)
	add_box(parent, center + Vector3(-hw, 0.38, 0.0), Vector3(0.14, 0.72, d), mat_wood, true, false)
	add_box(parent, center + Vector3(hw, 0.38, 0.0), Vector3(0.14, 0.72, d), mat_wood, true, false)
	# Wide 4.2m front entrance gap
	var side_w: float = maxf(1.2, (w - 4.2) * 0.5)
	add_box(parent, center + Vector3(-hw + side_w * 0.5, 0.38, hd), Vector3(side_w, 0.72, 0.14), mat_wood, true, false)
	add_box(parent, center + Vector3(hw - side_w * 0.5, 0.38, hd), Vector3(side_w, 0.72, 0.14), mat_wood, true, false)


static func _build_graveyard(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> void:
	var g: Node3D = Node3D.new()
	g.position = pos
	parent.add_child(g)
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.22, 0.24, 0.28)
	iron.metallic = 0.55
	iron.roughness = 0.60
	_build_wide_yard_fence(g, Vector3.ZERO, 9.2, 7.6, iron)
	add_box(g, Vector3(2.4, 0.85, -1.8), Vector3(1.9, 1.7, 1.8), mat_stone, true, true)
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(2.3, 0.95, 2.2)
	rm.mesh = pm
	rm.material_override = mat_roof
	rm.position = Vector3(2.4, 2.15, -1.8)
	g.add_child(rm)
	for gx in [-3.2, -1.8, -0.4, 1.0]:
		for gz in [-2.0, 0.0, 1.8]:
			add_box(g, Vector3(gx, 0.38, gz), Vector3(0.42, 0.76, 0.16), mat_stone, false, true)


static func _build_lantern(parent: Node3D, pos: Vector3, list: Array) -> void:
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.18, 0.19, 0.22)
	var glow: StandardMaterial3D = StandardMaterial3D.new()
	glow.albedo_color = Color(1.0, 0.88, 0.52)
	glow.emission_enabled = true
	glow.emission = Color(1.0, 0.76, 0.30)
	glow.emission_energy_multiplier = 2.0
	add_box(parent, pos + Vector3(0.0, 0.95, 0.0), Vector3(0.12, 1.9, 0.12), iron, false, false)
	add_box(parent, pos + Vector3(0.0, 1.98, 0.0), Vector3(0.26, 0.32, 0.26), glow, false, false)
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.78, 0.38)
	ol.light_energy = 0.45
	ol.omni_range = 7.8
	ol.position = pos + Vector3(0.0, 2.0, 0.0)
	parent.add_child(ol)
	list.append(ol)


# ==============================================================================
# 4. MAP_CHURCH_CRYPT (Subterranean Sacrifice Ritual & Barrier Crystal!)
# ==============================================================================
static func build_church_crypt(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {
		"crystal": null,
		"crystal_light": null,
		"beam": null,
		"diary_node": null,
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
	var crys_mat: StandardMaterial3D = StandardMaterial3D.new()
	crys_mat.albedo_color = Color(0.92, 0.80, 1.0, 0.92)
	crys_mat.emission_enabled = true
	crys_mat.emission = Color(0.76, 0.42, 1.0)
	crys_mat.emission_energy_multiplier = 2.8
	crys_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var crys_mesh: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(0.92, 1.75, 0.92)
	crys_mesh.mesh = pm
	crys_mesh.material_override = crys_mat
	crys_root.add_child(crys_mesh)
	var col: OmniLight3D = OmniLight3D.new()
	col.light_color = Color(0.78, 0.45, 1.0)
	col.light_energy = 2.8
	col.omni_range = 12.0
	crys_root.add_child(col)
	refs["crystal"] = crys_root
	refs["crystal_light"] = col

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

	return refs


# ==============================================================================
# 5. MAP_DAWNLIGHT_WOODS (Outside Peacehaven West Gate: 3 Sun Herbs + Relic + Thralls)
# ==============================================================================
static func build_dawnlight_woods(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"herbs": [], "relic_node": null}
	var mat_forest: StandardMaterial3D = make_mat("res://assets/hd2d/ground_moss.png", Vector3(18.0, 15.0, 1.0), 0.96, Color(0.36, 0.44, 0.34))
	var mat_dirt: StandardMaterial3D = make_mat("res://assets/hd2d/dirt_path.png", Vector3(5.0, 2.0, 1.0), 0.95, Color(0.68, 0.60, 0.48))
	var mat_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 1.2, 1.0), 0.94, Color(0.48, 0.46, 0.50))

	add_box(parent, Vector3(0.0, -0.25, 0.0), Vector3(36.0, 0.50, 30.0), mat_forest, true, false)
	add_box(parent, Vector3(3.0, 0.015, 0.0), Vector3(18.0, 0.03, 3.2), mat_dirt, false, false)

	add_box(parent, Vector3(-13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, -10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, 10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false

	add_box(parent, Vector3(-8.4, 1.4, -6.2), Vector3(1.4, 2.8, 1.4), mat_stone, true, true)
	add_box(parent, Vector3(-6.2, 0.75, -6.6), Vector3(1.1, 1.5, 1.1), mat_stone, true, true)
	add_box(parent, Vector3(-7.4, 0.35, -4.6), Vector3(2.4, 0.7, 0.9), mat_stone, true, true)

	var rel_root: Node3D = Node3D.new()
	rel_root.position = Vector3(-7.0, 0.0, -3.2)
	parent.add_child(rel_root)
	var body_m: StandardMaterial3D = StandardMaterial3D.new()
	body_m.albedo_color = Color(0.32, 0.36, 0.44)
	add_box(rel_root, Vector3(0.0, 0.16, 0.0), Vector3(1.15, 0.28, 0.55), body_m, false, true)
	var note_m: StandardMaterial3D = StandardMaterial3D.new()
	note_m.albedo_color = Color(1.0, 0.94, 0.72)
	note_m.emission_enabled = true
	note_m.emission = Color(1.0, 0.85, 0.45)
	note_m.emission_energy_multiplier = 1.4
	add_box(rel_root, Vector3(0.35, 0.28, 0.12), Vector3(0.28, 0.04, 0.22), note_m, false, false)
	refs["relic_node"] = rel_root

	var herb_positions: Array[Vector3] = [
		Vector3(3.2, 0.0, -5.6),
		Vector3(-2.4, 0.0, 5.4),
		Vector3(-9.6, 0.0, 1.8),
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
		add_prop_spr(parent, tp, Vector3(tx, 0.0, tz), 0.056, true)

	return refs
