extends Node
## MQ_00_PROLOGUE_WAR — Map_Prologue_Battlefield_Rift (Phế Tích Battlefield 500 năm trước, dưới chân Tháp Black Tower).
## Khóa kịch bản: không hiện tên thật (thanh máu chỉ "???"), không lộ mặt kẻ phản bội, không có hộp thoại lý thuyết dài.
## Cảnh 1: 4 Ash-Thralls (Combo, Dash) -> 2 Cinder-Guards (Parry). Cảnh 2: Malakor gục, Thrain hét "...ren!".
## Cảnh 3: mũi giáo sạch lóe sau lưng, Lumina-Nox nổ, mảnh Hắc Thiết găm tay trái, chậm dần, bóng kẻ cầm giáo + thẻ tên.
## Cảnh 4: cắt cứng sang Map_Church_Backroom 06:00, mở MQ_00_PROLOGUE (assumed_name = KAEL, rot_corruption = 10).

const THRALL := preload("res://scripts/story/ash_thrall.gd")
const SU := preload("res://scripts/sprite_util.gd")
const FX := preload("res://scripts/fx.gd")

var story: Node
var active := false
var room: Node2D
var stage := 0                 # 0 mở màn, 1 đợt 1, 2 đợt 2, 3 Malakor, 4 phản bội, 5 xong
var wave: Array = []
var aelion: Node2D
var thrain: Node2D
var traitor: Node2D
var malakor: AnimatedSprite2D
var malakor_spot: Node2D
var chest_light: Node2D
var rift: Node2D
var ash_fx: CPUParticles2D
var _arrow_t := 2.0
var _hint_shown := {}
var _rift_t := 0.0
var _drip: AudioStreamPlayer

const SIZE := Vector2(960, 620)


func objective() -> String:
	match stage:
		0, 1:
			return "Giữ vững tiền tuyến: hạ lũ Quỷ Tro (%d còn lại)" % _alive()
		2:
			return "Phá thế thủ của Quỷ Khiên Sắt (%d còn lại)" % _alive()
		3:
			return "Kết liễu Quỷ Vương Malakor ở trung tâm sân đá"
		_:
			return "..."


func _alive() -> int:
	var n := 0
	for e in wave:
		if is_instance_valid(e) and not e.dead:
			n += 1
	return n


func start_pos() -> Vector2:
	return room.rect.position + Vector2(SIZE.x * 0.5, SIZE.y - 70)


func build() -> void:
	room = story.make_room("Map_Prologue_Battlefield_Rift", "Phế Tích Battlefield · 500 năm trước", SIZE, "res://assets/env/ground_void.png", "")
	room.wall_h = 0.0
	room.ambient = Color(1.0, 0.52, 0.36, 1)
	room.dark_ground = Color(0.35, 0.12, 0.05, 0.35)
	var o: Vector2 = room.rect.position
	# Tháp Black Tower sừng sững phía bắc (ngoài sân đá)
	var tower = story.sprite("res://assets/world/dark_spire.png", o + Vector2(SIZE.x * 0.5, 40), 1.6, Color(0.35, 0.22, 0.3))
	tower.z_index = -2
	# sân đá: cột vỡ, đá, vòm đá vỡ phía đông (chỗ Thrain)
	for p in [Vector2(120, 140), Vector2(840, 150), Vector2(90, 420), Vector2(880, 430), Vector2(300, 120), Vector2(660, 110)]:
		room.prop("res://assets/world/pillar.png", o + p, true, 1.2)
	for p in [Vector2(760, 290), Vector2(800, 330)]:
		room.prop("res://assets/world/pillar_full.png", o + p, true, 1.3)
	for p in [Vector2(200, 300), Vector2(240, 520), Vector2(720, 520), Vector2(560, 560), Vector2(420, 200), Vector2(150, 230)]:
		room.prop("res://assets/env/rock2.png", o + p, true, 1.0)
	for p in [Vector2(330, 450), Vector2(620, 420), Vector2(480, 520), Vector2(260, 380), Vector2(700, 230)]:
		room.prop("res://assets/env/tomb.png", o + p, true, 1.0, 8.0, Color(0.6, 0.5, 0.5))
	room.prop("res://assets/env/rock.png", o + Vector2(250, 250), true, 2.0)   # mỏm đá của Aelion
	# khe nứt (Vết Nứt Balance đang mở) chạy chéo phía tây bắc
	rift = Node2D.new()
	rift.z_index = -7
	rift.set_script(preload("res://scripts/story/rift_fx.gd"))
	rift.origin = o
	story.main.add_child(rift)
	# đồng minh: chỉ thấy bóng lưng ngược sáng
	aelion = story.npc("Cung thủ Tiên Tộc", {"idle": [[12, 27], 1.6, true]}, o + Vector2(250, 236))
	aelion.silhouette = true
	aelion.solid = false
	aelion.face = 1.0
	thrain = story.npc("Chiến binh Người Lùn", {"idle": [[17, 18], 3, true]}, o + Vector2(780, 360))
	thrain.silhouette = true
	thrain.solid = false
	thrain.face = -1.0
	traitor = story.npc("Kỵ sĩ", {"idle": [[1, 52], 1.4, true], "walk": [[53, 54, 55, 56], 6, true]}, o + Vector2(SIZE.x * 0.5 - 70, SIZE.y - 20))
	traitor.silhouette = true
	traitor.solid = false
	for n in [aelion, thrain, traitor]:
		n.text_func = func(): return ""
	# Malakor (ẩn tới cảnh 2)
	malakor = SU.make_sprite("res://assets/boss", {"kneel": [[22], 1, true], "fall": [[22, 23, 24], 3, false], "idle": [[1, 2], 2, true]}, Vector2(-28, -47))
	malakor.scale = Vector2(1.6, 1.6)
	malakor.modulate = Color(0.55, 0.45, 0.6)
	malakor.position = o + Vector2(SIZE.x * 0.5, 230)
	malakor.visible = false
	story.ysort.add_child(malakor)
	# tro bụi rơi NGƯỢC lên trời (lực hút của Lumina-Nox)
	ash_fx = CPUParticles2D.new()
	ash_fx.position = o + Vector2(SIZE.x * 0.5, SIZE.y)
	ash_fx.emitting = false
	ash_fx.amount = 140
	ash_fx.lifetime = 6.0
	ash_fx.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	ash_fx.emission_rect_extents = Vector2(SIZE.x * 0.6, 20)
	ash_fx.direction = Vector2(0, -1)
	ash_fx.spread = 15.0
	ash_fx.gravity = Vector2(0, -12)
	ash_fx.initial_velocity_min = 30.0
	ash_fx.initial_velocity_max = 70.0
	ash_fx.scale_amount_min = 1.0
	ash_fx.scale_amount_max = 2.0
	ash_fx.color = Color(0.75, 0.7, 0.68, 0.8)
	ash_fx.z_index = 5
	story.main.add_child(ash_fx)
	_drip = AudioStreamPlayer.new()
	_drip.stream = load("res://assets/audio/drip.wav")
	_drip.volume_db = -2.0
	add_child(_drip)


func begin() -> void:
	active = true
	stage = 0
	SaveManager.s("kael_status/assumed_name", "???")
	GS.ambient_override = room.ambient
	story.fade_rect.color.a = 1.0
	story.go_instant(start_pos(), "Map_Prologue_Battlefield_Rift")
	ash_fx.emitting = true
	story.lock(true)
	GS.player.facing = Vector2.UP
	await story.wait(0.6)
	story.fade(0.0, 1.6)
	await story.title_card("500 năm trước", "Phế Tích Battlefield · dưới chân Tháp Black Tower · Vết Nứt Balance bắt đầu tách đôi mặt đất", 2.4)
	story.lock(false)
	_spawn_wave1()


func respawn() -> void:
	story.go_instant(start_pos(), "Map_Prologue_Battlefield_Rift")


func _hint(key: String, text: String) -> void:
	if _hint_shown.has(key):
		return
	_hint_shown[key] = true
	GS.hud.toast(text)


func _spawn_wave1() -> void:
	stage = 1
	wave.clear()
	var o: Vector2 = room.rect.position
	for i in range(4):
		var e := THRALL.new()
		e.kind = "thrall"
		e.position = o + Vector2(360 + i * 60, 150 + (i % 2) * 30)
		story.ysort.add_child(e)
		wave.append(e)
	_hint("combo", "Chuột trái / J: chém — bấm liên tiếp để ra combo 3 đòn")
	await story.wait(4.0)
	_hint("dash", "Space / K: lướt né qua đòn vồ (vừa lướt vừa bất tử)")
	GS.objectives_changed.emit()


func _spawn_wave2() -> void:
	stage = 2
	wave.clear()
	var o: Vector2 = room.rect.position
	for i in range(2):
		var e := THRALL.new()
		e.kind = "guard"
		e.position = o + Vector2(800, 300 + i * 70)
		story.ysort.add_child(e)
		wave.append(e)
	await story.wait(0.6)
	_hint("parry", "Khiên chặn mọi nhát chém. Chuột phải / L ĐÚNG LÚC đòn nặng giáng xuống: Parry phá thế thủ")
	GS.objectives_changed.emit()


func _process(delta: float) -> void:
	if not active:
		return
	_rift_t += delta
	GS.ambient_override = room.ambient
	# Aelion bắn tên ánh sáng cản đợt quái
	if stage in [1, 2]:
		_arrow_t -= delta
		if _arrow_t <= 0.0:
			_arrow_t = 3.2
			_light_arrow()
		if _alive() == 0 and not wave.is_empty():
			wave.clear()
			if stage == 1:
				await story.wait(1.2)
				_spawn_wave2()
			elif stage == 2:
				_to_malakor()
	if Engine.get_process_frames() % 30 == 0:
		GS.objectives_changed.emit()


func _light_arrow() -> void:
	var tgt: Node2D = null
	for e in wave:
		if is_instance_valid(e) and not e.dead and e.kind == "thrall":
			tgt = e
			break
	if tgt == null:
		return
	var ln := Line2D.new()
	ln.width = 2.0
	ln.default_color = Color(1.0, 0.95, 0.6, 0.95)
	ln.points = PackedVector2Array([aelion.global_position + Vector2(0, -30), tgt.global_position + Vector2(0, -10)])
	ln.z_index = 6
	story.main.add_child(ln)
	var tw := ln.create_tween()
	tw.tween_property(ln, "modulate:a", 0.0, 0.35)
	tw.tween_callback(ln.queue_free)
	tgt.take_damage(6.0, aelion.global_position, "light")


func _to_malakor() -> void:
	stage = 3
	var o: Vector2 = room.rect.position
	malakor.visible = true
	malakor.play("kneel")
	chest_light = preload("res://scripts/light_source.gd").new()
	chest_light.radius = 90.0
	chest_light.color = Color(0.95, 0.9, 1.0)
	chest_light.base_energy = 1.4
	chest_light.flicker = 0.4
	chest_light.night_only = false
	chest_light.position = malakor.position + Vector2(0, -40)
	story.main.add_child(chest_light)
	story.block(Rect2(malakor.position + Vector2(-26, -14), Vector2(52, 14)))
	malakor_spot = story.spot(malakor.position + Vector2(0, 14),
		func(): return "Kết liễu Malakor" if stage == 3 else "",
		func(): _betrayal(), 50.0)
	GS.hud.toast("Quỷ Vương Malakor quỵ xuống giữa sân đá...")
	GS.objectives_changed.emit()


# ------------------------------------------------------------ Cảnh 2 + 3
func _betrayal() -> void:
	if stage != 3:
		return
	stage = 4
	GS.objectives_changed.emit()
	story.lock(true)
	var p = GS.player
	p.facing = (malakor.position - p.global_position).normalized()
	p._try_attack()
	await story.wait(0.35)
	story.flash(Color(1, 1, 1, 0.9), 0.5)
	story.shake(3.0, 0.6)
	malakor.play("fall")
	await story.wait(1.0)
	# lồng ngực nứt toác: ánh trắng–đen chói lòa
	for i in range(6):
		chest_light.color = Color(1, 1, 1) if i % 2 == 0 else Color(0.25, 0.1, 0.35)
		await story.wait(0.12)
	await story.say([["Thrain", "\"...ren! Giữ chặt mặt đất bên đó! Kết giới sắp sụp rồi—!\""]])
	# mũi giáo thép sạch bóng không dính máu quỷ lóe lên giữa làn khói, phía sau lưng
	traitor.walk_to(traitor.position + Vector2(40, -40), 30.0)
	var glint := _glint(traitor.global_position + Vector2(14, -44))
	await story.wait(0.9)
	glint.queue_free()
	# Lumina-Nox nổ làm hai luồng xung kích
	story.flash(Color(1, 1, 1, 1), 1.2)
	story.shake(6.0, 2.0)
	rift.widen()
	malakor.visible = false
	await story.wait(0.6)
	FX.spawn_text(p.get_parent(), p.global_position + Vector2(-10, -30), "Mảnh Hắc Thiết găm vào cánh tay trái!", Color(0.8, 0.6, 1.0))
	story.flash(Color(0.1, 0.0, 0.12, 0.85), 0.8)
	p.hurt_flash = 0.6
	# người chơi cố xoay lại nhưng trọng lực kéo chậm dần
	story.lock(false)
	_hint("turn", "...")
	traitor.position = room.rect.position + Vector2(170, 170)   # đứng ngược sáng ngay rìa khe nứt
	traitor.face = 1.0
	var tag := _glint(traitor.global_position + Vector2(4, -20), Color(1.0, 0.85, 0.4))   # thẻ tên kim loại bên thắt lưng
	var t := 0.0
	while t < 4.0:
		p.move_mult = lerpf(1.0, 0.08, t / 4.0)
		t += 0.1
		await story.wait(0.1)
	story.lock(true)
	tag.queue_free()
	# Lumina-Nox lóe quầng sáng trắng–đen nuốt chửng màn hình
	story.flash_rect.color = Color(1, 1, 1, 1)
	await story.wait(0.25)
	story.fade_rect.color = Color(0.05, 0, 0.08, 1)
	story.flash_rect.color.a = 0.0
	_cut_to_peacehaven()


func _glint(pos: Vector2, col := Color(1, 1, 1)) -> Node2D:
	var g := Node2D.new()
	g.position = pos
	g.z_index = 20
	var tw_draw := func():
		var k := 0.5 + 0.5 * sin(Time.get_ticks_msec() / 60.0)
		g.draw_line(Vector2(-5 * k, 0), Vector2(5 * k, 0), col, 1.0)
		g.draw_line(Vector2(0, -5 * k), Vector2(0, 5 * k), col, 1.0)
		g.draw_rect(Rect2(-1, -1, 2, 2), col)
	g.draw.connect(tw_draw)
	story.main.add_child(g)
	var tm := Timer.new()
	tm.wait_time = 0.05
	tm.autostart = true
	tm.timeout.connect(g.queue_redraw)
	g.add_child(tm)
	return g


# ------------------------------------------------------------ Cảnh 4: cắt cứng
func _cut_to_peacehaven() -> void:
	story.main.mute_ambience = true
	ash_fx.emitting = false
	await story.wait(1.0)
	_drip.play()
	await story.wait(3.2)
	active = false
	stage = 5
	GS.player.move_mult = 1.0
	SaveManager.set_quest("MQ_00_PROLOGUE_WAR", "DONE")
	SaveManager.set_quest("MQ_00_PROLOGUE", "ACTIVE")
	SaveManager.s("kael_status/assumed_name", "KAEL")
	SaveManager.s("kael_status/rot_corruption", 10)
	SaveManager.s("kael_status/status_effects", ["status_effect_void_scar"])
	SaveManager.give_item("weapon_chipped_greatsword", true)
	GS.minutes = 6.0 * 60.0
	GS.day = 1
	GS.is_night = false
	GS.phase_changed.emit(false)
	story.main.mute_ambience = false
	story.ch1.wake_up()
