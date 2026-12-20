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
	var VLs = VL
	# nhảy xuống từ mép tầng: đặt Kael trên mặt tầng gần mép, đi ra ngoài
	for t in [[Vector3(2.5, 1.3, -5.0), KEY_S], [Vector3(-5.0, 1.3, -5.0), KEY_S], [Vector3(9.0, 1.3, -8.0), KEY_D]]:
		sc._player.position = sc.ZONE_OFFSETS["village"] + t[0]
		sc._player.velocity = Vector3.ZERO
		await wait(0.6)
		var y0: float = lp().y
		key(t[1], true)
		await wait(0.5)
		for ci in range(sc._player.get_slide_collision_count()):
			var col = sc._player.get_slide_collision(ci)
			var o: Node = col.get_collider()
			var desc: String = str(o.get_path())
			if o and o.get_parent() is MeshInstance3D:
				var mi: MeshInstance3D = o.get_parent()
				desc += " pos=%s size=%s parent=%s" % [mi.global_position - sc.ZONE_OFFSETS["village"], mi.get_aabb().size, mi.get_parent().name]
			print("  hit ", desc, " n=", col.get_normal())
		print("  vel ", sc._player.velocity, " lock=", sc._cinematic_lock)
		await wait(1.1)
		key(t[1], false)
		await wait(0.5)
		var p1: Vector3 = lp()
		print("DROP from ", t[0], " y0=%.2f -> " % y0, p1, " ok=", p1.y < y0 - 0.5)
	# từ dưới đi vào vách: không được trèo lên
	sc._player.position = sc.ZONE_OFFSETS["village"] + Vector3(2.5, 0.05, -1.5)
	sc._player.velocity = Vector3.ZERO
	await wait(0.5)
	key(KEY_W, true)
	await wait(2.0)
	key(KEY_W, false)
	print("CLIMB try ", lp(), " blocked=", lp().y < 0.5)
	await shot("end")
	get_tree().quit()
