extends Node2D
## Dân làng đơn giản theo lịch ngày/đêm: lang thang giữa các điểm ban ngày, về nhà (ẩn) ban đêm.
## Dùng cho Nữ tu Lyra, thương nhân lữ hành, cụ già trong làng.

const SU := preload("res://scripts/sprite_util.gd")

var npc_name := "Dân làng"
var anims := {}               # truyền vào: idle/walk (+ tuỳ chọn)
var day_points: Array = []    # các điểm đi lại ban ngày
var home := Vector2.ZERO      # nơi biến mất ban đêm
var day_hours := Vector2(6, 18)
var lines: Array = []         # thoại ban ngày (xoay vòng)
var night_text := ""          # gõ cửa ban đêm
var on_talk: Callable         # hành động đặc biệt (VD: Lyra chữa thương)
var idle_anim := "idle"
var walk_speed := 22.0
var reach := 22.0

var sprite: AnimatedSprite2D
var target := Vector2.ZERO
var wait_t := 0.0
var face := 1.0
var is_hidden := false
var _talks := 0


func _ready() -> void:
	add_to_group("interactable")
	sprite = SU.make_sprite("res://assets/npc", anims, Vector2(-22, -46))
	add_child(sprite)
	target = position
	_refresh_schedule(true)


func _is_day() -> bool:
	return GS.in_hours(day_hours.x, day_hours.y)


func _refresh_schedule(snap := false) -> void:
	if _is_day():
		if is_hidden:
			is_hidden = false
			position = home
			target = day_points[0] if not day_points.is_empty() else home
		if snap and not day_points.is_empty():
			position = day_points[0]
	else:
		if not is_hidden:
			target = home
			if snap:
				position = home
				is_hidden = true


func _process(delta: float) -> void:
	_refresh_schedule()
	if is_hidden:
		visible = false
		return
	visible = true
	var d := target - position
	if d.length() > 1.0:
		if abs(d.x) > 0.5:
			face = sign(d.x)
		position = position.move_toward(target, walk_speed * delta * GS.time_speed)
		SU.play(sprite, "walk")
	else:
		SU.play(sprite, idle_anim)
		if not _is_day() and position.distance_to(home) < 2.0:
			is_hidden = true
			return
		wait_t -= delta
		if wait_t <= 0.0 and _is_day() and not day_points.is_empty():
			wait_t = randf_range(3.0, 7.0)
			target = day_points[randi() % day_points.size()]
	sprite.flip_h = face < 0.0
	queue_redraw()


func always_interactable() -> bool:
	return true


func interact_text() -> String:
	if is_hidden:
		return "Gõ cửa" if night_text != "" else ""
	return "Nói chuyện với " + npc_name


func interact() -> void:
	if is_hidden:
		GS.hud.show_dialog([[npc_name, night_text]])
		return
	if on_talk.is_valid():
		on_talk.call()
		return
	if lines.is_empty():
		return
	GS.hud.show_dialog([[npc_name, lines[_talks % lines.size()]]])
	_talks += 1


func _draw() -> void:
	if not is_hidden:
		draw_circle(Vector2(0, -1), 6, Color(0, 0, 0, 0.3))
