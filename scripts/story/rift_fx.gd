extends Node2D
## Vết Nứt Balance đang tách ra ở sân đá Prologue: đường nứt răng cưa, lòng tối, viền phát sáng trắng–tím.

var origin := Vector2.ZERO
var width := 6.0
var a_rel := Vector2(30, 60)
var b_rel := Vector2(560, 330)
var _pts: PackedVector2Array
var _t := 0.0


func _ready() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 500
	var a := origin + a_rel
	var b := origin + b_rel
	for i in range(26):
		var t := i / 25.0
		var p := a.lerp(b, t) + Vector2(rng.randf_range(-10, 10), rng.randf_range(-10, 10))
		_pts.append(p)


func points() -> PackedVector2Array:
	return _pts


## Khe nứt lan rộng thêm một chút (kèm tiếng rít)
func grow(dw: float) -> void:
	var tw := create_tween()
	tw.tween_property(self, "width", width + dw, 0.8).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)


func widen() -> void:
	var tw := create_tween()
	tw.tween_property(self, "width", maxf(width, 12.0) + 22.0, 1.6).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)


func _process(delta: float) -> void:
	_t += delta
	queue_redraw()


func _draw() -> void:
	var glow := Color(0.85, 0.75, 1.0, 0.35 + 0.15 * sin(_t * 3.0))
	for i in range(_pts.size() - 1):
		var k := sin(float(i) / (_pts.size() - 1) * PI)
		var w := width * (0.3 + 0.7 * k)
		draw_line(_pts[i], _pts[i + 1], glow, w + 6.0)
	for i in range(_pts.size() - 1):
		var k := sin(float(i) / (_pts.size() - 1) * PI)
		var w := width * (0.3 + 0.7 * k)
		draw_line(_pts[i], _pts[i + 1], Color(0.04, 0.01, 0.06), w)
