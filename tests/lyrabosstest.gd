extends Node
## Kiểm tra Hầm Mộ (đèn nến) + boss "Lyra Hóa Quỷ" ở nhánh phá huỷ Pha Lê.
## xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/lyrabosstest.tscn
## Ảnh lưu ở tests/shots/lb_*.png

var sc


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 2)
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_run()


func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/lb_%s.png" % n)
	print("shot ", n)


func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout


func skip_dialogs(max_t: float = 6.0) -> void:
	var t := 0.0
	while t < max_t:
		await wait(0.25)
		t += 0.25
		if sc._hud.is_busy():
			sc._hud._advance_dialog()
			sc._hud._advance_dialog()


func _run() -> void:
	await wait(2.0)
	sc._sword_picked = true
	sc._diary_read = true
	sc._crypt_cutscene_seen = true
	sc._set_clock(1320.0)
	sc._is_night = true
	await sc._enter_zone("crypt", Vector3(0.0, 0.05, 4.6), false)
	sc._fade_rect.color.a = 0.0
	await wait(1.0)
	await shot("1_ham_mo_nen")
	sc._player.position = sc.ZONE_OFFSETS["crypt"] + Vector3(-3.0, 0.05, -0.2)
	await wait(0.6)
	await shot("2_ham_mo_nen_gan")
	sc._player.position = sc.ZONE_OFFSETS["crypt"] + Vector3(0.0, 0.05, 0.2)
	await wait(0.8)
	await shot("2b_pha_le_gan")
	if "--shatter" in OS.get_cmdline_user_args():
		sc._cinematic_lock = true
		sc._shatter_barrier_crystal()
		for i in range(14):
			await wait(0.16)
			await shot("s_%02d" % i)
		get_tree().quit()
		return
	sc._player.position = sc.ZONE_OFFSETS["crypt"] + Vector3(0.0, 0.05, 4.0)

	sc._resolve_stage3("DESTROYED_CRYSTAL")
	await wait(0.6)
	await shot("3_thoai_truoc_tran")
	await skip_dialogs(2.0)
	await wait(0.5)
	await shot("4_bien_hinh")
	await skip_dialogs(3.0)
	var boss = sc._lyra_boss
	print("boss active=", boss.active, " hp=", boss.hp)
	# Đứng xa: boss dùng cầu Hư Không / xúc tu trồi đất
	var got := {}
	var t := 0.0
	while t < 14.0 and got.size() < 3:
		await wait(0.1)
		t += 0.1
		if boss._state in ["slam_hold", "cast_hold", "sweep_wind"] and not got.has(boss._state):
			if boss._state == "slam_hold":
				# chụp lúc vòng cảnh báo đang hiện (trước khi gai trồi)
				pass
			got[boss._state] = true
			await shot("5_" + boss._state)
		if boss._hazards.size() > 0 and not got.has("tele"):
			got["tele"] = true
			await shot("5_canh_bao")
	print("p_hp after dodge phase=", sc._p_hp)
	# Lại gần và chém tới khi sang pha 2
	sc._p_hp = 100.0
	while boss.active and boss.phase == 1:
		var bp: Vector3 = boss.global_position
		sc._player.position = Vector3(bp.x, 0.05, bp.z + 1.8)
		sc._p_facing_vec = Vector2(0, -1)
		sc._p_atk_cd = 0.0
		sc._player_attack()
		sc._p_hp = 100.0
		await wait(0.12)
	await wait(0.4)
	await shot("6_pha2")
	await wait(1.6)
	# Thử gục ngã -> hồi lại
	boss._hurt_player(500.0)
	await wait(1.0)
	await skip_dialogs(2.0)
	print("after down: active=", boss.active, " hp=", boss.hp, " php=", sc._p_hp)
	# Hạ boss
	while is_instance_valid(boss) and boss.active:
		var bp2: Vector3 = boss.global_position
		sc._player.position = Vector3(bp2.x, 0.05, bp2.z + 1.8)
		sc._p_atk_cd = 0.0
		sc._player_attack()
		sc._p_hp = 100.0
		await wait(0.1)
	await wait(1.0)
	await shot("7_boss_tan_ra")
	await wait(1.5)
	await shot("8_lyra_guc")
	await wait(1.2)
	await shot("8b_loi_cuoi")
	print("lyra local=", sc._lyra_crypt.position, " vis=", sc._lyra_crypt.visible, " player local=", sc._player.position - sc.ZONE_OFFSETS["crypt"])
	# Bỏ qua 2 câu lời cuối rồi chụp cảnh Pha Lê nứt và vỡ
	for i in range(2):
		while not sc._hud.is_busy():
			await wait(0.05)
		sc._hud._advance_dialog()
		sc._hud._advance_dialog()
		await wait(0.3)
	for i in range(6):
		await wait(0.45)
		await shot("8c_pha_le_vo_%d" % i)
	await skip_dialogs(8.0)
	await wait(1.0)
	await shot("9_sau_tran")
	print("outcome=", SaveManager.flag("mq01_outcome"), " quest=", SaveManager.quest("MQ_01_ROTTING_PRAYER"), " lyra_alive=", SaveManager.g("peacehaven_state/lyra_alive", true))
	get_tree().quit()
