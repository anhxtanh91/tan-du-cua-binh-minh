extends Node
## Chạy hết 4 nhiệm vụ phụ Chương 1 theo một nhánh: -- --a (lựa chọn đầu) hoặc -- --b (lựa chọn thứ hai)
## xvfb-run -a godot --path . --rendering-driver opengl3 res://tests/sqflowtest.tscn -- --b
## Ảnh lưu ở tests/shots/sqf_<nhánh>_*.png

var sc
var picks: Array = []
var br: String = "a"


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if "--b" in OS.get_cmdline_user_args():
		br = "b"
	if "--early" in OS.get_cmdline_user_args():
		br = "e"
	SaveManager.reset()
	SaveManager.set_quest("MQ_01_ROTTING_PRAYER", "ACTIVE")
	sc = load("res://scenes/HD2D_Peacehaven.tscn").instantiate()
	add_child(sc)
	_auto()
	if br == "e":
		_run_early()
	else:
		_run()


func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://tests/shots/sqf_%s_%s.png" % [br, n])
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
	while sc._cinematic_lock or sc._hud.is_busy() or sc._side.fight_on:
		await wait(0.2)


## SQ_03 nhánh A: người đàn ông tị nạn liều mạng đánh Kael; hạ ông rồi chờ cảnh vợ con ôm xác
func kill_refugee() -> void:
	var s = sc._side
	await wait(1.2)
	await shot("11b_ti_nan_lao_vao")
	var f: Node3D = s._refugee_foe
	f.hp = 5.0
	sc._player.position = f.global_position + Vector3(0.0, 0.05, 1.2)
	f.take_hit(10.0)
	shoot_dialog = "11c_vo_con_om_xac"
	await wait(1.0)
	await idle()
	sc._player.position = f.global_position + Vector3(0.6, 0.05, 2.6)
	await wait(0.8)
	await shot("11d_sau_tran")
	picks = [0]
	shoot_dialog = "11e_vo_chui"
	await npc("refugee_woman")
	await idle()


func kill_boss() -> void:
	var s = sc._side
	var t: float = 0.0
	while (s.boss == null or not s.boss.active) and t < 10.0:
		await wait(0.2)
		t += 0.2
	await wait(1.5)
	await shot(s.boss.boss_name.replace(" ", "_"))
	s.boss.hp = 5.0
	sc._player.position = s.boss.global_position + Vector3(0.0, 0.05, 1.2)
	s.boss.take_hit(10.0)
	while s.fight_on:
		await wait(0.2)


func _run() -> void:
	await wait(2.0)
	sc._sword_picked = true
	var pk: int = 0 if br == "a" else 1
	sc._set_clock(600.0)
	# ---------------- SQ_01
	await goto("village", Vector3(-17.1, 0.05, 11.4))
	shoot_dialog = "1_garan"
	await obj("sq_garan_door")
	await wait(0.5)
	await goto("grove", Vector3(3.0, 0.05, 2.0))
	await wait(0.8)
	await shot("2_rung_thieng")
	picks = [pk]
	shoot_dialog = "3_ve_than"
	obj("sq_grove_stone")
	if br == "b":
		await kill_boss()
	await idle()
	await wait(0.8)
	await shot("4_rung_sau")
	await goto("garan_house", Vector3(0.0, 0.05, 1.4))
	await npc("garan_home")
	await wait(0.5)
	await shot("5_nha_garan_sau")
	print("SQ01 ", SaveManager.g("ch01_side_quests"), " garan_shop=", SaveManager.flag("garan_shop_open"))
	# ---------------- SQ_02
	await goto("village", Vector3(0.0, 0.05, 6.0))
	shoot_dialog = "6_julian"
	await npc("julian")
	await goto("well", Vector3(0.0, 0.05, -6.0))
	await wait(0.6)
	await shot("7_gieng")
	for c in ["sq_clue_footprints", "sq_clue_well_edge", "sq_clue_letter"]:
		await obj(c)
	if br == "a":
		await goto("camp", Vector3(-9.0, 0.05, 0.5))
		await wait(1.0)
		await shot("8_trai_cuop")
		for e in sc._side._enemies:
			if e["zone"] == "camp":
				var n: Node3D = e["node"]
				sc._player.position = n.global_position + Vector3(0.0, 0.05, 1.0)
				n.hp = 1.0
				n.take_hit(10.0)
		await wait(1.0)
		await obj("sq_camp_chest")
		await goto("well", Vector3(0.0, 0.05, 2.0))
		await obj("sq_well_ring")
	else:
		sc._set_clock(1260.0)
		await goto("well", Vector3(0.0, 0.05, 3.0))
		await wait(0.6)
		await shot("8_gieng_dem")
		picks = [0]
		obj("sq_well_night")
		await kill_boss()
		await idle()
	sc._set_clock(600.0)
	await goto("village", Vector3(0.0, 0.05, 6.0))
	shoot_dialog = "9_julian_su_that"
	await npc("julian")
	print("SQ02 ", SaveManager.g("ch01_side_quests"), " julian=", SaveManager.flag("julian_status"), " camp=", SaveManager.flag("bandit_camp_cleared"))
	# ---------------- SQ_03
	await goto("village", Vector3(8.0, 0.05, 2.0))
	await npc("bram")
	await goto("wagon", Vector3(0.0, 0.05, 5.0))
	await wait(0.6)
	await shot("10_xe_lat")
	picks = [pk]
	shoot_dialog = "11_lua_chon_ti_nan"
	await obj("sq_wagon_sacks")
	if pk == 0:
		await kill_refugee()
	await goto("village", Vector3(8.0, 0.05, 2.0))
	await npc("bram")
	print("SQ03 ", SaveManager.g("ch01_side_quests"), " bram_trade=", SaveManager.g("ch01_side/bram_trade"))
	# ---------------- SQ_04
	sc._set_clock(1230.0)
	await goto("village", Vector3(20.6, 0.05, -10.0))
	await wait(0.5)
	await shot("12_mort")
	picks = [0]
	await npc("mort")
	await wait(0.6)
	await shot("13_soren_dao_mo")
	picks = [pk]
	shoot_dialog = "14_soren"
	await npc("soren_grave")
	print("SQ04 ", SaveManager.g("ch01_side_quests"), " apothecary=", SaveManager.flag("apothecary_shop_open"))
	# Rừng sau 2 ngày
	sc._set_clock(600.0)
	sc._set_clock(590.0)
	sc._set_clock(580.0)
	await goto("woods", load("res://scripts/hd2d/woods_big.gd").ANCHORS["village_spawn"] + Vector3(-6.0, 0.0, 0.0))
	await wait(1.0)
	await shot("15_rung_dawnlight")
	print("gold=", SaveManager.gold(), " items=", SaveManager.data["inventory"], " axes=", SaveManager.data["moral_axes"], " day=", GS.day)
	print("FLOW DONE")
	get_tree().quit()


## Làm mọi việc của nhiệm vụ phụ TRƯỚC khi nhận nhiệm vụ, rồi mới gặp người giao việc.
func _run_early() -> void:
	await wait(2.0)
	sc._sword_picked = true
	sc._set_clock(600.0)
	# SQ01: tới hốc đá khi chưa gặp Garan, cướp đá
	await goto("grove", Vector3(3.0, 0.05, 2.0))
	picks = [1]
	shoot_dialog = "1_ve_than_som"
	obj("sq_grove_stone")
	await kill_boss()
	await idle()
	print("E SQ01 st=", sc._side.st("sq01"), " ", sc._side.sq("sq01"), " stone=", SaveManager.has_item("item_sunheart_stone"))
	# SQ02: manh mối + trại cướp + nhẫn khi chưa gặp Julian
	await goto("well", Vector3(0.0, 0.05, -6.0))
	for c in ["sq_clue_footprints", "sq_clue_well_edge", "sq_clue_letter"]:
		await obj(c)
	await obj("sq_to_camp")
	await idle()
	print("E zone after camp door=", sc._cur_zone)
	for e in sc._side._enemies:
		if e["zone"] == "camp":
			var n: Node3D = e["node"]
			sc._player.position = n.global_position + Vector3(0.0, 0.05, 1.0)
			n.hp = 1.0
			n.take_hit(10.0)
	await wait(1.0)
	await obj("sq_camp_chest")
	await goto("well", Vector3(0.0, 0.05, 2.0))
	await obj("sq_well_ring")
	await idle()
	print("E SQ02 st=", sc._side.st("sq02"), " ", sc._side.sq("sq02"))
	# SQ03: xe lật khi chưa gặp Bramwell
	await goto("wagon", Vector3(0.0, 0.05, 5.0))
	picks = [0]
	await obj("sq_wagon_sacks")
	await idle()
	print("E SQ03 st=", sc._side.st("sq03"), " ", sc._side.sq("sq03"))
	# SQ04: 00:30 bắt gặp Soren khi Lão Mort chưa nhờ
	sc._set_clock(30.0)
	await goto("village", Vector3(10.0, 0.05, -15.5))
	await wait(1.0)
	await shot("13_soren_som")
	picks = [0]
	await npc("soren_grave")
	await idle()
	print("E SQ04 st=", sc._side.st("sq04"), " ", sc._side.sq("sq04"))
	# Gặp người giao việc
	sc._set_clock(600.0)
	await goto("garan_house", Vector3(0.0, 0.05, 1.4))
	shoot_dialog = "2_garan_som"
	await npc("garan_home")
	await goto("village", Vector3(0.0, 0.05, 6.0))
	shoot_dialog = "3_julian_som"
	await npc("julian")
	await goto("village", Vector3(8.0, 0.05, 2.0))
	shoot_dialog = "4_bram_som"
	await npc("bram")
	await idle()
	print("E END ", SaveManager.g("ch01_side_quests"), " gold=", SaveManager.gold())
	print("FLOW DONE")
	get_tree().quit()
