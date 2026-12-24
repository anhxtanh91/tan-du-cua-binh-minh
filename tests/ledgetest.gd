extends Node
## Đi lên bậc thang làng và nhảy xuống từ mép tầng: xvfb-run -a godot --path . res://tests/ledgetest.tscn
const VL := preload("res://scripts/hd2d/village_levels.gd")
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
	get_viewport().get_texture().get_image().save_png("res://tests/shots/ledge_%s.png" % n)

func key(k: int, down: bool) -> void:
	var e := InputEventKey.new()
	e.keycode = k; e.physical_keycode = k; e.pressed = down
	Input.parse_input_event(e)

func lp() -> Vector3:
	return sc._player.position - sc.ZONE_OFFSETS["village"]

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true; sc._lyra_intro_done = true; sc._woke_moved = true
	sc._set_kael_in_bed(false)
	sc._set_clock(600.0)
	await sc._enter_zone("village", Vector3(-0.8, 0.05, -1.2), false)
	sc._fade_rect.color.a = 0.0
	sc._cinematic_lock = false
	await wait(1.5)
	# nhảy xuống từ mép tầng: lấy điểm dọc viền mỗi tầng, đặt Kael ở mép trong, đi thẳng ra ngoài
	VL._ensure()
	var ok_n := 0
	var tot := 0
	for si in range(VL.SHELVES.size()):
		var poly: PackedVector2Array = VL._outlines[si]
		var nr: PackedVector2Array = VL._outward(poly)
		var h: float = float(VL.SHELVES[si]["h"])
		var step: int = maxi(1, poly.size() / 6)
		for i in range(0, poly.size(), step):
			var nv: Vector2 = nr[i]
			var kk: int = KEY_S if nv.y > 0.7 else (KEY_W if nv.y < -0.7 else (KEY_D if nv.x > 0.0 else KEY_A))
			var dv: Vector2 = {KEY_S: Vector2(0, 1), KEY_W: Vector2(0, -1), KEY_D: Vector2(1, 0), KEY_A: Vector2(-1, 0)}[kk]
			var start: Vector2 = poly[i] - dv * 0.7
			if not Geometry2D.is_point_in_polygon(start, poly):
				continue
			sc._player.position = sc.ZONE_OFFSETS["village"] + Vector3(start.x, h + 0.1, start.y)
			sc._player.velocity = Vector3.ZERO
			await wait(0.4)
			var y0: float = lp().y
			key(kk, true)
			await wait(0.9)
			key(kk, false)
			await wait(0.5)
			var p1: Vector3 = lp()
			var dropped: bool = p1.y < y0 - 0.4
			tot += 1
			if dropped:
				ok_n += 1
			else:
				var why := ""
				for ci in range(sc._player.get_slide_collision_count()):
					var o: Node = sc._player.get_slide_collision(ci).get_collider()
					why += str(o.name) + " "
				print("  STUCK ", VL.SHELVES[si]["name"], " at ", start, " key=", OS.get_keycode_string(kk), " -> ", p1, " ", why)
	print("DROPS ", ok_n, "/", tot)
	# từ dưới đi vào vách: không được trèo lên
	sc._player.position = sc.ZONE_OFFSETS["village"] + Vector3(0.0, 0.05, 30.0)
	sc._player.velocity = Vector3.ZERO
	await wait(0.5)
	key(KEY_W, true)
	await wait(2.0)
	key(KEY_W, false)
	print("CLIMB try ", lp(), " blocked=", lp().y < 0.5)
	await shot("end")
	get_tree().quit()
