extends Node3D
## Quảng Trường Làng Peacehaven — True 3D HD-2D (Octopath Traveler style)
## - Mẫu nhà khung gỗ trung cổ 2 khối giật cấp chuẩn Octopath (cửa chớp xanh lá, bồn hoa, cửa sổ mái dormer, cờ phướn đỏ, mái ngói xanh đen)
## - Nền hậu cảnh nhiều tầng: dãy nhà làng xa trên đồi + dãy núi & rừng thông mù sương (không lộ đường chân trời nâu)
## - Giữ nguyên 100% UI và hộp thoại chat cũ của game (scripts/hud.gd)
## - Animation 8 hướng x 12 frame liền mạch không hở mảng cho Kael & toàn bộ NPC

const HUD_SCRIPT: GDScript = preload("res://scripts/hud.gd")

var _world_env: WorldEnvironment
var _sun: DirectionalLight3D
var _cam: Camera3D
var _player: CharacterBody3D
var _player_spr: Sprite3D
var _dof_mat: ShaderMaterial
var _hud: CanvasLayer

var _lantern_lights: Array[OmniLight3D] = []
var _window_mats: Array[StandardMaterial3D] = []
var _church_glass_mat: StandardMaterial3D
var _forge_light: OmniLight3D
var _fountain_jet: MeshInstance3D

var _npcs: Array[Dictionary] = []
var _bubble_tex: ImageTexture
var _bubble_hi_tex: ImageTexture

# Player animation state
var _p_dir_idx: int = 0
var _p_anim_t: float = 0.0
var _p_moving: bool = false
var _p_sprinting: bool = false
var _cam_target: Vector3 = Vector3(0.0, 1.0, 2.2)

# Time-of-day presets: 0=Golden Afternoon, 1=Morning, 2=Sunset, 3=Lantern Night
var _tod_idx: int = 0
var _last_tod_ms: int = 0
var _tod_clock: Array[String] = ["15:30", "09:00", "18:15", "21:30"]
var _tod_label: Array[String] = ["Chiều Vàng", "Bình Minh", "Hoàng Hôn", "Đêm Đèn Lồng"]
var _time_acc: float = 0.0


func _ready() -> void:
	_build_bubble_textures()
	_build_environment_and_lights()
	_build_world_geometry()
	_build_distant_backdrop()
	_build_props_and_foliage()
	_build_player()
	_build_npcs()
	_build_camera()
	_build_post_process_and_old_hud()
	_apply_time_of_day(0)


func _build_bubble_textures() -> void:
	_bubble_tex = _make_speech_bubble_texture(Color(0.96, 0.94, 0.88, 0.96), Color(0.22, 0.17, 0.14, 1.0))
	_bubble_hi_tex = _make_speech_bubble_texture(Color(1.0, 0.94, 0.72, 1.0), Color(0.75, 0.45, 0.10, 1.0))


func _make_speech_bubble_texture(bg: Color, border: Color) -> ImageTexture:
	var w: int = 24
	var h: int = 18
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y in range(1, 13):
		for x in range(2, w - 2):
			var is_corner: bool = (x == 2 or x == w - 3) and (y == 1 or y == 12)
			if is_corner:
				continue
			var is_edge: bool = (y == 1 or y == 12 or x == 2 or x == w - 3)
			img.set_pixel(x, y, border if is_edge else bg)
	for dy in range(4):
		var half: int = 3 - dy
		for dx in range(-half, half + 1):
			var px: int = 12 + dx
			var py: int = 13 + dy
			if px >= 0 and px < w and py >= 0 and py < h:
				var edge: bool = (abs(dx) == half or dy == 3)
				img.set_pixel(px, py, border if edge else bg)
	var dot_col: Color = Color(0.20, 0.15, 0.12, 1.0)
	for cx in [7, 12, 17]:
		for dy in range(2):
			for dx in range(2):
				img.set_pixel(cx + dx - 1, 6 + dy, dot_col)
	return ImageTexture.create_from_image(img)


func _make_mat(tex_path: String, uv_scale: Vector3 = Vector3(1, 1, 1), roughness: float = 0.88, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	if ResourceLoader.exists(tex_path):
		var tex: Texture2D = load(tex_path)
		mat.albedo_texture = tex
	mat.albedo_color = tint
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.uv1_scale = uv_scale
	mat.roughness = roughness
	mat.specular_mode = BaseMaterial3D.SPECULAR_SCHLICK_GGX
	return mat


func _build_environment_and_lights() -> void:
	_world_env = WorldEnvironment.new()
	var env: Environment = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky: Sky = Sky.new()
	var sky_mat: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.24, 0.44, 0.72)
	sky_mat.sky_horizon_color = Color(0.78, 0.72, 0.64)
	# Match ground horizon to misty alpine blue-green so NO flat brown band ever appears!
	sky_mat.ground_horizon_color = Color(0.56, 0.64, 0.68)
	sky_mat.ground_bottom_color = Color(0.24, 0.34, 0.38)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.40, 0.38, 0.44)
	env.ambient_light_energy = 0.38
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.88
	env.glow_enabled = false
	env.fog_enabled = true
	env.fog_light_color = Color(0.76, 0.70, 0.62)
	env.fog_density = 0.011
	_world_env.environment = env
	add_child(_world_env)

	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = true
	_sun.shadow_blur = 1.5
	_sun.shadow_bias = 0.04
	_sun.directional_shadow_max_distance = 48.0
	_sun.light_color = Color(1.0, 0.88, 0.72)
	_sun.light_energy = 1.05
	_sun.rotation_degrees = Vector3(-34.0, -34.0, 0.0)
	add_child(_sun)


func _add_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, with_collider: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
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


func _add_ramp_collider(parent: Node3D, pos: Vector3, size: Vector3, rot_x_deg: float) -> void:
	var sb: StaticBody3D = StaticBody3D.new()
	sb.position = pos
	sb.rotation_degrees = Vector3(rot_x_deg, 0.0, 0.0)
	var cs: CollisionShape3D = CollisionShape3D.new()
	var bs: BoxShape3D = BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	sb.add_child(cs)
	parent.add_child(sb)


func _build_stone_balustrade(parent: Node3D, start_x: float, end_x: float, y: float, z: float, mat_stone: Material) -> void:
	var width: float = absf(end_x - start_x)
	var mid_x: float = (start_x + end_x) * 0.5
	# Clean carved stone parapet wall + top rail + corner pillars (fast low draw-call)
	_add_box(parent, Vector3(mid_x, y + 0.30, z), Vector3(width, 0.58, 0.28), mat_stone, true)
	_add_box(parent, Vector3(mid_x, y + 0.64, z), Vector3(width + 0.12, 0.14, 0.38), mat_stone, false)
	_add_box(parent, Vector3(start_x, y + 0.40, z), Vector3(0.32, 0.80, 0.32), mat_stone, false)
	_add_box(parent, Vector3(end_x, y + 0.40, z), Vector3(0.32, 0.80, 0.32), mat_stone, false)


func _build_world_geometry() -> void:
	var geo: Node3D = Node3D.new()
	geo.name = "WorldGeometry"
	add_child(geo)

	var mat_cobble_sunken: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(9.0, 4.5, 1.0), 0.90, Color(0.76, 0.74, 0.70))
	var mat_cobble_main: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(14.0, 3.5, 1.0), 0.90, Color(0.74, 0.72, 0.68))
	var mat_cobble_upper: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(12.0, 3.0, 1.0), 0.92, Color(0.72, 0.70, 0.66))
	var mat_moss: StandardMaterial3D = _make_mat("res://assets/hd2d/ground_moss.png", Vector3(26.0, 18.0, 1.0), 0.96, Color(0.62, 0.68, 0.58))
	var mat_stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(4.0, 1.0, 1.0), 0.92, Color(0.84, 0.82, 0.78))
	var mat_stone_step: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 0.4, 1.0), 0.90, Color(0.88, 0.86, 0.82))

	# Outer mossy village valley ground
	_add_box(geo, Vector3(0.0, -0.45, -8.0), Vector3(68.0, 0.5, 52.0), mat_moss, true)

	# LEVEL 0: Sunken Cobblestone Fountain Terrace (y = 0.0)
	_add_box(geo, Vector3(0.0, -0.25, 2.0), Vector3(22.0, 0.5, 8.6), mat_cobble_sunken, true)

	# LEVEL 1: Main Village Street (y = 0.65)
	_add_box(geo, Vector3(0.0, 0.15, -5.0), Vector3(30.0, 1.0, 5.6), mat_cobble_main, true)

	# Retaining stone wall + Octopath pale carved stone balustrade between Level 0 and Level 1
	_add_box(geo, Vector3(0.0, 0.32, -2.15), Vector3(6.8, 0.65, 0.38), mat_stone, true)
	_add_box(geo, Vector3(-11.2, 0.32, -2.15), Vector3(8.2, 0.65, 0.38), mat_stone, true)
	_add_box(geo, Vector3(11.2, 0.32, -2.15), Vector3(8.2, 0.65, 0.38), mat_stone, true)
	_build_stone_balustrade(geo, -3.3, 3.3, 0.65, -2.15, mat_stone_step)
	_build_stone_balustrade(geo, -10.5, -7.1, 0.65, -2.15, mat_stone_step)
	_build_stone_balustrade(geo, 7.1, 10.5, 0.65, -2.15, mat_stone_step)

	# 3D Stone Steps (Left x=-5.2, Right x=+5.2) with smooth invisible ramp colliders
	for sx in [-5.2, 5.2]:
		for i in range(4):
			var step_y: float = 0.08 + float(i) * 0.16
			var step_z: float = -1.35 - float(i) * 0.28
			_add_box(geo, Vector3(sx, step_y, step_z), Vector3(3.2, 0.16, 0.32), mat_stone_step, false)
		_add_ramp_collider(geo, Vector3(sx, 0.30, -1.75), Vector3(3.2, 0.18, 1.55), 25.0)

	# LEVEL 2: Upper Church Terrace (y = 1.30)
	_add_box(geo, Vector3(0.0, 0.65, -10.2), Vector3(30.0, 1.3, 5.4), mat_cobble_upper, true)
	_add_box(geo, Vector3(-8.4, 0.98, -7.65), Vector3(11.8, 0.66, 0.38), mat_stone, true)
	_add_box(geo, Vector3(8.4, 0.98, -7.65), Vector3(11.8, 0.66, 0.38), mat_stone, true)
	_build_stone_balustrade(geo, -11.5, -2.6, 1.30, -7.65, mat_stone_step)
	_build_stone_balustrade(geo, 2.6, 11.5, 1.30, -7.65, mat_stone_step)
	for i in range(4):
		var step_y2: float = 0.73 + float(i) * 0.16
		var step_z2: float = -6.85 - float(i) * 0.28
		_add_box(geo, Vector3(0.0, step_y2, step_z2), Vector3(4.6, 0.16, 0.32), mat_stone_step, false)
	_add_ramp_collider(geo, Vector3(0.0, 0.95, -7.25), Vector3(4.6, 0.18, 1.55), 25.0)

	# Invisible boundary walls so Kael stays cleanly inside the playable square
	_add_box(geo, Vector3(-11.4, 1.5, 1.0), Vector3(0.6, 4.0, 22.0), mat_stone, true).visible = false
	_add_box(geo, Vector3(11.4, 1.5, 1.0), Vector3(0.6, 4.0, 22.0), mat_stone, true).visible = false
	_add_box(geo, Vector3(0.0, 1.5, 5.8), Vector3(24.0, 4.0, 0.6), mat_stone, true).visible = false
	_add_box(geo, Vector3(0.0, 1.5, -12.0), Vector3(24.0, 4.0, 0.6), mat_stone, true).visible = false

	# FOREGROUND 3D STONE PARAPET & CRESTED BATTLEMENTS (Octopath foreground parallax + bokeh!)
	var mat_fg_wall: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(6.5, 1.2, 1.0), 0.92, Color(0.68, 0.66, 0.64))
	_add_box(geo, Vector3(-6.2, 0.45, 7.2), Vector3(9.5, 1.45, 0.75), mat_fg_wall, false)
	_add_box(geo, Vector3(6.8, 0.45, 7.2), Vector3(8.5, 1.45, 0.75), mat_fg_wall, false)
	for bx in [-10.0, -7.8, -5.6, -3.4, 3.6, 5.8, 8.0, 10.2]:
		_add_box(geo, Vector3(bx, 1.38, 7.2), Vector3(1.1, 0.52, 0.82), mat_fg_wall, false)

	# CENTRAL 3D STONE FOUNTAIN on sunken plaza
	_build_fountain(geo, Vector3(0.0, 0.0, 1.35))

	# OCTOPATH-STYLE COMPOUND HALF-TIMBERED HOUSES (matching user's image.png!)
	var roof_slate: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_slate.png", Vector3(3.0, 2.2, 1.0), 0.78, Color(0.76, 0.86, 0.90))
	var roof_slate_dk: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_slate.png", Vector3(2.8, 2.0, 1.0), 0.82, Color(0.66, 0.76, 0.82))

	# Upper-center: Peacehaven Stone & Timber Church
	_build_church(geo, Vector3(0.0, 1.30, -10.5), roof_slate)

	# Mid-level Left: Iconic Octopath Compound House (stepped front gable + dormer + green shutters + red banner!)
	_build_octopath_house(geo, Vector3(-7.0, 0.65, -5.6), roof_slate, true, true, 10.0)
	# Mid-level Right: Garan's Blacksmith Forge + Timber House Wing
	_build_forge(geo, Vector3(7.0, 0.65, -5.5), roof_slate_dk)

	# Upper-flanking Octopath Houses behind the terrace
	_build_octopath_house(geo, Vector3(-8.8, 1.30, -10.2), roof_slate_dk, true, false, 12.0)
	_build_octopath_house(geo, Vector3(8.8, 1.30, -10.2), roof_slate, true, true, -10.0)

	# Lower-level Side Houses framing the sunken plaza
	_build_octopath_house(geo, Vector3(-10.0, 0.0, 1.2), roof_slate, false, false, 20.0)
	_build_octopath_house(geo, Vector3(10.0, 0.0, 1.2), roof_slate_dk, false, true, -20.0)

	# Warm 3D Street Lanterns across all 3 tiers
	var lamp_positions: Array[Vector3] = [
		Vector3(-3.4, 0.0, 0.1),
		Vector3(3.4, 0.0, 0.1),
		Vector3(-4.2, 0.65, -2.9),
		Vector3(4.2, 0.65, -2.9),
		Vector3(-2.6, 1.30, -8.0),
		Vector3(2.6, 1.30, -8.0),
	]
	for lp in lamp_positions:
		_build_street_lamp(geo, lp)


func _build_far_house(parent: Node3D, pos: Vector3, wall_mat: Material, roof_mat: Material, rot_y_deg: float) -> void:
	# Lightweight 2-mesh distant village house (no shadows/colliders for 60 FPS WebGL2)
	var h: Node3D = Node3D.new()
	h.position = pos
	h.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	parent.add_child(h)
	var body: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = Vector3(4.6, 3.4, 3.6)
	body.mesh = bm
	body.material_override = wall_mat
	body.position = Vector3(0.0, 1.7, 0.0)
	body.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	h.add_child(body)
	var roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(5.2, 2.4, 4.2)
	roof.mesh = pm
	roof.material_override = roof_mat
	roof.position = Vector3(0.0, 4.55, 0.0)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	h.add_child(roof)


func _build_distant_backdrop() -> void:
	## Eliminates the flat brown horizon (image_2.png) with a lightweight distant village + alpine mountain ridge!
	var bg: Node3D = Node3D.new()
	bg.name = "DistantBackdrop"
	add_child(bg)

	var wall_far: StandardMaterial3D = _make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.4, 1.0), 0.92, Color(0.74, 0.74, 0.76))
	var roof_far: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_slate.png", Vector3(3.0, 2.0, 1.0), 0.85, Color(0.58, 0.68, 0.76))
	var hill_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/ground_moss.png", Vector3(18.0, 6.0, 1.0), 0.96, Color(0.44, 0.54, 0.46))

	# Raised terraced hill behind the upper village square (no shadow casting for speed)
	var h1: MeshInstance3D = _add_box(bg, Vector3(0.0, 1.2, -17.5), Vector3(56.0, 3.6, 10.0), hill_mat, false)
	h1.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var h2: MeshInstance3D = _add_box(bg, Vector3(0.0, 2.6, -24.5), Vector3(72.0, 6.0, 10.0), hill_mat, false)
	h2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# Lightweight second row of distant village houses on the hill behind the main roofs
	var far_houses: Array[Array] = [
		[Vector3(-14.0, 2.8, -16.4), 14.0],
		[Vector3(-6.2, 3.0, -16.8), 6.0],
		[Vector3(6.2, 3.0, -16.8), -8.0],
		[Vector3(14.0, 2.8, -16.4), -14.0],
		[Vector3(-10.5, 4.6, -21.5), 10.0],
		[Vector3(0.0, 4.8, -22.2), 0.0],
		[Vector3(10.5, 4.6, -21.5), -10.0],
	]
	for fh in far_houses:
		var fpos: Vector3 = fh[0]
		var frot: float = fh[1]
		_build_far_house(bg, fpos, wall_far, roof_far, frot)

	# Wide panoramic 3D Mountain & Evergreen Pine Forest Ridge behind the distant village
	var m_tex: Texture2D = load("res://assets/hd2d/mountain_backdrop.png")
	if m_tex != null:
		for mx in [-26.0, 0.0, 26.0]:
			var m_spr: Sprite3D = Sprite3D.new()
			m_spr.texture = m_tex
			m_spr.pixel_size = 0.072
			m_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			m_spr.shaded = true
			m_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
			m_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			m_spr.position = Vector3(mx, 10.5, -29.5)
			bg.add_child(m_spr)

	# Background evergreen pines filling gaps between upper roofs
	for px in [-14.0, -8.5, -4.2, 4.2, 8.5, 14.0]:
		_add_prop_sprite3d(bg, "res://assets/env/tree_pine.png", Vector3(px, 2.8, -14.8), 0.064, false)


func _build_fountain(parent: Node3D, pos: Vector3) -> void:
	var root: Node3D = Node3D.new()
	root.position = pos
	parent.add_child(root)

	var stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.0, 0.5, 1.0), 0.85, Color(0.92, 0.90, 0.88))
	var water: StandardMaterial3D = StandardMaterial3D.new()
	water.albedo_color = Color(0.20, 0.54, 0.68, 0.92)
	water.roughness = 0.14
	water.metallic = 0.25
	water.emission_enabled = true
	water.emission = Color(0.12, 0.34, 0.46)
	water.emission_energy_multiplier = 0.28

	var base: MeshInstance3D = MeshInstance3D.new()
	var cyl: CylinderMesh = CylinderMesh.new()
	cyl.top_radius = 1.65
	cyl.bottom_radius = 1.75
	cyl.height = 0.58
	cyl.radial_segments = 8
	base.mesh = cyl
	base.material_override = stone
	base.position = Vector3(0.0, 0.29, 0.0)
	base.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	root.add_child(base)

	var sb: StaticBody3D = StaticBody3D.new()
	var cs: CollisionShape3D = CollisionShape3D.new()
	var csh: CylinderShape3D = CylinderShape3D.new()
	csh.radius = 1.72
	csh.height = 0.9
	cs.shape = csh
	sb.position = Vector3(0.0, 0.45, 0.0)
	sb.add_child(cs)
	root.add_child(sb)

	var wm: MeshInstance3D = MeshInstance3D.new()
	var wcyl: CylinderMesh = CylinderMesh.new()
	wcyl.top_radius = 1.42
	wcyl.bottom_radius = 1.42
	wcyl.height = 0.08
	wcyl.radial_segments = 8
	wm.mesh = wcyl
	wm.material_override = water
	wm.position = Vector3(0.0, 0.56, 0.0)
	root.add_child(wm)

	var ped: MeshInstance3D = MeshInstance3D.new()
	var pcyl: CylinderMesh = CylinderMesh.new()
	pcyl.top_radius = 0.30
	pcyl.bottom_radius = 0.42
	pcyl.height = 1.35
	pcyl.radial_segments = 8
	ped.mesh = pcyl
	ped.material_override = stone
	ped.position = Vector3(0.0, 0.85, 0.0)
	ped.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	root.add_child(ped)

	_fountain_jet = MeshInstance3D.new()
	var jcyl: CylinderMesh = CylinderMesh.new()
	jcyl.top_radius = 0.14
	jcyl.bottom_radius = 0.05
	jcyl.height = 0.55
	_fountain_jet.mesh = jcyl
	var jet_mat: StandardMaterial3D = StandardMaterial3D.new()
	jet_mat.albedo_color = Color(0.75, 0.94, 1.0, 0.85)
	jet_mat.emission_enabled = true
	jet_mat.emission = Color(0.55, 0.82, 0.96)
	jet_mat.emission_energy_multiplier = 0.45
	_fountain_jet.material_override = jet_mat
	_fountain_jet.position = Vector3(0.0, 1.72, 0.0)
	root.add_child(_fountain_jet)


func _add_shuttered_window(parent: Node3D, pos: Vector3, size: Vector2, rot_y_deg: float = 0.0) -> void:
	var w_tex: Texture2D = load("res://assets/hd2d/window_shutter.png")
	if w_tex == null:
		return
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_texture = w_tex
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mat.alpha_scissor_threshold = 0.5
	mat.roughness = 0.72
	# Gentle warm interior window glow (NO flat white blowout at night!)
	mat.emission_enabled = true
	mat.emission_texture = w_tex
	mat.emission = Color(0.95, 0.76, 0.42)
	mat.emission_energy_multiplier = 0.22
	_window_mats.append(mat)

	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = size
	mi.mesh = q
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	parent.add_child(mi)


func _add_red_banner(parent: Node3D, pos: Vector3, size: Vector2) -> void:
	var b_tex: Texture2D = load("res://assets/hd2d/banner_red.png")
	if b_tex == null:
		return
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_texture = b_tex
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mat.alpha_scissor_threshold = 0.5
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.roughness = 0.85

	var mi: MeshInstance3D = MeshInstance3D.new()
	var q: QuadMesh = QuadMesh.new()
	q.size = size
	mi.mesh = q
	mi.material_override = mat
	mi.position = pos
	parent.add_child(mi)


func _build_octopath_house(parent: Node3D, pos: Vector3, roof_mat: Material, with_dormer: bool, with_banner: bool, rot_y_deg: float = 0.0, with_collider: bool = true) -> void:
	## Unified Octopath Traveler compound half-timbered house:
	## - Same cream stucco + weathered dark oak beams (`gable_timber.png` + `wall_octo_front.png`)
	## - Steep dark teal-slate shingle roofs with dark slate bargeboard eaves trim
	## - Stepped-forward front gable wing, arched iron-bound wooden door, green louvered shutters & flower boxes
	var h: Node3D = Node3D.new()
	h.position = pos
	h.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	parent.add_child(h)

	var timber_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.0, 1.4, 1.0), 0.88, Color(0.95, 0.92, 0.88))
	var front_door_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_octo_front.png", Vector3(1.0, 1.0, 1.0), 0.86, Color(0.95, 0.92, 0.88))
	var base_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.4, 0.45, 1.0), 0.92, Color(0.84, 0.82, 0.78))
	var trim_mat: StandardMaterial3D = StandardMaterial3D.new()
	trim_mat.albedo_color = Color(0.18, 0.22, 0.26)
	trim_mat.roughness = 0.85

	# 1. Main 2-story rear volume (wide)
	var mw: float = 4.6
	var mh: float = 3.2
	var md: float = 3.4
	_add_box(h, Vector3(0.0, 0.22, -0.3), Vector3(mw + 0.18, 0.44, md + 0.18), base_mat, with_collider)
	_add_box(h, Vector3(0.0, 0.44 + mh * 0.5, -0.3), Vector3(mw, mh, md), timber_mat, with_collider)

	# Steep pitched slate-teal roof over main body (ridge runs along X)
	var main_roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(md + 0.85, 2.45, mw + 0.85)
	main_roof.mesh = pm
	main_roof.material_override = roof_mat
	main_roof.position = Vector3(0.0, 0.44 + mh + 1.18, -0.3)
	main_roof.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	main_roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	h.add_child(main_roof)
	_add_box(h, Vector3(0.0, 0.44 + mh + 2.38, -0.3), Vector3(mw + 0.96, 0.16, 0.22), trim_mat, false)

	# 2. Stepped-forward Front Gable Wing (signature Octopath silhouette)
	var fw: float = 2.75
	var fh: float = 2.55
	var fd: float = 2.15
	var fx: float = -0.55
	var fz: float = 1.25
	_add_box(h, Vector3(fx, 0.22, fz), Vector3(fw + 0.14, 0.44, fd + 0.14), base_mat, with_collider)
	_add_box(h, Vector3(fx, 0.44 + fh * 0.5, fz), Vector3(fw, fh, fd), timber_mat, with_collider)

	# Unified cream-plaster + arched iron-bound wooden door facade
	var door_quad: MeshInstance3D = MeshInstance3D.new()
	var dq: QuadMesh = QuadMesh.new()
	dq.size = Vector2(fw * 0.98, fh * 0.98)
	door_quad.mesh = dq
	door_quad.material_override = front_door_mat
	door_quad.position = Vector3(fx, 0.44 + fh * 0.49, fz + fd * 0.5 + 0.025)
	h.add_child(door_quad)

	# Steep front gable pitched roof (ridge runs along Z)
	var wing_roof: MeshInstance3D = MeshInstance3D.new()
	var wpm: PrismMesh = PrismMesh.new()
	wpm.size = Vector3(fw + 0.72, 2.15, fd + 0.72)
	wing_roof.mesh = wpm
	wing_roof.material_override = roof_mat
	wing_roof.position = Vector3(fx, 0.44 + fh + 1.02, fz)
	wing_roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	h.add_child(wing_roof)
	_add_box(h, Vector3(fx, 0.44 + fh + 2.08, fz), Vector3(0.22, 0.16, fd + 0.80), trim_mat, false)

	# Front gable timber triangle fill
	var gable_tri: MeshInstance3D = MeshInstance3D.new()
	var gpm: PrismMesh = PrismMesh.new()
	gpm.size = Vector3(fw - 0.04, 1.82, 0.14)
	gable_tri.mesh = gpm
	gable_tri.material_override = timber_mat
	gable_tri.position = Vector3(fx, 0.44 + fh + 0.85, fz + fd * 0.5 + 0.02)
	h.add_child(gable_tri)

	# Shuttered green windows + pastel flower boxes
	_add_shuttered_window(h, Vector3(fx + 0.62, 1.48, fz + fd * 0.5 + 0.06), Vector2(1.06, 1.06))
	_add_shuttered_window(h, Vector3(fx, 0.44 + fh + 0.48, fz + fd * 0.5 + 0.11), Vector2(0.86, 0.86))
	_add_shuttered_window(h, Vector3(1.36, 1.65, -0.3 + md * 0.5 + 0.05), Vector2(1.12, 1.12))

	# 3. 3D Dormer Window jutting out of the main roof slope
	if with_dormer:
		var dx: float = 1.15
		var dy: float = 0.44 + mh + 0.72
		var dz: float = 0.62
		_add_box(h, Vector3(dx, dy, dz), Vector3(1.35, 1.10, 1.20), timber_mat, false)
		var droof: MeshInstance3D = MeshInstance3D.new()
		var dpm: PrismMesh = PrismMesh.new()
		dpm.size = Vector3(1.68, 0.90, 1.48)
		droof.mesh = dpm
		droof.material_override = roof_mat
		droof.position = Vector3(dx, dy + 0.94, dz)
		h.add_child(droof)
		_add_shuttered_window(h, Vector3(dx, dy + 0.02, dz + 0.63), Vector2(1.12, 1.12))

	if with_banner:
		_add_red_banner(h, Vector3(fx, 0.44 + fh + 0.50, fz + fd * 0.5 + 0.14), Vector2(0.58, 1.12))

	_add_box(h, Vector3(mw * 0.34, 0.44 + mh + 1.95, -0.9), Vector3(0.54, 1.45, 0.54), base_mat, false)


func _build_church(parent: Node3D, pos: Vector3, roof_mat: Material) -> void:
	# Unified Octopath half-timbered + stone-plinth Chapel matching every village house!
	var c: Node3D = Node3D.new()
	c.position = pos
	parent.add_child(c)

	var base_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 0.6, 1.0), 0.90, Color(0.84, 0.82, 0.78))
	var timber_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/gable_timber.png", Vector3(2.8, 1.6, 1.0), 0.88, Color(0.95, 0.92, 0.88))
	_church_glass_mat = _make_mat("res://assets/hd2d/wall_church.png", Vector3(1.0, 1.0, 1.0), 0.55)
	_church_glass_mat.emission_enabled = true
	_church_glass_mat.emission_texture = _church_glass_mat.albedo_texture
	_church_glass_mat.emission = Color(0.96, 0.78, 0.46)
	_church_glass_mat.emission_energy_multiplier = 0.22

	_add_box(c, Vector3(0.0, 0.45, 0.0), Vector3(6.6, 0.9, 4.8), base_mat, true)
	_add_box(c, Vector3(0.0, 2.45, 0.0), Vector3(6.4, 3.2, 4.6), timber_mat, true)

	var fg: MeshInstance3D = MeshInstance3D.new()
	var fq: QuadMesh = QuadMesh.new()
	fq.size = Vector2(2.6, 3.2)
	fg.mesh = fq
	fg.material_override = _church_glass_mat
	fg.position = Vector3(0.0, 2.0, 2.33)
	c.add_child(fg)

	_add_shuttered_window(c, Vector3(-2.15, 2.15, 2.35), Vector2(1.05, 1.05))
	_add_shuttered_window(c, Vector3(2.15, 2.15, 2.35), Vector2(1.05, 1.05))
	_add_red_banner(c, Vector3(-2.15, 3.55, 2.37), Vector2(0.54, 1.08))
	_add_red_banner(c, Vector3(2.15, 3.55, 2.37), Vector2(0.54, 1.08))

	var roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(7.2, 2.8, 5.2)
	roof.mesh = pm
	roof.material_override = roof_mat
	roof.position = Vector3(0.0, 5.4, 0.0)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	c.add_child(roof)

	# Front gable timber triangle matching houses
	var c_tri: MeshInstance3D = MeshInstance3D.new()
	var cpm: PrismMesh = PrismMesh.new()
	cpm.size = Vector3(6.2, 2.4, 0.16)
	c_tri.mesh = cpm
	c_tri.material_override = timber_mat
	c_tri.position = Vector3(0.0, 5.15, 2.32)
	c.add_child(c_tri)

	_add_box(c, Vector3(0.0, 6.1, 1.0), Vector3(1.8, 2.6, 1.8), timber_mat, false)
	var spire: MeshInstance3D = MeshInstance3D.new()
	var scyl: CylinderMesh = CylinderMesh.new()
	scyl.top_radius = 0.04
	scyl.bottom_radius = 1.2
	scyl.height = 2.4
	scyl.radial_segments = 4
	spire.mesh = scyl
	spire.material_override = roof_mat
	spire.position = Vector3(0.0, 8.5, 1.0)
	spire.rotation_degrees = Vector3(0.0, 45.0, 0.0)
	c.add_child(spire)

	var gold: StandardMaterial3D = StandardMaterial3D.new()
	gold.albedo_color = Color(0.95, 0.78, 0.34)
	gold.metallic = 0.65
	gold.roughness = 0.32
	_add_box(c, Vector3(0.0, 10.0, 1.0), Vector3(0.14, 0.88, 0.14), gold, false)
	_add_box(c, Vector3(0.0, 10.18, 1.0), Vector3(0.58, 0.14, 0.14), gold, false)


func _build_forge(parent: Node3D, pos: Vector3, roof_mat: Material) -> void:
	# Unified Octopath Half-Timbered Blacksmith House + recessed stone hearth (zero white box blowout!)
	var f: Node3D = Node3D.new()
	f.position = pos
	f.rotation_degrees = Vector3(0.0, -10.0, 0.0)
	parent.add_child(f)

	# Build standard unified Octopath house as Garan's Smithy residence
	_build_octopath_house(f, Vector3(0.0, 0.0, 0.0), roof_mat, true, false, 0.0, true)

	# Attached side stone hearth & glowing deep-orange coals under dark stone chimney
	var stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(1.5, 1.2, 1.0), 0.92, Color(0.72, 0.70, 0.68))
	_add_box(f, Vector3(-2.6, 1.1, 0.4), Vector3(1.2, 2.2, 1.4), stone, true)
	var fire_mat: StandardMaterial3D = StandardMaterial3D.new()
	fire_mat.albedo_color = Color(0.92, 0.30, 0.06)
	fire_mat.emission_enabled = true
	fire_mat.emission = Color(0.95, 0.32, 0.06)
	fire_mat.emission_energy_multiplier = 1.15
	_add_box(f, Vector3(-2.6, 0.72, 1.12), Vector3(0.72, 0.46, 0.12), fire_mat, false)

	_forge_light = OmniLight3D.new()
	_forge_light.light_color = Color(1.0, 0.44, 0.12)
	_forge_light.light_energy = 1.45
	_forge_light.omni_range = 5.5
	_forge_light.position = Vector3(-2.6, 1.05, 1.55)
	f.add_child(_forge_light)


func _build_street_lamp(parent: Node3D, pos: Vector3) -> void:
	var lamp: Node3D = Node3D.new()
	lamp.position = pos
	parent.add_child(lamp)

	var iron: StandardMaterial3D = StandardMaterial3D.new()
	iron.albedo_color = Color(0.18, 0.19, 0.22)
	iron.metallic = 0.6
	iron.roughness = 0.55

	var glow_mat: StandardMaterial3D = StandardMaterial3D.new()
	glow_mat.albedo_color = Color(1.0, 0.88, 0.52)
	glow_mat.emission_enabled = true
	glow_mat.emission = Color(1.0, 0.76, 0.32)
	glow_mat.emission_energy_multiplier = 2.2

	_add_box(lamp, Vector3(0.0, 1.15, 0.0), Vector3(0.14, 2.3, 0.14), iron, false)
	_add_box(lamp, Vector3(0.0, 2.38, 0.0), Vector3(0.30, 0.36, 0.30), glow_mat, false)
	_add_box(lamp, Vector3(0.0, 2.60, 0.0), Vector3(0.42, 0.10, 0.42), iron, false)

	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.78, 0.40)
	ol.light_energy = 0.45
	ol.omni_range = 7.0
	ol.omni_attenuation = 1.35
	ol.position = Vector3(0.0, 2.35, 0.0)
	lamp.add_child(ol)
	_lantern_lights.append(ol)


func _add_prop_sprite3d(parent: Node3D, tex_path: String, pos: Vector3, px_size: float, shadow: bool = true) -> Sprite3D:
	if not ResourceLoader.exists(tex_path):
		return null
	var tex: Texture2D = load(tex_path)
	var sp: Sprite3D = Sprite3D.new()
	sp.texture = tex
	sp.pixel_size = px_size
	sp.centered = true
	sp.offset = Vector2(0.0, float(tex.get_height()) * 0.46)
	sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sp.shaded = true
	sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sp.position = pos
	parent.add_child(sp)
	return sp


func _build_props_and_foliage() -> void:
	var props: Node3D = Node3D.new()
	props.name = "PropsAndFoliage"
	add_child(props)

	var trees: Array[Array] = [
		["res://assets/env/tree_oak.png", Vector3(-4.6, 1.30, -10.4), 0.044],
		["res://assets/env/tree_oak.png", Vector3(4.6, 1.30, -10.4), 0.044],
		["res://assets/env/tree_pine.png", Vector3(-12.2, 1.30, -9.8), 0.050],
		["res://assets/env/tree_pine.png", Vector3(12.2, 1.30, -9.8), 0.050],
		["res://assets/env/tree_fruit.png", Vector3(-7.6, 0.65, -2.9), 0.036],
		["res://assets/env/tree_birch.png", Vector3(7.6, 0.65, -2.9), 0.038],
		# Foreground blurred framing trees
		["res://assets/env/tree_oak.png", Vector3(-9.2, 0.0, 6.8), 0.058],
		["res://assets/env/tree_oak.png", Vector3(9.4, 0.0, 6.8), 0.058],
	]
	for t in trees:
		var t_path: String = t[0]
		var t_pos: Vector3 = t[1]
		var t_px: float = t[2]
		_add_prop_sprite3d(props, t_path, t_pos, t_px, true)

	var small_props: Array[Array] = [
		["res://assets/env/crates.png", Vector3(-5.0, 0.65, -3.5), 0.022],
		["res://assets/env/crates.png", Vector3(-8.4, 0.65, -3.5), 0.020],
		["res://assets/env/cart.png", Vector3(-8.2, 0.0, 3.2), 0.026],
		["res://assets/env/anvil.png", Vector3(7.8, 0.65, -3.8), 0.024],
		["res://assets/env/bench.png", Vector3(-2.6, 0.0, 3.4), 0.024],
		["res://assets/env/bench.png", Vector3(2.8, 0.0, 3.4), 0.024],
		["res://assets/env/sign.png", Vector3(-3.8, 0.65, -2.8), 0.024],
		["res://assets/env/bush.png", Vector3(-2.2, 0.0, -1.7), 0.024],
		["res://assets/env/bush.png", Vector3(2.2, 0.0, -1.7), 0.024],
		["res://assets/env/flower.png", Vector3(-1.4, 0.0, -1.5), 0.022],
		["res://assets/env/flower.png", Vector3(1.5, 0.0, -1.5), 0.022],
		["res://assets/env/hay.png", Vector3(8.4, 0.0, 3.2), 0.025],
	]
	for sp in small_props:
		var p_path: String = sp[0]
		var p_pos: Vector3 = sp[1]
		var p_px: float = sp[2]
		_add_prop_sprite3d(props, p_path, p_pos, p_px, true)


func _build_player() -> void:
	_player = CharacterBody3D.new()
	_player.name = "Kael3D"
	_player.position = Vector3(0.0, 0.05, 4.2)
	_player.floor_max_angle = deg_to_rad(50.0)
	_player.floor_snap_length = 0.35

	var cs: CollisionShape3D = CollisionShape3D.new()
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.30
	cap.height = 1.25
	cs.shape = cap
	cs.position = Vector3(0.0, 0.625, 0.0)
	_player.add_child(cs)

	_player_spr = Sprite3D.new()
	_player_spr.texture = load("res://assets/anim8/kael.png")
	_player_spr.hframes = 12
	_player_spr.vframes = 16
	_player_spr.frame_coords = Vector2i(0, 0)
	_player_spr.pixel_size = 0.026
	_player_spr.offset = Vector2(0.0, 28.0)
	_player_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_player_spr.shaded = true
	_player_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_player_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_player.add_child(_player_spr)

	add_child(_player)


func _build_npcs() -> void:
	var defs: Array[Dictionary] = [
		{
			"name": "Nữ tu Lyra",
			"sheet": "lyra",
			"pos": Vector3(1.8, 1.30, -8.5),
			"dir": 0,
			"lines": [
				["Nữ tu Lyra", "Kael! Không khí chiều nay ở Quảng trường Peacehaven thật trong lành..."],
				["Nữ tu Lyra", "Hãy ngắm những ngôi nhà khung gỗ và dãy núi phía sau kìa — trông thật bình yên."],
			],
		},
		{
			"name": "Trưởng làng Maren",
			"sheet": "maren",
			"pos": Vector3(-2.3, 0.0, 1.6),
			"dir": 6,
			"lines": [
				["Trưởng làng Maren", "Chào cậu, Kael. Đài phun nước này đã đứng giữa Peacehaven hơn hai trăm năm rồi."],
				["Trưởng làng Maren", "Cậu có thể nhấn phím T để ngắm ngôi làng đổi sắc từ Bình minh, Chiều vàng cho tới Đêm đèn lồng!"],
			],
		},
		{
			"name": "Thợ rèn Garan",
			"sheet": "garan",
			"pos": Vector3(6.6, 0.65, -3.9),
			"dir": 2,
			"lines": [
				["Thợ rèn Garan", "Hà! Lò rèn của ta cháy rực cả một góc quảng trường!"],
				["Thợ rèn Garan", "Khi nào muốn quay lại cốt truyện chính 2D, cậu cứ bấm ESC chọn trong Menu nhé."],
			],
		},
		{
			"name": "Thương nhân Bram",
			"sheet": "merchant",
			"pos": Vector3(-6.2, 0.65, -3.7),
			"dir": 7,
			"lines": [
				["Thương nhân Bram", "Hàng mới từ Cảng Hải Đăng vừa về! Thảo dược, bánh mì nóng và táo đỏ đều đủ cả."],
			],
		},
		{
			"name": "Lính gác Roland",
			"sheet": "guard",
			"pos": Vector3(-4.2, 0.0, 4.4),
			"dir": 0,
			"lines": [
				["Lính gác Roland", "Phía nam tường thành yên bình lắm. Không một bóng Tàn Tích nào dám bén mảng tới đây đâu."],
			],
		},
		{
			"name": "Cô Hanna",
			"sheet": "hanna",
			"pos": Vector3(3.1, 0.0, 2.2),
			"dir": 2,
			"lines": [
				["Cô Hanna", "Mùi bánh nướng từ quán trọ thơm quá! Chiều nay cả làng sẽ tụ họp quanh đài phun nước."],
			],
		},
		{
			"name": "Bà cụ Elma",
			"sheet": "elder_f",
			"pos": Vector3(-2.6, 0.0, 3.85),
			"dir": 0,
			"lines": [
				["Bà cụ Elma", "Ngồi đây nghe tiếng nước chảy và ngắm lũ trẻ chạy nhảy thật bình yên biết bao..."],
			],
		},
		{
			"name": "Bé Tí",
			"sheet": "boy1",
			"pos": Vector3(1.9, 0.0, 4.1),
			"dir": 3,
			"lines": [
				["Bé Tí", "Anh Kael ơi! Anh giữ Shift chạy nhanh xem ai nhanh hơn nào!"],
			],
		},
		{
			"name": "Chú chó Mực",
			"sheet": "dog1",
			"pos": Vector3(3.6, 0.0, 4.2),
			"dir": 2,
			"lines": [
				["Chú chó Mực", "Gâu! Gâu! (Chú chó vẫy đuôi mừng rỡ khi thấy Kael.)"],
			],
		},
	]

	for d in defs:
		var sheet_id: String = d["sheet"]
		var sheet_path: String = "res://assets/anim8/%s.png" % sheet_id
		if not ResourceLoader.exists(sheet_path):
			continue
		var root: Node3D = Node3D.new()
		var npos: Vector3 = d["pos"]
		root.position = npos
		add_child(root)

		var spr: Sprite3D = Sprite3D.new()
		spr.texture = load(sheet_path)
		spr.hframes = 12
		spr.vframes = 16
		var dir_i: int = d["dir"]
		spr.frame_coords = Vector2i(0, dir_i)
		spr.pixel_size = 0.025 if sheet_id != "boy1" and sheet_id != "dog1" else 0.021
		spr.offset = Vector2(0.0, 28.0)
		spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		spr.shaded = true
		spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		root.add_child(spr)

		var bub: Sprite3D = Sprite3D.new()
		bub.texture = _bubble_tex
		bub.pixel_size = 0.022
		bub.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		bub.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		bub.shaded = false
		bub.position = Vector3(0.0, 1.85 if sheet_id != "dog1" else 1.25, 0.0)
		root.add_child(bub)

		_npcs.append({
			"node": root,
			"spr": spr,
			"bub": bub,
			"bub_base_y": bub.position.y,
			"dir": dir_i,
			"phase": randf() * 6.28,
			"name": d["name"],
			"lines": d["lines"],
		})


func _build_camera() -> void:
	_cam = Camera3D.new()
	_cam.fov = 35.0
	_cam.near = 0.2
	_cam.far = 140.0
	_cam_target = _player.position + Vector3(0.0, 0.8, 0.0)
	_cam.position = _cam_target + Vector3(0.0, 6.2, 14.8)
	_cam.look_at(_cam_target + Vector3(0.0, 1.45, -2.4), Vector3.UP)
	add_child(_cam)


func _build_post_process_and_old_hud() -> void:
	# Tilt-Shift Bokeh DOF + Subtle Warm Bloom + Sunbeam Motes Layer
	var pp_layer: CanvasLayer = CanvasLayer.new()
	pp_layer.layer = 5
	add_child(pp_layer)

	var pp_rect: ColorRect = ColorRect.new()
	pp_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	pp_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dof_mat = ShaderMaterial.new()
	_dof_mat.shader = load("res://shaders/hd2d_3d_dof.gdshader")
	pp_rect.material = _dof_mat
	pp_layer.add_child(pp_rect)

	# Reuse 100% ORIGINAL game HUD & Chat (scripts/hud.gd)!
	GS.player = null
	_hud = HUD_SCRIPT.new()
	add_child(_hud)
	if _hud.has_method("set_region"):
		_hud.call("set_region", "Quảng Trường Làng Peacehaven")
	if _hud.get("minimap") != null:
		_hud.get("minimap").visible = false
	if _hud.get("vignette") != null:
		_hud.get("vignette").visible = false
	if _hud.get("hp_val") != null:
		_hud.get("hp_val").text = "100/100"
	if _hud.get("st_val") != null:
		_hud.get("st_val").text = "100/100"
	if _hud.get("obj_label") != null:
		_hud.get("obj_label").text = "Khám phá Peacehaven 3D  ·  T: Đổi giờ  ·  ESC: Menu"


func cycle_tod() -> void:
	var now: int = Time.get_ticks_msec()
	if now - _last_tod_ms < 180:
		return
	_last_tod_ms = now
	_apply_time_of_day((_tod_idx + 1) % 4)


func _apply_time_of_day(idx: int) -> void:
	_tod_idx = idx
	var env: Environment = _world_env.environment
	var sky_mat: ProceduralSkyMaterial = env.sky.sky_material as ProceduralSkyMaterial
	var lantern_energy: float = 0.45
	var win_energy: float = 0.22
	var church_energy: float = 0.24

	if idx == 0: # 15:30 Golden Afternoon
		_sun.rotation_degrees = Vector3(-32.0, -38.0, 0.0)
		_sun.light_color = Color(1.0, 0.86, 0.66)
		_sun.light_energy = 1.04
		env.ambient_light_color = Color(0.38, 0.36, 0.44)
		env.ambient_light_energy = 0.38
		env.tonemap_exposure = 0.88
		env.fog_light_color = Color(0.76, 0.70, 0.62)
		env.fog_density = 0.011
		sky_mat.sky_top_color = Color(0.24, 0.44, 0.72)
		sky_mat.sky_horizon_color = Color(0.84, 0.74, 0.60)
		sky_mat.ground_horizon_color = Color(0.56, 0.62, 0.62)
		sky_mat.ground_bottom_color = Color(0.24, 0.32, 0.36)
		_dof_mat.set_shader_parameter("warmth", 0.05)
		_dof_mat.set_shader_parameter("bloom_strength", 0.14)
		_dof_mat.set_shader_parameter("mote_intensity", 0.36)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(1.03, 0.99, 0.93))
		lantern_energy = 0.45
		win_energy = 0.22
		church_energy = 0.24
	elif idx == 1: # 09:00 Crisp Morning
		_sun.rotation_degrees = Vector3(-46.0, 38.0, 0.0)
		_sun.light_color = Color(1.0, 0.96, 0.88)
		_sun.light_energy = 0.96
		env.ambient_light_color = Color(0.42, 0.48, 0.58)
		env.ambient_light_energy = 0.42
		env.tonemap_exposure = 0.86
		env.fog_light_color = Color(0.72, 0.80, 0.88)
		env.fog_density = 0.010
		sky_mat.sky_top_color = Color(0.22, 0.50, 0.84)
		sky_mat.sky_horizon_color = Color(0.74, 0.84, 0.94)
		sky_mat.ground_horizon_color = Color(0.56, 0.68, 0.76)
		sky_mat.ground_bottom_color = Color(0.26, 0.36, 0.42)
		_dof_mat.set_shader_parameter("warmth", 0.0)
		_dof_mat.set_shader_parameter("bloom_strength", 0.10)
		_dof_mat.set_shader_parameter("mote_intensity", 0.20)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(0.98, 1.00, 1.04))
		lantern_energy = 0.12
		win_energy = 0.10
		church_energy = 0.14
	elif idx == 2: # 18:15 Dramatic Sunset
		_sun.rotation_degrees = Vector3(-18.0, -56.0, 0.0)
		_sun.light_color = Color(1.0, 0.54, 0.30)
		_sun.light_energy = 0.94
		env.ambient_light_color = Color(0.34, 0.24, 0.34)
		env.ambient_light_energy = 0.34
		env.tonemap_exposure = 0.92
		env.fog_light_color = Color(0.78, 0.48, 0.38)
		env.fog_density = 0.014
		sky_mat.sky_top_color = Color(0.20, 0.16, 0.38)
		sky_mat.sky_horizon_color = Color(0.88, 0.46, 0.32)
		sky_mat.ground_horizon_color = Color(0.46, 0.32, 0.34)
		sky_mat.ground_bottom_color = Color(0.18, 0.14, 0.22)
		_dof_mat.set_shader_parameter("warmth", 0.10)
		_dof_mat.set_shader_parameter("bloom_strength", 0.20)
		_dof_mat.set_shader_parameter("mote_intensity", 0.45)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(1.06, 0.94, 0.88))
		lantern_energy = 1.65
		win_energy = 0.58
		church_energy = 0.52
	else: # 21:30 Moonlit Lantern Night
		_sun.rotation_degrees = Vector3(-42.0, 28.0, 0.0)
		_sun.light_color = Color(0.44, 0.58, 0.92)
		_sun.light_energy = 0.34
		env.ambient_light_color = Color(0.14, 0.18, 0.32)
		env.ambient_light_energy = 0.34
		env.tonemap_exposure = 0.94
		env.fog_light_color = Color(0.08, 0.12, 0.22)
		env.fog_density = 0.016
		sky_mat.sky_top_color = Color(0.04, 0.06, 0.14)
		sky_mat.sky_horizon_color = Color(0.10, 0.14, 0.26)
		sky_mat.ground_horizon_color = Color(0.08, 0.12, 0.20)
		sky_mat.ground_bottom_color = Color(0.04, 0.06, 0.12)
		_dof_mat.set_shader_parameter("warmth", -0.04)
		_dof_mat.set_shader_parameter("bloom_strength", 0.24)
		_dof_mat.set_shader_parameter("mote_intensity", 0.55)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(0.90, 0.94, 1.08))
		lantern_energy = 2.60
		win_energy = 0.85
		church_energy = 0.68

	for ol in _lantern_lights:
		ol.light_energy = lantern_energy
	for wm in _window_mats:
		wm.emission_energy_multiplier = win_energy
	if _church_glass_mat != null:
		_church_glass_mat.emission_energy_multiplier = church_energy

	if _hud != null:
		if _hud.get("clock_label") != null:
			_hud.get("clock_label").text = _tod_clock[idx]
		if _hud.get("day_label") != null:
			_hud.get("day_label").text = _tod_label[idx]


func _unhandled_input(event: InputEvent) -> void:
	if _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy"):
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.physical_keycode
		if k == KEY_T:
			cycle_tod()
			get_viewport().set_input_as_handled()
			return
		if k == KEY_F:
			var near: Dictionary = _find_nearest_npc()
			if not near.is_empty() and _hud != null and _hud.has_method("show_dialog"):
				var raw_lines: Array = near["lines"]
				_hud.call("show_dialog", raw_lines)
				get_viewport().set_input_as_handled()


func _find_nearest_npc() -> Dictionary:
	var best: Dictionary = {}
	var best_d: float = 2.6
	for n in _npcs:
		var node: Node3D = n["node"]
		var d: float = node.position.distance_to(_player.position)
		if d < best_d:
			best_d = d
			best = n
	return best


func _physics_process(delta: float) -> void:
	_time_acc += delta
	if _forge_light != null:
		_forge_light.light_energy = 1.9 + sin(_time_acc * 11.0) * 0.30 + cos(_time_acc * 17.0) * 0.18
	if _fountain_jet != null:
		_fountain_jet.scale.y = 0.92 + sin(_time_acc * 7.5) * 0.14

	var busy: bool = _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy")
	if not busy and not get_tree().paused:
		_update_player(delta)
	else:
		_p_moving = false
		_update_player_anim(delta)

	_update_npcs(delta, busy)
	_update_camera(delta)


func _update_player(delta: float) -> void:
	var ix: float = 0.0
	var iz: float = 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		ix -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		ix += 1.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		iz -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		iz += 1.0

	var move_vec: Vector2 = Vector2(ix, iz)
	_p_sprinting = Input.is_key_pressed(KEY_SHIFT)
	var spd: float = 5.6 if _p_sprinting else 3.4

	if move_vec.length_squared() > 0.01:
		move_vec = move_vec.normalized()
		_player.velocity.x = move_vec.x * spd
		_player.velocity.z = move_vec.y * spd
		_p_moving = true
		_p_dir_idx = _vec_to_dir8(move_vec)
	else:
		_player.velocity.x = move_toward(_player.velocity.x, 0.0, 24.0 * delta)
		_player.velocity.z = move_toward(_player.velocity.z, 0.0, 24.0 * delta)
		_p_moving = false

	if not _player.is_on_floor():
		_player.velocity.y -= 18.0 * delta
	else:
		_player.velocity.y = -0.1

	_player.move_and_slide()
	_update_player_anim(delta)


func _vec_to_dir8(v: Vector2) -> int:
	var ang: float = atan2(v.y, v.x)
	var deg: float = rad_to_deg(ang)
	if deg < 0.0:
		deg += 360.0
	var shifted: float = fmod(deg - 90.0 + 360.0, 360.0)
	return int(round(shifted / 45.0)) % 8


var _kael_walk_tex: Texture2D
var _kael_act_tex: Texture2D
var _p_face_left: bool = false


func _update_player_anim(delta: float) -> void:
	if _kael_walk_tex == null:
		_kael_walk_tex = load("res://assets/anim8/kael.png")
		_kael_act_tex = load("res://assets/hd2d/kael_actions.png")
	if _p_dir_idx in [1, 2, 3]:
		_p_face_left = true
	elif _p_dir_idx in [5, 6, 7]:
		_p_face_left = false

	if _p_moving and _p_sprinting and _kael_act_tex != null:
		if _player_spr.texture != _kael_act_tex:
			_player_spr.texture = _kael_act_tex
			_player_spr.hframes = 6
			_player_spr.vframes = 6
		_player_spr.flip_h = _p_face_left
		_p_anim_t += delta * 13.0
		_player_spr.frame_coords = Vector2i(int(floor(_p_anim_t)) % 6, 0)
	else:
		if _player_spr.texture != _kael_walk_tex:
			_player_spr.texture = _kael_walk_tex
			_player_spr.hframes = 12
			_player_spr.vframes = 16
		_player_spr.flip_h = false
		var fps: float = 13.0 if _p_moving else 7.0
		_p_anim_t += delta * fps
		var col: int = int(floor(_p_anim_t)) % 12
		var row: int = (_p_dir_idx + 8) if _p_moving else _p_dir_idx
		_player_spr.frame_coords = Vector2i(col, row)
	_player_spr.rotation_degrees.z = 0.0


func _update_npcs(delta: float, busy: bool) -> void:
	var near: Dictionary = _find_nearest_npc()
	var near_node: Node3D = near["node"] if not near.is_empty() else null

	for n in _npcs:
		var spr: Sprite3D = n["spr"]
		var bub: Sprite3D = n["bub"]
		var node: Node3D = n["node"]
		var phase: float = n["phase"]
		var dir_i: int = n["dir"]
		var col: int = int(floor((_time_acc + phase) * 6.5)) % 12
		spr.frame_coords = Vector2i(col, dir_i)

		var base_y: float = n["bub_base_y"]
		bub.position.y = base_y + sin(_time_acc * 3.0 + phase) * 0.05
		var is_near: bool = (node == near_node)
		bub.texture = _bubble_hi_tex if is_near else _bubble_tex
		var target_s: float = 1.22 if is_near else 0.92
		bub.scale = bub.scale.lerp(Vector3(target_s, target_s, target_s), clampf(delta * 10.0, 0.0, 1.0))

	# Show original HUD floating [F] prompt above the nearest 3D NPC!
	if _hud != null and _hud.get("head_prompt") != null:
		var hp: Control = _hud.get("head_prompt")
		if near_node != null and not busy and not get_tree().paused:
			hp.visible = true
			var world_pt: Vector3 = near_node.global_position + Vector3(0.0, 2.15, 0.0)
			if not _cam.is_position_behind(world_pt):
				var screen_pt: Vector2 = _cam.unproject_position(world_pt)
				# Scale from window pixels to 480x270 canvas_items coordinates
				var vp_size: Vector2 = get_viewport().get_visible_rect().size
				var ui_pt: Vector2 = Vector2(
					screen_pt.x * (480.0 / maxf(1.0, vp_size.x)),
					screen_pt.y * (270.0 / maxf(1.0, vp_size.y))
				)
				hp.position = ui_pt.round() + Vector2(0.0, roundf(sin(_time_acc * 4.0)))
				var htext: Label = _hud.get("head_text")
				if htext != null and htext.text != "Nói chuyện":
					htext.text = "Nói chuyện"
		else:
			hp.visible = false


func _update_camera(delta: float) -> void:
	var desired: Vector3 = Vector3(
		clampf(_player.position.x * 0.65, -5.5, 5.5),
		_player.position.y + 0.80,
		clampf(_player.position.z * 0.62, -5.5, 3.4)
	)
	_cam_target = _cam_target.lerp(desired, clampf(delta * 5.0, 0.0, 1.0))
	_cam.position = _cam_target + Vector3(0.0, 6.2, 14.8)
	_cam.look_at(_cam_target + Vector3(0.0, 1.45, -2.4), Vector3.UP)
