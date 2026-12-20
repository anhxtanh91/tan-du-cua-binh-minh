"""Cắt lại ảnh bán thân Kael / Lyra cho cùng khung với các NPC khác
(đầu to, cắt ngang ngực, mép dưới mờ dần kiểu giấy rách).
Đọc ảnh gốc ở assets/source/portraits_full/, ghi đè assets/portraits/."""
from PIL import Image
import numpy as np

H = 456
CROPS = {  # id: (x0, y0, x1, y1) trên ảnh gốc
    "kael": (120, 0, 521, 360),
    "kael_prologue": (120, 0, 545, 360),
    "lyra": (0, 0, 332, 300),
}

rng = np.random.default_rng(7)
for pid, box in CROPS.items():
    im = Image.open(f"assets/source/portraits_full/{pid}.png").convert("RGBA")
    box = (box[0], box[1], min(box[2], im.width), min(box[3], im.height))
    im = im.crop(box)
    w = round(im.width * H / im.height)
    im = im.resize((w, H), Image.LANCZOS)
    a = np.array(im)
    # mép dưới rách + mờ dần như các ảnh NPC
    fade = 46
    edge = H - fade + (np.cumsum(rng.normal(0, 2.2, w)) * 0.0)
    jag = rng.normal(0, 1, w)
    jag = np.convolve(jag, np.ones(9) / 9, mode="same") * 10
    for x in range(w):
        start = int(H - fade + jag[x])
        for y in range(max(start, 0), H):
            t = (y - start) / max(H - start, 1)
            a[y, x, 3] = int(a[y, x, 3] * max(0.0, 1.0 - t) ** 1.6)
    Image.fromarray(a).save(f"assets/portraits/{pid}.png")
    print(pid, w, H)
