extends RefCounted
## 3D HD-2D Zone Builders for Chapter 1 (MQ_01_ROTTING_PRAYER)
## - Map_Church_Backroom: Faithful 3D diorama of user's Church Backroom interior
## - Map_Village_Peacehaven: Circular village enclosed by glowing runic palisade & golden barrier dome
## - Map_Church_Interior: Timber & stone chapel nave with altar, pews, crimson curtain & night black-blood trail
## - Map_Church_Crypt: Subterranean basalt crypt with Barrier Crystal, sacrifice altar & blood-stained diary lectern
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
# 1. MAP_CHURCH_BACKROOM (Matches user's Church Backroom interior image!)
# ==============================================================================
static func build_church_backroom(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"lights": [], "sword_node": null, "sunbeam": null}
	var floor_mat: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(3.6, 2.8, 1.0), 0.88, Color(0.92, 0.88, 0.82))
	var wall_plaster: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.8, 1.4, 1.0), 0.92, Color(0.84, 0.78, 0.68))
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

	# Room dimensions: 9.2m wide (x: -4.6..4.6), 7.2m deep (z: -3.6..3.6)
	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(9.4, 0.40, 7.4), floor_mat, true, true)

	# Vintage terracotta-gold woven rug right in the center (matches Image 1!)
	var rug_mi: MeshInstance3D = MeshInstance3D.new()
	var rq: QuadMesh = QuadMesh.new()
	rq.size = Vector2(3.8, 2.7)
	rug_mi.mesh = rq
	var rug_mat: StandardMaterial3D = make_mat("res://assets/hd2d/vintage_rug.png", Vector3(1, 1, 1), 0.94, Color.WHITE)
	rug_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	rug_mi.material_override = rug_mat
	rug_mi.position = Vector3(0.0, 0.015, 0.45)
	rug_mi.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
	rug_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(rug_mi)

	# Back wall (z = -3.6) & Left wall (x = -4.6) & Right wall (x = 4.6) with dark oak corner timber posts
	add_box(parent, Vector3(0.0, 1.85, -3.72), Vector3(9.6, 3.7, 0.28), wall_plaster, true, true)
	add_box(parent, Vector3(-4.72, 1.85, 0.0), Vector3(0.28, 3.7, 7.6), wall_plaster, true, true)
	add_box(parent, Vector3(4.72, 1.85, 0.0), Vector3(0.28, 3.7, 7.6), wall_plaster, true, true)
	# Cutaway low wooden sill along the front edge (z = +3.65) so camera sees inside clearly like Image 1!
	add_box(parent, Vector3(0.0, 0.18, 3.68), Vector3(9.4, 0.36, 0.28), wood_dk, true, false)

	# Heavy dark oak structural corner posts & horizontal timber wainscoting rails
	for px in [-4.52, 0.0, 4.52]:
		add_box(parent, Vector3(px, 1.85, -3.54), Vector3(0.32, 3.7, 0.32), wood_dk, false, true)
	add_box(parent, Vector3(-4.52, 1.85, 3.54), Vector3(0.32, 3.7, 0.32), wood_dk, false, false)
	add_box(parent, Vector3(4.52, 1.85, 3.54), Vector3(0.32, 3.7, 0.32), wood_dk, false, false)
	# Overhead dark oak ceiling rafters spanning the rear half
	add_box(parent, Vector3(0.0, 3.52, -3.52), Vector3(9.3, 0.26, 0.26), wood_dk, false, true)
	add_box(parent, Vector3(0.0, 3.45, -1.65), Vector3(9.2, 0.24, 0.24), wood_dk, false, true)
	add_box(parent, Vector3(-1.4, 3.45, -2.60), Vector3(0.22, 0.22, 2.0), wood_dk, false, true)
	add_box(parent, Vector3(1.8, 3.45, -2.60), Vector3(0.22, 0.22, 2.0), wood_dk, false, true)

	# Hanging dried herbs & braided garlic suspended from the overhead rafters (matches Image 1!)
	for hx in [-2.05, 1.55]:
		var hs: Sprite3D = Sprite3D.new()
		hs.texture = load("res://assets/hd2d/hanging_herbs.png")
		hs.pixel_size = 0.0085
		hs.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		hs.shaded = true
		hs.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		hs.position = Vector3(hx, 2.86, -1.65)
		parent.add_child(hs)

	# LEFT WALL: Shuttered Wooden Window + Diagonal Volumetric Golden Morning Sunbeam!
	add_box(parent, Vector3(-4.52, 1.88, -0.85), Vector3(0.14, 1.35, 1.10), wood_dk, false, false)
	# Bright glowing vertical sun crack between closed shutters
	var crack_mat: StandardMaterial3D = StandardMaterial3D.new()
	crack_mat.albedo_color = Color(1.0, 0.96, 0.78)
	crack_mat.emission_enabled = true
	crack_mat.emission = Color(1.0, 0.90, 0.56)
	crack_mat.emission_energy_multiplier = 3.2
	add_box(parent, Vector3(-4.44, 1.88, -0.85), Vector3(0.06, 1.14, 0.14), crack_mat, false, false)

	# Volumetric diagonal morning sunbeam pouring from window onto floorboards!
	var beam: MeshInstance3D = MeshInstance3D.new()
	var bq: QuadMesh = QuadMesh.new()
	bq.size = Vector2(3.6, 1.6)
	beam.mesh = bq
	var bmat: StandardMaterial3D = StandardMaterial3D.new()
	bmat.albedo_color = Color(1.0, 0.90, 0.58, 0.18)
	bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bmat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	bmat.cull_mode = BaseMaterial3D.CULL_DISABLED
	bmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	beam.material_override = bmat
	beam.position = Vector3(-3.05, 1.05, -0.55)
	beam.rotation_degrees = Vector3(10.0, 14.0, -34.0)
	beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(beam)
	refs["sunbeam"] = beam

	var sun_ol: OmniLight3D = OmniLight3D.new()
	sun_ol.light_color = Color(1.0, 0.88, 0.58)
	sun_ol.light_energy = 1.65
	sun_ol.omni_range = 6.2
	sun_ol.position = Vector3(-3.6, 1.75, -0.75)
	parent.add_child(sun_ol)
	refs["lights"].append(sun_ol)

	# LEFT FRONT: Heavy Iron-Banded Wooden Exit Door + Leaning Broom + Iron-Bound Wooden Chest
	add_box(parent, Vector3(-4.50, 1.25, 1.95), Vector3(0.18, 2.45, 1.25), wood_dk, false, true)
	add_box(parent, Vector3(-4.40, 1.78, 1.95), Vector3(0.05, 0.10, 1.15), iron_mat, false, false)
	add_box(parent, Vector3(-4.40, 0.72, 1.95), Vector3(0.05, 0.10, 1.15), iron_mat, false, false)
	# Iron-bound wooden chest under window
	add_box(parent, Vector3(-3.95, 0.36, -0.15), Vector3(0.75, 0.68, 1.15), wood_mid, true, true)
	add_box(parent, Vector3(-3.95, 0.42, 0.18), Vector3(0.78, 0.70, 0.08), iron_mat, false, false)
	add_box(parent, Vector3(-3.95, 0.42, -0.48), Vector3(0.78, 0.70, 0.08), iron_mat, false, false)

	# BACK-LEFT CORNER: Straw & Patchwork Quilt Bed where Kael wakes up!
	var bed_x: float = -3.15
	var bed_z: float = -2.42
	add_box(parent, Vector3(bed_x, 0.30, bed_z), Vector3(2.15, 0.45, 1.25), wood_dk, true, true)
	add_box(parent, Vector3(bed_x - 1.02, 0.72, bed_z), Vector3(0.16, 1.15, 1.28), wood_dk, false, true)
	add_box(parent, Vector3(bed_x + 1.02, 0.56, bed_z), Vector3(0.16, 0.82, 1.28), wood_dk, false, true)
	add_box(parent, Vector3(bed_x + 0.12, 0.56, bed_z), Vector3(1.65, 0.24, 1.12), quilt_mat, false, true)
	add_box(parent, Vector3(bed_x - 0.65, 0.66, bed_z), Vector3(0.42, 0.18, 0.78), pillow_mat, false, true)

	# BEDSIDE STOOL holding weapon_chipped_greatsword + metallic key_item_kael_nametag!
	var stool_pos: Vector3 = Vector3(-1.38, 0.0, -2.65)
	add_box(parent, stool_pos + Vector3(0.0, 0.42, 0.0), Vector3(0.68, 0.10, 0.58), wood_mid, true, true)
	add_box(parent, stool_pos + Vector3(0.0, 0.20, 0.0), Vector3(0.56, 0.38, 0.46), wood_dk, false, true)
	# Gleaming Sword & KAEL metallic nametag node (hides once picked up!)
	var sw_root: Node3D = Node3D.new()
	sw_root.position = stool_pos + Vector3(0.0, 0.50, 0.0)
	parent.add_child(sw_root)
	var blade_mat: StandardMaterial3D = StandardMaterial3D.new()
	blade_mat.albedo_color = Color(0.84, 0.88, 0.94)
	blade_mat.metallic = 0.85
	blade_mat.roughness = 0.24
	blade_mat.emission_enabled = true
	blade_mat.emission = Color(0.95, 0.86, 0.58)
	blade_mat.emission_energy_multiplier = 0.45
	add_box(sw_root, Vector3(0.0, 0.04, 0.0), Vector3(1.15, 0.04, 0.12), blade_mat, false, false)
	add_box(sw_root, Vector3(-0.38, 0.04, 0.0), Vector3(0.08, 0.06, 0.36), iron_mat, false, false)
	var tag_mat: StandardMaterial3D = StandardMaterial3D.new()
	tag_mat.albedo_color = Color(1.0, 0.90, 0.48)
	tag_mat.emission_enabled = true
	tag_mat.emission = Color(1.0, 0.82, 0.32)
	tag_mat.emission_energy_multiplier = 1.6
	add_box(sw_root, Vector3(0.18, 0.06, 0.18), Vector3(0.22, 0.03, 0.14), tag_mat, false, false)
	refs["sword_node"] = sw_root

	# BACK WALL CENTER: Herb Shelf + Flickering Candle + Apothecary Workbench + Lantern!
	add_box(parent, Vector3(-0.35, 0.65, -3.22), Vector3(0.95, 1.30, 0.52), wood_dk, true, true)
	add_box(parent, Vector3(-0.35, 2.02, -3.44), Vector3(1.10, 0.10, 0.32), wood_mid, false, false)
	# Warm glowing candle on wall shelf
	add_cyl(parent, Vector3(-0.68, 2.18, -3.40), 0.05, 0.05, 0.24, pillow_mat, 6, false, false)
	var candle_ol: OmniLight3D = OmniLight3D.new()
	candle_ol.light_color = Color(1.0, 0.74, 0.34)
	candle_ol.light_energy = 1.35
	candle_ol.omni_range = 5.4
	candle_ol.position = Vector3(-0.68, 2.38, -3.15)
	parent.add_child(candle_ol)
	refs["lights"].append(candle_ol)

	# Apothecary Wooden Workbench with Mortar, Potions, Scrolls & Glowing Lantern
	add_box(parent, Vector3(1.35, 0.82, -2.95), Vector3(2.10, 0.12, 0.96), wood_mid, true, true)
	for lx in [0.42, 2.28]:
		for lz in [-2.56, -3.34]:
			add_box(parent, Vector3(lx, 0.40, lz), Vector3(0.12, 0.80, 0.12), wood_dk, false, true)
	# Glowing potions & brass lantern on workbench
	var pot_g: StandardMaterial3D = StandardMaterial3D.new()
	pot_g.albedo_color = Color(0.42, 0.92, 0.66)
	pot_g.emission_enabled = true
	pot_g.emission = Color(0.32, 0.84, 0.54)
	pot_g.emission_energy_multiplier = 0.85
	add_cyl(parent, Vector3(1.45, 0.98, -3.05), 0.07, 0.11, 0.22, pot_g, 8, false, false)
	var lan_mat: StandardMaterial3D = StandardMaterial3D.new()
	lan_mat.albedo_color = Color(1.0, 0.88, 0.48)
	lan_mat.emission_enabled = true
	lan_mat.emission = Color(1.0, 0.72, 0.26)
	lan_mat.emission_energy_multiplier = 2.6
	add_cyl(parent, Vector3(2.05, 1.04, -2.85), 0.11, 0.12, 0.30, lan_mat, 8, false, false)
	var desk_ol: OmniLight3D = OmniLight3D.new()
	desk_ol.light_color = Color(1.0, 0.76, 0.36)
	desk_ol.light_energy = 1.85
	desk_ol.omni_range = 6.8
	desk_ol.position = Vector3(2.05, 1.35, -2.45)
	parent.add_child(desk_ol)
	refs["lights"].append(desk_ol)

	# RIGHT WALL: Tall Apothecary Bookshelf packed with leather tomes & folded linens!
	add_box(parent, Vector3(3.85, 1.35, -2.45), Vector3(0.68, 2.70, 1.75), wood_dk, true, true)
	var bs_quad: MeshInstance3D = MeshInstance3D.new()
	var bsq: QuadMesh = QuadMesh.new()
	bsq.size = Vector2(1.68, 2.58)
	bs_quad.mesh = bsq
	bs_quad.material_override = make_mat("res://assets/hd2d/bookshelf_front.png", Vector3(1, 1, 1), 0.85)
	bs_quad.position = Vector3(3.49, 1.35, -2.45)
	bs_quad.rotation_degrees = Vector3(0.0, -90.0, 0.0)
	parent.add_child(bs_quad)

	# FOREGROUND RIGHT: Washstand with Ceramic Basin & Pitcher + Barrels + Wooden Crate!
	add_box(parent, Vector3(3.55, 0.76, 1.15), Vector3(0.95, 0.10, 0.78), wood_mid, true, true)
	add_box(parent, Vector3(3.55, 0.38, 1.15), Vector3(0.84, 0.68, 0.66), wood_dk, false, true)
	add_cyl(parent, Vector3(3.45, 0.90, 1.12), 0.28, 0.18, 0.18, ceramic_mat, 10, false, false)
	add_cyl(parent, Vector3(3.82, 0.98, 1.00), 0.08, 0.12, 0.30, ceramic_mat, 8, false, false)
	# Two wooden barrels + storage crate near front-right
	add_cyl(parent, Vector3(1.25, 0.45, 2.85), 0.34, 0.34, 0.90, wood_mid, 10, true, true)
	add_cyl(parent, Vector3(2.02, 0.45, 2.85), 0.34, 0.34, 0.90, wood_mid, 10, true, true)
	add_box(parent, Vector3(3.15, 0.42, 2.80), Vector3(1.15, 0.82, 0.88), wood_dk, true, true)

	return refs


# ==============================================================================
# 2. MAP_VILLAGE_PEACEHAVEN (Exact circular layout from user's Village Map!)
# ==============================================================================
static func build_peacehaven_village(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {
		"lantern_lights": [],
		"window_mats": [],
		"barrier_nodes": [],
		"barrier_mats": [],
		"forge_light": null,
	}

	var mat_grass: StandardMaterial3D = make_mat("res://assets/hd2d/ground_moss.png", Vector3(30.0, 30.0, 1.0), 0.96, Color(0.68, 0.76, 0.56))
	var mat_cobble: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(6.5, 6.5, 1.0), 0.90, Color(0.82, 0.80, 0.74))
	var mat_dirt: StandardMaterial3D = make_mat("res://assets/hd2d/dirt_path.png", Vector3(4.0, 2.0, 1.0), 0.94, Color(0.95, 0.90, 0.80))
	var mat_stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 1.0, 1.0), 0.92, Color(0.82, 0.80, 0.76))
	var mat_wood: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(2.0, 1.0, 1.0), 0.90, Color(0.76, 0.62, 0.46))
	var mat_roof_slate: StandardMaterial3D = make_mat("res://assets/hd2d/roof_slate.png", Vector3(3.0, 2.2, 1.0), 0.78, Color(0.72, 0.80, 0.86))
	var mat_roof_brown: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(3.0, 2.2, 1.0), 0.84, Color(0.86, 0.74, 0.60))
	var mat_roof_thatch: StandardMaterial3D = make_mat("res://assets/hd2d/roof_wood.png", Vector3(3.0, 2.2, 1.0), 0.92, Color(1.05, 0.94, 0.68))

	# Base lush grassy valley ground (y = 0.0)
	add_box(parent, Vector3(0.0, -0.25, 0.0), Vector3(88.0, 0.50, 88.0), mat_grass, true, false)

	# CENTRAL CIRCULAR COBBLESTONE PLAZA ("Quảng Trường & Giếng") at (0, 0, 0)
	add_cyl(parent, Vector3(0.0, 0.01, 0.0), 5.6, 5.8, 0.06, mat_cobble, 20, false, false)
	# Central Stone Well
	add_cyl(parent, Vector3(0.0, 0.46, 0.0), 1.08, 1.15, 0.92, mat_stone, 12, true, true)
	var water_mat: StandardMaterial3D = StandardMaterial3D.new()
	water_mat.albedo_color = Color(0.18, 0.44, 0.58)
	water_mat.roughness = 0.16
	add_cyl(parent, Vector3(0.0, 0.82, 0.0), 0.86, 0.86, 0.08, water_mat, 10, false, false)
	# Wooden Notice Board right beside the well (Missing-Persons Notices!)
	add_box(parent, Vector3(2.05, 0.85, -1.55), Vector3(0.14, 1.70, 0.14), mat_wood, true, true)
	add_box(parent, Vector3(3.45, 0.85, -1.55), Vector3(0.14, 1.70, 0.14), mat_wood, true, true)
	add_box(parent, Vector3(2.75, 1.25, -1.55), Vector3(1.55, 0.92, 0.12), mat_wood, false, true)
	add_box(parent, Vector3(2.75, 1.78, -1.55), Vector3(1.78, 0.14, 0.36), mat_roof_brown, false, true)
	# 4 white missing-person parchment flyers pinned on notice board
	var paper_m: StandardMaterial3D = StandardMaterial3D.new()
	paper_m.albedo_color = Color(0.95, 0.91, 0.78)
	for px in [2.30, 2.65, 3.00, 3.24]:
		add_box(parent, Vector3(px, 1.26 + (0.08 if int(px * 10) % 2 == 0 else -0.06), -1.48), Vector3(0.24, 0.32, 0.02), paper_m, false, false)
	# Wooden bench on left of well
	add_box(parent, Vector3(-2.35, 0.34, 0.25), Vector3(1.45, 0.14, 0.52), mat_wood, true, true)

	# RADIAL WARM DIRT ROADS matching Image 2!
	var roads: Array[Array] = [
		[Vector3(-7.2, 0.012, -3.5), Vector3(11.5, 0.03, 2.8), 26.0],   # To Nhà Thờ (WNW)
		[Vector3(-12.5, 0.012, 0.8), Vector3(16.5, 0.03, 3.0), -8.0],   # To West Gate -> Rừng Dawnlight!
		[Vector3(-5.8, 0.012, 4.2), Vector3(7.5, 0.03, 2.5), -34.0],    # To Lò Rèn Garan (SW)
		[Vector3(2.8, 0.012, -5.8), Vector3(8.5, 0.03, 2.4), -68.0],    # To Nhà Trưởng Làng Maren (N)
		[Vector3(8.2, 0.012, -4.4), Vector3(11.0, 0.03, 2.4), 32.0],    # To Nghĩa Trang (NE)
		[Vector3(8.8, 0.012, 1.6), Vector3(10.5, 0.03, 2.5), -14.0],    # To Kho Bramwell (E)
		[Vector3(0.0, 0.012, 11.2), Vector3(3.2, 0.03, 14.5), 0.0],     # To South Gate
		[Vector3(5.6, 0.012, 6.2), Vector3(8.2, 0.03, 2.2), 42.0],      # To Nhà Julian (SE)
	]
	for rd in roads:
		var rmi: MeshInstance3D = add_box(parent, rd[0], rd[1], mat_dirt, false, false)
		rmi.rotation_degrees = Vector3(0.0, float(rd[2]), 0.0)

	# 1. WEST-NORTHWEST: STONE CRUCIFORM NHÀ THỜ (Church) on raised rocky terrace!
	_build_cruciform_church(parent, Vector3(-12.5, 0.0, -7.8), mat_stone, mat_roof_slate)

	# 2. SOUTHWEST: LÒ RÈN GARAN (Blacksmith Forge)
	refs["forge_light"] = _build_garan_forge(parent, Vector3(-8.8, 0.0, 6.4), mat_stone, mat_roof_slate)

	# 3. NORTH-CENTER: NHÀ TRƯỞNG LÀNG MAREN (Elder Maren's House — knockable at night!)
	_build_village_house(parent, Vector3(4.5, 0.0, -5.8), mat_roof_brown, 0.0, 1.12, refs["window_mats"])
	_build_fence_box(parent, Vector3(4.5, 0.0, -5.8), 7.4, 6.0, mat_wood, true)

	# 4. NORTHEAST: NGHĨA TRANG (Fenced Graveyard + Stone Headstones + Mausoleum)
	_build_graveyard(parent, Vector3(12.2, 0.0, -10.8), mat_stone, mat_roof_slate)

	# 5. EAST: KHO BRAMWELL (Warehouse Barn + Crates, Barrels & Hay)
	_build_village_house(parent, Vector3(14.0, 0.0, 1.0), mat_roof_brown, -18.0, 1.15, refs["window_mats"])
	add_prop_spr(parent, "res://assets/env/crates.png", Vector3(10.8, 0.0, -0.4), 0.025, true)
	add_prop_spr(parent, "res://assets/env/crates.png", Vector3(11.4, 0.0, 1.8), 0.024, true)
	add_prop_spr(parent, "res://assets/env/hay.png", Vector3(14.5, 0.0, 4.4), 0.028, true)

	# 6. SOUTHEAST: NHÀ JULIAN & VILLAGER HOUSES (exact match to Image 2!)
	_build_village_house(parent, Vector3(5.6, 0.0, 9.8), mat_roof_brown, -32.0, 1.05, refs["window_mats"])
	_build_village_house(parent, Vector3(-5.0, 0.0, -5.2), mat_roof_thatch, 18.0, 0.92, refs["window_mats"])
	_build_village_house(parent, Vector3(0.4, 0.0, -13.4), mat_roof_brown, 6.0, 0.88, refs["window_mats"])
	_build_village_house(parent, Vector3(10.8, 0.0, -4.6), mat_roof_thatch, -14.0, 0.84, refs["window_mats"])
	_build_village_house(parent, Vector3(-14.6, 0.0, 6.8), mat_roof_brown, 26.0, 0.86, refs["window_mats"])
	_build_village_house(parent, Vector3(-3.2, 0.0, 12.6), mat_roof_thatch, 12.0, 0.82, refs["window_mats"])
	_build_village_house(parent, Vector3(12.2, 0.0, 9.8), mat_roof_brown, -22.0, 0.86, refs["window_mats"])

	# CIRCULAR WOODEN PALISADE WALL + GLOWING GOLDEN RUNIC BARRIER RING + GOLDEN BARRIER DOME!
	var palisade_r: float = 21.5
	var n_seg: int = 36
	for i in range(n_seg):
		var a0: float = (float(i) / float(n_seg)) * TAU
		var a_mid: float = a0 + (TAU / float(n_seg)) * 0.5
		# Leave clean gate openings at West Gate (angle ~ PI -> Rừng Dawnlight!) and South Gate (angle ~ PI/2)
		var d_west: float = absf(wrapf(a_mid - PI, -PI, PI))
		var d_south: float = absf(wrapf(a_mid - PI * 0.5, -PI, PI))
		if d_west < 0.16 or d_south < 0.14:
			continue
		var px: float = cos(a_mid) * palisade_r
		var pz: float = sin(a_mid) * palisade_r
		var seg: MeshInstance3D = add_box(parent, Vector3(px, 1.05, pz), Vector3(0.32, 2.1, 3.65), mat_wood, true, true)
		seg.rotation.y = -a_mid

	# Glowing Golden Barrier Runic Ring right along the circular palisade (matches Image 2's glowing gold circle!)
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
	ring_m.position = Vector3(0.0, 2.25, 0.0)
	ring_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(ring_m)
	refs["barrier_nodes"].append(ring_m)
	refs["barrier_mats"].append(b_ring_mat)

	# Subtle Translucent Golden Barrier Dome arching over the rooftops
	var dome_mat: StandardMaterial3D = StandardMaterial3D.new()
	dome_mat.albedo_color = Color(1.0, 0.92, 0.54, 0.085)
	dome_mat.emission_enabled = true
	dome_mat.emission = Color(1.0, 0.86, 0.40)
	dome_mat.emission_energy_multiplier = 0.65
	dome_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	dome_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	dome_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var dome_m: MeshInstance3D = MeshInstance3D.new()
	var sph: SphereMesh = SphereMesh.new()
	sph.radius = palisade_r
	sph.height = palisade_r * 1.15
	sph.radial_segments = 24
	sph.rings = 10
	sph.is_hemisphere = true
	dome_m.mesh = sph
	dome_m.material_override = dome_mat
	dome_m.position = Vector3(0.0, 0.0, 0.0)
	dome_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(dome_m)
	refs["barrier_nodes"].append(dome_m)
	refs["barrier_mats"].append(dome_mat)

	# West Gate Wooden Posts (exit to Rừng Dawnlight!)
	add_box(parent, Vector3(-21.3, 1.5, -2.5), Vector3(0.45, 3.0, 0.45), mat_wood, true, true)
	add_box(parent, Vector3(-21.3, 1.5, 2.5), Vector3(0.45, 3.0, 0.45), mat_wood, true, true)
	add_box(parent, Vector3(-21.3, 2.95, 0.0), Vector3(0.45, 0.35, 5.5), mat_wood, false, true)
	# Invisible blocker behind South Gate (so player stays in Chapter 1 bounds)
	add_box(parent, Vector3(0.0, 1.5, 22.0), Vector3(6.5, 3.0, 0.5), mat_wood, true, false).visible = false

	# Dense outer Dawnlight Forest trees surrounding the entire circular palisade!
	for i in range(30):
		var a: float = (float(i) / 30.0) * TAU + 0.08
		var r_tr: float = 25.5 + float(i % 3) * 2.8
		var tp: String = "res://assets/env/tree_pine.png" if i % 2 == 0 else "res://assets/env/tree_oak.png"
		add_prop_spr(parent, tp, Vector3(cos(a) * r_tr, 0.0, sin(a) * r_tr), 0.058, false)

	# Warm Street Lanterns illuminating central plaza & key crossroads
	var lamps: Array[Vector3] = [
		Vector3(-4.2, 0.0, -3.4),
		Vector3(4.2, 0.0, -3.4),
		Vector3(-4.4, 0.0, 3.8),
		Vector3(4.4, 0.0, 3.8),
		Vector3(-10.2, 0.0, -3.2),
		Vector3(-18.2, 0.0, -1.8),
	]
	for lp in lamps:
		_build_lantern(parent, lp, refs["lantern_lights"])

	return refs


static func _build_cruciform_church(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> void:
	var c: Node3D = Node3D.new()
	c.position = pos
	c.rotation_degrees = Vector3(0.0, 22.0, 0.0)
	parent.add_child(c)
	# Raised stone church foundation plinth
	add_box(c, Vector3(0.0, 0.25, 0.0), Vector3(7.6, 0.50, 8.6), mat_stone, true, true)
	# Main nave (along Z) + Cross Transept (along X) matching Image 2's cruciform stone church!
	add_box(c, Vector3(0.0, 2.25, 0.0), Vector3(4.4, 3.5, 7.6), mat_stone, true, true)
	add_box(c, Vector3(0.0, 2.15, -0.4), Vector3(7.4, 3.3, 3.8), mat_stone, true, true)
	# Steep dark-slate cruciform pitched roofs
	var r1: MeshInstance3D = MeshInstance3D.new()
	var pm1: PrismMesh = PrismMesh.new()
	pm1.size = Vector3(5.0, 2.4, 8.2)
	r1.mesh = pm1
	r1.material_override = mat_roof
	r1.position = Vector3(0.0, 5.15, 0.0)
	c.add_child(r1)
	var r2: MeshInstance3D = MeshInstance3D.new()
	var pm2: PrismMesh = PrismMesh.new()
	pm2.size = Vector3(4.4, 2.2, 8.0)
	r2.mesh = pm2
	r2.material_override = mat_roof
	r2.position = Vector3(0.0, 4.95, -0.4)
	r2.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	c.add_child(r2)
	# Front arched chapel stained-glass doorway facing plaza (+Z)
	var glass: StandardMaterial3D = make_mat("res://assets/hd2d/wall_church.png", Vector3(1, 1, 1), 0.55)
	glass.emission_enabled = true
	glass.emission_texture = glass.albedo_texture
	glass.emission = Color(0.95, 0.78, 0.42)
	glass.emission_energy_multiplier = 0.25
	var fq: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(2.4, 3.0)
	fq.mesh = qm
	fq.material_override = glass
	fq.position = Vector3(0.0, 1.95, 3.84)
	c.add_child(fq)


static func _build_garan_forge(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> OmniLight3D:
	var f: Node3D = Node3D.new()
	f.position = pos
	f.rotation_degrees = Vector3(0.0, 18.0, 0.0)
	parent.add_child(f)
	var timber: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.2, 1.0), 0.88, Color(0.90, 0.86, 0.80))
	add_box(f, Vector3(0.0, 1.5, 0.0), Vector3(4.8, 3.0, 3.8), timber, true, true)
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(4.4, 2.2, 5.4)
	rm.mesh = pm
	rm.material_override = mat_roof
	rm.position = Vector3(0.0, 4.1, 0.0)
	rm.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	f.add_child(rm)
	# Tall stone smithy chimney + glowing furnace hearth
	add_box(f, Vector3(-2.4, 2.4, 0.2), Vector3(1.25, 4.8, 1.35), mat_stone, true, true)
	var fire_m: StandardMaterial3D = StandardMaterial3D.new()
	fire_m.albedo_color = Color(1.0, 0.36, 0.08)
	fire_m.emission_enabled = true
	fire_m.emission = Color(1.0, 0.40, 0.08)
	fire_m.emission_energy_multiplier = 2.0
	add_box(f, Vector3(-2.4, 0.78, 0.90), Vector3(0.74, 0.52, 0.14), fire_m, false, false)
	add_prop_spr(f, "res://assets/env/anvil.png", Vector3(2.8, 0.0, 1.2), 0.025, true)
	var fl: OmniLight3D = OmniLight3D.new()
	fl.light_color = Color(1.0, 0.46, 0.14)
	fl.light_energy = 1.8
	fl.omni_range = 6.2
	fl.position = Vector3(-2.4, 1.15, 1.45)
	f.add_child(fl)
	return fl


static func _build_village_house(parent: Node3D, pos: Vector3, roof_mat: Material, rot_y_deg: float, sc: float, win_mats: Array) -> void:
	var h: Node3D = Node3D.new()
	h.position = pos
	h.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	h.scale = Vector3(sc, sc, sc)
	parent.add_child(h)
	var timber: StandardMaterial3D = make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.3, 1.0), 0.88, Color(0.94, 0.90, 0.84))
	var door_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_octo_front.png", Vector3(1, 1, 1), 0.86, Color(0.94, 0.90, 0.84))
	var stone: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 0.4, 1.0), 0.92, Color(0.84, 0.82, 0.78))
	add_box(h, Vector3(0.0, 0.20, 0.0), Vector3(4.5, 0.40, 3.6), stone, true, true)
	add_box(h, Vector3(0.0, 1.85, 0.0), Vector3(4.3, 2.9, 3.4), timber, true, true)
	# Front door facade quad
	var dq: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(2.6, 2.75)
	dq.mesh = qm
	dq.material_override = door_m
	dq.position = Vector3(-0.35, 1.78, 1.72)
	h.add_child(dq)
	# Shuttered window with warm night emission
	var wm: StandardMaterial3D = make_mat("res://assets/hd2d/window_shutter.png", Vector3(1, 1, 1), 0.75)
	wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	wm.emission_enabled = true
	wm.emission_texture = wm.albedo_texture
	wm.emission = Color(1.0, 0.78, 0.38)
	wm.emission_energy_multiplier = 0.22
	win_mats.append(wm)
	var wq: MeshInstance3D = MeshInstance3D.new()
	var q2: QuadMesh = QuadMesh.new()
	q2.size = Vector2(1.05, 1.05)
	wq.mesh = q2
	wq.material_override = wm
	wq.position = Vector3(1.32, 1.78, 1.73)
	h.add_child(wq)
	# Pitched gable roof
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(4.1, 2.25, 4.9)
	rm.mesh = pm
	rm.material_override = roof_mat
	rm.position = Vector3(0.0, 4.4, 0.0)
	rm.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	h.add_child(rm)
	add_box(h, Vector3(1.4, 4.8, -0.7), Vector3(0.52, 1.4, 0.52), stone, false, true)


static func _build_fence_box(parent: Node3D, center: Vector3, w: float, d: float, mat_wood: Material, front_gap: bool) -> void:
	var hw: float = w * 0.5
	var hd: float = d * 0.5
	add_box(parent, center + Vector3(0.0, 0.45, -hd), Vector3(w, 0.85, 0.14), mat_wood, true, false)
	add_box(parent, center + Vector3(-hw, 0.45, 0.0), Vector3(0.14, 0.85, d), mat_wood, true, false)
	add_box(parent, center + Vector3(hw, 0.45, 0.0), Vector3(0.14, 0.85, d), mat_wood, true, false)
	if front_gap:
		add_box(parent, center + Vector3(-hw * 0.62, 0.45, hd), Vector3(w * 0.36, 0.85, 0.14), mat_wood, true, false)
		add_box(parent, center + Vector3(hw * 0.62, 0.45, hd), Vector3(w * 0.36, 0.85, 0.14), mat_wood, true, false)
	else:
		add_box(parent, center + Vector3(0.0, 0.45, hd), Vector3(w, 0.85, 0.14), mat_wood, true, false)


static func _build_graveyard(parent: Node3D, pos: Vector3, mat_stone: Material, mat_roof: Material) -> void:
	var g: Node3D = Node3D.new()
	g.position = pos
	g.rotation_degrees = Vector3(0.0, -20.0, 0.0)
	parent.add_child(g)
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.22, 0.24, 0.28)
	iron.metallic = 0.55
	iron.roughness = 0.60
	_build_fence_box(g, Vector3.ZERO, 9.2, 7.6, iron, true)
	# Small stone mausoleum in back-right
	add_box(g, Vector3(2.4, 1.0, -1.8), Vector3(2.2, 2.0, 2.0), mat_stone, true, true)
	var rm: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(2.6, 1.1, 2.4)
	rm.mesh = pm
	rm.material_override = mat_roof
	rm.position = Vector3(2.4, 2.55, -1.8)
	g.add_child(rm)
	# Rows of carved stone headstones
	for gx in [-3.2, -1.8, -0.4, 1.0]:
		for gz in [-2.0, 0.0, 2.0]:
			add_box(g, Vector3(gx, 0.45, gz), Vector3(0.46, 0.88, 0.18), mat_stone, false, true)


static func _build_lantern(parent: Node3D, pos: Vector3, list: Array) -> void:
	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.18, 0.19, 0.22)
	var glow: StandardMaterial3D = StandardMaterial3D.new()
	glow.albedo_color = Color(1.0, 0.88, 0.52)
	glow.emission_enabled = true
	glow.emission = Color(1.0, 0.76, 0.30)
	glow.emission_energy_multiplier = 2.0
	add_box(parent, pos + Vector3(0.0, 1.15, 0.0), Vector3(0.14, 2.3, 0.14), iron, false, false)
	add_box(parent, pos + Vector3(0.0, 2.38, 0.0), Vector3(0.30, 0.36, 0.30), glow, false, false)
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.78, 0.38)
	ol.light_energy = 0.45
	ol.omni_range = 7.8
	ol.position = pos + Vector3(0.0, 2.35, 0.0)
	parent.add_child(ol)
	list.append(ol)


# ==============================================================================
# 3. MAP_CHURCH_INTERIOR (Daytime Chapel + Nighttime Black Blood Trail -> Crypt)
# ==============================================================================
static func build_church_interior(parent: Node3D) -> Dictionary:
	var refs: Dictionary = {"blood_trail": null, "curtain": null, "lights": []}
	var floor_m: StandardMaterial3D = make_mat("res://assets/hd2d/cobble.png", Vector3(6.0, 7.0, 1.0), 0.88, Color(0.66, 0.64, 0.62))
	var wall_m: StandardMaterial3D = make_mat("res://assets/hd2d/wall_stone.png", Vector3(4.5, 2.0, 1.0), 0.92, Color(0.72, 0.70, 0.68))
	var wood_m: StandardMaterial3D = make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.6, 1.0, 1.0), 0.86, Color(0.64, 0.48, 0.36))
	var rug_m: StandardMaterial3D = StandardMaterial3D.new()
	rug_m.albedo_color = Color(0.54, 0.14, 0.18)
	rug_m.roughness = 0.94

	add_box(parent, Vector3(0.0, -0.20, 0.0), Vector3(12.2, 0.40, 14.2), floor_m, true, true)
	# Red chapel center aisle carpet
	add_box(parent, Vector3(0.0, 0.02, 0.6), Vector3(2.2, 0.03, 10.6), rug_m, false, false)
	# Surrounding stone walls (front low cutaway)
	add_box(parent, Vector3(0.0, 2.4, -7.1), Vector3(12.4, 4.8, 0.35), wall_m, true, true)
	add_box(parent, Vector3(-6.1, 2.4, 0.0), Vector3(0.35, 4.8, 14.4), wall_m, true, true)
	add_box(parent, Vector3(6.1, 2.4, 0.0), Vector3(0.35, 4.8, 14.4), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.25, 7.1), Vector3(12.4, 0.50, 0.35), wall_m, true, false)

	# Wooden pews on left & right of aisle
	for pz in [-1.0, 1.2, 3.4]:
		add_box(parent, Vector3(-3.4, 0.42, pz), Vector3(3.2, 0.76, 0.65), wood_m, true, true)
		add_box(parent, Vector3(3.4, 0.42, pz), Vector3(3.2, 0.76, 0.65), wood_m, true, true)

	# Raised Stone Altar Platform at North
	add_box(parent, Vector3(0.0, 0.18, -4.8), Vector3(7.4, 0.36, 3.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.82, -4.4), Vector3(2.4, 0.95, 1.05), wall_m, true, true)

	# Heavy Crimson Velvet Altar Curtain behind the altar (hides secret staircase to Crypt!)
	var curt_m: StandardMaterial3D = StandardMaterial3D.new()
	curt_m.albedo_color = Color(0.46, 0.08, 0.14)
	curt_m.roughness = 0.88
	var curt: MeshInstance3D = add_box(parent, Vector3(0.0, 1.95, -6.72), Vector3(2.6, 3.4, 0.18), curt_m, false, true)
	refs["curtain"] = curt

	# Side wooden door (West wall) back to Map_Church_Backroom
	add_box(parent, Vector3(-5.88, 1.25, -4.8), Vector3(0.16, 2.4, 1.25), wood_m, false, false)

	# Nighttime BLACK BLOOD TRAIL oozing from altar behind the crimson curtain!
	var blood_root: Node3D = Node3D.new()
	blood_root.visible = false
	parent.add_child(blood_root)
	var b_mat: StandardMaterial3D = StandardMaterial3D.new()
	b_mat.albedo_color = Color(0.09, 0.02, 0.14, 0.95)
	b_mat.emission_enabled = true
	b_mat.emission = Color(0.32, 0.06, 0.48)
	b_mat.emission_energy_multiplier = 0.75
	add_box(blood_root, Vector3(0.15, 0.38, -5.2), Vector3(0.42, 0.04, 2.8), b_mat, false, false)
	add_box(blood_root, Vector3(0.0, 0.04, -2.5), Vector3(0.34, 0.04, 1.8), b_mat, false, false)
	refs["blood_trail"] = blood_root

	# Warm altar candelabra lights (extinguished at night!)
	for cx in [-2.6, 2.6]:
		var ol: OmniLight3D = OmniLight3D.new()
		ol.light_color = Color(1.0, 0.82, 0.46)
		ol.light_energy = 1.65
		ol.omni_range = 8.5
		ol.position = Vector3(cx, 2.4, -4.2)
		parent.add_child(ol)
		refs["lights"].append(ol)

	return refs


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
	add_box(parent, Vector3(0.0, 2.6, -7.2), Vector3(14.6, 5.2, 0.4), wall_m, true, true)
	add_box(parent, Vector3(-7.2, 2.6, 0.0), Vector3(0.4, 5.2, 14.6), wall_m, true, true)
	add_box(parent, Vector3(7.2, 2.6, 0.0), Vector3(0.4, 5.2, 14.6), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.25, 7.2), Vector3(14.6, 0.50, 0.4), wall_m, true, false)

	# 4 dark crypt stone pillars
	for px in [-4.6, 4.6]:
		for pz in [-4.2, 2.4]:
			add_box(parent, Vector3(px, 2.6, pz), Vector3(0.95, 5.2, 0.95), wall_m, true, true)

	# Central Stone Sacrifice Altar where NPC_Drifter_Toma is bound
	add_box(parent, Vector3(0.0, 0.22, -2.6), Vector3(5.2, 0.44, 4.2), wall_m, true, true)
	add_box(parent, Vector3(0.0, 0.80, -2.2), Vector3(2.3, 0.78, 1.15), wall_m, true, true)

	# Floating Glowing BARRIER CRYSTAL ("Pha Lê Kết Giới") above altar!
	var crys_root: Node3D = Node3D.new()
	crys_root.position = Vector3(0.0, 2.85, -3.4)
	parent.add_child(crys_root)
	var crys_mat: StandardMaterial3D = StandardMaterial3D.new()
	crys_mat.albedo_color = Color(0.92, 0.80, 1.0, 0.92)
	crys_mat.emission_enabled = true
	crys_mat.emission = Color(0.76, 0.42, 1.0)
	crys_mat.emission_energy_multiplier = 2.8
	crys_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	var crys_mesh: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(0.95, 1.85, 0.95)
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

	# Violet life-drain tether beam from Toma to Barrier Crystal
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
	beam.position = Vector3(0.0, 1.9, -2.8)
	beam.rotation_degrees = Vector3(-28.0, 0.0, 0.0)
	parent.add_child(beam)
	refs["beam"] = beam

	# Stone Lectern near crypt entrance holding Bloody Diary (item_lyra_diary)!
	add_box(parent, Vector3(-2.8, 0.55, 2.8), Vector3(0.78, 1.10, 0.65), wall_m, true, true)
	var diary: MeshInstance3D = MeshInstance3D.new()
	var dbm: BoxMesh = BoxMesh.new()
	dbm.size = Vector3(0.42, 0.08, 0.32)
	diary.mesh = dbm
	var dmat: StandardMaterial3D = StandardMaterial3D.new()
	dmat.albedo_color = Color(0.62, 0.12, 0.16)
	dmat.emission_enabled = true
	dmat.emission = Color(0.95, 0.35, 0.35)
	dmat.emission_energy_multiplier = 0.85
	diary.material_override = dmat
	diary.position = Vector3(-2.8, 1.16, 2.8)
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
	# Forest dirt trail entering from East (Peacehaven West Gate)
	add_box(parent, Vector3(3.0, 0.015, 0.0), Vector3(18.0, 0.03, 3.2), mat_dirt, false, false)

	# Invisible perimeter bounds
	add_box(parent, Vector3(-13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(13.2, 1.5, 0.0), Vector3(0.6, 4.0, 24.0), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, -10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false
	add_box(parent, Vector3(0.0, 1.5, 10.6), Vector3(28.0, 4.0, 0.6), mat_stone, true, false).visible = false

	# Crumbled Old Border Watchtower Ruins in Northwest (where RELIC_OLD_WATCHTOWER rests!)
	add_box(parent, Vector3(-8.4, 1.4, -6.2), Vector3(1.4, 2.8, 1.4), mat_stone, true, true)
	add_box(parent, Vector3(-6.2, 0.75, -6.6), Vector3(1.1, 1.5, 1.1), mat_stone, true, true)
	add_box(parent, Vector3(-7.4, 0.35, -4.6), Vector3(2.4, 0.7, 0.9), mat_stone, true, true)

	# Fallen Border Patrol Soldier + glowing note (RELIC_OLD_WATCHTOWER)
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

	# 3 Glowing Golden Sun Herbs (item_sun_herb) scattered across Dawnlight Woods!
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

	# Dense atmospheric Pine & Oak forest border trees
	for i in range(28):
		var a: float = (float(i) / 28.0) * TAU
		if absf(wrapf(a, -PI, PI)) < 0.20: # Leave East trail back to Peacehaven open!
			continue
		var tx: float = cos(a) * 14.5
		var tz: float = sin(a) * 11.8
		var tp: String = "res://assets/env/tree_pine.png" if i % 2 == 0 else "res://assets/env/tree_oak.png"
		add_prop_spr(parent, tp, Vector3(tx, 0.0, tz), 0.056, true)

	return refs
