extends RefCounted
## Animation 8 hướng x 12 frame từ sprite sheet: assets/anim8/<id>.png
##
## Định dạng sheet (xem assets/anim8/README.md):
##   - Ô 64x64 px, 12 cột (12 frame), 16 hàng.
##   - Hàng 0-7: ĐỨNG YÊN (nhàn rỗi), hàng 8-15: DI CHUYỂN.
##   - Thứ tự hướng mỗi nhóm 8 hàng: S, SW, W, NW, N, NE, E, SE
##     (S = đi xuống màn hình / quay mặt về người chơi, E = sang phải).
##   - Chân nhân vật chạm điểm (32, 60) của ô.
## Hướng được chọn từ VẬN TỐC khi đang đi (không theo chuột), nên nhân vật luôn bước về phía
## nó quay mặt, không bao giờ "đi lùi". Không lật (flip) ảnh: mỗi hướng có hàng riêng.

const SU := preload("res://scripts/sprite_util.gd")
const DIRS := ["s", "sw", "w", "nw", "n", "ne", "e", "se"]
const FW := 64
const FH := 64
const COLS := 12
const PIVOT := Vector2(32, 60)
const IDLE_FPS := 8.0
const WALK_FPS := 14.0
const RUN_FPS := 18.0

static var _cache := {}
static var _run_cache := {}


static func sheet_path(id: String) -> String:
	return "res://assets/anim8/%s.png" % id


static func available(id: String) -> bool:
	if id == "":
		return false
	if not _cache.has(id):
		_cache[id] = ResourceLoader.exists(sheet_path(id))
	return _cache[id]


## Thêm các animation "a8_idle_<hướng>", "a8_walk_<hướng>" (và "a8_run_<hướng>" nếu with_run=true) vào sprite.
## Trả về true khi đã gắn.
static func attach(sprite: AnimatedSprite2D, id: String, idle_fps := IDLE_FPS, walk_fps := WALK_FPS, with_run := false) -> bool:
	if not available(id):
		return false
	var tex: Texture2D = load(sheet_path(id))
	var sf := sprite.sprite_frames
	if sf == null:
		sf = SpriteFrames.new()
		sprite.sprite_frames = sf
	var rows := mini(16, int(tex.get_height() / FH))
	for r in range(rows):
		var nm: String = ("a8_idle_" if r < 8 else "a8_walk_") + DIRS[r % 8]
		if sf.has_animation(nm):
			sf.remove_animation(nm)
		sf.add_animation(nm)
		sf.set_animation_speed(nm, idle_fps if r < 8 else walk_fps)
		sf.set_animation_loop(nm, true)
		for c in range(COLS):
			var at := AtlasTexture.new()
			at.atlas = tex
			at.region = Rect2(c * FW, r * FH, FW, FH)
			sf.add_frame(nm, at)
	if with_run and rows >= 16:
		var run_tex: Texture2D = _get_run_sheet(id, tex)
		if run_tex != null:
			for d in range(8):
				var nm: String = "a8_run_" + str(DIRS[d])
				if sf.has_animation(nm):
					sf.remove_animation(nm)
				sf.add_animation(nm)
				sf.set_animation_speed(nm, RUN_FPS)
				sf.set_animation_loop(nm, true)
				for c in range(COLS):
					var at := AtlasTexture.new()
					at.atlas = run_tex
					at.region = Rect2(c * FW, d * FH, FW, FH)
					sf.add_frame(nm, at)
	sprite.set_meta("a8", id)
	sprite.set_meta("a8_legacy_offset", sprite.offset)
	sprite.set_meta("a8_legacy_centered", sprite.centered)
	return true


## Tạo sheet chạy nhanh 8 hướng x 12 frame (nghiêng thân theo hướng chạy + độ nảy bước sải dài).
static func _get_run_sheet(id: String, walk_tex: Texture2D) -> Texture2D:
	if _run_cache.has(id):
		return _run_cache[id]
	var src: Image = walk_tex.get_image()
	if src == null:
		return null
	if src.is_compressed():
		src.decompress()
	if src.get_format() != Image.FORMAT_RGBA8:
		src.convert(Image.FORMAT_RGBA8)
	var out := Image.create(COLS * FW, 8 * FH, false, Image.FORMAT_RGBA8)
	# Độ nghiêng mạnh về phía trước cho 8 hướng: s, sw, w, nw, n, ne, e, se (ngả người lao mình chạy)
	var lean_xs := [0.0, -4.5, -6.5, -4.5, 0.0, 4.5, 6.5, 4.5]
	var crouch_ys := [3.5, 2.8, 2.8, 2.2, 3.0, 2.2, 2.8, 2.8]
	for d in range(8):
		var src_row := 8 + d
		var lx: float = lean_xs[d]
		var cy: float = crouch_ys[d]
		for c in range(COLS):
			var phase := float(c) / float(COLS) * TAU
			# Bước chạy thấp trọng tâm, không nhảy tưng tưng lên xuống
			var stride_bob := 1 if absf(sin(phase)) > 0.72 else 0
			var sx0 := c * FW
			var sy0 := src_row * FH
			var dx0 := c * FW
			var dy0 := d * FH
			for y in range(FH):
				# Tỉ lệ chiều cao từ chân (y=60) lên đỉnh đầu (y=12) để ngả thân trên lao về phía trước
				var h_frac := clampf((60.0 - float(y)) / 40.0, 0.0, 1.0)
				var curve := h_frac * (0.65 + 0.35 * h_frac)
				var shift_x := int(round(lx * curve))
				var shift_y := int(round(cy * h_frac)) - stride_bob
				var ny := y + shift_y
				if ny < 0 or ny >= FH:
					continue
				for x in range(FW):
					var col := src.get_pixel(sx0 + x, sy0 + y)
					if col.a < 0.05:
						continue
					var nx := x + shift_x
					if nx >= 0 and nx < FW:
						out.set_pixel(dx0 + nx, dy0 + ny, col)
					# Vệt gió nhẹ phía sau thân/áo choàng khi đang lao chạy
					if h_frac > 0.30 and absf(lx) > 0.5:
						var tx := nx - int(signf(lx)) * 3
						if tx >= 0 and tx < FW:
							var prev := out.get_pixel(dx0 + tx, dy0 + ny)
							if prev.a < 0.05:
								out.set_pixel(dx0 + tx, dy0 + ny, Color(col.r, col.g, col.b, col.a * 0.24))
	var tex := ImageTexture.create_from_image(out)
	_run_cache[id] = tex
	return tex


static func has(sprite: AnimatedSprite2D) -> bool:
	return sprite != null and sprite.has_meta("a8")


## Hướng 8 phía từ một vector (trục y hướng xuống)
static func dir8(v: Vector2, fallback := "s") -> String:
	if v.length() < 0.01:
		return fallback
	var k := posmod(int(round(v.angle() / (PI / 4.0))), 8)
	return ["e", "se", "s", "sw", "w", "nw", "n", "ne"][k]


## Phát animation 8 hướng. running=true ưu tiên a8_run_<hướng> (nếu đã tạo), không thì tăng tốc a8_walk_.
static func play(sprite: AnimatedSprite2D, moving: bool, dir: String, speed := 1.0, running := false) -> void:
	sprite.centered = false
	sprite.offset = -PIVOT
	sprite.flip_h = false
	if moving and running and sprite.sprite_frames != null and sprite.sprite_frames.has_animation("a8_run_" + dir):
		sprite.speed_scale = 1.0
		SU.play(sprite, "a8_run_" + dir)
	else:
		sprite.speed_scale = speed
		SU.play(sprite, ("a8_walk_" if moving else "a8_idle_") + dir)


## Trở lại animation cũ (đòn đánh, đỡ, lướt...): khôi phục offset gốc.
static func legacy(sprite: AnimatedSprite2D) -> void:
	if not has(sprite):
		return
	sprite.offset = sprite.get_meta("a8_legacy_offset")
	sprite.centered = sprite.get_meta("a8_legacy_centered")
	sprite.speed_scale = 1.0


## Đoán id sheet từ frame idle của bộ NPC cũ (assets/npc)
static func npc_id(anims: Dictionary) -> String:
	var spec = anims.get("idle", anims.get("walk", null))
	if spec == null:
		return ""
	var f: int = int(spec[0][0])
	if f in [21, 22, 37, 38, 39, 40, 41]:
		return "merchant"
	if f in [23, 42, 43, 44, 45, 46]:
		return "elder_m"
	if f in [24, 47, 48, 49, 50, 51]:
		return "elder_f"
	if f in [9, 10, 11, 12, 13, 26, 27, 28, 29, 30, 31]:
		return "lyra"
	if f in [14, 15, 16]:
		return "lyra_dark"
	if f in [17, 18, 19, 20, 32, 33, 34, 35, 36]:
		return "garan"
	if f <= 8 or f >= 52:
		return "guard"
	return ""
