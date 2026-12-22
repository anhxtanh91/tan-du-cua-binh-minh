extends Node
func press(k:String,down:=true):
	MobilePad._touch([k,down])
	Input.flush_buffered_events()

func tap(k:String):
	press(k)
	press(k,false)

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
	await get_tree().physics_frame
	game._sword_picked=true
	press("right")
	press("run")
	for i in 15: await get_tree().physics_frame
	assert(game._player.position.x>.4 and game._p_sprinting)
	tap("hit")
	assert(game._p_atk_cd>0)
	press("right",false)
	press("run",false)
	press("guard")
	assert(game._p_guarding)
	press("guard",false)
	tap("dash")
	assert(game._p_dash_t>0)
	game._hud.show_dialog([["Kael","Peacehaven"]])
	for i in 3:
		if game._hud.dialog_panel.visible: tap("use")
	assert(not game._hud.dialog_panel.visible)
	tap("map")
	assert(game._hud.game_menu.visible)
	tap("menu")
	assert(not get_tree().paused and MobilePad.held.is_empty())
	print("MOBILE PASS")
	get_tree().quit()
