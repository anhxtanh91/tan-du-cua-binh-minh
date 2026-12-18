extends Node3D
## Quảng Trường Làng Peacehaven — True 3D HD-2D (Octopath-style)
## Dựng hoàn toàn trong không gian 3D thật (Godot 4.3 GL Compatibility / WebGL2):
## - Địa hình đa tầng 3D (sân đài phun nước trũng, phố chính, bậc thềm đá, đồi nhà thờ)
## - Nhà khung gỗ trung cổ 3D, Nhà thờ kính màu 3D, Lò rèn 3D, tường đá & cây tiền cảnh parallax
## - Sprite3D pixel-art 8 hướng x 12 frame cho Kael & NPC nhận ánh sáng + đổ bóng 3D thật
## - DirectionalLight3D + OmniLight3D đèn đường + WorldEnvironment ACES/Glow/Fog + Tilt-Shift Bokeh DOF

const DIR_NAMES: Array[String] = ["s", "sw", "w", "nw", "n", "ne", "e", "se"]

var _world_env: WorldEnvironment
var _sun: DirectionalLight3D
var _cam: Camera3D
var _player: CharacterBody3D
var _player_spr: Sprite3D
var _dof_mat: ShaderMaterial

var _lantern_lights: Array[OmniLight3D] = []
var _window_mats: Array[StandardMaterial3D] = []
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

# Time-of-day presets: 0=Golden Afternoon (default Octopath), 1=Morning, 2=Sunset, 3=Lantern Night
var _tod_idx: int = 0
var _tod_names: Array[String] = [
	"15:30 · Chiều Vàng",
	"09:00 · Bình Minh",
	"18:15 · Hoàng Hôn",
	"21:30 · Đêm Đèn Lồng",
]

# HUD & Dialogue & Pause Menu
var _hud_layer: CanvasLayer
var _clock_lbl: Label
var _hint_lbl: Label
var _dlg_panel: PanelContainer
var _dlg_portrait: TextureRect
var _dlg_name: Label
var _dlg_text: Label
var _dlg_active: bool = false
var _dlg_lines: Array[String] = []
var _dlg_idx: int = 0
var _dlg_speaker: String = ""

var _pause_overlay: ColorRect
var _pause_open: bool = false
var _time_acc: float = 0.0


func _ready() -> void:
	_build_bubble_textures()
	_build_environment_and_lights()
	_build_world_geometry()
	_build_props_and_foliage()
	_build_player()
	_build_npcs()
	_build_camera()
	_build_post_process_and_hud()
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
	# Small pointer triangle at bottom center
	for dy in range(4):
		var half: int = 3 - dy
		for dx in range(-half, half + 1):
			var px: int = 12 + dx
			var py: int = 13 + dy
			if px >= 0 and px < w and py >= 0 and py < h:
				var edge: bool = (abs(dx) == half or dy == 3)
				img.set_pixel(px, py, border if edge else bg)
	# Three crisp dots "..."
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
	sky_mat.sky_top_color = Color(0.26, 0.44, 0.68)
	sky_mat.sky_horizon_color = Color(0.86, 0.72, 0.54)
	sky_mat.ground_bottom_color = Color(0.18, 0.16, 0.14)
	sky_mat.ground_horizon_color = Color(0.55, 0.48, 0.40)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.42, 0.40, 0.44)
	env.ambient_light_energy = 0.38
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.88
	env.glow_enabled = false
	env.fog_enabled = true
	env.fog_light_color = Color(0.76, 0.68, 0.58)
	env.fog_density = 0.012
	_world_env.environment = env
	add_child(_world_env)

	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = true
	_sun.shadow_blur = 1.5
	_sun.shadow_bias = 0.04
	_sun.directional_shadow_max_distance = 45.0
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


func _build_world_geometry() -> void:
	var geo: Node3D = Node3D.new()
	geo.name = "WorldGeometry"
	add_child(geo)

	var mat_cobble_sunken: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(9.0, 4.5, 1.0), 0.90, Color(0.76, 0.74, 0.70))
	var mat_cobble_main: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(14.0, 3.5, 1.0), 0.90, Color(0.74, 0.72, 0.68))
	var mat_cobble_upper: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(12.0, 3.0, 1.0), 0.92, Color(0.72, 0.70, 0.66))
	var mat_moss: StandardMaterial3D = _make_mat("res://assets/hd2d/ground_moss.png", Vector3(24.0, 16.0, 1.0), 0.96, Color(0.78, 0.80, 0.74))
	var mat_stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(4.0, 1.0, 1.0), 0.92, Color(0.80, 0.78, 0.75))
	var mat_stone_step: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.2, 0.4, 1.0), 0.90, Color(0.84, 0.82, 0.78))

	# Outer mossy village meadow backdrop
	_add_box(geo, Vector3(0.0, -0.45, -4.0), Vector3(52.0, 0.5, 38.0), mat_moss, true)

	# LEVEL 0: Sunken Cobblestone Fountain Terrace (y = 0.0)
	_add_box(geo, Vector3(0.0, -0.25, 2.0), Vector3(22.0, 0.5, 8.6), mat_cobble_sunken, true)

	# LEVEL 1: Main Village Street (y = 0.65)
	_add_box(geo, Vector3(0.0, 0.15, -5.0), Vector3(30.0, 1.0, 5.6), mat_cobble_main, true)

	# Retaining stone wall between Level 0 and Level 1 (with 2 wide stair openings at x=-5.2 and x=+5.2)
	_add_box(geo, Vector3(0.0, 0.35, -2.15), Vector3(6.8, 0.72, 0.38), mat_stone, true)
	_add_box(geo, Vector3(-11.2, 0.35, -2.15), Vector3(8.2, 0.72, 0.38), mat_stone, true)
	_add_box(geo, Vector3(11.2, 0.35, -2.15), Vector3(8.2, 0.72, 0.38), mat_stone, true)

	# Decorative stone cap & pillars on retaining wall
	for px in [-3.4, 3.4, -7.0, 7.0]:
		_add_box(geo, Vector3(px, 0.76, -2.15), Vector3(0.55, 0.95, 0.55), mat_stone_step, true)

	# 3D Stone Steps (Left x=-5.2, Right x=+5.2) with smooth invisible ramp colliders
	for sx in [-5.2, 5.2]:
		for i in range(4):
			var step_y: float = 0.08 + float(i) * 0.16
			var step_z: float = -1.35 - float(i) * 0.28
			_add_box(geo, Vector3(sx, step_y, step_z), Vector3(3.2, 0.16, 0.32), mat_stone_step, false)
		_add_ramp_collider(geo, Vector3(sx, 0.30, -1.75), Vector3(3.2, 0.18, 1.55), 25.0)

	# LEVEL 2: Upper Church Terrace (y = 1.30)
	_add_box(geo, Vector3(0.0, 0.65, -10.2), Vector3(28.0, 1.3, 5.2), mat_cobble_upper, true)
	# Upper retaining wall with central church staircase
	_add_box(geo, Vector3(-8.2, 1.0, -7.65), Vector3(11.4, 0.72, 0.38), mat_stone, true)
	_add_box(geo, Vector3(8.2, 1.0, -7.65), Vector3(11.4, 0.72, 0.38), mat_stone, true)
	for i in range(4):
		var step_y2: float = 0.73 + float(i) * 0.16
		var step_z2: float = -6.85 - float(i) * 0.28
		_add_box(geo, Vector3(0.0, step_y2, step_z2), Vector3(4.6, 0.16, 0.32), mat_stone_step, false)
	_add_ramp_collider(geo, Vector3(0.0, 0.95, -7.25), Vector3(4.6, 0.18, 1.55), 25.0)

	# Invisible boundary walls so Kael stays cleanly inside the village square
	_add_box(geo, Vector3(-11.4, 1.5, 1.0), Vector3(0.6, 4.0, 22.0), mat_stone, true).visible = false
	_add_box(geo, Vector3(11.4, 1.5, 1.0), Vector3(0.6, 4.0, 22.0), mat_stone, true).visible = false
	_add_box(geo, Vector3(0.0, 1.5, 5.8), Vector3(24.0, 4.0, 0.6), mat_stone, true).visible = false
	_add_box(geo, Vector3(0.0, 1.5, -12.2), Vector3(24.0, 4.0, 0.6), mat_stone, true).visible = false

	# FOREGROUND 3D STONE PARAPET & CRESTED BATTLEMENTS (Octopath foreground parallax + bokeh!)
	var mat_fg_wall: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(6.5, 1.2, 1.0), 0.92, Color(0.68, 0.66, 0.64))
	_add_box(geo, Vector3(-6.2, 0.45, 7.2), Vector3(9.5, 1.45, 0.75), mat_fg_wall, false)
	_add_box(geo, Vector3(6.8, 0.45, 7.2), Vector3(8.5, 1.45, 0.75), mat_fg_wall, false)
	# Merlons / stone battlements along foreground wall
	for bx in [-10.0, -7.8, -5.6, -3.4, 3.6, 5.8, 8.0, 10.2]:
		_add_box(geo, Vector3(bx, 1.38, 7.2), Vector3(1.1, 0.52, 0.82), mat_fg_wall, false)

	# CENTRAL 3D STONE FOUNTAIN on sunken plaza
	_build_fountain(geo, Vector3(0.0, 0.0, 1.35))

	# 3D HALF-TIMBERED HOUSES, CHURCH & BLACKSMITH FORGE (compact Octopath composition!)
	var roof_slate: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_slate.png", Vector3(3.0, 2.0, 1.0), 0.80, Color(0.86, 0.88, 0.92))
	var roof_wood: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_wood.png", Vector3(3.0, 2.0, 1.0), 0.86, Color(0.85, 0.82, 0.78))

	# Upper-center: Peacehaven Wooden & Stone Church (iconic landmark visible right from spawn!)
	_build_church(geo, Vector3(0.0, 1.30, -10.2), roof_slate)

	# Mid-level Houses framing the street right behind the fountain (fully visible in opening shot!)
	_build_house(geo, Vector3(-6.8, 0.65, -5.8), Vector3(4.5, 3.1, 3.8), roof_slate, true, 12.0)
	_build_forge(geo, Vector3(6.8, 0.65, -5.6), roof_wood)

	# Upper-flanking cottages
	_build_house(geo, Vector3(-9.5, 1.30, -9.8), Vector3(4.4, 3.0, 3.6), roof_wood, true, 16.0)
	_build_house(geo, Vector3(9.5, 1.30, -9.8), Vector3(4.4, 3.0, 3.6), roof_slate, true, -14.0)

	# Lower-level Side Houses framing the sunken plaza (adds deep Octopath enclosure!)
	_build_house(geo, Vector3(-9.8, 0.0, 1.2), Vector3(4.2, 3.1, 4.4), roof_wood, true, 22.0)
	_build_house(geo, Vector3(9.8, 0.0, 1.2), Vector3(4.2, 3.1, 4.4), roof_slate, true, -22.0)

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


func _build_fountain(parent: Node3D, pos: Vector3) -> void:
	var root: Node3D = Node3D.new()
	root.position = pos
	parent.add_child(root)

	var stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.0, 0.5, 1.0), 0.85, Color(1.05, 1.04, 1.02))
	var water: StandardMaterial3D = StandardMaterial3D.new()
	water.albedo_color = Color(0.22, 0.58, 0.72, 0.92)
	water.roughness = 0.14
	water.metallic = 0.25
	water.emission_enabled = true
	water.emission = Color(0.14, 0.36, 0.48)
	water.emission_energy_multiplier = 0.35

	# Octagonal basin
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

	# Water surface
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

	# Center stone pedestal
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

	# Sparkling water jet on top
	_fountain_jet = MeshInstance3D.new()
	var jcyl: CylinderMesh = CylinderMesh.new()
	jcyl.top_radius = 0.14
	jcyl.bottom_radius = 0.05
	jcyl.height = 0.55
	_fountain_jet.mesh = jcyl
	var jet_mat: StandardMaterial3D = StandardMaterial3D.new()
	jet_mat.albedo_color = Color(0.75, 0.94, 1.0, 0.85)
	jet_mat.emission_enabled = true
	jet_mat.emission = Color(0.65, 0.88, 1.0)
	jet_mat.emission_energy_multiplier = 0.7
	_fountain_jet.material_override = jet_mat
	_fountain_jet.position = Vector3(0.0, 1.72, 0.0)
	root.add_child(_fountain_jet)


func _build_house(parent: Node3D, pos: Vector3, size: Vector3, roof_mat: Material, with_door: bool, rot_y_deg: float = 0.0) -> void:
	var h: Node3D = Node3D.new()
	h.position = pos
	h.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	parent.add_child(h)

	var wall_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_timber.png", Vector3(2.0, 1.2, 1.0), 0.88)
	var front_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_door.png" if with_door else "res://assets/hd2d/wall_timber.png", Vector3(1.0, 1.0, 1.0), 0.86)
	var base_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.0, 0.4, 1.0), 0.92)

	# Stone foundation plinth
	_add_box(h, Vector3(0.0, 0.25, 0.0), Vector3(size.x + 0.16, 0.5, size.z + 0.16), base_mat, true)

	# Main timber walls
	_add_box(h, Vector3(0.0, 0.5 + size.y * 0.5, 0.0), size, wall_mat, true)

	# Front detailed facade plane (door + lantern)
	var facade: MeshInstance3D = MeshInstance3D.new()
	var fquad: QuadMesh = QuadMesh.new()
	fquad.size = Vector2(size.x * 0.94, size.y * 0.94)
	facade.mesh = fquad
	facade.material_override = front_mat
	facade.position = Vector3(0.0, 0.5 + size.y * 0.5, size.z * 0.5 + 0.02)
	h.add_child(facade)

	# Warm glowing upstairs window panes
	var win_mat: StandardMaterial3D = StandardMaterial3D.new()
	win_mat.albedo_color = Color(1.0, 0.88, 0.58)
	win_mat.emission_enabled = true
	win_mat.emission = Color(1.0, 0.76, 0.36)
	win_mat.emission_energy_multiplier = 0.85
	_window_mats.append(win_mat)
	for wx in [-size.x * 0.26, size.x * 0.26]:
		var wm: MeshInstance3D = MeshInstance3D.new()
		var wq: QuadMesh = QuadMesh.new()
		wq.size = Vector2(0.58, 0.68)
		wm.mesh = wq
		wm.material_override = win_mat
		wm.position = Vector3(wx, 0.5 + size.y * 0.72, size.z * 0.5 + 0.04)
		h.add_child(wm)

	# Pitched 3D gable roof (PrismMesh)
	var roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(size.x + 0.75, size.y * 0.68, size.z + 0.75)
	roof.mesh = pm
	roof.material_override = roof_mat
	roof.position = Vector3(0.0, 0.5 + size.y + (size.y * 0.68) * 0.5 - 0.05, 0.0)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	h.add_child(roof)

	# Stone chimney
	_add_box(h, Vector3(size.x * 0.28, 0.5 + size.y + size.y * 0.52, -size.z * 0.18), Vector3(0.52, 1.35, 0.52), base_mat, false)


func _build_church(parent: Node3D, pos: Vector3, roof_mat: Material) -> void:
	var c: Node3D = Node3D.new()
	c.position = pos
	parent.add_child(c)

	var wall_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 2.0, 1.0), 0.90, Color(0.96, 0.94, 0.92))
	var glass_mat: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_church.png", Vector3(1.0, 1.0, 1.0), 0.45)
	glass_mat.emission_enabled = true
	glass_mat.emission_texture = glass_mat.albedo_texture
	glass_mat.emission = Color(1.0, 0.84, 0.56)
	glass_mat.emission_energy_multiplier = 0.55
	_window_mats.append(glass_mat)

	# Main Nave
	_add_box(c, Vector3(0.0, 2.1, 0.0), Vector3(6.8, 4.2, 4.8), wall_mat, true)

	# Front Gothic Stained-Glass Facade
	var fg: MeshInstance3D = MeshInstance3D.new()
	var fq: QuadMesh = QuadMesh.new()
	fq.size = Vector2(3.0, 3.6)
	fg.mesh = fq
	fg.material_override = glass_mat
	fg.position = Vector3(0.0, 2.0, 2.43)
	c.add_child(fg)

	# High Pitched Roof
	var roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(7.5, 2.8, 5.4)
	roof.mesh = pm
	roof.material_override = roof_mat
	roof.position = Vector3(0.0, 5.55, 0.0)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	c.add_child(roof)

	# Bell Steeple Tower + Pyramid Spire + Cross
	_add_box(c, Vector3(0.0, 6.2, 1.2), Vector3(1.9, 3.2, 1.9), wall_mat, false)
	var spire: MeshInstance3D = MeshInstance3D.new()
	var scyl: CylinderMesh = CylinderMesh.new()
	scyl.top_radius = 0.04
	scyl.bottom_radius = 1.25
	scyl.height = 2.6
	scyl.radial_segments = 4
	spire.mesh = scyl
	spire.material_override = roof_mat
	spire.position = Vector3(0.0, 9.0, 1.2)
	spire.rotation_degrees = Vector3(0.0, 45.0, 0.0)
	c.add_child(spire)

	# Golden Cross at peak
	var gold: StandardMaterial3D = StandardMaterial3D.new()
	gold.albedo_color = Color(0.95, 0.78, 0.34)
	gold.metallic = 0.65
	gold.roughness = 0.32
	gold.emission_enabled = true
	gold.emission = Color(0.8, 0.62, 0.22)
	gold.emission_energy_multiplier = 0.4
	_add_box(c, Vector3(0.0, 10.65, 1.2), Vector3(0.14, 0.95, 0.14), gold, false)
	_add_box(c, Vector3(0.0, 10.82, 1.2), Vector3(0.62, 0.14, 0.14), gold, false)


func _build_forge(parent: Node3D, pos: Vector3, roof_mat: Material) -> void:
	var f: Node3D = Node3D.new()
	f.position = pos
	f.rotation_degrees = Vector3(0.0, -14.0, 0.0)
	parent.add_child(f)

	var stone: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(2.0, 1.2, 1.0), 0.92, Color(0.76, 0.72, 0.70))
	var wood: StandardMaterial3D = _make_mat("res://assets/hd2d/roof_wood.png", Vector3(1.0, 1.0, 1.0), 0.90, Color(0.62, 0.46, 0.34))

	# Forge stone back wall + chimney
	_add_box(f, Vector3(0.0, 1.5, -1.2), Vector3(4.6, 3.0, 1.8), stone, true)
	_add_box(f, Vector3(-1.1, 3.4, -1.2), Vector3(1.1, 2.2, 1.1), stone, false)

	# Open timber awning posts
	for px in [-2.0, 2.0]:
		_add_box(f, Vector3(px, 1.35, 1.2), Vector3(0.26, 2.7, 0.26), wood, true)

	# Slanted roof
	var roof: MeshInstance3D = MeshInstance3D.new()
	var pm: PrismMesh = PrismMesh.new()
	pm.size = Vector3(5.2, 1.6, 4.4)
	roof.mesh = pm
	roof.material_override = roof_mat
	roof.position = Vector3(0.0, 3.65, 0.0)
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	f.add_child(roof)

	# Glowing red-orange blacksmith hearth
	var fire_mat: StandardMaterial3D = StandardMaterial3D.new()
	fire_mat.albedo_color = Color(1.0, 0.45, 0.12)
	fire_mat.emission_enabled = true
	fire_mat.emission = Color(1.0, 0.42, 0.10)
	fire_mat.emission_energy_multiplier = 3.2
	_add_box(f, Vector3(-0.9, 0.85, -0.22), Vector3(1.15, 0.85, 0.25), fire_mat, false)

	_forge_light = OmniLight3D.new()
	_forge_light.light_color = Color(1.0, 0.48, 0.16)
	_forge_light.light_energy = 2.4
	_forge_light.omni_range = 6.5
	_forge_light.position = Vector3(-0.8, 1.25, 0.45)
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
	glow_mat.albedo_color = Color(1.0, 0.90, 0.55)
	glow_mat.emission_enabled = true
	glow_mat.emission = Color(1.0, 0.78, 0.34)
	glow_mat.emission_energy_multiplier = 2.6

	_add_box(lamp, Vector3(0.0, 1.15, 0.0), Vector3(0.14, 2.3, 0.14), iron, false)
	_add_box(lamp, Vector3(0.0, 2.38, 0.0), Vector3(0.32, 0.38, 0.32), glow_mat, false)
	_add_box(lamp, Vector3(0.0, 2.62, 0.0), Vector3(0.44, 0.10, 0.44), iron, false)

	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.78, 0.40)
	ol.light_energy = 1.15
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

	# Lush trees framing the upper church hill & village sides
	var trees: Array[Array] = [
		["res://assets/env/tree_oak.png", Vector3(-4.8, 1.30, -11.5), 0.046],
		["res://assets/env/tree_oak.png", Vector3(4.8, 1.30, -11.5), 0.046],
		["res://assets/env/tree_pine.png", Vector3(-12.2, 1.30, -10.8), 0.050],
		["res://assets/env/tree_pine.png", Vector3(12.2, 1.30, -10.8), 0.050],
		["res://assets/env/tree_fruit.png", Vector3(-7.6, 0.65, -2.9), 0.036],
		["res://assets/env/tree_birch.png", Vector3(7.6, 0.65, -2.9), 0.038],
		# FOREGROUND TREES (close to camera for Octopath 3D parallax & soft bokeh!)
		["res://assets/env/tree_oak.png", Vector3(-9.2, 0.0, 6.8), 0.058],
		["res://assets/env/tree_oak.png", Vector3(9.4, 0.0, 6.8), 0.058],
	]
	for t in trees:
		var t_path: String = t[0]
		var t_pos: Vector3 = t[1]
		var t_px: float = t[2]
		_add_prop_sprite3d(props, t_path, t_pos, t_px, true)

	# Village crates, carts, benches, anvil, bushes & flowers
	var small_props: Array[Array] = [
		["res://assets/env/crates.png", Vector3(-7.8, 0.65, -4.1), 0.022],
		["res://assets/env/cart.png", Vector3(-8.4, 0.0, 3.2), 0.026],
		["res://assets/env/anvil.png", Vector3(8.3, 0.65, -4.0), 0.024],
		["res://assets/env/bench.png", Vector3(-2.6, 0.0, 3.4), 0.024],
		["res://assets/env/bench.png", Vector3(2.8, 0.0, 3.4), 0.024],
		["res://assets/env/sign.png", Vector3(-3.8, 0.65, -3.0), 0.024],
		["res://assets/env/bush.png", Vector3(-2.2, 0.0, -1.8), 0.024],
		["res://assets/env/bush.png", Vector3(2.2, 0.0, -1.8), 0.024],
		["res://assets/env/flower.png", Vector3(-1.4, 0.0, -1.6), 0.022],
		["res://assets/env/flower.png", Vector3(1.5, 0.0, -1.6), 0.022],
		["res://assets/env/hay.png", Vector3(8.6, 0.0, 3.2), 0.025],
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
			"name": "Lyra",
			"sheet": "lyra",
			"portrait": "res://assets/portraits/lyra.png",
			"pos": Vector3(1.8, 1.30, -9.2),
			"dir": 0,
			"lines": [
				"Kael! Không khí chiều nay ở Quảng trường Peacehaven thật trong lành...",
				"Hãy ngắm ánh nắng xiên qua mái Nhà thờ kìa — trông cứ như một bức tranh sống động vậy!",
			],
		},
		{
			"name": "Trưởng làng Maren",
			"sheet": "maren",
			"portrait": "res://assets/portraits/elder.png",
			"pos": Vector3(-2.3, 0.0, 1.6),
			"dir": 6,
			"lines": [
				"Chào cậu, Kael. Đài phun nước này đã đứng giữa Peacehaven hơn hai trăm năm rồi.",
				"Cậu có thể nhấn F5 để ngắm ngôi làng đổi sắc từ Bình minh, Chiều vàng cho tới Đêm đèn lồng!",
			],
		},
		{
			"name": "Thợ rèn Garan",
			"sheet": "garan",
			"portrait": "res://assets/portraits/garan.png",
			"pos": Vector3(7.4, 0.65, -4.3),
			"dir": 2,
			"lines": [
				"Hà! Lò rèn của ta cháy rực cả một góc quảng trường!",
				"Thanh kiếm trên lưng cậu vẫn sắc bén chứ? Khi nào cần quay lại cốt truyện chính, cứ bấm ESC nhé.",
			],
		},
		{
			"name": "Thương nhân Bram",
			"sheet": "merchant",
			"portrait": "res://assets/portraits/merchant.png",
			"pos": Vector3(-7.0, 0.65, -4.2),
			"dir": 7,
			"lines": [
				"Hàng mới từ Cảng Hải Đăng vừa về! Thảo dược, bánh mì nóng và đèn dầu đều đủ cả.",
			],
		},
		{
			"name": "Lính gác Roland",
			"sheet": "guard",
			"portrait": "res://assets/portraits/guard.png",
			"pos": Vector3(-4.2, 0.0, 4.4),
			"dir": 0,
			"lines": [
				"Phía nam tường thành yên bình lắm. Không một bóng Tàn Tích nào dám bén mảng tới đây đâu.",
			],
		},
		{
			"name": "Cô Hanna",
			"sheet": "hanna",
			"portrait": "res://assets/portraits/lady.png",
			"pos": Vector3(3.1, 0.0, 2.2),
			"dir": 2,
			"lines": [
				"Mùi bánh nướng từ quán trọ thơm quá! Chiều nay cả làng sẽ tụ họp quanh đài phun nước.",
			],
		},
		{
			"name": "Bà cụ Elma",
			"sheet": "elder_f",
			"portrait": "res://assets/portraits/elder_f.png",
			"pos": Vector3(-2.6, 0.0, 3.85),
			"dir": 0,
			"lines": [
				"Ngồi đây nghe tiếng nước chảy và ngắm lũ trẻ chạy nhảy thật bình yên biết bao...",
			],
		},
		{
			"name": "Bé Tí",
			"sheet": "boy1",
			"portrait": "",
			"pos": Vector3(1.9, 0.0, 4.1),
			"dir": 3,
			"lines": [
				"Anh Kael ơi! Anh giữ Shift chạy nhanh xem ai nhanh hơn nào!",
			],
		},
		{
			"name": "Chú chó Mực",
			"sheet": "dog1",
			"portrait": "",
			"pos": Vector3(3.6, 0.0, 4.2),
			"dir": 2,
			"lines": [
				"Gâu! Gâu! (Chú chó vẫy đuôi mừng rỡ khi thấy Kael.)",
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

		# Floating Octopath-style "..." speech bubble above head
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
			"portrait": d["portrait"],
			"lines": d["lines"],
		})


var _last_tod_ms: int = 0


func _build_camera() -> void:
	_cam = Camera3D.new()
	_cam.fov = 35.0
	_cam.near = 0.2
	_cam.far = 120.0
	_cam_target = _player.position + Vector3(0.0, 0.8, 0.0)
	_cam.position = _cam_target + Vector3(0.0, 6.2, 14.8)
	_cam.look_at(_cam_target + Vector3(0.0, 1.45, -2.4), Vector3.UP)
	add_child(_cam)


func _build_post_process_and_hud() -> void:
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

	# Clean minimal HUD layer
	_hud_layer = CanvasLayer.new()
	_hud_layer.layer = 10
	add_child(_hud_layer)

	# Top-left compact title & clock badge
	var top_box: PanelContainer = PanelContainer.new()
	top_box.position = Vector2(8, 6)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.08, 0.07, 0.10, 0.76)
	sb.border_color = Color(0.84, 0.70, 0.42, 0.88)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 7
	sb.content_margin_right = 7
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	top_box.add_theme_stylebox_override("panel", sb)
	_hud_layer.add_child(top_box)

	var vtop: VBoxContainer = VBoxContainer.new()
	vtop.add_theme_constant_override("separation", 1)
	top_box.add_child(vtop)

	var loc_lbl: Label = Label.new()
	loc_lbl.text = "Quảng Trường Làng Peacehaven · HD-2D 3D"
	loc_lbl.add_theme_font_size_override("font_size", 8)
	loc_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.72))
	vtop.add_child(loc_lbl)

	_clock_lbl = Label.new()
	_clock_lbl.text = "15:30 · Chiều Vàng  |  T: Đổi giờ  |  ESC: Menu"
	_clock_lbl.add_theme_font_size_override("font_size", 7)
	_clock_lbl.add_theme_color_override("font_color", Color(0.84, 0.86, 0.90))
	vtop.add_child(_clock_lbl)

	# Top-right clickable quick buttons (Time of Day + Menu)
	var tr_box: HBoxContainer = HBoxContainer.new()
	tr_box.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr_box.offset_left = -132
	tr_box.offset_right = -6
	tr_box.offset_top = 6
	tr_box.offset_bottom = 24
	tr_box.add_theme_constant_override("separation", 4)
	_hud_layer.add_child(tr_box)

	var btn_tod: Button = Button.new()
	btn_tod.text = "Đổi giờ [T]"
	btn_tod.focus_mode = Control.FOCUS_NONE
	btn_tod.add_theme_font_size_override("font_size", 7)
	btn_tod.pressed.connect(func() -> void:
		_cycle_tod()
	)
	tr_box.add_child(btn_tod)

	var btn_menu: Button = Button.new()
	btn_menu.text = "Menu [ESC]"
	btn_menu.focus_mode = Control.FOCUS_NONE
	btn_menu.add_theme_font_size_override("font_size", 7)
	btn_menu.pressed.connect(func() -> void:
		_set_pause(not _pause_open)
	)
	tr_box.add_child(btn_menu)

	# Bottom-center interaction hint
	_hint_lbl = Label.new()
	_hint_lbl.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_hint_lbl.offset_top = -18
	_hint_lbl.offset_bottom = -4
	_hint_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint_lbl.add_theme_font_size_override("font_size", 8)
	_hint_lbl.add_theme_color_override("font_color", Color(1.0, 0.95, 0.76))
	_hint_lbl.add_theme_color_override("font_outline_color", Color(0.05, 0.04, 0.06, 0.95))
	_hint_lbl.add_theme_constant_override("outline_size", 3)
	_hint_lbl.text = "WASD: Di chuyển · Shift: Chạy nhanh · F: Nói chuyện · T: Đổi giờ · ESC: Menu"
	_hud_layer.add_child(_hint_lbl)

	# Bottom HD Dialogue Box
	_dlg_panel = PanelContainer.new()
	_dlg_panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	_dlg_panel.offset_left = 24
	_dlg_panel.offset_right = -24
	_dlg_panel.offset_top = -78
	_dlg_panel.offset_bottom = -8
	_dlg_panel.visible = false
	var dsb: StyleBoxFlat = StyleBoxFlat.new()
	dsb.bg_color = Color(0.07, 0.06, 0.09, 0.92)
	dsb.border_color = Color(0.88, 0.74, 0.44, 0.95)
	dsb.set_border_width_all(1)
	dsb.set_corner_radius_all(4)
	dsb.content_margin_left = 8
	dsb.content_margin_right = 8
	dsb.content_margin_top = 6
	dsb.content_margin_bottom = 6
	_dlg_panel.add_theme_stylebox_override("panel", dsb)
	_hud_layer.add_child(_dlg_panel)

	var dhbox: HBoxContainer = HBoxContainer.new()
	dhbox.add_theme_constant_override("separation", 8)
	_dlg_panel.add_child(dhbox)

	_dlg_portrait = TextureRect.new()
	_dlg_portrait.custom_minimum_size = Vector2(54, 54)
	_dlg_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_dlg_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_dlg_portrait.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	dhbox.add_child(_dlg_portrait)

	var dvbox: VBoxContainer = VBoxContainer.new()
	dvbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dhbox.add_child(dvbox)

	_dlg_name = Label.new()
	_dlg_name.add_theme_font_size_override("font_size", 9)
	_dlg_name.add_theme_color_override("font_color", Color(1.0, 0.86, 0.50))
	dvbox.add_child(_dlg_name)

	_dlg_text = Label.new()
	_dlg_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_dlg_text.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_dlg_text.add_theme_font_size_override("font_size", 8)
	_dlg_text.add_theme_color_override("font_color", Color(0.95, 0.94, 0.92))
	dvbox.add_child(_dlg_text)

	var cont: Label = Label.new()
	cont.text = "[F / Enter] Tiếp tục"
	cont.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	cont.add_theme_font_size_override("font_size", 7)
	cont.add_theme_color_override("font_color", Color(0.75, 0.72, 0.62))
	dvbox.add_child(cont)

	# ESC Pause Menu Overlay
	_pause_overlay = ColorRect.new()
	_pause_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_pause_overlay.color = Color(0.03, 0.03, 0.05, 0.65)
	_pause_overlay.visible = false
	_hud_layer.add_child(_pause_overlay)

	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	_pause_overlay.add_child(center)

	var ppanel: PanelContainer = PanelContainer.new()
	ppanel.custom_minimum_size = Vector2(230, 0)
	ppanel.add_theme_stylebox_override("panel", dsb)
	center.add_child(ppanel)

	var pv: VBoxContainer = VBoxContainer.new()
	pv.add_theme_constant_override("separation", 5)
	ppanel.add_child(pv)

	var ptitle: Label = Label.new()
	ptitle.text = "MENU · HD-2D 3D PEACEHAVEN"
	ptitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ptitle.add_theme_font_size_override("font_size", 9)
	ptitle.add_theme_color_override("font_color", Color(1.0, 0.88, 0.54))
	pv.add_child(ptitle)

	_add_menu_btn(pv, "Tiếp tục khám phá 3D", func() -> void:
		_set_pause(false)
	)
	_add_menu_btn(pv, "Đổi thời gian trong ngày [T]", func() -> void:
		_cycle_tod()
		_set_pause(false)
	)
	_add_menu_btn(pv, "Chuyển sang bản 2D đầy đủ cốt truyện", func() -> void:
		get_tree().change_scene_to_file("res://scenes/Main.tscn")
	)


func _add_menu_btn(parent: VBoxContainer, text: String, cb: Callable) -> void:
	var btn: Button = Button.new()
	btn.text = text
	btn.add_theme_font_size_override("font_size", 8)
	btn.pressed.connect(cb)
	parent.add_child(btn)


func _set_pause(v: bool) -> void:
	_pause_open = v
	_pause_overlay.visible = v


func _cycle_tod() -> void:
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
	var win_energy: float = 0.45

	if idx == 0: # 15:30 Golden Afternoon (rich Octopath warm light + deep shadows, zero washout!)
		_sun.rotation_degrees = Vector3(-32.0, -38.0, 0.0)
		_sun.light_color = Color(1.0, 0.86, 0.66)
		_sun.light_energy = 1.04
		env.ambient_light_color = Color(0.38, 0.36, 0.44)
		env.ambient_light_energy = 0.36
		env.tonemap_exposure = 0.88
		env.fog_light_color = Color(0.76, 0.66, 0.56)
		env.fog_density = 0.011
		sky_mat.sky_top_color = Color(0.24, 0.44, 0.72)
		sky_mat.sky_horizon_color = Color(0.86, 0.70, 0.52)
		_dof_mat.set_shader_parameter("warmth", 0.05)
		_dof_mat.set_shader_parameter("bloom_strength", 0.14)
		_dof_mat.set_shader_parameter("mote_intensity", 0.36)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(1.03, 0.99, 0.93))
		lantern_energy = 0.45
		win_energy = 0.55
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
		_dof_mat.set_shader_parameter("warmth", 0.0)
		_dof_mat.set_shader_parameter("bloom_strength", 0.10)
		_dof_mat.set_shader_parameter("mote_intensity", 0.20)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(0.98, 1.00, 1.04))
		lantern_energy = 0.12
		win_energy = 0.15
	elif idx == 2: # 18:15 Dramatic Sunset
		_sun.rotation_degrees = Vector3(-18.0, -56.0, 0.0)
		_sun.light_color = Color(1.0, 0.54, 0.30)
		_sun.light_energy = 0.94
		env.ambient_light_color = Color(0.34, 0.24, 0.34)
		env.ambient_light_energy = 0.34
		env.tonemap_exposure = 0.92
		env.fog_light_color = Color(0.78, 0.46, 0.34)
		env.fog_density = 0.014
		sky_mat.sky_top_color = Color(0.20, 0.16, 0.38)
		sky_mat.sky_horizon_color = Color(0.90, 0.44, 0.28)
		_dof_mat.set_shader_parameter("warmth", 0.10)
		_dof_mat.set_shader_parameter("bloom_strength", 0.22)
		_dof_mat.set_shader_parameter("mote_intensity", 0.45)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(1.06, 0.94, 0.88))
		lantern_energy = 1.65
		win_energy = 1.45
	else: # 21:30 Moonlit Lantern Night
		_sun.rotation_degrees = Vector3(-42.0, 28.0, 0.0)
		_sun.light_color = Color(0.44, 0.58, 0.92)
		_sun.light_energy = 0.34
		env.ambient_light_color = Color(0.14, 0.18, 0.32)
		env.ambient_light_energy = 0.34
		env.tonemap_exposure = 0.95
		env.fog_light_color = Color(0.08, 0.12, 0.22)
		env.fog_density = 0.018
		sky_mat.sky_top_color = Color(0.04, 0.06, 0.14)
		sky_mat.sky_horizon_color = Color(0.10, 0.14, 0.26)
		_dof_mat.set_shader_parameter("warmth", -0.04)
		_dof_mat.set_shader_parameter("bloom_strength", 0.28)
		_dof_mat.set_shader_parameter("mote_intensity", 0.58)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(0.90, 0.94, 1.08))
		lantern_energy = 2.60
		win_energy = 2.10

	for ol in _lantern_lights:
		ol.light_energy = lantern_energy
	for wm in _window_mats:
		wm.emission_energy_multiplier = win_energy
	_clock_lbl.text = "%s  |  T: Đổi giờ  |  ESC: Menu" % _tod_names[idx]


func _input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.physical_keycode
		if k == KEY_ESCAPE:
			if _dlg_active:
				_close_dialogue()
			else:
				_set_pause(not _pause_open)
			get_viewport().set_input_as_handled()
			return
		if (k == KEY_T or k == KEY_F5) and not _pause_open:
			_cycle_tod()
			get_viewport().set_input_as_handled()
			return
		if _dlg_active and (k == KEY_F or k == KEY_ENTER or k == KEY_SPACE):
			_advance_dialogue()
			get_viewport().set_input_as_handled()
			return
		if not _pause_open and not _dlg_active and k == KEY_F:
			var near: Dictionary = _find_nearest_npc()
			if not near.is_empty():
				_open_dialogue(near)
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


func _open_dialogue(npc: Dictionary) -> void:
	_dlg_active = true
	_dlg_speaker = npc["name"]
	var raw_lines: Array = npc["lines"]
	_dlg_lines = []
	for l in raw_lines:
		_dlg_lines.append(String(l))
	_dlg_idx = 0
	var ppath: String = npc["portrait"]
	if ppath != "" and ResourceLoader.exists(ppath):
		_dlg_portrait.texture = load(ppath)
		_dlg_portrait.visible = true
	else:
		_dlg_portrait.visible = false
	_dlg_name.text = _dlg_speaker
	_dlg_text.text = _dlg_lines[0] if _dlg_lines.size() > 0 else ""
	_dlg_panel.visible = true
	_hint_lbl.visible = false


func _advance_dialogue() -> void:
	_dlg_idx += 1
	if _dlg_idx >= _dlg_lines.size():
		_close_dialogue()
	else:
		_dlg_text.text = _dlg_lines[_dlg_idx]


func _close_dialogue() -> void:
	_dlg_active = false
	_dlg_panel.visible = false
	_hint_lbl.visible = true


func _physics_process(delta: float) -> void:
	_time_acc += delta
	if _forge_light != null:
		_forge_light.light_energy = 2.2 + sin(_time_acc * 11.0) * 0.35 + cos(_time_acc * 17.0) * 0.2
	if _fountain_jet != null:
		_fountain_jet.scale.y = 0.92 + sin(_time_acc * 7.5) * 0.14

	if not _pause_open and not _dlg_active:
		_update_player(delta)
	else:
		_p_moving = false
		_update_player_anim(delta)

	_update_npcs(delta)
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
	# Sheet order: 0:S (+z), 1:SW, 2:W (-x), 3:NW, 4:N (-z), 5:NE, 6:E (+x), 7:SE
	var ang: float = atan2(v.y, v.x) # 0=+x (E), PI/2=+z (S), PI=-x (W), -PI/2=-z (N)
	var deg: float = rad_to_deg(ang)
	if deg < 0.0:
		deg += 360.0
	# Map 90deg -> 0 (S), 135 -> 1 (SW), 180 -> 2 (W), 225 -> 3 (NW), 270 -> 4 (N), 315 -> 5 (NE), 0 -> 6 (E), 45 -> 7 (SE)
	var shifted: float = fmod(deg - 90.0 + 360.0, 360.0)
	return int(round(shifted / 45.0)) % 8


func _update_player_anim(delta: float) -> void:
	var fps: float = 17.0 if (_p_moving and _p_sprinting) else (12.0 if _p_moving else 7.0)
	_p_anim_t += delta * fps
	var col: int = int(floor(_p_anim_t)) % 12
	var row: int = (_p_dir_idx + 8) if _p_moving else _p_dir_idx
	_player_spr.frame_coords = Vector2i(col, row)
	# Subtle forward sprint lean
	var lean_z: float = 0.0
	if _p_moving and _p_sprinting:
		if _p_dir_idx in [1, 2, 3]:
			lean_z = 6.0
		elif _p_dir_idx in [5, 6, 7]:
			lean_z = -6.0
	_player_spr.rotation_degrees.z = lerpf(_player_spr.rotation_degrees.z, lean_z, clampf(delta * 14.0, 0.0, 1.0))


func _update_npcs(delta: float) -> void:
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

	if not _dlg_active:
		if not near.is_empty():
			var nm: String = near["name"]
			_hint_lbl.text = "[F] Nói chuyện với %s  ·  T: Đổi giờ  ·  ESC: Menu" % nm
		else:
			_hint_lbl.text = "WASD: Di chuyển · Shift: Chạy nhanh · F: Nói chuyện · T: Đổi giờ · ESC: Menu"


func _update_camera(delta: float) -> void:
	var desired: Vector3 = Vector3(
		clampf(_player.position.x * 0.65, -5.5, 5.5),
		_player.position.y + 0.80,
		clampf(_player.position.z * 0.62, -5.5, 3.4)
	)
	_cam_target = _cam_target.lerp(desired, clampf(delta * 5.0, 0.0, 1.0))
	_cam.position = _cam_target + Vector3(0.0, 6.2, 14.8)
	_cam.look_at(_cam_target + Vector3(0.0, 1.45, -2.4), Vector3.UP)
