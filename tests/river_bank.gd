extends Node
func key(code:int,down:bool):
	var ev:=InputEventKey.new()
	ev.keycode=code
	ev.physical_keycode=code
	ev.pressed=down
	Input.parse_input_event(ev)
	Input.flush_buffered_events()

func _ready():
	SaveManager.set_flag("south_demo",true)
	SaveManager.set_flag("mq01_outcome","SPARED_LYRA_SECRET")
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER","COMPLETED")
	SaveManager.set_stage("MQ_01_ROTTING_PRAYER",8)
	SaveManager.set_quest("MQ_02_BLIND_LIGHTHOUSE","ACTIVE")
	SaveManager.set_flag("hd2d_resume",true)
	SaveManager.s("hd2d/zone","village")
	SaveManager.s("hd2d/pos",[0,.05,17])
	var game=load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(game)
	var ok=true
	for z in [24.5,26.5,28.5]:
		game._player.position=Vector3(-22,.08,z)
		key(KEY_A,true)
		for i in 125:
			await get_tree().physics_frame
			if game._player.position.x< -28.6: break
		key(KEY_A,false)
		print("BANK W ",game._player.position," ",game._cur_zone)
		ok=ok and game._cur_zone=="woods" and game._player.position.x< -28.5
		key(KEY_D,true)
		for i in 130:
			await get_tree().physics_frame
			if game._player.position.x> -22: break
		key(KEY_D,false)
		ok=ok and game._cur_zone=="village" and game._player.position.x> -22.2
		print("BANK E ",game._player.position," ",game._cur_zone)
	# At the same latitude the creek blocks wading, but the jetty is accessible.
	for x in [-15.0,-10.0]:
		game._player.position=Vector3(x,.05,20.75)
		key(KEY_S,true)
		for i in 68: await get_tree().physics_frame
		key(KEY_S,false)
		print("CREEK ",x," ",game._player.position)
		ok=ok and (game._player.position.z<22.1 if x< -11 else game._player.position.z>24.1)
	game._set_clock(1380)
	for i in 38: await get_tree().physics_frame
	ok=ok and game._night_glow.visible and game._night_glow.light_energy>.5
	game._set_clock(720)
	for i in 38: await get_tree().physics_frame
	ok=ok and not game._night_glow.visible
	print("BANK PASS" if ok else "BANK FAIL")
	get_tree().quit(0 if ok else 1)
