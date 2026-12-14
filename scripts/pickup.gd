extends Node2D
## Vật phẩm rơi: tự hút về phía Kael khi đến gần.

var kind := "crystal"
var _t := 0.0
var _vel := Vector2.ZERO

const CRYSTAL_TEX := preload("res://assets/icons/crystal.png")
const ASH_TEX := preload("res://assets/icons/ash.png")
const NAMES := {"crystal": "Mảnh Pha Lê", "ash": "Tro Hư Không", "crown": "Mảnh Vương Miện"}


func _ready() -> void:
	_vel = Vector2(randf_range(-30, 30), randf_range(-50, -20))


func _process(delta: float) -> void:
	_t += delta
	_vel = _vel.move_toward(Vector2.ZERO, 120 * delta)
	position += _vel * delta
	var p = GS.player
	if p != null and _t > 0.4:
		var d: float = p.global_position.distance_to(global_position)
		if d < 50:
			position = position.move_toward(p.global_position + Vector2(0, -6), (220 - d * 2) * delta)
		if d < 8:
			GS.add_item(kind, 1)
			preload("res://scripts/fx.gd").spawn_text(get_parent(), global_position + Vector2(0, -10), "+1 " + NAMES[kind], Color(0.8, 1, 0.9))
			queue_free()
	if _t > 60.0:
		queue_free()
	queue_redraw()


func _draw() -> void:
	var bob := sin(_t * 5.0) * 1.5
	match kind:
		"crystal":
			draw_texture(CRYSTAL_TEX, Vector2(-5, -12 + bob))
		"ash":
			draw_texture(ASH_TEX, Vector2(-7, -8 + bob))
		"crown":
			draw_rect(Rect2(-4, -6 + bob, 8, 4), Color("#d8a83a"))
			draw_rect(Rect2(-4, -8 + bob, 2, 2), Color("#d8a83a"))
			draw_rect(Rect2(2, -8 + bob, 2, 2), Color("#d8a83a"))
			draw_rect(Rect2(-1, -5 + bob, 2, 2), Color("#c02040"))
