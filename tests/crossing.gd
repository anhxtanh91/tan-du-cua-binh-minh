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
	var original=game._player
	print("SPAWN ",original.position)
	key(KEY_E,true)
	for frame in 650:
		await get_tree().physics_frame
		if frame%60==0: print("SOUTHBOUND ",original.position,game.south.on_road)
		if game.south.on_road and original.position.z>45: break
	key(KEY_E,false)
	var crossed=game.south.on_road
	key(KEY_W,true)
	for frame in 200:
		await get_tree().physics_frame
		if not game.south.on_road and original.position.z<39: break
	key(KEY_W,false)
	var passed=crossed and game._player==original and original.position.z<39 and not game.south.on_road and game._cam.current
	print("RETURN ",original.position," PASS=",passed)
	for x in [-5.0,0.0,4.0,11.0,23.0,36.0]:
		original.position=Vector3(x,.05,36)
		key(KEY_S,true)
		for frame in 185:
			await get_tree().physics_frame
			if game.south.on_road and original.position.z>44: break
		key(KEY_S,false)
		passed=passed and game.south.on_road and original.position.z>44
		print("GATE ",x," ",original.position," ",passed)
		key(KEY_W,true)
		for frame in 190:
			await get_tree().physics_frame
			if not game.south.on_road and original.position.z<37: break
		key(KEY_W,false)
		passed=passed and not game.south.on_road and original.position.z<37
	print("GATES PASS=",passed)
	get_tree().quit(0 if passed else 1)
