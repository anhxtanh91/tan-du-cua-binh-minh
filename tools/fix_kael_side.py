"""Sheet gốc: f04 quay phải nhưng f05, f06 quay trái -> lật f05/f06 để cả chu kỳ đi ngang cùng quay phải
(code lật cả sprite khi đi sang trái). Dịch 1px để khớp vị trí thân với f04. Chỉ chạy một lần."""
import sys
import numpy as np
from PIL import Image

root = sys.argv[1] if len(sys.argv) > 1 else "assets/kael"
for f in (5, 6):
    a = np.array(Image.open(f"{root}/f{f:02d}.png").convert("RGBA"))[:, ::-1]
    a = np.roll(a, 1, axis=1)
    Image.fromarray(a).save(f"{root}/f{f:02d}.png")
