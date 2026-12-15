extends "res://scripts/enemy_base.gd"
## Mini-boss đêm: Kỵ Sĩ Hư Không. Xuất hiện ở khoảng rừng trống từ 19:30 đến bình minh.
## Đòn: Chém quạt (parry được), Lao kích (né bằng dash), Phân Thân (niệm 1.6s -> gọi 2 Bóng Ma; Ấn Chú Phong Ấn ngắt được).
## Dưới 50% máu: nhanh hơn, phân thân thường xuyên hơn.

enum B { IDLE, CHASE, SLASH_WINDUP, SLASH, CHARGE_WINDUP, CHARGE, SUMMON, RECOVER, RETURN, ENRAGE }

const GHOST := preload("res://scripts/ghost.gd")
const SU := preload("res://scripts/sprite_util.gd")

var arena_center := Vector2.ZERO
var arena_radius := 100.0
var st: B = B.IDLE
var st_t := 0.0
var atk_dir := Vector2.RIGHT
var summon_cd := 8.0
var charge_cd := 3.0
var face := 1.0
var _t := 0.0
var engaged := false
var enraged := false
var after_charge := false
var hurt_t := 0.0
var sprite: AnimatedSprite2D
var overlay: Node2D


func _ready() -> void:
	max_hp = 450.0
	hp = max_hp
	damage = 30.0
	speed = 62.0
	is_night_creature = true
	loot_kind = "ash"
	loot_amount = Vector2i(5, 6)
	death_fade = 1.4
	_setup_body(10.0)
	sprite = SU.make_sprite("res://assets/boss", {
		"idle": [[1, 2], 2, true],
		"march": [[3, 4, 5, 4], 5, true],
		"summon": [[6], 1, true],
		"slash_windup": [[7, 8], 4, false],
		"slash": [[11, 12], 10, false],
		"recover": [[12], 1, true],
		"charge_windup": [[13], 1, true],
		"charge": [[14, 15], 10, true],
		"slam": [[16, 17], 6, false],
		"guard": [[18], 1, true],
		"hurt": [[19], 1, true],
		"enrage": [[20, 21], 4, true],
		"death": [[22, 23, 24], 2.5, false],
	}, Vector2(-28, -47))
	add_child(sprite)
	overlay = Node2D.new()
	overlay.z_index = 1
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)
	add_to_group("boss")
	_setup_nav()
	GS.phase_changed.connect(func(night):
		if not night and not dead:
			GS.hud.toast("Kỵ Sĩ Hư Không tan vào ánh bình minh... Hắn sẽ trở lại đêm sau.")
			despawn(1.5))


func on_damaged(_kind: String) -> void:
	hurt_t = 0.12


func phase2() -> bool:
	return hp < max_hp * 0.5


func interrupt() -> void:
	super.interrupt()
	hitbox.position = Vector2.ZERO
	if st == B.SUMMON:
		GS.hud.toast("Phong Ấn đã ngắt nghi thức Phân Thân!")
		st = B.RECOVER
		st_t = 1.2
		summon_cd = 10.0
	elif st in [B.SLASH_WINDUP, B.CHARGE_WINDUP, B.CHARGE, B.SLASH]:
		st = B.RECOVER
		st_t = 0.8


func on_died() -> void:
	GS.boss_defeated = true
	GS.add_item("crown", 1)
	GS.hud.toast("Kỵ Sĩ Hư Không đã bị đánh bại! Nhận Mảnh Vương Miện Ma Vương.")
	GS.objectives_changed.emit()


func _physics_process(delta: float) -> void:
	tick_common(delta)
	_t += delta
	st_t -= delta
	summon_cd -= delta
	charge_cd -= delta
	hurt_t = max(0.0, hurt_t - delta)
	if dead:
		_update_sprite()
		return
	if phase2() and not enraged:
		enraged = true
		set_hitbox(false)
		hitbox.position = Vector2.ZERO
		st = B.ENRAGE
		st_t = 1.2
		GS.hud.toast("Kỵ Sĩ Hư Không nổi cuồng nộ! Ám Khí bùng lên!")
	var p = player()
	var pd := dist_to_player()
	var player_in_arena: bool = p != null and not p.is_dead() and p.global_position.distance_to(arena_center) < arena_radius + 60
	var spd := speed * (1.35 if phase2() else 1.0)
	var v := Vector2.ZERO
	match st:
		B.IDLE:
			if player_in_arena:
				if not engaged:
					engaged = true
					GS.hud.toast("Kỵ Sĩ Hư Không: \"Kẻ đã giết Ngài... ngươi dám quay lại?\"")
				st = B.CHASE
		B.CHASE:
			if not player_in_arena:
				st = B.RETURN
			elif summon_cd <= 0.0 and hp < max_hp * 0.85:
				st = B.SUMMON
				st_t = 1.6
			elif charge_cd <= 0.0 and pd > 50.0 and pd < 150.0:
				st = B.CHARGE_WINDUP
				st_t = 0.7 if not phase2() else 0.5
				atk_dir = dir_to_player()
			elif pd < 30.0:
				st = B.SLASH_WINDUP
				st_t = 0.55 if not phase2() else 0.4
				atk_dir = dir_to_player()
			else:
				v = nav_dir(p.global_position) * spd
		B.SLASH_WINDUP:
			atk_dir = atk_dir.lerp(dir_to_player(), 0.05).normalized()
			if st_t <= 0.0:
				st = B.SLASH
				st_t = 0.15
				hitbox.position = atk_dir * 14.0
				set_hitbox(true)
		B.SLASH:
			v = atk_dir * 60.0
			poll_hitbox(damage)
			if st_t <= 0.0:
				set_hitbox(false)
				hitbox.position = Vector2.ZERO
				st = B.RECOVER
				st_t = 0.6 if not phase2() else 0.4
		B.CHARGE_WINDUP:
			if st_t <= 0.0:
				st = B.CHARGE
				st_t = 0.5
				set_hitbox(true)
		B.CHARGE:
			v = atk_dir * 260.0
			poll_hitbox(damage + 5.0)
			if st_t <= 0.0:
				set_hitbox(false)
				st = B.RECOVER
				st_t = 0.8
				after_charge = true
				charge_cd = 5.0 if not phase2() else 3.5
		B.SUMMON:
			if st_t <= 0.0:
				_summon()
				st = B.RECOVER
				st_t = 0.6
				summon_cd = 14.0 if not phase2() else 9.0
		B.RECOVER:
			if st_t <= 0.0:
				st = B.CHASE
				after_charge = false
		B.ENRAGE:
			if st_t <= 0.0:
				st = B.CHASE
		B.RETURN:
			v = nav_dir(arena_center) * spd
			hp = min(max_hp, hp + 20.0 * delta)
			if global_position.distance_to(arena_center) < 12.0:
				st = B.IDLE
			elif player_in_arena:
				st = B.CHASE
	if is_rooted():
		v = Vector2.ZERO
	velocity = v + knock * 0.4
	if abs(velocity.x) > 3:
		face = sign(velocity.x)
	move_and_slide()
	_update_sprite()


func _summon() -> void:
	GS.hud.toast("Kỵ Sĩ Hư Không phân thân thành Bóng Ma!")
	for i in range(2):
		var g: Node2D = GHOST.new()
		g.summoned = true
		g.position = global_position + Vector2(-24 + 48 * i, -10)
		get_parent().add_child(g)


func _update_sprite() -> void:
	sprite.modulate = Color(2.2, 2.2, 2.2, fade) if flash > 0.0 else Color(1, 1, 1, fade)
	if st in [B.SLASH_WINDUP, B.SLASH, B.CHARGE_WINDUP, B.CHARGE]:
		if abs(atk_dir.x) > 0.1:
			sprite.flip_h = atk_dir.x < 0.0
	else:
		sprite.flip_h = face < 0.0
	if dead:
		SU.play(sprite, "death")
	elif stun_timer > 0.0 or hurt_t > 0.0:
		SU.play(sprite, "hurt")
	elif sealed_timer > 0.0:
		SU.play(sprite, "guard")
	else:
		match st:
			B.ENRAGE:
				SU.play(sprite, "enrage")
			B.SUMMON:
				SU.play(sprite, "summon")
			B.SLASH_WINDUP:
				SU.play(sprite, "slash_windup")
			B.SLASH:
				SU.play(sprite, "slash")
			B.CHARGE_WINDUP:
				SU.play(sprite, "charge_windup")
			B.CHARGE:
				SU.play(sprite, "charge")
			B.RECOVER:
				SU.play(sprite, "slam" if after_charge else "recover")
			B.CHASE, B.RETURN:
				SU.play(sprite, "march" if velocity.length() > 5.0 else "idle")
			_:
				SU.play(sprite, "idle")
	overlay.queue_redraw()


func _draw() -> void:
	draw_set_transform(Vector2.ZERO, 0, Vector2(1, 0.45))
	draw_circle(Vector2(0, -2), 16, Color(0, 0, 0, 0.35 * fade))
	draw_set_transform(Vector2.ZERO)


func _draw_overlay() -> void:
	if dead:
		return
	var pulse := 0.5 + 0.5 * sin(_t * 4.0)
	var c := Vector2(0, -16)
	match st:
		B.SLASH_WINDUP:
			overlay.draw_arc(c + atk_dir * 14, 18, atk_dir.angle() - 1.2, atk_dir.angle() + 1.2, 12, Color(1, 0.3, 0.3, 0.55), 1)
		B.CHARGE_WINDUP:
			overlay.draw_line(Vector2(0, -6), Vector2(0, -6) + atk_dir * 120, Color(1, 0.3, 0.3, 0.35 + 0.3 * pulse), 2)
		B.SUMMON:
			overlay.draw_arc(Vector2(0, -4), 22, _t * 3, _t * 3 + TAU * (1.0 - st_t / 1.6), 20, Color(0.7, 0.3, 1.0, 0.9), 2)
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		overlay.draw_arc(Vector2(0, -16), radius + 12, t, t + 4.5, 12, Color(1, 0.4, 0.3, 0.9), 1)
