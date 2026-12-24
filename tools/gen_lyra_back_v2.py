"""Vẽ lại dáng nhìn sau lưng của Lyra (assets/anim8/lyra.png và ext/lyra.png).

Dáng cũ là mảng màu phẳng, thân bè hơn các hướng khác. Dáng mới lấy đúng thân hình, tay áo, đèn và bước chân
của khung chính diện (lật ngang vì nhìn từ sau), rồi phủ lại mũ trùm, áo choàng và váy. Các khung làm việc nhìn
từ sau trong ext giữ dáng, chỉ đổi mảng màu phẳng sang cùng bảng màu. Chạy một lần trên bản gốc."""
from PIL import Image, ImageOps

F = 64
INK = (45, 31, 34)
CREAM = [(143, 126, 101), (176, 158, 128), (205, 190, 158), (225, 213, 184), (238, 229, 204)]
GREEN = [(72, 73, 56), (95, 96, 73), (117, 119, 91), (132, 135, 103), (147, 150, 117)]
LEFT, RIGHT = 27, 40          # thân áo ở khung chính diện; ngoài khoảng này là tay và đèn


def shade(ramp, v):
    return ramp[max(0, min(len(ramp) - 1, int(v)))] + (255,)


def is_ink(p):
    return p[3] > 100 and sum(p[:3]) < 135


def back(cell):
    """Khung chính diện -> khung sau lưng."""
    src, px = cell.copy(), cell.load()
    s = src.load()
    op = lambda x, y: 0 <= x < F and 0 <= y < F and s[x, y][3] > 100
    edge = lambda x, y: is_ink(s[x, y]) and not all(op(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    ys = [y for y in range(F) for x in range(LEFT, RIGHT) if op(x, y)]
    if not ys:
        return cell
    top = min(ys)
    neck, belt, hem = top + 15, top + 24, top + 31
    for y in range(top, F):
        row = [x for x in range(F) if op(x, y)]
        for x in row:
            if y <= neck:                                   # mũ trùm: vải kem, sáng bên trái, nếp dọc giữa lưng
                if edge(x, y):
                    continue
                u = (x - row[0]) / max(1, row[-1] - row[0])
                v = 4.4 - 4.6 * abs(u - 0.6) - 0.05 * (y - top) + (0.35 if (x + y) % 2 else -0.15)
                if abs(u - 0.42) < 0.06 and y > top + 4:
                    v -= 1.2
                px[x, y] = shade(CREAM, v)
                continue
            if y >= hem or not (LEFT <= x < RIGHT):
                r, g, b, _ = s[x, y]
                if x >= RIGHT - 1 and y < hem and not is_ink(s[x, y]):   # tay gập trước bụng: từ sau chỉ thấy ống tay
                    px[x, y] = shade(GREEN, 1.4 + (x + y) % 2)
                continue
            if edge(x, y):
                continue
            mid = 33
            d = abs(x - mid)
            if y <= neck + 5 and d <= neck + 5 - y:         # chóp mũ rủ xuống lưng
                px[x, y] = (INK + (255,)) if d == neck + 5 - y else shade(CREAM, 3.2 - d * 0.5 - (y - neck) * 0.3)
            elif y < belt - 1:                              # áo choàng
                v = 3.6 - 0.45 * abs(x - 31) + (0.4 if (x + y) % 2 else -0.2)
                px[x, y] = shade(GREEN, v)
            elif y == belt - 1:                             # mép áo choàng
                px[x, y] = shade(GREEN, 0)
            elif y == belt:
                px[x, y] = (112, 80, 54, 255) if x % 3 else (138, 100, 66, 255)
            else:                                           # váy, nếp gấp dọc
                v = 3.0 - 0.3 * abs(x - 32) + (0.5 if x % 3 == 0 else -0.9 if x % 3 == 1 else 0)
                px[x, y] = shade(GREEN, v)
    out = Image.new("RGBA", (F, F))
    out.paste(ImageOps.mirror(cell), (2, 0))
    return out


def tone(cell):
    """Khung làm việc nhìn từ sau: mũ và áo phẳng -> cùng sắc vải với các hướng khác."""
    px = cell.load()
    for y in range(F):
        for x in range(F):
            r, g, b, a = px[x, y]
            if a < 100 or is_ink(px[x, y]):
                continue
            j = 0.4 if (x + y) % 2 else -0.3
            if g > r + 8 and g > b + 20:                    # xanh rực
                px[x, y] = shade(GREEN, 2.4 + j + (0.6 if x % 4 == 0 else 0))
            elif (r, g, b) in ((218, 204, 178), (170, 162, 145), (218, 191, 147), (190, 156, 116)):
                px[x, y] = shade(CREAM, {218: 3.3 if b == 178 else 2.4, 170: 1.2, 190: 1.1}[r] + j)
    return cell


def rows(img, src_row, dst_rows):
    for c in range(12):
        cell = img.crop((c * F, src_row * F, c * F + F, src_row * F + F))
        new = back(cell)
        for r in dst_rows:
            img.paste(new, (c * F, r * F))


if __name__ == "__main__":
    base = Image.open("assets/anim8/lyra.png").convert("RGBA")
    ext = Image.open("assets/anim8/ext/lyra.png").convert("RGBA")
    rows(base, 0, (3, 4, 5))
    rows(base, 8, (11, 12, 13))
    rows(ext, 0, (3, 4, 5))
    for r in range(8, ext.height // F):
        if (r - 8) % 4 == 2:
            for c in range(12):
                box = (c * F, r * F, c * F + F, r * F + F)
                ext.paste(tone(ext.crop(box)), box)
    base.save("assets/anim8/lyra.png")
    ext.save("assets/anim8/ext/lyra.png")
