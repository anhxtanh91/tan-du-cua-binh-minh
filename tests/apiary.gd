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
	SaveManager.s("hd2d/pos",[34,.05,27.5])
	var game=load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(game)
	await get_tree().physics_frame
	var side=game._side
	var a=side.apiary
	print("ORIN ",a.orin.global_position," ",a.orin.visible)
	assert(game._find_nearest_interaction().get("id")=="beekeeper")
	assert(side.npc_marker("beekeeper"))
	assert(game._hud._portrait_tex("orin_bees")!=null)
	assert(not a.hive.visible)
	assert(a.OAK.distance_to(Vector3(55.6,0,4))>85)
	assert(a.flight[-1].distance_to(Vector2(a.OAK.x,a.OAK.z))<.1)
	side.set_st("sq05",1)
	a.spawn()
	a.tick(.1)
	var boss=side._enemies.back().node
	assert(a.hive.visible and boss.bounds.has_point(Vector2(boss.position.x,boss.position.z)))
	game._player.global_position=boss.global_position
	game._cur_zone="woods"
	assert(side.player_attack(200))
	boss.tick(.6)
	assert(side.ready_to_turn_in("beekeeper") and SaveManager.has_item("wax"))
	var snapshot=SaveManager.data.duplicate(true)
	var gold=SaveManager.gold()
	a.reward(0)
	a.reward(0)
	assert(SaveManager.gold()==gold+15 and side.st("medium")==2)
	game._p_hp=10
	side.use_item(4)
	assert(game._p_hp==70)
	game._p_hp=100
	boss._hit_player()
	print("VENOM ",game._p_hp)
	assert(is_equal_approx(game._p_hp,87.65))
	SaveManager.data=snapshot.duplicate(true)
	a.reward(1)
	assert(side.st("honey")==3)
	game._p_st=0
	side.use_item(3)
	a.tick_honey(2)
	assert(game._p_max_hp==90 and side.st("honey")==2)
	var saved=JSON.parse_string(JSON.stringify(SaveManager.data))
	SaveManager.data=saved
	a.remaining=SaveManager.g("ch01_side/honey_time",0)
	a.tick_honey(3)
	assert(game._p_max_hp==100 and game._p_st==game._p_max_st*.6)
	SaveManager.data=snapshot
	a.reward(2)
	assert(side.st("honey")==1 and side.damage_mult()==.95 and side.sq("sq05")=="MOVE")
	game._cur_zone="village"
	SaveManager.s("kael_status/current_chapter",2)
	a.talk()
	assert("lính tuần tra" in game._hud._dialog_lines[0][1])
	game._hud._advance_dialog()
	game._hud._advance_dialog()
	await get_tree().process_frame
	print("APIARY PASS")
	get_tree().quit()
