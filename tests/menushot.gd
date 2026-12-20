extends Node
## Menu kiểu Octopath: -- xvfb-run -a godot --path . res://tests/menushot.tscn
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	if SaveManager.has_method("set_stage"): SaveManager.call("set_stage", "MQ_01_ROTTING_PRAYER", 1)
	SaveManager.s("ch01_side/sq01", 1)
	SaveManager.s("ch01_side/sq02", 2)
	SaveManager.s("ch01_side/salve", 2)
	SaveManager.s("kael_status/gold", 135)
	SaveManager.add_codex("ORAL_PEACEHAVEN_NURSERY")
	SaveManager.add_codex("RELIC_OLD_WATCHTOWER")
	SaveManager.data["inventory"].append(SaveManager.ITEM_NAMES.keys()[0])
	SaveManager.data["play_time"] = 3725.0
	GS.items["potion"] = 3
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func key(k: int) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = k
	e.keycode = k
	e.pressed = true
	Input.parse_input_event(e)
	await wait(0.15)
	var u := e.duplicate()
	u.pressed = false
	Input.parse_input_event(u)
	await wait(0.25)

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/menu_%s.png" % n)
	print("shot ", n)

func _run() -> void:
	await wait(4.0)
	sc._enter_zone("woods", Vector3(-20.0, 0.05, 5.0), false)
	await wait(1.5)
	await key(KEY_ESCAPE)
	await wait(0.6)
	await shot("1_map")
	await key(KEY_S)
	await key(KEY_F)
	await shot("2_journal")
	await key(KEY_S)
	await shot("2b_journal_row")
	await key(KEY_ESCAPE)
	await key(KEY_S)
	await key(KEY_F)
	await shot("3_items")
	await key(KEY_ESCAPE)
	await key(KEY_S)
	await key(KEY_F)
	await shot("4_save")
	await key(KEY_F)
	await wait(0.5)
	await shot("4b_saved")
	print("SAVE zone=", SaveManager.g("hd2d/zone"), " pos=", SaveManager.g("hd2d/pos"), " has=", SaveManager.has_save())
	await key(KEY_ESCAPE)
	await key(KEY_S)
	await key(KEY_F)
	await shot("5_options")
	await key(KEY_ESCAPE)
	await key(KEY_S)
	await key(KEY_F)
	await key(KEY_S)
	await key(KEY_F)
	await shot("6_quit_confirm")
	await key(KEY_ESCAPE)
	await key(KEY_ESCAPE)
	await key(KEY_ESCAPE)
	await wait(0.4)
	print("closed visible=", sc._hud.game_menu.visible, " paused=", get_tree().paused)
	await key(KEY_C)
	await shot("7_c_journal")
	await key(KEY_ESCAPE)
	await key(KEY_ESCAPE)
	# tải lại: bản lưu đưa về rừng
	SaveManager.load_game()
	SaveManager.set_flag("hd2d_resume", true)
	sc.queue_free()
	await wait(0.3)
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	await wait(4.0)
	print("LOADED zone=", sc._cur_zone, " pos=", sc._player.position - sc.ZONE_OFFSETS[sc._cur_zone])
	get_tree().quit()
