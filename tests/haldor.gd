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
	SaveManager.s("hd2d/pos",[-5.2,.05,27.8])
	var game=load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(game)
	await get_tree().physics_frame
	var side=game._side
	var stream=game._zone_roots.village.get_node("HaldorStream")
	var bounds=stream.global_transform*stream.get_aabb()
	print("STREAM ",bounds)
	assert(bounds.position.y>0 and bounds.end.y<.05)
	var r=side.river
	var f=r.fishing
	assert(game._find_nearest_interaction().get("id")=="haldor")
	assert(game._hud._portrait_tex("haldor")!=null)
	assert(not side.interactable_ok("sq_fish0"))
	f.start(0)
	assert(not f.visible)
	game._interact_with(game._find_nearest_interaction())
	for i in 4: game._hud._advance_dialog()
	await get_tree().process_frame
	await get_tree().process_frame
	assert(side.st("sq06")==1)
	game._player.position=game._zone_roots.village.position+Vector3(-7,.05,19.8)
	key(KEY_A,true)
	for i in 3:
		for frame in 100:
			await get_tree().physics_frame
			if game._player.position.x<=r.POINTS[i].x: break
		print("BANK ",game._player.position)
		assert(game._find_nearest_interaction().get("id")=="sq_plate%d"%i)
		game._interact_with(game._find_nearest_interaction())
		assert(not side.interactable_ok("sq_plate%d"%i))
	key(KEY_A,false)
	var crab=side._enemies.back().node
	assert(side.st("sq06")==2)
	game._player_attack()
	assert(crab.hp<104)
	assert(side.player_attack(180))
	crab.tick(.6)
	assert(side.ready_to_turn_in("haldor"))
	var snapshot=SaveManager.data.duplicate(true)
	var gold=SaveManager.gold()
	r.reward(1)
	r.reward(1)
	assert(SaveManager.gold()==gold+35 and SaveManager.has_item("black_scale"))
	SaveManager.data=snapshot
	r.reward(0)
	assert(game._p_max_hp==115 and not SaveManager.has_item("black_scale"))
	assert(side.interactable_ok("sq_fish0"))
	for site in 3:
		if site<2: game._interact_object("sq_fish%d"%site)
		else:
			game.south.pos=Vector2(-14,32.2)
			assert(game.south.nearest()=="Câu cá biển")
			game.south.use("Câu cá biển")
		assert(get_tree().paused and f.site==site)
		await get_tree().process_frame
		f.strike()
		assert(f.phase==f.END and r.fish_price()==0)
		f.cast()
		f._process(4)
		key(KEY_F,true)
		key(KEY_F,false)
		assert(f.phase==f.REEL)
		f.rng.seed=17
		await get_tree().process_frame
		for step in 1500:
			if f.phase==f.END: break
			f.reel(1.0/60, f.marker+f.speed*.12<f.target+f.fish_speed*.075)
		assert(f.phase==f.END and r.fish_price()>0)
		key(KEY_X,true)
		key(KEY_X,false)
		assert(not get_tree().paused)
		var amount=r.fish_price()
		var balance=SaveManager.gold()
		r.sell()
		r.sell()
		assert(SaveManager.gold()==balance+amount)
	print("HALDOR PASS")
	get_tree().quit()
