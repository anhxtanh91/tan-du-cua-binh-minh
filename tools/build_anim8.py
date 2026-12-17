"""Sheet 8 hướng x 12 frame (assets/anim8/<id>.png) + file mẫu.

Ô 64x64, 12 cột, 16 hàng. Hàng 0-7 đứng yên, 8-15 di chuyển.
Thứ tự hướng: S, SW, W, NW, N, NE, E, SE. Chân nhân vật ở (32, 60).

python3 tools/build_anim8.py template      -> anim8_template.png (lưới mẫu trống có nhãn)
python3 tools/build_anim8.py kael_fallback -> assets/anim8/kael.png ghép từ frame cũ (tạm, chỉ để thử bộ nạp)
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageOps

FW = FH = 64
COLS, ROWS = 12, 16
PIVOT = (32, 60)
DIRS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def template(out):
    sc = 2
    lab = 90
    W = Image.new("RGBA", (lab + COLS * FW * sc, 30 + ROWS * FH * sc), (255, 255, 255, 255))
    d = ImageDraw.Draw(W)
    try:
        f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
    except Exception:
        f = ImageFont.load_default()
    for c in range(COLS):
        d.text((lab + c * FW * sc + 50, 8), "f%d" % (c + 1), fill=(0, 0, 0), font=f)
    for r in range(ROWS):
        y0 = 30 + r * FH * sc
        kind = "IDLE" if r < 8 else "WALK"
        d.text((6, y0 + 50), "%s %s" % (kind, DIRS[r % 8]), fill=(160, 0, 0) if r < 8 else (0, 0, 160), font=f)
        for c in range(COLS):
            x0 = lab + c * FW * sc
            d.rectangle([x0, y0, x0 + FW * sc - 1, y0 + FH * sc - 1], outline=(190, 190, 190))
            px, py = x0 + PIVOT[0] * sc, y0 + PIVOT[1] * sc
            d.line([px - 6, py, px + 6, py], fill=(255, 0, 0))
            d.line([px, py - 6, px, py + 6], fill=(255, 0, 0))
    W.save(out)


def _load(d, i):
    return Image.open(os.path.join(ROOT, d, "f%02d.png" % i)).convert("RGBA")


def fallback(out, src_dir, foot, idle, walk):
    """idle/walk: dict hướng-gốc ('down','up','side') -> list frame. Side ảnh gốc quay sang phải."""
    sheet = Image.new("RGBA", (COLS * FW, ROWS * FH), (0, 0, 0, 0))
    src_for = {"S": ("down", False), "N": ("up", False), "E": ("side", False), "W": ("side", True),
               "SE": ("side", False), "SW": ("side", True), "NE": ("up", False), "NW": ("up", True)}
    for r in range(ROWS):
        dname = DIRS[r % 8]
        base, mirror = src_for[dname]
        seq = (idle if r < 8 else walk)[base]
        per = COLS // len(seq) if r >= 8 else None
        frames = []
        if r < 8:
            half = COLS // len(seq)
            for i in seq:
                frames += [i] * half
        else:
            for k in range(COLS):
                frames.append(seq[(k // max(1, COLS // (len(seq) * 3))) % len(seq)] if False else seq[(k // 3) % len(seq)])
        for c, idx in enumerate(frames[:COLS]):
            im = _load(src_dir, idx)
            fx = foot[0]
            if mirror:
                im = ImageOps.mirror(im)
                fx = im.width - foot[0]
            sheet.alpha_composite(im, (c * FW + PIVOT[0] - fx, r * FH + PIVOT[1] - foot[1]))
    sheet.save(out)


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "template"
    if what == "template":
        template(sys.argv[2] if len(sys.argv) > 2 else "anim8_template.png")
    elif what == "kael_fallback":
        fallback(os.path.join(ROOT, "assets/anim8/kael.png"), "assets/kael", (23, 38),
                 {"down": [1, 25], "up": [2, 26], "side": [4, 27]},
                 {"down": [28, 29, 30, 31], "up": [32, 33, 34, 35], "side": [36, 37, 38, 39]})
