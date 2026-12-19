extends RefCounted
## Nhiệm vụ chính Chương 1 kéo dài (v1.00) — giữ khung cũ (3 Thảo Mộc -> Hầm Mộ -> 3 lựa chọn về Lyra),
## chen thêm 6 chặng:
##  1. Hoa không dễ hái: bông trên Vách Đá phía Bắc (dây leo đứt, phải đẩy khúc gỗ làm dốc),
##     bông trong Hang Sói Bờm Mặt Trời (phải hạ con sói), bông trong Rừng Dawnlight chỉ nở lúc giữa trưa.
##  2. Xác hươu bị hút cạn + Mảnh Pha Lê Tím -> mang về hỏi Garan (kim loại Hư Không).
##  3. Điều tra trong làng: lời kể của dân làng (gặp theo lịch trình) + lén đọc sổ của Maren ở nhà thờ.
##  4. Đêm đầu tiên: bám theo bóng người trùm áo từ nhà thờ ra nghĩa trang, nhặt chìa khóa hầm.
##  5. Hầm mộ nhiều tầng: Tầng Một (câu đố thắp nến), Tầng Hai (quái canh mộ), nhật ký Lyra rải rác.
##  6. Hậu quả: sáng hôm sau làng phản ứng theo nhánh đã chọn + Maren đối chất với Kael.
## Script chủ peacehaven_3d.gd gọi: build(), handles()/interact(), talk(), interactable_ok(), refresh(), tick(),
## apply_atmosphere(), region_name(), npc_marker(), objective(), curtain(), collect_herb(), run_aftermath().

const B := preload("res://scripts/hd2d/ch1_builders.gd")
const SCHED := preload("res://scripts/hd2d/npc_schedule.gd")
const O := preload("res://scripts/hd2d/octo_terrain.gd")

const ZONES: Array[String] = ["cliff", "den", "crypt_f1", "crypt_f2"]
const MQ := "MQ_01_ROTTING_PRAYER"
const WITNESSES: Array[String] = ["hanna", "elder_f", "fenn", "rolf", "bram"]
const NEED_WITNESSES: int = 4
## Thứ tự thắp nến: hành trình Mặt Trời — mọc (Đông), đứng bóng (Nam), lặn (Tây), nửa đêm (Bắc)
const CANDLE_ORDER: Array[String] = ["e", "s", "w", "n"]
const NOON_FROM: float = 660.0
const NOON_TO: float = 780.0

var h
var _wolf: Node3D = null
var _crypt_foes: Array = []
var _candles: Dictionary = {}      # id -> {flame, light}
var _candle_seq: Array = []
var _hooded: Node3D = null
var _hood: Dictionary = {}         # trạng thái bám theo
var _ramp: Node3D = null
var _vine: Node3D = null


# ------------------------------------------------------------------------------ dữ liệu
func g(k: String, def = null):
	return SaveManager.g("ch01_main/" + k, def)


func sset(k: String, v) -> void:
	SaveManager.s("ch01_main/" + k, v)


func _list_has(k: String, v: String) -> bool:
	return v in (g(k, []) as Array)


func _list_add(k: String, v: String) -> void:
	var a: Array = g(k, [])
	if not v in a:
		a.append(v)
		sset(k, a)


func stage() -> int:
	return SaveManager.stage(MQ)


func active() -> bool:
	return SaveManager.quest(MQ) == "ACTIVE"


func outcome() -> String:
	return str(SaveManager.flag("mq01_outcome"))


func witness_count() -> int:
	return (g("witness", []) as Array).size()


func investigation_done() -> bool:
	return bool(g("garan_done", false)) and witness_count() >= NEED_WITNESSES and bool(g("ledger_done", false))


func hold_clock() -> bool:
	return h._is_night and outcome() == "NONE" and h._cur_zone in ["crypt", "crypt_f1", "crypt_f2"]


func is_noon() -> bool:
	return h._minutes >= NOON_FROM and h._minutes < NOON_TO


# ------------------------------------------------------------------------------ dựng cảnh
func build(host) -> void:
	h = host
	for zid in ZONES:
		var root: Node3D = Node3D.new()
		root.name = "Zone_" + zid
		root.position = h.ZONE_OFFSETS[zid]
		root.visible = false
		h.add_child(root)
		h._zone_roots[zid] = root
	h._zone_refs["cliff"] = _build_cliff(h._zone_roots["cliff"])
	h._zone_refs["den"] = _build_den(h._zone_roots["den"])
	h._zone_refs["crypt_f1"] = _build_crypt_f1(h._zone_roots["crypt_f1"])
	h._zone_refs["crypt_f2"] = _build_crypt_f2(h._zone_roots["crypt_f2"])
	h._zone_refs["woods_main"] = _build_woods_extras(h._zone_roots["woods"])
	_octo_restyle()
	h._zone_refs["church_main"] = _build_church_ledger(h._zone_roots["church"])
	h._zone_refs["village_main"] = _build_village_extras(h._zone_roots["village"])

	# --- Rừng Dawnlight ---
	h._add_interactable("woods", "mq_to_cliff", "Tới Vách Đá phía Bắc", Vector3(-5.6, 0.0, -9.4), 2.6)
	h._add_interactable("woods", "mq_to_den", "Lần theo dấu chân sói", Vector3(-10.6, 0.0, 6.6), 2.6)
	h._add_interactable("woods", "mq_corpse", "Xem xác con hươu", Vector3(5.6, 0.0, -4.0), 2.0)
	# --- Vách Đá ---
	h._add_interactable("cliff", "mq_cliff_exit", "Về Rừng Dawnlight", Vector3(0.0, 0.0, 8.4), 2.6)
	h._add_interactable("cliff", "mq_vine", "Bám dây leo trèo lên", Vector3(5.0, 0.0, -2.2), 1.8)
	h._add_interactable("cliff", "mq_log", "Đẩy khúc gỗ đổ tựa vào vách đá", Vector3(-5.2, 0.0, 1.6), 2.0)
	h._add_interactable("cliff", "mq_herb_cliff", "Hái Thảo Mộc Ánh Sáng", Vector3(6.2, 2.4, -4.9), 1.7)
	# --- Hang Sói ---
	h._add_interactable("den", "mq_den_exit", "Về Rừng Dawnlight", Vector3(9.4, 0.0, 2.0), 2.6)
	h._add_interactable("den", "mq_herb_den", "Hái Thảo Mộc Ánh Sáng", Vector3(-0.6, 0.0, -4.6), 1.8)
	# --- Làng & nhà thờ ---
	h._add_interactable("church", "mq_ledger", "Lén xem cuốn sổ trên bàn", Vector3(-4.7, 0.0, -2.2), 1.6)
	h._add_interactable("village", "mq_crypt_key", "Nhặt vật lấp lánh dưới chân bia mộ", Vector3(14.1, 0.0, -10.6), 1.6)
	# --- Hầm mộ Tầng Một ---
	h._add_interactable("crypt_f1", "mq_f1_up", "Lên lại Nhà Thờ", Vector3(0.0, 0.0, 5.6), 2.2)
	h._add_interactable("crypt_f1", "mq_f1_plaque", "Đọc dòng chữ khắc trên bệ đá", Vector3(0.0, 0.0, 0.9), 1.6)
	h._add_interactable("crypt_f1", "mq_candle_e", "Thắp giá nến phía Đông", Vector3(4.2, 0.0, -0.6), 1.5)
	h._add_interactable("crypt_f1", "mq_candle_s", "Thắp giá nến phía Nam", Vector3(0.0, 0.0, 3.1), 1.4)
	h._add_interactable("crypt_f1", "mq_candle_w", "Thắp giá nến phía Tây", Vector3(-4.2, 0.0, -0.6), 1.5)
	h._add_interactable("crypt_f1", "mq_candle_n", "Thắp giá nến phía Bắc", Vector3(0.0, 0.0, -3.4), 1.5)
	h._add_interactable("crypt_f1", "mq_page_1", "Nhặt trang giấy kẹp trong quan tài đá", Vector3(-4.4, 0.0, 3.6), 1.6)
	h._add_interactable("crypt_f1", "mq_f1_down", "Xuống tầng dưới", Vector3(0.0, 0.0, -4.9), 1.8)
	# --- Hầm mộ Tầng Hai ---
	h._add_interactable("crypt_f2", "mq_f2_up", "Lên Tầng Một", Vector3(0.0, 0.0, 5.6), 2.2)
	h._add_interactable("crypt_f2", "mq_page_2", "Nhặt trang giấy trong hốc xương", Vector3(-6.0, 0.0, -2.0), 1.6)
	h._add_interactable("crypt_f2", "mq_page_3", "Nhặt trang giấy trên bệ đá", Vector3(6.0, 0.0, 1.6), 1.6)
	h._add_interactable("crypt_f2", "mq_f2_door", "Đi qua cửa đá vào phòng trong", Vector3(0.0, 0.0, -5.0), 2.0)

	# Bóng người trùm áo (thực ra là Maren) — chỉ hiện trong đêm bám theo
	_hooded = h._spawn_npc_in("village", "mq_hooded", "Bóng người trùm áo", "maren", Vector3(-9.0, 0.0, 1.0), 6)
	var hn: Dictionary = h._npc_dict("mq_hooded")
	(hn["spr"] as Sprite3D).modulate = Color(0.46, 0.42, 0.54)
	(hn["bub"] as Sprite3D).visible = false
	var lan: OmniLight3D = OmniLight3D.new()
	lan.light_color = Color(1.0, 0.72, 0.40)
	lan.light_energy = 1.4
	lan.omni_range = 4.0
	lan.position = Vector3(0.35, 1.1, 0.3)
	_hooded.add_child(lan)
	_hooded.visible = false

	_spawn_wolf()
	_spawn_crypt_foes()


func _mat(c: Color, rough: float = 0.9) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


func _glow(c: Color, e: float) -> StandardMaterial3D:
	var m: StandardMaterial3D = _mat(c)
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = e
	return m


func _herb_node(parent: Node3D, pos: Vector3) -> Node3D:
	var hnode: Node3D = Node3D.new()
	hnode.position = pos
	parent.add_child(hnode)
	var hspr: Sprite3D = B.add_prop_spr(hnode, "res://assets/hd2d/sun_herb.png", Vector3.ZERO, 0.011, false, Color(1.2, 1.15, 0.9), true)
	if hspr != null:
		hspr.shaded = false
	var hol: OmniLight3D = OmniLight3D.new()
	hol.light_color = Color(1.0, 0.88, 0.36)
	hol.light_energy = 1.55
	hol.omni_range = 4.6
	hol.position = Vector3(0.0, 0.75, 0.0)
	hnode.add_child(hol)
	return hnode


func _invisible_walls(parent: Node3D, rx: float, rz: float) -> void:
	var stone: StandardMaterial3D = _mat(Color(0.4, 0.4, 0.4))
	B.add_box(parent, Vector3(-rx, 1.5, 0.0), Vector3(0.6, 4.0, rz * 2.0), stone, true, false).visible = false
	B.add_box(parent, Vector3(rx, 1.5, 0.0), Vector3(0.6, 4.0, rz * 2.0), stone, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, -rz), Vector3(rx * 2.0, 4.0, 0.6), stone, true, false).visible = false
	B.add_box(parent, Vector3(0.0, 1.5, rz), Vector3(rx * 2.0, 4.0, 0.6), stone, true, false).visible = false


## Vách Đá phía Bắc: gờ đá cao 2.4m, dây leo mục, khúc gỗ đổ có thể đẩy thành dốc
func _build_cliff(p: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var ground: StandardMaterial3D = B.make_mat("res://assets/hd2d/ground_moss.png", Vector3(13.0, 10.0, 1.0), 0.96, Color(0.40, 0.46, 0.36))
	B.add_box(p, Vector3(0.0, -0.25, 0.0), Vector3(26.0, 0.5, 20.0), ground, true, false)
	B.add_road(p, Vector3(0.0, 0.02, 4.0), 9.0, 1.8, 90.0, Color(0.70, 0.64, 0.54))
	# Vách đá dựng đứng phía Bắc (khối đá gồ ghề, cao thấp lệch nhau)
	# Vách bậc thềm phía Bắc kiểu Octopath: nhiều tầng cỏ, thông trên đỉnh
	O.terrace(p, Vector3(-7.5, 0.0, -8.8), 9.5, 4.0, 3.8, 11, 2)
	O.terrace(p, Vector3(1.0, 0.0, -9.2), 8.0, 4.0, 4.6, 12, 2)
	O.terrace(p, Vector3(9.5, 0.0, -8.8), 7.0, 4.0, 4.0, 13, 2)
	O.terrace(p, Vector3(-9.2, 0.0, -5.6), 4.6, 2.6, 2.0, 14, 1)
	# Gờ đá: x 1.8..9.2, z -6.5..-3.0, mặt trên y = 2.4
	# Gờ đá = một bậc thềm cỏ cao 2.4m (mặt trên phẳng để đứng hái hoa)
	O.block(p, Vector3(5.5, 0.0, -4.75), 7.4, 3.5, 2.4)
	O.block(p, Vector3(8.6, 0.0, -5.2), 1.6, 2.4, 2.48)
	for bp in [Vector3(9.0, 2.4, -5.6), Vector3(3.0, 2.4, -6.0), Vector3(7.6, 2.4, -3.4)]:
		O.clump(p, bp, 0.03)
	O.pine(p, Vector3(8.8, 2.48, -5.8), 1, 0.024)
	for rp in [Vector3(-3.0, 0.0, -5.6), Vector3(10.4, 0.0, -2.6), Vector3(-9.6, 0.0, -3.4)]:
		B.add_prop_spr(p, "res://assets/env/rock2.png", rp, 0.032, true)
	B.add_prop_spr(p, "res://assets/env/rock.png", Vector3(1.0, 0.0, -2.2), 0.026, true)
	for i in range(18):
		O.clump(p, Vector3(-10.0 + float((i * 37) % 20), 0.0, -3.0 + float((i * 13) % 9)), 0.022)
	O.sun_shaft(p, Vector3(-3.0, 3.6, -5.0), 3.0, 9.0, 0.20)
	O.sun_shaft(p, Vector3(4.5, 4.4, -6.5), 2.2, 9.0, 0.16)
	# Dây leo rũ xuống từ mép gờ
	_vine = Node3D.new()
	_vine.position = Vector3(5.0, 0.0, -2.95)
	p.add_child(_vine)
	var vine_m: StandardMaterial3D = _mat(Color(0.30, 0.42, 0.20))
	for i in range(3):
		var vx: float = -0.3 + 0.3 * float(i)
		var seg: MeshInstance3D = B.add_box(_vine, Vector3(vx, 1.3, 0.0), Vector3(0.07, 2.4 - 0.2 * float(i), 0.05), vine_m, false, true)
		seg.rotation.z = 0.06 * float(i - 1)
	for i in range(5):
		B.add_box(_vine, Vector3(-0.35 + 0.18 * float(i), 1.6 - 0.3 * float(i % 3), 0.04), Vector3(0.14, 0.09, 0.04), _mat(Color(0.38, 0.56, 0.26)), false, false)
	# Khúc gỗ đổ (nằm ngang) — khi đẩy sẽ thành dốc lên gờ đá
	_ramp = Node3D.new()
	_ramp.position = Vector3(-5.0, 0.3, 1.6)
	p.add_child(_ramp)
	# thân gỗ thông đổ vẽ chi tiết: vỏ rãnh, rêu, mắt gỗ, mặt cắt vòng tuổi — va chạm của dốc là hộp riêng tạo khi đẩy
	O.fallen_log(_ramp, Vector3(0.0, 0.12, 0.0), 6.4, 0.44, 31)
	refs["herb"] = _herb_node(p, Vector3(6.2, 2.45, -4.9))
	# vòng cây phía trước & hai bên
	for i in range(14):
		var a: float = PI * 0.05 + PI * 0.9 * float(i) / 13.0
		var tp: Vector3 = Vector3(cos(a) * 12.0, 0.0, sin(a) * 9.2 - 1.0)
		if absf(tp.x) < 2.4:
			continue
		if tp.z > 4.5:
			B.add_prop_spr(p, "res://assets/env/bush.png" if i % 2 == 0 else "res://assets/env/fern.png", tp, 0.04, true)
		else:
			B._tag_tree(B.add_prop_spr(p, "res://assets/env/tree_pine.png" if i % 2 == 0 else "res://assets/env/tree_oak.png", tp, 0.056, true))
	_invisible_walls(p, 11.6, 9.0)
	return refs


## Đẩy khúc gỗ: xoay lên thành con dốc từ mặt đất (x=-3.4) tới mép Tây gờ đá (x=2.3, y=2.4)
func _raise_ramp(instant: bool) -> void:
	var p: Node3D = h._zone_roots["cliff"]
	var target_pos: Vector3 = Vector3(-0.85, 0.9, -4.6)
	var ang: float = atan2(2.4, 5.6)
	if instant:
		_ramp.position = target_pos
		_ramp.rotation.z = ang
	else:
		var tw: Tween = h.create_tween()
		tw.set_parallel(true)
		tw.tween_property(_ramp, "position", target_pos, 1.1).set_trans(Tween.TRANS_SINE)
		tw.tween_property(_ramp, "rotation:z", ang, 1.1).set_trans(Tween.TRANS_SINE)
		await tw.finished
	# Va chạm của dốc (hộp nghiêng, đi lên được vì góc ~23°)
	var col_root: Node3D = Node3D.new()
	# mặt trên dốc chạm đúng mặt gờ (y 2.32) ở mép x≈1.9 để đi thẳng lên được
	col_root.position = Vector3(-0.85, 1.03, -4.6)
	col_root.rotation.z = ang
	p.add_child(col_root)
	B.add_box(col_root, Vector3.ZERO, Vector3(6.4, 0.3, 1.6), _mat(Color.WHITE), true, false).visible = false


## Hang Sói Bờm Mặt Trời: khoảng đất đá, xương thú, miệng hang tối, bông hoa phía trong
func _build_den(p: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var ground: StandardMaterial3D = B.make_mat("res://assets/hd2d/ground_moss.png", Vector3(12.0, 9.0, 1.0), 0.96, Color(0.52, 0.48, 0.38))
	B.add_box(p, Vector3(0.0, -0.25, 0.0), Vector3(24.0, 0.5, 18.0), ground, true, false)
	B.add_road(p, Vector3(4.6, 0.02, 1.6), 9.0, 1.8, 0.0, Color(0.62, 0.56, 0.46))
	# vách đá sau hang, chừa miệng hang ở giữa
	O.terrace(p, Vector3(-6.8, 0.0, -7.6), 8.6, 3.2, 3.6, 21, 2)
	O.terrace(p, Vector3(6.0, 0.0, -7.6), 9.8, 3.2, 3.4, 22, 2)
	# khối đá tròn trịa ôm lấy miệng hang
	O.blob(p, Vector3(-0.6, 0.0, -8.5), 2.9, 1.9, 4.0, 23, 0.06)
	# miệng hang tối hình vòm (không vuông) + va chạm ẩn
	var cave: MeshInstance3D = O.arch(p, Vector3(-0.6, 0.0, -6.52), 2.9, 2.5, Color(0.02, 0.015, 0.02))
	cave.name = "cave"
	B.add_box(p, Vector3(-0.6, 1.2, -6.9), Vector3(3.0, 2.4, 0.6), O.side_mat(), true, false).visible = false
	# hai tảng đá rêu tròn chắn hai bên mép hang
	for cx in [-2.4, 1.2]:
		O.blob(p, Vector3(cx, 0.0, -6.1), 0.62, 0.5, 1.5, 40 + int(cx * 10.0), 0.12)
	var bone_m: StandardMaterial3D = _mat(Color(0.86, 0.82, 0.72))
	for i in range(9):
		var bp: Vector3 = Vector3(-4.0 + float(i) * 1.1, 0.06, -2.0 + float((i * 7) % 5) * 0.8)
		var bn: MeshInstance3D = B.add_box(p, bp, Vector3(0.5, 0.07, 0.08), bone_m, false, true)
		bn.rotation.y = float(i) * 1.3
	B.add_prop_spr(p, "res://assets/env/stump.png", Vector3(4.0, 0.0, 3.4), 0.03, true)
	B.add_prop_spr(p, "res://assets/env/rock2.png", Vector3(-5.0, 0.0, 3.6), 0.03, true)
	for i in range(14):
		O.clump(p, Vector3(-9.0 + float((i * 41) % 18), 0.0, -1.0 + float((i * 17) % 8)), 0.022)
	O.sun_shaft(p, Vector3(-4.0, 3.8, -4.0), 2.6, 8.0, 0.18)
	refs["herb"] = _herb_node(p, Vector3(-0.6, 0.0, -4.9))
	for i in range(14):
		var a: float = PI * 0.05 + PI * 0.9 * float(i) / 13.0
		var tp: Vector3 = Vector3(cos(a) * 11.5, 0.0, sin(a) * 8.2 - 0.6)
		if tp.x > 8.0 and absf(tp.z - 2.0) < 2.2:
			continue
		if tp.z > 4.0:
			B.add_prop_spr(p, "res://assets/env/bush.png" if i % 2 == 0 else "res://assets/env/thorns.png", tp, 0.04, true)
		else:
			B._tag_tree(B.add_prop_spr(p, "res://assets/env/tree_oak.png" if i % 2 == 0 else "res://assets/env/tree_pine.png", tp, 0.056, true))
	_invisible_walls(p, 11.0, 8.0)
	return refs


## v1.01: các khu rừng theo phong cách ảnh mẫu Octopath của người dùng (octo_terrain.gd)
func _octo_restyle() -> void:
	var w: Node3D = h._zone_roots["woods"]
	O.restyle_ground(w)
	O.restyle_trees(w, 5, 7.5)
	O.frame_zone(w, Rect2(-13.2, -10.6, 26.4, 21.2), [
		Vector3(11.8, 0, 0), Vector3(-12.0, 0, 0), Vector3(0.0, 0, 9.6), Vector3(7.5, 0, -9.6),
		Vector3(-5.6, 0, -9.4), Vector3(-10.6, 0, 6.6)], 31)
	for i in range(30):
		O.clump(w, Vector3(-11.0 + float((i * 53) % 22), 0.0, -8.5 + float((i * 29) % 17)), 0.022)
	O.sun_shaft(w, Vector3(-6.0, 4.0, -7.0), 3.0, 10.0, 0.18)
	O.sun_shaft(w, Vector3(3.5, 4.4, -8.5), 2.4, 10.0, 0.15)
	O.sun_shaft(w, Vector3(9.0, 3.6, -5.0), 2.0, 8.0, 0.12)
	for z in ["cliff", "den"]:
		O.restyle_ground(h._zone_roots[z])
		O.restyle_trees(h._zone_roots[z], 6, 5.5)
	O.frame_zone(h._zone_roots["cliff"], Rect2(-11.6, -9.0, 23.2, 18.0), [Vector3(0.0, 0, 8.4)], 41)
	O.frame_zone(h._zone_roots["den"], Rect2(-11.0, -8.0, 22.0, 16.0), [Vector3(9.4, 0, 2.0)], 42)
	# cây mọc xuyên khối bậc thềm -> bỏ
	for z in ["woods", "cliff", "den"]:
		O.drop_buried_trees(h._zone_roots[z])
	# 4 khu rừng của nhiệm vụ phụ: mặt cỏ, lối sỏi và thông mới
	# viền bậc thềm nhiều tầng làm phông nền (không còn trời trống phía sau), chừa lối ra của từng khu
	var side_gaps: Dictionary = {
		"grove": [Vector3(10.6, 0, 0)],
		"well": [Vector3(0.0, 0, -9.2), Vector3(11.2, 0, 0.5)],
		"camp": [Vector3(-11.2, 0, 0.5)],
		"wagon": [Vector3(0.0, 0, 8.8)],
	}
	var sd: int = 51
	for z in ["grove", "well", "camp", "wagon"]:
		if h._zone_roots.has(z):
			O.restyle_ground(h._zone_roots[z])
			O.restyle_trees(h._zone_roots[z], 7)
			O.frame_zone(h._zone_roots[z], Rect2(-11.3, -9.5, 22.6, 19.0), side_gaps[z], sd)
			O.drop_buried_trees(h._zone_roots[z])
			sd += 1
	# Làng: phông nền phía sau không còn trống trải (người dùng yêu cầu) -> viền đồi bậc thềm phủ thông
	# quanh làng, chừa Cổng Tây; thêm khóm cỏ ở rìa làng.
	var v: Node3D = h._zone_roots["village"]
	O.frame_zone(v, Rect2(-31.0, -28.0, 62.0, 52.0), [Vector3(-31.0, 0, 0.0)], 61)
	var rr: RandomNumberGenerator = RandomNumberGenerator.new()
	rr.seed = 62
	for i in range(70):
		var a: float = rr.randf() * TAU
		var r: float = rr.randf_range(21.0, 28.5)
		var cp: Vector3 = Vector3(cos(a) * r, 0.0, sin(a) * r * 0.9)
		if cp.x < -17.0 and absf(cp.z) < 4.0:
			continue
		O.clump(v, cp, 0.022)
	# dải cây giữa nhà và đồi (phía Bắc, hai bên), tránh nghĩa trang và Cổng Tây
	for i in range(46):
		var tp: Vector3
		if i < 26:
			tp = Vector3(rr.randf_range(-29.0, 29.0), 0.0, rr.randf_range(-27.5, -21.5))
		else:
			var sx: float = -1.0 if i % 2 == 0 else 1.0
			tp = Vector3(sx * rr.randf_range(24.0, 29.0), 0.0, rr.randf_range(-21.0, 6.0))
		if tp.x > 6.0 and tp.x < 24.0 and tp.z > -22.5:
			continue
		if tp.x < -20.0 and absf(tp.z) < 5.0:
			continue
		if i % 3 == 0:
			B._tag_tree(B.add_prop_spr(v, "res://assets/env/tree_oak.png", tp, rr.randf_range(0.040, 0.052), true))
		else:
			O.pine(v, tp, rr.randi() % 4, rr.randf_range(0.030, 0.040))
		B.add_prop_spr(v, "res://assets/env/bush.png", tp + Vector3(rr.randf_range(-1.6, 1.6), 0.0, rr.randf_range(0.8, 1.8)), 0.03, true)
	O.drop_buried_trees(v)


## Thêm vào Rừng Dawnlight: lối đi tới Vách Đá & Hang Sói, xác hươu bị hút cạn + mảnh pha lê tím
func _build_woods_extras(w: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	B.add_road(w, Vector3(-5.6, 0.02, -7.6), 4.0, 1.6, 90.0, Color(0.70, 0.64, 0.54))
	B.add_road(w, Vector3(-8.8, 0.02, 5.2), 4.4, 1.6, 45.0, Color(0.70, 0.64, 0.54))
	B.add_prop_spr(w, "res://assets/env/sign.png", Vector3(-4.0, 0.0, -8.6), 0.03, true)
	# Xác hươu: thân xám teo tóp, chân gập
	var c: Node3D = Node3D.new()
	c.position = Vector3(5.6, 0.0, -4.4)
	w.add_child(c)
	# xác hươu vẽ pixel art chi tiết (tools/gen_deer_corpse.py): thân teo tóp lộ sườn, mạch tím ở cổ
	var body: Sprite3D = B.add_prop_spr(c, "res://assets/hd2d/octo/deer_corpse.png", Vector3(0.0, -0.06, 0.0), 0.016, true)
	body.name = "deer"
	# vệt đất cháy đen loang có mạch tím, nằm phẳng trên mặt đất
	var scorch: Sprite3D = Sprite3D.new()
	scorch.texture = load("res://assets/hd2d/octo/deer_scorch.png")
	scorch.pixel_size = 0.014
	scorch.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	scorch.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	scorch.shaded = true
	scorch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	scorch.rotation_degrees.x = -90.0
	scorch.position = Vector3(0.0, 0.025, 0.1)
	scorch.name = "scorch"
	c.add_child(scorch)
	var shard: MeshInstance3D = MeshInstance3D.new()
	shard.mesh = B.make_crystal_mesh(0.07, 0.16, 0.09, 0.05, 5, 7)
	shard.material_override = _glow(Color(0.72, 0.30, 1.0), 2.2)
	shard.position = Vector3(-0.8, 0.12, 0.5)
	shard.rotation_degrees = Vector3(20.0, 30.0, 35.0)
	c.add_child(shard)
	var sl: OmniLight3D = OmniLight3D.new()
	sl.light_color = Color(0.70, 0.35, 1.0)
	sl.light_energy = 1.0
	sl.omni_range = 2.6
	sl.position = Vector3(-0.8, 0.5, 0.5)
	c.add_child(sl)
	refs["shard"] = shard
	refs["shard_light"] = sl
	return refs


## Bàn ghi chép của Maren trong nhà thờ (góc Tây, gần rương gỗ)
func _build_church_ledger(cp: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var wood: StandardMaterial3D = B.make_mat("res://assets/hd2d/wood_plank_floor.png", Vector3(1.0, 1.0, 1.0), 0.86, Color(0.45, 0.30, 0.20))
	B.add_box(cp, Vector3(-4.7, 0.42, -3.0), Vector3(1.3, 0.08, 0.7), wood, true, true)
	for lx in [-0.55, 0.55]:
		for lz in [-0.28, 0.28]:
			B.add_box(cp, Vector3(-4.7 + lx, 0.2, -3.0 + lz), Vector3(0.07, 0.4, 0.07), wood, false, false)
	var book: MeshInstance3D = B.add_box(cp, Vector3(-4.75, 0.49, -2.95), Vector3(0.44, 0.05, 0.32), _mat(Color(0.30, 0.18, 0.12)), false, true)
	book.name = "ledger"
	B.add_box(cp, Vector3(-4.75, 0.52, -2.95), Vector3(0.40, 0.01, 0.28), _mat(Color(0.92, 0.88, 0.76)), false, false)
	B.add_cyl(cp, Vector3(-4.3, 0.50, -3.15), 0.03, 0.03, 0.08, _mat(Color(0.12, 0.10, 0.12)), 8, false, false)
	refs["ledger"] = book
	return refs


## Chìa khóa sắt rơi dưới chân bia mộ (nghĩa trang làng)
func _build_village_extras(v: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var k: Node3D = Node3D.new()
	k.position = Vector3(14.1, 0.0, -10.6)
	v.add_child(k)
	var iron: StandardMaterial3D = _glow(Color(0.75, 0.70, 0.60), 0.6)
	iron.metallic = 0.7
	B.add_box(k, Vector3(0.0, 0.03, 0.0), Vector3(0.28, 0.03, 0.05), iron, false, false)
	B.add_cyl(k, Vector3(-0.17, 0.03, 0.0), 0.07, 0.07, 0.03, iron, 10, false, false)
	var kl: OmniLight3D = OmniLight3D.new()
	kl.light_color = Color(1.0, 0.86, 0.55)
	kl.light_energy = 0.9
	kl.omni_range = 1.8
	kl.position = Vector3(0.0, 0.35, 0.0)
	k.add_child(kl)
	k.visible = false
	refs["key"] = k
	return refs


func _crypt_room(p: Node3D, w: float, d: float, tint: Color) -> Dictionary:
	var floor_m: StandardMaterial3D = B.make_mat("res://assets/hd2d/cobble.png", Vector3(w * 0.5, d * 0.5, 1.0), 0.94, tint)
	var wall_m: StandardMaterial3D = B.make_mat("res://assets/hd2d/wall_stone.png", Vector3(w * 0.35, 2.2, 1.0), 0.95, tint.darkened(0.12))
	B.add_box(p, Vector3(0.0, -0.2, 0.0), Vector3(w, 0.4, d), floor_m, true, true)
	B.add_box(p, Vector3(0.0, 2.4, -d * 0.5), Vector3(w + 0.2, 4.8, 0.4), wall_m, true, true)
	B.add_box(p, Vector3(-w * 0.5, 2.4, 0.0), Vector3(0.4, 4.8, d + 0.2), wall_m, true, true)
	B.add_box(p, Vector3(w * 0.5, 2.4, 0.0), Vector3(0.4, 4.8, d + 0.2), wall_m, true, true)
	B.add_box(p, Vector3(0.0, 0.22, d * 0.5), Vector3(w + 0.2, 0.44, 0.4), wall_m, true, false)
	# bậc thang đi lên ở giữa tường Nam
	for i in range(3):
		B.add_box(p, Vector3(0.0, 0.08 + 0.16 * float(i), d * 0.5 - 0.35 - 0.3 * float(i)), Vector3(1.8, 0.16, 0.3), wall_m, false, true)
	return {"wall_m": wall_m, "floor_m": floor_m}


func _candle_stand(p: Node3D, pos: Vector3, lit: bool) -> Dictionary:
	var gold: StandardMaterial3D = _mat(Color(0.55, 0.44, 0.24), 0.5)
	gold.metallic = 0.6
	B.add_cyl(p, pos + Vector3(0.0, 0.05, 0.0), 0.22, 0.26, 0.1, gold, 10, false, true)
	B.add_cyl(p, pos + Vector3(0.0, 0.55, 0.0), 0.04, 0.05, 1.0, gold, 8, true, true)
	B.add_cyl(p, pos + Vector3(0.0, 1.08, 0.0), 0.16, 0.12, 0.06, gold, 10, false, true)
	B.add_cyl(p, pos + Vector3(0.0, 1.2, 0.0), 0.05, 0.05, 0.2, _mat(Color(0.92, 0.88, 0.78)), 8, false, true)
	var fl: MeshInstance3D = B._add_flame_glow(p, pos + Vector3(0.0, 1.38, 0.0), 0.42)
	var ol: OmniLight3D = OmniLight3D.new()
	ol.light_color = Color(1.0, 0.70, 0.36)
	ol.light_energy = 1.4
	ol.omni_range = 4.2
	ol.position = pos + Vector3(0.0, 1.6, 0.25)
	p.add_child(ol)
	fl.visible = lit
	ol.visible = lit
	return {"flame": fl, "light": ol}


## Hầm Mộ Tầng Một: 4 giá nến theo 4 hướng quanh bệ đá khắc chữ, quan tài đá, cửa đá phía Bắc
func _build_crypt_f1(p: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var r: Dictionary = _crypt_room(p, 12.0, 12.0, Color(0.62, 0.56, 0.66))
	var wall_m: StandardMaterial3D = r["wall_m"]
	# bệ đá khắc chữ ở giữa
	B.add_box(p, Vector3(0.0, 0.45, 0.2), Vector3(1.2, 0.9, 0.8), wall_m, true, true)
	B.add_box(p, Vector3(0.0, 0.92, 0.2), Vector3(1.3, 0.06, 0.9), _mat(Color(0.55, 0.50, 0.56)), false, true)
	# vòng tròn mặt trời khắc trên sàn
	var ring: MeshInstance3D = B.add_cyl(p, Vector3(0.0, 0.005, 0.0), 3.4, 3.4, 0.01, _glow(Color(0.55, 0.42, 0.20), 0.25), 32, false, false)
	ring.name = "sun_ring"
	B.add_cyl(p, Vector3(0.0, 0.01, 0.0), 3.1, 3.1, 0.012, r["floor_m"], 32, false, false)
	# 4 giá nến
	_candles["e"] = _candle_stand(p, Vector3(3.8, 0.0, -0.4), false)
	_candles["s"] = _candle_stand(p, Vector3(0.0, 0.0, 2.7), false)
	_candles["w"] = _candle_stand(p, Vector3(-3.8, 0.0, -0.4), false)
	_candles["n"] = _candle_stand(p, Vector3(0.0, 0.0, -3.0), false)
	# quan tài đá góc Tây Nam (trang nhật ký 1)
	B.add_box(p, Vector3(-4.4, 0.35, 3.1), Vector3(1.0, 0.7, 2.0), wall_m, true, true)
	B.add_box(p, Vector3(-4.4, 0.74, 3.1), Vector3(1.1, 0.08, 2.1), _mat(Color(0.48, 0.44, 0.50)), false, true)
	var page: MeshInstance3D = B.add_box(p, Vector3(-4.3, 0.8, 3.4), Vector3(0.3, 0.02, 0.22), _glow(Color(0.95, 0.90, 0.75), 0.5), false, false)
	refs["page"] = page
	B.add_box(p, Vector3(4.4, 0.35, 3.1), Vector3(1.0, 0.7, 2.0), wall_m, true, true)
	# cửa đá phía Bắc (mở khi giải xong câu đố)
	var door: MeshInstance3D = B.add_box(p, Vector3(0.0, 1.3, -5.65), Vector3(2.2, 2.6, 0.35), _mat(Color(0.30, 0.27, 0.33)), true, true)
	refs["door"] = door
	var arch: MeshInstance3D = B.add_box(p, Vector3(0.0, 1.3, -5.85), Vector3(2.2, 2.6, 0.1), _mat(Color(0.02, 0.01, 0.03)), false, false)
	arch.name = "arch_dark"
	var amb: OmniLight3D = OmniLight3D.new()
	amb.light_color = Color(0.55, 0.45, 0.80)
	amb.light_energy = 1.6
	amb.omni_range = 11.0
	amb.position = Vector3(0.0, 3.4, 2.4)
	p.add_child(amb)
	# đuốc trên tường Đông & Tây
	for tp in [Vector3(-5.6, 2.0, -3.4), Vector3(5.6, 2.0, -3.4)]:
		B._add_flame_glow(p, tp, 0.5)
		var tl: OmniLight3D = OmniLight3D.new()
		tl.light_color = Color(1.0, 0.62, 0.32)
		tl.light_energy = 1.4
		tl.omni_range = 6.5
		tl.position = tp + Vector3(0.4 * signf(-tp.x), 0.2, 0.3)
		p.add_child(tl)
	return refs


## Hầm Mộ Tầng Hai: hành lang hốc xương, quái canh mộ, cửa đá dẫn vào phòng Pha Lê
func _build_crypt_f2(p: Node3D) -> Dictionary:
	var refs: Dictionary = {}
	var r: Dictionary = _crypt_room(p, 16.0, 12.0, Color(0.58, 0.52, 0.62))
	var wall_m: StandardMaterial3D = r["wall_m"]
	var bone_m: StandardMaterial3D = _mat(Color(0.80, 0.76, 0.66))
	# hốc xương dọc tường Bắc
	for nx in [-6.0, -3.0, 3.0, 6.0]:
		B.add_box(p, Vector3(nx, 1.6, -5.65), Vector3(1.6, 1.6, 0.3), _mat(Color(0.06, 0.05, 0.07)), false, false)
		for i in range(4):
			B.add_cyl(p, Vector3(nx - 0.5 + 0.33 * float(i), 1.0 + 0.12 * float(i % 2), -5.5), 0.11, 0.11, 0.2, bone_m, 8, false, false)
	for px in [-4.6, 4.6]:
		B.add_box(p, Vector3(px, 2.4, -1.0), Vector3(0.8, 4.8, 0.8), wall_m, true, true)
	# bệ đá phía Đông (trang 3), hốc xương phía Tây (trang 2)
	B.add_box(p, Vector3(6.0, 0.4, 1.2), Vector3(1.2, 0.8, 0.9), wall_m, true, true)
	refs["page3"] = B.add_box(p, Vector3(6.0, 0.83, 1.2), Vector3(0.3, 0.02, 0.22), _glow(Color(0.95, 0.90, 0.75), 0.5), false, false)
	B.add_box(p, Vector3(-6.6, 0.6, -2.0), Vector3(0.8, 1.2, 1.4), wall_m, true, true)
	refs["page2"] = B.add_box(p, Vector3(-6.2, 1.22, -2.0), Vector3(0.3, 0.02, 0.22), _glow(Color(0.95, 0.90, 0.75), 0.5), false, false)
	for i in range(6):
		var bp: Vector3 = Vector3(-5.0 + float(i) * 2.0, 0.05, 2.5 - float(i % 3))
		var bn: MeshInstance3D = B.add_box(p, bp, Vector3(0.45, 0.06, 0.08), bone_m, false, true)
		bn.rotation.y = float(i) * 0.9
	# cửa đá vào phòng Pha Lê: lưới xương chắn cho tới khi hạ hết quái
	B.add_box(p, Vector3(0.0, 1.3, -5.85), Vector3(2.2, 2.6, 0.1), _mat(Color(0.10, 0.03, 0.14)), false, false)
	var grate: Node3D = Node3D.new()
	grate.position = Vector3(0.0, 0.0, -5.5)
	p.add_child(grate)
	for i in range(6):
		B.add_box(grate, Vector3(-0.9 + 0.36 * float(i), 1.25, 0.0), Vector3(0.09, 2.5, 0.09), bone_m, false, true)
	B.add_box(grate, Vector3(0.0, 1.3, 0.0), Vector3(2.2, 2.6, 0.3), bone_m, true, false).visible = false
	refs["grate"] = grate
	var glow: OmniLight3D = OmniLight3D.new()
	glow.light_color = Color(0.75, 0.32, 1.0)
	glow.light_energy = 1.6
	glow.omni_range = 4.5
	glow.position = Vector3(0.0, 1.4, -5.2)
	p.add_child(glow)
	refs["door_glow"] = glow
	var amb: OmniLight3D = OmniLight3D.new()
	amb.light_color = Color(0.70, 0.62, 0.90)
	amb.light_energy = 1.4
	amb.omni_range = 12.0
	amb.position = Vector3(0.0, 3.6, 2.0)
	p.add_child(amb)
	for tp in [Vector3(-7.4, 2.0, 2.0), Vector3(7.4, 2.0, -2.5), Vector3(-7.4, 2.0, -3.0), Vector3(7.4, 2.0, 2.4)]:
		B._add_flame_glow(p, tp, 0.5)
		var tl: OmniLight3D = OmniLight3D.new()
		tl.light_color = Color(1.0, 0.62, 0.32)
		tl.light_energy = 1.7
		tl.omni_range = 7.5
		tl.position = tp + Vector3(0.3 * signf(-tp.x), 0.2, 0.0)
		p.add_child(tl)
	return refs


func _spawn_wolf() -> void:
	if bool(g("wolf_dead", false)):
		return
	var cfg: Dictionary = {"display_name": "Sói Bờm Mặt Trời", "sheet_path": "res://assets/anim8/wolf.png", "tint": Color(1.16, 1.04, 0.80),
		"px": 0.058, "max_hp": 210.0, "dmg": 13.0, "speed": 3.5, "aggro": 8.5, "reach": 1.7, "windup_t": 0.40, "cd_base": 1.1,
		"gold_drop": 20, "bar_color": Color(1.0, 0.78, 0.25), "bounds": Rect2(-10.0, -6.0, 20.0, 13.0)}
	_wolf = h._side._spawn_enemy("den", "mq_wolf", cfg, Vector3(-0.4, 0.0, -2.8))
	_wolf.died.connect(_on_wolf_died)


func _on_wolf_died() -> void:
	sset("wolf_dead", true)
	h._toast("Sói Bờm Mặt Trời gục xuống. Bông Thảo Mộc Ánh Sáng trước miệng hang đã có thể hái.")
	h._sync_hud()


func _spawn_crypt_foes() -> void:
	if bool(g("f2_cleared", false)):
		return
	var bounds: Rect2 = Rect2(-7.4, -5.2, 14.8, 10.4)
	var ghoul: Dictionary = {"display_name": "Xác Sống Hầm Mộ", "sheet_path": "res://assets/anim8/thrall.png", "tint": Color(0.72, 0.66, 0.86),
		"max_hp": 70.0, "dmg": 10.0, "speed": 2.4, "aggro": 7.0, "gold_drop": 6, "bar_color": Color(0.70, 0.35, 0.95), "bounds": bounds}
	for pos in [Vector3(-4.0, 0.0, 0.6), Vector3(3.6, 0.0, 1.8), Vector3(-1.6, 0.0, -2.6)]:
		var e: Node3D = h._side._spawn_enemy("crypt_f2", "mq_ghoul", ghoul, pos)
		e.died.connect(_on_crypt_foe_died)
		_crypt_foes.append(e)
	var keeper: Dictionary = {"display_name": "Kẻ Canh Mộ", "sheet_path": "res://assets/anim8/knight.png", "tint": Color(0.62, 0.52, 0.78),
		"max_hp": 170.0, "dmg": 15.0, "speed": 2.2, "aggro": 8.0, "windup_t": 0.55, "gold_drop": 25, "bar_color": Color(0.85, 0.40, 1.0), "bounds": bounds}
	var k: Node3D = h._side._spawn_enemy("crypt_f2", "mq_keeper", keeper, Vector3(1.2, 0.0, -3.6))
	k.died.connect(_on_crypt_foe_died)
	_crypt_foes.append(k)


func _on_crypt_foe_died() -> void:
	for e in _crypt_foes:
		if not (e as Node3D).dead:
			return
	sset("f2_cleared", true)
	h._play_sfx("hiss", -4.0, 0.7)
	h._shake(0.2, 0.5)
	h._toast("Tấm lưới xương chắn cửa đá rã thành bụi. Lối vào phòng trong đã mở.")
	refresh()
	h._sync_hud()


# ------------------------------------------------------------------------------ hiển thị theo tiến độ
func refresh() -> void:
	if h == null:
		return
	# Vách đá
	if bool(g("log_pushed", false)) and _ramp.rotation.z < 0.1:
		_raise_ramp(true)
	_vine.visible = not bool(g("vine_snapped", false))
	(h._zone_refs["cliff"]["herb"] as Node3D).visible = not bool(g("herb_cliff", false))
	(h._zone_refs["den"]["herb"] as Node3D).visible = not bool(g("herb_den", false))
	# Mảnh pha lê trong rừng
	var wm: Dictionary = h._zone_refs["woods_main"]
	(wm["shard"] as Node3D).visible = not SaveManager.has_item("item_void_shard") and not bool(g("garan_done", false))
	(wm["shard_light"] as OmniLight3D).visible = (wm["shard"] as Node3D).visible
	# Bóng người trùm áo chỉ hiện khi đang bám theo
	if _hooded != null:
		_hooded.visible = not _hood.is_empty() and str(_hood.get("state", "")) != "gone"
	# Chìa khóa dưới bia mộ
	(h._zone_refs["village_main"]["key"] as Node3D).visible = bool(g("key_dropped", false)) and not SaveManager.has_item("key_crypt_iron")
	# Tầng Một: nến + cửa đá
	var solved: bool = bool(g("f1_solved", false))
	for cid in _candles.keys():
		var lit: bool = solved or (cid in _candle_seq)
		(_candles[cid]["flame"] as Node3D).visible = lit
		(_candles[cid]["light"] as Node3D).visible = lit
	var door: MeshInstance3D = h._zone_refs["crypt_f1"]["door"]
	door.visible = not solved
	for c in door.get_children():
		if c is CollisionObject3D:
			(c as CollisionObject3D).process_mode = Node.PROCESS_MODE_DISABLED if solved else Node.PROCESS_MODE_INHERIT
			for s in c.get_children():
				if s is CollisionShape3D:
					(s as CollisionShape3D).disabled = solved
	(h._zone_refs["crypt_f1"]["page"] as Node3D).visible = not _list_has("pages", "1")
	# Tầng Hai
	var f2: Dictionary = h._zone_refs["crypt_f2"]
	var cleared: bool = bool(g("f2_cleared", false))
	var grate: Node3D = f2["grate"]
	grate.visible = not cleared
	for c in grate.get_children():
		for s in c.get_children():
			if s is CollisionShape3D:
				(s as CollisionShape3D).disabled = cleared
	(f2["page2"] as Node3D).visible = not _list_has("pages", "2")
	(f2["page3"] as Node3D).visible = not _list_has("pages", "3")
	if not h._is_night and _hood.get("state", "") != "":
		_hood_reset_silent()


# ------------------------------------------------------------------------------ tương tác
func handles(id: String) -> bool:
	return id.begins_with("mq_")


func interactable_ok(id: String) -> bool:
	# Bông giữa trưa trong rừng: ngoài 11:00–13:00 không mọc ra (ẩn hẳn, không hiện nút hái)
	if id.begins_with("sun_herb_"):
		return is_noon()
	if not id.begins_with("mq_"):
		return true
	match id:
		"mq_corpse":
			return not bool(g("corpse_seen", false)) or (not SaveManager.has_item("item_void_shard") and not bool(g("garan_done", false)))
		"mq_vine":
			return not bool(g("vine_snapped", false)) and not bool(g("herb_cliff", false))
		"mq_log":
			return bool(g("vine_snapped", false)) and not bool(g("log_pushed", false))
		"mq_herb_cliff":
			return not bool(g("herb_cliff", false)) and h._player.position.y > 1.6
		"mq_herb_den":
			return not bool(g("herb_den", false))
		"mq_ledger":
			return active() and stage() >= 1 and not bool(g("ledger_done", false))
		"mq_crypt_key":
			return bool(g("key_dropped", false)) and not SaveManager.has_item("key_crypt_iron")
		"mq_page_1":
			return not _list_has("pages", "1")
		"mq_page_2":
			return not _list_has("pages", "2")
		"mq_page_3":
			return not _list_has("pages", "3")
		"mq_f1_down":
			return bool(g("f1_solved", false))
		"mq_candle_e", "mq_candle_s", "mq_candle_w", "mq_candle_n":
			return not bool(g("f1_solved", false)) and not (id.substr(10) in _candle_seq)
		"mq_f2_door":
			return bool(g("f2_cleared", false))
	return true


func interact(id: String) -> void:
	match id:
		"mq_to_cliff":
			h._p_dir_idx = 4
			await h._enter_zone("cliff", Vector3(0.0, 0.05, 7.4), true)
			if not bool(g("cliff_seen", false)):
				sset("cliff_seen", true)
				await h._say([["Kael", "Một bông Thảo Mộc Ánh Sáng mọc trên gờ đá cao kia... Phải tìm đường leo lên."]])
		"mq_cliff_exit":
			h._p_dir_idx = 0
			h._enter_zone("woods", Vector3(-5.6, 0.05, -8.2), true)
		"mq_to_den":
			h._p_dir_idx = 2
			await h._enter_zone("den", Vector3(8.4, 0.05, 2.0), true)
			if not bool(g("den_seen", false)) and not bool(g("wolf_dead", false)):
				sset("den_seen", true)
				await h._say([
					["Kael", "Xương thú vương vãi khắp nơi... Bông hoa thứ hai mọc ngay trước miệng hang."],
					["Kael", "Và nó có kẻ canh giữ. Một con sói bờm vàng rực như nắng... Sói Bờm Mặt Trời."],
				])
		"mq_den_exit":
			h._p_dir_idx = 6
			h._enter_zone("woods", Vector3(-9.4, 0.05, 5.6), true)
		"mq_corpse":
			await _examine_corpse()
		"mq_vine":
			await _vine_snap()
		"mq_log":
			sset("log_pushed", true)
			h._cinematic_lock = true
			h._play_sfx("clang", -8.0, 0.55)
			await _raise_ramp(false)
			h._shake(0.15, 0.3)
			h._cinematic_lock = false
			await h._say([["Kael", "Khúc gỗ tựa vững vào mép gờ đá. Đủ chắc để đi lên."]])
		"mq_herb_cliff":
			sset("herb_cliff", true)
			collect_herb(h.ZONE_OFFSETS["cliff"] + Vector3(6.2, 2.45, -4.9))
		"mq_herb_den":
			if not bool(g("wolf_dead", false)):
				await h._say([["Kael", "Con sói gầm gừ chắn ngay trước bông hoa. Không hạ được nó thì đừng mong hái."]])
				return
			sset("herb_den", true)
			collect_herb(h.ZONE_OFFSETS["den"] + Vector3(-0.6, 0.0, -4.9))
		"mq_ledger":
			await _read_ledger()
		"mq_crypt_key":
			SaveManager.give_item("key_crypt_iron")
			_hood_reset_silent()
			await h._say([
				["Kael", "Một chiếc chìa khóa sắt cũ, quai khắc hình mặt trời... loại dùng cho cửa hầm."],
				["Kael", "Còn vương mùi trầm hương. Đúng mùi nhang trong nhà thờ... và trên áo choàng của Trưởng làng Maren."],
			])
			h._sync_hud()
		"mq_f1_up":
			h._p_dir_idx = 0
			h._enter_zone("church", Vector3(0.0, 0.05, -4.6), true)
		"mq_f1_plaque":
			await _read_plaque()
		"mq_candle_e", "mq_candle_s", "mq_candle_w", "mq_candle_n":
			await _light_candle(id.substr(10))
		"mq_page_1":
			await _read_page("1")
		"mq_page_2":
			await _read_page("2")
		"mq_page_3":
			await _read_page("3")
		"mq_f1_down":
			h._p_dir_idx = 4
			await h._enter_zone("crypt_f2", Vector3(0.0, 0.05, 4.6), true)
			if not bool(g("f2_seen", false)):
				sset("f2_seen", true)
				await h._say([["Kael", "Tầng dưới lạnh buốt. Thứ gì đó đang lê bước giữa những hốc xương..."]])
		"mq_f2_up":
			h._p_dir_idx = 0
			h._enter_zone("crypt_f1", Vector3(0.0, 0.05, -4.2), true)
		"mq_f2_door":
			h._p_dir_idx = 4
			await h._enter_zone("crypt", Vector3(0.0, 0.05, 5.4), true)
			if not h._crypt_cutscene_seen:
				h._run_crypt_discovery_cutscene()


## Rèm nhà thờ: ban đêm cần chìa khóa sắt mới mở được cửa hầm. Trả về true nếu đã xử lý.
func curtain() -> bool:
	if not (h._is_night and stage() >= 1 and outcome() == "NONE"):
		return false
	if not SaveManager.has_item("key_crypt_iron"):
		await h._say([["Kael", "Sau tấm rèm là một cánh cửa sắt khóa chặt. Vệt máu đen rỉ ra từ khe cửa... Mình cần chìa khóa."]])
		return true
	await h._say([["Kael", "Vệt máu đen đặc dẫn thẳng xuống một cầu thang đá bí mật sau tấm rèm..."]])
	h._p_dir_idx = 4
	await h._enter_zone("crypt_f1", Vector3(0.0, 0.05, 4.6), true)
	if not bool(g("f1_seen", false)):
		sset("f1_seen", true)
		await h._say([["Kael", "Chìa khóa vừa khít ổ. Dưới này là cả một hầm mộ cũ... cánh cửa đá phía Bắc đóng im lìm."]])
	return true


func collect_herb(world_pos: Vector3) -> void:
	h._herbs_collected += 1
	SaveManager.s("herbs", h._herbs_collected)
	if h._herbs_collected >= 3:
		SaveManager.give_item("item_sun_herb", true)
	h._play_sfx("horn", -8.0, 1.45)
	h._spawn_hit_burst_3d(world_pos + Vector3(0.0, 0.6, 0.0), Color(1.4, 1.25, 0.65, 1.0), 1.8, Color(1.0, 0.90, 0.42), 8)
	refresh()
	h._sync_hud()
	h._toast("Đã hái Thảo Mộc Ánh Sáng (%d/3)" % h._herbs_collected + (" — Quay về Nhà Thờ giao cho Lyra!" if h._herbs_collected >= 3 else ""))


## Bông hoa trong rừng chỉ nở lúc giữa trưa (11:00–13:00). Trả về true nếu hái được.
func noon_herb_ok() -> bool:
	if is_noon():
		return true
	h._toast("Nụ hoa vàng còn khép chặt. Thảo Mộc Ánh Sáng chỉ nở lúc giữa trưa (11:00–13:00).")
	if not bool(g("noon_hint", false)):
		sset("noon_hint", true)
		h._say([["Kael", "Cánh hoa khép kín như đang ngủ. Nó chỉ mở ra khi mặt trời đứng bóng... Mình phải quay lại đúng giờ."]])
	return false


func _examine_corpse() -> void:
	var first: bool = not bool(g("corpse_seen", false))
	sset("corpse_seen", true)
	if first:
		await h._say([
			["Kael", "Một con hươu... không có vết cắn hay vết chém nào. Thân nó teo tóp như bị hút cạn từ bên trong."],
			["Kael", "Đất quanh xác cháy đen. Và cái gì kia... một mảnh pha lê tím, nhỏ bằng đốt ngón tay."],
		])
	SaveManager.give_item("item_void_shard")
	SaveManager.add_codex("RELIC_VOID_SHARD")
	h._play_sfx("glitch", -6.0, 0.9)
	if h._hud != null and h._hud.has_method("blink_rot"):
		h._hud.call("blink_rot", 1.5)
	refresh()
	await h._say([["Kael", "Cánh tay trái nhói lên khi chạm vào nó... như thể hai thứ này nhận ra nhau. Phải hỏi ai đó trong làng xem đây là thứ gì."]])
	h._sync_hud()


func _vine_snap() -> void:
	h._cinematic_lock = true
	await h._say([["Kael", "Dây leo trông khá chắc..."]])
	h._play_sfx("clang", -6.0, 0.6)
	sset("vine_snapped", true)
	_vine.visible = false
	h._flash(Color(0.8, 0.2, 0.2, 0.35), 0.3)
	h._shake(0.3, 0.35)
	h._p_hp = maxf(10.0, h._p_hp - 8.0)
	h._sync_hud()
	await h._say([
		["Kael", "Dây mục đứt phựt khi mới leo được nửa chừng. Lưng đập xuống đá, đau điếng."],
		["Kael", "Phải tìm cách khác... Khúc gỗ đổ bên kia, nếu đẩy nó tựa vào vách thì có thể đi lên được."],
	])
	h._cinematic_lock = false


func _read_ledger() -> void:
	# Lén đọc khi Lyra không để ý: lúc cô cầu nguyện (quay lưng về phía bàn thờ) hoặc khi cô không ở trong nhà thờ
	var ly: Dictionary = h._npc_dict("lyra_church")
	if not ly.is_empty() and (ly["node"] as Node3D).visible and str(ly.get("act", "")) != "pray":
		h._toast("Lyra đang ở ngay gần đây. Chờ lúc cô ấy quỳ cầu nguyện trước bàn thờ rồi hãy lén xem (khoảng 17:30–19:00).")
		return
	sset("ledger_done", true)
	SaveManager.add_codex("RELIC_MAREN_LEDGER")
	await h._say([
		["Kael", "(Lyra đang quỳ cầu nguyện, không để ý) Sổ ghi chép của Trưởng làng Maren... toàn tên người."],
		["Sổ của Maren", "\"Aldric, buôn vải — tháng Tro, đêm 3.\"  \"Mira và con trai, hành hương — đêm 9.\"  \"Gã đánh xe Hollis — đêm 16.\""],
		["Sổ của Maren", "\"Lữ khách không tên, có hình xăm chim ưng — đêm 22.\"  \"Edrin, người bán muối — đêm 27.\""],
		["Kael", "Đúng năm cái tên trên bảng thông báo. Tên nào cũng bị gạch bằng một nét mực đỏ, cạnh đó vẽ một hình tròn nhỏ."],
		["Sổ của Maren", "\"Toma, thương nhân từ Trấn Dawnlight — đêm ...\""],
		["Kael", "Dòng cuối chưa bị gạch. Chỗ ghi ngày vẫn để trống... như đang chờ điền vào."],
	])
	_after_clue()


func _after_clue() -> void:
	h._sync_hud()
	if investigation_done() and not bool(g("inv_wrap", false)):
		sset("inv_wrap", true)
		await h._say([
			["Kael", "Xác thú bị hút cạn, kim loại Hư Không, năm người biến mất trong đêm, một cuốn sổ gạch tên... và Toma là cái tên tiếp theo."],
			["Kael", "Lyra dặn đừng ra ngoài sau 22:00. Vậy thì đêm nay, mình sẽ canh xem ai bước ra khỏi Nhà Thờ."],
		])
		h._toast("Chờ tới đêm (22:00) rồi canh Nhà Thờ từ quảng trường làng.")
		h._sync_hud()


func _read_plaque() -> void:
	await h._say([
		["Dòng chữ khắc trên bệ đá", "\"Kẻ nào muốn đi xuống, hãy thắp lại hành trình của Mặt Trời:\""],
		["Dòng chữ khắc trên bệ đá", "\"Nơi nó thức dậy, nơi nó đứng cao nhất, nơi nó ngã xuống... và nơi nó ngủ say.\""],
		["Kael", "Mặt trời mọc ở phương Đông, đứng bóng về phương Nam, lặn ở phương Tây... và nửa đêm thì nằm khuất ở phương Bắc."],
	])


func _light_candle(cid: String) -> void:
	_candle_seq.append(cid)
	h._play_sfx("horn", -12.0, 1.8)
	refresh()
	var i: int = _candle_seq.size() - 1
	if CANDLE_ORDER[i] != cid:
		await h.get_tree().create_timer(0.5).timeout
		_candle_seq.clear()
		h._play_sfx("hiss", -4.0, 0.9)
		h._flash(Color(0.25, 0.15, 0.40, 0.45), 0.4)
		refresh()
		h._toast("Một luồng gió lạnh thổi tắt tất cả ngọn nến. Sai thứ tự rồi.")
		return
	if _candle_seq.size() == CANDLE_ORDER.size():
		sset("f1_solved", true)
		_candle_seq.clear()
		h._cinematic_lock = true
		h._play_sfx("clang", -2.0, 0.45)
		h._shake(0.35, 1.0)
		await h.get_tree().create_timer(0.9).timeout
		refresh()
		h._cinematic_lock = false
		await h._say([["Kael", "Bốn ngọn nến cháy sáng cùng lúc. Cánh cửa đá phía Bắc rùng mình trượt sang bên..."]])
		h._sync_hud()


const PAGES := {
	"1": [
		["Trang nhật ký rách", "\"Ngày 1. Họ gọi ta là Nữ Tu, dù ta chỉ là con gái của người giữ đền. Mẹ ta nói dòng máu nhà ta mang một lời thề cũ: giữ ánh sáng cho nơi nào cần đến nó.\""],
		["Trang nhật ký rách", "\"Peacehaven cần đến nó. Lũ quỷ đã ăn hết đàn cừu nhà Fenn và lính tuần không về nữa.\""],
	],
	"2": [
		["Trang nhật ký rách", "\"Ngày 6. Trưởng làng Maren mang tới một khối pha lê đào được dưới chân tháp canh đổ. Ông ấy nói chỉ có ta mới khiến nó phát sáng.\""],
		["Trang nhật ký rách", "\"Ta đặt tay lên. Vòm sáng vàng trùm kín cả làng. Mọi người reo hò. Ta đã không hỏi cái giá.\""],
	],
	"3": [
		["Trang nhật ký rách", "\"Ngày 9. Pha Lê mờ dần. Nó đòi sự sống. Một con hươu ngoài rừng... rồi không còn đủ nữa.\""],
		["Trang nhật ký rách", "\"Maren dẫn xuống người lữ hành đầu tiên. Ta đã khóc suốt đêm. Đêm sau, ta không khóc nữa.\""],
	],
}


func _read_page(n: String) -> void:
	_list_add("pages", n)
	refresh()
	await h._say(PAGES[n])
	if (g("pages", []) as Array).size() >= 3:
		SaveManager.add_codex("RELIC_LYRA_PAGES")
	h._sync_hud()


# ------------------------------------------------------------------------------ thoại
func talk(id: String) -> bool:
	if not active() and outcome() == "NONE":
		return false
	# Sáng hôm sau: làng phản ứng theo nhánh đã chọn
	if outcome() != "NONE" and bool(g("aftermath_done", false)):
		return await _after_talk(id)
	if not active():
		return false
	if (id == "garan" or id == "garan_home") and SaveManager.has_item("item_void_shard") and not bool(g("garan_done", false)) and stage() >= 1:
		await _garan_shard(id)
		return true
	if id in WITNESSES and stage() >= 1 and not bool(g("inv_wrap", false)) and not _list_has("witness", id):
		await _witness(id)
		return true
	if id == "mq_hooded":
		h._toast("Không được để hắn phát hiện!")
		return true
	return false


func _garan_shard(id: String) -> void:
	if id == "garan":
		await h._say([
			["Thợ rèn Garan", "(Liếc cánh tay quấn băng rồi lắc đầu) Lại một kẻ lang thang dính độc từ Vết Nứt Balance..."],
		])
	await h._say([
		["Kael", "Ta nhặt được thứ này cạnh xác một con hươu ngoài rừng. Con vật bị hút cạn, không một vết thương."],
		["Thợ rèn Garan", "(Cầm mảnh pha lê lên, mặt tái đi) ...Bỏ nó xuống. Bỏ xuống ngay."],
		["Thợ rèn Garan", "Đây không phải đá. Là kim loại Hư Không, thứ rỉ ra từ Vết Nứt Balance. Hồi còn đi lính ta từng thấy nó trong lõi pha lê ở các tháp canh."],
		["Thợ rèn Garan", "Nó không tự mọc trong rừng đâu. Nó vỡ ra từ một khối lớn hơn nhiều... một khối được nuôi bằng sự sống."],
	])
	var k: int = await _choose(["Trong làng có thứ gì như vậy không?", "Vòm kết giới vàng trên đầu làng... có liên quan không?"])
	await h._say([
		["Kael", "Trong làng có thứ gì như vậy không?" if k == 0 else "Vòm kết giới vàng trên đầu làng... có liên quan không?"],
		["Thợ rèn Garan", "(Nhìn quanh rồi hạ giọng) Ta chỉ biết đêm khuya, cửa sổ nhà thờ đôi khi hắt ra thứ ánh tím y như thế này. Ta chưa từng dám hỏi."],
		["Thợ rèn Garan", "Người lạ, nghe ta: hỏi han ít thôi. Những kẻ hỏi nhiều ở Peacehaven... thường không ở lại lâu."],
	])
	sset("garan_done", true)
	SaveManager.take_item("item_void_shard")
	SaveManager.give_item("item_void_shard_wrapped", true)
	await _after_clue()


const TESTIMONY := {
	"hanna": [
		["Kael", "Cô có biết gì về những người lữ khách mất tích không?"],
		["Cô Hanna", "(Hạ giọng) Nhà tôi sát đường lên nhà thờ. Có những đêm tôi nghe tiếng bước chân, thấy ánh đèn lồng đi ngang qua khe cửa sổ... lúc nửa đêm."],
		["Cô Hanna", "Sáng ra thì lại có thêm một người 'bỏ đi không từ biệt'. Tôi không dám nhìn ra ngoài nữa."],
	],
	"elder_f": [
		["Kael", "Bà sống ở làng này lâu chưa? Trước đây có ai biến mất như vậy không?"],
		["Bà cụ Elma", "Từ thuở bà còn con gái kia. Hồi đó làng này chẳng có vòm sáng nào cả, cháu ạ. Kết giới chỉ mới có từ mùa xuân năm ngoái, khi cô bé Lyra về đây."],
		["Bà cụ Elma", "Cũng từ mùa xuân ấy, bọn trẻ bắt đầu hát bài đồng dao 'Nữ Tu đi gõ cửa'... chẳng ai biết chúng học từ đâu."],
	],
	"fenn": [
		["Kael", "Anh có thấy gì lạ quanh làng gần đây không?"],
		["Nông dân Fenn", "Lạ thì... có. Mấy sáng tinh mơ ta đi cắt cỏ, thấy trưởng làng Maren đứng ở nghĩa trang, cạnh mấy nấm đất mới đắp. Chẳng có bia, chẳng có tên."],
		["Nông dân Fenn", "Ông ấy bảo chôn gia súc chết vì bệnh. Nhưng nhà ai trong làng mất gia súc thì ta phải biết chứ."],
	],
	"rolf": [
		["Kael", "Những người lữ khách mất tích, có ai thấy họ ra khỏi cổng không?"],
		["Lính canh Rolf", "(Gãi đầu) Đấy mới là chuyện lạ. Cổng Tây đóng từ chập tối, chìa khóa ở chỗ ta. Sổ ra vào của ta không ghi ai rời làng mấy đêm đó cả."],
		["Lính canh Rolf", "Vậy mà sáng ra người ta biến mất. Trưởng làng bảo họ trèo rào đi. Trèo rào giữa đêm, bỏ lại cả xe hàng ư?"],
	],
	"bram": [
		["Kael", "Ông có quen những thương nhân đã mất tích không?"],
		["Thương nhân Bram", "Quen chứ. Edrin bán muối còn nợ ta hai bao. Cái xe hàng của hắn giờ vẫn nằm sau kho nhà ta, hàng còn nguyên."],
		["Thương nhân Bram", "Thằng Toma từ Trấn Dawnlight mới tới hai hôm, cứ khoe sắp ăn một mối lớn. Cầu trời nó không 'bỏ đi' giống Edrin."],
	],
}

const WITNESS_GREETING := {
	"hanna": [["Cô Hanna", "Bầu trời dưới vòm kết giới vàng lúc nào cũng thật ấm áp... chỉ mong đừng có gì xảy ra vào ban đêm."]],
	"elder_f": [["Bà cụ Elma", "Khách lạ từ ngoài rừng tới sao? Nhớ đóng chặt cửa khi chuông điểm 10 giờ đêm nhé cháu."]],
	"fenn": [["Nông dân Fenn", "Sáng bốc rơm, trưa chẻ củi, tối uống với lão Garan. Ngày nào ở Peacehaven cũng như ngày nào."], ["Nông dân Fenn", "Chỉ có đêm là khác... Nghe tiếng gõ cửa thì đừng mở, cậu nhớ đấy."]],
	"rolf": [["Lính canh Rolf", "Ta tuần quanh kết giới từ sáng tới chiều, rồi canh Cổng Tây tới tối."], ["Lính canh Rolf", "Sau 22 giờ thì... trưởng làng bảo kết giới tự lo được. Ta cũng chẳng muốn ở ngoài."]],
	"bram": [["Thương nhân Bram", "Kho hàng của ta sắp cạn sạch rồi. Tuyến buôn từ Trấn Dawnlight bị quỷ chặn đứng suốt mấy tháng nay."]],
}


func _witness(id: String) -> void:
	await h._say(WITNESS_GREETING[id])
	await h._say(TESTIMONY[id])
	_list_add("witness", id)
	h._toast("Lời kể của dân làng (%d/%d)" % [witness_count(), NEED_WITNESSES])
	await _after_clue()


## Bảng lựa chọn: mỗi lựa chọn là một câu Kael nói. Trả về chỉ số được chọn.
func _choose(opts: Array) -> int:
	return await h._side._choose(opts)


# ------------------------------------------------------------------------------ dấu hiệu "!" trên đầu NPC
func npc_marker(id: String) -> bool:
	if not active():
		return false
	var nid: String = id.split("@")[0]
	if (nid == "garan" or nid == "garan_home") and SaveManager.has_item("item_void_shard") and stage() >= 1 and not bool(g("garan_done", false)):
		return true
	if nid in WITNESSES and stage() >= 1 and not bool(g("inv_wrap", false)) and not _list_has("witness", nid):
		return true
	return false


# ------------------------------------------------------------------------------ mục tiêu
func objective() -> String:
	var st: int = stage()
	var out: String = outcome()
	if active() and st == 0:
		if not bool(g("lyra_asked", false)) and h._herbs_collected < 3:
			return ""
		var parts: Array = []
		if not bool(g("herb_cliff", false)):
			parts.append("Vách Đá phía Bắc")
		if not bool(g("herb_den", false)):
			parts.append("Hang Sói")
		if not bool(g("herb_noon", false)):
			parts.append("hoa nở giữa trưa trong rừng")
		if h._herbs_collected >= 3:
			return "Mang 3 Thảo Mộc Ánh Sáng về Nhà Thờ giao cho Lyra"
		return "Hái Thảo Mộc Ánh Sáng (%d/3): %s" % [h._herbs_collected, ", ".join(parts)]
	if active() and st == 1:
		if not investigation_done():
			var todo: Array = []
			if not bool(g("garan_done", false)):
				if SaveManager.has_item("item_void_shard"):
					todo.append("hỏi Garan về mảnh pha lê")
				else:
					todo.append("xem xác hươu lạ trong Rừng Dawnlight")
			if witness_count() < NEED_WITNESSES:
				todo.append("hỏi dân làng về người mất tích (%d/%d)" % [witness_count(), NEED_WITNESSES])
			if not bool(g("ledger_done", false)):
				todo.append("lén xem sổ của Maren trong nhà thờ")
			return "Điều tra: " + ", ".join(todo)
		if not SaveManager.has_item("key_crypt_iron"):
			if not h._is_night:
				return "Chờ tới đêm (22:00) rồi canh Nhà Thờ từ quảng trường"
			if str(_hood.get("state", "")) != "":
				return "Bám theo bóng người trùm áo, đừng để bị phát hiện"
			if bool(g("key_dropped", false)):
				return "Tìm thứ bóng người đánh rơi trong nghĩa trang"
			return "Ra quảng trường làng canh Nhà Thờ"
		if not h._is_night:
			return "Chờ tới đêm (22:00) rồi mở cửa hầm sau tấm rèm Nhà Thờ"
		if h._cur_zone == "crypt_f1":
			return "Hầm Mộ Tầng Một: thắp nến theo dòng chữ khắc trên bệ đá"
		if h._cur_zone == "crypt_f2":
			return "Hầm Mộ Tầng Hai: hạ lũ quái canh mộ, tìm lối vào phòng trong" if not bool(g("f2_cleared", false)) else "Đi qua cửa đá vào phòng trong"
		return "Vào Nhà Thờ, vén tấm rèm sau bệ thờ và mở cửa hầm"
	if out != "NONE" and not bool(g("aftermath_done", false)) and not h._ch2_bridge_seen:
		return "Rời khỏi Hầm Mộ"
	return ""


# ------------------------------------------------------------------------------ Đêm đầu tiên: bám theo bóng người trùm áo
const HOOD_PATH: Array = [
	Vector3(-9.0, 0.0, 1.0), Vector3(-4.1, 0.0, 0.6), Vector3(-1.6, 0.0, -3.5), Vector3(1.6, 0.0, -3.5),
	Vector3(4.4, 0.0, -3.6), Vector3(9.6, 0.0, -2.9), Vector3(13.7, 0.0, -2.75), Vector3(14.5, 0.0, -6.8),
	Vector3(14.3, 0.0, -9.6),
]
const HOOD_PAUSES: Dictionary = {3: 2.2, 6: 2.6}


func _hood_can_start() -> bool:
	return active() and stage() == 1 and investigation_done() and not SaveManager.has_item("key_crypt_iron") \
		and not bool(g("key_dropped", false)) and h._is_night and h._cur_zone == "village"


func _hood_start() -> void:
	_hood = {"state": "wait", "i": 0, "pause": 0.0, "close_t": 0.0, "far_t": 0.0}
	_hooded.position = HOOD_PATH[0]
	_hooded.visible = true
	(_hooded.get_child(0) as Sprite3D).modulate = Color(0.46, 0.42, 0.54, 1.0)
	_set_hood_dir(6, false)
	h._toast("Một bóng người trùm áo vừa lẻn ra từ phía Nhà Thờ... Bám theo, nhưng đừng lại quá gần.")


func _set_hood_dir(d: int, moving: bool) -> void:
	h._set_npc_motion("mq_hooded", d, moving)


func _hood_reset_silent() -> void:
	_hood = {}
	if _hooded != null:
		_hooded.visible = false


func _hood_fail(msg: String) -> void:
	_hood = {"state": "fail"}
	h._cinematic_lock = true
	await h._say([["Kael", msg]])
	var tw: Tween = h.create_tween()
	tw.tween_property(h._fade_rect, "color:a", 1.0, 0.3)
	await tw.finished
	_hooded.visible = false
	h._player.position = h.ZONE_OFFSETS["village"] + Vector3(-12.6, 0.05, 1.2)
	h._player.velocity = Vector3.ZERO
	_hood = {}
	var tw2: Tween = h.create_tween()
	tw2.tween_property(h._fade_rect, "color:a", 0.0, 0.4)
	await tw2.finished
	h._cinematic_lock = false
	h._toast("Bóng người lại xuất hiện ở lối ra Nhà Thờ. Thử lại lần nữa.")


func _hood_vanish() -> void:
	_hood = {"state": "gone"}
	h._cinematic_lock = true
	await h.get_tree().create_timer(0.3).timeout
	h._play_sfx("hiss", -8.0, 1.2)
	var spr: Sprite3D = _hooded.get_child(0)
	spr.transparent = true
	spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED
	var tw: Tween = h.create_tween()
	tw.tween_property(spr, "modulate:a", 0.0, 1.0)
	await tw.finished
	_hooded.visible = false
	spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	spr.transparent = false
	sset("key_dropped", true)
	_hood = {}
	refresh()
	h._cinematic_lock = false
	await h._say([
		["Kael", "Mất dấu rồi... Hắn vừa cúi xuống bên ngôi mộ kia, sương đêm dày lên một thoáng là biến mất."],
		["Kael", "Dưới chân bia có thứ gì đó lấp lánh. Hắn đánh rơi chăng?"],
	])
	h._sync_hud()


func _tick_hood(delta: float) -> void:
	if _hood.is_empty():
		if _hood_can_start():
			_hood_start()
			h._sync_hud()
		return
	var state: String = str(_hood["state"])
	if state == "fail" or state == "gone":
		return
	if h._cur_zone != "village" or not h._is_night:
		_hood_reset_silent()
		return
	var lp: Vector3 = h._player.position - h.ZONE_OFFSETS["village"]
	var d: float = Vector2(lp.x - _hooded.position.x, lp.z - _hooded.position.z).length()
	# quá gần -> bị phát hiện
	if d < 2.6:
		_hood["close_t"] = float(_hood["close_t"]) + delta
		if float(_hood["close_t"]) > 0.45:
			_set_hood_dir(h._vec_to_dir8(Vector2(lp.x - _hooded.position.x, lp.z - _hooded.position.z)), false)
			_hood_fail("Hắn quay phắt lại! ...Bị phát hiện rồi. Bóng người lủi vào bóng tối giữa các mái nhà.")
			return
	else:
		_hood["close_t"] = 0.0
	if state == "wait":
		if d < 11.0:
			_hood["state"] = "walk"
		return
	# quá xa -> mất dấu
	if d > 15.0:
		_hood["far_t"] = float(_hood["far_t"]) + delta
		if float(_hood["far_t"]) > 1.6:
			_hood_fail("Mất dấu hắn rồi... Phải bám sát hơn.")
			return
	else:
		_hood["far_t"] = 0.0
	if float(_hood["pause"]) > 0.0:
		_hood["pause"] = float(_hood["pause"]) - delta
		# dừng lại, ngoái nhìn phía sau
		_set_hood_dir(0 if int(_hood["pause"] * 1.2) % 2 == 0 else 2, false)
		return
	var i: int = int(_hood["i"])
	if i >= HOOD_PATH.size() - 1:
		_set_hood_dir(4, false)
		_hood["state"] = "kneel"
		_hood_vanish()
		return
	var tgt: Vector3 = HOOD_PATH[i + 1]
	var to: Vector3 = tgt - _hooded.position
	to.y = 0.0
	var step: float = 2.5 * delta
	if to.length() <= step:
		_hooded.position = tgt
		_hood["i"] = i + 1
		if HOOD_PAUSES.has(i + 1):
			_hood["pause"] = float(HOOD_PAUSES[i + 1])
	else:
		_hooded.position += to.normalized() * step
		_set_hood_dir(h._vec_to_dir8(Vector2(to.x, to.z)), true)


# ------------------------------------------------------------------------------ cập nhật mỗi khung hình
func tick(delta: float) -> void:
	_tick_hood(delta)
	# Bông hoa giữa trưa: khép nụ ngoài giờ, nở bung lúc giữa trưa
	if h._cur_zone == "woods":
		var herbs: Array = h._zone_refs["woods"]["herbs"]
		if herbs.size() > 0 and not bool(herbs[0]["collected"]):
			var hn: Node3D = herbs[0]["node"]
			var open: bool = is_noon()
			hn.visible = open  # ngoài giờ trưa ẩn hẳn (người dùng không muốn thấy nụ xanh phát sáng)
			var s: float = 1.0 if open else 0.55
			hn.scale = hn.scale.lerp(Vector3(s, s, s), clampf(delta * 3.0, 0.0, 1.0))
			for c in hn.get_children():
				if c is OmniLight3D:
					(c as OmniLight3D).light_energy = 1.55 if open else 0.25
				elif c is Sprite3D:
					(c as Sprite3D).modulate = Color(1.2, 1.15, 0.9) if open else Color(0.55, 0.62, 0.45)


# ------------------------------------------------------------------------------ không khí từng khu
func apply_atmosphere(env: Environment, sky_mat: ProceduralSkyMaterial, sun: DirectionalLight3D) -> bool:
	var z: String = h._cur_zone
	if not z in ZONES:
		return false
	if z == "crypt_f1" or z == "crypt_f2":
		env.background_mode = Environment.BG_COLOR
		env.background_color = Color(0.0, 0.0, 0.0)
		env.ambient_light_color = Color(0.46, 0.38, 0.58)
		env.ambient_light_energy = 0.85
		env.fog_enabled = true
		env.fog_light_color = Color(0.14, 0.08, 0.20)
		env.fog_density = 0.010
		sun.light_color = Color(0.70, 0.58, 0.95)
		sun.light_energy = 0.55
		sun.rotation_degrees = Vector3(-55.0, -30.0, 0.0)
		h._cam_offset = Vector3(0.0, 6.8, 10.8)
		h._cam_look_add = Vector3(0.0, 1.0, -1.2)
		return true
	h._cam_offset = Vector3(0.0, 7.2, 13.8)
	h._cam_look_add = Vector3(0.0, 1.1, -1.5)
	O.set_atmosphere(env, sky_mat, sun, h._zone_roots[z], h._is_night)
	O.set_post(h._dof_mat, true, h._is_night)
	return true


func region_name(z: String) -> String:
	return {
		"cliff": "Vách Đá Phía Bắc · Rừng Dawnlight",
		"den": "Hang Sói Bờm Mặt Trời · Rừng Dawnlight",
		"crypt_f1": "Hầm Mộ · Tầng Một",
		"crypt_f2": "Hầm Mộ · Tầng Hai",
	}.get(z, "")


func camera_bounds(z: String, lp: Vector3, zoff: Vector3) -> Vector3:
	if z == "cliff" or z == "den":
		return zoff + Vector3(clampf(lp.x, -6.5, 6.5), 0.85 + maxf(0.0, lp.y) * 0.6, clampf(lp.z, -4.0, 4.5))
	return zoff + Vector3(clampf(lp.x * 0.5, -4.0, 4.0), 0.85, clampf(lp.z * 0.5, -3.0, 3.0))


# ------------------------------------------------------------------------------ Chặng 6: sáng hôm sau
func run_aftermath() -> void:
	if bool(g("aftermath_done", false)):
		return
	var out: String = outcome()
	h._cinematic_lock = true
	var tw: Tween = h.create_tween()
	tw.tween_property(h._fade_rect, "color:a", 1.0, 0.6)
	await tw.finished
	h._set_clock(400.0)   # 06:40 sáng hôm sau
	await h._say([["", "Kael lê bước ra khỏi hầm mộ. Khi cậu chợp mắt được một lúc trong buồng sau, trời đã hửng sáng."]])
	await h._enter_zone("village", Vector3(0.4, 0.05, 4.4), false)
	h._p_dir_idx = 4
	var tw2: Tween = h.create_tween()
	tw2.tween_property(h._fade_rect, "color:a", 0.0, 0.8)
	await tw2.finished
	h._cinematic_lock = true
	if out == "DESTROYED_CRYSTAL":
		h._shake(0.12, 0.6)
		await h._say([
			["", "Quảng trường Peacehaven tan hoang. Cửa nhà nào cũng bị cào nát, máu khô loang trên đá lát. Vòm sáng vàng trên đầu đã biến mất."],
			["Nông dân Fenn", "(Ngồi bệt bên giếng, mắt đỏ hoe) Chúng tràn vào từ bìa rừng ngay lúc nửa đêm... Bà Elma, cô Hanna, thằng bé hay hát bên giếng... không còn ai cả."],
			["Lính canh Rolf", "Ta giữ Cổng Tây tới khi gãy cả giáo. Kết giới tắt phụt như ngọn nến bị thổi. Ai đó đã làm nó tắt."],
		])
	elif out == "SPARED_LYRA_SECRET":
		await h._say([
			["", "Buổi sáng ở Peacehaven yên bình như chưa có gì xảy ra. Vòm sáng vàng rực rỡ hơn bao giờ hết."],
			["Thương nhân Bram", "Lại thêm một kẻ 'bỏ đi không từ biệt'. Thằng Toma để lại cả xe hàng... Ta đã bảo mà."],
			["Cô Hanna", "(Cười gượng) Kết giới sáng quá nhỉ. Đêm qua tôi ngủ ngon lắm... tôi không nghe thấy gì cả. Thật đấy."],
		])
	else: # SACRIFICED_SELF
		await h._say([
			["", "Vòm kết giới trên đầu làng chập chờn, chỉ còn sáng một nửa. Dân làng tụ lại quanh giếng, xì xào nhìn về phía Kael."],
			["Thương nhân Bram", "Thằng Toma chạy khỏi làng từ lúc gà gáy, mặt cắt không còn giọt máu. Nó bảo có người đã đổi mạng cho nó."],
			["Bà cụ Elma", "(Nhìn cánh tay trái của Kael) Tay cháu... đen sạm tới tận khuỷu rồi. Trời đất ơi."],
		])
	await _maren_confront(out)
	sset("aftermath_done", true)
	SaveManager.save_game()
	h._cinematic_lock = false
	h._sync_hud()


func _maren_confront(out: String) -> void:
	# Maren bước tới đứng trước mặt Kael
	var n: Dictionary = h._npc_dict("maren")
	if not n.is_empty():
		var node: Node3D = n["node"]
		node.visible = true
		n["talk_hold"] = 30.0
		node.position = Vector3(-2.6, 0.0, 4.6)
		var tw: Tween = h.create_tween()
		n["moving"] = true
		n["dir"] = 6
		tw.tween_property(node, "position", Vector3(-1.0, 0.0, 4.4), 0.9)
		await tw.finished
		n["moving"] = false
		h._face_each_other("maren")
	var knocked: bool = bool(SaveManager.flag("mq01_maren_confronted"))
	if knocked:
		await h._say([["Trưởng làng Maren", "Đêm qua ngươi gõ cửa nhà ta. Ta đã nói hết những gì cần nói rồi."]])
	await h._say([["Trưởng làng Maren", "Bóng người trùm áo mà ngươi bám theo ra nghĩa trang đêm trước... là ta. Ta đi chôn kẻ thứ năm. Chiếc chìa khóa ấy, ta đánh rơi thật."]])
	if out == "DESTROYED_CRYSTAL":
		await h._say([
			["Trưởng làng Maren", "(Run lên vì giận) Ngươi nhìn đi! Sáu mươi phần trăm dân làng ta nằm dưới tấm vải trắng kia. Không phải quỷ giết họ. Là ngươi!"],
		])
		var k: int = await _choose(["Các người nuôi kết giới bằng mạng người. Ta chỉ cắt đứt sợi dây trói.", "...Ta sẽ mang theo cái giá này."])
		if k == 0:
			await h._say([
				["Kael", "Các người nuôi kết giới bằng mạng người. Ta chỉ cắt đứt sợi dây trói."],
				["Trưởng làng Maren", "Sợi dây ấy là thứ duy nhất giữ chúng ta còn sống! Năm kẻ lạ đổi lấy cả một ngôi làng. Ta sẽ làm lại điều đó, một ngàn lần."],
			])
		else:
			await h._say([
				["Kael", "...Ta sẽ mang theo cái giá này."],
				["Trưởng làng Maren", "Mang theo? Ngươi mang được bao nhiêu cái xác trên lưng, người lạ?"],
			])
		await h._say([["Trưởng làng Maren", "Cút khỏi Peacehaven. Đừng bao giờ quay lại."]])
	elif out == "SPARED_LYRA_SECRET":
		await h._say([
			["Trưởng làng Maren", "Ngươi đã thấy tất cả, và ngươi đã quay đi. Tốt. Từ giờ ngươi cũng giống chúng ta rồi."],
			["Trưởng làng Maren", "(Dúi vào tay Kael một túi tiền) Coi như tiền công hái thảo mộc. Và để ngươi nhớ rằng mình cũng có phần trong chuyện này."],
		])
		var k2: int = await _choose(["Ta không cần tiền của các người.", "...Ta sẽ giữ lời."])
		if k2 == 0:
			await h._say([
				["Kael", "Ta không cần tiền của các người."],
				["Trưởng làng Maren", "(Nhún vai, cất túi tiền đi) Tùy ngươi. Im lặng thì vẫn là im lặng, dù có nhận tiền hay không."],
			])
		else:
			SaveManager.add_gold(60)
			await h._say([
				["Kael", "...Ta sẽ giữ lời."],
				["Trưởng làng Maren", "Khôn ngoan đấy. Peacehaven sẽ luôn mở cửa cho ngươi... chừng nào ngươi còn nhớ lời hứa."],
			])
	else:
		await h._say([
			["Trưởng làng Maren", "Ngươi đã cứu được thằng Toma bằng chính cánh tay mình. Ta không biết nên cảm ơn hay nguyền rủa ngươi."],
			["Trưởng làng Maren", "Kết giới chỉ còn một nửa. Mùa đông tới, ai sẽ trả nốt phần còn lại? Ngươi chăng?"],
		])
		var k3: int = await _choose(["Không ai phải chết thêm nữa. Hãy tìm cách khác.", "Nếu cần, ta sẽ quay lại."])
		if k3 == 0:
			await h._say([
				["Kael", "Không ai phải chết thêm nữa. Hãy tìm cách khác."],
				["Trưởng làng Maren", "Cách khác... (cười khan) Kinh Đô Aurelia đã bỏ rơi chúng ta. Nếu ngươi tìm được cách khác, hãy mang nó về đây trước khi tuyết rơi."],
			])
		else:
			await h._say([
				["Kael", "Nếu cần, ta sẽ quay lại."],
				["Trưởng làng Maren", "Đừng hứa điều ngươi không giữ được. Cánh tay đó sẽ không chịu thêm lần nữa đâu."],
			])
	if not n.is_empty():
		n["talk_hold"] = 1.0


const AFTER_LINES := {
	"DESTROYED_CRYSTAL": {
		"fenn": [["Nông dân Fenn", "Đàn gà, kho rơm, cả nhà bên cạnh... Ta chẳng còn gì để làm vào buổi sáng nữa."]],
		"rolf": [["Lính canh Rolf", "Không còn kết giới thì Cổng Tây phải canh cả đêm. Mà chỉ còn mình ta."]],
		"bram": [["Thương nhân Bram", "Ta đóng kho rồi. Ai còn sống thì tự lấy những gì cần. Chẳng ai trả tiền cho người chết."]],
	},
	"SPARED_LYRA_SECRET": {
		"hanna": [["Cô Hanna", "Hôm nay trời đẹp quá. Chúng ta đừng nói chuyện đêm qua nhé, được không?"]],
		"elder_f": [["Bà cụ Elma", "Cháu cũng biết rồi phải không? (Thở dài) Ở Peacehaven, ai rồi cũng phải học cách không nhìn qua khe rèm."]],
		"fenn": [["Nông dân Fenn", "Sáng nay lại thêm một nấm đất mới ở nghĩa trang. Ta không hỏi nữa đâu."]],
		"rolf": [["Lính canh Rolf", "Sổ ra vào của ta lại có một dòng bị xé mất. Trưởng làng bảo đừng bận tâm."]],
		"bram": [["Thương nhân Bram", "Cái xe hàng của Toma giờ thuộc về ta. Đừng nhìn ta như thế, người chết đâu cần xe."]],
		"child": [["Đứa trẻ bên giếng", "\"Nữ Tu đi gõ cửa, tìm người đổi bình yên...\" Anh ơi, đêm qua Nữ Tu tìm được người rồi phải không?"]],
	},
	"SACRIFICED_SELF": {
		"hanna": [["Cô Hanna", "Người ta bảo anh đã đổi máu mình cho một kẻ lạ. Tôi... tôi không biết nên nghĩ gì về anh nữa."]],
		"elder_f": [["Bà cụ Elma", "Cháu ngoan. Nhưng cái giá đó đâu phải một mình cháu trả mãi được."]],
		"fenn": [["Nông dân Fenn", "Kết giới chỉ còn sáng một nửa. Đêm qua ta nghe tiếng sói tru sát hàng rào. Lần đầu tiên sau một năm."]],
		"rolf": [["Lính canh Rolf", "Toma ra cổng lúc gà gáy, lần này có tên trong sổ của ta. Một người sống rời làng, nghe lạ thật."]],
		"bram": [["Thương nhân Bram", "Thằng Toma bỏ lại xe hàng, nhắn ta gửi anh vài món. Cầm lấy mà dùng, ân nhân."]],
		"child": [["Đứa trẻ bên giếng", "Anh ơi, tay anh có đau không? Em hát bài mới nè: \"Có người lạ đi qua, giữ lại một người...\""]],
	},
}


func _after_talk(id: String) -> bool:
	var tbl: Dictionary = AFTER_LINES.get(outcome(), {})
	if not tbl.has(id):
		return false
	if id == "bram" and outcome() == "SACRIFICED_SELF" and not bool(g("toma_gift", false)):
		sset("toma_gift", true)
		await h._say(tbl[id])
		SaveManager.add_gold(40)
		return true
	await h._say(tbl[id])
	return true
