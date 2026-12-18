extends Node2D
## Dây cờ đuôi nheo căng giữa hai cột, lay nhẹ trong gió.

var a := Vector2.ZERO        # đầu dây (toạ độ local)
var b := Vector2(80, 0)
var pole_h := 34.0
var colors := [Color("#c8423a"), Color("#e8b84a"), Color("#4a7cc8"), Color("#5aa05a"), Color("#e8e0d0")]
var _t := 0.0


func _ready() -> void:
	z_index = 2


func _process(delta: float) -> void:
	_t += delta
	queue_redraw()


func _draw() -> void:
	for p in [a, b]:
		draw_rect(Rect2(p.x - 1.5, p.y - pole_h, 3, pole_h), Color("#5a3d25"))
		draw_rect(Rect2(p.x - 1.5, p.y - pole_h, 1, pole_h), Color("#8b6a45"))
		draw_rect(Rect2(p.x - 2.5, p.y - pole_h - 2, 5, 2), Color("#3b2a1c"))
	var top_a := a + Vector2(0, -pole_h + 2)
	var top_b := b + Vector2(0, -pole_h + 2)
	var n := int(top_a.distance_to(top_b) / 7.0)
	var sag := 7.0 + sin(_t * 1.3) * 1.0
	var prev := top_a
	for i in range(1, n + 1):
		var t := float(i) / n
		var p := top_a.lerp(top_b, t) + Vector2(0, sin(t * PI) * sag)
		draw_line(prev, p, Color("#3b2a1c"), 1.0)
		if i < n:
			var sway := sin(_t * 3.0 + i * 0.8) * 1.2
			var tri := PackedVector2Array([p + Vector2(-2.5, 0), p + Vector2(2.5, 0), p + Vector2(sway, 6)])
			draw_colored_polygon(tri, colors[i % colors.size()])
		prev = p
