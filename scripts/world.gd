extends Node2D
## Bản đồ: làng (bán an toàn) + rừng phía đông/bắc. Vẽ nền bằng code, dựng va chạm, đạo cụ, đèn.

const T := 16
const MAP_SIZE := Vector2(2048, 1408)
const VILLAGE := Rect2(96, 320, 864, 960)          # hàng rào làng
const GATE_Y := Vector2(768, 864)                   # cổng ở tường phía đông (x = 960)
const BREACH_X := Vector2(256, 320)                 # đoạn rào thấp ở tường phía bắc (y = 320)
const CLEARING := Vector2(1680, 800)                 # khoảng rừng trống (đấu trường mini-boss)
const CLEARING_R := 160.0
const GRAVEYARD := Rect2(144, 1040, 300, 200)
const ROADS := [Rect2(224, 496, 48, 304), Rect2(576, 496, 48, 304), Rect2(224, 784, 1600, 48)]

const KAEL_HOME := Vector2(240, 552)
const GARAN_DOOR := Vector2(592, 504)
const FORGE_SPOT := Vector2(704, 524)                # Vị trí A
const GRAVE_SPOT := Vector2(300, 1132)                # Vị trí B
const PLAZA := Vector2(600, 880)
const FOUNTAIN := Vector2(720, 948)                 # đài phun nước giữa quảng trường đá
const WELL := Vector2(520, 980)                     # giếng nước
const NOTICE := Vector2(660, 870)                   # bảng thông báo tìm người mất tích
const CHURCH_DOOR := Vector2(428, 776)
const MAREN_DOOR := Vector2(820, 1264)
const GUARD_SPOT := Vector2(924, 752)

const BUSHES := [Vector2(1200, 380), Vector2(1520, 1260), Vector2(1960, 580), Vector2(600, 140),
		Vector2(1120, 1000), Vector2(1880, 1120), Vector2(1360, 120)]
const POND := Vector2(1200, 1208)                     # ao nước phía đông nam (shader nước)
const SLIME_HOME := POND
const PACK_HOMES := [Vector2(1280, 520), Vector2(1400, 1120), Vector2(1840, 380), Vector2(840, 160)]

var ysort: Node2D
var gate: StaticBody2D
var tree_positions: Array[Vector2] = []
var forest_points: Array[Vector2] = []
var _rng := RandomNumberGenerator.new()

const PROP := preload("res://scripts/prop.gd")
const ENV := "res://assets/env/"
## [cây ngày, cây đêm]
const TREE_PAIRS := [["tree_oak", "tree_void"], ["tree_pine", "tree_dead"], ["tree_fruit", "tree_willow"], ["tree_birch", "tree_dead"]]
const DECOR_DAY := ["fern", "fern", "flower", "flower", "mushroom", "log", "stump", "stone"]
const DECOR_NIGHT := ["thorns", "crystal", "stump_night"]
const LIGHT := preload("res://scripts/light_source.gd")
const GATE := preload("res://scripts/gate.gd")
const INTERACT := preload("res://scripts/interactable.gd")
const POND_SCRIPT := preload("res://scripts/pond.gd")


func build(sort_root: Node2D) -> void:
	ysort = sort_root
	_rng.seed = 7
	z_index = -10
	_build_fence()
	_build_village()
	_build_pond()
	_build_forest()
	_scatter_tufts()
	queue_redraw()


# ---------------------------------------------------------------- va chạm
func _static_rect(r: Rect2) -> void:
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = r.size
	cs.shape = shape
	body.position = r.get_center()
	body.add_child(cs)
	add_child(body)


func _static_circle(p: Vector2, radius: float) -> void:
	var body := StaticBody2D.new()
	var cs := CollisionShape2D.new()
	var shape := CircleShape2D.new()
	shape.radius = radius
	cs.shape = shape
	body.position = p
	body.add_child(cs)
	add_child(body)


func _build_bounds() -> void:
	_static_rect(Rect2(-16, -16, MAP_SIZE.x + 32, 16))
	_static_rect(Rect2(-16, MAP_SIZE.y, MAP_SIZE.x + 32, 16))
	_static_rect(Rect2(-16, 0, 16, MAP_SIZE.y))
	_static_rect(Rect2(MAP_SIZE.x, 0, 16, MAP_SIZE.y))


func _build_fence() -> void:
	var v := VILLAGE
	var th := 6.0
	# bắc (chừa đoạn rào thấp - vẫn chặn, chỉ trèo qua bằng tương tác)
	_static_rect(Rect2(v.position.x, v.position.y - th / 2, v.size.x, th))
	# nam
	_static_rect(Rect2(v.position.x, v.end.y - th / 2, v.size.x, th))
	# tây
	_static_rect(Rect2(v.position.x - th / 2, v.position.y, th, v.size.y))
	# đông, chừa cổng
	_static_rect(Rect2(v.end.x - th / 2, v.position.y, th, GATE_Y.x - v.position.y))
	_static_rect(Rect2(v.end.x - th / 2, GATE_Y.y, th, v.end.y - GATE_Y.y))
	gate = GATE.new()
	gate.position = Vector2(v.end.x, GATE_Y.x)
	gate.height = GATE_Y.y - GATE_Y.x
	ysort.add_child(gate)
	_spawn_fence_sprites()

	# Đoạn rào thấp: trèo qua
	var breach := INTERACT.new()
	breach.position = Vector2((BREACH_X.x + BREACH_X.y) / 2, v.position.y)
	breach.reach = 34.0
	breach.text_func = func(): return "Trèo qua rào thấp"
	breach.action = func():
		var p = GS.player
		var target_y: float = v.position.y - 22 if p.global_position.y > v.position.y else v.position.y + 22
		p.vault_to(Vector2(breach.position.x, target_y))
	add_child(breach)


func _add_prop(kind: String, pos: Vector2, sz := Vector2(16, 16), variant := 0, label := "") -> Node2D:
	var p: Node2D = PROP.new()
	p.kind = kind
	p.position = pos
	p.size = sz
	p.variant = variant
	p.label = label
	ysort.add_child(p)
	# vật rắn: chặn theo chân đế của sprite
	var solid := {"tomb": 0.35, "torch": 0.15, "sign": 0.15, "rock": 0.45, "rock2": 0.45}
	if solid.has(kind):
		var k: Array = PROP.SPRITE_KINDS[kind]
		var tsz: Vector2 = load(ENV + k[0] + ".png").get_size()
		var w: float = tsz.x * (0.7 if kind in ["tomb", "rock", "rock2"] else 0.35)
		_footprint(pos, w, tsz.y * solid[kind])
	return p


## Va chạm tự tính từ hình: bề ngang = phần đặc của sprite ở dải đáy, sâu = depth_frac chiều cao (tính từ đáy).
## Dùng cho nhà và đạo cụ lớn để mép tường/mái hiên không bị đi xuyên.
func _auto_footprint(tex_name: String, bottom_center: Vector2, depth_frac: float, inset := 2) -> void:
	var img: Image = load(ENV + tex_name + ".png").get_image()
	if img.is_compressed():
		img.decompress()
	var w := img.get_width()
	var h := img.get_height()
	var d := int(h * depth_frac)
	var x0 := w
	var x1 := -1
	for y in range(h - d, h):
		for x in range(w):
			if img.get_pixel(x, y).a > 0.5:
				x0 = mini(x0, x)
				x1 = maxi(x1, x)
	if x1 < 0:
		return
	var left: float = bottom_center.x - floor(w / 2.0) + x0 + inset
	var right: float = bottom_center.x - floor(w / 2.0) + x1 + 1 - inset
	_static_rect(Rect2(left, bottom_center.y - d, right - left, d - 2))


## Vùng va chạm ở chân đế: rộng w, sâu d tính từ đáy sprite lên (người đi phía sau phần trên vẫn được)
func _footprint(bottom_center: Vector2, w: float, d: float) -> void:
	_static_rect(Rect2(bottom_center.x - w / 2.0, bottom_center.y - d, w, maxf(d - 1.0, 4.0)))


func _add_sprite(day: String, pos: Vector2, night := "", night_only := false) -> Node2D:
	var p: Node2D = PROP.new()
	p.kind = "sprite"
	p.position = pos
	p.tex_day = load(ENV + day + ".png") if day != "" else null
	p.tex_night = load(ENV + night + ".png") if night != "" else null
	p.night_only = night_only
	ysort.add_child(p)
	return p


func _add_light(pos: Vector2, radius: float, color: Color, energy := 1.0, flicker := 0.15) -> Node2D:
	var l: Node2D = LIGHT.new()
	l.position = pos
	l.radius = radius
	l.color = color
	l.base_energy = energy
	l.flicker = flicker
	add_child(l)
	return l


func _build_village() -> void:
	# Toạ độ làng = bố cục cũ x2. Nhà x2, đạo cụ x1.5 (theo tỉ lệ Kael ~35 px).
	# Nhà Kael (Farmer's Cottage)
	_add_sprite("bld_cottage", Vector2(240, 500))
	_auto_footprint("bld_cottage", Vector2(240, 500), 0.48)
	_add_light(Vector2(264, 470), 44, Color(1, 0.8, 0.45), 0.7, 0.05)
	# Lò rèn của Garan (Blacksmith Forge) + đe + giá vũ khí
	_add_sprite("bld_forge", Vector2(600, 500))
	_auto_footprint("bld_forge", Vector2(600, 500), 0.48)
	_add_light(Vector2(624, 460), 70, Color(1, 0.55, 0.25), 1.1, 0.2)
	_add_sprite("weapon_rack", Vector2(800, 492))
	_auto_footprint("weapon_rack", Vector2(800, 492), 0.4)
	_add_sprite("cart", Vector2(412, 500))
	_auto_footprint("cart", Vector2(412, 500), 0.45)
	# Nhà Thờ Ánh Sáng
	_add_sprite("bld_church", Vector2(428, 772))
	_auto_footprint("bld_church", Vector2(428, 772), 0.48)
	_add_light(Vector2(428, 730), 56, Color(0.7, 0.85, 1.0), 0.8, 0.02)
	# Nhà dân, chợ, giếng
	_add_sprite("bld_house", Vector2(820, 1260))
	_auto_footprint("bld_house", Vector2(820, 1260), 0.48)
	_add_light(Vector2(840, 1200), 44, Color(1, 0.8, 0.45), 0.7, 0.05)
	# Đài phun nước giữa quảng trường (Elder Maren đứng cạnh ban ngày)
	var fo: Node2D = preload("res://scripts/fountain.gd").new()
	fo.tex = load("res://assets/env/mref/fountain.png")
	fo.position = FOUNTAIN
	ysort.add_child(fo)
	# Giếng nước (đứa trẻ hát đồng dao bên cạnh)
	_add_sprite("well", WELL)
	_auto_footprint("well", WELL, 0.5)
	var wi: Node2D = preload("res://scripts/interactable.gd").new()
	wi.position = WELL
	wi.reach = 34.0
	wi.text_func = func(): return "Uống nước giếng"
	wi.action = func():
		GS.player.hp = minf(GS.player.max_hp, GS.player.hp + 15.0)
		GS.player.stamina = GS.player.max_stamina
		GS.hud.toast("Nước giếng mát lạnh. +15 HP, thể lực đầy")
	add_child(wi)
	_add_sprite("stall", Vector2(600, 1050))
	_auto_footprint("stall", Vector2(600, 1050), 0.45)
	_add_sprite("crates", Vector2(524, 1224))
	_auto_footprint("crates", Vector2(524, 1224), 0.5)
	_add_sprite("hay", Vector2(848, 600))
	_auto_footprint("hay", Vector2(848, 600), 0.5)
	# Khói ống khói (toạ độ = đỉnh ống khói trên sprite)
	_add_smoke(Vector2(240, 500) + Vector2(40, -175), 1.0)
	_add_smoke(Vector2(600, 500) + Vector2(36, -169), 1.6)
	_add_smoke(Vector2(820, 1260) + Vector2(47, -225), 1.0)
	# Lửa trại của lính gác (sáng về đêm)
	_add_campfire(Vector2(880, 912))
	_add_light(Vector2(880, 900), 60, Color(1, 0.6, 0.3), 1.0, 0.3)
	_footprint(Vector2(880, 912), 22, 10)
	_add_sprite("bench", Vector2(880, 944))
	_auto_footprint("bench", Vector2(880, 944), 0.6)
	# Xe ngựa ngoài cổng
	_add_sprite("wagon", Vector2(1096, 912))
	_auto_footprint("wagon", Vector2(1096, 912), 0.45)
	# Nghĩa địa
	for i in range(5):
		for j in range(3):
			_add_prop("tomb", GRAVEYARD.position + Vector2(36 + i * 56, 50 + j * 60))
	_add_prop("torch", GRAVEYARD.position + Vector2(8, 16))
	_add_light(GRAVEYARD.position + Vector2(8, -20), 56, Color(0.75, 0.9, 1.0), 0.8, 0.25)
	# Đuốc cổng
	for pos in [Vector2(936, GATE_Y.x - 8), Vector2(936, GATE_Y.y + 8), Vector2(984, GATE_Y.x - 8), Vector2(984, GATE_Y.y + 8)]:
		_add_prop("torch", pos)
		_add_light(pos + Vector2(0, -42), 64, Color(1, 0.7, 0.35), 1.0, 0.2)
	# Biển chỉ đường
	_add_prop("sign", Vector2(296, 572))
	var sign := INTERACT.new()
	sign.position = Vector2(296, 580)
	sign.text_func = func(): return "Đọc biển"
	sign.action = func():
		GS.hud.show_dialog([["Biển gỗ", "LÀNG PEACEHAVEN\nPhía đông: Cổng làng -> Bìa Rừng Dawnlight -> Trấn Dawnlight.\nPhía bắc: rào thấp (có thể trèo qua).\nTây nam: Nghĩa địa."]])
	add_child(sign)
	# Bụi cây trong làng cho đẹp
	for p in [Vector2(140, 600), Vector2(900, 400), Vector2(660, 1220), Vector2(924, 1060), Vector2(150, 900), Vector2(700, 700)]:
		_add_breakable(p)


func _build_pond() -> void:
	var pond: Node2D = POND_SCRIPT.new()
	pond.position = POND
	add_child(pond)


## Khói bốc lên từ ống khói: hạt vuông kiểu pixel, trôi theo gió nhẹ rồi tan
func _add_smoke(pos: Vector2, amount: float) -> void:
	var p := CPUParticles2D.new()
	p.position = pos
	p.z_index = 3
	p.amount = int(10 * amount)
	p.lifetime = 3.2
	p.preprocess = 3.0
	p.direction = Vector2(0.25, -1)
	p.spread = 12.0
	p.gravity = Vector2(4, -4)
	p.initial_velocity_min = 7.0
	p.initial_velocity_max = 12.0
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(3, 1)
	p.scale_amount_min = 2.0
	p.scale_amount_max = 3.0
	var sc := Curve.new()
	sc.add_point(Vector2(0, 0.6))
	sc.add_point(Vector2(1, 1.6))
	p.scale_amount_curve = sc
	var g := Gradient.new()
	g.set_color(0, Color(0.55, 0.52, 0.5, 0.75))
	g.set_color(1, Color(0.75, 0.73, 0.72, 0.0))
	p.color_ramp = g
	add_child(p)


## Lửa trại động (11 frame 48x48 từ sprite sheet campfire bạn gửi, cắt bằng tools/slice_campfire.py)
func _add_campfire(pos: Vector2) -> void:
	var sf := SpriteFrames.new()
	sf.set_animation_speed("default", 10)
	sf.set_animation_loop("default", true)
	for i in range(11):
		sf.add_frame("default", load(ENV + "campfire_anim/f%02d.png" % i))
	var s := AnimatedSprite2D.new()
	preload("res://scripts/sprite_util.gd").apply_pixel_perfect(s)
	s.sprite_frames = sf
	s.centered = false
	s.offset = Vector2(-24, -37)
	s.position = pos
	s.play("default")
	ysort.add_child(s)


func _blocked_for_tree(p: Vector2) -> bool:
	if POND_SCRIPT.contains(POND, p, 34):
		return true
	if VILLAGE.grow(64).has_point(p):
		return true
	for r in ROADS:
		if (r as Rect2).grow(36).has_point(p):
			return true
	if p.distance_to(CLEARING) < CLEARING_R + 40:
		return true
	if p.distance_to(Vector2(288, 260)) < 80:  # lối ra rào thấp
		return true
	if p.distance_to(Vector2(288, 120)) < 60:
		return true
	for b in BUSHES:
		if p.distance_to(b) < 44:
			return true
	for h in PACK_HOMES:
		if p.distance_to(h) < 76:
			return true
	for t in tree_positions:
		if p.distance_to(t) < 52:
			return true
	return false


func _build_forest() -> void:
	var attempts := 0
	while tree_positions.size() < 300 and attempts < 20000:
		attempts += 1
		var p := Vector2(_rng.randf_range(14, MAP_SIZE.x - 14), _rng.randf_range(20, MAP_SIZE.y - 6))
		if _blocked_for_tree(p):
			continue
		tree_positions.append(p)
		# Cây ngày -> dạng đêm (Rừng Hư Không)
		var r := _rng.randf()
		var pair: Array = TREE_PAIRS[0]
		if r < 0.35:
			pair = TREE_PAIRS[0]
		elif r < 0.65:
			pair = TREE_PAIRS[1]
		elif r < 0.82:
			pair = TREE_PAIRS[2]
		else:
			pair = TREE_PAIRS[3]
		var t := _add_sprite(pair[0], p, pair[1])
		_static_circle(p + Vector2(0, -6), 14 if pair[0] == "tree_oak" else 10)
		if t == null:
			pass
	for b in BUSHES:
		_add_breakable(b)
	# Vòng đá đấu trường
	for i in range(12):
		var a := TAU * i / 12.0
		var p: Vector2 = CLEARING + Vector2(cos(a), sin(a)) * (CLEARING_R - 4)
		if abs(p.y - CLEARING.y) < 18 and p.x < CLEARING.x:
			continue  # lối vào
		_add_prop("rock" if i % 2 == 0 else "rock2", p)
	# Thảm thực vật trang trí (không va chạm)
	var placed := 0
	var tries2 := 0
	while placed < 520 and tries2 < 12000:
		tries2 += 1
		var p := Vector2(_rng.randf_range(10, MAP_SIZE.x - 10), _rng.randf_range(10, MAP_SIZE.y - 4))
		if VILLAGE.grow(16).has_point(p) or p.distance_to(CLEARING) < CLEARING_R - 10 or POND_SCRIPT.contains(POND, p, 6):
			continue
		var on_road := false
		for rr in ROADS:
			if (rr as Rect2).grow(4).has_point(p):
				on_road = true
		if on_road:
			continue
		var near_tree := false
		for t in tree_positions:
			if p.distance_to(t) < 22:
				near_tree = true
				break
		if near_tree:
			continue
		placed += 1
		if _rng.randf() < 0.3:
			_add_sprite("", p, DECOR_NIGHT[_rng.randi() % DECOR_NIGHT.size()], true)
		else:
			var dk: String = DECOR_DAY[_rng.randi() % DECOR_DAY.size()]
			_add_sprite(dk, p)
			if dk in ["log", "stump", "stone"]:
				_auto_footprint(dk, p, 0.45)
	# vài khóm hoa trong làng
	for i in range(40):
		var p := Vector2(_rng.randf_range(VILLAGE.position.x + 12, VILLAGE.end.x - 12), _rng.randf_range(VILLAGE.position.y + 12, VILLAGE.end.y - 12))
		var bad := false
		for rr in ROADS:
			if (rr as Rect2).grow(6).has_point(p):
				bad = true
		if not bad and not GRAVEYARD.grow(6).has_point(p) and not _near_building(p):
			_add_sprite("flower" if i % 3 else "fern", p)
	# Điểm sinh quái trong rừng (trống, không trùng cây)
	var tries := 0
	while forest_points.size() < 40 and tries < 3000:
		tries += 1
		var p := Vector2(_rng.randf_range(520, MAP_SIZE.x - 20), _rng.randf_range(30, MAP_SIZE.y - 20))
		if _rng.randf() < 0.3:
			p = Vector2(_rng.randf_range(30, 500), _rng.randf_range(20, 120))
		if VILLAGE.grow(30).has_point(p):
			continue
		var ok := true
		for t in tree_positions:
			if p.distance_to(t) < 14:
				ok = false
				break
		if ok:
			forest_points.append(p)


## Rải cụm cỏ nhỏ (đung đưa theo gió), cross-fade sang cỏ Hư Không ban đêm
func _scatter_tufts() -> void:
	var placed := 0
	var tries := 0
	while placed < 1100 and tries < 20000:
		tries += 1
		var p := Vector2(_rng.randf_range(8, MAP_SIZE.x - 8), _rng.randf_range(12, MAP_SIZE.y - 4))
		if p.distance_to(CLEARING) < CLEARING_R + 4 or POND_SCRIPT.contains(POND, p, 6) or GRAVEYARD.has_point(p):
			continue
		var bad := false
		for rr in ROADS:
			if (rr as Rect2).grow(3).has_point(p):
				bad = true
		if p.distance_to(PLAZA + Vector2(120, 40)) < 74:
			bad = true
		if VILLAGE.grow(6).has_point(p) and _near_building(p):
			bad = true
		if bad:
			continue
		var v := _rng.randi() % 3
		_add_sprite("tuft_day%d" % v, p, "tuft_night%d" % v)
		placed += 1


func _near_building(p: Vector2) -> bool:
	for r in [Rect2(120, 300, 760, 240), Rect2(760, 540, 140, 80), Rect2(330, 500, 200, 300), Rect2(710, 1000, 220, 280), Rect2(450, 980, 220, 260), Rect2(640, 840, 280, 140)]:
		if (r as Rect2).has_point(p):
			return true
	return false


func is_in_village(p: Vector2) -> bool:
	return VILLAGE.has_point(p)


# ---------------------------------------------------------------- vẽ nền
var night_layer: Node2D
var tex_void: Texture2D
var tex_dirt: Texture2D
var tex_cobble: Texture2D
var fence_tex: Texture2D


func _ready() -> void:
	texture_repeat = CanvasItem.TEXTURE_REPEAT_MIRROR
	tex_void = load(ENV + "ground_void.png")
	tex_dirt = load(ENV + "ground_dirt.png")
	tex_cobble = load(ENV + "ground_cobble.png")
	fence_tex = load(TILES + "fences.png")
	_build_ground_tiles()
	# Lớp phủ ban đêm (Rừng Hư Không) trên nền tile, dưới đạo cụ; hiện dần theo độ tối
	night_layer = Node2D.new()
	night_layer.z_index = -1
	night_layer.draw.connect(_draw_night_layer)
	add_child(night_layer)


func _process(_delta: float) -> void:
	if night_layer:
		night_layer.modulate.a = smoothstep(0.3, 0.8, GS.darkness())


# ---------------------------------------------------------------- nền
## Nền cỏ: một tấm 2048x1408 ghép ngẫu nhiên từ texture cỏ chi tiết (khối 16px lấy mẫu + lật ngẫu nhiên,
## ~34k mảng hình bất định đè lên che đường ghép, thêm mảng đậm/nhạt tần thấp) nên không thấy lặp.
## Đường đất / quảng trường vẽ bằng texture như cũ. Ô tile của bạn: chỉ dùng fences.png.
const TILES := "res://assets/tiles/"


func _build_ground_tiles() -> void:
	var ground := Sprite2D.new()
	ground.texture = load(ENV + "ground_grass_big.png")
	ground.centered = false
	ground.z_index = -1
	add_child(ground)
	var paths := Sprite2D.new()
	paths.texture = load(ENV + "ground_paths.png")
	paths.centered = false
	paths.z_index = -1
	add_child(paths)


func _circle_poly(c: Vector2, r: float, n := 28) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in range(n):
		var a := TAU * i / n
		pts.append(c + Vector2(cos(a), sin(a)) * r)
	return pts


func _draw_textured_circle(ci: CanvasItem, c: Vector2, r: float, tex: Texture2D, tint := Color.WHITE) -> void:
	var pts := _circle_poly(c, r)
	var uvs := PackedVector2Array()
	var ts := tex.get_size()
	for p in pts:
		uvs.append((p - c + Vector2(r, r)) / ts)
	ci.draw_colored_polygon(pts, tint, uvs, tex)


func _draw_paths(ci: CanvasItem, tint: Color) -> void:
	for r in ROADS:
		ci.draw_texture_rect(tex_dirt, r, true, tint)
	_draw_textured_circle(ci, PLAZA + Vector2(120, 40), 68, tex_cobble, tint)


func _draw() -> void:
	# Đường, quảng trường, đấu trường, nấm mộ: một lớp ảnh có viền răng cưa + viền tối 1px (ground_paths.png)
	# Hàng rào đã được đặt vào ysort qua _spawn_fence_sprites() để nhân vật đi trước/sau đúng chiều sâu.
	pass


func _draw_night_layer() -> void:
	var ci := night_layer
	# phủ tím than lên rừng (trong làng nhẹ hơn)
	var tint := Color(0.22, 0.08, 0.32, 0.45)
	var v := VILLAGE
	ci.draw_rect(Rect2(0, 0, MAP_SIZE.x, v.position.y), tint)
	ci.draw_rect(Rect2(0, v.end.y, MAP_SIZE.x, MAP_SIZE.y - v.end.y), tint)
	ci.draw_rect(Rect2(0, v.position.y, v.position.x, v.size.y), tint)
	ci.draw_rect(Rect2(v.end.x, v.position.y, MAP_SIZE.x - v.end.x, v.size.y), tint)
	ci.draw_rect(v, Color(0.22, 0.08, 0.32, 0.2))


## Hàng rào bằng fences.png (4x4 ô 16px): cột = nối ngang (0 không, 1 phải, 2 hai bên, 3 trái),
## hàng = nối dọc (0 xuống, 1 hai đầu, 2 lên, 3 không). Đoạn rào thấp = cọc đơn.
func _fence_cells() -> Dictionary:
	var cells := {}
	var v := VILLAGE
	var x0 := int(v.position.x / T)
	var x1 := int(v.end.x / T)
	var y0 := int(v.position.y / T)
	var y1 := int(v.end.y / T)
	for x in range(x0, x1 + 1):
		for y in [y0, y1]:
			cells[Vector2i(x, y)] = true
	for y in range(y0, y1 + 1):
		for x in [x0, x1]:
			var py := y * T
			if x == x1 and py >= GATE_Y.x and py < GATE_Y.y:
				continue
			cells[Vector2i(x, y)] = true
	return cells


func _spawn_fence_sprites() -> void:
	if fence_tex == null:
		fence_tex = load(TILES + "fences.png")
	var cells := _fence_cells()
	var y0 := int(VILLAGE.position.y / T)
	for c in cells:
		var cc: Vector2i = c
		var low: bool = cc.y == y0 and cc.x * T >= BREACH_X.x and cc.x * T < BREACH_X.y
		var col := 0
		var row := 3
		if not low:
			var l := cells.has(cc + Vector2i.LEFT) and not _is_low(cc + Vector2i.LEFT, y0)
			var r := cells.has(cc + Vector2i.RIGHT) and not _is_low(cc + Vector2i.RIGHT, y0)
			var u := cells.has(cc + Vector2i.UP)
			var d := cells.has(cc + Vector2i.DOWN)
			col = 2 if (l and r) else (1 if r else (3 if l else 0))
			row = 1 if (u and d) else (0 if d else (2 if u else 3))
		var sp := Sprite2D.new()
		sp.texture = fence_tex
		sp.region_enabled = true
		sp.region_rect = Rect2(col * T, row * T, T, T)
		sp.centered = false
		sp.offset = Vector2(-T * 0.5, -T)
		sp.position = Vector2(cc) * T + Vector2(0, T * 0.5)
		ysort.add_child(sp)


func _is_low(c: Vector2i, y0: int) -> bool:
	return c.y == y0 and c.x * T >= BREACH_X.x and c.x * T < BREACH_X.y


## Bụi cây chém được (lá văng rồi biến mất)
func _add_breakable(pos: Vector2) -> void:
	var n: Node2D = preload("res://scripts/breakable.gd").new()
	n.position = pos
	ysort.add_child(n)
