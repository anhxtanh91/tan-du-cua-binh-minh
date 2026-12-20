extends Node
## Trạng thái toàn cục: đồng hồ ngày/đêm, túi đồ, nhiệm vụ, mục tiêu chơi thử.

signal hour_changed(hour: int)
signal phase_changed(is_night: bool)
signal inventory_changed
signal objectives_changed
signal toast(text: String)

## 12 phút thực = 24 giờ trong game  ->  1 giây thực = 2 phút trong game.
const GAME_MIN_PER_SEC := 1440.0 / 720.0

var minutes := 7.0 * 60.0
var day := 1
var time_speed := 1.0
var is_night := false

# Túi đồ
var crystals := 0        # Mảnh Pha Lê (quái ngày)
var ash := 0             # Tro Hư Không (quái đêm)
var crown_shards := 0    # Mảnh vương miện Ma Vương (mini-boss)

# Vật phẩm dùng nhanh (phím 1-4)
const ITEM_IDS := ["potion", "stamina", "oil", "holy"]
const ITEMS := {
	"potion": {"name": "Bình Hồi Máu", "desc": "Hồi 40 máu", "price": 2},
	"stamina": {"name": "Bình Thể Lực", "desc": "Đầy thể lực, hồi nhanh gấp đôi trong 10 giây", "price": 1},
	"oil": {"name": "Dầu Đèn", "desc": "Đèn lồng sáng rộng gấp rưỡi trong 30 giây (lộ Bóng Ma từ xa)", "price": 2},
	"holy": {"name": "Nước Thánh", "desc": "Miễn mọi sát thương trong 5 giây", "price": 3},
}
var items := {"potion": 2, "stamina": 0, "oil": 0, "holy": 0}
var god_mode := false     # cheat 1905

# Nâng cấp
var sword_level := 0     # Garan ban ngày
var wave_level := 0      # Garan đêm: Nhát Chém Tàn Dư
var seal_level := 0      # Garan đêm: Ấn Chú Phong Ấn
var bone_sword := false  # phần thưởng nhiệm vụ phụ

# Nhiệm vụ phụ "Thép Từ Xương Đêm": 0 chưa nhận, 1 đã nhận, 2 hoàn thành
var quest_state := 0

# Mục tiêu chơi thử
var night_count := 0
var deaths_this_night := 0
var survived_night := false
var boss_defeated := false
var victory_shown := false

var ambient_override := Color(0, 0, 0, 0)   # cốt truyện/nội thất: ghi đè màu môi trường (a = 0: không ghi đè)
var main: Node = null
var player: Node = null
var hud: Node = null

const C_DAY := Color("#FFF8E7")
const C_DUSK := Color("#FF9E6D")
const C_TWILIGHT := Color("#2A2D43")
const C_NIGHT := Color("#141626")

# (giờ, màu) – nội suy tuyến tính giữa các mốc
const AMBIENT_KEYS := [
	[0.0, C_NIGHT],
	[5.0, C_NIGHT],
	[5.75, C_TWILIGHT],
	[6.25, C_DUSK],
	[7.0, C_DAY],
	[17.0, C_DAY],
	[17.75, C_DUSK],
	[18.25, C_TWILIGHT],
	[19.0, C_NIGHT],
	[24.0, C_NIGHT],
]


func _ready() -> void:
	_setup_input()
	is_night = _calc_night()


func _process(delta: float) -> void:
	# v1.04: tổng thời gian chơi (menu hiển thị, lưu cùng bản lưu)
	SaveManager.data["play_time"] = float(SaveManager.data.get("play_time", 0.0)) + delta
	var prev_hour := hour()
	minutes += delta * GAME_MIN_PER_SEC * time_speed
	if minutes >= 1440.0:
		minutes -= 1440.0
		day += 1
	var h := hour()
	if h != prev_hour:
		hour_changed.emit(h)
	var n := _calc_night()
	if n != is_night:
		is_night = n
		if n:
			night_count += 1
			deaths_this_night = 0
			toast.emit("Mặt trời lặn. Quái đêm bắt đầu lảng vảng ngoài rìa rừng...")
		else:
			toast.emit("Bình minh.")
		phase_changed.emit(n)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("journal") and hud and not hud.is_busy() and main and main.story:
		main.story.open_journal()
		return
	if event.is_action_pressed("debug_hour"):
		minutes += 60.0
		if minutes >= 1440.0:
			minutes -= 1440.0
			day += 1
		toast.emit("[Debug] +1 giờ -> " + time_string())
	elif event.is_action_pressed("debug_speed"):
		time_speed = 20.0 if time_speed == 1.0 else 1.0
		toast.emit("[Debug] Tốc độ thời gian x%d" % int(time_speed))


func _calc_night() -> bool:
	return minutes >= 18.0 * 60.0 or minutes < 6.0 * 60.0


func hour() -> int:
	return int(minutes / 60.0)


func hour_f() -> float:
	return minutes / 60.0


func time_string() -> String:
	return "%02d:%02d" % [int(minutes / 60.0), int(fmod(minutes, 60.0))]


## Giờ h nằm trong khoảng [a, b) (hỗ trợ vắt qua nửa đêm)
func in_hours(a: float, b: float) -> bool:
	var h := hour_f()
	if a <= b:
		return h >= a and h < b
	return h >= a or h < b


## Màu môi trường lấy từ gradient bạn gửi (daynightcycle-gradient-texture.tres):
## vị trí 0 = nửa đêm (xanh than), 0.5 = 06:00 / 18:00 (hồng hoàng hôn), 1 = giữa trưa (trắng).
const DAYNIGHT_GRADIENT := preload("res://assets/daynight/daynightcycle-gradient-texture.tres")


func cycle_value() -> float:
	return (1.0 - cos(hour_f() / 24.0 * TAU)) * 0.5


func ambient_color() -> Color:
	if ambient_override.a > 0.0:
		return Color(ambient_override.r, ambient_override.g, ambient_override.b, 1.0)
	return DAYNIGHT_GRADIENT.gradient.sample(cycle_value())


## 0 = ban ngày sáng hẳn, 1 = tối hẳn
func darkness() -> float:
	var g: Gradient = DAYNIGHT_GRADIENT.gradient
	var lo := g.sample(0.0).get_luminance()
	var hi := g.sample(1.0).get_luminance()
	return clampf(1.0 - (ambient_color().get_luminance() - lo) / (hi - lo), 0.0, 1.0)


## Thông số đổ bóng động theo thời gian trong ngày (mặt trời Đông -> Tây ban ngày, ánh trăng ban đêm).
## Trong phòng nội thất tự động thu gọn thành bóng tiếp đất dịu nhẹ.
func sun_shadow_params() -> Dictionary:
	if main != null and "story" in main and main.story != null and main.story.current_room != null:
		return {"skew": 0.0, "scale_y": 0.22, "alpha": 0.22, "color": Color(0.05, 0.04, 0.08, 0.22), "outdoor": false}
	var h := hour_f()
	if h >= 5.5 and h <= 18.5:
		var t := (h - 5.5) / 13.0                 # 0 = bình minh, 0.5 = giữa trưa, 1 = hoàng hôn
		var sun_arc := sin(t * PI)                # 0 ở chân trời, 1 ở đỉnh đầu
		var skew := lerpf(-1.25, 1.25, t)         # sáng bóng ngả Tây (-), chiều ngả Đông (+)
		var scale_y := lerpf(0.62, 0.26, sun_arc) # bóng dài sáng/chiều, ngắn giữa trưa
		var alpha := lerpf(0.20, 0.38, smoothstep(0.0, 0.25, sun_arc))
		var col := Color(0.08, 0.06, 0.14, alpha).lerp(Color(0.04, 0.05, 0.10, alpha), sun_arc)
		return {"skew": skew, "scale_y": scale_y, "alpha": alpha, "color": col, "outdoor": true}
	# Ban đêm: bóng ánh trăng dịu xanh tím
	var nh := fmod(h - 18.5 + 24.0, 24.0) / 11.0
	var moon_arc := sin(clampf(nh, 0.0, 1.0) * PI)
	var m_skew := lerpf(-0.75, 0.75, clampf(nh, 0.0, 1.0))
	var m_alpha := lerpf(0.14, 0.24, moon_arc)
	return {"skew": m_skew, "scale_y": lerpf(0.45, 0.28, moon_arc), "alpha": m_alpha,
		"color": Color(0.05, 0.04, 0.12, m_alpha), "outdoor": true}


func add_item(kind: String, n: int) -> void:
	if items.has(kind):
		items[kind] = int(items[kind]) + n
		inventory_changed.emit()
		return
	match kind:
		"crystal":
			crystals += n
		"ash":
			ash += n
		"crown":
			crown_shards += n
	inventory_changed.emit()


func check_victory() -> bool:
	return false


## Tua đồng hồ tới giờ h (ngủ/nghỉ): luôn tiến về phía trước
func skip_to_hour(h: float) -> void:
	var target := h * 60.0
	if target <= minutes:
		day += 1
	minutes = target
	var n := _calc_night()
	if n != is_night:
		is_night = n
		if n:
			night_count += 1
		phase_changed.emit(n)
	hour_changed.emit(hour())


func _setup_input() -> void:
	var map := {
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"move_up": [KEY_W, KEY_UP],
		"move_down": [KEY_S, KEY_DOWN],
		"attack": [KEY_J, "mouse_1"],
		"dash": [KEY_SPACE, KEY_K],
		"block": [KEY_L, "mouse_2"],
		"skill_q": [KEY_Q],
		"skill_e": [KEY_E],
		"item_1": [KEY_1, KEY_KP_1],
		"item_2": [KEY_2, KEY_KP_2],
		"item_3": [KEY_3, KEY_KP_3],
		"item_4": [KEY_4, KEY_KP_4],
		"interact": [KEY_F, KEY_ENTER],
		"ui_close": [KEY_ESCAPE],
		"debug_hour": [KEY_F5],
		"debug_speed": [KEY_T],
		"journal": [KEY_C, KEY_TAB],
		"menu_1": [KEY_1, KEY_KP_1],
		"menu_2": [KEY_2, KEY_KP_2],
		"menu_3": [KEY_3, KEY_KP_3],
		"menu_4": [KEY_4, KEY_KP_4],
		"menu_5": [KEY_5, KEY_KP_5],
	}
	for action in map:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		for code in map[action]:
			var ev: InputEvent
			if code is String:
				var mb := InputEventMouseButton.new()
				mb.button_index = MOUSE_BUTTON_LEFT if code == "mouse_1" else MOUSE_BUTTON_RIGHT
				ev = mb
			else:
				var k := InputEventKey.new()
				k.physical_keycode = code
				ev = k
			InputMap.action_add_event(action, ev)
