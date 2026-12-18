extends Node2D
## Dân làng đơn giản theo lịch ngày/đêm: lang thang giữa các điểm ban ngày, về nhà (ẩn) ban đêm.
## Dùng cho Nữ tu Lyra, thương nhân lữ hành, cụ già trong làng.

const SU := preload("res://scripts/sprite_util.gd")
const A8 := preload("res://scripts/anim8.gd")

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
var anim8_id := ""          # sheet 8 hướng (để trống: đoán theo bộ frame)
var _dir := "s"

var sprite: AnimatedSprite2D
var target := Vector2.ZERO
var wait_t := 0.0
var face := 1.0
var is_hidden := false
var _talks := 0


func _ready() -> void:
	add_to_group("interactable")
	sprite = SU.make_sprite("res://assets/npc", anims, Vector2(-22, -46))
	A8.attach(sprite, anim8_id if anim8_id != "" else A8.npc_id(anims))
	add_child(sprite)
	_add_body()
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
			target = position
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
	if A8.has(sprite):
		var mv := d.length() > 1.0
		if mv:
			_dir = A8.dir8(d, _dir)
		A8.play(sprite, mv, _dir)
	if d.length() > 1.0:
		if abs(d.x) > 0.5:
			face = sign(d.x)
		if not _blocked_by_player(target):
			position = position.move_toward(target, walk_speed * delta * GS.time_speed)
		if not A8.has(sprite):
			SU.play(sprite, "walk")
	else:
		if not A8.has(sprite):
			SU.play(sprite, idle_anim)
		if not _is_day() and position.distance_to(home) < 2.0:
			is_hidden = true
			return
		wait_t -= delta
		if wait_t <= 0.0 and _is_day() and not day_points.is_empty():
			wait_t = randf_range(3.0, 7.0)
			target = day_points[randi() % day_points.size()]
	if not A8.has(sprite):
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
