extends "res://scripts/enemy_base.gd"
## Quỷ Tro (Ash-Thrall) và Quỷ Khiên Sắt (Cinder-Guard) của Prologue; cũng dùng làm quái san hô (Chương 2).
## kind = "thrall": lao lên từ mép khe nứt, vồ nhanh (dạy Combo + Dash).
## kind = "guard":  giơ khiên chặn mọi đòn chém trực diện; ra đòn nặng có báo trước, Parry trúng thì PHÁ THẾ 3s.
## kind = "coral":  quái san hô ở xác tàu (dùng hình slime nhuộm màu san hô).

const A8 := preload("res://scripts/anim8.gd")
var _a8dir := "s"
const SU := preload("res://scripts/sprite_util.gd")

enum T { CHASE, WINDUP, STRIKE, RECOVER }

var kind := "thrall"
var aquatic := false
var st: T = T.CHASE
var st_t := 0.0
var guard_broken := 0.0
var strike_dir := Vector2.RIGHT
var sprite: AnimatedSprite2D
var face := 1.0
var _t := 0.0
var hurt_t := 0.0
var aggro_range := 400.0


func _ready() -> void:
	match kind:
		"guard":
			max_hp = 90.0
			damage = 14.0
			speed = 38.0
			loot_amount = Vector2i(0, 0)
			_setup_body(9.0)
			sprite = SU.make_sprite("res://assets/boss", {
				"idle": [[1, 2], 2, true], "walk": [[3, 4, 5, 4], 5, true], "guard": [[19], 1, true],
				"windup": [[7, 8], 3, false], "strike": [[11, 12], 10, false], "stun": [[22], 1, true]}, Vector2(-28, -47))
			sprite.scale = Vector2(0.78, 0.78)
			sprite.position = Vector2(6, 10)
			sprite.modulate = Color(1.0, 0.62, 0.45)
		"coral":
			max_hp = 34.0
			damage = 9.0
			speed = 46.0
			aquatic = true
			loot_amount = Vector2i(0, 1)
			_setup_body(6.0)
			sprite = SU.make_sprite("res://assets/slime", {
				"idle": [[0, 1, 2, 3], 6, true], "walk": [[21, 22, 23, 24, 25, 26], 10, true], "windup": [[42, 43], 7, false],
				"strike": [[44, 45, 46], 8, false], "stun": [[63], 1, true]}, Vector2(-16, -23))
			sprite.modulate = Color(1.0, 0.55, 0.5)
		_:
			max_hp = 36.0
			damage = 8.0
			speed = 72.0
			loot_amount = Vector2i(0, 0)
			_setup_body(7.0)
			sprite = SU.make_sprite("res://assets/monsters", {
				"idle": [[13, 14, 15, 14], 5, true], "walk": [[13, 14, 15, 14], 7, true], "windup": [[18], 1, true],
				"strike": [[19, 20], 10, false], "stun": [[17], 1, true]}, Vector2(-21, -30))
			sprite.modulate = Color(1.0, 0.58, 0.4)
	hp = max_hp
	A8.attach(sprite, {"guard": "iron_guard", "coral": "coral"}.get(kind, "thrall"))
	add_child(sprite)
	st_t = randf_range(0.2, 0.8)


func can_be_damaged() -> bool:
	return not dead


func take_damage(amount: float, from_pos: Vector2, k := "physical") -> bool:
	if kind == "guard" and guard_broken <= 0.0 and not dead:
		# khiên chặn đòn trực diện
		FX.spawn_text(get_parent(), global_position + Vector2(0, -34), "KHIÊN", Color(0.75, 0.8, 0.9))
		flash = 0.05
		return super.take_damage(amount * 0.1, from_pos, k)
	if kind == "guard" and guard_broken > 0.0:
		amount *= 1.5
	if aquatic and SaveManager.has_item("item_silver_hook"):
		amount *= 1.15
	return super.take_damage(amount, from_pos, k)


func on_damaged(_k: String) -> void:
	hurt_t = 0.12


## Parry trúng gọi stagger(): Quỷ Khiên Sắt bị phá thế
func stagger(t: float) -> void:
	super.stagger(t)
	if kind == "guard":
		guard_broken = 3.0
		stun_timer = maxf(stun_timer, 1.6)
		FX.spawn_text(get_parent(), global_position + Vector2(0, -40), "PHÁ THẾ!", Color(1, 0.9, 0.4))
	st = T.RECOVER
	st_t = 0.6


func interrupt() -> void:
	super.interrupt()


func _physics_process(delta: float) -> void:
	tick_common(delta)
	_t += delta
	st_t -= delta
	guard_broken = maxf(0.0, guard_broken - delta)
	hurt_t = maxf(0.0, hurt_t - delta)
	if dead:
		modulate.a = fade
		return
	var p = player()
	var v := Vector2.ZERO
	var pd := dist_to_player()
	var reach := 26.0 if kind == "guard" else 22.0
	if is_rooted():
		st = T.RECOVER if st != T.RECOVER else st
		set_hitbox(false)
		_anim("stun")
	elif p == null or p.is_dead() or pd > aggro_range:
		_anim("idle")
	else:
		match st:
			T.CHASE:
				var dir := dir_to_player()
				v = dir * speed
				if absf(dir.x) > 0.1:
					face = signf(dir.x)
				_anim("guard" if kind == "guard" else "walk")
				if pd < reach + 6 and st_t <= 0.0:
					st = T.WINDUP
					st_t = 0.7 if kind == "guard" else 0.38
					strike_dir = dir_to_player()
			T.WINDUP:
				_anim("windup")
				sprite.modulate.v = 1.0 + 0.6 * absf(sin(_t * 20.0))
				if st_t <= 0.0:
					st = T.STRIKE
					st_t = 0.22 if kind == "thrall" else 0.16
					hitbox.position = strike_dir * (10.0 if kind == "guard" else 6.0)
					set_hitbox(true)
			T.STRIKE:
				_anim("strike")
				if kind != "guard":
					v = strike_dir * 190.0
				poll_hitbox(damage)
				if st_t <= 0.0:
					set_hitbox(false)
					hitbox.position = Vector2.ZERO
					st = T.RECOVER
					st_t = 0.7 if kind == "guard" else 0.55
			T.RECOVER:
				_anim("idle")
				if st_t <= 0.0:
					st = T.CHASE
					st_t = randf_range(0.3, 0.9)
	if st != T.WINDUP:
		sprite.modulate.v = 1.0
	velocity = v + knock
	if v.length() > 3.0:
		_a8dir = A8.dir8(v, _a8dir)
	move_and_slide()
	sprite.flip_h = face < 0.0
	modulate = Color(1, 1, 1, fade)
	if flash > 0.0 or hurt_t > 0.0:
		modulate = Color(2, 2, 2, fade)
	if kind == "guard" and guard_broken > 0.0:
		modulate = modulate * Color(1.0, 1.0, 0.7)
	queue_redraw()


func _draw() -> void:
	if not dead:
		draw_circle(Vector2(0, -1), radius, Color(0, 0, 0, 0.3))
	draw_hp_bar(-radius * 2 - 26 if kind == "guard" else -radius * 2 - 20, 18.0)



func _anim(nm: String) -> void:
	if A8.has(sprite) and nm in ["idle", "walk", "guard"]:
		A8.play(sprite, nm != "idle", _a8dir)
		return
	A8.legacy(sprite)
	SU.play(sprite, nm)
