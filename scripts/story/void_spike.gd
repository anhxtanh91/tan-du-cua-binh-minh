extends Node2D
## Cột Hư Không của Malakor (pha 2).
## 1) Ấn báo trước: vòng ấn dẹt nằm sát mặt đất (phối cảnh top-down), lòng tối loang dần ra,
##    vòng sáng thu nhỏ về tâm báo nhịp nổ, các vạch ấn xoay chậm.
## 2) Nổ: chùm gai đá hư không đâm lên từ mặt đất (tối, viền sáng tím), rung rồi lún xuống tan đi.

signal erupted(at: Vector2)

const R := 17.0          # bán kính vùng sát thương (trục ngang)
const SQUASH := 0.5      # dẹt theo phối cảnh

var delay := 1.0
var _t := 0.0
var _burst_t := -1.0
var _shards: Array = []
var _mark: Node2D


func _ready() -> void:
	# lớp ấn nằm dưới mọi thứ trên sân, lớp gai được y-sort cùng nhân vật
	_mark = Node2D.new()
	_mark.z_index = -4
	_mark.z_as_relative = false
	_mark.draw.connect(_draw_mark)
	add_child(_mark)
	var rng := RandomNumberGenerator.new()
	rng.randomize()
	for i in range(7):
		var a := rng.randf_range(0, TAU)
		var rr := rng.randf_range(0.0, R * 0.75)
		_shards.append({
			"base": Vector2(cos(a) * rr, sin(a) * rr * SQUASH),
			"h": rng.randf_range(16, 34) * (1.0 - rr / (R * 1.4)),
			"w": rng.randf_range(3.5, 6.5),
			"lean": rng.randf_range(-0.35, 0.35) + (cos(a) * rr / R) * 0.3,
			"delay": rng.randf_range(0.0, 0.07),
		})
	_shards.sort_custom(func(a, b): return a["base"].y < b["base"].y)


func _process(delta: float) -> void:
	_t += delta
	# bù màu môi trường đỏ cam để tím của hư không không bị nhuộm thành hồng
	var amb: Color = GS.main.canvas_mod.color if GS.main and GS.main.canvas_mod else Color.WHITE
	var want := Color.WHITE.lerp(amb, 0.3)
	modulate = Color(want.r / maxf(amb.r, 0.15), want.g / maxf(amb.g, 0.15), want.b / maxf(amb.b, 0.15))
	if _burst_t < 0.0 and _t >= delay:
		_burst_t = 0.0
		erupted.emit(global_position)
	elif _burst_t >= 0.0:
		_burst_t += delta
		if _burst_t > 0.75:
			queue_free()
	_mark.queue_redraw()
	queue_redraw()


func _ellipse(r: float) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in range(28):
		var a := TAU * i / 28.0
		pts.append(Vector2(cos(a) * r, sin(a) * r * SQUASH))
	return pts


func _draw_mark() -> void:
	var p := clampf(_t / delay, 0.0, 1.0)
	var fade := 1.0 if _burst_t < 0.0 else clampf(1.0 - _burst_t / 0.5, 0.0, 1.0)
	# lòng tối loang dần
	_mark.draw_colored_polygon(_ellipse(R * (0.35 + 0.65 * p)), Color(0.06, 0.0, 0.1, (0.35 + 0.3 * p) * fade))
	# viền ngoài mảnh
	var outer := _ellipse(R)
	outer.append(outer[0])
	_mark.draw_polyline(outer, Color(0.78, 0.5, 1.0, 0.75 * fade), 1.0)
	if _burst_t < 0.0:
		# vòng báo nhịp thu về tâm
		var ring := _ellipse(R * (1.0 - p) + 2.0)
		ring.append(ring[0])
		_mark.draw_polyline(ring, Color(0.95, 0.8, 1.0, 0.5 + 0.5 * p), 1.0)
		# vạch ấn xoay
		for i in range(6):
			var a := TAU * i / 6.0 + _t * 1.6
			var v := Vector2(cos(a), sin(a) * SQUASH)
			_mark.draw_line(v * (R - 4.0), v * (R + 1.0), Color(0.85, 0.6, 1.0, 0.85), 1.0)


func _draw() -> void:
	if _burst_t < 0.0:
		return
	for s in _shards:
		var t: float = _burst_t - s["delay"]
		if t <= 0.0:
			continue
		# đâm lên rất nhanh, rung nhẹ, rồi lún xuống
		var grow := clampf(t / 0.07, 0.0, 1.0)
		var sink := clampf((t - 0.35) / 0.3, 0.0, 1.0)
		var h: float = s["h"] * grow * (1.0 - sink)
		if h < 1.0:
			continue
		var b: Vector2 = s["base"]
		var w: float = s["w"]
		var tip := b + Vector2(sin(s["lean"]) * h, -cos(s["lean"]) * h)
		var l := b + Vector2(-w, 0)
		var r := b + Vector2(w, 0)
		var a := 1.0 - sink * 0.6
		draw_colored_polygon(PackedVector2Array([l, tip, r]), Color(0.1, 0.02, 0.17, a))
		# mặt sáng bên phải + viền
		var mid := b + Vector2(w * 0.15, 0)
		draw_colored_polygon(PackedVector2Array([mid, tip, r]), Color(0.32, 0.12, 0.5, a))
		draw_polyline(PackedVector2Array([l, tip, r]), Color(0.85, 0.6, 1.0, 0.9 * a), 1.0)
		draw_line(tip, tip.lerp(mid, 0.35), Color(1.0, 0.9, 1.0, a), 1.0)
	# loé sáng ở chân lúc vừa nổ
	if _burst_t < 0.12:
		draw_colored_polygon(_ellipse(R * 0.55), Color(0.9, 0.75, 1.0, 0.3 * (1.0 - _burst_t / 0.12)))
