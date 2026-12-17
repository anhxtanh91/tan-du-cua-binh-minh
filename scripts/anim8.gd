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

static var _cache := {}


static func sheet_path(id: String) -> String:
	return "res://assets/anim8/%s.png" % id


static func available(id: String) -> bool:
	if id == "":
		return false
	if not _cache.has(id):
		_cache[id] = ResourceLoader.exists(sheet_path(id))
	return _cache[id]


## Thêm các animation "a8_idle_<hướng>", "a8_walk_<hướng>" vào sprite (nếu có sheet).
## Trả về true khi đã gắn.
static func attach(sprite: AnimatedSprite2D, id: String, idle_fps := IDLE_FPS, walk_fps := WALK_FPS) -> bool:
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
	sprite.set_meta("a8", id)
	sprite.set_meta("a8_legacy_offset", sprite.offset)
	sprite.set_meta("a8_legacy_centered", sprite.centered)
	return true


static func has(sprite: AnimatedSprite2D) -> bool:
	return sprite != null and sprite.has_meta("a8")


## Hướng 8 phía từ một vector (trục y hướng xuống)
static func dir8(v: Vector2, fallback := "s") -> String:
	if v.length() < 0.01:
		return fallback
	var k := posmod(int(round(v.angle() / (PI / 4.0))), 8)
	return ["e", "se", "s", "sw", "w", "nw", "n", "ne"][k]


## Phát animation 8 hướng. speed: tỉ lệ tốc độ phát (chạy nhanh hơn đi).
static func play(sprite: AnimatedSprite2D, moving: bool, dir: String, speed := 1.0) -> void:
	sprite.centered = false
	sprite.offset = -PIVOT
	sprite.flip_h = false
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
