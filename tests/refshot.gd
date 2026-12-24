extends Node
## Ảnh tham chiếu cho bản three.js: xvfb-run godot --path . --rendering-driver opengl3 res://tests/refshot.tscn -- --at=x,y,z --t=600 --n=name
var sc
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()
func _run() -> void:
	await get_tree().create_timer(2.0, true).timeout
	var at := Vector3(0, 0.05, 2)
	var t := 600.0
	var nm := "ref"
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--at="): var p = a.substr(5).split(","); at = Vector3(float(p[0]), float(p[1]), float(p[2]))
		if a.begins_with("--t="): t = float(a.substr(4))
		if a.begins_with("--n="): nm = a.substr(4)
	sc._sword_picked = true
	sc._set_clock(t)
	await sc._enter_zone("village", at, false)
	sc._fade_rect.color.a = 0.0
	sc._cinematic_lock = false
	await get_tree().create_timer(1.6, true).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/tmp/ref_%s.png" % nm)
	var cam: Camera3D = get_viewport().get_camera_3d()
	print("CAM ", cam.global_position, " ", cam.global_rotation_degrees, " fov ", cam.fov, " P ", sc._player.global_position)
	get_tree().quit()
