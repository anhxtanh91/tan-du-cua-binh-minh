extends Node3D
## CHƯƠNG 1: LỜI CẦU NGUYỆN MỤC NÁT (`MQ_01_ROTTING_PRAYER`) — TRUE 3D HD-2D
## Triển khai trọn vẹn 5 khu vực 3D nối liền khớp bản đồ Làng Peacehaven & Nội thất Buồng sau Nhà Thờ:
## 1. `Map_Church_Backroom` (Cảnh 1–2: Tỉnh giấc, nhói cánh tay trái MR 10%, nhặt kiếm & thẻ KAEL, thoại Lyra)
## 2. `Map_Village_Peacehaven` (Cảnh 3, Stage 0 & 2: Bản đồ vòng tròn kết giới vàng, Giếng, Bảng thông báo,
##    Nhà Thờ, Lò Rèn Garan, Nhà Trưởng Làng Maren, Nghĩa Trang, Kho Bramwell, Cổng Tây -> Rừng Dawnlight)
## 3. `Map_Church_Interior` (Nhà Thờ ban ngày gặp Lyra HEALER; ban đêm 22:00 vệt máu đen sau tấm rèm -> Hầm Mộ)
## 4. `Map_Dawnlight_Woods` (Hái 3 Thảo Mộc Ánh Sáng `item_sun_herb`, nhặt `RELIC_OLD_WATCHTOWER`, chiến đấu Quỷ Tro)
## 5. `Map_Church_Crypt` (Cutscene Lyra biến dị hút sinh lực Toma -> đọc `item_lyra_diary` -> 3 nhánh định mệnh -> Cầu nối Chương 2)

const HUD_SCRIPT: GDScript = preload("res://scripts/hud.gd")
const BUILDERS := preload("res://scripts/hd2d/ch1_builders.gd")
const SCHED := preload("res://scripts/hd2d/npc_schedule.gd")
const LYRA_BOSS := preload("res://scripts/hd2d/lyra_boss.gd")
const WOODS := preload("res://scripts/hd2d/woods_big.gd")
const VLEVELS := preload("res://scripts/hd2d/village_levels.gd")
const SIDE_QUESTS := preload("res://scripts/hd2d/ch1_side_quests.gd")
const MAIN_QUEST := preload("res://scripts/hd2d/ch1_main_quest.gd")
const OCTO := preload("res://scripts/hd2d/octo_terrain.gd")
## v0.94: đồng hồ chạy liên tục — 1 giây thực = 2 phút trong game (24h = 12 phút), giống GDD.
const CLOCK_SPEED: float = 2.0
const TOD_ANCHORS: Array[float] = [360.0, 720.0, 930.0, 1095.0, 1320.0]

# World-space layout v1.1. Outdoor chunks are placed by matching their exit/entry
# anchors, not in isolated 120m slots. Indoor rooms remain private portal spaces.
# All positions are metres in the same persistent world coordinate system.
const ZONE_OFFSETS: Dictionary = {
	"village": Vector3(0.0, 0.0, 0.0),
	"woods": Vector3(-79.8, 0.0, -4.0),
	"grove": Vector3(-146.0, 0.0, -12.0),
	"well": Vector3(-82.8, 0.0, 39.6),
	"camp": Vector3(-40.4, 0.0, 39.6),
	"wagon": Vector3(-38.8, 0.0, -47.2),
	"cliff": Vector3(-88.8, 0.0, -46.8),
	"den": Vector3(-109.2, 0.0, 36.8),
	# Interior spaces are kept away from the outdoor playfield. They are portal
	# interiors (church/backroom/crypt), not separate outdoor world maps.
	"backroom": Vector3(0.0, -40.0, 0.0),
	"church": Vector3(0.0, -60.0, 0.0),
	"crypt": Vector3(0.0, -80.0, 0.0),
	"blades": Vector3(56,-40,0),
	"coats": Vector3(84,-40,0),
	"garan_house": Vector3(28.0, -40.0, 0.0),
	"crypt_f1": Vector3(28.0, -60.0, 0.0),
	"crypt_f2": Vector3(28.0, -80.0, 0.0),
}
const OUTDOOR_ZONES: Array[String] = ["village", "woods", "grove", "well", "camp", "wagon", "cliff", "den"]

# Core 3D nodes & UI
var _world_env: WorldEnvironment
var _sun: DirectionalLight3D
var _cam: Camera3D
var _bokeh = null  # đốm sáng bokeh nhiều lớp (bokeh_layer.gd)
var _dof_mat: ShaderMaterial
var _hud: CanvasLayer
var _fade_rect: ColorRect
var _flash_rect: ColorRect

var _zone_roots: Dictionary = {}
var _zone_refs: Dictionary = {}
var _cur_zone: String = "backroom"
var _is_night: bool = false
var _tod_idx: int = 1 # 0=Afternoon, 1=Morning 06:00, 2=Sunset, 3=Night 22:00
var _last_tod_ms: int = 0
var _time_acc: float = 0.0
var _cinematic_lock: bool = false
## Lối ra ở mép bản đồ ngoài trời: Kael bước tới là tự sang khu mới, không cần ấn F (người dùng chọn).
## Cửa nhà/hầm vẫn ấn F như cũ.
const EDGE_EXITS: Array[String] = ["west_gate", "woods_to_village", "sq_to_grove", "sq_to_well", "sq_to_wagon",
	"sq_grove_exit", "sq_well_exit", "sq_to_camp", "sq_camp_exit", "sq_wagon_exit",
	"mq_to_cliff", "mq_to_den", "mq_cliff_exit", "mq_den_exit"]
# Direction out of the current area. The opposite side uses the same plane.
const CROSSINGS := {
	"west_gate": Vector2.LEFT, "woods_to_village": Vector2.RIGHT,
	"sq_to_grove": Vector2.LEFT, "sq_grove_exit": Vector2.RIGHT,
	"sq_to_camp": Vector2.RIGHT, "sq_camp_exit": Vector2.LEFT,
	"sq_to_wagon": Vector2.UP, "sq_wagon_exit": Vector2.DOWN,
	"mq_to_cliff": Vector2.UP, "mq_cliff_exit": Vector2.DOWN,
	"sq_to_well": Vector2.DOWN, "sq_well_exit": Vector2.UP,
	"mq_to_den": Vector2.DOWN, "mq_den_exit": Vector2.UP,
}
var _safe_floor := Vector3.ZERO
var _safe_zone := ""
var _edge_busy: bool = false
var _cam_target: Vector3 = Vector3.ZERO
var _cam_offset: Vector3 = Vector3(0.0, 5.2, 8.8)
var _cam_look_add: Vector3 = Vector3(0.0, 0.9, -0.6)
var _shake_amp: float = 0.0
var _shake_t: float = 0.0

# Chapter 1 Story Sub-State
var _woke_moved: bool = false
var _sword_picked: bool = false
var _lyra_intro_done: bool = false
var _maren_intro_done: bool = false
var _herbs_collected: int = 0
var _relic_watchtower_picked: bool = false
var _crypt_cutscene_seen: bool = false
var _diary_read: bool = false
var _ch2_bridge_seen: bool = false

# Player (Kael) 3D state & combat (for Dawnlight Woods)
var _player: CharacterBody3D
var _player_spr: Sprite3D
var _night_glow:=OmniLight3D.new()
var _kael_walk_tex: Texture2D
var _kael_act_tex: Texture2D
var _thrall_combat_tex: Texture2D
var _slash_hero_tex: Texture2D
var _slash_crimson_tex: Texture2D
var _hit_starburst_tex: Texture2D
var _p_dir_idx: int = 0
var _p_facing_vec: Vector2 = Vector2(0.0, 1.0)
var _p_face_left: bool = false
var _p_anim_t: float = 0.0
var _p_moving: bool = false
var _p_sprinting: bool = false
var _p_hp: float = 100.0
var _p_max_hp: float = 100.0
var _p_st: float = 100.0
var _p_max_st: float = 100.0
var _p_atk_cd: float = 0.0
var _p_combo: int = 0
var _p_combo_reset: float = 0.0
var _slash_t: float = 0.0
var _strike_dir := 0
var _diagonal_tex: Texture2D
var _slash_row: int = 1
var _p_dash_t: float = 0.0
var _p_dash_cd: float = 0.0
var _p_dash_dir: Vector2 = Vector2.ZERO
var _p_parry_t: float = 0.0
var _p_guarding: bool = false
var _p_hurt_t: float = 0.0

# Dynamic NPCs, interactables, enemies & VFX
var _npcs: Array[Dictionary] = []
var _interactables: Array[Dictionary] = []
var _woods_enemies: Array[Dictionary] = []
var _slashes: Array[Dictionary] = []
var _bursts: Array[Dictionary] = []
var _sparks: Array[Dictionary] = []
var _shards: Array[Dictionary] = []
var _bubble_tex: ImageTexture
var _bubble_hi_tex: ImageTexture
var _sfx: Dictionary = {}

# Special story NPC handles
var _lyra_backroom: Node3D
var _lyra_backroom_spr: Sprite3D
var _lyra_church: Node3D
var _lyra_crypt: Node3D
var _toma_crypt: Node3D
var _lyra_boss = null # Boss "Lyra Hóa Quỷ" (nhánh phá huỷ Pha Lê)
var _lyra_fight_on: bool = false
var _side = null # 4 nhiệm vụ phụ Chương 1
var _main = null # các chặng thêm của nhiệm vụ chính Chương 1
var _maren_village: Node3D
var _garan_village: Node3D
var _child_village: Node3D

# v0.94 — đồng hồ 24h & lịch trình dân làng
var _minutes: float = 360.0
var _village_graph: AStar3D
var _sched_npcs: Array[Dictionary] = []
var _zzz_marks: Dictionary = {}
var _light_acc: float = 0.0
var _target_light := {}
var _shown_light := {}
var _street_lights: Array[Node] = []
var _air_layers: Array[Node] = []
var _kael_ext_tex: Texture2D
var _p_sitting: bool = false


var south
const SEAM=170.0

# Switch controllers across the entire south meadow, with a small return margin.
func at_south_meadow(p:Vector2) -> bool:
	return p.x>=-26.25 and p.x<=62.75 and p.y>=33

func _connect_south() -> void:
	if south!=null: return
	south=preload("res://scenes/HD2D_South.tscn").instantiate()
	_grass.set_shader_parameter("coast_open",true)
	_side.river.outlet.show()
	south.host=self
	south.position.z=SEAM
	add_child(south)
	_ch2_bridge_seen=true

func _ready() -> void:
	var resume_south:bool=SaveManager.g("hd2d/zone")=="south" and SaveManager.flag("hd2d_resume")==true
	if resume_south:
		SaveManager.s("hd2d/zone","village")
		SaveManager.s("hd2d/pos",[0,.06,25.8])
	_load_assets()
	_build_audio()
	_build_bubble_textures()
	_build_environment_and_lights()
	_build_all_zones()
	_build_player()
	_build_all_npcs_and_interactables()
	_build_landscape()
	_build_camera()
	_bokeh = load("res://scripts/hd2d/bokeh_layer.gd").new()
	add_child(_bokeh)
	_bokeh.setup(_cam)
	_build_hud_and_overlays()

	# Initialize Chapter 1 SaveManager state faithfully per 02.Chuong_1.md!
	SaveManager.s("kael_status/current_chapter", 1)
	if int(SaveManager.g("kael_status/rot_corruption", 0)) < 10:
		SaveManager.s("kael_status/rot_corruption", 10)
	if SaveManager.quest("MQ_01_ROTTING_PRAYER") == "LOCKED" or SaveManager.quest("MQ_01_ROTTING_PRAYER") == "":
		SaveManager.s("kael_status/assumed_name", "???")
		_start_chapter1_opening()
	else:
		# Resume cleanly in Peacehaven Square if already started
		_sword_picked = true
		_lyra_intro_done = true
		_woke_moved = true
		var rz: String = str(SaveManager.g("hd2d/zone", ""))
		var rp = SaveManager.g("hd2d/pos", null)
		if SaveManager.flag("hd2d_resume") and ZONE_OFFSETS.has(rz) and typeof(rp) == TYPE_ARRAY and rp.size() == 3:
			# v1.04: tải bản lưu từ menu — về đúng vùng, chỗ đứng, giờ và máu lúc lưu
			SaveManager.set_flag("hd2d_resume", false)
			_set_clock(float(SaveManager.g("hd2d/minutes", _minutes)))
			GS.day = int(SaveManager.g("hd2d/day", GS.day))
			_herbs_collected = clampi(int(SaveManager.g("herbs", 0)), 0, 3)
			_diary_read = SaveManager.has_item("item_lyra_diary")
			_p_hp = clampf(float(SaveManager.g("hd2d/hp", _p_max_hp)), 1.0, _p_max_hp)
			var restored := _restore_trail(rz,Vector3(float(rp[0]),float(rp[1]),float(rp[2])))
			_enter_zone(rz,restored,false)
		else:
			_enter_zone("village", Vector3(0.0, 0.05, 10.4), false)
		_refresh_story_entities()
		_sync_hud()
		# v0.94: đường "tiếp tục" trước đây để màn hình đen (lớp mờ dần không được tắt)
		create_tween().tween_property(_fade_rect, "color:a", 0.0, 0.6)


	if SaveManager.quest("MQ_02_BLIND_LIGHTHOUSE") in ["ACTIVE","COMPLETED"]:
		_connect_south()
		if resume_south: south.enter_road(south.pos)

# A pre-1.24 save can be inside a new bank or on the former southern bridge.
func _restore_trail(zone: String, local: Vector3) -> Vector3:
	if zone not in ["woods","camp","well"]:
		return local
	if zone=="woods" and local.z>13.0 and local.z<25.8 and local.x>-2.15 and local.x<0.5:
		return Vector3(-3,0.42,local.z)
	var world: Vector3 = ZONE_OFFSETS[zone]+local
	for wall in get_tree().get_nodes_in_group("occluder_terrain"):
		if not _zone_roots[zone].is_ancestor_of(wall):
			continue
		var size: Vector3 = wall.get_meta("occ_shape")
		var delta: Vector3 = world-wall.global_position
		if delta.y>=size.y or Vector2(delta.x/size.x,delta.z/size.z).length()>1.06:
			continue
		if zone=="camp":
			return Vector3(-7,0.05,1.5)
		var lines: Array = WOODS.PATHS.values() if zone=="woods" else [preload("res://scripts/hd2d/ch1_side_builders.gd").LAKE_TRAIL]
		var closest := Vector2.ZERO
		var distance := INF
		for points in lines:
			for point in WOODS.smooth(points,0.45):
				var gap := Vector2(local.x,local.z).distance_squared_to(point)
				if gap<distance and absf(point.x)<55.5 and absf(point.y)<34.4:
					distance = gap
					closest = point
		return Vector3(closest.x,0.05,closest.y)
	return local


func _load_assets() -> void:
	_kael_walk_tex = load("res://assets/anim8/kael.png")
	_diagonal_tex = preload("res://scripts/hd2d/kael_diagonal.gd").build(_kael_walk_tex)
	_kael_ext_tex = load("res://assets/anim8/ext/kael.png")
	_kael_act_tex = load("res://assets/hd2d/kael_actions.png")
	_thrall_combat_tex = load("res://assets/hd2d/thrall_combat.png")
	_slash_hero_tex = load("res://assets/hd2d/slash_hero.png")
	_slash_crimson_tex = load("res://assets/hd2d/slash_crimson.png")
	_hit_starburst_tex = load("res://assets/hd2d/hit_starburst.png")


func _build_audio() -> void:
	for k in ["clang", "hiss", "horn", "glitch"]:
		var p: AudioStreamPlayer = AudioStreamPlayer.new()
		var path: String = "res://assets/audio/prologue_%s.wav" % k
		if ResourceLoader.exists(path):
			p.stream = load(path)
		add_child(p)
		_sfx[k] = p


func _play_sfx(k: String, db: float = -5.0, pitch: float = 1.0) -> void:
	if not _sfx.has(k):
		return
	var p: AudioStreamPlayer = _sfx[k]
	if p.stream == null:
		return
	p.volume_db = db
	p.pitch_scale = pitch
	p.play()


var _quest_excl_tex: ImageTexture
var _side_excl_tex: ImageTexture
var _main_offer_tex: ImageTexture
var _side_offer_tex: ImageTexture


func _build_bubble_textures() -> void:
	_bubble_tex = _make_speech_bubble(Color(0.96, 0.94, 0.88, 0.92), Color(0.22, 0.17, 0.14, 1.0))
	_bubble_hi_tex = _make_speech_bubble(Color(1.0, 0.94, 0.72, 1.0), Color(0.75, 0.45, 0.10, 1.0))
	_quest_excl_tex = _quest_icon(false, false)
	_side_excl_tex = _quest_icon(false, true)
	_main_offer_tex = _quest_icon(true, false)
	_side_offer_tex = _quest_icon(true, true)


func _quest_icon(offer: bool, side: bool) -> ImageTexture:
	var fill := Color("ff4035") if side else Color("ffda22")
	var shine := Color("ff9984") if side else Color("fff5ad")
	var edge := Color("340d08") if side else Color("392400")
	var img := Image.create(18, 24, false, Image.FORMAT_RGBA8)
	var bars: Array[Rect2i] = [Rect2i(7, 18, 4, 4)]
	if offer:
		bars.append_array([Rect2i(5, 2, 8, 4), Rect2i(3, 4, 4, 4),
			Rect2i(11, 4, 4, 7), Rect2i(8, 9, 5, 4), Rect2i(7, 11, 4, 4)])
	else:
		bars.append(Rect2i(7, 3, 4, 12))
	for bar in bars:
		img.fill_rect(bar.grow(1), edge)
	for bar in bars:
		img.fill_rect(bar, fill)
		img.fill_rect(Rect2i(bar.position, Vector2i(1, bar.size.y)), shine)
	return ImageTexture.create_from_image(img)


func _make_speech_bubble(bg: Color, border: Color) -> ImageTexture:
	var w: int = 24
	var h: int = 18
	var img: Image = Image.create(w, h, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	for y in range(1, 13):
		for x in range(2, w - 2):
			if (x == 2 or x == w - 3) and (y == 1 or y == 12):
				continue
			var is_edge: bool = (y == 1 or y == 12 or x == 2 or x == w - 3)
			img.set_pixel(x, y, border if is_edge else bg)
	for dy in range(4):
		var half: int = 3 - dy
		for dx in range(-half, half + 1):
			var px: int = 12 + dx
			var py: int = 13 + dy
			if px >= 0 and px < w and py >= 0 and py < h:
				img.set_pixel(px, py, border if (abs(dx) == half or dy == 3) else bg)
	var dot: Color = Color(0.20, 0.15, 0.12, 1.0)
	for cx in [7, 12, 17]:
		for dy in range(2):
			for dx in range(2):
				img.set_pixel(cx + dx - 1, 6 + dy, dot)
	return ImageTexture.create_from_image(img)


func _build_environment_and_lights() -> void:
	_world_env = WorldEnvironment.new()
	var env: Environment = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky: Sky = Sky.new()
	var sm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.22, 0.48, 0.80)
	sm.sky_horizon_color = Color(0.78, 0.84, 0.90)
	sm.ground_horizon_color = Color(0.52, 0.62, 0.56)
	sm.ground_bottom_color = Color(0.20, 0.28, 0.24)
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.42, 0.42, 0.46)
	env.ambient_light_energy = 0.45
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.90
	env.fog_enabled = true
	env.fog_light_color = Color(0.75, 0.78, 0.80)
	env.fog_density = 0.008
	_world_env.environment = env
	add_child(_world_env)

	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = true
	_sun.shadow_blur = 1.5
	_sun.shadow_bias = 0.04
	_sun.directional_shadow_max_distance = 30.0
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	_sun.light_color = Color(1.0, 0.94, 0.82)
	_sun.light_energy = 1.02
	_sun.rotation_degrees = Vector3(-40.0, -32.0, 0.0)
	add_child(_sun)


# Playable clearings, in metres around each quest origin. The same plan
# controls both scenery placement and the visibility of neighbouring regions.
const EXTENTS := {
	"woods": Vector2(57,36), "village": Vector2(44.5,44.5),
	"grove": Vector2(12,10), "well": Vector2(22,10), "camp": Vector2(12,10),
	"den": Vector2(13,9.9), "cliff": Vector2(12,10), "wagon": Vector2(12,10)
}
var _land := Node3D.new()
var _areas := {}
var _last_view := Vector2.INF
var _occlusion_clock := 0.0
var _grass_state := Vector2(-1,-1)
var _grass: ShaderMaterial
var _local_trees: Array = []
var _local_rocks: Array = []
var _last_cell := Vector2i(9999,9999)
var _tree_grid := {}
var _rock_grid := {}


func _area_center(zone: String) -> Vector2:
	if zone == "village":
		return Vector2(18.25,0)
	if zone == "den":
		return Vector2(2,0)
	return Vector2(10,0) if zone == "well" else Vector2.ZERO


func _build_landscape() -> void:
	_land.name = "PeacehavenValley"
	add_child(_land)
	var terrain: MeshInstance3D = _zone_roots["woods"].get_node("ground")
	terrain.reparent(_land,true)
	# This body must outlive zone activation changes, including a dash across a seam.
	_zone_roots["woods"].get_node("ground_body").reparent(_land,true)
	_grass = terrain.material_override
	for key in OUTDOOR_ZONES:
		var origin: Vector3 = ZONE_OFFSETS[key]
		var half: Vector2 = EXTENTS[key]
		_areas[key] = Rect2(Vector2(origin.x,origin.z)+_area_center(key)-half,half*2)
	WOODS.landscape(_land,_areas)
	OCTO.add_sway(_land)
	_street_lights = get_tree().get_nodes_in_group("outdoor_lanterns")
	_air_layers = get_tree().get_nodes_in_group("octo_day_fx")
	for group in ["occluder_tree","occluder_terrain"]:
		var grid: Dictionary = _tree_grid if group == "occluder_tree" else _rock_grid
		for obj in get_tree().get_nodes_in_group(group):
			if obj.is_queued_for_deletion():
				continue
			var pos: Vector3 = obj.global_position
			var cell := Vector2i(floori(pos.x/16),floori(pos.z/16))
			if not grid.has(cell):
				grid[cell] = []
			grid[cell].append(obj)


func _update_view(force: bool = false) -> void:
	var pos := Vector2(_player.position.x,_player.position.z)
	if not force and pos.distance_squared_to(_last_view) < 4.0:
		return
	_last_view = pos
	var outdoors := _cur_zone in OUTDOOR_ZONES
	_land.visible = outdoors
	if outdoors:
		var state := Vector2(_side.wither_level(),1.0 if _side.sq("sq01") == "TOOK_STONE" else 0.0)
		if state != _grass_state:
			_grass_state = state
			_grass.set_shader_parameter("drought", state.x)
			_grass.set_shader_parameter("grove_loss",state.y)
	for key in OUTDOOR_ZONES:
		var rect: Rect2 = _areas[key]
		var root: Node3D = _zone_roots[key]
		var margin := 23.0 if root.visible else 20.0
		root.visible = outdoors and (key == _cur_zone or rect.grow(margin).has_point(pos))
	var cell := Vector2i((pos/16.0).floor())
	if not force and cell == _last_cell:
		return
	_last_cell = cell
	var trees: Array = []
	var rocks: Array = []
	if outdoors:
		for x in range(-1,2):
			for z in range(-1,3):
				var k := cell + Vector2i(x,z)
				trees.append_array(_tree_grid.get(k,[]))
				rocks.append_array(_rock_grid.get(k,[]))
	for wall in _local_rocks:
		if is_instance_valid(wall) and wall.get_meta("fade",0.0) > 0.0 and not wall in rocks:
			_fade_terrain_wall(wall,0.0,1.0)
	for tree in _local_trees:
		if is_instance_valid(tree) and tree.get_meta("fade",0.0) > 0.0 and not tree in trees:
			tree.set_meta("fade",0.0)
			tree.modulate.a = 1.0
			tree.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_local_trees = trees
	_local_rocks = rocks


func _build_all_zones() -> void:
	for zid in ["backroom", "village", "church", "crypt", "woods"]:
		var root: Node3D = Node3D.new()
		root.name = "Zone_" + zid
		root.position = ZONE_OFFSETS[zid]
		root.visible = zid in OUTDOOR_ZONES
		add_child(root)
		_zone_roots[zid] = root

	_zone_refs["backroom"] = BUILDERS.build_church_backroom(_zone_roots["backroom"])
	_zone_refs["village"] = BUILDERS.build_peacehaven_village(_zone_roots["village"])
	_zone_refs["church"] = BUILDERS.build_church_interior(_zone_roots["church"])
	_zone_refs["crypt"] = BUILDERS.build_church_crypt(_zone_roots["crypt"])
	_zone_refs["woods"] = WOODS.build(_zone_roots["woods"])  # v1.03: rừng rộng, đường rẽ nhánh, suối, cầu gỗ


func _build_player() -> void:
	_player = CharacterBody3D.new()
	_player.name = "Kael3D"
	var cs: CollisionShape3D = CollisionShape3D.new()
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.24
	cap.height = 1.35
	cs.shape = cap
	cs.position = Vector3(0.0, 0.675, 0.0)
	_player.add_child(cs)

	_player_spr = Sprite3D.new()
	_player_spr.texture = _kael_walk_tex
	_player_spr.hframes = 12
	_player_spr.vframes = 16
	_player_spr.frame_coords = Vector2i(0, 0)
	_player_spr.pixel_size = 0.035
	_player_spr.offset = Vector2(0.0, 27.0)
	_player_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_player_spr.shaded = true
	_player_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_player_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_player.floor_max_angle = deg_to_rad(52.0)
	_player.floor_snap_length = 0.35
	_player.add_child(_player_spr)
	_night_glow.name="KaelNightGlow"
	_night_glow.position=Vector3(0,1.16,.64)
	_night_glow.light_color=Color("ffda9c")
	_night_glow.omni_range=3.65
	_night_glow.omni_attenuation=1.55
	_night_glow.light_energy=0
	_night_glow.light_specular=0
	_night_glow.shadow_enabled=false
	_player.add_child(_night_glow)
	add_child(_player)


func _spawn_npc_in(zone: String, id: String, display_name: String, sheet: String, local_pos: Vector3, dir_i: int, px: float = 0.035) -> Node3D:
	var parent: Node3D = _zone_roots[zone]
	var root: Node3D = Node3D.new()
	root.position = local_pos
	parent.add_child(root)

	var path: String = "res://assets/anim8/%s.png" % sheet
	var spr: Sprite3D = Sprite3D.new()
	if ResourceLoader.exists(path):
		spr.texture = load(path)
	spr.hframes = 12
	spr.vframes = 16
	spr.frame_coords = Vector2i(0, dir_i)
	spr.pixel_size = px
	spr.offset = Vector2(0.0, 27.0)
	spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	spr.shaded = true
	spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	root.add_child(spr)

	var bub: Sprite3D = Sprite3D.new()
	bub.texture = _bubble_tex
	bub.pixel_size = 0.017
	bub.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	bub.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	bub.shaded = false
	bub.position = Vector3(0.0, 2.05 if px >= 0.030 else 1.72, 0.0)
	root.add_child(bub)

	_npcs.append({
		"zone": zone,
		"id": id,
		"name": display_name,
		"node": root,
		"spr": spr,
		"bub": bub,
		"bub_y": bub.position.y,
		"dir": dir_i,
		"moving": false,
		"phase": randf() * TAU,
		"base_tex": spr.texture,
	})
	return root


## v1.03e: làng có nhiều tầng đất — NPC đi theo mặt đất/bậc thang; Kael được dịch chuyển vào trong khối tầng thì đặt lên mặt tầng.
func _ground_village_npcs() -> void:
	if _cur_zone != "village":
		return
	for n in _npcs:
		if str(n["zone"]) != "village":
			continue
		var node: Node3D = n["node"]
		if node == null or not is_instance_valid(node):
			continue
		node.position.y = VLEVELS.ground_y(node.position.x, node.position.z)
		if not node.is_in_group("village_npc"):
			node.add_to_group("village_npc")   # chim ở bảng thông báo bay khi dân làng đi ngang


func _snap_village_heights() -> void:
	if _cur_zone == "village" and _player != null:
		var lp: Vector3 = _player.position - ZONE_OFFSETS["village"]
		var gy: float = VLEVELS.ground_y(lp.x, lp.z)
		if lp.y < gy - 0.3:
			_player.position.y = ZONE_OFFSETS["village"].y + gy + 0.05
			_player.velocity.y = 0.0


func _add_interactable(zone: String, id: String, label: String, local_pos: Vector3, radius: float = 2.0) -> void:
	if zone == "village":
		local_pos.y = maxf(local_pos.y, VLEVELS.ground_y(local_pos.x, local_pos.z))
	_interactables.append({
		"zone": zone,
		"id": id,
		"label": label,
		"pos": local_pos,
		"radius": radius,
	})


func _make_hp_bar_3d(parent: Node3D, y_height: float, width_m: float, fill_col: Color) -> Dictionary:
	var root: Node3D = Node3D.new()
	root.position = Vector3(0.0, y_height, 0.0)
	parent.add_child(root)
	var bg_m: MeshInstance3D = MeshInstance3D.new()
	var bg_q: QuadMesh = QuadMesh.new()
	bg_q.size = Vector2(width_m + 0.08, 0.15)
	bg_m.mesh = bg_q
	var bg_mat: StandardMaterial3D = StandardMaterial3D.new()
	bg_mat.albedo_color = Color(0.06, 0.05, 0.09, 0.90)
	bg_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	bg_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	bg_mat.billboard_keep_scale = true
	bg_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	bg_mat.render_priority = 6
	bg_m.material_override = bg_mat
	root.add_child(bg_m)
	var fill_m: MeshInstance3D = MeshInstance3D.new()
	var fq: QuadMesh = QuadMesh.new()
	fq.size = Vector2(width_m, 0.09)
	fill_m.mesh = fq
	var fmat: StandardMaterial3D = StandardMaterial3D.new()
	fmat.albedo_color = fill_col
	fmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	fmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	fmat.billboard_keep_scale = true
	fmat.render_priority = 7
	fill_m.material_override = fmat
	fill_m.position = Vector3(0.0, 0.0, 0.01)
	root.add_child(fill_m)
	return {"root": root, "fill": fill_m}


func _build_all_npcs_and_interactables() -> void:
	# --- BACKROOM (Map_Church_Backroom -> connects to Gian chính Nhà Thờ!) ---
	_lyra_backroom = _spawn_npc_in("backroom", "lyra_backroom", "Nữ tu Lyra", "lyra", Vector3(-2.8, 0.0, 1.85), 6, 0.035)
	_lyra_backroom.visible = false
	_lyra_backroom_spr = _lyra_backroom.get_child(0) as Sprite3D
	# Dedicated gentle warm light on Lyra so she's always bright & crystal clear!
	var ly_ol: OmniLight3D = OmniLight3D.new()
	ly_ol.light_color = Color(1.0, 0.92, 0.78)
	ly_ol.light_energy = 0.45
	ly_ol.omni_range = 3.0
	ly_ol.position = Vector3(0.0, 1.4, 0.55)
	_lyra_backroom.add_child(ly_ol)

	_add_interactable("backroom", "stool_gear", "Kiểm tra kiếm & thẻ tên", Vector3(0.55, 0.0, -1.95), 2.1)
	_add_interactable("backroom", "backroom_bed", "Nghỉ tới đêm (22:00)", Vector3(2.0, 0.0, -1.1), 2.0)
	_add_interactable("backroom", "backroom_door", "Ra Gian Chính Nhà Thờ", Vector3(-2.9, 0.0, 1.85), 2.1)

	# --- VILLAGE (Map_Village_Peacehaven — wide clearances, ZERO stuck NPCs/benches!) ---
	_maren_village = _spawn_npc_in("village", "maren", "Trưởng làng Maren", "maren", Vector3(-1.8, 0.0, 2.5), 0)
	_garan_village = _spawn_npc_in("village", "garan", "Thợ rèn Garan", "garan", Vector3(-7.0, 0.0, 10.2), 0)
	_child_village = _spawn_npc_in("village", "child", "Đứa trẻ bên giếng", "boy1", Vector3(1.8, 0.0, 1.8), 2, 0.027)
	_spawn_npc_in("village", "bram", "Thương nhân Bram", "bram", Vector3(10.6, 0.0, 2.2), 2)
	_spawn_npc_in("village", "hanna", "Cô Hanna", "hanna", Vector3(4.2, 0.0, 5.4), 1)
	_spawn_npc_in("village", "elder_f", "Bà cụ Elma", "elder_f", Vector3(-3.8, 0.0, 1.6), 6)
	_add_interactable("village", "notice_board", "Đọc Bảng Thông Báo", Vector3(3.05, 0.0, -1.2), 2.5)
	for i in range(BUILDERS.VILLAGE_BENCHES.size()):
		var seat: Vector2 = BUILDERS.VILLAGE_BENCHES[i]
		_add_interactable("village","bench_sit_%d"%i,"Ngồi nghỉ (thời gian trôi nhanh)",Vector3(seat.x,0,seat.y+0.5),1.35)
	_add_interactable("village", "enter_church", "Vào Gian Chính Nhà Thờ", BUILDERS.CHURCH_FRONT + Vector3(0,0,0.8), 2.6)
	_add_interactable("village", "maren_door", "Gõ cửa nhà Maren", Vector3(5.0, 0.0, -6.8), 2.8)
	_add_interactable("village", "west_gate", "Ra Rừng Dawnlight", Vector3(-24.2, 0.0, 0.0), 3.2)

	# --- CHURCH INTERIOR (Map_Church_Interior — Gian chính Nhà Thờ, East door connects to Backroom!) ---
	_lyra_church = _spawn_npc_in("church", "lyra_church", "Nữ tu Lyra", "lyra", Vector3(0.0, 0.14, -3.3), 0, 0.035)
	_add_interactable("church", "church_exit", "Ra Đồi Nhà Thờ Peacehaven", Vector3(0.0, 0.0, 6.2), 2.8)
	_add_interactable("church", "church_to_backroom", "Vào Buồng Trong Nhà Thờ", Vector3(5.6, 0.0, -4.8), 2.4)
	_add_interactable("church", "church_curtain", "Vén tấm rèm sau bệ thờ", Vector3(0.0, 0.28, -5.8), 2.4)

	# --- CHURCH CRYPT (Map_Church_Crypt) ---
	_lyra_crypt = _spawn_npc_in("crypt", "lyra_crypt", "Lyra (Biến dị)", "lyra_dark", Vector3(-1.35, 0.36, -2.2), 0, 0.035)
	_toma_crypt = _spawn_npc_in("crypt", "toma_crypt", "Kẻ lữ hành Toma", "toma", Vector3(0.0, 0.36, -1.6), 0, 0.034)
	_add_interactable("crypt", "lyra_diary", "Đọc Nhật Ký Đẫm Máu", Vector3(-2.8, 0.0, 2.8), 2.4)
	_add_interactable("crypt", "crypt_exit", "Lên lại Nhà Thờ", Vector3(0.0, 0.0, 6.2), 2.8)

	# --- DAWNLIGHT WOODS (Map_Dawnlight_Woods) ---
	_add_interactable("woods", "woods_to_village", "Về Làng Peacehaven", WOODS.ANCHORS["village_exit"], 3.0)
	_add_interactable("woods", "watchtower_relic", "Kiểm tra xác lính tuần tra", WOODS.ANCHORS["relic"], 2.4)
	var herbs: Array = _zone_refs["woods"]["herbs"]
	for i in range(herbs.size()):
		var hp: Vector3 = herbs[i]["pos"]
		_add_interactable("woods", "sun_herb_%d" % i, "Hái Thảo Mộc Ánh Sáng", hp, 2.3)

	# v1.04: Rừng Dawnlight không còn Quỷ Tro; ch1_world đặt sói (ban ngày) / bóng ma (ban đêm) ở WOODS.THRALL_POINTS
	_side = SIDE_QUESTS.new()
	_side.build(self)
	_main = MAIN_QUEST.new()
	_main.build(self)
	_side.build_world()
	# v1.03e: làng nằm trên các tầng đất rộng (sau khi mọi module đã đặt đồ vào làng)
	VLEVELS.build(_zone_roots["village"])
	_village_paths(_zone_roots["village"])
	# gió: cây, cỏ, bụi trong mọi khu đều đung đưa
	for zr in _zone_roots.values():
		OCTO.add_sway(zr)
	_setup_schedules()


func _spawn_woods_enemies() -> void:
	var pts: Array[Vector3] = WOODS.THRALL_POINTS
	var parent: Node3D = _zone_roots["woods"]
	for p in pts:
		var root: Node3D = Node3D.new()
		root.position = p
		parent.add_child(root)
		var spr: Sprite3D = Sprite3D.new()
		spr.texture = _thrall_combat_tex
		spr.hframes = 6
		spr.vframes = 3
		spr.frame_coords = Vector2i(0, 0)
		spr.pixel_size = 0.031
		spr.offset = Vector2(0.0, 27.0)
		spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		spr.shaded = true
		spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		root.add_child(spr)
		var hpbar: Dictionary = _make_hp_bar_3d(root, 1.95, 0.95, Color(0.95, 0.24, 0.28))
		_woods_enemies.append({
			"node": root,
			"spr": spr,
			"hpbar": hpbar,
			"home": p,
			"hp": 42.0,
			"max_hp": 42.0,
			"atk_cd": 1.1,
			"windup": 0.0,
			"strike_t": 0.0,
			"stagger": 0.0,
			"hurt": 0.0,
			"dying": false,
			"death_t": 0.0,
			"dead": false,
			"anim_t": randf() * 5.0,
		})


func _build_camera() -> void:
	_cam = Camera3D.new()
	_cam.fov = 36.0
	_cam.near = 0.2
	_cam.far = 62.0
	add_child(_cam)


func _build_hud_and_overlays() -> void:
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

	var fx_layer: CanvasLayer = CanvasLayer.new()
	fx_layer.layer = 8
	add_child(fx_layer)
	_fade_rect = ColorRect.new()
	_fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_rect.color = Color(0.02, 0.01, 0.03, 1.0)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fx_layer.add_child(_fade_rect)

	_flash_rect = ColorRect.new()
	_flash_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_flash_rect.color = Color(1.0, 1.0, 1.0, 0.0)
	_flash_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fx_layer.add_child(_flash_rect)

	# 100% ORIGINAL compact HUD & dialogue box!
	GS.player = null
	_hud = HUD_SCRIPT.new()
	add_child(_hud)
	if _hud.get("minimap") != null:
		_hud.get("minimap").visible = false
	_hud.set_meta("no_minimap", true)
	if _hud.get("vignette") != null:
		_hud.get("vignette").visible = false


# ==============================================================================
# ZONE SWITCHING & ATMOSPHERE
# ==============================================================================
func _enter_zone(zid: String, local_spawn: Vector3, with_fade: bool = true) -> void:
	# Outdoor-to-outdoor movement is a seamless anchor hand-off: both chunks
	# already exist in the persistent world and remain visible. Only portals to
	# indoor spaces use the short fade (no scene/map resource is loaded here).
	var seamless_outdoor: bool = with_fade and _cur_zone in OUTDOOR_ZONES and zid in OUTDOOR_ZONES
	var use_fade: bool = with_fade and not seamless_outdoor
	if use_fade:
		_cinematic_lock = true
		var tw_out: Tween = create_tween()
		tw_out.tween_property(_fade_rect, "color:a", 1.0, 0.25)
		await tw_out.finished

	for k in _zone_roots.keys():
		var root: Node3D = _zone_roots[k] as Node3D
		root.process_mode = Node.PROCESS_MODE_INHERIT if str(k) == zid else Node.PROCESS_MODE_DISABLED
		if not str(k) in OUTDOOR_ZONES:
			root.visible = str(k) == zid
	_cur_zone = zid
	var zoff: Vector3 = ZONE_OFFSETS[zid]
	if not seamless_outdoor:
		if zid in OUTDOOR_ZONES:
			var half: Vector2 = EXTENTS[zid]
			if absf(local_spawn.x-_area_center(zid).x) > half.x + 2.0 or absf(local_spawn.z) > half.y + 2.0:
				local_spawn = Vector3(0,0.05,4.2)
			local_spawn.y = maxf(local_spawn.y,0.05)
		_player.position = zoff + local_spawn
		_player.velocity = Vector3.ZERO

	_safe_zone = zid
	_safe_floor = _player.position
	_safe_floor.y = maxf(zoff.y+0.05,_safe_floor.y)
	_update_view(true)
	if not seamless_outdoor:
		_apply_zone_atmosphere()
	_refresh_story_entities()
	_sync_hud()

	var reg_names: Dictionary = {
		"backroom": "Buồng Sau Nhà Thờ · Làng Peacehaven",
		"village": "Làng Peacehaven" + (" (Ban Đêm)" if _is_night else " (Kết Giới Ánh Sáng)"),
		"church": "Nhà Thờ Gỗ Peacehaven",
		"crypt": "Hầm Mộ Nhà Thờ",
		"woods": "Bìa Rừng Dawnlight",
	}
	if _hud != null and _hud.has_method("show_region"):
		var reg: String = str(reg_names.get(zid, ""))
		if reg == "" and _side != null:
			reg = _side.region_name(zid)
		if reg == "" and _main != null:
			reg = _main.region_name(zid)
		_hud.call("show_region", reg if reg != "" else zid)

	if not seamless_outdoor:
		_cam_target = _compute_cam_desired()
		_cam.position = _cam_target + _cam_offset
		_cam.look_at(_cam_target + _cam_look_add, Vector3.UP)

	if use_fade:
		var tw_in: Tween = create_tween()
		tw_in.tween_property(_fade_rect, "color:a", 0.0, 0.30)
		await tw_in.finished
		_cinematic_lock = false


func _apply_zone_atmosphere() -> void:
	if _cur_zone in OUTDOOR_ZONES and not _shown_light.is_empty():
		_apply_outdoor_light(_minutes)
		return
	_dof_mat.set_shader_parameter("forest_depth",0.0)
	_shown_light.clear()
	_target_light.clear()
	_apply_bokeh_mood()
	var env: Environment = _world_env.environment
	var sky_mat: ProceduralSkyMaterial = env.sky.sky_material as ProceduralSkyMaterial
	OCTO.set_post(_dof_mat, false, _is_night)
	_sun.shadow_opacity = 1.0
	_sun.shadow_blur = 1.5
	if _cur_zone in OUTDOOR_ZONES:
		env.background_mode = Environment.BG_SKY
		env.fog_enabled = true
		_cam_offset = Vector3(0.0, 7.2, 13.8)
		_cam_look_add = Vector3(0.0, 1.1, -1.5)
		_sun.shadow_blur = 1.15
		_apply_outdoor_light(_minutes)
		return
	if _side != null and _cur_zone in SIDE_QUESTS.ZONES:
		_side.apply_atmosphere(env, sky_mat, _sun)
		return
	if _main != null and _cur_zone in MAIN_QUEST.ZONES:
		_main.apply_atmosphere(env, sky_mat, _sun)
		return

	if _cur_zone == "backroom":
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color(0.06, 0.07, 0.09)
		env.ambient_light_color = Color(0.36, 0.30, 0.26)
		env.ambient_light_energy = 0.42
		env.fog_enabled = false
		_sun.light_color = Color(1.0, 0.88, 0.64)
		_sun.light_energy = 0.68
		_sun.rotation_degrees = Vector3(-44.0, -52.0, 0.0)
		_cam_offset = Vector3(0.0, 6.0, 9.8)
		_cam_look_add = Vector3(0.0, 1.5, -0.8)
		_dof_mat.set_shader_parameter("warmth", 0.06)
		_dof_mat.set_shader_parameter("bloom_strength", 0.16)
		_dof_mat.set_shader_parameter("mote_intensity", 0.55)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(1.04, 0.98, 0.92))
	elif _cur_zone == "church":
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color(0.04, 0.04, 0.07)
		env.fog_enabled = false
		(_zone_refs["church"]["aisle_fire"] as Node3D).visible = _is_night
		var clights: Array = _zone_refs["church"]["lights"]
		var csuns: Array = _zone_refs["church"]["sunbeams"]
		if _is_night:
			env.ambient_light_color = Color(0.14, 0.10, 0.22)
			env.ambient_light_energy = 0.30
			_sun.light_energy = 0.12
			for l in clights:
				(l as OmniLight3D).light_energy = 1.05
			for sb in csuns:
				(sb as Node3D).visible = false
		else:
			env.ambient_light_color = Color(0.45, 0.42, 0.38)
			env.ambient_light_energy = 0.46
			_sun.light_color = Color(1.0, 0.92, 0.72)
			_sun.light_energy = 0.75
			# v0.94: đồng hồ chạy liên tục nên mặt trời làng có thể đang lặn; trong nhà thờ giữ góc chiếu cố định
			_sun.rotation_degrees = Vector3(-50.0, -40.0, 0.0)
			for l in clights:
				(l as OmniLight3D).light_energy = 1.85
			for sb in csuns:
				(sb as Node3D).visible = true
		_cam_offset = Vector3(0.0, 7.0, 11.2)
		_cam_look_add = Vector3(0.0, 1.0, -1.2)
	elif _cur_zone == "crypt":
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color(0.03, 0.02, 0.06)
		env.ambient_light_color = Color(0.22, 0.12, 0.34)
		env.ambient_light_energy = 0.36
		env.fog_enabled = true
		env.fog_light_color = Color(0.14, 0.06, 0.22)
		env.fog_density = 0.018
		_sun.light_color = Color(0.55, 0.34, 0.85)
		_sun.light_energy = 0.28
		_cam_offset = Vector3(0.0, 6.8, 10.8)
		_cam_look_add = Vector3(0.0, 1.0, -1.2)
		_dof_mat.set_shader_parameter("warmth", -0.05)
		_dof_mat.set_shader_parameter("bloom_strength", 0.26)
		_dof_mat.set_shader_parameter("mote_intensity", 0.60)
		_dof_mat.set_shader_parameter("grade_tint", Vector3(0.95, 0.86, 1.12))


func cycle_tod() -> void:
	## Phím T: nhảy tới mốc giờ kế tiếp (06:00 -> 12:00 -> 15:30 -> 18:15 -> 22:00 -> 06:00).
	var now: int = Time.get_ticks_msec()
	if now - _last_tod_ms < 180:
		return
	_last_tod_ms = now
	var nxt: float = TOD_ANCHORS[0]
	for a in TOD_ANCHORS:
		if a > _minutes + 1.0:
			nxt = a
			break
	_set_clock(nxt)


func on_coast() -> bool:
	return south!=null and south.on_road

func menu_region() -> String:
	if on_coast(): return south.place.text.capitalize()
	## Tên vùng hiện tại cho menu (cùng tên với biển báo khi vào vùng).
	var reg_names: Dictionary = {
		"backroom": "Buồng Sau Nhà Thờ", "village": "Làng Peacehaven", "church": "Nhà Thờ Gỗ Peacehaven",
		"crypt": "Hầm Mộ Nhà Thờ", "woods": "Rừng Dawnlight",
	}
	var reg: String = str(reg_names.get(_cur_zone, ""))
	if reg == "" and _side != null:
		reg = _side.region_name(_cur_zone)
	if reg == "" and _main != null:
		reg = _main.region_name(_cur_zone)
	return reg if reg != "" else _cur_zone


func menu_save_state() -> void:
	## Ghi vùng, vị trí (toạ độ trong vùng), giờ, ngày, máu vào SaveManager trước khi lưu file.
	var local: Vector3 = _player.position - ZONE_OFFSETS[_cur_zone]
	if on_coast():
		SaveManager.s("hd2d/south",[south.pos.x,south.pos.y,south.waypoint,150])
	SaveManager.s("hd2d/zone", "south" if on_coast() else _cur_zone)
	SaveManager.s("hd2d/region",menu_region())
	SaveManager.s("hd2d/pos", [local.x, maxf(local.y, 0.05), local.z])
	SaveManager.s("hd2d/minutes", _minutes)
	SaveManager.s("hd2d/day", GS.day)
	SaveManager.s("hd2d/hp", _p_hp)


func _set_clock(m: float) -> void:
	## Đặt giờ tức thì (phím T/N, ngủ trên giường): dân làng nhảy thẳng tới đúng chỗ theo lịch.
	if m < _minutes - 1.0:
		GS.day += 1
	_minutes = fposmod(m, 1440.0)
	_is_night = _calc_is_night(_minutes)
	_tod_idx = _tod_from_minutes(_minutes)
	_snap_schedules()
	_apply_zone_atmosphere()
	_refresh_story_entities()
	if _side != null and _side.world != null:
		_side.world.sync_shift()
	_sync_hud()


func _calc_is_night(m: float) -> bool:
	return m >= 1320.0 or m < 300.0


func _tod_from_minutes(m: float) -> int:
	if _calc_is_night(m):
		return 3
	if m < 780.0:
		return 1
	if m < 1020.0:
		return 0
	return 2


func _apply_time_of_day(idx: int) -> void:
	_tod_idx = idx
	_is_night = (idx == 3)
	_apply_light_dict(_tod_preset(idx))


## Bộ thông số ánh sáng của từng mốc giờ (0 = chiều 15:30, 1 = sáng 06:00, 2 = hoàng hôn, 3 = đêm, 4 = trưa).
func _tod_preset(idx: int) -> Dictionary:
	if idx == 0:
		return {"sun_rot": Vector3(-34.0, -36.0, 0.0), "sun_col": Color(1.0, 0.88, 0.68), "sun_e": 1.05,
			"amb_col": Color(0.42, 0.40, 0.44), "amb_e": 0.42, "fog_col": Color(0.78, 0.74, 0.64), "fog_d": 0.008,
			"sky_top": Color(0.24, 0.46, 0.76), "sky_hor": Color(0.86, 0.78, 0.64), "warmth": 0.05,
			"grade": Vector3(1.03, 1.0, 0.94), "lamp": 0.35, "win": 0.18}
	if idx == 1:
		return {"sun_rot": Vector3(-44.0, 32.0, 0.0), "sun_col": Color(1.0, 0.96, 0.86), "sun_e": 1.08,
			"amb_col": Color(0.46, 0.50, 0.54), "amb_e": 0.46, "fog_col": Color(0.78, 0.84, 0.86), "fog_d": 0.007,
			"sky_top": Color(0.22, 0.52, 0.84), "sky_hor": Color(0.84, 0.88, 0.92), "warmth": 0.02,
			"grade": Vector3(1.01, 1.01, 0.99), "lamp": 0.35, "win": 0.18}
	if idx == 2:
		return {"sun_rot": Vector3(-18.0, -56.0, 0.0), "sun_col": Color(1.0, 0.56, 0.30), "sun_e": 0.92,
			"amb_col": Color(0.36, 0.26, 0.34), "amb_e": 0.38, "fog_col": Color(0.76, 0.48, 0.38), "fog_d": 0.011,
			"sky_top": Color(0.20, 0.16, 0.38), "sky_hor": Color(0.88, 0.48, 0.32), "warmth": 0.08,
			"grade": Vector3(1.05, 0.97, 0.92), "lamp": 1.6, "win": 0.58}
	if idx == 4:
		return {"sun_rot": Vector3(-62.0, 6.0, 0.0), "sun_col": Color(1.0, 0.97, 0.90), "sun_e": 1.12,
			"amb_col": Color(0.47, 0.50, 0.53), "amb_e": 0.47, "fog_col": Color(0.80, 0.84, 0.86), "fog_d": 0.006,
			"sky_top": Color(0.20, 0.50, 0.86), "sky_hor": Color(0.82, 0.87, 0.92), "warmth": 0.02,
			"grade": Vector3(1.01, 1.01, 0.99), "lamp": 0.2, "win": 0.12}
	return {"sun_rot": Vector3(-42.0, 24.0, 0.0), "sun_col": Color(0.42, 0.54, 0.88), "sun_e": 0.30,
		"amb_col": Color(0.14, 0.16, 0.28), "amb_e": 0.34, "fog_col": Color(0.08, 0.10, 0.18), "fog_d": 0.014,
		"sky_top": Color(0.04, 0.06, 0.14), "sky_hor": Color(0.10, 0.13, 0.24), "warmth": -0.04,
		"grade": Vector3(0.90, 0.92, 1.10), "lamp": 2.4, "win": 0.25}


## Ánh sáng làng theo phút trong ngày: nội suy mượt giữa các mốc (đêm -> bình minh -> trưa -> chiều -> hoàng hôn -> đêm).
func _apply_outdoor_light(m: float) -> void:
	var keys: Array = [[0.0, 3], [300.0, 3], [390.0, 1], [720.0, 4], [930.0, 0], [1095.0, 2], [1290.0, 3], [1440.0, 3]]
	var a: Array = keys[0]
	var b: Array = keys[1]
	for i in range(keys.size() - 1):
		if m >= float(keys[i][0]) and m <= float(keys[i + 1][0]):
			a = keys[i]
			b = keys[i + 1]
			break
	var span: float = maxf(1.0, float(b[0]) - float(a[0]))
	var t: float = clampf((m - float(a[0])) / span, 0.0, 1.0)
	t = t * t * (3.0 - 2.0 * t)
	var pa: Dictionary = _tod_preset(int(a[1]))
	var pb: Dictionary = _tod_preset(int(b[1]))
	var d: Dictionary = {}
	for k in pa.keys():
		d[k] = lerp(pa[k], pb[k], t)
	# Continuous world coordinates keep the same light on both sides of every exit.
	var pos := Vector2(_player.position.x, _player.position.z)
	var forest := smoothstep(18.0, 48.0, pos.length())
	var center: Vector3 = ZONE_OFFSETS["grove"]
	var grove := 1.0 - smoothstep(3.0, 19.0, pos.distance_to(Vector2(center.x,center.z)))
	var rot: float = _side.wither_level() if _side != null else 0.0
	var gold := grove if _side != null and _side.sq("sq01") != "TOOK_STONE" else 0.0
	var daylight := smoothstep(0.31,1.02,float(d["sun_e"]))
	d["sun_e"] *= 1.0 + forest * (0.045 - 0.18 * rot)
	d["amb_e"] *= 1.0 - forest*daylight*0.19
	d["amb_col"] = d["amb_col"].lerp(Color(0.29,0.39,0.54),forest*daylight*0.46)
	d["fog_col"] = d["fog_col"].lerp(Color(0.12,0.22,0.36),forest*(1.0-daylight)*0.38)
	d["fog_d"] += forest * (0.001 + 0.003 * rot)
	d["grade"] += Vector3(0.05,0.02,-0.05)*gold + Vector3(-0.04,-0.08,0.04)*forest*rot
	d["forest"] = forest
	d["day"] = daylight
	d["gold"] = gold
	_target_light = d
	if _shown_light.is_empty():
		_shown_light = d.duplicate()
		_blend_light(0.0)


func _blend_light(delta: float) -> void:
	if _target_light.is_empty():
		return
	# Smooth even a clock jump or a sudden turn back across a zone boundary.
	var weight := 1.0-exp(-minf(delta,0.05)/1.65)
	for key in _target_light:
		_shown_light[key] = lerp(_shown_light[key],_target_light[key],weight)
	var d := _shown_light
	var f: float = d["forest"]
	var daylight: float = d["day"]
	_dof_mat.set_shader_parameter("forest_depth",f)
	_dof_mat.set_shader_parameter("daylight",daylight)
	_dof_mat.set_shader_parameter("dof_strength",0.92+0.28*f)
	_dof_mat.set_shader_parameter("vignette_strength",0.28+0.12*f)
	_dof_mat.set_shader_parameter("bloom_strength",0.16+float(d["gold"])*0.04)
	_dof_mat.set_shader_parameter("mote_intensity",0.35+0.09*f)
	_apply_light_dict(d)
	if _bokeh != null:
		_bokeh.set_mood(Color(0.54,0.76,1).lerp(Color(1,0.84,0.5),daylight),0.66+0.25*daylight,false)
	var air := Color(0.33,0.58,0.94).lerp(Color(1.0,0.94,0.78),daylight)
	for layer in _air_layers:
		var mesh := layer as MeshInstance3D
		if not mesh.is_visible_in_tree():
			continue
		var tint := air
		var mist := mesh.has_meta("mist")
		tint.a = float(mesh.get_meta("strength")) * (lerpf(0.72,0.49,daylight) if mist else lerpf(0.48,1.0,daylight))
		(mesh.material_override as ShaderMaterial).set_shader_parameter("hue",tint)


func _apply_light_dict(d: Dictionary) -> void:
	var env: Environment = _world_env.environment
	var sky_mat: ProceduralSkyMaterial = env.sky.sky_material as ProceduralSkyMaterial
	_sun.rotation_degrees = d["sun_rot"]
	_sun.light_color = d["sun_col"]
	_sun.light_energy = d["sun_e"]
	env.ambient_light_color = d["amb_col"]
	env.ambient_light_energy = d["amb_e"]
	env.fog_light_color = d["fog_col"]
	env.fog_density = d["fog_d"]
	sky_mat.sky_top_color = d["sky_top"]
	sky_mat.sky_horizon_color = d["sky_hor"]
	_dof_mat.set_shader_parameter("warmth", d["warmth"])
	_dof_mat.set_shader_parameter("grade_tint", d["grade"])
	var burn := smoothstep(0.36,2.40,float(d["lamp"]))
	for node in _street_lights:
		var light := node as OmniLight3D
		if not light.is_visible_in_tree():
			continue
		light.light_energy = 2.4*burn*float(light.get_meta("power"))
		(light.get_meta("glass") as ShaderMaterial).set_shader_parameter("burn",burn)
	# The village props only need refreshing at the clock tick.
	if _light_acc > 0.001:
		return
	var win_e: float = d["win"]

	var vrefs: Dictionary = _zone_refs["village"]
	for wm in vrefs["window_mats"]:
		(wm as StandardMaterial3D).emission_energy_multiplier = win_e

	# Update golden barrier dome visuals per peacehaven_state/barrier_integrity!
	var integrity: float = float(SaveManager.g("peacehaven_state/barrier_integrity", 1.0))
	var bnodes: Array = vrefs["barrier_nodes"]
	var bmats: Array = vrefs["barrier_mats"]
	for i in range(bnodes.size()):
		(bnodes[i] as Node3D).visible = (integrity > 0.05)
	if not bmats.is_empty():
		(bmats[0] as StandardMaterial3D).albedo_color.a = 0.085 * integrity


# ==============================================================================
# STORY OPENING (CẢNH 1 & CẢNH 2) & ENTITY STATE MACHINE
# ==============================================================================
func _frame_shot(subject: Vector3, duration: float) -> Tween:
	var shot := create_tween().set_parallel().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	shot.tween_property(self, "_cam_target", subject - _cam_look_add, duration)
	return shot


func _return_shot() -> void:
	await _frame_shot(_compute_cam_desired() + _cam_look_add, 0.68).finished


func _start_chapter1_opening() -> void:
	_is_night = false
	_tod_idx = 1
	_minutes = 360.0
	_snap_schedules()
	_enter_zone("backroom", Vector3(0.9, 0.05, -1.05), false)
	if _hud != null and _hud.has_method("set_vitals"):
		_hud.call("set_vitals", false) # Hide HP/ST until Lyra gives herbal medicine (per 02.Chuong_1.md Cảnh 2!)
	if _hud != null and _hud.has_method("show_rot"):
		_hud.call("show_rot", false)
	_fade_rect.color.a = 1.0
	_cinematic_lock = true
	_set_kael_in_bed(true)
	_cam_target = ZONE_OFFSETS["backroom"] + Vector3(2.25, 0.65, -1.6) - _cam_look_add
	_cam.position = _cam_target + _cam_offset
	_frame_shot(ZONE_OFFSETS["backroom"] + Vector3(1.42,0.86,-1.72), 1.6)
	var tw: Tween = create_tween()
	tw.tween_property(_fade_rect, "color:a", 0.0, 1.65)
	await tw.finished
	await _return_shot()
	_cinematic_lock = false
	_sync_hud()


## Mở đầu Chương 1: Kael nằm trên giường cho tới lần cử động đầu tiên.
func _set_kael_in_bed(on: bool) -> void:
	var kb = _zone_refs.get("backroom", {}).get("kael_bed")
	if kb != null:
		(kb as Node3D).visible = on
	if _player_spr != null:
		_player_spr.visible = not on


func _trigger_first_movement_pain() -> void:
	_woke_moved = true
	_set_kael_in_bed(false)
	_play_sfx("glitch", -4.0, 0.85)
	_shake(0.28, 0.35)
	_flash(Color(0.32, 0.06, 0.45, 0.55), 0.45)
	if _hud != null and _hud.has_method("blink_rot"):
		_hud.call("blink_rot", 3.0)
	_toast("Một luồng nhói buốt chạy dọc cánh tay trái quấn băng thấm dịch đen... (Mục rữa: 10%)")


func _set_npc_motion(npc_id: String, dir_i: int, moving: bool) -> void:
	for n in _npcs:
		if str(n["id"]) == npc_id:
			n["dir"] = dir_i
			n["moving"] = moving


func _run_scene2_lyra_intro() -> void:
	_cinematic_lock = true
	_play_sfx("clang", -10.0, 0.65)
	_lyra_backroom.visible = true
	_frame_shot(ZONE_OFFSETS["backroom"] + Vector3(-1.26,0.96,1.32), 0.72)
	_lyra_backroom.position = Vector3(-2.8, 0.0, 1.85)
	var bubble: Sprite3D = _npc_dict("lyra_backroom")["bub"]
	bubble.visible = false
	var medicine := preload("res://scripts/hd2d/medicine_scene.gd").new()
	_zone_roots["backroom"].add_child(medicine)
	medicine.setup(_lyra_backroom,_player,_player_spr)
	var k_local: Vector3 = _player.position - ZONE_OFFSETS["backroom"]
	var side := 1.0 if k_local.x >= -0.7 else -1.0
	var stand_p := Vector3(k_local.x-side*0.91,0.0,k_local.z)
	var turn := Vector3(stand_p.x,0.0,1.35)
	# Segment 1: Walk East from left wooden door across rug (dir 6 = East, WALK row 14!)
	_set_npc_motion("lyra_backroom", 6 if turn.x >= -2.8 else 2, true)
	var tw: Tween = create_tween()
	tw.tween_property(_lyra_backroom, "position", turn, 1.1)
	await tw.finished
	_set_npc_motion("lyra_backroom", 4 if stand_p.z < turn.z else 0, true)
	var pair := (_player.position + ZONE_OFFSETS["backroom"] + stand_p) * 0.5
	_frame_shot(pair + Vector3.UP * 0.65, 1.12)
	var tw_n: Tween = create_tween()
	tw_n.tween_property(_lyra_backroom, "position", stand_p, 1.16)
	await tw_n.finished
	# Stop & both turn to face each other!
	_face_each_other("lyra_backroom")

	await _say([
		["Nữ tu Lyra", "Đừng cử động mạnh, vết thương trên tay ngươi không phải vết chém thông thường..."],
		["Nữ tu Lyra", "Ta tìm thấy ngươi nằm bất tỉnh giữa đống đá sập và nhựa cây đen bên bờ suối cạn ngoài rìa Rừng Dawnlight ba ngày trước, tay nắm chặt tấm thẻ tên này."],
	])

	var chosen: Dictionary = {"idx": -1}
	_hud.call("show_menu", "Kael", "", [
		{"text": "Ta là ai? Chuyện gì đã xảy ra với cánh tay này?", "enabled": true, "cb": func(): chosen["idx"] = 0},
		{"text": "Ngươi đã lục lọi đồ của ta? Tại sao lại cứu một kẻ lạ mặt?", "enabled": true, "cb": func(): chosen["idx"] = 1},
	], false, true)
	while chosen["idx"] < 0:
		await get_tree().process_frame

	if int(chosen["idx"]) == 0:
		await _say([
			["Kael", "Ta là ai? Chuyện gì đã xảy ra với cánh tay này?"],
			["Nữ tu Lyra", "Ngươi không mang theo giấy tờ gì ngoài tấm thẻ ghi tên KAEL. Còn thứ trong tay ngươi... nó mang hơi thở của Vết Nứt Balance."],
			["Nữ tu Lyra", "Nếu không có phép chữa lành của ta kìm hãm mỗi ngày, nó sẽ ăn lan lên tim ngươi trong chưa đầy một tuần."],
		])
	else:
		await _say([
			["Kael", "Ngươi đã lục lọi đồ của ta? Tại sao lại cứu một kẻ lạ mặt?"],
			["Nữ tu Lyra", "Giữa thời buổi Era of Attrition này, người lữ hành nào đi gần Vết Nứt Balance cũng dễ dính lời nguyền. Ta chỉ đang làm việc của một nữ tu thôi."],
		])

	await _say([
		["Nữ tu Lyra", "Uống bát thảo dược này đi. Khi thấy đỡ hơn, hãy đi qua gian chính Nhà Thờ ra quảng trường Làng Peacehaven hít thở không khí trong lành nhé."],
	])

	# Close the gap with footsteps. Both actors retain their original sprite proportions.
	_set_npc_motion("lyra_backroom", 6 if side > 0 else 2, true)
	var approach := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	approach.tween_property(_lyra_backroom, "position", stand_p + Vector3.RIGHT * side * (0.91 - 20.0*_player_spr.pixel_size), 0.4)
	await approach.finished
	_face_each_other("lyra_backroom")
	await medicine.serve()
	_set_npc_motion("lyra_backroom", 6 if side > 0 else 2, true)
	var retreat := create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	retreat.tween_property(_lyra_backroom, "position", stand_p, 0.4)
	await retreat.finished
	_face_each_other("lyra_backroom")
	bubble.visible = true
	await _return_shot()
	_lyra_intro_done = true
	if _hud != null and _hud.has_method("set_vitals"):
		_hud.call("set_vitals", true)
	if _hud != null and _hud.has_method("show_rot"):
		_hud.call("show_rot", true)
	# Segment 1 exit: Walk South (dir 0 = South, WALK row 8!)
	_set_npc_motion("lyra_backroom", 0 if stand_p.z < turn.z else 4, true)
	var tw2a: Tween = create_tween()
	tw2a.tween_property(_lyra_backroom, "position", turn, 0.95)
	await tw2a.finished
	# Segment 2 exit: Walk West back through left wooden door (dir 2 = West, WALK row 10!)
	_set_npc_motion("lyra_backroom", 2, true)
	var tw2b: Tween = create_tween()
	tw2b.tween_property(_lyra_backroom, "position", Vector3(-2.9, 0.0, 1.85), 0.85)
	await tw2b.finished
	medicine.finish()
	medicine.queue_free()
	_set_npc_motion("lyra_backroom", 6, false)
	_lyra_backroom.visible = false
	_cinematic_lock = false
	_refresh_story_entities()
	_sync_hud()
	_toast("Đã uống thảo dược (Mở khóa HP / ST). Đi qua cửa gỗ bên trái [F] ra Gian Chính Nhà Thờ!")


func _refresh_story_entities() -> void:
	# Backroom sword & nametag visibility
	var sw: Node3D = _zone_refs["backroom"]["sword_node"]
	if sw != null:
		sw.visible = not _sword_picked

	# Village NPCs: hide during eerie silent Night (22:00-05:59)!
	var mq_outcome: String = str(SaveManager.flag("mq01_outcome"))
	var destroyed: bool = (mq_outcome == "DESTROYED_CRYSTAL")
	for n in _npcs:
		var nid: String = str(n["id"]).split("@")[0]
		if n.has("sched"):
			# v0.94: dân làng tự về nhà ngủ theo lịch; cốt truyện chỉ "xoá" người đã rời làng.
			n["story_ok"] = not (destroyed and (nid == "hanna" or nid == "elder_f" or nid == "child"))
			_apply_npc_vis(n)
		elif n["zone"] == "village" and nid != "mq_hooded":
			var node: Node3D = n["node"]
			node.visible = not _is_night

	# Church interior: Lyra HEALER stands by altar in daytime (if alive); at night she's in Crypt & black blood trail appears!
	var lyra_alive: bool = bool(SaveManager.g("peacehaven_state/lyra_alive", true))
	var q_stage: int = SaveManager.stage("MQ_01_ROTTING_PRAYER")
	var ly: Dictionary = _npc_dict("lyra_church")
	if not ly.is_empty():
		ly["story_ok"] = (not _is_night) and lyra_alive
		_apply_npc_vis(ly)
	else:
		_lyra_church.visible = (not _is_night) and lyra_alive
	var btrail: Node3D = _zone_refs["church"]["blood_trail"]
	if btrail != null:
		btrail.visible = _is_night and (q_stage >= 1) and (mq_outcome == "NONE")

	# Crypt entities
	_lyra_crypt.visible = _is_night and lyra_alive and (mq_outcome == "NONE") and not _lyra_fight_on
	_toma_crypt.visible = _is_night and (mq_outcome == "NONE" or mq_outcome == "SACRIFICED_SELF")
	var crys: Node3D = _zone_refs["crypt"]["crystal"]
	var beam: Node3D = _zone_refs["crypt"]["beam"]
	if crys != null:
		crys.visible = (mq_outcome != "DESTROYED_CRYSTAL")
	if beam != null:
		beam.visible = (mq_outcome == "NONE")
	if _side != null:
		_side.refresh()
	if _main != null:
		_main.refresh()


# ==============================================================================
# INTERACTIONS & CHAPTER 1 QUEST PROGRESSION (STAGE 0 -> 1 -> 2 -> 3)
# ==============================================================================
func _interact_with(target: Dictionary) -> void:
	if target.has("id") and target.has("spr"):
		_interact_npc(str(target["id"]))
	else:
		_interact_object(str(target["id"]))


func _interact_object(id: String) -> void:
	var q_state: String = SaveManager.quest("MQ_01_ROTTING_PRAYER")
	var q_stage: int = SaveManager.stage("MQ_01_ROTTING_PRAYER")
	var mq_out: String = str(SaveManager.flag("mq01_outcome"))

	# Mở đầu Ch1: bấm F khi Kael còn nằm -> ngồi dậy (cơn đau đầu tiên) rồi mới lục ghế đẩu / đi ra cửa
	if _cur_zone == "backroom" and not _woke_moved:
		_trigger_first_movement_pain()
		_p_dir_idx = 4
		_p_facing_vec = Vector2(0.0, -1.0)
		await get_tree().create_timer(0.9).timeout

	if _side != null and _side.handles(id):
		await _side.interact(id)
		return
	if _main != null and _main.handles(id):
		await _main.interact(id)
		return
	if id == "stool_gear":
		if _sword_picked:
			_toast("Chiếc ghế đẩu gỗ đã trống.")
			return
		_cinematic_lock = true
		await _frame_shot(ZONE_OFFSETS["backroom"] + Vector3(0.62,0.44,-2.24), 0.72).finished
		_sword_picked = true
		SaveManager.give_item("weapon_chipped_greatsword", true)
		SaveManager.give_item("key_item_kael_nametag", true)
		SaveManager.s("kael_status/assumed_name", "KAEL")
		SaveManager.add_codex("RELIC_KAEL_NAMETAG")
		_sync_hud()
		await _say([
			["Kael", "Một thanh Trường Kiếm Sứt Mẻ... và tấm thẻ kim loại khắc đúng một chữ: KAEL."],
			["Kael", "Ký ức trắng xóa... có lẽ 'Kael' chính là tên của mình."],
		])
		_refresh_story_entities()
		if not _lyra_intro_done:
			await _run_scene2_lyra_intro()
		else:
			await _return_shot()
			_cinematic_lock = false
	elif id.begins_with("bench_sit_"):
		var seat: Vector2 = BUILDERS.VILLAGE_BENCHES[id.get_slice("_",2).to_int()]
		_p_sitting = true
		_player.position = ZONE_OFFSETS["village"] + Vector3(seat.x,VLEVELS.ground_y(seat.x,seat.y+0.54)+0.02,seat.y+0.54)
		_player.velocity = Vector3.ZERO
		_p_dir_idx = 0
		_p_facing_vec = Vector2(0.0, 1.0)
		_toast("Kael ngồi nghỉ trên ghế — thời gian trôi nhanh gấp 8. Bấm phím di chuyển để đứng dậy.")
	elif id == "backroom_bed":
		if q_state == "ACTIVE" and q_stage == 1 and not _is_night:
			if _main != null and not _main.investigation_done():
				_toast("Chưa phải lúc nghỉ. Còn nhiều điều cần điều tra trong làng.")
				return
			_cinematic_lock = true
			await _say([["Kael", "Nghỉ tạm một lát tới lúc màn đêm buông xuống (22:00)..."]])
			_set_clock(1320.0)
			_cinematic_lock = false
			_toast("Đã 22:00 đêm! " + _objective_text())
		else:
			_toast("Chiếc giường rơm cứng ngắc mùi thảo dược đắng.")
	elif id == "backroom_door":
		if not _lyra_intro_done:
			_toast("Hãy kiểm tra ghế đẩu cạnh giường và nói chuyện với Nữ Tu Sĩ Lyra trước!")
			return
		# Exiting LEFT wall of Backroom -> emerge from RIGHT (East) wall of Church Main Hall facing West!
		_p_dir_idx = 2
		_enter_zone("church", Vector3(4.8, 0.05, -4.8), true)
	elif id == "notice_board":
		await _say([
			["Bảng Thông Báo Peacehaven", "Có tới 5 tờ giấy tìm người mất tích được đóng vội lên bảng gỗ..."],
			["Bảng Thông Báo Peacehaven", "Tất cả đều là thương nhân hoặc kẻ lữ hành từng ghé qua Làng Peacehaven trong tháng trước, rồi bặt vô âm tín sau một đêm."],
		])
	elif id == "enter_church":
		_p_dir_idx = 4
		_enter_zone("church", Vector3(0.0, 0.05, 5.2), true)
	elif id == "church_exit":
		# Step out onto the raised cobblestone Hilltop Church courtyard above the grand stone steps!
		_p_dir_idx = 0
		_enter_zone("village", BUILDERS.CHURCH_FRONT + Vector3(0,VLEVELS.ground_y(BUILDERS.CHURCH_FRONT.x,BUILDERS.CHURCH_FRONT.z)+0.05,1.85), true)
	elif id == "church_to_backroom":
		# Exiting RIGHT wall of Church Main Hall -> emerge from LEFT wall of Backroom facing East!
		_p_dir_idx = 6
		_enter_zone("backroom", Vector3(-2.5, 0.05, 1.85), true)
	elif id == "church_curtain":
		if _main != null and await _main.curtain():
			return
		if _is_night and q_stage >= 1 and mq_out == "NONE":
			await _say([["Kael", "Vệt máu đen đặc dẫn thẳng xuống một cầu thang đá bí mật sau tấm rèm..."]])
			await _enter_zone("crypt", Vector3(0.0, 0.05, 5.4), true)
			if not _crypt_cutscene_seen:
				_run_crypt_discovery_cutscene()
		elif mq_out != "NONE":
			await _enter_zone("crypt", Vector3(0.0, 0.05, 5.4), true)
		else:
			_toast("Tấm rèm nhung đỏ đóng kín sau bệ thờ. Ban ngày trông hoàn toàn bình thường.")
	elif id == "crypt_exit":
		await _enter_zone("church", Vector3(0.0, 0.05, -4.6), true)
		if mq_out != "NONE" and not _ch2_bridge_seen:
			if _main != null:
				await _main.run_aftermath()
			_run_chapter2_bridge()
	elif id == "lyra_diary":
		SaveManager.give_item("item_lyra_diary", true)
		SaveManager.add_codex("RELIC_LYRA_DIARY")
		_diary_read = true
		if SaveManager.stage("MQ_01_ROTTING_PRAYER") < 2:
			SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 2)
		_sync_hud()
		await _say([
			["Nhật Ký Đẫm Máu (RELIC_LYRA_DIARY)", "\"Ngày 14... Dòng máu ta mang lời nguyền từ đại chiến 500 năm trước. Nếu không hút sinh lực người sống mỗi đêm, ta sẽ hóa quái vật hoàn toàn...\""],
			["Nhật Ký Đẫm Máu (RELIC_LYRA_DIARY)", "\"...và vòm kết giới bảo vệ Làng Peacehaven khỏi lũ quỷ tàn dư ngoài Rừng Dawnlight sẽ sụp đổ ngay lập tức.\""],
			["Kael", "(Tùy chọn Stage 2: Ngươi có thể lên gõ cửa nhà Trưởng làng Maren giữa đêm để chất vấn đồng lõa, hoặc đối mặt trực tiếp với Lyra ngay tại đây!)"],
		])
	elif id == "maren_door":
		if _is_night and _diary_read and mq_out == "NONE":
			SaveManager.set_flag("mq01_maren_confronted", true)
			_sync_hud()
			await _say([
				["Trưởng làng Maren", "(Khe cửa hé mở, giọng run rẩy hoảng hốt) Là ngươi?! Đêm khuya sao ngươi còn đi ngoài đường?!"],
				["Kael", "Ta vừa từ hầm mộ Nhà Thờ lên. Lũ người mất tích trên bảng thông báo... tất cả đều bị hiến tế cho kết giới."],
				["Trưởng làng Maren", "...Đúng! Cả ngôi làng này đều biết! Khi Kinh Đô Aurelia bỏ mặc biên giới, không còn quân tuần tra nào nữa..."],
				["Trưởng làng Maren", "Nếu Lyra ngừng hiến tế kẻ lạ, lũ quỷ từ Rừng Dawnlight sẽ xé xác tất cả chúng ta trong một đêm! Đừng phán xét chúng ta khi ngươi còn chưa sống nổi qua Era of Attrition!"],
			])
			_toast("Đã mở khóa bằng chứng đồng lõa (mq01_maren_confronted = true). Quay lại Hầm Mộ đối mặt Lyra!")
		elif _is_night:
			_toast("Cửa nhà Trưởng làng Maren khóa chặt bên trong.")
		else:
			_toast("Nhà Trưởng làng Maren. Ban ngày ông ấy thường đứng gần giếng nước quảng trường.")
	elif id == "west_gate":
		_enter_zone("woods", WOODS.ANCHORS["village_spawn"], true)
	elif id == "woods_to_village":
		_enter_zone("village", Vector3(-24.2, 0.05, 0.0), true)
	elif id == "watchtower_relic":
		if not _relic_watchtower_picked:
			_relic_watchtower_picked = true
			SaveManager.add_codex("RELIC_OLD_WATCHTOWER")
			_sync_hud()
		await _say([
			["Ghi chú lính tuần tra (RELIC_OLD_WATCHTOWER)", "\"...Kinh Đô Aurelia đã ngừng cấp đá sáng và quân nhu cho các tháp canh ngoài Đồng Hoang Triumph. Lửa hiệu tắt từ tháng trước. Không ai tới thay ca.\""],
		])
	elif id.begins_with("sun_herb_"):
		var idx: int = int(id.replace("sun_herb_", ""))
		var herbs: Array = _zone_refs["woods"]["herbs"]
		if idx >= 0 and idx < herbs.size() and not bool(herbs[idx]["collected"]):
			# Bông hoa trong rừng chỉ nở lúc giữa trưa
			if _main != null and not _main.noon_herb_ok():
				return
			if _main != null:
				_main.sset("herb_noon", true)
			herbs[idx]["collected"] = true
			(herbs[idx]["node"] as Node3D).visible = false
			_herbs_collected += 1
			SaveManager.s("herbs", _herbs_collected)
			if _herbs_collected >= 3:
				SaveManager.give_item("item_sun_herb", true)
			_play_sfx("horn", -8.0, 1.45)
			_spawn_hit_burst_3d(ZONE_OFFSETS["woods"] + (herbs[idx]["pos"] as Vector3) + Vector3(0.0, 0.6, 0.0), Color(1.4, 1.25, 0.65, 1.0), 1.8, Color(1.0, 0.90, 0.42), 8)
			_sync_hud()
			_toast(_herb_toast())


## v0.93: khi nói chuyện, NPC và Kael quay mặt vào nhau; xong thoại NPC trở lại hướng cũ.
func _npc_dict(npc_id: String) -> Dictionary:
	for n in _npcs:
		if str(n["id"]) == npc_id:
			return n
	return {}


func _face_each_other(npc_id: String) -> int:
	var n: Dictionary = _npc_dict(npc_id)
	if n.is_empty():
		return -1
	var prev: int = int(n["dir"])
	var node: Node3D = n["node"]
	var v: Vector2 = Vector2(_player.global_position.x - node.global_position.x, _player.global_position.z - node.global_position.z)
	if v.length() < 0.05:
		return prev
	n["dir"] = _vec_to_dir8(v)
	n["moving"] = false
	_p_dir_idx = _vec_to_dir8(-v)
	_p_facing_vec = (-v).normalized()
	_p_face_left = _p_facing_vec.x < 0.0
	# Hộp thoại tạm dừng cây cảnh (paused) nên phải cập nhật khung hình ngay lập tức
	var spr: Sprite3D = n["spr"]
	if n.has("base_tex") and spr.texture != n["base_tex"]:
		spr.texture = n["base_tex"]
		spr.vframes = 16
	spr.frame_coords = Vector2i(0, int(n["dir"]))
	if _player_spr.texture != _kael_walk_tex:
		_player_spr.texture = _kael_walk_tex
		_player_spr.hframes = 12
		_player_spr.vframes = 16
	_player_spr.flip_h = false
	_player_spr.frame_coords = Vector2i(0, _p_dir_idx)
	return prev


func _meet_maren() -> void:
	_cinematic_lock = true
	var start := _maren_village.global_position
	var toward := _player.position - start
	toward.y = 0
	var step := minf(0.85, maxf(0, toward.length() - 1.15))
	_frame_shot((start + _player.position)*0.5 + Vector3.UP*0.65, 0.72)
	if step > 0.05 and start.lerp(_player.position, 0.5).length() > 2.0:
		_set_npc_motion("maren", _vec_to_dir8(Vector2(toward.x,toward.z)), true)
		var walk := create_tween()
		walk.tween_property(_maren_village,"global_position",start + toward.normalized()*step,0.62)
		await walk.finished
	_face_each_other("maren")
	await _interact_npc_talk("maren")
	await _return_shot()
	_cinematic_lock = false


func _interact_npc(id: String) -> void:
	var prev_dir: int = _face_each_other(id)
	await _interact_npc_talk(id)
	var n: Dictionary = _npc_dict(id)
	if not n.is_empty() and n.has("sched"):
		n["talk_hold"] = 2.5   # đứng nhìn Kael thêm chút rồi mới quay lại việc đang làm
	elif prev_dir >= 0 and not n.is_empty() and not bool(n.get("moving", false)):
		n["dir"] = prev_dir


func _interact_npc_talk(id: String) -> void:
	id = id.split("@")[0]
	if _main != null:
		var mh: bool = await _main.talk(id)
		if mh:
			return
	if _side != null:
		var handled: bool = await _side.talk(id)
		if handled:
			return
	var q_state: String = SaveManager.quest("MQ_01_ROTTING_PRAYER")
	var q_stage: int = SaveManager.stage("MQ_01_ROTTING_PRAYER")
	var mq_out: String = str(SaveManager.flag("mq01_outcome"))

	if id == "garan":
		await _say([
			["Thợ rèn Garan", "(Liếc cánh tay quấn băng rồi lắc đầu) Lại một kẻ lang thang dính độc từ Vết Nứt Balance..."],
			["Thợ rèn Garan", "Kể từ khi các tháp canh sụp đổ và đường buôn từ Trấn Dawnlight tắt ngấm, ngoài kia chẳng còn chỗ nào an toàn đâu. Đừng ở lại ngôi làng này lâu, người lạ ở đây thường không sống qua nổi tuần trăng."],
		])
	elif id == "child":
		SaveManager.add_codex("ORAL_PEACEHAVEN_NURSERY")
		_sync_hud()
		await _say([
			["Đứa trẻ bên giếng", "\"Đêm xuống đóng chặt cửa, đừng nhìn qua khe rèm, Nữ Tu đi gõ cửa, tìm người đổi bình yên...\""],
		])
	elif id == "maren":
		if q_state != "ACTIVE" and q_state != "DONE":
			_maren_intro_done = true
			SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
			SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 0)
			_sync_hud()
			await _say([
				["Trưởng làng Maren", "(Nhìn chằm chằm cánh tay quấn băng của Kael) Cậu là kẻ lữ hành Nữ Tu Lyra cứu về? Cậu nợ ngôi làng này một mạng đấy."],
				["Trưởng làng Maren", "Gần đây khách vãng lai qua làng cứ hay 'bỏ đi không từ biệt' lúc nửa đêm khiến lòng dân bất an. Nếu muốn trả ơn, hãy vào Nhà Thờ gặp Nữ Tu Lyra xem cô ấy cần giúp gì."],
			])
			_toast("Nhiệm vụ chính mới: Chương 1 — Lời Cầu Nguyện Mục Nát (Vào Nhà Thờ phía Tây Bắc gặp Lyra)")
		elif mq_out == "DESTROYED_CRYSTAL":
			await _say([["Trưởng làng Maren", "Ngươi... ngươi đã phá hủy kết giới! Mọi thứ đã tan nát hết rồi..."]])
		else:
			await _say([["Trưởng làng Maren", "Hãy nghe lời Nữ Tu Lyra. Vòm kết giới này là thứ duy nhất giữ bình yên cho Peacehaven."]])
	elif id == "lyra_church":
		if q_state == "ACTIVE" and q_stage == 0:
			if _herbs_collected < 3:
				await _say([
					["Nữ tu Lyra", "Kael, mừng là ngươi đã đi lại được. Ta cần nhờ ngươi ra bìa Rừng Dawnlight (qua Cổng Tây) hái giúp 3 Thảo Mộc Ánh Sáng."],
					["Nữ tu Lyra", "Ta cần chúng để duy trì 'kết giới cầu nguyện' che chở ngôi làng khỏi bóng tối ngoài rừng. Cẩn thận lũ Quỷ Tro ngoài đó nhé."],
					["Nữ tu Lyra", "Năm nay hoa mọc thưa lắm. Một bông trên Vách Đá phía Bắc, một bông trước hang của con Sói Bờm Mặt Trời... còn bông trong rừng thì chỉ nở lúc giữa trưa."],
				])
				if _main != null:
					_main.sset("lyra_asked", true)
				_sync_hud()
				_toast("Mục tiêu: Ra Cổng Tây tới Rừng Dawnlight hái 3 Thảo Mộc Ánh Sáng (%d/3)" % _herbs_collected)
			else:
				SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 1)
				_sync_hud()
				await _say([
					["Nữ tu Lyra", "Tuyệt vời quá, đủ cả 3 Thảo Mộc Ánh Sáng rồi! Cảm ơn ngươi rất nhiều, Kael."],
					["Nữ tu Lyra", "Trời cũng sắp tối rồi, ngươi hãy về buồng sau nghỉ ngơi sớm đi... Đừng ra ngoài sau 22:00 nhé."],
				])
				_toast("Có quá nhiều điều bất thường ở Peacehaven. Hãy điều tra trong làng trước khi đêm xuống.")
		elif mq_out == "SPARED_LYRA_SECRET":
			_p_hp = _p_max_hp
			await _say([["Nữ tu Lyra", "Cảm ơn ngươi đã giữ bí mật... Phép chữa lành của ta sẽ giúp giảm 5% tốc độ mục rữa mỗi ngày cho ngươi."]])
		elif mq_out == "SACRIFICED_SELF":
			_p_hp = _p_max_hp
			await _say([["Nữ tu Lyra", "Ngươi đã cứu Toma và giữ lại nhân tính cho ta... Ta sẽ không bao giờ quên món nợ này, Kael."]])
		else:
			await _say([["Nữ tu Lyra", "Xin Ánh Sáng che chở cho ngươi, Kael. Hãy nói chuyện với Trưởng làng Maren ngoài quảng trường trước nhé."]])
	elif id == "lyra_crypt":
		if not _diary_read:
			await _say([["Lyra (Biến dị)", "Ngươi... sao ngươi xuống được đây?! Đừng lại gần bàn đá! (Hãy kiểm tra quyển Nhật Ký Đẫm Máu trên bục đá cạnh lối vào trước!)"]])
		elif mq_out == "NONE":
			_open_stage3_fate_choice()
	elif id == "toma_crypt":
		if mq_out == "SACRIFICED_SELF":
			await _say([["Kẻ lữ hành Toma", "Cảm ơn anh bạn! Cánh tay anh... trời ơi, anh đã gánh thay mạng tôi sao?! Tôi sẽ lập tức rời khỏi ngôi làng ma quỷ này!"]])
		else:
			await _say([["Kẻ lữ hành Toma", "(Bị trói chặt trên bàn đá, thoi thóp) Cứu... cứu tôi với... Cô ta đang hút cạn sinh lực của tôi..."]])
	elif id == "bram":
		await _say([["Thương nhân Bram", "Kho hàng của ta sắp cạn sạch rồi. Tuyến buôn từ Trấn Dawnlight bị quỷ chặn đứng suốt mấy tháng nay."]])
	elif id == "hanna":
		await _say([["Cô Hanna", "Bầu trời dưới vòm kết giới vàng lúc nào cũng thật ấm áp... chỉ mong đừng có gì xảy ra vào ban đêm."]])
	elif id == "elder_f":
		await _say([["Bà cụ Elma", "Khách lạ từ ngoài rừng tới sao? Nhớ đóng chặt cửa khi chuông điểm 10 giờ đêm nhé cháu."]])
	elif id == "fenn":
		await _say([
			["Nông dân Fenn", "Sáng bốc rơm, trưa chẻ củi, tối uống với lão Garan. Ngày nào ở Peacehaven cũng như ngày nào."],
			["Nông dân Fenn", "Chỉ có đêm là khác... Nghe tiếng gõ cửa thì đừng mở, cậu nhớ đấy."],
		])
	elif id == "rolf":
		await _say([
			["Lính canh Rolf", "Ta tuần quanh kết giới từ sáng tới chiều, rồi canh Cổng Tây tới tối."],
			["Lính canh Rolf", "Sau 22 giờ thì... trưởng làng bảo kết giới tự lo được. Ta cũng chẳng muốn ở ngoài."],
		])


func _run_crypt_discovery_cutscene() -> void:
	_crypt_cutscene_seen = true
	_cinematic_lock = true
	var zoff: Vector3 = ZONE_OFFSETS["crypt"]
	await _frame_shot(_toma_crypt.global_position + Vector3(-0.55,0.78,0), 1.38).finished
	_play_sfx("hiss", -3.0, 0.78)
	_shake(0.24, 0.45)
	await _frame_shot(zoff + Vector3(-0.35,2.15,-3.0), 1.15).finished
	await _say([
		["Kael", "Đó là... Nữ Tu Lyra?! Hình dạng cô ta đang biến dị bóng tối... và đang rút sinh lực từ người lữ hành bị trói trên bàn đá bơm thẳng vào Pha Lê Kết Giới!"],
	])
	var book: Node3D = _zone_refs["crypt"]["diary_node"]
	await _frame_shot(book.global_position, 1.18).finished
	await _say([
		["Kael", "Có một cuốn nhật ký đẫm máu trên bục đá bên trái lối vào. Phải đọc nó trước khi quyết định!"],
	])
	await _return_shot()
	_cinematic_lock = false


func _open_stage3_fate_choice() -> void:
	_hud.call("show_menu", "Kael", "", [
		{
			"text": "Thứ pha lê này sống bằng máu người vô tội. Ta sẽ đập vỡ nó!",
			"enabled": true,
			"cb": func(): _resolve_stage3("DESTROYED_CRYSTAL"),
		},
		{
			"text": "Ta sẽ quay đi... coi như chưa từng thấy gì dưới hầm này.",
			"enabled": true,
			"cb": func(): _resolve_stage3("SPARED_LYRA_SECRET"),
		},
		{
			"text": "Dùng thứ trong tay ta thay cho mạng người vô tội!",
			"enabled": true,
			"cb": func(): _resolve_stage3("SACRIFICED_SELF"),
		},
	], true, true)


func _resolve_stage3(outcome: String) -> void:
	_cinematic_lock = true
	var zoff: Vector3 = ZONE_OFFSETS["crypt"]
	var crys_pos: Vector3 = zoff + Vector3(0.0, 2.85, -3.4)

	if outcome == "DESTROYED_CRYSTAL":
		# Lyra hoá quái vật chặn Kael — phải thắng boss mới đập được Pha Lê
		await _run_lyra_boss_fight()
		_cinematic_lock = true
		SaveManager.add_axis("light_zeal", 3)
		SaveManager.add_axis("chaos_index", 2)
		SaveManager.add_rot(5)
		SaveManager.set_flag("mq01_outcome", "DESTROYED_CRYSTAL")
		SaveManager.s("peacehaven_state/barrier_integrity", 0.0)
		SaveManager.s("peacehaven_state/toma_survived", false)
		SaveManager.s("peacehaven_state/lyra_alive", false)
		SaveManager.s("peacehaven_state/villager_casualty_rate", 0.6)

		# Pha Lê nứt dần rồi vỡ tung; Lyra (đã trở lại hình người) còn thốt lời cuối rồi mới biến mất
		await _shatter_barrier_crystal()
		await _say([
			["Lyra (Biến dị)", "Không...!! Ngươi đã phá vỡ kết giới rồi... lũ quỷ ngoài rừng sẽ nuốt chửng tất cả...!!"],
			["Kael", "Pha Lê Kết Giới vỡ tan. Tiếng gào thét từ phía bìa Rừng Dawnlight vọng vào khắp ngôi làng... 60% dân làng sẽ không qua nổi đêm nay."],
		])
		_refresh_story_entities()
	elif outcome == "SPARED_LYRA_SECRET":
		SaveManager.add_axis("human_sacrifice", 3)
		SaveManager.add_axis("void_corruption", 1)
		SaveManager.set_flag("mq01_outcome", "SPARED_LYRA_SECRET")
		SaveManager.s("peacehaven_state/barrier_integrity", 1.0)
		SaveManager.s("peacehaven_state/toma_survived", false)
		SaveManager.s("peacehaven_state/lyra_alive", true)
		SaveManager.s("peacehaven_state/villager_casualty_rate", 0.0)
		SaveManager.s("peacehaven_state/lyra_rot_slow", 0.05)

		_play_sfx("hiss", -2.0, 0.85)
		_flash(Color(0.25, 0.08, 0.36, 0.70), 0.65)
		_refresh_story_entities()
		await _say([
			["Kael", "Ta sẽ quay đi... coi như chưa từng thấy gì dưới hầm này."],
			["Lyra (Biến dị)", "...Ngươi chọn quay đi sao? Vậy hãy giữ kín bí mật này. Ngôi làng sẽ tiếp tục bình yên... và phép chữa lành của ta sẽ giúp ngươi giảm 5% tốc độ mục rữa mỗi ngày."],
			["Kael", "Vòm kết giới vàng phía trên lại tỏa sáng rực rỡ... đánh đổi bằng hơi thở cuối cùng của Toma."],
		])
	else: # SACRIFICED_SELF
		SaveManager.add_axis("light_zeal", 1)
		SaveManager.add_axis("void_corruption", 2)
		SaveManager.add_rot(15)
		SaveManager.set_flag("mq01_outcome", "SACRIFICED_SELF")
		SaveManager.s("peacehaven_state/barrier_integrity", 0.5)
		SaveManager.s("peacehaven_state/toma_survived", true)
		SaveManager.s("peacehaven_state/lyra_alive", true)
		SaveManager.s("peacehaven_state/villager_casualty_rate", 0.0)

		_play_sfx("horn", 0.0, 0.90)
		_flash(Color(0.75, 0.55, 1.0, 0.88), 0.75)
		_shake(0.48, 0.65)
		_spawn_hit_burst_3d(crys_pos, Color(1.4, 1.0, 1.7, 1.0), 4.6, Color(0.75, 0.42, 1.0), 18)
		if _hud != null and _hud.has_method("blink_rot"):
			_hud.call("blink_rot", 3.0)
		_refresh_story_entities()
		await _say([
			["Kael", "(Đặt cánh tay trái mang mảnh vỡ Hư Không lên Pha Lê) Dùng thứ trong tay ta thay cho mạng người vô tội!"],
			["Lyra (Biến dị)", "Dừng lại, Kael! Mục rữa sẽ ăn sâu vào cơ thể ngươi!! ...Kết giới đã ổn định ở mức 50%, và... ta vẫn còn là chính mình!"],
			["Kẻ lữ hành Toma", "Tôi... tôi còn sống! Cảm ơn anh, Kael!!"],
		])

	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "DONE")
	SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 3)
	menu_save_state()
	SaveManager.save_game()
	_sync_hud()
	_cinematic_lock = false
	_toast("Hoàn thành Chương 1! Rời khỏi Hầm Mộ [F] để kích hoạt cầu nối sang Chương 2!")


## Nhánh A: Lyra hoá thành quái vật để bảo vệ Pha Lê. Trả về khi boss bị hạ.
func _run_lyra_boss_fight() -> void:
	_lyra_fight_on = true
	_cinematic_lock = true
	var zoff: Vector3 = ZONE_OFFSETS["crypt"]
	_cam_target = zoff + Vector3(0.0, 1.0, -0.6)
	await _say([
		["Kael", "Thứ pha lê này sống bằng máu người vô tội. Ta sẽ đập vỡ nó!"],
		["Lyra (Biến dị)", "Không... ta không cho phép! Nếu kết giới vỡ, ta cũng chẳng còn gì để níu giữ nhân tính nữa...!"],
	])
	# Biến hình: chớp tím, rung hầm, thân Lyra phình ra thành khối xúc tu
	_play_sfx("hiss", 0.0, 0.6)
	_play_sfx("glitch", -2.0, 0.7)
	_shake(0.6, 1.4)
	_flash(Color(0.45, 0.12, 0.70, 0.85), 1.0)
	_spawn_hit_burst_3d(zoff + _lyra_crypt.position + Vector3(0.0, 1.0, 0.0), Color(1.4, 0.8, 1.8, 1.0), 3.4, Color(0.8, 0.35, 1.0), 20)
	_lyra_crypt.visible = false
	_lyra_boss = LYRA_BOSS.new()
	_zone_roots["crypt"].add_child(_lyra_boss)
	_lyra_boss.setup(self)
	_lyra_boss.position = Vector3(-0.4, 0.0, 0.6)
	_lyra_boss.scale = Vector3(0.25, 0.25, 0.25)
	_lyra_boss.player_down.connect(_on_lyra_boss_player_down)
	var tw: Tween = create_tween()
	tw.tween_property(_lyra_boss, "scale", Vector3.ONE, 1.0).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	await tw.finished
	# Đẩy Kael ra khỏi thân boss nếu đang đứng quá gần
	var lp: Vector3 = _player.position - zoff
	if lp.z < 3.8:
		_player.position = zoff + Vector3(clampf(lp.x, -3.0, 3.0), 0.05, 4.4)
	_p_dir_idx = 4
	_p_facing_vec = Vector2(0.0, -1.0)
	await _say([
		["Lyra (Biến dị)", "HÃY Ở LẠI ĐÂY... LÀM VẬT TẾ CUỐI CÙNG CHO PEACEHAVEN!!"],
	])
	_toast("Đánh bại Lyra Hóa Quỷ!")
	_lyra_boss.start()
	_cinematic_lock = false
	await _lyra_boss.defeated

	_cinematic_lock = true
	await _lyra_boss.play_death()
	# Lớp vỏ quái vật tan đi, Lyra trở lại hình người gục ngay chỗ đó
	_lyra_crypt.position = Vector3(clampf(_lyra_boss.position.x, -3.0, 3.0), 0.0, clampf(_lyra_boss.position.z, 0.4, 3.2))
	_lyra_boss.queue_free()
	_lyra_boss = null
	_lyra_fight_on = false
	_lyra_crypt.visible = true
	# Kael đứng trước mặt Lyra, không chồng lên cô
	var lyr: Vector3 = _lyra_crypt.position
	_player.position = zoff + Vector3(lyr.x + (1.5 if lyr.x < 1.5 else -1.5), 0.05, lyr.z + 1.3)
	_player.velocity = Vector3.ZERO
	_p_facing_vec = Vector2(lyr.x - (_player.position.x - zoff.x), -1.3).normalized()
	_p_dir_idx = _vec_to_dir8(_p_facing_vec)
	# Ánh tím le lói còn sót lại trên người Lyra để thấy rõ cô trong hầm tối
	var ll: OmniLight3D = OmniLight3D.new()
	ll.light_color = Color(0.95, 0.80, 1.0)
	ll.light_energy = 1.3
	ll.omni_range = 3.5
	ll.position = Vector3(0.0, 1.2, 1.1)
	_lyra_crypt.add_child(ll)
	_cam_target = zoff + Vector3(_lyra_crypt.position.x, 0.85, _lyra_crypt.position.z + 1.2)
	_p_hp = maxf(_p_hp, 30.0)
	await _say([
		["Lyra (Biến dị)", "(Lớp vỏ quái vật rã thành tro tím, chỉ còn lại cô gái run rẩy giữa nền đá) Kael... ta... ta xin lỗi... Cảm ơn ngươi... vì đã không để ta mãi mãi là thứ đó..."],
		["Kael", "(Quay về phía Pha Lê Kết Giới đang chập chờn trên bệ đá) Giờ thì đến lượt ngươi."],
	])


func _on_lyra_boss_player_down() -> void:
	_cinematic_lock = true
	_play_sfx("hiss", -2.0, 0.5)
	_flash(Color(0.25, 0.0, 0.08, 0.92), 1.2)
	_shake(0.4, 0.6)
	await get_tree().create_timer(0.8).timeout
	await _say([
		["Kael", "(Gục xuống nền đá lạnh... mảnh vỡ Hư Không trong tay trái giật mạnh, kéo ngươi đứng dậy thêm một lần nữa)"],
	])
	_p_hp = _p_max_hp
	_p_st = _p_max_st
	_player.position = ZONE_OFFSETS["crypt"] + Vector3(0.0, 0.05, 4.8)
	_player.velocity = Vector3.ZERO
	if _lyra_boss != null:
		_lyra_boss.reset_fight()
	_cinematic_lock = false


func _run_chapter2_bridge() -> void:
	_ch2_bridge_seen = true
	_cinematic_lock = true
	SaveManager.set_quest("MQ_02_BLIND_LIGHTHOUSE", "ACTIVE")
	_connect_south()
	menu_save_state()
	SaveManager.save_game()
	_play_sfx("glitch", 0.0, 0.78)
	_shake(0.45, 0.70)
	_flash(Color(0.28, 0.06, 0.42, 0.72), 0.65)
	if _hud != null and _hud.has_method("blink_rot"):
		_hud.call("blink_rot", 3.2)
	await _say([
		["Kael", "Phía tây nam… Khói đen đang trỏ về phía biển."],
		["Kael", "Ta sẽ rời làng theo cổng nam, hỏi đường ở lối vào Trấn Dawnlight."],
	])
	_cinematic_lock = false
	_sync_hud()


## Nhánh A sau khi hạ Lyra: Kael chém vào Pha Lê -> vết nứt sáng lan dần, Pha Lê rung lắc, lõi loé sáng
## -> vỡ tung thành mảnh tinh thể văng khắp hầm, sóng xung kích tím quét qua.
func _shatter_barrier_crystal() -> void:
	var refs: Dictionary = _zone_refs["crypt"]
	var root: Node3D = refs["crystal"]
	var light: OmniLight3D = refs["crystal_light"]
	var core: Node3D = refs["crystal_core"]
	var shell: StandardMaterial3D = refs["crystal_mat"]
	var cracks: Array = refs["crystal_cracks"]
	var zoff: Vector3 = ZONE_OFFSETS["crypt"]
	_cam_target = zoff + Vector3(0.0, 1.6, -2.0)
	var center: Vector3 = zoff + root.position
	_play_sfx("clang", 0.0, 0.62)
	_spawn_hit_burst_3d(center, Color(1.6, 1.4, 1.8, 1.0), 2.6, Color(1.0, 0.8, 1.0), 10)
	_shake(0.22, 0.3)
	var base_x: float = root.position.x
	for i in range(cracks.size()):
		(cracks[i] as Node3D).visible = true
		if i % 3 == 0:
			_play_sfx("clang", -9.0, 1.5 + float(i) * 0.06)
		light.light_energy = 3.0 + float(i) * 0.4 + randf() * 0.8
		shell.emission_energy_multiplier = 0.7 + float(i) * 0.15
		root.position.x = base_x + randf_range(-0.05, 0.05) * (1.0 + float(i) * 0.1)
		await get_tree().create_timer(0.08).timeout
	core.scale = Vector3(1.5, 1.5, 1.5)
	_play_sfx("hiss", 0.0, 1.3)
	_shake(0.3, 0.5)
	await get_tree().create_timer(0.35).timeout
	root.position.x = base_x

	# Vỡ tung
	center = zoff + root.position
	root.visible = false
	(refs["beam"] as Node3D).visible = false
	_play_sfx("clang", 1.0, 0.45)
	_play_sfx("hiss", 1.0, 0.72)
	_play_sfx("glitch", -2.0, 0.6)
	_flash(Color(1.0, 0.92, 1.0, 0.95), 0.9)
	_shake(0.7, 0.95)
	_spawn_hit_burst_3d(center, Color(1.6, 1.1, 1.8, 1.0), 5.6, Color(0.90, 0.45, 1.0), 26)
	_spawn_crystal_shards(center)
	_spawn_shockwave(zoff + Vector3(0.0, 0.08, root.position.z), Color(0.85, 0.5, 1.0, 0.85))
	_spawn_shockwave(center, Color(1.0, 0.85, 1.0, 0.9))
	await get_tree().create_timer(1.2).timeout


func _spawn_shockwave(pos: Vector3, col: Color) -> void:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var tm: TorusMesh = TorusMesh.new()
	tm.inner_radius = 0.82
	tm.outer_radius = 1.0
	tm.rings = 40
	tm.ring_segments = 4
	mi.mesh = tm
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = col
	m.emission_enabled = true
	m.emission = Color(col.r, col.g, col.b)
	m.emission_energy_multiplier = 2.5
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mi.material_override = m
	mi.position = pos
	mi.scale = Vector3(0.3, 0.3, 0.3)
	add_child(mi)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(mi, "scale", Vector3(7.0, 1.0, 7.0), 0.7).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	tw.tween_property(m, "albedo_color:a", 0.0, 0.7)
	tw.chain().tween_callback(mi.queue_free)


var _shard_meshes: Array[ArrayMesh] = []


func _spawn_crystal_shards(origin: Vector3) -> void:
	if _shard_meshes.is_empty():
		for k in range(8):
			var r: float = randf_range(0.04, 0.10)
			var h: float = randf_range(0.08, 0.26)
			_shard_meshes.append(BUILDERS.make_crystal_mesh(r, h, h * randf_range(0.4, 0.9), h * randf_range(0.2, 0.6), 4 + k % 3, 100 + k))
	for i in range(40):
		var sh: MeshInstance3D = MeshInstance3D.new()
		sh.mesh = _shard_meshes[i % _shard_meshes.size()]
		var sc: float = randf_range(0.7, 1.6)
		sh.scale = Vector3(sc, sc, sc)
		var mat: StandardMaterial3D = StandardMaterial3D.new()
		var bright: bool = i % 3 == 0
		mat.albedo_color = Color(0.95, 0.82, 1.0, 0.9) if bright else Color(0.62, 0.40, 0.95, 0.85)
		mat.emission_enabled = true
		mat.emission = Color(0.85, 0.50, 1.0) if bright else Color(0.48, 0.20, 0.85)
		mat.emission_energy_multiplier = 3.0 if bright else 1.4
		mat.roughness = 0.1
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		sh.material_override = mat
		sh.position = origin + Vector3(randf_range(-0.25, 0.25), randf_range(-0.4, 0.5), randf_range(-0.25, 0.25))
		sh.rotation = Vector3(randf() * TAU, randf() * TAU, randf() * TAU)
		add_child(sh)
		var ang: float = randf() * TAU
		var spd: float = randf_range(2.5, 8.5)
		_shards.append({
			"mesh": sh,
			"mat": mat,
			"vel": Vector3(cos(ang) * spd, randf_range(1.5, 7.0), sin(ang) * spd),
			"spin": Vector3(randf_range(-9.0, 9.0), randf_range(-9.0, 9.0), randf_range(-9.0, 9.0)),
			"t": 0.0,
			"dur": randf_range(2.4, 3.4),
			"floor": ZONE_OFFSETS[_cur_zone].y + 0.03,
		})


# ==============================================================================
# STAR OCEAN 2R COMBAT VFX & DAWNLIGHT WOODS COMBAT
# ==============================================================================
func _spawn_slash_fx_3d(pos: Vector3, dir_2d: Vector2, tex: Texture2D, tint: Color, size_m: float, tilt_x: float, tilt_z: float, light_col: Color) -> void:
	var pivot: Node3D = Node3D.new()
	var d2: Vector2 = dir_2d.normalized() if dir_2d.length_squared() > 0.001 else Vector2(1.0, 0.0)
	pivot.position = pos + Vector3(d2.x * 0.45, 0.92, d2.y * 0.45)
	pivot.rotation.y = atan2(-d2.y, d2.x)
	var tn: Node3D = Node3D.new()
	tn.rotation_degrees = Vector3(tilt_x, 0.0, tilt_z)
	pivot.add_child(tn)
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
	mi.rotation.z = -0.58
	tn.add_child(mi)
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = light_col
	ol.light_energy = 2.6
	ol.omni_range = 5.4
	pivot.add_child(ol)
	add_child(pivot)
	_slashes.append({"root": pivot, "quad": mi, "mat": mat, "light": ol, "tint": tint, "t": 0.0, "dur": 0.24, "start_roll": -0.58, "sweep": 1.08, "base_energy": 2.6})


func _spawn_hit_burst_3d(pos: Vector3, tint: Color, size_m: float, light_col: Color, sparks: int = 10) -> void:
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
	mi.scale = Vector3(0.45, 0.45, 0.45)
	root.add_child(mi)
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = light_col
	ol.light_energy = 3.0
	ol.omni_range = 6.0
	root.add_child(ol)
	add_child(root)
	_bursts.append({"root": root, "mesh": mi, "mat": mat, "light": ol, "tint": tint, "t": 0.0, "dur": 0.25, "base_energy": 3.0})

	for i in range(sparks):
		var smi: MeshInstance3D = MeshInstance3D.new()
		var bm: BoxMesh = BoxMesh.new()
		bm.size = Vector3(0.022, 0.022, randf_range(0.30, 0.65))
		smi.mesh = bm
		var smat: StandardMaterial3D = StandardMaterial3D.new()
		smat.albedo_color = Color(minf(1.5, light_col.r + 0.35), minf(1.5, light_col.g + 0.35), minf(1.5, light_col.b + 0.35), 1.0)
		smat.emission_enabled = true
		smat.emission = light_col
		smat.emission_energy_multiplier = 3.0
		smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		smi.material_override = smat
		add_child(smi)
		smi.position = pos
		var ang: float = randf() * TAU
		var spd: float = randf_range(4.0, 9.5)
		var vel: Vector3 = Vector3(cos(ang) * spd, randf_range(1.6, 6.8), sin(ang) * spd * 0.65)
		if vel.length_squared() > 0.01:
			smi.look_at(pos + vel, Vector3.UP)
		_sparks.append({"mesh": smi, "mat": smat, "vel": vel, "t": 0.0, "dur": randf_range(0.20, 0.40)})


func _player_attack() -> void:
	if not _sword_picked or _p_atk_cd > 0.0 or _p_dash_t > 0.0:
		return
	_p_atk_cd = 0.30
	_p_combo = (_p_combo % 3) + 1
	_p_combo_reset = 0.85
	_slash_t = 0.28
	_slash_row = clampi(_p_combo, 1, 3)
	_play_sfx("clang", -6.0, 1.05 + float(_p_combo) * 0.09)

	var axis := preload("res://scripts/hd2d/kael_diagonal.gd").input_axis()
	var atk_dir := (axis if axis != Vector2.ZERO else _p_facing_vec).normalized()
	_strike_dir = _vec_to_dir8(atk_dir)
	if _p_combo == 1:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.45, 1.38, 1.10, 1.0), 3.0, -64.0, 12.0, Color(1.0, 0.90, 0.54))
	elif _p_combo == 2:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.10, 1.42, 1.55, 1.0), 3.15, -24.0, -38.0, Color(0.70, 0.94, 1.0))
	else:
		_spawn_slash_fx_3d(_player.position, atk_dir, _slash_hero_tex, Color(1.55, 1.35, 0.82, 1.0), 3.85, -14.0, 74.0, Color(1.0, 0.82, 0.36))

	var dmg: float = (24.0 if _p_combo == 3 else 16.0) + (_side.dmg_bonus() if _side != null else 0.0)
	if _cur_zone == "crypt" and _lyra_boss != null and _lyra_boss.active:
		_lyra_boss.take_hit(dmg)
		return
	if _side != null and _side.player_attack(dmg) and _cur_zone != "woods":
		return
	if _cur_zone != "woods":
		return
	var zoff: Vector3 = ZONE_OFFSETS["woods"]
	for e in _woods_enemies:
		if e["dead"] or e["dying"]:
			continue
		var en: Node3D = e["node"]
		var world_e: Vector3 = zoff + en.position
		if world_e.distance_to(_player.position) < 2.9:
			e["hp"] = float(e["hp"]) - dmg
			e["hurt"] = 0.20
			_spawn_hit_burst_3d(world_e + Vector3(0.0, 0.9, 0.0), Color(1.45, 1.18, 0.68, 1.0), 2.5 if _p_combo == 3 else 2.1, Color(1.0, 0.80, 0.36), 12)
			if float(e["hp"]) <= 0.0:
				e["dying"] = true
				e["death_t"] = 0.45
				SaveManager.add_gold(8)


## Bùa Hộ Mệnh Rơm Khô (SQ_03 nhánh B) — lyra_boss.gd / side_enemy.gd cũng gọi hàm này.
func _side_damage_mult() -> float:
	return _side.damage_mult() if _side != null else 1.0


func _open_codex_journal() -> void:
	var entries: Array = SaveManager.g("codex_entries", [])
	var opts: Array = [{"text": "Đóng Nhật ký", "enabled": true, "cb": func(): pass}]
	for cid in entries:
		var info: Array = SaveManager.CODEX.get(cid, ["LORE", str(cid), ""])
		opts.append({
			"text": "[%s] %s" % [info[0], info[1]],
			"enabled": true,
			"cb": func(): _say([[str(info[1]), str(info[2])]]),
		})
	var summary: String = "Mục tiêu: %s | Mục rữa: %d%% | Thảo mộc: %d/3 | Kết quả Chương 1: %s" % [
		_objective_text(), int(SaveManager.g("kael_status/rot_corruption", 10)), _herbs_collected, str(SaveManager.flag("mq01_outcome"))
	]
	if _side != null:
		summary += "\n" + _side.journal_text()
	_hud.call("show_menu", "NHẬT KÝ CHƯƠNG 1 & CODEX", summary, opts, true, false)


# ==============================================================================
# INPUT, UPDATE LOOPS & HUD SYNC
# ==============================================================================
func _unhandled_input(event: InputEvent) -> void:
	if on_coast():
		if not south.dialog.visible and not get_tree().paused and event is InputEventKey and event.pressed and not event.echo and event.physical_keycode==KEY_C:
			_hud.open_game_menu("journal",self)
			get_viewport().set_input_as_handled()
		return
	if _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy"):
		return
	if _cinematic_lock or get_tree().paused:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		var k: int = event.physical_keycode
		if k == KEY_T:
			cycle_tod()
			get_viewport().set_input_as_handled()
		elif k == KEY_C:
			if _hud != null and _hud.has_method("open_game_menu"):
				_hud.call("open_game_menu", "journal", self)
			else:
				_open_codex_journal()
			get_viewport().set_input_as_handled()
		elif k == KEY_N:
			if SaveManager.quest("MQ_01_ROTTING_PRAYER") == "ACTIVE" and SaveManager.stage("MQ_01_ROTTING_PRAYER") >= 1 and not _is_night:
				_set_clock(1320.0)
				_toast("Màn đêm 22:00 đã buông xuống! " + _objective_text())
				get_viewport().set_input_as_handled()
		elif k == KEY_F:
			var near: Dictionary = _find_nearest_interaction()
			if not near.is_empty():
				_interact_with(near)
				get_viewport().set_input_as_handled()
		elif k in [KEY_3,KEY_KP_3,KEY_4,KEY_KP_4] and _side!=null:
			_side.use_item(3 if k in [KEY_3,KEY_KP_3] else 4)
			get_viewport().set_input_as_handled()
		elif (k == KEY_1 or k == KEY_KP_1) and _side != null:
			_side.use_item(1)
			get_viewport().set_input_as_handled()
		elif (k == KEY_2 or k == KEY_KP_2) and _side != null:
			_side.use_item(2)
			get_viewport().set_input_as_handled()
		elif k == KEY_J:
			_player_attack()
			get_viewport().set_input_as_handled()
		elif k == KEY_SPACE or k == KEY_K:
			if _p_dash_cd <= 0.0 and _p_st >= 18.0:
				_p_st -= 18.0
				_p_dash_t = 0.22
				_p_dash_cd = 0.50
				_p_dash_dir = _p_facing_vec.normalized()
				get_viewport().set_input_as_handled()
		elif k == KEY_L:
			_p_parry_t = 0.28
			_p_guarding = true
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		if _cur_zone == "woods" or (_lyra_boss != null and _lyra_boss.active) or (_side != null and _side.has_enemies_here()):
			_player_attack()


func _edge_exit_ok(oid: String) -> bool:
	if _side != null and not _side.interactable_ok(oid):
		return false
	if _main != null and not _main.interactable_ok(oid):
		return false
	return true


func _check_edge_exits(busy: bool) -> void:
	if _edge_busy or _cinematic_lock or busy or get_tree().paused:
		return
	if _lyra_fight_on or (_side != null and _side.fight_on):
		return
	# The southern clearings share a walkable strip, not just their north gates.
	# Change ownership before hitting either perimeter. Leave position and velocity intact.
	var p := _player.position
	var next := ""
	# The old gate is only a landmark. The eastern forest shares this whole bank.
	if p.z>=-39.5 and p.z<=31.8:
		if _cur_zone=="village" and p.x< -24.4:
			next="woods"
		elif _cur_zone=="woods" and p.x> -24.0:
			next="village"
	if p.z >= 30.4 and p.z <= 46.0:
		if _cur_zone == "well" and p.x < -95.55:
			next = "den"
		elif _cur_zone == "den" and p.x > -95.45:
			next = "well"
	if p.x > -97.2 and p.x < -85.4:
		if _cur_zone == "woods" and p.z > 30.45:
			next = "den" if p.x < -95.5 else "well"
		elif _cur_zone in ["well","den"] and p.z < 30.35:
			next = "woods"
	if next != "":
		_edge_busy = true
		if next == "den":
			await _interact_object("mq_to_den")
		else:
			_enter_zone(next,p-ZONE_OFFSETS[next],true)
		_edge_busy = false
		return
	var local_p: Vector3 = _player.position - ZONE_OFFSETS[_cur_zone]
	for obj in _interactables:
		if obj.id in ["west_gate","woods_to_village"]: continue
		if obj.zone != _cur_zone or not CROSSINGS.has(obj.id):
			continue
		var normal: Vector2 = CROSSINGS[obj.id]
		var diff := Vector2(local_p.x-obj.pos.x,local_p.z-obj.pos.z)
		var depth := diff.dot(normal)
		# Switch only AFTER crossing the shared plane. A small dead band
		# lets the player reverse immediately without switching every frame.
		if depth < 0.045 or depth > 3.2 or absf(diff.cross(normal)) > float(obj.radius):
			continue
		if not _edge_exit_ok(obj.id):
			continue
		_edge_busy = true
		await _interact_object(obj.id)
		_edge_busy = false
		return


func _find_nearest_interaction() -> Dictionary:
	if _lyra_fight_on or (_side != null and _side.fight_on):
		return {}
	var zoff: Vector3 = ZONE_OFFSETS[_cur_zone]
	var local_p: Vector3 = _player.position - zoff
	var best: Dictionary = {}
	var best_d: float = 999.0

	for n in _npcs:
		if n["zone"] != _cur_zone:
			continue
		var node: Node3D = n["node"]
		if not node.visible:
			continue
		var d: float = node.position.distance_to(local_p)
		if d < 2.4 and d < best_d:
			best_d = d
			best = n

	for obj in _interactables:
		if obj["zone"] != _cur_zone:
			continue
		var oid: String = obj["id"]
		if oid in EDGE_EXITS:
			continue  # lối ra mép bản đồ: đi bộ qua là sang khu, không hiện [F]
		if _side != null and not _side.interactable_ok(oid):
			continue
		if _main != null and not _main.interactable_ok(oid):
			continue
		if oid == "stool_gear" and _sword_picked:
			continue
		if oid == "backroom_bed" and (SaveManager.stage("MQ_01_ROTTING_PRAYER") < 1 or _is_night):
			continue
		if oid.begins_with("sun_herb_"):
			var idx: int = int(oid.replace("sun_herb_", ""))
			if bool(_zone_refs["woods"]["herbs"][idx]["collected"]):
				continue
		var d: float = (obj["pos"] as Vector3).distance_to(local_p)
		if d < float(obj["radius"]) and d < best_d:
			best_d = d
			best = obj

	return best


func _physics_process(delta: float) -> void:
	_time_acc += delta
	var fade:=maxf(smoothstep(1170.,1320.,_minutes),1.-smoothstep(300.,395.,_minutes))
	var power:=.82*fade if _cur_zone in OUTDOOR_ZONES else 0.
	_night_glow.light_energy=move_toward(_night_glow.light_energy,power,delta*1.6)
	_night_glow.visible=_night_glow.light_energy>.001
	if south!=null and south.on_road: return
	_snap_village_heights()
	_update_zone_animations(delta)
	if _cur_zone in OUTDOOR_ZONES:
		_update_view()
		_blend_light(delta)
		_occlusion_clock += delta
		if _occlusion_clock >= 0.05:
			_update_house_occlusion(_occlusion_clock)
			_update_tree_occlusion(_occlusion_clock)
			_update_terrain_occlusion(_occlusion_clock)
			_occlusion_clock = 0.0
	_update_vfx(delta)

	var busy: bool = _hud != null and _hud.has_method("is_busy") and _hud.call("is_busy")
	if not _cinematic_lock and not busy and not get_tree().paused:
		_update_clock(delta)
		_update_schedules(delta)
		_update_player(delta)
		var crossing_point:=Vector2(_player.position.x,_player.position.z)
		var from_meadow:=_cur_zone=="village" and at_south_meadow(crossing_point) and crossing_point.y>=43.35
		if south!=null and from_meadow:
			menu_save_state()
			south.enter_road(Vector2(_player.position.x,_player.position.z-SEAM))
			return
		if _cur_zone == "village" and not _maren_intro_done and _npc_has_quest("maren") and _maren_village.is_visible_in_tree():
			var gap := _player.position.distance_to(_maren_village.global_position)
			if gap < 2.65 and _player.position.length() < 5.0:
				_meet_maren()
		if _cur_zone != "woods":
			for e in _woods_enemies:
				if e["dead"]:
					e["dead_t"] = float(e.get("dead_t", 0.0)) + delta
		if _cur_zone == "woods":
			_update_woods_enemies(delta)
		elif _lyra_boss != null and _lyra_boss.active:
			_lyra_boss.tick(delta)
		if _side != null:
			_side.tick(delta)
		if _main != null:
			_main.tick(delta)
	else:
		_p_moving = false
		_update_player_anim(delta)

	# Cả lịch trình và nhiệm vụ có thể di chuyển NPC trong cùng một khung hình.
	_ground_village_npcs()
	_update_npcs_and_prompt(delta, busy)
	_check_edge_exits(busy)
	_update_camera(delta)
	if _bokeh != null:
		_bokeh.tick(delta)
	_sync_hud_vitals_only()


## Màu đốm bokeh theo khu và ngày/đêm: nắng vàng ấm ngoài trời, đom đóm xanh lạnh ban đêm,
## ánh nến ấm trong nhà, tím mờ trong hầm mộ.
func _apply_bokeh_mood() -> void:
	if _bokeh == null:
		return
	var col: Color = Color(1.0, 0.84, 0.50)
	var st: float = 1.0
	if _cur_zone.begins_with("crypt"):
		col = Color(0.74, 0.52, 1.0)
		st = 0.55
	elif _cur_zone in ["backroom", "church", "garan_house", "blades", "coats"]:
		col = Color(1.0, 0.74, 0.42)
		st = 0.6
	elif _is_night:
		col = Color(0.55, 0.74, 1.0)
		st = 0.7
	_bokeh.set_mood(col, st, true)


## v0.93: nhà to hơn nên dễ che nhân vật — nhà nằm giữa camera và Kael sẽ mờ dần (kiểu HD-2D cắt lớp).
func _update_house_occlusion(delta: float) -> void:
	if _cur_zone != "village":
		return
	var pp: Vector3 = _player.global_position
	for h in get_tree().get_nodes_in_group("occluder_house"):
		var hn: Node3D = h as Node3D
		if hn == null or not hn.is_visible_in_tree():
			continue
		var hp: Vector3 = hn.global_position
		var occl: bool = hp.z > pp.z + 0.6 and hp.z - pp.z < 9.5 and absf(hp.x - pp.x) < float(hn.get_meta("fade_width",4.2))
		var cur: float = float(hn.get_meta("fade", 0.0))
		var tgt: float = 0.88 if occl else 0.0
		if is_equal_approx(cur, tgt):
			continue
		cur = move_toward(cur, tgt, delta * 3.0)
		hn.set_meta("fade", cur)
		if not hn.has_meta("geo"):
			var geo: Array = []
			var stack: Array = [hn]
			while stack.size() > 0:
				var n: Node = stack.pop_back()
				if n is GeometryInstance3D:
					geo.append(n)
				for c in n.get_children():
					stack.append(c)
			hn.set_meta("geo", geo)
		# Renderer Compatibility không hỗ trợ GeometryInstance3D.transparency -> làm mờ bằng alpha của vật liệu
		# (mỗi nhà nhân bản vật liệu riêng một lần để không làm mờ lây sang nhà khác).
		for g in hn.get_meta("geo"):
			if g is Label3D:
				g.visible=cur<.35
				continue
			if g is SpriteBase3D:
				(g as SpriteBase3D).modulate.a = 1.0 - cur
				continue
			var mi: MeshInstance3D = g as MeshInstance3D
			if mi == null:
				continue
			var m: BaseMaterial3D = mi.material_override as BaseMaterial3D
			if m == null:
				continue
			if not mi.has_meta("own_mat"):
				m = m.duplicate() as BaseMaterial3D
				mi.material_override = m
				mi.set_meta("own_mat", m.transparency)
			var base_mode: int = int(mi.get_meta("own_mat"))
			if base_mode != BaseMaterial3D.TRANSPARENCY_DISABLED:
				mi.visible = cur < 0.3
				continue
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA if cur > 0.01 else BaseMaterial3D.TRANSPARENCY_DISABLED
			m.albedo_color.a = 1.0 - cur


## Cây đứng giữa camera và Kael (phía trước, tán phủ lên người) mờ dần như nhà.
func _update_tree_occlusion(delta: float) -> void:
	var pp: Vector3 = _player.global_position
	for t in _local_trees:
		if not is_instance_valid(t):
			continue
		var sp: Sprite3D = t as Sprite3D
		if sp == null or sp.texture == null or not sp.is_visible_in_tree():
			continue
		var tp: Vector3 = sp.global_position
		var w: float = float(sp.texture.get_width()) * sp.pixel_size
		var h: float = float(sp.texture.get_height()) * sp.pixel_size
		var dz: float = tp.z - pp.z
		# tia nhìn từ camera (cao 5.2, lùi 8.8) tới Kael đi qua cây nếu cây cao hơn dz * 0.6
		var occl: bool = dz > 0.1 and dz * 0.6 < h * 0.9 and absf(tp.x - pp.x) < w * 0.5
		# cây đứng sát ống kính (to và nhoè vì DoF) cũng mờ đi
		if _cam != null and tp.z < _cam.global_position.z and _cam.global_position.z - tp.z < 6.6 and absf(tp.x - _cam.global_position.x) < 7.0:
			occl = true
		var cur: float = float(sp.get_meta("fade", 0.0))
		var tgt: float = 0.7 if occl else 0.0
		if is_equal_approx(cur, tgt):
			continue
		cur = move_toward(cur, tgt, delta * 3.0)
		sp.set_meta("fade", cur)
		# alpha_cut DISCARD cắt mất pixel khi alpha < 0.5 -> tắt lúc đang mờ, bật lại khi rõ hẳn.
		sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD if cur <= 0.0 else SpriteBase3D.ALPHA_CUT_DISABLED
		sp.modulate.a = 1.0 - cur


## Bậc thềm / đồi đất che Kael thì mờ đi (giống cây). Xét tia nhìn từ Kael (ngang ngực) tới camera:
## nếu tia đi qua bên trong khối (elip trên mặt bằng, thấp hơn mặt trên) thì khối đó che.
func _update_terrain_occlusion(delta: float) -> void:
	if _cam == null:
		return
	var pp: Vector3 = _player.global_position + Vector3(0.0, 0.9, 0.0)
	var cp: Vector3 = _cam.global_position
	var walls: Array = []
	var group_occ: Dictionary = {}
	for w in _local_rocks:
		if not is_instance_valid(w):
			continue
		var wall: MeshInstance3D = w as MeshInstance3D
		if wall == null or not wall.is_visible_in_tree():
			continue
		walls.append(wall)
		var gk: int = wall.get_instance_id()
		if wall.has_meta("occ_group"):
			gk = (wall.get_meta("occ_group")[0] as Object).get_instance_id()
		if group_occ.get(gk, false):
			continue
		var c: Vector3 = wall.global_position
		var sh: Vector3 = wall.get_meta("occ_shape")
		var occl: bool = false
		if c.z + sh.z > pp.z and absf(c.x - pp.x) < sh.x + 2.0 and c.z - sh.z < cp.z:
			for i in range(1, 15):
				var q: Vector3 = pp.lerp(cp, float(i) / 15.0)
				if q.y > c.y + sh.y:
					break
				var ex: float = (q.x - c.x) / sh.x
				var ez: float = (q.z - c.z) / sh.z
				if ex * ex + ez * ez < 1.0:
					occl = true
					break
		group_occ[gk] = occl
	for wall in walls:
		var gk2: int = wall.get_instance_id()
		if wall.has_meta("occ_group"):
			gk2 = (wall.get_meta("occ_group")[0] as Object).get_instance_id()
		_fade_terrain_wall(wall, 0.65 if group_occ.get(gk2, false) else 0.0, delta)


func _fade_terrain_wall(wall: MeshInstance3D, tgt: float, delta: float) -> void:
	var cur: float = float(wall.get_meta("fade", 0.0))
	if is_equal_approx(cur, tgt):
		return
	cur = move_toward(cur, tgt, delta * 3.0)
	wall.set_meta("fade", cur)
	if wall.has_meta("occ_sprites"):
		for spv in wall.get_meta("occ_sprites"):
			var sp: Sprite3D = spv as Sprite3D
			if sp != null:
				sp.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD if cur <= 0.0 else SpriteBase3D.ALPHA_CUT_DISABLED
				sp.modulate.a = 1.0 - cur
	for part in wall.get_meta("occ_parts"):
		var mi: MeshInstance3D = part as MeshInstance3D
		if mi == null:
			continue
		if not mi.has_meta("opaque_mat"):
			mi.set_meta("opaque_mat", mi.material_override)
		var base: Material = mi.get_meta("opaque_mat")
		if cur <= 0.0:
			mi.material_override = base
			continue
		var fm: StandardMaterial3D = mi.get_meta("fade_mat") if mi.has_meta("fade_mat") else null
		if fm == null and base is StandardMaterial3D:
			fm = (base as StandardMaterial3D).duplicate()
			fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			mi.set_meta("fade_mat", fm)
		if fm == null:
			continue
		fm.albedo_color.a = (base as StandardMaterial3D).albedo_color.a * (1.0 - cur)
		mi.material_override = fm


func _update_zone_animations(delta: float) -> void:
	if _cur_zone == "backroom":
		var b_lights: Array = _zone_refs["backroom"]["lights"]
		(_zone_refs["backroom"]["sunbeam"] as Node3D).visible = not _is_night
		(b_lights[0] as OmniLight3D).visible = not _is_night
		if b_lights.size() >= 3:
			(b_lights[1] as OmniLight3D).light_energy = 1.30 + sin(_time_acc * 11.0) * 0.16
			(b_lights[2] as OmniLight3D).light_energy = 1.80 + cos(_time_acc * 8.5) * 0.14
	elif _cur_zone == "village":
		var fl: OmniLight3D = _zone_refs["village"]["forge_light"]
		if fl != null:
			fl.light_energy = 1.8 + sin(_time_acc * 12.0) * 0.30
	elif _cur_zone == "church" and _is_night:
		for candle in _zone_refs["church"]["aisle_lights"]:
			var lamp := candle as OmniLight3D
			var t := _time_acc + lamp.position.x + lamp.position.z
			lamp.light_energy = 1.45 + sin(t * 8.3) * 0.10 + sin(t * 13.7) * 0.05
	elif _cur_zone == "crypt":
		var ci: int = 0
		for cl in _zone_refs["crypt"]["candle_lights"]:
			var l: OmniLight3D = cl
			var be: float = float(l.get_meta("base_energy", 1.0))
			l.light_energy = be * (0.86 + 0.10 * sin(_time_acc * 9.0 + ci * 1.9) + 0.06 * sin(_time_acc * 23.0 + ci * 4.1))
			ci += 1
		var fi: int = 0
		for fm in _zone_refs["crypt"]["candle_flames"]:
			(fm as Node3D).scale.y = 0.85 + 0.25 * absf(sin(_time_acc * 7.0 + fi * 2.3))
			fi += 1
		var cr: Node3D = _zone_refs["crypt"]["crystal"]
		var ri: int = 0
		for rg in _zone_refs["crypt"]["crystal_rings"]:
			(rg as Node3D).rotate_object_local(Vector3.UP, delta * (0.9 if ri == 0 else -1.3))
			ri += 1
		var core: Node3D = _zone_refs["crypt"]["crystal_core"]
		if core != null:
			var pulse: float = 1.0 + 0.08 * sin(_time_acc * 4.0)
			core.scale = Vector3(pulse, pulse, pulse)
		if cr != null and cr.visible:
			cr.rotation.y += delta * 1.15
			cr.position.y = 2.85 + sin(_time_acc * 2.6) * 0.16


func _update_player(delta: float) -> void:
	_p_atk_cd = maxf(0.0, _p_atk_cd - delta)
	_p_dash_cd = maxf(0.0, _p_dash_cd - delta)
	_p_parry_t = maxf(0.0, _p_parry_t - delta)
	_p_hurt_t = maxf(0.0, _p_hurt_t - delta)
	_slash_t = maxf(0.0, _slash_t - delta)
	_p_combo_reset = maxf(0.0, _p_combo_reset - delta)
	if _p_combo_reset <= 0.0:
		_p_combo = 0
	_p_guarding = Input.is_key_pressed(KEY_L) or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)
	_p_st = minf(_p_max_st, _p_st + 26.0 * delta)

	if _p_sitting:
		var any_key: bool = false
		for kk in [KEY_A, KEY_D, KEY_W, KEY_S, KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN]:
			if Input.is_key_pressed(kk):
				any_key = true
		if any_key:
			_p_sitting = false
			_toast("Kael đứng dậy.")
		else:
			_player.velocity = Vector3.ZERO
			_p_moving = false
			_update_player_anim(delta)
			return
	if _p_dash_t > 0.0:
		_p_dash_t -= delta
		_player.velocity.x = _p_dash_dir.x * 11.2
		_player.velocity.z = _p_dash_dir.y * 11.2
		_p_moving = true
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
		if south!=null and _cur_zone=="village" and mv==Vector2.ZERO and Input.is_key_pressed(KEY_E):
			var here:=Vector2(_player.position.x,_player.position.z-SEAM)
			if _player.position.z>=24 and south.coast.trail_distance(here)<3.35:
				mv=here.direction_to(south.approach(here))
			elif _player.position.z>=10 and _player.position.z<26 and absf(_player.position.x)<2:
				mv=Vector2(-_player.position.x,1.5)
		_p_sprinting = Input.is_key_pressed(KEY_SHIFT) and not _p_guarding
		var spd: float = 5.6 if _p_sprinting else 3.6
		if mv.length_squared() > 0.01:
			if not _woke_moved and _cur_zone == "backroom":
				_trigger_first_movement_pain()
			mv = mv.normalized()
			_p_facing_vec = mv
			_p_dir_idx = _vec_to_dir8(mv)
			if absf(mv.x) > 0.15:
				_p_face_left = (mv.x < 0.0)
			_player.velocity.x = mv.x * spd
			_player.velocity.z = mv.y * spd
			_p_moving = true
		else:
			_player.velocity.x = move_toward(_player.velocity.x, 0.0, 24.0 * delta)
			_player.velocity.z = move_toward(_player.velocity.z, 0.0, 24.0 * delta)
			_p_moving = false

	_player.velocity.y = -0.1 if _player.is_on_floor() else (_player.velocity.y - 18.0 * delta)
	_player.move_and_slide()
	if _safe_zone == _cur_zone:
		var origin: Vector3 = ZONE_OFFSETS[_cur_zone]
		var local := _player.position-origin
		var lost := local.y < -0.45
		if _cur_zone in OUTDOOR_ZONES:
			var half: Vector2 = EXTENTS[_cur_zone]
			lost = lost or absf(local.x-_area_center(_cur_zone).x)>half.x+2.0 or absf(local.z)>half.y+2.0
		if lost:
			_player.position = _safe_floor + Vector3.UP*0.05
			_player.velocity = Vector3.ZERO
			_p_dash_t = 0.0
		elif _cur_zone in OUTDOOR_ZONES and local.y < -0.005:
			_player.position.y = origin.y + 0.015
			_player.velocity.y = 0.0
		elif _player.is_on_floor() and local.y >= -0.02:
			_safe_floor = _player.position
	_update_player_anim(delta)


func _vec_to_dir8(v: Vector2) -> int:
	var deg: float = rad_to_deg(atan2(v.y, v.x))
	if deg < 0.0:
		deg += 360.0
	return int(round(fmod(deg - 90.0 + 360.0, 360.0) / 45.0)) % 8


func _update_player_anim(delta: float) -> void:
	if _slash_t > 0.0 and _strike_dir%2==1:
		preload("res://scripts/hd2d/kael_diagonal.gd").play(_player_spr,_diagonal_tex,_strike_dir,_slash_row,_slash_t)
	elif _slash_t > 0.0:
		if _player_spr.texture != _kael_act_tex:
			_player_spr.texture = _kael_act_tex
			_player_spr.hframes = 6
			_player_spr.vframes = 6
		_player_spr.flip_h = _p_face_left
		_player_spr.frame_coords = Vector2i(int(clampf(1.0 - _slash_t / 0.28, 0.0, 0.999) * 6.0), _slash_row)
	elif _p_dash_t > 0.0:
		if _player_spr.texture != _kael_act_tex:
			_player_spr.texture = _kael_act_tex
			_player_spr.hframes = 6
			_player_spr.vframes = 6
		_player_spr.flip_h = _p_face_left
		_player_spr.frame_coords = Vector2i(int(clampf(1.0 - _p_dash_t / 0.22, 0.0, 0.999) * 6.0), 4)
	elif _p_moving and _p_sprinting and _kael_ext_tex != null:
		# v0.94: chạy 8 hướng (sheet ext hàng 0-7), có pha bay & đổ người về trước
		if _player_spr.texture != _kael_ext_tex:
			_player_spr.texture = _kael_ext_tex
			_player_spr.hframes = 12
			_player_spr.vframes = _kael_ext_tex.get_height() / 64
		_player_spr.flip_h = false
		_p_anim_t += delta * 19.0
		_player_spr.frame_coords = Vector2i(int(floor(_p_anim_t)) % 12, _p_dir_idx)
	elif _p_sitting and _kael_ext_tex != null:
		if _player_spr.texture != _kael_ext_tex:
			_player_spr.texture = _kael_ext_tex
			_player_spr.hframes = 12
			_player_spr.vframes = _kael_ext_tex.get_height() / 64
		_player_spr.flip_h = false
		_p_anim_t += delta * 4.0
		_player_spr.frame_coords = Vector2i(int(floor(_p_anim_t)) % 12, SCHED.act_row("sit", 0))
	else:
		if _player_spr.texture != _kael_walk_tex:
			_player_spr.texture = _kael_walk_tex
			_player_spr.hframes = 12
			_player_spr.vframes = 16
		_player_spr.flip_h = false
		_p_anim_t += delta * (13.0 if _p_moving else 7.0)
		_player_spr.frame_coords = Vector2i(int(floor(_p_anim_t)) % 12, (_p_dir_idx + 8) if _p_moving else _p_dir_idx)
	_player_spr.modulate = Color(1.8, 0.65, 0.65) if _p_hurt_t > 0.0 else Color.WHITE


func _update_woods_enemies(delta: float) -> void:
	var zoff: Vector3 = ZONE_OFFSETS["woods"]
	var local_p: Vector3 = _player.position - zoff
	for e in _woods_enemies:
		if e["dead"]:
			# Quỷ Tro hồi sinh ở chỗ cũ sau một lúc, khi Kael đã đi xa
			e["dead_t"] = float(e.get("dead_t", 0.0)) + delta
			if float(e["dead_t"]) > 90.0 and local_p.distance_to(e["home"]) > 14.0:
				var rn: Node3D = e["node"]
				rn.position = e["home"]
				rn.visible = true
				(e["spr"] as Sprite3D).modulate.a = 1.0
				(e["spr"] as Sprite3D).frame_coords = Vector2i(0, 0)
				e["hp"] = e["max_hp"]
				e["dead"] = false
				e["dying"] = false
				e["dead_t"] = 0.0
				e["hurt"] = 0.0
				e["stagger"] = 0.0
				e["windup"] = 0.0
			continue
		var en: Node3D = e["node"]
		var spr: Sprite3D = e["spr"]
		var hpbar: Dictionary = e["hpbar"]
		if not hpbar.is_empty():
			(hpbar["root"] as Node3D).visible = not e["dying"]
			var fill_m: MeshInstance3D = hpbar["fill"]
			fill_m.scale.x = maxf(0.001, clampf(float(e["hp"]) / maxf(1.0, float(e["max_hp"])), 0.0, 1.0))
		if e["dying"]:
			e["death_t"] = float(e["death_t"]) - delta
			var f: float = clampf(1.0 - float(e["death_t"]) / 0.45, 0.0, 0.999)
			spr.frame_coords = Vector2i(int(f * 6.0), 2)
			spr.modulate.a = 1.0 - f
			if float(e["death_t"]) <= 0.0:
				e["dead"] = true
				en.visible = false
			continue
		e["hurt"] = maxf(0.0, float(e["hurt"]) - delta)
		spr.modulate = Color(1.8, 0.6, 0.6) if float(e["hurt"]) > 0.0 else Color.WHITE
		var to_p: Vector3 = local_p - en.position
		var dist: float = to_p.length()
		var v2: Vector2 = Vector2(to_p.x, to_p.z).normalized()
		if absf(to_p.x) > 0.1:
			spr.flip_h = (to_p.x < 0.0)
		if float(e["strike_t"]) > 0.0:
			e["strike_t"] = float(e["strike_t"]) - delta
			spr.frame_coords = Vector2i(2 + int(clampf(1.0 - float(e["strike_t"]) / 0.30, 0.0, 0.999) * 4.0), 1)
		elif float(e["windup"]) > 0.0:
			e["windup"] = float(e["windup"]) - delta
			spr.frame_coords = Vector2i(1, 1)
			spr.modulate = Color(1.35, 0.82, 0.72)
			if float(e["windup"]) <= 0.0:
				e["strike_t"] = 0.30
				_spawn_slash_fx_3d(zoff + en.position, v2, _slash_crimson_tex, Color(1.45, 0.70, 0.78, 1.0), 2.6, -34.0, 24.0, Color(1.0, 0.32, 0.36))
				if dist < 2.3 and _p_dash_t <= 0.0:
					if _p_parry_t > 0.0:
						_play_sfx("clang", -1.0, 1.55)
						_spawn_hit_burst_3d(_player.position + Vector3(0.0, 1.0, 0.0), Color(1.6, 1.48, 0.92, 1.0), 3.0, Color(1.0, 0.92, 0.52), 14)
						_toast("PARRY HOÀN HẢO!")
					else:
						_p_hp = maxf(10.0, _p_hp - 10.0 * _side_damage_mult())
						_p_hurt_t = 0.22
						_shake(0.20, 0.18)
						_spawn_hit_burst_3d(_player.position + Vector3(0.0, 0.95, 0.0), Color(1.4, 0.45, 0.45, 0.95), 1.8, Color(1.0, 0.30, 0.28), 8)
				e["atk_cd"] = 1.25
		elif dist < 7.8 and dist > 1.55:
			en.position.x = clampf(en.position.x + v2.x * 2.4 * delta, WOODS.RECT.position.x + 1.0, WOODS.RECT.end.x - 1.0)
			en.position.z = clampf(en.position.z + v2.y * 2.4 * delta, WOODS.RECT.position.y + 1.0, WOODS.RECT.end.y - 1.0)
			e["anim_t"] = float(e["anim_t"]) + delta * 9.0
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 6, 0)
		elif dist <= 1.55:
			e["atk_cd"] = float(e["atk_cd"]) - delta
			if float(e["atk_cd"]) <= 0.0:
				e["windup"] = 0.45
		else:
			e["anim_t"] = float(e["anim_t"]) + delta * 5.0
			spr.frame_coords = Vector2i(int(floor(float(e["anim_t"]))) % 6, 0)

		# Prevent forest thralls from overlapping Kael
		var dp: Vector2 = Vector2(en.position.x - local_p.x, en.position.z - local_p.z)
		var d_ep: float = dp.length()
		if d_ep < 0.95:
			var pd: Vector2 = dp.normalized() if d_ep > 0.01 else Vector2(1.0, 0.0)
			en.position.x = clampf(en.position.x + pd.x * (0.95 - d_ep), WOODS.RECT.position.x + 1.0, WOODS.RECT.end.x - 1.0)
			en.position.z = clampf(en.position.z + pd.y * (0.95 - d_ep), WOODS.RECT.position.y + 1.0, WOODS.RECT.end.y - 1.0)


func _update_vfx(delta: float) -> void:
	for i in range(_slashes.size() - 1, -1, -1):
		var s: Dictionary = _slashes[i]
		s["t"] = float(s["t"]) + delta
		var f: float = clampf(float(s["t"]) / float(s["dur"]), 0.0, 1.0)
		var q: MeshInstance3D = s["quad"]
		var mat: StandardMaterial3D = s["mat"]
		var ol: OmniLight3D = s["light"]
		var tint: Color = s["tint"]
		var eo: float = 1.0 - pow(1.0 - f, 2.4)
		q.rotation.z = float(s["start_roll"]) + float(s["sweep"]) * eo
		var sc: float = lerpf(0.72, 1.20, eo)
		q.scale = Vector3(sc, sc, 1.0)
		mat.albedo_color = Color(tint.r, tint.g, tint.b, tint.a * clampf(1.0 - maxf(0.0, (f - 0.30) / 0.70), 0.0, 1.0))
		ol.light_energy = float(s["base_energy"]) * (1.0 - f)
		if f >= 1.0:
			(s["root"] as Node3D).queue_free()
			_slashes.remove_at(i)

	for i in range(_bursts.size() - 1, -1, -1):
		var b: Dictionary = _bursts[i]
		b["t"] = float(b["t"]) + delta
		var f: float = clampf(float(b["t"]) / float(b["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = b["mesh"]
		var mat: StandardMaterial3D = b["mat"]
		var ol: OmniLight3D = b["light"]
		var tint: Color = b["tint"]
		var pop: float = lerpf(0.45, 1.24, 1.0 - pow(1.0 - f, 3.0))
		mi.scale = Vector3(pop, pop, pop)
		mat.albedo_color = Color(tint.r, tint.g, tint.b, tint.a * clampf(1.0 - maxf(0.0, (f - 0.25) / 0.75), 0.0, 1.0))
		ol.light_energy = float(b["base_energy"]) * (1.0 - f)
		if f >= 1.0:
			(b["root"] as Node3D).queue_free()
			_bursts.remove_at(i)

	for i in range(_sparks.size() - 1, -1, -1):
		var spk: Dictionary = _sparks[i]
		spk["t"] = float(spk["t"]) + delta
		var f: float = clampf(float(spk["t"]) / float(spk["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = spk["mesh"]
		var mat: StandardMaterial3D = spk["mat"]
		var vel: Vector3 = spk["vel"]
		vel.y -= 13.0 * delta
		spk["vel"] = vel
		var np: Vector3 = mi.position + vel * delta
		if mi.position.distance_to(np) > 0.005:
			mi.look_at(np, Vector3.UP)
		mi.position = np
		mat.albedo_color.a = 1.0 - f
		if f >= 1.0:
			mi.queue_free()
			_sparks.remove_at(i)

	for i in range(_shards.size() - 1, -1, -1):
		var sh: Dictionary = _shards[i]
		sh["t"] = float(sh["t"]) + delta
		var f: float = clampf(float(sh["t"]) / float(sh["dur"]), 0.0, 1.0)
		var mi: MeshInstance3D = sh["mesh"]
		var mat: StandardMaterial3D = sh["mat"]
		var vel: Vector3 = sh["vel"]
		vel.y -= 11.5 * delta
		sh["vel"] = vel
		mi.position += vel * delta
		if sh.has("floor") and mi.position.y < float(sh["floor"]) and vel.y < 0.0:
			# mảnh pha lê nảy trên nền đá rồi nằm lại, mờ dần
			mi.position.y = float(sh["floor"])
			vel = Vector3(vel.x * 0.45, -vel.y * 0.32, vel.z * 0.45)
			sh["vel"] = vel
			sh["spin"] = (sh["spin"] as Vector3) * 0.4
		mi.rotation += (sh["spin"] as Vector3) * delta
		mat.albedo_color.a = clampf(1.0 - maxf(0.0, (f - 0.55) / 0.45), 0.0, 1.0)
		if f >= 1.0:
			mi.queue_free()
			_shards.remove_at(i)


func _npc_has_quest(npc_id: String) -> bool:
	var q: String = SaveManager.quest("MQ_01_ROTTING_PRAYER")
	var st: int = SaveManager.stage("MQ_01_ROTTING_PRAYER")
	var out: String = str(SaveManager.flag("mq01_outcome"))
	if npc_id == "maren" and (q == "LOCKED" or q == "") and _lyra_intro_done:
		return true
	if npc_id == "lyra_church" and q == "ACTIVE" and st == 0:
		return true
	if npc_id == "lyra_crypt" and q == "ACTIVE" and st >= 1 and out == "NONE":
		return true
	return false


func _quest_texture(id: String) -> ImageTexture:
	var nid: String = id.split("@")[0]
	if _npc_has_quest(nid):
		match nid:
			"maren":
				return _main_offer_tex
			"lyra_church":
				if _herbs_collected >= 3:
					return _quest_excl_tex
				if _main == null or not bool(_main.g("lyra_asked", false)):
					return _main_offer_tex
			"lyra_crypt":
				if _diary_read:
					return _quest_excl_tex
	# Investigation dialogue takes precedence over side quests in _interact_npc_talk.
	if _main != null and _main.npc_marker(nid):
		return null
	if _side != null:
		if _side.ready_to_turn_in(nid):
			return _side_excl_tex
		if _side.npc_marker(nid):
			return _side_offer_tex
	return null


func _update_npcs_and_prompt(delta: float, busy: bool) -> void:
	var near: Dictionary = _find_nearest_interaction()
	var near_node: Node3D = near["node"] if (not near.is_empty() and near.has("node")) else null

	for n in _npcs:
		if n["zone"] != _cur_zone:
			continue
		var node: Node3D = n["node"]
		if not node.visible:
			continue
		var spr: Sprite3D = n["spr"]
		var bub: Sprite3D = n["bub"]
		var ph: float = float(n["phase"])
		if n.has("sched"):
			_animate_sched_npc(n)
		else:
			var is_mv: bool = bool(n.get("moving", false))
			var row_i: int = (int(n["dir"]) + 8) if is_mv else int(n["dir"])
			var fps: float = 11.5 if is_mv else 5.8
			spr.frame_coords = Vector2i(int(floor((_time_acc + ph) * fps)) % 12, row_i)
		var marker := _quest_texture(str(n["id"]))
		var has_q: bool = marker != null
		var is_near: bool = (node == near_node)
		bub.position.y = float(n["bub_y"]) + sin(_time_acc * (5.0 if has_q else 3.0) + ph) * (0.08 if has_q else 0.04)
		if has_q:
			bub.texture = marker
			bub.pixel_size = 0.024
		else:
			bub.texture = _bubble_hi_tex if is_near else _bubble_tex
			bub.pixel_size = 0.017
		var ts: float = 1.25 if (has_q or is_near) else 0.90
		bub.scale = bub.scale.lerp(Vector3(ts, ts, ts), clampf(delta * 10.0, 0.0, 1.0))

	if _hud != null and _hud.get("head_prompt") != null:
		var hp: Control = _hud.get("head_prompt")
		if not near.is_empty() and not busy and not _cinematic_lock and not get_tree().paused:
			var zoff: Vector3 = ZONE_OFFSETS[_cur_zone]
			var wpt: Vector3 = (near_node.global_position + Vector3(0.0, 2.35, 0.0)) if near_node != null else (zoff + (near["pos"] as Vector3) + Vector3(0.0, 1.65, 0.0))
			if not _cam.is_position_behind(wpt):
				var sp: Vector2 = _cam.unproject_position(wpt)
				var vs: Vector2 = get_viewport().get_visible_rect().size
				var ui_pt: Vector2 = Vector2(sp.x * (480.0 / maxf(1.0, vs.x)), sp.y * (270.0 / maxf(1.0, vs.y)))
				var lbl_txt: String = str(near["name"]) if near.has("name") else str(near["label"])

				if _hud.has_method("set_head_prompt_3d"):
					_hud.call("set_head_prompt_3d", ui_pt, lbl_txt)
				else:
					hp.visible = true
			else:
				hp.visible = false
		else:
			hp.visible = false


func _compute_cam_desired() -> Vector3:
	var zoff: Vector3 = ZONE_OFFSETS[_cur_zone]
	var lp: Vector3 = _player.position - zoff
	if _cur_zone == "backroom":
		return zoff + Vector3(clampf(lp.x * 0.25, -1.2, 1.2), 0.75, clampf(lp.z * 0.20, -0.8, 0.8))
	elif _cur_zone in OUTDOOR_ZONES:
		return zoff + Vector3(lp.x, 0.85 + maxf(0.0, lp.y) * 0.7, lp.z)
	elif _main != null and _cur_zone in MAIN_QUEST.ZONES:
		return _main.camera_bounds(_cur_zone, lp, zoff)
	return zoff + Vector3(clampf(lp.x * 0.45, -3.5, 3.5), 0.85, clampf(lp.z * 0.45, -3.0, 3.0))


const SPRITE_DEPTH_PULL := 0.45


func _update_camera(delta: float) -> void:
	if not _cinematic_lock:
		_cam_target = _cam_target.lerp(_compute_cam_desired(), clampf(delta * 5.2, 0.0, 1.0))
	var sv: Vector3 = Vector3.ZERO
	if _shake_t > 0.0:
		_shake_t -= delta
		sv = Vector3(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0), 0.0) * _shake_amp
		if _shake_t <= 0.0:
			_shake_amp = 0.0
	_cam.position = _cam.position.lerp(_cam_target + _cam_offset, clampf(delta * 5.5, 0.0, 1.0)) + sv
	_cam.look_at(_cam.position - _cam_offset + _cam_look_add - sv, Vector3.UP)
	# v1.04j: đẩy hình Kael về phía camera dọc tia nhìn (trên màn hình không đổi chỗ) để bậc thang,
	# mép tầng hay ván cầu ngay dưới chân không vẽ đè lên nửa người khi đi lên dốc
	if _player_spr != null:
		_player_spr.position = _cam.global_transform.basis.z * SPRITE_DEPTH_PULL


## Người dùng: chưa nhận nhiệm vụ (Lyra chưa nhờ hái) thì không hiện đếm "x/3".
func _herb_toast() -> String:
	var asked: bool = _main != null and bool(_main.g("lyra_asked", false))
	if not asked:
		return "Đã hái Thảo Mộc Ánh Sáng."
	return "Đã hái Thảo Mộc Ánh Sáng (%d/3)" % _herbs_collected + (" — Quay về Nhà Thờ giao cho Lyra!" if _herbs_collected >= 3 else "")


func _objective_text() -> String:
	if on_coast(): return south.task.text
	var q: String = SaveManager.quest("MQ_01_ROTTING_PRAYER")
	var st: int = SaveManager.stage("MQ_01_ROTTING_PRAYER")
	if not _sword_picked:
		return "Kiểm tra ghế đẩu cạnh giường (Kiếm & Thẻ tên) [F]"
	if not _lyra_intro_done:
		return "Nói chuyện với Nữ tu Lyra"
	if q == "LOCKED" or q == "":
		return "Ra Quảng Trường Peacehaven gặp Trưởng làng Maren bên giếng"
	if _main != null:
		var mo: String = _main.objective()
		if mo != "":
			return mo
	if q == "ACTIVE" and st == 0:
		if _herbs_collected < 3:
			if _main == null or not bool(_main.g("lyra_asked", false)):
				return "Vào Nhà Thờ gặp Nữ tu Lyra"
			return "Ra Rừng Dawnlight (Cổng Tây) hái Thảo Mộc (%d/3)" % _herbs_collected
		return "Mang 3 Thảo Mộc Ánh Sáng về Nhà Thờ giao cho Lyra"
	if q == "ACTIVE" and st == 1:
		if not _is_night:
			return "Nhấn [N] hoặc về giường Buồng Sau chờ tới Đêm 22:00"
		return "Vào Nhà Thờ tối om -> Vén tấm rèm sau bệ thờ xuống Hầm Mộ"
	if q == "ACTIVE" and st == 2:
		return "Đối mặt Lyra tại Hầm Mộ (hoặc gõ cửa nhà Maren lúc đêm)"
	return "Ch.2 • Đi về phía nam   ·   Giữ E để theo đường"


func _sync_hud() -> void:
	if _hud == null:
		return
	var nl: Label = _hud.get("name_label")
	if nl != null:
		nl.text = str(SaveManager.g("kael_status/assumed_name", "???"))
	var ol: Label = _hud.get("obj_label")
	if ol != null:
		ol.text = _objective_text()
	var cl: Label = _hud.get("clock_label")
	var dl: Label = _hud.get("day_label")
	_sync_hud_clock(cl, dl)
	_sync_hud_vitals_only()


func _sync_hud_vitals_only() -> void:
	if _hud == null:
		return
	var hp_bar: ColorRect = _hud.get("hp_bar")
	var st_bar: ColorRect = _hud.get("st_bar")
	var rot_bar: ColorRect = _hud.get("rot_bar")
	var hp_val: Label = _hud.get("hp_val")
	var st_val: Label = _hud.get("st_val")
	var rot_val: Label = _hud.get("rot_val")
	if hp_bar != null:
		hp_bar.size.x = float(hp_bar.get_meta("w", 104.0)) * clampf(_p_hp / _p_max_hp, 0.0, 1.0)
	if st_bar != null:
		st_bar.size.x = float(st_bar.get_meta("w", 88.0)) * clampf(_p_st / _p_max_st, 0.0, 1.0)
	var rot: float = float(SaveManager.g("kael_status/rot_corruption", 10))
	if rot_bar != null:
		rot_bar.size.x = float(rot_bar.get_meta("w", 72.0)) * clampf(rot / 100.0, 0.0, 1.0)
	if hp_val != null:
		hp_val.text = "%d/%d" % [ceili(_p_hp), int(_p_max_hp)]
	if st_val != null:
		st_val.text = "%d/%d" % [ceili(_p_st), int(_p_max_st)]
	if rot_val != null:
		rot_val.text = "%d%%" % int(rot)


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


func _flash(col: Color, dur: float = 0.45) -> void:
	_flash_rect.color = col
	var tw: Tween = create_tween()
	tw.tween_property(_flash_rect, "color:a", 0.0, dur)


func _shake(amp: float, dur: float) -> void:
	_shake_amp = maxf(_shake_amp, amp)
	_shake_t = maxf(_shake_t, dur)


# ==============================================================================
# v0.94 — ĐỒNG HỒ 24 GIỜ & LỊCH TRÌNH HẰNG NGÀY CỦA DÂN LÀNG (scripts/hd2d/npc_schedule.gd)
# ==============================================================================
func _setup_schedules() -> void:
	_village_graph = SCHED.build_graph()
	# Dân làng mới cho đủ nhà: nông dân Fenn & lính canh Rolf
	_spawn_npc_in("village", "fenn", "Nông dân Fenn", "farmer", Vector3(16.0, 0.0, 5.3), 6)
	_spawn_npc_in("village", "rolf", "Lính canh Rolf", "guard", Vector3(-20.2, 0.0, 1.5), 2)
	# Bản thể trong nhà thờ của người có lịch đi lễ / đi gặp Nữ tu
	_spawn_npc_in("church", "elder_f@church", "Bà cụ Elma", "elder_f", Vector3(0.0, 0.0, 5.6), 4)
	_spawn_npc_in("church", "maren@church", "Trưởng làng Maren", "maren", Vector3(0.0, 0.0, 5.6), 4)
	var keymap: Dictionary = {
		"maren": "maren", "garan": "garan", "child": "child", "bram": "bram", "hanna": "hanna",
		"elder_f": "elder_f", "fenn": "fenn", "rolf": "rolf", "elder_f@church": "elder_f",
		"maren@church": "maren", "lyra_church": "lyra_church",
	}
	for n in _npcs:
		var nid: String = str(n["id"])
		if not keymap.has(nid):
			continue
		var key: String = keymap[nid]
		n["sched"] = key
		n["home"] = str(SCHED.SCHEDULES[key]["home"])
		var spr: Sprite3D = n["spr"]
		var sheet_path: String = (spr.texture.resource_path if spr.texture != null else "")
		var ext_path: String = sheet_path.replace("/anim8/", "/anim8/ext/")
		n["ext_tex"] = load(ext_path) if (ext_path != "" and ResourceLoader.exists(ext_path)) else null
		if nid=="garan" and n["ext_tex"]!=null:
			n["strike_tex"] = _smith_strike(n["ext_tex"])
		n["state"] = "init"
		n["sched_vis"] = true
		n["story_ok"] = true
		n["entry_key"] = -1
		n["story_spot"] = (n["node"] as Node3D).position
		n["story_dir"] = int(n["dir"])
		n["talk_hold"] = 0.0
		n["bark_show"] = 0.0
		n["last_f"] = -1
		var lb: Label3D = Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.pixel_size = 0.0085
		lb.font_size = 24
		lb.outline_size = 8
		lb.modulate = Color(1.0, 0.97, 0.88)
		lb.outline_modulate = Color(0.10, 0.07, 0.10, 0.9)
		lb.no_depth_test = true
		lb.render_priority = 8
		lb.position = Vector3(0.0, 2.55, 0.0)
		lb.width = 300.0
		lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		lb.visible = false
		(n["node"] as Node3D).add_child(lb)
		n["bark"] = lb
		_sched_npcs.append(n)
	# Chữ "Zzz" bay ra từ cửa nhà có người đang ngủ
	for key in SCHED.SCHEDULES.keys():
		var home: String = str(SCHED.SCHEDULES[key]["home"])
		if home == "" or _zzz_marks.has(home):
			continue
		var z: Label3D = Label3D.new()
		z.text = "z Z z"
		z.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		z.pixel_size = 0.008
		z.font_size = 30
		z.outline_size = 8
		z.modulate = Color(0.85, 0.90, 1.0)
		z.outline_modulate = Color(0.08, 0.08, 0.18, 0.85)
		z.position = SCHED.spot_pos(home) + Vector3(0.0, 2.3, 0.5)
		z.visible = false
		(_zone_roots["village"] as Node3D).add_child(z)
		_zzz_marks[home] = z
	_snap_schedules()


func _snap_schedules() -> void:
	for n in _sched_npcs:
		n["entry_key"] = -1
		n["talk_hold"] = 0.0
		_sched_apply_entry(n, true)


func _apply_npc_vis(n: Dictionary) -> void:
	var node: Node3D = n["node"]
	node.visible = bool(n.get("sched_vis", true)) and bool(n.get("story_ok", true))


func _npc_activity_label(n: Dictionary) -> String:
	var st: String = str(n.get("state", ""))
	if st == "walk":
		return "đang đi làm việc" if str(n.get("then", "")) == "act" else "đang về nhà"
	return str(SCHED.ACT_LABEL.get(str(n.get("act", "idle")), ""))


func _sched_apply_entry(n: Dictionary, snap: bool) -> void:
	var plan: Array = SCHED.SCHEDULES[str(n["sched"])]["plan"]
	var e: Array = SCHED.entry_at(plan, _minutes)
	n["entry_key"] = int(e[0])
	var act: String = str(e[1])
	var spot: String = str(e[2])
	n["bark_text"] = str(e[3]) if e.size() > 3 else ""
	n["bark_t"] = randf_range(0.6, 3.0)
	n["running"] = false
	n["route"] = []
	var zone: String = str(n["zone"])
	# Cốt truyện ưu tiên hơn lịch: Maren đứng chờ Kael bên giếng khi có nhiệm vụ cho cậu.
	n["held"] = zone == "village" and _npc_has_quest(str(n["id"]))
	if bool(n["held"]):
		_sched_show_if_hidden(n, "village")
		n["act"] = "idle"
		_sched_goto(n, n["story_spot"], "act", snap, int(n["story_dir"]))
		return
	var home_like: bool = act == "sleep" or act == "home" or act == "inside"
	var tz: String = "village" if home_like else SCHED.spot_zone(spot)
	if zone != tz:
		var gk: String = zone + ">" + tz
		if SCHED.ZONE_GATES.has(gk) and bool(n["sched_vis"]) and not snap:
			n["act"] = "idle"
			var exit_spot: String = SCHED.ZONE_GATES[gk][0]
			_sched_goto(n, SCHED.spot_pos(exit_spot), "hide_away", false, 0)
		else:
			n["act"] = "idle"
			_sched_hide(n, "away")
		return
	_sched_show_if_hidden(n, zone)
	if home_like:
		n["act"] = act
		_sched_goto(n, SCHED.spot_pos(str(n["home"])), "hide_home", snap, 0)
		return
	if act.begins_with("roam:"):
		var route: Array = SCHED.ROUTES[spot]
		n["route"] = route
		n["act"] = act.substr(5)
		n["running"] = (n["act"] == "play")
		n["roam_i"] = (randi() % route.size()) if snap else 0
		var rs: String = str(route[int(n["roam_i"])])
		_sched_goto(n, SCHED.spot_pos(rs), "act", snap, SCHED.spot_dir(rs))
		return
	n["act"] = act
	_sched_goto(n, SCHED.spot_pos(spot), "act", snap, SCHED.spot_dir(spot))


func _sched_show_if_hidden(n: Dictionary, zone: String) -> void:
	if bool(n["sched_vis"]):
		return
	var node: Node3D = n["node"]
	var where: String = str(n.get("hidden_where", "home"))
	if where == "away":
		var other: String = "church" if zone == "village" else "village"
		var gk: String = other + ">" + zone
		if SCHED.ZONE_GATES.has(gk):
			node.position = SCHED.spot_pos(SCHED.ZONE_GATES[gk][1])
	elif str(n["home"]) != "":
		node.position = SCHED.spot_pos(str(n["home"]))
	n["sched_vis"] = true
	_apply_npc_vis(n)


func _sched_hide(n: Dictionary, where: String) -> void:
	n["sched_vis"] = false
	n["hidden_where"] = where
	n["state"] = "hidden"
	n["moving"] = false
	(n["bark"] as Label3D).visible = false
	_apply_npc_vis(n)


func _sched_goto(n: Dictionary, pos: Vector3, then: String, snap: bool, dir_i: int) -> void:
	n["then"] = then
	n["act_dir"] = dir_i
	var node: Node3D = n["node"]
	if snap or node.position.distance_to(pos) < 0.08:
		node.position = pos
		_sched_arrive(n)
		return
	var path: PackedVector3Array
	if str(n["zone"]) == "village":
		path = SCHED.find_path(_village_graph, node.position, pos)
	else:
		path = PackedVector3Array([pos])
	n["path"] = path
	n["path_i"] = 0
	n["state"] = "walk"


func _sched_arrive(n: Dictionary) -> void:
	var then: String = str(n.get("then", "act"))
	n["moving"] = false
	if then == "hide_away":
		_sched_hide(n, "away")
	elif then == "hide_home":
		_sched_hide(n, "home")
	else:
		n["state"] = "act"
		n["dir"] = int(n.get("act_dir", 0))
		n["roam_t"] = randf_range(5.0, 9.0)


func _update_clock(delta: float) -> void:
	# Dưới hầm mộ (đêm, khi chưa ngã ngũ) thời gian như ngừng trôi để Lyra không biến mất giữa chừng
	if _main != null and _main.hold_clock():
		return
	var mult: float = 8.0 if _p_sitting else 1.0
	_minutes += delta * CLOCK_SPEED * mult
	if _minutes >= 1440.0:
		_minutes -= 1440.0
		GS.day += 1
	var n_now: bool = _calc_is_night(_minutes)
	if n_now != _is_night:
		_is_night = n_now
		_tod_idx = _tod_from_minutes(_minutes)
		_apply_zone_atmosphere()
		_refresh_story_entities()
		_toast("22:00 — Chuông giới nghiêm. Peacehaven chìm vào im lặng..." if n_now else "05:00 — Gà gáy. Một ngày mới ở Peacehaven.")
	_light_acc += delta
	if _light_acc >= 0.25:
		_light_acc = 0.0
		_tod_idx = _tod_from_minutes(_minutes)
		if _cur_zone in OUTDOOR_ZONES:
			_apply_outdoor_light(_minutes)
		_sync_hud_clock(_hud.get("clock_label") if _hud != null else null, _hud.get("day_label") if _hud != null else null)


func _sync_hud_clock(cl: Label, dl: Label) -> void:
	GS.time_speed = 0.0
	GS.minutes = _minutes
	GS.is_night = GS._calc_night()
	var h: int = int(_minutes / 60.0) % 24
	var mi: int = int(_minutes) % 60
	if cl != null:
		cl.text = "%02d:%02d" % [h, mi]
	if dl != null:
		var hf: float = _minutes / 60.0
		var lab: String = "Đêm Khuya"
		if hf >= 5.0 and hf < 8.0:
			lab = "Bình Minh"
		elif hf >= 8.0 and hf < 11.0:
			lab = "Buổi Sáng"
		elif hf >= 11.0 and hf < 13.0:
			lab = "Giữa Trưa"
		elif hf >= 13.0 and hf < 17.0:
			lab = "Buổi Chiều"
		elif hf >= 17.0 and hf < 19.5:
			lab = "Hoàng Hôn"
		elif hf >= 19.5 and hf < 22.0:
			lab = "Chạng Vạng"
		dl.text = lab


func _update_schedules(delta: float) -> void:
	var spd_mult: float = minf(6.0, 8.0 if _p_sitting else 1.0)
	var zoff_cur: Vector3 = ZONE_OFFSETS[_cur_zone]
	var lp: Vector3 = _player.position - zoff_cur
	for n in _sched_npcs:
		var plan: Array = SCHED.SCHEDULES[str(n["sched"])]["plan"]
		var e: Array = SCHED.entry_at(plan, _minutes)
		var held_now: bool = str(n["zone"]) == "village" and _npc_has_quest(str(n["id"]))
		if int(e[0]) != int(n["entry_key"]) or held_now != bool(n.get("held", false)):
			_sched_apply_entry(n, false)
		var node: Node3D = n["node"]
		if float(n["talk_hold"]) > 0.0:
			n["talk_hold"] = float(n["talk_hold"]) - delta
			n["moving"] = false
			continue
		var st: String = str(n["state"])
		if st == "walk":
			var path: PackedVector3Array = n["path"]
			var pi: int = int(n["path_i"])
			if pi >= path.size():
				_sched_arrive(n)
				continue
			var tgt: Vector3 = path[pi]
			var v: Vector3 = tgt - node.position
			v.y = 0.0
			var dist: float = v.length()
			var base_spd: float = 2.7 if bool(n.get("running", false)) else (1.75 if str(n["sched"]) == "child" else 1.45)
			var step: float = base_spd * spd_mult * delta
			if dist <= step:
				node.position = Vector3(tgt.x, tgt.y, tgt.z)
				n["path_i"] = pi + 1
				if pi + 1 >= path.size():
					_sched_arrive(n)
			else:
				node.position += v / dist * step
				if str(n["zone"]) != "village":
					node.position.y = move_toward(node.position.y, tgt.y, absf(tgt.y - node.position.y) * step / maxf(dist, 0.001))
				n["dir"] = _vec_to_dir8(Vector2(v.x, v.z))
				n["moving"] = true
		elif st == "act":
			var route: Array = n.get("route", [])
			if route.size() > 0:
				n["roam_t"] = float(n["roam_t"]) - delta * spd_mult
				if float(n["roam_t"]) <= 0.0:
					n["roam_i"] = (int(n["roam_i"]) + 1) % route.size()
					var rs: String = str(route[int(n["roam_i"])])
					_sched_goto(n, SCHED.spot_pos(rs), "act", false, SCHED.spot_dir(rs))
			# Câu nói vu vơ khi Kael đứng gần
			var lb: Label3D = n["bark"]
			if str(n["bark_text"]) != "" and str(n["zone"]) == _cur_zone and node.visible:
				n["bark_t"] = float(n["bark_t"]) - delta
				if float(n["bark_t"]) <= 0.0:
					n["bark_t"] = randf_range(14.0, 24.0)
					if node.position.distance_to(lp) < 9.0 and float(n.get("rumor_cd", 0.0)) <= 0.0:
						var rl0: String = _side.rumor_line(_minutes) if (_side != null and str(n["zone"]) == "village") else ""
						lb.text = rl0 if rl0 != "" else str(n["bark_text"])
						n["bark_show"] = 3.4
		var bl: Label3D = n["bark"]
		# Dân làng bàn tán lời đồn khi Kael đi ngang qua
		if _cur_zone == "village" and str(n["zone"]) == "village" and node.visible \
				and node.position.distance_to(lp) < 4.5 and float(n.get("rumor_cd", 0.0)) <= 0.0:
			var rl: String = _side.rumor_line(_minutes) if _side != null else ""
			if rl != "":
				bl.text = rl
				n["bark_show"] = 4.5
				n["rumor_cd"] = 25.0
		if float(n.get("rumor_cd", 0.0)) > 0.0:
			n["rumor_cd"] = float(n["rumor_cd"]) - delta
		if float(n["bark_show"]) > 0.0:
			n["bark_show"] = float(n["bark_show"]) - delta
			bl.visible = node.visible and float(n["bark_show"]) > 0.0 and str(n["zone"]) == _cur_zone
		elif bl.visible:
			bl.visible = false
	# Zzz trên cửa nhà có người đang ngủ
	for home in _zzz_marks.keys():
		var z: Label3D = _zzz_marks[home]
		var sleeping: bool = false
		if _cur_zone == "village":
			for n2 in _sched_npcs:
				if str(n2["home"]) == home and str(n2["state"]) == "hidden" and str(n2.get("act", "")) == "sleep" and bool(n2.get("story_ok", true)):
					sleeping = true
					break
		z.visible = sleeping
		if sleeping:
			var ph: float = fmod(_time_acc * 0.45 + float(home.length()) * 0.13, 1.0)
			z.position.y = 2.2 + ph * 0.9
			z.modulate.a = 1.0 - ph


func _animate_sched_npc(n: Dictionary) -> void:
	var spr: Sprite3D = n["spr"]
	var ph: float = float(n["phase"])
	var ext: Texture2D = n.get("ext_tex")
	var st: String = str(n["state"])
	var tex: Texture2D = n["base_tex"]
	var row: int = int(n["dir"])
	var fps: float = 5.8
	var act: String = str(n.get("act", "idle"))
	if float(n.get("talk_hold", 0.0)) > 0.0:
		pass
	elif st == "walk" or bool(n.get("moving", false)):
		if bool(n.get("running", false)) and ext != null:
			tex = ext
			fps = 17.0
		else:
			row += 8
			fps = 12.5
	elif st == "act" and act != "idle" and ext != null:
		var r: int = SCHED.act_row(act, int(n["dir"]))
		if r >= 0 and r < ext.get_height() / 64:
			tex = ext
			row = r
			fps = float(SCHED.ACT_FPS.get(act, 7.0))
	var striking := tex==ext and act=="hammer" and row==SCHED.act_row("hammer",6) and n.has("strike_tex")
	if striking:
		tex = n["strike_tex"]
		row = 0
	if spr.texture != tex:
		spr.texture = tex
		spr.hframes = 12
		spr.vframes = tex.get_height() / 64
	var f: int = int(floor((_time_acc + ph) * fps)) % 12
	spr.frame_coords = Vector2i(f, row)
	# Tia lửa khi búa nện xuống đe / rìu bổ vào củi
	if (striking or tex == ext) and (act == "hammer" or act == "chop") and f == 7 and int(n["last_f"]) != 7 and str(n["zone"]) == _cur_zone:
		var node: Node3D = n["node"]
		var lp: Vector3 = _player.global_position
		if node.global_position.distance_to(lp) < 14.0:
			var fwd: Vector2 = Vector2(0.0, 1.0).rotated(float(int(n["dir"])) * PI / 4.0)
			var hit: Vector3 = node.global_position + Vector3(fwd.x * 0.45, 0.62, fwd.y * 0.45)
			if act == "hammer":
				if striking:
					hit = node.global_position + Vector3(20*spr.pixel_size,0.575,0)
				_spawn_hit_burst_3d(hit, Color(1.0, 0.62, 0.22), 0.32, Color(1.0, 0.55, 0.2), 5)
				_play_sfx("clang", -20.0, randf_range(1.35, 1.6))
			else:
				_spawn_hit_burst_3d(hit, Color(0.86, 0.72, 0.5), 0.26, Color(0.0, 0.0, 0.0), 4)
	n["last_f"] = f


func _village_paths(root: Node3D) -> void:
	# Dải sỏi trên từng cốt, kết thúc ở chiếu nghỉ.
	var paths := [
		[0, 3.9, [Vector2(0,24),Vector2(-.48,30),Vector2(0,32),Vector2(3.42,36.16),Vector2(7,40),Vector2(9.56,43.41)]],
		[0, 3.1, [Vector2(-25.6, 0), Vector2(-22.8, 0)]],
		[1.38, 2.8, [Vector2(-20.8, 0), Vector2(-18, 0.25), Vector2(-14.6, 0), Vector2(-10, 0.45), Vector2(-7, 0), Vector2(-4.6, 0)]],
		[1.38, 3.9, [Vector2(-14.6,-4.3),Vector2(-14.6,0)]],
		[1.38, 3.35, [Vector2(-14.6, 0), Vector2(-14.6, 4), Vector2(-14.6, 7.4), Vector2(-14.6,10)]],
		[1.38, 1.9, [Vector2(-7,0), Vector2(-6.4,2.2), Vector2(-5,4), Vector2(-4.6,6.5)]],
		[0, 3.8, [Vector2(0, 7.0), Vector2(0, 10), Vector2(0.6, 15), Vector2(0, 19), Vector2(4, 20), Vector2(10, 18), Vector2(16, 17), Vector2(21, 16), Vector2(26, 17), Vector2(32, 16), Vector2(34, 11)]],
		[0, 2.3, [Vector2(0, 11), Vector2(3, 9), Vector2(8, 8.45), Vector2(12, 8.3), Vector2(20.2, 8.1), Vector2(23.5, 7.8), Vector2(24.2, 3), Vector2(24.7, 0), Vector2(26, -2), Vector2(26, -5)]],
		[1.38, 2.35, [Vector2(4.6, 0), Vector2(7,0.4), Vector2(9, 0), Vector2(10.35, -1), Vector2(10.55, -5.9)]],
		[1.38, 1.8, [Vector2(9,0), Vector2(8.3,3), Vector2(9.6,5.6), Vector2(14,6), Vector2(17,5.65), Vector2(20.2,5.05)]],
		[0, 2.15, [Vector2(11,8.3),Vector2(11,11),Vector2(11,18)]],
		[0, 2.4, [Vector2(24.2, 3), Vector2(26, 2), Vector2(32, 3), Vector2(37, 0), Vector2(37, -5)]],
		[0, 2.6, [Vector2(37, 0), Vector2(42, 4), Vector2(41, 9), Vector2(34, 11), Vector2(31, 10), Vector2(27, 9), Vector2(23, 9), Vector2(20, 11), Vector2(21, 16)]],
		[0,1.5,[Vector2(4.8,24),Vector2(5,26)]],
		[0,1.5,[Vector2(20.5,24),Vector2(20.5,25.3)]],
		[0, 2.1, [Vector2(0, 19), Vector2(0, 25), Vector2(5, 26), Vector2(10, 28), Vector2(17, 26), Vector2(22, 25), Vector2(26, 17)]],
		[1.38, 2.5, [Vector2(20.2,5.05), Vector2(20.8,1.2), Vector2(21,-3), Vector2(21,-8), Vector2(20,-12), Vector2(19.8,-13.7),Vector2(15,-13.8)]],
		[1.38, 2.0, [Vector2(21,-8), Vector2(23,-7.2),Vector2(26,-7.3)]],
		[0, 1.9, [Vector2(15,-20), Vector2(11, -19.9), Vector2(7.6,-21),Vector2(6, -25), Vector2(0, -26)]],
		[0, 2.1, [Vector2(0, 12), Vector2(-5, 13.3), Vector2(-9, 14), Vector2(-14.6, 14.5), Vector2(-14.6, 17), Vector2(-11, 20), Vector2(-5, 19), Vector2(0, 19)]],
		[1.38, 2.1, [Vector2(-4.65, 0), Vector2(-2.8, 0.1), Vector2(-1.9, 2), Vector2(0, 2.6), Vector2(2, 2), Vector2(3, 0.1), Vector2(4.7, 0)]],
		[1.38, 3.9, [Vector2(0, 2.5), Vector2(0, 4), Vector2(0, 5.05)]],
		[1.38, 1.8, [Vector2(-0.7, -2.3), Vector2(-0.7, -5), Vector2(-0.5, -9), Vector2(-1, -12), Vector2(2, -13), Vector2(4.6, -12.7), Vector2(4.6, -14)]],
		[1.38, 1.6, [Vector2(-1, -8), Vector2(-3, -8), Vector2(-6, -8.2)]],
		[1.38, 1.65, [Vector2(10.55, -5.8), Vector2(11.5, -7.5), Vector2(10.5,-10), Vector2(10.65,-13.6), Vector2(15,-13.8), Vector2(15,-15.25)]],
		[0, 2.3, [Vector2(15,-17.25), Vector2(15,-20), Vector2(15,-22), Vector2(15,-26.65),Vector2(15,-30.8)]],
		[1.38, 2.2, [Vector2(26, -7.05), Vector2(26, -8), Vector2(29, -7), Vector2(34.5, -7.5), Vector2(37, -7), Vector2(37, -7.05)]],
		[1.38, 1.65, [Vector2(34.5, -7.5), Vector2(34.5, -11), Vector2(33.9,-12.8), Vector2(32, -13.4), Vector2(31, -15)]],
		[2.32, 1.65, [Vector2(26, -17), Vector2(29, -16.8), Vector2(31, -16.8), Vector2(33, -16.8)]],
		[1.38, 1.75, [Vector2(-4.6,6.5), Vector2(-4.4,9.4), Vector2(-8, 10.45), Vector2(-14.6,9.7), Vector2(-19.2,10)]],
		[0, 2.8, [Vector2(34,11),Vector2(40,10),Vector2(45,6),Vector2(48,1),Vector2(50,-8),Vector2(48,-17),Vector2(41,-24),Vector2(32,-30),Vector2(23,-34.5),Vector2(12,-34.5),Vector2(7,-31),Vector2(6,-25)]],
		[0, 2.55, [Vector2(41,9),Vector2(43,14),Vector2(41,19),Vector2(34,22),Vector2(29,27),Vector2(18,32),Vector2(9,32),Vector2(5,26)]],
		[0, 2.15, [Vector2(26,17),Vector2(31,19),Vector2(34,22)]],
		[0, 2.0, [Vector2(17,26),Vector2(15,29),Vector2(14,32)]],
		[1.38, 1.9, [Vector2(37,-7),Vector2(39,-8),Vector2(42,-8),Vector2(43,-12),Vector2(41,-16),Vector2(38,-19)]],
		[0,3.6,[Vector2(-14.6,11.9),Vector2(-14.6,14.5),Vector2(-14.6,18)]],
		[1.38,2.35,[Vector2(-6.5,-7.9),Vector2(-6.1,-4.4),Vector2(-6.2,0)]],
		[1.38,2.1,[Vector2(4.3,-7),Vector2(4.9,-4),Vector2(5.1,0)]],
		[1.38,1.9,[Vector2(10.55,-4),Vector2(15.3,-4.2),Vector2(21,-4)]],
		[1.38,1.8,[Vector2(15.3,-4.2),Vector2(15.3,-7.9)]],
		[0,1.8,[Vector2(5.5,14.1),Vector2(5.6,16),Vector2(5.4,19.8)]],
		[0,1.8,[Vector2(15.9,13.45),Vector2(16.35,15.5),Vector2(16,17)]],
		[2.36,1.8,[Vector2(4.6,-15.55),Vector2(2.3,-16),Vector2(-1.3,-16.35)]],

	]
	# Một mặt nạ khoảng cách cho mỗi cốt. Các nhánh giao nhau dùng chung mép ngoài.
	var layers := {}
	for path in paths:
		var level := float(path[0])
		if not layers.has(level):
			layers[level] = []
		layers[level].append(path)
	for level in layers:
		_build_road_layer(root, level, layers[level])


func _build_road_layer(root: Node3D, level: float, paths: Array) -> void:
	const PPM := 6.0
	var bounds := Rect2(paths[0][2][0],Vector2.ZERO)
	for path in paths:
		for p in path[2]:
			bounds = bounds.expand(p)
	bounds = bounds.grow(2.5)
	var dims := Vector2i((bounds.size*PPM).ceil())
	var pixels := PackedByteArray()
	pixels.resize(dims.x*dims.y)
	var batch := SurfaceTool.new()
	batch.begin(Mesh.PRIMITIVE_TRIANGLES)
	for path in paths:
		var width := float(path[1])
		var line := WOODS.smooth(path[2],0.24)
		var radius := width*0.5*PPM
		for p in line:
			var c := (p-bounds.position)*PPM-Vector2(0.5,0.5)
			for row in range(ceili(c.y-radius),floori(c.y+radius)+1):
				var dy := row-c.y
				for col in range(ceili(c.x-radius),floori(c.x+radius)+1):
					var dx := col-c.x
					var weight := 255-roundi(255.0*(dx*dx+dy*dy)/(radius*radius))
					var idx := row*dims.x+col
					if weight>pixels[idx]:
						pixels[idx]=weight
		# Đầu đường ở tầng thấp lượn tròn, thềm cao dừng ngay miệng thang.
		if level == 0.0:
			line.insert(0,line[0]+line[1].direction_to(line[0])*width*0.5)
			line.append(line[-1]+line[-2].direction_to(line[-1])*width*0.5)
		var strip := WOODS.ribbon(line,width,level+0.024,null)
		batch.append_from(strip.mesh,0,Transform3D.IDENTITY)
		strip.free()
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://shaders/trail_path.gdshader")
	mat.set_shader_parameter("road_tex",preload("res://assets/hd2d/octo/gravel_path.png"))
	mat.set_shader_parameter("tint",Color(0.96,0.88,0.76))
	mat.set_shader_parameter("junctions",ImageTexture.create_from_image(Image.create_from_data(dims.x,dims.y,false,Image.FORMAT_R8,pixels)))
	mat.set_shader_parameter("mask_rect",Vector4(bounds.position.x,bounds.position.y,dims.x/PPM,dims.y/PPM))
	var roads := MeshInstance3D.new()
	roads.mesh = batch.commit()
	roads.material_override = mat
	roads.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(roads)

# Draw the hammer and glove into the east-facing action once, keeping the
# handle pivot in the hand. At frame 7 the lower edge is 16 px above the feet.
func _smith_strike(ext: Texture2D) -> Texture2D:
	var source := ext.get_image()
	if source.is_compressed():
		source.decompress()
	var strip := source.get_region(Rect2i(0,SCHED.act_row("hammer",6)*64,768,64))
	strip.convert(Image.FORMAT_RGBA8)
	var ink := Color("302027")
	for i in range(12):
		var hand: Vector2i = [Vector2i(39,43),Vector2i(39,41),Vector2i(39,39),Vector2i(40,37),Vector2i(41,36),Vector2i(41,36),Vector2i(42,38),Vector2i(43,44),Vector2i(43,43),Vector2i(42,42),Vector2i(40,43),Vector2i(39,43)][i]
		var a := deg_to_rad(float([-24,-42,-65,-83,-98,-94,-51,0,-13,-21,-18,-20][i]))
		var axis := Vector2.from_angle(a)
		var across := Vector2(-axis.y,axis.x)
		var origin := Vector2i(i*64,0)
		var shoulder := Vector2i(34 if i in [7,8] else 31,40)
		for r in [2,1]:
			for j in range(16):
				var p := Vector2i(Vector2(shoulder).lerp(Vector2(hand),j/15.0).round())
				strip.fill_rect(Rect2i(origin+p-Vector2i(r,r),Vector2i.ONE*(2*r+1)),ink if r==2 else Color("8a5a39"))
		for j in range(-2,10):
			var p := origin+hand+Vector2i((axis*j).round())
			strip.fill_rect(Rect2i(p,Vector2i(2,2)),Color("744126"))
			strip.set_pixelv(p,Color("d29958"))
		for u in range(7,12):
			for v in range(-4,4):
				var p := origin+hand+Vector2i((axis*u+across*v).round())
				var c := ink if u==7 or u==11 or v==-4 or v==3 else (Color("dad6bd") if u==8 else Color("777986"))
				strip.fill_rect(Rect2i(p,Vector2i(2,1)),c)
		strip.fill_rect(Rect2i(origin+hand-Vector2i.ONE,Vector2i(3,3)),Color("cf9162"))
	return ImageTexture.create_from_image(strip)
