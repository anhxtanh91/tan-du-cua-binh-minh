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

`assets/anim8/kael.png` hiện là bản ghép tạm từ frame cũ (hướng chéo mượn hướng ngang/lưng) để thử bộ nạp: `python3 tools/build_anim8.py kael_fallback`. File mẫu trống: `python3 tools/build_anim8.py template out.png`.
