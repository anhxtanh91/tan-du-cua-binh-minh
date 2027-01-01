#!/usr/bin/env python3
"""Build all 16 Chapter 3 & Chapter 4 dialogue portraits (height=456, transparent bg, soft bottom fade).
- 8 freshly generated painterly RPG portraits from ch3_portraits_a & ch3_portraits_b:
    seraphina, caelor, oriel, maelor, faelar, ghazrak, ambrose, halric
- 8 custom painterly-graded portraits for remaining Ch4 cast (matching their new skeletal sprites):
    lorcan, nessa, garrod, hild, runa, colm, pia, fergus
"""
import glob
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
PORT_DIR = os.path.join(os.path.dirname(__file__), "../public/assets/portraits")
TARGET_H = 456


def find_art(prefix: str) -> str:
    m = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.jpg")))
    if not m:
        m = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.png")))
    if not m:
        raise FileNotFoundError(prefix)
    return m[-1]


def remove_white_bg(im: Image.Image) -> Image.Image:
    """Border-BFS white background removal with smooth anti-aliased edge alpha and soft bottom fade."""
    rgba = im.convert("RGBA")
    arr = np.array(rgba, dtype=np.int16)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    lum = (r * 30 + g * 59 + b * 11) // 100
    is_bg = (lum > 236) & (sat < 22)

    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg[0, x]:
            bg[0, x] = True; q.append((0, x))
        if is_bg[h - 1, x]:
            bg[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_bg[y, 0] and not bg[y, 0]:
            bg[y, 0] = True; q.append((y, 0))
        if is_bg[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True; q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    out = np.array(rgba, dtype=np.uint8)
    out[bg, 3] = 0

    # Soften 2-px near-white halo adjacent to transparent background
    for _ in range(2):
        alpha = out[:, :, 3] > 0
        adj = np.zeros((h, w), dtype=bool)
        adj[1:, :] |= ~alpha[:-1, :]
        adj[:-1, :] |= ~alpha[1:, :]
        adj[:, 1:] |= ~alpha[:, :-1]
        adj[:, :-1] |= ~alpha[:, 1:]
        rr, gg, bb = out[:, :, 0].astype(np.int16), out[:, :, 1].astype(np.int16), out[:, :, 2].astype(np.int16)
        s = np.maximum(np.maximum(rr, gg), bb) - np.minimum(np.minimum(rr, gg), bb)
        l = (rr * 30 + gg * 59 + bb * 11) // 100
        halo = alpha & adj & (l > 215) & (s < 32)
        if not halo.any():
            break
        fade = np.clip((250 - l[halo]) * 6, 0, 255).astype(np.uint8)
        out[halo, 3] = np.minimum(out[halo, 3], fade)

    # Crop to non-transparent bounding box with small top/side padding
    ys, xs = np.nonzero(out[:, :, 3] > 20)
    y0, y1 = max(0, ys.min() - 4), min(h, ys.max() + 2)
    x0, x1 = max(0, xs.min() - 6), min(w, xs.max() + 6)
    crop = Image.fromarray(out[y0:y1, x0:x1])

    # Resize to exact height 456
    nw = int(round(crop.width * TARGET_H / crop.height))
    res = crop.resize((nw, TARGET_H), Image.Resampling.LANCZOS)

    # Apply subtle bottom 24px fade-out like kael.png / aelion.png
    ra = np.array(res, dtype=np.float32)
    fade_h = 26
    grad = np.linspace(1.0, 0.0, fade_h, dtype=np.float32)[:, None]
    ra[-fade_h:, :, 3] *= grad
    return Image.fromarray(ra.clip(0, 255).astype(np.uint8))


def split_2x2(path: str, names: list[str]):
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    hw, hh = w // 2, h // 2
    boxes = [(0, 0, hw, hh), (hw, 0, w, hh), (0, hh, hw, h), (hw, hh, w, h)]
    saved = {}
    for name, box in zip(names, boxes):
        cell = im.crop(box)
        port = remove_white_bg(cell)
        out_path = os.path.join(PORT_DIR, f"{name}.png")
        port.save(out_path, optimize=True)
        saved[name] = port.size
        print(f"  [GEN] {name}.png -> {port.size}")
    return saved


def hsv_np(a):
    c = a[..., :3].astype(float) / 255.0
    mx = c.max(-1); mn = c.min(-1); d = mx - mn
    h = np.zeros_like(mx); m = d > 1e-6
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    i = m & (mx == r); h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & (mx != r); h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & (mx != r) & (mx != g); h[i] = (r - g)[i] / d[i] + 4
    return h * 60.0, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0.0), mx


def paint_mask(a, mask, hex_col, gain=1.0, lift=0.0, soft=1.0):
    v = a[..., :3].max(-1).astype(float) / 255.0 * gain + lift
    c = np.array([int(hex_col[i:i + 2], 16) for i in (1, 3, 5)], float)
    out = np.clip(v[..., None] * c * 1.18, 0, 255)
    if soft > 0:
        w = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soft)), float) / 255.0
    else:
        w = mask.astype(float)
    a[..., :3] = np.clip(a[..., :3] * (1 - w[..., None]) + out * w[..., None], 0, 255).astype(np.uint8)


def build_ch4_painted_portraits():
    """Create bespoke painterly portraits for the remaining 8 Ch4 characters matching their skeletal sprites."""
    def load_p(name):
        return Image.open(os.path.join(PORT_DIR, f"{name}.png")).convert("RGBA")

    def save_p(name, im):
        p = os.path.join(PORT_DIR, f"{name}.png")
        im.save(p, optimize=True)
        print(f"  [CH4] {name}.png -> {im.size}")

    # 1. Lorcan: warm chestnut hair, ochre-green & rust-red bard tunic, warm friendly tone
    im = load_p("ranger")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 42) & (s > 0.16) & (v > 0.36) & (yy < 220)
    hair = op & (yy < 210) & ~skin & (v < 0.55)
    cloak = op & (yy >= 195) & ~skin
    paint_mask(a, hair, "#7a4424", gain=1.15, lift=0.06, soft=1.2)
    paint_mask(a, cloak & (s > 0.12), "#6e7c3e", gain=1.08, lift=0.04, soft=1.2)
    paint_mask(a, cloak & (h < 40) & (v < 0.5), "#9e482c", gain=1.1, lift=0.05, soft=1.0)
    save_p("lorcan", Image.fromarray(a))

    # 2. Nessa: warm auburn-brown hair in bun, cream blouse + deep burgundy innkeeper apron/vest
    im = load_p("lady")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 40) & (s > 0.18) & (v > 0.42) & (yy < 250)
    hair = op & (yy < 235) & ~skin & (v < 0.55)
    clothes = op & (yy >= 220) & ~skin
    paint_mask(a, hair, "#7b3d24", gain=1.15, lift=0.05, soft=1.2)
    paint_mask(a, clothes & (v < 0.65), "#6e2a34", gain=1.15, lift=0.06, soft=1.2)
    paint_mask(a, clothes & (v >= 0.65), "#e6d8c0", gain=1.0, lift=0.02, soft=1.0)
    save_p("nessa", Image.fromarray(a))

    # 3. Garrod: broad soot-smudged blacksmith, dark brown beard/hair, heavy dark brown leather apron & charcoal sleeves
    im = load_p("garan")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 38) & (s > 0.22) & (v > 0.42) & (yy < 230)
    clothes = op & (yy >= 180) & ~skin
    paint_mask(a, clothes & (s > 0.2), "#5c3b24", gain=1.05, lift=0.04, soft=1.2)
    paint_mask(a, clothes & (s <= 0.2), "#3a3c44", gain=1.0, lift=0.04, soft=1.0)
    save_p("garrod", Image.fromarray(a))

    # 4. Hild: stern female guard captain, short dark steel-brown hair, brushed-steel armor & slate-blue cloak
    im = load_p("guard")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 40) & (s > 0.16) & (v > 0.40) & (yy < 230)
    cloth = op & (yy >= 195) & ~skin & (s > 0.18)
    paint_mask(a, cloth, "#3c5878", gain=1.1, lift=0.04, soft=1.2)
    save_p("hild", Image.fromarray(a))

    # 5. Runa: weary refugee mother, faded slate-grey shawl, patched ash-brown coat
    im = load_p("refugee_woman")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 38) & (s > 0.18) & (v > 0.42) & (yy < 270)
    shawl = op & (yy < 290) & ~skin & (v > 0.25)
    coat = op & (yy >= 270) & ~skin
    paint_mask(a, shawl, "#687484", gain=1.0, lift=0.04, soft=1.2)
    paint_mask(a, coat, "#5a4f48", gain=0.95, lift=0.04, soft=1.2)
    save_p("runa", Image.fromarray(a))

    # 6. Colm: small refugee boy, tousled dark brown hair, oversized grey wool tunic & frayed brown scarf
    im = load_p("village_boy")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 40) & (s > 0.18) & (v > 0.42) & (yy < 295)
    hair = op & (yy < 220) & ~skin & (v < 0.55)
    clothes = op & (yy >= 270) & ~skin
    paint_mask(a, hair, "#423024", gain=1.0, lift=0.04, soft=1.2)
    paint_mask(a, clothes, "#6b6e78", gain=0.98, lift=0.04, soft=1.2)
    save_p("colm", Image.fromarray(a))

    # 7. Pia: spirited town girl, warm brown hair, mustard-ochre & cream pinafore dress
    im = load_p("mira")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 40) & (s > 0.18) & (v > 0.44) & (yy < 245)
    hair = op & (yy < 235) & ~skin & (v < 0.55)
    clothes = op & (yy >= 230) & ~skin
    paint_mask(a, hair, "#6a4228", gain=1.1, lift=0.05, soft=1.2)
    paint_mask(a, clothes & (v < 0.72), "#c49438", gain=1.15, lift=0.05, soft=1.2)
    paint_mask(a, clothes & (v >= 0.72), "#eee4cf", gain=1.0, lift=0.02, soft=1.0)
    save_p("pia", Image.fromarray(a))

    # 8. Fergus: frail elderly refugee man, thin white hair & beard, tattered dark brown winter coat
    im = load_p("elder")
    a = np.array(im); h, s, v = hsv_np(a); op = a[..., 3] > 20
    yy = np.arange(a.shape[0])[:, None]
    skin = op & (h < 38) & (s > 0.2) & (v > 0.40) & (yy < 230)
    clothes = op & (yy >= 200) & ~skin
    paint_mask(a, clothes & (v < 0.65), "#4f3e34", gain=0.95, lift=0.04, soft=1.2)
    save_p("fergus", Image.fromarray(a))


if __name__ == "__main__":
    print("Splitting newly generated Ch3 & Ch4 portrait sheets...")
    split_2x2(find_art("ch3_portraits_a"), ["seraphina", "caelor", "oriel", "maelor"])
    split_2x2(find_art("ch3_portraits_b"), ["faelar", "ghazrak", "ambrose", "halric"])
    print("Building painterly matched Ch4 portraits...")
    build_ch4_painted_portraits()
    print("Done!")
