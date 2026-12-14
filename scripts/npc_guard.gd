extends Node2D
## Lính gác cổng làng.
##   06:00–18:00: đứng canh thư giãn, cổng mở tự do.
##   18:00–06:00: cổng gỗ đóng. Nói chuyện để xin mở cổng (hoặc trèo rào thấp phía bắc).

var reach := 30.0
var gate: Node = null
var _t := 0.0
var _talks := 0
const SU := preload("res://scripts/sprite_util.gd")
var sprite: AnimatedSprite2D
## Ban ngày đi tuần ngắn dọc hàng rào quanh vị trí gác
var _post := Vector2.ZERO
var _pace_target := Vector2.ZERO
var _pace_wait := 0.0


func _ready() -> void:
	add_to_group("interactable")
	sprite = SU.make_sprite("res://assets/npc", {
		"watch": [[1, 25, 1, 25, 2, 1, 25, 3], 1.6, true],
		"alert": [[8], 1, true],
		"open": [[7], 1, true],
		"walk": [[53, 54, 55, 56], 5, true],
	}, Vector2(-16, -37))
	sprite.flip_h = true
	add_child(sprite)
	_post = position
	_pace_target = position
	_pace_wait = randf_range(4.0, 7.0)


func _process(delta: float) -> void:
	_t += delta
	if not GS.is_night:
		var d := _pace_target - position
		if d.length() > 0.5:
			position = position.move_toward(_pace_target, 16.0 * delta)
			SU.play(sprite, "walk")
		else:
			SU.play(sprite, "watch")
			_pace_wait -= delta
			if _pace_wait <= 0.0:
				_pace_wait = randf_range(5.0, 9.0)
				_pace_target = _post + Vector2(0, randf_range(-28, 28)) if _pace_target == _post else _post
	elif position.distance_to(_post) > 0.5:
		position = position.move_toward(_post, 30.0 * delta)
		SU.play(sprite, "walk")
	elif gate != null and gate.open_timer > 0.0:
		SU.play(sprite, "open")
	else:
		SU.play(sprite, "alert")


func interact_text() -> String:
	return "Xin mở cổng" if GS.is_night else "Nói chuyện với lính gác"


func interact() -> void:
	var hud = GS.hud
	if not GS.is_night:
		_talks += 1
		var lines := [
			"Trời đẹp nhỉ, ngài Kael. Nắng gắt quá, lũ Sói Bờm Nắng ngoài rừng lại phát điên rồi.",
			"Cổng mở cả ngày. Nhưng nhớ về trước 18:00, đêm xuống tôi phải đóng cổng.",
			"Nghe nói ông Garan đêm nào cũng lén ra nghĩa địa... chắc tôi nghe nhầm.",
		]
		hud.show_dialog([["Lính gác", lines[_talks % lines.size()]]])
	else:
		var outside: bool = GS.player.global_position.x > preload("res://scripts/world.gd").VILLAGE.end.x
		if outside:
			hud.show_dialog([["Lính gác", "Ngài Kael! Nhanh vào đi, tôi giữ cổng một lát!"]])
		else:
			hud.show_dialog([
				["Lính gác", "Ra ngoài giờ này? Ám Khí đang trào lên khắp rừng đấy..."],
				["Lính gác", "Được rồi. Tôi mở cổng một lát. Muốn về thì gọi tôi, hoặc trèo qua rào thấp phía bắc."],
			])
		if gate != null:
			gate.open_for(10.0)


func _draw() -> void:
	draw_circle(Vector2(0, -1), 6, Color(0, 0, 0, 0.3))
