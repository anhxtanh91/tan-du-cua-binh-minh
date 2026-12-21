# Tàn Dư Của Bình Minh — Open World Phase 1

## Phạm vi triển khai

- Giữ `HD2D_Prologue.tscn` làm cảnh mở đầu và `HD2D_Peacehaven.tscn` làm persistent world của Chương 1.
- Các khu ngoài trời được bố trí theo cặp anchor lối vào/lối ra trong cùng hệ tọa độ thế giới.
- Các outdoor chunks (`village`, `woods`, `grove`, `well`, `camp`, `wagon`, `cliff`, `den`) cùng tồn tại trong persistent scene. Outdoor-to-outdoor hand-off không dùng fade đen.
- Phòng trong nhà thờ, buồng sau, hầm mộ và nhà Garan vẫn là portal interiors.
- Sprite Toma dùng `assets/anim8/toma.png`.

## Layout liên tục

| Chunk | World offset (x, y, z) | Kết nối |
|---|---:|---|
| Peacehaven | (0, 0, 0) | Cổng Tây -> Rừng Dawnlight |
| Dawnlight Woods | (-79.8, 0, -4) | Làng, Grove, Well, Wagon, Cliff, Den |
| Grove | (-146.0, 0, -12) | Đường rừng phía Tây |
| Well | (-82.8, 0, 39.6) | Nhánh phía Nam; nối Camp |
| Camp | (-60.4, 0, 39.6) | Nối lại Well |
| Wagon | (-38.8, 0, -47.2) | Nhánh xe hàng phía Đông Bắc |
| Cliff | (-88.8, 0, -46.8) | Nhánh vách đá phía Bắc |
| Den | (-103.2, 0, 28.4) | Nhánh hang sói phía Tây Nam |

Các cặp lối ra/điểm vào outdoor được căn trùng world-space (sai số x/z dưới 1 mm theo kiểm tra số học). Khi đổi `_cur_zone`, player được giữ tại cùng tọa độ world; `_edge_armed` yêu cầu rời trigger trước khi kích hoạt lối ra tiếp theo. Logic quest vẫn dùng `_cur_zone` làm vùng tương tác/AI cục bộ.

## Art direction và vật thể

### Peacehaven
- Quảng trường: giếng đá làm landmark; gờ đá mòn, dây gầu, vệt nước và rêu chân giếng.
- Chợ Bramwell: mái bạt đỏ, bàn gỗ, sọt rau, bao tải, thùng và bảng giá.
- Lò rèn Garan: đe, bễ, máng than, kẹp sắt, giá vũ khí; trạng thái SQ01 có lò nguội, tro xám.
- Nhà Maren: hàng rào gỗ, đèn cửa, rèm đóng ban đêm.
- Nghĩa trang: bia đá cũ, đất mới, xẻng, chòi Mort, rêu và nấm hoại tử.
- Nhà thờ: kính màu, ghế dài, bục giảng, bàn thờ; ban đêm có vệt máu đen dẫn về rèm xuống hầm.

### Rừng Dawnlight
- Đường đất/sỏi uốn lượn có nhánh; cột mốc chỉ hướng làng, xe hàng, vách đá, giếng và rừng thiêng.
- Địa hình gồm khe suối, vách đất nhiều tầng, cầu gỗ, thác, bãi đá ướt và sườn núi.
- Phân lớp cây thông hậu cảnh, cây lá rộng trung cảnh, dương xỉ/cỏ hoa tiền cảnh; không phủ cây lên đường hoặc khe nước.
- Landmark: tháp canh đổ, xác tuần binh, Grove và Đá Tâm Dương, giếng cổ, xe hàng lật, hang sói, vách đá.
- Vật phẩm tương tác cần silhouette rõ, khoảng tiếp cận 1.5–2 m, tránh sát mép cầu/dốc.

### Hầm mộ
- Phân lớp cột basalt, mộ đá, nến, rãnh thoát nước, dây xích, bàn tế, Pha Lê Kết Giới và Nhật Ký Đẫm Máu.
- Pha lê là focal point với emissive tím–đen và pulse chậm.
- Toma dùng sprite riêng, không dùng sprite merchant.

## Sprite audit

Chạy `python tools/audit_sprite_sheets.py`.

Kết quả kiểm tra: 68/68 sprite sheets trong `assets/anim8/*.png` có kích thước 768×1024, RGBA, chia hết cho grid 12×16 (frame 64×64 px).

| Nhân vật | Sprite | Kết quả |
|---|---|---|
| Kael/Varen | `kael.png` | 12×16 |
| Lyra ban ngày | `lyra.png` | Đúng |
| Lyra biến dị | `lyra_dark.png` | Đúng |
| Maren | `maren.png` | Đúng |
| Garan | `garan.png` | Đúng |
| Toma | `toma.png` | Mapping đã sửa |
| Toby | `kid.png` | Đúng theo builder nhà Garan |
| Trẻ ở giếng | `boy1.png` | Đúng |
| Mort / Soren / Julian | `oldman.png` / `mage.png` / `noble.png` | Sprite generic, cần duyệt mỹ thuật |

Audit chỉ xác nhận kích thước/grid/alpha, không xác nhận mọi frame animation, hướng di chuyển hay animation chiến đấu.

## Giới hạn và kiểm thử bắt buộc

1. Outdoor hand-off vẫn gọi `_enter_zone()` để cập nhật `_cur_zone`; chunks cùng tồn tại, chưa có streaming theo khoảng cách hoặc simulation LOD.
2. Indoor rooms còn là portal interiors, chưa phải kiến trúc bước xuyên cửa liên tục.
3. NPC/enemy AI vẫn lọc theo `_cur_zone`; cần chuyển dần sang distance-based simulation và world-state persistence.
4. Chưa xác nhận runtime bằng Godot headless trong môi trường audit. Cần mở bằng Godot 4.3, kiểm tra import/log, va chạm ở mối nối, camera và save/load.
5. Không xóa hệ thống 2D cũ ở phase này vì một số script/UI, `GS`, `SaveManager` còn được HD-2D sử dụng.
