extends Node
## Chạy tự động Prologue → Chương 1 → Chương 2 (+4 nhiệm vụ phụ), chụp ảnh từng cảnh.
## xvfb-run -a godot --path . --rendering-driver opengl3 -- --storytest
## Tuỳ chọn: --c1 N (lựa chọn chương 1), --c2 N (lựa chọn ngọn hải đăng)

var story: Node
var hud
var shot_i := 0
var choices: Array = []
var auto_dialog := true
var _dlg_t := 0.0
var _log: Array = []


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var args := OS.get_cmdline_user_args()
	var c1 := 2
	var c2 := 2
	if "--c1" in args:
		c1 = int(args[args.find("--c1") + 1])
	if "--c2" in args:
		c2 = int(args[args.find("--c2") + 1])
	# thứ tự các menu bắt buộc sẽ gặp
	choices = [0, c1, 0, c2, 0, 0, 0, 0]
	_run()


func _process(delta: float) -> void:
	if hud == null:
		return
	if hud.menu_panel.visible and not hud._menu_cancelable:
		_dlg_t += delta
		if _dlg_t > 0.8:
			_dlg_t = 0.0
			var c: int = choices.pop_front() if not choices.is_empty() else 0
			print("[ST] chọn ", c, " trong menu: ", hud.menu_title.text)
			hud._choose(c)
	elif auto_dialog and hud.dialog_panel.visible:
		_dlg_t += delta
		if _dlg_t > 0.5:
			_dlg_t = 0.0
			hud._advance_dialog()
	else:
		_dlg_t = 0.0


func shot(tag: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png("res://tests/shots/s%02d_%s.png" % [shot_i, tag])
	print("[ST] shot ", shot_i, " ", tag, " | ", story.objective_text().replace("\n", " / "))
	shot_i += 1


func wait(t: float) -> void:
	await get_tree().create_timer(t).timeout


func idle() -> void:
	var calm := 0
	var guard := 0
	while calm < 20 and guard < 3000:
		guard += 1
		await get_tree().process_frame
		if not story.cutscene and not hud.dialog_panel.visible and not hud.menu_panel.visible and story.fade_rect.color.a < 0.02 and story.title_label.modulate.a < 0.02:
			calm += 1
		else:
			calm = 0


func find(substr: String) -> Node:
	var best: Node = null
	var bd := INF
	var pp: Vector2 = GS.player.global_position if GS.player else Vector2.ZERO
	for n in get_tree().get_nodes_in_group("interactable"):
		if not is_instance_valid(n) or not n.has_method("interact_text"):
			continue
		var t: String = n.interact_text()
		if t != "" and substr in t:
			var d: float = n.global_position.distance_to(pp)
			if d < bd:
				bd = d
				best = n
	return best


## Đi tới điểm tương tác có nhãn chứa substr và bấm F
func act(substr: String, shot_tag := "", shot_delay := 0.6) -> bool:
	await idle()
	var n := find(substr)
	if n == null:
		print("[ST] !!! không tìm thấy tương tác: ", substr, " | objective: ", story.objective_text().replace("\n", " / "))
		return false
	story.go_instant(n.global_position + Vector2(0, 14))
	await wait(0.3)
	print("[ST] F: ", n.interact_text())
	n.interact()
	if shot_tag != "":
		auto_dialog = false
		await wait(shot_delay)
		await shot(shot_tag)
		auto_dialog = true
	await idle()
	return true


func kill_wave(w: Array) -> void:
	for e in w:
		if is_instance_valid(e) and not e.dead:
			e.take_damage(9999.0, e.global_position + Vector2(-5, 0))
			await wait(0.25)


func _run() -> void:
	await wait(0.5)
	story = GS.main.story
	hud = GS.hud
	hud.help_panel.visible = false
	var P = story.prologue
	# ---------------- Prologue
	await wait(1.2)
	await shot("prologue_start")
	await wait(2.0)
	await shot("prologue_title")
	while P.stage < 1:
		await wait(0.2)
	await wait(1.5)
	await shot("prologue_wave1")
	await kill_wave(P.wave)
	while P.stage < 2:
		await wait(0.2)
	await wait(1.5)
	GS.player.global_position = P.wave[0].global_position + Vector2(-70, 0)
	await wait(0.8)
	await shot("prologue_guards")
	await kill_wave(P.wave)
	while P.stage < 3:
		await wait(0.2)
	await wait(2.5)
	await shot("prologue_boss")
	GS.god_mode = true
	var n := 0
	while P.stage == 3:
		if n == 14:
			await shot("prologue_boss_p2")
		if n == 4:
			P.malakor.st = P.malakor.B.SLAM_WINDUP
			P.malakor.st_t = 0.02
			await wait(0.3)
			await shot("prologue_boss_slam")
		if n == 8:
			P.malakor.atk_dir = (GS.player.global_position - P.malakor.global_position).normalized()
			P.malakor.st = P.malakor.B.CHARGE
			P.malakor.st_t = 0.5
			P.malakor.set_hitbox(true)
			await wait(0.25)
			await shot("prologue_boss_charge")
		if n == 16:
			P.malakor._spawn_pillars(GS.player.global_position + Vector2(40, 10))
			await wait(0.6)
			await shot("prologue_boss_pillars_mark")
			await wait(0.55)
			await shot("prologue_boss_pillars")
		if P.malakor.can_be_damaged():
			P.malakor.take_damage(30.0, P.malakor.global_position + Vector2(0, 20))
		for e in P.wave:
			if is_instance_valid(e) and not e.dead and n % 3 == 0:
				e.take_damage(9999.0, e.global_position + Vector2(-5, 0))
		n += 1
		await wait(0.5)
	print("[ST] boss knelt after ", n, " ticks, hp=", P.malakor.hp)
	await wait(1.0)
	GS.player.global_position = P.malakor.position + Vector2(-10, 40)
	await wait(0.5)
	await shot("prologue_malakor")
	GS.player.facing = Vector2.UP
	GS.player._try_attack()
	auto_dialog = false
	await wait(1.9)
	await shot("prologue_betrayal")
	auto_dialog = true
	GS.god_mode = false
	while P.stage == 5 and GS.player.move_mult > 0.5:
		await wait(0.1)
	await wait(1.4)
	await shot("prologue_traitor")
	await wait(1.5)
	await shot("prologue_swamp")
	while P.active:
		await wait(0.3)
	await wait(4.5)
	auto_dialog = false
	await shot("ch1_wake")
	auto_dialog = true
	if "--prologue-only" in OS.get_cmdline_user_args():
		get_tree().quit()
		return
	# ---------------- Chương 1
	GS.player.global_position += Vector2(-12, 0)
	await wait(1.2)
	await shot("ch1_first_move")
	await idle()
	await act("ghế đẩu", "stool", 0.4)
	await wait(2.0)
	auto_dialog = false
	await shot("lyra_bowl")
	auto_dialog = true
	await idle()
	await act("Ra gian chính", "church_day")
	await act("Ra Làng Peacehaven")
	await wait(1.0)
	await idle()
	await shot("peacehaven")
	story.go_instant(preload("res://scripts/world.gd").FOUNTAIN + Vector2(0, 80))
	await wait(1.5)
	auto_dialog = false
	await wait(0.5)
	await shot("maren")
	auto_dialog = true
	await idle()
	await act("Vào Nhà Thờ Gỗ")
	await act("Nữ tu Lyra", "lyra")
	for i in range(3):
		await act("Hái Thảo Mộc", "herb" if i == 0 else "")
	await act("Lục soát xác", "corpse")
	await act("Vào Nhà Thờ Gỗ")
	await act("Nữ tu Lyra")
	await act("Vào buồng sau")
	await act("Ngủ tới 22:00")
	await act("Ra gian chính")
	await act("Ra Làng Peacehaven")
	await shot("peacehaven_night")
	await act("Vào Nhà Thờ Gỗ", "church_night")
	await act("Vén tấm rèm", "crypt", 1.4)
	await act("Đọc cuốn nhật ký", "diary", 0.3)
	await act("Lên nhà thờ")
	await act("Ra Làng Peacehaven")
	await act("Gõ cửa nhà trưởng làng", "maren_door", 1.8)
	await act("Vào Nhà Thờ Gỗ")
	await act("Vén tấm rèm")
	await act("Lyra", "lyra_dark", 1.2)
	await shot("ch1_done")
	await act("Lên nhà thờ")
	await act("Ra Làng Peacehaven")
	await wait(2.0)
	auto_dialog = false
	await wait(1.0)
	await shot("arm_smoke")
	auto_dialog = true
	await wait(3.0)
	await shot("ch2_title")
	await idle()
	# ---------------- Chương 2
	var H: Vector2 = story.ch2.H
	story.go_instant(H + Vector2(60, 60))
	await wait(2.5)
	auto_dialog = false
	await wait(2.0)
	await shot("harbor_arrive")
	auto_dialog = true
	while not story.ch2.bram_met():
		await wait(0.3)
	await wait(0.3)
	auto_dialog = false
	await wait(0.4)
	await shot("bram")
	auto_dialog = true
	await idle()
	await shot("harbor")
	await act("Dân chài")
	await act("Lão ngư dân Tide", "tide")
	await act("Thợ làm đèn Hanna")
	await act("Lão Doran")
	await act("Người mẹ Lena", "lena")
	await act("cổng đá", "tower_stairs", 1.0)
	await act("cửa gỗ mục", "orin", 1.0)
	await wait(4.0)
	auto_dialog = false
	await shot("wraith_scream")
	auto_dialog = true
	await idle()
	await shot("beacon_after")
	await act("Vào phòng lưu trữ", "archive", 0.4)
	await act("cuộn giấy cũ", "treatise", 0.5)
	await shot("ch2_done")
	await act("Ra tầng tháp")
	await act("Xuống bậc đá")
	await act("Ra ngoài")
	# SQ_02_02
	await act("nắp hầm gỗ", "vex", 1.0)
	await act("Leo lên")
	await act("Thợ làm đèn Hanna", "hanna_end", 1.0)
	# SQ_02_04
	await act("mặt dây chuyền", "pendant")
	story.go_instant(H + Vector2(234, 20))
	await wait(1.5)
	auto_dialog = false
	await wait(0.5)
	await shot("aldous")
	auto_dialog = true
	await idle()
	# SQ_02_01
	if find("Ngồi chờ thủy triều"):
		await act("Ngồi chờ thủy triều")
	story.go_instant(story.ch2.R + Vector2(60, -30))
	await wait(1.5)
	await shot("reef_coral")
	for e in story.ch2.corals:
		if is_instance_valid(e):
			e.take_damage(9999.0, e.global_position)
	await wait(1.0)
	await act("Mở hòm sắt", "reef_chest")
	await act("Lão ngư dân Tide", "tide_end", 1.0)
	# SQ_02_03
	await act("Vào Hang Động", "cave", 1.0)
	await act("hộp chì")
	await act("Ra ngoài")
	await act("Lão Doran", "doran", 1.2)
	await act("Trưởng bến cảng Bram", "sq3_bram")
	await act("chòi bỏ trống", "doran_hut")
	await shot("harbor_after")
	print("[ST] quests: ", SaveManager.data["quests"])
	print("[ST] flags: ", SaveManager.data["world_domino_flags"])
	print("[ST] axes: ", SaveManager.data["moral_axes"], " rot=", SaveManager.g("kael_status/rot_corruption"), " gold=", SaveManager.gold())
	print("[ST] inventory: ", SaveManager.data["inventory"])
	print("[ST] codex: ", SaveManager.data["codex_entries"])
	# kiểm tra lưu / tải
	SaveManager.save_game()
	var ok := SaveManager.load_game()
	print("[ST] save/load ", ok, " MQ_02=", SaveManager.quest("MQ_02_BLIND_LIGHTHOUSE"))
	SaveManager.delete_save()
	print("[ST] DONE")
	get_tree().quit()
