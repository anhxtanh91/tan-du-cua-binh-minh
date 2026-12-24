extends RefCounted
## 4 nhiệm vụ phụ Chương 1 — theo đúng 02b.Nhiem_vu_phu_chuong_1.md:
##  SQ_01 Trái Tim Rừng Dawnlight   (Garan, Toby, Vệ Thần Rừng Già, Đá Tâm Dương)
##  SQ_02 Giếng Nước Lời Thề Vỡ     (Julian, oán linh Clara, toán cướp của Vane)
##  SQ_03 Kho Lương Thực Mùa Đông    (Bramwell, nhóm tị nạn, 3 bao hạt giống nhà Vance)
##  SQ_04 Kẻ Canh Gác Nghĩa Trang Đêm (lão Mort, dược sĩ Soren)
## Script chủ peacehaven_3d.gd gọi: build(), handles()/interact(), talk(), interactable_ok(), refresh(),
## tick(), player_attack(), apply_atmosphere(), damage_mult(), dmg_bonus(), use_item(), journal_text().

const WB := preload("res://scripts/hd2d/woods_big.gd")
const SB := preload("res://scripts/hd2d/ch1_side_builders.gd")
const BOSS := preload("res://scripts/hd2d/lyra_boss.gd")
const ENEMY := preload("res://scripts/hd2d/side_enemy.gd")
const OT := preload("res://scripts/hd2d/octo_terrain.gd")

const ZONES: Array[String] = ["blades", "coats", "garan_house", "grove", "well", "camp", "wagon"]
const FOREST_ZONES: Array[String] = ["woods", "grove", "well", "camp", "wagon"]
var apiary=preload("res://scripts/hd2d/apiary.gd").new()
var river=preload("res://scripts/hd2d/haldor.gd").new()
const QKEY := {
	"sq06":"sq06_river",
	"sq05":"sq05_black_honey",
	"sq01": "sq01_heart_of_woods", "sq02": "sq02_well_broken_vows",
	"sq03": "sq03_winter_granary", "sq04": "sq04_night_gravekeeper",
}

var h
var boss = null
var fight_on: bool = false
var _enemies: Array[Dictionary] = []   # {node, zone, kind}
var _vane_group_alive: int = 0
var _herb_taken: Dictionary = {}       # chỉ số cỏ hồi máu -> ngày đã hái
var _regen_acc: float = 0.0
var _rot_applied: bool = false
var _wither_applied: int = 0
var _sway_variants: Dictionary = {}  # đường dẫn ảnh cây héo -> ShaderMaterial gió dùng ảnh đó
var _leaf_fall: CPUParticles3D = null
var _wither_mats: Dictionary = {}   # vật liệu cỏ dùng chung -> bản riêng của rừng Dawnlight để nhuộm khô
var _soren_grave: Node3D
var _clara_spirit: Sprite3D
var _refugee_foe: Node3D = null      # SQ_03 nhánh A: người đàn ông tị nạn liều mạng đánh Kael
var _refugee_corpse: Node3D = null
var _curse_i: int = 0
var world = null  # ch1_world.gd: rương, sói rừng, trùm tự do (không cần nhận nhiệm vụ)


# ------------------------------------------------------------------------------ dữ liệu
func sq(k: String) -> String:
	return str(SaveManager.g("ch01_side_quests/" + QKEY[k], "NOT_STARTED"))


func set_sq(k: String, v: String) -> void:
	SaveManager.s("ch01_side_quests/" + QKEY[k], v)


func st(k: String) -> int:
	return int(SaveManager.g("ch01_side/" + k, 0))


func set_st(k: String, v: int) -> void:
	SaveManager.s("ch01_side/" + k, v)


func _has_clue(c: String) -> bool:
	return c in (SaveManager.g("ch01_side/clues", []) as Array)


func _add_clue(c: String) -> void:
	var a: Array = SaveManager.g("ch01_side/clues", [])
	if not c in a:
		a.append(c)
		SaveManager.s("ch01_side/clues", a)


func _day() -> int:
	return int(GS.day)


func woods_rotting() -> bool:
	var rd: int = int(SaveManager.g("ch01_side/rot_day", -1))
	return str(SaveManager.flag("dawn_woods_state")) == "DYING_ROT" and rd >= 0 and _day() >= rd


## Người dùng: lấy Đá Tâm Dương xong thì từ hôm sau cây cỏ rừng Dawnlight khô héo dần qua từng ngày:
## ngày 1-3 ngả màu dần, ngày 4 lá thông vàng hẳn, ngày 5 lá rụng (còn lác đác), từ ngày 6 chỉ còn cành trơ.
func wither_day() -> int:
	if str(SaveManager.flag("dawn_woods_state")) != "DYING_ROT":
		return 0
	var rs: int = int(SaveManager.g("ch01_side/rot_start", -1))
	if rs < 0:
		var rd: int = int(SaveManager.g("ch01_side/rot_day", -1))
		if rd < 0:
			return 0
		rs = rd - 1   # bản lưu cũ chưa có rot_start
	return maxi(0, _day() - rs + 1)


func wither_level() -> float:
	return clampf(float(wither_day()) / 4.0, 0.0, 1.0)


const WITHER_SKIP := ["chest", "corpse", "ruin", "sign", "sun_herb", "bridge", "rock", "stone", "relic"]


func _pine_variant(sp: Sprite3D, day: int) -> void:
	if not sp.has_meta("orig_tex"):
		sp.set_meta("orig_tex", sp.texture)
		sp.set_meta("orig_mat", sp.material_override)
	var orig: Texture2D = sp.get_meta("orig_tex")
	var suffix: String = "" if day <= 3 else ("_gold" if day == 4 else ("_sparse" if day == 5 else "_bare"))
	if suffix == "":
		sp.texture = orig
		sp.material_override = sp.get_meta("orig_mat")
		return
	var path: String = orig.resource_path.replace(".png", suffix + ".png")
	if not ResourceLoader.exists(path):
		return
	var tex: Texture2D = load(path)
	sp.texture = tex
	var om: Material = sp.get_meta("orig_mat")
	if om is ShaderMaterial:
		if not _sway_variants.has(path):
			var m: ShaderMaterial = (om as ShaderMaterial).duplicate()
			m.set_shader_parameter("tex", tex)
			_sway_variants[path] = m
		sp.material_override = _sway_variants[path]


## Lá vàng rơi quanh Kael trong những ngày cây đang rụng lá.
func _update_leaf_fall(day: int) -> void:
	var on: bool = h._cur_zone == "woods" and (day == 4 or day == 5)
	if not on:
		if _leaf_fall != null:
			_leaf_fall.emitting = false
		return
	if _leaf_fall == null:
		_leaf_fall = CPUParticles3D.new()
		_leaf_fall.amount = 60
		_leaf_fall.lifetime = 6.0
		_leaf_fall.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
		_leaf_fall.emission_box_extents = Vector3(9.0, 0.5, 7.0)
		_leaf_fall.direction = Vector3(0.3, -1.0, 0.1)
		_leaf_fall.spread = 25.0
		_leaf_fall.gravity = Vector3(0.0, -0.35, 0.0)
		_leaf_fall.initial_velocity_min = 0.3
		_leaf_fall.initial_velocity_max = 0.7
		_leaf_fall.angular_velocity_min = -120.0
		_leaf_fall.angular_velocity_max = 120.0
		_leaf_fall.position = Vector3(0.0, 5.0, 1.0)
		var qm: QuadMesh = QuadMesh.new()
		qm.size = Vector2(0.07, 0.05)
		var mat: StandardMaterial3D = StandardMaterial3D.new()
		mat.albedo_color = Color(0.92, 0.66, 0.20)
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mat.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
		mat.cull_mode = BaseMaterial3D.CULL_DISABLED
		qm.material = mat
		_leaf_fall.mesh = qm
		_leaf_fall.color_ramp = null
		h._player.add_child(_leaf_fall)
	_leaf_fall.amount = 70 if day == 5 else 35
	_leaf_fall.emitting = true


func _apply_wither(day: int) -> void:
	_wither_applied = day
	var level: float = clampf(float(day) / 4.0, 0.0, 1.0)
	var wroot: Node3D = h._zone_roots["woods"]
	var pine_dry: Color = Color(1.0, 0.86, 0.50)
	var grass_dry: Color = Color(0.82, 0.62, 0.34)
	var stack: Array = [wroot]
	while not stack.is_empty():
		var n: Node = stack.pop_back()
		for c in n.get_children():
			if c is ENEMY or c.has_method("tick"):
				continue
			stack.append(c)
			if c is Sprite3D:
				var sp: Sprite3D = c
				if sp.texture == null or sp.hframes > 1 or sp.vframes > 1:
					continue
				var path: String = sp.texture.resource_path
				var skip: bool = false
				for k in WITHER_SKIP:
					if path.contains(k):
						skip = true
				if skip:
					continue
				if not sp.has_meta("wither_base"):
					sp.set_meta("wither_base", sp.modulate)
				var base: Color = sp.get_meta("wither_base")
				var is_pine: bool = sp.has_meta("orig_tex") or path.contains("/octo/pine_")
				var k2: Color = Color.WHITE.lerp(grass_dry, level)
				if is_pine:
					_pine_variant(sp, day)
					# ngày 1-3 ngả vàng dần; từ ngày 4 ảnh đã vẽ sẵn màu
					k2 = Color.WHITE.lerp(pine_dry, float(day) / 4.0) if day <= 3 else Color.WHITE
				var a: float = sp.modulate.a
				sp.modulate = Color(base.r * k2.r, base.g * k2.g, base.b * k2.b, a)
				if path.contains("flower"):
					sp.visible = level < 0.5
			elif c is MeshInstance3D:
				var mi: MeshInstance3D = c
				var src: Material = mi.get_meta("opaque_mat") if mi.has_meta("opaque_mat") else mi.material_override
				if mi.has_meta("wither_src"):
					src = mi.get_meta("wither_src")
				if not (src is StandardMaterial3D):
					continue
				var is_grass: bool = mi.name == "ground" or src in [OT.grass_mat(), OT._foot_mat(), OT._lip_strip_mat(), OT._fringe_mat()]
				if not is_grass:
					continue
				mi.set_meta("wither_src", src)
				var wm: StandardMaterial3D = _wither_mats.get(src)
				if wm == null:
					wm = (src as StandardMaterial3D).duplicate()
					_wither_mats[src] = wm
				var bc: Color = (src as StandardMaterial3D).albedo_color
				var k3: Color = Color.WHITE.lerp(grass_dry, level)
				wm.albedo_color = Color(bc.r * k3.r, bc.g * k3.g, bc.b * k3.b, bc.a)
				# khối đất đang mờ (peacehaven _fade_terrain_wall) giữ bản mờ, chỉ đổi màu của nó
				var faded: bool = mi.has_meta("fade_mat") and mi.material_override == mi.get_meta("fade_mat")
				if mi.has_meta("opaque_mat"):
					mi.set_meta("opaque_mat", wm)
				if mi.has_meta("fade_mat"):
					var fm: StandardMaterial3D = mi.get_meta("fade_mat")
					fm.albedo_color = Color(wm.albedo_color.r, wm.albedo_color.g, wm.albedo_color.b, fm.albedo_color.a)
				if not faded:
					mi.material_override = wm


func _mort_hours() -> bool:
	var m: float = h._minutes
	return m >= 1200.0 or m < 120.0


func _clara_hours() -> bool:
	var m: float = h._minutes
	return m >= 1200.0 or m < 240.0


# ------------------------------------------------------------------------------ dựng cảnh
func build(host) -> void:
	h = host
	for zid in ZONES:
		var root: Node3D = Node3D.new()
		root.name = "Zone_" + zid
		root.position = h.ZONE_OFFSETS[zid]
		root.visible = false
		h.add_child(root)
		h._zone_roots[zid] = root
	river.build(self)
	apiary.build(self)
	for z in ["blades","coats"]:
		var blade: bool = z=="blades"
		var x: float = 4.8 if blade else 20.5
		h._zone_refs[z] = SB.build_trade_room(h._zone_roots[z],h._zone_roots["village"],x,blade)
		h._add_interactable("village","sq_enter_"+z,"Vào "+region_name(z),Vector3(x,0,24.45),1.72)
		h._add_interactable(z,"sq_leave_"+z,"Ra phố phía nam",Vector3(0,0,3.0),1.52)
		h._spawn_npc_in(z,"vendor_"+z,"Eron • Vũ khí" if blade else "Mira • Áo giáp","merchant" if blade else "lady",Vector3(0,0,-1.69),0)
	h._zone_refs["garan_house"] = SB.build_garan_house(h._zone_roots["garan_house"])
	h._zone_refs["grove"] = SB.build_grove(h._zone_roots["grove"])
	h._zone_refs["well"] = SB.build_well(h._zone_roots["well"])
	h._zone_refs["camp"] = SB.build_camp(h._zone_roots["camp"])
	h._zone_refs["wagon"] = SB.build_wagon(h._zone_roots["wagon"])
	h._zone_refs["village_side"] = SB.add_village_props(h._zone_roots["village"])
	h._zone_refs["woods_side"] = {"rot_nodes": [], "heal_herbs": []}  # v1.03: đường mòn & biển chỉ đường nằm trong woods_big.gd

	# --- Làng ---
	h._add_interactable("village","sq_cold_smithy","Xem lò rèn của Garan",Vector3(-9.93,0,7.98),1.68)
	h._add_interactable("village", "sq_garan_door", "Đẩy cửa vào nhà Garan", Vector3(-19.2, 0.0, 10), 2.4)
	var jul: Node3D = h._spawn_npc_in("village", "julian", "Julian", "noble", Vector3(-1.6, 0.0, 7.8), 0)
	jul.visible = false
	var mort: Node3D = h._spawn_npc_in("village", "mort", "Lão Mort", "oldman", SB.B.GRAVEYARD + Vector3(2.4, 0.0, -0.42), 2)
	mort.visible = false
	var sor: Node3D = h._spawn_npc_in("village", "soren", "Dược Sĩ Soren", "mage", Vector3(-9.2, 0.0, 3.75), 0)
	sor.visible = false
	_soren_grave = h._spawn_npc_in("village", "soren_grave", "Dược Sĩ Soren", "mage", SB.B.GRAVEYARD + Vector3(-2.85, 0.0, 1.8), 6)
	_soren_grave.visible = false
	# Kael chiếu đèn vào bóng người bên ngôi mộ mới
	var lan: OmniLight3D = OmniLight3D.new()
	lan.light_color = Color(1.0, 0.78, 0.48)
	lan.light_energy = 1.8
	lan.omni_range = 5.5
	lan.position = Vector3(-1.2, 1.3, 1.0)
	_soren_grave.add_child(lan)
	var ml: OmniLight3D = OmniLight3D.new()
	ml.light_color = Color(1.0, 0.72, 0.42)
	ml.light_energy = 1.2
	ml.omni_range = 3.5
	ml.position = Vector3(0.0, 1.4, 0.8)
	mort.add_child(ml)

	# --- Nhà Garan ---
	var gh: Node3D = h._spawn_npc_in("garan_house", "garan_home", "Thợ rèn Garan", "garan", Vector3(-1.05, 0.0, -0.75), 2)
	gh.visible = true
	h._add_interactable("garan_house", "sq_garan_exit", "Ra ngoài", Vector3(0.0, 0.0, 2.5), 2.0)
	h._add_interactable("garan_house", "sq_garan_forge", "Lò rèn nguội lạnh", Vector3(2.5, 0.0, -1.4), 1.6)

	# --- Rừng Dawnlight: lối tới các khu nhiệm vụ phụ ---
	h._add_interactable("woods", "sq_to_grove", "Đi sâu vào phía Tây Rừng Dawnlight", WB.ANCHORS["grove_exit"], 2.6)
	h._add_interactable("woods", "sq_to_well", "Tới giếng cổ bìa Nam", WB.ANCHORS["well_exit"], 2.6)
	h._add_interactable("woods", "sq_to_wagon", "Theo đường mòn phía Đông", WB.ANCHORS["wagon_exit"], 2.6)
	var herbs: Array = h._zone_refs["woods_side"]["heal_herbs"]
	for i in range(herbs.size()):
		h._add_interactable("woods", "sq_heal_herb_%d" % i, "Hái thảo mộc hồi máu", (herbs[i] as Node3D).position, 1.8)

	# --- Khu Rừng Thiêng ---
	h._add_interactable("grove", "sq_grove_exit", "Về Rừng Dawnlight", Vector3(10.6, 0.0, 0.0), 2.6)
	h._add_interactable("grove", "sq_grove_stone", "Chạm vào hốc đá phát sáng", Vector3(-1.5, 0.0, -1.9), 2.2)

	# --- Giếng cổ ---
	var wr: Dictionary = h._zone_refs["well"]
	h._add_interactable("well", "sq_well_exit", "Về Rừng Dawnlight", Vector3(0.0, 0.0, -9.2), 2.6)
	h._add_interactable("well", "sq_clue_footprints", "Kiểm tra bãi cỏ bị giẫm nát", wr["clues"]["footprints"], 1.9)
	h._add_interactable("well", "sq_clue_well_edge", "Kiểm tra thành giếng", wr["clues"]["well_edge"], 1.8)
	h._add_interactable("well", "sq_clue_letter", "Nhặt mảnh giấy kẹt dưới hòn đá", wr["clues"]["letter"], 1.8)
	h._add_interactable("well", "sq_well_night", "Nhìn xuống lòng giếng", Vector3(-1.0, 0.0, 0.9), 1.9)
	h._add_interactable("well", "sq_well_ring", "Thả chiếc nhẫn bạc xuống giếng", Vector3(-1.0, 0.0, 0.9), 1.9)
	h._add_interactable("well", "sq_to_camp", "Lần theo dấu giày đinh", Vector3(31.2, 0.0, 0.5), 2.6)
	_clara_spirit = Sprite3D.new()
	_clara_spirit.texture = load("res://assets/boss_clara/idle_0.png") if ResourceLoader.exists("res://assets/boss_clara/idle_0.png") else null
	_clara_spirit.pixel_size = 0.035
	_clara_spirit.offset = Vector2(0.0, 32.0)
	_clara_spirit.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_clara_spirit.shaded = false
	_clara_spirit.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
	_clara_spirit.transparent = true
	_clara_spirit.modulate = Color(0.85, 0.95, 1.2, 0.0)
	_clara_spirit.position = Vector3(-1.0, 0.6, -0.5)
	_clara_spirit.visible = false
	h._zone_roots["well"].add_child(_clara_spirit)

	# --- Trại cướp ---
	h._add_interactable("camp", "sq_camp_exit", "Quay lại giếng cổ", Vector3(-11.2, 0.0, 0.5), 2.6)
	h._add_interactable("camp", "sq_camp_chest", "Mở rương của Vane", Vector3(3.0, 0.0, -1.5), 1.8)

	# --- Xe hàng bị lật ---
	h._add_interactable("wagon", "sq_wagon_exit", "Về Rừng Dawnlight", Vector3(0.0, 0.0, 8.8), 2.6)
	h._add_interactable("wagon", "sq_wagon_sacks", "Xem mấy bao lúa", Vector3(-0.6, 0.0, 1.0), 1.6)
	h._spawn_npc_in("wagon", "refugee_man", "Người Đàn Ông Tị Nạn", "porter", Vector3(0.7, 0.0, 2.3), 4)
	h._spawn_npc_in("wagon", "refugee_woman", "Người phụ nữ tị nạn", "shopper", Vector3(-2.2, 0.0, 2.2), 6)
	h._spawn_npc_in("wagon", "refugee_kid1", "Đứa trẻ tị nạn", "boy", Vector3(-1.0, 0.0, 2.5), 4, 0.027)
	h._spawn_npc_in("wagon", "refugee_kid2", "Đứa trẻ tị nạn", "girl", Vector3(-2.0, 0.0, 1.0), 6, 0.027)
	for n in h._npcs:
		if str(n["zone"]) == "wagon":
			(n["spr"] as Sprite3D).modulate = Color(0.86, 0.84, 0.82)

	_spawn_camp_bandits()


func _spawn_enemy(zone: String, kind: String, cfg: Dictionary, pos: Vector3) -> Node3D:
	var e: Node3D = ENEMY.new()
	for k in cfg.keys():
		e.set(k, cfg[k])
	e.position = pos
	h._zone_roots[zone].add_child(e)
	e.setup(h)
	_enemies.append({"node": e, "zone": zone, "kind": kind})
	return e


func _spawn_camp_bandits() -> void:
	if bool(SaveManager.flag("bandit_camp_cleared")):
		return
	var bd: Dictionary = {"display_name": "Tên cướp rừng", "sheet_path": "res://assets/anim8/ranger.png", "tint": Color(0.78, 0.70, 0.66),
		"max_hp": 55.0, "dmg": 9.0, "speed": 2.7, "gold_drop": 6, "bounds": Rect2(-10.5, -8.0, 21.0, 16.0)}
	for p in [Vector3(-2.5, 0.0, -2.2), Vector3(3.8, 0.0, -1.0), Vector3(4.6, 0.0, 3.2), Vector3(-1.2, 0.0, 3.0)]:
		var e: Node3D = _spawn_enemy("camp", "bandit", bd, p)
		e.died.connect(_on_bandit_died)
	var vane: Dictionary = {"display_name": "Thủ lĩnh Vane", "sheet_path": "res://assets/anim8/knight.png", "tint": Color(0.70, 0.52, 0.50),
		"max_hp": 150.0, "dmg": 14.0, "speed": 2.4, "windup_t": 0.55, "gold_drop": 30, "bar_color": Color(0.95, 0.55, 0.20),
		"bounds": Rect2(-10.5, -8.0, 21.0, 16.0)}
	var v: Node3D = _spawn_enemy("camp", "vane", vane, Vector3(0.8, 0.0, -3.0))
	v.died.connect(_on_bandit_died)
	_vane_group_alive = 5


func _on_bandit_died() -> void:
	_vane_group_alive -= 1
	if _vane_group_alive <= 0:
		SaveManager.set_flag("bandit_camp_cleared", true)
		h._toast("Toán cướp của Vane đã bị tiêu diệt. Hãy mở rương trong trại.")
		h._sync_hud()


func _spawn_rot_monsters() -> void:
	var cfg: Dictionary = {"venom":true,"display_name": "Quái Hư Không", "sheet_path": "res://assets/anim8/thrall.png", "tint": Color(0.72, 0.55, 0.95),
		"max_hp": 110.0, "dmg": 15.0, "speed": 2.9, "aggro": 8.5, "gold_drop": 14, "bar_color": Color(0.72, 0.30, 1.0),
		"bounds": WB.RECT.grow(-1.0)}
	for p in [Vector3(46.0, 0.0, 6.4), Vector3(44.0, 0.0, -1.6), Vector3(38.0, 0.0, 7.0)]:
		_spawn_enemy("woods", "rot", cfg, p)


func _spawn_elite_ghost() -> void:
	for e in _enemies:
		if str(e["kind"]) == "ghost":
			return
	var cfg: Dictionary = {"display_name": "Bóng Ma Tinh Nhuệ", "sheet_path": "res://assets/anim8/ghost.png", "tint": Color(0.75, 0.88, 1.15),
		"max_hp": 160.0, "dmg": 16.0, "speed": 2.2, "aggro": 7.0, "leash": 9.0, "gold_drop": 25, "bar_color": Color(0.55, 0.80, 1.0),
		"bounds": Rect2(8.0, -21.0, 14.0, 14.0)}
	_spawn_enemy("village", "ghost", cfg, SB.B.GRAVEYARD + Vector3(0.0, 0.0, -2.4))


# ------------------------------------------------------------------------------ hiển thị theo tiến độ
func refresh() -> void:
	if h == null:
		return
	var s1: String = sq("sq01")
	var day: bool = not h._is_night
	# Garan: còn ngồi bên giường Toby cho tới khi nhiệm vụ ngã ngũ; nhánh A thì bỏ làng ra đi
	var g_village: bool = (s1 == "TOOK_STONE" and st("sq01") >= 3)
	for n in h._npcs:
		var nid: String = str(n["id"]).split("@")[0]
		if nid == "garan" and n.has("sched"):
			n["story_ok"] = g_village
			h._apply_npc_vis(n)
	var gh: Dictionary = h._npc_dict("garan_home")
	if not gh.is_empty():
		(gh["node"] as Node3D).visible = (st("sq01") < 3)
	var gr: Dictionary = h._zone_refs["garan_house"]
	var toby_dead: bool = (s1 == "SPARED_FOREST" and st("sq01") >= 3)
	(gr["toby_cover"] as Node3D).visible = toby_dead
	(gr["toby"] as Sprite3D).visible = not toby_dead
	(gr["toby"] as Sprite3D).modulate = Color(1.0, 0.96, 0.92) if (s1 == "TOOK_STONE" and st("sq01") >= 3) else Color(0.74, 0.80, 0.80)
	(gr["hearth_light"] as OmniLight3D).light_energy = 1.6 if g_village else 0.0
	var fl = h._zone_refs["village"].get("forge_light")
	if fl != null:
		(fl as OmniLight3D).visible = g_village

	# Khu Rừng Thiêng: lấy đá rồi thì ánh sáng tắt lịm
	var gv: Dictionary = h._zone_refs["grove"]
	var took: bool = (s1 == "TOOK_STONE")
	(gv["stone"] as Node3D).visible = not took
	(gv["stone_light"] as OmniLight3D).light_energy = 0.0 if took else 2.0
	(gv["warm_light"] as OmniLight3D).light_energy = 0.25 if took else 1.4
	for f in gv["fireflies"]:
		(f["node"] as Node3D).visible = not took
	(gv["ground_mat"] as StandardMaterial3D).albedo_color = Color(0.40, 0.38, 0.33) if took else Color(0.46, 0.56, 0.36)
	if gv["big_tree"] != null:
		(gv["big_tree"] as Sprite3D).modulate = Color(0.62, 0.56, 0.48) if took else Color.WHITE

	# Rừng Dawnlight mục rữa sau 2 ngày (nhánh B của SQ_01)
	var rot: bool = woods_rotting()
	if rot and not _rot_applied:
		_rot_applied = true
		_apply_woods_rot()
	var herbs: Array = h._zone_refs["woods_side"]["heal_herbs"]
	for i in range(herbs.size()):
		(herbs[i] as Node3D).visible = (not rot) and int(_herb_taken.get(i, -1)) != _day()

	# Julian: đứng nép cạnh tường đá phía Nam quảng trường vào ban ngày
	var jul: Dictionary = h._npc_dict("julian")
	if not jul.is_empty():
		(jul["node"] as Node3D).visible = day and str(SaveManager.flag("julian_status")) == "ALIVE"
	# Lão Mort: chỉ ở chòi gác nghĩa trang 20:00–02:00
	var mo: Dictionary = h._npc_dict("mort")
	if not mo.is_empty():
		(mo["node"] as Node3D).visible = _mort_hours() and st("sq04") < 2
	# Soren: quầy thuốc ban ngày (nếu tiệm còn mở); đào mộ lúc 00:30 khi Kael đứng canh
	var so: Dictionary = h._npc_dict("soren")
	if not so.is_empty():
		(so["node"] as Node3D).visible = day and bool(SaveManager.flag("apothecary_shop_open"))
	_update_soren_dig()
	var stall: Node3D = h._zone_refs["village_side"]["soren_stall"]
	for c in stall.get_children():
		if str(c.name).begins_with("jar"):
			(c as Node3D).visible = bool(SaveManager.flag("apothecary_shop_open"))

	_refresh_refugees()
	# Bóng Ma Tinh Nhuệ (nhánh B của SQ_04) chỉ tuần tra ban đêm
	if sq("sq04") == "COVERED_SOREN" and st("sq04") >= 3:
		_spawn_elite_ghost()
	for e in _enemies:
		if str(e["kind"]) == "ghost":
			var gn: Node3D = e["node"]
			if not gn.dead:
				gn.visible = h._is_night


func _apply_woods_rot() -> void:
	# cây cỏ đã khô dần theo ngày (_apply_wither); tới đây chỉ thêm quái mục rữa
	_spawn_rot_monsters()


# ------------------------------------------------------------------------------ tương tác
## Gọi sau khi mọi khu (kể cả vách đá / hang sói của nhiệm vụ chính) đã dựng xong.
func build_world() -> void:
	world = load("res://scripts/hd2d/ch1_world.gd").new()
	world.build(h, self)


func handles(id: String) -> bool:
	return id.begins_with("sq_")


func interactable_ok(id: String) -> bool:
	if id.begins_with("sq_plate"): return river.pieces[int(id.right(1))].visible
	if id.begins_with("sq_fish"): return SaveManager.has_item("steel_hook")
	if not id.begins_with("sq_"):
		return true
	if world != null and world.handles(id):
		return world.interactable_ok(id)
	if id.begins_with("sq_heal_herb_"):
		var i: int = int(id.replace("sq_heal_herb_", ""))
		return (not woods_rotting()) and int(_herb_taken.get(i, -1)) != _day()
	match id:
		"sq_cold_smithy":
			return st("sq01") < 3 or sq("sq01")!="TOOK_STONE"
		"sq_garan_forge":
			return st("sq01") < 3
		# Manh mối, oán linh Clara và chiếc nhẫn: gặp được cả khi chưa nhận việc của Julian
		"sq_clue_footprints":
			return st("sq02") <= 2 and not _has_clue("footprints")
		"sq_clue_well_edge":
			return st("sq02") <= 2 and not _has_clue("well_edge")
		"sq_clue_letter":
			return st("sq02") <= 2 and not _has_clue("letter")
		"sq_well_night":
			return st("sq02") <= 2 and sq("sq02") == "NOT_STARTED" and _clara_hours() and not SaveManager.has_item("item_clara_silver_ring")
		"sq_well_ring":
			return st("sq02") <= 2 and sq("sq02") == "NOT_STARTED" and SaveManager.has_item("item_clara_silver_ring")
		"sq_to_camp":
			return sq("sq02") != "SLAIN_WRAITH"
		"sq_camp_chest":
			return bool(SaveManager.flag("bandit_camp_cleared")) and not SaveManager.has_item("item_clara_silver_ring") and sq("sq02") == "NOT_STARTED"
		"sq_wagon_sacks":
			return st("sq03") <= 1 and sq("sq03") != "SEIZED_GRAIN"
	return true


func interact(id: String) -> void:
	if id.begins_with("sq_plate"):
		river.collect(int(id.right(1)))
		return
	if id.begins_with("sq_fish"):
		river.fishing.start(int(id.right(1)))
		return
	if world != null and world.handles(id):
		world.interact(id)
		return
	if id.begins_with("sq_heal_herb_"):
		var i: int = int(id.replace("sq_heal_herb_", ""))
		_herb_taken[i] = _day()
		h._p_hp = minf(h._p_max_hp, h._p_hp + 35.0)
		h._play_sfx("horn", -8.0, 1.6)
		h._spawn_hit_burst_3d(h._player.position + Vector3(0.0, 0.8, 0.0), Color(0.7, 1.5, 0.7, 1.0), 1.6, Color(0.5, 1.0, 0.5), 8)
		h._toast("Thảo mộc hồi máu: +35 HP")
		refresh()
		return
	match id:
		"sq_cold_smithy":
			h._toast("Tro đã nguội. Nhà Garan ở phía tây, bên trái lò rèn." if st("sq01")<3 else "Chiếc đe phủ bụi từ ngày Garan rời làng.")
		"sq_enter_blades","sq_enter_coats":
			h._p_dir_idx = 4
			await h._enter_zone(id.trim_prefix("sq_enter_"),Vector3(0,0.05,1.39),true)
		"sq_leave_blades","sq_leave_coats":
			h._p_dir_idx = 0
			var x := 4.8 if id=="sq_leave_blades" else 20.5
			await h._enter_zone("village",Vector3(x,h.VLEVELS.ground_y(x,25.14)+0.05,25.14),true)
		"sq_garan_door":
			if h._is_night:
				h._toast("Cửa nhà Garan đã cài then.")
				return
			h._p_dir_idx = 4
			await h._enter_zone("garan_house", Vector3(0.0, 0.05, 1.9), true)
			if st("sq01") == 0:
				await _sq01_scene1()
		"sq_garan_exit":
			h._p_dir_idx = 0
			h._enter_zone("village", Vector3(-19.2, h.VLEVELS.ground_y(-19.2,10.1) + 0.05, 10.1), true)
		"sq_garan_forge":
			h._toast("Lò rèn nguội lạnh. Không có khói than hay tiếng búa đập quen thuộc.")
		"sq_to_grove":
			h._p_dir_idx = 2
			h._enter_zone("grove", Vector3(10.6, 0.05, 0.0), true)
		"sq_grove_exit":
			h._p_dir_idx = 6
			h._enter_zone("woods", WB.ANCHORS["grove_spawn"], true)
		"sq_grove_stone":
			await _sq01_grove()
		"sq_to_well":
			h._p_dir_idx = 0
			h._enter_zone("well", Vector3(0.0, 0.05, -9.2), true)
		"sq_well_exit":
			h._p_dir_idx = 4
			h._enter_zone("woods", WB.ANCHORS["well_spawn"], true)
		"sq_to_wagon":
			h._p_dir_idx = 4
			h._enter_zone("wagon", Vector3(0.0, 0.05, 8.8), true)
		"sq_wagon_exit":
			h._p_dir_idx = 0
			h._enter_zone("woods", WB.ANCHORS["wagon_spawn"], true)
		"sq_to_camp":
			h._p_dir_idx = 6
			h._enter_zone("camp", Vector3(-11.2, 0.05, 0.5), true)
		"sq_camp_exit":
			h._p_dir_idx = 2
			h._enter_zone("well", Vector3(31.2, 0.05, 0.5), true)
		"sq_clue_footprints":
			_add_clue("footprints")
			await h._say([["Kael", "Nhiều dấu giày đinh thô kệch giẫm nát một đôi giày vải nhỏ của phụ nữ và mảnh áo rách..."]])
			await _sq02_clue_done()
		"sq_clue_well_edge":
			_add_clue("well_edge")
			SaveManager.give_item("item_bloodstained_ribbon")
			await h._say([["Kael", "Vết cào móng tay rướm máu kéo vào miệng giếng... và một dải ruy băng dính bùn thêu chữ \"C & J\"."]])
			await _sq02_clue_done()
		"sq_clue_letter":
			_add_clue("letter")
			SaveManager.give_item("item_secret_love_letter")
			await h._say([["Kael", "Một bức thư hẹn ước của Clara... hẹn Julian nửa đêm gặp ở chiếc giếng cũ để cùng bỏ trốn khỏi sự ngăn cấm của gia đình."]])
			await _sq02_clue_done()
		"sq_well_night":
			await _sq02_clara_fight()
		"sq_well_ring":
			await _sq02_free_clara()
		"sq_camp_chest":
			SaveManager.give_item("item_clara_silver_ring")
			SaveManager.add_gold(40)
			await h._say([["Kael", "Chiếc Nhẫn Bạc Của Clara... nằm lẫn trong đống chiến lợi phẩm của Vane."]])
			h._toast("Mang chiếc nhẫn về thả xuống giếng cổ để oán linh Clara siêu thoát.")
		"sq_wagon_sacks":
			await _sq03_wagon()


## Người giao nhiệm vụ phụ (chưa nhận) có dấu "!" màu đỏ trên đầu (người dùng yêu cầu)
# Lời đồn trong làng: trả về một câu bàn tán (hoặc "") cho dân làng nói khi Kael đi ngang.
const RUMOR_JULIAN := [
	"Nghe gì chưa? Sáng nay người ta thấy Julian treo cổ trong nhà kho sau vườn...",
	"Tội nghiệp Julian. Từ hôm con bé mất tích, anh ta chẳng còn thiết sống nữa.",
	"Vợ con Julian đã thu dọn đồ đạc rời làng từ lúc trời còn chưa sáng.",
	"Cái nhà kho đó... từ giờ chẳng ai dám bén mảng tới nữa đâu.",
	"Lời thề bên giếng nước... cuối cùng cũng chỉ mang lại tang tóc.",
]


func rumor_line(minutes: float) -> String:
	if str(SaveManager.flag("julian_status")) != "SUICIDE":
		return ""
	var rd = SaveManager.flag("rumor_julian_day")
	if rd == null:
		return ""
	var d: int = _day()
	if d < int(rd) or d > int(rd) + 1:
		return ""
	if minutes < 300.0 or minutes >= 1320.0:
		return ""
	return str(RUMOR_JULIAN[randi() % RUMOR_JULIAN.size()])


func ready_to_turn_in(nid: String) -> bool:
	match nid:
		"haldor": return st("sq06")==3
		"beekeeper": return st("sq05")==2
		"garan_home": return st("sq01") == 2
		"julian": return st("sq02") == 3
		"bram": return st("sq03") == 2
		"soren_grave": return st("sq04") == 2
	return false


func npc_marker(id: String) -> bool:
	var nid: String = id.split("@")[0]
	match nid:
		"haldor": return st("sq06")==0
		"beekeeper": return st("sq05")==0
		"vendor_blades","vendor_coats":
			return st("sq01")==0 and not bool(SaveManager.g("ch01_side/forge_lead",false))
		"garan_home":
			return st("sq01") == 0
		"julian":
			return st("sq02") == 0 and sq("sq02") == "NOT_STARTED"
		"bram":
			return st("sq03") == 0 and not h._is_night
		"mort":
			return st("sq04") == 0
	return false


func talk(id: String) -> bool:
	if id=="haldor":
		await river.talk()
		return true
	if id in ["bram","soren"] and sq("sq06")=="HIDE" and SaveManager.has_item("black_scale"):
		if await _choose(["Bán Mảnh Vảy Đen • 12 vàng" if id=="bram" else "Giao Mảnh Vảy Đen cho Soren","Chuyện khác"])==0:
			SaveManager.take_item("black_scale")
			if id=="bram": SaveManager.add_gold(12)
			await h._say([["Bram","Mười hai vàng. Ta sẽ hỏi mấy chủ tàu xem họ từng thấy thứ này chưa."] if id=="bram" else ["Dược Sĩ Soren","Vảy cá nước ngọt mà lại có muối trong kẽ vảy… Ta phải soi kỹ hơn mới được."]])
			return true
	if id=="beekeeper":
		await apiary.talk()
		return true
	match id:
		"vendor_blades","vendor_coats":
			await _trade_talk(id=="vendor_blades")
			return true
		"garan_home":
			if st("sq01") == 0:
				await _sq01_scene1()
			elif st("sq01") == 1:
				await h._say([["Thợ rèn Garan", "Sâu ở phía Tây Rừng Dawnlight... hốc đá phát sáng... Xin ngươi, hãy nhanh lên."]])
			elif st("sq01") == 2:
				await _sq01_return()
			return true
		"garan":
			if sq("sq01") == "TOOK_STONE" and st("sq01") >= 3:
				await _forge_shop()
				return true
			return false
		"julian":
			await _sq02_julian()
			return true
		"bram":
			return await _sq03_bram()
		"refugee_man", "refugee_woman", "refugee_kid1", "refugee_kid2":
			if sq("sq03") == "SEIZED_GRAIN":
				await _refugee_curse(id)
			elif st("sq03") <= 1:
				await _sq03_wagon()
			elif sq("sq03") == "SPARED_REFUGEES":
				await h._say([["Người Đàn Ông Tị Nạn", "Cảm ơn anh... cả nhà tôi sẽ sống sót qua mùa đông này."]])
			else:
				await h._say([["Người Đàn Ông Tị Nạn", "Làm ơn hạ kiếm xuống!"]])
			return true
		"mort":
			await _sq04_mort()
			return true
		"soren_grave":
			await _sq04_soren()
			return true
		"soren":
			await _apothecary()
			return true
	return false


## Bảng lựa chọn: mỗi lựa chọn là một câu Kael nói. Trả về chỉ số được chọn.
func _choose(opts: Array) -> int:
	var c: Dictionary = {"i": -1}
	var arr: Array = []
	for i in range(opts.size()):
		var idx: int = i
		arr.append({"text": str(opts[i]), "enabled": true, "cb": func(): c["i"] = idx})
	h._hud.call("show_menu", "Kael", "", arr, false, true)
	while int(c["i"]) < 0:
		await h.get_tree().process_frame
	return int(c["i"])


# ------------------------------------------------------------------------------ SQ_01
func _sq01_scene1() -> void:
	h._face_each_other("garan_home")
	await h._say([
		["Thợ rèn Garan", "Người lạ... ngươi mang kiếm, lại đi ra vào từ phía Rừng Dawnlight. Làm ơn giúp ta... Toby dính sương độc từ Vết Nứt Balance hai đêm rồi. Trong làng này không ai còn thuốc cứu nổi nữa!"],
	])
	var k: int = await _choose(["Ta phải tìm thứ gì để cứu thằng bé?", "Độc của Vết Nứt Balance không dễ giải đâu..."])
	await h._say([
		["Kael", "Ta phải tìm thứ gì để cứu thằng bé?" if k == 0 else "Độc của Vết Nứt Balance không dễ giải đâu..."],
		["Thợ rèn Garan", "Ta nghe các cụ ngày xưa kể... sâu ở phía Tây Rừng Dawnlight có một hốc đá phát sáng, nơi Đá Tâm Dương cắm sâu vào rễ cây cổ thụ. Chỉ cần hơi ấm của viên đá đó là trung hòa được độc tố Hư Không. Xin ngươi... ta không thể mất cả con trai mình được!"],
	])
	set_st("sq01", 1)
	h._toast("Nhiệm vụ phụ mới: Trái Tim Rừng Dawnlight — tìm Đá Tâm Dương ở phía Tây Rừng Dawnlight")
	h._sync_hud()


func _sq01_grove() -> void:
	var early: bool = st("sq01") == 0 and sq("sq01") == "NOT_STARTED"
	if st("sq01") != 1 and not early:
		if sq("sq01") == "TOOK_STONE":
			h._toast("Hốc đá trống rỗng giữa rễ cây khô héo.")
		else:
			h._toast("Viên đá ấm áp nhịp đập như một trái tim giữa rễ cây cổ thụ.")
		return
	h._cinematic_lock = true
	var zoff: Vector3 = h.ZONE_OFFSETS["grove"]
	h._cam_target = zoff + Vector3(-1.0, 1.0, -0.5)
	h._play_sfx("hiss", -2.0, 0.45)
	h._shake(0.55, 1.6)
	# Rêu và thân gỗ cuộn lại, nâng dậy Vệ Thần Rừng Già chắn trước mặt Kael
	boss = _make_guardian()
	boss.position = Vector3(-1.4, 0.0, 0.2)
	boss.scale = Vector3(1.0, 0.05, 1.0)
	var tw: Tween = h.create_tween()
	tw.tween_property(boss, "scale", Vector3.ONE, 1.4).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	h._spawn_hit_burst_3d(zoff + Vector3(-1.4, 0.4, 0.4), Color(0.9, 1.3, 0.6, 1.0), 3.0, Color(0.8, 1.0, 0.5), 18)
	await tw.finished
	var lp: Vector3 = h._player.position - zoff
	if lp.z < 2.6:
		h._player.position = zoff + Vector3(clampf(lp.x, -3.0, 3.0), 0.05, 3.0)
	h._p_dir_idx = 4
	h._p_facing_vec = Vector2(0.0, -1.0)
	await h._say([
		["Vệ Thần Rừng Già", "Dừng tay lại, kẻ mang dấu ấn tro tàn... Viên đá ấm áp này là trái tim duy nhất đang giữ cho mảnh rừng này không bị bóng tối từ Vết Nứt Balance nuốt chửng."],
		["Vệ Thần Rừng Già", "Nếu ngươi cạy nó đi để cứu lấy một sinh mạng nhỏ bé ngoài kia, từng gốc cây, ngọn cỏ và muông thú ở Rừng Dawnlight sẽ héo khô và mục rữa trong vài ngày tới. Ngươi vẫn muốn rút kiếm sao?"],
	])
	if early:
		# Chưa gặp Garan: Kael tình cờ tới hốc đá, chưa biết gì về Toby
		var ke: int = await _choose(["Ta chỉ đi ngang qua. Ngươi cứ giữ lấy nó.", "Viên đá này giờ là của ta."])
		if ke == 0:
			await h._say([["Kael", "Ta chỉ đi ngang qua. Ngươi cứ giữ lấy nó."]])
			var twe: Tween = h.create_tween()
			twe.tween_property(boss, "scale", Vector3(1.0, 0.05, 1.0), 1.2).set_ease(Tween.EASE_IN)
			await twe.finished
			boss.queue_free()
			boss = null
			h._cinematic_lock = false
			h._sync_hud()
			return
		await h._say([["Kael", "Viên đá này giờ là của ta."]])
		var won_e: bool = await _boss_fight("Đánh bại Vệ Thần Rừng Già!")
		if not won_e:
			return
		SaveManager.s("ch01_side/sq01_early", true)
		set_sq("sq01", "TOOK_STONE")
		SaveManager.set_flag("garan_shop_open", true)
		SaveManager.set_flag("dawn_woods_state", "DYING_ROT")
		SaveManager.s("ch01_side/rot_day", _day() + 2)
		SaveManager.s("ch01_side/rot_start", _day() + 1)
		SaveManager.add_axis("human_sacrifice", 2)
		SaveManager.add_axis("void_corruption", 1)
		SaveManager.give_item("item_sunheart_stone")
		h._play_sfx("glitch", -4.0, 0.6)
		h._flash(Color(1.0, 0.85, 0.5, 0.7), 1.2)
		set_st("sq01", 2)
		refresh()
		h._apply_zone_atmosphere()
		h._toast("Nhận Đá Tâm Dương. Ánh sáng trong rừng tắt lịm.")
		h._sync_hud()
		return
	var k: int = await _choose(["Ta không thể giết cả khu rừng để cứu một người.", "Mạng của đứa trẻ quan trọng hơn đám cây cối này."])
	if k == 0:
		await h._say([["Kael", "Ta không thể giết cả khu rừng để cứu một người."]])
		set_sq("sq01", "SPARED_FOREST")
		SaveManager.set_flag("garan_shop_open", false)
		SaveManager.set_flag("dawn_woods_state", "THRIVING")
		SaveManager.add_axis("light_zeal", 2)
		SaveManager.give_item("charm_living_root")
		# Vệ Thần chìm trở lại vào rễ cây
		var tw2: Tween = h.create_tween()
		tw2.tween_property(boss, "scale", Vector3(1.0, 0.05, 1.0), 1.2).set_ease(Tween.EASE_IN)
		await tw2.finished
		boss.queue_free()
		boss = null
		set_st("sq01", 2)
		h._toast("Quay về báo tin cho Garan.")
		h._cinematic_lock = false
	else:
		await h._say([["Kael", "Mạng của đứa trẻ quan trọng hơn đám cây cối này."]])
		var won: bool = await _boss_fight("Đánh bại Vệ Thần Rừng Già!")
		if not won:
			return
		set_sq("sq01", "TOOK_STONE")
		SaveManager.set_flag("garan_shop_open", true)
		SaveManager.set_flag("dawn_woods_state", "DYING_ROT")
		SaveManager.s("ch01_side/rot_day", _day() + 2)
		SaveManager.s("ch01_side/rot_start", _day() + 1)
		SaveManager.add_axis("human_sacrifice", 2)
		SaveManager.add_axis("void_corruption", 1)
		SaveManager.give_item("item_sunheart_stone")
		h._play_sfx("glitch", -4.0, 0.6)
		h._flash(Color(1.0, 0.85, 0.5, 0.7), 1.2)
		set_st("sq01", 2)
		refresh()
		h._apply_zone_atmosphere()
		h._toast("Ánh sáng trong rừng tắt lịm. Mang Đá Tâm Dương về cho Garan.")
	h._sync_hud()


func _sq01_return() -> void:
	h._face_each_other("garan_home")
	if sq("sq01") == "SPARED_FOREST":
		await h._say([
			["Kael", "Ta đã tới hốc đá... nhưng ta không thể giết cả khu rừng để cứu một người."],
			["", "Cậu bé Toby qua đời ngay trong đêm."],
			["", "Garan đau đớn tột cùng, dập tắt lò rèn và đóng cửa tiệm rèn tại Làng Peacehaven vĩnh viễn, rồi rời bỏ làng ra đi."],
		])
	else:
		if bool(SaveManager.g("ch01_side/sq01_early", false)):
			await h._say([
				["Thợ rèn Garan", "Người lạ... Toby nhà ta dính sương độc từ Vết Nứt Balance hai đêm rồi, trong làng không ai còn thuốc..."],
				["Thợ rèn Garan", "Khoan đã... hơi ấm này... Thứ ngươi đang cầm là Đá Tâm Dương sao?! Các cụ kể chỉ có nó mới trung hòa được độc Hư Không!"],
			])
		SaveManager.take_item("item_sunheart_stone")
		SaveManager.give_item("weapon_sunheart_blade")
		await h._say([
			["Kael", "Đá Tâm Dương đây."],
			["", "Hơi ấm của viên đá trung hòa độc tố Hư Không. Toby đã qua cơn nguy kịch."],
			["Thợ rèn Garan", "Ta mang ơn ngươi suốt đời. Lò rèn sẽ đỏ lửa trở lại. Sửa chữa hay nâng cấp, ta chỉ lấy của ngươi sáu phần giá. Còn thanh kiếm này, ta rèn tặng ngươi."],
		])
	set_st("sq01", 3)
	refresh()
	h._sync_hud()
	h._toast("Hoàn thành nhiệm vụ phụ: Trái Tim Rừng Dawnlight")


func _make_guardian():
	var b = BOSS.new()
	b.max_hp = 420.0
	b.boss_name = "VỆ THẦN RỪNG GIÀ"
	b.tex_dir = "res://assets/boss_guardian"
	b.px = 0.032 # cao ~2,4 m: to hơn người một chút nhưng không khổng lồ
	b.offset_y = 40.0
	b.aura_color = Color(0.45, 1.0, 0.55)
	b.orb_albedo = Color(0.45, 1.0, 0.60)
	b.burst_color = Color(0.55, 1.0, 0.55)
	b.spike_modulate = Color(0.55, 0.95, 0.45)
	b.hand_offset = Vector3(-0.75, 2.0, 0.3) # pha lê trên đầu gậy
	b.enrage_toast = "Vệ Thần gầm rền — rễ cây khắp khoảng rừng cuộn trào!"
	b.min_x = -8.0
	b.max_x = 7.0
	b.min_z = -5.0
	b.max_z = 5.0
	b.hazard_clamp = Rect2(-9.0, -6.0, 17.0, 12.0)
	b.orb_bounds = 9.5
	b.home_pos = Vector3(-1.4, 0.0, 0.2)
	h._zone_roots["grove"].add_child(b)
	b.setup(h)
	return b


# ------------------------------------------------------------------------------ trận boss phụ dùng chung
func _boss_fight(toast: String) -> bool:
	fight_on = true
	boss.player_down.connect(_on_player_down)
	h._toast(toast)
	boss.start()
	h._cinematic_lock = false
	await boss.defeated
	h._cinematic_lock = true
	await boss.play_death()
	boss.queue_free()
	boss = null
	fight_on = false
	h._p_hp = maxf(h._p_hp, 30.0)
	h._cinematic_lock = false
	return true


func _on_player_down() -> void:
	h._cinematic_lock = true
	h._play_sfx("hiss", -2.0, 0.5)
	h._flash(Color(0.25, 0.0, 0.08, 0.92), 1.2)
	await h.get_tree().create_timer(0.8).timeout
	await h._say([["Kael", "Chưa... ta chưa thể gục ở đây được."]])
	h._p_hp = h._p_max_hp
	h._p_st = h._p_max_st
	h._player.position = h.ZONE_OFFSETS[h._cur_zone] + Vector3(0.0, 0.05, 4.2)
	h._player.velocity = Vector3.ZERO
	if boss != null:
		boss.reset_fight()
	h._cinematic_lock = false


# ------------------------------------------------------------------------------ SQ_02
func _sq02_julian() -> void:
	var s: int = st("sq02")
	if s == 0:
		if sq("sq02") != "NOT_STARTED":
			return
		await h._say([
			["Julian", "Này lữ khách... ta trả 150 Vàng. Ngoài chiếc giếng cổ bìa Nam Rừng Dawnlight có một con quái vật tóc dài gào thét suốt đêm khiến cả nhà ta không chợp mắt được. Ngươi giúp ta diệt trừ nó đi... đừng hỏi nhiều."],
		])
		set_st("sq02", 1)
		h._toast("Nhiệm vụ phụ mới: Giếng Nước Lời Thề Vỡ — tới giếng cổ bìa Nam Rừng Dawnlight")
		# Đã tìm đủ manh mối từ trước khi nhận việc
		await _sq02_clue_done()
	elif s < 3:
		await h._say([["Julian", "Con quái vật ở chiếc giếng ngoài bìa rừng... đừng hỏi nhiều, cứ diệt trừ nó đi."]])
	elif s == 3:
		var first: String = "Ngươi quay lại rồi... Con quái vật ở chiếc giếng ngoài bìa rừng đã bị diệt trừ chưa? Đêm nào ta cũng nghe tiếng nó gào thét vọng về tận đây..."
		if bool(SaveManager.g("ch01_side/sq02_early", false)):
			first = "Này lữ khách... Đêm qua tiếng gào thét ở chiếc giếng cổ bìa rừng bỗng im bặt. Ngươi... ngươi đã tới đó sao?"
		await h._say([
			["Julian", first],
			["", "Kael đặt bức thư hẹn ước đẫm bùn và kỷ vật lên bàn, kể lại toàn bộ sự thật về đêm Clara đợi ở giếng hoang và cái chết của cô."],
			["Julian", "Không... không thể nào... Đêm đó cha ta khóa cửa nhốt ta trong phòng, ta đã sợ hãi không dám trèo qua cửa sổ... Ta đã để cô ấy đứng đợi một mình trong bóng tối... Chính sự hèn nhát của ta đã giết chết Clara!"],
			["Julian", "Cầm lấy số vàng này đi, lữ khách. Cảm ơn ngươi đã chấm dứt nỗi đau cho cô ấy... Còn ta, ta không còn mặt mũi nào sống dưới ánh mặt trời này nữa."],
		])
		SaveManager.take_item("item_secret_love_letter")
		SaveManager.take_item("item_bloodstained_ribbon")
		SaveManager.add_gold(150)
		SaveManager.set_flag("julian_scheduled_suicide", true)
		SaveManager.set_flag("julian_status", "SUICIDE")
		set_st("sq02", 4)
		# Julian quay lưng bước thẳng vào bóng tối nhà kho
		var jn: Dictionary = h._npc_dict("julian")
		if not jn.is_empty():
			var node: Node3D = jn["node"]
			jn["dir"] = 2
			jn["moving"] = true
			var tw: Tween = h.create_tween()
			tw.tween_property(node, "position", node.position + Vector3(-4.5, 0.0, 1.5), 2.2)
			await tw.finished
			jn["moving"] = false
			node.visible = false
		# Không kể thẳng kết cục: sáng hôm sau dân làng sẽ bàn tán khi Kael đi ngang qua
		SaveManager.set_flag("rumor_julian_day", _day() + 1)
		h._toast("Hoàn thành nhiệm vụ phụ: Giếng Nước Lời Thề Vỡ")
	h._sync_hud()


func _sq02_clue_done() -> void:
	h._sync_hud()
	if _has_clue("footprints") and _has_clue("well_edge") and _has_clue("letter") and st("sq02") == 1:
		set_st("sq02", 2)
		await h._say([
			["Kael", "Julian đã thất hẹn... Clara đến một mình giữa đêm, bị toán cướp làm nhục rồi lao xuống giếng tự vẫn, hóa thành oán linh."],
		])
		h._toast("Lần theo dấu giày đinh tới trại cướp (phía Đông giếng), hoặc chờ tới đêm 20:00–04:00 tại giếng hoang.")


func _sq02_clara_fight() -> void:
	var k: int = await _choose(["Clara... để ta chấm dứt nỗi đau này cho cô.", "Chưa phải lúc."])
	if k != 0:
		return
	h._cinematic_lock = true
	var zoff: Vector3 = h.ZONE_OFFSETS["well"]
	h._cam_target = zoff + Vector3(-1.0, 1.0, 0.5)
	h._play_sfx("hiss", 0.0, 0.8)
	h._shake(0.4, 1.0)
	h._flash(Color(0.4, 0.6, 0.8, 0.7), 0.9)
	var b = BOSS.new()
	b.max_hp = 360.0
	b.boss_name = "OÁN LINH CLARA"
	b.tex_dir = "res://assets/boss_clara"
	b.px = 0.035
	b.offset_y = 32.0
	b.aura_color = Color(0.55, 0.80, 1.0)
	b.orb_albedo = Color(0.55, 0.85, 1.0)
	b.burst_color = Color(0.6, 0.85, 1.0)
	b.spike_modulate = Color(0.55, 0.80, 1.1)
	b.enrage_toast = "Clara gào thét — nước đen trào lên từ lòng giếng!"
	b.min_x = -8.0
	b.max_x = 8.0
	b.min_z = -4.0
	b.max_z = 6.0
	b.hazard_clamp = Rect2(-9.0, -6.0, 18.0, 13.0)
	b.orb_bounds = 9.5
	b.home_pos = Vector3(-1.0, 0.0, 1.6)
	h._zone_roots["well"].add_child(b)
	b.setup(h)
	b.position = Vector3(-1.0, 0.0, 1.6)
	boss = b
	var lp: Vector3 = h._player.position - zoff
	if lp.z < 4.0:
		h._player.position = zoff + Vector3(clampf(lp.x, -3.0, 3.0), 0.05, 4.4)
	await h.get_tree().create_timer(0.6).timeout
	var won: bool = await _boss_fight("Hạ gục Oán Linh Clara!")
	if not won:
		return
	if st("sq02") == 0:
		SaveManager.s("ch01_side/sq02_early", true)
	set_sq("sq02", "SLAIN_WRAITH")
	SaveManager.set_flag("bandit_camp_cleared", false)
	SaveManager.add_axis("human_sacrifice", 2)
	SaveManager.add_axis("void_corruption", 1)
	SaveManager.give_item("item_wraith_tear")
	set_st("sq02", 3)
	h._toast("Quay về Làng Peacehaven gặp Julian.")
	h._sync_hud()


func _sq02_free_clara() -> void:
	h._cinematic_lock = true
	SaveManager.take_item("item_clara_silver_ring")
	await h._say([["Kael", "Clara... chiếc nhẫn của cô đây. Hãy yên nghỉ."]])
	h._play_sfx("horn", -6.0, 1.2)
	_clara_spirit.visible = true
	_clara_spirit.modulate.a = 0.0
	var tw: Tween = h.create_tween()
	tw.tween_property(_clara_spirit, "modulate:a", 0.75, 1.0)
	tw.tween_property(_clara_spirit, "position:y", 2.6, 2.0)
	tw.parallel().tween_property(_clara_spirit, "modulate:a", 0.0, 2.0)
	await tw.finished
	_clara_spirit.visible = false
	h._flash(Color(0.85, 0.95, 1.0, 0.6), 0.9)
	if st("sq02") == 0:
		SaveManager.s("ch01_side/sq02_early", true)
	set_sq("sq02", "AVENGER_FREED")
	SaveManager.set_flag("bandit_camp_cleared", true)
	SaveManager.add_axis("light_zeal", 1)
	SaveManager.add_axis("chaos_index", 1)
	set_st("sq02", 3)
	h._cinematic_lock = false
	h._toast("Oán linh Clara đã siêu thoát. Quay về Làng Peacehaven gặp Julian.")
	h._sync_hud()


# ------------------------------------------------------------------------------ SQ_03
func _sq03_bram() -> bool:
	var s: int = st("sq03")
	if s == 0 and not h._is_night:
		await h._say([
			["Thương nhân Bramwell", "Kho thóc chung của làng bị chuột phá và sương đêm làm mốc sạch rồi. Ngoài đoạn đường mòn phía Đông Rừng Dawnlight có một chiếc xe chở hàng bị lật — mang về đây 3 bao hạt giống trên đó, ta trả ngươi 150 Vàng."],
		])
		set_st("sq03", 1)
		h._toast("Nhiệm vụ phụ mới: Kho Lương Thực Mùa Đông — tìm chiếc xe lật trên đường mòn phía Đông Rừng Dawnlight")
		h._sync_hud()
		return true
	if s == 1:
		await h._say([["Thương nhân Bramwell", "3 bao hạt giống trên chiếc xe lật ở đường mòn phía Đông. Ta vẫn trả 150 Vàng."]])
		return true
	if s == 2:
		if bool(SaveManager.g("ch01_side/sq03_early", false)):
			SaveManager.s("ch01_side/sq03_early", false)
			await h._say([
				["Thương nhân Bramwell", "Kho thóc chung của làng bị chuột phá và sương đêm làm mốc sạch rồi. Ngoài đoạn đường mòn phía Đông có một chiếc xe chở hàng bị lật... Ngươi vừa đi lối đó về phải không? 3 bao hạt giống trên xe thì sao?"],
			])
		if sq("sq03") == "SEIZED_GRAIN":
			SaveManager.take_item("item_vance_grain_sacks")
			SaveManager.add_gold(150)
			await h._say([
				["Kael", "3 bao hạt giống đây."],
				["Thương nhân Bramwell", "Tốt lắm. 150 Vàng của ngươi. Kho lương dự trữ của ta mở bán từ hôm nay."],
			])
		else:
			SaveManager.s("ch01_side/bram_trade", false)
			await h._say([
				["Kael", "Xe hàng đã cháy rụi."],
				["Thương nhân Bramwell", "Cháy rụi?! Vậy thì đừng mong ta bán cho ngươi thứ gì nữa!"],
			])
		set_st("sq03", 3)
		h._toast("Hoàn thành nhiệm vụ phụ: Kho Lương Thực Mùa Đông")
		h._sync_hud()
		return true
	if s >= 3:
		if not bool(SaveManager.g("ch01_side/bram_trade", true)):
			await h._say([["Thương nhân Bramwell", "Ta không buôn bán với kẻ nói dối."]])
		else:
			await _bram_shop()
		return true
	return false


func _sq03_wagon() -> void:
	if st("sq03") > 1 or sq("sq03") == "SEIZED_GRAIN":
		return
	if st("sq03") == 0:
		SaveManager.s("ch01_side/sq03_early", true)
	h._cinematic_lock = true
	h._face_each_other("refugee_man")
	await h._say([
		["Người Đàn Ông Tị Nạn", "Làm ơn hạ kiếm xuống! Chúng tôi không phải cướp... Hai đứa nhỏ đã nhịn đói bốn ngày từ Đồi Windswept chạy tới đây rồi. Nếu anh lấy đi số hạt này, cả nhà tôi sẽ chết cóng trong rừng đêm nay!"],
		["Kael", "Gia huy Gia Tộc Vance trên mấy bao lúa... và một mùi tanh nồng kỳ lạ."],
	])
	var k: int = await _choose(["Giao số lúa này ra.", "Cứ giữ lấy mà sống."])
	if k == 0:
		# v1.04j (người dùng): ông ấy chống cự, hét lên rồi lao vào đánh Kael
		await h._say([
			["Kael", "Giao số lúa này ra."],
			["Người Đàn Ông Tị Nạn", "Giao ra thì cả nhà ta cũng chết đói, chết cóng ngoài rừng... Đằng nào cũng chết, ta liều mạng với mi!"],
		])
		set_sq("sq03", "SEIZED_GRAIN")
		SaveManager.add_axis("human_sacrifice", 2)
		set_st("sq03_fight", 1)
		refresh()
		h._play_sfx("clang", -10.0, 0.8)
		h._toast("Người đàn ông tị nạn vớ lấy cây gậy, lao vào Kael!")
		h._cinematic_lock = false
		h._sync_hud()
		return
	else:
		await h._say([
			["Kael", "Cứ giữ lấy mà sống."],
			["Người Đàn Ông Tị Nạn", "Cảm ơn anh... Chúng tôi chẳng có gì quý giá, chỉ có lá bùa rơm này. Xin anh nhận lấy."],
		])
		set_sq("sq03", "SPARED_REFUGEES")
		SaveManager.add_axis("chaos_index", 1)
		SaveManager.give_item("charm_dry_straw")
		h._toast("Quay về báo tin cho Bramwell.")
	set_st("sq03", 2)
	h._cinematic_lock = false
	h._sync_hud()


## SQ_03 nhánh A: trận đánh với người đàn ông tị nạn, xác ông, vợ con ôm xác khóc.
## ch01_side/sq03_fight: 0 chưa đánh (hoặc bản lưu cũ), 1 đang đánh, 2 ông đã chết.
const REFUGEE_HOME := Vector3(0.7, 0.0, 2.3)
const MOURN_OFFS := {"refugee_woman": Vector3(-0.75, 0.0, 0.35), "refugee_kid1": Vector3(0.8, 0.0, 0.3), "refugee_kid2": Vector3(0.1, 0.0, -0.55)}


func _refresh_refugees() -> void:
	var seized: bool = sq("sq03") == "SEIZED_GRAIN"
	var fight: int = st("sq03_fight")
	var cpos: Vector3 = Vector3(float(SaveManager.g("ch01_side/refugee_cx", REFUGEE_HOME.x)), 0.0, float(SaveManager.g("ch01_side/refugee_cz", REFUGEE_HOME.z)))
	for n in h._npcs:
		if str(n["zone"]) != "wagon":
			continue
		var node: Node3D = n["node"]
		var id: String = str(n["id"])
		if not seized:
			node.visible = true
		elif fight == 0:
			node.visible = false            # bản lưu cũ: cả nhà đã bị đuổi vào rừng sâu
		elif id == "refugee_man":
			node.visible = false            # ông thành kẻ địch (đang đánh) hoặc đã nằm xuống
		else:
			node.visible = true
			if fight == 2 and MOURN_OFFS.has(id):
				node.position = cpos + MOURN_OFFS[id]
				_face_to(n, cpos)
	var sacks: Array = h._zone_refs["wagon"]["sacks"]
	for sk in sacks:
		(sk as Node3D).visible = not seized or fight == 1
	if seized and fight == 1 and (_refugee_foe == null or not is_instance_valid(_refugee_foe)):
		_spawn_refugee_foe()
	if seized and fight == 2 and _refugee_corpse == null:
		_refugee_corpse = _build_refugee_corpse(cpos)


func _face_to(n: Dictionary, target: Vector3) -> void:
	var node: Node3D = n["node"]
	var v: Vector2 = Vector2(target.x - node.position.x, target.z - node.position.z)
	if v.length() < 0.05:
		return
	n["dir"] = h._vec_to_dir8(v)
	n["moving"] = false
	(n["spr"] as Sprite3D).frame_coords = Vector2i(0, int(n["dir"]))


func _spawn_refugee_foe() -> void:
	var cfg: Dictionary = {"display_name": "Người Đàn Ông Tị Nạn", "sheet_path": "res://assets/anim8/porter.png",
		"max_hp": 70.0, "dmg": 7.0, "speed": 3.0, "aggro": 16.0, "leash": 30.0, "windup_t": 0.5, "cd_base": 1.4,
		"gold_drop": 0, "bar_color": Color(0.90, 0.62, 0.30), "bounds": Rect2(-11.0, -8.5, 22.0, 17.0)}
	_refugee_foe = _spawn_enemy("wagon", "refugee", cfg, REFUGEE_HOME)
	_refugee_foe.died.connect(_on_refugee_died)


func _build_refugee_corpse(pos: Vector3) -> Node3D:
	var root: Node3D = Node3D.new()
	root.name = "refugee_corpse"
	root.position = pos
	h._zone_roots["wagon"].add_child(root)
	# vũng máu dưới thân
	var pool: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(1.5, 0.8)
	pool.mesh = pm
	var bm: StandardMaterial3D = StandardMaterial3D.new()
	bm.albedo_color = Color(0.32, 0.05, 0.05, 0.85)
	bm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	pool.material_override = bm
	pool.position = Vector3(0.05, 0.015, 0.05)
	root.add_child(pool)
	# thân người nằm nghiêng (khung đứng xoay ngang như Kael nằm giường), mắt nhắm, sắc tái
	var spr: Sprite3D = Sprite3D.new()
	spr.texture = load("res://assets/anim8/porter.png")
	spr.hframes = 12
	spr.vframes = 16
	spr.frame_coords = Vector2i(0, 2)
	spr.pixel_size = 0.035
	spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	spr.shaded = true
	spr.modulate = Color(0.80, 0.76, 0.76)
	spr.rotation_degrees = Vector3(-55.0, 0.0, 90.0)
	spr.position = Vector3(0.0, 0.22, 0.0)
	root.add_child(spr)
	return root


func _on_refugee_died() -> void:
	var pos: Vector3 = _refugee_foe.position if is_instance_valid(_refugee_foe) else REFUGEE_HOME
	pos.y = 0.0
	SaveManager.s("ch01_side/refugee_cx", pos.x)
	SaveManager.s("ch01_side/refugee_cz", pos.z)
	set_st("sq03_fight", 2)
	h._cinematic_lock = true
	_refugee_corpse = _build_refugee_corpse(pos)
	# vợ con lao tới ôm xác ông
	var tw: Tween = h.create_tween().set_parallel(true)
	for n in h._npcs:
		var id: String = str(n["id"])
		if str(n["zone"]) == "wagon" and MOURN_OFFS.has(id):
			n["moving"] = true
			_face_to(n, pos)
			n["moving"] = true
			tw.tween_property(n["node"], "position", pos + MOURN_OFFS[id], 0.9)
	await tw.finished
	for n in h._npcs:
		if str(n["zone"]) == "wagon" and MOURN_OFFS.has(str(n["id"])):
			_face_to(n, pos)
	await h._say([
		["Người phụ nữ tị nạn", "Không... KHÔNG! Anh ơi! Anh mở mắt ra đi anh... đừng bỏ mẹ con em lại giữa rừng thế này!"],
		["Đứa trẻ tị nạn", "Cha ơi! Cha dậy đi cha... con không kêu đói nữa đâu, cha dậy đi mà!"],
		["", "Ba mẹ con ôm chặt lấy thân người đã lạnh dần, tiếng khóc vọng khắp khu rừng."],
	])
	SaveManager.give_item("item_vance_grain_sacks")
	set_st("sq03", 2)
	refresh()
	h._cinematic_lock = false
	h._toast("Lấy được 3 bao hạt giống. Mang về cho Bramwell.")
	h._sync_hud()


## Nói chuyện với vợ con người đàn ông sau khi ông chết: họ chửi Kael.
func _refugee_curse(id: String) -> void:
	if st("sq03_fight") != 2:
		await h._say([["Người phụ nữ tị nạn", "Đừng! Xin anh đừng giết chồng tôi!"]])
		return
	var woman: Array = [
		"Đồ sát nhân! Mi giết chồng ta chỉ vì mấy bao lúa mục... Cầu cho thứ lúa đó nghẹn chết mi!",
		"Cút đi! Đừng có lại gần con ta, đồ quỷ đội lốt người!",
		"Mi đeo kiếm để bảo vệ ai hả? Bảo vệ kho thóc của bọn nhà giàu à? Đồ chó săn!",
	]
	var kid: Array = [
		"Trả cha cho cháu! Đồ ác nhân!",
		"Mẹ bảo chú là quái vật... Quái vật cút đi!",
		"Cháu ghét chú! Cháu sẽ lớn lên rồi báo thù cho cha!",
	]
	var lines: Array = woman if id == "refugee_woman" else kid
	var who: String = "Người phụ nữ tị nạn" if id == "refugee_woman" else "Đứa trẻ tị nạn"
	await h._say([[who, lines[_curse_i % lines.size()]]])
	_curse_i += 1


# ------------------------------------------------------------------------------ SQ_04
func _sq04_mort() -> void:
	var s: int = st("sq04")
	if s == 0:
		await h._say([
			["Lão Mort", "Đêm nào cũng có kẻ lén lút đào bới các ngôi mộ mới chôn... ta không dám ra ngoài đâu. Ngươi đứng canh giùm ta một đêm, bắt quả tang kẻ xúc phạm người chết đó đi, ta trả 100 Vàng."],
		])
		set_st("sq04", 1)
		h._toast("Nhiệm vụ phụ mới: Kẻ Canh Gác Nghĩa Trang Đêm")
		h._sync_hud()
	if st("sq04") == 1:
		var k: int = await _choose(["Được, đêm nay ta sẽ canh nghĩa trang.", "Để lúc khác."])
		if k != 0:
			return
		await _sq04_watch()


func _sq04_watch() -> void:
	h._cinematic_lock = true
	var tw: Tween = h.create_tween()
	tw.tween_property(h._fade_rect, "color:a", 1.0, 0.6)
	await tw.finished
	if h._minutes >= 1200.0 or h._minutes < 30.0:
		h._set_clock(30.0)
	set_st("sq04", 2)
	refresh()
	h._player.position = h.ZONE_OFFSETS["village"] + SB.B.GRAVEYARD + Vector3(-0.95, 0.05, 2.9)
	h._face_each_other("soren_grave")
	var tw2: Tween = h.create_tween()
	tw2.tween_property(h._fade_rect, "color:a", 0.0, 0.8)
	await tw2.finished
	h._play_sfx("clang", -14.0, 0.5)
	h._toast("00:30 — Tiếng xẻng xúc đất khô khốc vang lên bên ngôi mộ mới đắp đất...")
	h._cinematic_lock = false
	h._sync_hud()


## Soren lén đào mộ 00:00–02:00 mỗi đêm, kể cả khi Lão Mort chưa nhờ Kael canh gác.
func _update_soren_dig() -> void:
	if _soren_grave == null:
		return
	var s4: int = st("sq04")
	_soren_grave.visible = s4 == 2 or (s4 <= 1 and h._minutes < 120.0)


func _sq04_soren() -> void:
	if st("sq04") > 2 or not _soren_grave.visible:
		return
	h._cinematic_lock = true
	h._face_each_other("soren_grave")
	await h._say([
		["Dược Sĩ Soren", "Hạ kiếm xuống đi, Kael! Nhìn kỹ thứ trong giỏ của ta đi — đó là rêu tử thi. Thảo dược sạch ngoài rừng chết hết rồi, không có thứ nấm mọc trên xác lạnh này, ta lấy gì để điều chế thuốc cầm máu cứu người trong làng?"],
		["Dược Sĩ Soren", "Cả lọ thuốc ngươi mua hôm qua cũng làm từ thứ này đấy! Nếu ngươi lôi ta ra quảng trường, bọn họ sẽ treo cổ ta ngay lập tức — và cả ngôi làng này sẽ chết dần vì nhiễm trùng. Ngươi chọn đi!"],
	])
	var k: int = await _choose(["Người chết xứng đáng được yên nghỉ.", "Cứ làm việc của ông đi, ta không thấy gì cả."])
	if k == 0:
		await h._say([
			["Kael", "Người chết xứng đáng được yên nghỉ."],
			["", "Kael giao nộp Soren cho Trưởng làng Maren. Soren bị xử tử sáng hôm sau vì tội xúc phạm mồ mả."],
			["Lão Mort", "Nghĩa trang yên ổn rồi... 100 Vàng của ngươi đây."],
		])
		set_sq("sq04", "REPORTED_SOREN")
		SaveManager.set_flag("apothecary_shop_open", false)
		SaveManager.add_axis("light_zeal", 2)
		SaveManager.add_axis("chaos_index", 1)
		SaveManager.add_gold(100)
	else:
		await h._say([
			["Kael", "Cứ làm việc của ông đi, ta không thấy gì cả."],
			["Dược Sĩ Soren", "Ta sẽ không quên chuyện đêm nay. Cầm lấy 3 lọ Thuốc Mỡ Tử Thi này. Từ giờ thuốc ở quầy của ta, ngươi chỉ trả sáu phần giá."],
			["Kael", "Lão Mort. Đêm nay ông không thấy gì cả. Hiểu chứ?"],
		])
		set_sq("sq04", "COVERED_SOREN")
		SaveManager.set_flag("apothecary_shop_open", true)
		SaveManager.add_axis("void_corruption", 2)
		SaveManager.add_axis("human_sacrifice", 1)
		SaveManager.s("ch01_side/salve", int(SaveManager.g("ch01_side/salve", 0)) + 3)
		SaveManager.give_item("item_corpse_moss_salve")
		h._toast("Nhận 3 Thuốc Mỡ Tử Thi (phím 2: hồi đầy máu, +2% mục rữa)")
	set_st("sq04", 3)
	refresh()
	h._cinematic_lock = false
	h._toast("Hoàn thành nhiệm vụ phụ: Kẻ Canh Gác Nghĩa Trang Đêm")
	h._sync_hud()


# ------------------------------------------------------------------------------ cửa hàng
func _shop(title: String, rows: Array) -> void:
	var opts: Array = []
	for r in rows:
		var row: Array = r
		var price: int = int(row[1])
		opts.append({"text": "%s — %d Vàng" % [row[0], price], "enabled": SaveManager.gold() >= price,
			"cb": func(): _buy(price, row[2])})
	opts.append({"text": "Thôi", "enabled": true, "cb": func(): pass})
	h._hud.call("show_menu", title, "Vàng: %d" % SaveManager.gold(), opts, true, true)


func _buy(price: int, what: Callable) -> void:
	if SaveManager.gold() < price:
		return
	SaveManager.add_gold(-price)
	what.call()
	h._sync_hud()


func _apothecary() -> void:
	var covered: bool = sq("sq04") == "COVERED_SOREN"
	var price: int = 12 if covered else 20
	await h._say([["Dược Sĩ Soren", "Thuốc cầm máu, thuốc hồi sức... cần gì cứ nói."]])
	_shop("Tiệm dược của Soren", [["Bình thuốc hồi máu", price, func(): _add_potion()]])


func _add_potion() -> void:
	GS.items["potion"] = int(GS.items["potion"]) + 1
	h._toast("Nhận: Bình thuốc hồi máu (phím 1)")
	if h._hud.has_method("_refresh_objectives"):
		h._hud.call("_refresh_objectives")


func _forge_shop() -> void:
	var lv: int = int(SaveManager.g("ch01_side/forge_lvl", 0))
	await h._say([["Thợ rèn Garan", "Lò rèn lúc nào cũng đỏ lửa cho ngươi. Cần mài lưỡi hay rèn lại kiếm cứ đưa đây."]])
	if lv >= 3:
		h._toast("Garan: thanh kiếm đã được rèn tới giới hạn.")
		return
	var price: int = int(round(float(80 + lv * 40) * 0.6))
	_shop("Lò rèn của Garan", [["Nâng cấp kiếm (cấp %d lên %d, +3 sát thương)" % [lv, lv + 1], price,
		func(): _forge_up(lv + 1)]])


func _forge_up(lv: int) -> void:
	SaveManager.s("ch01_side/forge_lvl", lv)
	h._toast("Kiếm đã được nâng cấp! (+%d sát thương)" % (lv * 3))


func _bram_shop() -> void:
	await h._say([["Thương nhân Bramwell", "Lương thực dự trữ đây, giá không rẻ đâu."]])
	_shop("Kho lương của Bramwell", [["Bánh mì đen và thịt khô (hồi 40 HP)", 10,
		func(): h._p_hp = minf(h._p_max_hp, h._p_hp + 40.0)]])


# ------------------------------------------------------------------------------ vòng lặp
func tick(delta: float) -> void:
	river.tick()
	apiary.tick(delta)
	if boss != null and boss.active:
		boss.tick(delta)
	for e in _enemies:
		if str(e["zone"]) != h._cur_zone:
			continue
		var n: Node3D = e["node"]
		if n.dead or not n.visible:
			continue
		n.tick(delta)
	if world != null:
		world.tick(delta)
	if h._cur_zone == "village":
		_update_soren_dig()
	# Bùa Rễ Sống: tự hồi máu chậm khi đứng trong vùng rừng cây
	if SaveManager.has_item("charm_living_root") and h._cur_zone in FOREST_ZONES and h._p_hp < h._p_max_hp:
		h._p_hp = minf(h._p_max_hp, h._p_hp + 1.2 * delta)
	# Khu Rừng Thiêng: đom đóm và Đá Tâm Dương nhịp đập
	if h._cur_zone == "grove":
		var gv: Dictionary = h._zone_refs["grove"]
		var t: float = h._time_acc
		for f in gv["fireflies"]:
			var b: Vector3 = f["base"]
			var ph: float = float(f["ph"])
			(f["node"] as Node3D).position = b + Vector3(sin(t * 0.7 + ph) * 0.6, sin(t * 1.3 + ph * 2.0) * 0.25, cos(t * 0.5 + ph) * 0.6)
		var stn: Node3D = gv["stone"]
		if stn.visible:
			var p: float = 1.0 + 0.12 * maxf(0.0, sin(t * 3.2))
			stn.scale = Vector3(p, p, p)
			(gv["stone_light"] as OmniLight3D).light_energy = 1.6 + 0.7 * maxf(0.0, sin(t * 3.2))
	# Cây cỏ khô héo dần theo ngày sau khi lấy Đá Tâm Dương
	var wd: int = mini(wither_day(), 6)
	if wd != _wither_applied:
		_apply_wither(wd)
	_update_leaf_fall(wd)
	# Rừng bắt đầu mục rữa khi đủ 2 ngày
	if not _rot_applied and woods_rotting():
		refresh()


func player_attack(dmg: float) -> bool:
	if boss != null and boss.active:
		boss.take_hit(dmg)
		return true
	var hit_any: bool = false
	for e in _enemies:
		if str(e["zone"]) != h._cur_zone:
			continue
		var n: Node3D = e["node"]
		if n.dead or not n.visible:
			continue
		if n.take_hit(dmg):
			hit_any = true
	return hit_any


func has_enemies_here() -> bool:
	if boss != null and boss.active:
		return true
	for e in _enemies:
		if str(e["zone"]) == h._cur_zone and not (e["node"] as Node3D).dead and (e["node"] as Node3D).visible:
			return true
	return false


## Bùa Hộ Mệnh Rơm Khô: giảm 15% sát thương từ quái vật rừng
func damage_mult() -> float:
	var factor := 0.90 if SaveManager.has_item("armor_silver_thread") else 1.0
	if SaveManager.has_item("raw_cloak"): factor*=.95
	if SaveManager.has_item("charm_dry_straw") and h._cur_zone in FOREST_ZONES:
		return factor*0.85
	return factor


func dmg_bonus() -> float:
	var b: float = 3.0 * float(int(SaveManager.g("ch01_side/forge_lvl", 0)))
	if SaveManager.has_item("weapon_sunheart_blade"):
		b += 6.0
	if SaveManager.has_item("weapon_hawk"):
		b += 4.0
	return b


## Phím 1: bình thuốc hồi máu · Phím 2: Thuốc Mỡ Tử Thi
func use_item(slot: int) -> void:
	if slot==3:
		apiary.drink()
		return
	if slot==4:
		if st("medium")<1 or h._p_hp>=h._p_max_hp: return
		set_st("medium",st("medium")-1)
		h._p_hp=minf(h._p_max_hp,h._p_hp+60)
		h._toast("Bình Máu vừa • Còn %d"%st("medium"))
	if slot == 1:
		if int(GS.items["potion"]) <= 0:
			h._toast("Hết bình thuốc hồi máu.")
			return
		GS.items["potion"] = int(GS.items["potion"]) - 1
		h._p_hp = minf(h._p_max_hp, h._p_hp + 45.0)
		h._toast("Bình thuốc hồi máu: +45 HP")
		if h._hud.has_method("_refresh_objectives"):
			h._hud.call("_refresh_objectives")
	elif slot == 2:
		var n: int = int(SaveManager.g("ch01_side/salve", 0))
		if n <= 0:
			return
		SaveManager.s("ch01_side/salve", n - 1)
		h._p_hp = h._p_max_hp
		SaveManager.add_rot(2)
		h._toast("Thuốc Mỡ Tử Thi: hồi đầy máu (còn %d lọ)" % (n - 1))
	h._spawn_hit_burst_3d(h._player.position + Vector3(0.0, 0.9, 0.0), Color(0.8, 1.5, 0.8, 1.0), 1.6, Color(0.5, 1.0, 0.5), 8)


func journal_text() -> String:
	var names: Dictionary = {"sq01": "Trái Tim Rừng Dawnlight", "sq02": "Giếng Nước Lời Thề Vỡ",
		"sq03": "Kho Lương Thực Mùa Đông", "sq04": "Kẻ Canh Gác Nghĩa Trang Đêm"}
	var done_at: Dictionary = {"sq01": 3, "sq02": 4, "sq03": 3, "sq04": 3}
	var parts: Array = []
	for k in ["sq01", "sq02", "sq03", "sq04"]:
		var s: int = st(k)
		var state: String = "chưa nhận"
		if k=="sq01" and s==0 and bool(SaveManager.g("ch01_side/forge_lead",false)):
			state = "Gặp Garan ban ngày ở nhà mái xanh phía tây lò rèn"
		if s >= int(done_at[k]):
			state = "xong"
		elif s > 0:
			state = "đang làm"
		parts.append("%s: %s" % [names[k], state])
	if st("sq06")>0: parts.append("Dấu Sắt Bên Suối: "+["","Tìm giáp","Hạ quái","Gặp Haldor","xong"][st("sq06")])
	if st("sq05")>0: parts.append("Mật Đen: "+["","Theo ong qua cổng Tây","Về vườn ong","xong"][st("sq05")])
	return "Nhiệm vụ phụ — " + " | ".join(parts)


# ------------------------------------------------------------------------------ không khí từng khu
func apply_atmosphere(env: Environment, sky_mat: ProceduralSkyMaterial, sun: DirectionalLight3D) -> bool:
	var z: String = h._cur_zone
	if not z in ZONES:
		if z == "woods" and woods_rotting():
			env.fog_light_color = Color(0.30, 0.28, 0.30)
			env.fog_density = 0.018
			env.ambient_light_color = Color(0.40, 0.37, 0.38)
			env.ambient_light_energy = 0.50
			sun.light_color = Color(0.80, 0.74, 0.72)
		return false
	var night: bool = h._is_night
	if z in ["garan_house","blades","coats"]:
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color(0.0, 0.0, 0.0)
		env.ambient_light_color = Color(0.32, 0.28, 0.26)
		env.ambient_light_energy = 0.36
		env.fog_enabled = false
		sun.light_color = Color(0.9, 0.82, 0.70)
		sun.light_energy = 0.35
		sun.rotation_degrees = Vector3(-50.0, -40.0, 0.0)
		h._cam_offset = Vector3(0.0, 5.8, 8.4)
		h._cam_look_add = Vector3(0.0, 0.8, -0.6)
		return true
	env.background_mode = Environment.BG_SKY
	env.fog_enabled = true
	h._cam_offset = Vector3(0.0, 7.2, 13.8)
	h._cam_look_add = Vector3(0.0, 1.1, -1.5)
	sun.rotation_degrees = Vector3(-52.0, -36.0, 0.0)
	if z == "grove" and sq("sq01") != "TOOK_STONE":
		env.fog_light_color = Color(0.40, 0.36, 0.22)
		env.fog_density = 0.012
		sky_mat.sky_top_color = Color(0.20, 0.24, 0.18)
		sky_mat.sky_horizon_color = Color(0.50, 0.46, 0.30)
		env.ambient_light_color = Color(0.46, 0.42, 0.30)
		env.ambient_light_energy = 0.50
		sun.light_color = Color(1.0, 0.86, 0.56)
		sun.light_energy = 0.75
	elif z == "grove":
		env.fog_light_color = Color(0.22, 0.21, 0.22)
		env.fog_density = 0.022
		sky_mat.sky_top_color = Color(0.14, 0.14, 0.16)
		sky_mat.sky_horizon_color = Color(0.28, 0.27, 0.28)
		env.ambient_light_color = Color(0.30, 0.29, 0.30)
		env.ambient_light_energy = 0.40
		sun.light_color = Color(0.70, 0.68, 0.70)
		sun.light_energy = 0.45
	else:
		env.fog_light_color = Color(0.22, 0.27, 0.30) if z == "well" else Color(0.22, 0.28, 0.28)
		env.fog_density = 0.014
		sky_mat.sky_top_color = Color(0.14, 0.20, 0.26)
		sky_mat.sky_horizon_color = Color(0.34, 0.42, 0.40)
		env.ambient_light_color = Color(0.38, 0.44, 0.44)
		env.ambient_light_energy = 0.55
		sun.light_color = Color(0.86, 0.92, 0.86)
		sun.light_energy = 0.80
	if night:
		env.ambient_light_color = Color(0.20, 0.22, 0.36)
		env.ambient_light_energy = 0.45
		env.fog_light_color = Color(0.06, 0.07, 0.14)
		sky_mat.sky_top_color = Color(0.02, 0.03, 0.08)
		sky_mat.sky_horizon_color = Color(0.06, 0.08, 0.14)
		sun.light_color = Color(0.55, 0.62, 0.95)
		sun.light_energy = 0.30
	# hậu kỳ kiểu Octopath (DoF hai đầu, bloom, bụi sáng) như các khu rừng chính
	(load("res://scripts/hd2d/octo_terrain.gd")).set_post(h._dof_mat, true, night)
	return true


func region_name(z: String) -> String:
	return {
		"blades": "Tiệm vũ khí • Lưỡi Ưng",
		"coats": "Tiệm áo giáp • Chỉ Bạc",
		"garan_house": "Nhà Thợ Rèn Garan",
		"grove": "Khu Rừng Thiêng · Rừng Dawnlight",
		"well": "Giếng Cổ Bìa Nam · Rừng Dawnlight",
		"camp": "Trại Cướp Rừng · Rừng Dawnlight",
		"wagon": "Đường Mòn Phía Đông · Rừng Dawnlight",
	}.get(z, "")


func _trade_talk(blade: bool) -> void:
	var who := "Eron" if blade else "Mira"
	if st("sq01")==0:
		var reason := "Cậu cần kiếm à? Thanh cuối cùng ta bán cho đội tuần đêm rồi. Từ hôm Garan ngừng rèn, chẳng có lưỡi mới nào về cả." if blade else "Áo giáp hết sạch rồi. Vải thì ta còn, nhưng Garan ngừng làm việc, lấy đâu ra khoen thép với khóa cài?"
		var favor := "Sáng nào ta cũng nghe tiếng búa từ bên ấy. Mấy hôm nay im ắng quá. Cậu ghé hỏi thăm ông ấy giúp ta nhé?" if blade else "Hôm trước ông ấy còn hẹn sang đo lại bộ giáp. Giờ lò tắt ngấm… Cậu qua xem ông ấy có chuyện gì giúp ta được không?"
		await h._say([[who,reason],[who,favor],[who,"Nhà ông ấy mái xanh, ngay phía tây lò rèn. Cậu nhớ đến ban ngày nhé."]])
		if not bool(SaveManager.g("ch01_side/forge_lead",false)):
			SaveManager.s("ch01_side/forge_lead",true)
			h._toast("Gặp Garan tại nhà phía tây lò rèn vào ban ngày.")
			h._sync_hud()
		return
	if st("sq01")<3:
		await h._say([[who,"Tiệm vẫn hết hàng. Garan còn đang ở bên Toby. Mong thằng bé qua khỏi."]])
		return
	if sq("sq01")!="TOOK_STONE":
		await h._say([[who,"Từ ngày Garan rời làng, lò rèn vẫn lạnh. Ta chưa tìm được ai thay ông ấy."]])
		return
	var item := "weapon_hawk" if blade else "armor_silver_thread"
	var title := "Kiếm Lưỡi Ưng" if blade else "Áo giáp Chỉ Bạc"
	if SaveManager.has_item(item):
		await h._say([[who,"Món ta để dành cho cậu vẫn dùng tốt chứ? Đợt hàng tiếp theo còn phải chờ Garan."]])
		return
	await h._say([[who,"Nghe tiếng búa ngoài phố chưa? Garan lại làm việc rồi. Ta để dành cho cậu một món đây."]])
	_shop(region_name(h._cur_zone),[[title+(" (+4 sát thương)" if blade else " (giảm 10% sát thương nhận)"),85 if blade else 75,func():
		SaveManager.give_item(item)
		h._toast("Đã trang bị "+title)
	]])
