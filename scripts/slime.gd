extends "res://scripts/enemy_base.gd"
## Slime Đầm Lầy — sống quanh ao, cả ngày lẫn đêm.
## Wander (nhảy lăn tăn quanh ao) -> Chase (nhảy theo Kael) -> Windup 0.3s -> Leap 0.4s (hitbox bật) -> Land/Recover.
## Ban ngày rơi Tinh Thể, ban đêm rơi Tro (phục vụ nhiệm vụ của Garan).

const A8 := preload("res://scripts/anim8.gd")
var _a8dir := "s"
const SU := preload("res://scripts/sprite_util.gd")
const DIR := "res://assets/slime"

enum S { WANDER, CHASE, WINDUP, LEAP, LAND }

const DETECT := 80.0
const LEASH := 230.0
const ATTACK_RANGE := 34.0
const WINDUP_T := 0.3
const LEAP_T := 0.4
const LAND_T := 0.55
const LEAP_SPEED := 140.0

var anchor := Vector2.ZERO
var st: S = S.WANDER
var st_t := 0.0
var wander_target := Vector2.ZERO
var leap_dir := Vector2.RIGHT
var facing := Vector2.DOWN
var hurt_t := 0.0
var hop_t := 0.0
var sprite: AnimatedSprite2D
var overlay: Node2D


static func _rows(r: int, cols: int) -> Array:
	var out := []
	for c in range(cols):
		out.append(r * 7 + c)
	return out


func _ready() -> void:
	max_hp = 35.0
	hp = max_hp
	damage = 8.0
	speed = 48.0
	death_fade = 0.6
	_setup_body(6.0)
	_setup_nav()
	wander_target = anchor
	var anims := {}
	var dirs := ["d", "s", "u"]
	for i in range(3):
		anims["idle_" + dirs[i]] = [_rows(i, 4), 6, true]
		anims["move_" + dirs[i]] = [_rows(3 + i, 6), 10, true]
		anims["windup_" + dirs[i]] = [_rows(6 + i, 2), 7, false]
		anims["leap_" + dirs[i]] = [[(6 + i) * 7 + 2, (6 + i) * 7 + 3, (6 + i) * 7 + 4], 8, false]
		anims["land_" + dirs[i]] = [[(6 + i) * 7 + 5, (6 + i) * 7 + 6], 6, false]
		anims["hurt_" + dirs[i]] = [_rows(9 + i, 3), 14, false]
	anims["die"] = [_rows(12, 5), 9, false]
	sprite = SU.make_sprite(DIR, anims, Vector2(-16, -23))
	A8.attach(sprite, "slime")
	add_child(sprite)
	overlay = Node2D.new()
	overlay.z_index = 1
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)


func _physics_process(delta: float) -> void:
	tick_common(delta)
	st_t -= delta
	hurt_t = max(0.0, hurt_t - delta)
	loot_kind = "ash" if GS.is_night else "crystal"
	loot_amount = Vector2i(1, 1)
	if dead:
		_update_sprite()
		return
	var v := Vector2.ZERO
	hop_t += delta
	var hop := 0.25 + 0.75 * maxf(0.0, sin(hop_t * TAU * 1.6))  # di chuyển theo nhịp nhảy
	match st:
		S.WANDER:
			if global_position.distance_to(wander_target) < 5.0 or st_t < -3.0:
				var a := randf() * TAU
				wander_target = anchor + Vector2(cos(a) * randf_range(112, 150), sin(a) * randf_range(68, 92))
				st_t = randf_range(0.0, 1.5)
			if st_t <= 0.0:
				v = nav_dir(wander_target) * 22.0 * hop
			if dist_to_player() < DETECT and _player_ok():
				st = S.CHASE
		S.CHASE:
			if global_position.distance_to(anchor) > LEASH or not _player_ok():
				st = S.WANDER
				wander_target = anchor + Vector2(randf_range(-120, 120), 80)
			elif dist_to_player() <= ATTACK_RANGE:
				st = S.WINDUP
				st_t = WINDUP_T
				leap_dir = dir_to_player()
			else:
				v = nav_dir(player().global_position) * speed * hop
		S.WINDUP:
			leap_dir = dir_to_player()
			if st_t <= 0.0:
				st = S.LEAP
				st_t = LEAP_T
				set_hitbox(true)
		S.LEAP:
			v = leap_dir * LEAP_SPEED
			poll_hitbox(damage)
			if st_t <= 0.0:
				set_hitbox(false)
				st = S.LAND
				st_t = LAND_T
		S.LAND:
			if st_t <= 0.0:
				st = S.CHASE
	if is_rooted():
		v = Vector2.ZERO
	velocity = v + knock
	if velocity.length() > 4.0:
		facing = velocity.normalized()
	move_and_slide()
	_update_sprite()


func _player_ok() -> bool:
	var p = player()
	return p != null and not p.is_dead() and not preload("res://scripts/world.gd").VILLAGE.has_point(p.global_position)


func interrupt() -> void:
	super.interrupt()
	if st == S.WINDUP or st == S.LEAP:
		st = S.LAND
		st_t = LAND_T


func on_damaged(_kind: String) -> void:
	hurt_t = 0.2


func _dir_suffix() -> String:
	if abs(facing.x) > abs(facing.y) * 0.8:
		return "s"
	return "d" if facing.y > 0.0 else "u"


func _update_sprite() -> void:
	var tint := Color(0.75, 0.7, 1.0) if GS.is_night else Color(1, 1, 1)
	sprite.modulate = Color(2.5, 2.5, 2.5, fade) if flash > 0.0 else Color(tint.r, tint.g, tint.b, fade)
	sprite.flip_h = facing.x < 0.0 and _dir_suffix() == "s"
	var d := _dir_suffix()
	if dead:
		A8.legacy(sprite)
		SU.play(sprite, "die")
	elif hurt_t > 0.0 or stun_timer > 0.0:
		A8.legacy(sprite)
		SU.play(sprite, "hurt_" + d)
	else:
		match st:
			S.WINDUP:
				A8.legacy(sprite)
				SU.play(sprite, "windup_" + d)
			S.LEAP:
				A8.legacy(sprite)
				SU.play(sprite, "leap_" + d)
			S.LAND:
				A8.legacy(sprite)
				SU.play(sprite, "land_" + d)
			_:
				if A8.has(sprite):
					if velocity.length() > 3.0:
						_a8dir = A8.dir8(velocity, _a8dir)
					A8.play(sprite, velocity.length() > 3.0, _a8dir)
				else:
					SU.play(sprite, "move_" + d if velocity.length() > 3.0 else "idle_" + d)
	overlay.queue_redraw()


func _draw_overlay() -> void:
	overlay.modulate.a = fade
	if show_hp_timer > 0.0 and not dead:
		overlay.draw_rect(Rect2(-7, -22, 14, 2), Color(0, 0, 0, 0.7))
		overlay.draw_rect(Rect2(-7, -22, 14 * clampf(hp / max_hp, 0.0, 1.0), 2), Color(0.9, 0.25, 0.2))
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		overlay.draw_arc(Vector2(0, -6), radius + 4, t, t + 4.5, 10, Color(1, 0.4, 0.3, 0.9), 1)
