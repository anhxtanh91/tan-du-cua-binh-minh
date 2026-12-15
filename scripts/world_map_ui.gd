extends Control
## Bản đồ lục địa Aethelgard (phím M): ảnh bản đồ của bạn + vị trí Kael nhấp nháy + tên vùng đang đứng.

const D := preload("res://scripts/world_data.gd")
const CROP := Rect2(20, 20, 2680, 1490)     # phần ảnh gốc dùng cho assets/ui/world_map.jpg (khớp tools/gen_world.py)

var tex_rect: TextureRect
var info: Label
var marker: Control
var _t := 0.0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	position = Vector2.ZERO
	size = Vector2(480, 270)
	var bg := ColorRect.new()
	bg.color = Color(0.03, 0.03, 0.05, 0.92)
	bg.size = size
	add_child(bg)
	tex_rect = TextureRect.new()
	tex_rect.texture = load("res://assets/ui/world_map.jpg")
	tex_rect.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	tex_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tex_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tex_rect.position = Vector2(4, 4)
	tex_rect.size = Vector2(472, 250)
	add_child(tex_rect)
	marker = Control.new()
	marker.size = size
	marker.mouse_filter = Control.MOUSE_FILTER_IGNORE
	marker.draw.connect(_draw_marker)
	add_child(marker)
	info = Label.new()
	info.add_theme_font_size_override("font_size", 8)
	info.add_theme_color_override("font_color", Color("#ffe8a8"))
	info.position = Vector2(6, 255)
	info.size = Vector2(468, 12)
	add_child(info)


func _process(delta: float) -> void:
	if not visible:
		return
	_t += delta
	var place := ""
	if GS.main and GS.main.get("overworld"):
		place = GS.main.overworld.current_place
	info.text = "Bạn đang ở: " + (place if place != "" else "vùng hoang dã") + "     (M / Esc: đóng)"
	marker.queue_redraw()


func _map_rect() -> Rect2:
	var ts := tex_rect.texture.get_size()
	var s := minf(tex_rect.size.x / ts.x, tex_rect.size.y / ts.y)
	var sz := ts * s
	return Rect2(tex_rect.position + (tex_rect.size - sz) / 2.0, sz)


func _draw_marker() -> void:
	var p = GS.player
	if p == null:
		return
	var m: Vector2 = p.global_position / float(D.MAP_SCALE) + D.MAP_ORIGIN
	var r := _map_rect()
	var uv := (m - CROP.position) / CROP.size
	var at := r.position + uv * r.size
	var pulse := 2.5 + 1.5 * absf(sin(_t * 4.0))
	marker.draw_circle(at, pulse + 1.5, Color(0.1, 0.05, 0.1))
	marker.draw_circle(at, pulse, Color(0.95, 0.2, 0.2))
	marker.draw_circle(at, 1.0, Color(1, 0.9, 0.7))
