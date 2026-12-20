extends Node
## Ảnh giếng làng: -- xvfb-run ... res://tests/wellshot.tscn -- <tên>
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/well_%s.png" % n)
	print("shot ", n)

func _run() -> void:
	var tag: String = OS.get_cmdline_user_args()[0] if OS.get_cmdline_user_args().size() > 0 else "x"
	await wait(3.0)
	sc._sword_picked = true
	sc._lyra_intro_done = true
	sc._woke_moved = true
	sc._enter_zone("village", Vector3(0.0, 0.05, 2.4), false)
	sc._fade_rect.color.a = 0.0
	await wait(3.0)
	sc._hud.visible = false
	for n in sc.find_children("*", "Label3D", true, false): n.visible = false
	await shot(tag + "_game")
	sc._cinematic_lock = true
	sc._player.visible = false
	for n in sc._zone_roots["village"].get_children():
		if n is Node3D and n.name != "VillageWell" and n.position.distance_to(Vector3.ZERO) < 2.6 and (n is Sprite3D or n.find_children("*", "Sprite3D", true, false).size() > 0): n.visible = false
	sc._cam_target = Vector3(120.0, 1.0, 0.0)
	sc._cam_offset = Vector3(0.0, 3.2, 5.6)
	sc._cam_look_add = Vector3(0.0, 0.2, 0.0)
	sc._cam.position = sc._cam_target + sc._cam_offset
	await wait(1.5)
	await shot(tag + "_close")
	get_tree().quit()
