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
		if area=="south": game.south.enter_road(Vector2(-23,-129.9))
		await get_tree().process_frame
		for k in [KEY_ESCAPE,KEY_M,KEY_C]:
			key(k,true)
			key(k,false)
			await get_tree().process_frame
			print("MENU ",area," ",k," visible=",menu.visible," tab=",menu.tab_i," region=",game.menu_region())
			assert(menu.visible and get_tree().paused and not game.south.dialog.visible)
			assert(game._cam.current and hud.visible)
			if k==KEY_M:
				for zoom in [true,false]:
					key(KEY_M,true)
					key(KEY_M,false)
					await get_tree().process_frame
					assert(menu.regional==zoom and menu.map_tex.size.x==(480 if zoom else 226))
					assert(menu.map_tex.get_rect().has_point(menu.pin.position+Vector2(4,12)))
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
	for frame in 95: await get_tree().physics_frame
	key(KEY_A,false)
	assert(game.on_coast() and original.position.x>=-25.71)
	game.south.standby()
	game._enter_zone("camp",Vector3.ZERO,true)
	original.position=Vector3(-33.5,.06,38.75)
	key(KEY_D,true)
	for frame in 110: await get_tree().physics_frame
	key(KEY_D,false)
	print("RIDGE ",original.position)
	assert(game._cur_zone=="camp" and original.position.x< -29.8)
	original.position=Vector3(-50,.06,40.1)
	key(KEY_A,true)
	for frame in 80:
		await get_tree().physics_frame
		if game._cur_zone=="well": break
	key(KEY_A,false)
	assert(game._cur_zone=="well")
	key(KEY_D,true)
	for frame in 80:
		await get_tree().physics_frame
		if game._cur_zone=="camp": break
	key(KEY_D,false)
	assert(game._cur_zone=="camp")
	print("MENU CAMP PASS")
	get_tree().quit()
