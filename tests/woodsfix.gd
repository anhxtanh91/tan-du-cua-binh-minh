extends Node
## v1.04e: cầu, khe, quái, cây héo theo ngày, mờ đất: xvfb-run -a godot --path . res://tests/woodsfix.tscn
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
	get_viewport().get_texture().get_image().save_png("res://tests/shots/wf_%s.png" % n)

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true; sc._lyra_intro_done = true; sc._woke_moved = true
	sc._set_kael_in_bed(false)
	sc._set_clock(600.0)
	print("HERB_TOAST before quest: ", sc._herb_toast())
	var bridges: Array = sc._zone_refs["woods"]["bridges"]
	print("BRIDGES ", bridges.size(), " ", bridges.map(func(b): return b["pos"]))
	var n := 0
	for e in sc._side._enemies:
		if e["zone"] == "woods" and (e["node"] as Node3D).visible: n += 1
	print("WOODS MOBS (day) ", n)
	# chỗ khe uốn gần cầu Nam
	sc._enter_zone("woods", Vector3(-1.0, 0.05, 25.0), false)
	await wait(1.5)
	await shot("south_bridge")
	sc._enter_zone("woods", Vector3(10.0, 0.05, -2.0), false)
	await wait(1.5)
	await shot("bend")
	# cây héo theo ngày
	SaveManager.set_flag("dawn_woods_state", "DYING_ROT")
	SaveManager.s("ch01_side/rot_start", GS.day + 1)
	SaveManager.s("ch01_side/rot_day", GS.day + 2)
	sc._enter_zone("woods", Vector3(-20.0, 0.05, 1.0), false)
	for d in range(7):
		await wait(0.8)
		print("DAY+", d, " wither_day=", sc._side.wither_day(), " level=", sc._side.wither_level())
		if d in [0, 2, 4, 5, 6]:
			await shot("wither_%d" % d)
		GS.day += 1
	get_tree().quit()
