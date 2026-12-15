extends Area2D
## Nhát Chém Tàn Dư: sóng kiếm tầm trung, xuyên mục tiêu.
## Ban ngày: thêm sát thương lửa. Ban đêm: để lại vệt sáng (3s) làm lộ quái tàng hình.

const L := preload("res://scripts/layers.gd")
const ZONE := preload("res://scripts/light_zone.gd")

var direction := Vector2.RIGHT
var damage := 20.0
var fire := false
var night_trail := false
var trail_life := 3.0
var speed := 240.0
var max_dist := 140.0
var _travelled := 0.0
var _since_trail := 999.0
var _hit: Array = []


func _ready() -> void:
	collision_layer = 0
	collision_mask = L.ENEMY_HURTBOX | L.BREAKABLE
	monitorable = false
	var cs := CollisionShape2D.new()
	var r := RectangleShape2D.new()
	r.size = Vector2(10, 22)
	cs.shape = r
	add_child(cs)
	# Bản thân sóng kiếm cũng là nguồn sáng (LightSource) -> soi lộ Bóng Ma
	var la := Area2D.new()
	la.collision_layer = L.LIGHT_SOURCE
	la.collision_mask = 0
	la.monitoring = false
	var ls := CollisionShape2D.new()
	var lc := CircleShape2D.new()
	lc.radius = 20
	ls.shape = lc
	la.add_child(ls)
	add_child(la)
	rotation = direction.angle()
	z_index = 5


func _physics_process(delta: float) -> void:
	var step := speed * delta
	position += direction * step
	_travelled += step
	_since_trail += step
	if night_trail and _since_trail >= 22.0:
		_since_trail = 0.0
		var z: Node2D = ZONE.new()
		z.position = position + Vector2(0, 6)
		z.radius = 30.0
		z.lifetime = trail_life
		z.color = Color(1.0, 0.92, 0.65)
		z.energy = 0.9
		get_parent().add_child(z)
	for a in get_overlapping_areas():
		var e = a.get_meta("owner_entity", null)
		if e == null or not is_instance_valid(e) or e in _hit:
			continue
		_hit.append(e)
		var dmg := damage + (8.0 if fire else 0.0)
		# sóng kiếm là ánh sáng: chạm được cả quái tàng hình
		e.take_damage(dmg, global_position - direction * 10.0, "fire" if fire else "light")
	queue_redraw()
	if _travelled >= max_dist:
		queue_free()


func _draw() -> void:
	var k := 1.0 - _travelled / max_dist
	var c := Color(1, 0.55, 0.2, 0.9 * k + 0.1) if fire else Color(1, 0.95, 0.7, 0.9 * k + 0.1)
	draw_arc(Vector2(-6, 0), 12, -1.1, 1.1, 10, c, 3)
	draw_arc(Vector2(-10, 0), 12, -0.9, 0.9, 10, Color(c, c.a * 0.5), 2)
