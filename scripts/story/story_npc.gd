extends Node2D
## NPC cốt truyện: do kịch bản (Story) điều khiển hoàn toàn (hiện/ẩn, vị trí, thoại).
## Hình lấy từ các frame NPC đã cắt (assets/npc) hoặc một ảnh tĩnh (ví dụ dân phố cắt từ ảnh mẫu).

const SU := preload("res://scripts/sprite_util.gd")
const A8 := preload("res://scripts/anim8.gd")

var npc_name := "???"
var anims := {}                 # {"idle": [[frames], fps, loop], ...} từ frames_dir
var frames_dir := "res://assets/npc"
var frames_offset := Vector2(-22, -46)
var tex: Texture2D = null       # hoặc ảnh tĩnh
var tint := Color.WHITE:
	set(v):
		tint = v
		_apply_visuals()
var sprite_scale := 1.0:
	set(v):
		sprite_scale = v
		_apply_visuals()
var face := 1.0
var reach := 24.0
var talk: Callable              # gọi khi bấm F
var text_func: Callable         # nhãn tương tác (mặc định "Nói chuyện với ...")
var solid := true:
	set(v):
		solid = v
		if _cs:
			_cs.set_deferred("disabled", (not v) or (not active))
var active := true:
	set(v):
		active = v
		visible = v
		if _cs:
			_cs.set_deferred("disabled", (not v) or (not solid))
var lying := false:             # nằm (vật tế trên bàn đá)
	set(v):
		lying = v
		_apply_visuals()
var silhouette := false:        # bóng ngược sáng (Prologue)
	set(v):
		silhouette = v
		_apply_visuals()

var sprite: Node2D
var _cs: CollisionShape2D
var _walk_to := Vector2.INF
var _walk_speed := 40.0
var _walk_done: Callable
var anim8_id := "":             # sheet 8 hướng; để trống thì tự đoán
	set(v):
		anim8_id = v
		if is_node_ready() and v != "":
			_attach_anim8(v)
var _dir := "s"
var _custom := false


func _ready() -> void:
	add_to_group("interactable")
	if anim8_id == "":
		if tex != null:
			anim8_id = tex.resource_path.get_file().get_basename()
		elif frames_dir == "res://assets/npc":
			anim8_id = A8.npc_id(anims)
	if tex != null and A8.available(anim8_id):
		var a8 := AnimatedSprite2D.new()
		SU.apply_pixel_perfect(a8)
		a8.sprite_frames = SpriteFrames.new()
		A8.attach(a8, anim8_id)
		sprite = a8
	elif tex != null:
		var sp := Sprite2D.new()
		sp.texture = tex
		sp.centered = false
		sp.offset = Vector2(-floor(tex.get_width() / 2.0), -tex.get_height())
		SU.apply_pixel_perfect(sp)
		sprite = sp
	else:
		var a := SU.make_sprite(frames_dir, anims, frames_offset)
		A8.attach(a, anim8_id)
		sprite = a
		if not anims.is_empty():
			a.play("idle" if anims.has("idle") else anims.keys()[0])
	add_child(sprite)
	_apply_visuals()
	if solid:
		var body := StaticBody2D.new()
		_cs = CollisionShape2D.new()
		var c := CircleShape2D.new()
		c.radius = 6
		_cs.shape = c
		_cs.position = Vector2(0, -3)
		body.add_child(_cs)
		add_child(body)
		_cs.disabled = not active
	visible = active


func _attach_anim8(id: String) -> void:
	if not A8.available(id):
		return
	if not (sprite is AnimatedSprite2D):
		if is_instance_valid(sprite):
			sprite.queue_free()
		var a8 := AnimatedSprite2D.new()
		SU.apply_pixel_perfect(a8)
		a8.sprite_frames = SpriteFrames.new()
		sprite = a8
		add_child(sprite)
	A8.attach(sprite as AnimatedSprite2D, id)
	_apply_visuals()


func _apply_visuals() -> void:
	if sprite == null or not is_instance_valid(sprite):
		return
	sprite.scale = Vector2.ONE * sprite_scale
	sprite.modulate = Color(0.05, 0.03, 0.05, 0.92) if silhouette else tint
	if lying:
		sprite.rotation = -PI / 2.0
		sprite.position = Vector2(-22, 6)
	else:
		sprite.rotation = 0.0
		sprite.position = Vector2.ZERO


func play(anim_name: String) -> void:
	if sprite is AnimatedSprite2D and A8.has(sprite):
		_custom = not anim_name in ["idle", "walk"]
		if not _custom:
			return
		A8.legacy(sprite)
	if sprite is AnimatedSprite2D and (sprite as AnimatedSprite2D).sprite_frames.has_animation(anim_name):
		SU.play(sprite, anim_name)


func walk_to(p: Vector2, speed := 40.0, done := Callable()) -> void:
	_walk_to = p
	_walk_speed = speed
	_walk_done = done


func _process(delta: float) -> void:
	if lying:
		_walk_to = Vector2.INF
	elif _walk_to != Vector2.INF:
		var d := _walk_to - position
		if absf(d.x) > 0.5:
			face = signf(d.x)
		position = position.move_toward(_walk_to, _walk_speed * delta)
		play("walk")
		if position.distance_to(_walk_to) < 0.5:
			_walk_to = Vector2.INF
			play("idle")
			if _walk_done.is_valid():
				var cb := _walk_done
				_walk_done = Callable()
				cb.call()
	if sprite and not lying and sprite is AnimatedSprite2D and A8.has(sprite) and not _custom:
		var mv := _walk_to != Vector2.INF
		if mv:
			_dir = A8.dir8(_walk_to - position, _dir)
		A8.play(sprite, mv, _dir)
	elif sprite and not lying:
		if sprite is AnimatedSprite2D:
			(sprite as AnimatedSprite2D).flip_h = face < 0.0
		else:
			(sprite as Sprite2D).flip_h = face < 0.0
	queue_redraw()


func interact_text() -> String:
	if not active:
		return ""
	if text_func.is_valid():
		return text_func.call()
	if not talk.is_valid():
		return ""
	return "Nói chuyện với " + npc_name


func interact() -> void:
	if talk.is_valid():
		talk.call()


func _draw() -> void:
	if active and not silhouette and not lying:
		SU.draw_char_shadow(self, sprite, GS.sun_shadow_params())
