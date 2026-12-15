extends Node2D
## Scene chính: dựng thế giới, ánh sáng môi trường, nhân vật, NPC, HUD và bộ sinh quái theo ngày/đêm.

const WORLD := preload("res://scripts/world.gd")
const PLAYER := preload("res://scripts/player.gd")
const WOLF := preload("res://scripts/wolf.gd")
const GHOST := preload("res://scripts/ghost.gd")
const BOSS := preload("res://scripts/void_knight.gd")
const GARAN := preload("res://scripts/npc_garan.gd")
const GUARD := preload("res://scripts/npc_guard.gd")
const HUD := preload("res://scripts/hud.gd")
const VILLAGER := preload("res://scripts/npc_villager.gd")
const SLIME := preload("res://scripts/slime.gd")
const OVERWORLD := preload("res://scripts/overworld.gd")
const MAX_SLIMES := 3

const MAX_GHOSTS := 12

var world: Node2D
var overworld: Node2D
var ysort: Node2D
var nav_region: NavigationRegion2D
var canvas_mod: CanvasModulate
var player: CharacterBody2D
var boss: Node2D = null
var packs := {}            # index -> Array[wolf]
var _ghost_timer := 3.0
var _wolf_timer := 30.0
var _raid_night := -1
var slimes: Array = []
var _slime_timer := 40.0


func _ready() -> void:
	randomize()
	GS.main = self
	canvas_mod = CanvasModulate.new()
	add_child(canvas_mod)

	nav_region = NavigationRegion2D.new()
	add_child(nav_region)
	ysort = Node2D.new()
	ysort.name = "YSort"
	ysort.y_sort_enabled = true
	add_child(ysort)

	world = WORLD.new()
	world.name = "World"
	nav_region.add_child(world)
	world.build(ysort)
	_bake_navigation()
	# thế giới mở quanh làng (không nằm trong vùng nướng navigation)
	overworld = OVERWORLD.new()
	overworld.name = "Overworld"
	add_child(overworld)
	move_child(overworld, nav_region.get_index())
	overworld.build(ysort)

	player = PLAYER.new()
	player.position = WORLD.KAEL_HOME
	ysort.add_child(player)
	GS.player = player

	var garan := GARAN.new()
	ysort.add_child(garan)
	var guard := GUARD.new()
	guard.position = WORLD.GUARD_SPOT
	guard.gate = world.gate
	ysort.add_child(guard)

	add_child(HUD.new())
	_spawn_villagers()
	for i in range(MAX_SLIMES):
		_spawn_slime()

	_setup_audio()
	GS.phase_changed.connect(_on_phase_changed)
	if GS.is_night:
		_on_phase_changed(true)
	else:
		_spawn_all_packs()
	call_deferred("_intro")
	if "--itemtest" in OS.get_cmdline_user_args():
		add_child(load("res://tests/itemtest.gd").new())
	if "--worldshots" in OS.get_cmdline_user_args():
		add_child(load("res://tests/worldshots.gd").new())
	if "--autotest" in OS.get_cmdline_user_args():
		var t: Node = load("res://tests/autotest.gd").new()
		t.process_mode = Node.PROCESS_MODE_ALWAYS
		add_child(t)


func _spawn_villagers() -> void:
	# Nữ tu Lyra: ban ngày cầu nguyện & chữa thương trước Nhà Thờ, ban đêm tự nhốt trong hầm
	var lyra := VILLAGER.new()
	lyra.npc_name = "Nữ tu Lyra"
	lyra.anims = {"idle": [[12, 27], 1.6, true], "walk": [[28, 29, 30, 31], 6, true], "heal": [[11], 1, true]}
	lyra.day_points = [Vector2(428, 808), Vector2(488, 820), Vector2(372, 820)]
	lyra.home = Vector2(428, 784)
	lyra.night_text = "Cửa nhà thờ khoá trái. Từ dưới hầm vọng lên tiếng thở dốc... và một thứ ánh sáng tím le lói."
	lyra.on_talk = func():
		var p = GS.player
		var lines := []
		if p.hp < p.max_hp:
			p.hp = p.max_hp
			lyra.sprite.play("heal")
			lines.append(["Nữ tu Lyra", "Đứng yên nào, ngài Kael. Ánh Sáng sẽ khép những vết thương này lại."])
			lines.append(["Hệ thống", "HP hồi đầy."])
		else:
			lines.append(["Nữ tu Lyra", "Ngài không bị thương. Nhưng vết nứt trên tay ngài... Ánh Sáng của ta không chạm tới được nó."])
		lines.append(["Nữ tu Lyra", "Khi trời tối, xin đừng gõ cửa nhà thờ. Dù ngài nghe thấy gì."])
		GS.hud.show_dialog(lines)
	ysort.add_child(lyra)
	# Thương nhân lữ hành: chỉ đi lại trên đường ban ngày
	var merchant := VILLAGER.new()
	merchant.npc_name = "Thương nhân lữ hành"
	merchant.anims = {"idle": [[21, 37], 1.6, true], "walk": [[38, 39, 40, 41], 6, true]}
	merchant.day_points = [Vector2(1040, 808), Vector2(1360, 808), Vector2(1640, 808)]
	merchant.home = Vector2(880, 808)
	merchant.walk_speed = 18.0
	merchant.lines = [
		"Hàng từ Thành Phố Cảng đây! ...À không, chưa mở hàng được. Phải đi trước khi trời tối.",
		"Đêm qua một đoàn xe bị phục kích ngay trên con đường này. Chỉ còn lại tro tím.",
		"Lũ Sói Bờm Nắng không động tới ta khi ta đi đúng đường. Ánh nắng làm chúng điên, nhưng chúng giữ lãnh thổ.",
	]
	merchant.on_talk = func(): open_shop(merchant.npc_name)
	ysort.add_child(merchant)
	# Cụ già trong làng
	var elders := [
		["Ông lão", {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}, [Vector2(660, 880), Vector2(600, 940), Vector2(780, 860)], Vector2(820, 1200), [
			"Mười năm trước cả làng hát mừng khi cậu trở về. Giờ thì... đến chim cũng không dám hót ban đêm.",
			"Ta nhớ hồi trẻ, đêm chỉ là đêm. Không có thứ gì bò lên từ lòng đất cả.",
		]],
		["Bà lão", {"idle": [[24, 47], 1.4, true], "walk": [[48, 49, 50, 51], 4, true]}, [Vector2(560, 1120), Vector2(660, 1160), Vector2(720, 1080)], Vector2(820, 1200), [
			"Lyra là đứa trẻ ngoan. Nhưng đêm nào bà cũng nghe tiếng gào từ nhà thờ...",
			"Cậu Kael, nhớ ăn uống đầy đủ. Trông cậu tiều tuỵ quá.",
		]],
	]
	for e in elders:
		var v := VILLAGER.new()
		v.npc_name = e[0]
		v.anims = e[1]
		v.day_points = e[2]
		v.home = e[3]
		v.lines = e[4]
		v.walk_speed = 10.0
		ysort.add_child(v)


## Cửa hàng: trả bằng Mảnh Pha Lê. Mua xong mở lại để mua tiếp.
func open_shop(seller: String, note := "") -> void:
	var opts := []
	for id in GS.ITEM_IDS:
		var it: Dictionary = GS.ITEMS[id]
		var price: int = it["price"]
		var cid: String = id
		opts.append({"text": "%s - %d Pha Lê (đang có %d)" % [it["name"], price, int(GS.items[id])],
			"enabled": GS.crystals >= price,
			"cb": func():
				GS.crystals -= price
				GS.add_item(cid, 1)
				GS.hud.toast("Đã mua " + it["name"])
				open_shop(seller, "Cảm ơn! Cần gì nữa không?")})
	opts.append({"text": "Thôi, cảm ơn", "enabled": true, "cb": func(): pass})
	var desc := note if note != "" else "Hàng từ Thành Phố Cảng đây! Trả bằng Mảnh Pha Lê."
	desc += "\nPha Lê của bạn: %d" % GS.crystals
	for id in GS.ITEM_IDS:
		desc += "\n· %s: %s" % [GS.ITEMS[id]["name"], GS.ITEMS[id]["desc"]]
	GS.hud.show_menu(seller, desc, opts)


func _bake_navigation() -> void:
	var np := NavigationPolygon.new()
	np.parsed_geometry_type = NavigationPolygon.PARSED_GEOMETRY_STATIC_COLLIDERS
	np.parsed_collision_mask = 1
	np.agent_radius = 6.0
	np.add_outline(PackedVector2Array([Vector2(0, 0), Vector2(WORLD.MAP_SIZE.x, 0), WORLD.MAP_SIZE, Vector2(0, WORLD.MAP_SIZE.y)]))
	nav_region.navigation_polygon = np
	nav_region.bake_navigation_polygon(false)


func _intro() -> void:
	GS.hud.show_dialog([
		["", "Mười năm trước, Kael chém hạ Ma Vương Malakor tại Đỉnh Tháp Hắc Ám.\nKhông ai biết: hắn chính là phong ấn giữ cân bằng giữa Quang Năng và Ám Khí."],
		["Kael", "...Lại giấc mơ đó. (Vết Nứt Bình Minh trên cánh tay phải âm ỉ phát sáng.)"],
		["Kael", "Nó lan rộng hơn rồi. Đêm qua lũ quái lại vượt hàng rào..."],
		["Hệ thống", "MỤC TIÊU CHƠI THỬ: Sống sót qua một đêm · Hạ mini-boss đêm · Hoàn thành nhiệm vụ của thợ rèn Garan.\nNhấn H để ẩn/hiện bảng điều khiển."],
	])


func _process(delta: float) -> void:
	canvas_mod.color = GS.ambient_color()
	_update_ambience()
	_slime_tick(delta)
	if GS.is_night:
		_night_tick(delta)
	else:
		_day_tick(delta)


# ------------------------------------------------------------ âm thanh (file bạn gửi)
var amb_day: AudioStreamPlayer
var amb_night: AudioStreamPlayer
var sfx_crow: AudioStreamPlayer
var _howl_cd := 0.0


func _loop_player(path: String) -> AudioStreamPlayer:
	var st: AudioStreamOggVorbis = load(path)
	st.loop = true
	var p := AudioStreamPlayer.new()
	p.stream = st
	p.volume_db = -80.0
	add_child(p)
	p.play()
	return p


func _setup_audio() -> void:
	amb_day = _loop_player("res://assets/audio/nature-soundscape.ogg")
	amb_night = _loop_player("res://assets/audio/creepy-soundscape.ogg")
	sfx_crow = AudioStreamPlayer.new()
	sfx_crow.stream = load("res://assets/audio/morningcrow.ogg")
	sfx_crow.volume_db = -4.0
	add_child(sfx_crow)


## Trộn 2 nền âm theo độ tối: ngày = tiếng rừng, đêm = nền rùng rợn
func _update_ambience() -> void:
	if amb_day == null:
		return
	var d := GS.darkness()
	amb_day.volume_db = linear_to_db(maxf(0.001, (1.0 - d) * 0.8))
	amb_night.volume_db = linear_to_db(maxf(0.001, d * 0.8))
	_howl_cd = maxf(0.0, _howl_cd - get_process_delta_time())


## Sói tru: gọi khi bầy sói phát hiện Kael hoặc lúc chạy trốn hoàng hôn (giới hạn 1 lần / 6 giây)
func play_howl(at: Vector2) -> void:
	if _howl_cd > 0.0:
		return
	_howl_cd = 6.0
	var p := AudioStreamPlayer2D.new()
	p.stream = load("res://assets/audio/howlingwolf.ogg")
	p.position = at
	p.max_distance = 900.0
	p.finished.connect(p.queue_free)
	ysort.add_child(p)
	p.play()


# ------------------------------------------------------------ slime quanh ao (cả ngày lẫn đêm)
func _spawn_slime() -> void:
	var s := SLIME.new()
	s.anchor = WORLD.SLIME_HOME
	var a := randf() * TAU
	s.position = WORLD.SLIME_HOME + Vector2(cos(a) * 130, sin(a) * 80)
	ysort.add_child(s)
	slimes.append(s)


func _slime_tick(delta: float) -> void:
	_slime_timer -= delta
	if _slime_timer > 0.0:
		return
	_slime_timer = 40.0
	slimes = slimes.filter(func(x): return is_instance_valid(x) and not x.dead)
	if slimes.size() < MAX_SLIMES and player.global_position.distance_to(WORLD.SLIME_HOME) > 320.0:
		_spawn_slime()


# ------------------------------------------------------------ ban ngày
func _spawn_all_packs() -> void:
	for i in range(WORLD.PACK_HOMES.size()):
		_spawn_pack(i)


func _pack_alive(i: int) -> bool:
	if not packs.has(i):
		return false
	for w in packs[i]:
		if is_instance_valid(w) and not w.dead:
			return true
	return false


func _spawn_pack(i: int) -> void:
	if _pack_alive(i):
		return
	var home: Vector2 = WORLD.PACK_HOMES[i]
	var pack: Array = []
	for k in range(2):
		var w := WOLF.new()
		w.anchor = home
		w.bushes = WORLD.BUSHES
		w.position = home + Vector2(-12 + 24 * k, randf_range(-6, 6))
		pack.append(w)
	for w in pack:
		w.pack = pack
		ysort.add_child(w)
	packs[i] = pack


func _day_tick(delta: float) -> void:
	_wolf_timer -= delta
	if _wolf_timer <= 0.0:
		_wolf_timer = 45.0
		if GS.hour_f() < 17.5:
			for i in range(WORLD.PACK_HOMES.size()):
				if not _pack_alive(i) and player.global_position.distance_to(WORLD.PACK_HOMES[i]) > 250.0:
					_spawn_pack(i)


# ------------------------------------------------------------ ban đêm
func _on_phase_changed(night: bool) -> void:
	if not night and sfx_crow:
		sfx_crow.play()  # gà gáy bình minh
	if night:
		_ghost_timer = 1.0
		for i in range(4):
			_spawn_ghost(true)
	else:
		_wolf_timer = 2.0
		boss = null
		_spawn_all_packs()


func _ghost_count() -> int:
	var n := 0
	for e in get_tree().get_nodes_in_group("enemies"):
		if e is GHOST and not e.dead and not e.summoned:
			n += 1
	return n


func _spawn_ghost(far := true) -> void:
	var pts: Array[Vector2] = world.forest_points
	for attempt in range(20):
		var p: Vector2 = pts[randi() % pts.size()]
		if far and p.distance_to(player.global_position) < 200.0:
			continue
		var g := GHOST.new()
		g.position = p
		ysort.add_child(g)
		return


func _night_tick(delta: float) -> void:
	_ghost_timer -= delta
	if _ghost_timer <= 0.0:
		_ghost_timer = 6.0
		if _ghost_count() < MAX_GHOSTS:
			_spawn_ghost()
	# Mini-boss xuất hiện ở khoảng rừng trống từ 19:30
	if not GS.boss_defeated and (boss == null or not is_instance_valid(boss)) and GS.in_hours(19.5, 5.5):
		boss = BOSS.new()
		boss.arena_center = WORLD.CLEARING
		boss.arena_radius = WORLD.CLEARING_R
		boss.position = WORLD.CLEARING
		ysort.add_child(boss)
		GS.hud.toast("Một luồng Ám Khí dày đặc tụ lại ở khoảng rừng trống phía đông...")
	# 22:00: Ám Khí tràn qua hàng rào
	if GS.in_hours(22, 23) and _raid_night != GS.night_count:
		_raid_night = GS.night_count
		GS.hud.toast("Ám Khí tràn qua hàng rào! Bóng Ma đang trong làng!")
		for p in [Vector2(400, 380), Vector2(840, 1120)]:
			var g := GHOST.new()
			g.position = p
			ysort.add_child(g)
