# Bản three.js

Khúc dạo đầu và Chương 1 chạy trên web bằng three.js, ảnh và âm thanh nằm trong `public/assets/`.

- Chạy thử: `npm install` rồi `npm run dev`, mở địa chỉ Vite in ra.
- Dựng bản web: `npm run build` (ra `dist/`). Khi gộp vào main, GitHub Pages đưa bản này lên `/three/`; địa chỉ gốc tự chuyển vào đó.
- Xem thử `dist/`: dùng một máy chủ tĩnh đơn giản, ví dụ `python3 -m http.server` trong `dist/`. `vite preview` tự giải nén `world.bin.gz` nên game không đọc được.
- Tham số URL khi thử: `?scene=prologue|chapter1|woods`, `?dpr=1`, `?resume` (tiếp tục bản lưu).

## Phím
WASD đi, Shift chạy (tốn thể lực), F tương tác, J hoặc chuột trái chém, Q kiếm khí, E bùa trói, Space né, L hoặc chuột phải đỡ, 1–4 dùng đồ, N tới đêm, T tới mốc giờ kế tiếp, Esc/M/C mở menu. Kael tự tra kiếm khi chạy (Shift) mà đã 1,2 giây không đánh, đỡ hay trúng đòn, hoặc khi đứng yên 5 giây (`SHEATHE_AFTER`, `SHEATHE_IDLE` trong `src/ch1/peacehaven.js`).
Thời gian chờ giữa hai lần lướt và mức tốn thể lực khi chạy chỉnh ở `src/engine/stamina.js`.

### Tay cầm
Cắm tay cầm (Xbox, PlayStation, Switch Pro hay loại nào trình duyệt nhận là "standard") rồi bấm một nút là dùng được; chạm phím hay chuột thì trở về bàn phím.

| Nút (tên theo Xbox) | Lúc chơi | Trong bảng |
|---|---|---|
| Cần trái, mũi tên | đi; mũi tên là bình thuốc ▲1 ►2 ▼3 ◄4 | chọn, dời bản đồ |
| Cần phải | ngắm Q, E, pháo tàu, mưa tên (để yên thì theo hướng mặt) | dời bản đồ |
| A / B | tương tác / lướt, nhảy ngựa | chọn / quay lại |
| X / Y | chém, bắn pháo / gọi ngựa, tù và ở trận cầu | |
| LB, RB, RT | đỡ, kiếm khí, bùa trói | LB, RB: đổi mục |
| LT, bấm cần trái | chạy | LT, RT: phóng bản đồ |
| Menu / View | menu / nhật ký (giữ View: chờ tới đêm, phím N) | đóng |
| Bấm cần phải | cất kiếm | |

- `src/engine/gamepad.js`: mỗi nút phát ra một phím giả nên bảng mới chỉ cần nghe phím là chạy với tay cầm. Bộ nút theo tình huống ở `MAPS`, cảnh khai tình huống bằng `padMode()`. Hướng đi đọc `pad.move` (đã có sẵn trong `KaelDiagonal.input_axis()` và `game.axis()`), hướng ngắm đọc `pad.aim`.
- `src/engine/padLabels.js`: lời nhắc trong mã cứ viết theo phím ("F: mở", "Bấm T để…"), lúc cầm tay cầm thì tự đổi sang tên nút. Chữ vẽ trên canvas phải gọi `keyText()`.
- Chưa dùng được bằng tay cầm: chế độ xây dựng (F2). Trình duyệt chỉ cho phát tiếng và mở toàn màn hình sau khi bấm chuột hoặc phím một lần.

### Bản di động
Cùng một địa chỉ: máy không có chuột (điện thoại, máy tính bảng) thì game tự bật nút cảm ứng; PC không dựng nút nào. Thử trên PC bằng `?mobile`, tắt hẳn bằng `?pc`.

- Nửa trái màn hình: đặt ngón tay vào đâu thì cần điều khiển mọc ở đó, đẩy quá vành thì chạy. Kéo nút kiếm khí, bùa, tù và, pháo tàu để ngắm, thả tay thì ra đòn. Chạm ô thuốc để dùng, chạm bản đồ tròn, dòng nhiệm vụ, đồng hồ thay cho M, C, N. Trong bảng: vuốt dọc để chọn, chụm hai ngón để phóng bản đồ.
- `src/engine/touch.js`: nút gõ thay phím như tay cầm. Bộ nút theo tình huống ở `SETS`, cảnh khai tình huống bằng `touchMode()` (không có thì dùng `padMode()`). Mọi CSS riêng nằm dưới `html.mob` nên không đụng tới PC. Lời nhắc phím đổi theo `TOUCH` trong `padLabels.js`.
- `src/engine/quality.js`: chế độ Tự động đo tốc độ thật, chậm hơn 38 hình một giây thì giảm độ nét từng nấc. Để nhẹ bộ nhớ, bản di động chỉ dựng thành phố khi Kael còn cách chừng 240 m (`AHEAD` trong `map/townsite.js`) và bỏ bản sao ảnh lớn sau khi nạp lên card đồ hoạ (`slimTex`).
- `public/app.webmanifest`: thêm vào màn hình chính thì mở toàn màn hình, nằm ngang. Chưa có chế độ xây dựng (F2) trên di động.

## Cấu trúc
- `src/scenes/prologue.js`: Khúc dạo đầu. `src/scenes/chapter1.js`: khung cảnh, ánh sáng và phím của Chương 1.
- `src/ch1/`: logic Chương 1, chuyển từ `scripts/hd2d/*.gd` và giữ nguyên tên hàm, tên biến để đối chiếu với bản Godot.
  - `host.js` nối logic với three.js; `skills.js` là Q/E (bắn về phía con chuột, chưa động tới chuột thì theo hướng Kael nhìn); `hud.js`, `gameMenu.js` là giao diện; `witherView.js` là rừng héo dần.
- `src/gd/`: lớp nền nhỏ mô phỏng Godot (Node, Signal, Tween, Vector3, Sprite3D…) để logic trên chạy được.
- `src/bake.js`, `src/physics.js`: đọc thế giới đã "nướng" từ Godot và va chạm.

## Thế giới nướng sẵn
`public/bake/` là hình khối, vật liệu, đèn, va chạm và ảnh chụp trạng thái logic lúc mới chơi của làng Peacehaven và rừng Chương 1, trước đây xuất ra từ bản Godot (`tests/bake_world.gd`, commit `f0b0e58`). Bản Godot đã bỏ, nên đây là bản gốc duy nhất: sửa bản đồ thì dùng F2, sửa vật có sẵn thì viết trong `src/` (`bake.js`, `map/village.js`).

Bản đang có được nướng kèm hai sửa đổi của PR 16 (`village_levels.gd`, `woods_big.gd`): nhảy xuống được từ mép tầng làng, vá lỗ thủng lộ nước suối.

## Chưa chuyển
Từ Chương 5 trở đi.

## Cầu cũ, bờ biển của Bến Thuyền Gió
- Cầu gỗ nướng sẵn trong rừng (`deck_walk`) giữ mặt đi được dù lòng sông dưới nó đã đào lại (`WorldMap.span`).
- Bến Thuyền Gió dời khỏi chỗ mặc định thì bờ do `shorefit.js` khoét; chỗ khoét cụt vào đất liền được nắn thành bãi cát (`softRim`). Đồ, người trên bãi đứng theo mặt cát thật, chỗ đã thành nước thì bỏ (`TownSite.beach`).

## Tải nhanh
- `npm run build` nén thêm sau khi dựng (`vite.config.js`): `tools/pack-map.mjs` trải sẵn mọi cảnh lên `ch1.json` rồi ghi `map/ch1.bin.gz` (game chỉ đọc file này; hỏng thì mới đọc `ch1.json`); `tools/slim.mjs` chuyển ảnh PNG sang WebP không mất nét, giữ nguyên tên `.png`. Cứ sửa `ch1.json` và ảnh PNG như thường.
- Bấm Lưu trong F2, có khoá GitHub thì `src/map/publish.js` ghi thẳng bản đồ vào `main` thành `public/map/ch1.json.gz` (thay cho `ch1.json`), rồi trang tự dựng lại. Có `ch1.json.gz` thì muốn sửa bằng mã phải `gunzip` nó ra `ch1.json` trước (xoá file nén), hai file cùng có mặt thì lúc dựng báo lỗi. F2 thấy bản trên web đã đổi từ nơi khác thì hỏi trước khi ghi đè. Khoá chỉ nằm trong localStorage của trình duyệt người làm game.
- Các bước trải cảnh, hợp nhất bản đồ cũ nằm ở `src/map/settle.js`. Thêm bước mới thì thêm cờ vào `DONE`, để bản nháp cũ cũng chạy qua một lần.
- 5 thành phố dựng ngầm khi đã vào game (`Towns` trong `src/map/townsite.js`), mặt bằng tính ở `planWorker.js`. `towns.list` chỉ có nơi đã dựng xong, `towns.all` là đủ cả 5. Người chơi tới sát nơi chưa xong thì màn hình che lại chờ; F2 chờ đủ cả 5.
- Bản đồ phím M chụp từng ô trong lúc chơi (`src/map/chart.js`), chụp xong cất trong IndexedDB để lần sau lấy ra ngay.
- Đất ở xa (`Terrain.haze`) cũng tô dần. Chỗ nào cho máy quay nhìn rất xa thì gọi `terrain.clearHaze()` trước.

## Cao thấp của mặt đất

- Cả lục địa lên xuống theo tầng đồi (`TIER` = 1,4 m): thấp ở bờ biển, cao dần vào trong và về dãy núi. Một bậc lớn của đất (`TALL`) bằng 3 tầng đồi. Đất trong một khu nằm phẳng, cả một vùng lớn thường chung một cốt; đổi cốt bằng khấc. Thành phố, xóm, ruộng nằm trọn trên một mặt bằng, đồng cỏ của đàn ngựa rộng và nghiêng thoải.
- Đồi quây khu (`src/map/rings.js`): `layout()` chia đất thành khu theo đường, đồng cỏ, xóm, hang ổ, trại quái; `belts()` đắp dải đồi trên ranh giới các khu, chừa khe giữa hai đồi (`gates` trên đường cái, `lanes` ở chỗ khác), bịt khe ngoài ý muốn và lấp hốc kín. Muốn chặn đường thì chặn ở khe. Khu nào cũng có ít nhất một lối vào.
- Khấc giữa hai cốt (`src/map/ledges.js`): mỗi tầng là một vách đứng riêng, giữa hai vách là thềm cỏ rộng hẹp khác nhau, mép bo tròn từng múi. `room()` đo chỗ trống hai bên mép: trống thì thềm trải tới `WIDE`, sát nhà, đường, nước hay mép khác thì khép lại tới `TIGHT`. Chỉ chỗ đường cái, lối tắt, khe vào khu cắt qua mới vát thành dốc (`RAMP`), thềm hai bên thấp dần rồi tan vào dốc. Bờ sông xuôi dốc, đầu cầu, đường đua, đồng cỏ ngựa vẫn đổi êm. Kiểu vách do số `E` của `relief` quyết định: 0,07 là vách đổ liền một mạch (mỏm ngắm cảnh), 0,5 là dốc, từ 1 trở lên là khấc chia tầng (thềm càng rộng E càng lớn); công thức nằm ở cả `relief.js` (`rise`) lẫn `bend.js`, sửa thì sửa hai nơi. Khấc cắt rời mảng đất nào thì `plan()` nặn lại, mở thêm dốc ở đó (`breach` của `belts()`).
- Thung lũng Sylvalen (`src/map/vale.js`): lòng thung bằng mặt biển, quanh phố là đồi leo từng tầng lên hai cốt, núi đá và cổ thụ, thông cao. Ba lối ra: đông, nam, bắc. Ba con suối (`src/sylvalen/streams.js`) do `rivers.js` đào trên bản đồ; mặt đất của phố để hở dọc suối (`G.nước`), lối đi cắt qua thì `plan.js` bắc cầu ván (`G.sàn`). Chỉ nặn khi thành phố còn đứng ở chỗ mặc định.
- Mặt bằng cốt 1, 2, 3 (`src/map/terraces.js`): `highland.js` nâng cả khu, cả xóm, cả thành phố lên 1, 2 hay 3 tầng so với đất quanh nó. Mép là khấc, chỗ nào đường cái, lối tắt hay khe vào khu cắt qua mép thì thành dốc đi bộ. Mép tránh nhà và vật cứng, xóm chưa có đường thì tự mở một dốc. Đứng nguyên: cảng Aethelport, làng nhà sàn, làng Bình Yên, đồng cỏ ngựa, trường đua, mỏm ngắm cảnh. Muốn nhiều hay ít khu cao hơn thì chỉnh `SHARE`, `LIVED`, `MOST`.
- Luật chơi vẫn tính trên mặt phẳng: độ cao chỉ cộng vào lúc vẽ, trong shader (`src/engine/bend.js`), và cộng vào `Vector3.project`, nên nhãn, dấu trên đầu người đặt như cũ. Muốn biết độ cao thật thì gọi `relief.h(x, z)`; `relief.slope`, `relief.grade`, `relief.steep` cho độ dốc và chỗ không đi qua được (`src/map/relief.js`).
- `src/map/highland.js` nặn đất và gọi `rings.js` đúng một lần (cờ `cao: 2` trong `settle.js`): đọc biển, sông, đường, thành phố, cầu, trường đua rồi chọn bậc cho từng khu. Bản đồ kèm game được nặn sẵn lúc `npm run build`; bản nháp trong F2 nặn khi mở lần đầu rồi cất lại. Bản nháp nặn theo cách cũ (`cao: 1`) được nặn lại: đồi tự đắp và mỏm ngắm cảnh giữ nguyên, nét cọ "Cao độ" thì mất. Sửa cách nặn thì tăng `LIFT` trong `worldMap.js`.
- Dữ liệu nằm ở khoá JSON `relief`, lưới 4 m. Mỗi nút có bậc `F`, độ gắt của sườn `E` và hai phần bù cho bậc chẵn, bậc lẻ; `keep()` đặt một nút về đúng độ cao cần có mà không làm gồ chỗ bên cạnh.
- Lối leo là vật thường của F2: `xây:bậc đá`, `xây:đường dốc` (`src/map/climb.js`). Đặt lên vách thì vách tự khoét vừa khít; dời đi thì vách liền lại.
- Các mỏm ngắm cảnh (`src/map/summits.js`): mỗi mỏm có một việc để lên, chẳng hạn mở khoá các biển gỗ dịch chuyển nhìn thấy từ trên đó, hay lấy đồ. Hải đăng Chương 2 (`xây:hải đăng lớn`, cao 24 m) đứng trên vách sát biển; cổng, bệ đá, người quanh chân tháp lùi ra theo `Chapter2.wide`. Không nhiệm vụ nào bắt phải leo mỏm.
- F2, tab "Cao độ" (`src/editor/heightTab.js`): nâng, hạ, san bằng, dựng vách, làm thoải, tính theo tầng.
- Máy quay ngẩng lên khi có vách ngay phía nam Kael (`Chapter1.rise`). Vách quay lưng về máy quay thì vẽ như cỏ (`bend_away`). Vách đứng của đất có ở các mỏm ngắm cảnh và mọi khấc.
- Nền thành phố (`src/map/footing.js`): trong tường thì san về một cốt, ngoài tường vuốt êm 14 m. Chỉ tính lúc trải độ cao (`relief.plates`), bản đồ lưu không đổi, dời phố đi thì đất cũ trở lại. Thêm thành phố mới vào `PLANS` là tự có nền.
- Tấm phẳng lớn phải chia nhỏ mới uốn theo đất: lưới độ cao 2 m, chỗ có khấc thì 0,5 m (`relief.bent`). Ô to hơn thì đất bên dưới chui lên, hoặc góc tấm bị kéo theo đồi ở xa. Kael trong nhà thì `relief.on` tắt: thứ tính một lần rồi giữ lại phải hỏi `relief.f`.
- Vật mới: vật cứng được nâng nguyên khối theo chỗ đặt, còn tấm trải (đường, rào, bóng) uốn theo đất. Thử vật mới trên một sườn dốc trước khi dùng rộng.

### Chi tiết trên đồi, vách
- Đồ bám vách (`src/map/crags.js`): dây leo, rễ, rêu rủ từ mép; đá nhô, thông lùn, nấm, tổ chim, tinh thể, hang nhỏ mọc từ mặt vách; bụi và đá ở chân, ở mép. Có trên cả đồi đắp lẫn vách cao nguyên. Như lớp hoa cỏ, nó không ghi vào bản đồ mà tự mọc theo hình vách, nên đắp đồi hay sửa cao độ trong F2 thì mọc lại theo. Hình vẽ bằng `tools/gen_cliff.py`.
- Cảnh trên đồi (`src/map/knolls.js`, cờ `doi` trong `settle.js`): mỗi đỉnh đồi một cảnh trong `TOPS` (tháp canh, trại thợ săn, vòng đá, gốc anh đào…), cây trên thềm, đá tảng dưới chân đồi và chân vách. Đặt một lần vào chỗ trống, chừa đường, nước, chỗ ra quái, lối leo và thành phố; sau đó là vật bình thường của F2.

## Lửa, khói, sương, vật bay trong không khí

- `src/engine/air.js`: ngọn lửa, tia lửa, khói lửa trại, khói ống khói, bụi nước chân thác. Vẽ hết bằng shader và nằm ngay trong hình của vật: hàm dựng vật gọi `k.fire()`, `k.chimney()` hoặc `k.air(kind, x, y, z, s)` là có, kể cả vật do sự kiện dọc đường hay F2 đặt. Thành phố (`src/city/`) có khói lửa riêng trong `city/fx.js`.
- `src/map/ambience.js`: những thứ quanh Kael. Sương theo giờ (`mistAt`: đỉnh lúc 5 giờ 30, tối lảng bảng, sau mưa thêm) nhân với chỗ (`damping`: nước, rừng, nghĩa địa; Blackmist có cả ban ngày); đom đóm đêm, lá rơi trong rừng, bươm bướm ban ngày; vòng nước và cá quẫy; bụi chân khi chạy trên đất khô. Gió, mưa lấy từ `weather.js`.
- Sương loãng đi quanh Kael để không che nhân vật, và tắt trong F2. Lúc chụp bản đồ (`uChart`) thì mọi thứ này ẩn.

## Câu đố thắp nến (Hầm Mộ Tầng Một)

- `CANDLE_ORDER` trong `src/ch1/mainQuest.js`: Đông, Nam, Tây, Bắc. Manh mối duy nhất là chữ khắc trên bệ đá: Kael không giải hộ, giá nến không ghi phương hướng, thắp đủ bốn ngọn mới biết đúng sai.
- Thắp sai thì bị phạt theo bảng `WRATH`, nặng dần theo số lần sai (`f1_wrong` trong bản lưu): mất máu và xác sống chui lên, hạ hết chúng mới thắp lại được. Cạn máu thì ngất, tỉnh lại trên nhà thờ, mất 20% vàng (`DOWN_GOLD`).

## Chế độ xây dựng (F2)

- Mở bằng F2 khi đang ở ngoài trời, F2 ở màn hình đầu, hoặc `?scene=chapter1&edit`. Mã ở `src/editor/` (giao diện) và `src/map/` (vật thể, địa hình, quái, lưu).
- Bản đồ là JSON: bản nháp nằm trong IndexedDB `tdbm`/`map`, chia mảnh để mỗi lần lưu chỉ ghi phần vừa đổi (`src/map/draft.js`; sửa đất, đồi, cao độ phải đi qua `Verts.set`, `Mesa.put`, `relief.bake` thì mảnh đó mới được lưu). Bản nháp cũ là một chuỗi liền, trong IndexedDB hay localStorage `tdbm_map_ch1`, vẫn đọc được, bản đi kèm game là `public/map/ch1.json`. File người dùng tải về chép đè vào đó là thành bản đồ chung.
- Vật có sẵn được gọi bằng vị trí (`vùng|x|y|z|số mảnh`), không theo tên nút, vì tên đổi mỗi lần nướng lại. Danh mục đặt được: `src/editor/catalog.js`.
- Đồi là từng mảng cỏ phẳng, vách đứng, cao 1,4 m mỗi tầng (bằng một thềm làng), tối đa 6 tầng: `src/map/mesa.js`, lưu ở khoá `mesa`, và khoá `hills` (theo từng đoạn thẳng, gọn hơn) khi đóng gói. Đồi dựng theo ô 48 m: gần Kael dựng kỹ, ở xa dựng thô, xa nữa thì bỏ (`stream`); chụp bản đồ thì chờ `ready()`. Số tầng chọn bằng thanh "Đồi cao" (mặc định 1); tô lên đồi có sẵn thì đồi đổi về đúng số tầng đó. Suối, hồ và chất liệu mặt đất nằm ở `src/map/terrain.js`.
- Suối, hồ: mỗi đỉnh nước có mực nước riêng (thanh "Nước thấp hơn bờ"). Nét suối mới gần nước có sẵn thì dốc dần về mực nước đó; cọ "Nâng hạ mực nước" chỉnh và cọ "Xoá sông" lấp được cả suối nướng sẵn. Lòng suối nướng sẵn đọc từ lưới `stream_water` và `ravine_ledges`.
- Xoá sông: `src/map/banks.js` lấp luôn các bậc bờ của khúc suối có sẵn đã bị lấp, và nặn mượt bờ nếu sông mới đào đè lên. Chạy khi buông cọ "Xoá sông", và một lần với bản lưu cũ (cờ `m` < 3 trong `terrain`).
- Tô mặt đất: mỗi đỉnh lưu độ phủ 0..1 của từng chất liệu theo khoảng cách tới mép cọ, nên mép cong mượt; ô chỉ tô thì phủ lên nền gốc. "Đường đất" dùng đúng ảnh và toạ độ của đường trong làng nên chạm nhau là liền.
- Núi đá: `src/map/peaks.js`, lưu ở khoá `peaks` dưới dạng danh sách nét (x, z, bán kính, độ cao, đất gốc); nét có độ cao 0 là xoá.
- Bản đồ đi từ nam lên bắc: `src/engine/mirror.js` cho khung hình soi gương trái phải, nên trong mã x nhỏ là phía ĐÔNG (bên phải màn hình), z nhỏ là phía bắc. Quanh làng và rừng Chương 1 giữ toạ độ cũ; phần đất phía nam cũ đã lật lên bắc trong `public/map/ch1.json`. `src/map/village.js` đổi chỗ nghĩa trang với hai tiệm trong làng. Các dòng dưới viết theo hướng của bản đồ cũ.
- Đất mở rộng: `src/map/frontier.js` (nền cỏ, cây, biển; khung đất là `LAND`): Dãy Photonic ở bắc, sông đổ từ núi về suối làng, Dawnlight ở phía bắc chếch tây, Sylvalen thẳng lên bắc, Bến Thuyền Gió ở bờ đông. Núi, sông, đường, cầu nằm trong `public/map/ch1.json`: bản đồ người chơi xây trong F2, lưu nén theo đoạn (`src/map/pack.js`).
- Đồi có sẵn sửa được bằng cọ "Đắp mảng đồi", "Bỏ một tầng": cọ chạm vào thì khối cũ được đọc thành lưới mảng đồi (`WorldMap.hillGrid()`, làm tròn theo tầng 1,4 m), cây trên đồi thành vật rời.
- Thác nước: `src/map/falls.js`. Mã vật `thác:rộng|t,y;…` chứa luôn hình dòng nước, tính theo vách tại chỗ trỏ (đồi, núi, bờ sông cao); chân thác khô thì khơi thêm một vũng nước. "Đồi có thác" (`núi:ref`) là đồi có sẵn kèm thác từng tầng.
- Dời vật có sẵn: kéo chuột, nút "Dời" (G) hoặc phím mũi tên. Hàng rào, đồi cũ, thác trong rừng nằm rời từng mảnh trong bản nướng, `Prefabs.bundle()` gom lại để đi nguyên khối; cây trên đồi đi theo đồi (`ref~i,j` là các cây đã bỏ).
- Nhà thị trấn, tường gỗ cao, cầu ngắn: `src/map/town.js` dựng bằng mã (mã vật `xây:tên`), ảnh vân vẽ bằng canvas trong `src/map/townTex.js`. Tường hít đầu như hàng rào; cầu (`bridge`) đặt trên nước thì nằm ngang mép bờ.
- Bến cảng, thành đá, nông trại, chợ, quảng trường, phế tích, trại lính: `src/map/props.js` (lớp `Props` nối dài `Kit` của town.js). Thêm vật: viết một hàm, ghi tên vào `BUILD`, thêm dòng vào `src/editor/catalog.js`. `k.float` cho vật nổi theo mực nước, `k.spin` cho phần tự quay, `furled()` cho thuyền đậu cảng cuộn buồm.
- Đất đá lở từ núi: `src/map/slides.js`. Hình dựng sẵn trên mặt phẳng, `drape()` uốn theo sườn mỗi khi đặt vật hay địa hình đổi; `k.pin` giữ từng tảng đá không bị méo.
- Sông hồ của bản đồ lớn: `src/map/courses.js` ghi đường đi của nước, mỗi 8 m một điểm kèm nửa bề rộng, nên sông uốn lượn, chỗ rộng chỗ hẹp (3 tới 19 m), có nhánh đổ vào và vài chỗ tách đôi quanh một đảo. `src/map/rivers.js` vẽ lại một lần cho mỗi bản đồ (khoá `song`), ngay trước khi nặn cao thấp: lấp dòng cũ, đào dòng mới, dời hồ ra chỗ riêng (`LAKES` trong `realm.js`), dọn cây đứng dưới nước. Quy ước: sông không chảy vào hồ, hồ không cần sông.
- Miền tây không có sông. Dọc Sông Đen cũ là Luỹ Đen, dải đồi có một cổng ở con đường sang Đất Quỷ. `RIVERS` và `OLD_LAKES` trong `realm.js` là nét vẽ lần đầu, chỉ còn dùng để đường cái uốn đúng chỗ cũ.
- Bản nháp trong trình duyệt đã nặn cao thấp (`cao: 2`) mà chưa có khoá `song` thì giữ sông cũ và ranh giới cũ, vì đồi và cốt đất của nó bám theo dòng cũ. Muốn có sông mới thì trong F2 trở về bản đồ gốc.
- Cửa sông: `src/map/mouth.js` khơi bãi cát chắn giữa sông và biển, cho nước chỉ chảy xuôi ra biển (khúc thấp hơn biển dâng ngang mặt biển, khúc cao hơn dốc dần xuống), san đáy, gọt bờ và pha hai loại nước. Mặt biển thấp hơn đất `SEA` = 1,2 m (`src/map/sea.js`). Chạy khi buông cọ "Sông, suối" hoặc "Biển có sóng", và một lần với bản lưu cũ (cờ `m` < 2 trong `terrain`, hạ luôn các đỉnh biển cũ).
- Cọ "Hạ thấp núi": nét có `h` âm trong danh sách `peaks`.
- Đất phía nam: `src/map/south.js` (bờ vịnh, rừng Blackmist, tên vùng). Vịnh là đỉnh biển có sẵn (`Terrain.native`), không ghi vào bản đồ trừ chỗ đã sửa. Đường và Bến Cảng nằm trong `public/map/ch1.json` (version 3); bản nháp cũ được `widen()` ghép thêm phần này.
- `src/map/barriers.js`: vật chắn đường (đá tảng, sạt lở, hố sụp, cây đổ), nhập vào bảng `BUILD` của `props.js`. Khối va chạm cao 3 m để người chơi không trèo qua.
- `src/map/stilts.js`: làng chài nhà sàn (33 vật trong nhóm "Làng chài nhà sàn"). Sàn khai báo mặt đứng bằng `k.floor(x, z, w, d, y)`; đồ đặt trong F2 rơi đúng lên mặt đó và lên xuống theo sàn.
- Cọ vẽ cây (tab "Vẽ cây"): `src/editor/treeBrush.js` rải cây thưa đều theo độ dày, chừa nước, vách, đường đã tô, nhà; xoá được cả cây có sẵn. Cây, đá đặt thêm vẽ gộp bằng InstancedMesh trong `src/map/grove.js`.
- Chém bụi, cỏ: `src/map/mow.js` cắt cây quanh nhát kiếm và sóng kiếm Q rồi cho lá văng (hình lá vẽ tay trong `src/map/leafArt.js`). Cây mọc lại sau 3 phút khi Kael ở xa hơn 25 m; mở F2 thì hiện lại hết, không ghi vào bản đồ.
- Xương: `src/map/bones.js` thay hộp trắng của bản nướng (hang sói, hầm mộ tầng hai) bằng sọ, lồng ngực, đốt sống, hàm, xương ống; giữ nguyên tâm và đáy nên bản đồ đã lưu vẫn khớp.
- Chất liệu tô mặt đất: `SOILS` trong `src/map/terrain.js` (cỏ, đường đất, đá lát, cát, đá núi, sỏi, bùn, lá rụng, tuyết), ảnh lát sinh từ `tools/gen_ground.py` (công cụ Godot cũ, xem README ngoài cùng). Thêm loại mới thì nối vào cuối, nhiều nhất 10.
- Biển: `src/map/sea.js` lo bãi cát, đáy thoải và sóng cho biển phía tây lẫn cọ "Biển có sóng" của F2. Đỉnh lưới biển lưu thêm khoảng cách tới bờ `q` (hàng nghìn của cột mực nước trong JSON); vẽ biển chạm mép tây thì hai bên tự nối liền.
- Chỗ câu cá: `src/ch1/water.js`. Nhãn F chỉ hiện khi Kael đứng cách mép nước nhìn thấy được không quá 1,2 m, nước thấp hơn chân không quá 3,3 m, và không có tường, rào, cây hay vách chắn đường vung cần.
- Câu cá: `src/ch1/fishData.js` là bảng 80 loài và 4 món rác (chỗ câu, giờ, độ hiếm, giá, cỡ, và trời: `SUN` chỉ khi nắng, `RAIN` chỉ khi mưa), hàm `odds()` tính tỉ lệ cắn câu; `Water.kind()` nhận ra sông, thượng nguồn, cửa sông, biển. Hình: `tools/gen_fish.py` (bút vẽ ở `tools/fish_pen.py`) vẽ ra `assets/hd2d/fish/fish.png`, thứ tự ô phải trùng thứ tự bảng. Lúc đang kéo, mọi món (kể cả rác) hiện chung một bóng cá để không lộ món gì đang cắn câu, kéo lên rồi mới biết. Sổ cá nằm trong menu game, số liệu lưu ở nhóm `ch01_side` (`bag_`, `all_`, `max_`). Kiểu quẫy riêng của từng loài: bảng `MOVES` trong `src/ch1/fishMotion.js`. Cảnh Kael cầm cần, giật cá lên rồi đỡ bằng hai tay: `src/ch1/catchScene.js`.
- Bản đồ thế giới (phím M) phóng bằng lăn chuột tới mức thấy 120 m, luôn lấy chỗ Kael đứng làm tâm; kéo chuột hoặc WASD để dời, dời rồi thì phóng quanh chỗ đang xem (`zoomBy`, `mapMouse` trong `src/ch1/gameMenu.js`). Đứng yên một chút thì `detailStep()` trong `src/map/chart.js` chụp nét đúng chỗ đang xem đè lên tấm chung, `drawRoads()` tô đường đi cùng màu lối mòn trong làng, đọc từ lớp đất đã tô (có cả đường tự vẽ bằng F2). Tên nơi có ba mức (`CHART.labels`): thành phố, rồi xóm và hang ổ, rồi nhà trong làng (`NOOKS`), khu phố, đỉnh mỏm khi phóng gần.
- Dòng nhiệm vụ ở góc phải: `src/ch1/questLog.js` gom mọi nhiệm vụ đã nhận, ghi rõ chính hay phụ; người chơi chọn trong Nhật ký (C) việc nào hiện ở góc (khoá lưu `tracked_quest`), nhiệm vụ đã chọn xong thì tự về nhiệm vụ chính. Thêm chuỗi nhiệm vụ mới thì khai báo ở đây.
- Mặt nước phản chiếu: `src/engine/soi.js`. Khung hình trước được chép lại kèm độ sâu (`Echo`), mặt nước dò tia trong khung đó nên soi được Kael, nhân vật, nhà, cây. Shader nước mới thì gọi `wantSoi(m)` và đặt `gSoi` (độ rõ 0..1), `gSoiRough` (độ gợn); đồ dựng bằng mã thì dùng tên chất liệu `nước:#rrggbb`. Vũng nước trong phòng: `puddle()` ở `src/ch2/rooms.js`.
- Thời tiết: `src/map/weather.js` tự đổi giữa trời quang, nhiều mây, mưa, giông khi chơi ngoài trời (mưa và giông khoảng 17% thời gian, bảng `KIND`); ô "Thời tiết" trong F2 để xem thử (không lưu vào bản đồ). Tiếng mưa, sấm tạo bằng WebAudio trong `src/engine/audio.js`.
- Hàng rào ghép nhiều mảnh: mã vật `rào:ref+ref…`, đầu rào tự hít vào đầu rào khác. Xoay: thanh "Góc xoay", các nút xoay, hoặc phím R.

- Xoá biển: cọ "Xoá biển" của F2 lấp cả biển vẽ thêm lẫn vịnh có sẵn ở phía nam rồi trả lại cỏ (`dry()` trong `src/editor/editor.js`). Biển nằm ngoài mép tây bản đồ là cố định.
- **Tìm nhanh** (tab "Chọn"): danh sách "Bay tới" gom đảo, chỗ chặn theo vùng, toán cướp biển, người, trùm, ngựa, đồ nhiệm vụ. Hai nút cạnh đó ẩn hiện vật chặn đường và người.
- **Đảo ngoài khơi** là vật trên bản đồ (mã `đảo:kiểu|bán kính|dẹt|hạt giống`, `src/sea/islands.js`): dời, xoay, đổi cỡ, xoá, thêm như vật khác, hải chiến đọc đúng các vật này. F2 dựng hình dần, đảo gần máy quay trước (`raiseIsle()`); lúc chơi trên bờ thì đảo không nằm trong cảnh.
- **Người, trùm, ngựa, đồ nhiệm vụ, cướp biển, xưởng tàu** khai báo toạ độ trong mã; F2 chỉ dời, không xoá và không thêm. Mỗi hệ thống có `places()` trả về danh sách chỗ, `src/editor/spotMarks.js` vẽ dấu, độ dời lưu ở khoá JSON `spots` (`src/map/spots.js`: `spot(id, x, z)` cho chỗ đã dời). Thêm người hay đồ mới thì đọc toạ độ qua `spot()` và thêm vào `places()`.
- Chưa sửa được trong F2: dân làng Chương 1 đi theo giờ, sự kiện ngẫu nhiên dọc đường, cà rốt, thú trong rừng, vạch tính vòng của trường đua.

## Trấn Dawnlight (trang riêng)

`dawnlight.html` là trấn ngã ba thương lộ, rộng gấp đôi Peacehaven, rào gỗ cao và bốn cổng gỗ, từng giàu nay vắng khách; cũng đứng trong bản đồ lớn (xem trên). Mã nằm ở `src/dawnlight/`:
`plan.js` là mặt bằng, `palisade.js` là rào, tháp canh và cổng, `worn.js` phủ lớp xuống cấp lên mẫu nhà của Aethelport (đuôi ` cũ` là còn người ở, ` hoang` là bỏ không), `buildings.js` là công trình riêng của trấn, `people.js` là dân và lịch giờ, `detail.js` gắn chi tiết nhỏ lên mặt nhà và giữ đồ vật quanh quảng trường. Tượng ở quảng trường tạc bằng mã trong `tools/statues/`; sửa xong chạy `node tools/bake-statues.mjs` để sinh lại `public/map/statues.bin`. Phím M và tham số `?h=` dùng như thành phố cảng.

## Sylvalen, thành phố Elf (trang riêng)

`sylvalen.html` là thành phố của người Elf giữa rừng: nhà khoét trong thân cổ thụ, nhà treo trên cành, cầu dây, vòng cổ thụ bao quanh; cũng đứng trong bản đồ lớn (xem dưới). Mã nằm ở `src/sylvalen/`:

- `plan.js`: quy hoạch (khu, bốn đại lộ uốn cong `NS`, `EW`, lối mòn `TRAILS`, nhà cây rải rác, thềm, bốn cổng, rừng ngoài thành); `sylvalen.js`: tên, lời giới thiệu, chỗ nhảy tới.
- `wood.js` thân, cành, tán, mái lá; `homes.js` nhà ở và tiệm; `great.js` Đại Thụ Mẹ, cung, đền, thư viện; `hedge.js` tường cây và cổng; `bits.js` cầu treo, đèn hoa, sạp; `leafTex.js` vân gỗ và lá.
- `people.js`: lịch sinh hoạt và lời thoại; hình người Elf được vẽ thêm tai nhọn, tóc dài từ hình có sẵn (`elven()` trong `src/city/crowd.js`). `air.js`: lá rơi ban ngày, đom đóm ban đêm.

## Kinh đô Aurelia
- Đứng trong bản đồ lớn ở phía tây Dawnlight (`TOWNS` trong `src/map/towns.js`), kéo cả khối được trong F2. Trang riêng `aurelia.html` vẫn chạy.
- `aurelia.html`, mã ở `src/aurelia/`: `plan.js` (tường 16 cạnh 410 × 472 m, hoàng thành, Học Thành Veritas, phố, đường), `great.js` (công trình lớn), `dress.js` (lấp chỗ trống), `people.js` (dân, lính, lời thoại), `aurelia.js` (tên và khai báo).
- Thành phố Veritas nhập vào đây: Archivum, tháp pháp sư, đài thiên văn, hầm cấm, giảng đường, ký túc xá, nhà in, vườn dược nằm trong vòng tường riêng ở phía đông nam.
- Tượng sư tử ngồi: `guardian()` trong `tools/statues/statues.js`, sửa xong chạy lại `node tools/bake-statues.mjs`.

## Bến Thuyền Gió, làng chài trên biển
- Đứng ở vịnh bờ đông của bản đồ lớn, phía bắc mũi hải đăng. Trang riêng: `bengio.html`.
- Mã ở `src/bengio/`: `plan.js` (bờ biển `SHORE`, sàn tre `DECKS` bốn độ cao, thang, lối ván, chỗ đặt nhà), `models.js` (sàn, nhà tròn mái rơm, sạp, chòi canh, thuyền), `people.js` (dân làng, lịch giờ, lời thoại), `bengio.js` (tên và khai báo). `floor(x, z)` là mặt sàn; trên nước, ngoài mép sàn thì không bước ra được.
- `src/map/shorefit.js` khớp làng với biển: ở chỗ mặc định chỉ rải thêm cát; kéo làng đi nơi khác trong F2 thì khoét vịnh và đắp bãi ngay tại đó. Đất cũ cất trong khoá `under` của làng (`moveBay()` ở `towns.js`) để trả lại khi dời đi tiếp. Thành phố nào đứng trên biển thì khai `bay: true` trong `PLANS`.
- Bản đồ người chơi lưu từ trước chưa có làng thì được thêm khi mở (`newTowns()`).

### Lớp chi tiết thứ hai (cả ba thành phố)

- `src/city/more.js`: mẫu đồ đạc `MORE`, đồ gắn mặt nhà `adorn()`, và `enrich(P, o)` rải chúng sau khi quy hoạch xong (trước nhà, nép tường, mặt đường, trên tường thành), chừa sẵn lối đi và đường tuần tra. Mỗi thành phố khai bộ đồ từng khu trong hàm `more()` của mình; Sylvalen có mẫu riêng ở `src/sylvalen/more.js`.
- `src/city/low.js`: phần lộ ra khi công trình hạ xuống để không che Kael (mái thấp, mặt tường phủ rêu). Vân có tiền tố `thấp:` đi theo mặt cắt, y = 0 là đúng mặt cắt. Nơi có `whole: true` (Bến Thuyền Gió) thì nhà đứng nguyên, căn nào che Kael thì mờ đi như kính mà không lộ ruột (`Batch.glass`).

## Thành phố Cảng Aethelport

Hai trang dùng chung bộ khung: `src/city/site.js` giữ nơi đang mở (kích thước, độ cao, tên), `kit.js` là đồ nghề xếp nhà, lấp chỗ trống, `cast.js` xếp lịch cho dân, `enter.js` mở trang.

`city.html` là thành phố cảng ba lớp tường; cũng đứng trong bản đồ lớn ở góc tây nam (xem dưới). Mã nằm ở `src/city/` và `src/scenes/city.js`:
`plan.js` là mặt bằng (tường, cổng, nhà, cầu cảng, điểm sinh hoạt), `garden.js` trồng cây và xếp đồ lấp chỗ trống, `people.js` là lịch giờ của dân và lính, `nav.js` là tìm đường.
Phím M mở bản đồ: bấm vào để tới chỗ đó, kéo thanh giờ để đổi giờ trong ngày. Tham số xem nhanh: `?at=port|market|slum|palace|bank|red|scholar…&h=20`.

Trên bản đồ lớn (`TOWNS` trong `src/map/towns.js`):
- Chưa có đường nối: người chơi tự tô.
- Bờ tây ở chỗ mặc định nằm trong `COASTLINE` (`src/map/south.js`), trước bến là mép đá (`quay()`). Dời cảng đi thì bờ cát hiện lại (`terrain.docked`), còn chỗ mới được khoét vũng cảng (`shorefit.js`). `src/city/coast.js` giữ số liệu bến và bãi cho cả hai.
- Hào nước khoét thủng mặt đất: `Towns.dig()` đưa các ô cho `Terrain.punch()`.
- Bản đồ rộng khoảng 4 x 2,1 km (`LAND` trong `src/map/frontier.js`). Biển tây: `west(cz)` trong `src/map/south.js` cho biết ở mỗi hàng mảng 8 m thì từ đâu trở ra là biển khơi, tính từ `COASTLINE`; khoá đỉnh lưới ở `src/map/gridkey.js`. Thành phố giữ cỡ cũ, chỉ khoảng cách giãn ra. Vùng quanh làng (`CORE`, x < 200, z > -410) giữ nguyên từng gốc cây.
- Chỉ dựng quanh người chơi (hay chỗ F2 đang nhìn), xem `WorldMap.stream()`: đất đã sửa (`terrain.js`, 208 m), núi (`peaks.js`, 200 m, ngoài đó là lưới thô), cây cỏ (`src/map/wild.js`, ô 48 m sinh theo toạ độ nên lần nào cũng mọc như nhau, mã `wild|ô x|ô z|số`). Ở xa: đường, sông, bờ biển là một tấm ảnh 2 m một điểm (`src/map/overview.js`), rừng là tán phẳng (`Canopy`). Chỗ đất gốc phải nhường lưới ghi theo trang ở `src/map/digmask.js`.
- Bản nháp lưu hồi bản đồ còn rộng 6,4 km (`big: 1`) được `src/map/shrink.js` cắt về khung bây giờ khi nạp: thành phố giữ chỗ, cảng khớp vào bờ biển tây, Aurelia nhích lên bắc, núi sinh lại theo ba vùng khoanh trong `src/map/ranges.js` (sửa `foot` là chân núi, `spines` là sống núi). Bản gốc cất trong IndexedDB, khoá `tdbm_map_ch1_rong`. Bản cũ hơn thì không đọc nữa, cất ở `tdbm_map_ch1_nho`.
- Dời thành phố: `moveTown()` cất mọi thứ dưới chân chỗ mới (đất, biển, sông, đồi, đồ vật) vào `under` của thành phố, nhấc đi thì trả lại; `WorldMap.mend()` nắn lại bãi biển quanh đó.

- Khu phố đan vào nhau theo `SEEDS` trong `plan.js`; thềm cao và bậc thang ở `TERRACES`; hàng hoá, người trên cầu đá ở `port.js`; nhà ổ chuột ở `slum.js`, đặt xô lệch bằng `slum()`.
- Biển khơi phía tây: `src/map/offing.js`. Đỉnh lưới ngoài khơi là đỉnh ảo (`Verts`), chỉ ghi vào bản đồ khi bị sửa, nên cọ địa hình dùng được cả ngoài khơi (đảo, cầu cảng). Đồng bằng phía nam (z 400 tới 940): `plantFar` trong `src/map/south.js`.
- Thành phố trong bản đồ lớn: vị trí ở `src/map/towns.js` (`TOWNS`), khoá `towns` trong JSON. Thêm thành phố: khai ở `TOWNS`, `PLANS` (towns.js) và `KINDS` (townsite.js). `src/map/townsite.js` dựng từng nơi bằng bộ `src/city` ở toạ độ riêng rồi đặt cả nhóm vào chỗ; `physics.js` hỏi nó về mặt đất và va chạm. F2: tab "Chọn", giữ chuột lên thành phố rồi kéo cả khối (`townAt()`, `putTown()` trong `editor.js`); thả ra thì `moveTown()` dọn đất chỗ mới, còn đường và cầu đứng yên để người chơi tự nối. Nút "Dời …" ở tab "Đặt vật" vẫn dùng được.
- Giấy thông hành: bốn cổng Dawnlight có lính chắn lối (`TownSite.guard()`, `papers()` trong `townsite.js`) tới khi Kael có `item_dawnlight_pass`. Lính đổi giấy lấy `item_caelor_letter` (thư của Vua Caelor); chưa có chỗ nhận thư: nhiệm vụ và nhân vật chính làm sau khi xong bản đồ. Chơi thử: F2, tab "Đặt vật", nút "Có giấy thông hành".
- F2 lăn chuột ra xa tới 3000 m (`TOP` trong `editor.js`), thấy cả bản đồ; tầm vẽ, sương và vòm trời giãn theo độ cao.
- Bản đồ trong menu và bản đồ tròn: `src/map/chart.js` chụp từ trên cao thế giới đang chơi, chụp lại khi thoát F2. Bản đồ tròn dùng một mảnh chụp gần nét hơn (`closeUp`), chụp lại khi Kael đi gần tới mép mảnh. Lúc chụp (`uChart`, `wild.flat`): nước một màu phẳng, đất khô dù đang mưa, rừng vẽ bằng tán phẳng, để các ô chụp ở những lúc khác nhau vẫn liền một kiểu; chỉ khi phóng gần mới vẽ cây thật.

## Cuộc sống trên bản đồ lớn
- `src/map/realm.js` là dữ liệu: đường, sông, hồ, đồi, xóm nhà dân (`HAMLETS`), sào huyệt (`LAIRS`), trùm (`BOSSES`), biển gỗ (`WAYS`), người đi đường (`FOLK`). Muốn thêm thì thêm dòng ở đây.
- `src/map/deco.js` rải lớp này lên bản đồ một lần lúc nạp, chỉ ở chỗ người chơi chưa tô gì, rồi ghi `deco: 1` vào JSON; bản đồ đã có khoá đó thì không rải lại.
- Đường khai bằng vài điểm ở `ROADS`, rồi `PATHS` uốn cho quanh co (thẳng lại gần ngã rẽ, cầu, hang ổ). Đường nào vướng núi thì giảm độ lượn ở `CALM`. Mọi nơi khác dùng `PATHS`, `TRACKS`, không dùng `ROADS`.
- `src/map/branches.js` mọc thêm nhánh từ các con đường đó: nhánh cụt dẫn tới trảng đất (có cảnh nhỏ, có khi có quái), nhánh con, vòng lượn quanh gò rồi nhập lại đường; chỗ đã tô, có nước, có vật thì tránh.
- `SCENES` là các cảnh nhỏ (miếu, vườn quả, xe hỏng, phế tích...) deco.js bày dọc đường chừng 40 m một chỗ, giữa đồng chừng 100 m một chỗ.
- `src/map/flora.js`: hoa cỏ, nấm, đá, lau sậy, hoa súng mọc theo từng ô 24 m quanh Kael, không ghi vào bản đồ; hình ở `assets/hd2d/flora.png` (8 x 8 ô, mỗi ô 48 điểm). Chém được như bụi cỏ.
- `WorldMap.gather()` chỉ giữ trong cảnh những vật cách Kael dưới 170 m; chế độ xây dựng và lúc chụp bản đồ thì gắn lại tất cả.
- `src/map/realmLife.js`: biển gỗ (tới gần thì mở khoá, cờ `way_<mã>`; biển trong vùng còn bị chặn thì khoá lại, cả với bản lưu cũ; F để mở bản đồ `src/map/travelMap.js`, chỉ hiện các biển đã mở khoá, bấm vào biển hoặc chọn bằng WASD rồi F là tới), người đi đường, việc nhờ hạ trùm (`bounty_<mã>`). `src/ch1/wildBoss.js`: trùm ngoài đồng, hạ rồi thì cờ `wild_<mã>`, quân canh cùng sào huyệt (khoá `l` của chỗ ra quái) cũng thôi quay lại.
- `src/map/roadEvents.js`: 16 sự kiện dọc đường; đi 110 tới 210 m trên đường thì xảy ra một chuyện. Thử ngay: `__ch1.realm.events.choose = () => 'đoàn buôn'; __ch1.realm.events.walked = 999` rồi đi vài bước trên đường.
- `Wildlife` trong `src/animals.js`: chim, quạ, vịt, sóc, thỏ, nai, bướm mọc ra quanh Kael ngoài đồng, tới gần thì bay hoặc chạy.

## Chương 4, Thị Trấn Quên Tên
Kịch bản: `docs/chapter4/05.Chuong-4.md`. Mã ở `src/ch4/`, chạy trong Trấn Dawnlight trên bản đồ lớn, dùng chung khung của Chương 2 và cách dàn cảnh của Chương 3.
- `quest.js`: các chặng, lựa chọn, dòng mục tiêu, nhật ký, danh sách tên gọi được trong trận cuối. `town.js`: cảnh 1 tới 9. `ending.js`: cây cọc, buổi sáng, dấu trấn, đêm quái vào Xóm Nam. `sides.js`: hai nhiệm vụ phụ. `rooms.js`: sáu phòng. `props.js`: đạo cụ. `clips.js`: cảnh cho trang `?xem`.
- `eater.js`: trận Kẻ Ăn Tên. Giáp kín thì kiếm không ăn; phím T gọi một cái tên, bóng người ấy giằng giáp ra. Gọi hết thì chờ một lúc rồi gọi lại được. Không báo thời gian. Hình trùm ghép từ giáp có sẵn bằng `tools/ch4/art.py`.
- Vùng 5 mở bằng giấy có dấu trấn (`item_dawnlight_seal`). Bản lưu đã đổi thư lấy giấy mà chưa qua Sông Gương thì lùi về bước xin dấu.
- Chữ trên sổ, trên vách, trên cọc vẽ bằng canvas (`written` trong `rooms.js`).
- **Mười chuỗi nhiệm vụ phụ** (`SQ_04_03` tới `SQ_04_12`, kịch bản `docs/chapter4/06.Chuoi-nhiem-vu-phu.md`) ở `src/ch4/chains/`: `west.js` chuỗi 1 tới 5, `east.js` chuỗi 6 tới 10, `kit.js` phần chung, `props.js` đạo cụ, `rooms.js` sáu phòng, `index.js` gom lại (lời đồn, nhật ký, con ngựa đưa thư, trang xem lại). Mỗi chuỗi là một bộ `{steps, ends, cast, things, wilds}`.
  - Luật: trùm, quái, đồ vật luôn có sẵn ngoài đồng (`wilds`, `pick`), làm trước khi nhận việc vẫn tính. Việc đã làm ghi `ch4/có/…`, hỏi lại bằng `has()`, `Wilds.beat()`. Đánh tan một nhóm thì nhóm ấy không ra lại.
  - Trùm là người giữ cỡ người thường, trùm quái được to hơn, không co giãn tỉ lệ người. Mọi nhân vật luôn dùng đúng hình gốc trong `assets/anim8/`, kể cả lúc quỳ, nằm, đánh nhau: người chơi đã bỏ các tờ dáng và tờ đòn đánh vẽ riêng kiểu đầu tròn (2027-01-02), đừng vẽ lại. Dáng trong cảnh phim ở `plainPose` (`src/map/actor.js`), đòn đánh ở `src/ch1/sideEnemy.js`.
  - Đất quanh trấn gồ ghề (`map/relief.js`). Bãi diễn phim ngoài rào phải chọn chỗ phẳng, không thì đất phía trước bị khoét lỗ quanh Kael.
  - Đồ vật của nhiệm vụ không được có trường tên `then`, vì `await` sẽ tưởng nó là Promise.

## Chương 3, Lá Bạc Trong Sương
Theo `docs/chapter3/04.Chuong-3.md`, mở khi xong Chương 2 và vùng 3. Mã ở `src/ch3/`, dựng trên khung của Chương 2 (`Chapter2` nhận bộ người, vật, phòng riêng của từng chương):
- `quest.js`: các bước (`AT`), khoá lưu `ch3/…`, năm lựa chọn (`choose/chose`), `old` đọc lại lựa chọn Chương 1 và 2, `fate()` cộng tất cả thành độ khó của trận cầu.
- `opening.js`: Eiran, Làng Lúa Vàng, cứu nhóm trinh sát. `court.js`: vua Caelor, trại đốn củi, thư viện, hội đồng, sáng hôm sau, lời đồn trong thành. `rooms.js`: Cung Lá Bạc, Thư Viện Rễ Già, Cầu Rễ Bạc (khu riêng ở y −120 và −200).
- `battle.js` (năm đợt, đồng đội, gọi mưa tên bằng phím T, trùm Ghazrak, phép của vua; màn hình cố ý không báo đang ở đợt mấy, còn bao lâu), `arena.js` (cầu, đạo quân, đuốc, rừng, vòng phép; tất cả vẽ bằng instancing), `arrows.js`, `battleHud.js`.
- `film.js`, `filmProps.js`: đạo diễn cảnh phim (máy quay, diễn viên, đạo cụ, đèn `lamp`). Luật của người chơi: cho thấy, đừng kể. Toạ độ trong cảnh tính từ gốc truyền cho `play()`.
- `gallery.js`: trang xem lại cảnh, mở bằng `?xem` hoặc mục "Xem lại cảnh phim Chương 3" ở màn hình đầu. Không ghi đè bản lưu. Thêm cảnh mới vào `CLIPS`.
- `garden.js`: chuỗi nhiệm vụ phụ "Vườn Tên" (`SQ_03_01` tới `SQ_03_03`). Chỗ diễn khai trong `CLEAR3` (`ch2/places.js`) để không có cây to mọc vào. Đất trong khung của thành phố vẽ bằng ô 30 m nên sát rìa thung lũng có thể nổi cao hơn chân người: đừng đặt đồ ở đó. `tools/ch3/faelar.py` tạo hình Faelar.
- **Mười chuỗi nhiệm vụ phụ** (`SQ_03_04` tới `SQ_03_13`, kịch bản `docs/chapter3/05.Chuoi-nhiem-vu-phu.md`) ở `src/ch3/chains/`, cùng khung với Chương 4: `city.js` chuỗi 1 tới 5 (mở khi vào Sylvalen), `late.js` chuỗi 6 tới 10 (Làng Lúa Vàng và sau trận giữ cầu), `kit.js`, `props.js`, `rooms.js` (bốn phòng), `index.js` (lời đồn, nhật ký, pho tượng đổ, ruộng cháy, trang xem lại). Khoá `ch3/có/…`.
  - `film.moon` (bật trong `Chapter3.play`): ban đêm có ánh trăng đi theo điểm nhìn; cây của Sylvalen chen trước ống kính thì ẩn trong lúc diễn. Máy nhìn xa chỗ Kael thì gọi `film.peep(false)`.
  - Người đứng trên khối chắn (`solid`) sẽ bị nâng lên theo khối ấy: đặt `afloat` hoặc hạ chiều cao khối. Hai cổng bắc, nam có mặt đường vẽ cao hơn chân người ở khoảng 130 tới 140 m, dựng cảnh ở phía trong cổng.
- `companion.js`: Seraphina đi cùng sau Chương 3. Đi đúng vệt chân Kael, chỉ bắn quái đã để ý tới Kael, Kael lên ngựa thì cưỡi tuần lộc (`tools/ch3/reindeer.py`). Kael vào nhà thì cô chờ ngoài.
- Hình: `tools/ch3/art.py` và `tools/ch3/reindeer.py` ghép từ hình đã có, không sửa hình gốc.

## Chương 2, Ngọn Hải Đăng Mù
Theo `docs/chapter2/03.Chuong-2.md`, mở khi xong nhiệm vụ chính Chương 1. Mã ở `src/ch2/`:
- `quest.js`: khoá lưu (`ch2/…`), dòng mục tiêu, nhật ký. `chapter2.js`: dàn cảnh, nhân vật, phím F, quái san hô. `mainline.js`: chốt lính, bến cảng, hải đăng, 3 kết cục. `sides.js`: 4 nhiệm vụ phụ (Tide, Isolde, Doran, Lena), mỗi nhiệm vụ 2 kết cục. `rooms.js`: đỉnh tháp, phòng lưu trữ, kho ngầm, hang biển.
- `places.js`: các chỗ diễn cảnh ngoài trời. `wild.js` và `frontier.js` không trồng cây to ở đó; dời một cảnh thì sửa cả ở đây.
- Phòng trong nhà nằm trong `ZONE_OFFSETS` (peacehaven.js), đặt ở x 28 và 56. Đừng đặt ở x 84, sườn đồi bên dưới sẽ nâng Kael lên.
- Nhân vật và đồ vật khai trong các bảng `*_CAST`, `*_THINGS`: chỗ đứng (`at`), lúc nào hiện (`when`), lúc nào có dấu nhiệm vụ (`goal`), ấn F làm gì (`act`).

## Chặn đường theo cốt truyện, nhiệm vụ mở đường, xóm nhỏ

- **Bảy vùng** (`src/map/zones.js`): Peacehaven và rừng (1), Bến Thuyền Gió (2), quanh Dawnlight và Làng Lúa Vàng (3), Blackmist và Sylvalen (4), Aurelia (5), miền tây (6), Đất Quỷ (7). `zoneAt(x, z)` tính theo giữa lòng sông, sống núi Iron-Soul, rìa sương, nên bắc thêm cầu bằng F2 cũng không đi tắt được.
- **Chặn** (`src/map/gates.js`): Kael không bước được từ vùng thấp sang vùng cao còn khoá (đi bộ, lướt, cưỡi ngựa, qua `border` của `CharacterBody3D._free`); biển gỗ ở vùng khoá không hiện trong danh sách dịch chuyển. Chiều đi về luôn mở, nên bản lưu cũ đang ở xa vẫn về được. Đi vào sương Blackmist thì màn hình mờ trắng và Kael quay ra chỗ cũ.
- **Mở vùng** (`src/map/roads.js`): vùng 2 mở khi hết Chương 1. Vùng 3 tới 7 mỗi vùng một nhiệm vụ, nhận lần lượt: Nhịp Cầu Gãy (thợ đá Odo, sau Chương 2), Đèn Trong Sương (bà đồng Ysolde), Thư Của Vua Elf (sứ giả Faelan, cho luôn thư để lấy giấy vào Dawnlight), Đá Lở Trên Đèo (thợ mìn Durga), Lá Chắn Phương Tây (đội trưởng Edric). Khoá trong bản lưu: cờ `zone_<n>`, `road/<n>/step`, `road/<n>/mask`. Thêm nhiệm vụ: thêm một dòng vào `ROADS`.
- **Dấu nhiệm vụ** (`src/map/questMarks.js`): vàng là nhiệm vụ chính, đỏ là phụ; "?" là có việc để nhận, "!" là phải nói tiếp hoặc trả. Hiện trên đầu và trên cả hai bản đồ (phím M, bản đồ tròn). Chương 1 lấy từ `_quest_texture`; Chương 2, nhiệm vụ mở đường, xưởng tàu trả danh sách qua `givers()`; hệ thống mới thì viết thêm `givers()` và ghi vào `gather()`. Người ở vùng còn khoá không hiện. Mốc vàng xoay chỉ còn dùng cho đồ vật và chỗ phải tới.
- **Xóm nhỏ** (`src/map/hamlets.js`): chín xóm 3, 4 nhà, đặt lên bản đồ một lần (khoá JSON `xom`), sau đó sửa xoá được bằng F2.
- **Sửa bằng F2**: cổng, rào, lính gác, cầu gãy, sương, đá lở là vật trên bản đồ có trường `n` (số vùng): vật chỉ có mặt và chỉ cản đường khi vùng đó còn khoá. Ô "Có mặt" gán `n` cho bất kỳ vật nào. Lần đầu được đặt bởi `settleGates()` (`src/map/gateKit.js`, khoá JSON `gates`). Vật chắn chỉ để nhìn và để cản sát chỗ đó; thứ chặn cả vùng là **đường ranh**, sửa ở tab "Vùng" (`src/editor/zoneTab.js`, khoá JSON `zones`: `lines` là ranh đã sửa, `free` là vùng bỏ chặn hẳn cho mọi người chơi).
- **Đi thử**: ô "Mở mọi vùng" ở thanh dưới của F2 bỏ hết chỗ chặn, chỉ trên trình duyệt đó.

## Quái thường và đòn đánh xa
- **Danh sách** ở `src/map/mobs.js` (`MOBS`): máu, sát thương, tốc độ, tầm thấy, đòn đánh của mọi loài. Tab Quái trong F2 lấy thẳng từ đây, thêm một dòng là đặt được. Nơi nào thả quái thì dùng `mobCfg(MOBS[...])`.
- **26 loài mới**: goblin lính, cung thủ, ném lao, ném bom, pháp sư; orc chiến binh, ném rìu, đầu lĩnh; xương kiếm sĩ, xương cung thủ (ban đêm); người thằn lằn; nhện độc; troll đá; golem đá; lợn rừng; goblin cưỡi sói; dơi quỷ (ban đêm); điểu nhân; bọ cạp khổng lồ; nấm độc; quỷ lửa; hồn băng; thầy gọi hồn; rương quái; ma cây; nhân ngưu.
- **Hình** do `tools/monsters/gen_monsters.py` vẽ: con rối 3D chỉ cho bóng dáng, màu tô phẳng theo mảng như pixel tay, viền mảnh lấy màu sẫm của chính bộ phận đó. Tờ 12 x 24 ô 80 px, chân ở hàng 74; hàng 0-7 đứng, 8-15 đi, 16-23 ra đòn (cột 0-6 lấy đà, 7-11 tung đòn). Dáng goblin, orc, xương, troll... ở `tools/monsters/folk.py`, thú, quái bay, quái phép ở `beasts.py` (thêm hàm vào `RIGS` là có tờ hình). `SIZE` phóng to hình trong ô; đổi thì phải chia lại `px` trong `mobs.js`. Đồ bay nằm trong `assets/env/shots.png`.
- **Hình người, thú, trùm có từ trước** giữ nguyên bản gốc, không chuyển sang nét phẳng (người dùng chọn 27/12). `crispSprite()` trong `src/materials.js` bù phần màu bị ánh sáng làm nhạt, `src/gd/render.js` chỉ dùng cho tờ hình 24 hàng của quái thường.
- **Lựa chọn trong nhiệm vụ**: lựa chọn nào cũng phải trả giá, chỉ có tệ và tệ hơn. Trái ý nhân vật thì có đánh nhau hay không tuỳ lợi ích của họ bị đụng nặng tới đâu: chỉ đánh khi Kael động tới thứ họ liều mạng giữ (đập thùng dầu của Vex, đem Soren, Tide, Doran ra trước mọi người, chặt xích của Wystan); những người khác chỉ giận, buồn hoặc quay lưng. Trận đánh: `duel()` ở `src/ch1/duel.js` (gọi qua `_side.duel(id, …)` ở Chương 1, `c.duel(id, …)` ở Chương 2). Người ấy hết máu thì chịu thua chứ không chết. Gọi `duel` trước khi ghi bản lưu; trả về `false` là Kael bỏ chạy, lần sau được chọn lại.
- **Đòn riêng** (`hit`, chạy trong `src/ch1/shots.js`, quái gọi từ `src/ch1/sideEnemy.js`): `bắn` thì có vệt đỏ báo hướng, chốt hướng 0,3 giây trước khi buông tay nên bước ngang là né được; `ném` thì có vòng đỏ ở chỗ rơi; `giậm` thì vòng đỏ ngay trước mặt; `húc` thì vệt đỏ rộng rồi lao thẳng, đâm vào tường hay bị đỡ đúng nhịp thì choáng; `mọc` thì vòng đỏ dưới chân rồi rễ, gai băng trồi lên. Còn có bắn chùm (`n`, `fan`, `gap`), mây độc (`cloud`), trúng độc (`poison`), gọi quái (`summon`, chủ chết thì chúng tan) và giả làm rương (`disguise`). Sóng đá của golem chạy sát đất, lướt hoặc bước ngang để né, không đỡ dội lại được. Lướt thì trượt, giơ đỡ thì nhẹ đòn, đỡ đúng nhịp thì đồ bắn thẳng dội lại kẻ bắn. Cây, tường, đồi chắn được đồ bay, và kẻ bắn phải thấy Kael mới bắn. Kẻ bắn xa lùi lại khi Kael áp sát.
- **Chỗ ở**: `src/map/warbands.js` đặt một lần hai mươi ba trại và các bầy ven đường (khoá JSON `quai`), dễ ở vùng đầu, khó dần về miền tây. Trại chỉ dọn cây cỏ lẻ dưới sân, không đụng vật khác; đã đặt rồi thì sửa xoá bằng F2 như mọi thứ khác. Sự kiện đường xa có thêm goblin vây xe hàng, goblin phục kích, bộ xương thức giấc.

## Xưởng tàu và hải chiến
- Chuỗi nhiệm vụ "Cờ Đen Ngoài Khơi" bắt đầu ở Ông cụ Torvin, bãi thuyền phía nam Bến Thuyền Gió: lấy lại gỗ sồi, gom vải buồm cho bà Mộc Miên, lấy khẩu pháo đồng ở chỗ Dorn Cá Mập (Bãi Xác Tàu, mỏm cát phía nam xưởng; `src/map/wreckCove.js` dời bãi từ chỗ cũ ở bờ xa về đây cho cả bản nháp cũ), giữ xưởng trước bọn cướp đổ bộ. Xong thì xưởng mở. Phần sau (`src/sea/tale.js`, các bước `TALE`, khoá lưu `sea/tale`) là chuyện Rowan, con trai Torvin và bà Mộc Miên, người đang cầm lái Hắc Kình: túi da của Móc Sắt, lời thú nhận của Torvin, sổ nợ trong rương Răng Vàng, chuông Sao Mai, cờ sao, rồi nói chuyện với Rowan ngoài khơi (`parley()`). Hai lựa chọn: có nói thật với bà Mộc Miên không (`told`), đưa Rowan về hay để anh ở lại với tàu (`end`: `nhà`, `biển`). Bản lưu cũ đã mở xưởng thì bắt đầu từ túi da. Các bước (`STEP`) và lời nhật ký ở `src/sea/quest.js`; cảnh, người, đồ nhặt, cửa hàng và lối lên tàu ở `src/sea/harbour.js` (toạ độ trong `AT` là toạ độ của làng).
- Giá tàu, nâng cấp, tàu cướp, hang trùm: `src/sea/data.js`, chỉnh độ khó và giá ở đó là đủ.
- Không có cảnh riêng: `harbour.board()` tạo `Voyage` (`src/sea/voyage.js`) ngay trong Chương 1, con tàu đang đậu thành tàu lái được, máy quay lùi lên cao; lái về bến bấm F thì `harbour.ashore()` trả lại như cũ. Mọi thứ trên biển nằm trong một nhóm soi gương (x biển = −x bản đồ, y 0 = mặt nước), biển rộng 1600 × 1600 m quanh `MID` (đổi `HALF_MAP`, `MID` trong `islands.js`). `survey()` đo bờ thật của bản đồ và làng chài một lần để tàu không đâm lên cạn.
- `islands.js` đảo và độ sâu, `water.js` mặt nước (trong suốt sát đất liền để lộ sóng của bản đồ) , vệt sóng, bóng tàu soi nước, `vessel.js` cách tàu chạy và chìm, `fx.js` khói lửa, đồ trôi, rương, `gulls.js` hải âu, `seaHud.js` chữ và hải đồ (theo khung 480 × 270 của `engine/ui.js`), `ships.js` dựng tàu từ `HULLS`.
- Cướp biển: `ROAM` là các toán lảng vảng (chìm hết thì chừng hai phút sau có toán khác; chỉ toán ở gần Kael mới được thả ra, `patrol()`; cướp ở khơi xa (`far()`) mạnh hơn và rơi nhiều hơn (`veteran`). Vị trí đảo lúc đầu ở `FIRST` và `outer()`, đặt lên bản đồ một lần (`settleIsles()`, khoá JSON `isles`), sau đó sửa bằng F2; tới gần mới dựng (`raise()`)). Chỗ các toán cướp và hang trùm cũng dời được trong F2. Ngoài khơi không có nhiệm vụ hay khung đếm, đi tự do như trên đất. Quanh bến `HARBOUR_SAFE` mét cướp không vào. Tàu chìm 2 giây sau thì nổi rương và mảnh xác (`wreck()`), vật phẩm theo `TREASURE`.
- Phím: lái như lái xe, tính theo mũi tàu chứ không theo màn hình (`Vessel.drive`): W chạy tới, S hãm rồi lùi, A và D bẻ lái, thả ra thì tàu trôi chậm dần; chuột ngắm và bắn (hoặc Space), Shift tăng tốc, F nhặt đồ và cập bến. Pháo bắn theo mạn tàu.
- Shift lao tới 4 giây rồi hồi 12 giây (có Halvard thì 9 giây), chỉnh ở `DASH` trong `voyage.js`.
- Gió (`wind.js`): đổi hướng từ từ sau một hai phút, mạnh theo thời tiết (trời quang 15%, bão tới 35% tốc độ). Mọi tàu đều chịu, kể cả cướp biển (`Vessel.air`). La bàn cạnh hải đồ chỉ hướng gió so với mũi tàu, trên mặt nước có vệt gió.
- Ngoài khơi giờ giấc và thời tiết trôi cùng nhịp như trên bờ; trời tối thì tàu thắp đèn (`Voyage.lamps`).
- Cập bến (`dock()`, `moor()`): tàu thả trôi theo đà rồi áp mạn vào chỗ đậu, xuôi hay ngược tuỳ chiều nào gần mũi tàu hơn nên không quay quá 90 độ; chiều đậu lưu ở `sea/turned`, lần sau ra khơi giữ nguyên chiều đó.
- Nâng cấp tàu: linh kiện (`PARTS`) rơi trong rương theo `parts` của từng loại tàu cướp (`spoils()`), món `rare` chỉ trùm rơi, trùm chắc chắn rơi một món. Bốn hạng mục ở `UPGRADES` (pháo, khoang đạn, thân tàu, cột buồm), mỗi bậc cần linh kiện (`partsFor`) và vàng (`upgradeCost`). Bảng ở xưởng là `yardPanel.js`, dùng chung khung với menu game qua `menuCss`; hình linh kiện vẽ từng điểm ảnh ở `partIcons.js`. Lắp đồ hiếm (bậc 4) thì tàu đổi dáng: `LOOKS` trong `ships.js`.
- Trùm ở hang ngoài khơi xa (`LAIRS`), hạ xong `LAIR_WAIT` phút thật mới trở lại và khoẻ hơn (`angrier`).
- Dữ liệu lưu nằm dưới `sea/` trong bản lưu (bước, tàu đã mua, nâng cấp, linh kiện `sea/part/`, lần hạ trùm `sea/boss/`, độ bền).

## Thủy thủ đoàn: Bốn Chỗ Trên Boong
- Có tàu mà chưa đủ thủy thủ thì chưa ra khơi được (`shortHanded()` trong `src/sea/quest.js`, tới bước SAIL). Mua tàu xong, nói với Torvin hay bước lên tàu lần đầu thì Torvin chỉ sang Halvard (`needHands`, khoá `crew/sent`); lần ra khơi đầu tiên Torvin mới dặn cách bắn và cập bến (`teach()`).
- Chuỗi phụ mở ở xưởng khi đã có tàu của mình: gặp Halvard, đi tìm Petra (Lò Thuốc Súng), Bodin (Bãi Đóng Hòm), Inga (Mũi Lửa Giả), về xưởng cho bốn người gặp nhau, ra khơi đánh chìm một tàu cướp, cập bến có cảnh cuối. Nhật ký nằm ở "Nhiệm vụ phụ · Bến Thuyền Gió".
- `src/crew/`: `quest.js` các bước, khoá lưu (`crew/`), ích lợi khi ra khơi (`crewGifts()`) và tiền công (`wages()`); `tale.js` mọi cảnh và lựa chọn; `crew.js` nhân vật, vị trí, đồ vật; `props.js` đồ dựng bằng mã; `deck.js` thủy thủ đứng và nói trên boong.
- Ích lợi: Petra nạp pháo nhanh hơn, Bodin vá vỏ tàu khi ngừng giao chiến (tới 70%), Inga thấy tàu cướp và đồ trôi từ xa, Halvard bẻ lái nhạy hơn. Đổi lại mỗi chuyến họ lấy 8% hoặc 12% số vàng kiếm được. Giao thuốc súng thì cướp bắn đau hơn; để lửa giả cháy thì có thêm đồ trôi.
- Lựa chọn ở mỗi chỗ đổi cảnh gặp mặt: giấu chuyện Halvard thì Petra ra tay với ông; ông có thể lên tàu, ở lại bờ hoặc chết.

## Ngựa hoang và trường đua

- Sáu bầy ngựa hoang (`HERDS` trong `src/horse/data.js`) gặm cỏ ngoài đồng. Ngựa cúi xuống ăn thì bước lại, nó ngẩng nhìn thì đứng im; chìa cà rốt, táo thì nó tự lại gần. Nhảy lên lưng rồi giữ thăng bằng bằng A/D (`src/horse/herds.js`). Bầy khó có con đầu đàn riêng.
- Bảy con ngựa hiếm (`RARES`), mỗi con có một trên đời: hoa văn và đốm sáng riêng (`PATTERNS`, `Sparks` trong `sprite.js`), chỉ ăn táo, có con chỉ ra lúc đêm, sáng sớm hay trời mưa. Làm nó hoảng thì nó bỏ sang chỗ kế tiếp trong `spots`. Game không gợi ý gì về chúng (không có trong bảng ngựa, không báo khi tới gần), người chơi phải tự tìm. `hard`: nhát tới đâu, `buck`: quật khoẻ tới đâu (quá 2,1 thì gần như không thuần nổi).
- Bảy khu chuồng (`STABLES`), mỗi thành, trấn, làng một khu, là nơi duy nhất đổi và thả ngựa. Nhà, rào, lối đi do `src/map/raceGround.js` dựng một lần cùng trường đua; ngựa gửi ở chuồng đi lại trong bãi quây (`src/horse/pen.js`). Giữ tối đa `MAX_OWN` con, bắt thêm thì chọn một con để thả.
- Mỗi con có tốc độ, thể lực, thân thiết, một nết riêng và mức trần luyện tới được. R huýt sáo gọi ngựa, F lên xuống, Shift phi (tốn thể lực), Space nhảy; điều khiển ở `src/horse/riding.js`. Thân thiết tăng nhờ cho ăn, chải lông, cưỡi nhiều; tối đa thêm 15 tốc độ, 15 thể lực (`bonus`) và được cổ vũ nhiều lần hơn khi đua (E). Cà rốt mua ở chuồng, trường đua hoặc nhổ ngoài đồng (`src/horse/carrots.js`).
- Ngựa sợ quái (`src/horse/fear.js`, số ở `FEAR`, `nerve`): quái càng đông càng gần càng sợ, đi xa thì nguôi, thân thiết cao thì sợ chậm. Đầy thanh thì nó hất Kael xuống rồi chạy mất, nguôi rồi mới gọi lại được. Quái ở trong 9 m thì không lên ngựa được.
- Bốn trường đua là đường riêng ngoài đồng, trong rừng, không chạy qua phố: danh sách `TRACKS` trong `src/horse/data.js`. `src/map/raceGround.js` dựng đường, rào, khán đài lên bản đồ đúng một lần (khoá JSON `race`, số bây giờ là `RACE`; bản lưu số cũ thì gỡ đúng những chỗ ở `WAS` rồi dựng lại), sau đó sửa bằng F2 như mọi vật; kéo rào đi thì đường chạy tính điểm vẫn theo `TRACKS`.
- Đường đua lên dốc xuống dốc (nặn ở `highland.js`), rào nghiêng theo dốc. Lên dốc ngựa chậm và tốn sức hơn, xuống dốc thì ngược lại, cho cả Kael lẫn đối thủ: `pull`, `strain` trong `src/horse/data.js`.
- Phí ghi danh, thưởng, sức đối thủ ba hạng: `TIERS`. Đối thủ dùng cùng luật thể lực với người chơi (`src/horse/race.js`).
- Hình ngựa vẽ bằng `tools/horse/gen_horse.py` (mịn gấp đôi dân làng; mỗi bộ một ảnh mã `horse_*.png`, các động tác ở `SETS`); màu lông, áo yên, người cưỡi ghép lúc chạy ở `src/horse/sprite.js`. Tấm ảnh đã tô nặng hơn chục MB nên được đếm số con đang dùng rồi tự bỏ.
- Thử nhanh trong console: `__ch1.horses.open()` mở bảng ngựa, `__ch1.horses.herds.focus` là con ngựa hoang gần nhất, tiến độ nằm trong bản lưu khoá `horse/`.

## Hình Kael
- Hình gốc 64 px nằm ở `tools/kael/goc`. `python3 tools/kael/sharpen.py` làm nét chúng thành ô 128 px (`anim8/kael.png`, `anim8/ext/kael.png`, `hd2d/kael_actions.png`, `hd2d/kael_lying_head.png`), giữ nguyên dáng, màu, động tác. Tay cầm kiếm trong các khung chém và đỡ (`kael_actions.png`, `kael_diag.png`) do `tools/kael/swing.py` vẽ: chỗ tay, góc kiếm, góc cẳng tay của từng khung là các bảng `SIDE`, `FRONT`, `BACK`. Cả ba đòn đều chém từ trên xuống; góc kiếm luôn nhỏ hơn góc cẳng tay, nếu không cổ tay bị bẻ ngược. Muốn sửa hình thì sửa ảnh gốc hoặc bảng rồi chạy lại `sharpen.py`. Dân làng vẫn là ô 64 px.

## Đòn kết liễu trùm
- `src/engine/finisher.js`: khựng hình, quay chậm (`game.slow`), máy quay áp sát, Kael bật nhảy chém xuyên qua trùm. Mốc giây thật nằm ở đầu file. Chương 1 nối vào ở `ch1/host.js`, `finish()`.
- Sáu kiểu đòn ở `STYLES`, bốc xoay vòng (nhớ trong localStorage `tdbm_ket_lieu`), ra hết mới lặp lại. Thêm kiểu mới chỉ cần thêm một mục. Thử: `__ch1.host.finisher.play(foe, 'xoáy')`.
- Trùm chết thì phun máu, ngã nguyên người với vết chém trên thân và nằm khoảng 2,5 giây rồi tan dần cùng vệt máu (`Fallen` trong `src/engine/corpse.js`). Không đứt đôi, không nổ. Malakor (Mở đầu) có cảnh chết riêng trong `prologue.js`: sáng rực rồi vỡ tung, quay chậm bằng `slowmo()`. Máu bắn, vệt máu và vũng máu ở `src/engine/gore.js`; trùm không phải máu đỏ thì ghi `gore` (khoá trong `TONES`).
- Cỡ trùm: trùm là người luôn cao ngang Kael (`NGƯỜI` trong `src/map/realm.js`, mặc định của lớp `Boss`), chỉ trùm quái vật mới được to hơn.
- Trùm còn sống để nói chuyện: `spared` (Lyra, trùm có `spare` trong `BOSSES`) dùng kiểu `tha`, quỵ xuống chứ không nổ; trùm ngoài đồng sau đó đứng lại ở hang (`realmLife.js`, `spared()`).
- Trùm dùng lớp `Boss` (Lyra, trùm nhiệm vụ phụ, trùm ngoài đồng) tự có, vì `play_death()` gọi `host.finish()`. Quái `SideEnemy` thì thêm loại của nó vào `CHIEFS` trong `sideQuests.js`.

## Làng Lúa Vàng và nghĩa trang
- `src/map/farmVillage.js`: làng nông dân và cánh đồng khoảng 120 x 75 m ở (362, -26), phía nam Dawnlight. Đặt một lần cho mỗi bản đồ (khoá JSON `farm`), chừa nét vẽ và vật đã có. Dân làng ở `FARMERS`. Quanh các thành phố không còn ruộng.
- Thửa liền 12 x 9 m: `ruộng lúa rộng`, `ruộng rau rộng` (tab Đặt, mục Nông trại).
- `src/map/graveyard.js`: từng ngôi mộ là vật thường trong F2 (khoá JSON `grave`), kéo hàng rào thì các mộ bên trong đi cùng. Lão Mort, chìa khoá hầm mộ, Soren và đường bóng người trùm áo đi theo nghĩa trang và ngôi mộ khi chúng bị dời.

## Phá nhóm thành phố (F2)
- Tab Chọn, mục "Phá nhóm thành phố": khoá `loose` của thành phố trong JSON. Phá rồi thì từng món chọn, dời, xoay, đổi cỡ, nâng, nhân đôi, xoá được; gộp lại vẫn giữ chỗ đã sửa.
- `src/map/townEdit.js` chỉ ghi món khác với mặt bằng gốc vào khoá `edits` (toạ độ theo tâm thành phố). Món được nhận ra bằng mẫu và chỗ gốc, nên đổi `makePlan` của một thành phố thì món nào dịch chỗ sẽ mất phần sửa.
- Khối chắn, đèn, khói, vật gắn trên nhà đi theo món; nền gạch, lối đi tuần và nhà của dân (tới lần nạp sau) thì không.

## Làng Peacehaven soi gương trái phải

Làng trong bản nướng (`bake/world.json`) và toạ độ làng ghi trong mã (`src/ch1/schedule.js`, `HOOD_PATH`, `VILLAGE_BENCHES`…) là chỗ trước khi lật. `map/village.js` lật nhà, đường, dân làng lúc nạp; `map/flip.js` có `flipX`, `flip3`, `flipDir` để bọc toạ độ làng viết thêm trong mã; `map/villageLand.js` lật phần bản đồ JSON chưa có khoá `village`. Suối, Haldor và rừng đứng yên. Mã vật có sẵn (`village|x|y|z|n`) giữ theo chỗ cũ nên bản đồ đã lưu vẫn dùng được.

Lối đất trước cổng Sylvalen (`map/apron.js`) tự dò đường đã tô quanh cổng rồi uốn cho khớp.

`map/fallfix.js` sửa thác một lần cho bản đồ chưa có khoá `falls`: thác đầu suối trong rừng bị đồi đắp đè lên thì đặt lại trên vách ngoài, thác đứng giữa hai mặt nước bằng nhau thì bỏ.
