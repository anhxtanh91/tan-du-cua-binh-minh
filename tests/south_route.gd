extends Node
# godot --headless tests/south_route.tscn
func press(key:int) -> void:
	var e:=InputEventKey.new()
	e.keycode=key
	e.physical_keycode=key
	e.pressed=true
	Input.parse_input_event(e)
	Input.flush_buffered_events()

func _ready() -> void:
	var ok:=true
	for ending in 3:
		SaveManager.reset()
		SaveManager.set_flag("south_demo",true)
		SaveManager.set_flag("mq01_outcome",["DESTROYED_CRYSTAL","SPARED_LYRA_SECRET","SACRIFICED_SELF"][ending])
		var game=preload("res://scenes/HD2D_South.tscn").instantiate()
		add_child(game)
		game.set_process(false)
		var meters:=0.0
		for path in game.coast.trails:
			for i in range(1,path.size()):
				if path==game.coast.trails[0] and not game.walkable(path[i]) and path[i].y>=-144: ok=false
				meters+=path[i].distance_to(path[i-1])
		print("TRAILS ",meters)
		press(KEY_E)
		var saw_patrol:=false
		for tick in 3600:
			if game.dialog.visible:
				if game.speaker.text=="Đội trưởng": saw_patrol=true
				if game.options.size()==3: game.chosen=ending
				game.advance()
			elif game.near in ["Bram","Orin","Hồ sơ"] and game.pos.distance_to(game.goal)<.45:
				game.use(game.near)
			else: game._process(.03333)
			if (game.pos.x>48.17) or (game.pos.y> -78 and not saw_patrol):
				print("BAD GATE")
				ok=false
				break
			if SaveManager.stage(game.Q)==4: break
		print("RESULT ",ending," ",game.pos," -> ",game.goal," near ",game.near," stage ",SaveManager.stage(game.Q)," flag ",SaveManager.flag("mq02_outcome"))
		if SaveManager.stage(game.Q)!=4 or not saw_patrol: ok=false
		if ending==0:
			for i in 4:
				game.side(i,false)
				game.side(i,true)
				game.side(i,false)
				game.advance()
				if SaveManager.stage(game.SIDE[i])!=3: ok=false
		game.queue_free()
		await get_tree().process_frame
	print("ROUTE_PASS" if ok else "ROUTE_FAIL")
	get_tree().quit(0 if ok else 1)
