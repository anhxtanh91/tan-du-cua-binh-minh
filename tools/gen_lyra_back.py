"""Vẽ lại Lyra nhìn từ sau (hướng N) cho assets/anim8/src/lyra.png — v0.95.

Vẽ ở x4 có khối & bóng (sáng trên-trái), thu nhỏ kiểu box, ép bảng màu chung, viền 1px màu viền của
Lyra — giống cách làm đạo cụ. Chi tiết: mũ trùm kem có đường may giữa và mép gấp, áo choàng xanh rêu
phủ vai, nếp gấp dọc, gấu váy kem lộ dưới áo choàng, ủng nâu, đèn lồng (lấy đúng pixel đèn ở hình
nhìn thẳng, lật gương sang tay phải màn hình).

  python3 tools/gen_lyra_back.py   (chạy trước tools/gen_motion_v3.py lyra)
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_motion_v2 as G
import voxrig as V

ROOT = G.ROOT
SRC = os.path.join(G.A8, "src", "lyra.png")
S = 4
OL = (63, 41, 40)
HOOD = [(240, 225, 194), (222, 204, 170), (196, 176, 142), (160, 140, 116)]
GREEN = [(156, 162, 122), (128, 134, 100), (102, 108, 80), (78, 82, 62)]
DRESS = [(226, 210, 176), (196, 178, 146)]
BOOT = [(110, 72, 52), (80, 52, 40)]
HAIR = [(120, 78, 56), (92, 58, 44)]


def P(pts):
    return [((x) * S, (y) * S) for x, y in pts]


def draw():
    im = Image.new("RGBA", (64 * S, 64 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # ủng
    for x0 in (27.6, 33.4):
        d.rounded_rectangle([x0 * S, 57.2 * S, (x0 + 3.2) * S, 60.8 * S], radius=S, fill=BOOT[1])
        d.rounded_rectangle([x0 * S, 57.2 * S, (x0 + 2.6) * S, 60.0 * S], radius=S, fill=BOOT[0])
    # gấu váy kem
    d.polygon(P([(25.5, 53.5), (38.5, 53.5), (39.4, 58.4), (24.6, 58.4)]), fill=DRESS[1])
    d.polygon(P([(25.8, 53.5), (34.0, 53.5), (33.0, 57.8), (25.2, 57.8)]), fill=DRESS[0])
    # áo choàng: hình chuông từ vai tới gấu, gấu hơi lượn
    cloak = [(26.4, 40.0), (37.6, 40.0), (40.2, 45.0), (41.0, 51.0), (40.8, 56.2), (38.4, 57.2), (35.2, 56.4),
             (32.0, 57.4), (28.8, 56.4), (25.6, 57.2), (23.2, 56.2), (23.0, 51.0), (23.8, 45.0)]
    d.polygon(P(cloak), fill=GREEN[2])
    d.polygon(P([(26.4, 40.0), (32.0, 40.0), (31.4, 57.2), (28.8, 56.4), (25.6, 57.2), (23.2, 56.2),
                 (23.0, 51.0), (23.8, 45.0)]), fill=GREEN[1])
    d.polygon(P([(26.0, 41.5), (28.6, 41.5), (26.6, 51.0), (24.0, 54.4), (24.2, 46.4)]), fill=GREEN[0])
    d.polygon(P([(37.0, 42.0), (37.6, 40.0), (40.2, 45.0), (41.0, 51.0), (40.8, 56.2), (38.4, 57.2),
                 (38.0, 49.0)]), fill=GREEN[3])
    # nếp gấp dọc: rãnh tối + sống sáng
    for x0, x1 in ((29.4, 28.6), (34.0, 34.8), (36.8, 38.0)):
        d.line([(x0 * S, 46.0 * S), (x1 * S, 56.8 * S)], fill=GREEN[3], width=int(S * 0.8))
        d.line([((x0 - 0.9) * S, 46.5 * S), ((x1 - 0.9) * S, 56.0 * S)], fill=GREEN[0], width=int(S * 0.5))
    # tay phải (màn hình) đưa ra cầm đèn: tay áo xanh + bàn tay
    d.polygon(P([(37.6, 41.0), (40.6, 42.6), (42.0, 46.2), (40.0, 47.0), (38.0, 44.8)]), fill=GREEN[2])
    d.polygon(P([(38.0, 41.6), (40.2, 42.8), (41.2, 45.0), (39.8, 45.4)]), fill=GREEN[1])
    d.ellipse([39.8 * S, 45.0 * S, 42.2 * S, 47.4 * S], fill=(222, 170, 134))
    # tay trái (màn hình) buông, khuất trong áo choàng: chỉ là gờ vai
    d.ellipse([23.4 * S, 40.4 * S, 28.4 * S, 46.6 * S], fill=GREEN[1])
    # khăn choàng kem phủ vai (phần dưới của mũ)
    d.polygon(P([(26.0, 37.4), (38.0, 37.4), (39.6, 41.6), (36.6, 43.8), (32.0, 44.6), (27.4, 43.8), (24.4, 41.6)]),
              fill=HOOD[2])
    d.polygon(P([(26.0, 37.4), (32.0, 37.4), (32.0, 44.6), (27.4, 43.8), (24.4, 41.6)]), fill=HOOD[1])
    d.line([(25.0 * S, 41.8 * S), (32.0 * S, 44.4 * S), (39.0 * S, 41.8 * S)], fill=HOOD[3], width=int(S * 0.6))
    # đầu mũ trùm
    d.ellipse([26.2 * S, 27.0 * S, 37.8 * S, 40.6 * S], fill=HOOD[2])
    d.ellipse([26.2 * S, 27.0 * S, 35.8 * S, 39.6 * S], fill=HOOD[1])
    d.ellipse([27.2 * S, 27.8 * S, 32.4 * S, 34.4 * S], fill=HOOD[0])
    d.polygon(P([(30.8, 27.6), (32.0, 26.2), (33.4, 27.8)]), fill=HOOD[1])
    # bóng bên phải + đường may giữa
    d.chord([30.6 * S, 27.4 * S, 37.8 * S, 40.6 * S], 300, 80, fill=HOOD[3])
    d.ellipse([32.4 * S, 28.4 * S, 37.0 * S, 40.0 * S], fill=HOOD[2])
    d.line([(32.0 * S, 26.8 * S), (32.0 * S, 40.2 * S)], fill=HOOD[3], width=int(S * 0.7))
    # lọn tóc tết nâu thò ra dưới mũ, rủ trên lưng
    d.polygon(P([(30.8, 40.4), (33.2, 40.4), (33.0, 46.0), (32.0, 47.6), (31.0, 46.0)]), fill=HAIR[1])
    d.polygon(P([(31.0, 40.4), (32.2, 40.4), (31.9, 46.6), (31.2, 45.6)]), fill=HAIR[0])
    for yy in (42.2, 44.0, 45.8):
        d.line([(31.0 * S, yy * S), (33.0 * S, (yy + 0.6) * S)], fill=HAIR[1], width=int(S * 0.5))
    return im


def downscale(im):
    a = np.array(im).astype(np.float32)
    al = a[..., 3:4] / 255.0
    pre = a[..., :3] * al
    pre = pre.reshape(64, S, 64, S, 3).mean((1, 3))
    al2 = al.reshape(64, S, 64, S, 1).mean((1, 3))
    rgb = np.where(al2 > 0, pre / np.maximum(al2, 1e-6), 0)
    out = np.zeros((64, 64, 4), np.uint8)
    m = al2[..., 0] >= 0.45
    out[..., :3][m] = np.clip(rgb[m], 0, 255).astype(np.uint8)
    out[..., 3][m] = 255
    return G.to_palette(out)


def outline(lay):
    m = lay[..., 3] > 0
    ring = np.zeros_like(m)
    ring[1:] |= m[:-1]; ring[:-1] |= m[1:]; ring[:, 1:] |= m[:, :-1]; ring[:, :-1] |= m[:, 1:]
    ring &= ~m
    out = lay.copy()
    out[ring] = (*OL, 255)
    return out


def main():
    src = np.array(Image.open(SRC).convert("RGBA"))
    front = src[:, 0:64]
    body = downscale(draw())
    # đèn lồng: pixel gốc ở hình nhìn thẳng (tay trái màn hình) -> lật sang phải màn hình
    lan = V.item_mask(front, (19, 42, 25, 55, "L"))
    lay = np.zeros_like(front)
    lay[lan] = front[lan]
    lay = lay[:, ::-1]
    lay = np.roll(lay, (1, 1), (0, 1))
    res = outline(body)
    m = lay[..., 3] > 0
    res[m] = lay[m]
    # tay cầm đèn: một chút tay áo xanh nối ra đèn
    src[:, 128:192] = res
    Image.fromarray(src).save(SRC)
    big = Image.fromarray(np.concatenate([front, res], 1)).resize((128 * 6, 64 * 6), Image.NEAREST)
    big.save("/tmp/lyra_back_preview.png")


if __name__ == "__main__":
    main()
