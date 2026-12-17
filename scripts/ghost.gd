extends "res://scripts/enemy_base.gd"
## Bóng Ma Không Mặt (quái đêm, 18:00 – 06:00)
## LightSensor (Area2D) đếm số vùng LightSource đang chạm: light_exposure_count.
##   == 0 -> tàng hình (opacity 15%), Hurtbox tắt (miễn nhiễm sát thương vật lý)
##   >  0 -> hiện hình (opacity 100%), Hurtbox bật

const A8 := preload("res://scripts/anim8.gd")
var _a8dir := "s"
const SU := preload("res://scripts/sprite_util.gd")

enum G { WANDER, STALK, WINDUP, STRIKE, RECOVER }

const HUNT_RANGE := 260.0
const STRIKE_RANGE := 20.0

var light_exposure_count := 0
var light_sensor: Area2D
var st: G = G.WANDER
var st_t := 0.0
var wander_target := Vector2.ZERO
var opacity := 0.15
var strike_dir := Vector2.RIGHT
var summoned := false
var _resync_t := 0.0
var _t := 0.0
var sprite: AnimatedSprite2D
var overlay: Node2D
var hurt_t := 0.0
var face := 1.0


func _ready() -> void:
	max_hp = 80.0
	hp = max_hp
	damage = 25.0
	speed = 90.0
	is_night_creature = true
	death_fade = 0.7
	loot_kind = "ash"
	loot_amount = Vector2i(1, 2) if not summoned else Vector2i(0, 1)
	_setup_body(8.0, false)   # bay xuyên tường
	light_sensor = Area2D.new()
	light_sensor.name = "LightSensor"
	light_sensor.collision_layer = 0
	light_sensor.collision_mask = L.LIGHT_SOURCE
	light_sensor.monitorable = false
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 6
	cs.shape = c
	cs.position = Vector2(0, -8)
	light_sensor.add_child(cs)
	add_child(light_sensor)
	light_sensor.area_entered.connect(func(_a): _set_exposure(light_exposure_count + 1))
	light_sensor.area_exited.connect(func(_a): _set_exposure(light_exposure_count - 1))
	hurtbox.monitorable = false
	wander_target = global_position
	sprite = SU.make_sprite("res://assets/monsters", {
		"float": [[13, 14, 15, 14], 5, true],
		"exposed": [[16], 1, true],
		"stun": [[17], 1, true],
		"windup": [[18], 1, true],
		"strike": [[19, 20], 12, false],
		"hurt": [[21, 22], 10, false],
		"burn": [[23, 24], 3, false],
	}, Vector2(-21, -30))
	A8.attach(sprite, "ghost")
	add_child(sprite)
	overlay = Node2D.new()
	overlay.z_index = 1
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)
	GS.phase_changed.connect(func(night): if not night: despawn(1.2))


func _set_exposure(n: int) -> void:
	light_exposure_count = max(0, n)
	var lit := light_exposure_count > 0
	if hurtbox.monitorable != lit and not dead:
		hurtbox.set_deferred("monitorable", lit)


func can_be_damaged() -> bool:
	return not dead and light_exposure_count > 0


func interrupt() -> void:
	super.interrupt()
	if st in [G.WINDUP, G.STRIKE]:
		st = G.RECOVER
		st_t = 0.6


func _physics_process(delta: float) -> void:
	tick_common(delta)
	_t += delta
	st_t -= delta
	# Đồng bộ lại bộ đếm (phòng khi nguồn sáng bị xoá giữa chừng)
	_resync_t -= delta
	if _resync_t <= 0.0:
		_resync_t = 0.25
		if light_sensor.monitoring:
			_set_exposure(light_sensor.get_overlapping_areas().size())
	var target_op := 1.0 if light_exposure_count > 0 else 0.15
	opacity = move_toward(opacity, target_op, delta * 4.0)
	hurt_t = max(0.0, hurt_t - delta)
	if dead:
		_update_sprite()
		return
	var v := Vector2.ZERO
	var p = player()
	var pd := dist_to_player()
	var hunting: bool = p != null and not p.is_dead() and pd < HUNT_RANGE
	match st:
		G.WANDER:
			if global_position.distance_to(wander_target) < 6.0 or st_t < -5.0:
				wander_target = global_position + Vector2(randf_range(-60, 60), randf_range(-60, 60))
				st_t = 0.0
			v = (wander_target - global_position).normalized() * 30.0
			if hunting:
				st = G.STALK
		G.STALK:
			if not hunting:
				st = G.WANDER
			elif pd <= STRIKE_RANGE:
				st = G.WINDUP
				st_t = 0.45
			else:
				v = dir_to_player() * speed
				# đánh hội đồng: tách nhẹ khỏi đồng loại để vây quanh
				for o in get_tree().get_nodes_in_group("enemies"):
					if o != self and o.is_night_creature and o.global_position.distance_to(global_position) < 14.0:
						v += (global_position - o.global_position).normalized() * 30.0
		G.WINDUP:
			strike_dir = dir_to_player()
			if st_t <= 0.0:
				st = G.STRIKE
				st_t = 0.15
				set_hitbox(true)
		G.STRIKE:
			v = strike_dir * 120.0
			poll_hitbox(damage)
			if st_t <= 0.0:
				set_hitbox(false)
				st = G.RECOVER
				st_t = 0.6
		G.RECOVER:
			if st_t <= 0.0:
				st = G.STALK
	if is_rooted():
		v = Vector2.ZERO
	velocity = v + knock
	move_and_slide()
	_update_sprite()


func on_damaged(_kind: String) -> void:
	hurt_t = 0.2


func _update_sprite() -> void:
	var float_y := sin(_t * 3.0) * 2.0 - 2.0
	sprite.position.y = float_y
	var a := opacity * fade
	sprite.modulate = Color(2.2, 2.2, 2.2, a) if flash > 0.0 else Color(1, 1, 1, a)
	var dx: float = velocity.x if st != G.WINDUP and st != G.STRIKE else strike_dir.x
	if abs(dx) > 2.0:
		face = sign(dx)
	A8.legacy(sprite)
	sprite.flip_h = face < 0.0
	if velocity.length() > 2.0:
		_a8dir = A8.dir8(velocity, _a8dir)
	if A8.has(sprite) and not dead and hurt_t <= 0.0 and stun_timer <= 0.0 and sealed_timer <= 0.0 and not st in [G.WINDUP, G.STRIKE, G.RECOVER]:
		A8.play(sprite, velocity.length() > 2.0, _a8dir)
	elif dead:
		SU.play(sprite, "burn")
	elif hurt_t > 0.0:
		SU.play(sprite, "hurt")
	elif stun_timer > 0.0 or sealed_timer > 0.0:
		SU.play(sprite, "stun")
	else:
		match st:
			G.WINDUP:
				SU.play(sprite, "windup")
			G.STRIKE:
				SU.play(sprite, "strike")
			G.RECOVER:
				SU.play(sprite, "exposed")
			_:
				SU.play(sprite, "float")
	overlay.queue_redraw()


func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, Vector2(1, 0.5))
	draw_circle(Vector2(0, -2), 8, Color(0.1, 0, 0.2, 0.25 * opacity * fade))
	draw_set_transform(Vector2.ZERO)


func _draw_overlay() -> void:
	if show_hp_timer > 0.0 and not dead:
		overlay.draw_rect(Rect2(-8, -34, 16, 2), Color(0, 0, 0, 0.7))
		overlay.draw_rect(Rect2(-8, -34, 16 * clampf(hp / max_hp, 0.0, 1.0), 2), Color(0.9, 0.25, 0.2))
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		overlay.draw_arc(Vector2(0, -12), radius + 8, t, t + 4.5, 10, Color(1, 0.4, 0.3, 0.9), 1)
