extends Node2D
## Đài phun nước giữa chợ: bồn đá tròn, trụ giữa, tia nước động. Ấn F để uống nước (hồi máu, thể lực).

var reach := 46.0
var _t := 0.0


func _ready() -> void:
	add_to_group("interactable")
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var r := RectangleShape2D.new()
	r.size = Vector2(66, 26)
	cs.shape = r
	cs.position = Vector2(0, -11)
	body.add_child(cs)
	add_child(body)


func _process(delta: float) -> void:
	_t += delta
	queue_redraw()


func interact_text() -> String:
	return "Uống nước"


func interact() -> void:
	var p = GS.player
	p.hp = minf(p.max_hp, p.hp + 20.0)
	p.stamina = p.max_stamina
	GS.hud.toast("Nước mát lạnh. +20 HP, thể lực đầy")


func _ellipse(c: Vector2, rx: float, ry: float, col: Color) -> void:
	var pts := PackedVector2Array()
	for i in 40:
		var a := TAU * i / 40.0
		pts.append(c + Vector2(cos(a) * rx, sin(a) * ry))
	draw_colored_polygon(pts, col)


func _draw() -> void:
	var c := Vector2(0, -14)
	var ol := Color("#3b3430")
	# bóng + vành ngoài
	_ellipse(c + Vector2(0, 4), 37, 19, Color(0, 0, 0, 0.22))
	_ellipse(c, 36, 18, ol)
	_ellipse(c + Vector2(0, 1), 35, 17, Color("#8f8a80"))
	_ellipse(c + Vector2(0, -1), 35, 16, Color("#b9b3a6"))
	_ellipse(c + Vector2(0, 0), 31, 13, Color("#6f6a62"))
	# mặt nước
	_ellipse(c + Vector2(0, 1), 29, 11, Color("#3f7fb8"))
	_ellipse(c + Vector2(0, 2), 27, 9, Color("#4f97cc"))
	for i in 6:
		var a := _t * 0.8 + i * 1.05
		var rr := fmod(_t * 10.0 + i * 5.0, 22.0)
		var col := Color(0.8, 0.92, 1.0, 0.7 * (1.0 - rr / 22.0))
		draw_arc(c + Vector2(0, 1), rr + 3.0, a, a + 0.9, 8, col, 1.0)
	# trụ giữa + bát trên
	draw_rect(Rect2(-4, c.y - 22, 8, 22), Color("#a49e92"))
	draw_rect(Rect2(-4, c.y - 22, 2, 22), Color("#c9c3b6"))
	draw_rect(Rect2(3, c.y - 22, 1, 22), Color("#77726a"))
	_ellipse(c + Vector2(0, -23), 11, 4, ol)
	_ellipse(c + Vector2(0, -23), 10, 3.5, Color("#b9b3a6"))
	_ellipse(c + Vector2(0, -23), 7, 2, Color("#4f97cc"))
	# tia nước phun từ bát xuống bồn
	for side in [-1.0, 1.0]:
		for k in 7:
			var ph := fmod(_t * 1.6 + k / 7.0, 1.0)
			var x: float = side * (6.0 + ph * 16.0)
			var y := c.y - 24.0 - sin(ph * PI) * 9.0 + ph * 22.0
			draw_rect(Rect2(x - 1, y - 1, 2, 2), Color(0.86, 0.95, 1.0, 0.9))
	for k in 5:
		var ph := fmod(_t * 2.2 + k / 5.0, 1.0)
		draw_rect(Rect2(-1, c.y - 26.0 - ph * 10.0, 2, 2), Color(0.9, 0.97, 1.0, 1.0 - ph))
