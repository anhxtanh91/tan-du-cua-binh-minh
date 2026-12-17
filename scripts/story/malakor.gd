extends "res://scripts/enemy_base.gd"
## Quỷ Vương đời đầu Malakor (Prologue). Trước trận: giao chiến với Aelion/Thrain giữa sân đá, không nhận đòn.
## Khi `awaken()`: trận boss 2 pha.
##   Chém Quạt (parry được) · Lao Kích (dash né) · Dậm Hư Không (vòng xung kích lan ra, dash xuyên qua)
##   Pha 2 (<50%): chém liên hoàn 2 nhát, Cột Hư Không rơi theo vị trí người chơi, nhanh hơn.
##   66% và 33%: gầm gọi Quỷ Tro trèo lên từ khe nứt (prologue lo việc sinh quái qua `summon_cb`).
## Máu còn 8%: quỵ gối (`kneeling`), không nhận đòn nữa; prologue chuyển sang nhát kết liễu.

const SU := preload("res://scripts/sprite_util.gd")

enum B { DORMANT, CHASE, SLASH_WINDUP, SLASH, CHARGE_WINDUP, CHARGE, SLAM_WINDUP, SLAM, PILLARS, ROAR, RECOVER, KNEEL }

signal knelt

var boss_name := "QUỶ VƯƠNG MALAKOR"
var st: B = B.DORMANT
var st_t := 0.0
var atk_dir := Vector2.DOWN
var face := 1.0
var engaged := false
var combo_left := 0
var charge_cd := 4.0
var slam_cd := 6.0
var pillar_cd := 5.0
var summoned_66 := false
var summoned_33 := false
var hurt_t := 0.0
var _t := 0.0
var _slam_r := 0.0
var _slam_hit := false
var _pillars: Array = []          # [{pos, t}]
var summon_cb: Callable
var home := Vector2.ZERO
var arena := Rect2()
var sprite: AnimatedSprite2D
var overlay: Node2D
var tint := Color(1, 1, 1)
var aura: CPUParticles2D
var _ghost_t := 0.0
var _dust_t := 0.0
var _hitstop_cd := 0.0

const SC := 1.0   # cao ~45px, nhỉnh hơn người thường (~37px) một chút


func _ready() -> void:
	max_hp = 720.0
	hp = max_hp
	damage = 20.0
	speed = 48.0
	loot_amount = Vector2i(0, 0)
	death_fade = 1.0
	_setup_body(9.0)
	# hitbox to theo cỡ Quỷ Vương
	(hitbox.get_child(0).shape as CircleShape2D).radius = 18.0
	(hurtbox.get_child(0).shape as CircleShape2D).radius = 14.0
	hurtbox.get_child(0).position = Vector2(0, -18)
	sprite = SU.make_sprite("res://assets/boss_hd", {
		"idle": [[1, 2], 2, true],
		"march": [[3, 4, 5, 4], 5, true],
		"roar": [[6], 1, true],
		"strike": [[7, 8, 11, 12], 6, false],
		"slash_windup": [[7, 8], 4, false],
		"slash": [[11, 12], 10, false],
		"recover": [[12], 1, true],
		"charge_windup": [[13], 1, true],
		"charge": [[14, 15], 10, true],
		"slam_windup": [[16], 1, true],
		"slam": [[17], 1, true],
		"guard": [[18], 1, true],
		"hurt": [[19], 1, true],
		"enrage": [[20, 21], 4, true],
		"kneel": [[22], 1, true],
		"fall": [[22, 23, 24], 3, false],
	}, Vector2(-29, -48))
	sprite.scale = Vector2(SC, SC)
	add_child(sprite)
	sprite.play("idle")
	overlay = Node2D.new()
	overlay.z_index = 3
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)
	add_to_group("boss")
	_build_aura()
	set_physics_process(true)


func play(a: String) -> void:
	SU.play(sprite, a)


func can_be_damaged() -> bool:
	return not dead and st != B.DORMANT and st != B.KNEEL


func phase2() -> bool:
	return hp < max_hp * 0.5


func awaken() -> void:
	engaged = true
	st = B.ROAR
	st_t = 1.4
	FX.spawn_ring(get_parent(), global_position + Vector2(0, -30), 70.0, Color(0.7, 0.4, 1.0))
	_burst(global_position + Vector2(0, -20), 30, Color(0.85, 0.6, 1.0), Color(0.3, 0.05, 0.5, 0.0), 60.0, 160.0, Vector2.UP, 180.0, Vector2.ZERO, 0.8, 1.5, 3.0)


func on_damaged(kind: String) -> void:
	hurt_t = 0.1
	# tia lửa tím–trắng bắn ra từ giáp + khựng hình ngắn cho cảm giác nặng tay
	var at := global_position + Vector2(randf_range(-6, 6), -24 + randf_range(-6, 6))
	var c := Color(1.0, 0.95, 0.6) if kind == "light" else Color(0.95, 0.85, 1.0)
	_burst(at, 10, c, Color(0.6, 0.2, 1.0, 0.0), 60.0, 140.0, Vector2.UP, 180.0, Vector2(0, 160), 0.35, 1.0, 2.0)
	if _hitstop_cd <= 0.0 and Engine.time_scale == 1.0 and kind != "light":
		_hitstop_cd = 0.25
		Engine.time_scale = 0.08
		get_tree().create_timer(0.055, true, false, true).timeout.connect(func():
			if Engine.time_scale < 0.1:
				Engine.time_scale = 1.0)


# ------------------------------------------------------------ hiệu ứng
## Hào quang khói tím bốc lên quanh người (pha 2 dày và sáng hơn)
func _build_aura() -> void:
	aura = CPUParticles2D.new()
	aura.position = Vector2(0, -8)
	aura.z_index = -1
	aura.amount = 22
	aura.lifetime = 1.3
	aura.local_coords = false
	aura.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	aura.emission_rect_extents = Vector2(12, 14)
	aura.direction = Vector2.UP
	aura.spread = 18.0
	aura.gravity = Vector2(0, -26)
	aura.initial_velocity_min = 6.0
	aura.initial_velocity_max = 18.0
	aura.scale_amount_min = 1.5
	aura.scale_amount_max = 3.0
	var sc := Curve.new()
	sc.add_point(Vector2(0, 0.6))
	sc.add_point(Vector2(0.3, 1.0))
	sc.add_point(Vector2(1, 0.0))
	aura.scale_amount_curve = sc
	var g := Gradient.new()
	g.set_color(0, Color(0.55, 0.25, 0.95, 0.75))
	g.set_color(1, Color(0.15, 0.03, 0.25, 0.0))
	aura.color_ramp = g
	add_child(aura)


## Một chùm hạt bắn ra một lần rồi tự huỷ
func _burst(at: Vector2, n: int, c0: Color, c1: Color, vmin: float, vmax: float, dir: Vector2, spread: float,
		grav: Vector2, life: float, smin := 1.0, smax := 2.0, z := 6) -> void:
	var p := CPUParticles2D.new()
	p.global_position = at
	p.z_index = z
	p.one_shot = true
	p.explosiveness = 0.95
	p.amount = n
	p.lifetime = life
	p.direction = dir
	p.spread = spread
	p.gravity = grav
	p.initial_velocity_min = vmin
	p.initial_velocity_max = vmax
	p.scale_amount_min = smin
	p.scale_amount_max = smax
	var g := Gradient.new()
	g.set_color(0, c0)
	g.set_color(1, c1)
	p.color_ramp = g
	p.emitting = true
	get_parent().add_child(p)
	get_tree().create_timer(life + 0.2).timeout.connect(p.queue_free)


## Bóng mờ tím đuổi theo khi lao kích
func _afterimage() -> void:
	var tex := sprite.sprite_frames.get_frame_texture(sprite.animation, sprite.frame)
	if tex == null:
		return
	var g := Sprite2D.new()
	g.texture = tex
	g.centered = false
	g.offset = sprite.offset
	g.flip_h = sprite.flip_h
	g.scale = sprite.scale
	g.global_position = global_position
	g.modulate = Color(0.75, 0.4, 1.3, 0.6) * _amb_comp()
	g.z_index = -1
	SU.apply_pixel_perfect(g)
	get_parent().add_child(g)
	var tw := g.create_tween()
	tw.tween_property(g, "modulate:a", 0.0, 0.3)
	tw.tween_callback(g.queue_free)


## Vết nứt toả ra từ chỗ dậm, đá vụn văng lên, bụi tro cuộn
func _slam_fx() -> void:
	var at := global_position
	var cr := Node2D.new()
	cr.global_position = at
	cr.z_index = -6
	var rays := []
	for i in range(7):
		var a := TAU * i / 7.0 + randf_range(-0.3, 0.3)
		var pts := PackedVector2Array([Vector2.ZERO])
		var p := Vector2.ZERO
		var L := randf_range(40, 70)
		for k in range(5):
			p += Vector2.from_angle(a + randf_range(-0.5, 0.5)) * L / 5.0
			pts.append(Vector2(p.x, p.y * 0.6))
		rays.append(pts)
	cr.draw.connect(func():
		for pts in rays:
			cr.draw_polyline(pts, Color(0.75, 0.45, 1.0, 0.5), 3.0)
			cr.draw_polyline(pts, Color(0.05, 0.0, 0.08), 1.5))
	get_parent().add_child(cr)
	var tw := cr.create_tween()
	tw.tween_interval(0.8)
	tw.tween_property(cr, "modulate:a", 0.0, 1.0)
	tw.tween_callback(cr.queue_free)
	_burst(at, 16, Color(0.35, 0.25, 0.3), Color(0.2, 0.12, 0.15, 0.0), 70.0, 150.0, Vector2.UP, 70.0, Vector2(0, 320), 0.7, 1.5, 3.0)
	_burst(at, 24, Color(0.6, 0.45, 0.5, 0.6), Color(0.4, 0.3, 0.35, 0.0), 30.0, 80.0, Vector2.UP, 180.0, Vector2(0, -10), 0.9, 2.0, 4.0, 2)
	_burst(at + Vector2(0, -6), 14, Color(0.9, 0.7, 1.0), Color(0.4, 0.1, 0.8, 0.0), 40.0, 110.0, Vector2.UP, 60.0, Vector2(0, -40), 0.6)


## Không bao giờ chết bởi sát thương thường: đến 8% thì quỵ gối chờ nhát kết liễu
func take_damage(amount: float, from_pos: Vector2, kind := "physical") -> bool:
	if not can_be_damaged():
		return false
	if hp - amount <= max_hp * 0.08:
		amount = hp - max_hp * 0.08
		var ok := super.take_damage(amount, from_pos, kind)
		_kneel()
		return ok
	knock *= 0.0
	var r := super.take_damage(amount, from_pos, kind)
	knock *= 0.15   # Quỷ Vương gần như không bị đẩy lùi
	return r


func _kneel() -> void:
	if st == B.KNEEL:
		return
	set_hitbox(false)
	st = B.KNEEL
	_pillars.clear()
	_slam_fx()
	knelt.emit()


func interrupt() -> void:
	super.interrupt()
	if st in [B.SLASH_WINDUP, B.SLASH, B.CHARGE_WINDUP, B.CHARGE, B.SLAM_WINDUP]:
		combo_left = 0
		st = B.RECOVER
		st_t = 1.0


func _physics_process(delta: float) -> void:
	tick_common(delta)
	_t += delta
	st_t -= delta
	charge_cd -= delta
	slam_cd -= delta
	pillar_cd -= delta
	hurt_t = max(0.0, hurt_t - delta)
	_hitstop_cd -= delta
	_tick_pillars(delta)
	if aura:
		aura.emitting = not dead and st != B.KNEEL
		aura.amount = 40 if phase2() else 22
		aura.color_ramp.set_color(0, Color(0.75, 0.3, 1.0, 0.85) if phase2() else Color(0.55, 0.25, 0.95, 0.7))
	if dead or st == B.DORMANT or st == B.KNEEL:
		if st == B.KNEEL:
			play("kneel")
		overlay.queue_redraw()
		_tint()
		return
	var p = player()
	var pd := dist_to_player()
	var spd := speed * (1.3 if phase2() else 1.0)
	var v := Vector2.ZERO
	# gọi Quỷ Tro ở 66% / 33%
	if st == B.CHASE:
		if not summoned_66 and hp < max_hp * 0.66:
			summoned_66 = true
			_roar()
		elif not summoned_33 and hp < max_hp * 0.33:
			summoned_33 = true
			_roar()
	match st:
		B.ROAR:
			if st_t <= 0.0:
				st = B.CHASE
		B.CHASE:
			if p == null or p.is_dead():
				v = (home - global_position).limit_length(1.0) * spd if global_position.distance_to(home) > 8 else Vector2.ZERO
			elif slam_cd <= 0.0 and pd < 90.0:
				st = B.SLAM_WINDUP
				st_t = 1.0 if not phase2() else 0.75
			elif phase2() and pillar_cd <= 0.0 and pd > 60.0:
				st = B.PILLARS
				st_t = 1.2
				_spawn_pillars(p.global_position)
			elif charge_cd <= 0.0 and pd > 70.0 and pd < 190.0:
				st = B.CHARGE_WINDUP
				st_t = 0.8 if not phase2() else 0.55
				atk_dir = dir_to_player()
			elif pd < 34.0:
				combo_left = 2 if phase2() else 1
				_start_slash()
			else:
				v = dir_to_player() * spd
		B.SLASH_WINDUP:
			atk_dir = atk_dir.lerp(dir_to_player(), 0.06).normalized()
			if st_t <= 0.0:
				st = B.SLASH
				st_t = 0.18
				hitbox.position = atk_dir * 16.0
				set_hitbox(true)
				FX.spawn_ring(get_parent(), global_position + atk_dir * 16.0 + Vector2(0, -12), 20.0, Color(0.8, 0.5, 1.0))
		B.SLASH:
			v = atk_dir * 70.0
			poll_hitbox(damage)
			if st_t <= 0.0:
				set_hitbox(false)
				hitbox.position = Vector2.ZERO
				combo_left -= 1
				if combo_left > 0:
					_start_slash(0.3)
				else:
					st = B.RECOVER
					st_t = 0.8 if not phase2() else 0.55
		B.CHARGE_WINDUP:
			if st_t <= 0.0:
				st = B.CHARGE
				st_t = 0.55
				set_hitbox(true)
		B.CHARGE:
			v = atk_dir * 280.0
			poll_hitbox(damage + 6.0)
			if st_t <= 0.0 or not arena.has_point(global_position + atk_dir * 20.0):
				set_hitbox(false)
				st = B.RECOVER
				st_t = 1.0
				charge_cd = 6.0 if not phase2() else 4.0
		B.SLAM_WINDUP:
			if st_t <= 0.0:
				st = B.SLAM
				_slam_fx()
				st_t = 0.7
				_slam_r = 10.0
				_slam_hit = false
				if GS.main and GS.main.story:
					GS.main.story.shake(2.5, 0.4)
		B.SLAM:
			_slam_r += delta * 190.0
			# vòng xung kích: trúng khi người chơi nằm trên mép vòng (dash xuyên qua bằng i-frame)
			if not _slam_hit and p != null:
				var d: float = p.global_position.distance_to(global_position)
				if abs(d - _slam_r) < 10.0:
					_slam_hit = true
					p.take_hit(damage * 0.9, self)
			if st_t <= 0.0:
				st = B.RECOVER
				st_t = 0.9
				slam_cd = 8.0 if not phase2() else 5.5
		B.PILLARS:
			if st_t <= 0.0:
				st = B.RECOVER
				st_t = 0.5
				pillar_cd = 7.0
		B.RECOVER:
			if st_t <= 0.0:
				st = B.CHASE
	if is_rooted():
		v = Vector2.ZERO
	var nxt := global_position + (v + knock) * delta
	if arena.size.x > 0.0 and not arena.has_point(nxt):
		v = Vector2.ZERO
	velocity = v + knock
	knock = knock.move_toward(Vector2.ZERO, 400.0 * delta)
	if abs(velocity.x) > 3:
		face = sign(velocity.x)
	move_and_slide()
	if st == B.CHARGE:
		_ghost_t -= delta
		if _ghost_t <= 0.0:
			_ghost_t = 0.045
			_afterimage()
	if velocity.length() > 20.0:
		_dust_t -= delta
		if _dust_t <= 0.0:
			_dust_t = 0.1 if st == B.CHARGE else 0.32
			_burst(global_position + Vector2(randf_range(-6, 6), 0), 5, Color(0.55, 0.4, 0.4, 0.55), Color(0.4, 0.3, 0.3, 0.0),
				8.0, 22.0, Vector2.UP, 80.0, Vector2(0, -8), 0.5, 1.5, 2.5, 0)
	_update_sprite()


func _start_slash(windup := -1.0) -> void:
	st = B.SLASH_WINDUP
	st_t = windup if windup > 0.0 else (0.6 if not phase2() else 0.42)
	atk_dir = dir_to_player()


func _roar() -> void:
	st = B.ROAR
	st_t = 1.6
	FX.spawn_text(get_parent(), global_position + Vector2(0, -56), "GRAAAH!", Color(0.85, 0.6, 1.0))
	FX.spawn_ring(get_parent(), global_position + Vector2(0, -30), 90.0, Color(0.7, 0.4, 1.0))
	_burst(global_position + Vector2(0, -20), 30, Color(0.85, 0.6, 1.0), Color(0.3, 0.05, 0.5, 0.0), 60.0, 160.0, Vector2.UP, 180.0, Vector2.ZERO, 0.8, 1.5, 3.0)
	if GS.main and GS.main.story:
		GS.main.story.shake(2.0, 0.8)
	if summon_cb.is_valid():
		summon_cb.call()


func _spawn_pillars(at: Vector2) -> void:
	_pillars.append({"pos": at, "t": 0.9})
	for i in range(2):
		var a := randf() * TAU
		_pillars.append({"pos": at + Vector2.from_angle(a) * randf_range(36, 60), "t": 1.1 + i * 0.2})


func _tick_pillars(delta: float) -> void:
	var p = player()
	for pl in _pillars:
		pl["t"] -= delta
		if pl["t"] <= 0.0 and not pl.get("done", false):
			pl["done"] = true
			pl["burst"] = 0.35
			_burst(pl["pos"], 18, Color(0.95, 0.8, 1.0), Color(0.4, 0.1, 0.8, 0.0), 50.0, 130.0, Vector2.UP, 25.0, Vector2(0, 60), 0.6)
			_burst(pl["pos"], 10, Color(0.3, 0.2, 0.25), Color(0.2, 0.1, 0.15, 0.0), 40.0, 90.0, Vector2.UP, 90.0, Vector2(0, 260), 0.5, 1.0, 2.0)
			FX.spawn_ring(get_parent(), pl["pos"], 22.0, Color(0.6, 0.3, 1.0))
			if p != null and p.global_position.distance_to(pl["pos"]) < 20.0:
				p.take_hit(damage * 0.8, self)
		if pl.get("done", false):
			pl["burst"] -= delta
	_pillars = _pillars.filter(func(x): return not x.get("done", false) or x["burst"] > 0.0)


## Màu môi trường đỏ cam của Prologue nhân thẳng vào sprite làm giáp đen tím thành nâu bùn, mất chi tiết.
## Bù lại: chỉ giữ 30% sắc môi trường để hắn vẫn "đứng trong" cảnh nhưng đọc rõ hình.
func _amb_comp() -> Color:
	var amb: Color = GS.main.canvas_mod.color if GS.main and GS.main.canvas_mod else Color.WHITE
	var want := Color.WHITE.lerp(amb, 0.3)
	return Color(want.r / maxf(amb.r, 0.15), want.g / maxf(amb.g, 0.15), want.b / maxf(amb.b, 0.15))


func _tint() -> void:
	var m := tint * _amb_comp()
	if flash > 0.0:
		m = Color(2.0, 2.0, 2.0) * _amb_comp()
	elif phase2() and st != B.KNEEL:
		m = m * Color(1.0, 1.0, 1.0).lerp(Color(1.08, 0.9, 1.15), 0.3 + 0.2 * sin(_t * 6.0))
	sprite.modulate = Color(m, fade)


func _update_sprite() -> void:
	_tint()
	if st in [B.SLASH_WINDUP, B.SLASH, B.CHARGE_WINDUP, B.CHARGE]:
		if abs(atk_dir.x) > 0.1:
			sprite.flip_h = atk_dir.x < 0.0
	else:
		sprite.flip_h = face < 0.0
	if stun_timer > 0.0 or hurt_t > 0.0:
		play("hurt")
	else:
		match st:
			B.ROAR:
				play("enrage" if phase2() else "roar")
			B.SLASH_WINDUP:
				play("slash_windup")
			B.SLASH:
				play("slash")
			B.CHARGE_WINDUP:
				play("charge_windup")
			B.CHARGE:
				play("charge")
			B.SLAM_WINDUP:
				play("slam_windup")
			B.SLAM:
				play("slam")
			B.PILLARS:
				play("roar")
			B.RECOVER:
				play("recover")
			_:
				play("march" if velocity.length() > 5.0 else "idle")
	overlay.queue_redraw()


func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, Vector2(1, 0.4))
	draw_circle(Vector2(0, -2), 17, Color(0, 0, 0, 0.4 * fade))
	draw_set_transform(Vector2.ZERO)


func _draw_overlay() -> void:
	if dead:
		return
	var pulse := 0.5 + 0.5 * sin(_t * 10.0)
	match st:
		B.SLASH_WINDUP:
			overlay.draw_arc(Vector2(0, -12) + atk_dir * 16, 22, atk_dir.angle() - 1.3, atk_dir.angle() + 1.3, 16, Color(1, 0.3, 0.3, 0.4 + 0.4 * pulse), 2)
		B.CHARGE_WINDUP:
			overlay.draw_line(Vector2(0, -6), Vector2(0, -6) + atk_dir * 160, Color(1, 0.3, 0.3, 0.3 + 0.4 * pulse), 3)
		B.SLAM_WINDUP:
			overlay.draw_arc(Vector2.ZERO, 90.0 * (1.0 - st_t), 0, TAU, 40, Color(0.75, 0.4, 1.0, 0.5 + 0.4 * pulse), 2)
		B.SLAM:
			overlay.draw_arc(Vector2.ZERO, _slam_r, 0, TAU, 56, Color(0.8, 0.55, 1.0, 0.9 * clampf(1.0 - _slam_r / 200.0, 0.2, 1.0)), 5)
			overlay.draw_arc(Vector2.ZERO, _slam_r - 4, 0, TAU, 56, Color(0.1, 0.02, 0.15, 0.7), 3)
	for pl in _pillars:
		var lp: Vector2 = pl["pos"] - global_position
		if not pl.get("done", false):
			overlay.draw_circle(lp, 18, Color(0.5, 0.15, 0.8, 0.18 + 0.2 * pulse))
			overlay.draw_arc(lp, 18, 0, TAU, 24, Color(0.85, 0.5, 1.0, 0.8), 1)
		else:
			var k: float = pl["burst"] / 0.35
			overlay.draw_rect(Rect2(lp + Vector2(-9, -120), Vector2(18, 120)), Color(0.15, 0.02, 0.25, 0.85 * k))
			overlay.draw_rect(Rect2(lp + Vector2(-4, -120), Vector2(8, 120)), Color(0.85, 0.6, 1.0, 0.9 * k))
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		overlay.draw_arc(Vector2(0, -24), 22, t, t + 4.5, 12, Color(1, 0.4, 0.3, 0.9), 1)
