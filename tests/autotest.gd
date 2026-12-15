extends Node
## Kiểm thử tự động (chạy: godot --path . -- --autotest [--shots])

const SLIME_SCRIPT := preload("res://scripts/slime.gd")
var shots := false
var log_lines: Array = []


func _ready() -> void:
	shots = "--shots" in OS.get_cmdline_user_args()
	_run()


func _p(s: String) -> void:
	print("[TEST] ", s)


func _wait(sec: float) -> void:
	await get_tree().create_timer(sec, true, false, true).timeout


func _close_ui() -> void:
	var hud = GS.hud
	var guard := 0
	while hud.is_busy() and guard < 30:
		guard += 1
		if hud.dialog_panel.visible:
			hud._advance_dialog()
		elif hud.menu_panel.visible:
			hud.menu_panel.visible = false
			hud._close_ui()
		elif hud.victory_panel.visible:
			hud.victory_panel.visible = false
			hud._close_ui()


func _shot(name: String) -> void:
	if not shots:
		return
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png("res://tests/shots/%s.png" % name)
	_p("shot " + name)


func _run() -> void:
	await _wait(0.5)
	var main = GS.main
	var p = GS.player
	await _shot("00_intro")
	_close_ui()
	await _wait(0.3)
	_p("paused after intro: %s" % get_tree().paused)
	await _shot("01_village_day")
	if "--pond" in OS.get_cmdline_user_args():
		await _pond_test()
		get_tree().quit()
		return
	if "--village" in OS.get_cmdline_user_args():
		GS.hud.help_panel.visible = false
		GS.minutes = 9.0 * 60.0
		for e in get_tree().get_nodes_in_group("enemies"):
			e.queue_free()
		p.global_position = Vector2(600, 660)
		await _wait(3.0)
		await _shot("20_village_npcs")
		p.global_position = Vector2(600, 1120)
		await _wait(0.5)
		await _shot("21_village_south")
		# Lyra chữa thương
		p.hp = 30
		for n in get_tree().get_nodes_in_group("interactable"):
			if n.get("npc_name") == "Nữ tu Lyra":
				n.interact()
		_close_ui()
		_p("lyra heal hp=%.0f" % p.hp)
		GS.minutes = 21.0 * 60.0
		await _wait(1.0)
		p.global_position = Vector2(600, 660)
		await _wait(0.5)
		await _shot("22_village_night")
		get_tree().quit()
		return
	if "--showcase" in OS.get_cmdline_user_args():
		await _showcase()
		get_tree().quit()
		return

	# --- Sói
	var wolves := get_tree().get_nodes_in_group("enemies")
	_p("wolves at start: %d" % wolves.size())
	p.global_position = Vector2(1120, 600)
	await _wait(0.2)
	var w = wolves[0]
	p.global_position = w.global_position + Vector2(-60, 0)
	await _wait(0.3)
	_p("wolf state after seeing player: %d (1=ALERT)" % w.st)
	await _wait(1.0)
	_p("wolf state after 1.3s: %d  hp_player=%.0f" % [w.st, p.hp])
	# đánh combo
	var hp0: float = w.hp
	for i in range(3):
		p.global_position = w.global_position + Vector2(-14, 0)
		p.use_mouse = false
		p.facing = Vector2.RIGHT
		p.aim = Vector2.RIGHT
		p._set_state(p.S.IDLE)
		p._try_attack()
		await _wait(0.2)
		_p("  combo idx=%d phase=%d state=%d" % [p.combo, p.phase, p.state])
		await _wait(0.2)
	_p("wolf hp %.0f -> %.0f" % [hp0, w.hp if is_instance_valid(w) else -1.0])
	await _shot("02_combat_day")
	# chuỗi combo thật: bấm lại trong pha Recovery
	p._set_state(p.S.IDLE)
	p.combo_reset_timer = 0
	p._try_attack()
	var seq := [p.combo]
	for i in range(2):
		await _wait(0.2)
		p._try_attack()
		seq.append(p.combo)
	_p("combo chain sequence=%s" % [seq])
	await _wait(0.5)
	# Q skill
	p._set_state(p.S.IDLE)
	p.q_cd = 0
	p._try_skill("q")
	await _wait(0.4)
	_p("q cd=%.1f" % p.q_cd)
	# Dash
	p._set_state(p.S.IDLE)
	var pos0: Vector2 = p.global_position
	p.stamina = 100
	p.aim = Vector2.UP
	p._try_dash()
	await _wait(0.3)
	_p("dash moved %.1f px, stamina %.0f" % [p.global_position.distance_to(pos0), p.stamina])

	# Parry ngày
	p._set_state(p.S.IDLE)
	p._try_parry()
	var r: bool = p.take_hit(15, w if is_instance_valid(w) else null)
	_p("parry day ok=%s state=%d (0=IDLE)" % [r, p.state])
	# whiff
	p._try_parry()
	await _wait(0.25)
	_p("after whiff state=%d (6=PARRY_RECOVERY) ; dash allowed=%s" % [p.state, p._can_enter(p.S.DASH)])
	await _wait(0.4)

	# --- Hoàng hôn -> Sói bỏ chạy
	p.max_hp = 100000.0
	p.hp = 100000.0
	GS.minutes = 17.0 * 60.0 + 50.0
	await _wait(0.2)
	await _shot("03_dusk")
	GS.minutes = 17.0 * 60.0 + 59.5
	await _wait(0.5)
	var fleeing := 0
	for e in get_tree().get_nodes_in_group("enemies"):
		if e.has_method("start_flee") and e.st == e.W.FLEE:
			fleeing += 1
	_p("night=%s wolves fleeing=%d" % [GS.is_night, fleeing])
	await _wait(5.0)
	var wolves_left := 0
	for e in get_tree().get_nodes_in_group("enemies"):
		if e.has_method("start_flee") and not e.dead:
			wolves_left += 1
	_p("wolves left after 5s: %d" % wolves_left)

	# --- Đêm: Bóng ma + ánh sáng
	p.max_hp = 100000.0
	p.hp = 100000.0
	GS.minutes = 19.0 * 60.0 + 40.0
	await _wait(0.5)
	var ghosts: Array = []
	for e in get_tree().get_nodes_in_group("enemies"):
		if e.get("light_exposure_count") != null:
			ghosts.append(e)
	_p("ghosts=%d boss=%s" % [ghosts.size(), get_tree().get_nodes_in_group("boss").size()])
	var g = ghosts[0]
	p.global_position = g.global_position + Vector2(200, 0)
	g.st = g.G.WANDER
	await _wait(0.4)
	_p("ghost far: exposure=%d damageable=%s" % [g.light_exposure_count, g.can_be_damaged()])
	var ghp: float = g.hp
	g.take_damage(10, p.global_position)
	_p("ghost hp unchanged in dark: %s" % (g.hp == ghp))
	p.global_position = g.global_position + Vector2(30, 0)
	await _wait(0.4)
	_p("ghost near lantern: exposure=%d damageable=%s hurtbox=%s" % [g.light_exposure_count, g.can_be_damaged(), g.hurtbox.monitorable])
	await _shot("04_night_ghost")
	# Parry đêm hút máu
	p.max_hp = 100.0
	p.hp = 50
	p._set_state(p.S.IDLE)
	p._try_parry()
	p.take_hit(25, g)
	_p("night parry hp 50 -> %.0f" % p.hp)
	p.max_hp = 100000.0
	p.hp = 100000.0
	# vệt sáng Q ban đêm
	p.global_position = Vector2(1400, 240)
	p._set_state(p.S.IDLE)
	p.q_cd = 0
	p.aim = Vector2.RIGHT
	p._try_skill("q")
	await _wait(0.8)
	var zones := 0
	for n in get_tree().get_nodes_in_group("reveal_lights"):
		if n.lifetime > 0:
			zones += 1
	_p("light trail zones=%d" % zones)
	await _shot("05_night_trail")
	await _wait(3.5)

	# --- Boss
	var boss = get_tree().get_nodes_in_group("boss")[0]
	p.global_position = boss.global_position + Vector2(-50, 0)
	await _wait(2.0)
	_p("boss engaged=%s st=%d player hp=%.0f dead=%s bpos=%s ppos=%s pstate=%d deaths=%d" % [boss.engaged, boss.st, p.hp, boss.dead, boss.global_position, p.global_position, p.state, GS.deaths_this_night])
	await _shot("06_boss")
	boss.hp = 300
	boss.st = boss.B.SUMMON
	boss.st_t = 1.0
	p._set_state(p.S.IDLE)
	p.e_cd = 0
	p.aim = (boss.global_position - p.global_position).normalized()
	p._try_skill("e")
	await _wait(0.8)
	_p("boss after seal st=%d sealed=%.1f (summon interrupted if st!=6)" % [boss.st, boss.sealed_timer])
	boss.take_damage(9999, p.global_position)
	await _wait(1.0)
	_p("boss_defeated=%s crown=%d" % [GS.boss_defeated, GS.crown_shards])

	# --- Cổng đêm
	var gate = main.world.gate
	_p("gate open at night: %s" % gate.is_open)

	# --- Garan nửa đêm
	GS.minutes = 0.0 * 60.0 + 10.0
	await _wait(0.2)
	var garan: Node = null
	for n in get_tree().get_nodes_in_group("interactable"):
		if n.has_method("_night_talk"):
			garan = n
	garan.current_slot = "grave"
	garan._snap_to_slot()
	_close_ui()
	GS.ash = 4
	GS.quest_state = 1
	p.global_position = garan.global_position + Vector2(10, 0)
	await _wait(0.2)
	await _shot("07_graveyard")
	garan.interact()
	_close_ui()
	_p("quest_state=%d bone_sword=%s ash=%d" % [GS.quest_state, GS.bone_sword, GS.ash])

	# --- Sang ngày: sống sót
	GS.minutes = 5.0 * 60.0 + 59.0
	await _wait(1.0)
	_p("survived=%s victory=%s" % [GS.survived_night, GS.check_victory()])
	await _wait(2.0)
	await _shot("08_victory")
	_p("victory panel=%s" % GS.hud.victory_panel.visible)

	# --- Vật thể tương tác: bụi cỏ chém được, ghế ngồi
	GS.hud.victory_panel.visible = false
	get_tree().paused = false
	var bush: Node2D = load("res://scripts/breakable.gd").new()
	bush.position = p.global_position + Vector2(18, 4)
	GS.main.ysort.add_child(bush)
	await _wait(0.2)
	p.facing = Vector2.RIGHT
	p._try_attack()
	await _wait(0.6)
	_p("bush broken=%s" % (not is_instance_valid(bush)))
	p.stamina = 10.0
	p.sit_on(p.global_position)
	await _wait(1.0)
	_p("seated=%s stamina_regen=%s" % [p.seated, p.stamina > 40.0])
	p.stand_up()
	_p("DONE")
	get_tree().quit()


func _showcase() -> void:
	var p = GS.player
	GS.hud.help_panel.visible = false
	var cam: Camera2D = p.get_node("Camera2D") if p.has_node("Camera2D") else null
	for c in p.get_children():
		if c is Camera2D:
			cam = c
	cam.zoom = Vector2(2.5, 2.5)
	cam.position_smoothing_enabled = false
	for e in get_tree().get_nodes_in_group("enemies"):
		e.queue_free()
	p.global_position = Vector2(1200, 660)
	p.max_hp = 1e6
	p.hp = 1e6
	await _wait(0.2)
	var WOLF = load("res://scripts/wolf.gd")
	var GH = load("res://scripts/ghost.gd")
	var w1 = WOLF.new(); w1.anchor = Vector2(1250, 650); w1.position = Vector2(1245, 652); GS.main.ysort.add_child(w1)
	var w2 = WOLF.new(); w2.anchor = Vector2(1250, 670); w2.position = Vector2(1160, 675); GS.main.ysort.add_child(w2)
	w1.pack = [w1, w2]; w2.pack = [w1, w2]
	p.use_mouse = false
	p.facing = Vector2.RIGHT
	p.aim = Vector2.RIGHT
	await _wait(0.6)
	p._try_attack()
	await _wait(0.12)
	await _shot("10_showcase_day")
	await _wait(0.6)
	p._set_state(p.S.IDLE)
	p.q_cd = 0
	p._try_skill("q")
	await _wait(0.1)
	await _shot("11_showcase_skill")
	for e in get_tree().get_nodes_in_group("enemies"):
		e.queue_free()
	GS.minutes = 21.0 * 60.0
	await _wait(0.5)
	for e in get_tree().get_nodes_in_group("enemies"):
		e.queue_free()
	await _wait(0.1)
	p.global_position = Vector2(1200, 660)
	var g1 = GH.new(); g1.position = Vector2(1225, 660); GS.main.ysort.add_child(g1)
	var g2 = GH.new(); g2.position = Vector2(1300, 650); GS.main.ysort.add_child(g2)
	await _wait(0.4)
	g1.st = g1.G.WINDUP; g1.st_t = 5.0; g1.strike_dir = Vector2.LEFT
	g2.st = g2.G.WANDER
	p.aim = Vector2.RIGHT
	p._set_state(p.S.IDLE)
	p._try_parry()
	await _wait(0.1)
	await _shot("12_showcase_night")
	for e in get_tree().get_nodes_in_group("enemies"):
		e.queue_free()
	GS.boss_defeated = true
	await _wait(0.2)
	p._set_state(p.S.IDLE)
	var BK = load("res://scripts/void_knight.gd")
	var b = BK.new(); b.arena_center = Vector2(1240, 660); b.arena_radius = 200; b.position = Vector2(1245, 665); GS.main.ysort.add_child(b)
	await _wait(0.3)
	b.st = b.B.SLASH_WINDUP; b.st_t = 5.0; b.atk_dir = Vector2.LEFT
	await _wait(0.3)
	await _shot("13_showcase_boss")
	b.hp = b.max_hp * 0.4
	await _wait(0.4)
	await _shot("14_showcase_enrage")
	_p("boss enraged=%s st=%d" % [b.enraged, b.st])



## Ao nước + slime + lửa trại + cỏ đung đưa
func _pond_test() -> void:
	var p = GS.player
	var W = preload("res://scripts/world.gd")
	GS.hud.help_panel.visible = false
	GS.minutes = 9.0 * 60.0
	p.max_hp = 100000.0
	p.hp = p.max_hp
	for e in get_tree().get_nodes_in_group("enemies"):
		if e.get_script() != SLIME_SCRIPT:
			e.queue_free()
	var slimes := get_tree().get_nodes_in_group("enemies").filter(func(e): return e.get_script() == SLIME_SCRIPT)
	_p("slimes=%d" % slimes.size())
	p.global_position = W.POND + Vector2(-20, -90)
	await _wait(0.4)
	await _shot("30_pond_day")
	# slime phải phát hiện và tấn công Kael
	var hp0: float = p.hp
	p.global_position = slimes[0].global_position + Vector2(0, -40)
	await _wait(4.0)
	await _shot("31_pond_slime")
	_p("slime hit kael: %s (hp %.0f -> %.0f)" % [p.hp < hp0, hp0, p.hp])
	# Kael không đi xuyên ao được
	p.global_position = W.POND + Vector2(0, -90)
	for i in range(60):
		p.velocity = Vector2(0, 120)
		p.move_and_slide()
		await get_tree().physics_frame
	_p("pond blocks: y=%.0f (pond top %.0f)" % [p.global_position.y, W.POND.y - 56])
	# Giết 1 slime: ban ngày rơi pha lê
	var s = slimes[0]
	var c0: int = GS.crystals
	s.take_damage(999, p.global_position)
	await _wait(1.0)
	_p("slime dead=%s crystals %d -> %d" % [not is_instance_valid(s) or s.dead, c0, GS.crystals])
	GS.minutes = 21.5 * 60.0
	await _wait(1.0)
	p.global_position = W.POND + Vector2(-20, -90)
	await _wait(0.5)
	await _shot("32_pond_night")
	GS.minutes = 9.0 * 60.0
	await _wait(1.0)
	p.global_position = Vector2(850, 890)
	await _wait(0.3)
	await _shot("33_campfire")
	# so khung hình cỏ đung đưa: 2 ảnh cách 0.4s
	p.velocity = Vector2.ZERO
	p.set_physics_process(false)
	p.global_position = Vector2(1400, 600)
	await _wait(2.5)
	await _shot("34_grass_a")
	await _wait(0.4)
	await _shot("35_grass_b")
	p.global_position = Vector2(930, 700)
	await _wait(0.6)
	await _shot("36_fence_gate")
	p.global_position = Vector2(300, 360)
	await _wait(0.6)
	await _shot("37_fence_breach")
	p.set_physics_process(true)
