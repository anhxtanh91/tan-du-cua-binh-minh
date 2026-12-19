extends Node
## Ảnh mở đầu Chương 1 (Kael nằm trên giường rồi ngồi dậy): xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/openingshot.tscn
var sc
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	await get_tree().create_timer(4.0, true).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/open_0.png")
	var ev := InputEventKey.new()
	ev.keycode = KEY_D
	ev.physical_keycode = KEY_D
	ev.pressed = true
	Input.parse_input_event(ev)
	await get_tree().create_timer(0.8, true).timeout
	ev = ev.duplicate()
	ev.pressed = false
	Input.parse_input_event(ev)
	await get_tree().create_timer(1.0, true).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/open_1.png")
	print("woke=", sc._woke_moved, " zone=", sc._cur_zone)
	get_tree().quit()
