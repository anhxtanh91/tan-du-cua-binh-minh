extends Node2D
## Hiệu ứng nhỏ: chữ bay (sát thương), vòng sóng xung kích.

var mode := "text"
var text := ""
var color := Color.WHITE
var radius := 30.0
var life := 0.8
var _t := 0.0
var _label: Label


static func spawn_text(parent: Node, pos: Vector2, s: String, c: Color) -> void:
	if parent == null:
		return
	var f = load("res://scripts/fx.gd").new()
	f.mode = "text"
	f.text = s
	f.color = c
	f.position = pos
	f.z_index = 50
	parent.add_child(f)


static func spawn_ring(parent: Node, pos: Vector2, r: float, c: Color) -> void:
	var f = load("res://scripts/fx.gd").new()
	f.mode = "ring"
	f.radius = r
	f.color = c
	f.life = 0.35
	f.position = pos
	f.z_index = 40
	parent.add_child(f)


func _ready() -> void:
	if mode == "text":
		_label = Label.new()
		_label.text = text
		_label.add_theme_font_size_override("font_size", 8)
		_label.add_theme_color_override("font_color", color)
		_label.add_theme_color_override("font_outline_color", Color(0, 0, 0))
		_label.add_theme_constant_override("outline_size", 3)
		_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_label.size = Vector2(80, 12)
		_label.position = Vector2(-40, -6)
		add_child(_label)
		position.x += randf_range(-4, 4)


func _process(delta: float) -> void:
	_t += delta
	if mode == "text":
		position.y -= 18 * delta
		modulate.a = clampf(1.0 - (_t - life * 0.5) / (life * 0.5), 0.0, 1.0)
	queue_redraw()
	if _t >= life:
		queue_free()


func _draw() -> void:
	if mode == "ring":
		var k := _t / life
		draw_arc(Vector2.ZERO, radius * (0.3 + 0.7 * k), 0, TAU, 24, Color(color, 1.0 - k), 3)
