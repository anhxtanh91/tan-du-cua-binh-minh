extends Node3D
## Mở đầu · Phế Tích Battlefield Dưới Chân Tháp Nhật Thực (500 năm trước) — TRUE 3D HD-2D
## Triển khai trọn vẹn Prologue trong không gian 3D thật (Godot 4.3 GL Compatibility / WebGL2):
## - Chiến trường đá bazan vỡ 3D, 6 cột đá cao chọc trần gắn đuốc lửa cháy bập bùng, mỏm đá Aelion (trái),
##   vòm cột vỡ Thrain (phải), Khe Nứt Balance phát sáng, Tháp Black Tower & Nhật thực đỏ tím hậu cảnh
## - Cutscene mở màn anime (cs01, cs02) -> Cutscene in-engine 3D (Aelion bắn tên -> Thrain dậm búa -> ??? hô xung trận)
## - Chiến đấu 3D thời gian thực: Đợt 1 (4 Quỷ Tro) -> Đợt 2 (2 Quỷ Khiên Sắt) -> Boss Quỷ Vương Malakor (f01..f24)
##   với vệt chém ánh sáng HD-2D, lóe starburst & tia lửa va chạm theo phong cách Star Ocean 2R / Octopath
## - Kết thúc: Hạ Boss Malakor -> Boss sáng rực lên rồi vỡ tung thành mảnh pha lê phát sáng -> Tiên & Người Lùn hét lên
##   -> tất cả trắng xoá -> cắt sang Quảng Trường Làng Peacehaven 3D!

const HUD_SCRIPT: GDScript = preload("res://scripts/hud.gd")

# Scene / stage state
# 0=opening cutscene, 1=wave1 (thralls), 2=wave2 (iron guards), 3=boss Malakor, 5=boss explosion finale
var _stage: int = 0
var _cinematic_lock: bool = true
var _time_acc: float = 0.0

# Core 3D nodes
var _world_env: WorldEnvironment
var _sun: DirectionalLight3D
var _cam: Camera3D
var _cam_target: Vector3 = Vector3(0.0, 1.0, 1.5)
var _cam_offset: Vector3 = Vector3(0.0, 5.2, 13.8)
var _cam_look_add: Vector3 = Vector3(0.0, 1.75, -2.4)
var _shake_amp: float = 0.0
var _shake_t: float = 0.0

var _dof_mat: ShaderMaterial
var _hud: CanvasLayer
var _fx_layer: CanvasLayer
var _fade_rect: ColorRect
var _flash_rect: ColorRect
var _bar_top: ColorRect
var _bar_bot: ColorRect

# Rift, torches & lighting
var _rift_lights: Array[OmniLight3D] = []
var _torch_lights: Array[OmniLight3D] = []
var _torch_flames: Array[Sprite3D] = []
var _torch_halos: Array[Sprite3D] = []
var _torch_tops: Array[Vector3] = []
var _ember_cd: float = 0.0
var _chest_light: OmniLight3D

# Audio
var _sfx: Dictionary = {}
var _drone: AudioStreamPlayer
var _heart: AudioStreamPlayer
var _drip: AudioStreamPlayer

# Player (???) 3D state — uncursed, no Q/E skills yet
var _player: CharacterBody3D
var _player_spr: Sprite3D
var _kael_walk_tex: Texture2D
var _kael_act_tex: Texture2D
var _thrall_walk_tex: Texture2D
var _thrall_combat_tex: Texture2D
var _guard_walk_tex: Texture2D
var _guard_combat_tex: Texture2D
var _arrow_tex: Texture2D
var _torch_flame_tex: Texture2D
var _fire_halo_tex: Texture2D
var _slash_hero_tex: Texture2D
var _slash_crimson_tex: Texture2D
var _slash_void_tex: Texture2D
var _hit_starburst_tex: Texture2D
var _slash_t: float = 0.0
var _strike_dir := 0
var _diagonal_tex: Texture2D
var _slash_row: int = 1
var _p_face_left: bool = false
var _p_hp: float = 120.0
var _p_max_hp: float = 120.0
var _p_st: float = 100.0
var _p_max_st: float = 100.0
var _p_dir_idx: int = 4 # Facing North (toward Malakor)
var _p_facing_vec: Vector2 = Vector2(0.0, -1.0)
var _p_anim_t: float = 0.0
var _p_moving: bool = false
var _p_sprinting: bool = false
var _p_atk_cd: float = 0.0
var _p_combo: int = 0
var _p_combo_reset: float = 0.0
var _p_dash_t: float = 0.0
var _p_dash_cd: float = 0.0
var _p_dash_dir: Vector2 = Vector2.ZERO
var _p_parry_t: float = 0.0
var _p_guarding: bool = false
var _p_hurt_t: float = 0.0
var _p_move_mult: float = 1.0
var _ghost_cd: float = 0.0

# Allies (Aelion & Thrain)
var _aelion_node: Node3D
var _aelion_spr: Sprite3D
var _aelion_idle: Array[Texture2D] = []
var _aelion_shoot: Array[Texture2D] = []
var _aelion_shooting: bool = false
var _aelion_cd: float = 2.0

var _thrain_node: Node3D
var _thrain_spr: Sprite3D
var _thrain_idle: Array[Texture2D] = []
var _thrain_slam: Array[Texture2D] = []
var _thrain_home: Vector3 = Vector3(1.0, 0.0, -0.9) # đứng sát lũ Quỷ Tro ngay từ đầu (người dùng yêu cầu v0.93)
var _thrain_busy: bool = false
var _thrain_cd: float = 1.6

# Boss Malakor
var _malakor_node: Node3D
var _malakor_spr: Sprite3D
var _malakor_tex: Array[Texture2D] = []
var _m_hp: float = 480.0
var _m_max_hp: float = 480.0
var _m_state: String = "dormant" # dormant, chase, windup_slash, slash, windup_charge, charge, windup_slam, slam, recover, explode
var _m_st_t: float = 0.0
var _m_hurt_t: float = 0.0
var _m_slam_cd: float = 5.5
var _m_charge_cd: float = 4.2
var _m_charge_dir: Vector3 = Vector3.ZERO
var _m_anim_t: float = 0.0

# Active enemies & 3D FX arrays
var _enemies: Array[Dictionary] = []
var _projectiles: Array[Dictionary] = []
var _rings: Array[Dictionary] = []
var _ghosts: Array[Dictionary] = []
var _slashes: Array[Dictionary] = []
var _bursts: Array[Dictionary] = []
var _sparks: Array[Dictionary] = []
var _embers: Array[Dictionary] = []
var _shards: Array[Dictionary] = []
var _wave_transitioning: bool = false


func is_hd2d_prologue() -> bool:
	return true


func _ready() -> void:
	# Direct web playtest starts a temporary run and never writes the campaign file.
	print("BOOT")
	var atlas_demo:="--atlas" in OS.get_cmdline_user_args()
	var spring_demo:=false
	var ravine_demo:=false
	var bridge_demo:=false
	var creek_demo:=false
	var dusk_demo:=false
	var patrol_demo:="--patrol" in OS.get_cmdline_user_args()
	var demo := "--south" in OS.get_cmdline_user_args()
	var camp_demo := "--camp" in OS.get_cmdline_user_args()
	var gate_demo := "--gate" in OS.get_cmdline_user_args()
	var angler := "--haldor" in OS.get_cmdline_user_args()
	var bees := "--orin" in OS.get_cmdline_user_args()
	if OS.has_feature("web"):
		demo = str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&").has("chapter=2")
		bees = str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&").has("quest=orin")
		angler = str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&").has("quest=haldor")
		gate_demo = str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&").has("gate=south")
		camp_demo = str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&").has("gate=camp")
		var query=str(JavaScriptBridge.get_interface("window").location.search).trim_prefix("?").split("&")
		atlas_demo=query.has("world=atlas")
		dusk_demo=query.has("time=night")
		spring_demo=query.has("gate=spring")
		ravine_demo=query.has("gate=ravine")
		bridge_demo=query.has("gate=bridge")
		creek_demo=query.has("gate=creek")
		patrol_demo=query.has("gate=patrol")
	demo = bridge_demo or ravine_demo or spring_demo or creek_demo or atlas_demo or patrol_demo or demo or bees or angler or gate_demo or camp_demo
	print("PREVIEW ",demo)
	if demo:
		SaveManager.set_flag("south_demo", true)
		SaveManager.set_quest("MQ_01_ROTTING_PRAYER","COMPLETED")
		SaveManager.set_stage("MQ_01_ROTTING_PRAYER",8)
		SaveManager.set_quest("MQ_02_BLIND_LIGHTHOUSE","ACTIVE")
		SaveManager.s("kael_status/assumed_name","KAEL")
		SaveManager.s("hd2d/zone","village")
		SaveManager.s("hd2d/pos",[-7,.05,19.8] if angler else ([34,.05,27.5] if bees else [0,.05,17]))
		if spring_demo: SaveManager.s("hd2d/pos",[-24,.05,24.5])
		if ravine_demo:
			SaveManager.s("hd2d/zone","woods")
			var crossing=preload("res://scripts/hd2d/woods_big.gd")
			var at:Vector2=crossing._find_bridges({"main":crossing.smooth(crossing.PATHS.main,.4)},crossing.smooth(crossing.STREAM,.8))[0].pos
			SaveManager.s("hd2d/pos",[at.x,.12,at.y])
		if creek_demo: SaveManager.s("hd2d/pos",[-9.5,.05,42.6])
		if gate_demo: SaveManager.s("hd2d/pos",[11,.05,42.3])
		if camp_demo:
			SaveManager.s("hd2d/zone","camp")
			SaveManager.s("hd2d/pos",[6.7,.05,-.85])
		if atlas_demo or patrol_demo or bridge_demo:
			SaveManager.s("hd2d/zone","south")
			SaveManager.s("hd2d/south",[190,131,12,150] if atlas_demo else ([15,-104,1,150] if bridge_demo else [42,-81,1,150]))
			if atlas_demo:
				SaveManager.set_stage("MQ_02_BLIND_LIGHTHOUSE",4)
				SaveManager.set_quest("MQ_02_BLIND_LIGHTHOUSE","COMPLETED")
		SaveManager.s("hd2d/minutes",1380 if dusk_demo else 750)
		SaveManager.set_flag("hd2d_resume",true)
		SaveManager.set_flag("mq01_outcome", "SPARED_LYRA_SECRET")
		process_mode=Node.PROCESS_MODE_DISABLED
		get_tree().call_deferred("change_scene_to_file", "res://scenes/HD2D_Peacehaven.tscn")
		return
	SaveManager.set_quest("MQ_00_PROLOGUE_WAR", "ACTIVE")
	SaveManager.s("kael_status/assumed_name", "???")
	_load_textures()
	_build_audio()
	_build_environment_and_lights()
	_build_battlefield_3d()
	_build_player()
	_build_allies_and_malakor()
	_build_camera()
	_build_hud_and_overlays()
	var badge := CanvasLayer.new()
	badge.layer = 110
	add_child(badge)
	var tag := Label.new()
	tag.text = "OPEN WORLD  •  1.54"
	tag.position = Vector2(18, 12)
	tag.modulate = Color("ffe3a6")
	tag.add_theme_constant_override("outline_size", 5)
	badge.add_child(tag)
	var fade := create_tween()
	fade.tween_interval(10.0)
	fade.tween_property(tag, "modulate:a", 0.0, 1.0)
	fade.tween_callback(badge.queue_free)
	_run_opening_sequence()


func _load_textures() -> void:
	_kael_walk_tex = load("res://assets/anim8/kael.png")
	_diagonal_tex = preload("res://scripts/hd2d/kael_diagonal.gd").build(_kael_walk_tex)
	_kael_act_tex = load("res://assets/hd2d/kael_actions.png")
	_thrall_walk_tex = load("res://assets/anim8/thrall.png")
	_thrall_combat_tex = load("res://assets/hd2d/thrall_combat.png")
	_guard_walk_tex = load("res://assets/anim8/iron_guard.png")
	_guard_combat_tex = load("res://assets/hd2d/guard_combat.png")
	_arrow_tex = load("res://assets/hd2d/arrow_light.png")
	_torch_flame_tex = load("res://assets/hd2d/fx/torch_flame_px.png")  # tools/gen_flame_sheet.py
	_fire_halo_tex = load("res://assets/hd2d/fire_halo.png")
	_slash_hero_tex = load("res://assets/hd2d/slash_hero.png")
	_slash_crimson_tex = load("res://assets/hd2d/slash_crimson.png")
	_slash_void_tex = load("res://assets/hd2d/slash_void.png")
	_hit_starburst_tex = load("res://assets/hd2d/hit_starburst.png")
	for i in range(4):
		var pa: String = "res://assets/allies/aelion_idle_%d.png" % i
		var pas: String = "res://assets/allies/aelion_shoot_%d.png" % i
		var pt: String = "res://assets/allies/thrain_idle_%d.png" % i
		var pts: String = "res://assets/allies/thrain_slam_%d.png" % i
		if ResourceLoader.exists(pa):
			_aelion_idle.append(load(pa))
		if ResourceLoader.exists(pas):
			_aelion_shoot.append(load(pas))
		if ResourceLoader.exists(pt):
			_thrain_idle.append(load(pt))
		if ResourceLoader.exists(pts):
			_thrain_slam.append(load(pts))
	# Malakor HD frames f01..f24 (index 0..23)
	for i in range(1, 25):
		var pm: String = "res://assets/boss_hd/f%02d.png" % i
		if ResourceLoader.exists(pm):
			_malakor_tex.append(load(pm))


func _make_audio(path: String, db: float, loop: bool = false) -> AudioStreamPlayer:
	var p: AudioStreamPlayer = AudioStreamPlayer.new()
	if ResourceLoader.exists(path):
		var st: AudioStreamWAV = load(path)
		if loop and st != null:
			st = st.duplicate() as AudioStreamWAV
			st.loop_mode = AudioStreamWAV.LOOP_FORWARD
			st.loop_begin = 0
			st.loop_end = int(st.data.size() / 2)
		p.stream = st
	p.volume_db = db
	add_child(p)
	return p


func _build_audio() -> void:
	_drip = _make_audio("res://assets/audio/drip.wav", -2.0)
	_drone = _make_audio("res://assets/audio/prologue_drone.wav", -8.0, true)
	_heart = _make_audio("res://assets/audio/prologue_heart.wav", -6.0, true)
	for k in ["horn", "clang", "hiss", "glitch"]:
		_sfx[k] = _make_audio("res://assets/audio/prologue_%s.wav" % k, -4.0)


func _play_sfx(k: String, db: float = -4.0, pitch: float = 1.0) -> void:
	if not _sfx.has(k):
		return
	var p: AudioStreamPlayer = _sfx[k]
	if p.stream == null:
		return
	p.volume_db = db
	p.pitch_scale = pitch
	p.play()


func _make_mat(tex_path: String, uv_scale: Vector3 = Vector3(1, 1, 1), roughness: float = 0.90, tint: Color = Color.WHITE) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	if ResourceLoader.exists(tex_path):
		mat.albedo_texture = load(tex_path)
	mat.albedo_color = tint
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	mat.uv1_scale = uv_scale
	mat.roughness = roughness
	return mat


func _build_environment_and_lights() -> void:
	_world_env = WorldEnvironment.new()
	var env: Environment = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky: Sky = Sky.new()
	var sky_mat: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	# Ominous Crimson-Violet Eclipse Sky
	sky_mat.sky_top_color = Color(0.10, 0.05, 0.14)
	sky_mat.sky_horizon_color = Color(0.54, 0.20, 0.18)
	sky_mat.ground_horizon_color = Color(0.32, 0.12, 0.14)
	sky_mat.ground_bottom_color = Color(0.08, 0.04, 0.07)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.46, 0.28, 0.34)
	env.ambient_light_energy = 0.42
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.92
	env.glow_enabled = false
	env.fog_enabled = true
	env.fog_light_color = Color(0.42, 0.16, 0.22)
	env.fog_density = 0.011
	_world_env.environment = env
	add_child(_world_env)

	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = not MobilePad.active
	_sun.shadow_blur = 1.6
	_sun.shadow_bias = 0.04
	_sun.directional_shadow_max_distance = 28.0
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	_sun.light_color = Color(1.0, 0.62, 0.46)
	_sun.light_energy = 1.02
	_sun.rotation_degrees = Vector3(-32.0, -28.0, 0.0)
	add_child(_sun)


func _add_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, with_collider: bool = true, shadow: bool = true) -> MeshInstance3D:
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


func _add_prop_3d(parent: Node3D, tex_path: String, pos: Vector3, px_size: float, shadow: bool = true, tint: Color = Color.WHITE) -> Sprite3D:
	if not ResourceLoader.exists(tex_path):
		return null
	var tex: Texture2D = load(tex_path)
	var sp: Sprite3D = Sprite3D.new()
	sp.texture = tex
	sp.pixel_size = px_size
	sp.offset = Vector2(0.0, float(tex.get_height()) * 0.48)
	sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	sp.shaded = true
	sp.modulate = tint
	sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	sp.position = pos
	parent.add_child(sp)
	return sp


func _build_battlefield_3d() -> void:
	var geo: Node3D = Node3D.new()
	geo.name = "Battlefield3D"
	add_child(geo)

	var mat_floor: StandardMaterial3D = _make_mat("res://assets/hd2d/cobble.png", Vector3(11.0, 9.0, 1.0), 0.92, Color(0.42, 0.34, 0.36))
	var mat_outer: StandardMaterial3D = _make_mat("res://assets/env/ground_void.png", Vector3(18.0, 14.0, 1.0), 0.96, Color(0.32, 0.22, 0.26))
	var mat_basalt: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(3.0, 1.2, 1.0), 0.94, Color(0.34, 0.28, 0.32))
	for rock in [mat_floor, mat_outer, mat_basalt]:
		preload("res://scripts/hd2d/ch1_builders.gd").surface_detail(rock, 0.42)
	var mat_obsidian: StandardMaterial3D = StandardMaterial3D.new()
	mat_obsidian.albedo_color = Color(0.10, 0.07, 0.13)
	mat_obsidian.roughness = 0.72

	# Outer volcanic void abyss floor
	_add_box(geo, Vector3(0.0, -0.55, -4.0), Vector3(64.0, 0.5, 52.0), mat_outer, true, false)

	# Main Shattered Basalt Battle Arena (y = 0.0)
	_add_box(geo, Vector3(0.0, -0.25, 0.0), Vector3(18.5, 0.5, 13.0), mat_floor, true, true)

	# Invisible arena boundary walls
	_add_box(geo, Vector3(-8.8, 1.5, 0.0), Vector3(0.6, 4.0, 14.0), mat_basalt, true, false).visible = false
	_add_box(geo, Vector3(8.8, 1.5, 0.0), Vector3(0.6, 4.0, 14.0), mat_basalt, true, false).visible = false
	_add_box(geo, Vector3(0.0, 1.5, 6.0), Vector3(19.0, 4.0, 0.6), mat_basalt, true, false).visible = false
	_add_box(geo, Vector3(0.0, 1.5, -5.8), Vector3(19.0, 4.0, 0.6), mat_basalt, true, false).visible = false

	# Left Elevated Rock Outcrop for Aelion (y = 0.75)
	_add_box(geo, Vector3(-5.8, 0.35, -0.8), Vector3(2.8, 0.72, 2.6), mat_basalt, true, true)
	_add_box(geo, Vector3(-6.2, 0.18, 0.7), Vector3(2.0, 0.36, 1.4), mat_basalt, true, true)

	# Right Broken Stone Archway where Thrain holds the line
	_add_box(geo, Vector3(4.9, 1.4, -1.6), Vector3(0.85, 2.8, 0.85), mat_basalt, true, true)
	_add_box(geo, Vector3(7.1, 1.1, -1.6), Vector3(0.85, 2.2, 0.85), mat_basalt, true, true)
	_add_box(geo, Vector3(5.6, 2.75, -1.6), Vector3(2.2, 0.45, 0.95), mat_basalt, false, true)

	# Towering Ceiling-High Basalt Columns ("cột cao chọc trần") with Burning Wall-Mounted Torches!
	var mat_col: StandardMaterial3D = _make_mat("res://assets/hd2d/wall_stone.png", Vector3(1.5, 6.5, 1.0), 0.92, Color(0.38, 0.30, 0.34))
	var mat_iron: StandardMaterial3D = StandardMaterial3D.new()
	mat_iron.albedo_color = Color(0.14, 0.12, 0.16)
	mat_iron.metallic = 0.65
	mat_iron.roughness = 0.50
	var col_specs: Array[Array] = [
		[Vector3(-7.6, 0.0, -4.8), Vector3(0.0, 0.0, 0.72)],
		[Vector3(-3.8, 0.0, -5.2), Vector3(0.0, 0.0, 0.72)],
		[Vector3(3.8, 0.0, -5.2), Vector3(0.0, 0.0, 0.72)],
		[Vector3(7.6, 0.0, -4.8), Vector3(0.0, 0.0, 0.72)],
		[Vector3(-8.2, 0.0, 2.8), Vector3(0.72, 0.0, 0.15)],
		[Vector3(8.2, 0.0, 2.8), Vector3(-0.72, 0.0, 0.15)],
	]
	for cs in col_specs:
		var cpos: Vector3 = cs[0]
		var toff: Vector3 = cs[1]
		_build_tall_torch_column(geo, cpos, toff, mat_col, mat_basalt, mat_iron)

	# Organic Animated 3D BALANCE RIFT Fissure (replaces flat neon-purple boxes, positioned cleanly clear of Aelion's platform!)
	var rift_quad: MeshInstance3D = MeshInstance3D.new()
	var rq: QuadMesh = QuadMesh.new()
	rq.size = Vector2(7.6, 2.35)
	rift_quad.mesh = rq
	var rift_shader_mat: ShaderMaterial = ShaderMaterial.new()
	rift_shader_mat.shader = load("res://shaders/hd2d_rift.gdshader")
	rift_shader_mat.set_shader_parameter("rift_tex", load("res://assets/hd2d/rift_fissure.png"))
	rift_shader_mat.set_shader_parameter("pulse_speed", 2.4)
	rift_shader_mat.set_shader_parameter("glow_strength", 1.15)
	rift_quad.material_override = rift_shader_mat
	rift_quad.position = Vector3(-1.35, 0.025, -1.55)
	rift_quad.rotation_degrees = Vector3(-90.0, -24.0, 0.0)
	rift_quad.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	geo.add_child(rift_quad)

	# Warm crimson/violet rift & hero accent OmniLights
	var lspecs: Array[Array] = [
		[Vector3(-5.8, 2.2, -0.6), Color(1.0, 0.88, 0.48), 1.6, 6.0], # Aelion golden light
		[Vector3(5.8, 2.0, -0.4), Color(1.0, 0.52, 0.22), 1.6, 6.0],  # Thrain forge-ember light
		[Vector3(-1.8, 0.7, -1.6), Color(0.68, 0.22, 0.85), 1.35, 6.0], # Subtle Rift underglow
		[Vector3(0.0, 2.2, -2.8), Color(0.75, 0.30, 1.0), 1.65, 7.5],  # Malakor dark aura
	]
	for ls in lspecs:
		var ol: OmniLight3D = OmniLight3D.new()
		ol.position = ls[0]
		ol.light_color = ls[1]
		ol.light_energy = ls[2]
		ol.omni_range = ls[3]
		geo.add_child(ol)
		_rift_lights.append(ol)

	# FOREGROUND 3D SHATTERED BASALT RUINS (Octopath 3D parallax + bokeh!)
	_add_box(geo, Vector3(-6.4, 0.55, 7.2), Vector3(5.6, 1.5, 1.1), mat_obsidian, false, false)
	_add_box(geo, Vector3(6.6, 0.50, 7.2), Vector3(5.2, 1.4, 1.1), mat_obsidian, false, false)
	_add_box(geo, Vector3(-4.2, 1.4, 7.3), Vector3(1.1, 0.7, 0.9), mat_obsidian, false, false)
	_add_box(geo, Vector3(4.4, 1.3, 7.3), Vector3(1.2, 0.6, 0.9), mat_obsidian, false, false)

	# BACKGROUND: TOWERING 3D BLACK TOWER, DARK SPIRES & CRIMSON ECLIPSE SUN!
	_build_eclipse_tower_backdrop(geo, mat_obsidian)


func _build_tall_torch_column(parent: Node3D, pos: Vector3, torch_off: Vector3, mat_col: Material, mat_trim: Material, mat_iron: Material) -> void:
	var col_root: Node3D = Node3D.new()
	col_root.position = pos
	parent.add_child(col_root)

	# Carved stone plinth base + towering 14.5m column soaring past top of screen ("cột cao chọc trần")
	_add_box(col_root, Vector3(0.0, 0.35, 0.0), Vector3(1.42, 0.70, 1.42), mat_trim, true, true)
	_add_box(col_root, Vector3(0.0, 7.6, 0.0), Vector3(1.06, 14.5, 1.06), mat_col, true, true)
	# Decorative carved masonry collar rings along the tall column
	_add_box(col_root, Vector3(0.0, 2.35, 0.0), Vector3(1.24, 0.28, 1.24), mat_trim, false, false)
	_add_box(col_root, Vector3(0.0, 5.25, 0.0), Vector3(1.24, 0.30, 1.24), mat_trim, false, false)

	# Wall-mounted wrought-iron torch sconce + glowing coal brazier at y = 2.85m
	var t_base: Vector3 = Vector3(torch_off.x, 2.85, torch_off.z)
	_add_box(col_root, t_base * Vector3(0.62, 1.0, 0.62), Vector3(0.24, 0.14, 0.44), mat_iron, false, false)
	_add_box(col_root, t_base + Vector3(0.0, 0.12, 0.0), Vector3(0.18, 0.42, 0.18), mat_iron, false, false)
	_add_box(col_root, t_base + Vector3(0.0, 0.36, 0.0), Vector3(0.36, 0.18, 0.36), mat_iron, false, false)

	# Glowing orange coal core inside brazier
	var coal_mat: StandardMaterial3D = StandardMaterial3D.new()
	coal_mat.albedo_color = Color(1.0, 0.45, 0.12)
	coal_mat.emission_enabled = true
	coal_mat.emission = Color(1.0, 0.42, 0.10)
	coal_mat.emission_energy_multiplier = 2.2
	_add_box(col_root, t_base + Vector3(0.0, 0.46, 0.0), Vector3(0.26, 0.10, 0.26), coal_mat, false, false)

	# Animated flickering 8-frame volumetric dancing fire Sprite3D ("đuốc lửa cháy bập bùng")
	var flame_pos: Vector3 = t_base + Vector3(0.0, 0.48, 0.0)
	var fl: Sprite3D = Sprite3D.new()
	fl.texture = _torch_flame_tex
	fl.hframes = 8
	fl.vframes = 1
	fl.frame = randi() % 8
	fl.pixel_size = 0.024
	fl.offset = Vector2(0.0, 26.0)
	fl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	fl.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	fl.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	fl.shaded = false
	fl.render_priority = 3
	fl.modulate = Color(1.2, 1.12, 1.0, 1.0)
	fl.position = flame_pos
	col_root.add_child(fl)
	_torch_flames.append(fl)

	# Soft warm radial fire glow halo behind the dancing flame
	var halo: Sprite3D = Sprite3D.new()
	halo.texture = _fire_halo_tex
	halo.pixel_size = 0.0145
	halo.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	halo.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	halo.shaded = false
	halo.render_priority = 2
	halo.modulate = Color(1.0, 0.65, 0.24, 0.48)
	halo.position = flame_pos + Vector3(0.0, 0.58, 0.04)
	col_root.add_child(halo)
	_torch_halos.append(halo)

	# Warm flickering firelight illuminating the column & floor
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.52, 0.16)
	ol.light_energy = 1.95
	ol.omni_range = 8.4
	ol.omni_attenuation = 1.25
	ol.position = flame_pos + Vector3(0.0, 0.65, 0.28)
	col_root.add_child(ol)
	_torch_lights.append(ol)
	_torch_tops.append(pos + flame_pos + Vector3(0.0, 0.72, 0.0))


func _build_eclipse_tower_backdrop(parent: Node3D, mat_obs: Material) -> void:
	# Distant jagged volcanic mountain silhouettes
	var m_tex: Texture2D = load("res://assets/hd2d/mountain_backdrop.png")
	if m_tex != null:
		for mx in [-24.0, 0.0, 24.0]:
			var ms: Sprite3D = Sprite3D.new()
			ms.texture = m_tex
			ms.pixel_size = 0.075
			ms.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			ms.shaded = false
			ms.modulate = Color(0.24, 0.12, 0.18)
			ms.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
			ms.position = Vector3(mx, 6.4, -25.0)
			parent.add_child(ms)

	# Central 3D Ruined Black Tower Bastion with twin gothic horns framing the Eclipse above
	_add_box(parent, Vector3(0.0, 2.3, -18.5), Vector3(3.2, 5.2, 2.8), mat_obs, false, false)
	_add_box(parent, Vector3(-1.35, 5.3, -18.5), Vector3(0.62, 1.35, 0.72), mat_obs, false, false)
	_add_box(parent, Vector3(1.35, 5.3, -18.5), Vector3(0.62, 1.35, 0.72), mat_obs, false, false)
	for hx in [-1.35, 1.35]:
		var spire: MeshInstance3D = MeshInstance3D.new()
		var scyl: CylinderMesh = CylinderMesh.new()
		scyl.top_radius = 0.05
		scyl.bottom_radius = 0.42
		scyl.height = 1.6
		scyl.radial_segments = 6
		spire.mesh = scyl
		spire.material_override = mat_obs
		spire.position = Vector3(hx, 6.75, -18.5)
		parent.add_child(spire)

	# Flanking gothic spires
	_add_prop_3d(parent, "res://assets/world/tower_dark.png", Vector3(-9.2, 0.0, -16.0), 0.082, false, Color(0.62, 0.38, 0.48))
	_add_prop_3d(parent, "res://assets/world/dark_spire.png", Vector3(9.4, 0.0, -16.2), 0.090, false, Color(0.64, 0.40, 0.50))

	# Authentic Solar Eclipse (Nhật Thực Mặt Trời Đen) hovering unobstructed above the Black Tower
	if ResourceLoader.exists("res://assets/hd2d/eclipse_corona.png"):
		var ecl: Sprite3D = Sprite3D.new()
		ecl.texture = load("res://assets/hd2d/eclipse_corona.png")
		ecl.pixel_size = 0.0155
		ecl.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
		ecl.shaded = false
		ecl.transparent = true
		ecl.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
		ecl.render_priority = -5
		ecl.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		ecl.position = Vector3(0.0, 7.65, -21.5)
		parent.add_child(ecl)


func _build_player() -> void:
	_player = CharacterBody3D.new()
	_player.name = "Protagonist3D"
	_player.position = Vector3(0.0, 0.05, 3.2)

	var cs: CollisionShape3D = CollisionShape3D.new()
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.32
	cap.height = 1.25
	cs.shape = cap
	cs.position = Vector3(0.0, 0.625, 0.0)
	_player.add_child(cs)

	_player_spr = Sprite3D.new()
	_player_spr.texture = _kael_walk_tex
	_player_spr.hframes = 12
	_player_spr.vframes = 16
	_player_spr.frame_coords = Vector2i(0, 4)
	_player_spr.pixel_size = 0.027
	_player_spr.offset = Vector2(0.0, 28.0)
	_player_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_player_spr.shaded = true
	_player_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_player_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_player.add_child(_player_spr)

	add_child(_player)


func _build_allies_and_malakor() -> void:
	# 1. Aelion (Elf Archer standing on the elevated left rock outcrop)
	_aelion_node = Node3D.new()
	_aelion_node.position = Vector3(-5.8, 0.72, -0.8)
	add_child(_aelion_node)
	_aelion_spr = Sprite3D.new()
	if _aelion_idle.size() > 0:
		_aelion_spr.texture = _aelion_idle[0]
	_aelion_spr.pixel_size = 0.028
	_aelion_spr.offset = Vector2(0.0, 28.0)
	_aelion_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_aelion_spr.shaded = true
	_aelion_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_aelion_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_aelion_node.add_child(_aelion_spr)

	# 2. Thrain (Dwarf Warhammer Warrior holding the right stone archway)
	_thrain_node = Node3D.new()
	_thrain_node.position = _thrain_home
	add_child(_thrain_node)
	_thrain_spr = Sprite3D.new()
	if _thrain_idle.size() > 0:
		_thrain_spr.texture = _thrain_idle[0]
	_thrain_spr.pixel_size = 0.027
	_thrain_spr.offset = Vector2(0.0, 28.0)
	_thrain_spr.flip_h = true
	_thrain_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_thrain_spr.shaded = true
	_thrain_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_thrain_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_thrain_node.add_child(_thrain_spr)

	# 3. Demon Lord Malakor (Towering 3D Boss Sprite in center-north)
	_malakor_node = Node3D.new()
	_malakor_node.position = Vector3(0.0, 0.0, -2.6)
	add_child(_malakor_node)
	_malakor_spr = Sprite3D.new()
	if _malakor_tex.size() > 0:
		_malakor_spr.texture = _malakor_tex[0]
	_malakor_spr.pixel_size = 0.038
	_malakor_spr.offset = Vector2(0.0, 34.0)
	_malakor_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_malakor_spr.shaded = true
	_malakor_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_malakor_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_malakor_node.add_child(_malakor_spr)

	_chest_light = OmniLight3D.new()
	_chest_light.light_color = Color(1.0, 0.96, 0.88)
	_chest_light.light_energy = 0.0
	_chest_light.omni_range = 16.0
	_chest_light.position = Vector3(0.0, 1.6, 0.6)
	_malakor_node.add_child(_chest_light)

	_malakor_hpbar = _make_hp_bar_3d(_malakor_node, 2.85, 1.85, Color(0.78, 0.30, 1.0))
	(_malakor_hpbar["root"] as Node3D).visible = false


var _malakor_hpbar: Dictionary = {}


func _make_hp_bar_3d(parent: Node3D, y_height: float, width_m: float, fill_col: Color) -> Dictionary:
	var root: Node3D = Node3D.new()
	root.position = Vector3(0.0, y_height, 0.0)
	parent.add_child(root)

	var bg_m: MeshInstance3D = MeshInstance3D.new()
	var bg_q: QuadMesh = QuadMesh.new()
	bg_q.size = Vector2(width_m + 0.08, 0.16)
	bg_m.mesh = bg_q
	var bg_mat: StandardMaterial3D = StandardMaterial3D.new()
	bg_mat.albedo_color = Color(0.06, 0.05, 0.09, 0.90)
	bg_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bg_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	bg_mat.billboard_keep_scale = true
	bg_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bg_mat.render_priority = 6
	bg_m.material_override = bg_mat
	bg_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(bg_m)

	var fill_m: MeshInstance3D = MeshInstance3D.new()
	var fq: QuadMesh = QuadMesh.new()
	fq.size = Vector2(width_m, 0.10)
	fill_m.mesh = fq
	var fmat: StandardMaterial3D = StandardMaterial3D.new()
	fmat.albedo_color = fill_col
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.billboard_keep_scale = true
	fmat.render_priority = 7
	fill_m.material_override = fmat
	fill_m.position = Vector3(0.0, 0.0, 0.01)
	fill_m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(fill_m)

	return {"root": root, "fill": fill_m, "w": width_m}


func _update_hp_bar_3d(bar: Dictionary, frac: float) -> void:
	if bar.is_empty():
		return
	var fill: MeshInstance3D = bar["fill"]
	var cf: float = clampf(frac, 0.0, 1.0)
	fill.visible = cf > 0.001
	fill.scale.x = maxf(0.001, cf)


func _build_camera() -> void:
	_cam = Camera3D.new()
	_cam.fov = 35.0
	_cam.near = 0.2
	_cam.far = 140.0
	_cam_target = Vector3(0.0, 1.0, 0.8)
	add_child(_cam)
	_cam.position = _cam_target + _cam_offset
	_cam.look_at(_cam_target + _cam_look_add, Vector3.UP)


func _build_hud_and_overlays() -> void:
	# Tilt-Shift Bokeh DOF + Eclipse Ember Motes
	var pp_layer: CanvasLayer = CanvasLayer.new()
	pp_layer.layer = 5
	add_child(pp_layer)
	var pp_rect: ColorRect = ColorRect.new()
	pp_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	pp_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dof_mat = ShaderMaterial.new()
	_dof_mat.shader = load("res://shaders/hd2d_3d_dof.gdshader")
	_dof_mat.set_shader_parameter("warmth", 0.08)
	_dof_mat.set_shader_parameter("bloom_strength", 0.20)
	_dof_mat.set_shader_parameter("mote_intensity", 0.55)
	_dof_mat.set_shader_parameter("grade_tint", Vector3(1.06, 0.92, 0.96))
	pp_rect.material = _dof_mat
	pp_layer.add_child(pp_rect)

	# Cinematic letterbox bars + fade/flash overlay
	_fx_layer = CanvasLayer.new()
	_fx_layer.layer = 8
	add_child(_fx_layer)

	_bar_top = ColorRect.new()
	_bar_top.color = Color(0.02, 0.01, 0.03, 1.0)
	_bar_top.position = Vector2(0, -26)
	_bar_top.size = Vector2(480, 26)
	_bar_top.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(_bar_top)

	_bar_bot = ColorRect.new()
	_bar_bot.color = Color(0.02, 0.01, 0.03, 1.0)
	_bar_bot.position = Vector2(0, 270)
	_bar_bot.size = Vector2(480, 26)
	_bar_bot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(_bar_bot)

	_fade_rect = ColorRect.new()
	_fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_rect.color = Color(0.02, 0.01, 0.03, 1.0)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(_fade_rect)

	_flash_rect = ColorRect.new()
	_flash_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_flash_rect.color = Color(1.0, 1.0, 1.0, 0.0)
	_flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(_flash_rect)

	# 100% ORIGINAL compact HUD (scripts/hud.gd) — Flashback mode hides MIR bar, clock, minimap & Q/E skills!
	GS.player = null
	_hud = HUD_SCRIPT.new()
	add_child(_hud)
	if _hud.has_method("set_flashback"):
		_hud.call("set_flashback", true)
	if _hud.has_method("set_region"):
		_hud.call("set_region", "Phế Tích Battlefield · 500 năm trước")
	if _hud.get("vignette") != null:
		_hud.get("vignette").visible = false
	var boss_root_init: Control = _hud.get("boss_root")
	if boss_root_init != null:
		boss_root_init.set_meta("manual_boss", true)
	_sync_hud_vitals()


func _sync_hud_vitals() -> void:
	if _hud == null:
		return
	var hp_bar: ColorRect = _hud.get("hp_bar")
	var st_bar: ColorRect = _hud.get("st_bar")
	var hp_val: Label = _hud.get("hp_val")
	var st_val: Label = _hud.get("st_val")
	if hp_bar != null:
		hp_bar.size.x = float(hp_bar.get_meta("w", 104.0)) * clampf(_p_hp / _p_max_hp, 0.0, 1.0)
	if st_bar != null:
		st_bar.size.x = float(st_bar.get_meta("w", 88.0)) * clampf(_p_st / _p_max_st, 0.0, 1.0)
	if hp_val != null:
		hp_val.text = "%d/%d" % [ceili(_p_hp), int(_p_max_hp)]
	if st_val != null:
		st_val.text = "%d/%d" % [ceili(_p_st), int(_p_max_st)]

	var boss_root: Control = _hud.get("boss_root")
	var boss_bar: ColorRect = _hud.get("boss_bar")
	var boss_lbl: Label = _hud.get("boss_label")
	var show_b: bool = (_stage == 3)
	if boss_root != null:
		boss_root.visible = show_b
		if show_b and boss_bar != null:
			boss_bar.size.x = 198.0 * clampf(_m_hp / _m_max_hp, 0.0, 1.0)
		if show_b and boss_lbl != null:
			boss_lbl.text = "QUỶ VƯƠNG MALAKOR  (%d / %d)" % [ceili(_m_hp), int(_m_max_hp)]
	if not _malakor_hpbar.is_empty():
		(_malakor_hpbar["root"] as Node3D).visible = show_b
		if show_b:
			_update_hp_bar_3d(_malakor_hpbar, _m_hp / _m_max_hp)

	var obj_lbl: Label = _hud.get("obj_label")
	if obj_lbl != null:
		match _stage:
			1:
				obj_lbl.text = "Hạ lũ Quỷ Tro (%d còn lại) · J: Chém · Space: Né" % _alive_enemies()
			2:
				obj_lbl.text = "Hạ Quỷ Khiên Sắt (%d còn lại) · L: Đỡ/Parry" % _alive_enemies()
			3:
				obj_lbl.text = "Đánh bại Quỷ Vương Malakor cùng đồng đội"
			_:
				obj_lbl.text = ""


func _cinema_bars(on: bool, dur: float = 0.35) -> void:
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(_bar_top, "position:y", 0.0 if on else -26.0, dur)
	tw.tween_property(_bar_bot, "position:y", 244.0 if on else 270.0, dur)
	await tw.finished


func _fade_to(alpha: float, dur: float = 0.8) -> void:
	var tw: Tween = create_tween()
	tw.tween_property(_fade_rect, "color:a", alpha, dur)
	await tw.finished


func _flash(col: Color, dur: float = 0.45) -> void:
	_flash_rect.color = col
	var tw: Tween = create_tween()
	tw.tween_property(_flash_rect, "color:a", 0.0, dur)


func _shake(amp: float, dur: float) -> void:
	_shake_amp = maxf(_shake_amp, amp)
	_shake_t = maxf(_shake_t, dur)


func _say(lines: Array) -> void:
	if _hud == null or not _hud.has_method("show_dialog"):
		return
	var done: Dictionary = {"ok": false}
	_hud.call("show_dialog", lines, func() -> void: done["ok"] = true)
	while not done["ok"]:
		await get_tree().process_frame


func _toast(msg: String) -> void:
	if _hud != null and _hud.has_method("toast"):
		_hud.call("toast", msg)


# ------------------------------------------------------------ Opening Anime + In-Engine 3D Cutscene
func _battle_shot(focus: Vector3, duration: float) -> void:
	var shot := create_tween().set_parallel().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	shot.tween_property(self, "_cam_target", focus - _cam_look_add, duration)
	await shot.finished


const OPENING_TEXT := [
	[
		"Năm trăm năm trước... Chúa quỷ Malakor trỗi dậy từ vực sâu, mang theo quyền năng hắc ám và tham vọng nuốt chửng cả lục địa Aethelgard.",
	],
	[
		"Binh đoàn của hắn tràn qua như cơn bão lửa, nghiền nát từng pháo đài, thiêu rụi mọi thành trì.",
		"Chỉ trong chớp mắt, bình yên sụp đổ thành tro bụi.",
	],
	[
		"Khi thế giới tưởng chừng đã chìm sâu vào tuyệt vọng... một vị anh hùng đã đứng lên.",
		"Anh hiệu triệu những linh hồn còn sót lại, lập nên Liên Minh Các Dân Tộc Tự Do Aethelgard.",
	],
	[
		"Họ cùng nhau phản công, đẩy lùi binh đoàn bóng tối về tận sào huyệt của hắn.",
	],
	[
		"Và tại mảnh đất này... một trận huyết chiến ác liệt nhất trong lịch sử đã nổ ra.",
	],
]
var _reading := false
var _next_line := false


# Local sparks follow the painted updrafts. Never move the illustration itself.
class OpeningMotion extends Node2D:
	var shot := 0
	var elapsed := 0.0
	var magnification := 1.0

	func _process(delta: float) -> void:
		elapsed += delta
		queue_redraw()

	func _draw() -> void:
		var center := Vector2(240,135)
		draw_set_transform(center*(1.0-magnification),0.0,Vector2.ONE*magnification)
		for i in range(36):
			var t := fposmod(elapsed*(0.12+0.011*(i%9))+i*0.618034,1.0)
			var drift := sin(t*7.0+i)*t*9.0
			var pt: Vector2
			var color := Color("ffbd69")
			if shot == 0:
				color = Color("ddaaff")
				pt = Vector2(160,44)+Vector2.from_angle(i*2.4+t*3.6)*(52-44*t)
			elif shot == 1:
				pt = Vector2(122+(i*73)%290+drift,165-(i*31)%94-80*t)
			elif shot == 2:
				color = Color("ffe3a4")
				pt = Vector2(64+(i*87)%352+drift,194-t*(78+(i*29)%109))
			elif shot == 3:
				var side := 1.0 if i%2 == 0 else -1.0
				pt = Vector2(240+side*(139-48*t)+drift+(i*13)%17-8,229-t*(74+(i*29)%106))
			elif i%2 == 0:
				color = Color("d298ff")
				pt = Vector2(190,115)+Vector2.from_angle(i*2.3+t*3.4)*(36-29*t)
			else:
				pt = Vector2((i*137)%470+drift+15*t,220-t*(65+(i*31)%118))
			color.a = sin(PI*t)*(0.42+0.21*sin(i+elapsed*4.3))
			draw_circle(pt,0.45+0.15*(i%3),color,true,-1.0,true)


func _line_duration(line: String) -> float:
	return maxf(4.0, line.split(" ").size()*0.32)


func _opening_paintings() -> void:
	var paintings := [
		preload("res://assets/cutscene/rise.jpg"),
		preload("res://assets/cutscene/siege.jpg"),
		preload("res://assets/cutscene/alliance.jpg"),
		preload("res://assets/cutscene/cs01_eclipse_tower.jpg"),
		preload("res://assets/cutscene/cs02_four_allies.jpg"),
	]
	var stage := Control.new()
	stage.size = Vector2(480,270)
	stage.clip_contents = true
	stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fx_layer.add_child(stage)
	var art := TextureRect.new()
	art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art.size = Vector2(480,270)
	art.mouse_filter = Control.MOUSE_FILTER_IGNORE
	art.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	var light := ShaderMaterial.new()
	light.shader = preload("res://shaders/opening_light.gdshader")
	art.material = light
	stage.add_child(art)
	var fx := OpeningMotion.new()
	art.add_child(fx)
	var shade := TextureRect.new()
	var ramp := GradientTexture2D.new()
	ramp.gradient = Gradient.new()
	ramp.gradient.colors = PackedColorArray([Color("09061000"), Color("090610ec")])
	ramp.fill_to = Vector2(0,0.78)
	shade.texture = ramp
	shade.position = Vector2(0,150)
	shade.size = Vector2(480,120)
	stage.add_child(shade)
	var caption := Label.new()
	caption.position = Vector2(30,183)
	caption.size = Vector2(420,67)
	caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	caption.add_theme_font_size_override("font_size",11)
	caption.add_theme_color_override("font_color",Color("fff1d4"))
	caption.add_theme_constant_override("outline_size",3)
	stage.add_child(caption)
	var hint := Label.new()
	hint.text = "Space  ·  Tiếp"
	hint.position = Vector2(415,252)
	hint.add_theme_font_size_override("font_size",7)
	hint.modulate = Color("dec799")
	stage.add_child(hint)
	_reading = true
	for i in range(paintings.size()):
		art.texture = paintings[i]
		fx.shot = i
		fx.elapsed = 0.0
		var seconds := 0.6
		for sentence: String in OPENING_TEXT[i]:
			seconds += _line_duration(sentence) + 0.58
		var set_zoom := func(value: float) -> void:
			light.set_shader_parameter("magnification", value)
			fx.magnification = value
		set_zoom.call(1.09)
		var pullback := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		pullback.tween_method(set_zoom,1.09,1.0,seconds)
		light.set_shader_parameter("shot",i)
		stage.modulate.a = 0.0
		caption.modulate.a = 0.0
		await create_tween().tween_property(stage,"modulate:a",1.0,0.6).finished
		for line: String in OPENING_TEXT[i]:
			caption.text = line
			_next_line = false
			await create_tween().tween_property(caption,"modulate:a",1.0,0.32).finished
			var remaining := _line_duration(line)
			while remaining > 0 and not _next_line:
				await get_tree().process_frame
				remaining -= get_process_delta_time()
			await create_tween().tween_property(caption,"modulate:a",0.0,0.26).finished
		await create_tween().tween_property(stage,"modulate:a",0.0,0.55).finished
		if pullback.is_valid():
			pullback.kill()
	_reading = false
	stage.queue_free()


func _run_opening_sequence() -> void:
	_cinematic_lock = true
	_drone.play()
	_hud.visible = false
	await _opening_paintings()
	_heart.play()
	_play_sfx("horn", -3.0)

	# Establish the battlefield with live actors and the gameplay camera.
	_hud.visible = false
	_cam_target = _malakor_node.position + Vector3.UP*1.6 - _cam_look_add
	_cam.position = _cam_target + _cam_offset
	await _cinema_bars(true, 0.25)
	await _fade_to(0.0, 0.75)
	await _battle_shot(Vector3(0.0,1.25,-0.4), 1.8)
	_hud.visible = true
	_toast("500 năm trước  ·  Tháp Black Tower")

	# Spawn 4 Ash-Thralls frozen along the glowing Rift
	_spawn_wave1(true)
	_play_sfx("hiss", -4.0)
	_shake(0.25, 0.4)
	await get_tree().create_timer(0.50).timeout

	# Pan to Aelion on his rock ledge -> fires 1 detailed radiant 3D arrow -> "Bọn chúng đông quá!"
	await _battle_shot(_aelion_node.position + Vector3(1.2, 1.0, -0.35), 0.86)
	await _aelion_fire_arrow(true)
	await _say([["Cung thủ Tiên Tộc", "Bọn chúng đông quá!"]])

	# Pan to Thrain at the right stone arch -> leaps & slams warhammer -> "Cố gắng trụ vững!"
	await _battle_shot(_thrain_node.position + Vector3(-1.0, 1.0, -0.35), 1.05)
	await _thrain_cine_slam()
	await _say([["Chiến binh Người Lùn", "Cố gắng trụ vững!"]])

	# Pan to Protagonist (???) -> gleaming sword slash arc -> "Xông lên nào!"
	await _battle_shot(_player.position + Vector3(0.0, 1.0, -0.35), 0.82)
	_p_combo = 3
	_trigger_slash_visual()
	_spawn_slash_fx_3d(_player.position, Vector2(0.25, -1.0).normalized(), _slash_hero_tex, Color(1.45, 1.32, 0.95, 1.0), 3.4, -22.0, 26.0, Color(1.0, 0.88, 0.48))
	_spawn_hit_burst_3d(_player.position + Vector3(0.4, 1.05, -0.6), Color(1.3, 1.15, 0.75, 1.0), 1.9, Color(1.0, 0.86, 0.42), 8)
	_play_sfx("horn", -5.0, 1.12)
	await get_tree().create_timer(0.32).timeout
	await _say([["???", "Xông lên nào!"]])

	# Open combat!
	_battle_shot(_player.position + Vector3(0, 1.45, -2.4), 0.55)
	await _cinema_bars(false, 0.55)
	_stage = 1
	_p_combo = 0
	_cinematic_lock = false
	for e in _enemies:
		e["frozen"] = false
	_sync_hud_vitals()
	_toast("Chuột trái / J: Chém combo 3 đòn  ·  Space / K: Lướt né  ·  L / Chuột phải: Đỡ & Parry")


# ------------------------------------------------------------ Enemy Spawning
func _spawn_enemy(kind: String, pos: Vector3, frozen: bool = false) -> void:
	var root: Node3D = Node3D.new()
	root.position = pos
	add_child(root)

	var spr: Sprite3D = Sprite3D.new()
	spr.texture = _guard_combat_tex if kind == "guard" else _thrall_combat_tex
	spr.hframes = 6
	spr.vframes = 3
	spr.frame_coords = Vector2i(0, 0)
	spr.pixel_size = 0.030 if kind == "guard" else 0.026
	spr.offset = Vector2(0.0, 28.0)
	spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	spr.shaded = true
	spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	root.add_child(spr)

	var hpbar: Dictionary = _make_hp_bar_3d(root, 1.95 if kind == "guard" else 1.65, 1.15 if kind == "guard" else 0.90, Color(0.95, 0.24, 0.28))

	_enemies.append({
		"node": root,
		"spr": spr,
		"hpbar": hpbar,
		"kind": kind,
		"hp": 90.0 if kind == "guard" else 48.0,
		"max_hp": 90.0 if kind == "guard" else 48.0,
		"speed": 2.1 if kind == "guard" else 2.9,
		"atk_cd": randf_range(0.6, 1.4),
		"windup": 0.0,
		"windup_max": 0.52 if kind == "guard" else 0.42,
		"strike_t": 0.0,
		"stagger": 0.0,
		"hurt": 0.0,
		"death_t": 0.0,
		"dying": false,
		"anim_t": randf() * 6.0,
		"dir": 0,
		"dead": false,
		"frozen": frozen,
	})


func _spawn_wave1(frozen: bool = false) -> void:
	var pts: Array[Vector3] = [
		Vector3(-2.6, 0.0, -2.0),
		Vector3(-1.4, 0.0, -1.2),
		Vector3(-2.2, 0.0, 0.4),
		Vector3(-0.4, 0.0, -1.6),
	]
	for p in pts:
		_spawn_enemy("thrall", p, frozen)


func _spawn_wave2() -> void:
	_stage = 2
	_play_sfx("horn", -4.0, 0.9)
	_spawn_enemy("guard", Vector3(4.6, 0.0, 0.2), false)
	_spawn_enemy("guard", Vector3(5.4, 0.0, 2.0), false)
	_sync_hud_vitals()
	_toast("Quỷ Khiên Sắt tiến vào! Nhấn L / Chuột phải đúng nhịp để Parry phá giáp!")


func _start_boss_malakor() -> void:
	_stage = 3
	_m_state = "chase"
	_m_st_t = 0.8
	_play_sfx("horn", -2.0, 0.78)
	_shake(0.35, 0.55)
	_sync_hud_vitals()
	_toast("QUỶ VƯƠNG MALAKOR xuất trận! Đỡ (L) nhát chém, lướt (Space) xuyên vòng xung kích!")
	# Thrain áp sát ngay bên cạnh Quỷ Vương khi trận boss mở màn
	if not _thrain_busy:
		var tw_t: Tween = create_tween()
		tw_t.tween_property(_thrain_node, "position", _malakor_node.position + Vector3(1.7, 0.0, 0.5), 0.5)


func _alive_enemies() -> int:
	var n: int = 0
	for e in _enemies:
		if not e["dead"] and not e["dying"]:
			n += 1
	return n


# ------------------------------------------------------------ 3D Visual FX Helpers
func _spawn_ghost_3d(src_spr: Sprite3D, world_pos: Vector3, tint: Color, dur: float = 0.24) -> void:
	var g: Sprite3D = Sprite3D.new()
	g.texture = src_spr.texture
	g.hframes = src_spr.hframes
	g.vframes = src_spr.vframes
	g.frame_coords = src_spr.frame_coords
	g.flip_h = src_spr.flip_h
	g.pixel_size = src_spr.pixel_size
	g.offset = src_spr.offset
	g.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	g.shaded = false
	g.modulate = tint
	g.position = world_pos
	add_child(g)
	_ghosts.append({"spr": g, "t": 0.0, "dur": dur, "alpha": tint.a})


func _spawn_ring_3d(pos: Vector3, max_r: float, col: Color, dur: float = 0.45, damages_player: bool = false) -> void:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var tor: TorusMesh = TorusMesh.new()
	tor.inner_radius = 0.82
	tor.outer_radius = 1.0
	mi.mesh = tor
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = col
	mat.emission_enabled = true
	mat.emission = col
	mat.emission_energy_multiplier = 2.0
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mi.material_override = mat
	mi.position = Vector3(pos.x, 0.14, pos.z)
	mi.scale = Vector3(0.3, 0.25, 0.3)
	add_child(mi)
	_rings.append({
		"mesh": mi,
		"mat": mat,
		"t": 0.0,
		"dur": dur,
		"max_r": max_r,
		"dmg_player": damages_player,
		"hit_player": false,
	})


func _spawn_slash_fx_3d(pos: Vector3, dir_2d: Vector2, tex: Texture2D, tint: Color, size_m: float, tilt_x_deg: float, tilt_z_deg: float, light_col: Color) -> void:
	var pivot: Node3D = Node3D.new()
	var d2: Vector2 = dir_2d.normalized() if dir_2d.length_squared() > 0.001 else Vector2(1.0, 0.0)
	pivot.position = pos + Vector3(d2.x * 0.45, 0.92, d2.y * 0.45)
	pivot.rotation.y = atan2(-d2.y, d2.x)

	var tilt_node: Node3D = Node3D.new()
	tilt_node.rotation_degrees = Vector3(tilt_x_deg, 0.0, tilt_z_deg)
	pivot.add_child(tilt_node)

	var mi: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(size_m, size_m)
	mi.mesh = qm
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_texture = tex
	mat.albedo_color = tint
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	mat.render_priority = 4
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.rotation.z = -0.58
	tilt_node.add_child(mi)

	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = light_col
	ol.light_energy = 2.85
	ol.omni_range = 5.6
	ol.position = Vector3(0.45, 0.15, 0.0)
	pivot.add_child(ol)

	add_child(pivot)
	_slashes.append({
		"root": pivot,
		"quad": mi,
		"mat": mat,
		"light": ol,
		"tint": tint,
		"t": 0.0,
		"dur": 0.25,
		"start_roll": -0.58,
		"sweep": 1.08,
		"base_energy": 2.85,
	})


func _spawn_hit_burst_3d(pos: Vector3, tint: Color, size_m: float, light_col: Color, spark_count: int = 10) -> void:
	var root: Node3D = Node3D.new()
	root.position = pos

	var mi: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(size_m, size_m)
	mi.mesh = qm
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_texture = _hit_starburst_tex
	mat.albedo_color = tint
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mat.billboard_keep_scale = true
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	mat.render_priority = 5
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.scale = Vector3(0.45, 0.45, 0.45)
	root.add_child(mi)

	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = light_col
	ol.light_energy = 3.2
	ol.omni_range = 6.2
	root.add_child(ol)

	add_child(root)
	_bursts.append({
		"root": root,
		"mesh": mi,
		"mat": mat,
		"light": ol,
		"tint": tint,
		"t": 0.0,
		"dur": 0.26,
		"base_energy": 3.2,
	})

	if spark_count > 0:
		_spawn_spark_spray_3d(pos, light_col, spark_count)


func _spawn_spark_spray_3d(pos: Vector3, col: Color, count: int) -> void:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = Color(minf(1.5, col.r + 0.35), minf(1.5, col.g + 0.35), minf(1.5, col.b + 0.35), 1.0)
	mat.emission_enabled = true
	mat.emission = col
	mat.emission_energy_multiplier = 3.2
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED

	for i in range(count):
		var mi: MeshInstance3D = MeshInstance3D.new()
		var bm: BoxMesh = BoxMesh.new()
		var slen: float = randf_range(0.32, 0.72)
		bm.size = Vector3(0.024, 0.024, slen)
		mi.mesh = bm
		var smat: StandardMaterial3D = mat.duplicate() as StandardMaterial3D
		mi.material_override = smat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(mi)
		mi.position = pos
		var ang: float = randf() * TAU
		var spd: float = randf_range(4.2, 10.5)
		var vel: Vector3 = Vector3(cos(ang) * spd, randf_range(1.6, 7.2), sin(ang) * spd * 0.65)
		if vel.length_squared() > 0.01:
			mi.look_at(pos + vel, Vector3.UP)
		_sparks.append({
			"mesh": mi,
			"mat": smat,
			"vel": vel,
			"t": 0.0,
			"dur": randf_range(0.22, 0.44),
		})


func _spawn_ember_3d(pos: Vector3, col: Color = Color(1.0, 0.64, 0.18)) -> void:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = Vector3(0.055, 0.055, 0.055)
	mi.mesh = bm
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = Color(1.0, 0.90, 0.55, 0.95)
	mat.emission_enabled = true
	mat.emission = col
	mat.emission_energy_multiplier = 3.0
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.position = pos + Vector3(randf_range(-0.18, 0.18), randf_range(-0.08, 0.14), randf_range(-0.18, 0.18))
	add_child(mi)
	_embers.append({
		"mesh": mi,
		"mat": mat,
		"t": 0.0,
		"dur": randf_range(0.85, 1.45),
		"phase": randf() * TAU,
		"rise": randf_range(1.15, 2.05),
	})


func _spawn_arrow_3d(from: Vector3, to: Vector3, tgt_enemy: Dictionary, hit_boss: bool) -> void:
	var arrow: Node3D = Node3D.new()

	var amat: StandardMaterial3D = StandardMaterial3D.new()
	amat.albedo_texture = _arrow_tex
	amat.albedo_color = Color(1.32, 1.24, 1.05, 1.0)
	amat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	amat.cull_mode = BaseMaterial3D.CULL_DISABLED
	amat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	amat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR
	amat.render_priority = 4

	# Crossed orthogonal 3D QuadMesh planes using detailed 512x128 Elven Light Arrow (+X texture -> -Z forward!)
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(2.35, 0.58)

	var q1: MeshInstance3D = MeshInstance3D.new()
	q1.mesh = qm
	q1.material_override = amat
	q1.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	q1.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	arrow.add_child(q1)

	var roll_node: Node3D = Node3D.new()
	roll_node.rotation_degrees = Vector3(0.0, 0.0, 90.0)
	arrow.add_child(roll_node)
	var q2: MeshInstance3D = MeshInstance3D.new()
	q2.mesh = qm
	q2.material_override = amat
	q2.rotation_degrees = Vector3(0.0, 90.0, 0.0)
	q2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	roll_node.add_child(q2)

	# Glowing golden light carried by the Elven Light Arrow
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.86, 0.42)
	ol.light_energy = 1.9
	ol.omni_range = 4.4
	ol.position = Vector3(0.0, 0.0, -0.45)
	arrow.add_child(ol)

	# CRITICAL: add_child() BEFORE look_at() so Godot 4 orients the arrow properly!
	add_child(arrow)
	arrow.position = from
	if from.distance_to(to) > 0.05:
		arrow.look_at(to, Vector3.UP)

	var dist: float = from.distance_to(to)
	_projectiles.append({
		"mesh": arrow,
		"from": from,
		"to": to,
		"arc_h": clampf(dist * 0.14, 0.35, 1.35),
		"t": 0.0,
		"dur": clampf(dist / 16.5, 0.24, 0.55),
		"spark_cd": 0.02,
		"enemy": tgt_enemy,
		"hit_boss": hit_boss,
	})


func _aelion_fire_arrow(cinematic: bool = false) -> void:
	_aelion_shooting = true
	var from: Vector3 = _aelion_node.position + Vector3(0.55, 0.92, 0.0)
	var tgt_e: Dictionary = _find_nearest_enemy_dict(from)
	var to: Vector3 = _malakor_node.position + Vector3(0.0, 1.1, 0.0)
	var hit_b: bool = false
	if not tgt_e.is_empty():
		var en: Node3D = tgt_e["node"]
		to = en.position + Vector3(0.0, 0.72, 0.0)
	elif _stage == 3:
		hit_b = true
	_aelion_spr.flip_h = (to.x < _aelion_node.position.x)

	# Draw frames 0 -> 1 -> release arrow right on frame 2 -> follow-through frame 3!
	for i in range(_aelion_shoot.size()):
		_aelion_spr.texture = _aelion_shoot[i]
		if i == 2:
			_spawn_arrow_3d(from, to, tgt_e, hit_b)
			_spawn_hit_burst_3d(from, Color(1.25, 1.12, 0.72, 0.85), 1.15, Color(1.0, 0.86, 0.42), 4)
			_play_sfx("clang", -7.0, 1.50)
		await get_tree().create_timer(0.08).timeout
	if cinematic:
		await get_tree().create_timer(0.32).timeout
	_aelion_shooting = false


func _thrain_cine_slam() -> void:
	_thrain_busy = true
	for i in range(_thrain_slam.size()):
		_thrain_spr.texture = _thrain_slam[i]
		await get_tree().create_timer(0.08).timeout
	_play_sfx("clang", -3.0, 0.72)
	var slam_p: Vector3 = _thrain_node.position + Vector3(-0.6, 0.0, 0.0)
	_spawn_ring_3d(slam_p, 2.5, Color(1.0, 0.72, 0.28, 0.9), 0.42)
	_spawn_hit_burst_3d(slam_p + Vector3(0.0, 0.45, 0.0), Color(1.4, 0.95, 0.45, 1.0), 2.8, Color(1.0, 0.62, 0.18), 14)
	_shake(0.28, 0.25)
	await get_tree().create_timer(0.22).timeout
	_thrain_busy = false


func _trigger_slash_visual() -> void:
	_strike_dir = _vec_to_dir8(_p_facing_vec)
	_slash_t = 0.28
	_slash_row = clampi(_p_combo, 1, 3)


# ------------------------------------------------------------ Input & Combat Actions
func _unhandled_input(event: InputEvent) -> void:
	if _reading and event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_SPACE:
		_next_line = true
		get_viewport().set_input_as_handled()
		return
	if _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy"):
		return
	if _cinematic_lock or get_tree().paused:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.physical_keycode
		if k == KEY_J:
			_player_attack()
			get_viewport().set_input_as_handled()
		elif k == KEY_SPACE or k == KEY_K:
			_player_dash()
			get_viewport().set_input_as_handled()
		elif k == KEY_L:
			_player_start_parry()
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_LEFT:
			_player_attack()
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			_player_start_parry()


func _player_attack() -> void:
	if _p_atk_cd > 0.0 or _p_dash_t > 0.0:
		return
	_p_atk_cd = 0.30
	_p_combo = (_p_combo % 3) + 1
	_p_combo_reset = 0.85
	_trigger_slash_visual()
	_play_sfx("clang", -6.0, 1.05 + float(_p_combo) * 0.09)

	# Auto-face nearest threat horizontally so sword slash always swings toward the enemy!
	var atk_dir: Vector2 = _p_facing_vec.normalized()
	var near_e: Dictionary = _find_nearest_enemy_dict(_player.position)
	if not near_e.is_empty():
		var diff_n: Vector3 = (near_e["node"] as Node3D).position - _player.position
		if diff_n.length() < 4.5:
			atk_dir = Vector2(diff_n.x, diff_n.z).normalized()
			if absf(diff_n.x) > 0.15:
				_p_face_left = (diff_n.x < 0.0)
	elif _stage == 3 and _player.position.distance_to(_malakor_node.position) < 5.0:
		var diff_m: Vector3 = _malakor_node.position - _player.position
		atk_dir = Vector2(diff_m.x, diff_m.z).normalized()
		if absf(diff_m.x) > 0.15:
			_p_face_left = (diff_m.x < 0.0)

	var axis := preload("res://scripts/hd2d/kael_diagonal.gd").input_axis()
	if axis.x != 0 and axis.y != 0:
		atk_dir = axis.normalized()
		_p_face_left = axis.x < 0
	_strike_dir = _vec_to_dir8(atk_dir)
	# Spawn dazzling Star Ocean 2R sweeping light slash arc matching Combo 1 / 2 / 3!
	if _p_combo == 1:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.45, 1.38, 1.10, 1.0), 3.1, -64.0, 12.0, Color(1.0, 0.90, 0.54))
	elif _p_combo == 2:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.10, 1.42, 1.55, 1.0), 3.25, -24.0, -38.0, Color(0.70, 0.94, 1.0))
	else:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.55, 1.35, 0.82, 1.0), 4.0, -14.0, 74.0, Color(1.0, 0.82, 0.36))

	# Subtle forward melee step-in on attack
	_player.velocity.x = atk_dir.x * 4.5
	_player.velocity.z = atk_dir.y * 4.5

	var dmg: float = 26.0 if _p_combo == 3 else 17.0
	for e in _enemies:
		if e["dead"] or e["dying"]:
			continue
		var en: Node3D = e["node"]
		var diff: Vector3 = en.position - _player.position
		if diff.length() < 2.85:
			var blocked: bool = (e["kind"] == "guard" and float(e["stagger"]) <= 0.0 and _p_combo < 3)
			var dealt: float = dmg * (0.35 if blocked else 1.0)
			e["hp"] = float(e["hp"]) - dealt
			e["hurt"] = 0.20
			var push: Vector3 = diff.normalized() * (0.45 if blocked else 1.05)
			en.position.x = clampf(en.position.x + push.x, -8.2, 8.2)
			en.position.z = clampf(en.position.z + push.z, -5.2, 5.2)
			var hit_p: Vector3 = en.position + Vector3(0.0, 0.92, 0.0)
			var burst_sz: float = 1.65 if blocked else (2.75 if _p_combo == 3 else 2.25)
			var b_tint: Color = Color(0.85, 0.95, 1.25, 0.95) if blocked else Color(1.45, 1.18, 0.68, 1.0)
			_spawn_hit_burst_3d(hit_p, b_tint, burst_sz, Color(1.0, 0.80, 0.36), 6 if blocked else (14 if _p_combo == 3 else 10))
			if float(e["hp"]) <= 0.0:
				_kill_enemy(e)

	# Hit Boss Malakor in Stage 3
	if _stage == 3 and _player.position.distance_to(_malakor_node.position) < 3.4:
		var m_hit: Vector3 = _malakor_node.position.lerp(_player.position, 0.32) + Vector3(0.0, 1.15, 0.0)
		_spawn_hit_burst_3d(m_hit, Color(1.5, 1.22, 0.72, 1.0), 2.9 if _p_combo == 3 else 2.35, Color(1.0, 0.84, 0.40), 14 if _p_combo == 3 else 10)
		_damage_malakor(dmg)


func _player_dash() -> void:
	if _p_dash_cd > 0.0 or _p_st < 18.0:
		return
	_p_st = maxf(0.0, _p_st - 18.0)
	_p_dash_t = 0.24
	_p_dash_cd = 0.52
	_p_dash_dir = _p_facing_vec.normalized()
	_ghost_cd = 0.0
	if absf(_p_dash_dir.x) > 0.15:
		_p_face_left = (_p_dash_dir.x < 0.0)


func _player_start_parry() -> void:
	_p_parry_t = 0.28
	_p_guarding = true


func _damage_player(amount: float, from_pos: Vector3) -> void:
	if _p_dash_t > 0.0 or _cinematic_lock:
		return
	if _p_parry_t > 0.0:
		_play_sfx("clang", -1.0, 1.55)
		_shake(0.28, 0.24)
		# Crisp dazzling weapon-clash starburst + flying golden sparks (NO parry circle!)
		var clash_p: Vector3 = _player.position.lerp(from_pos, 0.35) + Vector3(0.0, 1.0, 0.0)
		_spawn_hit_burst_3d(clash_p, Color(1.6, 1.48, 0.92, 1.0), 3.4, Color(1.0, 0.92, 0.52), 16)
		_toast("PARRY HOÀN HẢO!")
		for e in _enemies:
			if not e["dead"] and not e["dying"] and (e["node"] as Node3D).position.distance_to(from_pos) < 2.5:
				e["stagger"] = 2.4
				e["windup"] = 0.0
				e["strike_t"] = 0.0
		if _stage == 3 and _malakor_node.position.distance_to(from_pos) < 3.4:
			_m_state = "recover"
			_m_st_t = 1.6
			_damage_malakor(28.0)
		return
	var taken: float = amount * (0.35 if _p_guarding else 1.0)
	_p_hp = maxf(10.0, _p_hp - taken)
	_p_hurt_t = 0.24
	_shake(0.22, 0.20)
	_play_sfx("clang", -5.0, 0.72)
	_spawn_hit_burst_3d(_player.position + Vector3(0.0, 0.95, 0.0), Color(1.4, 0.45, 0.45, 0.95), 1.9, Color(1.0, 0.30, 0.28), 8)


func _kill_enemy(e: Dictionary) -> void:
	if e["dying"] or e["dead"]:
		return
	e["dying"] = true
	e["death_t"] = 0.45
	var hb: Dictionary = e["hpbar"]
	if not hb.is_empty():
		(hb["root"] as Node3D).visible = false
	var en: Node3D = e["node"]
	_spawn_ring_3d(en.position, 1.5, Color(0.82, 0.44, 1.0, 0.9), 0.34)
	_spawn_hit_burst_3d(en.position + Vector3(0.0, 0.85, 0.0), Color(1.35, 0.75, 1.45, 1.0), 2.4, Color(0.85, 0.42, 1.0), 12)


func _damage_malakor(dmg: float) -> void:
	if _stage != 3:
		return
	_m_hp = maxf(0.0, _m_hp - dmg)
	_m_hurt_t = 0.16
	_spawn_ring_3d(_malakor_node.position, 1.5, Color(0.95, 0.78, 1.0, 0.85), 0.26)
	if _m_hp <= 0.0:
		_run_boss_explosion_finale()


# ------------------------------------------------------------ Main Physics Loop
func _physics_process(delta: float) -> void:
	_time_acc += delta
	for i in range(_rift_lights.size()):
		var ol: OmniLight3D = _rift_lights[i]
		ol.light_energy = 1.45 + sin(_time_acc * (5.5 + float(i) * 1.7)) * 0.25

	# Animate all 6 towering column torches ("đuốc có lửa cháy bập bùng kết hợp hiệu ứng")
	for i in range(_torch_flames.size()):
		var fl: Sprite3D = _torch_flames[i]
		var ph: float = float(i) * 1.37
		fl.frame = int(floor(_time_acc * 10.0 + float(i) * 2.3)) % 8
		var flick_y: float = 1.0 + sin(_time_acc * 15.0 + ph) * 0.12 + cos(_time_acc * 27.0 + ph * 1.9) * 0.08
		var flick_x: float = 1.0 + cos(_time_acc * 12.5 + ph * 0.8) * 0.07
		# lửa pixel art: không co giãn sprite (giữ điểm ảnh sắc nét), chỉ quầng sáng và ánh đèn nhấp nháy
		if i < _torch_halos.size():
			var hl: Sprite3D = _torch_halos[i]
			var h_sc: float = 0.92 + (flick_y - 0.85) * 0.48
			hl.scale = Vector3(h_sc, h_sc, 1.0)
			hl.modulate.a = clampf(0.40 + (flick_y - 0.88) * 0.45, 0.30, 0.62)
		if i < _torch_lights.size():
			var tl: OmniLight3D = _torch_lights[i]
			tl.light_energy = 1.95 + sin(_time_acc * 13.5 + ph * 2.1) * 0.32 + cos(_time_acc * 22.0 + ph) * 0.20

	# Spawn rising glowing fire embers from random burning torches
	_ember_cd -= delta
	if _ember_cd <= 0.0 and _torch_tops.size() > 0:
		_ember_cd = 0.11
		var t_idx: int = randi() % _torch_tops.size()
		_spawn_ember_3d(_torch_tops[t_idx], Color(1.0, 0.58, 0.16))

	if _slash_t > 0.0:
		_slash_t = maxf(0.0, _slash_t - delta)

	_update_fx_arrays(delta)

	var busy: bool = _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy")
	if not _cinematic_lock and not busy and not get_tree().paused:
		_update_player_combat(delta)
		_update_enemies(delta)
		_update_allies_ai(delta)
		_update_malakor(delta)
		_check_wave_progression()
	else:
		_p_moving = false
		_update_player_anim(delta)
		_update_idle_allies_and_boss(delta)

	_sync_hud_vitals()
	_update_camera(delta)


func _update_player_combat(delta: float) -> void:
	_p_atk_cd = maxf(0.0, _p_atk_cd - delta)
	_p_dash_cd = maxf(0.0, _p_dash_cd - delta)
	_p_parry_t = maxf(0.0, _p_parry_t - delta)
	_p_hurt_t = maxf(0.0, _p_hurt_t - delta)
	_p_combo_reset = maxf(0.0, _p_combo_reset - delta)
	if _p_combo_reset <= 0.0:
		_p_combo = 0
	_p_guarding = Input.is_key_pressed(KEY_L) or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)
	_p_st = minf(_p_max_st, _p_st + (26.0 if not _p_guarding else 8.0) * delta)

	if _p_dash_t > 0.0:
		_p_dash_t -= delta
		_player.velocity.x = _p_dash_dir.x * 11.8
		_player.velocity.z = _p_dash_dir.y * 11.8
		_p_moving = true
		_ghost_cd -= delta
		if _ghost_cd <= 0.0:
			_ghost_cd = 0.065
			_spawn_ghost_3d(_player_spr, _player.position, Color(0.65, 0.85, 1.0, 0.58), 0.24)
	elif _slash_t > 0.12:
		_player.velocity.x = move_toward(_player.velocity.x, 0.0, 14.0 * delta)
		_player.velocity.z = move_toward(_player.velocity.z, 0.0, 14.0 * delta)
		_p_moving = false
	else:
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
		var mv: Vector2 = Vector2(ix, iz)
		_p_sprinting = Input.is_key_pressed(KEY_SHIFT) and not _p_guarding
		var spd: float = (5.8 if _p_sprinting else (2.2 if _p_guarding else 3.8)) * _p_move_mult
		if mv.length_squared() > 0.01:
			mv = mv.normalized()
			_p_facing_vec = mv
			_p_dir_idx = _vec_to_dir8(mv)
			if absf(mv.x) > 0.15:
				_p_face_left = (mv.x < 0.0)
			_player.velocity.x = mv.x * spd
			_player.velocity.z = mv.y * spd
			_p_moving = true
		else:
			_player.velocity.x = move_toward(_player.velocity.x, 0.0, 26.0 * delta)
			_player.velocity.z = move_toward(_player.velocity.z, 0.0, 26.0 * delta)
			_p_moving = false

	_player.velocity.y = -0.1 if _player.is_on_floor() else (_player.velocity.y - 18.0 * delta)
	_player.move_and_slide()
	_update_player_anim(delta)


func _vec_to_dir8(v: Vector2) -> int:
	var deg: float = rad_to_deg(atan2(v.y, v.x))
	if deg < 0.0:
		deg += 360.0
	return int(round(fmod(deg - 90.0 + 360.0, 360.0) / 45.0)) % 8


func _set_player_sheet(use_actions: bool) -> void:
	if use_actions:
		if _player_spr.texture != _kael_act_tex:
			_player_spr.texture = _kael_act_tex
			_player_spr.hframes = 6
			_player_spr.vframes = 6
	else:
		if _player_spr.texture != _kael_walk_tex:
			_player_spr.texture = _kael_walk_tex
			_player_spr.hframes = 12
			_player_spr.vframes = 16


func _update_player_anim(delta: float) -> void:
	if _slash_t > 0.0 and _strike_dir%2==1:
		preload("res://scripts/hd2d/kael_diagonal.gd").play(_player_spr,_diagonal_tex,_strike_dir,_slash_row,_slash_t)
	elif _slash_t > 0.0:
		# Dedicated 6-frame sword combo animation (Row 1=Horiz, Row 2=Upward, Row 3=Overhead Cleave)
		_set_player_sheet(true)
		_player_spr.flip_h = _p_face_left
		var frac: float = clampf(1.0 - (_slash_t / 0.28), 0.0, 0.999)
		_player_spr.frame_coords = Vector2i(int(frac * 6.0), _slash_row)
	elif _p_dash_t > 0.0:
		# Dedicated 6-frame aerodynamic forward dash (Row 4)
		_set_player_sheet(true)
		_player_spr.flip_h = _p_face_left
		var dfrac: float = clampf(1.0 - (_p_dash_t / 0.24), 0.0, 0.999)
		_player_spr.frame_coords = Vector2i(int(dfrac * 6.0), 4)
	elif _p_guarding or _p_parry_t > 0.0:
		# Dedicated Guard / Parry stance (Row 5 — frames 1..2 glint during timed parry!)
		_set_player_sheet(true)
		_player_spr.flip_h = _p_face_left
		var pcol: int = 1 if _p_parry_t > 0.14 else (2 if _p_parry_t > 0.0 else 0)
		_player_spr.frame_coords = Vector2i(pcol, 5)
	elif _p_moving and _p_sprinting:
		# Dedicated 6-frame forward-leaning sprint (Row 0)
		_set_player_sheet(true)
		_player_spr.flip_h = _p_face_left
		_p_anim_t += delta * 13.0
		_player_spr.frame_coords = Vector2i(int(floor(_p_anim_t)) % 6, 0)
	else:
		# Remastered energetic 8-dir x 12-frame Idle & Walk
		_set_player_sheet(false)
		_player_spr.flip_h = false
		var fps: float = 13.0 if _p_moving else 7.0
		_p_anim_t += delta * fps
		var col: int = int(floor(_p_anim_t)) % 12
		var row: int = (_p_dir_idx + 8) if _p_moving else _p_dir_idx
		_player_spr.frame_coords = Vector2i(col, row)

	_player_spr.modulate = Color(1.8, 0.65, 0.65) if _p_hurt_t > 0.0 else Color.WHITE


func _update_idle_allies_and_boss(delta: float) -> void:
	_m_anim_t += delta
	if not _aelion_shooting and _aelion_idle.size() > 0:
		_aelion_spr.texture = _aelion_idle[int(floor(_time_acc * 5.0)) % _aelion_idle.size()]
	if not _thrain_busy and _thrain_idle.size() > 0:
		_thrain_spr.texture = _thrain_idle[int(floor(_time_acc * 5.0)) % _thrain_idle.size()]
	if _malakor_tex.size() >= 24 and _m_state == "dormant":
		_malakor_spr.texture = _malakor_tex[int(floor(_time_acc * 2.5)) % 2]


func _find_nearest_enemy_dict(from: Vector3) -> Dictionary:
	var best: Dictionary = {}
	var best_d: float = 999.0
	for e in _enemies:
		if e["dead"] or e["dying"]:
			continue
		var en: Node3D = e["node"]
		var d: float = from.distance_to(en.position)
		if d < best_d:
			best_d = d
			best = e
	return best


func _update_enemies(delta: float) -> void:
	for e in _enemies:
		if e["dead"]:
			continue
		var en: Node3D = e["node"]
		var spr: Sprite3D = e["spr"]

		# Update floating 3D overhead HP bar
		var hpbar: Dictionary = e["hpbar"]
		if not hpbar.is_empty():
			(hpbar["root"] as Node3D).visible = (not e["dying"]) and (not e["frozen"])
			_update_hp_bar_3d(hpbar, float(e["hp"]) / maxf(1.0, float(e["max_hp"])))

		# Animated ash-dissolve / collapse death (Row 2 cols 0..5)
		if e["dying"]:
			e["death_t"] = float(e["death_t"]) - delta
			var frac: float = clampf(1.0 - (float(e["death_t"]) / 0.45), 0.0, 0.999)
			spr.frame_coords = Vector2i(int(frac * 6.0), 2)
			spr.modulate = Color(1.0, 0.7, 1.1, maxf(0.0, 1.0 - frac))
			if float(e["death_t"]) <= 0.0:
				e["dead"] = true
				en.queue_free()
			continue

		if e["frozen"]:
			e["anim_t"] = float(e["anim_t"]) + delta * 6.0
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 6, 0)
			continue

		e["hurt"] = maxf(0.0, float(e["hurt"]) - delta)
		e["stagger"] = maxf(0.0, float(e["stagger"]) - delta)

		var to_p: Vector3 = _player.position - en.position
		var dist: float = to_p.length()
		var v2: Vector2 = Vector2(to_p.x, to_p.z).normalized()
		if absf(to_p.x) > 0.1:
			spr.flip_h = (to_p.x < 0.0)

		if float(e["stagger"]) > 0.0:
			# Guard-broken / staggered recoil animation (Row 2 cols 0..2)
			e["anim_t"] = float(e["anim_t"]) + delta * 8.0
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 3, 2)
			spr.modulate = Color(1.15, 1.02, 0.62)
			continue

		spr.modulate = Color(1.9, 0.6, 0.6) if float(e["hurt"]) > 0.0 else Color.WHITE

		if float(e["strike_t"]) > 0.0:
			# Active slash/cleave animation (Row 1 cols 2..5)
			e["strike_t"] = float(e["strike_t"]) - delta
			var sf: float = clampf(1.0 - (float(e["strike_t"]) / 0.30), 0.0, 0.999)
			spr.frame_coords = Vector2i(2 + int(sf * 4.0), 1)
		elif float(e["windup"]) > 0.0:
			# Clear attack telegraph windup (Row 1 cols 0..1)
			e["windup"] = float(e["windup"]) - delta
			var wmax: float = float(e["windup_max"])
			var wf: float = clampf(1.0 - (float(e["windup"]) / wmax), 0.0, 0.999)
			spr.frame_coords = Vector2i(int(wf * 2.0), 1)
			spr.modulate = Color(1.35, 0.85, 0.72)
			if float(e["windup"]) <= 0.0:
				e["strike_t"] = 0.30
				# Lunge forward on strike + gleaming monster slash arc VFX!
				en.position.x = clampf(en.position.x + v2.x * 0.55, -8.2, 8.2)
				en.position.z = clampf(en.position.z + v2.y * 0.55, -5.2, 5.2)
				if e["kind"] == "guard":
					_spawn_slash_fx_3d(en.position, v2, _slash_void_tex, Color(1.35, 0.80, 1.55, 1.0), 3.4, -18.0, 72.0, Color(0.84, 0.42, 1.0))
				else:
					_spawn_slash_fx_3d(en.position, v2, _slash_crimson_tex, Color(1.50, 0.72, 0.78, 1.0), 2.7, -34.0, 26.0, Color(1.0, 0.32, 0.36))
				if dist < 2.35:
					_damage_player(16.0 if e["kind"] == "guard" else 10.0, en.position)
				e["atk_cd"] = 1.45 if e["kind"] == "guard" else 1.10
		elif dist > 1.55:
			var spd: float = float(e["speed"])
			en.position.x = clampf(en.position.x + v2.x * spd * delta, -8.2, 8.2)
			en.position.z = clampf(en.position.z + v2.y * spd * delta, -5.2, 5.2)
			e["anim_t"] = float(e["anim_t"]) + delta * (10.0 if e["kind"] == "thrall" else 8.0)
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 6, 0)
		else:
			e["anim_t"] = float(e["anim_t"]) + delta * 6.0
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 6, 0)
			e["atk_cd"] = float(e["atk_cd"]) - delta
			if float(e["atk_cd"]) <= 0.0:
				e["windup"] = float(e["windup_max"])


func _update_allies_ai(delta: float) -> void:
	if not _aelion_shooting and _aelion_idle.size() > 0:
		_aelion_spr.texture = _aelion_idle[int(floor(_time_acc * 5.0)) % _aelion_idle.size()]
	_aelion_cd -= delta
	if _aelion_cd <= 0.0 and not _aelion_shooting and (_alive_enemies() > 0 or _stage == 3):
		_aelion_cd = 1.9 if _stage == 3 else 2.4
		_aelion_fire_arrow(false)

	if not _thrain_busy and _thrain_idle.size() > 0:
		_thrain_spr.texture = _thrain_idle[int(floor(_time_acc * 5.0)) % _thrain_idle.size()]
	_thrain_cd -= delta
	if _thrain_cd <= 0.0 and not _thrain_busy and (_alive_enemies() > 0 or _stage == 3):
		_thrain_cd = 2.6 if _stage == 3 else 2.1
		_thrain_attack_step()


func _thrain_attack_step() -> void:
	_thrain_busy = true
	var tgt_e: Dictionary = _find_nearest_enemy_dict(_thrain_node.position)
	var tgt_pos: Vector3 = _thrain_home
	var hit_boss: bool = false
	if not tgt_e.is_empty():
		var en: Node3D = tgt_e["node"]
		tgt_pos = en.position + Vector3(1.1, 0.0, 0.2)
	elif _stage == 3:
		tgt_pos = _malakor_node.position + Vector3(1.8, 0.0, 0.4)
		hit_boss = true
	else:
		_thrain_busy = false
		return

	var tw: Tween = create_tween()
	tw.tween_property(_thrain_node, "position", tgt_pos, 0.45)
	await tw.finished
	if _cinematic_lock or _stage >= 4:
		_thrain_busy = false
		return
	for i in range(_thrain_slam.size()):
		_thrain_spr.texture = _thrain_slam[i]
		await get_tree().create_timer(0.07).timeout
	_play_sfx("clang", -6.0, 0.78)
	_spawn_ring_3d(_thrain_node.position, 2.2, Color(1.0, 0.72, 0.30, 0.85), 0.34)
	_spawn_hit_burst_3d(_thrain_node.position + Vector3(-0.4, 0.65, 0.0), Color(1.4, 0.95, 0.42, 1.0), 2.5, Color(1.0, 0.64, 0.20), 12)
	if hit_boss and _stage == 3:
		_damage_malakor(16.0)
	elif not tgt_e.is_empty() and not tgt_e["dead"] and not tgt_e["dying"]:
		tgt_e["hp"] = float(tgt_e["hp"]) - 20.0
		tgt_e["hurt"] = 0.2
		if float(tgt_e["hp"]) <= 0.0:
			_kill_enemy(tgt_e)
	var rest_p: Vector3 = _thrain_home
	if _stage == 3:
		rest_p = _malakor_node.position + Vector3(1.7, 0.0, 0.5)
	var tw2: Tween = create_tween()
	tw2.tween_property(_thrain_node, "position", rest_p, 0.55)
	await tw2.finished
	_thrain_busy = false


func _update_malakor(delta: float) -> void:
	_m_hurt_t = maxf(0.0, _m_hurt_t - delta)
	if _malakor_tex.size() < 24:
		return
	if _stage >= 5 or _m_state == "explode":
		return
	if _m_hurt_t > 0.0 and _stage == 3 and _m_state == "chase":
		_malakor_spr.texture = _malakor_tex[18] # Hurt flinch f19
		_malakor_spr.modulate = Color(1.8, 0.7, 0.9)
		return
	_malakor_spr.modulate = Color(1.8, 0.7, 0.9) if _m_hurt_t > 0.0 else Color.WHITE

	if _stage < 3:
		_malakor_spr.texture = _malakor_tex[int(floor(_time_acc * 2.5)) % 2]
		return

	_m_st_t -= delta
	_m_slam_cd -= delta
	_m_charge_cd -= delta
	var to_p: Vector3 = _player.position - _malakor_node.position
	var dist: float = to_p.length()
	var dir_2d: Vector2 = Vector2(to_p.x, to_p.z).normalized()
	if _m_state in ["chase", "windup_slash", "windup_charge"]:
		_malakor_spr.flip_h = (to_p.x < 0.0)

	if _m_state == "chase":
		_malakor_spr.texture = _malakor_tex[2 + (int(floor(_time_acc * 6.5)) % 3)]
		if dist > 2.2:
			var dir: Vector3 = to_p.normalized()
			_malakor_node.position.x = clampf(_malakor_node.position.x + dir.x * 2.5 * delta, -7.2, 7.2)
			_malakor_node.position.z = clampf(_malakor_node.position.z + dir.z * 2.5 * delta, -4.6, 4.4)
		if _m_slam_cd <= 0.0:
			_m_state = "windup_slam"
			_m_st_t = 0.65
			_m_slam_cd = 6.5
		elif _m_charge_cd <= 0.0 and dist > 3.2:
			_m_state = "windup_charge"
			_m_st_t = 0.48
			_m_charge_cd = 5.0
			_m_charge_dir = to_p.normalized()
		elif dist <= 2.7:
			_m_state = "windup_slash"
			_m_st_t = 0.52
	elif _m_state == "windup_slash":
		_malakor_spr.texture = _malakor_tex[6 if _m_st_t > 0.25 else 7]
		_malakor_spr.modulate = Color(1.4, 0.75, 0.55)
		if _m_st_t <= 0.0:
			_m_state = "slash"
			_m_st_t = 0.28
			_play_sfx("clang", -3.0, 0.68)
			_spawn_slash_fx_3d(_malakor_node.position, dir_2d, _slash_void_tex, Color(1.55, 0.82, 1.70, 1.0), 4.9, -46.0, 18.0, Color(0.95, 0.42, 1.0))
			_spawn_ring_3d(_malakor_node.position, 2.9, Color(0.92, 0.36, 1.0, 0.85), 0.30)
			if dist < 3.25:
				_damage_player(22.0, _malakor_node.position)
	elif _m_state == "slash":
		# Use cleaned full-body forward cleave frames f09..f10 (all purple slash energy is real-time 3D VFX!)
		_malakor_spr.texture = _malakor_tex[8 if _m_st_t > 0.14 else 9]
		if _m_st_t <= 0.0:
			_m_state = "recover"
			_m_st_t = 0.70
	elif _m_state == "windup_charge":
		_malakor_spr.texture = _malakor_tex[12] # f13 crouch
		_malakor_spr.modulate = Color(1.2, 0.55, 1.55)
		if _m_st_t <= 0.0:
			_m_state = "charge"
			_m_st_t = 0.42
			_play_sfx("hiss", -3.0, 1.05)
	elif _m_state == "charge":
		_malakor_spr.texture = _malakor_tex[13 + (int(floor(_time_acc * 12.0)) % 2)] # f14..f15
		_malakor_node.position.x = clampf(_malakor_node.position.x + _m_charge_dir.x * 11.5 * delta, -7.4, 7.4)
		_malakor_node.position.z = clampf(_malakor_node.position.z + _m_charge_dir.z * 11.5 * delta, -4.6, 4.6)
		if int(floor(_time_acc * 25.0)) % 2 == 0:
			_spawn_ghost_3d(_malakor_spr, _malakor_node.position, Color(0.70, 0.30, 1.0, 0.42), 0.20)
		if dist < 2.2:
			_spawn_slash_fx_3d(_malakor_node.position, Vector2(_m_charge_dir.x, _m_charge_dir.z), _slash_void_tex, Color(1.45, 0.78, 1.65, 1.0), 4.2, -24.0, -32.0, Color(0.92, 0.38, 1.0))
			_damage_player(20.0, _malakor_node.position)
			_m_st_t = 0.0
		if _m_st_t <= 0.0:
			_m_state = "recover"
			_m_st_t = 0.72
	elif _m_state == "windup_slam":
		_malakor_spr.texture = _malakor_tex[6] # Clean raised-greatsword windup
		_malakor_spr.modulate = Color(0.95, 0.55, 1.6)
		if _m_st_t <= 0.0:
			_m_state = "slam"
			_m_st_t = 0.35
			_play_sfx("hiss", -2.0, 0.8)
			_shake(0.35, 0.35)
			_spawn_hit_burst_3d(_malakor_node.position + Vector3(0.0, 0.65, 0.0), Color(1.35, 0.68, 1.65, 1.0), 4.2, Color(0.85, 0.32, 1.0), 16)
			_spawn_ring_3d(_malakor_node.position, 7.2, Color(0.75, 0.25, 1.0, 0.95), 0.95, true)
	elif _m_state == "slam":
		_malakor_spr.texture = _malakor_tex[16]
		if _m_st_t <= 0.0:
			_m_state = "recover"
			_m_st_t = 0.90
	elif _m_state == "recover":
		_malakor_spr.texture = _malakor_tex[0] # Clean standing recovery (ZERO baked purple crescent!)
		if _m_st_t <= 0.0:
			_m_state = "chase"
			_m_st_t = 0.5

	_resolve_character_separation()


func _resolve_character_separation() -> void:
	## Solid XZ soft-body separation so Boss & monsters NEVER overlap or visually climb onto Kael's head!
	if _stage == 3 and _malakor_node != null and _malakor_node.visible:
		var dm: Vector2 = Vector2(_malakor_node.position.x - _player.position.x, _malakor_node.position.z - _player.position.z)
		var dist_m: float = dm.length()
		var min_boss_d: float = 1.75
		if dist_m < min_boss_d:
			var push_dir: Vector2 = dm.normalized() if dist_m > 0.01 else Vector2(0.0, -1.0)
			var overlap: float = min_boss_d - dist_m
			_malakor_node.position.x = clampf(_malakor_node.position.x + push_dir.x * overlap * 0.72, -7.4, 7.4)
			_malakor_node.position.z = clampf(_malakor_node.position.z + push_dir.y * overlap * 0.72, -4.6, 4.4)
			_player.position.x = clampf(_player.position.x - push_dir.x * overlap * 0.28, -8.2, 8.2)
			_player.position.z = clampf(_player.position.z - push_dir.y * overlap * 0.28, -5.0, 5.2)

	for i in range(_enemies.size()):
		var e: Dictionary = _enemies[i]
		if e["dead"] or e["dying"]:
			continue
		var en: Node3D = e["node"]
		var dp: Vector2 = Vector2(en.position.x - _player.position.x, en.position.z - _player.position.z)
		var dist_p: float = dp.length()
		var min_ep: float = 1.05 if e["kind"] == "guard" else 0.92
		if dist_p < min_ep:
			var pd: Vector2 = dp.normalized() if dist_p > 0.01 else Vector2(1.0, 0.0)
			var ov: float = min_ep - dist_p
			en.position.x = clampf(en.position.x + pd.x * ov, -8.2, 8.2)
			en.position.z = clampf(en.position.z + pd.y * ov, -5.0, 5.2)
		for j in range(i + 1, _enemies.size()):
			var e2: Dictionary = _enemies[j]
			if e2["dead"] or e2["dying"]:
				continue
			var en2: Node3D = e2["node"]
			var de: Vector2 = Vector2(en.position.x - en2.position.x, en.position.z - en2.position.z)
			var d_ee: float = de.length()
			if d_ee < 0.90:
				var ed: Vector2 = de.normalized() if d_ee > 0.01 else Vector2(1.0, 0.0)
				var ov2: float = (0.90 - d_ee) * 0.5
				en.position.x = clampf(en.position.x + ed.x * ov2, -8.2, 8.2)
				en.position.z = clampf(en.position.z + ed.y * ov2, -5.0, 5.2)
				en2.position.x = clampf(en2.position.x - ed.x * ov2, -8.2, 8.2)
				en2.position.z = clampf(en2.position.z - ed.y * ov2, -5.0, 5.2)


func _check_wave_progression() -> void:
	if _wave_transitioning:
		return
	if _stage == 1 and _alive_enemies() == 0:
		_wave_transitioning = true
		await get_tree().create_timer(1.0).timeout
		_wave_transitioning = false
		if _stage == 1:
			_spawn_wave2()
	elif _stage == 2 and _alive_enemies() == 0:
		_wave_transitioning = true
		await get_tree().create_timer(1.0).timeout
		_wave_transitioning = false
		if _stage == 2:
			_start_boss_malakor()


func _update_fx_arrays(delta: float) -> void:
	# Fading 3D Afterimage Ghosts (Dash & Malakor Charge)
	for i in range(_ghosts.size() - 1, -1, -1):
		var g: Dictionary = _ghosts[i]
		g["t"] = float(g["t"]) + delta
		var frac: float = clampf(float(g["t"]) / float(g["dur"]), 0.0, 1.0)
		var sp: Sprite3D = g["spr"]
		sp.modulate.a = float(g["alpha"]) * (1.0 - frac)
		if frac >= 1.0:
			sp.queue_free()
			_ghosts.remove_at(i)

	# Luminous 3D Sweeping Slash Arcs (Hero, Thrall, Iron Guard, Malakor)
	for i in range(_slashes.size() - 1, -1, -1):
		var s: Dictionary = _slashes[i]
		s["t"] = float(s["t"]) + delta
		var frac: float = clampf(float(s["t"]) / float(s["dur"]), 0.0, 1.0)
		var root: Node3D = s["root"]
		var q: MeshInstance3D = s["quad"]
		var mat: StandardMaterial3D = s["mat"]
		var ol: OmniLight3D = s["light"]
		var tint: Color = s["tint"]
		var ease_out: float = 1.0 - pow(1.0 - frac, 2.4)
		q.rotation.z = float(s["start_roll"]) + float(s["sweep"]) * ease_out
		var sc: float = lerpf(0.72, 1.22, ease_out)
		q.scale = Vector3(sc, sc, 1.0)
		var fade: float = clampf(1.0 - maxf(0.0, (frac - 0.30) / 0.70), 0.0, 1.0)
		mat.albedo_color = Color(tint.r, tint.g, tint.b, tint.a * fade)
		ol.light_energy = float(s["base_energy"]) * (1.0 - frac)
		if frac >= 1.0:
			root.queue_free()
			_slashes.remove_at(i)

	# Star Ocean 2R Billboarded Impact Starburst Flares
	for i in range(_bursts.size() - 1, -1, -1):
		var b: Dictionary = _bursts[i]
		b["t"] = float(b["t"]) + delta
		var frac: float = clampf(float(b["t"]) / float(b["dur"]), 0.0, 1.0)
		var root: Node3D = b["root"]
		var mi: MeshInstance3D = b["mesh"]
		var mat: StandardMaterial3D = b["mat"]
		var ol: OmniLight3D = b["light"]
		var tint: Color = b["tint"]
		var pop: float = lerpf(0.42, 1.26, 1.0 - pow(1.0 - frac, 3.0))
		mi.scale = Vector3(pop, pop, pop)
		var fade: float = clampf(1.0 - maxf(0.0, (frac - 0.25) / 0.75), 0.0, 1.0)
		mat.albedo_color = Color(tint.r, tint.g, tint.b, tint.a * fade)
		ol.light_energy = float(b["base_energy"]) * (1.0 - frac)
		if frac >= 1.0:
			root.queue_free()
			_bursts.remove_at(i)

	# High-Speed Flying Needle Spark Streaks
	for i in range(_sparks.size() - 1, -1, -1):
		var spk: Dictionary = _sparks[i]
		spk["t"] = float(spk["t"]) + delta
		var frac: float = clampf(float(spk["t"]) / float(spk["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = spk["mesh"]
		var mat: StandardMaterial3D = spk["mat"]
		var vel: Vector3 = spk["vel"]
		vel.y -= 13.5 * delta
		vel *= (1.0 - delta * 1.4)
		spk["vel"] = vel
		var next_p: Vector3 = mi.position + vel * delta
		if mi.position.distance_to(next_p) > 0.005:
			mi.look_at(next_p, Vector3.UP)
		mi.position = next_p
		mat.albedo_color.a = 1.0 - frac
		mi.scale = Vector3(1.0 - frac * 0.6, 1.0 - frac * 0.6, 1.0 - frac * 0.45)
		if frac >= 1.0:
			mi.queue_free()
			_sparks.remove_at(i)

	# Rising Glowing Torch Fire Embers
	for i in range(_embers.size() - 1, -1, -1):
		var em: Dictionary = _embers[i]
		em["t"] = float(em["t"]) + delta
		var frac: float = clampf(float(em["t"]) / float(em["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = em["mesh"]
		var mat: StandardMaterial3D = em["mat"]
		var ph: float = float(em["phase"])
		mi.position.y += float(em["rise"]) * delta
		mi.position.x += sin(_time_acc * 5.2 + ph) * 0.45 * delta
		mi.position.z += cos(_time_acc * 4.4 + ph) * 0.25 * delta
		var sc: float = maxf(0.05, 1.0 - frac * 0.85)
		mi.scale = Vector3(sc, sc, sc)
		mat.albedo_color.a = (1.0 - frac) * 0.95
		if frac >= 1.0:
			mi.queue_free()
			_embers.remove_at(i)

	_update_frags(delta)
	# Exploding 3D Crystal Shards (Boss Malakor Shatter Finale)
	for i in range(_shards.size() - 1, -1, -1):
		var sh: Dictionary = _shards[i]
		sh["t"] = float(sh["t"]) + delta
		var frac: float = clampf(float(sh["t"]) / float(sh["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = sh["mesh"]
		var mat: StandardMaterial3D = sh["mat"]
		var vel: Vector3 = sh["vel"]
		vel.y -= 11.5 * delta
		sh["vel"] = vel
		mi.position += vel * delta
		if mi.position.y < 0.12:
			mi.position.y = 0.12
			vel.y = absf(vel.y) * 0.35
			vel.x *= 0.72
			vel.z *= 0.72
			sh["vel"] = vel
		var spin: Vector3 = sh["spin"]
		mi.rotation += spin * delta
		mat.albedo_color.a = clampf(1.0 - maxf(0.0, (frac - 0.55) / 0.45), 0.0, 1.0)
		if frac >= 1.0:
			mi.queue_free()
			_shards.remove_at(i)

	# Projectiles (Aelion's detailed glowing 3D Elven Light Arrows with parabolic arc & golden spark wake)
	for i in range(_projectiles.size() - 1, -1, -1):
		var pr: Dictionary = _projectiles[i]
		pr["t"] = float(pr["t"]) + delta
		var dur: float = float(pr["dur"])
		var frac: float = clampf(float(pr["t"]) / dur, 0.0, 1.0)
		var m: Node3D = pr["mesh"]
		var from_p: Vector3 = pr["from"]
		var en: Dictionary = pr["enemy"]
		if not en.is_empty() and not en["dead"] and not en["dying"] and is_instance_valid(en["node"]):
			var en_node: Node3D = en["node"]
			pr["to"] = en_node.position + Vector3(0.0, 0.72, 0.0)
		elif pr["hit_boss"] and _stage == 3:
			pr["to"] = _malakor_node.position + Vector3(0.0, 1.15, 0.0)
		var to_p: Vector3 = pr["to"]
		var arc_h: float = float(pr["arc_h"])

		var cur_p: Vector3 = from_p.lerp(to_p, frac) + Vector3(0.0, sin(frac * PI) * arc_h, 0.0)
		var next_f: float = minf(1.0, frac + 0.06)
		var next_p: Vector3 = from_p.lerp(to_p, next_f) + Vector3(0.0, sin(next_f * PI) * arc_h, 0.0)
		m.position = cur_p
		if cur_p.distance_to(next_p) > 0.01:
			m.look_at(next_p, Vector3.UP)

		# Drop radiant golden spark motes along the arrow's flight arc
		pr["spark_cd"] = float(pr["spark_cd"]) - delta
		if float(pr["spark_cd"]) <= 0.0:
			pr["spark_cd"] = 0.032
			_spawn_ember_3d(cur_p, Color(1.0, 0.86, 0.36))

		if frac >= 1.0:
			_spawn_ring_3d(to_p, 1.2, Color(1.0, 0.94, 0.52, 0.9), 0.25)
			_spawn_hit_burst_3d(to_p, Color(1.45, 1.24, 0.68, 1.0), 2.1, Color(1.0, 0.86, 0.38), 8)
			if not en.is_empty() and not en["dead"] and not en["dying"]:
				en["hp"] = float(en["hp"]) - 14.0
				en["hurt"] = 0.16
				if float(en["hp"]) <= 0.0:
					_kill_enemy(en)
			elif pr["hit_boss"] and _stage == 3:
				_damage_malakor(12.0)
			m.queue_free()
			_projectiles.remove_at(i)

	# Expanding 3D Shockwave Rings
	for i in range(_rings.size() - 1, -1, -1):
		var r: Dictionary = _rings[i]
		r["t"] = float(r["t"]) + delta
		var frac: float = clampf(float(r["t"]) / float(r["dur"]), 0.0, 1.0)
		var rad: float = lerpf(0.3, float(r["max_r"]), frac)
		var m: MeshInstance3D = r["mesh"]
		var mat: StandardMaterial3D = r["mat"]
		m.scale = Vector3(rad, 0.22, rad)
		mat.albedo_color.a = (1.0 - frac) * 0.88
		if r["dmg_player"] and not r["hit_player"] and not _cinematic_lock:
			var pdist: float = Vector2(_player.position.x - m.position.x, _player.position.z - m.position.z).length()
			if absf(pdist - rad) < 0.65:
				r["hit_player"] = true
				_damage_player(20.0, m.position)
		if frac >= 1.0:
			m.queue_free()
			_rings.remove_at(i)


# ------------------------------------------------------------ Boss Defeat Finale: Blaze Bright -> Shatter -> Elf & Dwarf Cry -> Whiteout
func _run_boss_explosion_finale() -> void:
	if _stage == 5:
		return
	_stage = 5
	_m_state = "explode"
	_cinematic_lock = true
	for e in _enemies:
		if not e["dead"] and not e["dying"]:
			_kill_enemy(e)
		# Lũ quái còn sót tan biến luôn (vòng cập nhật quái bị khóa trong cảnh cắt)
		var en_n: Node3D = e["node"]
		if is_instance_valid(en_n) and en_n.visible:
			var tw_e: Tween = create_tween()
			tw_e.tween_property(en_n, "scale", Vector3(1.3, 0.05, 1.0), 0.35)
			tw_e.tween_callback(func() -> void: en_n.visible = false)
	_sync_hud_vitals()
	await _cinema_bars(true, 0.28)

	# 1. Boss Malakor collapses and BLAZES BLINDINGLY BRIGHT ("sáng rực lên")
	# Giữ khoảng cách máy quay: Quỷ Vương nằm giữa màn hình (look_at = target + (0, 1.75, -2.4))
	_cam_target = _malakor_node.position + Vector3(0.0, -0.95, 2.3)
	_play_sfx("clang", 0.0, 0.60)
	_shake(0.35, 1.5)
	_heart.pitch_scale = 1.38

	var collapse_frames: Array[int] = [21, 22, 23]
	for step in range(9):
		var fi: int = collapse_frames[mini(step / 3, 2)]
		if fi < _malakor_tex.size():
			_malakor_spr.texture = _malakor_tex[fi]
		var pct: float = float(step + 1) / 9.0
		var glow_m: float = lerpf(1.1, 1.75, pct * pct)
		_malakor_spr.modulate = Color(glow_m, glow_m * 0.92, glow_m * 1.10, 1.0)
		# Vết nứt sáng rỉ ra từ thân: tia lửa trắng-tím bắn ra từ các điểm ngẫu nhiên trên cơ thể
		for _c in range(3 + step):
			_spawn_ember_3d(_malakor_node.position + Vector3(randf_range(-0.7, 0.7), randf_range(0.4, 2.0), 0.15), Color(0.86, 0.6, 1.0) if randf() < 0.5 else Color(1.0, 0.92, 0.7))
		_chest_light.light_color = Color(1.0, 0.96, 0.85)
		_chest_light.light_energy = lerpf(2.8, 16.0, pct)
		_chest_light.omni_range = lerpf(12.0, 28.0, pct)
		if step % 2 == 0:
			_spawn_ring_3d(_malakor_node.position, lerpf(2.0, 3.6, pct), Color(0.92, 0.80, 1.0, 0.70), 0.45)
			_spawn_hit_burst_3d(_malakor_node.position + Vector3(0.0, 0.9, 0.2), Color(1.15, 0.95, 1.3, 1.0), lerpf(0.9, 1.5, pct), Color(0.9, 0.7, 1.0), 6)
		_shake(lerpf(0.20, 0.58, pct), 0.22)
		await get_tree().create_timer(0.16).timeout

	# 2. Boss SHATTERS / EXPLODES into blazing 3D crystal shards & blinding shockwaves ("rồi vỡ tung")
	var blast_pos: Vector3 = _malakor_node.position + Vector3(0.0, 1.35, 0.0)
	_play_sfx("hiss", 1.5, 0.68)
	_play_sfx("clang", 1.5, 0.52)
	_flash(Color(0.95, 0.88, 1.0, 0.42), 0.5)
	_shake(0.45, 0.9)
	_spawn_malakor_shatter()
	_malakor_node.visible = false
	_spawn_ring_3d(_malakor_node.position, 7.5, Color(0.95, 0.85, 1.0, 0.85), 0.75)
	_spawn_hit_burst_3d(blast_pos, Color(1.3, 1.1, 1.45, 1.0), 2.2, Color(0.9, 0.75, 1.0), 18)

	await get_tree().create_timer(1.6).timeout

	# 3. Elf (Tiên) & Dwarf (Người Lùn) cry out ("sau đó tiên và người lùn hét lên")
	_cam_target = _aelion_node.position + Vector3(0.8, 0.6, 0.0)
	_shake(0.32, 0.45)
	await get_tree().create_timer(0.28).timeout
	await _say([["Cung thủ Tiên Tộc", "Không xong rồi! Lõi ánh sáng vỡ tung rồi— tránh ra mau!!"]])

	_cam_target = _thrain_node.position + Vector3(-0.8, 0.6, 0.0)
	_shake(0.40, 0.55)
	await get_tree().create_timer(0.28).timeout
	await _say([["Chiến binh Người Lùn", "Giữ chặt lấy!! Ánh sáng đang nuốt chửng tất cả—!!"]])

	# 4. Everything floods PURE BLINDING WHITE ("rồi tất cả trắng xoá") -> silence + drip -> Peacehaven 3D!
	_cam_target = _player.position + Vector3(0.0, 0.8, -0.6)
	_play_sfx("hiss", 2.0, 0.58)
	_shake(0.85, 1.25)
	_spawn_ring_3d(_malakor_node.position, 22.0, Color(1.0, 1.0, 1.0, 1.0), 1.15)
	_spawn_hit_burst_3d(_player.position + Vector3(0.0, 1.2, -1.0), Color(2.0, 2.0, 2.0, 1.0), 11.0, Color(1.0, 1.0, 1.0), 22)

	_flash_rect.color = Color(1.0, 1.0, 1.0, 0.0)
	var tw_white: Tween = create_tween()
	tw_white.tween_property(_flash_rect, "color:a", 1.0, 1.10).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
	await tw_white.finished

	# Abrupt silence over pure blinding white screen -> single water drip -> Peacehaven 3D!
	_drone.stop()
	_heart.stop()
	await get_tree().create_timer(0.75).timeout
	_drip.play()
	await get_tree().create_timer(1.15).timeout

	SaveManager.set_quest("MQ_00_PROLOGUE_WAR", "DONE")
	SaveManager.set_quest("MQ_00_PROLOGUE", "ACTIVE")
	SaveManager.s("kael_status/rot_corruption", 10)
	get_tree().change_scene_to_file("res://scenes/HD2D_Peacehaven.tscn")


func _update_camera(delta: float) -> void:
	if not _cinematic_lock:
		var desired: Vector3 = Vector3(
			clampf(_player.position.x * 0.55, -3.5, 3.5),
			0.75,
			clampf(_player.position.z * 0.50, -2.5, 2.5)
		)
		_cam_target = _cam_target.lerp(desired, clampf(delta * 5.0, 0.0, 1.0))

	var shake_v: Vector3 = Vector3.ZERO
	if _shake_t > 0.0:
		_shake_t -= delta
		shake_v = Vector3(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0), 0.0) * _shake_amp
		if _shake_t <= 0.0:
			_shake_amp = 0.0

	_cam.position = _cam.position.lerp(_cam_target + _cam_offset, clampf(delta * 5.5, 0.0, 1.0)) + shake_v
	_cam.look_at(_cam.position - _cam_offset + _cam_look_add - shake_v, Vector3.UP)


# ------------------------------------------------------------ Malakor shatter (v0.93)
## Cắt chính khung hình hiện tại của Malakor thành các mảnh pixel 3x3, mỗi mảnh là một Sprite3D
## lấy đúng vùng ảnh đó, nằm đúng chỗ trên thân. Vết nứt lan từ ngực ra ngoài: mảnh gần ngực vỡ trước,
## nóng trắng tím rồi nguội dần thành tro tím, phần lớn bay lên như tro, một số rơi nặng xuống đất.
var _frags: Array[Dictionary] = []

func _spawn_malakor_shatter() -> void:
	var tex: Texture2D = _malakor_spr.texture
	if tex == null:
		return
	var img: Image = tex.get_image()
	if img == null:
		return
	if img.is_compressed():
		img.decompress()
	var W: int = img.get_width()
	var H: int = img.get_height()
	var ps: float = _malakor_spr.pixel_size
	var off: Vector2 = _malakor_spr.offset
	var flip: bool = _malakor_spr.flip_h
	var base: Vector3 = _malakor_node.position
	var chest: Vector2 = Vector2(W * 0.5, H * 0.42)
	var cs: int = 3
	var max_d: float = Vector2(W, H).length() * 0.6
	for py in range(0, H, cs):
		for px in range(0, W, cs):
			var opaque: int = 0
			for yy in range(py, mini(py + cs, H)):
				for xx in range(px, mini(px + cs, W)):
					if img.get_pixel(xx, yy).a > 0.5:
						opaque += 1
			if opaque < 3:
				continue
			var sp: Sprite3D = Sprite3D.new()
			sp.texture = tex
			sp.region_enabled = true
			sp.region_rect = Rect2(px, py, mini(cs, W - px), mini(cs, H - py))
			sp.pixel_size = ps
			sp.flip_h = flip
			sp.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
			sp.shaded = false
			sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
			sp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var cx: float = float(px) + cs * 0.5
			var cy: float = float(py) + cs * 0.5
			var lx: float = (cx - W * 0.5 + off.x) * ps
			if flip:
				lx = (W * 0.5 - cx + off.x) * ps
			var ly: float = (H * 0.5 - cy + off.y) * ps
			sp.position = base + Vector3(lx, ly, 0.02)
			add_child(sp)
			var from_chest: Vector2 = Vector2(cx, cy) - chest
			var d: float = from_chest.length() / max_d
			var dir3: Vector3 = Vector3(from_chest.x * (-1.0 if flip else 1.0), -from_chest.y, randf_range(-6.0, 6.0)).normalized()
			var heavy: bool = randf() < 0.35
			var spd: float = randf_range(1.2, 3.4) if heavy else randf_range(0.5, 1.6)
			_frags.append({
				"spr": sp,
				"t": 0.0,
				"delay": d * 0.55 + randf_range(0.0, 0.10),
				"vel": dir3 * spd + Vector3(0.0, randf_range(0.6, 2.2) if heavy else randf_range(0.2, 0.7), 0.0),
				"heavy": heavy,
				"spin": randf_range(-7.0, 7.0),
				"dur": randf_range(1.1, 1.7) if heavy else randf_range(1.6, 2.6),
				"home": sp.position,
				"phase": randf() * TAU,
			})


func _update_frags(delta: float) -> void:
	for i in range(_frags.size() - 1, -1, -1):
		var f: Dictionary = _frags[i]
		f["t"] = float(f["t"]) + delta
		var sp: Sprite3D = f["spr"]
		var t: float = float(f["t"])
		var dl: float = float(f["delay"])
		if t < dl:
			# Rung bần bật & nóng dần trước khi vết nứt chạm tới mảnh này
			var k: float = t / maxf(dl, 0.01)
			sp.position = (f["home"] as Vector3) + Vector3(randf_range(-0.012, 0.012), randf_range(-0.012, 0.012), 0.0) * (1.0 + k * 2.0)
			var g: float = lerpf(1.15, 1.9, k)
			sp.modulate = Color(g, g * 0.92, g * 1.12, 1.0)
			continue
		var lt: float = t - dl
		var frac: float = clampf(lt / float(f["dur"]), 0.0, 1.0)
		var vel: Vector3 = f["vel"]
		if f["heavy"]:
			vel.y -= 9.0 * delta
			vel *= 1.0 - 0.6 * delta
		else:
			# Tro nhẹ: lơ lửng bay lên, uốn lượn theo gió nóng
			vel.y += 0.9 * delta
			vel.x += sin(lt * 3.0 + float(f["phase"])) * 0.8 * delta
			vel *= 1.0 - 1.1 * delta
		f["vel"] = vel
		sp.position += vel * delta
		if sp.position.y < 0.03:
			sp.position.y = 0.03
			vel.y = absf(vel.y) * 0.25
			vel.x *= 0.5
			vel.z *= 0.5
			f["vel"] = vel
		sp.rotation.z += float(f["spin"]) * delta
		# Màu: trắng nóng -> màu gốc -> tro tím xám, rồi tan biến
		var c: Color
		if frac < 0.12:
			c = Color(2.1, 1.8, 2.4).lerp(Color(1.1, 0.95, 1.2), frac / 0.12)
		else:
			c = Color(1.1, 0.95, 1.2).lerp(Color(0.40, 0.26, 0.55), (frac - 0.12) / 0.88)
		c.a = clampf(1.0 - maxf(0.0, (frac - 0.6) / 0.4), 0.0, 1.0)
		sp.modulate = c
		var sc: float = lerpf(1.0, 0.45, frac)
		sp.scale = Vector3(sc, sc, sc)
		if randf() < 0.004:
			_spawn_ember_3d(sp.position, Color(0.86, 0.6, 1.0))
		if frac >= 1.0:
			sp.queue_free()
			_frags.remove_at(i)
