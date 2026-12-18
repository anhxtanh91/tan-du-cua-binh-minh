extends CharacterBody2D
## Kael – Cựu Anh Hùng.
## State machine với thứ tự ưu tiên: HURT/DEAD > PARRY/DASH > SKILL > ATTACK > IDLE(MOVE).
## Mỗi đòn đánh chia 3 pha (Startup / Active / Recovery) do AnimationPlayer gọi qua Call Method Track.

const L := preload("res://scripts/layers.gd")
const WAVE := preload("res://scripts/slash_wave.gd")
const SEAL := preload("res://scripts/seal_bolt.gd")
const LIGHT := preload("res://scripts/light_source.gd")
const FX := preload("res://scripts/fx.gd")
const A8 := preload("res://scripts/anim8.gd")
const SU := preload("res://scripts/sprite_util.gd")

## Frame trong sprite sheet Kael (1..24) cho từng pha combo: [startup, active, recovery]
const ATTACK_FRAMES := [[8, 9, 12], [11, 9, 12], [7, 10, 12]]

enum S { IDLE, ATTACK, SKILL, DASH, PARRY, BLOCK, PARRY_RECOVERY, HURT, DEAD, VAULT }
enum Phase { NONE, STARTUP, ACTIVE, RECOVERY }

# --- thông số (theo spec prototype)
const SPEED := 100.0
const RUN_SPEED := 165.0       # giữ Shift để chạy
const RUN_STAMINA := 16.0      # thể lực tiêu hao mỗi giây khi chạy
const DASH_DIST := 60.0
const DASH_TIME := 0.15
const DASH_IFRAMES := 0.1
const DASH_COST := 25.0
const PARRY_WINDOW := 0.2
const PARRY_WHIFF_RECOVERY := 0.25
const BLOCK_REDUCTION := 0.7
const Q_COOLDOWN := 5.0
const E_COOLDOWN := 8.0
const LANTERN_RADIUS := 72.0   # ~4.5 ô tile
const HURT_STUN := 0.22
const PERFECT_DASH_WINDOW := 0.2

var max_hp := 100.0
var move_mult := 1.0          # cốt truyện: chậm dần (Prologue, cảnh phản bội)
var input_locked := false     # cốt truyện: khoá điều khiển trong cắt cảnh
var hp := 100.0
var max_stamina := 100.0
var stamina := 100.0

var state: S = S.IDLE
var phase: Phase = Phase.NONE
var can_cancel := false
var combo := 0                 # 0..2
var combo_reset_timer := 0.0
var attack_buffered := false
var state_timer := 0.0
var dash_dir := Vector2.RIGHT
var iframe_timer := 0.0
var dash_started_at := -10.0
var parry_started_at := -10.0
var parry_success := false
var stamina_regen_delay := 0.0
var q_cd := 0.0
var e_cd := 0.0
var facing := Vector2.RIGHT
var running := false
var run_locked := false
var dust: CPUParticles2D
## Thời điểm (ms) Kael bắt đầu đứng yên; -1 khi đang di chuyển/hành động
var idle_since := -1
var _a8_dir := "s"

var aim := Vector2.RIGHT
## Ngắm theo chuột: tắt theo yêu cầu (mọi đòn đánh theo hướng Kael đang quay). Chuột vẫn bấm để đánh/đỡ.
var use_mouse := false
var hurt_flash := 0.0
var knockback := Vector2.ZERO
var swing_vis := 0.0
var walk_t := 0.0
var _hit_this_swing: Array = []
var _skill_pending := ""
var vault_target := Vector2.ZERO
var vault_from := Vector2.ZERO

var anim: AnimationPlayer
var hitbox: Area2D
var hitbox_shape: CollisionPolygon2D
var hurtbox: Area2D
var lantern: Node2D
var lantern_area: Area2D
var sprite: AnimatedSprite2D
var overlay: Node2D


func _ready() -> void:
	add_to_group("player")
	collision_layer = L.PLAYER_BODY
	collision_mask = L.WORLD
	var cs := CollisionShape2D.new()
	var c := CircleShape2D.new()
	c.radius = 5
	cs.shape = c
	cs.position = Vector2(0, -3)
	add_child(cs)

	# Hurtbox
	hurtbox = Area2D.new()
	hurtbox.name = "Hurtbox"
	hurtbox.collision_layer = L.PLAYER_HURTBOX
	hurtbox.collision_mask = 0
	hurtbox.monitoring = false
	var hs := CollisionShape2D.new()
	var hc := CircleShape2D.new()
	hc.radius = 8
	hs.shape = hc
	hs.position = Vector2(0, -12)
	hurtbox.add_child(hs)
	add_child(hurtbox)

	# Hitbox hình quạt phía trước
	hitbox = Area2D.new()
	hitbox.name = "Hitbox"
	hitbox.collision_layer = 0
	hitbox.collision_mask = L.ENEMY_HURTBOX | L.BREAKABLE
	hitbox.monitorable = false
	hitbox.monitoring = false
	hitbox.position = Vector2(0, -10)
	hitbox_shape = CollisionPolygon2D.new()
	var pts := PackedVector2Array([Vector2.ZERO])
	for i in range(7):
		var a := deg_to_rad(-65 + i * 130.0 / 6.0)
		pts.append(Vector2(cos(a), sin(a)) * 30.0)
	hitbox_shape.polygon = pts
	hitbox.add_child(hitbox_shape)
	add_child(hitbox)

	# Đèn lồng (PointLight2D) + vùng sáng LightSource
	lantern = LIGHT.new()
	lantern.radius = LANTERN_RADIUS
	lantern.color = Color(1.0, 0.82, 0.55)
	lantern.base_energy = 1.25
	lantern.flicker = 0.06
	lantern.position = Vector2(0, -14)
	add_child(lantern)
	lantern_area = Area2D.new()
	lantern_area.name = "LanternLight"
	lantern_area.collision_layer = L.LIGHT_SOURCE
	lantern_area.collision_mask = 0
	lantern_area.monitoring = false
	var ls := CollisionShape2D.new()
	var lc := CircleShape2D.new()
	lc.radius = LANTERN_RADIUS * 0.85
	ls.shape = lc
	lantern_area.add_child(ls)
	lantern_area.position = Vector2(0, -14)
	add_child(lantern_area)

	_build_animations()

	# Sprite Kael (cắt từ sprite sheet 24 frame)
	sprite = SU.make_sprite("res://assets/kael", {
		"idle_down": [[1, 25], 1.6, true],
		"idle_up": [[2, 26], 1.6, true],
		"idle_side": [[4, 27], 1.6, true],
		"walk_down": [[28, 29, 30, 31], 8, true],
		"walk_up": [[32, 33, 34, 35], 8, true],
		"walk_side": [[36, 37, 38, 39], 8, true],
		"run_down": [[28, 29, 30, 31], 12, true],
		"run_up": [[32, 33, 34, 35], 12, true],
		"run_side": [[42, 43, 44, 45], 10, true],
		"attack": [[7, 8, 9, 10, 11, 12], 1, false],
		"attack_down": [[19, 7], 1, false],
		"attack_up": [[40], 1, false],
		"dash": [[18, 16, 17], 14, false],
		"block_down": [[19], 1, true],
		"block_up": [[40], 1, true],
		"block_side": [[41], 1, true],
		"parry_down": [[19], 1, true],
		"parry_up": [[40], 1, true],
		"parry_side": [[22], 1, true],
		"skill_q": [[20, 21], 1, false],
		"skill_e": [[23, 24], 1, false],
		"vault": [[15], 1, true],
		"hurt": [[13], 1, true],
	}, Vector2(-23, -38))
	A8.attach(sprite, "kael", A8.IDLE_FPS, A8.WALK_FPS, true)
	add_child(sprite)
	# bụi dưới chân khi chạy
	dust = CPUParticles2D.new()
	dust.emitting = false
	dust.amount = 10
	dust.lifetime = 0.45
	dust.position = Vector2(0, 0)
	dust.direction = Vector2(0, -1)
	dust.spread = 70.0
	dust.gravity = Vector2(0, 20)
	dust.initial_velocity_min = 8.0
	dust.initial_velocity_max = 18.0
	dust.scale_amount_min = 1.0
	dust.scale_amount_max = 2.0
	var dg := Gradient.new()
	dg.set_color(0, Color(0.78, 0.66, 0.5, 0.8))
	dg.set_color(1, Color(0.78, 0.66, 0.5, 0.0))
	dust.color_ramp = dg
	dust.show_behind_parent = true
	add_child(dust)
	overlay = Node2D.new()
	overlay.z_index = 1
	overlay.draw.connect(_draw_overlay)
	add_child(overlay)

	var cam := Camera2D.new()
	var WD := preload("res://scripts/world_data.gd")
	cam.limit_left = int(WD.GRID_ORIGIN.x)
	cam.limit_top = int(WD.GRID_ORIGIN.y)
	cam.limit_right = int(WD.GRID_ORIGIN.x + WD.GRID_SIZE.x * WD.CELL)
	cam.limit_bottom = int(WD.GRID_ORIGIN.y + WD.GRID_SIZE.y * WD.CELL)
	cam.position_smoothing_enabled = true
	cam.position_smoothing_speed = 8.0
	add_child(cam)


# ------------------------------------------------------------ AnimationPlayer
func _build_animations() -> void:
	anim = AnimationPlayer.new()
	anim.name = "AnimationPlayer"
	anim.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS
	add_child(anim)
	anim.root_node = NodePath("..")
	var lib := AnimationLibrary.new()
	# [startup, active, recovery]
	var timings := [[0.10, 0.08, 0.20], [0.10, 0.08, 0.20], [0.13, 0.10, 0.28]]
	for i in range(3):
		var tm: Array = timings[i]
		var a := Animation.new()
		a.length = tm[0] + tm[1] + tm[2]
		var tr := a.add_track(Animation.TYPE_METHOD)
		a.track_set_path(tr, NodePath("."))
		a.track_insert_key(tr, 0.0, {"method": "_on_phase_startup", "args": []})
		a.track_insert_key(tr, tm[0], {"method": "_on_phase_active", "args": []})
		a.track_insert_key(tr, tm[0] + tm[1], {"method": "_on_phase_recovery", "args": []})
		a.track_insert_key(tr, a.length, {"method": "_on_attack_end", "args": []})
		lib.add_animation("attack_%d" % (i + 1), a)
	anim.add_animation_library("", lib)


func _on_phase_startup() -> void:
	phase = Phase.STARTUP
	can_cancel = true    # Startup: cho phép ngắt bằng Dash/Parry
	_hit_this_swing.clear()


func _on_phase_active() -> void:
	phase = Phase.ACTIVE
	can_cancel = false   # Active: khoá ngắt đòn
	hitbox.rotation = aim.angle()
	hitbox.set_deferred("monitoring", true)
	swing_vis = 0.18
	velocity = aim * 40.0
	_poll_hitbox()


func _on_phase_recovery() -> void:
	_poll_hitbox()
	phase = Phase.RECOVERY
	hitbox.set_deferred("monitoring", false)
	can_cancel = true    # Recovery: mở cửa sổ ngắt đòn
	if attack_buffered:
		attack_buffered = false
		_try_attack()


func _on_attack_end() -> void:
	if state == S.ATTACK:
		_set_state(S.IDLE)
		combo_reset_timer = 0.25


# ------------------------------------------------------------ vòng lặp
func _physics_process(delta: float) -> void:
	_tick_timers(delta)
	_update_aim()
	if state == S.DEAD:
		velocity = Vector2.ZERO
		_update_sprite()
		return
	if state == S.VAULT:
		_process_vault(delta)
		return
	if seated:
		_seated_tick(delta)
		return
	_handle_input()
	_process_state(delta)
	if knockback.length() > 1.0:
		velocity += knockback
		knockback = knockback.move_toward(Vector2.ZERO, 900 * delta)
	move_and_slide()
	if state == S.ATTACK and phase == Phase.ACTIVE:
		_poll_hitbox()
	_regen(delta)
	_update_sprite()


func _tick_timers(delta: float) -> void:
	state_timer -= delta
	iframe_timer = max(0.0, iframe_timer - delta)
	q_cd = max(0.0, q_cd - delta)
	e_cd = max(0.0, e_cd - delta)
	hurt_flash = max(0.0, hurt_flash - delta)
	swing_vis = max(0.0, swing_vis - delta)
	stamina_regen_delay = max(0.0, stamina_regen_delay - delta)
	if combo_reset_timer > 0.0:
		combo_reset_timer -= delta
		if combo_reset_timer <= 0.0 and state != S.ATTACK:
			combo = 0


func _update_aim() -> void:
	var mv := _move_input()
	if mv != Vector2.ZERO:
		facing = mv.normalized()
	if use_mouse:
		var m := get_global_mouse_position() - global_position + Vector2(0, 8)
		if m.length() > 4:
			aim = m.normalized()
	else:
		aim = facing


func _move_input() -> Vector2:
	if input_locked:
		return Vector2.ZERO
	return Input.get_vector("move_left", "move_right", "move_up", "move_down")


func _handle_input() -> void:
	if get_tree().paused or GS.hud == null or GS.hud.is_busy() or GS.hud.recently_closed() or input_locked:
		return
	if Input.is_action_just_pressed("interact"):
		_try_interact()
	if Input.is_action_just_pressed("dash"):
		_try_dash()
	if Input.is_action_just_pressed("block"):
		_try_parry()
	if Input.is_action_just_pressed("skill_q"):
		_try_skill("q")
	if Input.is_action_just_pressed("skill_e"):
		_try_skill("e")
	for i in range(4):
		if Input.is_action_just_pressed("item_%d" % (i + 1)):
			use_item(GS.ITEM_IDS[i])
	if Input.is_action_just_pressed("attack"):
		if state == S.ATTACK and phase == Phase.ACTIVE:
			attack_buffered = true
		elif state == S.ATTACK and phase == Phase.STARTUP:
			pass
		else:
			_try_attack()


## Có được phép chuyển sang trạng thái mới (theo ưu tiên + cửa sổ ngắt) không
func _can_enter(new_state: S) -> bool:
	match state:
		S.DEAD, S.VAULT, S.HURT:
			return false
		S.IDLE:
			return true
		S.DASH:
			return false   # chỉ về Idle khi kết thúc lướt
		S.PARRY, S.PARRY_RECOVERY, S.BLOCK:
			# Đỡ trượt: khựng, không ngắt được. Đỡ trúng: chuyển ngay sang IDLE (xem _parry_success)
			return false
		S.SKILL:
			return new_state in [S.DASH, S.PARRY] and phase != Phase.ACTIVE
		S.ATTACK:
			if new_state in [S.DASH, S.PARRY]:
				return can_cancel                       # Startup hoặc Recovery
			if new_state == S.SKILL:
				return phase == Phase.RECOVERY or phase == Phase.STARTUP
			if new_state == S.ATTACK:
				return phase == Phase.RECOVERY
	return false


func _set_state(s: S) -> void:
	if state == S.ATTACK and s != S.ATTACK:
		anim.stop()
		hitbox.set_deferred("monitoring", false)
		phase = Phase.NONE
		can_cancel = false
		attack_buffered = false
	state = s
	if s == S.IDLE:
		phase = Phase.NONE
		can_cancel = true


var weapon_unlocked := true
var lying := false


func _try_attack() -> void:
	if lying:
		return
	if not weapon_unlocked:
		if GS.hud != null:
			GS.hud.toast("Chưa có vũ khí — hãy kiểm tra đồ trên ghế đẩu cạnh giường.")
		return
	if not _can_enter(S.ATTACK):
		return
	if state == S.ATTACK:
		combo = (combo + 1) % 3
	elif combo_reset_timer <= 0.0:
		combo = 0
	else:
		combo = (combo + 1) % 3
	combo_reset_timer = 0.0
	anim.stop()
	_set_state(S.ATTACK)
	anim.play("attack_%d" % (combo + 1))
	anim.seek(0.0, true)


func _try_dash() -> void:
	if lying or stamina < DASH_COST or not _can_enter(S.DASH):
		return
	_set_state(S.DASH)
	stamina -= DASH_COST
	stamina_regen_delay = 0.4
	var mv := _move_input()
	dash_dir = mv.normalized() if mv != Vector2.ZERO else aim
	state_timer = DASH_TIME
	iframe_timer = DASH_IFRAMES
	dash_started_at = _now()


func _try_parry() -> void:
	if lying or not weapon_unlocked or not _can_enter(S.PARRY):
		return
	_set_state(S.PARRY)
	parry_started_at = _now()
	parry_success = false
	state_timer = PARRY_WINDOW


var skills_unlocked := true


func _try_skill(which: String) -> void:
	if not skills_unlocked:
		return
	if which == "q" and q_cd > 0.0:
		return
	if which == "e" and e_cd > 0.0:
		return
	if not _can_enter(S.SKILL):
		return
	_set_state(S.SKILL)
	_skill_pending = which
	phase = Phase.STARTUP
	state_timer = 0.3


func _process_state(delta: float) -> void:
	if lying:
		velocity = Vector2.ZERO
		running = false
		return
	var mv := _move_input()
	match state:
		S.IDLE:
			# chạy: giữ Shift, tốn thể lực; cạn thì phải hồi tới 25 mới chạy lại được
			if stamina <= 1.0:
				run_locked = true
			elif stamina >= 25.0:
				run_locked = false
			running = mv != Vector2.ZERO and Input.is_physical_key_pressed(KEY_SHIFT) and not run_locked
			if running:
				stamina = maxf(0.0, stamina - RUN_STAMINA * delta)
				stamina_regen_delay = maxf(stamina_regen_delay, 0.4)
			velocity = mv * (RUN_SPEED if running else SPEED) * move_mult
			if mv != Vector2.ZERO:
				walk_t += delta * 10.0
		S.ATTACK:
			# khoá di chuyển thường; chỉ trượt nhẹ theo đà chém
			velocity = velocity.move_toward(Vector2.ZERO, 600 * delta)
		S.SKILL:
			velocity = Vector2.ZERO
			if phase == Phase.STARTUP and state_timer <= 0.22:
				phase = Phase.ACTIVE
				_cast_skill(_skill_pending)
				phase = Phase.RECOVERY
			if state_timer <= 0.0:
				_set_state(S.IDLE)
		S.DASH:
			velocity = dash_dir * (DASH_DIST / DASH_TIME)
			if state_timer <= 0.0:
				velocity = dash_dir * 20.0
				_set_state(S.IDLE)
		S.PARRY:
			velocity = Vector2.ZERO
			if state_timer <= 0.0:
				if Input.is_action_pressed("block"):
					_set_state(S.BLOCK)
				else:
					_whiff()
		S.BLOCK:
			velocity = mv * SPEED * 0.35
			stamina_regen_delay = max(stamina_regen_delay, 0.1)
			if not Input.is_action_pressed("block"):
				_set_state(S.IDLE)
		S.PARRY_RECOVERY:
			velocity = Vector2.ZERO
			if state_timer <= 0.0:
				_set_state(S.IDLE)
		S.HURT:
			velocity = Vector2.ZERO
			if state_timer <= 0.0:
				_set_state(S.IDLE)


func _whiff() -> void:
	_set_state(S.PARRY_RECOVERY)
	state_timer = PARRY_WHIFF_RECOVERY


func _regen(delta: float) -> void:
	if stamina_regen_delay <= 0.0:
		var charm := 1.0
		if SaveManager.has_item("item_fisher_charm") and GS.main and GS.main.overworld and GS.main.overworld.bio(global_position + Vector2(0, 40)) in [preload("res://scripts/world_data.gd").SAND, preload("res://scripts/world_data.gd").SEA]:
			charm = 1.1
		stamina = min(max_stamina, stamina + 22.0 * delta * (2.0 if stamina_boost_t > 0.0 else 1.0) * charm)
	_item_timers(delta)


# ------------------------------------------------------------ vật phẩm (phím 1-4)
var holy_t := 0.0
var stamina_boost_t := 0.0
var oil_t := 0.0
var last_item_used := ""
var hp_before_item := 0.0
var last_item_time := 0


func use_item(id: String) -> bool:
	if state == S.DEAD or int(GS.items.get(id, 0)) <= 0:
		if state != S.DEAD:
			FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "Hết " + GS.ITEMS[id]["name"], Color(0.8, 0.8, 0.8))
		return false
	hp_before_item = hp
	match id:
		"potion":
			if hp >= max_hp:
				FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "Máu đã đầy", Color(0.8, 0.8, 0.8))
				return false
			hp = minf(max_hp, hp + 40.0)
			FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "+40", Color(0.5, 1, 0.5))
		"stamina":
			stamina = max_stamina
			stamina_boost_t = 10.0
			run_locked = false
			FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "Thể lực!", Color(0.7, 1, 0.4))
		"oil":
			oil_t = 30.0
			lantern.scale = Vector2(1.5, 1.5)
			lantern_area.scale = Vector2(1.5, 1.5)
			FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "Đèn sáng rực", Color(1, 0.85, 0.5))
		"holy":
			holy_t = 5.0
			FX.spawn_text(get_parent(), global_position + Vector2(0, -30), "Nước Thánh!", Color(0.6, 0.9, 1))
	GS.items[id] = int(GS.items[id]) - 1
	last_item_used = id
	last_item_time = Time.get_ticks_msec()
	GS.inventory_changed.emit()
	return true


func _item_timers(delta: float) -> void:
	stamina_boost_t = maxf(0.0, stamina_boost_t - delta)
	if holy_t > 0.0:
		holy_t -= delta
	if oil_t > 0.0:
		oil_t -= delta
		if oil_t <= 0.0:
			lantern.scale = Vector2.ONE
			lantern_area.scale = Vector2.ONE


# ------------------------------------------------------------ tấn công
func sword_damage() -> float:
	var d := 12.0 + GS.sword_level * 5.0
	if SaveManager.has_item("item_flagship_broken_sword"):
		d += 4.0
	if combo == 2:
		d *= 1.6
	return d


func _poll_hitbox() -> void:
	if not hitbox.monitoring:
		return
	for a in hitbox.get_overlapping_areas():
		var e = a.get_meta("owner_entity", null)
		if e == null or not is_instance_valid(e) or e in _hit_this_swing:
			continue
		_hit_this_swing.append(e)
		var dmg := sword_damage()
		if GS.bone_sword and e.is_night_creature:
			dmg += 8.0
		if e.take_damage(dmg, global_position, "physical"):
			stamina = min(max_stamina, stamina + 5.0)   # hồi nhẹ thể lực khi đánh trúng
			if combo == 2:
				e.apply_knockback((e.global_position - global_position).normalized() * 160.0)


func _cast_skill(which: String) -> void:
	if which == "q":
		q_cd = Q_COOLDOWN
		var w: Node2D = WAVE.new()
		w.position = global_position + Vector2(0, -6) + aim * 10
		w.direction = aim
		w.damage = 20.0 + GS.sword_level * 3.0 + GS.wave_level * 8.0
		w.fire = not GS.is_night
		w.night_trail = GS.darkness() > 0.4
		w.trail_life = 3.0 + GS.wave_level * 1.5
		get_parent().add_child(w)
	else:
		e_cd = E_COOLDOWN
		var s: Node2D = SEAL.new()
		s.position = global_position + Vector2(0, -6) + aim * 8
		s.direction = aim
		s.root_time = 2.5 + GS.seal_level * 1.0
		get_parent().add_child(s)


# ------------------------------------------------------------ nhận đòn
## Gọi bởi hitbox của quái. Trả về true nếu đòn đánh "được tính" (kể cả bị đỡ)
func take_hit(amount: float, attacker: Node) -> bool:
	if state == S.DEAD or state == S.VAULT:
		return false
	var now := _now()
	# Dash: i-frames + Perfect Dash
	if iframe_timer > 0.0:
		if now - dash_started_at <= PERFECT_DASH_WINDOW:
			_perfect_dash()
		return false
	# Parry trong 0.2s
	if state == S.PARRY and now - parry_started_at <= PARRY_WINDOW:
		_parry_success_on(attacker)
		return true
	if state == S.BLOCK:
		amount *= (1.0 - BLOCK_REDUCTION)
		stamina = max(0.0, stamina - 8.0)
		FX.spawn_text(get_parent(), global_position + Vector2(0, -20), "Đỡ", Color(0.7, 0.85, 1))
		if attacker != null and is_instance_valid(attacker):
			knockback = (global_position - attacker.global_position).normalized() * 60.0
		_apply_damage(amount, false)
		return true
	_apply_damage(amount, true)
	if attacker != null and is_instance_valid(attacker):
		knockback = (global_position - attacker.global_position).normalized() * 140.0
	return true


func _apply_damage(amount: float, stagger: bool) -> void:
	seated = false
	if GS.god_mode or holy_t > 0.0:
		FX.spawn_text(get_parent(), global_position + Vector2(0, -22), "0", Color(0.6, 0.9, 1))
		return
	hp -= amount
	hurt_flash = 0.2
	FX.spawn_text(get_parent(), global_position + Vector2(0, -22), str(int(round(amount))), Color(1, 0.35, 0.3))
	if hp <= 0.0:
		_die()
	elif stagger:
		_set_state(S.HURT)   # ưu tiên cao nhất: ngắt mọi trạng thái
		state_timer = HURT_STUN


func _perfect_dash() -> void:
	if Engine.time_scale < 1.0:
		return
	stamina = min(max_stamina, stamina + 30.0)
	FX.spawn_text(get_parent(), global_position + Vector2(0, -24), "NÉ HOÀN HẢO!", Color(0.7, 0.6, 1))
	Engine.time_scale = 0.3
	get_tree().create_timer(1.0, true, false, true).timeout.connect(func(): Engine.time_scale = 1.0)


func _parry_success_on(attacker: Node) -> void:
	parry_success = true
	iframe_timer = 0.15
	if GS.is_night:
		var heal := max_hp * 0.15
		hp = min(max_hp, hp + heal)
		FX.spawn_text(get_parent(), global_position + Vector2(0, -24), "PARRY +%d HP" % int(heal), Color(0.5, 1, 0.6))
	else:
		FX.spawn_text(get_parent(), global_position + Vector2(0, -24), "PARRY!", Color(1, 0.95, 0.5))
		FX.spawn_ring(get_parent(), global_position + Vector2(0, -6), 40.0, Color(1, 0.95, 0.6))
		for e in get_tree().get_nodes_in_group("enemies"):
			if is_instance_valid(e) and e.global_position.distance_to(global_position) < 44.0:
				e.take_damage(18.0 + GS.sword_level * 3.0, global_position, "light")
	if attacker != null and is_instance_valid(attacker) and attacker.has_method("stagger"):
		attacker.stagger(0.8)
	# Đỡ trúng: mở khoá ngay Attack/Dash để phản công
	_set_state(S.IDLE)


func _die() -> void:
	hp = 0.0
	_set_state(S.DEAD)
	if GS.is_night:
		GS.deaths_this_night += 1
	var story = GS.main.story if GS.main and "story" in GS.main else null
	GS.hud.toast(story.death_text() if story else "Gục ngã...")
	await get_tree().create_timer(2.0).timeout
	if story:
		story.respawn_player()
	else:
		global_position = preload("res://scripts/world.gd").KAEL_HOME
	knockback = Vector2.ZERO
	hp = max_hp
	stamina = max_stamina
	_set_state(S.IDLE)


func vault_to(target: Vector2) -> void:
	if state != S.IDLE:
		return
	_set_state(S.VAULT)
	vault_from = global_position
	vault_target = target
	state_timer = 0.4
	collision_mask = 0


func _process_vault(delta: float) -> void:
	var t := 1.0 - clampf(state_timer / 0.4, 0.0, 1.0)
	global_position = vault_from.lerp(vault_target, t)
	_update_sprite()
	if state_timer <= 0.0:
		global_position = vault_target
		collision_mask = L.WORLD
		_set_state(S.IDLE)
	if delta < 0:
		pass


func _try_interact() -> void:
	if state != S.IDLE:
		return
	var it = nearest_interactable()
	if it != null:
		it.interact()


func nearest_interactable() -> Node:
	var best: Node = null
	var bd := 1e9
	for n in get_tree().get_nodes_in_group("interactable"):
		if not n.is_visible_in_tree() and not (n.has_method("always_interactable") and n.always_interactable()):
			continue
		if n.interact_text() == "":
			continue
		var d: float = n.global_position.distance_to(global_position)
		if d < n.reach and d < bd:
			bd = d
			best = n
	return best


func is_dead() -> bool:
	return state == S.DEAD


func _now() -> float:
	return Time.get_ticks_msec() / 1000.0


# ------------------------------------------------------------ vẽ
func _set_frame(anim_name: String, sheet_frame: int) -> void:
	var idx := 0
	var sf := sprite.sprite_frames
	for i in range(sf.get_frame_count(anim_name)):
		if sf.get_frame_texture(anim_name, i).resource_path.ends_with("f%02d.png" % sheet_frame):
			idx = i
	sprite.animation = anim_name
	sprite.stop()
	sprite.frame = idx


## Đứng yên = dáng chuẩn: đứng thẳng, nhìn ra trước mặt (thở nhẹ 1px). Hướng đánh vẫn giữ theo hướng đi cuối.
func _update_idle_sprite(_look: Vector2) -> void:
	sprite.flip_h = false
	SU.play(sprite, "idle_down")


## 8 hướng -> bộ frame: lên & chéo lên = "up" (lưng, lật theo x), chéo xuống & ngang = "side", xuống thẳng = "down"
func _dir_name(v: Vector2) -> String:
	var n := v.normalized()
	if n.y < -0.38:
		return "up"
	if n.y > 0.38 and abs(n.x) < 0.38:
		return "down"
	return "side"


func _update_sprite() -> void:
	var side: bool = abs(aim.x) >= abs(aim.y) * 0.8
	var moving := velocity.length() > 5.0
	# Đi lại: hướng sprite theo hướng di chuyển (không theo chuột), tránh "đi giật lùi"
	var look := facing if (moving or not use_mouse) else aim
	if state in [S.ATTACK, S.SKILL, S.DASH, S.PARRY, S.BLOCK, S.PARRY_RECOVERY]:
		sprite.flip_h = (dash_dir.x if state == S.DASH else aim.x) < 0.0
	elif abs(look.x) > 0.1:
		sprite.flip_h = look.x < 0.0
	if state != S.IDLE:
		idle_since = -1
	A8.legacy(sprite)
	match state:
		S.ATTACK:
			var k := 0
			if phase == Phase.ACTIVE:
				k = 1
			elif phase == Phase.RECOVERY:
				k = 2
			match _dir_name(aim):
				"up":
					# chém lên: quay lưng, giơ kiếm (f40); vệt chém vẽ theo hướng thật
					_set_frame("attack_up", 40)
				"down":
					# chém xuống: giơ kiếm (f19) rồi bổ xuống (f07)
					_set_frame("attack_down", 19 if k == 0 else 7)
				_:
					var fr: Array = ATTACK_FRAMES[combo]
					_set_frame("attack", fr[k])
		S.SKILL:
			var nm := "skill_q" if _skill_pending == "q" else "skill_e"
			_set_frame(nm, (20 if _skill_pending == "q" else 23) if phase == Phase.STARTUP else (21 if _skill_pending == "q" else 24))
		S.DASH:
			if iframe_timer > 0.0:
				_set_frame("dash", 18)
			else:
				_set_frame("dash", 16)
		S.PARRY:
			SU.play(sprite, "parry_" + _dir_name(aim))
		S.BLOCK, S.PARRY_RECOVERY:
			SU.play(sprite, "block_" + _dir_name(aim))
		S.VAULT:
			SU.play(sprite, "vault")
		S.HURT, S.DEAD:
			SU.play(sprite, "hurt")
		_:
			if A8.has(sprite):
				# 8 hướng x 12 frame: hướng lấy theo vận tốc khi đang đi -> không bao giờ đi lùi
				if moving:
					_a8_dir = A8.dir8(velocity, _a8_dir)
				A8.play(sprite, moving, _a8_dir, 1.5 if running else 1.0, running)
			elif moving:
				idle_since = -1
				SU.play(sprite, ("run_" if running else "walk_") + _dir_name(look))
			else:
				_update_idle_sprite(look)
	if side:
		pass
	var hop := 0.0
	if state == S.VAULT:
		var t := 1.0 - clampf(state_timer / 0.4, 0.0, 1.0)
		hop = -sin(t * PI) * 14.0
	if dust != null:
		dust.emitting = running and state == S.IDLE and moving and not lying
	sprite.position = Vector2(-10.0, 4.0) if lying else Vector2(0.0, hop + (-2.0 if seated else 0.0))
	sprite.scale = Vector2(1.03, 0.88) if seated else Vector2.ONE
	var m := Color(1, 1, 1, 0.6 if iframe_timer > 0.0 else 1.0)
	if hurt_flash > 0.0:
		m = Color(3, 3, 3, 1)
	if holy_t > 0.0 and fmod(holy_t, 0.3) < 0.15:
		m = Color(0.75, 0.95, 1.25)
	if state == S.DEAD:
		m = Color(0.5, 0.5, 0.5, 0.8)
	sprite.modulate = m
	sprite.rotation = (-PI / 2.0) if lying else (PI / 2.0 if state == S.DEAD else 0.0)
	queue_redraw()
	overlay.queue_redraw()


func _draw() -> void:
	SU.draw_char_shadow(self, sprite, GS.sun_shadow_params())


func _draw_overlay() -> void:
	var center := Vector2(0, -14)
	if swing_vis > 0.0:
		var a0 := aim.angle()
		var spread := 1.15
		var c := Color(1, 1, 0.85, swing_vis / 0.18 * 0.8)
		if combo == 2:
			c = Color(1, 0.8, 0.4, swing_vis / 0.18)
		overlay.draw_arc(center, 24, a0 - spread, a0 + spread, 12, c, 2)
	if state == S.PARRY:
		overlay.draw_arc(center, 14, 0, TAU, 16, Color(1, 0.95, 0.6, 0.8), 1)


# ------------------------------------------------------------ ngồi ghế
var seated := false


func sit_on(p: Vector2) -> void:
	if state != S.IDLE:
		return
	seated = true
	global_position = p
	velocity = Vector2.ZERO
	facing = Vector2.DOWN
	aim = facing
	GS.hud.toast("Ngồi nghỉ... (di chuyển để đứng dậy)")


func stand_up() -> void:
	seated = false


func _seated_tick(delta: float) -> void:
	velocity = Vector2.ZERO
	var busy: bool = get_tree().paused or GS.hud == null or GS.hud.is_busy()
	if not busy and (_move_input() != Vector2.ZERO or Input.is_action_just_pressed("attack") \
			or Input.is_action_just_pressed("dash") or Input.is_action_just_pressed("interact")):
		stand_up()
		return
	stamina = minf(max_stamina, stamina + 60.0 * delta)
	hp = minf(max_hp, hp + 1.5 * delta)
	_item_timers(delta)
	_update_sprite()
