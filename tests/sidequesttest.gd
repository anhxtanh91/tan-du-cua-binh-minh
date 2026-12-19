extends Node
var sc
func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()
func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/sq_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(2.0).timeout
	sc._cinematic_lock = true
	sc._fade_rect.color.a = 0.0
	sc._set_clock(720.0)
	if "--menu" in OS.get_cmdline_user_args():
		await sc._enter_zone("crypt", Vector3(0, 0.05, 4), false)
		sc._fade_rect.color.a = 0.0
		sc._open_stage3_fate_choice()
		await get_tree().create_timer(0.5).timeout
		await shot("menu_0")
		var ev := InputEventKey.new()
		ev.physical_keycode = KEY_S
		ev.pressed = true
		sc._hud._unhandled_input(ev)
		await get_tree().create_timer(0.3).timeout
		await shot("menu_1")
		get_tree().quit()
		return
	if "--guardian" in OS.get_cmdline_user_args():
		await sc._enter_zone("grove", Vector3(0.5, 0.05, 3.2), false)
		sc._fade_rect.color.a = 0.0
		sc._cinematic_lock = false
		var b = sc._side._make_guardian()
		b.position = Vector3(-1.4, 0.0, 0.2)
		sc._side.boss = b
		await get_tree().create_timer(1.0).timeout
		await shot("guardian_0")
		b.start()
		for i in range(5):
			await get_tree().create_timer(0.7).timeout
			await shot("guardian_%d" % (i + 1))
		get_tree().quit()
		return
	if "--grave" in OS.get_cmdline_user_args():
		sc._set_clock(30.0)
		sc._side.set_st("sq04", 2)
		sc._side.refresh()
		await sc._enter_zone("village", Vector3(8.6, 0.05, -17.2), false)
		sc._fade_rect.color.a = 0.0
		await get_tree().create_timer(1.0).timeout
		await shot("grave_play")
		sc._cinematic_lock = true
		sc._cam_offset = Vector3(0, 26, 2)
		sc._cam_look_add = Vector3(0, 0, -0.01)
		sc._cam_target = sc.ZONE_OFFSETS["village"] + Vector3(13, 0, -14)
		await get_tree().create_timer(1.0).timeout
		await shot("grave_top")
		get_tree().quit()
		return
	if "--zones" in OS.get_cmdline_user_args():
		for z in [["garan_house", Vector3(0, 0.05, 1.6)], ["grove", Vector3(3, 0.05, 2)], ["well", Vector3(1, 0.05, 3)], ["camp", Vector3(-6, 0.05, 1)], ["wagon", Vector3(0, 0.05, 5)]]:
			await sc._enter_zone(z[0], z[1], false)
			sc._fade_rect.color.a = 0.0
			await get_tree().create_timer(1.2).timeout
			await shot("z_" + z[0])
		get_tree().quit()
		return
	for v in [["village", Vector3(0, 70, 2), Vector3(0, 0, 0)], ["woods", Vector3(0, 45, 1), Vector3(0, 0, 0)]]:
		await sc._enter_zone(v[0], Vector3(0, 0.05, 0), false)
		sc._cinematic_lock = true
		sc._fade_rect.color.a = 0.0
		sc._cam_offset = v[1]
		sc._cam_look_add = Vector3(0, 0, -0.01)
		sc._cam_target = sc.ZONE_OFFSETS[v[0]]
		await get_tree().create_timer(1.0).timeout
		await shot("top_" + v[0])
	get_tree().quit()
