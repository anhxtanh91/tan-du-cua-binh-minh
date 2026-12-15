extends Node
## Kiểm tra vật phẩm 1-4, cửa hàng, cheat 1905: godot --path . -- --itemtest


func _ready() -> void:
	_run()


func _key(code: int) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = code
	e.pressed = true
	Input.parse_input_event(e)
	await get_tree().process_frame
	var u := InputEventKey.new()
	u.physical_keycode = code
	u.pressed = false
	Input.parse_input_event(u)
	await get_tree().process_frame
	await get_tree().process_frame


func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/%s.png" % n)


func _run() -> void:
	await get_tree().create_timer(1.0).timeout
	var hud = GS.hud
	while hud.is_busy():
		hud._advance_dialog()
		await get_tree().process_frame
	hud.help_panel.visible = false
	var p = GS.player
	p.hp = 50.0
	await _key(KEY_1)
	print("[IT] potion: hp=", p.hp, " left=", GS.items["potion"])
	GS.crystals = 9
	GS.main.open_shop("Thương nhân lữ hành")
	await get_tree().process_frame
	await _shot("shop")
	await _key(KEY_1)
	await _key(KEY_4)
	print("[IT] after buy: crystals=", GS.crystals, " items=", GS.items)
	await _key(KEY_5)
	print("[IT] shop closed: ", not hud.menu_panel.visible)
	await get_tree().create_timer(0.4).timeout
	await _key(KEY_2)
	print("[IT] stamina boost=", p.stamina_boost_t)
	p.hp = 60.0
	for k in [KEY_1, KEY_9, KEY_0, KEY_5]:
		await _key(k)
	print("[IT] god=", GS.god_mode, " potion=", GS.items["potion"], " hp=", p.hp)
	p.take_hit(30.0, null)
	print("[IT] hp after hit in god mode=", p.hp)
	await get_tree().create_timer(0.5).timeout
	await _shot("items_hud")
	print("[IT] DONE")
	get_tree().quit()
