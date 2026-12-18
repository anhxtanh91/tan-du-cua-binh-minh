extends Node2D
## Ghế băng: ấn F để ngồi (hồi thể lực nhanh, hồi máu chậm). Đi/chém/F để đứng dậy.

var reach := 26.0
var tex: Texture2D


var _spr_tex: Texture2D
var _last_min := -999.0


func _ready() -> void:
	add_to_group("interactable")
	var s := Sprite2D.new()
	_spr_tex = tex if tex != null else load("res://assets/env/bench.png")
	s.texture = _spr_tex
	s.centered = false
	s.offset = Vector2(-floor(s.texture.get_width() / 2.0), -s.texture.get_height())
	preload("res://scripts/sprite_util.gd").apply_pixel_perfect(s)
	add_child(s)
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var r := RectangleShape2D.new()
	var bw := s.texture.get_width() * 0.88
	var bh := maxf(10.0, s.texture.get_height() * 0.45)
	r.size = Vector2(bw, bh)
	cs.shape = r
	cs.position = Vector2(0, -bh * 0.5 - 1.0)
	body.add_child(cs)
	add_child(body)


func _process(_delta: float) -> void:
	if absf(GS.minutes - _last_min) >= 4.0:
		_last_min = GS.minutes
		queue_redraw()


func _draw() -> void:
	if _spr_tex == null:
		return
	var sp := GS.sun_shadow_params()
	var col: Color = sp["color"]
	var sz := _spr_tex.get_size()
	var xf := Transform2D(Vector2(1.0, 0.0), Vector2(sp["skew"], sp["scale_y"]), Vector2(0.0, 1.0))
	draw_set_transform_matrix(xf)
	draw_texture(_spr_tex, Vector2(-floor(sz.x / 2.0), -sz.y), Color(col.r * 0.15, col.g * 0.15, col.b * 0.25, col.a))
	draw_set_transform_matrix(Transform2D.IDENTITY)


func interact_text() -> String:
	return "" if GS.player.seated else "Ngồi nghỉ"


func interact() -> void:
	GS.player.sit_on(global_position + Vector2(0, 2))
