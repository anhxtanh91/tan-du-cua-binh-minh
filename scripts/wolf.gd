extends "res://scripts/enemy_base.gd"
## Sói Bờm Nắng (quái ngày, 06:00 – 18:00)
## Patrol -> Alert (gầm 0.5s) -> Chase (130 px/s, NavigationAgent2D) -> LungeAttack (45px, 260 px/s, hitbox 0.2s, khựng 0.4s)
## FleeDespawn (ưu tiên cao nhất) khi trời chuyển 18:00.

const A8 := preload("res://scripts/anim8.gd")
var _a8dir := "s"
const SU := preload("res://scripts/sprite_util.gd")

enum W { PATROL, ALERT, CHASE, CROUCH, LUNGE, RECOVER, RETURN, FLEE }

const DETECT_RANGE := 90.0
const LEASH := 180.0
const LUNGE_RANGE := 45.0
const LUNGE_SPEED := 260.0
const LUNGE_TIME := 0.2
const LUNGE_RECOVER := 0.4
const CROUCH_TIME := 0.15
const ROAR_TIME := 0.5

var anchor := Vector2.ZERO
var pack: Array = []
var bushes: Array = []
var st: W = W.PATROL
var st_t := 0.0
var patrol_target := Vector2.ZERO
var lunge_dir := Vector2.RIGHT
var face := 1.0
var run_t := 0.0
var flee_target := Vector2.ZERO
var sprite: AnimatedSprite2D
var overlay: Node2D
var hurt_t := 0.0


func _ready() -> void:
	max_hp = 60.0
	hp = max_hp
	damage = 15.0
	speed = 130.0
	loot_kind = "crystal"
	loot_amount = Vector2i(1, 2)
	_setup_body(8.0)
	_setup_nav()
	patrol_target = anchor
	GS.phase_changed.connect(_on_phase_changed)
	sprite = SU.make_sprite("res://assets/monsters", {
		"idle": [[1, 25], 1.6, true],
		"walk": [[1, 3], 5, true],
		"walk_down": [[2], 1, true],
		"howl": [[4, 5], 4, false],
		"run": [[6, 3], 9, true],
		"crouch": [[9], 1, true],
		"lunge": [[7, 8], 10, false],
		"hurt": [[10], 1, true],
		"flee": [[11, 6], 8, true],
		"vanish": [[12], 1, true],
	}, Vector2(-21, -26))
	A8.attach(sprite, "wolf")
	add_child(sprite)
	overlay = Node2D.new()
	overlay.z_index = 1
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)


func _on_phase_changed(night: bool) -> void:
	if night:
		start_flee()


func start_flee() -> void:
	if dead or st == W.FLEE:
		return
	st = W.FLEE
	if GS.main:
		GS.main.play_howl(global_position)
	set_hitbox(false)
	collision_mask = 0
	var best := global_position + Vector2(200, 0)
	var bd := 1e9
	for b in bushes:
		var d: float = global_position.distance_to(b)
		if d < bd:
			bd = d
			best = b
	flee_target = best


func alert_pack() -> void:
	for w in pack:
		if is_instance_valid(w) and w != self and w.st in [W.PATROL, W.RETURN]:
			w._enter_alert()


func _enter_alert() -> void:
	if GS.main:
		GS.main.play_howl(global_position)
	st = W.ALERT
	st_t = ROAR_TIME
	velocity = Vector2.ZERO


func interrupt() -> void:
	super.interrupt()
	if st in [W.CROUCH, W.LUNGE]:
		st = W.RECOVER
		st_t = LUNGE_RECOVER


func _physics_process(delta: float) -> void:
	tick_common(delta)
	st_t -= delta
	hurt_t = max(0.0, hurt_t - delta)
	if dead:
		_update_sprite()
		return
	var v := Vector2.ZERO
	match st:
		W.FLEE:
			v = (flee_target - global_position).normalized() * 150.0
			if global_position.distance_to(flee_target) < 8.0:
				despawn(0.6)
		W.PATROL:
			if global_position.distance_to(patrol_target) < 6.0 or st_t < -4.0:
				patrol_target = anchor + Vector2(randf_range(-50, 50), randf_range(-40, 40))
				st_t = 0.0
			v = nav_dir(patrol_target) * 35.0
			_regen(delta)
			if dist_to_player() < DETECT_RANGE and _player_attackable():
				_enter_alert()
				alert_pack()
		W.ALERT:
			if st_t <= 0.0:
				st = W.CHASE
		W.CHASE:
			if global_position.distance_to(anchor) > LEASH or not _player_attackable():
				st = W.RETURN
			elif dist_to_player() <= LUNGE_RANGE:
				st = W.CROUCH
				st_t = CROUCH_TIME
				lunge_dir = dir_to_player()
			else:
				v = nav_dir(player().global_position) * speed
		W.CROUCH:
			lunge_dir = dir_to_player()
			if st_t <= 0.0:
				st = W.LUNGE
				st_t = LUNGE_TIME
				set_hitbox(true)
		W.LUNGE:
			v = lunge_dir * LUNGE_SPEED
			poll_hitbox(damage)
			if st_t <= 0.0:
				set_hitbox(false)
				st = W.RECOVER
				st_t = LUNGE_RECOVER
		W.RECOVER:
			if st_t <= 0.0:
				st = W.CHASE
		W.RETURN:
			v = nav_dir(anchor) * 70.0
			_regen(delta)
			if global_position.distance_to(anchor) < 20.0:
				st = W.PATROL
			elif dist_to_player() < DETECT_RANGE * 0.7 and _player_attackable() and global_position.distance_to(anchor) < LEASH * 0.8:
				_enter_alert()
	if is_rooted() and st != W.FLEE:
		v = Vector2.ZERO
	velocity = v + knock
	if abs(velocity.x) > 5:
		face = sign(velocity.x)
		run_t += delta * (velocity.length() / 10.0)
	move_and_slide()
	_update_sprite()


func _player_attackable() -> bool:
	var p = player()
	return p != null and not p.is_dead() and not preload("res://scripts/world.gd").VILLAGE.has_point(p.global_position)


## Hồi máu dưới ánh mặt trời (bị Phong Ấn ngăn lại)
func _regen(delta: float) -> void:
	if sealed_timer > 0.0 or hp >= max_hp:
		return
	hp = min(max_hp, hp + 4.0 * delta)


func on_damaged(_kind: String) -> void:
	hurt_t = 0.15


func _update_sprite() -> void:
	sprite.modulate = Color(1, 1, 1, fade)
	if flash > 0.0:
		sprite.modulate = Color(2.5, 2.5, 2.5, fade)
	A8.legacy(sprite)
	sprite.flip_h = face < 0.0
	if velocity.length() > 3.0:
		_a8dir = A8.dir8(velocity, _a8dir)
	if A8.has(sprite) and not dead and hurt_t <= 0.0 and stun_timer <= 0.0 and st in [W.CHASE, W.RETURN, W.FLEE, W.RECOVER, W.PATROL]:
		var mv := velocity.length() >= 3.0 and not is_rooted()
		A8.play(sprite, mv, _a8dir, 1.8 if st in [W.CHASE, W.RETURN, W.FLEE] else 1.0)
	elif dead and st == W.FLEE:
		SU.play(sprite, "vanish")
	elif hurt_t > 0.0 or stun_timer > 0.0:
		SU.play(sprite, "hurt")
	else:
		match st:
			W.ALERT:
				SU.play(sprite, "howl")
			W.CHASE, W.RETURN:
				SU.play(sprite, "run")
			W.CROUCH:
				SU.play(sprite, "crouch")
			W.LUNGE:
				SU.play(sprite, "lunge")
			W.RECOVER:
				SU.play(sprite, "idle")
			W.FLEE:
				SU.play(sprite, "flee")
			_:
				if velocity.length() < 3.0 or is_rooted():
					SU.play(sprite, "idle")
				elif abs(velocity.y) > abs(velocity.x) * 1.5 and velocity.y > 0:
					SU.play(sprite, "walk_down")
				else:
					SU.play(sprite, "walk")
	overlay.queue_redraw()


func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, Vector2(1, 0.5))
	draw_circle(Vector2(0, -2), 12, Color(0, 0, 0, 0.25 * fade))
	draw_set_transform(Vector2.ZERO)


func _draw_overlay() -> void:
	overlay.modulate.a = fade
	if st == W.ALERT:
		overlay.draw_rect(Rect2(-1, -36, 3, 7), Color(1, 0.9, 0.2))
		overlay.draw_rect(Rect2(-1, -27, 3, 2), Color(1, 0.9, 0.2))
	if show_hp_timer > 0.0 and not dead:
		overlay.draw_rect(Rect2(-8, -30, 16, 2), Color(0, 0, 0, 0.7))
		overlay.draw_rect(Rect2(-8, -30, 16 * clampf(hp / max_hp, 0.0, 1.0), 2), Color(0.9, 0.25, 0.2))
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		overlay.draw_arc(Vector2(0, -10), radius + 8, t, t + 4.5, 10, Color(1, 0.4, 0.3, 0.9), 1)
		overlay.draw_rect(Rect2(-2, -32, 4, 5), Color("#f2e6b8"))
