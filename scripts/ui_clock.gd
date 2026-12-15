extends Control
## Đồng hồ bỏ túi góc phải trên (cắt từ ảnh mẫu của bạn): nửa trên bầu trời, kim chỉ giờ thật,
## giờ + "BAN NGÀY/BAN ĐÊM" ở nửa dưới.

const DIAL := preload("res://assets/ui/ref/clock_dial.png")
const HUB := Vector2(27.5, 36.5)

var time_l: Label
var phase_l: Label
var day_l: Label


func _ready() -> void:
	size = DIAL.get_size()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	time_l = _mk(9, Color("#fff6dc"), Vector2(0, 38), 12)
	phase_l = _mk(5, Color("#f4e6c0"), Vector2(0, 48), 8)
	day_l = _mk(7, Color("#ffe8a8"), Vector2(-10, 61), 10)
	day_l.size.x = size.x + 20


func _mk(fs: int, col: Color, pos: Vector2, h: float) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.05, 0.06, 0.15, 0.95))
	l.add_theme_constant_override("outline_size", 2)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.position = pos
	l.size = Vector2(size.x, h)
	add_child(l)
	return l


func _process(_d: float) -> void:
	time_l.text = GS.time_string()
	var ph := "BAN ĐÊM" if GS.is_night else "BAN NGÀY"
	if GS.in_hours(5, 7):
		ph = "BÌNH MINH"
	elif GS.in_hours(17, 19):
		ph = "HOÀNG HÔN"
	phase_l.text = ph
	day_l.text = "Ngày %d" % GS.day
	queue_redraw()


func _draw() -> void:
	draw_texture(DIAL, Vector2.ZERO)
	# đêm: phủ tối nửa trời + trăng
	var dk := GS.darkness()
	if dk > 0.02:
		var pts := PackedVector2Array()
		for i in 25:
			var a := PI + PI * i / 24.0
			pts.append(HUB + Vector2(cos(a), sin(a)) * 20.5)
		draw_colored_polygon(pts, Color(0.06, 0.07, 0.2, 0.75 * dk))
		draw_circle(HUB + Vector2(6, -13), 3.0, Color(0.95, 0.93, 0.8, dk))
		draw_circle(HUB + Vector2(7.5, -14), 2.6, Color(0.1, 0.12, 0.3, dk * 0.85))
	# kim: 06:00 nằm ngang trái, 12:00 thẳng đứng, 18:00 ngang phải; ban đêm đi qua nửa dưới
	var a := PI + (GS.hour_f() - 6.0) / 12.0 * PI
	var tip := HUB + Vector2(cos(a), sin(a)) * 15.0
	draw_line(HUB, tip, Color(0.18, 0.12, 0.08), 3.0)
	draw_line(HUB, tip, Color("#e8c46a"), 1.2)
	draw_circle(HUB, 2.2, Color(0.18, 0.12, 0.08))
	draw_circle(HUB, 1.3, Color("#e8c46a"))
