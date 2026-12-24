# Sprite sheet 8 hướng x 12 frame

Mỗi nhân vật một file PNG nền trong suốt: `assets/anim8/<id>.png`. Có file là game tự dùng, không cần sửa code.

## Định dạng
- Ô **64 x 64 px**, **12 cột** (12 frame), **16 hàng** → ảnh 768 x 1024.
- Hàng 1–8: **ĐỨNG YÊN** (thở, đổi trọng tâm, liếc nhìn…). Hàng 9–16: **DI CHUYỂN** (một chu kỳ 2 bước chân, frame 12 nối liền frame 1).
- Thứ tự hướng trong mỗi nhóm 8 hàng: **S, SW, W, NW, N, NE, E, SE**
  (S = đi xuống màn hình, mặt hướng về người chơi; E = sang phải; N = quay lưng).
- Chân nhân vật chạm điểm **(32, 60)** của ô (dấu chữ thập đỏ trong file mẫu). Cùng chiều cao giữa các hướng.
- Nhân vật luôn nhìn **đúng hướng đang bước**: hàng W phải đi sang trái, hàng NE đi lên-phải… Game chọn hàng theo vận tốc nên không bao giờ "đi lùi". Không dùng ảnh lật cho hướng ngược lại nếu nhân vật không đối xứng (kiếm, khiên).
- Tốc độ phát: đứng yên 8 fps (1,5 s / vòng), đi 20 fps (0,6 s / vòng), chạy phát nhanh x1,5.
- Kích thước người: Kael cao ~40 px; dân làng 38–46 px; sói, slime thấp hơn.

## Danh sách id
| id | nhân vật |
|---|---|
| kael | Kael (người chơi) |
| garan | Thợ rèn Garan |
| lyra | Nữ tu Lyra |
| lyra_dark | Lyra hóa bóng tối (hầm mộ) |
| guard | Lính gác |
| merchant | Thương nhân / Bram / người bán thuốc |
| elder_m | Ông lão / Trưởng làng Maren / Orin / người bán cá, đồ sắt |
| elder_f | Bà lão / người bán rau, vải |
| wolf | Sói Bờm Nắng |
| ghost | Bóng Ma Không Mặt / Bóng Ma Non |
| slime | Slime |
| thrall | Quỷ Tro (Prologue) |
| iron_guard | Quỷ Khiên Sắt (Prologue) |
| coral | Quái san hô |
| bard, boy1, boy2, grandma, kid, knight, lady, lord, mage, noble, oldman, pg1, pg2, porter, ranger, sage, shopper, walker | dân phố Aethelport, chợ, Bến Thuyền Gió (Tide = oldman, Hanna = lady, Doran = lord, Aldous = mage, Vex = ranger, Lena = noble) |
| cat, dog1, dog2, dog3, gull1, gull2 | thú |

Đòn đánh, đỡ, lướt, kỹ năng của Kael và đòn của quái vẫn dùng frame cũ.

Các sheet hiện tại được dựng bằng code: `python3 tools/build_anim8.py` (hoặc `python3 tools/build_anim8.py kael garan` cho vài id). File mẫu trống: `python3 tools/build_anim8.py template out.png`.

## v0.94 — Làm lại chuyển động + sheet mở rộng `ext/`
`python3 tools/gen_motion_v2.py` (chạy SAU `build_anim8.py`) dựng lại toàn bộ chuyển động từ frame đứng yên của mỗi hướng:
- **Ghi đè hàng 9–16 (đi bộ)** của mọi sheet: chân tách 2 lớp (chân xa tối hơn) xén quanh hông theo pha bước, chân đang đưa lên nhấc 1–2px, thân nhún, tay đung đưa khi nhìn thẳng. Thú 4 chân bước kiệu, slime nảy nén-giãn, gà/chim nhảy lò cò, ma lơ lửng với vạt áo bay.
- **`assets/anim8/ext/<id>.png`** (12 cột):
  - hàng 1–8: **CHẠY** 8 hướng (bước dài, nhún 2px, có pha bay, đổ người về trước);
  - từ hàng 9: **HOẠT ĐỘNG** (chỉ nhân vật có lịch trình), mỗi hoạt động 4 hàng theo hướng S, W, N, E, thứ tự:
    `hammer, sweep, water, hoe, pray, sit, eat, read, talk, hawk, stretch, knit, play, draw_water, lamp, lift, doze, stir, chop, wave`.
- Đạo cụ (búa, rìu, cuốc, chổi, bình tưới, sách, bát, thùng gỗ, len, sào thắp đèn…) là pixel-art nhỏ có viền 1px; thân người chỉ được dịch/xén/gập từ pixel gốc.
- Lịch trình dùng các hàng này: xem `docs/lich_trinh_npc.md` và `scripts/hd2d/npc_schedule.gd`.

## v0.95 — khung xương 3D (tools/voxrig.py + tools/gen_motion_v3.py)
- Hình gốc 4 hướng giữ ở `src/<id>.png` (S, W, N, E). Giao 4 bóng hình -> khối voxel mang màu gốc,
  chia đầu / thân / tay trên + cẳng tay / đùi + cẳng chân / đồ cầm tay, diễn bằng góc khớp.
- Mốc tay & đồ cầm tay của 11 nhân vật có lịch trình: `ARMS` (hình nhìn thẳng) và `SIDE` (hình nhìn ngang)
  trong gen_motion_v3.py. Nhân vật khác: tay không tách (chỉ chân bước).
- Ghi đè hàng 0-15 sheet gốc (thở + đi 8 hướng thật) và toàn bộ sheet ext (chạy + 20 hoạt động).
- Lyra nhìn từ sau: `python3 tools/gen_lyra_back.py` (vẽ lại ô N trong src/lyra.png).
- Chạy lại: `python3 tools/gen_motion_v3.py [id...]` rồi `godot --headless --import --path .`
- `NECK` trong gen_motion_v3.py: số hàng hạ khớp cổ cho nhân vật đầu to. Thiếu dòng này thì khớp cổ cắt ngang mặt và hiện vạch đen ngang đầu khi cúi/ngửa.
