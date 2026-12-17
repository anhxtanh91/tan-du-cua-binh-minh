extends Control
## Mini map tròn góc trái dưới như ảnh mẫu: tên vùng phía trên, vành đồng có 4 mấu, chấm Kael ở giữa.

const D := preload("res://scripts/world_data.gd")
const MAP := preload("res://assets/ui/minimap.png")
const R := 31.0

var title: Label
var view: ColorRect


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	size = Vector2(R * 2 + 4, R * 2 + 4)
	view = ColorRect.new()
	view.position = Vector2(2, 2)
	view.size = Vector2(R * 2, R * 2)
	view.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sh := Shader.new()
	sh.code = """shader_type canvas_item;
uniform sampler2D map : filter_nearest;
uniform vec2 center = vec2(0.5);
uniform vec2 span = vec2(0.05);
void fragment(){
	vec2 d = UV - vec2(0.5);
	if (length(d) > 0.5) discard;
	vec2 uv = center + d * span;
	vec4 c = texture(map, uv);
	if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) c = vec4(0.24, 0.43, 0.62, 1.0);
	float v = smoothstep(0.38, 0.5, length(d));
	COLOR = vec4(c.rgb * (1.0 - v * 0.25), 1.0);
}"""
	var m := ShaderMaterial.new()
	m.shader = sh
	m.set_shader_parameter("map", MAP)
	m.set_shader_parameter("span", Vector2(R * 2 / MAP.get_width(), R * 2 / MAP.get_height()))
	view.material = m
	add_child(view)
	title = Label.new()
	title.add_theme_font_size_override("font_size", 7)
	title.add_theme_color_override("font_color", Color("#fff6dc"))
	title.add_theme_color_override("font_outline_color", Color(0.1, 0.07, 0.05, 0.95))
	title.add_theme_constant_override("outline_size", 3)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.position = Vector2(-30, -11)
	title.size = Vector2(size.x + 60, 10)
	add_child(title)


func _process(_d: float) -> void:
	var p = GS.player
	if p == null:
		return
	var g: Vector2 = (p.global_position - D.GRID_ORIGIN) / float(D.CELL)
	(view.material as ShaderMaterial).set_shader_parameter("center", g / Vector2(MAP.get_size()))
	var ow = GS.main.overworld if GS.main != null else null
	var st = GS.main.story if GS.main != null and "story" in GS.main else null
	var nm := "Lục Địa Aethelgard"
	if st != null and st.current_room != null:
		nm = st.current_room.title
	elif ow != null and ow.current_place != "":
		nm = ow.current_place
	elif Rect2(Vector2.ZERO, preload("res://scripts/world.gd").MAP_SIZE).has_point(p.global_position):
		nm = "Làng Peacehaven"
	title.text = nm.to_upper()
	queue_redraw()


func _draw() -> void:
	var c := size / 2.0
	draw_arc(c, R + 1.0, 0, TAU, 48, Color(0.16, 0.1, 0.06), 3.0)
	draw_arc(c, R + 0.5, 0, TAU, 48, Color("#c9a24a"), 1.2)
	# 4 mấu la bàn
	for k in 4:
		var a := -PI / 2.0 + k * PI / 2.0
		var dir := Vector2(cos(a), sin(a))
		var o := c + dir * (R + 2.0)
		var side := Vector2(-dir.y, dir.x)
		draw_colored_polygon(PackedVector2Array([o + dir * 3.0, o + side * 2.0, o - side * 2.0]), Color("#e0b85a"))
	# Kael: chấm trắng viền xanh như ảnh
	draw_circle(c, 2.6, Color(0.2, 0.35, 0.55))
	draw_circle(c, 1.7, Color(0.85, 0.95, 1.0))
