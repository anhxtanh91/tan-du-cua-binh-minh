extends Node2D
## Bụi cỏ/bụi cây chém được: trúng kiếm (hoặc sóng kiếm) thì lá văng tung tóe rồi biến mất.

const L := preload("res://scripts/layers.gd")
const PROP := preload("res://scripts/prop.gd")

var kind := "bush"
var leaf_colors := [Color("#3a7a36"), Color("#5fa54a"), Color("#2c5e2c"), Color("#8cc860")]
var is_night_creature := false
var solid := true
var _broken := false


func _ready() -> void:
	var p: Node2D = PROP.new()
	p.kind = kind
	add_child(p)
	var hb := Area2D.new()
	hb.collision_layer = L.BREAKABLE
	hb.collision_mask = 0
	hb.monitoring = false
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 9
	cs.shape = c
	cs.position = Vector2(0, -8)
	hb.add_child(cs)
	hb.set_meta("owner_entity", self)
	add_child(hb)
	if solid:
		var body := StaticBody2D.new()
		var bs := CollisionShape2D.new()
		var r := RectangleShape2D.new()
		r.size = Vector2(18, 6)
		bs.shape = r
		bs.position = Vector2(0, -3)
		body.add_child(bs)
		add_child(body)


func take_damage(_dmg: float, _from: Vector2, _type: String) -> bool:
	if _broken:
		return false
	_broken = true
	_burst()
	queue_free()
	return false


func apply_knockback(_v: Vector2) -> void:
	pass


func seal(_t: float) -> void:
	pass


func _burst() -> void:
	var parent := get_parent()
	for k in 2:
		var ps := CPUParticles2D.new()
		ps.position = position + Vector2(0, -8)
		ps.one_shot = true
		ps.emitting = true
		ps.amount = 18
		ps.lifetime = 0.9
		ps.explosiveness = 0.95
		ps.direction = Vector2(0, -1)
		ps.spread = 180.0
		ps.initial_velocity_min = 40.0
		ps.initial_velocity_max = 110.0
		ps.gravity = Vector2(0, 220)
		ps.damping_min = 20.0
		ps.damping_max = 60.0
		ps.angular_velocity_min = -360.0
		ps.angular_velocity_max = 360.0
		ps.scale_amount_min = 1.0
		ps.scale_amount_max = 2.0
		ps.color = leaf_colors[(k * 2) % leaf_colors.size()]
		var g := Gradient.new()
		g.set_color(0, leaf_colors[k])
		g.set_color(1, Color(leaf_colors[k + 1], 0.0))
		ps.color_ramp = g
		parent.add_child(ps)
		ps.finished.connect(ps.queue_free)
