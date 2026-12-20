extends Node
## SQ_03 nhánh A: người đàn ông tị nạn liều mạng đánh Kael, vợ con ôm xác, chửi Kael
## xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/refugeefight.tscn
var sc

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_auto()
	_run()

func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/rf_%s.png" % n)
	print("shot ", n)

var shoot_dialog: String = ""

func _auto() -> void:
	while true:
		await wait(0.3)
		var hud = sc._hud
		if hud == null or not hud.is_busy():
			continue
		if shoot_dialog != "":
			await shot(shoot_dialog)
			shoot_dialog = ""
		if hud.menu_panel.visible:
			hud._choose(0)
		elif hud.dialog_panel.visible:
			hud._advance_dialog()

func idle() -> void:
	await wait(0.5)
	while sc._cinematic_lock or sc._hud.is_busy():
		await wait(0.2)

func _run() -> void:
	await wait(3.0)
	sc._sword_picked = true; sc._lyra_intro_done = true; sc._woke_moved = true
	sc._set_kael_in_bed(false)
	sc._set_clock(600.0)
	SaveManager.s("ch01_side/sq03", 1)
	await sc._enter_zone("wagon", Vector3(0.0, 0.05, 5.0), false)
	sc._fade_rect.color.a = 0.0
	sc._cinematic_lock = false
	await wait(1.0)
	sc._player.position = sc.ZONE_OFFSETS["wagon"] + Vector3(-0.6, 0.05, 1.6)
	shoot_dialog = "1_lieu_mang"
	await sc._interact_object("sq_wagon_sacks")
	await idle()
	var s = sc._side
	var f: Node3D = s._refugee_foe
	print("FOE ", f != null, " hp=", f.hp if f else -1)
	sc._player.position = f.global_position + Vector3(0.0, 0.05, 2.2)
	await wait(1.6)
	await shot("2_danh_nhau")
	f.hp = 5.0
	sc._player.position = f.global_position + Vector3(0.0, 0.05, 1.2)
	f.take_hit(10.0)
	await wait(0.4)
	sc._player.position = f.global_position + Vector3(0.8, 0.05, 2.8)
	shoot_dialog = "3_om_xac"
	await wait(1.0)
	await idle()
	await wait(0.6)
	await shot("4_sau_tran")
	print("GRAIN ", SaveManager.has_item("item_vance_grain_sacks"), " st=", SaveManager.g("ch01_side/sq03"), " fight=", SaveManager.g("ch01_side/sq03_fight"))
	shoot_dialog = "5_chui"
	await sc._interact_npc("refugee_woman")
	await idle()
	shoot_dialog = "6_con_chui"
	await sc._interact_npc("refugee_kid1")
	await idle()
	# vào lại khu vực: xác + vợ con vẫn còn đó
	await sc._enter_zone("woods", Vector3(0.0, 0.05, 0.0), false)
	await wait(0.5)
	await sc._enter_zone("wagon", Vector3(0.0, 0.05, 5.0), false)
	sc._fade_rect.color.a = 0.0
	await wait(1.2)
	await shot("7_quay_lai")
	get_tree().quit()
