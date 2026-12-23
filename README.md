# Tàn Dư Của Bình Minh (Ashes of the Dawn): Prototype

Action-RPG 2D top-down, pixel art, có chu kỳ ngày/đêm thời gian thực, thế giới mở **Lục Địa Aethelgard**.

## v1.42 — Đường phía nam Peacehaven · Chương 2

[Chơi thử trực tiếp Chương 2](https://anhxtanh91.github.io/tan-du-cua-binh-minh/?chapter=2). Bản thử dùng nhánh tha Lyra và không ghi vào bản lưu chính. Khi chơi từ đầu, rời hầm mộ sau quyết định cuối Chương 1, đi từ giếng xuống cổng nam. Kael có thể đi bộ qua lại giữa làng và đường rừng. Bản thử bắt đầu trong làng. Giữ E để đi theo vệt bánh xe hoặc dùng WASD để khám phá ba đường nhánh.

- WASD hoặc phím mũi tên để di chuyển, Shift để chạy. Giữ E để đi theo đường chính. Nhấn F để nói chuyện và xác nhận, ← và → để đổi lựa chọn. M lần lượt mở bản đồ vùng và bản đồ lục địa. C xem nhiệm vụ phụ.
- Lính chặn Kael trước cổng Trấn Dawnlight. Lối mòn ven rừng dẫn qua cầu suối, tới làng chài và hải đăng. Phần trên tháp và các nhiệm vụ phụ được rút gọn thành các tương tác tại hiện trường.
- [Địa lý](docs/chapter2/00.Tong-quan.md) · [Kịch bản](docs/chapter2/03.Chuong-2.md) · Kiểm tra đường đi bằng `godot --headless tests/south_route.tscn`.

## v0.93 — Theo góp ý sau khi chơi thử v0.92
- Bỏ hẳn bảng hướng dẫn điều khiển (phím H và mục trong menu ESC cũng bỏ).
- Thông báo không còn đè lên tên + thanh máu boss (tự dời xuống dưới thanh boss). Đồng hồ HUD khớp đúng mốc giờ của cảnh 3D (06:00, 15:30, 18:15, 22:00).
- Prologue: Chiến binh Người Lùn (Thrain) đứng sát lũ Quỷ Tro ngay từ cảnh mở màn, và áp sát bên cạnh Malakor khi trận boss bắt đầu.
- Malakor vỡ vụn kiểu mới: chính khung hình của boss bị cắt thành mảnh pixel 3x3, vết nứt lan từ ngực ra, mảnh nóng sáng rồi nguội thành tro tím bay lên; khung hình cận cảnh từ chéo để Kael không che boss.
- Làng Peacehaven: nhà to 1.4x (lò rèn 1.3x) cho đúng tỉ lệ với nhân vật; nhà nằm giữa camera và Kael tự mờ đi.
- Đường đất mới (`assets/hd2d/road_dirt.png` từ `tools/gen_road_dirt.py` + `shaders/road_path.gdshader`): vệt bánh xe chạy dọc đường, mép lởm chởm kiểu pixel, viền đất sẫm và cỏ lấn mép, hai đầu bo tròn.
- Khi nói chuyện, NPC và Kael quay mặt vào nhau (NPC trở lại hướng cũ khi xong thoại).
- Lyra: sheet 8 hướng mới khớp chân dung (mũ trùm kem, áo choàng xanh rêu, đèn lồng) — `tools/gen_lyra_anim8.py`. Ở cảnh tỉnh dậy cô đứng phía sau Kael và quay mặt về phía camera.
- Kael: 8 hàng đi bộ dựng lại từ chính sprite đứng yên cùng hướng (`tools/gen_kael_walk_v2.py`), hết chân/ủng to và mảng áo choàng lạ.

## v0.49 — Animation 8 hướng x 12 frame cho mọi nhân vật
Mỗi nhân vật có sheet `assets/anim8/<id>.png` (đứng yên + di chuyển, 8 hướng, 12 frame), dựng bằng code từ sprite có sẵn: `python3 tools/build_anim8.py`. Hướng chọn theo vận tốc nên không đi lùi. Hướng lưng/mặt thiếu trong ảnh gốc được suy ra (tô vùng mặt bằng màu tóc, vẽ mặt đơn giản cho ảnh chụp lưng). Thay sheet vẽ tay vào cùng tên là game dùng ngay (định dạng: `assets/anim8/README.md`). Kiểm tra: `-- --anim8test`.

## v0.48 — Làm lại theo cốt truyện mới (Prologue, Chương 1, Chương 2)
Giữ nguyên UI (HUD, đồng hồ, mini map, cửa hàng, thoại). Thay toàn bộ địa hình và cốt truyện theo bộ tài liệu mới (tổng quát, Prologue, Chương 1, Chương 2) và bản đồ lục địa mới.

**Địa hình (bản đồ mới, `assets/source/world_map.png`):** biển chỉ ở phía Tây và Nam, khung núi bao quanh phía Bắc và Đông. Làng Peacehaven (góc Tây Bắc, khối làng chi tiết cũ), Rừng Dawnlight, Kinh Đô Aurelia (tường thành + tháp chính), Trấn Dawnlight (chợ), Tháp Hiệu Aurelia, Bến Thuyền Gió + Tháp Canh Bình Minh + Bãi Đá Ngầm + Hang Động Ven Biển Nam, Thành Veritas (Archivum), Đồi Windswept, Rừng Blackmist, Liên Minh Khaz-Rûn, Dãy Iron-Soul + Xóm Iron-Soul, Cảng Aethelport, Đồng Hoang Triumph (3 tháp canh), Vết Nứt Balance + Đồn Gác, Đầm Lầy Mist, Phế Tích Battlefield, Hang Hỏa Long Ignisvar, Dãy Photonic + Trạm Mỏ + Làng Đá Xám, Rừng Deadwood, Dãy Shadow bao quanh Demon Realm và Tháp Black Tower. Dữ liệu: `tools/world_def.py` → `python3 tools/gen_world.py`.

**Cốt truyện (`scripts/story/`):**
- `story.gd`: đạo diễn (thoại/lựa chọn await được, mờ dần, chớp sáng, rung, thẻ tiêu đề, phòng nội thất đặt xa phía Tây thế giới, dịch chuyển, nhật ký phím **C / Tab**, Codex).
- `prologue.gd` — MQ_00_PROLOGUE_WAR: chiến trường 500 năm trước, 2 đợt Quỷ Tro (combo, lướt), Quỷ Khiên Sắt (parry phá thế), kết liễu Malakor, cú phản bội (không lộ mặt kẻ phản bội, tên thật hiện là ???), cắt cứng sang Peacehaven.
- `chapter1.gd` — MQ_00_PROLOGUE + MQ_01_ROTTING_PRAYER: tỉnh dậy trong buồng sau nhà thờ, thẻ tên KAEL, trưởng làng Maren, Nữ tu Lyra, 3 Thảo Mộc Ánh Sáng ban ngày, nhà thờ khóa ban đêm, hầm mộ 22:00–03:30, nhật ký Lyra, gõ cửa Maren (tùy chọn), **3 nhánh** (đập Pha Lê / tha Lyra / tự hiến mảnh Hư Không). Kết giới làng (vòm vàng) quyết định số Bóng Ma tràn vào lúc 22:00.
- `chapter2.gd` — MQ_02_BLIND_LIGHTHOUSE: Bến Thuyền Gió, Trưởng bến Bram, Lão Orin tra tấn Bóng Ma Non trên Tháp Canh Bình Minh, tàu tị nạn, **3 nhánh** ngọn hải đăng, phòng lưu trữ (Hồ Sơ Y Thuật Cổ → gợi ý Chương 3). 4 nhiệm vụ phụ: SQ_02_01 Tiếng Chuông Dưới Lòng Biển (xác tàu lộ ra lúc 12:00–18:00, quái san hô), SQ_02_02 Ngọn Lửa Trong Đèn Dầu (kho ngầm, Vex), SQ_02_03 Mảnh Vỡ Con Tàu Đắm (Hang Động Ven Biển, hộp chì), SQ_02_04 Lời Hứa Với Biển Sâu (mặt dây chuyền, Tu sĩ Aldous).
- Garan: lò rèn mở 06:00–22:00, đêm đóng cửa. Nhiệm vụ phụ SQ_01 Thép Từ Xương Đêm nhận và trả ban ngày; xong thì mở Rèn Bóng Tối.
- Đã bỏ: mini-boss Kỵ Sĩ Hư Không và màn chiến thắng cũ.

**SaveManager (`scripts/save_manager.gd`, autoload):** lưu `user://SaveManager.json` với kael_status, moral_axes, quests, world_domino_flags (mq01_outcome, mq02_outcome, sq02_0x_outcome, global_price_multiplier...), peacehaven_state, harbor_state, codex_entries, inventory. Tự lưu ở các mốc cốt truyện; menu Nhật ký có nút Lưu. Mở game có bản lưu thì hỏi Tiếp tục / Chơi mới.

**Phím mới:** C hoặc Tab: nhật ký nhiệm vụ, chỉ số đạo đức, Codex, hành trang cốt truyện.

**Kiểm thử:** `xvfb-run -a godot --path . --rendering-driver opengl3 -- --storytest [--c1 0|1|2] [--c2 0|1|2]` chạy tự động cả Prologue → Chương 2 + 4 nhiệm vụ phụ, chụp ảnh vào `tests/shots/`. (`--autotest` là bài kiểm tra cũ của bản làng, còn bước boss đã bỏ.)

---

# Lịch sử các bản cũ


Action-RPG 2D top-down, pixel art, có chu kỳ ngày/đêm thời gian thực. Đây là bản chơi thử 10–15 phút: **1 ngôi làng + 1 khu rừng**.

## Mở game
1. Tải **Godot 4.3** (bản Standard, không cần .NET): https://godotengine.org/download
2. Giải nén zip, mở Godot, chọn **Import** rồi trỏ tới file `project.godot`.
3. Nhấn **F5** (Run Project).

**Hình ảnh:** Kael, Sói Bờm Nắng, Bóng Ma Không Mặt và Kỵ Sĩ Hư Không dùng các frame cắt từ 3 sprite sheet của dự án (`assets/source/`). Nền đã được xoá và mỗi frame thu nhỏ thành pixel art (Kael 47x40, quái 42x32, boss 57x48). Icon kỹ năng Q/E, Mảnh Pha Lê và Tro Hư Không cũng lấy từ sheet. Cây cối, bụi, thảm thực vật, hàng rào, cổng, biển, đèn đường, đá và nền (cỏ, đường đất, đá lát, cỏ đêm, nền nứt Hư Không) lấy từ sheet môi trường. Lưới ô vuông trên texture nền đã được xoá. **Ban đêm, cây ngày dần biến thành cây Rừng Hư Không** (sồi thành cây tím, thông và bạch dương thành cây chết, cây ăn quả thành liễu tím), nền cỏ chuyển sang cỏ đêm, và gai, pha lê tím mọc lên. Nhà cửa (nhà Kael, lò rèn, nhà thờ, nhà dân), giếng, quầy chợ, xe, lửa trại lấy từ sheet kiến trúc. NPC (lính gác, Garan, Lyra, thương nhân, ông/bà lão) lấy từ sheet NPC. Chỉ còn bia mộ là vẽ bằng code.

## Mục tiêu chơi thử
- [ ] Sống sót qua một đêm (không gục ngã từ 18:00 đến 06:00)
- [ ] Hạ mini-boss **Kỵ Sĩ Hư Không** ở khoảng rừng trống phía đông (xuất hiện từ 19:30)
- [ ] Nhiệm vụ phụ **Thép Từ Xương Đêm**: nói chuyện với Garan ban ngày, gom 3 Tro Hư Không, gặp ông ở nghĩa địa lúc 00:00–03:00

## Điều khiển
| Phím | Hành động |
|---|---|
| WASD / mũi tên | Di chuyển 8 hướng (100 px/s) |
| Chuột trái / J | Chém, combo 3 đòn (hướng theo chuột, hoặc hướng đang nhìn nếu dùng J) |
| Space / K | Bước Nhảy Hư Không: lướt 60 px/0.15s, 0.1s bất tử, tốn 25 thể lực |
| Chuột phải / L | Giữ để đỡ (giảm 70%). Bấm đúng lúc (0.2s) để Parry: ngày phản sóng ánh sáng, đêm hút 15% HP |
| Q / 1 | Nhát Chém Tàn Dư: sóng kiếm, ngày thêm sát thương lửa, đêm để lại vệt sáng 3s. CD 5s |
| E / 2 | Ấn Chú Phong Ấn: trói 2.5s, ngắt chiêu hồi máu/phân thân. CD 8s |
| F / Enter | Tương tác / nói chuyện |
| H | Ẩn/hiện bảng điều khiển |
| **F5** | (debug) tua +1 giờ |
| **T** | (debug) tua thời gian x20 |

## Thế giới
- **Đồng hồ:** 12 phút thực = 24 giờ (6 phút ngày, 6 phút đêm). Bắt đầu 07:00.
- **Ánh sáng:** CanvasModulate `#FFF8E7` (ngày), chuyển `#FF9E6D` sang `#2A2D43` lúc bình minh/hoàng hôn, `#141626` ban đêm. Đèn lồng PointLight2D bán kính 72 px (~4.5 tile).
- **Làng:** nhà Kael, lò rèn Garan (Vị trí A), nhà thờ, giếng, nghĩa địa (Vị trí B), cổng phía đông có lính gác, **rào thấp phía bắc** (F để trèo qua).
- **Rừng:** 4 bầy Sói Bờm Nắng (ban ngày), Bóng Ma Không Mặt (ban đêm), đấu trường boss.
- **Ao nước** (đông nam, quanh (600, 604)): vẽ bằng shader nước bạn gửi (`shaders/water.gdshader` là đoạn GLSL xuất nguyên từ `WaterShader.tres`, thông số lấy y hệt `WaterMaterial.tres`). Kênh R của `assets/water/pond_mask.png` = độ gần bờ, tạo bọt sóng. Tileset nước không dùng, vì ao chỉ là một khối nên dùng mặt nạ cho gọn; noise bọt `noiseTexture-6.png` không có trong bộ file nên mình tự sinh `foam_noise.png`.
- **Tỉ lệ (v7):** bản đồ 2048x1408, gấp đôi bản cũ. Nhà cửa x2, đạo cụ x1.5 so với bản trước để cửa nhà cao hơn Kael (~35 px). Cây x2,5, cắt lại từ sheet gốc nên vẫn giữ nét. Màu cỏ tươi hơn.
- **Nền cỏ (v9):** quay lại cỏ chi tiết, nhưng ghép thành một tấm 2048x1408 không lặp (`assets/env/ground_grass_big.png`). Tấm này lấy khối 16px ngẫu nhiên kèm lật, có khoảng 34 nghìn mảng hình bất định đè lên che đường ghép, thêm các mảng đậm nhạt tần thấp. Script tạo nằm ngoài repo, có thể chạy lại khi cần.
- **Hàng rào (v8):** dùng `fences.png` (4x4 ô), tự nối ngang/dọc. Đoạn rào thấp phía bắc là các cọc đơn.
- **Ngày/đêm (v9):** màu môi trường lấy từ `assets/daynight/daynightcycle-gradient-texture.tres` của bạn (0 = nửa đêm, 0.5 = 06:00/18:00, 1 = giữa trưa), thay cho bộ màu trong spec cũ. Đồng hồ góc phải dùng `day-night-cycle-ui.aseprite`: ô trên ghi ngày, ô dưới ghi giờ, kim quay lên mặt trăng lúc nửa đêm và xuống mặt trời lúc giữa trưa.
- **Âm thanh (v9):** tiếng rừng ban ngày và nền rùng rợn ban đêm trộn chéo theo độ tối. Gà gáy lúc bình minh. Sói tru (âm thanh 2D có vị trí) khi bầy phát hiện Kael hoặc bỏ chạy lúc hoàng hôn.
- **Pixel-perfect (v9):** mọi nhân vật, quái, đạo cụ, cây dùng `shaders/pixelperfect.gdshader` của bạn (filter Linear). Shader gió cũng dùng cùng cách lấy mẫu.
- **Đồng bộ đồ hoạ (v11):** mọi sprite, cây, nhà, đạo cụ, nền cỏ, hàng rào, UI được ánh xạ về chung một bảng 64 màu (k-means trong không gian Lab, rút từ chính toàn bộ asset). Bia mộ vẽ lại thành sprite có viền và đổ bóng như các đạo cụ khác. Cổng làng khi đóng dùng đoạn rào từ fences.png. Nghĩa địa bỏ khung chữ nhật, thay bằng nấm đất. Asset trước khi đồng bộ có thể lấy lại từ bản v10.
- **Viền đồng bộ (v12, dày hơn ở v14):** nhân vật, quái, boss, NPC, cây, đạo cụ đều có viền ngoài 1px màu nâu đen giống viền nhà. Màu viền lấy 28% màu pixel kề bên trộn với nâu đen rồi đưa về bảng màu chung. Không viền quanh hiệu ứng phát sáng (vệt chém, quả cầu sáng, lửa). Slime và bia mộ vốn đã có viền nên giữ nguyên. Từ v14, cạnh dưới và cạnh phải được thêm 1px nữa cho nét đậm hơn (script làm dày nằm ngoài repo).
- **Nền (v13):** đường, quảng trường, đấu trường và nấm mộ gộp vào một lớp `ground_paths.png`. Lớp này có mép răng cưa tự nhiên, viền tối 1px giống sprite, đất ghép ngẫu nhiên không lặp, và đã đưa về bảng màu chung. Đồng hồ ngày/đêm cũng có viền như các sprite.
- **Gió:** cỏ, hoa, dương xỉ, bụi cây đung đưa nhờ `shaders/sway.gdshader` (lệch đỉnh sprite theo sóng sin, pha theo vị trí, có đợt gió chạy ngang bản đồ). Có thêm 320 cụm cỏ nhỏ rải khắp bản đồ (ban đêm chuyển màu Hư Không). Texture nền cỏ thu còn 1/2.
- **Lửa trại** cạnh lính gác dùng 12 frame từ sprite sheet campfire, 10 fps.

## Thực thể
**Sói Bờm Nắng** (06–18h, HP 60, ST 15): `Patrol` → `Alert` (gầm 0.5s) → `Chase` (130 px/s, NavigationAgent2D) → `LungeAttack` (ở tầm 45 px, lao 260 px/s, hitbox 0.2s, khựng 0.4s). `FleeDespawn` có ưu tiên cao nhất, chạy lúc 18:00: bỏ người chơi, chạy về bụi gần nhất, mờ dần. Đi theo bầy 2 con (một con thấy là cả bầy cảnh giác), giữ lãnh thổ (không đuổi xa quá 180 px, không vào làng), tự hồi máu dưới nắng (Phong Ấn chặn việc hồi máu). Rơi Mảnh Pha Lê.

**Bóng Ma Không Mặt** (18–06h, HP 80, ST 25, 90 px/s): `LightSensor` (Area2D) đếm `light_exposure_count` từ các Area2D thuộc layer `LightSource`: đèn lồng Kael, sóng kiếm Q, vệt sáng Q, đuốc trong làng. Khi bằng 0 thì mờ 15% và Hurtbox tắt; khi lớn hơn 0 thì hiện 100% và Hurtbox bật. Săn chủ động, vây quanh theo nhóm, bay xuyên tường. 22:00 có 2 con lọt vào làng. Rơi Tro Hư Không.

**Kỵ Sĩ Hư Không** (mini-boss, HP 450): Chém quạt (parry được), Lao kích (né bằng dash), Phân Thân (niệm 1.6s rồi gọi 2 Bóng Ma; dùng Phong Ấn để ngắt). Dưới 50% máu thì nổi cuồng nộ 1.2s (frame 20–21), sau đó nhanh hơn. Đến bình minh nếu chưa chết thì rút lui.

**Slime Đầm Lầy** (quanh ao, cả ngày lẫn đêm, HP 35, ST 8): `Wander` nhảy quanh ao → `Chase` (nhảy theo nhịp, 48 px/s) → `Windup` 0.3s → `Leap` 0.4s (140 px/s, hitbox bật) → `Land` 0.55s. Bị Phong Ấn/choáng thì huỷ cú nhảy. Tối đa 3 con, cứ 40s hồi lại 1 con nếu Kael ở xa. Ngày rơi Pha Lê, đêm rơi Tro (nhuốm tím). Sprite: 3 hướng (xuống, ngang, lên), các hàng idle 0–2, di chuyển 3–5, nhảy 6–8, bị đánh 9–11, chết 12.

**Garan:** 06–18h ở lò rèn (nâng kiếm bằng Pha Lê). 18–00h và 03–06h ngủ (gõ cửa sẽ hiện "Đã đóng cửa"). 00–03h ở nghĩa địa (nhiệm vụ phụ + Lò Rèn Bóng Tối nâng Q/E bằng Tro). Ông đi bộ giữa các địa điểm.

**Nữ tu Lyra:** 06–18h cầu nguyện trước Nhà Thờ, nói chuyện để hồi đầy HP. Đêm thì khoá trái cửa, gõ cửa chỉ nghe tiếng thở dốc dưới hầm (mở đường cho chuỗi nhiệm vụ thuốc giải).

**Thương nhân lữ hành:** chỉ đi lại trên đường ngoài cổng vào ban ngày. **Ông lão, bà lão:** dạo quanh quảng trường, đêm về nhà.

**Lính gác:** ngày thì thư giãn, cổng mở. Đêm thì cổng đóng, nói chuyện để mở 10 giây.

## Kiến trúc combat của Kael (`scripts/player.gd`)
- Ưu tiên trạng thái: `HURT/DEAD` > `PARRY/DASH` > `SKILL` > `ATTACK` > `IDLE/MOVE` (xem `_can_enter()`).
- Mỗi đòn combo là một Animation trong **AnimationPlayer** (tạo bằng code), có **Call Method Track** chia pha:
  - Startup (0.10s): chưa có sát thương, cho ngắt bằng Dash/Parry
  - Active (0.08s): bật Hitbox (Area2D hình quạt), khoá ngắt
  - Recovery (0.20s): tắt Hitbox, `can_cancel = true`, được nối đòn tiếp, Dash hoặc Parry. Bấm chém trong pha Active sẽ được lưu (buffer) và tự nối đòn.
  - Đòn 3: 0.13 / 0.10 / 0.28s, x1.6 sát thương, đẩy lùi.
- Parry trượt (whiff) bị khựng 0.25s, không ngắt bằng Dash được. Parry trúng mở khoá ngay Attack/Dash.
- Perfect Dash: bị đánh trong i-frame ở 0.2s đầu của cú lướt thì hồi 30 thể lực và làm chậm thời gian 1s.

## Cấu trúc
```
project.godot           480x270, stretch canvas_items, 60 FPS physics
scenes/Main.tscn
scripts/game_state.gd   autoload GS: đồng hồ, màu môi trường, túi đồ, nhiệm vụ, input map
scripts/main.gd         dựng scene, bake NavigationPolygon, sinh quái ngày/đêm
scripts/world.gd        bản đồ, va chạm, đạo cụ, đèn
scripts/player.gd       Kael
scripts/enemy_base.gd   Hurtbox/Hitbox/Phong Ấn/rơi đồ/NavigationAgent2D
scripts/wolf.gd, ghost.gd, void_knight.gd, slime.gd
scripts/pond.gd         ao nước (shader nước + bờ bùn + va chạm)
shaders/water.gdshader, sway.gdshader
scripts/npc_garan.gd, npc_guard.gd, hud.gd ...
scripts/sprite_util.gd  dựng SpriteFrames từ assets/kael/fXX.png, assets/monsters/fXX.png
assets/                 frame đã cắt + icon + sprite sheet gốc (assets/env: cây, nền, đạo cụ)
tests/autotest.gd       kiểm thử tự động: godot --path . -- --autotest  (thêm --pond để thử ao/slime/cỏ)
```

## Ghi chú về những chỗ khác spec
- Sói có thêm pha "thu mình" 0.15s ngay trước cú lao để người chơi kịp nhìn thấy mà Parry.
- Đuốc trong làng cũng là `LightSource` nên làm lộ Bóng Ma.
- Kael có 100 HP (spec chưa nêu).

## Bảng frame sprite
| Thực thể | Trạng thái | Frame trong sheet |
|---|---|---|
| Kael | đứng / đi xuống, lên, ngang | 1 (+14) / 2–3 / 4–6 |
| Kael | combo 1, 2, 3 (Startup / Active / Recovery) | 8-9-12, 11-9-12, 7-10-12 |
| Kael | dash (i-frame / sau đó) | 18 / 16 |
| Kael | đỡ / parry / Q / E | 19 / 22 / 20→21 / 23→24 |
| Sói | tuần tra / gầm / đuổi / lao / bị đánh / bỏ chạy | 1,3 (2 khi đi xuống) / 4–5 / 6,3 / 7–8 / 10 / 11 |
| Kỵ Sĩ Hư Không | đứng / hành quân / niệm phân thân | 1–2 / 3–5 / 6 |
| Kỵ Sĩ Hư Không | chém (vung / chém / thu) | 7–8 / 11–12 / 12 |
| Kỵ Sĩ Hư Không | lao kích (gồng / lao / dập đất sau khi lao) | 13 / 14–15 / 16–17 |
| Kỵ Sĩ Hư Không | bị Phong Ấn / bị đánh / cuồng nộ / chết | 18 / 19 / 20–21 / 22–24 |
| Bóng Ma | trôi / thu mình / vồ / choáng / bị đánh / tan biến | 13–15 / 18 / 19–20 / 17 / 21–22 / 23–24 |

Sheet do AI tạo nên kích cỡ và góc nhìn giữa các frame không đều. Muốn thay frame nào thì chỉ cần ghi đè file PNG cùng tên.

## Bản web (v14)
- Preset "Web" trong `export_presets.cfg` (Godot 4.3, không dùng thread nên không cần header COOP/COEP).
- Build: `godot --headless --path . --export-release "Web" build/web/index.html`, rồi trong `build/web`:
  `gzip -9 -c index.wasm | base64 -w0 > index.wasm.gz.b64.txt && base64 -w0 index.pck > index.pck.b64.txt && rm index.wasm index.pck`
  (trang host Claude chỉ nhận một số đuôi file và tối đa 32 MiB mỗi file; đoạn script trong head_include tự giải mã lại).
- Chạy local: `python3 -m http.server` trong `build/web`.

## v15: Kael đứng yên
- Đứng yên 0.35s thì quay mặt ra trước; thở nhẹ (thân trên nhún 1px, frame f25–f27 tạo bằng `tools/gen_kael_idle.py`).
- Đứng lâu hơn 4s thì cứ 8s lại liếc trái rồi phải.

## v16: sửa đi ngang bị ngược
- Sheet gốc có f05, f06 quay trái trong khi f04 quay phải; đã lật f05/f06 (`tools/fix_kael_side.py`, chỉ chạy một lần).

## v17: di chuyển + lửa trại
- Chu kỳ đi 4 frame tự tạo cho 3 hướng (`tools/gen_kael_walk.py`, f28–f39). Khi đi, Kael quay theo hướng di chuyển chứ không theo chuột.
- Lửa trại cắt lại 11 ô 48px (`tools/slice_campfire.py`), hết bị trôi/cắt đôi.

## v18: hoạt cảnh cho mọi thứ + va chạm
- Bước chân rõ hơn: đi ngang có tư thế hai chân lướt qua nhau; đi lên/xuống nhấc chân 3px.
- Dân làng (Lyra, Garan, thương nhân, ông/bà lão, lính gác) có chu kỳ đi 4 frame + thở khi đứng (`tools/gen_motion.py`, npc f25–f56). Lính gác đi tuần ngắn ban ngày. Sói thở khi đứng.
- Cây lắc tán theo gió; khói bốc từ ống khói nhà Kael, lò rèn, nhà dân.
- Va chạm theo chân đế: giếng, bia mộ, đuốc, biển, đá, ghế, lửa trại.

## v19: bỏ ngắm theo chuột
- Mọi đòn đánh/kỹ năng/lướt theo hướng Kael đang quay (phím di chuyển). Chuột chỉ còn để bấm chém (trái) và đỡ (phải).

## v20: tỉ lệ NPC + phím tương tác trên đầu
- NPC cắt lại từ sheet với hệ số riêng từng người để cao ngang Kael (`tools/rescale_npcs.py`, khung 44x48, offset (-22,-46)).
- Gần NPC/vật có thể tương tác: hiện nút [F] và tên hành động trên đầu.

## v21: chạy (Shift), nút [F] vuông, đỡ theo mọi hướng
- Giữ Shift: chạy 165 px/s, tốn 16 thể lực/giây (cạn phải hồi tới 25), người nghiêng tới trước, bụi dưới chân.
- Nút [F] vuông 14px, chữ to hơn.
- Đỡ/Parry (chuột phải / L) có frame cho 3 hướng: trước f19, ngang f41 (f22 bỏ tia lửa), sau lưng f40 (`tools/gen_kael_block.py`).

## v22: lấp lỗ sprite, mặt khiên
- `tools/fill_holes.py`: lấp các lỗ trong suốt kín bên trong sprite (<=40px) cho Kael, NPC, quái, boss.
- Mặt khiên ở frame đỡ ngang đổi sang gỗ đỏ sẫm + núm kim loại để không lẫn với đường đất.

## v24: dáng chạy mới
- Chạy ngang: f17 (sải) và f15 (khép) của sheet, xen kẽ đổi sáng tối hai chân để thấy chân trái/phải (f42–f45, `tools/gen_kael_run.py`) + nảy theo nhịp.

## v29: dáng chuẩn
- Đứng yên = đứng thẳng nhìn ra trước mặt ngay lập tức (thở nhẹ 1px), bỏ hoạt cảnh liếc trái/phải.

## v30: va chạm
- Nhà và đạo cụ lớn: va chạm tự tính từ phần đặc của sprite ở dải đáy (`_auto_footprint`, sâu 42% với nhà), hết đi xuyên mép tường.
- Khúc gỗ, gốc cây, đá trang trí chặn đường.
- NPC có thân va chạm (tắt khi NPC về nhà); NPC đứng chờ nếu Kael chắn đường.
- Garan rèn: căn lại frame để cái đe không nhảy.

## v31: hướng chéo
- Di chuyển/chạy/chém/đỡ 8 hướng. Chéo lên dùng dáng lưng, chéo xuống dùng dáng ngang.
- Chém lên dùng f40, chém xuống f19→f07. Vùng chém và vệt chém xoay theo đúng góc chéo.

## v32: thế giới mở Aethelgard
- Cả lục địa theo bản đồ của bạn (assets/source/world_map.png), 1 px bản đồ = 8 px game, rộng ~18.000 x 9.500 px. Làng cũ = Làng Khởi Đầu.
- tools/world_def.py: vùng núi, Vùng Bóng Tối, Vết Nứt, đầm lầy, thành Aethelport, đường, sông, 86 địa danh (toạ độ bản đồ).
- tools/gen_world.py: sinh assets/world/biome.png (ô 16px), scripts/world_data.gd (va chạm + địa danh), assets/ui/world_map.jpg.
- tools/gen_terrain.py: atlas nền (đất, cát, đá, tro, bùn, đá lát, tuyết, đất cháy, đá đen). tools/gen_structures.py: tháp, pháo đài, hang, cột (hình tạm).
- shaders/overworld.gdshader vẽ nền; scripts/overworld.gd sinh cây/đồ/công trình theo ô 512px quanh người chơi, hiện tên vùng.
- Phím M: bản đồ thế giới với vị trí Kael. Kiểm tra: godot --path . -- --worldshots --map (ảnh vào tests/shots/).

## v33: vật phẩm, cửa hàng, cheat, số phiên bản
- Phím 1 2 3 4 dùng vật phẩm: Bình Hồi Máu (+40 máu), Bình Thể Lực (đầy thể lực, hồi x2 trong 10s), Dầu Đèn (đèn lồng x1.5 trong 30s), Nước Thánh (miễn sát thương 5s). Bắt đầu với 2 Bình Hồi Máu.
- Kỹ năng chỉ còn Q / E (phím 1, 2 chuyển sang vật phẩm).
- Thương nhân lữ hành (ban ngày, trên đường phía đông làng) bán vật phẩm lấy Mảnh Pha Lê.
- Gõ 1905: bật/tắt bất tử (chữ "BẤT TỬ (1905)" dưới thanh thể lực). Bình máu bị dùng do phím 1 của mã được hoàn lại.
- Số phiên bản ở góc phải dưới, lấy từ application/config/version trong project.godot (tăng mỗi bản).
- Test: godot --path . -- --itemtest

## v0.34 — Bản đồ lục địa mới
- Thế giới dựng lại theo bản đồ mới (assets/source/world_map.png). Dữ liệu tay ở tools/world_def.py (biển, rừng, núi, đầm lầy, Vết Nứt, Vực Hư Không, Aethelport, 32 địa danh), chạy tools/gen_world.py để sinh lại.
- Làng Khởi Đầu ở góc tây bắc (map 814,200). Đường qua Vết Nứt đi thẳng đứng, cầu thẳng (Cầu Tàn Tro).
- Bản đồ phím M dùng crop (20,20,2680,1490).

## v0.35 — Đường mượt, vật liệu theo vùng
- Đường không còn vẽ theo ô: tools/gen_world.py sinh assets/world/road.png (khoảng cách có dấu tới mép đường, lọc tuyến tính), shader vẽ mép mềm + viền 1px.
- Vật liệu (kênh B của biome.png / biome_hi.png): đất ngoài đồng, đá lát gần làng/đồn, sỏi qua núi, đá tro ở vùng Bóng Tối, đá phiến trong thành phố, ván gỗ ở đầm (chưa có đường qua đầm). Đoạn vật liệu ngắn < 24 px bản đồ được gộp.
- Nền vẽ từ assets/world/biome_hi.png (1 ô = 8 px) với vote 3x3 bo tròn bậc thang; cỏ lặp kiểu soi gương để hết đường nối thẳng.
- Cầu rộng 40 px khớp đường (BRIDGE_HW). Test nhanh: -- --worldshots --roads.

## v0.36 — Ngã đường
- gen_world tìm ngã đường (>=3 nhánh) -> scripts/world_data.gd JUNCTIONS [vị trí, loại, bán kính, góc nhánh, chữ biển chỉ đường].
- Gần nơi có người ở (làng, đồn, bến, trại, thành): quảng trường đá phiến + chợ (sạp, thùng, đèn) + giếng (bỏ giếng nếu giữa đã có công trình). Chỗ hoang vắng/giữa rừng: chỉ biển chỉ đường ghi hướng tới các địa danh.
- Test: -- --worldshots --roads --junc

## v0.37 — Chợ ngay ngắn
- Quảng trường chợ bán kính 170 px. Sạp chọn tham lam trên vòng quanh giếng (36 góc), không chắn nhánh đường, không chồng nhau; mỗi sạp có một người bán (npc_villager đứng yên, bấm F mở cửa hàng, tối về nhà).
- Bỏ thùng/rơm ngẫu nhiên của làng khi có chợ gần; đèn không đặt sát sạp; không đặt sạp sát tháp/công trình.

## v0.41 — Chợ giống ảnh mẫu tối đa, mặt Kael, ranh giới vùng mềm

- Nền chợ lấy thẳng từ ảnh mẫu (assets/env/mref/plate.png): đường đá, viền đá, cống, cỏ, đất. Chỗ có vật được xoá và lấp bằng texture cùng loại (cỏ/đất/đá từ bộ tile của bạn); mép nền loang lổ hoà vào cỏ.
- Thêm vật như ảnh: hàng rào, thùng gỗ, thùng phi, bao tải, cây, giá treo áo, bảng đen, gà vàng.
- Nhánh đá kéo dài tới mép chợ (Bắc 330, Nam 200, Đông/Tây 420 px); biển tên làng, nhà làng không đặt trong khu chợ.
- Chân dung UI lấy mặt Kael từ sheet nhân vật (assets/source/kael_sheet.png).
- Ranh giới giữa hai vùng đất (cỏ / đất tối...): uốn lượn lớn + dải chuyển ~100px pha màu và loang theo khóm; vật liệu đường cũng chuyển dần.

## v0.40 — Chợ y như ảnh mẫu, UI như ảnh mẫu, mini map

- Nhà, sạp, đài phun nước, xe ngựa, dân, lính, gà được cắt thẳng từ ảnh mẫu chợ của người dùng (tools/cut_market_ref.py, GrabCut + thu nhỏ theo tỉ lệ Kael) và xếp đúng vị trí như trong ảnh (scripts/market_layout.gd, gốc = tâm đài nước).
- Khu chợ: vòng đá quanh đài nước + 4 nhánh đá Bắc/Nam/Đông/Tây; đường cũ cắt ở mép chợ và nối vào đầu nhánh gần nhất (tools/gen_world.py).
- Dân chợ (scripts/ref_npc.gd): thở khi đứng, nhún bước khi đi, về nhà ban đêm; gà chạy lăng xăng và mổ thóc. Sạp: F để mua hàng. Ghế: F để ngồi.
- UI theo ảnh mẫu: chân dung Kael, thanh HP/ST có số, Pha Lê/Tro dưới chân dung, đồng hồ bỏ túi góc phải trên (kim chạy theo giờ thật), 4 ô kỹ năng Q/E/SPACE/L góc phải dưới (tools/gen_ui_ref.py).
- Mini map tròn góc trái dưới có tên vùng (scripts/ui_minimap.gd, ảnh từ tools/gen_minimap.py).
- Đường núi dùng sỏi dăm từ bộ tile mở rộng (assets/source/tiles_ext_v3.png, hàng 9 của atlas).

## v0.39 — Chợ theo ảnh mẫu, texture từ tile sheet, vật thể tương tác

- Chợ ở ngã đường gần làng/trấn: đài phun nước giữa quảng trường (F uống nước: +20 HP, đầy thể lực), 5 loại sạp theo chủ đề có biển tên (Nông sản, Vũ khí & Giáp, Dược liệu, Cá & Thực phẩm, Vải & Trang bị), cờ dây ở lối vào, ghế, đèn, dân đi dạo và lính gác.
- Bụi cỏ chém được (kiếm hoặc sóng kiếm): lá văng tung tóe rồi biến mất (scripts/breakable.gd, layer BREAKABLE).
- Ghế: F để ngồi, hồi thể lực nhanh và một ít máu; di chuyển/đánh để đứng dậy (scripts/bench.gd, player.sit_on).
- Giếng làng: F uống nước (+15 HP).
- Nền cỏ, đường đất và đường đá lấy từ tile sheet của người dùng (assets/source/tiles_ground_v2.png), ghép bằng image quilting (tools/gen_ref_textures.py) để không lặp; chỗ giao 2 vật liệu có cỏ lấn và đất rải lẫn.
- Autotest kiểm tra thêm chém bụi và ngồi ghế.

## v0.38 — Người bán đứng sau quầy
- tools/gen_stall_layers.py tách sạp thành stall_front.png (mái nâng 14px, quầy) và stall_back.png (vách trong). _market_stall vẽ 3 lớp: vách -> người bán -> quầy.

### v0.42
- Thành Phố Cảng Aethelport dựng theo ảnh concept (assets/source/city_ref_aethelport.png): nền phố cắt từ ảnh (tools/cut_city_ref.py → assets/env/cref, scripts/city_layout.gd), nhà/tường/nước có va chạm (COLLIDE), sạp Sách & Bản đồ / Cá / Vải mở cửa hàng, người dân, lính, chó mèo, hải âu.
- Phần thành phố ngoài vùng ảnh vẫn dùng nhà tạo sẵn; người dân trong ảnh là sprite 1 khung.
- Chợ: hai ngôi nhà bị ảnh cắt mất mái đã được vẽ bù phần mái (roof_fix trong tools/cut_market_ref.py).

### v0.43
- Mái nhà bị mép ảnh cắt được vẽ lại theo kiểu nhà đầu hồi trong bộ nhà gốc (gable_fix trong tools/cut_market_ref.py): hai bờ gỗ chụm thành đỉnh, mái hai bên dựng thành chữ V tới nóc, có sống nóc; ống khói kéo thẳng lên.
- Aethelport: nhà trọ, tiệm thuốc, sở chỉ huy ở hàng trên là sprite riêng có mái hoàn chỉnh (thanh HP của ảnh trên mái nhà trọ đã được xoá).
- Phần thành phố ngoài ảnh dùng nhà phố cắt từ ảnh (th_xanh, th_do, th_ren, th_phai) cùng tỉ lệ, thay cho nhà làng cỡ lớn.
- Nhãn [F] kiểu ảnh mẫu: khung tối bo góc + ô phím; với người hiện "Nói chuyện".
- Test nhãn: --worldshots --roads --city --prompt → tests/shots/wprompt.png

### v0.44
- Aethelport phóng to: nhà và nền phố cắt ở tỉ lệ 0.40 (cửa cao ~1.4 lần Kael); người/thú vẫn 0.28 (KIND_SC trong tools/cut_market_ref.py).
- Mái: nhà trọ là mái chóp cao có sống nóc; sở chỉ huy là toà thành, khối đá giữa được xây tiếp thành tháp có răng cưa; tiệm thuốc mái đầu hồi.
- Cảng thông biển: HARBORS trong tools/world_def.py khoét mặt nước từ bến trong ảnh ra biển phía nam (chạy lại tools/gen_world.py).
- Nhãn [F]: nền xám than, phím viền trắng, chữ đậm như ảnh mẫu.

### v0.45
- Nhà bị mép ảnh cắt (mép trái, mép phải, góc trên phải) được đè bằng bản sao căn nhà nguyên vẹn có trong ảnh (COPIES trong tools/cut_city_ref.py).
- Thuyền buồm: cắt bằng đa giác (thân, buồm, cột, sào), mũi thuyền bị cắt được vẽ bù đối xứng qua cột buồm.
- Va chạm mặt nước tự động từ màu nước của nền phố (WATER_COLLIDE, ô 6px); bến tàu vẫn đi được.
- Sở chỉ huy: khối lấy thêm tới chân lính gác. Chữ nhãn [F] cân giữa.
