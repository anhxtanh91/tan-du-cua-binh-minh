extends Control
## v1.03l: Menu game kiểu Octopath Traveler (người dùng gửi ảnh mẫu menu Octopath).
## Nền là bản đồ giấy da Aethelgard, cột thẻ mục bên trái có găng tay chỉ, khung giấy da viền vàng ở giữa,
## cột nhân vật bên phải (thời gian chơi, vàng, Kael), thanh gợi ý phím ở đáy.
## Mục: Bản đồ thế giới · Nhật ký · Vật phẩm · Lưu game · Tuỳ chọn · Thoát.

const W := 480.0
const H := 270.0
const TABS := [
	["map", "Bản đồ thế giới", "Xem lục địa Aethelgard và nơi Kael đang đứng."],
	["journal", "Nhật ký", "Nhiệm vụ chính, nhiệm vụ phụ và Codex đã ghi lại."],
	["items", "Vật phẩm", "Thuốc, đồ dùng và vật phẩm quan trọng đang mang theo."],
	["save", "Lưu game", "Lưu hoặc tải lại hành trình."],
	["options", "Tuỳ chọn", "Âm lượng, màn hình và giao diện."],
	["quit", "Thoát", "Rời khỏi hành trình."],
]
const OPT_PATH := "user://options.cfg"
const INK := Color(0.27, 0.16, 0.08)
const INK_SOFT := Color(0.42, 0.29, 0.17)
const GOLD := Color(0.95, 0.83, 0.55)
const GOLD_D := Color(0.62, 0.46, 0.22)
# vị trí trên ảnh bản đồ (tỉ lệ 0..1) của các vùng Kael có thể đứng ở Chương 1
const MAP_UV := {
	"village": Vector2(0.322, 0.190), "backroom": Vector2(0.322, 0.190), "church": Vector2(0.322, 0.190),
	"crypt": Vector2(0.322, 0.190), "garan_house": Vector2(0.322, 0.190),
	"woods": Vector2(0.262, 0.290), "grove": Vector2(0.200, 0.300), "well": Vector2(0.250, 0.330),
	"camp": Vector2(0.300, 0.310), "wagon": Vector2(0.345, 0.275), "cliff": Vector2(0.240, 0.235),
	"den": Vector2(0.215, 0.345),
}

var host: Node = null          # cảnh Peacehaven 3D (nếu có)
var hud: Node = null
var tab_i := 0
var focus := "tabs"            # "tabs" | "pane"
var row_i := 0
var rows: Array = []           # mỗi dòng: {text, desc, enabled, cb, adjust(optional), right(optional)}
var _t := 0.0
var _confirm := ""             # hỏi lại trước khi tải / thoát

var regional:=false
var map_tex: TextureRect
var pin: TextureRect
var pin_label: Label
var tab_bgs: Array = []
var tab_labels: Array = []
var hand: TextureRect
var pane: Control
var pane_title: Label
var row_box: VBoxContainer
var row_hl: ColorRect
var row_hand: TextureRect
var detail: Label
var desc_label: Label
var hint_label: Label
var time_label: Label
var gold_label: Label
var name_label: Label
var sub_label: Label
var region_label: Label
var bars := {}
var opts := {"volume": 80, "fullscreen": false, "minimap": true}


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	mouse_filter = Control.MOUSE_FILTER_STOP
	position = Vector2.ZERO
	size = Vector2(W, H)
	visible = false
	_build()
	_load_options()


# ------------------------------------------------------------------------------ dựng giao diện
func _tex(p: String) -> Texture2D:
	return load(p) if ResourceLoader.exists(p) else null


func _lbl(text: String, sz: int, col: Color, outline := true) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", sz)
	l.add_theme_color_override("font_color", col)
	if outline:
		l.add_theme_color_override("font_outline_color", Color(0.06, 0.04, 0.02, 0.95))
		l.add_theme_constant_override("outline_size", 3)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _rect(pos: Vector2, sz: Vector2, col: Color) -> ColorRect:
	var r := ColorRect.new()
	r.position = pos
	r.size = sz
	r.color = col
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(r)
	return r


func _build() -> void:
	# nền: bản đồ giấy da phủ kín màn hình, ngả màu sepia, tối dần ra mép
	var under := _rect(Vector2.ZERO, Vector2(W, H), Color(0.05, 0.035, 0.02, 1.0))
	under.name = "Under"
	map_tex = TextureRect.new()
	map_tex.texture = _tex("res://assets/ui/atlas.webp")
	map_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	map_tex.stretch_mode = TextureRect.STRETCH_SCALE
	map_tex.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	map_tex.size = Vector2(226,245)
	map_tex.position=Vector2(129,9)
	var map_ink:=ShaderMaterial.new()
	map_ink.shader=preload("res://shaders/atlas_menu.gdshader")
	map_ink.set_shader_parameter("original",_tex("res://assets/ui/aethelgard.webp"))
	map_tex.material=map_ink
	map_tex.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(map_tex)
	var vig := TextureRect.new()
	var gt := GradientTexture2D.new()
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(1.05, 1.05)
	var gr := Gradient.new()
	gr.set_color(0, Color(0, 0, 0, 0.0))
	gr.set_color(1, Color(0.06, 0.03, 0.01, 0.75))
	gt.gradient = gr
	vig.texture = gt
	vig.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	vig.size = Vector2(W, H)
	vig.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(vig)
	pin = TextureRect.new()
	pin.texture = _tex("res://assets/ui/menu/pin.png")
	pin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(pin)
	pin_label = _lbl("Kael", 8, Color(1.0, 0.92, 0.8))
	add_child(pin_label)

	# cột trái: thẻ mục
	_rect(Vector2(0, 0), Vector2(126, H), Color(0.02, 0.015, 0.01, 0.42))
	var head := _lbl("Menu", 11, GOLD)
	head.position = Vector2(10, 3)
	add_child(head)
	_rect(Vector2(6, 19), Vector2(110, 1), GOLD_D)
	for i in TABS.size():
		var tb := TextureRect.new()
		tb.texture = _tex("res://assets/ui/menu/tab.png")
		tb.position = Vector2(0, 26 + i * 21)
		tb.mouse_filter = Control.MOUSE_FILTER_STOP
		var idx := i
		tb.gui_input.connect(func(ev): _tab_mouse(ev, idx))
		add_child(tb)
		tab_bgs.append(tb)
		var tl := _lbl(TABS[i][1], 9, Color(0.86, 0.80, 0.68))
		tl.position = Vector2(20, 26 + i * 21 + 2)
		add_child(tl)
		tab_labels.append(tl)
	hand = TextureRect.new()
	hand.texture = _tex("res://assets/ui/menu/hand.png")
	hand.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hand)

	# cột phải: thời gian chơi, vàng, thẻ nhân vật
	_rect(Vector2(358, 0), Vector2(122, H), Color(0.02, 0.015, 0.01, 0.55))
	_rect(Vector2(358, 0), Vector2(1, H), GOLD_D)
	var hg := TextureRect.new()
	hg.texture = _tex("res://assets/ui/menu/hourglass.png")
	hg.position = Vector2(368, 6)
	add_child(hg)
	time_label = _lbl("000:00:00", 9, Color(0.95, 0.92, 0.86))
	time_label.position = Vector2(380, 3)
	add_child(time_label)
	var cn := TextureRect.new()
	cn.texture = _tex("res://assets/ui/menu/coin.png")
	cn.position = Vector2(367, 19)
	add_child(cn)
	gold_label = _lbl("0", 9, Color(0.95, 0.92, 0.86))
	gold_label.position = Vector2(380, 16)
	add_child(gold_label)
	_rect(Vector2(364, 33), Vector2(110, 1), GOLD_D)
	var card := _rect(Vector2(362, 38), Vector2(114, 74), Color(0.10, 0.07, 0.04, 0.85))
	card.name = "Card"
	_frame(Vector2(362, 38), Vector2(114, 74), GOLD_D)
	var face := TextureRect.new()
	face.texture = _tex("res://assets/portraits/kael_face.png")
	face.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	face.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	face.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	face.position = Vector2(366, 42)
	face.size = Vector2(30, 30)
	add_child(face)
	_frame(Vector2(365, 41), Vector2(32, 32), GOLD)
	name_label = _lbl("KAEL", 10, GOLD)
	name_label.position = Vector2(401, 40)
	add_child(name_label)
	sub_label = _lbl("Chương 1", 7, Color(0.86, 0.80, 0.68))
	sub_label.position = Vector2(401, 52)
	sub_label.add_theme_constant_override("line_spacing", -2)
	add_child(sub_label)
	var by := 76.0
	for b in [["hp", "HP", Color(0.36, 0.78, 0.36)], ["st", "ST", Color(0.36, 0.62, 0.95)], ["mr", "MR", Color(0.66, 0.38, 0.86)]]:
		var bl := _lbl(b[1], 7, Color(0.86, 0.80, 0.68))
		bl.position = Vector2(366, by - 3)
		add_child(bl)
		_rect(Vector2(382, by + 4), Vector2(90, 3), Color(0.0, 0.0, 0.0, 0.7))
		var fill := _rect(Vector2(382, by + 4), Vector2(90, 3), b[2])
		var val := _lbl("", 7, Color(0.95, 0.92, 0.86))
		val.position = Vector2(420, by - 4)
		val.size = Vector2(52, 10)
		val.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		add_child(val)
		bars[b[0]] = [fill, val]
		by += 11.0
	region_label = _lbl("", 7, Color(0.86, 0.80, 0.68))
	region_label.position = Vector2(364, 116)
	region_label.size = Vector2(112, 40)
	region_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	add_child(region_label)

	# khung giấy da ở giữa
	pane = Control.new()
	pane.position = Vector2(130, 22)
	pane.size = Vector2(224, 224)
	pane.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(pane)
	var parch := TextureRect.new()
	parch.texture = _tex("res://assets/ui/menu/parchment.png")
	parch.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	parch.size = pane.size
	parch.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pane.add_child(parch)
	var corner := _tex("res://assets/ui/menu/corner.png")
	for c in [[Vector2(0, 0), Vector2(1, 1)], [Vector2(224, 0), Vector2(-1, 1)], [Vector2(0, 224), Vector2(1, -1)], [Vector2(224, 224), Vector2(-1, -1)]]:
		var ct := TextureRect.new()
		ct.texture = corner
		ct.position = c[0]
		ct.scale = c[1]
		ct.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pane.add_child(ct)
	pane_title = _lbl("", 10, INK, false)
	pane_title.position = Vector2(14, 6)
	pane.add_child(pane_title)
	var rule := ColorRect.new()
	rule.color = Color(0.45, 0.30, 0.14, 0.8)
	rule.position = Vector2(12, 21)
	rule.size = Vector2(200, 1)
	pane.add_child(rule)
	row_hl = ColorRect.new()
	row_hl.color = Color(0.80, 0.58, 0.22, 0.30)
	row_hl.size = Vector2(204, 11)
	row_hl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pane.add_child(row_hl)
	row_box = VBoxContainer.new()
	row_box.position = Vector2(20, 26)
	row_box.size = Vector2(194, 120)
	row_box.add_theme_constant_override("separation", 0)
	row_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pane.add_child(row_box)
	row_hand = TextureRect.new()
	row_hand.texture = _tex("res://assets/ui/menu/hand.png")
	row_hand.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pane.add_child(row_hand)
	var rule2 := ColorRect.new()
	rule2.color = Color(0.45, 0.30, 0.14, 0.6)
	rule2.position = Vector2(12, 150)
	rule2.size = Vector2(200, 1)
	pane.add_child(rule2)
	detail = _lbl("", 8, INK_SOFT, false)
	detail.position = Vector2(14, 153)
	detail.size = Vector2(196, 66)
	detail.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	detail.clip_text = true
	pane.add_child(detail)

	# thanh đáy: mô tả + gợi ý phím
	_rect(Vector2(0, 252), Vector2(W, 18), Color(0.02, 0.015, 0.01, 0.85))
	_rect(Vector2(0, 252), Vector2(W, 1), GOLD_D)
	desc_label = _lbl("", 8, Color(0.92, 0.88, 0.78))
	desc_label.position = Vector2(8, 255)
	desc_label.size = Vector2(250, 12)
	desc_label.clip_text = true
	add_child(desc_label)
	hint_label = _lbl("", 8, GOLD)
	hint_label.position = Vector2(250, 255)
	hint_label.size = Vector2(224, 12)
	hint_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	add_child(hint_label)


func _frame(pos: Vector2, sz: Vector2, col: Color) -> void:
	_rect(pos, Vector2(sz.x, 1), col)
	_rect(pos + Vector2(0, sz.y - 1), Vector2(sz.x, 1), col)
	_rect(pos, Vector2(1, sz.y), col)
	_rect(pos + Vector2(sz.x - 1, 0), Vector2(1, sz.y), col)


# ------------------------------------------------------------------------------ mở / đóng
func open(tab := "map", host_scene: Node = null) -> void:
	host = host_scene
	regional=false
	tab_i = 0
	for i in TABS.size():
		if TABS[i][0] == tab:
			tab_i = i
	focus = "tabs" if tab in ["map", ""] else "pane"
	_confirm = ""
	row_i = 0
	visible = true
	get_tree().paused = true
	_refresh_side()
	_show_tab()


func close() -> void:
	visible = false
	if hud != null and hud.has_method("_close_ui"):
		hud.call("_close_ui")
	else:
		get_tree().paused = false


func _process(delta: float) -> void:
	if not visible:
		return
	_t += delta
	# kim chỉ / găng tay nhịp nhẹ
	var bob := 1.0 * sin(_t * 6.0)
	hand.position = Vector2(4 + bob, 26 + tab_i * 21 + 4)
	hand.visible = focus == "tabs"
	row_hand.visible = focus == "pane" and not rows.is_empty() and TABS[tab_i][0] != "map"
	if row_hand.visible:
		row_hand.position = Vector2(3 + bob, 26 + row_i * 11 + 1)
	pin.scale = Vector2.ONE * (1.0 + 0.08 * sin(_t * 4.0))
	time_label.text = _fmt_time(float(SaveManager.g("play_time", 0.0)))


# ------------------------------------------------------------------------------ dữ liệu
func _zone() -> String:
	if host!=null and host.has_method("on_coast") and host.call("on_coast"): return "south"
	return str(host.get("_cur_zone")) if host != null and host.get("_cur_zone") != null else "village"


func _region() -> String:
	if host != null and host.has_method("menu_region"):
		return str(host.call("menu_region"))
	return "Làng Peacehaven"


func _fmt_time(sec: float) -> String:
	var s := int(sec)
	return "%03d:%02d:%02d" % [s / 3600, (s / 60) % 60, s % 60]


func _refresh_side() -> void:
	gold_label.text = "%d  Vàng" % SaveManager.gold()
	var nm := str(SaveManager.g("kael_status/assumed_name", "???"))
	name_label.text = nm
	var day := int(host.get("_day")) if host != null and host.get("_day") != null else GS.day
	var mins: float = float(host.get("_minutes")) if host != null and host.get("_minutes") != null else GS.minutes
	sub_label.text = "Chương %d\nNgày %d · %02d:%02d" % [maxi(1, int(SaveManager.g("kael_status/current_chapter", 1))), day, int(mins) / 60 % 24, int(mins) % 60]
	var hp := 100.0
	var mhp := 100.0
	var stv := 100.0
	var mst := 100.0
	if host != null and host.get("_p_hp") != null:
		hp = float(host.get("_p_hp"))
		mhp = float(host.get("_p_max_hp"))
		stv = float(host.get("_p_st"))
		mst = float(host.get("_p_max_st"))
	var rot := float(SaveManager.g("kael_status/rot_corruption", 10))
	_set_bar("hp", hp / mhp, "%d/%d" % [ceili(hp), int(mhp)])
	_set_bar("st", stv / mst, "%d/%d" % [ceili(stv), int(mst)])
	_set_bar("mr", rot / 100.0, "%d%%" % int(rot))
	region_label.text = "Đang ở:\n" + _region()
	_update_map()


func _update_map() -> void:
	var coord:=Vector2(746,202)
	if _zone()=="south":
		coord+=(host.get("south").pos+Vector2(0,170))/.62
	elif host!=null and host.get("_player")!=null and _zone() in host.OUTDOOR_ZONES:
		var here:Vector3=host._player.position
		coord+=Vector2(here.x,here.z)/.62
	var full:=Vector2(1887,2047)
	var zoom:=regional and tab_i==0
	var span:=Vector2(560,294) if zoom else full
	var corner:=(coord-span*.5).clamp(Vector2.ZERO,full-span)
	map_tex.size=Vector2(480,252) if zoom else Vector2(226,245)
	map_tex.position=Vector2.ZERO if zoom else Vector2(129,9)
	map_tex.z_index=2 if zoom else 0
	pin.z_index=3 if zoom else 0
	pin_label.z_index=pin.z_index
	var uv:=corner/full
	var extent:=span/full
	(map_tex.material as ShaderMaterial).set_shader_parameter("region",Vector4(uv.x,uv.y,extent.x,extent.y))
	var at:=map_tex.position+(coord-corner)*map_tex.size/span
	pin.position = at - Vector2(4, 12)
	pin.pivot_offset = Vector2(4, 12)
	pin_label.position = at + Vector2(6, -14)


func _set_bar(k: String, f: float, txt: String) -> void:
	var b: Array = bars[k]
	(b[0] as ColorRect).size.x = 90.0 * clampf(f, 0.0, 1.0)
	(b[1] as Label).text = txt


func _build_rows() -> Array:
	var id: String = TABS[tab_i][0]
	var out: Array = []
	match id:
		"map":
			pass
		"journal":
			var obj := ""
			if host != null and host.has_method("_objective_text"):
				obj = str(host.call("_objective_text"))
			var mq := SaveManager.quest("MQ_01_ROTTING_PRAYER")
			var road=host.get("south") if host!=null and host.has_method("on_coast") else null
			if road!=null:
				out.append({"text":"Ngọn Hải Đăng Mù","right":"xong" if SaveManager.stage(road.Q)>=4 else "đang làm","desc":"Nhiệm vụ chính · Chương 2","detail":obj if _zone()=="south" else "Theo đường phía nam Peacehaven. "+road.task.text})
				for i in road.SIDE.size():
					var step=SaveManager.stage(road.SIDE[i])
					if step>0:
						out.append({"text":road.JOBS[i][0],"right":"xong" if step>=3 else "đang làm","desc":"Nhiệm vụ phụ · Bến Thuyền Gió","detail":road.JOBS[i][1] if step==1 else ("Về gặp "+road.JOBS[i][0] if step==2 else "Đã hoàn thành")})
			out.append({"text": "Lời Nguyện Cầu Mục Rữa", "right": {"DONE": "xong","COMPLETED":"xong", "ACTIVE": "đang làm"}.get(mq, ""),
				"desc": "Nhiệm vụ chính · Chương 1", "detail": "Đã hoàn thành." if mq in ["DONE","COMPLETED"] else obj})
			var side: Object = host.get("_side") if host != null else null
			if side != null and side.has_method("st"):
				var names := {"sq01": ["Trái Tim Rừng Dawnlight", 3], "sq02": ["Giếng Nước Lời Thề Vỡ", 4],
					"sq03": ["Kho Lương Thực Mùa Đông", 3], "sq04": ["Kẻ Canh Gác Nghĩa Trang Đêm", 3], "sq05":["Mật Đen",3],"sq06":["Dấu Sắt Bên Suối",4]}
				for k in names:
					var s := int(side.call("st", k))
					if s <= 0:
						continue
					out.append({"text": names[k][0], "right": "xong" if s >= int(names[k][1]) else "đang làm",
						"desc": "Nhiệm vụ phụ", "detail": _side_detail(side, k)})
			for cid in SaveManager.g("codex_entries", []):
				var info: Array = SaveManager.CODEX.get(cid, ["LORE", str(cid), ""])
				out.append({"text": "◆ " + str(info[1]), "right": "", "desc": "Codex · " + str(info[0]), "detail": str(info[2])})
		"items":
			for k in GS.ITEM_IDS:
				var n := int(GS.items.get(k, 0))
				if n <= 0:
					continue
				var it: Dictionary = GS.ITEMS[k]
				var usable: bool = k == "potion" and host != null and host.get("_side") != null
				out.append({"text": str(it["name"]), "right": "×%d" % n, "desc": "Đồ dùng" + (" · F: dùng" if usable else ""),
					"detail": str(it["desc"]), "cb": (func(): _use_potion()) if usable else null})
			var fishing=preload("res://scripts/hd2d/fishing.gd")
			for i in fishing.FISH.size():
				var count=int(SaveManager.g("ch01_side/fish%d"%i,0))
				if count>0: out.append({"text":fishing.FISH[i],"right":"×%d"%count,"desc":fishing.WATER[i/2],"detail":"Haldor mua với giá %d vàng mỗi con."%fishing.VALUE[i]})
			var honey:=int(SaveManager.g("ch01_side/honey",0))
			if honey>0:
				out.append({"text":"Lọ Mật Đen","right":"×%d"%honey,"desc":"Phím 3 khi chơi","detail":"Hồi 60% thể lực trong 5 giây. Giảm 10% HP tối đa trong cùng thời gian."})
			var medium:=int(SaveManager.g("ch01_side/medium",0))
			if medium>0:
				out.append({"text":"Bình Máu vừa","right":"×%d"%medium,"desc":"Phím 4 khi chơi","detail":"Hồi 60 HP."})
			var salve := int(SaveManager.g("ch01_side/salve", 0))
			if salve > 0:
				out.append({"text": "Thuốc Mỡ Tử Thi", "right": "×%d" % salve, "desc": "Đồ dùng · F: dùng",
					"detail": "Hồi đầy máu nhưng tăng 2% Mục rữa.", "cb": func(): _use_salve()})
			for iid in SaveManager.data.get("inventory", []):
				out.append({"text": str(SaveManager.ITEM_NAMES.get(iid, iid)).split(" (")[0], "right": "", "desc": "Vật phẩm quan trọng",
					"detail": str(SaveManager.ITEM_NAMES.get(iid, iid))})
			if GS.crystals > 0:
				out.append({"text": "Pha Lê", "right": "%d" % GS.crystals, "desc": "Tiền tệ", "detail": "Mảnh pha lê rơi từ quái ban ngày. Dùng để rèn ở lò Garan."})
			if GS.ash > 0:
				out.append({"text": "Tro Hư Không", "right": "%d" % GS.ash, "desc": "Tiền tệ", "detail": "Tro rơi từ quái ban đêm."})
		"save":
			var can := _can_save()
			out.append({"text": "Lưu vào Bản lưu 1", "right": "", "enabled": can == "", "desc": "Ghi đè bản lưu" if can == "" else can,
				"detail": _slot_text(), "cb": func(): _do_save()})
			out.append({"text": "Tải Bản lưu 1", "right": "", "enabled": SaveManager.has_save(), "desc": "Quay lại lần lưu gần nhất",
				"detail": _slot_text(), "cb": func(): _ask("load")})
		"options":
			out.append({"text": "Âm lượng", "right": "%d%%" % int(opts["volume"]), "desc": "A / D: chỉnh",
				"detail": "Âm lượng chung của nhạc và tiếng động.", "adjust": func(d): _set_volume(int(opts["volume"]) + d * 10)})
			out.append({"text": "Toàn màn hình", "right": "Bật" if opts["fullscreen"] else "Tắt", "desc": "F: bật / tắt",
				"detail": "Phóng trò chơi ra toàn màn hình.", "cb": func(): _toggle("fullscreen"), "adjust": func(_d): _toggle("fullscreen")})
			out.append({"text": "Bản đồ nhỏ", "right": "Bật" if opts["minimap"] else "Tắt", "desc": "F: bật / tắt",
				"detail": "Hiện bản đồ tròn ở góc màn hình khi chơi.", "cb": func(): _toggle("minimap"), "adjust": func(_d): _toggle("minimap")})
		"quit":
			out.append({"text": "Tiếp tục hành trình", "right": "", "desc": "Đóng menu", "detail": "Quay lại trò chơi.", "cb": func(): close()})
			out.append({"text": "Về màn mở đầu", "right": "", "desc": "Tháp Nhật Thực", "detail": "Chơi lại đoạn mở đầu. Tiến trình chưa lưu sẽ mất.",
				"cb": func(): _ask("title")})
			var web := OS.has_feature("web")
			out.append({"text": "Thoát trò chơi", "right": "", "enabled": not web, "desc": "Đóng thẻ trình duyệt để thoát" if web else "Tắt trò chơi",
				"detail": "Tiến trình chưa lưu sẽ mất.", "cb": func(): _ask("quit")})
	return out


func _side_detail(side: Object, k: String) -> String:
	if k=="sq06":
		match int(side.call("st",k)):
			1: return "Nhặt ba mảnh giáp có huy hiệu lạ dọc bờ suối phía tây Haldor."
			2: return "Hạ Sinh Vật Rìa Suối ở mảnh giáp cuối."
			3: return "Quay lại chỗ Haldor gần ao phía tây nam."
		return ("Men bờ suối trước cổng trấn về tây nam, qua cầu tới cảng. Hải đăng phía tây. " if side.call("sq",k)=="SHARE" else "")+"Câu cá ở ao, hồ và biển. Bán cá cho Haldor."
	if k=="sq05":
		match int(side.call("st",k)):
			1: return "Qua cầu trong Rừng Dawnlight, đi tiếp về phía tây theo lối Rừng Thiêng. Theo đàn ong rẽ lên phía bắc để tìm gốc sồi mục và hạ Ong Chúa."
			2: return "Mang mật đen và sáp sạch về chòi Orin ở vườn ong phía đông nam."
		return {"BURN":"Đã đốt tổ ong. Kháng Độc +5% vĩnh viễn.","KEEP":"Đã giữ mật đen. Mục rữa +1.","MOVE":"Orin đã chuyển về gần quảng trường."}.get(side.call("sq",k),"")
	var txt := ""
	if side.has_method("objective"):
		txt = str(side.call("objective"))
	return txt if txt != "" else "Ghé lại người giao nhiệm vụ để biết thêm."


# ------------------------------------------------------------------------------ hiển thị
func _show_tab() -> void:
	for i in TABS.size():
		(tab_bgs[i] as TextureRect).texture = _tex("res://assets/ui/menu/tab_sel.png" if i == tab_i else "res://assets/ui/menu/tab.png")
		(tab_labels[i] as Label).add_theme_color_override("font_color", GOLD if i == tab_i else Color(0.86, 0.80, 0.68))
	var id: String = TABS[tab_i][0]
	pane.visible = id != "map"
	_refresh_side()
	pin.visible = id == "map"
	pin_label.visible = pin.visible
	pane_title.text = TABS[tab_i][1]
	rows = _build_rows()
	row_i = clampi(row_i, 0, maxi(0, rows.size() - 1))
	for c in row_box.get_children():
		c.queue_free()
	for i in rows.size():
		var r: Dictionary = rows[i]
		var line := HBoxContainer.new()
		line.custom_minimum_size = Vector2(194, 11)
		line.mouse_filter = Control.MOUSE_FILTER_STOP
		var en: bool = r.get("enabled", true)
		var l := _lbl(str(r["text"]), 8, INK if en else Color(0.55, 0.47, 0.38), false)
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.clip_text = true
		line.add_child(l)
		var rl := _lbl(str(r.get("right", "")), 8, Color(0.50, 0.20, 0.10) if en else Color(0.55, 0.47, 0.38), false)
		line.add_child(rl)
		var idx := i
		line.gui_input.connect(func(ev): _row_mouse(ev, idx))
		row_box.add_child(line)
	if rows.is_empty() and id != "map":
		var e := _lbl("(Chưa có gì)", 8, INK_SOFT, false)
		row_box.add_child(e)
	_update_row()


func _update_row() -> void:
	var id: String = TABS[tab_i][0]
	if _confirm != "":
		detail.text = {"load": "Tải bản lưu? Tiến trình hiện tại chưa lưu sẽ mất.\nF: đồng ý · Esc: huỷ",
			"title": "Về màn mở đầu? Tiến trình chưa lưu sẽ mất.\nF: đồng ý · Esc: huỷ",
			"quit": "Thoát trò chơi? Tiến trình chưa lưu sẽ mất.\nF: đồng ý · Esc: huỷ"}.get(_confirm, "")
		desc_label.text = "Xác nhận"
		hint_label.text = "F: Đồng ý   Esc: Huỷ"
		if MobilePad.active: hint_label.text="Chọn để xác nhận  •  Đóng để hủy"
		return
	row_hl.visible = focus == "pane" and not rows.is_empty() and id != "map"
	row_hl.position = Vector2(10, 26 + row_i * 11)
	if id == "map":
		desc_label.text = "Bạn đang ở: " + _region()
		hint_label.text = ("M • Toàn cảnh   Esc • Đóng" if regional else "M • Phóng to   Esc • Đóng") if tab_i==0 else "W/S: Chọn mục   Esc: Đóng"
		if MobilePad.active: hint_label.text="Zoom  •  Đóng"
		return
	if focus == "pane" and not rows.is_empty():
		var r: Dictionary = rows[row_i]
		detail.text = str(r.get("detail", ""))
		desc_label.text = str(r.get("desc", ""))
		hint_label.text = ("A/D: Chỉnh   " if r.has("adjust") else "") + ("F: Chọn   " if r.get("cb") != null else "") + "Esc: Quay lại"
	else:
		detail.text = str(TABS[tab_i][2])
		desc_label.text = str(TABS[tab_i][2])
		hint_label.text = "W/S: Chọn   F: Mở   Esc: Đóng"
	if MobilePad.active: hint_label.text="▲ ▼  Chuyển mục  •  Chọn  •  Đóng"


# ------------------------------------------------------------------------------ điều khiển
func _input(event: InputEvent) -> void:
	if not visible:
		return
	if event is InputEventKey and event.pressed:
		var k: int = event.physical_keycode
		get_viewport().set_input_as_handled()
		if _confirm != "":
			if not event.echo and k in [KEY_F, KEY_ENTER, KEY_KP_ENTER, KEY_SPACE]:
				var what := _confirm
				_confirm = ""
				_do_confirm(what)
			elif k in [KEY_ESCAPE, KEY_BACKSPACE, KEY_Q]:
				_confirm = ""
				_update_row()
			return
		if k in [KEY_W, KEY_UP]:
			_move(-1)
		elif k in [KEY_S, KEY_DOWN]:
			_move(1)
		elif k in [KEY_A, KEY_LEFT, KEY_D, KEY_RIGHT]:
			var d := -1 if k in [KEY_A, KEY_LEFT] else 1
			if focus == "pane" and not rows.is_empty() and rows[row_i].has("adjust"):
				rows[row_i]["adjust"].call(d)
				_show_tab()
			elif focus == "tabs" and d > 0:
				_enter_pane()
			elif focus == "pane" and d < 0:
				focus = "tabs"
				_update_row()
		elif not event.echo and k in [KEY_F, KEY_ENTER, KEY_KP_ENTER, KEY_SPACE]:
			if focus == "tabs":
				_enter_pane()
			else:
				_activate()
		elif not event.echo and k in [KEY_ESCAPE, KEY_BACKSPACE, KEY_Q]:
			if focus == "pane":
				focus = "tabs"
				_update_row()
			else:
				close()
		elif not event.echo and k == KEY_M:
			if tab_i==0: regional=not regional
			tab_i = 0
			focus = "tabs"
			_show_tab()
		elif not event.echo and k == KEY_C:
			tab_i = 1
			_enter_pane()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_RIGHT:
		get_viewport().set_input_as_handled()
		if focus == "pane":
			focus = "tabs"
			_update_row()
		else:
			close()


func _move(d: int) -> void:
	if focus == "tabs":
		tab_i = wrapi(tab_i + d, 0, TABS.size())
		row_i = 0
		_show_tab()
	elif not rows.is_empty():
		row_i = wrapi(row_i + d, 0, rows.size())
		_update_row()


func _enter_pane() -> void:
	if TABS[tab_i][0] == "map":
		return
	focus = "pane"
	row_i = 0
	_show_tab()


func _activate() -> void:
	if rows.is_empty():
		return
	var r: Dictionary = rows[row_i]
	if not r.get("enabled", true):
		return
	var cb = r.get("cb")
	if cb != null:
		cb.call()
		if visible:
			_refresh_side()
			_show_tab()


func _tab_mouse(ev: InputEvent, idx: int) -> void:
	if regional and tab_i==0: return
	if ev is InputEventMouseMotion and tab_i != idx and focus == "tabs":
		tab_i = idx
		_show_tab()
	elif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
		tab_i = idx
		if TABS[idx][0] != "map":
			_enter_pane()
		else:
			_show_tab()


func _row_mouse(ev: InputEvent, idx: int) -> void:
	if ev is InputEventMouseMotion and focus == "pane" and row_i != idx:
		row_i = idx
		_update_row()
	elif ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
		focus = "pane"
		row_i = idx
		_update_row()
		_activate()


# ------------------------------------------------------------------------------ hành động
func _use_potion() -> void:
	var side: Object = host.get("_side") if host != null else null
	if side != null and side.has_method("use_item"):
		side.call("use_item", 1)


func _use_salve() -> void:
	var side: Object = host.get("_side") if host != null else null
	if side != null and side.has_method("use_item"):
		side.call("use_item", 2)


func _can_save() -> String:
	if SaveManager.flag("south_demo")==true: return "Bản thử không ghi đè bản lưu"
	if host == null or not host.has_method("menu_save_state"):
		return "Không lưu được ở đây"
	if bool(host.get("_cinematic_lock")):
		return "Không lưu được lúc này"
	if SaveManager.quest("MQ_01_ROTTING_PRAYER") in ["LOCKED", ""]:
		return "Hãy ra khỏi phòng trước khi lưu"
	if _zone() in ["crypt"]:
		return "Không lưu được trong hầm mộ"
	return ""


func _slot_text() -> String:
	if not SaveManager.has_save():
		return "Bản lưu 1: trống."
	var f := FileAccess.open(SaveManager.SAVE_PATH, FileAccess.READ)
	if f == null:
		return "Bản lưu 1: không đọc được."
	var d = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(d) != TYPE_DICTIONARY:
		return "Bản lưu 1: hỏng."
	var hd: Dictionary = d.get("hd2d", {}) if typeof(d.get("hd2d", {})) == TYPE_DICTIONARY else {}
	var mins := float(hd.get("minutes", 360.0))
	return "Bản lưu 1 · %s\n%s · Ngày %d · %02d:%02d\nThời gian chơi %s" % [
		str(hd.get("saved_at", "")), str(hd.get("region", "Làng Peacehaven")), int(hd.get("day", 1)),
		int(mins) / 60 % 24, int(mins) % 60, _fmt_time(float(d.get("play_time", 0.0)))]


func _do_save() -> void:
	host.call("menu_save_state")
	var dt := Time.get_datetime_dict_from_system()
	SaveManager.s("hd2d/saved_at", "%02d/%02d/%d %02d:%02d" % [dt["day"], dt["month"], dt["year"], dt["hour"], dt["minute"]])
	SaveManager.s("hd2d/region", _region())
	SaveManager.save_game()
	if hud != null and hud.has_method("toast"):
		hud.call("toast", "Đã lưu hành trình.")


func _ask(what: String) -> void:
	_confirm = what
	_update_row()


func _do_confirm(what: String) -> void:
	match what:
		"load":
			if SaveManager.load_game():
				SaveManager.set_flag("hd2d_resume", true)
				visible = false
				get_tree().paused = false
				get_tree().change_scene_to_file("res://scenes/HD2D_Peacehaven.tscn")
		"title":
			visible = false
			get_tree().paused = false
			SaveManager.reset()
			get_tree().change_scene_to_file("res://scenes/HD2D_Prologue.tscn")
		"quit":
			get_tree().quit()


# ------------------------------------------------------------------------------ tuỳ chọn
func _load_options() -> void:
	var cf := ConfigFile.new()
	if cf.load(OPT_PATH) == OK:
		for k in opts:
			opts[k] = cf.get_value("opt", k, opts[k])
	_apply_options()


func _save_options() -> void:
	var cf := ConfigFile.new()
	for k in opts:
		cf.set_value("opt", k, opts[k])
	cf.save(OPT_PATH)


func _apply_options() -> void:
	var v := clampi(int(opts["volume"]), 0, 100)
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(0.0001, v / 100.0)))
	AudioServer.set_bus_mute(0, v == 0)
	if not OS.has_feature("web") or opts["fullscreen"]:
		var want := DisplayServer.WINDOW_MODE_FULLSCREEN if opts["fullscreen"] else DisplayServer.WINDOW_MODE_WINDOWED
		if DisplayServer.window_get_mode() != want and not (DisplayServer.get_name() == "headless"):
			DisplayServer.window_set_mode(want)
	if hud != null and hud.get("minimap") != null:
		(hud.get("minimap") as CanvasItem).visible = bool(opts["minimap"])


func _set_volume(v: int) -> void:
	opts["volume"] = clampi(v, 0, 100)
	_apply_options()
	_save_options()


func _toggle(k: String) -> void:
	opts[k] = not bool(opts[k])
	_apply_options()
	_save_options()
