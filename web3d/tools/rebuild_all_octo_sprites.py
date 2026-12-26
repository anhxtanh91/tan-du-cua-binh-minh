#!/usr/bin/env python3
"""
Rebuild ALL in-game character, hero, ally, boss, monster, NPC, and critter sprites
for 'Tan Du Cua Binh Minh' (web3d) from unified Octopath Traveler II 32-bit HD-2D
master sheets.

Preserves exact filenames, canvas sizes, grid layouts, and foot anchors:
  - anim8/kael.png              : 1536x2048 (12x16 of 128x128, foot_y=118)
  - anim8/<std>.png             :  768x1024 (12x16 of  64x64,  foot_y=60)
  - anim8/<26_new_monsters>.png :  960x1920 (12x24 of  80x80,  foot_y=74, rows 16..23 attack)
  - hd2d/kael_actions.png       :  768x768  (6x6   of 128x128, foot_y=118)
  - hd2d/kael_diag.png          :  768x1536 (6x12  of 128x128, foot_y=118)
  - hd2d/thrall_combat.png      :  384x192  (6x3   of  64x64,  foot_y=60)
  - hd2d/guard_combat.png       :  384x192  (6x3   of  64x64,  foot_y=60)
  - allies/*.png                :   64x64   (32 files)
  - boss_hd/f01..f24.png        :   59x50   (24 files, Malakor)
  - boss_lyra/*.png             :   80x64   (14 files)
  - boss_guardian/*.png         :   72x80   (14 files)
  - boss_clara/*.png            :   72x64   (14 files)
"""

import glob
import math
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = os.path.join(ART_DIR, "scratch")
os.makedirs(SCRATCH_DIR, exist_ok=True)

OUTLINE_COLOR = (40, 24, 18, 255)


def find_art(prefix: str) -> str:
    matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.jpg")))
    if not matches:
        matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.png")))
    if not matches:
        raise FileNotFoundError(f"Master sheet not found for prefix: {prefix}")
    return matches[-1]


# ---------------------------------------------------------------------------
# 1. Border-BFS Magenta Chroma Key + Enclosed Gap Cleanup + De-Spill
# ---------------------------------------------------------------------------
def remove_magenta_bg(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.int16)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Broad magenta mask for border-connected flood fill
    is_mag = (
        (r > 155) & (b > 155) & (g < 130)
        & ((r - g) > 55) & ((b - g) > 55)
        & (np.abs(r - b) < 75)
    )
    # Very pure bright magenta mask for small enclosed holes (between legs/arms)
    is_pure_mag = (r > 200) & (b > 200) & (g < 75) & (np.abs(r - b) < 50)

    bg = np.zeros((h, w), dtype=bool)
    q = deque()

    # Seed from all 4 borders
    for x in range(w):
        if is_mag[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if is_mag[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_mag[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if is_mag[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_mag[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    # Also flood-fill enclosed pure #FF00FF pockets (gaps between legs/weapons)
    enclosed = is_pure_mag & (~bg)
    if enclosed.any():
        ey, ex = np.where(enclosed)
        for y0, x0 in zip(ey.tolist(), ex.tolist()):
            if bg[y0, x0]:
                continue
            bg[y0, x0] = True
            q.append((y0, x0))
            while q:
                cy, cx = q.popleft()
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_mag[ny, nx]:
                        bg[ny, nx] = True
                        q.append((ny, nx))

    out = np.array(rgba, dtype=np.uint8)
    out[bg, 3] = 0

    # Remove 1px bright magenta fringe pixels adjacent to transparent background
    for _ in range(2):
        alpha = out[:, :, 3] > 0
        adj_bg = np.zeros((h, w), dtype=bool)
        adj_bg[1:, :] |= ~alpha[:-1, :]
        adj_bg[:-1, :] |= ~alpha[1:, :]
        adj_bg[:, 1:] |= ~alpha[:, :-1]
        adj_bg[:, :-1] |= ~alpha[:, 1:]

        rr = out[:, :, 0].astype(np.int16)
        gg = out[:, :, 1].astype(np.int16)
        bb = out[:, :, 2].astype(np.int16)

        # Strongly pinkish edge pixels -> erase
        hard_fringe = alpha & adj_bg & (rr > 140) & (bb > 140) & ((rr - gg) > 45) & ((bb - gg) > 45)
        out[hard_fringe, 3] = 0

        # Mild magenta spill on edge outline -> convert to crisp dark warm-brown outline
        soft_spill = (out[:, :, 3] > 0) & adj_bg & ((rr - gg) > 22) & ((bb - gg) > 22)
        out[soft_spill, 0] = 44
        out[soft_spill, 1] = 28
        out[soft_spill, 2] = 22

    # Keep only the main connected foreground cluster (plus nearby fragments > 25px)
    alpha = out[:, :, 3] > 0
    visited = np.zeros((h, w), dtype=bool)
    comps = []
    ys, xs = np.where(alpha)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if visited[y0, x0]:
            continue
        comp = []
        dq = deque([(y0, x0)])
        visited[y0, x0] = True
        while dq:
            cy, cx = dq.popleft()
            comp.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dy == 0 and dx == 0:
                        continue
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and alpha[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        dq.append((ny, nx))
        comps.append(comp)
    if comps:
        max_len = max(len(c) for c in comps)
        min_keep = max(18, int(max_len * 0.008))
        for c in comps:
            if len(c) < min_keep:
                for cy, cx in c:
                    out[cy, cx, 3] = 0

    res = Image.fromarray(out, "RGBA")
    bbox = res.getbbox()
    if bbox:
        res = res.crop(bbox)
    return res


def extract_grid(sheet_path: str, cols: int, rows: int, names: list[str]) -> dict[str, Image.Image]:
    im = Image.open(sheet_path).convert("RGBA")
    w, h = im.size
    cw, ch = w / cols, h / rows
    out = {}
    for idx, name in enumerate(names):
        if not name:
            continue
        r = idx // cols
        c = idx % cols
        # Slight 1% inner margin so adjacent cells never bleed in
        x0 = int(round(c * cw + cw * 0.01))
        y0 = int(round(r * ch + ch * 0.01))
        x1 = int(round((c + 1) * cw - cw * 0.01))
        y1 = int(round((r + 1) * ch - ch * 0.01))
        cell = im.crop((x0, y0, x1, y1))
        out[name] = remove_magenta_bg(cell)
    return out


# ---------------------------------------------------------------------------
# 2. Crisp Pixel-Art Scaling & Outline Sharpening
# ---------------------------------------------------------------------------
def fit_pixel_sprite(src: Image.Image, target_h: int, max_w: int) -> Image.Image:
    sw, sh = src.size
    if sw == 0 or sh == 0:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    scale = min(target_h / sh, max_w / sw)
    nw = max(4, int(round(sw * scale)))
    nh = max(4, int(round(sh * scale)))

    # Premultiplied-like clean downscale: resize RGB and Alpha separately
    rgb = src.convert("RGB").resize((nw, nh), Image.Resampling.LANCZOS)
    a = src.split()[3].resize((nw, nh), Image.Resampling.LANCZOS)

    rgb_arr = np.array(rgb, dtype=np.uint8)
    a_arr = np.array(a, dtype=np.uint8)

    # Crisp pixel alpha threshold (zero fuzzy halo!)
    solid = a_arr >= 112
    out = np.zeros((nh, nw, 4), dtype=np.uint8)
    out[:, :, :3] = rgb_arr
    out[:, :, 3] = np.where(solid, 255, 0)

    # Boost micro-contrast slightly for crisp 32-bit pixel readability
    img = Image.fromarray(out, "RGBA")
    r_c, g_c, b_c, a_c = img.split()
    rgb_enh = ImageEnhance.Sharpness(Image.merge("RGB", (r_c, g_c, b_c))).enhance(1.25)
    rgb_enh = ImageEnhance.Contrast(rgb_enh).enhance(1.06)
    img = Image.merge("RGBA", (*rgb_enh.split(), a_c))

    # Clean any residual pinkish edge pixels after downscaling
    arr = np.array(img, dtype=np.uint8)
    alpha = arr[:, :, 3] > 0
    adj_bg = np.zeros((nh, nw), dtype=bool)
    adj_bg[1:, :] |= ~alpha[:-1, :]
    adj_bg[:-1, :] |= ~alpha[1:, :]
    adj_bg[:, 1:] |= ~alpha[:, :-1]
    adj_bg[:, :-1] |= ~alpha[:, 1:]
    rr = arr[:, :, 0].astype(np.int16)
    gg = arr[:, :, 1].astype(np.int16)
    bb = arr[:, :, 2].astype(np.int16)
    spill = alpha & adj_bg & ((rr - gg) > 28) & ((bb - gg) > 28) & (rr > 100) & (bb > 100)
    arr[spill, 0] = 42
    arr[spill, 1] = 26
    arr[spill, 2] = 20

    # Ensure crisp dark outer edge on light-colored perimeter pixels
    lum = (rr * 3 + gg * 6 + bb) // 10
    bright_edge = alpha & adj_bg & (lum > 145)
    # Darken slightly rather than replacing completely so hair/robes keep hue
    arr[bright_edge, 0] = (arr[bright_edge, 0].astype(np.int16) * 45 // 100).clip(0, 255)
    arr[bright_edge, 1] = (arr[bright_edge, 1].astype(np.int16) * 40 // 100).clip(0, 255)
    arr[bright_edge, 2] = (arr[bright_edge, 2].astype(np.int16) * 38 // 100).clip(0, 255)

    return Image.fromarray(arr, "RGBA")


# ---------------------------------------------------------------------------
# 3. Synthesize Back View (N, NW, NE) & Side Turn (E, W) from Front Sprite
# ---------------------------------------------------------------------------
def make_back_view(front: Image.Image, kind: str = "humanoid") -> Image.Image:
    """
    Create a cohesive Octopath II back-facing sprite from the front sprite:
    - Humanoids: cover facial area with back-of-hair/hood/helmet + cloak/back tunic shading.
    - Non-humanoids / quadrupeds / monsters: darken front face details and apply rear-rim shading.
    """
    arr = np.array(front, dtype=np.uint8).copy()
    h, w, _ = arr.shape
    alpha = arr[:, :, 3] > 0

    if kind in ("humanoid", "robed"):
        # Sample hair/helmet/hood color from top 8%..24% of sprite
        top_y0, top_y1 = max(1, int(h * 0.06)), max(3, int(h * 0.24))
        top_region = arr[top_y0:top_y1, :, :3][alpha[top_y0:top_y1, :]]
        # Filter out very dark outline pixels
        if len(top_region) > 0:
            lums = top_region.mean(axis=1)
            non_dark = top_region[lums > 42]
            hair_col = np.median(non_dark if len(non_dark) > 4 else top_region, axis=0)
        else:
            hair_col = np.array([95, 65, 45])

        # Sample torso/back garment color from 44%..68%
        mid_y0, mid_y1 = int(h * 0.44), int(h * 0.68)
        mid_region = arr[mid_y0:mid_y1, :, :3][alpha[mid_y0:mid_y1, :]]
        if len(mid_region) > 0:
            lums = mid_region.mean(axis=1)
            non_dark = mid_region[lums > 42]
            back_col = np.median(non_dark if len(non_dark) > 4 else mid_region, axis=0)
        else:
            back_col = np.array([85, 70, 58])

        # Paint back of head/hair over the inner face oval (y = 16%..42%, inner head width)
        fy0, fy1 = int(h * 0.16), int(h * 0.42)
        head_cx = w * 0.5
        max_head_r = w * 0.28
        for y in range(fy0, min(fy1, h)):
            xs = np.where(alpha[y])[0]
            if len(xs) < 4:
                continue
            x_min = max(int(xs[0] + 1), int(head_cx - max_head_r))
            x_max = min(int(xs[-1] - 1), int(head_cx + max_head_r))
            if x_max <= x_min:
                continue
            t = (y - fy0) / max(1, fy1 - fy0)
            shade = 1.06 - 0.34 * t
            cx = (x_min + x_max) * 0.5
            half_w = max(1.0, (x_max - x_min) * 0.5)
            for x in range(x_min, x_max + 1):
                if not alpha[y, x]:
                    continue
                dx = abs(x - cx) / half_w
                cyl = 1.0 - 0.22 * (dx * dx)
                strand = 0.94 + 0.12 * (((x * 3 + y) % 5) / 4.0)
                f = shade * cyl * strand
                if t > 0.85 and arr[y, x, :3].mean() < 55:
                    continue
                col = np.clip(hair_col * f, 22, 245)
                arr[y, x, :3] = col.astype(np.uint8)

        # Subtle back-of-cloak / back-of-torso unification (45%..72%)
        ty0, ty1 = int(h * 0.45), int(h * 0.72)
        for y in range(ty0, min(ty1, h)):
            xs = np.where(alpha[y])[0]
            if len(xs) < 5:
                continue
            x_min, x_max = xs[0] + 2, xs[-1] - 2
            cx = (x_min + x_max) * 0.5
            half_w = max(1.0, (x_max - x_min) * 0.5)
            for x in range(max(0, x_min), min(w, x_max + 1)):
                if not alpha[y, x]:
                    continue
                # Blend 45% toward uniform shaded back cloth so front buttons/clasps fade
                dx = abs(x - cx) / half_w
                if dx < 0.72 and arr[y, x, :3].mean() > 50:
                    fold = 0.88 + 0.14 * math.cos(dx * math.pi * 2.0)
                    target = np.clip(back_col * fold * 0.90, 20, 235)
                    arr[y, x, :3] = np.clip(arr[y, x, :3] * 0.48 + target * 0.52, 18, 240).astype(np.uint8)
    else:
        # Non-humanoid / monster / quadruped back view: slightly darker rear-lit shading
        arr[:, :, :3] = np.clip(arr[:, :, :3].astype(np.float32) * 0.84, 0, 255).astype(np.uint8)
        # Rim highlight along top silhouette
        for x in range(w):
            ys = np.where(alpha[:, x])[0]
            if len(ys) > 2:
                y_top = ys[0] + 1
                if y_top < h and alpha[y_top, x]:
                    arr[y_top, x, :3] = np.clip(arr[y_top, x, :3].astype(np.int16) + 28, 0, 255).astype(np.uint8)

    return Image.fromarray(arr, "RGBA")


def make_8dir_bases(front: Image.Image, kind: str = "humanoid") -> dict[int, Image.Image]:
    """
    Return base sprites for all 8 directions:
      0:S, 1:SW, 2:W, 3:NW, 4:N, 5:NE, 6:E, 7:SE
    Master sprites face slightly right (SE/S).
    """
    w, h = front.size
    back = make_back_view(front, kind)

    def h_squeeze(im: Image.Image, ratio: float) -> Image.Image:
        nw = max(4, int(round(im.size[0] * ratio)))
        rgb = im.convert("RGB").resize((nw, im.size[1]), Image.Resampling.NEAREST)
        a = im.split()[3].resize((nw, im.size[1]), Image.Resampling.NEAREST)
        return Image.merge("RGBA", (*rgb.split(), a))

    # Front & side views
    s_im = front
    se_im = front
    e_im = h_squeeze(front, 0.90)
    sw_im = front.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    w_im = e_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    # Back & rear-diagonal views
    n_im = back
    ne_im = h_squeeze(back, 0.94)
    nw_im = ne_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    return {
        0: s_im,
        1: sw_im,
        2: w_im,
        3: nw_im,
        4: n_im,
        5: ne_im,
        6: e_im,
        7: se_im,
    }


# ---------------------------------------------------------------------------
# 4. Crisp Articulated Frame Builders (Idle, Walk, Attack, Actions)
# ---------------------------------------------------------------------------
def place_foot(canvas_size: tuple[int, int], sprite: Image.Image, foot_y: int, dx: int = 0, dy: int = 0) -> Image.Image:
    cw, ch = canvas_size
    sw, sh = sprite.size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2 + dx
    py = foot_y - sh + dy
    canvas.paste(sprite, (px, py), sprite)
    return canvas


def build_idle_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, f_idx: int, n_frames: int, kind: str = "humanoid") -> Image.Image:
    phase = 2.0 * math.pi * f_idx / n_frames
    sw, sh = base.size

    if kind == "flier":
        # Smooth hover + subtle wing-scale flutter
        hover_y = int(round(math.sin(phase) * 3.0))
        wing_scale = 1.0 + 0.05 * math.cos(phase * 2.0)
        nw = max(4, int(round(sw * wing_scale)))
        sp = base.resize((nw, sh), Image.Resampling.NEAREST)
        return place_foot(canvas_size, sp, foot_y - 3, dx=0, dy=hover_y)

    # Split upper body (breathing rise) and lower feet (planted on ground!)
    split_y = int(sh * 0.68)
    upper = base.crop((0, 0, sw, split_y))
    lower = base.crop((0, split_y, sw, sh))

    breath_y = -1 if math.sin(phase) > 0.35 else 0
    sway_x = 0

    cw, ch = canvas_size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2
    py = foot_y - sh
    # Draw planted lower body first, then breathing upper body
    canvas.paste(lower, (px, py + split_y), lower)
    canvas.paste(upper, (px + sway_x, py + breath_y), upper)
    return canvas


def build_walk_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, dir_idx: int, f_idx: int, n_frames: int, kind: str = "humanoid") -> Image.Image:
    phase = 2.0 * math.pi * f_idx / n_frames
    sw, sh = base.size

    if kind == "flier":
        hover_y = int(round(math.sin(phase * 2.0) * 3.5))
        flap = 1.0 + 0.09 * math.sin(phase * 2.0)
        nw = max(4, int(round(sw * flap)))
        nh = max(4, int(round(sh * (1.0 - 0.05 * math.sin(phase * 2.0)))))
        sp = base.resize((nw, nh), Image.Resampling.NEAREST)
        return place_foot(canvas_size, sp, foot_y - 4, dx=0, dy=hover_y)

    if kind == "slime":
        # Bouncy squash & stretch hop!
        hop = abs(math.sin(phase))
        sx = 1.08 - 0.14 * hop
        sy = 0.90 + 0.16 * hop
        nw = max(4, int(round(sw * sx)))
        nh = max(4, int(round(sh * sy)))
        sp = base.resize((nw, nh), Image.Resampling.NEAREST)
        dy = -int(round(hop * 5.0))
        return place_foot(canvas_size, sp, foot_y, dx=0, dy=dy)

    if kind == "robed":
        # Long dress/robe walk: keep skirt intact (no split!), gentle hem sway + crisp vertical walk bob
        split_y = int(sh * 0.72)
        upper = base.crop((0, 0, sw, split_y))
        lower = base.crop((0, split_y, sw, sh))
        stride = math.sin(phase)
        dir_sign = -1 if dir_idx in (1, 2, 3) else (1 if dir_idx in (5, 6, 7) else 0)
        bob_y = -int(round(abs(stride) * 2.0))
        hem_dx = int(round(stride * 1.2))
        lean_x = dir_sign * (1 if abs(stride) > 0.4 else 0)
        cw, ch = canvas_size
        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        px = (cw - sw) // 2
        py = foot_y - sh
        canvas.paste(lower, (px + hem_dx, py + split_y + (bob_y // 2)), lower)
        canvas.paste(upper, (px + lean_x, py + bob_y), upper)
        return canvas

    # Humanoid & Quadruped articulated stride
    split_y = int(sh * (0.68 if kind == "humanoid" else 0.58))
    upper = base.crop((0, 0, sw, split_y))
    mid_x = sw // 2
    left_leg = base.crop((0, split_y, mid_x, sh))
    right_leg = base.crop((mid_x, split_y, sw, sh))

    stride = math.sin(phase)
    # Facing vector for directional lean & stride axis
    # 0:S, 1:SW, 2:W, 3:NW, 4:N, 5:NE, 6:E, 7:SE
    side_facing = dir_idx in (1, 2, 3, 5, 6, 7)
    dir_sign = -1 if dir_idx in (1, 2, 3) else (1 if dir_idx in (5, 6, 7) else 0)

    # Alternating leg lift & swing
    l_lift = -int(round(max(0.0, stride) * (2.6 if sh >= 40 else 1.8)))
    r_lift = -int(round(max(0.0, -stride) * (2.6 if sh >= 40 else 1.8)))
    if side_facing:
        l_dx = int(round(stride * (3.0 if sh >= 40 else 2.0)))
        r_dx = -l_dx
    else:
        l_dx = 0
        r_dx = 0

    # Natural vertical walk bob (highest on passing stride, lowest on plant)
    bob_y = -int(round(abs(stride) * (2.2 if sh >= 40 else 1.5)))
    lean_x = dir_sign * (1 if abs(stride) > 0.35 else 0)

    cw, ch = canvas_size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2
    py = foot_y - sh

    # Paste legs first, then upper torso so torso overlaps hips cleanly with zero gaps!
    canvas.paste(left_leg, (px + l_dx, py + split_y + l_lift), left_leg)
    canvas.paste(right_leg, (px + mid_x + r_dx, py + split_y + r_lift), right_leg)
    canvas.paste(upper, (px + lean_x, py + bob_y), upper)
    # Fill any 1px hip seam between torso and lifted leg using original mid row
    if bob_y < 0:
        seam = base.crop((0, max(0, split_y - 2), sw, min(sh, split_y + 1)))
        canvas.paste(seam, (px + lean_x, py + split_y - 1 + bob_y // 2), seam)

    return canvas


def draw_slash_arc(canvas: Image.Image, cx: int, cy: int, radius: int, dir_idx: int, progress: float, color: tuple[int, int, int]) -> None:
    """Draw a crisp pixel-art Octopath II crescent strike arc."""
    draw = ImageDraw.Draw(canvas)
    # Direction angles in degrees (PIL arc: 0=East, 90=South, 180=West, 270=North)
    dir_angles = {0: 90, 1: 135, 2: 180, 3: 225, 4: 270, 5: 315, 6: 0, 7: 45}
    base_ang = dir_angles.get(dir_idx, 0)
    span = 110
    start = base_ang - span // 2 + int((progress - 0.5) * 45)
    end = start + int(span * (0.65 + 0.35 * math.sin(progress * math.pi)))
    alpha = int(230 * math.sin(progress * math.pi))
    if alpha < 30:
        return
    bbox = [cx - radius, cy - radius, cx + radius, cy + radius]
    r, g, b = color
    draw.arc(bbox, start=start, end=end, fill=(r, g, b, alpha), width=3)
    inner = [cx - radius + 2, cy - radius + 2, cx + radius - 2, cy + radius - 2]
    draw.arc(inner, start=start + 10, end=end - 10, fill=(255, 250, 235, min(255, alpha + 20)), width=1)


def build_attack_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, dir_idx: int, f_idx: int, n_frames: int, accent: tuple[int, int, int]) -> Image.Image:
    """12-frame monster attack: 0..4 windup, 5..8 lunge+slash, 9..11 recover."""
    dir_vecs = {
        0: (0, 1), 1: (-0.7, 0.7), 2: (-1, 0), 3: (-0.7, -0.7),
        4: (0, -1), 5: (0.7, -0.7), 6: (1, 0), 7: (0.7, 0.7),
    }
    vx, vy = dir_vecs[dir_idx]
    cw, ch = canvas_size

    if f_idx <= 4:
        t = f_idx / 4.0
        dx = int(round(-vx * 5.0 * t))
        dy = int(round(-vy * 2.0 * t + 2.0 * t))
        sp = base
        # Slight crouch squash on peak windup
        if f_idx >= 3:
            sw, sh = base.size
            sp = base.resize((int(sw * 1.05), max(4, int(sh * 0.94))), Image.Resampling.NEAREST)
        frame = place_foot(canvas_size, sp, foot_y, dx=dx, dy=dy)
        # Subtle warning spark on frame 4
        if f_idx == 4:
            draw = ImageDraw.Draw(frame)
            sx = cw // 2 + int(vx * 12)
            sy = foot_y - base.size[1] // 2 + int(vy * 8)
            draw.ellipse([sx - 3, sy - 3, sx + 3, sy + 3], fill=(255, 245, 200, 220))
        return frame

    elif f_idx <= 8:
        t = (f_idx - 4) / 4.0
        lunge = math.sin(t * math.pi * 0.85)
        dx = int(round(vx * 9.0 * lunge))
        dy = int(round(vy * 4.0 * lunge - 2.0 * lunge))
        frame = place_foot(canvas_size, base, foot_y, dx=dx, dy=dy)
        cx = cw // 2 + int(vx * 14)
        cy = foot_y - base.size[1] // 2 + int(vy * 8)
        draw_slash_arc(frame, cx, cy, radius=max(14, base.size[0] // 2), dir_idx=dir_idx, progress=t, color=accent)
        return frame

    else:
        t = (f_idx - 8) / 4.0
        dx = int(round(vx * 5.0 * (1.0 - t)))
        dy = int(round(vy * 2.0 * (1.0 - t)))
        return place_foot(canvas_size, base, foot_y, dx=dx, dy=dy)


# ---------------------------------------------------------------------------
# 5. Sheet Assembly Functions
# ---------------------------------------------------------------------------
def build_anim8_sheet(
    master_cutout: Image.Image,
    cell_size: int,
    foot_y: int,
    target_h: int,
    max_w: int,
    has_attack: bool = False,
    kind: str = "humanoid",
    accent: tuple[int, int, int] = (255, 215, 130),
) -> Image.Image:
    fitted = fit_pixel_sprite(master_cutout, target_h=target_h, max_w=max_w)
    bases = make_8dir_bases(fitted, kind=kind)
    rows = 24 if has_attack else 16
    cols = 12
    sheet = Image.new("RGBA", (cols * cell_size, rows * cell_size), (0, 0, 0, 0))
    cs = (cell_size, cell_size)

    for d in range(8):
        b = bases[d]
        # Rows 0..7: Idle
        for f in range(cols):
            fr = build_idle_frame(b, cs, foot_y, f, cols, kind=kind)
            sheet.paste(fr, (f * cell_size, d * cell_size), fr)
        # Rows 8..15: Walk
        for f in range(cols):
            fr = build_walk_frame(b, cs, foot_y, d, f, cols, kind=kind)
            sheet.paste(fr, (f * cell_size, (d + 8) * cell_size), fr)
        # Rows 16..23: Attack (for 80x80 monsters)
        if has_attack:
            for f in range(cols):
                fr = build_attack_frame(b, cs, foot_y, d, f, cols, accent=accent)
                sheet.paste(fr, (f * cell_size, (d + 16) * cell_size), fr)

    return sheet


def build_kael_actions_and_diag(kael_cutout: Image.Image) -> tuple[Image.Image, Image.Image]:
    """
    Build hd2d/kael_actions.png (768x768, 6x6 of 128x128, foot_y=118)
    and hd2d/kael_diag.png (768x1536, 6x12 of 128x128, foot_y=118)
    from the new Octopath II Kael master.
    """
    cs = (128, 128)
    foot_y = 118
    fitted = fit_pixel_sprite(kael_cutout, target_h=68, max_w=56)
    bases = make_8dir_bases(fitted, kind="humanoid")
    right_b = bases[6]  # Facing right (flip_h handles left)

    actions = Image.new("RGBA", (6 * 128, 6 * 128), (0, 0, 0, 0))

    # Row 0: Sprint (6 frames, dynamic forward lean + rapid stride)
    for f in range(6):
        fr = build_walk_frame(right_b, cs, foot_y, 6, f * 2, 12, kind="humanoid")
        # Slight forward horizontal shear for heroic sprint posture
        fr = fr.transform(cs, Image.Transform.AFFINE, (1, 0.10, -8, 0, 1, 0), resample=Image.Resampling.NEAREST)
        actions.paste(fr, (f * 128, 0), fr)

    # Rows 1, 2, 3: 3-hit Sword Combo (6 frames each)
    combo_colors = [(255, 235, 160), (255, 195, 110), (255, 150, 95)]
    for combo in range(3):
        col = combo_colors[combo]
        for f in range(6):
            # Map 6 frames into attack arc
            t = f / 5.0
            if f <= 1:
                dx, dy = -4 - combo, 1
                fr = place_foot(cs, right_b, foot_y, dx=dx, dy=dy)
            elif f <= 4:
                lunge = math.sin(((f - 1) / 3.0) * math.pi * 0.85)
                dx = int(round((10 + combo * 2) * lunge))
                dy = -int(round(2 * lunge))
                fr = place_foot(cs, right_b, foot_y, dx=dx, dy=dy)
                draw_slash_arc(fr, 64 + 18 + combo * 2, 82 - combo * 4, radius=24 + combo * 3, dir_idx=6, progress=(f - 1) / 3.5, color=col)
            else:
                fr = place_foot(cs, right_b, foot_y, dx=3, dy=0)
            actions.paste(fr, (f * 128, (combo + 1) * 128), fr)

    # Row 4: Dash / Evade (6 frames, low forward lunge + wind streaks)
    for f in range(6):
        t = math.sin((f / 5.0) * math.pi)
        sw, sh = right_b.size
        crouch = right_b.resize((int(sw * (1.0 + 0.14 * t)), max(8, int(sh * (1.0 - 0.15 * t)))), Image.Resampling.NEAREST)
        fr = place_foot(cs, crouch, foot_y, dx=int(round(12 * t)), dy=-int(round(3 * t)))
        if 1 <= f <= 4:
            draw = ImageDraw.Draw(fr)
            for ly in (72, 86, 98):
                draw.line([(28, ly), (46 + int(8 * t), ly)], fill=(235, 245, 255, 175), width=2)
        actions.paste(fr, (f * 128, 4 * 128), fr)

    # Row 5: Guard & Parry (frame 0=guard, 1=parry flash, 2=parry follow, 3..5=hold)
    for f in range(6):
        fr = place_foot(cs, right_b, foot_y, dx=-2 if f == 0 else (3 if f == 1 else 0), dy=1)
        draw = ImageDraw.Draw(fr)
        if f in (1, 2):
            # Golden parry spark glint
            r = 16 if f == 1 else 10
            cx, cy = 80, 78
            draw.line([(cx - r, cy), (cx + r, cy)], fill=(255, 245, 180, 230), width=2)
            draw.line([(cx, cy - r), (cx, cy + r)], fill=(255, 245, 180, 230), width=2)
        actions.paste(fr, (f * 128, 5 * 128), fr)

    # hd2d/kael_diag.png (6x12 of 128x128): 4 diag dirs (SW=1, NW=3, NE=5, SE=7) x 3 combos
    diag = Image.new("RGBA", (6 * 128, 12 * 128), (0, 0, 0, 0))
    diag_dirs = [1, 3, 5, 7]
    for di, d_code in enumerate(diag_dirs):
        b = bases[d_code]
        vx = -0.7 if d_code in (1, 3) else 0.7
        vy = 0.7 if d_code in (1, 7) else -0.7
        for combo in range(3):
            row = di * 3 + combo
            col = combo_colors[combo]
            for f in range(6):
                if f <= 1:
                    fr = place_foot(cs, b, foot_y, dx=int(-vx * 5), dy=int(-vy * 3))
                elif f <= 4:
                    lunge = math.sin(((f - 1) / 3.0) * math.pi * 0.85)
                    fr = place_foot(cs, b, foot_y, dx=int(vx * 11 * lunge), dy=int(vy * 6 * lunge))
                    draw_slash_arc(fr, 64 + int(vx * 20), 82 + int(vy * 14), radius=24 + combo * 3, dir_idx=d_code, progress=(f - 1) / 3.5, color=col)
                else:
                    fr = place_foot(cs, b, foot_y, dx=int(vx * 3), dy=int(vy * 2))
                diag.paste(fr, (f * 128, row * 128), fr)

    return actions, diag


def build_combat_6x3(cutout: Image.Image, target_h: int, max_w: int, accent: tuple[int, int, int]) -> Image.Image:
    """Build 384x192 (6x3 of 64x64, foot_y=60) for hd2d/thrall_combat.png & guard_combat.png."""
    cs = (64, 64)
    foot_y = 60
    fitted = fit_pixel_sprite(cutout, target_h=target_h, max_w=max_w)
    sheet = Image.new("RGBA", (6 * 64, 3 * 64), (0, 0, 0, 0))
    for f in range(6):
        fr0 = build_idle_frame(fitted, cs, foot_y, f * 2, 12, kind="humanoid")
        fr1 = build_walk_frame(fitted, cs, foot_y, 6, f * 2, 12, kind="humanoid")
        fr2 = build_attack_frame(fitted, cs, foot_y, 6, f * 2, 12, accent=accent)
        sheet.paste(fr0, (f * 64, 0), fr0)
        sheet.paste(fr1, (f * 64, 64), fr1)
        sheet.paste(fr2, (f * 64, 128), fr2)
    return sheet


def build_boss_set(cutout: Image.Image, out_dir: str, size: tuple[int, int], accent: tuple[int, int, int]) -> None:
    """Build 14-file boss animation set: idle_0..5, cast_0..3, slam_0..3."""
    w, h = size
    foot_y = h - 4
    fitted = fit_pixel_sprite(cutout, target_h=int(h * 0.86), max_w=int(w * 0.88))

    # idle_0..5
    for i in range(6):
        fr = build_idle_frame(fitted, size, foot_y, i * 2, 12, kind="humanoid")
        fr.save(os.path.join(out_dir, f"idle_{i}.png"))

    # cast_0..3 (levitating slightly + glowing magic aura rings)
    for i in range(4):
        lift = -int(round(math.sin((i + 1) / 4.0 * math.pi) * 4))
        fr = place_foot(size, fitted, foot_y, dx=0, dy=lift)
        draw = ImageDraw.Draw(fr)
        r, g, b = accent
        rad = 12 + i * 5
        cx, cy = w // 2, h // 2
        draw.ellipse([cx - rad, cy - rad // 2, cx + rad, cy + rad // 2], outline=(r, g, b, 190 - i * 25), width=2)
        fr.save(os.path.join(out_dir, f"cast_{i}.png"))

    # slam_0..3 (windup rise -> heavy slam down + shockwave)
    slam_dy = [-5, -8, 2, 0]
    for i in range(4):
        sp = fitted
        if i == 2:
            sw, sh = fitted.size
            sp = fitted.resize((min(w, int(sw * 1.08)), max(8, int(sh * 0.92))), Image.Resampling.NEAREST)
        fr = place_foot(size, sp, foot_y, dx=0, dy=slam_dy[i])
        if i >= 2:
            draw = ImageDraw.Draw(fr)
            r, g, b = accent
            rw = 18 + (i - 2) * 12
            draw.ellipse([w // 2 - rw, foot_y - 6, w // 2 + rw, foot_y + 2], outline=(r, g, b, 220), width=2)
        fr.save(os.path.join(out_dir, f"slam_{i}.png"))


def build_malakor_hd(cutout: Image.Image, out_dir: str) -> None:
    """Build 24-file boss_hd/f01..f24.png (59x50) for Malakor."""
    size = (59, 50)
    foot_y = 48
    fitted = fit_pixel_sprite(cutout, target_h=44, max_w=54)
    for i in range(24):
        if i < 8:
            fr = build_idle_frame(fitted, size, foot_y, i, 8, kind="humanoid")
        elif i < 16:
            # Heavy dark-knight lunge / greatsword cleave
            fr = build_attack_frame(fitted, size, foot_y, 2, int((i - 8) * 1.5), 12, accent=(185, 95, 255))
        else:
            # Dark aura charge & slam
            t = (i - 16) / 7.0
            dy = -int(round(math.sin(t * math.pi) * 4))
            fr = place_foot(size, fitted, foot_y, dx=0, dy=dy)
            if i in (18, 19, 20, 21):
                draw = ImageDraw.Draw(fr)
                rad = 10 + (i - 18) * 4
                draw.ellipse([29 - rad, 26 - rad // 2, 29 + rad, 26 + rad // 2], outline=(190, 90, 255, 190), width=1)
        fr.save(os.path.join(out_dir, f"f{i + 1:02d}.png"))


def build_allies_set(heroes: dict[str, Image.Image], out_dir: str) -> None:
    """Rebuild all 32 files in web3d/public/assets/allies/ (64x64, foot_y=60)."""
    cs = (64, 64)
    foot_y = 60

    # Aelion (idle_0..3, shoot_0..3)
    ael = fit_pixel_sprite(heroes["aelion"], target_h=45, max_w=42)
    for i in range(4):
        build_idle_frame(ael, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"aelion_idle_{i}.png"))
        fr = place_foot(cs, ael, foot_y, dx=(-2 if i == 0 else (2 if i == 2 else 0)), dy=0)
        if i in (1, 2):
            draw = ImageDraw.Draw(fr)
            # Golden light bow glint
            draw.ellipse([42, 28, 50, 36], fill=(255, 240, 150, 220))
        fr.save(os.path.join(out_dir, f"aelion_shoot_{i}.png"))

    # Thrain (idle_0..3, slam_0..3) - stout dwarf!
    thr = fit_pixel_sprite(heroes["thrain"], target_h=37, max_w=44)
    for i in range(4):
        build_idle_frame(thr, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"thrain_idle_{i}.png"))
        fr = build_attack_frame(thr, cs, foot_y, 6, [1, 4, 6, 10][i], 12, accent=(255, 190, 95))
        fr.save(os.path.join(out_dir, f"thrain_slam_{i}.png"))

    # Lyra (idle_0..3, walk_0..3)
    lyr = fit_pixel_sprite(heroes["lyra"], target_h=44, max_w=40)
    for i in range(4):
        build_idle_frame(lyr, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"lyra_idle_{i}.png"))
        build_walk_frame(lyr, cs, foot_y, 0, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"lyra_walk_{i}.png"))

    # Lyra Dark (idle_0..3, cast_0..3)
    ld = fit_pixel_sprite(heroes["lyra_dark"], target_h=45, max_w=42)
    for i in range(4):
        build_idle_frame(ld, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"lyra_dark_idle_{i}.png"))
        fr = place_foot(cs, ld, foot_y, dx=0, dy=-2 if i in (1, 2) else 0)
        if i in (1, 2):
            draw = ImageDraw.Draw(fr)
            draw.ellipse([18, 22, 46, 46], outline=(190, 95, 255, 200), width=2)
        fr.save(os.path.join(out_dir, f"lyra_dark_cast_{i}.png"))


# ---------------------------------------------------------------------------
# 6. Main Pipeline
# ---------------------------------------------------------------------------
def main():
    print("Extracting all Octopath Traveler II master cutouts...")
    cutouts: dict[str, Image.Image] = {}

    # Heroes & Key Story Characters (4x2)
    cutouts.update(extract_grid(find_art("octo_heroes_allies"), 4, 2, [
        "kael", "lyra", "lyra_dark", "aelion",
        "thrain", "traitor", "maren", "garan",
    ]))

    # 4 Bosses (2x2)
    bosses = extract_grid(find_art("octo_bosses_sheet"), 2, 2, [
        "malakor", "boss_lyra",
        "boss_guardian", "boss_clara",
    ])

    # Monsters Batch 1 (3x3)
    cutouts.update(extract_grid(find_art("octo_monsters_b1"), 3, 3, [
        "thrall", "iron_guard", "knight",
        "ghost", "slime", "coral",
        "goblin", "goblin_spear", "goblin_bow",
    ]))

    # Monsters Batch 2 (3x3)
    cutouts.update(extract_grid(find_art("octo_monsters_b2"), 3, 3, [
        "goblin_bomb", "goblin_shaman", "goblin_rider",
        "orc", "orc_axe", "orc_chief",
        "skeleton", "skeleton_bow", "troll",
    ]))

    # Monsters Batch 3 (3x3)
    cutouts.update(extract_grid(find_art("octo_monsters_b3"), 3, 3, [
        "bat", "boar", "golem",
        "harpy", "ice_wisp", "imp",
        "lizard", "mimic", "minotaur",
    ]))

    # Monsters Batch 4 (4x2)
    cutouts.update(extract_grid(find_art("octo_monsters_b4"), 4, 2, [
        "mushroom", "necromancer", "scorpion", "spider",
        "treant", "wolf", "wolf_grey", "wolf_silver",
    ]))

    # NPCs Batch 1 (3x3)
    cutouts.update(extract_grid(find_art("octo_npcs_b1"), 3, 3, [
        "aldous", "bard", "bram",
        "doran", "hanna", "lena",
        "orin", "toma", "vex",
    ]))

    # NPCs Batch 2 (3x3)
    cutouts.update(extract_grid(find_art("octo_npcs_b2"), 3, 3, [
        "guard", "guard1", "guard2",
        "hq_g1", "hq_g2", "pg1",
        "pg2", "ranger", "smith",
    ]))

    # NPCs Batch 3 (3x3)
    cutouts.update(extract_grid(find_art("octo_npcs_b3"), 3, 3, [
        "boy", "boy1", "boy2",
        "kid", "girl", "farmer",
        "porter", "shopper", "walker",
    ]))

    # NPCs Batch 4 (3x3)
    cutouts.update(extract_grid(find_art("octo_npcs_b4"), 3, 3, [
        "elder_f", "grandma", "oldwoman",
        "elder_m", "oldman", "oldman1",
        "oldman2", "sage", "mage",
    ]))

    # NPCs Batch 5 (3x2)
    cutouts.update(extract_grid(find_art("octo_npcs_b5"), 3, 2, [
        "lady", "lord", "noble",
        "merchant", "tide", "",
    ]))

    # Critters (4x2)
    crit = extract_grid(find_art("octo_critters"), 4, 2, [
        "cat", "chick_b", "chick_w", "chick_y",
        "dog1", "dog2", "dog3", "gull1",
    ])
    cutouts.update(crit)
    # chick_w2 & gull2 are subtle mirrored/tinted variants of chick_w & gull1
    cutouts["chick_w2"] = crit["chick_w"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    cutouts["gull2"] = crit["gull1"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    print(f"Extracted {len(cutouts)} anim8 cutouts + {len(bosses)} boss cutouts!")

    # Verify we cover 100% of existing anim8 PNGs
    anim8_dir = os.path.join(ASSETS_DIR, "anim8")
    existing = sorted(os.path.splitext(f)[0] for f in os.listdir(anim8_dir) if f.endswith(".png"))
    missing = [n for n in existing if n not in cutouts]
    if missing:
        raise RuntimeError(f"Missing anim8 sprites in cutouts: {missing}")

    # Categories for exact sizing, kind & attack accent
    MONSTERS_80 = {
        "bat", "boar", "goblin", "goblin_bomb", "goblin_bow", "goblin_rider",
        "goblin_shaman", "goblin_spear", "golem", "harpy", "ice_wisp", "imp",
        "lizard", "mimic", "minotaur", "mushroom", "necromancer", "orc",
        "orc_axe", "orc_chief", "scorpion", "skeleton", "skeleton_bow",
        "spider", "treant", "troll",
    }
    LARGE_MONSTERS = {"golem", "minotaur", "treant", "troll", "orc_chief", "goblin_rider"}
    SMALL_MONSTERS = {"bat", "imp", "mushroom", "slime", "goblin", "goblin_bomb"}
    FLIERS = {"bat", "harpy", "ice_wisp", "imp", "ghost"}
    NON_HUMANOID = {
        "bat", "boar", "golem", "harpy", "ice_wisp", "imp", "lizard", "mimic",
        "minotaur", "mushroom", "scorpion", "skeleton", "skeleton_bow",
        "spider", "treant", "troll", "goblin", "goblin_bomb", "goblin_bow",
        "goblin_rider", "goblin_shaman", "goblin_spear", "orc", "orc_axe",
        "orc_chief", "wolf", "wolf_grey", "wolf_silver", "slime", "coral",
        "cat", "chick_b", "chick_w", "chick_w2", "chick_y", "dog1", "dog2", "dog3", "gull1", "gull2",
    }
    ROBED = {
        "lyra", "lyra_dark", "maren", "lady", "grandma", "elder_f", "oldwoman",
        "hanna", "lena", "girl", "shopper", "sage", "mage", "aldous", "necromancer",
    }
    CHILDREN = {"boy", "boy1", "boy2", "kid", "girl"}
    CRITTERS = {"cat", "chick_b", "chick_w", "chick_w2", "chick_y", "dog1", "dog2", "dog3", "gull1", "gull2"}

    ACCENTS = {
        "ice_wisp": (120, 230, 255),
        "imp": (255, 130, 60),
        "necromancer": (190, 100, 255),
        "goblin_shaman": (120, 255, 140),
        "mushroom": (210, 110, 235),
        "golem": (110, 235, 210),
        "treant": (175, 215, 95),
        "scorpion": (180, 235, 80),
        "spider": (215, 90, 140),
    }

    # Build ALL 94 anim8/*.png sheets
    contact_samples = []
    for name in existing:
        cut = cutouts[name]
        if name == "kael":
            sheet = build_anim8_sheet(cut, cell_size=128, foot_y=118, target_h=68, max_w=56, has_attack=False, kind="humanoid")
            sample_cell = sheet.crop((0, 0, 128, 128)).resize((64, 64), Image.Resampling.NEAREST)
        elif name in MONSTERS_80:
            kind = "flier" if name in FLIERS else ("robed" if name in ROBED else ("non_humanoid" if name in NON_HUMANOID else "humanoid"))
            th = 64 if name in LARGE_MONSTERS else (46 if name in SMALL_MONSTERS else 54)
            mw = 68 if name in LARGE_MONSTERS else 60
            acc = ACCENTS.get(name, (255, 205, 125))
            sheet = build_anim8_sheet(cut, cell_size=80, foot_y=74, target_h=th, max_w=mw, has_attack=True, kind=kind, accent=acc)
            sample_cell = sheet.crop((0, 0, 80, 80)).resize((64, 64), Image.Resampling.NEAREST)
        else:
            kind = "slime" if name == "slime" else ("flier" if name in FLIERS else ("robed" if name in ROBED else ("non_humanoid" if name in NON_HUMANOID else "humanoid")))
            if name == "thrain":
                th, mw = 37, 46
            elif name in CHILDREN:
                th, mw = 35, 34
            elif name in CRITTERS:
                th, mw = 26, 32
            elif name in ("wolf", "wolf_grey", "wolf_silver"):
                th, mw = 34, 48
            elif name in ("slime", "coral"):
                th, mw = 34, 42
            else:
                th, mw = 44, 44
            sheet = build_anim8_sheet(cut, cell_size=64, foot_y=60, target_h=th, max_w=mw, has_attack=False, kind=kind)
            sample_cell = sheet.crop((0, 0, 64, 64))

        out_path = os.path.join(anim8_dir, f"{name}.png")
        sheet.save(out_path, optimize=True)
        contact_samples.append((name, sample_cell))

    print(f"Rebuilt all {len(existing)} anim8/*.png sheets!")

    # Build Kael combat sheets
    kael_act, kael_diag = build_kael_actions_and_diag(cutouts["kael"])
    kael_act.save(os.path.join(ASSETS_DIR, "hd2d/kael_actions.png"), optimize=True)
    kael_diag.save(os.path.join(ASSETS_DIR, "hd2d/kael_diag.png"), optimize=True)
    print("Rebuilt hd2d/kael_actions.png and hd2d/kael_diag.png!")

    # Build Prologue thrall_combat & guard_combat
    build_combat_6x3(cutouts["thrall"], 44, 44, (195, 110, 255)).save(os.path.join(ASSETS_DIR, "hd2d/thrall_combat.png"), optimize=True)
    build_combat_6x3(cutouts["iron_guard"], 48, 48, (255, 150, 110)).save(os.path.join(ASSETS_DIR, "hd2d/guard_combat.png"), optimize=True)
    print("Rebuilt hd2d/thrall_combat.png and hd2d/guard_combat.png!")

    # Build Allies (32 files)
    build_allies_set(cutouts, os.path.join(ASSETS_DIR, "allies"))
    print("Rebuilt all 32 allies/*.png sprites!")

    # Build 4 Bosses
    build_malakor_hd(bosses["malakor"], os.path.join(ASSETS_DIR, "boss_hd"))
    build_boss_set(bosses["boss_lyra"], os.path.join(ASSETS_DIR, "boss_lyra"), (80, 64), (195, 95, 255))
    build_boss_set(bosses["boss_guardian"], os.path.join(ASSETS_DIR, "boss_guardian"), (72, 80), (110, 235, 140))
    build_boss_set(bosses["boss_clara"], os.path.join(ASSETS_DIR, "boss_clara"), (72, 64), (130, 225, 255))
    print("Rebuilt all 4 boss sprite sets (Malakor, Boss Lyra, Forest Guardian, Clara Wraith)!")

    # Create Visual Audit Contact Sheet (all 94 anim8 + 4 bosses on dark neutral bg)
    all_audit = contact_samples + [
        (bname, fit_pixel_sprite(bimg, 54, 58)) for bname, bimg in bosses.items()
    ]
    cols = 10
    rows = math.ceil(len(all_audit) / cols)
    cell_w, cell_h = 80, 84
    audit = Image.new("RGBA", (cols * cell_w, rows * cell_h), (42, 48, 56, 255))
    draw = ImageDraw.Draw(audit)
    for idx, (label, img) in enumerate(all_audit):
        r, c = idx // cols, idx % cols
        x0, y0 = c * cell_w, r * cell_h
        # Checkerboard dark backing per cell
        draw.rectangle([x0 + 2, y0 + 2, x0 + cell_w - 2, y0 + cell_h - 18], fill=(56, 62, 72, 255))
        px = x0 + (cell_w - img.size[0]) // 2
        py = y0 + (cell_h - 18 - img.size[1]) // 2
        audit.paste(img, (px, py), img)
        draw.text((x0 + 4, y0 + cell_h - 14), label[:11], fill=(235, 230, 215, 255))
    audit_path = os.path.join(SCRATCH_DIR, "octo_full_roster_audit.png")
    audit.save(audit_path)
    print(f"Saved full roster audit: {audit_path}")

    # Also save a detailed 8-direction + walk/attack audit for Kael, Lyra, Thrain, Goblin, Minotaur
    detail_names = ["kael", "lyra", "thrain", "goblin", "minotaur"]
    detail = Image.new("RGBA", (8 * 80, len(detail_names) * 3 * 80), (42, 48, 56, 255))
    for ri, dn in enumerate(detail_names):
        sh_im = Image.open(os.path.join(anim8_dir, f"{dn}.png")).convert("RGBA")
        cs_d = sh_im.size[0] // 12
        has_atk = (sh_im.size[1] // cs_d) == 24
        for d in range(8):
            # Row A: Idle frame 0
            c0 = sh_im.crop((0, d * cs_d, cs_d, (d + 1) * cs_d)).resize((80, 80), Image.Resampling.NEAREST)
            detail.paste(c0, (d * 80, (ri * 3 + 0) * 80), c0)
            # Row B: Walk frame 3 (mid stride)
            c1 = sh_im.crop((3 * cs_d, (d + 8) * cs_d, 4 * cs_d, (d + 9) * cs_d)).resize((80, 80), Image.Resampling.NEAREST)
            detail.paste(c1, (d * 80, (ri * 3 + 1) * 80), c1)
            # Row C: Attack frame 6 (if available) else Walk frame 9
            if has_atk:
                c2 = sh_im.crop((6 * cs_d, (d + 16) * cs_d, 7 * cs_d, (d + 17) * cs_d)).resize((80, 80), Image.Resampling.NEAREST)
            else:
                c2 = sh_im.crop((9 * cs_d, (d + 8) * cs_d, 10 * cs_d, (d + 9) * cs_d)).resize((80, 80), Image.Resampling.NEAREST)
            detail.paste(c2, (d * 80, (ri * 3 + 2) * 80), c2)
    detail_path = os.path.join(SCRATCH_DIR, "octo_8dir_anim_audit.png")
    detail.save(detail_path)
    print(f"Saved 8-direction animation audit: {detail_path}")


if __name__ == "__main__":
    main()
