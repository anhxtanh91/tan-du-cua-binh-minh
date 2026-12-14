extends Area2D
## Ấn Chú Phong Ấn: bùa trói chân mục tiêu đầu tiên, ngắt chiêu hồi máu / phân thân.

const L := preload("res://scripts/layers.gd")

var direction := Vector2.RIGHT
var root_time := 2.5
var speed := 210.0
var max_dist := 170.0
var _travelled := 0.0
var _t := 0.0


func _ready() -> void:
	collision_layer = 0
	collision_mask = L.ENEMY_HURTBOX
	monitorable = false
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 5
	cs.shape = c
	add_child(cs)
	z_index = 5


func _physics_process(delta: float) -> void:
	_t += delta
	var step := speed * delta
	position += direction * step
	_travelled += step
	for a in get_overlapping_areas():
		var e = a.get_meta("owner_entity", null)
		if e == null or not is_instance_valid(e):
			continue
		e.take_damage(5.0, global_position, "seal")
		e.seal(root_time)
		queue_free()
		return
	queue_redraw()
	if _travelled >= max_dist:
		queue_free()


func _draw() -> void:
	draw_set_transform(Vector2.ZERO, _t * 8.0)
	draw_rect(Rect2(-4, -5, 8, 10), Color("#f2e6b8"))
	draw_rect(Rect2(-2, -3, 4, 1), Color("#b02a2a"))
	draw_rect(Rect2(-1, -2, 2, 4), Color("#b02a2a"))
	draw_set_transform(Vector2.ZERO)
	draw_arc(Vector2.ZERO, 7, 0, TAU, 12, Color(1, 0.4, 0.3, 0.6), 1)
