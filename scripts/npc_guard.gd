extends Node2D
## Lính gác cổng làng.
##   06:00–18:00: đứng canh thư giãn, cổng mở tự do.
##   18:00–06:00: cổng gỗ đóng. Nói chuyện để xin mở cổng (hoặc trèo rào thấp phía bắc).

var reach := 30.0
var gate: Node = null
var _t := 0.0
var _talks := 0
const SU := preload("res://scripts/sprite_util.gd")
const A8 := preload("res://scripts/anim8.gd")
var _dir := "e"
var _last := Vector2.INF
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
	}, Vector2(-22, -46))
	sprite.flip_h = true
	A8.attach(sprite, "guard")
	add_child(sprite)
	_add_body()
	_post = position
	_pace_target = position
	_pace_wait = randf_range(4.0, 7.0)


func _process(delta: float) -> void:
	_t += delta
	if not GS.is_night:
		var d := _pace_target - position
		if d.length() > 0.5:
			if not _blocked_by_player(_pace_target):
				position = position.move_toward(_pace_target, 16.0 * delta)
			_anim("walk")
		else:
			_anim("watch")
			_pace_wait -= delta
			if _pace_wait <= 0.0:
				_pace_wait = randf_range(5.0, 9.0)
				_pace_target = _post + Vector2(0, randf_range(-28, 28)) if _pace_target == _post else _post
	elif position.distance_to(_post) > 0.5:
		position = position.move_toward(_post, 30.0 * delta)
		_anim("walk")
	elif gate != null and gate.open_timer > 0.0:
		_anim("open")
	else:
		_anim("alert")


func _anim(nm: String) -> void:
	if A8.has(sprite) and nm in ["walk", "watch"]:
		var v := position - _last if _last != Vector2.INF else Vector2.ZERO
		_last = position
		if nm == "walk" and v.length() > 0.01:
			_dir = A8.dir8(v, _dir)
		A8.play(sprite, nm == "walk", _dir if nm == "walk" else "w")
		queue_redraw()
		return
	_last = position
	A8.legacy(sprite)
	sprite.flip_h = true
	SU.play(sprite, nm)
	queue_redraw()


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
	SU.draw_char_shadow(self, sprite, GS.sun_shadow_params())


## Thân va chạm ở chân để Kael không đi xuyên NPC
func _add_body() -> void:
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 6
	cs.shape = c
	cs.position = Vector2(0, -3)
	body.add_child(cs)
	add_child(body)
	# NPC ẩn (về nhà ban đêm) thì không chặn đường
	visibility_changed.connect(func(): cs.set_deferred("disabled", not is_visible_in_tree()))


## Kael đứng chắn ngay phía trước thì đứng chờ, không đi đè lên
func _blocked_by_player(to: Vector2) -> bool:
	var p = GS.player
	if p == null:
		return false
	var rel: Vector2 = p.global_position - global_position
	return rel.length() < 18.0 and rel.dot(to - global_position) > 0.0
