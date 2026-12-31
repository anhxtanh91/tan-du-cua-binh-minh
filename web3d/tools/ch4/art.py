"""Trùm Chương 4 "Kẻ Ăn Tên": lấy bộ giáp của Kỵ Sĩ Giáp Rồng (boss_hd8/giap_rong.png), nhuộm thành sắt đen, gắn các bảng tên nhạt màu lên giáp.
Giữ khổ 12 cột x 24 hàng, ô 80. Không sửa hình gốc. Chạy: python3 tools/ch4/art.py (cần pillow, numpy)."""
import os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(__file__), '../../public/assets/boss_hd8/')
a = np.asarray(Image.open(R + 'giap_rong.png').convert('RGBA')).astype(float)
rgb, al = a[..., :3], a[..., 3]
lum = rgb @ [0.3, 0.55, 0.15]
ramp = [(9, 8, 13), (26, 24, 34), (52, 50, 64), (88, 86, 104), (150, 150, 170)]
out = np.stack([np.interp(lum, [10, 50, 100, 160, 235], [q[i] for q in ramp]) for i in range(3)], -1)
C = 80
for r in range(24):
    for c in range(12):
        s = np.s_[r * C:(r + 1) * C, c * C:(c + 1) * C]
        m, o = al[s] > 120, out[s]
        ys, xs = np.nonzero(m)
        if not len(ys): continue
        y0, y1 = ys.min(), ys.max(); cx = int(np.median(xs[ys > y0 + (y1 - y0) * 0.3]))
        # bảng tên: các thẻ 5 x 3 điểm so le trên ngực, vai, tà áo; mỗi thẻ có một vệt chữ sẫm
        for j, fy in enumerate((0.36, 0.45, 0.54, 0.63, 0.72, 0.81)):
            y = int(y0 + (y1 - y0) * fy)
            for i in range(-2, 3):
                x = cx + i * 7 + (3 if j % 2 else 0)
                if (i * 3 + j * 5) % 4 == 0 or x < 1 or x + 6 >= C or y + 4 >= C or not m[y - 1:y + 4, x - 1:x + 6].all(): continue
                k = 0.62 + 0.38 * np.clip(lum[s][y:y + 3, x:x + 5].mean() / 120, 0, 1)
                o[y:y + 3, x:x + 5] = np.array([206, 196, 168]) * k
                o[y + 1, x + 1:x + 4] = np.array([70, 58, 56]) * k
                o[y + 3, x:x + 5] *= 0.55
        # khe mắt tím
        h = o[y0:y0 + int((y1 - y0) * 0.24)]; hl = (rgb[s][y0:y0 + int((y1 - y0) * 0.24)]); eye = (hl.max(-1) - hl.min(-1) > 48) & (hl.sum(-1) > 260) & (al[s][y0:y0 + h.shape[0]] > 120); h[eye] = (186, 120, 255)
Image.fromarray(np.dstack([out, al]).clip(0, 255).astype('uint8')).save(R + 'ke_an_ten.png', optimize=True)
