extends CanvasLayer
## Giao diện: thanh máu/thể lực, kỹ năng, đồng hồ, túi đồ, mục tiêu, hộp thoại, menu rèn, thông báo.

const FONT_S := 8
const FONT_M := 9

var hp_bar: ColorRect
var hp_bg: Control
var hp_val: Label
var st_val: Label
var cur_box: VBoxContainer
var cur_crystal: Label
var cur_ash: Label
var cur_crown: Label
var st_bar: ColorRect
var clock_label: Label
var day_label: Label
var clock_arrow: TextureRect
var inv_label: Label
var obj_label: Label
var minimap: Control
var clock_ui: Control
var prompt_label: Label
## Phím tương tác hiện trên đầu NPC/vật (nút "F" + chữ hành động)
var head_prompt: Control
var head_bg: Panel
var head_key: Panel
var head_text: Label
var _prompt_t := 0.0
var q_box: Control
var e_box: Control
var toast_box: VBoxContainer
var dialog_panel: PanelContainer
var dialog_name: Label
var dialog_bust: TextureRect
var dialog_face: TextureRect
var dialog_face_box: PanelContainer
var dialog_text: Label
var menu_panel: PanelContainer
var menu_title: Label
var menu_desc: Label
var menu_list: VBoxContainer
var boss_root: Control
var boss_bar: ColorRect
var boss_label: Label
var help_panel: PanelContainer
var region_label: Label
var item_slots: Array[Control] = []
var god_label: Label
var name_label: Label
var rot_frame: Control
var rot_bar: ColorRect
var rot_val: Label
var st_frame: Control
var _rot_blink := 0.0
var _menu_cancelable := true
var _cheat_buf := ""
var world_map: Control
var game_menu: Control
var _region_tw: Tween
var victory_panel: PanelContainer
var vignette: ColorRect

var _dialog_lines: Array = []
var _dialog_idx := 0
var _dialog_done: Callable
var _menu_opts: Array = []
var _closed_at := 0
var _victory_done := false


func _ready() -> void:
	layer = 10
	process_mode = Node.PROCESS_MODE_ALWAYS
	GS.hud = self
	GS.toast.connect(toast)
	GS.objectives_changed.connect(_refresh_objectives)
	SaveManager.changed.connect(func(_p): _refresh_objectives())
	GS.inventory_changed.connect(_refresh_objectives)
	_build()
	_refresh_objectives()


# ------------------------------------------------------------ dựng UI
func _clock_label(pos: Vector2) -> Label:
	var l := Label.new()
	l.position = pos
	l.size = Vector2(47, 14)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", FONT_M)
	l.add_theme_color_override("font_color", Color("#7a3326"))
	return l


func _label(text: String, size := FONT_S, color := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	l.add_theme_constant_override("outline_size", 3)
	return l


func _panel(bg := Color(0.06, 0.06, 0.1, 0.88), border := Color("#c9a24a")) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(1)
	sb.set_content_margin_all(5)
	p.add_theme_stylebox_override("panel", sb)
	return p


func _build() -> void:
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	# Viền tối ban đêm (vignette nhẹ)
	vignette = ColorRect.new()
	vignette.set_anchors_preset(Control.PRESET_FULL_RECT)
	vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sh := Shader.new()
	sh.code = """shader_type canvas_item;
uniform float strength = 0.0;
void fragment(){
	vec2 d = UV - vec2(0.5);
	float v = smoothstep(0.35, 0.75, length(d * vec2(1.4, 1.0)));
	COLOR = vec4(0.02, 0.02, 0.06, v * strength);
}"""
	var mat := ShaderMaterial.new()
	mat.shader = sh
	vignette.material = mat
	root.add_child(vignette)

	# Cụm góc trái trên (thu gọn 0.68x cho gọn màn hình mà vẫn giữ nguyên mỹ thuật gốc)
	var tl := Control.new()
	tl.position = Vector2(2, 2)
	tl.scale = Vector2(0.68, 0.68)
	tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(tl)

	var portrait := TextureRect.new()
	portrait.texture = load("res://assets/ui/ref/portrait.png")
	portrait.position = Vector2(3, 3)
	tl.add_child(portrait)
	var hpf := _bar_frame(Vector2(36, 7), Vector2(104, 11), "HP")
	tl.add_child(hpf)
	hp_bg = hpf
	hp_bar = hpf.get_node("Fill")
	hp_bar.color = Color("#c8323a")
	hp_val = hpf.get_node("Val")
	var stf := _bar_frame(Vector2(36, 20), Vector2(88, 10), "ST")
	tl.add_child(stf)
	st_bar = stf.get_node("Fill")
	st_bar.color = Color("#d6c63c")
	st_val = stf.get_node("Val")
	st_frame = stf
	# thanh mục rữa (rot_corruption) của cánh tay trái
	var rtf := _bar_frame(Vector2(36, 32), Vector2(72, 9), "MR")
	tl.add_child(rtf)
	rot_frame = rtf
	rot_bar = rtf.get_node("Fill")
	rot_bar.color = Color("#7a3cc8")
	rot_val = rtf.get_node("Val")
	# tiền tệ dưới chân dung
	cur_box = VBoxContainer.new()
	cur_box.position = Vector2(5, 44)
	cur_box.add_theme_constant_override("separation", 0)
	tl.add_child(cur_box)
	cur_crystal = _cur_row("res://assets/ui/ref/crystal.png", Color.WHITE)
	cur_ash = _cur_row("res://assets/ui/ref/crystal.png", Color(0.55, 0.45, 0.75))
	cur_crown = _cur_row("res://assets/ui/ref/coin.png", Color.WHITE)
	# tên nhân vật dưới chân dung (Prologue: ???)
	name_label = _label("???", FONT_S - 1, Color("#ffe8b0"))
	name_label.position = Vector2(1, 30)
	name_label.size = Vector2(36, 10)
	name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tl.add_child(name_label)
	# chỉ báo cheat bất tử
	god_label = _label("BẤT TỬ (1905)", FONT_S - 1, Color("#7fe3ff"))
	god_label.position = Vector2(40, 31)
	god_label.visible = false
	tl.add_child(god_label)

	# Kỹ năng góc phải dưới (thu gọn 0.72x): Q, E, SPACE, L
	var sk_group := Control.new()
	sk_group.position = Vector2(480 - 78, 270 - 25)
	sk_group.scale = Vector2(0.72, 0.72)
	sk_group.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(sk_group)
	var sk := [["Q", "sk_slash"], ["E", "sk_burst"], ["SPACE", "sk_run"], ["L", "sk_shield"]]
	for k in sk.size():
		var bx := _skill_box(sk[k][0], sk[k][1])
		bx.position = Vector2(k * 26, 0)
		sk_group.add_child(bx)
		if k == 0:
			q_box = bx
		elif k == 1:
			e_box = bx
	# mini map tròn góc trái dưới (thu gọn 0.74x)
	var mm := preload("res://scripts/ui_minimap.gd").new()
	minimap = mm
	mm.scale = Vector2(0.74, 0.74)
	mm.position = Vector2(4, 270 - 4 - 50)
	root.add_child(mm)

	# Thanh vật phẩm 1-4 (giữa dưới, thu gọn 0.74x)
	var item_group := Control.new()
	item_group.position = Vector2(202, 249)
	item_group.scale = Vector2(0.74, 0.74)
	item_group.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(item_group)
	for i in range(4):
		var id: String = GS.ITEM_IDS[i]
		var slot := Control.new()
		slot.position = Vector2(i * 26, 0)
		var sbg := ColorRect.new()
		sbg.color = Color(0.05, 0.05, 0.1, 0.85)
		sbg.size = Vector2(22, 22)
		slot.add_child(sbg)
		var fr := ReferenceRect.new()
		fr.border_color = Color("#c9a24a")
		fr.editor_only = false
		fr.size = Vector2(22, 22)
		slot.add_child(fr)
		var ic := TextureRect.new()
		ic.texture = load("res://assets/icons/item_%s.png" % id)
		ic.position = Vector2(2, 2)
		slot.add_child(ic)
		var kl := _label(str(i + 1), FONT_S - 1, Color("#ffe08a"))
		kl.position = Vector2(1, -3)
		slot.add_child(kl)
		var cl := _label("0", FONT_S - 1)
		cl.name = "Count"
		cl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		cl.position = Vector2(0, 11)
		cl.size = Vector2(21, 10)
		slot.add_child(cl)
		item_group.add_child(slot)
		item_slots.append(slot)
	# số phiên bản (góc phải dưới, nhỏ gọn)
	var ver := _label("v" + str(ProjectSettings.get_setting("application/config/version", "?")), 6, Color(1, 1, 1, 0.55))
	ver.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	ver.position = Vector2(376, 236)
	ver.size = Vector2(100, 9)
	root.add_child(ver)

	# Đồng hồ bỏ túi góc phải trên (thu gọn 0.68x)
	var clock := preload("res://scripts/ui_clock.gd").new()
	clock_ui = clock
	clock.scale = Vector2(0.68, 0.68)
	clock.position = Vector2(480 - 43, 2)
	root.add_child(clock)
	obj_label = _label("", 6, Color("#e0e6ff"))
	obj_label.position = Vector2(224, 56)
	obj_label.size = Vector2(248, 42)
	obj_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	obj_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	root.add_child(obj_label)

	# Gợi ý tương tác
	prompt_label = _label("", FONT_S, Color("#ffe08a"))
	prompt_label.position = Vector2(140, 200)
	prompt_label.size = Vector2(200, 10)
	prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(prompt_label)
	prompt_label.visible = false
	head_prompt = Control.new()
	head_prompt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	# nhãn gọn gàng: khung tối bo góc, ô phím [F] viền sáng + tên gọn không đè chữ
	head_bg = Panel.new()
	var bs := StyleBoxFlat.new()
	bs.bg_color = Color(0.10, 0.10, 0.12, 0.86)
	bs.border_color = Color(0.85, 0.72, 0.40, 0.75)
	bs.set_border_width_all(1)
	bs.set_corner_radius_all(3)
	bs.anti_aliasing = false
	head_bg.add_theme_stylebox_override("panel", bs)
	head_prompt.add_child(head_bg)
	var bold := FontVariation.new()
	bold.base_font = ThemeDB.fallback_font
	bold.variation_embolden = 0.5
	head_key = Panel.new()
	var ks := StyleBoxFlat.new()
	ks.bg_color = Color(0.18, 0.16, 0.12, 0.9)
	ks.border_color = Color("#ffe69a")
	ks.set_border_width_all(1)
	ks.set_corner_radius_all(2)
	ks.anti_aliasing = false
	head_key.add_theme_stylebox_override("panel", ks)
	head_key.size = Vector2(11, 11)
	var kl := _label("F", 7, Color("#ffe69a"))
	kl.add_theme_font_override("font", bold)
	kl.add_theme_constant_override("outline_size", 0)
	kl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	kl.position = Vector2(0, -1)
	kl.size = Vector2(11, 11)
	head_key.add_child(kl)
	head_prompt.add_child(head_key)
	head_text = _label("", 7, Color("#f5f2ea"))
	head_text.add_theme_font_override("font", bold)
	head_text.add_theme_constant_override("outline_size", 1)
	head_text.size = Vector2(160, 13)
	head_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	head_prompt.add_child(head_text)
	head_prompt.visible = false
	root.add_child(head_prompt)

	# Thông báo (đặt phía trên cùng để không bao giờ bị chân dung bán thân đè lên chữ)
	toast_box = VBoxContainer.new()
	toast_box.position = Vector2(100, 22)
	toast_box.size = Vector2(280, 60)
	toast_box.z_index = 5
	toast_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_box.add_theme_constant_override("separation", 1)
	root.add_child(toast_box)

	# Thanh máu boss
	boss_root = Control.new()
	boss_root.position = Vector2(140, 24)
	boss_root.visible = false
	root.add_child(boss_root)
	var bn := _label("KỴ SĨ HƯ KHÔNG", FONT_S, Color("#c9b8ff"))
	boss_label = bn
	bn.size = Vector2(200, 10)
	bn.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	boss_root.add_child(bn)
	var bb := ColorRect.new()
	bb.color = Color(0, 0, 0, 0.75)
	bb.position = Vector2(0, 11)
	bb.size = Vector2(200, 5)
	boss_root.add_child(bb)
	boss_bar = ColorRect.new()
	boss_bar.color = Color("#7a4bff")
	boss_bar.position = Vector2(1, 12)
	boss_bar.size = Vector2(198, 3)
	boss_root.add_child(boss_bar)

	# Hộp thoại: chân dung lớn đứng bên trái phía sau khung, ô mặt nhỏ trong khung
	dialog_bust = TextureRect.new()
	dialog_bust.visible = false
	dialog_bust.mouse_filter = Control.MOUSE_FILTER_IGNORE
	dialog_bust.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	dialog_bust.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dialog_bust.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	root.add_child(dialog_bust)
	dialog_panel = _panel(Color(0.05, 0.05, 0.09, 0.95))
	dialog_panel.position = Vector2(40, 196)
	dialog_panel.custom_minimum_size = Vector2(400, 64)
	dialog_panel.size = Vector2(400, 64)
	dialog_panel.visible = false
	var dh := HBoxContainer.new()
	dh.add_theme_constant_override("separation", 6)
	dialog_face_box = _panel(Color(0.12, 0.1, 0.14, 1), Color("#c9a24a"))
	(dialog_face_box.get_theme_stylebox("panel") as StyleBoxFlat).set_content_margin_all(1)
	dialog_face_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	dialog_face = TextureRect.new()
	dialog_face.custom_minimum_size = Vector2(40, 40)
	dialog_face.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	dialog_face.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	dialog_face.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	dialog_face_box.add_child(dialog_face)
	# Người chơi yêu cầu chỉ dùng ảnh bán thân: không thêm ô mặt vào khung thoại.
	dialog_face_box.visible = false
	var dv := VBoxContainer.new()
	dv.add_theme_constant_override("separation", 2)
	dv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dialog_name = _label("", FONT_M, Color("#ffd27a"))
	dialog_text = _label("", FONT_S)
	dialog_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dialog_text.custom_minimum_size = Vector2(340, 36)
	var hint := _label("[F / Enter / Chuột trái] tiếp tục", 7, Color(0.7, 0.7, 0.8))
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	dv.add_child(dialog_name)
	dv.add_child(dialog_text)
	dv.add_child(hint)
	dh.add_child(dv)
	dialog_panel.add_child(dh)
	root.add_child(dialog_panel)

	# Menu rèn
	menu_panel = _panel()
	menu_panel.position = Vector2(64, 70)
	menu_panel.custom_minimum_size = Vector2(352, 60)
	menu_panel.visible = false
	var mv := VBoxContainer.new()
	mv.add_theme_constant_override("separation", 3)
	menu_title = _label("", FONT_M, Color("#ffd27a"))
	menu_desc = _label("", FONT_S, Color(0.8, 0.85, 1))
	menu_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	menu_desc.custom_minimum_size = Vector2(340, 0)
	menu_list = VBoxContainer.new()
	var mh := _label("[1-5] chọn  ·  [Esc / F] đóng", 7, Color(0.7, 0.7, 0.8))
	mh.name = "Hint"
	mv.add_child(menu_title)
	mv.add_child(menu_desc)
	mv.add_child(menu_list)
	mv.add_child(mh)
	menu_panel.add_child(mv)
	root.add_child(menu_panel)

	# Bảng hướng dẫn điều khiển đã bị bỏ hẳn theo yêu cầu người chơi (help_panel luôn null).
	# tên vùng khi đi vào
	region_label = _label("", FONT_M + 3, Color("#ffe8a8"))
	region_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	region_label.add_theme_color_override("font_outline_color", Color("#221d2e"))
	region_label.add_theme_constant_override("outline_size", 4)
	region_label.position = Vector2(0, 206)
	region_label.size = Vector2(480, 18)
	region_label.modulate.a = 0.0
	root.add_child(region_label)
	world_map = preload("res://scripts/world_map_ui.gd").new()
	world_map.visible = false
	root.add_child(world_map)
	# v1.04: menu kiểu Octopath (bản đồ, nhật ký, vật phẩm, lưu, tuỳ chọn, thoát) cho các cảnh 3D
	game_menu = preload("res://scripts/ui/game_menu.gd").new()
	game_menu.visible = false
	game_menu.set("hud", self)
	root.add_child(game_menu)

	# Chiến thắng
	victory_panel = _panel(Color(0.08, 0.06, 0.02, 0.92), Color("#ffd27a"))
	victory_panel.position = Vector2(90, 60)
	victory_panel.custom_minimum_size = Vector2(300, 120)
	victory_panel.visible = false
	var vl := _label(
		"BẢN CHƠI THỬ HOÀN THÀNH\n\n" +
		"Kael đã sống sót qua đêm, hạ Kỵ Sĩ Hư Không\n" +
		"và rèn được Kiếm Xương Đêm.\n\n" +
		"Mảnh vương miện trong tay lạnh buốt...\n" +
		"Giáo phái đang thu thập những mảnh còn lại.\n\n" +
		"[F] tiếp tục chơi tự do", FONT_S, Color("#fff2c0"))
	vl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	victory_panel.add_child(vl)
	root.add_child(victory_panel)


func _skill_box(key: String, icon_name: String) -> Control:
	var c := Control.new()
	c.size = Vector2(22, 30)
	var fr := ColorRect.new()
	fr.color = Color(0.12, 0.08, 0.05)
	fr.size = Vector2(22, 20)
	c.add_child(fr)
	var icon := TextureRect.new()
	icon.name = "Icon"
	icon.texture = load("res://assets/ui/ref/%s.png" % icon_name)
	icon.position = Vector2(1, 1)
	c.add_child(icon)
	var cd := ColorRect.new()
	cd.name = "CD"
	cd.color = Color(0, 0, 0, 0.65)
	cd.position = Vector2(1, 1)
	cd.size = Vector2(20, 0)
	cd.set_meta("h", 18.0)
	c.add_child(cd)
	# nhãn phím kiểu ảnh mẫu: ô xám đậm viền sáng dưới icon
	var kw := 7.0 + key.length() * 3.2
	var kb := Panel.new()
	var ks := StyleBoxFlat.new()
	ks.bg_color = Color(0.2, 0.22, 0.25)
	ks.border_color = Color(0.75, 0.75, 0.72)
	ks.set_border_width_all(1)
	ks.set_corner_radius_all(2)
	kb.add_theme_stylebox_override("panel", ks)
	kb.position = Vector2(11 - kw / 2.0, 17)
	kb.size = Vector2(kw, 8)
	c.add_child(kb)
	var kl := _label(key, 6 if key.length() < 3 else 5, Color("#f2f2ee"))
	kl.add_theme_constant_override("outline_size", 0)
	kl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	kl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	kl.position = Vector2(11 - 16.0, 9.5)
	kl.size = Vector2(32, 10)
	c.add_child(kl)
	return c


## Khung thanh máu/thể lực: nền nâu sẫm, viền đồng, chữ nhãn bên trái, số ở giữa
func _bar_frame(pos: Vector2, sz: Vector2, tag: String) -> Control:
	var f := Panel.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.16, 0.1, 0.07)
	sb.border_color = Color("#b8893c")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(2)
	sb.shadow_color = Color(0, 0, 0, 0.5)
	sb.shadow_size = 1
	f.add_theme_stylebox_override("panel", sb)
	f.position = pos
	f.size = sz
	var fill := ColorRect.new()
	fill.name = "Fill"
	fill.position = Vector2(2, 2)
	fill.size = Vector2(sz.x - 4, sz.y - 4)
	fill.set_meta("w", sz.x - 4)
	f.add_child(fill)
	var hi := ColorRect.new()
	hi.color = Color(1, 1, 1, 0.22)
	hi.position = Vector2(0, 0)
	hi.size = Vector2(sz.x - 4, 1)
	fill.add_child(hi)
	fill.clip_contents = true
	var t := _label(tag, 7, Color("#fff6dc"))
	t.add_theme_constant_override("outline_size", 2)
	t.position = Vector2(5, -2)
	t.size = Vector2(20, sz.y)
	t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	f.add_child(t)
	var v := _label("", 7, Color("#fff6dc"))
	v.name = "Val"
	v.add_theme_constant_override("outline_size", 2)
	v.position = Vector2(0, -2)
	v.size = Vector2(sz.x, sz.y)
	v.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	f.add_child(v)
	return f


func _cur_row(icon_path: String, tint: Color) -> Label:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	var ic := TextureRect.new()
	ic.texture = load(icon_path)
	ic.modulate = tint
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.custom_minimum_size = Vector2(12, 12)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	h.add_child(ic)
	var l := _label("", 8, Color("#ffe8a8"))
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(l)
	cur_box.add_child(h)
	return l


# ------------------------------------------------------------ cập nhật
func _process(delta: float) -> void:
	region_label.visible = not is_busy()
	var p = GS.player
	if p != null:
		hp_bar.size.x = float(hp_bar.get_meta("w")) * clampf(p.hp / p.max_hp, 0.0, 1.0)
		st_bar.size.x = float(st_bar.get_meta("w")) * clampf(p.stamina / p.max_stamina, 0.0, 1.0)
		hp_val.text = "%d/%d" % [ceili(minf(p.hp, 99999)), int(minf(p.max_hp, 99999))]
		st_val.text = "%d/%d" % [ceili(p.stamina), int(p.max_stamina)]
		var rot := float(SaveManager.g("kael_status/rot_corruption", 0))
		rot_bar.size.x = float(rot_bar.get_meta("w")) * clampf(rot / 100.0, 0.0, 1.0)
		rot_val.text = "%d%%" % int(rot)
		if _rot_blink > 0.0:
			_rot_blink -= delta
			rot_frame.modulate = Color(1.6, 0.8, 1.8, 1.0) if int(_rot_blink * 8.0) % 2 == 0 else Color(1, 1, 1, 0.35)
			if _rot_blink <= 0.0:
				rot_frame.modulate = Color.WHITE
		_update_cd(q_box, p.q_cd / p.Q_COOLDOWN)
		_update_cd(e_box, p.e_cd / p.E_COOLDOWN)
		var it = p.nearest_interactable() if not get_tree().paused and not dialog_panel.visible else null
		head_prompt.visible = it != null
		if it != null:
			_prompt_t += delta
			# hiện ngay trên đầu NPC / trên đỉnh vật
			var lift := -50.0
			var sp: Vector2 = it.get_viewport().get_canvas_transform() * (it.global_position + Vector2(0, lift))
			head_prompt.position = sp.round() + Vector2(0, round(sin(_prompt_t * 4.0)))
			var txt: String = it.interact_text()
			if txt.begins_with("Nói chuyện"):
				txt = "Nói chuyện"
			if head_text.text != txt:
				head_text.text = txt
				var tw := head_text.get_theme_font("font").get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT_M + 1).x
				var w := ceilf(tw) + 24.0
				head_bg.size = Vector2(w, 17)
				head_bg.position = Vector2(-roundf(w / 2.0), -19)
				head_key.position = head_bg.position + Vector2(4, 3)
				head_text.position = head_bg.position + Vector2(19, 0)
				head_text.size = Vector2(tw + 4.0, 17)
	(vignette.material as ShaderMaterial).set_shader_parameter("strength", GS.darkness() * 0.85)
	_update_boss()
	# Thông báo không được đè lên tên & thanh máu boss: đẩy xuống dưới thanh boss khi nó hiện.
	toast_box.position.y = 44.0 if (boss_root != null and boss_root.visible) else 22.0
	for t in toast_box.get_children():
		var life: float = t.get_meta("life") - delta
		t.set_meta("life", life)
		t.modulate.a = clampf(life, 0.0, 1.0)
		if life <= 0.0:
			t.queue_free()


func _update_cd(box: Control, frac: float) -> void:
	var cd: ColorRect = box.get_node("CD")
	cd.size.y = float(cd.get_meta("h", 24.0)) * clampf(frac, 0.0, 1.0)


func _update_boss() -> void:
	if boss_root != null and boss_root.get_meta("manual_boss", false):
		return
	var show := false
	for b in get_tree().get_nodes_in_group("boss"):
		if is_instance_valid(b) and not b.dead and b.engaged and GS.player != null and b.global_position.distance_to(GS.player.global_position) < 260:
			show = true
			boss_bar.size.x = 198.0 * clampf(b.hp / b.max_hp, 0.0, 1.0)
			boss_label.text = b.get("boss_name") if b.get("boss_name") != null else "KỴ SĨ HƯ KHÔNG"
	boss_root.visible = show


func set_head_prompt_3d(ui_pt: Vector2, label_text: String) -> void:
	if head_prompt == null:
		return
	head_prompt.visible = true
	head_key.visible = false
	var full_txt: String = "[F] " + label_text
	head_text.text = full_txt
	var tw: float = maxf(36.0, float(full_txt.length()) * 4.3 + 10.0)
	var total_w: float = tw + 6.0
	var total_h: float = 14.0
	head_bg.position = Vector2(-total_w * 0.5, -total_h)
	head_bg.size = Vector2(total_w, total_h)
	head_text.position = Vector2(-total_w * 0.5 + 4.0, -total_h + 0.5)
	head_text.size = Vector2(tw, 13.0)
	head_prompt.position = Vector2(clampf(ui_pt.x, total_w * 0.5 + 4.0, 476.0 - total_w * 0.5), clampf(ui_pt.y, 18.0, 260.0)).round()


func _refresh_objectives() -> void:
	for i in range(item_slots.size()):
		var n := int(GS.items[GS.ITEM_IDS[i]])
		var slot := item_slots[i]
		(slot.get_node("Count") as Label).text = str(n)
		slot.modulate = Color.WHITE if n > 0 else Color(1, 1, 1, 0.45)
	if god_label:
		god_label.visible = GS.god_mode
	cur_crystal.text = "%d Pha Lê" % GS.crystals
	cur_ash.text = "%d Tro Hư Không" % GS.ash
	cur_crown.text = "%d Vàng" % SaveManager.gold()
	cur_crown.get_parent().visible = SaveManager.gold() > 0 or int(SaveManager.g("kael_status/current_chapter", 0)) >= 1
	if name_label:
		name_label.text = str(SaveManager.g("kael_status/assumed_name", "???"))
	var story = GS.main.story if GS.main and "story" in GS.main and GS.main.story else null
	obj_label.text = story.objective_text() if story else ""


func _show_victory() -> void:
	if dialog_panel.visible or menu_panel.visible:
		get_tree().create_timer(1.0, true, false, true).timeout.connect(_show_victory)
		return
	victory_panel.visible = true
	get_tree().paused = true


# ------------------------------------------------------------ API
## Gõ 1905 ở bất cứ đâu: bật/tắt bất tử. (Phím 1 vừa dùng Bình Hồi Máu thì được hoàn lại.)
func _cheat_input(event: InputEvent) -> void:
	if not (event is InputEventKey and event.pressed and not event.echo):
		return
	var k: int = event.physical_keycode
	var d := -1
	if k >= KEY_0 and k <= KEY_9:
		d = k - KEY_0
	elif k >= KEY_KP_0 and k <= KEY_KP_9:
		d = k - KEY_KP_0
	if d < 0:
		_cheat_buf = ""
		return
	_cheat_buf = (_cheat_buf + str(d)).right(4)
	if _cheat_buf == "1905":
		_cheat_buf = ""
		GS.god_mode = not GS.god_mode
		var p = GS.player
		if p and p.last_item_used == "potion" and Time.get_ticks_msec() - p.last_item_time < 4000:
			GS.items["potion"] = int(GS.items["potion"]) + 1
			p.hp = p.hp_before_item
			p.last_item_used = ""
		if p and GS.god_mode:
			p.hp = p.max_hp
		toast("Cheat: BẤT TỬ " + ("BẬT" if GS.god_mode else "TẮT"))
		GS.inventory_changed.emit()


## Tên vùng hiện mờ dần ở giữa phía trên màn hình
## Prologue (500 năm trước): ẩn đồng hồ, ngày và mini map
## Chương 1 Cảnh 1: trước khi uống bát thuốc của Lyra, chưa có HUD máu/thể lực
func set_vitals(on: bool) -> void:
	hp_bg.visible = on
	st_frame.visible = on


func show_rot(on: bool) -> void:
	rot_frame.visible = on


## Thanh mục rữa nhấp nháy (cơn nhói buốt từ cánh tay trái)
func blink_rot(t := 2.4) -> void:
	rot_frame.visible = true
	_rot_blink = t


var _in_flashback := false


func set_flashback(on: bool) -> void:
	_in_flashback = on
	if minimap:
		minimap.visible = not on
	if clock_ui:
		clock_ui.visible = not on
	cur_box.visible = not on
	if rot_frame:
		rot_frame.visible = not on
	if q_box:
		q_box.visible = not on
	if e_box:
		e_box.visible = not on


func show_region(name: String) -> void:
	region_label.text = "— " + name + " —"
	if _region_tw:
		_region_tw.kill()
	_region_tw = create_tween()
	_region_tw.tween_property(region_label, "modulate:a", 1.0, 0.5)
	_region_tw.tween_interval(2.5)
	_region_tw.tween_property(region_label, "modulate:a", 0.0, 1.0)


func toast(text: String) -> void:
	var l := _label(text, FONT_S, Color("#fff2c0"))
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.custom_minimum_size = Vector2(280, 0)
	l.set_meta("life", 4.5)
	toast_box.add_child(l)
	while toast_box.get_child_count() > 4:
		var c := toast_box.get_child(0)
		toast_box.remove_child(c)
		c.queue_free()


## lines: Array của [người nói, nội dung]
func show_dialog(lines: Array, on_done := Callable()) -> void:
	menu_panel.visible = false
	if help_panel != null:
		help_panel.visible = false
	if minimap != null:
		minimap.visible = false
	# Chữ trong ( ) là ghi chú kịch bản cho người làm game, không hiển thị cho người chơi
	_dialog_lines = []
	for ln in lines:
		var t := strip_notes(str(ln[1]))
		if t != "":
			_dialog_lines.append([ln[0], t])
	_dialog_idx = 0
	if _dialog_lines.is_empty():
		if on_done.is_valid():
			on_done.call()
		return
	_dialog_done = on_done
	dialog_panel.visible = true
	_show_line()
	get_tree().paused = true


func _show_line() -> void:
	var ln: Array = _dialog_lines[_dialog_idx]
	dialog_name.text = strip_notes(str(ln[0]))
	dialog_text.text = ln[1]
	_set_portrait(str(ln[0]))


## Người nói -> [id chân dung, màu nhuộm]. Thứ tự quan trọng (tên dài trước).
const PORTRAITS := [
	["Haldor","haldor",Color.WHITE],
	["Orin", "orin_bees", Color.WHITE], ["Eron", "eron", Color.WHITE], ["Mira", "mira", Color.WHITE],
	["Người phụ nữ tị nạn", "refugee_woman", Color.WHITE], ["Đứa trẻ", "village_boy", Color.WHITE],
	["Kael", "kael", Color.WHITE], ["???", "kael", Color.WHITE],
	["Vệ Thần", "guardian", Color.WHITE], ["Clara", "clara", Color.WHITE], ["Julian", "noble", Color.WHITE],
	["Soren", "mage", Color.WHITE], ["Mort", "elder", Color(0.82, 0.80, 0.76)], ["Người Đàn Ông Tị Nạn", "porter", Color(0.80, 0.78, 0.74)],
	["Cung thủ Tiên Tộc", "aelion", Color.WHITE], ["Aelion", "aelion", Color.WHITE],
	["Chiến binh Người Lùn", "thrain", Color.WHITE], ["Thrain", "thrain", Color.WHITE],
	["Lyra (Biến dị)", "lyra_dark", Color.WHITE], ["Nữ tu Lyra", "lyra", Color.WHITE], ["Lyra", "lyra_dark", Color.WHITE],
	["Maren", "elder", Color.WHITE], ["Orin", "elder", Color(0.85, 0.82, 0.9)],
	["Ông lão", "elder", Color.WHITE], ["Ông cụ", "elder", Color.WHITE], ["Cụ già", "elder", Color.WHITE],
	["Bà cụ", "elder_f", Color.WHITE], ["Garan", "garan", Color.WHITE], ["Lính gác", "guard", Color.WHITE],
	["Bram", "merchant", Color(0.75, 0.85, 1.0)], ["Toma", "merchant", Color.WHITE], ["Thương nhân", "merchant", Color.WHITE],
	["Bóng Ma Non", "wraith", Color(0.7, 0.95, 1.0)], ["Malakor", "malakor", Color.WHITE],
	["Tide", "elder", Color(0.85, 0.85, 0.95)], ["Hanna", "lady", Color.WHITE], ["Doran", "lord", Color(0.85, 0.7, 0.65)],
	["Lena", "noble", Color(0.35, 0.33, 0.4)], ["Aldous", "mage", Color(0.9, 0.8, 0.8)], ["Vex", "ranger", Color(0.6, 0.6, 0.7)],
	["Fenn", "porter", Color.WHITE], ["Rolf", "guard", Color.WHITE], ["Lính canh", "guard", Color.WHITE],
	["khuân vác", "porter", Color(0.85, 0.85, 0.8)], ["Dân chài", "porter", Color.WHITE],
	["tị nạn", "ranger", Color(0.75, 0.72, 0.7)], ["Người bệnh", "ranger", Color(0.6, 0.68, 0.62)],
]
var _portrait_cache := {}


func _portrait_tex(id: String) -> Texture2D:
	if not _portrait_cache.has(id):
		var p := "res://assets/portraits/%s.png" % id
		_portrait_cache[id] = load(p) if ResourceLoader.exists(p) else null
	return _portrait_cache[id]


## Vị trí mặt trong ảnh bán thân (theo chiều cao 456): y mắt, khoảng mắt tới miệng, x giữa mặt. Giống web3d/src/engine/ui.js.
const FACES := {
	"haldor": [145, 80, 292], "aelion": [80, 44, 200], "clara": [147, 60, 225], "elder": [110, 58, 272], "elder_f": [142, 65, 155],
	"eron": [137, 68, 290], "garan": [87, 51, 225], "guard": [133, 54, 202], "kael": [121, 55, 307], "kael_prologue": [123, 56, 325],
	"lady": [139, 68, 242], "lord": [143, 68, 170], "lyra": [108, 51, 285], "lyra_dark": [80, 42, 307], "mage": [121, 59, 145],
	"malakor": [73, 44, 377], "merchant": [145, 67, 270], "mira": [129, 66, 280], "noble": [105, 61, 255], "orin_bees": [164, 70, 230],
	"porter": [112, 59, 267], "ranger": [125, 59, 270], "refugee_woman": [179, 69, 295], "thrain": [151, 47, 287], "village_boy": [180, 76, 220],
	"wraith": [100, 58, 260], "guardian": [162, 50, 294],
}
const FACE := 19.0   # khoảng mắt tới miệng trên màn hình, để mọi mặt to bằng nhau


func _set_portrait(speaker: String) -> void:
	var id := ""
	var tint := Color.WHITE
	for e in PORTRAITS:
		if speaker == e[0] or (e[0] != "Lyra" and e[0] in speaker):
			id = e[1]
			tint = e[2]
			break
	var bust_id := "kael_prologue" if (id == "kael" and SaveManager.quest("MQ_00_PROLOGUE_WAR") == "ACTIVE") else id
	var bust := _portrait_tex(bust_id) if bust_id != "" else null
	var face: Texture2D = null   # chỉ dùng ảnh bán thân cho mọi nhân vật
	dialog_bust.visible = bust != null
	dialog_face_box.visible = false
	if bust:
		dialog_bust.texture = bust
		var hd_bust := bust.get_height() > 220
		dialog_bust.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR if hd_bust else CanvasItem.TEXTURE_FILTER_NEAREST
		var bh: float = 152.0 if hd_bust else float(bust.get_height())
		var bw: float = roundf(bh * float(bust.get_width()) / maxf(1.0, float(bust.get_height()))) if hd_bust else float(bust.get_width())
		dialog_bust.size = Vector2(bw, bh)
		dialog_bust.modulate = tint
		# đứng bên trái, phần thân dưới khuất sau khung thoại
		dialog_bust.position = Vector2(46, dialog_panel.position.y + 20 - bh)
		if hd_bust and FACES.has(bust_id):
			var f: Array = FACES[bust_id]
			var k: float = FACE / float(f[1])
			var full: float = 456.0 * k
			var py: float = dialog_panel.position.y
			var top: float = maxf(py + 12.0 - full, py - 88.0 - float(f[0]) * k)
			# phần thân dưới mép khung thoại cắt bỏ
			var shown: float = minf(full, py + 16.0 - top)
			var cut := AtlasTexture.new()
			cut.atlas = bust
			cut.region = Rect2(0, 0, bust.get_width(), float(bust.get_height()) * shown / full)
			dialog_bust.texture = cut
			dialog_bust.size = Vector2(full * float(bust.get_width()) / float(bust.get_height()), shown)
			dialog_bust.position = Vector2(maxf(8.0, 135.0 - float(f[2]) * k), top)
	if face:
		dialog_face.texture = face
		dialog_face.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR if face.get_height() > 64 else CanvasItem.TEXTURE_FILTER_NEAREST
		dialog_face.modulate = tint


func _advance_dialog() -> void:
	_dialog_idx += 1
	if _dialog_idx >= _dialog_lines.size():
		dialog_panel.visible = false
		dialog_bust.visible = false
		_close_ui()
		if _dialog_done.is_valid():
			var cb := _dialog_done
			_dialog_done = Callable()
			cb.call()
	else:
		_show_line()


var _menu_bottom := false
var _menu_sel := 0
var _menu_items: Array[PanelContainer] = []
var _menu_regex := RegEx.create_from_string("\\[[^\\]]*\\]\\s*")
static var _paren_regex := RegEx.create_from_string("\\([^()]*\\)")
static var _space_regex := RegEx.create_from_string("[ \\t]{2,}")


## Bỏ mọi đoạn trong ( ) (ghi chú/diễn xuất trong kịch bản) và dọn khoảng trắng thừa.
static func strip_notes(t: String) -> String:
	var prev := ""
	while prev != t:  # xử lý cả ngoặc lồng nhau
		prev = t
		t = _paren_regex.sub(t, "", true)
	t = _space_regex.sub(t, " ", true)
	t = t.replace(" .", ".").replace(" ,", ",").replace(" !", "!").replace(" ?", "?").replace(" …", "…")
	return t.strip_edges()


## options: Array của {text, enabled, cb}
func show_menu(title: String, desc: String, options: Array, cancelable := true, bottom_dialog := false) -> void:
	_menu_cancelable = cancelable
	if help_panel != null:
		help_panel.visible = false
	if minimap != null:
		minimap.visible = false
	dialog_panel.visible = false
	dialog_bust.visible = false
	# Nếu tiêu đề khớp với một nhân vật có chân dung (Thương nhân, Garan, Lyra...), hiện như khung hội thoại phía dưới kèm chân dung!
	var has_npc_portrait := false
	for e in PORTRAITS:
		if title == e[0] or (e[0] != "Lyra" and e[0] in title):
			has_npc_portrait = true
			break
	_menu_bottom = bottom_dialog or has_npc_portrait
	menu_title.text = strip_notes(title)
	menu_desc.text = strip_notes(desc)
	menu_desc.visible = desc != ""
	_menu_opts = options
	for c in menu_list.get_children():
		c.queue_free()
	var w_item := 384.0 if _menu_bottom else 340.0
	_menu_items.clear()
	_menu_sel = -1
	for i in range(options.size()):
		var o: Dictionary = options[i]
		# Không đánh số, bỏ các nhãn trong ngoặc vuông: lựa chọn đang trỏ tới sẽ sáng lên
		var txt := strip_notes(_menu_regex.sub(str(o["text"]), "", true))
		var item := PanelContainer.new()
		item.custom_minimum_size = Vector2(w_item, 0)
		var ol := _label(txt, FONT_S, Color.WHITE)
		ol.name = "Text"
		ol.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		ol.custom_minimum_size = Vector2(w_item - 8, 0)
		ol.mouse_filter = Control.MOUSE_FILTER_IGNORE
		item.add_child(ol)
		if o["enabled"]:
			item.mouse_filter = Control.MOUSE_FILTER_STOP
			item.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
			var idx := i
			item.gui_input.connect(func(ev: InputEvent):
				if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
					_choose(idx))
			item.mouse_entered.connect(func(): _menu_select(idx))
			if _menu_sel < 0:
				_menu_sel = i
		menu_list.add_child(item)
		_menu_items.append(item)
	_menu_select(maxi(_menu_sel, 0))
	var hint_l := menu_panel.find_child("Hint", true, false) as Label
	if hint_l:
		hint_l.text = "W/S chọn  ·  F / Enter xác nhận" + ("  ·  Esc đóng" if cancelable else "")
	menu_panel.custom_minimum_size = Vector2(400 if _menu_bottom else 352, 56)
	menu_panel.size = Vector2(400 if _menu_bottom else 352, 56)
	menu_panel.visible = true
	if has_npc_portrait:
		_set_portrait(title)
	_center_menu.call_deferred()
	get_tree().paused = true


func _menu_select(i: int) -> void:
	if _menu_items.is_empty():
		return
	_menu_sel = clampi(i, 0, _menu_items.size() - 1)
	for k in range(_menu_items.size()):
		var item: PanelContainer = _menu_items[k]
		var on := k == _menu_sel
		var enabled: bool = _menu_opts[k]["enabled"]
		var sb := StyleBoxFlat.new()
		sb.content_margin_left = 4
		sb.content_margin_right = 4
		sb.content_margin_top = 1
		sb.content_margin_bottom = 1
		if on and enabled:
			sb.bg_color = Color(0.95, 0.78, 0.36, 0.22)
			sb.border_color = Color("#e8c46a")
			sb.border_width_left = 2
		else:
			sb.bg_color = Color(0, 0, 0, 0)
		item.add_theme_stylebox_override("panel", sb)
		var lbl := item.get_node("Text") as Label
		if not enabled:
			lbl.add_theme_color_override("font_color", Color(0.45, 0.45, 0.5))
		elif on:
			lbl.add_theme_color_override("font_color", Color("#fff4c8"))
		else:
			lbl.add_theme_color_override("font_color", Color(0.62, 0.58, 0.52))


func _menu_move(step: int) -> void:
	if _menu_items.is_empty():
		return
	var n := _menu_items.size()
	var i := _menu_sel
	for _k in range(n):
		i = posmod(i + step, n)
		if _menu_opts[i]["enabled"]:
			break
	_menu_select(i)


func _center_menu() -> void:
	menu_panel.reset_size()
	if _menu_bottom:
		menu_panel.position = Vector2(40, maxf(96.0, 260.0 - menu_panel.size.y))
		if dialog_bust.visible:
			dialog_bust.position = Vector2(46, maxf(2.0, menu_panel.position.y + 16.0 - dialog_bust.size.y))
	else:
		menu_panel.position = Vector2(64, maxf(4.0, roundf((270.0 - menu_panel.size.y) / 2.0)))


func _choose(i: int) -> void:
	if i >= _menu_opts.size():
		return
	var o: Dictionary = _menu_opts[i]
	if not o["enabled"]:
		return
	var cb: Callable = o["cb"]
	if cb.is_valid():
		menu_panel.visible = false
		dialog_bust.visible = false
		_close_ui()
		cb.call()


func _close_ui() -> void:
	_closed_at = Time.get_ticks_msec()
	if not dialog_panel.visible and not menu_panel.visible and not victory_panel.visible:
		dialog_bust.visible = false
		get_tree().paused = false
		if minimap != null:
			minimap.visible = not _in_flashback and not get_meta("no_minimap", false)


func recently_closed() -> bool:
	return Time.get_ticks_msec() - _closed_at < 200


func is_busy() -> bool:
	return (game_menu != null and game_menu.visible) or world_map.visible or dialog_panel.visible or menu_panel.visible or victory_panel.visible


func _unhandled_input(event: InputEvent) -> void:
	_cheat_input(event)
	if game_menu != null and game_menu.visible:
		return
	if event is InputEventKey and event.pressed and not event.echo and event.physical_keycode in [KEY_M, KEY_ESCAPE]:
		var cs: Node = _hd2d_host()
		if cs != null and not get_tree().paused and not is_busy():
			open_game_menu("map" if event.physical_keycode == KEY_M else "", cs)
			get_viewport().set_input_as_handled()
			return
	if event is InputEventKey and event.pressed and not event.echo and (event.physical_keycode == KEY_M or (world_map.visible and event.physical_keycode == KEY_ESCAPE)):
		if not dialog_panel.visible and not menu_panel.visible and not victory_panel.visible:
			world_map.visible = not world_map.visible
			get_tree().paused = world_map.visible
			get_viewport().set_input_as_handled()
			return
	if victory_panel.visible:
		if event.is_action_pressed("interact") or event.is_action_pressed("ui_close"):
			victory_panel.visible = false
			_close_ui()
			get_viewport().set_input_as_handled()
		return
	if dialog_panel.visible:
		if event.is_action_pressed("interact") or event.is_action_pressed("attack") or event.is_action_pressed("ui_close"):
			get_viewport().set_input_as_handled()
			_advance_dialog()
		return
	if menu_panel.visible:
		if event.is_action_pressed("menu_1"):
			_choose(0)
		elif event.is_action_pressed("menu_2"):
			_choose(1)
		elif event.is_action_pressed("menu_3"):
			_choose(2)
		elif event.is_action_pressed("menu_4"):
			_choose(3)
		elif event.is_action_pressed("menu_5"):
			_choose(4)
		elif event is InputEventKey and event.pressed and (event.physical_keycode in [KEY_W, KEY_UP]):
			_menu_move(-1)
		elif event is InputEventKey and event.pressed and (event.physical_keycode in [KEY_S, KEY_DOWN]):
			_menu_move(1)
		elif event is InputEventKey and event.pressed and not event.echo and (event.physical_keycode in [KEY_ENTER, KEY_KP_ENTER, KEY_SPACE]):
			_choose(_menu_sel)
		elif event.is_action_pressed("interact"):
			_choose(_menu_sel)
		elif event.is_action_pressed("ui_close") and _menu_cancelable:
			menu_panel.visible = false
			_close_ui()
		get_viewport().set_input_as_handled()
		return
	if event is InputEventKey and event.pressed and not event.echo and event.physical_keycode == KEY_ESCAPE:
		if get_tree().paused:
			return
		_open_pause_menu()
		get_viewport().set_input_as_handled()


func _hd2d_host() -> Node:
	## Cảnh Chương 1 3D (Peacehaven) đang chứa HUD. Màn Mở đầu là hồi ức nên KHÔNG có menu này
	## (người dùng): ở đó Esc vẫn mở menu tạm dừng gọn như cũ.
	var n: Node = get_parent()
	while n != null:
		if n.has_method("cycle_tod"):
			return n
		n = n.get_parent()
	var cs: Node = get_tree().current_scene
	if cs != null and cs.has_method("cycle_tod"):
		return cs
	return null


func open_game_menu(tab: String = "", host: Node = null) -> void:
	if game_menu == null:
		return
	if minimap != null:
		minimap.visible = false
	game_menu.call("open", tab, host if host != null else _hd2d_host())


func _open_pause_menu() -> void:
	var cur_scene: Node = get_tree().current_scene
	var in_3d_peacehaven: bool = cur_scene != null and cur_scene.has_method("cycle_tod")
	var in_3d_prologue: bool = cur_scene != null and cur_scene.has_method("is_hd2d_prologue")
	if in_3d_peacehaven or in_3d_prologue:
		var opts_3d: Array = [
			{"text": "Tiếp tục chơi", "enabled": true, "cb": func(): pass},
		]
		if in_3d_peacehaven:
			opts_3d.append({"text": "Nhật ký Chương 1 & Codex  [C]", "enabled": cur_scene.has_method("_open_codex_journal"), "cb": func():
				if cur_scene != null and cur_scene.has_method("_open_codex_journal"):
					cur_scene.call("_open_codex_journal")})
			opts_3d.append({"text": "Đổi thời gian trong ngày  [T]", "enabled": true, "cb": func():
				if cur_scene != null and cur_scene.has_method("cycle_tod"):
					cur_scene.call("cycle_tod")})
			opts_3d.append({"text": "Chơi Mở đầu · Tháp Nhật Thực (3D HD-2D)", "enabled": true, "cb": func():
				get_tree().paused = false
				get_tree().change_scene_to_file("res://scenes/HD2D_Prologue.tscn")})
		else:
			opts_3d.append({"text": "Chơi lại Mở đầu · Tháp Nhật Thực (3D)", "enabled": true, "cb": func():
				get_tree().paused = false
				get_tree().change_scene_to_file("res://scenes/HD2D_Prologue.tscn")})
			opts_3d.append({"text": "Chơi Chương 1 · Làng Peacehaven & Nhà Thờ (3D HD-2D)", "enabled": true, "cb": func():
				get_tree().paused = false
				get_tree().change_scene_to_file("res://scenes/HD2D_Peacehaven.tscn")})
		opts_3d.append({"text": "Chuyển sang bản 2D đầy đủ cốt truyện", "enabled": true, "cb": func():
			get_tree().paused = false
			get_tree().change_scene_to_file("res://scenes/Main.tscn")})
		var desc_3d: String = "Mở đầu · Tháp Nhật Thực (HD-2D 3D)" if in_3d_prologue else "Chương 1 · Làng Peacehaven & Nhà Thờ (HD-2D 3D)"
		show_menu("MENU GAME", desc_3d, opts_3d, true, false)
		return
	var opts := [
		{"text": "Tiếp tục chơi", "enabled": true, "cb": func(): pass},
		{"text": "Nhật ký nhiệm vụ & Codex  [C]", "enabled": GS.story != null, "cb": func():
			if GS.story != null:
				GS.story.open_journal()},
		{"text": "Bản đồ Thế giới  [M]", "enabled": not _in_flashback, "cb": func():
			world_map.visible = true
			get_tree().paused = true},
		{"text": "Lưu tiến trình", "enabled": GS.story != null and SaveManager.quest("MQ_00_PROLOGUE_WAR") != "ACTIVE" and not GS.story.cutscene, "cb": func():
			if GS.story != null:
				GS.story.checkpoint()},
		{"text": "Trải nghiệm Mở đầu · Tháp Nhật Thực (3D HD-2D)", "enabled": true, "cb": func():
			get_tree().paused = false
			get_tree().change_scene_to_file("res://scenes/HD2D_Prologue.tscn")},
		{"text": "Trải nghiệm Làng Peacehaven (3D HD-2D)", "enabled": true, "cb": func():
			get_tree().paused = false
			get_tree().change_scene_to_file("res://scenes/HD2D_Peacehaven.tscn")},
	]
	show_menu("MENU GAME", "Tàn Dư Của Bình Minh", opts, true, false)
