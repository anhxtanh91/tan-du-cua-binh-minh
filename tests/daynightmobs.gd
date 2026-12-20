extends Node
## Sói ban ngày, bóng ma ban đêm: xvfb-run -a godot --path . res://tests/daynightmobs.tscn
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func count() -> Dictionary:
	var c := {}
	for e in sc._side._enemies:
		var n: Node3D = e["node"]
		if n.visible and not n.dead:
			var k: String = "%s/%s" % [e["zone"], e["kind"]]
			c[k] = int(c.get(k, 0)) + 1
	return c

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/mobs_%s.png" % n)

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true
	sc._lyra_intro_done = true
	sc._woke_moved = true
	sc._set_kael_in_bed(false)
	sc._set_clock(600.0)
	sc._enter_zone("woods", Vector3(-20.0, 0.05, 1.0), false)
	await wait(1.5)
	print("DAY ", count(), " woods_thralls=", sc._woods_enemies.size())
	await shot("day")
	sc._set_clock(1330.0)
	await wait(1.5)
	print("NIGHT ", count())
	await shot("night")
	# chuyển ca tự nhiên: sáng ra, Kael đứng gần thì bóng ma chưa biến mất
	sc._minutes = 299.0
	await wait(2.0)
	print("DAWN near ", count(), " night=", sc._is_night)
	sc._enter_zone("village", Vector3(0.0, 0.05, 4.2), false)
	await wait(1.0)
	print("DAWN away ", count())
	get_tree().quit()
