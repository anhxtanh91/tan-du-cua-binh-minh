extends RefCounted
## Nội dung "thế giới sống" Chương 1, có sẵn từ đầu, không cần nhận nhiệm vụ:
## rương đồ rải rác trong rừng, sói rừng lang thang (hồi sinh sau RESPAWN_S giây, khi Kael không đứng gần)
## và một con trùm tuỳ chọn: Sói Đầu Đàn Bờm Bạc ở Con Đường Mòn.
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

# Sói rừng lang thang: [zone, vị trí]
const WOLVES := [
	["well", Vector3(6.0, 0.0, 5.0)],
	["well", Vector3(7.5, 0.0, 3.6)],
	["wagon", Vector3(-6.5, 0.0, -4.5)],
	["wagon", Vector3(-7.8, 0.0, -2.8)],
	["grove", Vector3(7.0, 0.0, 5.2)],
	["grove", Vector3(5.6, 0.0, 6.4)],
]

const RESPAWN_S := 90.0   # người dùng: quái thường hồi sinh sau một khoảng thời gian
const RESPAWN_FAR := 14.0  # chỉ hồi sinh khi Kael ở xa chỗ đó, để quái không hiện ra ngay trước mặt

var h
var side
var _chests: Dictionary = {}       # id -> Sprite3D
var _wolves: Array[Dictionary] = []  # {node, killed_day}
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


func _spawn_wolves() -> void:
	for w in WOLVES:
		if not h._zone_roots.has(str(w[0])):
			continue
		var e: Node3D = side._spawn_enemy(str(w[0]), "wl_wolf", _wolf_cfg(), w[1])
		var rec: Dictionary = {"node": e, "dead_t": -1.0}
		_wolves.append(rec)
		e.died.connect(func(): rec["dead_t"] = 0.0)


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


## Sói rừng sống lại vào ngày mới, khi Kael không đứng trong khu đó.
func tick(delta: float) -> void:
	for rec in _wolves:
		var e: Node3D = rec["node"]
		if not e.dead or float(rec["dead_t"]) < 0.0:
			continue
		rec["dead_t"] = float(rec["dead_t"]) + delta
		if float(rec["dead_t"]) < RESPAWN_S:
			continue
		var zone: String = ""
		for en in side._enemies:
			if en["node"] == e:
				zone = str(en["zone"])
				break
		if zone == h._cur_zone and (h._player.position - h.ZONE_OFFSETS[zone]).distance_to(e.home) < RESPAWN_FAR:
			continue
		e.dead = false
		e.hp = e.max_hp
		e.position = e.home
		e.visible = true
		e._dying = 0.0
		e._spr.modulate = e.tint
		e._spr.position.y = 0.0
		(e._bar["root"] as Node3D).visible = true
		rec["dead_t"] = -1.0
