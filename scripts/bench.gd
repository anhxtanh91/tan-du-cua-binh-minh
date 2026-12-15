extends Node2D
## Ghế băng: ấn F để ngồi (hồi thể lực nhanh, hồi máu chậm). Đi/chém/F để đứng dậy.

var reach := 26.0
var tex: Texture2D


func _ready() -> void:
	add_to_group("interactable")
	var s := Sprite2D.new()
	s.texture = tex if tex != null else load("res://assets/env/bench.png")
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


func interact_text() -> String:
	return "" if GS.player.seated else "Ngồi nghỉ"


func interact() -> void:
	GS.player.sit_on(global_position + Vector2(0, 2))
