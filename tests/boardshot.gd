extends Node
## Bảng thông báo + chim sẻ: -- xvfb-run ... res://tests/boardshot.tscn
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
	get_viewport().get_texture().get_image().save_png("res://tests/shots/board_%s.png" % n)
	var b = sc.find_child("PerchBirds", true, false)
	var st := []
	for x in b._birds: st.append(x["state"])
	var near := []
	for m in sc.get_tree().get_nodes_in_group("village_npc"):
		if Vector2(m.global_position.x - b.global_position.x, m.global_position.z - b.global_position.z).length() < 6.0: near.append(m.name)
	print("shot ", n, " birds=", st, " away_t=", b._away_t, " near=", near, " kael=", sc._player.global_position)

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true
	sc._lyra_intro_done = true
	sc._woke_moved = true
	sc._enter_zone("village", Vector3(-2.0, 0.05, 3.5), false)
	sc._fade_rect.color.a = 0.0
	sc._hud.visible = false
	for n in sc.find_children("*", "Label3D", true, false): n.visible = false
	# NPC không lại gần bảng trong lúc thử
	for n in sc.get_tree().get_nodes_in_group("village_npc"): n.remove_from_group("village_npc")
	sc._cinematic_lock = true
	sc._cam_target = Vector3(123.05, 1.2, -2.05)
	sc._cam_offset = Vector3(0.0, 2.2, 4.6)
	sc._cam_look_add = Vector3(0.0, 0.1, 0.0)
	sc._cam.position = sc._cam_target + sc._cam_offset
	await wait(2.0)
	for n in sc.get_tree().get_nodes_in_group("village_npc"): n.remove_from_group("village_npc")
	await shot("1_dau")
	sc._player.position = Vector3(123.05, 0.05, -0.4)
	await wait(0.5)
	await shot("2_bay")
	await wait(0.6)
	await shot("2b_bay")
	await wait(4.0)
	await shot("3_het")
	sc._player.position = Vector3(112.0, 0.05, 6.0)
	await wait(15.5)
	await shot("4_ve")
	await wait(4.0)
	await shot("5_dau_lai")
	get_tree().quit()
