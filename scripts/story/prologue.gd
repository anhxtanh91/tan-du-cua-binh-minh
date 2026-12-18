extends Node
## MQ_00_PROLOGUE_WAR — Map_Prologue_Battlefield_Rift (Phế Tích Battlefield 500 năm trước, dưới chân Tháp Black Tower).
## Khóa kịch bản: không hiện tên thật (thanh máu chỉ "???"), không lộ mặt kẻ phản bội, không có hộp thoại lý thuyết dài.
## Cảnh 1: đồng minh đứng phía trước quay lưng ngược sáng (Aelion trên mỏm đá bắn tên ánh sáng, Thrain giữ vòm
##   đá vỡ, kỵ sĩ Kael cầm giáo sát sau đội hình). Malakor giao chiến giữa sân đá. 4 Ash-Thralls lao lên từ mép khe
##   nứt (Combo, Dash) -> 2 Cinder-Guards tiến vào từ phía Thrain (Parry).
## Cảnh 2: Malakor gục sau nhát chém kết liễu của Varen; lồng ngực nứt sáng trắng–đen; Thrain hét "...ren!"
##   (tiếng bị bóp méo); mũi giáo thép sạch bóng lóe lên giữa khói, phía sau lưng.
## Cảnh 3: Lumina-Nox nổ hai luồng xung kích: (1) xé đất thành Vết Nứt Balance, sân sụt thành đầm lầy tử khí;
##   (2) mảnh Hắc Thiết găm vào cánh tay trái. Bước chân chậm dần; bóng kẻ cầm giáo ngược sáng ở rìa khe nứt,
##   thẻ tên kim loại lóe lửa bên thắt lưng. Quầng sáng trắng–đen nuốt màn hình.
## Cảnh 4: im lặng tuyệt đối, tiếng giọt nước; Map_Church_Backroom 06:00, mở MQ_00_PROLOGUE
##   (assumed_name = KAEL, rot_corruption = 10).
## Âm thanh: kèn trận trầm đục, kim loại va chạm xa, tiếng rít khi khe nứt lan, hợp xướng trầm + trống tim dồn dập.

const THRALL := preload("res://scripts/story/ash_thrall.gd")
const SU := preload("res://scripts/sprite_util.gd")
const FX := preload("res://scripts/fx.gd")
const A8 := preload("res://scripts/anim8.gd")

var story: Node
var active := false
var room: Node2D
var stage := 0                 # 0 mở màn, 1 đợt 1, 2 đợt 2, 3 Malakor quỵ, 4 phản bội, 5 xong
var wave: Array = []
var aelion: Node2D
var thrain: Node2D
var traitor: Node2D
var malakor: CharacterBody2D
var chest_light: Node2D
var rift: Node2D
var ash_fx: CPUParticles2D
var veins: CPUParticles2D
var _arrow_t := 2.0
var _clash_t := 1.0
var _hiss_t := 8.0
var _hint_shown := {}
var _drip: AudioStreamPlayer
var _drone: AudioStreamPlayer
var _heart: AudioStreamPlayer
var _sfx := {}
var backdrop: CanvasLayer
var _thrain_cd := 1.5
var _thrain_busy := false
var _bark_t := 6.0

const MALAKOR_GD := preload("res://scripts/story/malakor.gd")
const SIZE := Vector2(640, 400)            # sân đá nhỏ, dồn trận đánh vào một khung
const MALAKOR_AT := Vector2(320, 176)
const AELION_AT := Vector2(176, 214)
const THRAIN_AT := Vector2(474, 226)
const TRAITOR_AT := Vector2(372, 322)
const START_AT := Vector2(320, 262)


func objective() -> String:
	match stage:
		0, 1:
			return "Giữ vững tiền tuyến: hạ lũ Quỷ Tro (%d còn lại)" % _alive()
		2:
			return "Phá thế thủ của Quỷ Khiên Sắt (%d còn lại)" % _alive()
		3:
			return "Đánh bại Quỷ Vương Malakor cùng đồng đội"
		4:
			return "Kết liễu Quỷ Vương Malakor"
		_:
			return "..."


func _alive() -> int:
	var n := 0
	for e in wave:
		if is_instance_valid(e) and not e.dead:
			n += 1
	return n


func start_pos() -> Vector2:
	return room.rect.position + START_AT


# ------------------------------------------------------------ dựng sân đá
func build() -> void:
	room = story.make_room("Map_Prologue_Battlefield_Rift", "Phế Tích Battlefield · 500 năm trước", SIZE, "res://assets/env/ground_void.png", "")
	room.wall_h = 0.0
	room.ambient = Color(1.0, 0.52, 0.36, 1)
	room.dark_ground = Color(0.35, 0.12, 0.05, 0.35)
	var o: Vector2 = room.rect.position
	# Tháp Black Tower sừng sững phía bắc: vẽ như phông nền xa trong khói tro ở mép trên khung hình,
	# để lúc nào cũng thấy (khung 270px không đủ chứa cả tháp lẫn Malakor và người chơi)
	_build_backdrop()
	# sân đá: cột vỡ, đá; vòm đá vỡ phía đông nơi Thrain trấn giữ
	for p in [Vector2(70, 120), Vector2(580, 110), Vector2(60, 340), Vector2(590, 350), Vector2(210, 96), Vector2(430, 96)]:
		room.prop("res://assets/world/pillar.png", o + p, true, 1.2)
	for p in [THRAIN_AT + Vector2(-26, -6), THRAIN_AT + Vector2(30, -6)]:
		room.prop("res://assets/world/pillar_full.png", o + p, true, 1.3)
	for p in [Vector2(120, 270), Vector2(200, 372), Vector2(470, 372), Vector2(540, 300)]:
		room.prop("res://assets/env/rock2.png", o + p, true, 1.0)
	room.prop("res://assets/env/rock.png", o + AELION_AT + Vector2(0, 14), true, 2.0)   # mỏm đá của Aelion
	# khe nứt (Vết Nứt Balance đang mở) chạy chéo phía tây
	rift = Node2D.new()
	rift.z_index = -7
	rift.set_script(preload("res://scripts/story/rift_fx.gd"))
	rift.origin = o
	rift.a_rel = Vector2(16, 40)
	rift.b_rel = Vector2(372, 236)
	story.main.add_child(rift)
	# đồng minh phía trước: Aelion (Tiên tộc cao mảnh mai), Thrain (Người Lùn thấp đô con), Kẻ phản bội (ngược sáng tối om)
	aelion = story.npc("Cung thủ Tiên Tộc", {"idle": [[12, 27], 1.6, true]}, o + AELION_AT)
	thrain = story.npc("Chiến binh Người Lùn", {"idle": [[17, 18], 3, true]}, o + THRAIN_AT)
	traitor = story.npc("Kỵ sĩ", {"idle": [[1, 52], 1.4, true], "walk": [[53, 54, 55, 56], 6, true]}, o + TRAITOR_AT)
	for n in [aelion, thrain, traitor]:
		n.solid = false
		n.text_func = func(): return ""
		n.set("_dir", "n")
	aelion.anim8_id = "aelion"
	aelion.tint = Color(0.86, 0.80, 0.88, 0.98)
	thrain.anim8_id = "thrain"
	thrain.tint = Color(0.88, 0.80, 0.84, 0.98)
	traitor.anim8_id = "traitor"
	traitor.silhouette = true
	# Malakor giao chiến giữa sân đá ngay từ đầu (chưa nhận đòn: đang đấu với Aelion và Thrain)
	malakor = MALAKOR_GD.new()
	malakor.position = o + MALAKOR_AT
	malakor.home = malakor.position
	malakor.arena = Rect2(o + Vector2(24, 60), SIZE - Vector2(48, 84))
	malakor.summon_cb = _boss_summon
	malakor.knelt.connect(_to_finish)
	story.ysort.add_child(malakor)
	chest_light = preload("res://scripts/light_source.gd").new()
	chest_light.radius = 46.0
	chest_light.color = Color(0.9, 0.85, 1.0)
	chest_light.base_energy = 0.45
	chest_light.visible = false   # chỉ lóe khi lồng ngực nứt (lúc quỵ gối), không đè sáng lên hắn trong trận
	chest_light.flicker = 0.3
	chest_light.night_only = false
	chest_light.position = malakor.position + Vector2(0, -30)
	story.main.add_child(chest_light)
	# tro bụi rơi NGƯỢC lên trời từ khe nứt (lực hút của Lumina-Nox)
	ash_fx = CPUParticles2D.new()
	ash_fx.position = o + Vector2(SIZE.x * 0.5, SIZE.y)
	ash_fx.emitting = false
	ash_fx.amount = 160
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
	# âm thanh
	_drip = _player("res://assets/audio/drip.wav", -2.0)
	_drone = _player("res://assets/audio/prologue_drone.wav", -6.0, true)
	_heart = _player("res://assets/audio/prologue_heart.wav", -4.0, true)
	for k in ["horn", "clang", "hiss", "glitch"]:
		_sfx[k] = _player("res://assets/audio/prologue_%s.wav" % k, -3.0)


func _player(path: String, db: float, loop := false) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	var st: AudioStreamWAV = load(path)
	if loop:
		st = st.duplicate()
		st.loop_mode = AudioStreamWAV.LOOP_FORWARD
		st.loop_begin = 0
		st.loop_end = int(st.data.size() / 2)
	p.stream = st
	p.volume_db = db
	add_child(p)
	return p


func _play(k: String, db := -3.0, pitch := 1.0) -> void:
	var p: AudioStreamPlayer = _sfx[k]
	p.volume_db = db
	p.pitch_scale = pitch
	p.play()


const CUTSCENE_GD := preload("res://scripts/cutscene_prologue.gd")


func _play_cutscene(from_idx: int, to_idx: int) -> void:
	if "--storytest" in OS.get_cmdline_user_args():
		return
	var cs := CUTSCENE_GD.new()
	cs.start_scene = from_idx
	cs.end_scene = to_idx
	story.main.add_child(cs)
	await cs.finished


# ------------------------------------------------------------ Cảnh 1
func begin() -> void:
	active = true
	stage = 0
	SaveManager.s("kael_status/assumed_name", "???")
	GS.ambient_override = room.ambient
	GS.hud.set_flashback(true)
	story.cam_base = Vector2(0, -108)
	story.main.mute_ambience = true
	story.fade_rect.color.a = 1.0
	story.go_instant(start_pos(), "Map_Prologue_Battlefield_Rift")
	ash_fx.emitting = true
	_add_veins()
	story.lock(true)
	GS.player.facing = Vector2.UP
	_drone.play()
	_heart.play()
	_play("horn", -2.0)
	# Cutscene anime mở màn chậm rãi (Nhật thực Lumina-Nox, Tháp Black Tower & 4 anh hùng đối đầu Malakor)
	await _play_cutscene(0, 1)
	# Nối trực tiếp vào game thời gian thực: camera lướt chậm từ Malakor & Tháp Đen xuống vị trí nhân vật
	story.fade(0.0, 1.2)
	var cam_tw := create_tween()
	cam_tw.tween_property(story, "cam_base", Vector2(0, -50), 2.1).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	malakor.play("strike")
	malakor.sprite.animation_finished.connect(func(): malakor.play("idle"), CONNECT_ONE_SHOT)
	_play("clang", -6.0, 0.85)
	await story.title_card("500 năm trước", "Phế Tích Battlefield · dưới chân Tháp Black Tower", 1.8)
	story.lock(false)
	_spawn_wave1()


## Cánh tay trái quấn băng cháy xém rò rỉ vệt mạch đen lạnh buốt
func _add_veins() -> void:
	veins = CPUParticles2D.new()
	veins.position = Vector2(-6, -17)
	veins.amount = 14
	veins.lifetime = 0.9
	veins.emission_shape = CPUParticles2D.EMISSION_SHAPE_SPHERE
	veins.emission_sphere_radius = 2.5
	veins.direction = Vector2(0, 1)
	veins.spread = 40.0
	veins.gravity = Vector2(0, 14)
	veins.initial_velocity_min = 2.0
	veins.initial_velocity_max = 8.0
	veins.scale_amount_min = 1.0
	veins.scale_amount_max = 1.6
	var g := Gradient.new()
	g.set_color(0, Color(0.05, 0.02, 0.08, 0.95))
	g.set_color(1, Color(0.2, 0.08, 0.3, 0.0))
	veins.color_ramp = g
	veins.z_index = 2
	GS.player.add_child(veins)


func respawn() -> void:
	story.go_instant(start_pos(), "Map_Prologue_Battlefield_Rift")


func _hint(key: String, text: String) -> void:
	if _hint_shown.has(key):
		return
	_hint_shown[key] = true
	GS.hud.toast(text)


## Đợt 1: Quỷ Tro trèo lên từ MÉP KHE NỨT
func _spawn_wave1() -> void:
	stage = 1
	wave.clear()
	_play("hiss", -4.0)
	rift.grow(4.0)
	var pts: PackedVector2Array = rift.points()
	for i in range(4):
		var e := THRALL.new()
		e.kind = "thrall"
		e.position = pts[int(pts.size() * (0.45 + i * 0.12))] + Vector2(8, 10)
		story.ysort.add_child(e)
		wave.append(e)
	_hint("combo", "Chuột trái / J: chém, bấm liên tiếp ra combo 3 đòn")
	await story.wait(4.0)
	_hint("dash", "Space / K: lướt né qua đòn vồ")
	GS.objectives_changed.emit()


## Đợt 2: Quỷ Khiên Sắt tiến vào từ PHÍA THRAIN (vòm đá phía đông)
func _spawn_wave2() -> void:
	stage = 2
	wave.clear()
	_play("horn", -4.0, 0.9)
	var o: Vector2 = room.rect.position
	for i in range(2):
		var e := THRALL.new()
		e.kind = "guard"
		e.position = o + THRAIN_AT + Vector2(70 + i * 30, 10 + i * 40)
		story.ysort.add_child(e)
		wave.append(e)
	await story.wait(0.6)
	_hint("parry", "Khiên chặn mọi nhát chém. Chuột phải / L đúng lúc đòn nặng giáng xuống: Parry phá thế thủ")
	GS.objectives_changed.emit()


func _build_backdrop() -> void:
	backdrop = CanvasLayer.new()
	backdrop.layer = 1
	story.main.add_child(backdrop)
	var sh := Shader.new()
	sh.code = """shader_type canvas_item;
uniform float fade_start = 0.3;
void fragment() {
	vec4 c = texture(TEXTURE, UV);
	c.rgb *= COLOR.rgb;
	c.a *= COLOR.a * (1.0 - smoothstep(fade_start, 1.0, UV.y));
	COLOR = c;
}"""
	for d in [[-112.0, "res://assets/world/tower_dark.png", 0.5, -4.0], [-72.0, "res://assets/world/tower_dark.png", 0.42, 4.0],
			[150.0, "res://assets/world/dark_spire.png", 0.85, -12.0]]:
		var sp := Sprite2D.new()
		sp.texture = load(d[1])
		sp.centered = false
		sp.scale = Vector2(d[2], d[2])
		sp.position = Vector2(240.0 + d[0] - sp.texture.get_width() * d[2] * 0.5, d[3])
		var m := ShaderMaterial.new()
		m.shader = sh
		sp.material = m
		backdrop.add_child(sp)
	backdrop_tint(1.0)


## Tháp mờ dần khi Malakor ở sát mép trên màn hình (để không che hắn)
func backdrop_tint(a: float) -> void:
	if not is_instance_valid(backdrop):
		return
	var amb: Color = room.ambient
	var head := Vector2(-999, 999)
	if is_instance_valid(malakor) and malakor.visible:
		head = story.main.get_viewport().get_canvas_transform() * (malakor.global_position + Vector2(0, -50))
	for c in backdrop.get_children():
		var sp := c as Sprite2D
		var w: float = sp.texture.get_width() * sp.scale.x
		var cx: float = sp.position.x + w * 0.5
		var k := 1.0
		# mờ đi khi Malakor đứng ngay dưới ngọn tháp (không che hắn)
		if abs(head.x - cx) < w * 0.5 + 28.0 and head.y < 120.0:
			k = 0.25
		var cur: float = sp.modulate.a / 0.9 if sp.modulate.a > 0.0 else k
		var na: float = lerp(cur, k, 0.15) * a
		sp.modulate = Color(0.5 * amb.r + 0.16, 0.36 * amb.g + 0.12, 0.48 * amb.b + 0.2, 0.9 * na)


func _process(delta: float) -> void:
	if not active:
		return
	GS.ambient_override = room.ambient
	backdrop_tint(1.0)
	# tiếng kim loại va chạm xa xăm + Malakor giao chiến với đồng minh
	if stage <= 2:
		_clash_t -= delta
		if _clash_t <= 0.0:
			_clash_t = randf_range(1.4, 3.6)
			_play("clang", randf_range(-14.0, -8.0), randf_range(0.85, 1.15))
			if randf() < 0.5:
				malakor.play("strike")
				malakor.sprite.animation_finished.connect(func(): malakor.play("idle"), CONNECT_ONE_SHOT)
				story.shake(0.8, 0.25)
				_ally_recoil(thrain if randf() < 0.6 else aelion)
		_hiss_t -= delta
		if _hiss_t <= 0.0:
			_hiss_t = randf_range(9.0, 14.0)
			_play("hiss", -10.0)
			rift.grow(1.5)
	chest_light.position = malakor.position + Vector2(0, -30)
	# Aelion bắn tên ánh sáng, Thrain vung búa: cả hai cùng đánh
	if stage in [1, 2, 3]:
		_arrow_t -= delta
		if _arrow_t <= 0.0:
			_arrow_t = 1.6 if stage == 3 else 2.2
			_light_arrow()
		_thrain_ai(delta)
		_bark_t -= delta
		if _bark_t <= 0.0:
			_bark_t = randf_range(7.0, 11.0)
			_bark()
	if stage in [1, 2]:
		if _alive() == 0 and not wave.is_empty():
			wave.clear()
			if stage == 1:
				await story.wait(1.2)
				_spawn_wave2()
			elif stage == 2:
				_to_boss()
	# Cảnh 2: nhát chém kết liễu của Varen
	if stage == 4:
		var p = GS.player
		if p.state == p.S.ATTACK and p.global_position.distance_to(malakor.position) < 70.0:
			_betrayal()
	if Engine.get_process_frames() % 30 == 0:
		GS.objectives_changed.emit()


func _light_arrow() -> void:
	var tgt: Node2D = _nearest_enemy(aelion.global_position, 999.0, true)
	if tgt == null:
		return
	var from: Vector2 = aelion.global_position + Vector2(0, -26)
	var to: Vector2 = tgt.global_position + Vector2(0, -12 if tgt != malakor else -28)
	aelion.set("_dir", A8.dir8(to - from, "n"))
	# mũi tên ánh sáng bay thật (không phải tia tức thời)
	var ar := Line2D.new()
	ar.width = 2.0
	ar.default_color = Color(1.0, 0.95, 0.6, 1.0)
	var dirv := (to - from).normalized()
	ar.points = PackedVector2Array([Vector2.ZERO, -dirv * 12.0])
	ar.position = from
	ar.z_index = 6
	story.main.add_child(ar)
	var tw := ar.create_tween()
	tw.tween_property(ar, "position", to, from.distance_to(to) / 420.0)
	tw.tween_callback(_arrow_hit.bind(weakref(tgt), to))
	tw.tween_callback(ar.queue_free)


func _arrow_hit(wr: WeakRef, to: Vector2) -> void:
	FX.spawn_ring(story.main, to, 8.0, Color(1, 0.95, 0.6))
	var tgt = wr.get_ref()
	if tgt != null and not tgt.dead:
		tgt.take_damage(5.0 if tgt == malakor else 9.0, aelion.global_position, "light")


## Kẻ địch gần nhất (Quỷ Tro trước, rồi Malakor khi đã vào trận)
func _nearest_enemy(from: Vector2, max_d: float, allow_boss := false) -> Node2D:
	var best: Node2D = null
	var bd := max_d
	for e in wave:
		if is_instance_valid(e) and not e.dead:
			var d := from.distance_to(e.global_position)
			if d < bd:
				bd = d
				best = e
	if best == null and allow_boss and stage == 3 and malakor.can_be_damaged():
		if from.distance_to(malakor.global_position) < max_d:
			best = malakor
	return best


## Thrain cầm búa xông vào kẻ địch gần nhất, vung búa (sóng chấn nhỏ), rồi lui về giữ vòm đá
func _thrain_ai(delta: float) -> void:
	if _thrain_busy:
		return
	_thrain_cd -= delta
	if _thrain_cd > 0.0:
		return
	var home: Vector2 = room.rect.position + THRAIN_AT
	var tgt: Node2D = _nearest_enemy(home, 260.0, true)
	if tgt == null:
		if thrain.position.distance_to(home) > 6.0:
			_thrain_busy = true
			thrain.walk_to(home, 70.0, func():
				thrain.set("_dir", "n")
				_thrain_busy = false)
		_thrain_cd = 0.8
		return
	_thrain_busy = true
	var side := 1.0 if thrain.position.x >= tgt.global_position.x else -1.0
	var reach := 24.0 if tgt == malakor else 16.0
	var stand: Vector2 = tgt.global_position + Vector2(side * reach, 4)
	thrain.walk_to(stand, 90.0, _thrain_swing.bind(weakref(tgt)))


func _thrain_swing(wr: WeakRef) -> void:
	var tgt = wr.get_ref()
	if not active or stage > 3:
		_thrain_busy = false
		return
	thrain.set("_dir", A8.dir8(tgt.global_position - thrain.position, "n") if is_instance_valid(tgt) else "n")
	# giơ búa (nhấc người lên) rồi nện xuống
	var base: Vector2 = thrain.position
	var tw := thrain.create_tween()
	tw.tween_property(thrain, "position", base + Vector2(0, -6), 0.22).set_ease(Tween.EASE_OUT)
	tw.tween_property(thrain, "position", base, 0.08).set_ease(Tween.EASE_IN)
	await tw.finished
	_play("clang", -6.0, randf_range(0.7, 0.85))
	FX.spawn_ring(story.main, thrain.position + Vector2(0, -2), 26.0, Color(1.0, 0.75, 0.4))
	story.shake(1.2, 0.2)
	if is_instance_valid(tgt) and not tgt.dead:
		tgt.take_damage(8.0 if tgt == malakor else 14.0, thrain.position, "physical")
		if tgt != malakor and tgt.has_method("apply_knockback"):
			tgt.apply_knockback((tgt.global_position - thrain.position).normalized() * 120.0)
	_thrain_cd = randf_range(1.2, 2.0) if stage < 3 else randf_range(2.2, 3.4)
	_thrain_busy = false


## Đồng minh trúng đòn của Malakor: bị hất lùi một quãng
func _ally_recoil(n: Node2D) -> void:
	if not is_instance_valid(n):
		return
	var away: Vector2 = (n.position - malakor.position).normalized() * 14.0
	var tw := n.create_tween()
	tw.tween_property(n, "position", n.position + away, 0.15).set_ease(Tween.EASE_OUT)
	FX.spawn_ring(story.main, n.position + Vector2(0, -14), 12.0, Color(0.8, 0.5, 1.0))


## Câu hô ngắn trong lúc đánh (chữ nổi trên đầu, không mở hộp thoại)
func _bark() -> void:
	var lines_t := ["Giữ hàng!", "Đập nát chúng!", "Kết giới còn trụ!", "Hướng ngực hắn!"]
	var lines_a := ["Ánh sáng, dẫn đường!", "Ta yểm trợ!", "Nhắm vào lõi!"]
	if randf() < 0.55:
		FX.spawn_text(story.main, thrain.position + Vector2(0, -44), lines_t[randi() % lines_t.size()], Color(1.0, 0.85, 0.55))
	else:
		FX.spawn_text(story.main, aelion.position + Vector2(0, -44), lines_a[randi() % lines_a.size()], Color(0.85, 1.0, 0.8))


## Cảnh 2a: Malakor thức tỉnh giao chiến trực diện với Varen
func _to_boss() -> void:
	stage = 3
	_play("horn", -2.0, 0.8)
	story.shake(2.0, 0.6)
	malakor.awaken()
	_hint("boss", "Malakor lao vào! Đỡ (L) đúng nhịp nhát chém, lướt (Space) xuyên vòng xung kích")
	GS.objectives_changed.emit()


## Malakor gọi Quỷ Tro trèo lên từ khe nứt
func _boss_summon() -> void:
	_play("hiss", -4.0)
	rift.grow(2.0)
	var pts: PackedVector2Array = rift.points()
	for i in range(3):
		var e := THRALL.new()
		e.kind = "thrall"
		e.position = pts[int(pts.size() * (0.35 + i * 0.18))] + Vector2(8, 10)
		story.ysort.add_child(e)
		wave.append(e)


## Malakor kiệt sức, quỵ xuống giữa sân đá: chờ nhát chém của Varen
func _to_finish() -> void:
	stage = 4
	for e in wave:
		if is_instance_valid(e) and not e.dead:
			e.despawn(0.6)
	wave.clear()
	chest_light.visible = true
	chest_light.radius = 70.0
	chest_light.base_energy = 1.2
	chest_light.flicker = 0.5
	story.shake(2.0, 0.5)
	_play("clang", -4.0, 0.7)
	_hint("finish", "Chém (J) Quỷ Vương Malakor")
	GS.objectives_changed.emit()


# ------------------------------------------------------------ Cảnh 2 + 3
func _betrayal() -> void:
	if stage != 4:
		return
	stage = 5
	GS.objectives_changed.emit()
	story.lock(true)
	var p = GS.player
	await story.wait(0.3)
	story.flash(Color(1, 1, 1, 0.9), 0.5)
	story.shake(3.0, 0.6)
	_play("clang", 0.0, 0.6)
	malakor.set_physics_process(false)
	malakor.engaged = false
	malakor.play("fall")
	await story.wait(1.0)
	# lồng ngực nứt toác: ánh trắng–đen chói lòa
	for i in range(8):
		chest_light.color = Color(1, 1, 1) if i % 2 == 0 else Color(0.25, 0.1, 0.35)
		await story.wait(0.1)
	# Thrain hét qua màn khói, tiếng bị bóp méo đúng chữ "Varen"
	_play("glitch", 0.0)
	await story.say([["Thrain", "\"...ren! Giữ chặt mặt đất bên đó! Kết giới sắp sụp rồi—!\""]])
	# một mũi giáo thép sạch bóng không dính máu quỷ lóe lên giữa làn khói, phía sau lưng
	var glint := _glint(traitor.global_position + Vector2(10, -48))
	await story.wait(0.9)
	glint.queue_free()
	# Lumina-Nox nổ làm HAI luồng xung kích
	_heart.pitch_scale = 1.35
	_play("hiss", 2.0, 0.7)
	story.flash(Color(1, 1, 1, 1), 1.2)
	story.shake(6.0, 2.0)
	malakor.visible = false
	chest_light.visible = false
	# (1) xé toạc mặt đất thành Vết Nứt Balance, sân sụt thành đầm lầy tử khí
	rift.widen()
	_shockwave(malakor.position, Color(0.85, 0.8, 1.0, 0.9))
	var tw := room.create_tween()
	tw.tween_property(room, "dark_ground", Color(0.1, 0.16, 0.08, 0.62), 2.0)
	tw.parallel().tween_property(room, "ambient", Color(0.62, 0.55, 0.62, 1), 2.0)
	room.queue_redraw()
	tw.tween_callback(room.queue_redraw)
	await story.wait(0.5)
	# (2) mảnh Hắc Thiết găm thẳng vào cánh tay trái
	await _shard_to_arm(malakor.position + Vector2(0, -26))
	veins.amount = 40
	veins.initial_velocity_max = 16.0
	# người chơi cố xoay lại trong game thời gian thực nhưng trọng lực kéo chậm dần
	story.lock(false)
	traitor.position = room.rect.position + Vector2(150, 150)   # đứng ngược sáng ngay rìa khe nứt
	traitor.set("_dir", "s")
	var tag := _glint(traitor.global_position + Vector2(4, -20), Color(1.0, 0.85, 0.4))   # thẻ tên kim loại bên thắt lưng
	var t := 0.0
	while t < 2.6:
		p.move_mult = lerpf(1.0, 0.08, t / 2.6)
		_heart.pitch_scale = lerpf(1.35, 0.8, t / 2.6)
		room.queue_redraw()
		t += 0.1
		await story.wait(0.1)
	story.lock(true)
	tag.queue_free()
	# Cutscene anime cao trào (3 khung cận cảnh: Mũi giáo đâm sau lưng -> Thẻ tên KAEL -> Vết Nứt Balance & mảnh Hắc Thiết găm tay trái)
	await _play_cutscene(2, 4)
	story.fade_rect.color = Color(0.02, 0.01, 0.03, 1.0)
	story.flash_rect.color.a = 0.0
	_cut_to_peacehaven()


func _shockwave(at: Vector2, col: Color) -> void:
	var ring := Node2D.new()
	ring.position = at
	ring.z_index = 8
	var r := {"v": 6.0}
	ring.draw.connect(func(): ring.draw_arc(Vector2.ZERO, r["v"], 0, TAU, 48, Color(col, col.a * (1.0 - r["v"] / 520.0)), 4.0))
	story.main.add_child(ring)
	var tw := ring.create_tween()
	tw.tween_method(func(v): r["v"] = v; ring.queue_redraw(), 6.0, 520.0, 1.1)
	tw.tween_callback(ring.queue_free)


func _shard_to_arm(from: Vector2) -> void:
	var p = GS.player
	var shard := Polygon2D.new()
	shard.polygon = PackedVector2Array([Vector2(-1, -4), Vector2(3, 0), Vector2(-1, 4), Vector2(-3, 0)])
	shard.color = Color(0.08, 0.03, 0.1)
	shard.z_index = 9
	shard.position = from
	story.main.add_child(shard)
	var tw := shard.create_tween()
	tw.tween_property(shard, "position", p.global_position + Vector2(-6, -17), 0.22).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	await tw.finished
	shard.queue_free()
	_play("clang", 0.0, 1.4)
	story.flash(Color(0.1, 0.0, 0.12, 0.85), 0.8)
	p.hurt_flash = 0.6
	story.shake(3.0, 0.4)
	FX.spawn_text(p.get_parent(), p.global_position + Vector2(-10, -30), "Mảnh Hắc Thiết găm vào cánh tay trái!", Color(0.8, 0.6, 1.0))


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
	# toàn bộ tiếng nổ cắt phụt về im lặng tuyệt đối
	_drone.stop()
	_heart.stop()
	for k in _sfx:
		_sfx[k].stop()
	ash_fx.emitting = false
	if is_instance_valid(veins):
		veins.queue_free()
	if is_instance_valid(backdrop):
		backdrop.queue_free()
	await story.wait(0.7)
	_drip.play()
	# Cutscene anime bình minh 06:00: giọt nước rơi, nắng sớm soi băng tay trái, kiếm mẻ & thẻ KAEL
	await _play_cutscene(5, 5)
	active = false
	stage = 6
	GS.player.move_mult = 1.0
	GS.hud.set_flashback(false)
	story.cam_base = Vector2.ZERO
	SaveManager.set_quest("MQ_00_PROLOGUE_WAR", "DONE")
	SaveManager.set_quest("MQ_00_PROLOGUE", "ACTIVE")
	SaveManager.s("kael_status/assumed_name", "???")   # tên chỉ được "đoán" khi đọc thẻ kim loại ở Chương 1
	SaveManager.s("kael_status/rot_corruption", 10)
	SaveManager.s("kael_status/status_effects", ["status_effect_void_scar"])
	GS.minutes = 6.0 * 60.0
	GS.day = 1
	GS.is_night = false
	GS.phase_changed.emit(false)
	story.main.mute_ambience = false
	story.ch1.wake_up()
