extends Node3D
## Quái/địch đơn giản dùng sheet anim8 (12 cột x 16 hàng, ô 64px) cho nhiệm vụ phụ Chương 1:
## toán cướp rừng của Vane, Bóng Ma Tinh Nhuệ ở nghĩa trang, quái Hư Không khi Rừng Dawnlight mục rữa.
## Đuổi theo Kael khi lại gần, gồng (đỏ lên) rồi chém; Kael né/đỡ/parry như với Quỷ Tro.

signal died

var host
var venom:=false
var display_name: String = ""
var sheet_path: String = "res://assets/anim8/ranger.png"
var tint: Color = Color.WHITE
var px: float = 0.035
var max_hp: float = 60.0
var dmg: float = 10.0
var speed: float = 2.6
var aggro: float = 7.5
var reach: float = 1.5
var windup_t: float = 0.45
var cd_base: float = 1.3
var home: Vector3 = Vector3.ZERO
var leash: float = 12.0
var bounds: Rect2 = Rect2(-12.0, -9.5, 24.0, 19.0)
var gold_drop: int = 6
var bar_color: Color = Color(0.95, 0.24, 0.28)
var glow: bool = false   # bóng ma: tự phát sáng mờ, nhìn thấy được trong đêm

var hp: float = 60.0
var dead: bool = false
var _dying: float = 0.0
var _spr: Sprite3D
var _bar: Dictionary = {}
var _atk_cd: float = 1.0
var _windup: float = 0.0
var _strike: float = 0.0
var _hurt: float = 0.0
var _anim: float = 0.0
var _dir: int = 0
var _label: Label3D


func setup(h) -> void:
	host = h
	hp = max_hp
	home = position
	_spr = Sprite3D.new()
	if sheet_path!="" and ResourceLoader.exists(sheet_path):
		_spr.texture = load(sheet_path)
	_spr.hframes = 12
	_spr.vframes = 16
	_spr.pixel_size = px
	_spr.offset = Vector2(0.0, 27.0)
	_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_spr.shaded = not glow
	_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	_spr.modulate = tint
	add_child(_spr)
	_bar = host._make_hp_bar_3d(self, 2.05, 0.95, bar_color)
	if display_name != "":
		_label = Label3D.new()
		_label.text = display_name
		_label.pixel_size = 0.006
		_label.font_size = 28
		_label.outline_size = 8
		_label.modulate = Color(1.0, 0.82, 0.70)
		_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		_label.no_depth_test = true
		_label.position = Vector3(0.0, 2.3, 0.0)
		add_child(_label)


func take_hit(amount: float) -> bool:
	if dead or _dying > 0.0:
		return false
	var pp: Vector3 = host._player.position
	var me: Vector3 = global_position
	if Vector2(pp.x - me.x, pp.z - me.z).length() > 2.9:
		return false
	hp -= amount
	_hurt = 0.2
	_windup = 0.0 if amount >= 20.0 else _windup  # đòn thứ 3 trong chuỗi làm khựng đòn đang gồng
	host._spawn_hit_burst_3d(me + Vector3(0.0, 0.9, 0.0), Color(1.45, 1.18, 0.68, 1.0), 2.1, Color(1.0, 0.80, 0.36), 10)
	if hp <= 0.0:
		_dying = 0.5
		(_bar["root"] as Node3D).visible = false
		if gold_drop > 0:
			SaveManager.add_gold(gold_drop)
	return true


func tick(delta: float) -> void:
	if dead:
		return
	if _dying > 0.0:
		_dying -= delta
		_spr.modulate.a = clampf(_dying / 0.5, 0.0, 1.0)
		_spr.position.y = (0.5 - _dying) * -0.4
		if _dying <= 0.0:
			dead = true
			visible = false
			died.emit()
		return
	var fill: MeshInstance3D = _bar["fill"]
	fill.scale.x = maxf(0.001, hp / max_hp)
	_hurt = maxf(0.0, _hurt - delta)
	var pp: Vector3 = host._player.position
	var me: Vector3 = global_position
	var to_p: Vector2 = Vector2(pp.x - me.x, pp.z - me.z)
	var dist: float = to_p.length()
	var col: Color = tint
	var moving: bool = false

	if _strike > 0.0:
		_strike -= delta
	elif _windup > 0.0:
		_windup -= delta
		col = Color(tint.r * 1.5, tint.g * 0.75, tint.b * 0.7)
		if _windup <= 0.0:
			_strike = 0.25
			var v2: Vector2 = to_p.normalized() if dist > 0.01 else Vector2(0.0, 1.0)
			host._spawn_slash_fx_3d(me, v2, host._slash_crimson_tex, Color(1.45, 0.70, 0.78, 1.0), 2.4, -34.0, 24.0, Color(1.0, 0.32, 0.36))
			if dist < reach + 0.75:
				_hit_player()
			_atk_cd = cd_base
	elif dist < aggro and Vector2(position.x - home.x, position.z - home.z).length() < leash:
		if dist > reach:
			var mv: Vector2 = to_p.normalized() * speed * delta
			position.x = clampf(position.x + mv.x, bounds.position.x, bounds.end.x)
			position.z = clampf(position.z + mv.y, bounds.position.y, bounds.end.y)
			_dir = host._vec_to_dir8(to_p)
			moving = true
		else:
			_dir = host._vec_to_dir8(to_p)
			_atk_cd -= delta
			if _atk_cd <= 0.0:
				_windup = windup_t
	else:
		# quay về chỗ đứng
		var back: Vector2 = Vector2(home.x - position.x, home.z - position.z)
		if back.length() > 0.3:
			var mv2: Vector2 = back.normalized() * speed * 0.6 * delta
			position.x += mv2.x
			position.z += mv2.y
			_dir = host._vec_to_dir8(back)
			moving = true
	_spr.modulate = Color(1.8, 0.7, 0.7) if _hurt > 0.0 else col
	_anim += delta * (20.0 if moving else 8.0)
	if sheet_path=="":
		_spr.position.y=.1*sin(_anim)
		_spr.scale.y=1+.09*sin(4*_anim)
	else:
		_spr.frame_coords = Vector2i(int(_anim) % 12, _dir + (8 if moving else 0))
	# không đứng chồng lên Kael
	if dist < 0.9 and dist > 0.01:
		var push: Vector2 = -to_p.normalized() * (0.9 - dist)
		position.x += push.x
		position.z += push.y


func _hit_player() -> void:
	if host._p_dash_t > 0.0:
		return
	var pp: Vector3 = host._player.position
	if host._p_parry_t > 0.0:
		host._play_sfx("clang", -1.0, 1.55)
		host._spawn_hit_burst_3d(pp + Vector3(0.0, 1.0, 0.0), Color(1.6, 1.48, 0.92, 1.0), 3.0, Color(1.0, 0.92, 0.52), 14)
		host._toast("PARRY HOÀN HẢO!")
		_windup = 0.0
		_atk_cd = cd_base + 0.6
		return
	var d: float = dmg
	if venom and host._side.sq("sq05")=="BURN": d*=.95
	if host.has_method("_side_damage_mult"):
		d *= host._side_damage_mult()
	if host._p_guarding:
		d *= 0.4
	host._p_hp = maxf(1.0, host._p_hp - d)
	host._p_hurt_t = 0.22
	host._shake(0.20, 0.18)
	host._spawn_hit_burst_3d(pp + Vector3(0.0, 0.95, 0.0), Color(1.4, 0.45, 0.45, 0.95), 1.8, Color(1.0, 0.30, 0.28), 8)
