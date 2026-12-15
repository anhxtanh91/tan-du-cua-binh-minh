extends Node2D
const VILLAGER := preload("res://scripts/npc_villager.gd")
const FOUNTAIN := preload("res://scripts/fountain.gd")
const BUNTING := preload("res://scripts/bunting.gd")
const BENCH := preload("res://scripts/bench.gd")
const BREAKABLE := preload("res://scripts/breakable.gd")
## [ảnh, biển tên, người bán, câu chào, hoạt ảnh]
const MARKET_THEMES := [
	["nongsan", "SẠP NÔNG SẢN", "Bà bán rau", "Rau củ mới hái sáng nay! Tối là phải dọn hàng về sớm.", {"idle": [[24, 47], 1.4, true], "walk": [[48, 49, 50, 51], 4, true]}],
	["vukhi", "VŨ KHÍ & GIÁP", "Lão bán đồ sắt", "Hôm nay có hàng mới! Kiếm, khiên, rìu... toàn đồ rèn tay.", {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}],
	["duoclieu", "DƯỢC LIỆU", "Người bán thuốc", "Thuốc hồi máu, dầu đèn, nước thánh. Đi đường đêm thì phải có.", {"idle": [[21, 37], 1.6, true], "walk": [[38, 39, 40, 41], 6, true]}],
	["ca", "CÁ & THỰC PHẨM", "Ông bán cá", "Cá từ Bến Thuyền Gió đây. Tươi lắm, còn giãy!", {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}],
	["vai", "VẢI & TRANG BỊ", "Cô bán vải", "Vải từ Thành Phố Cảng, dệt tay cả đấy.", {"idle": [[24, 47], 1.4, true], "walk": [[48, 49, 50, 51], 4, true]}],
]
## Thế giới mở Aethelgard bao quanh khối làng cũ. Dữ liệu sinh từ bản đồ của bạn (tools/gen_world.py):
## lưới biome 16px vẽ bằng shader, va chạm gộp sẵn, đạo cụ/cây/công trình sinh theo ô (chunk) quanh người chơi.

const D := preload("res://scripts/world_data.gd")
const PROP := preload("res://scripts/prop.gd")
const LIGHT := preload("res://scripts/light_source.gd")
const INTERACT := preload("res://scripts/interactable.gd")
const SU := preload("res://scripts/sprite_util.gd")
const ENV := "res://assets/env/"
const WRES := "res://assets/world/"
const CHUNK := 512
const BLOCK := Rect2(0, 0, 2048, 1408)        # khối làng cũ (vẽ riêng)
const TREE_PAIRS := [["tree_oak", "tree_void"], ["tree_pine", "tree_dead"], ["tree_fruit", "tree_willow"], ["tree_birch", "tree_dead"]]

var ysort: Node2D
var img: Image
var chunks := {}                 # Vector2i -> Array[Node]
var _queue: Array[Vector2i] = []
var _places_by_chunk := {}       # Vector2i -> Array[place]
var _junc_by_chunk := {}         # Vector2i -> Array[junction]
var _foot_cache := {}
var _region_t := 0.0
var current_place := ""
var bounds: Rect2


func build(sort_root: Node2D) -> void:
	ysort = sort_root
	z_index = -12
	img = (load(WRES + "biome.png") as Texture2D).get_image()
	if img.is_compressed():
		img.decompress()
	bounds = Rect2(D.GRID_ORIGIN, Vector2(D.GRID_SIZE) * D.CELL)
	_build_ground()
	_build_collision()
	for p in D.PLACES:
		var c := _chunk_of(p[1])
		if not _places_by_chunk.has(c):
			_places_by_chunk[c] = []
		_places_by_chunk[c].append(p)
	for j in D.JUNCTIONS:
		var c := _chunk_of(j[0])
		if not _junc_by_chunk.has(c):
			_junc_by_chunk[c] = []
		_junc_by_chunk[c].append(j)


func bio(w: Vector2) -> int:
	var c := Vector2i(((w - D.GRID_ORIGIN) / D.CELL).floor())
	if c.x < 0 or c.y < 0 or c.x >= D.GRID_SIZE.x or c.y >= D.GRID_SIZE.y:
		return D.SEA
	return int(round(img.get_pixel(c.x, c.y).r * 255.0))


func is_blocked(w: Vector2) -> bool:
	return bio(w) in [D.SEA, D.MOUNTAIN, D.DARK_MTN, D.WATER, D.RIFT, D.WALL, D.SWAMP_WATER, D.VOID, D.CRATER, D.SNOW, D.DARK_WATER]


func _build_ground() -> void:
	var s := Sprite2D.new()
	s.texture = load(WRES + "biome.png")
	s.centered = false
	s.position = D.GRID_ORIGIN
	s.scale = Vector2(D.CELL, D.CELL)
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/overworld.gdshader")
	m.set_shader_parameter("biome", s.texture)
	m.set_shader_parameter("grass_tex", load(ENV + "ground_grass_big.png"))
	m.set_shader_parameter("atlas", load(WRES + "terrain_atlas.png"))
	m.set_shader_parameter("road_sdf", load(WRES + "road.png"))
	m.set_shader_parameter("biome_hi", load(WRES + "biome_hi.png"))
	m.set_shader_parameter("grid_origin", D.GRID_ORIGIN)
	m.set_shader_parameter("grid_size", Vector2(D.GRID_SIZE))
	m.set_shader_parameter("cell", float(D.CELL))
	s.material = m
	add_child(s)


func _build_collision() -> void:
	var body := StaticBody2D.new()
	body.collision_layer = 1
	add_child(body)
	var r: Array = D.RECTS
	for i in range(0, r.size(), 4):
		var rect := Rect2(D.GRID_ORIGIN + Vector2(r[i], r[i + 1]) * D.CELL, Vector2(r[i + 2], r[i + 3]) * D.CELL)
		if rect.intersects(BLOCK.grow(-4)):
			rect = _clip_outside(rect)
			if rect.size.x <= 0:
				continue
		var cs := CollisionShape2D.new()
		var sh := RectangleShape2D.new()
		sh.size = rect.size
		cs.shape = sh
		cs.position = rect.get_center()
		body.add_child(cs)


## Ô chặn chạm vào khối làng: bỏ phần bên trong (làng có va chạm riêng)
func _clip_outside(r: Rect2) -> Rect2:
	if r.position.y >= BLOCK.end.y - 4 or r.end.y <= 4:
		return r
	if r.end.x <= BLOCK.position.x + 4 or r.position.x >= BLOCK.end.x - 4:
		return r
	return Rect2()


# ---------------------------------------------------------------- chunk
func _chunk_of(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x / CHUNK), floori(p.y / CHUNK))


func _process(delta: float) -> void:
	var pl = GS.player
	if pl == null:
		return
	var pc := _chunk_of(pl.global_position)
	var want := {}
	for dy in range(-1, 2):
		for dx in range(-2, 3):
			want[pc + Vector2i(dx, dy)] = true
	for c in want:
		if not chunks.has(c) and not _queue.has(c):
			_queue.append(c)
	# bỏ chunk xa
	for c in chunks.keys():
		var cc: Vector2i = c
		if abs(cc.x - pc.x) > 3 or abs(cc.y - pc.y) > 2:
			for n in chunks[c]:
				if is_instance_valid(n):
					n.queue_free()
			chunks.erase(c)
	# sinh 1 chunk mỗi khung hình (gần nhất trước)
	if not _queue.is_empty():
		_queue.sort_custom(func(a, b): return (a - pc).length_squared() < (b - pc).length_squared())
		var c: Vector2i = _queue.pop_front()
		if not chunks.has(c):
			chunks[c] = _gen_chunk(c)
	_region_t -= delta
	if _region_t <= 0.0:
		_region_t = 0.4
		_update_region(pl.global_position)


func _update_region(p: Vector2) -> void:
	var best := ""
	var best_r := 1e9
	for pl in D.PLACES:
		var r: float = pl[3]
		if r < best_r and p.distance_to(pl[1]) < r:
			best = pl[0]
			best_r = r
	if best != current_place:
		current_place = best
		if best != "" and GS.hud and GS.hud.has_method("show_region"):
			GS.hud.show_region(best)


func place_at(p: Vector2) -> String:
	_update_region(p)
	return current_place


# ---------------------------------------------------------------- tạo đối tượng
var _cur: Array = []
var _body: StaticBody2D


func _gen_chunk(c: Vector2i) -> Array:
	_cur = []
	var origin := Vector2(c) * CHUNK
	var area := Rect2(origin, Vector2(CHUNK, CHUNK))
	if not area.intersects(bounds):
		return _cur
	_body = StaticBody2D.new()
	_body.collision_layer = 1
	add_child(_body)
	_cur.append(_body)
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(c) + 99
	var avoid: Array[Vector2] = []
	if _places_by_chunk.has(c):
		for pl in _places_by_chunk[c]:
			_build_place(pl, rng)
			avoid.append(pl[1])
	if _junc_by_chunk.has(c):
		for j in _junc_by_chunk[c]:
			_build_junction(j, rng)
			avoid.append(j[0])
	# cây (lưới thưa)
	var step := 40
	for gy in range(0, CHUNK, step):
		for gx in range(0, CHUNK, step):
			var p := (origin + Vector2(gx, gy) + Vector2(rng.randf_range(0, step), rng.randf_range(0, step))).floor()
			if BLOCK.grow(40).has_point(p) or _near(avoid, p, 170.0):
				continue
			var b := bio(p)
			var r := rng.randf()
			if _near_road(p, 34.0):
				continue
			match b:
				D.FOREST:
					if r < 0.5:
						_tree(p, rng)
				D.GRASS:
					if r < 0.025:
						_tree(p, rng)
				D.SWAMP_FOREST:
					if r < 0.35:
						_tree_kind(p, "tree_willow" if rng.randf() < 0.6 else "tree_dead", "tree_dead")
				D.SWAMP:
					if r < 0.06:
						_tree_kind(p, "tree_dead", "")
				D.MUSHROOM:
					if r < 0.18:
						_tree_kind(p, "tree_fruit", "tree_void", Color(0.85, 0.65, 1.0))
				D.DEADFOREST:
					if r < 0.45:
						_tree_kind(p, "tree_dead", "")
				D.DARK:
					if r < 0.04:
						_tree_kind(p, "tree_dead", "")
				D.MOUNTAIN:
					if r < 0.08:
						_deco(p, "tree_pine", "tree_dead")
				D.PLATEAU:
					if r < 0.02:
						_tree_kind(p, "tree_birch", "tree_dead")
	# trang trí (lưới dày)
	step = 22
	for gy in range(0, CHUNK, step):
		for gx in range(0, CHUNK, step):
			var p := (origin + Vector2(gx, gy) + Vector2(rng.randf_range(0, step), rng.randf_range(0, step))).floor()
			if BLOCK.grow(8).has_point(p) or _near(avoid, p, 110.0):
				continue
			var b := bio(p)
			var r := rng.randf()
			match b:
				D.GRASS, D.FOREST:
					if r < 0.11:
						var v := rng.randi() % 3
						_deco(p, "tuft_day%d" % v, "tuft_night%d" % v)
					elif r < 0.14:
						_deco(p, "flower" if rng.randf() < 0.6 else "fern", "")
					elif r < 0.145 and not _near_road(p, 20.0):
						_breakable(p)
					elif r < 0.152:
						_deco(p, "", ["thorns", "crystal", "stump_night"][rng.randi() % 3], true)
				D.PLATEAU:
					if r < 0.06:
						_deco(p, "tuft_day%d" % (rng.randi() % 3), "tuft_night0")
					elif r < 0.075:
						_deco(p, "crystal", "")
					elif r < 0.085 and not _near_road(p, 20.0):
						_solid_prop(p, "rock2")
				D.ROCKY:
					if r < 0.06 and not _near_road(p, 20.0):
						_solid_prop(p, "rock" if rng.randf() < 0.5 else "rock2")
					elif r < 0.1:
						_deco(p, "stone", "")
				D.MOUNTAIN, D.DARK_MTN, D.SNOW:
					if r < 0.12:
						_deco(p, "rock" if rng.randf() < 0.5 else "rock2", "", false, b != D.MOUNTAIN)
				D.SAND:
					if r < 0.02:
						_deco(p, "stone", "")
				D.SWAMP, D.SWAMP_FOREST:
					if r < 0.06:
						_deco(p, "mushroom", "")
					elif r < 0.09:
						_deco(p, "fern", "")
					elif r < 0.1:
						_deco(p, "log", "")
				D.MUSHROOM:
					if r < 0.12:
						var n := _deco(p, "mushroom", "")
						n.scale = Vector2.ONE * (2.0 if rng.randf() < 0.3 else 1.0)
						n.modulate = Color(1.0, 0.75, 1.0)
				D.DARK, D.DEADFOREST:
					if r < 0.05:
						_deco(p, "thorns", "")
					elif r < 0.065:
						_deco(p, "stump_night", "")
					elif r < 0.07:
						_deco(p, "crystal", "")
				D.BATTLE:
					if r < 0.03 and not _near_road(p, 20.0):
						_solid_prop(p, "tomb")
					elif r < 0.06:
						_deco(p, "stone", "")
					elif r < 0.07:
						_deco(p, "stump", "")
					elif r < 0.085:
						_deco(p, "thorns", "")
				D.COBBLE:
					pass
	# nhà trong thành phố
	_city_houses(origin, rng)
	return _cur


func _near(list: Array[Vector2], p: Vector2, d: float) -> bool:
	for q in list:
		if p.distance_to(q) < d:
			return true
	return false


func _near_road(p: Vector2, d: float) -> bool:
	for o in [Vector2.ZERO, Vector2(d, 0), Vector2(-d, 0), Vector2(0, d), Vector2(0, -d)]:
		var b := bio(p + o)
		if b == D.ROAD or b == D.BRIDGE:
			return true
	return false


func _add(n: Node) -> Node:
	ysort.add_child(n)
	_cur.append(n)
	return n


func _sprite(day: String, pos: Vector2, night := "", night_only := false, dir := ENV) -> Node2D:
	var p: Node2D = PROP.new()
	p.kind = "sprite"
	p.position = pos
	p.tex_day = load(dir + day + ".png") if day != "" else null
	p.tex_night = load(dir + night + ".png") if night != "" else null
	p.night_only = night_only
	_add(p)
	return p


func _deco(p: Vector2, day: String, night: String, night_only := false, dark := false) -> Node2D:
	var n := _sprite(day, p, night, night_only)
	if dark:
		n.modulate = Color(0.55, 0.5, 0.65)
	return n


func _tree(p: Vector2, rng: RandomNumberGenerator) -> void:
	var r := rng.randf()
	var pair: Array = TREE_PAIRS[0] if r < 0.35 else (TREE_PAIRS[1] if r < 0.65 else (TREE_PAIRS[2] if r < 0.82 else TREE_PAIRS[3]))
	_tree_kind(p, pair[0], pair[1])


func _tree_kind(p: Vector2, day: String, night: String, tint := Color.WHITE) -> void:
	if is_blocked(p) or is_blocked(p + Vector2(0, -6)):
		return
	var n := _sprite(day, p, night)
	n.modulate = tint
	_circle(p + Vector2(0, -6), 13.0 if day == "tree_oak" else 9.0)


func _circle(p: Vector2, r: float) -> void:
	var cs := CollisionShape2D.new()
	var sh := CircleShape2D.new()
	sh.radius = r
	cs.shape = sh
	cs.position = p
	_body.add_child(cs)


func _rect(r: Rect2) -> void:
	var cs := CollisionShape2D.new()
	var sh := RectangleShape2D.new()
	sh.size = r.size
	cs.shape = sh
	cs.position = r.get_center()
	_body.add_child(cs)


func _solid_prop(p: Vector2, kind: String) -> void:
	var n: Node2D = PROP.new()
	n.kind = kind
	n.position = p
	_add(n)
	var k: Array = PROP.SPRITE_KINDS[kind]
	var tsz: Vector2 = (load(ENV + k[0] + ".png") as Texture2D).get_size()
	var w: float = tsz.x * (0.7 if kind in ["tomb", "rock", "rock2", "bush"] else 0.35)
	var d: float = tsz.y * (0.35 if kind == "tomb" else 0.4)
	_rect(Rect2(p.x - w / 2, p.y - d, w, maxf(d - 1, 4)))


## Sprite có va chạm theo chân đế (tính từ phần đặc ở dải đáy của hình)
func _building(tex: String, p: Vector2, depth := 0.42, dir := ENV, tint := Color.WHITE) -> Node2D:
	var n := _sprite(tex, p, "", false, dir)
	n.modulate = tint
	var key := dir + tex
	if not _foot_cache.has(key):
		var im: Image = (load(dir + tex + ".png") as Texture2D).get_image()
		if im.is_compressed():
			im.decompress()
		var w := im.get_width()
		var h := im.get_height()
		var x0 := w
		var x1 := -1
		var dd := int(h * depth)
		for y in range(h - dd, h):
			for x in range(w):
				if im.get_pixel(x, y).a > 0.5:
					x0 = mini(x0, x)
					x1 = maxi(x1, x)
		_foot_cache[key] = [x0, x1, w, dd]
	var f: Array = _foot_cache[key]
	if f[1] >= 0:
		var left: float = p.x - floor(f[2] / 2.0) + f[0] + 2
		var right: float = p.x - floor(f[2] / 2.0) + f[1] - 1
		_rect(Rect2(left, p.y - f[3], right - left, f[3] - 2))
	return n


func _light(p: Vector2, radius: float, color: Color, energy := 0.9, flicker := 0.1) -> void:
	var l: Node2D = LIGHT.new()
	l.position = p
	l.radius = radius
	l.color = color
	l.base_energy = energy
	l.flicker = flicker
	add_child(l)
	_cur.append(l)


func _campfire(p: Vector2) -> void:
	var sf := SpriteFrames.new()
	sf.set_animation_speed("default", 10)
	sf.set_animation_loop("default", true)
	for i in range(11):
		sf.add_frame("default", load(ENV + "campfire_anim/f%02d.png" % i))
	var s := AnimatedSprite2D.new()
	SU.apply_pixel_perfect(s)
	s.sprite_frames = sf
	s.centered = false
	s.offset = Vector2(-24, -37)
	s.position = p
	s.play("default")
	_add(s)
	_rect(Rect2(p.x - 12, p.y - 8, 24, 8))
	_light(p + Vector2(0, -10), 90, Color(1, 0.6, 0.3), 1.1, 0.25)


func _sign(p: Vector2, name: String) -> void:
	var n: Node2D = PROP.new()
	n.kind = "sign"
	n.position = p
	_add(n)
	_rect(Rect2(p.x - 4, p.y - 4, 8, 4))
	var it := INTERACT.new()
	it.position = p
	it.reach = 26.0
	it.text_func = func(): return "Đọc biển"
	it.action = func(): GS.hud.show_dialog([["Biển chỉ đường", name]])
	add_child(it)
	_cur.append(it)


## Tìm điểm đi được gần p (không phải đường) để đặt đồ
func _free_spot(p: Vector2, rng: RandomNumberGenerator, rad: float, allow_road := false) -> Vector2:
	for i in range(14):
		var q := p + Vector2(rng.randf_range(-rad, rad), rng.randf_range(-rad * 0.7, rad * 0.7))
		var b := bio(q)
		if not is_blocked(q) and not is_blocked(q + Vector2(0, -8)) and (allow_road or (b != D.ROAD and b != D.BRIDGE)):
			return q.floor()
	return Vector2.INF


func _build_place(pl: Array, rng: RandomNumberGenerator) -> void:
	var name: String = pl[0]
	var c: Vector2 = pl[1]
	var kind: String = pl[2]
	match kind:
		"home", "region", "city":
			if kind == "region" and (name.begins_with("Đèo") or name.begins_with("Cầu")):
				var q := _free_spot(c, rng, 60)
				if q != Vector2.INF:
					_sign(q, name)
			return
		"pass":
			var q := _free_spot(c, rng, 60)
			if q != Vector2.INF:
				_sign(q, name)
		"village", "village_small":
			var houses := [["bld_cottage", Vector2(-170, -70)], ["bld_house", Vector2(140, -90)], ["bld_cottage", Vector2(-60, 150)], ["bld_forge", Vector2(200, 140)]]
			var spread := 1.8 if _junction_near(c, 260.0) else 1.0   # chừa chỗ cho quảng trường chợ
			for h in houses:
				var q: Vector2 = c + h[1] * spread
				if _area_ok(q, 80, 30):
					_building(h[0], q)
					_light(q + Vector2(20, -40), 50, Color(1, 0.8, 0.45), 0.7, 0.05)
			var w := _free_spot(c, rng, 30)
			if w != Vector2.INF and not _junction_near(c, 260.0):
				_building("well", w, 0.5)
				_drink_spot(w)
			for k in ([] if _junction_near(c, 260.0) else ["crates", "hay", "stall"]):
				var q := _free_spot(c, rng, 120)
				if q != Vector2.INF:
					_building(k, q, 0.45)
			_sign_near(c, name, rng)
		"camp":
			var f := _free_spot(c, rng, 20)
			if f != Vector2.INF:
				_campfire(f)
			for k in ["wagon", "crates", "hay", "log", "stall"]:
				var q := _free_spot(c, rng, 90)
				if q != Vector2.INF:
					_building(k, q, 0.45)
			_sign_near(c, name, rng)
		"shrine":
			for o in [Vector2.ZERO, Vector2(0, -80), Vector2(-120, 0), Vector2(120, 0), Vector2(0, 90), Vector2(-120, -80), Vector2(120, -80)]:
				if _area_ok(c + o, 90, 30):
					_building("bld_church", c + o)
					c = c + o
					break
			for dx in [-110, 110]:
				var q := c + Vector2(dx, 30)
				if not is_blocked(q):
					_solid_prop(q, "torch")
					_light(q + Vector2(0, -24), 60, Color(1, 0.85, 0.5), 0.9, 0.1)
			_deco(c + Vector2(60, 40), "crystal", "")
			_sign_near(c, name, rng)
		"shrine_ruin", "ruins", "graveyard", "battlefield":
			for i in range(10 if kind != "battlefield" else 14):
				var q := _free_spot(c, rng, 130)
				if q == Vector2.INF:
					continue
				var r := rng.randf()
				if kind == "graveyard" or (kind == "battlefield" and r < 0.6):
					_solid_prop(q, "tomb")
				elif r < 0.55:
					_building("pillar" if rng.randf() < 0.6 else "pillar_full", q, 0.25, WRES)
				elif r < 0.8:
					_solid_prop(q, "rock2")
				else:
					_deco(q, "stone", "")
			if kind == "shrine_ruin":
				_deco(c + Vector2(10, 20), "crystal", "")
				_light(c, 70, Color(0.7, 0.4, 1.0), 0.8, 0.2)
			_sign_near(c, name, rng)
		"tower", "tower_ruin", "tower_dark", "lighthouse", "outpost":
			var tex := "tower" if kind == "outpost" else kind
			var q := c if not is_blocked(c) else _free_spot(c, rng, 60)
			if q != Vector2.INF:
				_building(tex, q, 0.12, WRES)
				if kind != "tower_ruin":
					_light(q + Vector2(0, -70), 70, Color(0.75, 0.45, 1.0) if kind == "tower_dark" else Color(1, 0.8, 0.45), 1.0, 0.1)
			if kind == "outpost":
				var f := _free_spot(c, rng, 80)
				if f != Vector2.INF:
					_campfire(f)
				var w := _free_spot(c, rng, 80)
				if w != Vector2.INF:
					_building("weapon_rack", w, 0.4)
			_sign_near(c, name, rng)
		"fort", "fort_dark":
			var q := c if _area_ok(c, 80, 20) else _free_spot(c, rng, 60)
			if q != Vector2.INF:
				_building(kind, q, 0.2, WRES)
				for dx in [-50, 50]:
					_light(q + Vector2(dx, -50), 60, Color(0.75, 0.45, 1.0) if kind == "fort_dark" else Color(1, 0.8, 0.45), 0.9, 0.1)
			_sign_near(c, name, rng)
		"dark_spire":
			_building("dark_spire", c, 0.1, WRES)
			_light(c + Vector2(0, -170), 110, Color(0.75, 0.4, 1.0), 1.3, 0.3)
			for i in range(8):
				var q := _free_spot(c, rng, 110)
				if q != Vector2.INF:
					_deco(q, "crystal" if i % 2 else "thorns", "")
		"cave", "void_gate":
			var q := c if not is_blocked(c) else _free_spot(c, rng, 60)
			if q != Vector2.INF:
				_building("cave_void" if kind == "void_gate" else "cave", q, 0.5, WRES)
				if kind == "void_gate":
					_light(q + Vector2(0, -14), 90, Color(0.75, 0.4, 1.0), 1.4, 0.35)
			_sign_near(c, name, rng)
		"mine", "crystal_mine":
			_building("cave", c, 0.5, WRES)
			for i in range(7):
				var q := _free_spot(c, rng, 90)
				if q == Vector2.INF:
					continue
				if kind == "crystal_mine" or i % 3 == 0:
					_deco(q, "crystal", "")
				else:
					_solid_prop(q, "rock" if i % 2 else "rock2")
			var cq := _free_spot(c, rng, 70)
			if cq != Vector2.INF:
				_building("cart", cq, 0.45)
			if kind == "crystal_mine":
				_light(c, 90, Color(0.6, 0.9, 1.0), 0.9, 0.05)
			_sign_near(c, name, rng)
		"port":
			for k in ["crates", "crates", "wagon", "hay"]:
				var q := _free_spot(c, rng, 70)
				if q != Vector2.INF:
					_building(k, q, 0.45)
			var lq := _free_spot(c, rng, 40)
			if lq != Vector2.INF:
				_solid_prop(lq, "torch")
				_light(lq + Vector2(0, -24), 60, Color(1, 0.85, 0.5), 0.9, 0.1)
			_sign_near(c, name, rng)


func _sign_near(c: Vector2, name: String, rng: RandomNumberGenerator) -> void:
	# ưu tiên cạnh đường
	for i in range(20):
		var q := c + Vector2(rng.randf_range(-140, 140), rng.randf_range(-100, 100))
		if _near_road(q, 26.0) and not is_blocked(q) and bio(q) != D.ROAD and bio(q) != D.BRIDGE:
			_sign(q.floor(), name)
			return
	var q2 := _free_spot(c, rng, 80)
	if q2 != Vector2.INF:
		_sign(q2, name)


func _area_ok(p: Vector2, half_w: float, depth: float) -> bool:
	for o in [Vector2(-half_w, 0), Vector2(half_w, 0), Vector2(-half_w, -depth), Vector2(half_w, -depth), Vector2.ZERO, Vector2(0, 8)]:
		var b := bio(p + o)
		if is_blocked(p + o) or b == D.ROAD or b == D.BRIDGE:
			return false
	return true


## Thành phố Aethelport: dãy nhà trên nền đá lát, chừa đường phố
func _city_houses(origin: Vector2, rng: RandomNumberGenerator) -> void:
	var kinds := ["bld_house", "bld_cottage", "bld_house", "bld_forge", "bld_cottage"]
	for gy in range(0, CHUNK, 170):
		for gx in range(0, CHUNK, 200):
			var p := origin + Vector2(gx + 100, gy + 160)
			if bio(p) != D.COBBLE:
				continue
			var k: String = kinds[rng.randi() % kinds.size()]
			if not _city_ok(p, 96, 60):
				# chỗ hẹp: đồ lặt vặt
				var q := p + Vector2(rng.randf_range(-40, 40), rng.randf_range(-30, 0))
				if _city_ok(q, 20, 10):
					_building(["crates", "stall", "hay", "well"][rng.randi() % 4], q.floor(), 0.45)
				continue
			_building(k, p)
			if rng.randf() < 0.5:
				_solid_prop(p + Vector2(-110, 4), "torch")
				_light(p + Vector2(-110, -20), 60, Color(1, 0.85, 0.5), 0.8, 0.1)


func _city_ok(p: Vector2, half_w: float, depth: float) -> bool:
	for o in [Vector2(-half_w, 0), Vector2(half_w, 0), Vector2(-half_w, -depth), Vector2(half_w, -depth), Vector2.ZERO, Vector2(0, 12), Vector2(-half_w, 12), Vector2(half_w, 12)]:
		if bio(p + o) != D.COBBLE:
			return false
	return true


func _junction_near(p: Vector2, d: float) -> bool:
	for j in D.JUNCTIONS:
		if p.distance_to(j[0]) < d:
			return true
	return false


## Ngã đường: quảng trường (chợ / giếng) hoặc chỉ biển chỉ đường nếu giữa rừng
func _build_junction(j: Array, rng: RandomNumberGenerator) -> void:
	var c: Vector2 = j[0]
	var kind: String = j[1]
	var r: float = j[2]
	var angs: Array = j[3].duplicate()
	var text: String = j[4] if j[4] != "" else "Ngã đường"
	angs.sort()
	# hướng trống giữa các nhánh đường, khoảng trống lớn trước
	var gaps := []
	for i in angs.size():
		var a0: float = angs[i]
		var a1: float = angs[(i + 1) % angs.size()] + (TAU if i == angs.size() - 1 else 0.0)
		gaps.append([a1 - a0, (a0 + a1) * 0.5])
	gaps.sort_custom(func(x, y): return x[0] > y[0])
	var dir := func(k: int) -> Vector2:
		var g: Array = gaps[k % gaps.size()]
		return Vector2.from_angle(g[1])
	match kind:
		"sign":
			var q: Vector2 = (c + dir.call(0) * 34.0).floor()
			if not is_blocked(q):
				_sign(q, text)
		"market":
			# giữa quảng trường đã có công trình của địa danh (tháp, lửa trại...) thì không đặt giếng
			var busy := false
			for pl in D.PLACES:
				if pl[2] not in ["village", "village_small", "home", "region", "pass"] and c.distance_to(pl[1]) < 230.0:
					busy = true
			# giữa chợ: đài phun nước (ấn F để uống)
			if not busy:
				var fo: Node2D = FOUNTAIN.new()
				fo.position = c + Vector2(0, 16)
				_add(fo)
				_light(c + Vector2(0, -6), 80, Color(0.7, 0.85, 1.0), 0.35, 0.02)
			var free_at := func(q: Vector2, half: float) -> bool:
				for b in angs:
					var bd := Vector2.from_angle(float(b))
					var rel := q - c
					if rel.dot(bd) > -20.0 and absf(rel.cross(bd)) < 30.0 + half:
						return false
				for pl in D.PLACES:
					if busy and pl[2] not in ["village", "village_small", "home", "region", "pass"] and q.distance_to(pl[1]) < 110.0:
						return false
				return not is_blocked(q) and not is_blocked(q + Vector2(-half, 0)) and not is_blocked(q + Vector2(half, 0))
			# sạp theo chủ đề xếp vòng quanh đài nước, chừa các nhánh đường; người bán đứng sau quầy
			var slots: Array[Vector2] = []
			var ring := r - 48.0
			for k in 36:
				var a := -PI / 2.0 + TAU * k / 36.0
				var q := (c + Vector2.from_angle(a) * Vector2(ring, ring * 0.8)).floor()
				var ok: bool = free_at.call(q, 36.0)
				for o in slots:
					if absf(o.x - q.x) < 80.0 and absf(o.y - q.y) < 76.0:
						ok = false
				if ok:
					slots.append(q)
			var gi := int(absf(c.x + c.y)) % MARKET_THEMES.size()
			for k in slots.size():
				_market_stall(slots[k], MARKET_THEMES[(gi + k) % MARKET_THEMES.size()])
			# ghế quanh đài nước
			for bq0 in [c + Vector2(-62, 46), c + Vector2(62, 46), c + Vector2(0, -44)]:
				var bq: Vector2 = bq0.floor()
				var clear: bool = free_at.call(bq, 26.0)
				for o in slots:
					if absf(o.x - bq.x) < 70.0 and absf(o.y - bq.y) < 50.0:
						clear = false
				if clear:
					var bn: Node2D = BENCH.new()
					bn.position = bq
					_add(bn)
			# cờ dây căng ngang lối vào ở mỗi nhánh đường
			for b in angs:
				var bd := Vector2.from_angle(float(b))
				var e := (c + bd * Vector2(r - 4.0, (r - 4.0) * 0.85)).floor()
				var perp := Vector2(-bd.y, bd.x) * 36.0
				if is_blocked(e + perp) or is_blocked(e - perp):
					continue
				var bt: Node2D = BUNTING.new()
				bt.position = e
				bt.a = -perp
				bt.b = perp
				_add(bt)
				_rect(Rect2(e.x - perp.x - 2, e.y - perp.y - 3, 4, 3))
				_rect(Rect2(e.x + perp.x - 2, e.y + perp.y - 3, 4, 3))
			# đèn ở mép quảng trường, giữa các nhánh đường
			for k in mini(gaps.size(), 4):
				var lq: Vector2 = (c + dir.call(k) * (r - 6.0) * Vector2(1.0, 0.85)).floor()
				var clear := true
				for o in slots:
					if absf(o.x - lq.x) < 90.0 and absf(o.y - lq.y) < 60.0:
						clear = false
				if clear and not is_blocked(lq):
					_solid_prop(lq, "torch")
					_light(lq + Vector2(0, -24), 60, Color(1, 0.85, 0.5), 0.9, 0.1)
			# dân đi chợ và lính gác
			var walkers := [["Bà lão đi chợ", {"idle": [[24, 47], 1.4, true], "walk": [[48, 49, 50, 51], 4, true]}, "Rau hôm nay tươi quá. Mua nhanh còn về trước khi trời tối."],
				["Ông lão đi chợ", {"idle": [[23, 42], 1.4, true], "walk": [[43, 44, 45, 46], 4, true]}, "Hồi trẻ ta đi chợ cả đêm. Giờ thì... không dám nữa."]]
			for k in walkers.size():
				var w: Array = walkers[k]
				var v: Node2D = VILLAGER.new()
				v.npc_name = w[0]
				v.anims = w[1]
				var pts := []
				for m in 4:
					var pa := TAU * (m + k * 0.5) / 4.0 + 0.4
					var pq := (c + Vector2.from_angle(pa) * Vector2(r * 0.55, r * 0.42)).floor()
					if not is_blocked(pq):
						pts.append(pq)
				if pts.is_empty():
					continue
				v.position = pts[0]
				v.day_points = pts
				v.home = pts[0]
				v.walk_speed = 14.0
				v.lines = [w[2]]
				_add(v)
			for k in mini(angs.size(), 2):
				var bd := Vector2.from_angle(float(angs[k]))
				var gq := (c + bd * Vector2(r - 4.0, (r - 4.0) * 0.85) + Vector2(-bd.y, bd.x) * 52.0).floor()
				if is_blocked(gq):
					continue
				var gd: Node2D = VILLAGER.new()
				gd.npc_name = "Lính gác chợ"
				gd.anims = {"idle": [[1, 25, 1, 25, 2, 1, 25, 3], 1.6, true], "walk": [[53, 54, 55, 56], 5, true]}
				gd.position = gq
				gd.day_points = [gq]
				gd.home = gq
				gd.day_hours = Vector2(0, 24)
				gd.walk_speed = 0.0
				gd.lines = ["Chợ yên ổn ban ngày. Đêm xuống thì đừng la cà ở đây.", "Có trộm thì báo ta."]
				_add(gd)
			var sq: Vector2 = (c + dir.call(0) * (r + 16.0) + Vector2(-dir.call(0).y, dir.call(0).x) * 36.0).floor()
			if not is_blocked(sq):
				_sign(sq, text)
		"well", "dark":
			if kind == "well":
				_building("well", c + Vector2(0, 10), 0.5)
				_drink_spot(c + Vector2(0, 10))
				var bq: Vector2 = (c + dir.call(1) * (r - 14.0)).floor()
				if not is_blocked(bq):
					_building("bench", bq, 0.4)
			else:
				_solid_prop(c.floor(), "torch")
				_light(c + Vector2(0, -24), 70, Color(0.75, 0.5, 1.0), 0.9, 0.15)
			var sq: Vector2 = (c + dir.call(0) * (r - 6.0)).floor()
			if not is_blocked(sq):
				_sign(sq, text)


## Sạp chợ 3 lớp: vách trong -> người bán -> mái + quầy phía trước (người bán đứng sau quầy), biển tên trên mái
func _market_stall(q: Vector2, th: Array) -> void:
	var box := Node2D.new()
	box.position = q
	_add(box)
	var back: Node2D = PROP.new()
	back.kind = "sprite"
	back.tex_day = load(ENV + "market/stall_back_%s.png" % th[0])
	box.add_child(back)
	var v: Node2D = VILLAGER.new()
	v.npc_name = th[2]
	v.anims = th[4]
	v.position = Vector2(0, -20)
	v.day_points = [v.position]
	v.home = v.position
	v.walk_speed = 0.0
	v.reach = 44.0
	v.lines = [th[3]]
	var nm: String = th[2]
	var note: String = th[3]
	v.on_talk = func(): GS.main.open_shop(nm, note)
	box.add_child(v)
	var front: Node2D = PROP.new()
	front.kind = "sprite"
	front.tex_day = load(ENV + "market/stall_front_%s.png" % th[0])
	box.add_child(front)
	# biển tên
	var lb := Label.new()
	lb.text = th[1]
	lb.add_theme_font_size_override("font_size", 6)
	lb.add_theme_color_override("font_color", Color("#3b2414"))
	var w := float(lb.text.length()) * 3.4 + 8.0
	var hgt := 9.0
	var y0 := -84.0
	var rim := ColorRect.new()
	rim.color = Color("#3b2a1c")
	rim.position = Vector2(-w / 2.0 - 1.0, y0 - 1.0)
	rim.size = Vector2(w + 2.0, hgt + 2.0)
	box.add_child(rim)
	var plank := ColorRect.new()
	plank.color = Color("#d8b98a")
	plank.position = Vector2(-w / 2.0, y0)
	plank.size = Vector2(w, hgt)
	box.add_child(plank)
	for px in [-w / 2.0 + 3.0, w / 2.0 - 4.0]:
		var post := ColorRect.new()
		post.color = Color("#5a3d25")
		post.position = Vector2(px, y0 + hgt + 1.0)
		post.size = Vector2(1, 5)
		box.add_child(post)
	lb.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lb.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lb.position = Vector2(-w / 2.0, y0 - 0.5)
	lb.size = Vector2(w, hgt)
	box.add_child(lb)
	_rect(Rect2(q.x - 30, q.y - 30, 60, 28))


func _breakable(p: Vector2) -> void:
	var n: Node2D = BREAKABLE.new()
	n.position = p
	_add(n)


## Giếng: ấn F để uống nước
func _drink_spot(p: Vector2) -> void:
	var it := INTERACT.new()
	it.position = p
	it.reach = 34.0
	it.text_func = func(): return "Uống nước giếng"
	it.action = func():
		GS.player.hp = minf(GS.player.max_hp, GS.player.hp + 15.0)
		GS.player.stamina = GS.player.max_stamina
		GS.hud.toast("Nước giếng mát lạnh. +15 HP, thể lực đầy")
	add_child(it)
	_cur.append(it)
