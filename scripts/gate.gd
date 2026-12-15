extends StaticBody2D
## Cổng gỗ làng. Ban ngày mở, ban đêm đóng (lính gác mở theo yêu cầu).

var height := 48.0
var open_timer := 0.0
var is_open := true
var shape: CollisionShape2D


func _ready() -> void:
	texture_repeat = CanvasItem.TEXTURE_REPEAT_DISABLED
	shape = CollisionShape2D.new()
	var r := RectangleShape2D.new()
	r.size = Vector2(8, height)
	shape.shape = r
	shape.position = Vector2(0, height / 2)
	shape.disabled = is_open
	add_child(shape)


func _physics_process(delta: float) -> void:
	open_timer = max(0.0, open_timer - delta)
	var want_open := (not GS.is_night) or open_timer > 0.0
	if not want_open and is_open and _player_inside():
		want_open = true  # không đóng đè lên người chơi
	if want_open != is_open:
		is_open = want_open
		shape.set_deferred("disabled", is_open)
		queue_redraw()


func _player_inside() -> bool:
	if GS.player == null:
		return false
	var p: Vector2 = GS.player.global_position - global_position
	return abs(p.x) < 12 and p.y > -8 and p.y < height + 8


func open_for(seconds: float) -> void:
	open_timer = seconds


## Cổng đóng = một đoạn rào dọc lấy từ fences.png (cùng bộ với hàng rào làng); mở thì để trống,
## hai đầu rào hai bên tự thành cọc chặn.
var _closed: Node2D


func _draw() -> void:
	if _closed == null:
		_closed = Node2D.new()
		add_child(_closed)
		var tex: Texture2D = load("res://assets/tiles/fences.png")
		var n := int(height / 16.0)
		for i in range(n):
			var sp := Sprite2D.new()
			sp.texture = tex
			sp.region_enabled = true
			sp.region_rect = Rect2(0, 16, 16, 16)
			sp.centered = false
			sp.position = Vector2(-8, -8 + 16 * i)
			sp.modulate = Color(1.0, 0.86, 0.78)  # gỗ cổng hơi đỏ hơn hàng rào
			_closed.add_child(sp)
	_closed.visible = not is_open
