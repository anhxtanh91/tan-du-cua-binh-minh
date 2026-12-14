extends CharacterBody2D
## Lớp cơ sở cho quái: Hurtbox, Hitbox, máu, Phong Ấn (trói chân), choáng, rơi đồ, di chuyển qua NavigationAgent2D.

signal died(enemy)

const L := preload("res://scripts/layers.gd")
const FX := preload("res://scripts/fx.gd")
const PICKUP := preload("res://scripts/pickup.gd")

var max_hp := 60.0
var hp := 60.0
var damage := 15.0
var speed := 100.0
var radius := 6.0
var is_night_creature := false
var loot_kind := "crystal"
var loot_amount := Vector2i(1, 2)

var sealed_timer := 0.0
var stun_timer := 0.0
var flash := 0.0
var knock := Vector2.ZERO
var dead := false
var fade := 1.0
var death_fade := 0.4
var show_hp_timer := 0.0

var hurtbox: Area2D
var hitbox: Area2D
var agent: NavigationAgent2D
var _hitbox_used := false


func _setup_body(body_radius: float, collide_world := true) -> void:
	radius = body_radius
	add_to_group("enemies")
	collision_layer = L.ENEMY_BODY
	collision_mask = L.WORLD if collide_world else 0
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = body_radius
	cs.shape = c
	cs.position = Vector2(0, -body_radius * 0.5)
	add_child(cs)

	hurtbox = Area2D.new()
	hurtbox.name = "Hurtbox"
	hurtbox.collision_layer = L.ENEMY_HURTBOX
	hurtbox.collision_mask = 0
	hurtbox.monitoring = false
	hurtbox.set_meta("owner_entity", self)
	var hs := CollisionShape2D.new()
	var hc := CircleShape2D.new()
	hc.radius = body_radius + 3
	hs.shape = hc
	hs.position = Vector2(0, -body_radius)
	hurtbox.add_child(hs)
	add_child(hurtbox)

	hitbox = Area2D.new()
	hitbox.name = "Hitbox"
	hitbox.collision_layer = 0
	hitbox.collision_mask = L.PLAYER_HURTBOX
	hitbox.monitorable = false
	hitbox.monitoring = false
	var xs := CollisionShape2D.new()
	var xc := CircleShape2D.new()
	xc.radius = body_radius + 5
	xs.shape = xc
	xs.position = Vector2(0, -body_radius)
	hitbox.add_child(xs)
	add_child(hitbox)


func _setup_nav() -> void:
	agent = NavigationAgent2D.new()
	agent.path_desired_distance = 6.0
	agent.target_desired_distance = 6.0
	agent.radius = radius
	add_child(agent)


func player() -> Node2D:
	return GS.player


func dist_to_player() -> float:
	var p := player()
	return 1e9 if p == null else global_position.distance_to(p.global_position)


func dir_to_player() -> Vector2:
	var p := player()
	return Vector2.ZERO if p == null else (p.global_position - global_position).normalized()


## Hướng di chuyển tới target qua NavigationAgent2D (fallback: đi thẳng)
func nav_dir(target: Vector2) -> Vector2:
	if agent != null and NavigationServer2D.map_get_iteration_id(agent.get_navigation_map()) > 0:
		agent.target_position = target
		var nxt := agent.get_next_path_position()
		var d := nxt - global_position
		if d.length() > 0.5:
			return d.normalized()
	return (target - global_position).normalized()


func can_be_damaged() -> bool:
	return not dead


func take_damage(amount: float, from_pos: Vector2, kind := "physical") -> bool:
	if dead or not can_be_damaged():
		return false
	hp -= amount
	flash = 0.12
	show_hp_timer = 3.0
	var col := Color(1, 1, 1)
	if kind == "fire":
		col = Color(1, 0.6, 0.2)
	elif kind == "light":
		col = Color(1, 0.95, 0.5)
	FX.spawn_text(get_parent(), global_position + Vector2(0, -radius * 2 - 8), str(int(round(amount))), col)
	knock += (global_position - from_pos).normalized() * 50.0
	on_damaged(kind)
	if hp <= 0.0:
		die()
	return true


func on_damaged(_kind: String) -> void:
	pass


func seal(t: float) -> void:
	if dead:
		return
	sealed_timer = t
	interrupt()
	FX.spawn_text(get_parent(), global_position + Vector2(0, -radius * 2 - 14), "PHONG ẤN", Color(1, 0.5, 0.4))


func stagger(t: float) -> void:
	stun_timer = max(stun_timer, t)
	interrupt()


func apply_knockback(v: Vector2) -> void:
	knock += v


## Ngắt chiêu đang niệm (hồi máu, phân thân, vồ...). Lớp con ghi đè.
func interrupt() -> void:
	set_hitbox(false)


func set_hitbox(on: bool) -> void:
	_hitbox_used = false
	hitbox.set_deferred("monitoring", on)


## Gọi mỗi frame khi hitbox bật: đánh trúng Kael tối đa 1 lần / lần bật
func poll_hitbox(dmg: float) -> bool:
	if _hitbox_used or not hitbox.monitoring:
		return false
	for a in hitbox.get_overlapping_areas():
		if a.get_parent() == player():
			_hitbox_used = true
			player().take_hit(dmg, self)
			return true
	return false


func tick_common(delta: float) -> void:
	sealed_timer = max(0.0, sealed_timer - delta)
	stun_timer = max(0.0, stun_timer - delta)
	flash = max(0.0, flash - delta)
	show_hp_timer = max(0.0, show_hp_timer - delta)
	knock = knock.move_toward(Vector2.ZERO, 500 * delta)


func is_rooted() -> bool:
	return sealed_timer > 0.0 or stun_timer > 0.0


func die() -> void:
	if dead:
		return
	dead = true
	set_hitbox(false)
	hurtbox.set_deferred("monitorable", false)
	collision_layer = 0
	var n := randi_range(loot_amount.x, loot_amount.y)
	for i in range(n):
		var p: Node2D = PICKUP.new()
		p.kind = loot_kind
		p.position = global_position + Vector2(randf_range(-8, 8), randf_range(-8, 4))
		get_parent().call_deferred("add_child", p)
	on_died()
	died.emit(self)
	var tw := create_tween()
	tw.tween_property(self, "fade", 0.0, death_fade)
	tw.tween_callback(queue_free)


func on_died() -> void:
	pass


func despawn(duration := 0.8) -> void:
	if dead:
		return
	dead = true
	set_hitbox(false)
	hurtbox.set_deferred("monitorable", false)
	var tw := create_tween()
	tw.tween_property(self, "fade", 0.0, duration)
	tw.tween_callback(queue_free)


func draw_hp_bar(y: float, w := 16.0) -> void:
	if show_hp_timer <= 0.0 or dead:
		return
	draw_rect(Rect2(-w / 2, y, w, 2), Color(0, 0, 0, 0.7))
	draw_rect(Rect2(-w / 2, y, w * clampf(hp / max_hp, 0.0, 1.0), 2), Color(0.9, 0.25, 0.2))


func draw_seal_fx(y: float) -> void:
	if sealed_timer > 0.0:
		var t := Time.get_ticks_msec() / 150.0
		draw_arc(Vector2(0, y), radius + 4, t, t + 4.5, 10, Color(1, 0.4, 0.3, 0.9), 1)
		draw_rect(Rect2(-2, y - radius - 8, 4, 5), Color("#f2e6b8"))
