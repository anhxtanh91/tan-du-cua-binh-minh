"""v0.93: dựng lại 8 hàng ĐI BỘ của Kael (assets/anim8/kael.png, hàng 8-15) từ CHÍNH frame đứng yên
cùng hướng, để dáng đi khớp 100% thiết kế (không còn quần/ủng to vẽ tay và mảng áo choàng xanh lạ).
Chân được tách khỏi thân theo màu (điểm ảnh nâu/tối ở vùng hông trở xuống; áo choàng xanh ở lại với thân),
rồi chuyển động theo chu kỳ 6 pha x2 = 12 frame:
- Nhìn trước/sau: chân trái - phải thay nhau nhấc 1-2px, thân nhún lên ở pha chuyển chân.
- Nhìn ngang/chéo: nhân đôi chân thành chân trước + chân sau (chân sau tối hơn) sải ±2px, chân đang đưa nhấc 1px,
  vạt áo choàng lắc nhẹ ngược nhịp bước.
Chạy:  python3 tools/gen_kael_walk_v2.py [đường_dẫn_sheet]"""
import math
import os
import sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..")
SHEET = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "assets/anim8/kael.png")
CELL = 64
LEG_TOP = 54          # hàng bắt đầu vùng chân (dưới vạt áo) trong ô 64px (Kael cao 24..59)
SIDE_DIRS = {1: -1, 2: -1, 3: -1, 5: 1, 6: 1, 7: 1}   # hướng -> chiều tiến theo trục x
FRONT_DIRS = (0, 4)


def is_leg_px(p):
    r, g, b, a = p
    if a < 128:
        return False
    return not (g > r + 4 and g >= b)   # áo choàng xanh rêu ở lại với thân


def split(frame):
    w, h = frame.size
    torso = frame.copy()
    legs = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    tp, lp = torso.load(), legs.load()
    src = frame.load()
    for y in range(LEG_TOP, h):
        for x in range(w):
            if is_leg_px(src[x, y]):
                lp[x, y] = src[x, y]
                tp[x, y] = (0, 0, 0, 0)
    return torso, legs


def darken(im, k):
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a:
                px[x, y] = (int(r * k), int(g * k), int(b * k), a)
    return out


def shift(im, dx, dy):
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.alpha_composite(im, (0, 0)) if (dx, dy) == (0, 0) else out.paste(im, (dx, dy), im)
    return out


def lift_leg(leg, up):
    """Nhấc chân lên `up` px: dời lên và cắt bớt phần chồng vào thân (giữ nguyên bàn chân)."""
    if up <= 0:
        return leg
    out = shift(leg, 0, -up)
    px = out.load()
    for y in range(LEG_TOP - up, LEG_TOP):
        for x in range(out.width):
            px[x, y] = (0, 0, 0, 0)
    return out


def fill_hip_gap(torso, legs, bob):
    """Khi thân nhún lên 1px, kéo dài hàng chân trên cùng để không hở hông."""
    if bob >= 0:
        return legs
    out = legs.copy()
    px = out.load()
    for x in range(out.width):
        p = px[x, LEG_TOP]
        if p[3]:
            for k in range(1, -bob + 1):
                if px[x, LEG_TOP - k][3] == 0:
                    px[x, LEG_TOP - k] = p
    return out


def front_frame(idle, phase):
    torso, legs = split(idle)
    bb = legs.getbbox() or (28, 51, 36, 60)
    mid = (bb[0] + bb[2]) // 2
    left = legs.crop((0, 0, mid, CELL)); left_full = Image.new("RGBA", legs.size); left_full.paste(left, (0, 0))
    right = legs.crop((mid, 0, CELL, CELL)); right_full = Image.new("RGBA", legs.size); right_full.paste(right, (mid, 0))
    s = math.sin(phase / 6.0 * math.tau)
    lup = max(0, round(2.0 * s))
    rup = max(0, round(-2.0 * s))
    bob = -1 if abs(s) < 0.5 else 0
    out = Image.new("RGBA", idle.size, (0, 0, 0, 0))
    out.alpha_composite(lift_leg(left_full, lup))
    out.alpha_composite(lift_leg(right_full, rup))
    out = fill_hip_gap(torso, out, bob)
    t = shift(torso, 0, bob)
    out.alpha_composite(t)
    return out


def side_frame(idle, phase, fwd):
    torso, legs = split(idle)
    s = math.sin(phase / 6.0 * math.tau)
    c = math.cos(phase / 6.0 * math.tau)
    a = round(2.0 * s)
    bob = -1 if abs(s) < 0.5 else 0
    # chân đang vung về trước được nhấc 1px (cos>0 nghĩa là chân A đang tiến lên)
    lift_a = 1 if (abs(s) < 0.75 and c > 0) else 0
    lift_b = 1 if (abs(s) < 0.75 and c < 0) else 0
    leg_a = lift_leg(shift(legs, a * fwd, 0), lift_a)
    leg_b = lift_leg(shift(darken(legs, 0.72), -a * fwd, 0), lift_b)
    out = Image.new("RGBA", idle.size, (0, 0, 0, 0))
    out.alpha_composite(leg_b)
    out.alpha_composite(leg_a)
    out = fill_hip_gap(torso, out, bob)
    # vạt áo choàng (phần thân dưới LEG_TOP-6) lắc ngược nhịp bước 1px
    sway = -fwd if s > 0.5 else (fwd if s < -0.5 else 0)
    upper = torso.crop((0, 0, CELL, LEG_TOP - 6))
    lower = torso.crop((0, LEG_TOP - 6, CELL, CELL))
    t = Image.new("RGBA", idle.size, (0, 0, 0, 0))
    t.paste(upper, (0, bob), upper)
    t.paste(lower, (sway, LEG_TOP - 6 + bob), lower)
    out.alpha_composite(t)
    return out


def main():
    sheet = Image.open(SHEET).convert("RGBA")
    for d in range(8):
        idle = sheet.crop((0, d * CELL, CELL, (d + 1) * CELL))
        for col in range(12):
            phase = col % 6
            if d in FRONT_DIRS:
                f = front_frame(idle, phase)
            else:
                f = side_frame(idle, phase, SIDE_DIRS[d])
            box = (col * CELL, (8 + d) * CELL, (col + 1) * CELL, (9 + d) * CELL)
            sheet.paste((0, 0, 0, 0), box)
            sheet.alpha_composite(f, (box[0], box[1]))
    sheet.save(SHEET)
    print("walk rows rebuilt:", SHEET)


if __name__ == "__main__":
    main()
