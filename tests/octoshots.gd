extends Node
## Ảnh chụp nhanh các khu rừng kiểu Octopath (v1.01):
## xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/octoshots.tscn
## Ảnh lưu ở tests/shots/octo_*.png

var sc


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()


func O_post_off() -> void:
	var O = load("res://scripts/hd2d/octo_terrain.gd")
	for m in O.get_script_method_list():
		pass
	var hud = sc.get("_hud")
	if hud != null:
		hud.visible = false
	for c in sc.get_children():
		if c is CanvasLayer:
			c.visible = false


func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout


func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/octo_%s.png" % n)
	print("shot ", n)


func at(z: String, p: Vector3, n: String) -> void:
	await sc._enter_zone(z, p, false)
	sc._fade_rect.color.a = 0.0
	sc._cinematic_lock = false
	await wait(1.6)
	await shot(n)


func _run() -> void:
	await wait(2.0)
	sc._sword_picked = true
	sc._set_clock(600.0)
	var args: Array = OS.get_cmdline_user_args()
	if "--bedroom" in args:
		sc._set_clock(380.0)
		await at("backroom", Vector3(0.9, 0.05, -1.05), "phong_ngu_0")
		sc._set_kael_in_bed(true)
		await wait(0.5)
		await shot("phong_ngu")
		sc._set_kael_in_bed(false)
		await at("backroom", Vector3(0.5, 0.05, 1.0), "phong_ngu_2")
		get_tree().quit()
		return
	if "--villagelv" in args:
		var spots: Dictionary = {"lv_quang_truong": Vector3(0.0, 0.05, 2.0), "lv_bac": Vector3(2.0, 0.05, 0.5), "lv_bac_tren": Vector3(0.4, 1.25, -9.0),
			"lv_tay_nam": Vector3(-8.0, 0.05, 1.0), "lv_dong_nam": Vector3(6.0, 0.05, 3.0), "lv_nam": Vector3(0.4, 0.05, 16.0),
			"lv_nha_tho": Vector3(-14.0, 0.05, 0.5), "lv_nghia_trang": Vector3(13.0, 0.05, -3.5)}
		for n in spots:
			await at("village", spots[n], n)
		for t in [[Vector3(-1.1, 0.05, -1.2), "hanna", KEY_W], [Vector3(6.1, 0.05, -1.2), "maren", KEY_W], [Vector3(0.4, 1.25, -12.0), "bac", KEY_W],
				[Vector3(-5.6, 0.05, 2.0), "lo_ren", KEY_S], [Vector3(3.8, 0.05, 4.8), "elma", KEY_S], [Vector3(1.0, 0.05, 15.2), "nam", KEY_A]]:
			await at("village", t[0], "up_" + t[1] + "_0")
			var e1: InputEventKey = InputEventKey.new()
			e1.keycode = t[2]
			e1.physical_keycode = t[2]
			e1.pressed = true
			Input.parse_input_event(e1)
			await wait(2.2)
			var e2: InputEventKey = e1.duplicate()
			e2.pressed = false
			Input.parse_input_event(e2)
			await wait(0.6)
			print("UP ", t[1], " -> ", sc._player.position - sc.ZONE_OFFSETS["village"])
			await shot("up_" + t[1])
		get_tree().quit()
		return
	if "--villagetop" in args:
		await at("village", Vector3(0.0, 0.05, 2.0), "v_normal")
		sc.set_process(false)
		var cam: Camera3D = Camera3D.new()
		cam.projection = Camera3D.PROJECTION_ORTHOGONAL
		cam.size = 60.0
		cam.far = 300.0
		sc._zone_roots["village"].add_child(cam)
		cam.position = Vector3(0.0, 80.0, 0.0)
		cam.rotation_degrees = Vector3(-90.0, 0.0, 0.0)
		cam.current = true
		O_post_off()
		for c in sc.get_children():
			if c is WorldEnvironment:
				(c as WorldEnvironment).environment.fog_enabled = false
				(c as WorldEnvironment).environment.volumetric_fog_enabled = false
		for t in get_tree().get_nodes_in_group("occluder_tree"):
			(t as Node3D).visible = false
		sc._set_clock(720.0)
		await wait(1.0)
		await shot("v_top")
		get_tree().quit()
		return
	if "--villagedump" in args:
		var root: Node3D = sc._zone_roots["village"]
		var f: FileAccess = FileAccess.open("res://tests/shots/village_dump.txt", FileAccess.WRITE)
		for c in root.get_children():
			var n3: Node3D = c as Node3D
			if n3 == null:
				continue
			var aabb: AABB = AABB()
			var first: bool = true
			var stack: Array = [n3]
			while not stack.is_empty():
				var q: Node = stack.pop_back()
				for cc in q.get_children():
					stack.append(cc)
				var vi: VisualInstance3D = q as VisualInstance3D
				if vi != null and vi.is_visible_in_tree():
					var a2: AABB = root.global_transform.affine_inverse() * vi.global_transform * vi.get_aabb()
					aabb = a2 if first else aabb.merge(a2)
					first = false
			f.store_line("%s|%s|%s|%s" % [c.name, c.get_class(), n3.position, aabb])
		for o in sc._interactables:
			if o["zone"] == "village":
				f.store_line("INT|%s|%s|%s" % [o["id"], o["pos"], o["radius"]])
		f.close()
		get_tree().quit()
		return
	if "--woodsexits" in args:
		var WB = load("res://scripts/hd2d/woods_big.gd")
		for mv in [[Vector3(15.5, 0.05, 1.3), KEY_A, "cau"], [Vector3(2.0, 0.05, 6.5), KEY_D, "khe"], [Vector3(-3.0, 0.05, 12.0), KEY_S, "khe_nam"]]:
			await at("woods", mv[0], "mv_" + mv[2])
			var e1: InputEventKey = InputEventKey.new()
			e1.keycode = mv[1]
			e1.physical_keycode = mv[1]
			e1.pressed = true
			Input.parse_input_event(e1)
			await wait(3.0)
			var e2: InputEventKey = e1.duplicate()
			e2.pressed = false
			Input.parse_input_event(e2)
			print("MOVE ", mv[2], " -> ", sc._player.position - sc.ZONE_OFFSETS["woods"])
			await shot("mv_" + mv[2] + "_end")
		var tests: Array = [["village", KEY_D], ["wagon", KEY_W], ["cliff", KEY_W], ["grove", KEY_A], ["well", KEY_S], ["den", KEY_S]]
		SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
		for t in tests:
			await at("woods", WB.ANCHORS[t[0] + "_spawn"], "wx_" + t[0])
			await wait(1.0)
			var ev: InputEventKey = InputEventKey.new()
			ev.keycode = t[1]
			ev.physical_keycode = t[1]
			ev.pressed = true
			Input.parse_input_event(ev)
			var tt: float = 0.0
			while sc._cur_zone == "woods" and tt < 6.0:
				await wait(0.25)
				tt += 0.25
			var ev2: InputEventKey = ev.duplicate()
			ev2.pressed = false
			Input.parse_input_event(ev2)
			print("EXIT ", t[0], " -> ", sc._cur_zone, " local=", sc._player.position - sc.ZONE_OFFSETS[sc._cur_zone])
			var tb: float = 0.0
			while (sc._cinematic_lock or sc._hud.is_busy()) and tb < 4.0:
				await wait(0.3)
				tb += 0.3
			print("busy=", sc._cinematic_lock, sc._hud.is_busy())
		get_tree().quit()
		return
	if "--woodsbig" in args:
		var WB = load("res://scripts/hd2d/woods_big.gd")
		var names: Array = ["village_spawn", "deer", "hub", "relic", "chest", "grove_spawn", "cliff_spawn", "wagon_spawn", "well_spawn", "den_spawn"]
		var extra: Dictionary = {"cau_chinh": Vector3(9.5, 0.1, 2.7), "cau_nam": Vector3(-1.5, 0.1, 18.7), "cau_den": Vector3(-15.3, 0.1, 23.0), "thac": Vector3(25.0, 0.05, -31.0), "bo_suoi": Vector3(1.5, 0.05, 5.0), "khuc_bac": Vector3(4.0, 0.05, -12.0), "khuc_tay": Vector3(-36.0, 0.05, 20.5)}
		if "--dbg" in args:
			names = ["grove_spawn", "village_spawn"]
			extra = {}
		for n in names:
			await at("woods", WB.ANCHORS[n] + Vector3(0, 0.05, 0), "wb_" + n)
			if "--dbg" in args:
				var pp: Vector3 = sc._player.global_position
				print("player ", pp, " cam ", sc._cam.global_position)
				for t in get_tree().get_nodes_in_group("occluder_tree"):
					var g: Vector3 = (t as Node3D).global_position
					if g.z > pp.z - 1.0 and g.z < pp.z + 12.0 and absf(g.x - pp.x) < 8.0:
						print("tree ", g, " ", t.get_path(), " fade ", t.get_meta("fade", 0.0), " h ", t.texture.get_height() * t.pixel_size)
		for n in extra:
			await at("woods", extra[n], "wb_" + n)
		get_tree().quit()
		return
	if "--bokeh" in args:
		sc._set_clock(520.0)
		await at("woods", Vector3(-4.0, 0.1, 2.0), "bokeh_rung")
		await at("village", Vector3(0.0, 0.1, 2.0), "bokeh_lang")
		await at("backroom", Vector3(0.9, 0.05, -1.05), "bokeh_phong")
		sc._set_clock(1300.0)
		await at("woods", Vector3(-4.0, 0.1, 2.0), "bokeh_dem")
		get_tree().quit()
		return
	if "--village" in args:
		sc._set_clock(520.0)
		await at("village", Vector3(0.0, 0.1, -8.0), "lang_bac")
		if "--quickv" in args:
			await at("village", Vector3(-6.0, 0.1, -14.0), "lang_bac_xa")
			await at("village", Vector3(-14.6, 0.1, -2.0), "lang_nha_tho")
			await at("village", Vector3(-22.0, 0.1, -12.0), "lang_tay")
			get_tree().quit()
			return
		await at("village", Vector3(-12.0, 0.1, -12.0), "lang_tay_bac")
		await at("village", Vector3(12.0, 0.1, 4.0), "lang_dong")
		await at("woods", Vector3(0.0, 0.1, 2.0), "rung_gio_0")
		for i in range(12):
			await wait(0.12)
			await shot("gio_%02d" % i)
		await at("village", Vector3(-6.0, 0.1, -14.0), "lang_bac_xa")
		await at("village", Vector3(-14.6, 0.1, -2.0), "lang_nha_tho")
		for i in range(12):
			await wait(0.12)
			await shot("giolang_%02d" % i)
		get_tree().quit()
		return
	if "--flame" in args:
		sc._set_clock(1290.0)
		await at("crypt_f1", Vector3(2.6, 0.1, 0.4), "flame_f1")
		sc._main._candle_seq = ["e", "s"]
		sc._main.refresh()
		await wait(0.6)
		await shot("flame_f1_lit")
		await at("crypt_f2", Vector3(5.6, 0.1, 0.0), "flame_f2")
		await at("crypt", Vector3(0.0, 0.1, 1.6), "flame_crypt")
		get_tree().quit()
		return
	if "--world" in args:
		# rương, sói rừng và trùm tự do (không cần nhận nhiệm vụ)
		var W = sc._side.world
		for id in W.LOOT.keys():
			var d: Array = W.LOOT[id]
			await at(str(d[0]), (d[1] as Vector3) + Vector3(0.0, 0.1, 2.0), "world_" + id)
		var g0: int = int(SaveManager.gold()) if SaveManager.has_method("gold") else -1
		await sc._side.interact("sq_wl_loot_woods_stump")
		print("world loot ok=", sc._side.interactable_ok("sq_wl_loot_woods_stump"), " potion=", GS.items["potion"], " gold0=", g0)
		await at("wagon", Vector3(5.0, 0.1, -1.5), "world_alpha")
		await at("well", Vector3(3.0, 0.1, 3.0), "world_wolves")
		get_tree().quit()
		return
	if "--rumor" in args:
		# kết cục Julian: sáng hôm sau dân làng bàn tán khi Kael đi ngang
		await at("grove", Vector3(0.0, 0.1, 3.0), "6_rung_thieng")
		SaveManager.set_flag("julian_status", "SUICIDE")
		SaveManager.set_flag("rumor_julian_day", sc._side._day())
		sc._set_clock(540.0)
		var best = null
		await at("village", Vector3(0.0, 0.1, 2.0), "rumor_0")
		for n in sc._sched_npcs:
			if str(n["zone"]) == "village" and (n["node"] as Node3D).visible:
				best = n
				break
		if best != null:
			var np: Vector3 = (best["node"] as Node3D).position + Vector3(0.0, 0.1, 2.2)
			await at("village", np, "rumor_1")
			await wait(1.0)
			await shot("rumor_2")
			print("rumor bark=", (best["bark"] as Label3D).text, " vis=", (best["bark"] as Label3D).visible)
		get_tree().quit()
		return
	if "--edge" in args:
		# đi bộ về phía Đông rừng -> phải tự sang làng, rồi đi về phía Tây làng -> tự về rừng
		await at("woods", Vector3(6.0, 0.1, 0.0), "edge_0")
		var ev: InputEventKey = InputEventKey.new()
		ev.keycode = KEY_D
		ev.physical_keycode = KEY_D
		ev.pressed = true
		Input.parse_input_event(ev)
		for i in range(14):
			await wait(0.5)
			print("edge zone=%s" % sc._cur_zone)
		ev.pressed = false
		Input.parse_input_event(ev)
		var ev2: InputEventKey = ev.duplicate()
		ev2.keycode = KEY_A
		ev2.physical_keycode = KEY_A
		ev2.pressed = true
		Input.parse_input_event(ev2)
		for i in range(14):
			await wait(0.5)
			print("edge2 zone=%s" % sc._cur_zone)
		get_tree().quit()
		return
	if "--ramp" in args:
		SaveManager.s("ch01_main/vine_snapped", true)
		SaveManager.s("ch01_main/log_pushed", true)
		sc._main.refresh()
		await at("cliff", Vector3(-4.6, 0.1, -4.6), "ramp_0")
		var ev: InputEventKey = InputEventKey.new()
		ev.keycode = KEY_D
		ev.physical_keycode = KEY_D
		ev.pressed = true
		Input.parse_input_event(ev)
		for i in range(8):
			await wait(0.4)
			var lp: Vector3 = sc._player.position - sc.ZONE_OFFSETS["cliff"]
			print("ramp x=%.2f y=%.2f" % [lp.x, lp.y])
		await shot("ramp_1")
		get_tree().quit()
		return
	await at("woods", Vector3(4.0, 0.05, 0.0), "1_rung")
	if "--corpse" in args:
		sc._set_clock(480.0)
		await at("woods", Vector3(-6.0, 0.05, -1.0), "6e_xac_linh")
		await at("camp", Vector3(-2.0, 0.05, 2.0), "6c_trai")
		await at("village", Vector3(-4.0, 0.05, 2.0), "9_lang")
		get_tree().quit()
		return
	await at("woods", Vector3(-8.0, 0.05, -6.0), "2_rung_tay_bac")
	await at("woods", Vector3(-2.0, 0.05, 6.5), "3_rung_nam")
	await at("cliff", Vector3(0.0, 0.05, 2.0), "4_vach_da")
	await at("den", Vector3(4.0, 0.05, 1.0), "5_hang_soi")
	if not "--quick" in args:
		await at("grove", Vector3(3.0, 0.05, 2.0), "6_rung_thieng")
		await at("well", Vector3(2.0, 0.05, 2.0), "6b_gieng")
		await at("camp", Vector3(-2.0, 0.05, 2.0), "6c_trai")
		await at("wagon", Vector3(0.0, 0.05, 4.0), "6d_duong_mon")
		await at("woods", Vector3(-6.0, 0.05, -1.0), "6e_xac_linh")
		sc._set_clock(1350.0)
		await at("woods", Vector3(4.0, 0.05, 0.0), "7_rung_dem")
		await at("village", Vector3(0.0, 0.05, 4.2), "8_lang_dem")
	print("OCTO DONE")
	get_tree().quit()
