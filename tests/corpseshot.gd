extends Node
## Xác lính tuần tra cạnh Kael: xvfb-run -a godot --path . res://tests/corpseshot.tscn
const WB := preload("res://scripts/hd2d/woods_big.gd")
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true; sc._lyra_intro_done = true; sc._woke_moved = true
	sc._set_kael_in_bed(false)
	sc._set_clock(600.0)
	var r: Vector3 = WB.ANCHORS["relic"]
	sc._enter_zone("woods", r + Vector3(-1.6, 0.05, 0.6), false)
	await wait(2.0)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/corpse.png")
	get_tree().quit()
