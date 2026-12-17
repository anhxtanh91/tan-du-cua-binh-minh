extends Node2D
## Phòng nội thất / bản đồ riêng (Map_Church_Backroom, Map_Church_Crypt, Map_Dawn_Watchtower...).
## Đặt ở vùng xa thế giới mở. Nền lát texture, tường phía bắc có mặt đứng, ba cạnh còn lại là viền tối.

const SU := preload("res://scripts/sprite_util.gd")
const LIGHT := preload("res://scripts/light_source.gd")
const INT := "res://assets/interior/"

var map_id := ""
var title := ""
var rect := Rect2()
var floor_tex: Texture2D
var wall_tex: Texture2D
var wall_h := 48.0
var ambient := Color(0, 0, 0, 0)       # màu môi trường riêng (a = 0: theo giờ trong ngày)
var dark_ground := Color(0, 0, 0, 0)   # phủ màu lên nền (vệt máu, khói...)
var decals: Array = []                 # [Rect2/Vector2, Color] vẽ thêm trên nền
var ysort: Node2D
var _body: StaticBody2D
var nodes: Array = []


func setup(id: String, ttl: String, r: Rect2, floor_name: String, wall_name: String, sort_root: Node2D) -> void:
	map_id = id
	title = ttl
	rect = r
	ysort = sort_root
	floor_tex = load(floor_name if floor_name.begins_with("res://") else INT + floor_name + ".png")
	wall_tex = load(INT + wall_name + ".png") if wall_name != "" else null
	z_index = -8
	texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
	_body = StaticBody2D.new()
	_body.collision_layer = 1
	add_child(_body)
	var t := 16.0
	# tường bao: bắc (gồm mặt đứng), nam, tây, đông
	solid(Rect2(rect.position.x - t, rect.position.y - t, rect.size.x + 2 * t, t + 6))
	solid(Rect2(rect.position.x - t, rect.end.y, rect.size.x + 2 * t, t))
	solid(Rect2(rect.position.x - t, rect.position.y, t, rect.size.y))
	solid(Rect2(rect.end.x, rect.position.y, t, rect.size.y))


func solid(r: Rect2) -> void:
	var cs := CollisionShape2D.new()
	var sh := RectangleShape2D.new()
	sh.size = r.size
	cs.shape = sh
	cs.position = r.get_center()
	_body.add_child(cs)


func _draw() -> void:
	# ngoài phòng là bóng tối hoàn toàn (phòng nhỏ hơn khung hình thì phần thừa để đen)
	draw_rect(rect.grow(600), Color(0, 0, 0))
	draw_texture_rect(floor_tex, rect, true)
	if dark_ground.a > 0.0:
		draw_rect(rect, dark_ground)
	for d in decals:
		var shape = d[0]
		if shape is Rect2:
			draw_rect(shape, d[1])
		else:
			draw_circle(shape, d[2] if d.size() > 2 else 4.0, d[1])
	if wall_tex:
		draw_texture_rect(wall_tex, Rect2(rect.position.x, rect.position.y - wall_h, rect.size.x, wall_h), true)
	draw_rect(Rect2(rect.position.x, rect.position.y - wall_h - 6, rect.size.x, 6), Color(0.12, 0.09, 0.08))
	# viền tường 3 cạnh còn lại
	var c := Color(0.12, 0.09, 0.08)
	draw_rect(Rect2(rect.position.x - 8, rect.position.y - wall_h - 6, 8, rect.size.y + wall_h + 14), c)
	draw_rect(Rect2(rect.end.x, rect.position.y - wall_h - 6, 8, rect.size.y + wall_h + 14), c)
	draw_rect(Rect2(rect.position.x - 8, rect.end.y, rect.size.x + 16, 8), c)


## Đồ đạc: ảnh trong assets/interior (hoặc đường dẫn đầy đủ), đặt theo chân đế, có va chạm theo chân
func prop(tex_name: String, p: Vector2, is_solid := true, sc := 1.0, depth := 10.0, tint := Color.WHITE) -> Sprite2D:
	var path := tex_name if tex_name.begins_with("res://") else INT + tex_name + ".png"
	var tex: Texture2D = load(path)
	var sp := Sprite2D.new()
	sp.texture = tex
	sp.centered = false
	sp.offset = Vector2(-floor(tex.get_width() / 2.0), -tex.get_height())
	sp.scale = Vector2(sc, sc)
	sp.position = p
	sp.modulate = tint
	SU.apply_pixel_perfect(sp)
	ysort.add_child(sp)
	nodes.append(sp)
	if is_solid:
		var w := tex.get_width() * sc * 0.9
		solid(Rect2(p.x - w / 2.0, p.y - depth, w, depth))
	return sp


## Đồ dán sát tường bắc (vẽ sau nền, trước nhân vật)
func wall_prop(tex_name: String, x: float, sc := 1.0) -> Sprite2D:
	var sp := prop(tex_name, Vector2(x, rect.position.y + 2), false, sc)
	sp.z_index = -1
	return sp


func light(p: Vector2, radius: float, color: Color, energy := 1.0, flicker := 0.1) -> Node2D:
	var l := LIGHT.new()
	l.radius = radius
	l.color = color
	l.base_energy = energy
	l.flicker = flicker
	l.night_only = false
	l.position = p
	get_parent().add_child(l)
	nodes.append(l)
	return l


func contains(p: Vector2) -> bool:
	return rect.grow(20).has_point(p)
