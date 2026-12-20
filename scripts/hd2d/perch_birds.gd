extends Node3D
## v1.03i: chim sẻ đậu trên mái bảng thông báo. Kael (hoặc người) lại gần thì cả đàn
## giật mình bay tán loạn lên trời; một lúc sau khi không còn ai gần thì bay về đậu lại.

const SHEET := preload("res://assets/hd2d/notice/sparrow.png")
const SCARE_R := 2.6        # người tới gần hơn mức này thì chim bay
const CALM_R := 6.0         # chỉ quay về khi Kael ở xa hơn mức này
const NPC_SCARE_R := 1.6    # dân làng phải đi sát bảng mới làm chim bay (quảng trường lúc nào cũng có người)
const FLAP := [3, 4, 5, 4]  # khung vỗ cánh: lên, giữa, xuống, giữa
const RETURN_AFTER := 14.0  # giây chờ trước khi bay về

var perches: Array = []     # vị trí đậu (toạ độ cục bộ)
var _birds: Array = []      # mỗi con: {spr, state, t, vel, perch, flap, next_peck, delay}
var _player: Node3D = null
var _away_t := 0.0
var _rng := RandomNumberGenerator.new()


func setup(perch_points: Array) -> void:
	perches = perch_points
	_rng.randomize()
	for i in perches.size():
		var s := Sprite3D.new()
		var at := AtlasTexture.new()
		at.atlas = SHEET
		at.region = Rect2(0, 0, 32, 32)
		s.texture = at
		s.pixel_size = 0.011
		s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
		s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
		s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		s.shaded = false
		s.position = perches[i] + Vector3(0.0, 0.14, 0.0)
		s.flip_h = _rng.randf() < 0.5
		add_child(s)
		_birds.append({"spr": s, "at": at, "state": "perch", "t": 0.0, "vel": Vector3.ZERO,
			"perch": perches[i] + Vector3(0.0, 0.14, 0.0), "flap": 0.0,
			"next_peck": _rng.randf_range(1.0, 4.0), "delay": 0.0, "pose": 1})


func _frame(b: Dictionary, f: int) -> void:
	b["at"].region = Rect2(f * 32, 0, 32, 32)


func _people_near(r: float, npc_r: float) -> bool:
	if _player == null or not is_instance_valid(_player):
		_player = get_tree().root.find_child("Kael3D", true, false) as Node3D
	var me := global_position
	if _player and _player.is_visible_in_tree() and Vector2(_player.global_position.x - me.x, _player.global_position.z - me.z).length() < r:
		return true
	# dân làng đi ngang cũng làm chim bay
	for n in get_tree().get_nodes_in_group("village_npc"):
		var n3 := n as Node3D
		if n3 and n3.is_visible_in_tree() and Vector2(n3.global_position.x - me.x, n3.global_position.z - me.z).length() < npc_r:
			return true
	return false


func _physics_process(delta: float) -> void:
	if not is_visible_in_tree() or _birds.is_empty():
		return
	var scared := _people_near(SCARE_R, NPC_SCARE_R)
	var all_gone := true
	for b in _birds:
		if b["state"] != "gone":
			all_gone = false
	if all_gone:
		_away_t += delta
		if _away_t > RETURN_AFTER and not _people_near(CALM_R, NPC_SCARE_R + 0.6):
			_away_t = 0.0
			for b in _birds:
				_start_return(b)
	for b in _birds:
		var s: Sprite3D = b["spr"]
		match b["state"]:
			"perch":
				if scared:
					b["state"] = "startle"
					b["delay"] = _rng.randf_range(0.0, 0.25)
					continue
				b["next_peck"] -= delta
				if b["next_peck"] <= 0.0:
					b["next_peck"] = _rng.randf_range(1.2, 4.5)
					b["t"] = 0.35
					b["pose"] = 1 if _rng.randf() < 0.6 else 2   # mổ hoặc ngoái nhìn ra sau
					if b["pose"] == 2:
						b["t"] = 0.8
					if _rng.randf() < 0.3:
						s.flip_h = not s.flip_h
				if b["t"] > 0.0:
					b["t"] -= delta
					_frame(b, b["pose"])
				else:
					_frame(b, 0)
			"startle":
				b["delay"] -= delta
				if b["delay"] <= 0.0:
					var ang := _rng.randf() * TAU
					b["vel"] = Vector3(cos(ang) * _rng.randf_range(1.4, 2.2), _rng.randf_range(1.2, 1.8), sin(ang) * _rng.randf_range(0.8, 1.4) - 0.6)
					s.flip_h = b["vel"].x < 0.0
					b["state"] = "fly"
					b["t"] = 0.0
			"fly":
				b["t"] += delta
				b["vel"] *= 1.0 + 0.9 * delta
				s.position += b["vel"] * delta
				b["flap"] += delta * 22.0
				_frame(b, FLAP[int(b["flap"]) % 4])
				if b["t"] > 4.5:
					b["state"] = "gone"
					s.visible = false
			"return":
				b["t"] += delta
				var to: Vector3 = b["perch"] - s.position
				if to.length() < 0.06:
					s.position = b["perch"]
					b["state"] = "perch"
					_frame(b, 0)
					continue
				s.flip_h = to.x < 0.0
				s.position += to.normalized() * minf(to.length(), 3.0 * delta)
				b["flap"] += delta * 16.0
				# bay về: vỗ cánh xen lượn
				var cyc := int(b["flap"]) % 8
				_frame(b, 6 if cyc >= 5 else FLAP[cyc % 4])
				if scared:
					b["state"] = "startle"
					b["delay"] = 0.0


func _start_return(b: Dictionary) -> void:
	var s: Sprite3D = b["spr"]
	var ang := _rng.randf_range(-0.9, 0.9) + (PI if _rng.randf() < 0.5 else 0.0)
	s.position = b["perch"] + Vector3(cos(ang) * 7.0, 4.5 + _rng.randf() * 1.5, -3.0 - _rng.randf() * 2.0)
	s.visible = true
	b["state"] = "return"
	b["t"] = 0.0
