extends Node3D
## Boss "Lyra Hóa Quỷ" (và các boss phụ Chương 1 dùng chung khung này) — nhánh A (phá huỷ Pha Lê Kết Giới) ở Hầm Mộ Nhà Thờ, Chương 1.
## Khi Kael định đập vỡ Pha Lê, Lyra hoá thành quái vật xúc tu và chặn đường.
##
## Đòn đánh (pha 1 / pha 2 khi còn ≤ 50% máu):
##  - Quật Xúc Tu: Kael đứng gần → vòng cảnh báo quanh boss, quật trúng thì hất văng.
##  - Xúc Tu Trồi Đất: vòng tím dưới chân Kael (và quanh đó), sau ~0,9 giây gai Hư Không trồi lên.
##  - Cầu Hư Không: vung bàn tay pha lê bắn chùm cầu xanh lục theo hình quạt.
## Né (Space/K) được miễn sát thương, đỡ đúng lúc (L) thì parry hoàn hảo, giữ đỡ giảm 60% sát thương.
##
## Script chủ (peacehaven_3d.gd) gọi setup(), start(), tick(), take_hit(), play_death(), reset_fight().

signal defeated
signal player_down

# --- Cấu hình (gán trước setup(); mặc định là Lyra Hóa Quỷ) — dùng lại cho các boss phụ Chương 1 ---
var max_hp: float = 520.0
var boss_name: String = "LYRA HÓA QUỶ"
var tex_dir: String = "res://assets/boss_lyra"
var px: float = 0.035 # cùng tỉ lệ với Kael và NPC (boss cỡ người thường)
var offset_y: float = 32.0
var aura_color: Color = Color(0.72, 0.38, 1.0)
var orb_albedo: Color = Color(0.55, 1.0, 0.38)
var burst_color: Color = Color(0.85, 0.45, 1.0)
var spike_modulate: Color = Color.WHITE
var hand_offset: Vector3 = Vector3(0.45, 1.25, 0.3)
var hit_range: float = 2.3
var sweep_radius: float = 2.4
var dmg_mult: float = 1.0
var enrage_toast: String = "Lyra gào thét — Pha Lê Kết Giới đổ sức mạnh vào cô ta!"
# Biên di chuyển (toạ độ cục bộ trong khu; mặc định: phía trước bệ hiến tế Hầm Mộ)
var min_x: float = -5.6
var max_x: float = 5.6
var min_z: float = -0.2
var max_z: float = 5.8
var hazard_clamp: Rect2 = Rect2(-6.6, -0.3, 13.2, 6.9)
var orb_bounds: float = 6.9
var home_pos: Vector3 = Vector3(0.0, 0.0, 0.6) # chỗ boss đứng lại khi Kael gục và trận đấu bắt đầu lại


var host
var active: bool = false
var hp: float = 520.0
var phase: int = 1

var _spr: Sprite3D
var _tex: Dictionary = {"idle": [], "cast": [], "slam": []}
var _spike_tex: Array[Texture2D] = []
var _aura: OmniLight3D
var _ring: MeshInstance3D
var _ring_mat: StandardMaterial3D

var _state: String = "idle"
var _state_t: float = 0.0
var _cd: float = 1.8
var _anim_t: float = 0.0
var _hurt_t: float = 0.0
var _volleys_left: int = 0
var _last_attack: String = ""

var _hazards: Array[Dictionary] = []
var _orbs: Array[Dictionary] = []
var _spikes: Array[Dictionary] = []


func setup(h) -> void:
	host = h
	for k in ["idle", "cast", "slam"]:
		var n: int = 6 if k == "idle" else 4
		for i in range(n):
			var p: String = "%s/%s_%d.png" % [tex_dir, k, i]
			if ResourceLoader.exists(p):
				(_tex[k] as Array).append(load(p))
	for i in range(1, 9):
		var sp: String = "res://assets/fx/void_spike/f%02d.png" % i
		if ResourceLoader.exists(sp):
			_spike_tex.append(load(sp))

	_spr = Sprite3D.new()
	if (_tex["idle"] as Array).size() > 0:
		_spr.texture = _tex["idle"][0]
	_spr.pixel_size = px
	_spr.offset = Vector2(0.0, offset_y)
	_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	# Không đổ bóng sáng tím lên thân để giữ màu nguyên bản của sprite
	_spr.shaded = false
	_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(_spr)

	# Ánh sáng tím quanh thân để boss nổi bật trong hầm tối
	_aura = OmniLight3D.new()
	_aura.light_color = aura_color
	_aura.light_energy = 1.4
	_aura.omni_range = 4.5
	_aura.position = Vector3(0.0, 1.2, 0.8)
	add_child(_aura)

	# Vòng cảnh báo cho đòn Quật Xúc Tu
	_ring = MeshInstance3D.new()
	var cm: CylinderMesh = CylinderMesh.new()
	cm.top_radius = sweep_radius
	cm.bottom_radius = sweep_radius
	cm.height = 0.02
	cm.radial_segments = 40
	_ring.mesh = cm
	_ring_mat = _make_tele_mat(Color(0.95, 0.22, 0.42, 0.0))
	_ring.material_override = _ring_mat
	_ring.position = Vector3(0.0, 0.04, 0.0)
	_ring.visible = false
	add_child(_ring)


func start() -> void:
	hp = max_hp
	active = true
	_state = "idle"
	_cd = 1.4
	_show_bar(true)


func reset_fight() -> void:
	hp = max_hp
	phase = 1
	_state = "idle"
	_cd = 1.8
	_ring.visible = false
	_spr.modulate = Color.WHITE
	_aura.light_energy = 1.4
	position = home_pos
	_clear_attacks()
	_update_bar()
	active = true


func world_pos() -> Vector3:
	return global_position


## Trả về true nếu đòn chém trúng boss.
func take_hit(dmg: float) -> bool:
	if not active or _state == "enrage":
		return false
	var pp: Vector3 = host._player.position
	var me: Vector3 = global_position
	var d: float = Vector2(pp.x - me.x, pp.z - me.z).length()
	if d > hit_range:
		return false
	hp = maxf(0.0, hp - dmg)
	_hurt_t = 0.16
	host._spawn_hit_burst_3d(me + Vector3(clampf(pp.x - me.x, -0.4, 0.4), 1.0, 0.3), Color(1.5, 1.1, 1.6, 1.0), 2.6, burst_color, 12)
	_update_bar()
	if hp <= 0.0:
		active = false
		_clear_attacks()
		_ring.visible = false
		defeated.emit()
	elif phase == 1 and hp <= max_hp * 0.5:
		_enter_phase2()
	return true


func tick(delta: float) -> void:
	if not active:
		return
	_anim_t += delta
	_hurt_t = maxf(0.0, _hurt_t - delta)
	var pp: Vector3 = host._player.position
	var me: Vector3 = global_position
	var to_p: Vector2 = Vector2(pp.x - me.x, pp.z - me.z)
	var dist: float = to_p.length()
	if absf(to_p.x) > 0.3:
		_spr.flip_h = to_p.x < 0.0

	_update_hazards(delta)
	_update_orbs(delta)
	_update_spikes(delta)

	var base_mod: Color = Color(1.05, 0.80, 1.10) if phase == 2 else Color(0.88, 0.84, 0.92)
	_spr.modulate = Color(1.6, 1.1, 1.4) if _hurt_t > 0.0 else base_mod
	_aura.light_energy = (2.1 if phase == 2 else 1.4) + sin(_anim_t * 5.0) * 0.25

	_state_t += delta
	match _state:
		"idle":
			_set_frame("idle", int(_anim_t * 7.0))
			# Trôi chậm về phía Kael
			if dist > 1.8:
				var spd: float = 1.8 if phase == 2 else 1.25
				var mv: Vector2 = to_p.normalized() * spd * delta
				position.x = clampf(position.x + mv.x, min_x, max_x)
				position.z = clampf(position.z + mv.y, min_z, max_z)
			_cd -= delta
			if _cd <= 0.0:
				_choose_attack(dist)
		"sweep_wind":
			var wind: float = 0.55 if phase == 2 else 0.75
			_set_frame("slam", 0 if _state_t < wind * 0.5 else 1)
			_ring.visible = true
			_ring_mat.albedo_color.a = 0.18 + 0.42 * clampf(_state_t / wind, 0.0, 1.0)
			if _state_t >= wind:
				_ring.visible = false
				_do_sweep(dist, to_p)
				_go("sweep_hit")
		"sweep_hit":
			_set_frame("slam", 2 if _state_t < 0.2 else 3)
			if _state_t > 0.45:
				_end_attack()
		"slam_wind":
			_set_frame("slam", 0 if _state_t < 0.25 else 1)
			if _state_t >= 0.45:
				_spawn_eruptions(pp)
				_go("slam_hold")
		"slam_hold":
			_set_frame("slam", 2 if _state_t < 0.3 else 3)
			if _state_t > 0.7:
				_end_attack()
		"cast_wind":
			_set_frame("cast", mini(2, int(_state_t / 0.22)))
			if _state_t >= 0.65:
				_fire_orbs(to_p)
				_go("cast_hold")
		"cast_hold":
			_set_frame("cast", 3)
			if _state_t > 0.35:
				if _volleys_left > 0:
					_volleys_left -= 1
					_go("cast_wind")
					_state_t = 0.3
				else:
					_end_attack()
		"enrage":
			_set_frame("cast", int(_anim_t * 10.0) % 4)
			_spr.modulate = Color(1.3, 0.8, 1.45)
			if _state_t > 1.5:
				_end_attack()


func play_death() -> void:
	_show_bar(false)
	_clear_attacks()
	var me: Vector3 = global_position
	host._play_sfx("hiss", 0.0, 0.6)
	host._shake(0.5, 1.2)
	for i in range(5):
		host._spawn_hit_burst_3d(me + Vector3(randf_range(-0.6, 0.6), randf_range(0.3, 1.6), 0.3), Color(1.4, 0.9, 1.7, 1.0), randf_range(1.6, 2.6), burst_color, 10)
		host._play_sfx("clang", -6.0, 0.6 + 0.1 * float(i))
		_spr.modulate = Color(2.2, 1.6, 2.4)
		await get_tree().create_timer(0.16).timeout
		_spr.modulate = Color(1.0, 0.8, 1.2)
		await get_tree().create_timer(0.12).timeout
	host._flash(Color(0.95, 0.85, 1.0, 0.85), 0.9)
	var tw: Tween = create_tween()
	tw.set_parallel(true)
	tw.tween_property(_spr, "modulate:a", 0.0, 0.9)
	tw.tween_property(_spr, "scale", Vector3(1.25, 0.3, 1.0), 0.9)
	tw.tween_property(_aura, "light_energy", 0.0, 0.9)
	await tw.finished


# ------------------------------------------------------------------------------
func _go(s: String) -> void:
	_state = s
	_state_t = 0.0


func _end_attack() -> void:
	_go("idle")
	_cd = (0.95 if phase == 2 else 1.5) + randf() * 0.5


func _choose_attack(dist: float) -> void:
	if dist < sweep_radius + 0.2 and _last_attack != "sweep" and randf() < 0.75:
		_last_attack = "sweep"
		host._play_sfx("hiss", -4.0, 0.7)
		_go("sweep_wind")
		return
	var pick: String = "slam" if randf() < 0.5 else "cast"
	if pick == _last_attack and randf() < 0.7:
		pick = "cast" if pick == "slam" else "slam"
	_last_attack = pick
	if pick == "slam":
		host._play_sfx("glitch", -6.0, 0.8)
		_go("slam_wind")
	else:
		_volleys_left = 1 if phase == 2 else 0
		host._play_sfx("hiss", -6.0, 1.25)
		_go("cast_wind")


func _enter_phase2() -> void:
	phase = 2
	_clear_attacks()
	_ring.visible = false
	_go("enrage")
	host._play_sfx("horn", -2.0, 0.6)
	host._play_sfx("hiss", 0.0, 0.55)
	host._flash(Color(0.55, 0.18, 0.80, 0.75), 0.8)
	host._shake(0.55, 1.1)
	host._spawn_hit_burst_3d(global_position + Vector3(0.0, 1.1, 0.3), Color(1.5, 0.9, 1.8, 1.0), 3.6, Color(0.8, 0.35, 1.0), 20)
	host._toast(enrage_toast)


func _do_sweep(dist: float, to_p: Vector2) -> void:
	var me: Vector3 = global_position
	host._play_sfx("clang", -2.0, 0.55)
	host._shake(0.32, 0.3)
	for i in range(8):
		var a: float = TAU * float(i) / 8.0
		host._spawn_hit_burst_3d(me + Vector3(cos(a) * sweep_radius * 0.8, 0.3, sin(a) * sweep_radius * 0.8), Color(1.2, 0.6, 1.5, 1.0), 1.6, Color(0.75, 0.3, 1.0), 2)
	if dist < sweep_radius:
		if _hurt_player(16.0):
			var kb: Vector2 = to_p.normalized() if dist > 0.05 else Vector2(0.0, 1.0)
			host._player.move_and_collide(Vector3(kb.x, 0.0, kb.y) * 1.6)


func _spawn_eruptions(target: Vector3) -> void:
	var pts: Array[Vector3] = [target]
	var extra: int = 3 if phase == 2 else 1
	for i in range(extra):
		var a: float = randf() * TAU
		var r: float = randf_range(1.6, 3.0)
		pts.append(target + Vector3(cos(a) * r, 0.0, sin(a) * r))
	var zone: Node3D = get_parent()
	for p in pts:
		var lp: Vector3 = p - zone.global_position
		lp.x = clampf(lp.x, hazard_clamp.position.x, hazard_clamp.end.x)
		lp.z = clampf(lp.z, hazard_clamp.position.y, hazard_clamp.end.y)
		lp.y = 0.04
		var mi: MeshInstance3D = MeshInstance3D.new()
		var cm: CylinderMesh = CylinderMesh.new()
		cm.top_radius = 1.25
		cm.bottom_radius = 1.25
		cm.height = 0.02
		cm.radial_segments = 24
		mi.mesh = cm
		var mat: StandardMaterial3D = _make_tele_mat(Color(0.78, 0.25, 1.0, 0.2))
		mi.material_override = mat
		mi.position = lp
		zone.add_child(mi)
		_hazards.append({"node": mi, "mat": mat, "t": 0.0, "delay": 0.85 if phase == 2 else 0.95, "r": 1.25, "dmg": 14.0})


func _update_hazards(delta: float) -> void:
	for i in range(_hazards.size() - 1, -1, -1):
		# Kael gục giữa vòng lặp -> reset_fight() xoá sạch đòn đánh
		if i >= _hazards.size():
			continue
		var h: Dictionary = _hazards[i]
		h["t"] = float(h["t"]) + delta
		var mi: MeshInstance3D = h["node"]
		var f: float = clampf(float(h["t"]) / float(h["delay"]), 0.0, 1.0)
		(h["mat"] as StandardMaterial3D).albedo_color.a = 0.15 + 0.5 * f + 0.1 * sin(float(h["t"]) * 30.0)
		if float(h["t"]) >= float(h["delay"]):
			var wp: Vector3 = mi.global_position
			_spawn_spike(wp)
			host._spawn_hit_burst_3d(wp + Vector3(0.0, 0.6, 0.0), Color(1.3, 0.7, 1.6, 1.0), 2.2, Color(0.75, 0.3, 1.0), 6)
			host._play_sfx("clang", -8.0, 0.7)
			var pp: Vector3 = host._player.position
			if Vector2(pp.x - wp.x, pp.z - wp.z).length() < float(h["r"]):
				_hurt_player(float(h["dmg"]))
			mi.queue_free()
			if i < _hazards.size():
				_hazards.remove_at(i)


func _spawn_spike(wp: Vector3) -> void:
	if _spike_tex.is_empty():
		return
	var s: Sprite3D = Sprite3D.new()
	s.texture = _spike_tex[0]
	s.pixel_size = 0.036
	s.offset = Vector2(0.0, 30.0)
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	s.shaded = false
	s.modulate = spike_modulate
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	var zone: Node3D = get_parent()
	zone.add_child(s)
	s.global_position = wp
	_spikes.append({"node": s, "t": 0.0})


func _update_spikes(delta: float) -> void:
	for i in range(_spikes.size() - 1, -1, -1):
		var s: Dictionary = _spikes[i]
		s["t"] = float(s["t"]) + delta
		var spr: Sprite3D = s["node"]
		var fi: int = int(float(s["t"]) / 0.06)
		if fi < _spike_tex.size():
			spr.texture = _spike_tex[fi]
		else:
			spr.modulate.a = maxf(0.0, 1.0 - (float(s["t"]) - 0.48) / 0.3)
		if float(s["t"]) > 0.8:
			spr.queue_free()
			_spikes.remove_at(i)


func _fire_orbs(to_p: Vector2) -> void:
	var n: int = 5 if phase == 2 else 3
	var spread: float = deg_to_rad(16.0)
	var base_a: float = atan2(to_p.y, to_p.x)
	var me: Vector3 = global_position
	var hand: Vector3 = me + Vector3(hand_offset.x if not _spr.flip_h else -hand_offset.x, hand_offset.y, hand_offset.z)
	host._play_sfx("glitch", -7.0, 1.4)
	var zone: Node3D = get_parent()
	for i in range(n):
		var a: float = base_a + (float(i) - float(n - 1) * 0.5) * spread
		var mi: MeshInstance3D = MeshInstance3D.new()
		var sm: SphereMesh = SphereMesh.new()
		sm.radius = 0.16
		sm.height = 0.32
		sm.radial_segments = 10
		sm.rings = 6
		mi.mesh = sm
		var mat: StandardMaterial3D = StandardMaterial3D.new()
		mat.albedo_color = orb_albedo
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mi.material_override = mat
		zone.add_child(mi)
		mi.global_position = hand
		var spd: float = 7.2 if phase == 2 else 6.2
		_orbs.append({"node": mi, "vel": Vector3(cos(a), 0.0, sin(a)) * spd, "t": 0.0})


func _update_orbs(delta: float) -> void:
	var zone: Node3D = get_parent()
	for i in range(_orbs.size() - 1, -1, -1):
		# Kael gục giữa vòng lặp -> reset_fight() xoá sạch đòn đánh
		if i >= _orbs.size():
			continue
		var o: Dictionary = _orbs[i]
		o["t"] = float(o["t"]) + delta
		var mi: MeshInstance3D = o["node"]
		var wp: Vector3 = mi.global_position + (o["vel"] as Vector3) * delta
		wp.y = move_toward(wp.y, 0.8, delta * 2.0)
		mi.global_position = wp
		mi.scale = Vector3.ONE * (1.0 + 0.15 * sin(float(o["t"]) * 20.0))
		var lp: Vector3 = wp - zone.global_position
		var dead: bool = float(o["t"]) > 3.2 or absf(lp.x) > orb_bounds or lp.z > orb_bounds or lp.z < -orb_bounds
		var pp: Vector3 = host._player.position
		if not dead and Vector2(pp.x - wp.x, pp.z - wp.z).length() < 0.6:
			_hurt_player(10.0)
			dead = true
		if dead:
			host._spawn_hit_burst_3d(wp, Color(1.0, 1.5, 0.9, 1.0), 1.4, Color(0.55, 1.0, 0.4), 4)
			mi.queue_free()
			if i < _orbs.size():
				_orbs.remove_at(i)


## Trả về true nếu Kael thực sự trúng đòn.
func _hurt_player(dmg: float) -> bool:
	dmg *= dmg_mult
	if host.has_method("_side_damage_mult"):
		dmg *= host._side_damage_mult()
	if host._p_dash_t > 0.0:
		return false
	var pp: Vector3 = host._player.position
	if host._p_parry_t > 0.0:
		host._play_sfx("clang", -1.0, 1.55)
		host._spawn_hit_burst_3d(pp + Vector3(0.0, 1.0, 0.0), Color(1.6, 1.48, 0.92, 1.0), 3.0, Color(1.0, 0.92, 0.52), 14)
		host._toast("PARRY HOÀN HẢO!")
		return false
	if host._p_guarding:
		dmg *= 0.4
		host._p_st = maxf(0.0, host._p_st - 14.0)
	host._p_hp = maxf(0.0, host._p_hp - dmg)
	host._p_hurt_t = 0.22
	host._shake(0.24, 0.2)
	host._spawn_hit_burst_3d(pp + Vector3(0.0, 0.95, 0.0), Color(1.4, 0.45, 0.45, 0.95), 1.8, Color(1.0, 0.30, 0.28), 8)
	if host._p_hp <= 0.0:
		active = false
		_clear_attacks()
		_ring.visible = false
		player_down.emit()
	return true


func _clear_attacks() -> void:
	for h in _hazards:
		(h["node"] as Node).queue_free()
	_hazards.clear()
	for o in _orbs:
		(o["node"] as Node).queue_free()
	_orbs.clear()
	for s in _spikes:
		(s["node"] as Node).queue_free()
	_spikes.clear()


func _set_frame(kind: String, i: int) -> void:
	var arr: Array = _tex[kind]
	if arr.is_empty():
		return
	_spr.texture = arr[posmod(i, arr.size())]


func _make_tele_mat(c: Color) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.render_priority = 3
	return m


func _show_bar(on: bool) -> void:
	var hud = host._hud
	if hud == null or hud.get("boss_root") == null:
		return
	var br: Control = hud.boss_root
	br.set_meta("manual_boss", on)
	br.visible = on
	if on:
		hud.boss_label.text = boss_name
		_update_bar()


func _update_bar() -> void:
	var hud = host._hud
	if hud == null or hud.get("boss_bar") == null:
		return
	(hud.boss_bar as ColorRect).size.x = 198.0 * clampf(hp / max_hp, 0.0, 1.0)
