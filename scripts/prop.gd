extends Node2D
## Vật thể trang trí vẽ bằng code (pixel art placeholder). Gốc toạ độ = chân vật thể (để y-sort).

var kind := "tree"
var size := Vector2(16, 16)
var variant := 0
var label := ""
## Sprite từ sheet môi trường. tex_night: dạng ban đêm (cross-fade theo độ tối)
var tex_day: Texture2D
var tex_night: Texture2D
var night_only := false
var _last_dark := -1.0

const ENV := "res://assets/env/"
const SPRITE_KINDS := {
	"bush": ["bush", ""], "sign": ["sign", ""], "torch": ["lamp", "lamp_lit"],
	"rock": ["rock", ""], "rock2": ["rock2", ""], "tomb": ["tomb", ""],
}


## Sprite đung đưa theo gió: tên texture -> biên độ (pixel ở đỉnh)
const SWAY := {"fern": 1.5, "flower": 1.8, "tuft_day0": 1.6, "tuft_day1": 1.8, "tuft_day2": 1.4,
		"tuft_night0": 1.6, "tuft_night1": 1.8, "tuft_night2": 1.4, "bush": 0.7, "thorns": 0.8,
		# cây: tán lắc nhẹ, gốc đứng yên
		"tree_oak": 1.2, "tree_pine": 1.0, "tree_fruit": 1.2, "tree_birch": 1.3, "tree_willow": 1.5,
		"tree_void": 0.8, "tree_dead": 0.6}
static var _sway_mats := {}


static func sway_material(amp: float) -> ShaderMaterial:
	if not _sway_mats.has(amp):
		var m := ShaderMaterial.new()
		m.shader = load("res://shaders/sway.gdshader")
		m.set_shader_parameter("amp", amp)
		_sway_mats[amp] = m
	return _sway_mats[amp]


var _last_shadow_min := -999.0
var _casts_shadow := true

const NO_SHADOW := {"fern": true, "flower": true, "tuft_day0": true, "tuft_day1": true, "tuft_day2": true,
		"tuft_night0": true, "tuft_night1": true, "tuft_night2": true}


func _ready() -> void:
	if SPRITE_KINDS.has(kind) and tex_day == null:
		var k: Array = SPRITE_KINDS[kind]
		tex_day = load(ENV + k[0] + ".png")
		if k[1] != "":
			tex_night = load(ENV + k[1] + ".png")
	var t := tex_day if tex_day != null else tex_night
	if t != null:
		var key := t.resource_path.get_file().get_basename()
		_casts_shadow = not NO_SHADOW.has(key) and not key.begins_with("stall_front")
		texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
		if SWAY.has(key):
			material = sway_material(SWAY[key])
		else:
			material = preload("res://scripts/sprite_util.gd").pixel_perfect()
	set_process(tex_night != null or night_only or _casts_shadow)


func _process(_delta: float) -> void:
	var dirty := false
	var d := GS.darkness()
	if absf(d - _last_dark) > 0.02:
		_last_dark = d
		dirty = true
	if _casts_shadow and absf(GS.minutes - _last_shadow_min) >= 4.0:
		_last_shadow_min = GS.minutes
		dirty = true
	if dirty:
		queue_redraw()


func _draw_shadow(t: Texture2D, alpha_mult := 1.0) -> void:
	if t == null or not _casts_shadow or alpha_mult <= 0.05:
		return
	var sp := GS.sun_shadow_params()
	var col: Color = sp["color"]
	col.a *= alpha_mult
	var sz := t.get_size()
	var sk: float = sp["skew"]
	var sy: float = sp["scale_y"]
	# Chiếu bóng hình dáng thật (silhouette) nghiêng theo góc nắng từ chân đế (y=0)
	var xf := Transform2D(Vector2(1.0, 0.0), Vector2(sk, sy), Vector2(0.0, 1.0))
	draw_set_transform_matrix(xf)
	draw_texture(t, Vector2(-floor(sz.x / 2.0), -sz.y), Color(col.r * 0.15, col.g * 0.15, col.b * 0.25, col.a))
	draw_set_transform_matrix(Transform2D.IDENTITY)


func _draw_tex(t: Texture2D, alpha: float) -> void:
	if t != null and alpha > 0.01:
		var sz := t.get_size()
		draw_texture(t, Vector2(-floor(sz.x / 2), -sz.y), Color(1, 1, 1, alpha))


func _draw() -> void:
	if tex_day != null or night_only:
		var d := GS.darkness()
		if night_only:
			_draw_shadow(tex_night, d)
			_draw_tex(tex_night, d)
		elif tex_night != null:
			var nt := smoothstep(0.35, 0.75, d)
			_draw_shadow(tex_night if nt > 0.5 else tex_day, 1.0)
			_draw_tex(tex_day, 1.0 - nt)
			_draw_tex(tex_night, nt)
		else:
			_draw_shadow(tex_day, 1.0)
			_draw_tex(tex_day, 1.0)
		return
	match kind:
		"tree":
			_draw_tree()
		"pine":
			_draw_pine()
		"bush":
			_draw_bush()
		"house":
			_draw_house(Color("#7a4b32"), Color("#a33b2f"))
		"forge_house":
			_draw_house(Color("#5b4a42"), Color("#3f3f4a"))
		"chapel":
			_draw_chapel()
		"tomb":
			_draw_tomb()
		"furnace":
			_draw_furnace()
		"well":
			_draw_well()
		"torch":
			_draw_torch()
		"rock":
			_draw_rock()
		"sign":
			draw_rect(Rect2(-1, -10, 2, 10), Color("#5a3d25"))
			draw_rect(Rect2(-7, -14, 14, 7), Color("#8b6a45"))
			draw_rect(Rect2(-5, -12, 10, 1), Color("#4a3320"))
			draw_rect(Rect2(-5, -10, 8, 1), Color("#4a3320"))


func _draw_tree() -> void:
	draw_rect(Rect2(-2, -8, 4, 8), Color("#5b3a22"))
	var g1 := Color("#2f6b3a") if variant % 2 == 0 else Color("#356f2e")
	var g2 := Color("#3f8a46") if variant % 2 == 0 else Color("#4a8a37")
	draw_circle(Vector2(0, -16), 10, g1)
	draw_circle(Vector2(-5, -13), 6, g1)
	draw_circle(Vector2(5, -13), 6, g1)
	draw_circle(Vector2(-2, -19), 5, g2)
	draw_rect(Rect2(2, -22, 2, 2), Color("#69b35c"))
	draw_rect(Rect2(-6, -17, 2, 2), Color("#69b35c"))


func _draw_pine() -> void:
	draw_rect(Rect2(-2, -6, 4, 6), Color("#4e3320"))
	var c := Color("#24523a")
	draw_colored_polygon(PackedVector2Array([Vector2(-9, -6), Vector2(9, -6), Vector2(0, -20)]), c)
	draw_colored_polygon(PackedVector2Array([Vector2(-7, -14), Vector2(7, -14), Vector2(0, -27)]), Color("#2d6146"))
	draw_rect(Rect2(-1, -24, 2, 2), Color("#4f9a6a"))


func _draw_bush() -> void:
	draw_circle(Vector2(-5, -4), 5, Color("#2c5e2c"))
	draw_circle(Vector2(5, -4), 5, Color("#2c5e2c"))
	draw_circle(Vector2(0, -7), 6, Color("#3a7a36"))
	draw_rect(Rect2(-3, -9, 2, 2), Color("#e0c050"))
	draw_rect(Rect2(3, -6, 2, 2), Color("#e0c050"))


func _draw_house(wall: Color, roof: Color) -> void:
	var w := size.x
	var h := size.y
	# tường
	draw_rect(Rect2(-w / 2, -h * 0.55, w, h * 0.55), wall)
	for i in range(int(w / 8)):
		draw_rect(Rect2(-w / 2 + i * 8, -h * 0.55, 1, h * 0.55), wall.darkened(0.2))
	# mái
	draw_colored_polygon(PackedVector2Array([
		Vector2(-w / 2 - 6, -h * 0.55), Vector2(w / 2 + 6, -h * 0.55),
		Vector2(w / 2 - 6, -h), Vector2(-w / 2 + 6, -h)]), roof)
	for i in range(4):
		var y := -h * 0.55 - (i + 1) * h * 0.09
		draw_line(Vector2(-w / 2 - 4 + i * 3, y), Vector2(w / 2 + 4 - i * 3, y), roof.darkened(0.25), 1)
	# cửa + cửa sổ
	draw_rect(Rect2(-6, -16, 12, 16), Color("#3b2414"))
	draw_rect(Rect2(3, -9, 2, 2), Color("#c9a24a"))
	draw_rect(Rect2(-w / 2 + 8, -h * 0.45, 10, 8), Color("#f3d27a"))
	draw_rect(Rect2(w / 2 - 18, -h * 0.45, 10, 8), Color("#f3d27a"))
	if label != "":
		draw_rect(Rect2(-14, -h * 0.55 - 2, 28, 6), Color("#2b1d12"))


func _draw_chapel() -> void:
	var w := size.x
	var h := size.y
	draw_rect(Rect2(-w / 2, -h * 0.6, w, h * 0.6), Color("#c9c3b5"))
	draw_colored_polygon(PackedVector2Array([
		Vector2(-w / 2 - 4, -h * 0.6), Vector2(w / 2 + 4, -h * 0.6), Vector2(0, -h * 0.95)]), Color("#4a5a7a"))
	draw_rect(Rect2(-6, -h * 1.15, 12, h * 0.4), Color("#c9c3b5"))
	draw_rect(Rect2(-1, -h * 1.3, 2, 10), Color("#e8c84a"))
	draw_rect(Rect2(-4, -h * 1.25, 8, 2), Color("#e8c84a"))
	draw_rect(Rect2(-8, -20, 16, 20), Color("#4a3020"))
	draw_circle(Vector2(0, -h * 0.75), 5, Color("#7fb0e0"))


func _draw_tomb() -> void:
	draw_rect(Rect2(-5, -12, 10, 12), Color("#7d7f86"))
	draw_circle(Vector2(0, -12), 5, Color("#7d7f86"))
	draw_rect(Rect2(-1, -13, 2, 7), Color("#5a5c62"))
	draw_rect(Rect2(-3, -11, 6, 2), Color("#5a5c62"))
	draw_rect(Rect2(-6, -1, 12, 2), Color("#4a3a2a"))


func _draw_furnace() -> void:
	draw_rect(Rect2(-12, -26, 24, 26), Color("#5d5550"))
	draw_rect(Rect2(-12, -26, 24, 3), Color("#3f3935"))
	draw_rect(Rect2(-7, -14, 14, 10), Color("#ff7a2a"))
	draw_rect(Rect2(-5, -12, 10, 6), Color("#ffd05a"))
	draw_rect(Rect2(-4, -34, 8, 8), Color("#4a4440"))
	# đe
	draw_rect(Rect2(14, -8, 12, 4), Color("#3a3a44"))
	draw_rect(Rect2(17, -4, 6, 4), Color("#2a2a33"))


func _draw_well() -> void:
	draw_circle(Vector2(0, -5), 9, Color("#7a7a80"))
	draw_circle(Vector2(0, -5), 6, Color("#1c2a40"))
	draw_rect(Rect2(-10, -20, 2, 15), Color("#5a3d25"))
	draw_rect(Rect2(8, -20, 2, 15), Color("#5a3d25"))
	draw_rect(Rect2(-12, -22, 24, 3), Color("#8a3a2a"))


func _draw_torch() -> void:
	draw_rect(Rect2(-1, -14, 3, 14), Color("#5a3d25"))
	draw_rect(Rect2(-2, -18, 5, 4), Color("#ff8a2a"))
	draw_rect(Rect2(-1, -20, 3, 2), Color("#ffd86a"))


func _draw_rock() -> void:
	draw_circle(Vector2(0, -4), 6, Color("#3a3548"))
	draw_circle(Vector2(-2, -6), 3, Color("#57506e"))
	draw_rect(Rect2(-1, -8, 2, 2), Color("#9b6bff"))
