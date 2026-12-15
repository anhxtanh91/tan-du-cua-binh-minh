extends Node2D
## Dân chợ cắt từ ảnh mẫu của người dùng (1 khung hình): thở nhẹ khi đứng, nhún bước khi đi,
## lật hướng theo chiều đi. Gà thì chạy lăng xăng và cúi mổ thóc.

const SU := preload("res://scripts/sprite_util.gd")

var tex: Texture2D
var npc_name := "Dân chợ"
var lines: Array = []
var on_talk: Callable
var points: Array = []        # các điểm đi lại (rỗng = đứng yên)
var walk_speed := 14.0
var chicken := false
var reach := 22.0
var face_right := true        # hướng nhìn gốc của ảnh
var day_only := false         # dân về nhà ban đêm (ẩn đi)

var spr: Sprite2D
var target := Vector2.ZERO
var wait_t := 0.0
var _t := 0.0
var _peck := 0.0
var _talks := 0


func _ready() -> void:
	_t = randf() * 10.0
	if not chicken:
		add_to_group("interactable")
	spr = Sprite2D.new()
	spr.texture = tex
	spr.centered = false
	var sz := tex.get_size()
	spr.offset = Vector2(-floor(sz.x / 2.0), -sz.y)
	spr.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	spr.material = SU.pixel_perfect()
	add_child(spr)
	target = position
	wait_t = randf_range(0.5, 3.0)
	if not chicken:
		var body := StaticBody2D.new()
		var cs := CollisionShape2D.new()
		var c := CircleShape2D.new()
		c.radius = 6 if sz.x < 40 else 10
		cs.shape = c
		cs.position = Vector2(0, -3)
		body.add_child(cs)
		add_child(body)


func _process(delta: float) -> void:
	_t += delta
	if day_only:
		var day: bool = GS.in_hours(6, 19)
		if visible != day:
			visible = day
			for ch in get_children():
				if ch is StaticBody2D:
					for cs in ch.get_children():
						cs.set_deferred("disabled", not day)
		if not day:
			return
	var d := target - position
	var moving := d.length() > 1.0
	if moving:
		if absf(d.x) > 0.3:
			spr.flip_h = (d.x > 0.0) != face_right
		if not _blocked_by_player():
			position = position.move_toward(target, walk_speed * delta)
		# nhún bước
		var ph := _t * (12.0 if chicken else 7.0)
		spr.position.y = -absf(sin(ph)) * (1.5 if chicken else 1.0)
		spr.rotation = sin(ph) * (0.06 if chicken else 0.025)
		spr.scale = Vector2.ONE
	else:
		spr.position.y = 0.0
		if chicken:
			# cúi mổ thóc
			_peck = maxf(0.0, _peck - delta)
			spr.rotation = (0.35 if _peck > 0.12 else 0.0) * (1.0 if not spr.flip_h else -1.0)
			if randf() < delta * 0.8:
				_peck = 0.25
		else:
			spr.rotation = 0.0
			var b := sin(_t * 2.2) * 0.5 + 0.5
			spr.scale = Vector2(1.0, 1.0 - 0.018 * b)
		wait_t -= delta
		if wait_t <= 0.0 and not points.is_empty():
			wait_t = randf_range(1.0, 2.5) if chicken else randf_range(3.0, 7.0)
			target = points[randi() % points.size()]
	queue_redraw()


func _draw() -> void:
	var w := tex.get_size().x
	draw_set_transform(Vector2(0, -1), 0.0, Vector2(1.0, 0.4))
	draw_circle(Vector2.ZERO, minf(w * 0.32, 12.0), Color(0, 0, 0, 0.28))


func _blocked_by_player() -> bool:
	var p = GS.player
	if p == null:
		return false
	var rel: Vector2 = p.global_position - global_position
	return rel.length() < 18.0 and rel.dot(target - global_position) > 0.0


func always_interactable() -> bool:
	return visible


func interact_text() -> String:
	return "Nói chuyện với " + npc_name


func interact() -> void:
	if on_talk.is_valid():
		on_talk.call()
		return
	if lines.is_empty():
		return
	GS.hud.show_dialog([[npc_name, lines[_talks % lines.size()]]])
	_talks += 1
