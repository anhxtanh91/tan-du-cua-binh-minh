"""Ghép ảnh "vừa chạy vừa tra kiếm" từ kael_sword.png: thân trên của pha tra kiếm (hàng 8-15) trên đôi chân đang bước (hàng 24-31).
Không vẽ thêm nét nào. Chạy lại sau khi đổi kael_sword.png:  python3 tools/kael/sheathe_run.py"""
from pathlib import Path
from PIL import Image

HD = Path(__file__).resolve().parents[2] / "public/assets/hd2d"
S, CUT = 128, 102                      # cỡ ô; hàng điểm ảnh nơi thân trên nối vào chân


def feet(cell):
    """Phần dưới CUT dính liền với bàn chân; bỏ mẩu lưỡi kiếm (màu thép) ở hai bên."""
    px, out = cell.load(), Image.new("RGBA", (S, S))
    todo = [(x, y) for x in range(48, 80) for y in range(112, S) if px[x, y][3]]
    seen = set(todo)
    while todo:
        x, y = todo.pop()
        out.putpixel((x, y), px[x, y])
        for i in range(x - 1, x + 2):
            for j in range(y - 1, y + 2):
                if (42 <= i < 86 if j >= 110 else 50 <= i < 78) and CUT <= j < S and (i, j) not in seen and px[i, j][3] and px[i, j][2] <= px[i, j][0] + 6:
                    seen.add((i, j)); todo.append((i, j))
    return out


src = Image.open(HD / "kael_sword.png").convert("RGBA")
sheet = Image.new("RGBA", (S * 8, S * 8))
for d in range(8):
    for f in range(8):
        cell = lambda row: src.crop((f * S, (row + d) * S, f * S + S, (row + d) * S + S))
        up, c = cell(8), Image.new("RGBA", (S, S))
        if f:
            c.paste(up.crop((0, 0, S, CUT)), (0, 0))
            c.alpha_composite(feet(cell(24)))
        else:                          # khung đầu kiếm còn chúc xuống: đúng dáng chạy cầm kiếm
            c = cell(24)
        sheet.paste(c, (f * S, d * S))
sheet.save(HD / "kael_sword_run.png", optimize=True)
