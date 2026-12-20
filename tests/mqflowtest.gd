extends Node
## Chạy hết nhiệm vụ chính Chương 1 (bản kéo dài v1.00): -- --a (phá Pha Lê), --b (quay đi), --c (hiến tay)
## xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/mqflowtest.tscn -- --b
## Ảnh lưu ở tests/shots/mqf_<nhánh>_*.png

var sc
var picks: Array = []
var br: String = "a"


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if "--b" in OS.get_cmdline_user_args() or "--c" in OS.get_cmdline_user_args():
		br = "b" if "--b" in OS.get_cmdline_user_args() else "c"
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	SaveManager.set_stage("MQ_01_ROTTING_PRAYER", 0)
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_auto()
	_run()


func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/mqf_%s_%s.png" % [br, n])
	print("shot ", n)


func wait(t: float) -> void:
	await get_tree().create_timer(t, true).timeout


var shoot_dialog: String = ""


## Tự bấm qua hội thoại và chọn theo hàng đợi picks
func _auto() -> void:
	while true:
		await wait(0.3)
		var hud = sc._hud
		if hud == null or not hud.is_busy():
			continue
		if hud.menu_panel.visible:
			if shoot_dialog != "":
				await shot(shoot_dialog)
				shoot_dialog = ""
			var p: int = 0 if picks.is_empty() else int(picks.pop_front())
			hud._choose(p)
		elif hud.dialog_panel.visible:
			if shoot_dialog != "":
				await shot(shoot_dialog)
				shoot_dialog = ""
			hud._advance_dialog()


func goto(z: String, p: Vector3) -> void:
	await sc._enter_zone(z, p, false)
	sc._fade_rect.color.a = 0.0
	sc._cinematic_lock = false


func npc(id: String) -> void:
	var n: Dictionary = sc._npc_dict(id)
	var node: Node3D = n["node"]
	sc._player.position = node.global_position + Vector3(0.0, 0.05, 1.2)
	await sc._interact_npc(id)


func obj(id: String) -> void:
	for o in sc._interactables:
		if o["id"] == id:
			sc._player.position = sc.ZONE_OFFSETS[o["zone"]] + (o["pos"] as Vector3) + Vector3(0.0, 0.05, 0.6)
	await sc._interact_object(id)


func idle() -> void:
	await wait(0.5)
	while sc._cinematic_lock or sc._hud.is_busy() or sc._side.fight_on or sc._lyra_fight_on:
		await wait(0.2)


func key(k: int, on: bool) -> void:
	var ev: InputEventKey = InputEventKey.new()
	ev.keycode = k
	ev.physical_keycode = k
	ev.pressed = on
	Input.parse_input_event(ev)


func kill_here() -> void:
	for e in sc._side._enemies:
		if e["zone"] == sc._cur_zone:
			var n: Node3D = e["node"]
			if n.dead:
				continue
			sc._player.position = n.global_position + Vector3(0.0, 0.05, 1.0)
			n.hp = 1.0
			n.take_hit(10.0)
			await wait(0.3)
	await wait(1.0)


func _run() -> void:
	await wait(2.0)
	sc._sword_picked = true
	var M = sc._main
	sc._set_clock(600.0)
	await goto("church", Vector3(0.0, 0.05, 1.0))
	shoot_dialog = "00_lyra_nho"
	await npc("lyra_church")
	print("obj: ", sc._objective_text())
	# --- Chặng 1+2: rừng, xác hươu
	await goto("woods", load("res://scripts/hd2d/woods_big.gd").ANCHORS["deer"] + Vector3(-1.0, 0.05, 1.2))
	await wait(0.8)
	await shot("01_rung")
	shoot_dialog = "02_xac_huou"
	await obj("mq_corpse")
	await obj("sun_herb_0")
	await wait(0.5)
	await shot("03_hoa_khep")
	# Vách đá
	await obj("mq_to_cliff")
	await idle()
	await wait(0.6)
	await shot("04_vach_da")
	await obj("mq_vine")
	await obj("mq_log")
	await idle()
	sc._player.position = sc.ZONE_OFFSETS["cliff"] + Vector3(-4.2, 0.1, -4.6)
	await wait(0.4)
	key(KEY_D, true)
	await wait(2.6)
	key(KEY_D, false)
	await wait(0.4)
	print("cliff player y=", sc._player.position.y, " x=", sc._player.position.x - sc.ZONE_OFFSETS["cliff"].x)
	await shot("05_tren_go_da")
	print("herb_cliff ok=", M.interactable_ok("mq_herb_cliff"))
	await obj("mq_herb_cliff")
	# Hang sói
	await goto("woods", load("res://scripts/hd2d/woods_big.gd").ANCHORS["den_spawn"])
	await obj("mq_to_den")
	await idle()
	await wait(1.0)
	await shot("06_hang_soi")
	await obj("mq_herb_den")
	await kill_here()
	await obj("mq_herb_den")
	# Hoa giữa trưa
	sc._set_clock(700.0)
	await goto("woods", load("res://scripts/hd2d/woods_big.gd").ANCHORS["herb"] + Vector3(1.2, 0.05, 1.2))
	await wait(1.0)
	await shot("07_hoa_no_trua")
	await obj("sun_herb_0")
	print("herbs=", sc._herbs_collected, " obj: ", sc._objective_text())
	await goto("church", Vector3(0.0, 0.05, 1.0))
	await npc("lyra_church")
	print("stage=", SaveManager.stage("MQ_01_ROTTING_PRAYER"), " obj: ", sc._objective_text())
	# --- Chặng 3: điều tra
	await goto("garan_house", Vector3(0.0, 0.05, 1.4))
	shoot_dialog = "08_garan"
	picks = [1]
	await npc("garan_home")
	await goto("village", Vector3(0.0, 0.05, 4.0))
	await wait(0.5)
	await shot("09_lang_dau_cham_than")
	for w in ["hanna", "elder_f", "fenn", "rolf"]:
		if w == "fenn":
			shoot_dialog = "10_loi_ke_fenn"
		await npc(w)
	print("obj: ", sc._objective_text())
	sc._set_clock(900.0)
	await goto("church", Vector3(-4.0, 0.05, -1.4))
	await obj("mq_ledger")
	print("ledger blocked? ", SaveManager.g("ch01_main/ledger_done", false))
	sc._set_clock(1080.0)
	await goto("church", Vector3(-4.0, 0.05, -1.4))
	await wait(1.5)
	await shot("11_nha_tho_lyra_cau_nguyen")
	shoot_dialog = "12_so_maren"
	await obj("mq_ledger")
	await idle()
	print("inv done=", M.investigation_done(), " obj: ", sc._objective_text())
	# --- Chặng 4: đêm đầu tiên
	sc._set_clock(1320.0)
	await goto("village", Vector3(-12.6, 0.05, 1.2))
	await wait(0.6)
	print("hood=", M._hood)
	var shots: int = 0
	var t: float = 0.0
	while not bool(SaveManager.g("ch01_main/key_dropped", false)) and t < 90.0:
		if not sc._cinematic_lock and not sc._hud.is_busy() and M._hooded.visible:
			var hp: Vector3 = M._hooded.global_position
			var back: Vector3 = Vector3(-4.2, 0.0, 0.8)
			var i: int = int(M._hood.get("i", 0))
			if i >= 1 and i < M.HOOD_PATH.size() - 1:
				back = (M.HOOD_PATH[i] - M.HOOD_PATH[i + 1]).normalized() * 4.2
			if i >= 6:
				back = Vector3(0.0, 0.0, 4.5)
			sc._player.position = hp + back + Vector3(0.0, 0.05, 0.0)
		await wait(0.2)
		t += 0.2
		if shots == 0 and t > 3.0:
			await shot("13_bam_theo")
			shots = 1
		if shots == 1 and int(M._hood.get("i", 0)) >= 7:
			await shot("14_nghia_trang")
			shots = 2
	await idle()
	print("key_dropped=", SaveManager.g("ch01_main/key_dropped", false), " t=", t)
	await shot("15_chia_khoa")
	await obj("mq_crypt_key")
	# --- Chặng 5: hầm mộ
	await goto("church", Vector3(0.0, 0.05, -4.4))
	await obj("church_curtain")
	await idle()
	await wait(0.6)
	await shot("16_ham_tang_1")
	shoot_dialog = "17_dong_chu"
	await obj("mq_f1_plaque")
	await obj("mq_candle_w")
	await wait(1.0)
	print("after wrong: seq=", M._candle_seq)
	for c in ["e", "s", "w", "n"]:
		await obj("mq_candle_" + c)
	await idle()
	await wait(0.5)
	await shot("18_nen_sang")
	await obj("mq_page_1")
	await obj("mq_f1_down")
	await idle()
	await wait(1.0)
	await shot("19_ham_tang_2")
	await kill_here()
	await obj("mq_page_2")
	await obj("mq_page_3")
	await wait(0.5)
	await shot("20_luoi_xuong_mo")
	await obj("mq_f2_door")
	await idle()
	await obj("lyra_diary")
	var pick: int = {"a": 0, "b": 1, "c": 2}[br]
	picks = [pick]
	sc._player.position = sc.ZONE_OFFSETS["crypt"] + Vector3(0.0, 0.05, 1.6)
	sc._interact_npc("lyra_crypt")
	if br == "a":
		var tt: float = 0.0
		while (sc._lyra_boss == null or not sc._lyra_boss.active) and tt < 15.0:
			await wait(0.2)
			tt += 0.2
		await wait(0.5)
		while sc._lyra_boss != null and sc._lyra_boss.active:
			sc._player.position = sc._lyra_boss.global_position + Vector3(0.0, 0.05, 1.0)
			sc._lyra_boss.hp = 5.0
			sc._lyra_boss.take_hit(10.0)
			await wait(0.3)
	await idle()
	print("outcome=", SaveManager.flag("mq01_outcome"))
	# --- Chặng 6
	picks = [0]
	shoot_dialog = "21_maren_doi_chat"
	await obj("crypt_exit")
	await idle()
	await wait(0.5)
	await shot("22_sang_hom_sau")
	for v in ["fenn", "bram"]:
		await npc(v)
	print("aftermath=", SaveManager.g("ch01_main/aftermath_done", false), " ch2=", SaveManager.quest("MQ_02_BLIND_LIGHTHOUSE"), " obj: ", sc._objective_text())
	print("FLOW DONE")
	get_tree().quit()
