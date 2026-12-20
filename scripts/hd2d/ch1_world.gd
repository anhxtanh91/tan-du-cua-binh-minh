extends RefCounted
## Nội dung "thế giới sống" Chương 1, có sẵn từ đầu, không cần nhận nhiệm vụ:
## rương đồ rải rác trong rừng, sói rừng lang thang (hồi sinh sau RESPAWN_S giây, khi Kael không đứng gần)
## và một con trùm tuỳ chọn: Sói Đầu Đàn Bờm Bạc ở Con Đường Mòn.
## v1.04 (người dùng): sói chỉ ra ban ngày, bóng ma chỉ ra ban đêm. Mỗi điểm quái có một con sói
## và một bóng ma; đổi ca khi trời chuyển ngày/đêm, lúc Kael không đứng gần chỗ đó.
## Sói Đầu Đàn Bờm Bạc là trùm: có mặt cả ngày lẫn đêm (người dùng).
## Gắn vào ch1_side_quests (_side): id tương tác bắt đầu bằng "sq_wl_".

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const CHEST_TEX := "res://assets/hd2d/octo/loot_chest.png"

# id -> [zone, vị trí, nhãn, vàng, bình máu]
const LOOT := {
	"woods_stump": ["woods", Vector3(-30.0, 0.0, -10.6), "Mở chiếc rương bị bỏ quên", 25, 1],
	"cliff_ledge": ["cliff", Vector3(8.0, 2.32, -5.0), "Mở rương trên mỏm đá", 40, 2],
	"den_bones": ["den", Vector3(-6.0, 0.0, -1.5), "Lục túi đồ của kẻ xấu số", 30, 0],
	"well_roots": ["well", Vector3(-7.5, 0.0, 4.5), "Mở rương dưới gốc cây", 0, 1],
	"wagon_ditch": ["wagon", Vector3(6.5, 0.0, -3.5), "Mở rương lăn xuống rãnh", 35, 0],
	"grove_moss": ["grove", Vector3(-7.0, 0.0, -5.5), "Mở rương phủ rêu", 0, 2],
}

const WB := preload("res://scripts/hd2d/woods_big.gd")

# Điểm quái lang thang: [zone, vị trí] (ngày: sói, đêm: bóng ma). Rừng Dawnlight dùng WB.THRALL_POINTS.
const WOLVES := [
	["well", Vector3(6.0, 0.0, 5.0)],
	["well", Vector3(7.5, 0.0, 3.6)],
	["wagon", Vector3(-6.5, 0.0, -4.5)],
	["wagon", Vector3(-7.8, 0.0, -2.8)],
	["grove", Vector3(7.0, 0.0, 5.2)],
	["grove", Vector3(5.6, 0.0, 6.4)],
]

# v1.04e (người dùng: "cho nhiều quái xuất hiện hơn, nhiều khu đất trống quá"): thêm điểm quái dọc các
# nhánh đường rừng Dawnlight, tránh khe suối, đồi và chỗ vừa bước vào rừng.
const EXTRA_WOODS := [Vector3(42.0, 0.0, 2.5), Vector3(24.0, 0.0, -1.5), Vector3(36.0, 0.0, -14.0), Vector3(40.0, 0.0, -24.0),
	Vector3(-10.0, 0.0, -12.0), Vector3(-7.0, 0.0, -21.0), Vector3(-27.0, 0.0, -5.0), Vector3(-40.0, 0.0, -4.0),
	Vector3(-44.0, 0.0, -6.0), Vector3(20.0, 0.0, 8.0), Vector3(-20.0, 0.0, 10.0)]

const RESPAWN_S := 90.0   # người dùng: quái thường hồi sinh sau một khoảng thời gian
const RESPAWN_FAR := 14.0  # chỉ hồi sinh khi Kael ở xa chỗ đó, để quái không hiện ra ngay trước mặt

var h
var side
var _chests: Dictionary = {}       # id -> Sprite3D
var _wolves: Array[Dictionary] = []  # {node, dead_t, night: bool}
var _alpha: Node3D = null


func _f(name: String) -> bool:
	var v = SaveManager.flag(name)
	return v != null and bool(v)


func build(host, side_mod) -> void:
	h = host
	side = side_mod
	for id in LOOT.keys():
		var d: Array = LOOT[id]
		var zone: String = d[0]
		if not h._zone_roots.has(zone):
			continue
		var root: Node3D = h._zone_roots[zone]
		var spr: Sprite3D = B.add_prop_spr(root, CHEST_TEX, d[1], 0.014, true)
		if spr != null:
			spr.offset.y = float(spr.texture.get_height()) * 0.5 - 4.0
			if id == "den_bones":
				spr.modulate = Color(0.78, 0.70, 0.62)
		_chests[id] = spr
		h._add_interactable(zone, "sq_wl_loot_" + id, d[2], d[1], 1.8)
	_spawn_wolves()
	_spawn_alpha()
	refresh()


func _wolf_cfg() -> Dictionary:
	return {"display_name": "Sói Rừng", "sheet_path": "res://assets/anim8/wolf_grey.png", "tint": Color(1, 1, 1),
		"max_hp": 45.0, "dmg": 8.0, "speed": 3.1, "aggro": 6.0, "windup_t": 0.40, "gold_drop": 5,
		"leash": 9.0, "bounds": Rect2(-10.5, -8.5, 21.0, 17.0)}


func _ghost_cfg() -> Dictionary:
	return {"display_name": "Bóng Ma Không Mặt", "sheet_path": "res://assets/anim8/ghost.png", "tint": Color(0.62, 0.78, 1.0), "glow": true,
		"max_hp": 50.0, "dmg": 9.0, "speed": 2.4, "aggro": 6.5, "windup_t": 0.50, "gold_drop": 6,
		"leash": 9.0, "bar_color": Color(0.55, 0.80, 1.0), "bounds": Rect2(-10.5, -8.5, 21.0, 17.0)}


func _spawn_wolves() -> void:
	var pts: Array = WOLVES.duplicate()
	for p in WB.THRALL_POINTS:
		pts.append(["woods", p])
	for p in EXTRA_WOODS:
		pts.append(["woods", p])
	for w in pts:
		var zone: String = str(w[0])
		if not h._zone_roots.has(zone):
			continue
		for night in [false, true]:
			var cfg: Dictionary = _ghost_cfg() if night else _wolf_cfg()
			if zone == "woods":
				var r: Rect2 = WB.RECT.grow(-1.5)
				cfg["bounds"] = r
			var e: Node3D = side._spawn_enemy(zone, "wl_ghost" if night else "wl_wolf", cfg, w[1])
			var rec: Dictionary = {"node": e, "dead_t": -1.0, "night": night, "zone": zone}
			_wolves.append(rec)
			e.died.connect(func(): rec["dead_t"] = 0.0)
			e.visible = night == h._is_night


func _spawn_alpha() -> void:
	if _f("world_alpha_wolf_dead") or not h._zone_roots.has("wagon"):
		return
	var cfg: Dictionary = {"display_name": "Sói Đầu Đàn Bờm Bạc", "sheet_path": "res://assets/anim8/wolf_silver.png",
		"tint": Color(1, 1, 1), "px": 0.056, "max_hp": 260.0, "dmg": 16.0, "speed": 3.4, "aggro": 6.5,
		"reach": 1.9, "windup_t": 0.50, "gold_drop": 80, "leash": 10.0, "bar_color": Color(0.80, 0.86, 1.0),
		"bounds": Rect2(-10.5, -8.5, 21.0, 17.0)}
	_alpha = side._spawn_enemy("wagon", "wl_alpha", cfg, Vector3(7.2, 0.0, -5.6))
	_alpha.died.connect(_on_alpha_died)


func _on_alpha_died() -> void:
	SaveManager.set_flag("world_alpha_wolf_dead", true)
	GS.items["potion"] = int(GS.items["potion"]) + 2
	h._toast("Đã hạ Sói Đầu Đàn Bờm Bạc! +80 vàng, +2 bình máu")
	h._sync_hud()


func refresh() -> void:
	for id in _chests.keys():
		var spr: Sprite3D = _chests[id]
		if spr != null:
			spr.visible = not _f("world_loot_" + id)


func handles(id: String) -> bool:
	return id.begins_with("sq_wl_")


func interactable_ok(id: String) -> bool:
	if id.begins_with("sq_wl_loot_"):
		return not _f("world_loot_" + id.replace("sq_wl_loot_", ""))
	return true


func interact(id: String) -> void:
	if not id.begins_with("sq_wl_loot_"):
		return
	var key: String = id.replace("sq_wl_loot_", "")
	if not LOOT.has(key) or _f("world_loot_" + key):
		return
	var d: Array = LOOT[key]
	SaveManager.set_flag("world_loot_" + key, true)
	var parts: Array[String] = []
	if int(d[3]) > 0:
		SaveManager.add_gold(int(d[3]))
		parts.append("+%d vàng" % int(d[3]))
	if int(d[4]) > 0:
		GS.items["potion"] = int(GS.items["potion"]) + int(d[4])
		parts.append("+%d bình máu" % int(d[4]))
	h._play_sfx("horn", -10.0, 1.9)
	h._spawn_hit_burst_3d(h._player.position + Vector3(0.0, 0.8, 0.0), Color(1.5, 1.3, 0.7, 1.0), 1.4, Color(1.0, 0.85, 0.4), 8)
	h._toast("Nhặt được: " + ", ".join(parts))
	refresh()
	h._sync_hud()


## Sói chỉ ra ban ngày, bóng ma chỉ ra ban đêm; quái chết sống lại sau RESPAWN_S giây.
## Mọi lần hiện ra / rút đi chỉ xảy ra khi Kael không đứng gần chỗ đó, để không biến mất ngay trước mặt.
func tick(delta: float) -> void:
	var night: bool = h._is_night
	for rec in _wolves:
		var e: Node3D = rec["node"]
		if e._dying > 0.0:
			continue
		var on_shift: bool = bool(rec["night"]) == night
		if e.dead:
			if not on_shift:
				continue
			rec["dead_t"] = float(rec["dead_t"]) + delta
			if float(rec["dead_t"]) < RESPAWN_S or _near(str(rec["zone"]), e.home):
				continue
			_revive(e)
			rec["dead_t"] = -1.0
		elif e.visible != on_shift:
			if _near(str(rec["zone"]), e.position) or _near(str(rec["zone"]), e.home):
				continue
			if on_shift:
				_revive(e)
			else:
				e.visible = false


func _near(zone: String, local_pos: Vector3) -> bool:
	return zone == h._cur_zone and (h._player.position - h.ZONE_OFFSETS[zone]).distance_to(local_pos) < RESPAWN_FAR


func _revive(e: Node3D) -> void:
	e.dead = false
	e.hp = e.max_hp
	e.position = e.home
	e.visible = true
	e._dying = 0.0
	e._spr.modulate = e.tint
	e._spr.position.y = 0.0
	(e._bar["root"] as Node3D).visible = true


## Đổi giờ tức thì (phím T, ngủ, tải bản lưu): đổi ca ngay, không chờ Kael đi xa.
func sync_shift() -> void:
	var night: bool = h._is_night
	for rec in _wolves:
		var e: Node3D = rec["node"]
		var on_shift: bool = bool(rec["night"]) == night
		if on_shift and not e.visible and (not e.dead or float(rec["dead_t"]) < 0.0):
			_revive(e)
			rec["dead_t"] = -1.0
		elif not on_shift and e.visible:
			e.visible = false
			e.dead = false
			e._dying = 0.0
			rec["dead_t"] = -1.0
