extends RefCounted
## v0.94 — LỊCH TRÌNH HẰNG NGÀY CỦA DÂN LÀNG PEACEHAVEN (theo giờ trong game, 24h = 12 phút thực).
##
## Mỗi nhân vật có một chuỗi mục [giờ bắt đầu (phút), hoạt động, địa điểm, câu nói (tuỳ chọn)].
## Mục kéo dài tới khi mục kế tiếp bắt đầu. Nhân vật tự đi bộ theo mạng đường làng (A*) tới địa điểm
## rồi diễn animation riêng của hoạt động (sheet assets/anim8/ext/<id>.png, xem tools/gen_motion_v2.py).
##
## Hoạt động đặc biệt:
##   "sleep" / "home"  : về cửa nhà rồi vào trong (ẩn). "sleep" có chữ Zzz bay ra từ cửa.
##   "inside"          : vào một công trình (ẩn) — ví dụ đi lễ: vào nhà thờ.
##   "roam:<act>"      : đi vòng qua danh sách địa điểm (ROUTES[spot]), dừng mỗi điểm `dwell` giây làm <act>.
##   "idle"            : đứng yên thở (hàng đứng yên của sheet gốc).
## Địa điểm có thể ở khu khác (nhà thờ): bản thể ở làng đi tới chân đồi nhà thờ rồi ẩn,
## bản thể trong nhà thờ hiện ra ở cửa và đi tới chỗ.

# Thứ tự hàng hoạt động trong sheet ext (khớp ACTIVITIES của tools/gen_motion_v2.py)
const ACT_ROWS: Array[String] = ["hammer", "sweep", "water", "hoe", "pray", "sit", "eat", "read", "talk", "hawk",
	"stretch", "knit", "play", "draw_water", "lamp", "lift", "doze", "stir", "chop", "wave"]

const ACT_FPS: Dictionary = {
	"hammer": 10.0, "chop": 9.0, "hoe": 8.0, "sweep": 8.0, "water": 7.0, "pray": 4.0, "sit": 4.0, "eat": 6.0,
	"read": 4.0, "talk": 7.0, "hawk": 8.0, "stretch": 5.0, "knit": 8.0, "play": 12.0, "draw_water": 7.0,
	"lamp": 6.0, "lift": 6.0, "doze": 3.0, "stir": 7.0, "wave": 8.0,
}

## Nhãn tiếng Việt hiện cạnh tên khi lại gần (vd. "Thợ rèn Garan · đang rèn sắt").
const ACT_LABEL: Dictionary = {
	"hammer": "đang rèn sắt", "chop": "đang chẻ củi", "hoe": "đang xới đất", "sweep": "đang quét dọn",
	"water": "đang tưới rau", "pray": "đang cầu nguyện", "sit": "đang ngồi nghỉ", "eat": "đang ăn",
	"read": "đang đọc", "talk": "đang trò chuyện", "hawk": "đang rao hàng", "stretch": "vươn vai",
	"knit": "đang đan len", "play": "đang chơi đùa", "draw_water": "đang kéo nước giếng", "lamp": "đang thắp đèn",
	"lift": "đang khuân hàng", "doze": "đang ngủ gật", "stir": "đang nấu nướng", "wave": "đang vẫy chào",
	"idle": "", "walk": "đang đi", "patrol": "đang tuần tra",
}

## Địa điểm: [khu, vị trí (toạ độ trong khu), hướng nhìn dir8 (0=S,2=W,4=N,6=E)]
const SPOTS: Dictionary = {
	# --- Quảng trường & giếng ---
	"well_draw": ["village", Vector3(0.0, 0.0, 1.95), 4],
	"well_draw2": ["village", Vector3(1.95, 0.0, 0.2), 2],
	"well_talk": ["village", Vector3(-1.8, 0.0, 2.5), 0],
	"well_talk2": ["village", Vector3(-0.6, 0.0, 2.9), 2],
	"hanna_chat": ["village", Vector3(4.2, 0.0, 5.4), 1],
	"hanna_chat2": ["village", Vector3(3.3, 0.0, 4.6), 6],
	"board_read": ["village", Vector3(3.05, 0.0, -1.05), 4],
	"bench_l": ["village", Vector3(-3.85, 0.0, -1.85), 0],
	"bench_r": ["village", Vector3(-2.95, 0.0, -1.85), 0],
	"bench_side": ["village", Vector3(-3.4, 0.0, -0.75), 4],
	"lamp_nw": ["village", Vector3(-4.3, 0.0, -3.5), 4],
	"lamp_ne": ["village", Vector3(4.3, 0.0, -3.5), 4],
	"lamp_sw": ["village", Vector3(-4.3, 0.0, 3.7), 2],
	"lamp_se": ["village", Vector3(4.3, 0.0, 3.7), 6],
	"lamp_w": ["village", Vector3(-10.6, 0.0, -1.3), 4],
	"sweep_a": ["village", Vector3(-1.2, 0.0, 4.5), 2],
	"sweep_b": ["village", Vector3(1.6, 0.0, 4.4), 6],
	"sweep_c": ["village", Vector3(3.6, 0.0, 2.2), 4],
	"play_a": ["village", Vector3(1.8, 0.0, 1.8), 2],
	"play_b": ["village", Vector3(-2.2, 0.0, 2.6), 6],
	"play_c": ["village", Vector3(2.6, 0.0, -1.6), 0],
	"play_d": ["village", Vector3(-0.4, 0.0, 4.6), 4],
	"play_e": ["village", Vector3(6.5, 0.0, 1.2), 2],
	# --- Nhà Hanna (nhà vườn Tây Bắc) & vườn rau ---
	"hanna_door": ["village", Vector3(-6.6, 0.0, -7.85), 0],
	"hanna_yard": ["village", Vector3(-1.6, 0.0, -8.3), 0],
	"hanna_yard2": ["village", Vector3(-2.9, 0.0, -8.3), 6],
	"g_onion": ["village", Vector3(-8.0, 0.0, -4.35), 4],
	"g_sprout": ["village", Vector3(-3.4, 0.0, -4.35), 4],
	"g_cabbage": ["village", Vector3(-3.4, 0.0, -2.65), 4],
	# --- Nhà Trưởng làng Maren (Bắc) ---
	"maren_door": ["village", Vector3(4.37, 0.0, -6.95), 0],
	"maren_yard": ["village", Vector3(4.4, 0.0, -5.3), 0],
	"maren_cab": ["village", Vector3(1.8, 0.0, -5.25), 4],
	"maren_onion": ["village", Vector3(8.2, 0.0, -5.25), 4],
	# --- Lò rèn & nhà Garan (Tây Nam) ---
	"anvil": ["village", Vector3(-8.27, 0.0, 8.53), 6],
	"forge_fire": ["village", Vector3(-9.93, 0.0, 8.36), 4],
	"forge_wood": ["village", Vector3(-6.2, 0.0, 11.3), 2],
	"garan_door": ["village", Vector3(-19.2, 1.38, 10.0), 0],
	# --- Chợ & kho Bramwell (Đông) ---
	"bram_stall": ["village", Vector3(10.25, 0.0, -1.6), 2],
	"bram_stall2": ["village", Vector3(10.25, 0.0, 2.2), 2],
	"bram_talk": ["village", Vector3(9.3, 0.0, -0.6), 6],
	"bram_crates": ["village", Vector3(13.2, 0.0, 4.3), 6],
	"bram_door": ["village", Vector3(15.7, 0.0, 3.65), 0],
	"bram_desk": ["village", Vector3(14.7, 0.0, 3.8), 0],
	# --- Nhà bà Elma (Đông Nam) ---
	"elma_door": ["village", Vector3(5.0, 0.0, 15.0), 0],
	"elma_porch": ["village", Vector3(3.5, 0.0, 12.4), 0],
	"elma_porch_kid": ["village", Vector3(2.6, 0.0, 13.2), 6],
	"elma_plot": ["village", Vector3(8.58, 0.0, 16.15), 4],
	"elma_sweep": ["village", Vector3(3.6, 0.0, 10.4), 0],
	# --- Nhà Fenn (nông dân, Đông Nam xa) ---
	"fenn_door": ["village", Vector3(16.0, 0.0, 13.95), 0],
	"fenn_wood": ["village", Vector3(16.6, 0.0, 14.6), 6],
	"farmer_hay": ["village", Vector3(16.0, 0.0, 5.3), 6],
	"farmer_cart": ["village", Vector3(11.0, 0.0, 5.3), 6],
	# --- Lính canh Rolf (nhà Đông Bắc) & cổng ---
	"rolf_door": ["village", Vector3(15.3, 0.0, -7.9), 0],
	"gate_post": ["village", Vector3(-20.2, 0.0, 1.5), 2],
	"patrol_s": ["village", Vector3(0.0, 0.0, 12.0), 0],
	"patrol_e": ["village", Vector3(16.6, 0.0, 6.1), 6],
	"patrol_n": ["village", Vector3(0.6, 0.0, -12.0), 4],
	"patrol_w": ["village", Vector3(-14.4, 0.0, 0.0), 2],
	# --- Chân đồi nhà thờ (cửa sang khu nhà thờ) ---
	"church_base": ["village", Vector3(-14.6, 2.96, -13.55), 4],
	# --- TRONG NHÀ THỜ ---
	"church_entry": ["church", Vector3(0.0, 0.0, 5.6), 4],
	"altar_pray": ["church", Vector3(0.0, 0.14, -3.35), 0],
	"healer": ["church", Vector3(0.0, 0.14, -3.3), 0],
	"candle_l": ["church", Vector3(-0.9, 0.14, -3.5), 0],
	"candle_r": ["church", Vector3(0.9, 0.14, -3.5), 0],
	"lectern": ["church", Vector3(-0.35, 0.14, -3.55), 0],
	"aisle_a": ["church", Vector3(0.0, 0.0, 0.4), 0],
	"aisle_b": ["church", Vector3(0.0, 0.0, 2.6), 0],
	"aisle_c": ["church", Vector3(0.0, 0.0, 4.6), 4],
	"pew_l": ["church", Vector3(-2.7, 0.0, -0.25), 4],
	"pew_r": ["church", Vector3(2.7, 0.0, 1.85), 4],
	"lyra_meet": ["church", Vector3(0.35, 0.0, -1.6), 6],
	"maren_meet": ["church", Vector3(1.5, 0.0, -1.6), 2],
}

## Lộ trình cho hoạt động "roam:*" (đi vòng)
const ROUTES: Dictionary = {
	"lamps": ["lamp_nw", "lamp_w", "lamp_sw", "lamp_se", "lamp_ne"],
	"plaza_sweep": ["sweep_a", "sweep_b", "sweep_c"],
	"play_plaza": ["play_a", "play_b", "play_c", "play_d"],
	"play_east": ["play_e", "play_a", "play_c"],
	"inspect": ["board_read", "bram_talk", "hanna_chat2", "well_talk", "g_cabbage"],
	"patrol": ["gate_post", "patrol_w", "patrol_n", "patrol_e", "patrol_s", "well_talk2"],
	"aisle": ["aisle_a", "aisle_b", "aisle_c"],
}

## Mạng đường đi bộ trong làng (nút: toạ độ). Cạnh nối 2 chiều.
const WAYPOINTS: Dictionary = {
	"ps": Vector3(0.0, 0.0, 3.8), "pse": Vector3(2.9, 0.0, 2.9), "pe": Vector3(4.0, 0.0, 0.2),
	"pne": Vector3(2.5, 0.0, -2.9), "pnw": Vector3(-2.5, 0.0, -2.9), "pw": Vector3(-4.1, 0.0, 0.6),
	"psw": Vector3(-2.9, 0.0, 2.9),
	"west1": Vector3(-9.0, 0.0, 1.0), "west2": Vector3(-14.4, 0.0, 0.0), "gate": Vector3(-20.2, 0.0, 0.0),
	"chb": Vector3(-14.6, 2.96, -13.55),
	"gs": Vector3(-6.0, 0.0, -3.1), "gw": Vector3(-9.6, 0.0, -3.0),
	"gne": Vector3(-0.8, 0.0, -5.9), "gyard": Vector3(-1.2, 0.0, -8.2), "hdoor": Vector3(-6.6, 0.0, -8.2),
	"mgate": Vector3(5.0, 0.0, -4.35), "mwalk": Vector3(0.2, 0.0, -4.3), "gnf": Vector3(-0.8, 0.0, -1.9),
	"fen": Vector3(-6.15, 0.0, 2.5), "sfoot": Vector3(0,0,7.7), "sef": Vector3(4.5, 0.0, 8.0), "set": Vector3(3.8, 0.0, 7.6),
	"s7f": Vector3(10.4, 0.0, 5.2), "s7t": Vector3(10.4, 0.0, 7.6), "s9t": Vector3(2.6, 0.0, 11.0), "s9f": Vector3(0.4, 0.0, 11.0),
	"nst": Vector3(4.6, 0.0, -12.4), "ntop": Vector3(4.6, 0.0, -16.0), "myard": Vector3(4.4, 0.0, -5.3),
	"e1": Vector3(8.6, 0.0, 0.3), "e2": Vector3(13.1, 0.0, 0.2), "e3": Vector3(13.1, 0.0, 3.8),
	"ne1": Vector3(10.55, 0.0, -2.9), "ne_top": Vector3(10.55, 0.0, -4.1), "ne_turn": Vector3(13.0, 0.0, -4.1), "ne_path": Vector3(15.3, 0.0, -4.2), "rdoor": Vector3(15.3, 0.0, -7.9),
	"se1": Vector3(3.4, 0.0, 8.4), "se2": Vector3(3.4, 0.0, 15.9), "edoor": Vector3(5.0, 0.0, 15.9),
	"se3": Vector3(9.0, 0.0, 4.6), "se4": Vector3(10.9, 0.0, 9.2), "se5": Vector3(10.9, 0.0, 14.2),
	"fdoor": Vector3(16.0, 0.0, 13.95), "fst": Vector3(16.0, 0.0, 14.7), "fhay": Vector3(16.0, 0.0, 5.6),
	"fe": Vector3(-4.6, 0.0, 6.4), "fs": Vector3(-6.0, 0.0, 11.0), "smith_lane": Vector3(-8.72,0,9.84), "fsw": Vector3(-14.6, 0.0, 9.6),
	"gdoor": Vector3(-19.2, 1.38, 10.0), "gst": Vector3(-19.2, 0.0, 10.0),
	"s1": Vector3(0.0, 0.0, 12.0), "n1": Vector3(0.6, 0.0, -12.0), "nw1": Vector3(-1.1, 0.0, -11.0),
	"pe_far": Vector3(16.6, 0.0, 6.1),
}

const EDGES: Array = [
	["ps", "pse"], ["pse", "pe"], ["pe", "pne"], ["pne", "pnw"], ["pnw", "pw"], ["pw", "psw"], ["psw", "ps"],
	["pw", "west1"], ["west1", "west2"], ["west2", "gate"], ["west2", "chb"], ["west1", "gw"],
	["pnw", "gnf"], ["gnf", "gne"], ["gne", "gyard"], ["gyard", "hdoor"], ["gs", "gw"],
	["pne", "gnf"], ["gne", "mwalk"], ["mwalk", "mgate"], ["mgate", "myard"], ["gyard", "nw1"], ["nw1", "n1"], ["n1", "nst"], ["nst", "ntop"],
	["pe", "e1"], ["e1", "e2"], ["e2", "e3"], ["e1", "ne1"], ["ne1", "ne_top"], ["ne_top", "ne_turn"], ["ne_turn", "ne_path"], ["ne_path", "rdoor"],
	["ps", "sfoot"], ["sfoot", "set"], ["sfoot", "sef"], ["sef", "set"], ["set", "se1"], ["se1", "se2"], ["se2", "edoor"],  ["e1", "se3"], ["se3", "s7f"], ["set", "s7t"], ["s7t", "se4"],
	["se4", "se5"], ["se5", "fst"], ["fst", "fdoor"], ["e3", "fhay"], ["fhay", "pe_far"], ["se3", "e3"],
	 ["fen", "fe"], ["fe", "fs"], ["fs", "smith_lane"], ["smith_lane", "fsw"], ["fsw", "gst"], ["gst", "gdoor"], ["west1", "fen"],
	["ps", "s1"], ["se1", "s9t"], ["s9t", "s9f"], ["s9f", "s1"],
]

## Lịch trình. "home": cửa nhà để vào ngủ / ăn trong nhà.
const SCHEDULES: Dictionary = {
	"garan": {"home": "garan_door", "plan": [
		[0, "sleep", "garan_door"],
		[330, "stretch", "garan_door", "Haaa... trời lại sáng."],
		[345, "draw_water", "well_draw2", "Nước giếng sáng nay lạnh buốt."],
		[375, "stir", "forge_fire", "Nhóm lửa lò thôi."],
		[420, "hammer", "anvil", "Keng! Keng!"],
		[600, "read", "board_read", "Lại thêm một tờ người mất tích..."],
		[620, "hammer", "anvil", "Thép tốt phải tôi trong lửa."],
		[720, "eat", "bench_r", "Bánh mì đen với phô mai... ngon."],
		[760, "talk", "bram_talk", "Bram, còn quặng sắt không?"],
		[790, "hammer", "anvil", "Keng! Keng!"],
		[960, "chop", "forge_wood", "Củi cho lò ngày mai."],
		[1050, "stir", "forge_fire", "Ủ lửa, tắt lò."],
		[1110, "home", "garan_door"],
		[1200, "sit", "bench_r", "Một ngụm rượu táo cho ấm bụng."],
		[1275, "sleep", "garan_door"],
	]},
	"maren": {"home": "maren_door", "plan": [
		[0, "sleep", "maren_door"],
		[360, "stretch", "maren_yard"],
		[380, "water", "maren_cab", "Rau năm nay lên chậm quá."],
		[450, "read", "board_read", "Phải dán thêm cáo thị giới nghiêm."],
		[480, "roam:talk", "inspect", "Mọi nhà vẫn ổn cả chứ?"],
		[600, "talk", "well_talk", "Đừng lo, kết giới vẫn vững."],
		[720, "home", "maren_door"],
		[780, "read", "maren_yard", "Sổ sách làng... thuế muối lại tăng."],
		[900, "talk", "maren_meet", "Nữ tu, kết giới còn trụ được bao lâu?"],
		[975, "water", "maren_onion"],
		[1050, "roam:lamp", "lamps", "Thắp đèn trước khi trời tối."],
		[1110, "home", "maren_door"],
		[1260, "hawk", "well_draw", "Giới nghiêm! Mọi người về nhà, cài then cửa!"],
		[1300, "sleep", "maren_door"],
	]},
	"hanna": {"home": "hanna_door", "plan": [
		[0, "sleep", "hanna_door"],
		[330, "stretch", "hanna_door"],
		[350, "draw_water", "well_draw", "Hai thùng nước cho bữa sáng."],
		[390, "stir", "hanna_yard", "Cháo yến mạch sắp chín rồi."],
		[450, "hoe", "g_onion", "Đất hôm nay tơi xốp."],
		[540, "water", "g_sprout"],
		[630, "hoe", "g_cabbage"],
		[690, "home", "hanna_door"],
		[780, "roam:sweep", "plaza_sweep", "Lá rụng khắp quảng trường..."],
		[870, "talk", "hanna_chat", "Nghe nói đêm qua lại có người đi mất."],
		[930, "water", "g_sprout"],
		[990, "knit", "bench_l", "Áo len cho mùa đông của Tobi."],
		[1080, "stir", "hanna_yard", "Súp củ cải cho bữa tối."],
		[1140, "eat", "hanna_yard2"],
		[1170, "talk", "well_talk2", "Chị Elma, đêm nay nhớ cài cửa nhé."],
		[1230, "home", "hanna_door"],
		[1260, "sleep", "hanna_door"],
	]},
	"child": {"home": "hanna_door", "plan": [
		[0, "sleep", "hanna_door"],
		[420, "stretch", "hanna_door", "Mẹ ơi, con dậy rồi!"],
		[435, "eat", "bench_l"],
		[465, "roam:play", "play_plaza", "Hì hì, đuổi bắt đi!"],
		[600, "water", "g_onion", "Con giúp mẹ tưới rau!"],
		[690, "home", "hanna_door"],
		[780, "sit", "elma_porch_kid", "Bà kể tiếp chuyện Hiệp Sĩ Bình Minh đi!"],
		[870, "roam:play", "play_east", "Ai bắt được con nào!"],
		[990, "draw_water", "well_draw2"],
		[1020, "roam:play", "play_plaza"],
		[1080, "home", "hanna_door"],
		[1230, "sleep", "hanna_door"],
	]},
	"elder_f": {"home": "elma_door", "plan": [
		[0, "sleep", "elma_door"],
		[300, "stretch", "elma_door"],
		[320, "pray", "pew_l", "Xin Ánh Sáng che chở dân làng..."],
		[420, "water", "elma_plot", "Mấy luống cải này già như bà rồi."],
		[480, "sweep", "elma_sweep"],
		[540, "knit", "bench_l", "Khăn quàng cho thằng bé Tobi."],
		[660, "eat", "elma_porch"],
		[720, "doze", "elma_porch"],
		[780, "knit", "elma_porch", "Ngày xưa, có một Hiệp Sĩ Bình Minh..."],
		[900, "talk", "hanna_chat2", "Hồi bà còn trẻ, đêm không đáng sợ thế này."],
		[960, "read", "elma_porch", "Kinh Ánh Sáng, chương ba..."],
		[1080, "home", "elma_door"],
		[1200, "sleep", "elma_door"],
	]},
	"bram": {"home": "bram_door", "plan": [
		[0, "sleep", "bram_door"],
		[360, "stretch", "bram_door"],
		[375, "lift", "bram_crates", "Bày hàng thôi!"],
		[450, "hawk", "bram_stall", "Muối, vải, dầu đèn đây! Hàng cuối cùng từ Dawnlight!"],
		[720, "eat", "bram_stall2"],
		[765, "hawk", "bram_stall", "Dầu đèn rẻ đây, đêm dài lắm!"],
		[900, "lift", "bram_crates"],
		[960, "hawk", "bram_stall", "Mua đi kẻo hết!"],
		[1110, "lift", "bram_crates", "Dọn hàng, dọn hàng."],
		[1170, "read", "bram_desk", "Lỗ... lại lỗ..."],
		[1230, "home", "bram_door"],
		[1290, "sleep", "bram_door"],
	]},
	"fenn": {"home": "fenn_door", "plan": [
		[0, "sleep", "fenn_door"],
		[300, "stretch", "fenn_door"],
		[320, "lift", "farmer_hay", "Rơm khô cho chuồng gà."],
		[420, "lift", "farmer_cart"],
		[480, "chop", "fenn_wood", "Một nhát... hai nhát..."],
		[600, "lift", "farmer_cart"],
		[690, "talk", "bram_talk", "Bram, đổi hai bó rơm lấy ít muối nhé?"],
		[720, "home", "fenn_door"],
		[780, "doze", "bench_r"],
		[840, "chop", "fenn_wood"],
		[960, "lift", "farmer_hay"],
		[1050, "eat", "bench_r"],
		[1110, "home", "fenn_door"],
		[1200, "talk", "bench_side", "Garan này, ông có nghe tiếng gõ cửa đêm qua không?"],
		[1275, "sleep", "fenn_door"],
	]},
	"rolf": {"home": "rolf_door", "plan": [
		[0, "sleep", "rolf_door"],
		[300, "stretch", "rolf_door"],
		[315, "eat", "rolf_door"],
		[345, "roam:idle", "patrol", "Tuần tra buổi sáng."],
		[690, "idle", "gate_post", "Cổng Tây, không có gì lạ."],
		[780, "home", "rolf_door"],
		[840, "roam:idle", "patrol"],
		[1020, "idle", "gate_post", "Mặt trời sắp lặn, đóng cổng sớm."],
		[1170, "roam:lamp", "lamps"],
		[1230, "idle", "gate_post"],
		[1305, "sleep", "rolf_door"],
	]},
	"lyra_church": {"home": "", "plan": [
		[0, "pray", "altar_pray"],
		[390, "lamp", "candle_l", "Thắp nến sớm mai."],
		[420, "roam:sweep", "aisle"],
		[510, "talk", "healer", "Ai bị thương cứ vào đây."],
		[720, "eat", "pew_r"],
		[765, "talk", "healer"],
		[900, "talk", "lyra_meet", "Trưởng làng yên tâm, kết giới vẫn ổn."],
		[960, "roam:sweep", "aisle"],
		[1050, "pray", "altar_pray"],
		[1140, "read", "lectern", "\"Và ánh sáng sẽ đòi lại thứ nó đã cho...\""],
		[1230, "lamp", "candle_r"],
		[1260, "pray", "altar_pray"],
	]},
}

## Cửa ngõ khi NPC chuyển khu: [điểm biến mất ở khu cũ, điểm xuất hiện ở khu mới]
const ZONE_GATES: Dictionary = {
	"village>church": ["church_base", "church_entry"],
	"church>village": ["church_entry", "church_base"],
}


static func entry_at(plan: Array, minutes: float) -> Array:
	var cur: Array = plan[plan.size() - 1]
	for e in plan:
		if float(e[0]) <= minutes:
			cur = e
		else:
			break
	return cur


static func spot_zone(spot: String) -> String:
	if SPOTS.has(spot):
		return str(SPOTS[spot][0])
	if ROUTES.has(spot):
		return spot_zone(str(ROUTES[spot][0]))
	return "village"


static func spot_pos(spot: String) -> Vector3:
	return SPOTS[spot][1] if SPOTS.has(spot) else Vector3.ZERO


static func spot_dir(spot: String) -> int:
	return int(SPOTS[spot][2]) if SPOTS.has(spot) else 0


static func act_row(act: String, dir8: int) -> int:
	## Hàng trong sheet ext. Hướng: S, W, N, E (chéo dồn về hướng gần).
	var ai: int = ACT_ROWS.find(act)
	if ai < 0:
		return -1
	var k: int = [0, 1, 1, 2, 2, 2, 3, 3][dir8 % 8]
	if dir8 == 7:
		k = 3
	return 8 + ai * 4 + k


static func build_graph() -> AStar3D:
	var a: AStar3D = AStar3D.new()
	var ids: Dictionary = {}
	var i: int = 0
	for k in WAYPOINTS.keys():
		a.add_point(i, WAYPOINTS[k])
		ids[k] = i
		i += 1
	for e in EDGES:
		a.connect_points(ids[e[0]], ids[e[1]], true)
	return a


static func find_path(graph: AStar3D, from: Vector3, to: Vector3) -> PackedVector3Array:
	## Đường đi: từ vị trí hiện tại -> nút gần nhất -> A* -> nút gần đích -> đích.
	var out: PackedVector3Array = PackedVector3Array()
	if from.distance_to(to) < 3.2:
		out.append(to)
		return out
	var a: int = graph.get_closest_point(from)
	var b: int = graph.get_closest_point(to)
	var mid: PackedVector3Array = graph.get_point_path(a, b)
	for p in mid:
		out.append(p)
	out.append(to)
	# bỏ nút đầu nếu nó nằm "sau lưng" (đi thẳng tới nút kế gọn hơn)
	if out.size() >= 3 and from.distance_to(out[1]) < out[0].distance_to(out[1]):
		out.remove_at(0)
	return out
