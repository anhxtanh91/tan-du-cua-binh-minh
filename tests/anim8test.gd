extends Node
## Kiểm tra animation 8 hướng: giữ phím di chuyển theo 8 hướng, chụp Kael ở mỗi hướng.
## xvfb-run -a godot --path . --rendering-driver opengl3 -- --anim8test

const KEYS := {"s": ["move_down"], "sw": ["move_down", "move_left"], "w": ["move_left"], "nw": ["move_up", "move_left"],
	"n": ["move_up"], "ne": ["move_up", "move_right"], "e": ["move_right"], "se": ["move_down", "move_right"]}


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_run()


func _run() -> void:
	await get_tree().create_timer(1.0).timeout
	GS.hud.help_panel.visible = false
	while GS.hud.is_busy():
		GS.hud._advance_dialog()
		await get_tree().process_frame
	var p = GS.player
	p.global_position = Vector2(720, 1060)
	var out := Image.create(8 * 96, 2 * 96, false, Image.FORMAT_RGBA8)
	var i := 0
	for d in KEYS:
		p.global_position = Vector2(720, 1060)
		for a in KEYS[d]:
			Input.action_press(a)
		await get_tree().create_timer(0.35).timeout
		await RenderingServer.frame_post_draw
		var img := get_viewport().get_texture().get_image()
		var c := Vector2(img.get_width(), img.get_height()) / 2.0
		var sc := img.get_width() / 480.0
		var crop := img.get_region(Rect2i(int(c.x - 24 * sc), int(c.y - 40 * sc), int(48 * sc), int(48 * sc)))
		crop.resize(96, 96, Image.INTERPOLATE_NEAREST)
		out.blit_rect(crop, Rect2i(0, 0, 96, 96), Vector2i(i * 96, 0))
		print("[A8] ", d, " anim=", p.sprite.animation, " vel=", p.velocity)
		for a in KEYS[d]:
			Input.action_release(a)
		await get_tree().create_timer(0.5).timeout
		await RenderingServer.frame_post_draw
		img = get_viewport().get_texture().get_image()
		crop = img.get_region(Rect2i(int(c.x - 24 * sc), int(c.y - 40 * sc), int(48 * sc), int(48 * sc)))
		crop.resize(96, 96, Image.INTERPOLATE_NEAREST)
		out.blit_rect(crop, Rect2i(0, 0, 96, 96), Vector2i(i * 96, 96))
		print("[A8] idle ", d, " anim=", p.sprite.animation)
		i += 1
	out.save_png("res://tests/shots/anim8.png")
	get_tree().quit()
