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
	await get_tree().physics_frame
	var hud=game._hud
	var menu=hud.game_menu
	for area in ["village","south"]:
		if area=="south": game.south.enter_road(Vector2(-26,-129.9))
		await get_tree().process_frame
		for k in [KEY_ESCAPE,KEY_M,KEY_C]:
			key(k,true)
			key(k,false)
			await get_tree().process_frame
			print("MENU ",area," ",k," visible=",menu.visible," tab=",menu.tab_i," region=",game.menu_region())
			assert(menu.visible and get_tree().paused and not game.south.dialog.visible)
			assert(game._cam.current and hud.visible)
			if k==KEY_C:
				assert(menu.tab_i==1 and menu.rows[0].text=="Ngọn Hải Đăng Mù")
				key(KEY_ESCAPE,true)
				key(KEY_ESCAPE,false)
			key(KEY_ESCAPE,true)
			key(KEY_ESCAPE,false)
			await get_tree().process_frame
			assert(not menu.visible and not get_tree().paused)
	game.menu_save_state()
	assert(SaveManager.g("hd2d/zone")=="south")
	key(KEY_A,true)
	for frame in 200:
		await get_tree().physics_frame
		if game._cur_zone=="camp" and original.position.x< -32: break
	key(KEY_A,false)
	print("CAMP ",original.position,game._cur_zone,game.on_coast())
	assert(game._cur_zone=="camp" and not game.on_coast() and game._side.has_enemies_here())
	key(KEY_D,true)
	for frame in 180:
		await get_tree().physics_frame
		if game.on_coast() and original.position.x> -27: break
	key(KEY_D,false)
	print("ROAD ",original.position,game.on_coast())
	assert(game.on_coast())
	print("MENU CAMP PASS")
	get_tree().quit()
