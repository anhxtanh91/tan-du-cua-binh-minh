#!/usr/bin/env python3
"""
Rebuild ALL in-game character, hero, ally, boss, monster, NPC, and critter sprites
for 'Tan Du Cua Binh Minh' (web3d) from unified Octopath Traveler II 32-bit HD-2D
master sheets — WITH expressive multi-pose movement & combat animations!

Uses true hand-drawn multi-pose frames for Kael (kael_walk_sprint_poses: 4-frame side walk,
4-frame forward-leaning sprint, 2-frame front walk, 2-frame true back walk) and rich
articulated limb/rotation/squash-stretch/VFX combat rigging for Kael, Allies, 4 Bosses,
35 Monsters, 41 NPCs, and 10 Critters.
"""

import glob
import math
import os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = os.path.join(ART_DIR, "scratch")
os.makedirs(SCRATCH_DIR, exist_ok=True)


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

    is_mag = (
        (r > 155) & (b > 155) & (g < 130)
        & ((r - g) > 55) & ((b - g) > 55)
        & (np.abs(r - b) < 75)
    )
    is_pure_mag = (r > 200) & (b > 200) & (g < 75) & (np.abs(r - b) < 50)

    bg = np.zeros((h, w), dtype=bool)
    q = deque()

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

        hard_fringe = alpha & adj_bg & (rr > 140) & (bb > 140) & ((rr - gg) > 45) & ((bb - gg) > 45)
        out[hard_fringe, 3] = 0

        soft_spill = (out[:, :, 3] > 0) & adj_bg & ((rr - gg) > 22) & ((bb - gg) > 22)
        out[soft_spill, 0] = 44
        out[soft_spill, 1] = 28
        out[soft_spill, 2] = 22

    # Keep main cluster(s)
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
        x0 = int(round(c * cw + cw * 0.01))
        y0 = int(round(r * ch + ch * 0.01))
        x1 = int(round((c + 1) * cw - cw * 0.01))
        y1 = int(round((r + 1) * ch - ch * 0.01))
        out[name] = remove_magenta_bg(im.crop((x0, y0, x1, y1)))
    return out


# ---------------------------------------------------------------------------
# 2. Crisp Pixel-Art Scaling & Pivot Transform Helpers
# ---------------------------------------------------------------------------
def fit_pixel_sprite(src: Image.Image, target_h: int, max_w: int) -> Image.Image:
    sw, sh = src.size
    if sw == 0 or sh == 0:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    scale = min(target_h / sh, max_w / sw)
    nw = max(4, int(round(sw * scale)))
    nh = max(4, int(round(sh * scale)))

    rgb = src.convert("RGB").resize((nw, nh), Image.Resampling.LANCZOS)
    a = src.split()[3].resize((nw, nh), Image.Resampling.LANCZOS)

    rgb_arr = np.array(rgb, dtype=np.uint8)
    a_arr = np.array(a, dtype=np.uint8)

    solid = a_arr >= 112
    out = np.zeros((nh, nw, 4), dtype=np.uint8)
    out[:, :, :3] = rgb_arr
    out[:, :, 3] = np.where(solid, 255, 0)

    img = Image.fromarray(out, "RGBA")
    r_c, g_c, b_c, a_c = img.split()
    rgb_enh = ImageEnhance.Sharpness(Image.merge("RGB", (r_c, g_c, b_c))).enhance(1.25)
    rgb_enh = ImageEnhance.Contrast(rgb_enh).enhance(1.06)
    img = Image.merge("RGBA", (*rgb_enh.split(), a_c))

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

    lum = (rr * 3 + gg * 6 + bb) // 10
    bright_edge = alpha & adj_bg & (lum > 145)
    arr[bright_edge, 0] = (arr[bright_edge, 0].astype(np.int16) * 45 // 100).clip(0, 255)
    arr[bright_edge, 1] = (arr[bright_edge, 1].astype(np.int16) * 40 // 100).clip(0, 255)
    arr[bright_edge, 2] = (arr[bright_edge, 2].astype(np.int16) * 38 // 100).clip(0, 255)

    return Image.fromarray(arr, "RGBA")


def rotate_crisp(img: Image.Image, angle_deg: float) -> Image.Image:
    if abs(angle_deg) < 0.5:
        return img
    return img.rotate(angle_deg, resample=Image.Resampling.NEAREST, expand=True)


def place_foot(canvas_size: tuple[int, int], sprite: Image.Image, foot_y: int, dx: int = 0, dy: int = 0, angle: float = 0.0, sx: float = 1.0, sy: float = 1.0) -> Image.Image:
    sp = sprite
    if abs(sx - 1.0) > 0.01 or abs(sy - 1.0) > 0.01:
        nw = max(4, int(round(sp.size[0] * sx)))
        nh = max(4, int(round(sp.size[1] * sy)))
        sp = sp.resize((nw, nh), Image.Resampling.NEAREST)
    if abs(angle) >= 0.5:
        sp = rotate_crisp(sp, angle)
    bbox = sp.getbbox()
    if bbox:
        sp = sp.crop(bbox)
    cw, ch = canvas_size
    sw, sh = sp.size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2 + dx
    py = foot_y - sh + dy
    canvas.paste(sp, (px, py), sp)
    return canvas


# ---------------------------------------------------------------------------
# 3. Synthesize Back View (N, NW, NE) & Side Turn (E, W) from Front Sprite
# ---------------------------------------------------------------------------
def make_back_view(front: Image.Image, kind: str = "humanoid") -> Image.Image:
    arr = np.array(front, dtype=np.uint8).copy()
    h, w, _ = arr.shape
    alpha = arr[:, :, 3] > 0

    if kind in ("humanoid", "robed"):
        top_y0, top_y1 = max(1, int(h * 0.06)), max(3, int(h * 0.24))
        top_region = arr[top_y0:top_y1, :, :3][alpha[top_y0:top_y1, :]]
        if len(top_region) > 0:
            lums = top_region.mean(axis=1)
            non_dark = top_region[lums > 42]
            hair_col = np.median(non_dark if len(non_dark) > 4 else top_region, axis=0)
        else:
            hair_col = np.array([95, 65, 45])

        mid_y0, mid_y1 = int(h * 0.44), int(h * 0.68)
        mid_region = arr[mid_y0:mid_y1, :, :3][alpha[mid_y0:mid_y1, :]]
        if len(mid_region) > 0:
            lums = mid_region.mean(axis=1)
            non_dark = mid_region[lums > 42]
            back_col = np.median(non_dark if len(non_dark) > 4 else mid_region, axis=0)
        else:
            back_col = np.array([85, 70, 58])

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
                dx = abs(x - cx) / half_w
                if dx < 0.72 and arr[y, x, :3].mean() > 50:
                    fold = 0.88 + 0.14 * math.cos(dx * math.pi * 2.0)
                    target = np.clip(back_col * fold * 0.90, 20, 235)
                    arr[y, x, :3] = np.clip(arr[y, x, :3] * 0.48 + target * 0.52, 18, 240).astype(np.uint8)
    else:
        arr[:, :, :3] = np.clip(arr[:, :, :3].astype(np.float32) * 0.84, 0, 255).astype(np.uint8)
        for x in range(w):
            ys = np.where(alpha[:, x])[0]
            if len(ys) > 2:
                y_top = ys[0] + 1
                if y_top < h and alpha[y_top, x]:
                    arr[y_top, x, :3] = np.clip(arr[y_top, x, :3].astype(np.int16) + 28, 0, 255).astype(np.uint8)

    return Image.fromarray(arr, "RGBA")


def make_8dir_bases(front: Image.Image, kind: str = "humanoid") -> dict[int, Image.Image]:
    back = make_back_view(front, kind)

    def h_squeeze(im: Image.Image, ratio: float) -> Image.Image:
        nw = max(4, int(round(im.size[0] * ratio)))
        rgb = im.convert("RGB").resize((nw, im.size[1]), Image.Resampling.NEAREST)
        a = im.split()[3].resize((nw, im.size[1]), Image.Resampling.NEAREST)
        return Image.merge("RGBA", (*rgb.split(), a))

    s_im = front
    se_im = front
    e_im = h_squeeze(front, 0.90)
    sw_im = front.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    w_im = e_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    n_im = back
    ne_im = h_squeeze(back, 0.94)
    nw_im = ne_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    return {0: s_im, 1: sw_im, 2: w_im, 3: nw_im, 4: n_im, 5: ne_im, 6: e_im, 7: se_im}


# ---------------------------------------------------------------------------
# 4. Rich Octopath II VFX & Combat Slash Drawing
# ---------------------------------------------------------------------------
def draw_rich_slash(
    canvas: Image.Image,
    cx: int,
    cy: int,
    radius: int,
    dir_idx: int,
    progress: float,
    color: tuple[int, int, int],
    thickness: int = 6,
    sweep_deg: int = 145,
) -> None:
    """Multi-layered tapered Octopath II HD-2D crescent sword/claw slash smear + sparks."""
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    dir_angles = {0: 90, 1: 135, 2: 180, 3: 225, 4: 270, 5: 315, 6: 0, 7: 45}
    base_ang = dir_angles.get(dir_idx, 0)
    p = max(0.0, min(1.0, progress))
    fade = math.sin(p * math.pi)
    if fade < 0.08:
        return

    start_deg = base_ang - sweep_deg * 0.55 + (p - 0.4) * 55
    end_deg = start_deg + sweep_deg * (0.55 + 0.45 * fade)

    r, g, b = color
    steps = 18
    # Build tapered crescent polygon (outer rim -> inner rim)
    outer_pts = []
    inner_pts = []
    core_outer = []
    core_inner = []
    for i in range(steps + 1):
        t = i / steps
        ang = math.radians(start_deg + (end_deg - start_deg) * t)
        # Taper thick at leading edge (t~0.75), sharp at tail (t=0) and tip (t=1)
        w_prof = math.sin(t * math.pi) * (0.45 + 0.75 * t)
        thick = max(1.0, thickness * w_prof * (0.7 + 0.3 * fade))
        r_out = radius + thick * 0.45
        r_in = max(2.0, radius - thick * 0.75)
        outer_pts.append((cx + math.cos(ang) * r_out, cy + math.sin(ang) * r_out))
        inner_pts.append((cx + math.cos(ang) * r_in, cy + math.sin(ang) * r_in))

        c_out = radius + thick * 0.20
        c_in = max(2.0, radius - thick * 0.25)
        core_outer.append((cx + math.cos(ang) * c_out, cy + math.sin(ang) * c_out))
        core_inner.append((cx + math.cos(ang) * c_in, cy + math.sin(ang) * c_in))

    # Outer glow layer
    poly_outer = outer_pts + list(reversed(inner_pts))
    draw.polygon(poly_outer, fill=(r, g, b, int(215 * fade)))

    # Hot bright white-gold core
    poly_core = core_outer + list(reversed(core_inner))
    draw.polygon(poly_core, fill=(255, 252, 235, int(245 * fade)))

    # Crisp trailing pixel sparks along the arc
    for k in range(4):
        tk = 0.25 + k * 0.22
        ang = math.radians(start_deg + (end_deg - start_deg) * tk)
        sp_r = radius + (k % 2 * 4 - 2)
        sx = int(round(cx + math.cos(ang) * sp_r))
        sy = int(round(cy + math.sin(ang) * sp_r))
        draw.rectangle([sx - 1, sy - 1, sx + 1, sy + 1], fill=(255, 250, 220, int(230 * fade)))

    canvas.alpha_composite(overlay)


def draw_steel_blade(canvas: Image.Image, x0: int, y0: int, x1: int, y1: int, width: int = 3) -> None:
    """Draw a crisp pixel-art steel sword with dark outline & bright edge."""
    draw = ImageDraw.Draw(canvas)
    draw.line([(x0, y0), (x1, y1)], fill=(42, 28, 22, 255), width=width + 2)
    draw.line([(x0, y0), (x1, y1)], fill=(195, 210, 225, 255), width=width)
    draw.line([(x0, y0), (x1, y1)], fill=(250, 252, 255, 255), width=1)
    # Crossguard near hilt
    ang = math.atan2(y1 - y0, x1 - x0) + math.pi / 2
    gx = int(round(x0 + (x1 - x0) * 0.16))
    gy = int(round(y0 + (y1 - y0) * 0.16))
    dx, dy = int(round(math.cos(ang) * 4)), int(round(math.sin(ang) * 4))
    draw.line([(gx - dx, gy - dy), (gx + dx, gy + dy)], fill=(195, 155, 65, 255), width=2)


def draw_shockwave(canvas: Image.Image, cx: int, cy: int, rx: int, ry: int, color: tuple[int, int, int], alpha: int = 220) -> None:
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    r, g, b = color
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(r, g, b, alpha), width=3)
    draw.ellipse([cx - rx + 3, cy - ry + 2, cx + rx - 3, cy + ry - 2], outline=(255, 250, 230, min(255, alpha)), width=1)
    canvas.alpha_composite(overlay)


def draw_star_burst(canvas: Image.Image, cx: int, cy: int, radius: int, color: tuple[int, int, int], alpha: int = 235) -> None:
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    r, g, b = color
    # Soft outer glow circle
    gr = max(3, int(radius * 0.72))
    draw.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(r, g, b, int(alpha * 0.28)))
    # Crisp 4-point tapered diamond glint (authentic 32-bit pixel RPG sparkle)
    pts_h = [(cx - radius, cy), (cx, cy - 2), (cx + radius, cy), (cx, cy + 2)]
    pts_v = [(cx, cy - radius), (cx + 2, cy), (cx, cy + radius), (cx - 2, cy)]
    draw.polygon(pts_h, fill=(r, g, b, alpha))
    draw.polygon(pts_v, fill=(r, g, b, alpha))
    d = max(2, int(radius * 0.45))
    draw.line([(cx - d, cy - d), (cx + d, cy + d)], fill=(255, 252, 235, int(alpha * 0.85)), width=1)
    draw.line([(cx - d, cy + d), (cx + d, cy - d)], fill=(255, 252, 235, int(alpha * 0.85)), width=1)
    draw.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 255, 248, 255))
    canvas.alpha_composite(overlay)


# ---------------------------------------------------------------------------
# 5. Expressive Articulated Idle, Walk, and Attack Frame Builders
# ---------------------------------------------------------------------------
def build_idle_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, f_idx: int, n_frames: int, kind: str = "humanoid") -> Image.Image:
    phase = 2.0 * math.pi * f_idx / n_frames
    sw, sh = base.size

    if kind == "flier":
        hover_y = int(round(math.sin(phase) * 4.0))
        wing_scale = 1.0 + 0.08 * math.cos(phase * 2.0)
        nw = max(4, int(round(sw * wing_scale)))
        sp = base.resize((nw, sh), Image.Resampling.NEAREST)
        return place_foot(canvas_size, sp, foot_y - 4, dx=0, dy=hover_y)

    if kind == "slime":
        p = math.sin(phase)
        return place_foot(canvas_size, base, foot_y, sx=1.0 + 0.07 * p, sy=1.0 - 0.07 * p)

    # Clear breathing expansion & subtle shoulder/head bob
    split_y = int(sh * 0.66)
    upper = base.crop((0, 0, sw, split_y))
    lower = base.crop((0, split_y, sw, sh))

    breath = math.sin(phase)
    breath_y = -1 if breath > 0.25 else (1 if breath < -0.75 else 0)
    # Subtle chest expand on inhale
    if breath > 0.45:
        upper = upper.resize((sw + 1, split_y), Image.Resampling.NEAREST)

    cw, ch = canvas_size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2
    py = foot_y - sh
    canvas.paste(lower, (px, py + split_y), lower)
    canvas.paste(upper, (px - (upper.size[0] - sw) // 2, py + breath_y), upper)
    return canvas


def build_walk_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, dir_idx: int, f_idx: int, n_frames: int, kind: str = "humanoid") -> Image.Image:
    phase = 2.0 * math.pi * f_idx / n_frames
    sw, sh = base.size

    if kind == "flier":
        hover_y = int(round(math.sin(phase * 2.0) * 4.5))
        flap = 1.0 + 0.14 * math.sin(phase * 2.0)
        nh = max(4, int(round(sh * (1.0 - 0.08 * math.sin(phase * 2.0)))))
        sp = base.resize((max(4, int(round(sw * flap))), nh), Image.Resampling.NEAREST)
        dir_sign = -1 if dir_idx in (1, 2, 3) else (1 if dir_idx in (5, 6, 7) else 0)
        return place_foot(canvas_size, sp, foot_y - 5, dx=0, dy=hover_y, angle=-dir_sign * 7.0)

    if kind == "slime":
        hop = abs(math.sin(phase))
        return place_foot(canvas_size, base, foot_y, dy=-int(round(hop * 7.0)), sx=1.12 - 0.20 * hop, sy=0.86 + 0.24 * hop)

    stride = math.sin(phase)
    side_facing = dir_idx in (1, 2, 3, 5, 6, 7)
    dir_sign = -1 if dir_idx in (1, 2, 3) else (1 if dir_idx in (5, 6, 7) else 0)

    if kind == "robed":
        # Graceful robed stride: intact dress hem with clear sway, rhythmic torso tilt & 3px bounce
        split_y = int(sh * 0.70)
        upper = base.crop((0, 0, sw, split_y))
        lower = base.crop((0, split_y, sw, sh))
        bob_y = -int(round(abs(stride) * 3.0))
        hem_dx = int(round(stride * 2.2))
        lean_x = dir_sign * (2 if abs(stride) > 0.25 else 1)
        tilt = stride * 4.5 - dir_sign * 3.5
        upper_r = rotate_crisp(upper, tilt)

        cw, ch = canvas_size
        canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        px = (cw - sw) // 2
        py = foot_y - sh
        canvas.paste(lower, (px + hem_dx, py + split_y + (bob_y // 2)), lower)
        ux = px + lean_x - (upper_r.size[0] - sw) // 2
        uy = py + bob_y - (upper_r.size[1] - split_y) // 2
        canvas.paste(upper_r, (ux, uy), upper_r)
        return canvas

    # Expressive Articulated Humanoid / Monster / Quadruped Walk:
    # Split into Upper Torso (with rhythmic sway + forward lean) + Swinging Arms + Wide Striding Legs!
    split_y = int(sh * (0.64 if kind == "humanoid" else 0.56))
    upper = base.crop((0, 0, sw, split_y))
    mid_x = sw // 2
    left_leg = base.crop((0, split_y, mid_x, sh))
    right_leg = base.crop((mid_x, split_y, sw, sh))

    scale_f = max(0.7, sh / 44.0)
    # Distinct alternating foot lift & forward/back swing
    l_lift = -int(round(max(0.0, stride) * 3.8 * scale_f))
    r_lift = -int(round(max(0.0, -stride) * 3.8 * scale_f))
    if side_facing:
        l_dx = int(round(stride * 4.8 * scale_f))
        r_dx = -l_dx
    else:
        l_dx = -int(round(stride * 1.2 * scale_f))
        r_dx = -l_dx

    # Rhythmic bounce + directional forward lean + subtle torso walk sway
    bob_y = -int(round(abs(stride) * 3.2 * scale_f))
    lean_x = dir_sign * int(round((1.5 + 1.0 * abs(stride)) * scale_f))
    torso_tilt = stride * 4.5 - dir_sign * 4.5
    upper_rot = rotate_crisp(upper, torso_tilt)

    # Rotate legs slightly during swing phase for genuine walking silhouette
    l_leg_rot = rotate_crisp(left_leg, -stride * 14.0 if side_facing else 0.0)
    r_leg_rot = rotate_crisp(right_leg, stride * 14.0 if side_facing else 0.0)

    cw, ch = canvas_size
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - sw) // 2
    py = foot_y - sh

    # Paste legs behind torso
    lx = px + l_dx - (l_leg_rot.size[0] - left_leg.size[0]) // 2
    ly = py + split_y + l_lift
    rx = px + mid_x + r_dx - (r_leg_rot.size[0] - right_leg.size[0]) // 2
    ry = py + split_y + r_lift
    canvas.paste(l_leg_rot, (lx, ly), l_leg_rot)
    canvas.paste(r_leg_rot, (rx, ry), r_leg_rot)

    # Hip connector bridge so zero gap appears between torso and legs
    seam = base.crop((max(0, sw // 6), max(0, split_y - 3), min(sw, sw - sw // 6), min(sh, split_y + 2)))
    canvas.paste(seam, (px + sw // 6 + lean_x // 2, py + split_y - 2 + bob_y // 2), seam)

    # Paste tilted upper body
    ux = px + lean_x - (upper_rot.size[0] - sw) // 2
    uy = py + bob_y - (upper_rot.size[1] - split_y) // 2
    canvas.paste(upper_rot, (ux, uy), upper_rot)
    return canvas


def build_attack_frame(base: Image.Image, canvas_size: tuple[int, int], foot_y: int, dir_idx: int, f_idx: int, n_frames: int, accent: tuple[int, int, int]) -> Image.Image:
    """Expressive 12-frame monster combat attack: dramatic windup -> explosive lunge + rich slash -> recovery."""
    dir_vecs = {
        0: (0, 1), 1: (-0.7, 0.7), 2: (-1, 0), 3: (-0.7, -0.7),
        4: (0, -1), 5: (0.7, -0.7), 6: (1, 0), 7: (0.7, 0.7),
    }
    vx, vy = dir_vecs[dir_idx]
    cw, ch = canvas_size
    side_sign = -1 if dir_idx in (1, 2, 3) else 1

    if f_idx <= 4:
        # Windup coil: lean back -18 deg, crouch squash, telegraph flash on frame 4
        t = f_idx / 4.0
        dx = int(round(-vx * 7.0 * t))
        dy = int(round(-vy * 3.0 * t + 3.0 * t))
        ang = side_sign * (18.0 * t)
        frame = place_foot(canvas_size, base, foot_y, dx=dx, dy=dy, angle=ang, sx=1.0 + 0.08 * t, sy=1.0 - 0.10 * t)
        if f_idx in (3, 4):
            sx = cw // 2 + int(vx * 14)
            sy = foot_y - base.size[1] // 2 + int(vy * 8) - 4
            draw_star_burst(frame, sx, sy, radius=5 + (f_idx - 3) * 4, color=(255, 240, 175), alpha=225)
        return frame

    elif f_idx <= 8:
        # Strike lunge: explosive forward lunge +12px, forward lean -16 deg, thick glowing crescent slash!
        t = (f_idx - 4) / 4.0
        lunge = math.sin(t * math.pi * 0.88)
        dx = int(round(vx * 12.0 * lunge))
        dy = int(round(vy * 5.0 * lunge - 3.0 * lunge))
        ang = -side_sign * (16.0 * lunge)
        frame = place_foot(canvas_size, base, foot_y, dx=dx, dy=dy, angle=ang, sx=1.0 + 0.10 * lunge, sy=1.0 - 0.05 * lunge)
        cx = cw // 2 + int(vx * 16)
        cy = foot_y - base.size[1] // 2 + int(vy * 10)
        draw_rich_slash(frame, cx, cy, radius=max(16, base.size[0] // 2 + 2), dir_idx=dir_idx, progress=t, color=accent, thickness=7)
        return frame

    else:
        # Recovery ease-out
        t = (f_idx - 8) / 4.0
        dx = int(round(vx * 6.0 * (1.0 - t)))
        dy = int(round(vy * 2.0 * (1.0 - t)))
        ang = -side_sign * (7.0 * (1.0 - t))
        return place_foot(canvas_size, base, foot_y, dx=dx, dy=dy, angle=ang)


# ---------------------------------------------------------------------------
# 6. Kael True Multi-Pose Builders (Using Hand-Drawn Walk/Sprint/Back Sheet!)
# ---------------------------------------------------------------------------
def build_kael_true_sheets(kael_idle_cutout: Image.Image, kael_poses_path: str) -> tuple[Image.Image, Image.Image, Image.Image]:
    """
    Build:
      1. anim8/kael.png        (1536x2048, 12x16 of 128x128, foot_y=118)
      2. hd2d/kael_actions.png (768x768,   6x6   of 128x128, foot_y=118)
      3. hd2d/kael_diag.png    (768x1536,  6x12  of 128x128, foot_y=118)
    Using the true hand-drawn 4x3 Kael Walk/Sprint/Front/Back sprite sheet!
    """
    poses_raw = extract_grid(kael_poses_path, 4, 3, [
        "sw0", "sw1", "sw2", "sw3",   # Row 1: 4 true side walk poses (facing RIGHT)
        "sp0", "sp1", "sp2", "sp3",   # Row 2: 4 true forward-leaning SPRINT poses (facing RIGHT)
        "fw0", "fw1", "bw0", "bw1",   # Row 3: 2 front walk + 2 true BACK walk poses!
    ])

    cs = (128, 128)
    foot_y = 118

    idle_front = fit_pixel_sprite(kael_idle_cutout, target_h=68, max_w=58)
    side_walk_r = [fit_pixel_sprite(poses_raw[f"sw{i}"], target_h=68, max_w=64) for i in range(4)]
    side_walk_l = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in side_walk_r]
    sprint_r = [fit_pixel_sprite(poses_raw[f"sp{i}"], target_h=66, max_w=82) for i in range(4)]
    front_walk = [fit_pixel_sprite(poses_raw["fw0"], target_h=68, max_w=60), fit_pixel_sprite(poses_raw["fw1"], target_h=68, max_w=60)]
    back_walk = [fit_pixel_sprite(poses_raw["bw0"], target_h=68, max_w=60), fit_pixel_sprite(poses_raw["bw1"], target_h=68, max_w=60)]

    # 8-dir idle bases using TRUE hand-drawn side & back poses!
    idle_bases = {
        0: idle_front,
        1: side_walk_l[1],  # SW
        2: side_walk_l[1],  # W
        3: back_walk[0].transpose(Image.Transpose.FLIP_LEFT_RIGHT),  # NW
        4: back_walk[0],    # N (true hand-drawn back with hair, cape & scabbard!)
        5: back_walk[0],    # NE
        6: side_walk_r[1],  # E
        7: side_walk_r[1],  # SE
    }

    # --- 1. anim8/kael.png (12x16 of 128x128) ---
    anim8 = Image.new("RGBA", (12 * 128, 16 * 128), (0, 0, 0, 0))
    for d in range(8):
        # Idle rows 0..7
        for f in range(12):
            fr = build_idle_frame(idle_bases[d], cs, foot_y, f, 12, kind="humanoid")
            anim8.paste(fr, (f * 128, d * 128), fr)

        # Walk rows 8..15 using TRUE multi-pose cycles!
        for f in range(12):
            phase = 2.0 * math.pi * f / 12.0
            bob = -int(round(abs(math.sin(phase)) * 2.5))
            if d in (6, 7):  # E, SE (4 true right walk poses)
                pose = side_walk_r[(f * 4 // 12) % 4]
                fr = place_foot(cs, pose, foot_y, dx=0, dy=bob)
            elif d in (1, 2):  # W, SW (4 true left walk poses)
                pose = side_walk_l[(f * 4 // 12) % 4]
                fr = place_foot(cs, pose, foot_y, dx=0, dy=bob)
            elif d == 0:  # S (front walk alternating fw0 -> idle -> fw1 -> idle)
                seq = [front_walk[0], front_walk[0], idle_front, front_walk[1], front_walk[1], idle_front]
                pose = seq[(f // 2) % 6]
                fr = place_foot(cs, pose, foot_y, dx=0, dy=bob)
            else:  # N, NW, NE (true back walk alternating bw0 -> bw1!)
                seq = [back_walk[0], back_walk[1]]
                pose = seq[(f // 3) % 2]
                if d == 3:
                    pose = pose.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                fr = place_foot(cs, pose, foot_y, dx=0, dy=bob, angle=(3.0 if d == 3 else (-3.0 if d == 5 else 0.0)))
            anim8.paste(fr, (f * 128, (d + 8) * 128), fr)

    # --- 2. hd2d/kael_actions.png (6x6 of 128x128) ---
    actions = Image.new("RGBA", (6 * 128, 6 * 128), (0, 0, 0, 0))

    # Row 0: TRUE Heroic Forward-Leaning Sprint (6 frames mapped from 4 true sprint poses!)
    sprint_seq = [sprint_r[0], sprint_r[1], sprint_r[1], sprint_r[2], sprint_r[3], sprint_r[3]]
    sprint_bob = [-1, -4, -3, -1, -4, -2]
    for f in range(6):
        fr = place_foot(cs, sprint_seq[f], foot_y, dx=3, dy=sprint_bob[f])
        actions.paste(fr, (f * 128, 0), fr)

    # Rows 1, 2, 3: 3-Hit Sword Combat Combos (True dynamic poses + gleaming drawn steel blade + rich Octopath slash!)
    combo_cfg = [
        # (color, radius, thickness, windup_ang, strike_ang, blade_windup, blade_strike)
        ((255, 225, 130), 34, 8,  16, -14, (44, 66, 20, 46), (82, 82, 118, 78)),   # Combo 1: Wide horizontal cleave
        ((255, 185, 95),  36, 9,  20, -18, (48, 98, 22, 108), (82, 72, 114, 42)),  # Combo 2: Rising uppercut slash
        ((255, 135, 75),  40, 11, 24, -22, (54, 52, 36, 18), (84, 88, 120, 114)),  # Combo 3: Heavy overhead finisher!
    ]
    for combo, (col, rad, thick, w_ang, s_ang, bw, bs) in enumerate(combo_cfg):
        for f in range(6):
            if f == 0:
                fr = place_foot(cs, side_walk_r[0], foot_y, dx=-8, dy=2, angle=w_ang * 0.7)
                draw_steel_blade(fr, *bw, width=3)
            elif f == 1:
                fr = place_foot(cs, side_walk_r[2], foot_y, dx=-11, dy=3 if combo < 2 else -5, angle=w_ang)
                draw_steel_blade(fr, *bw, width=3)
                draw_star_burst(fr, bw[2], bw[3], radius=6, color=(255, 248, 200), alpha=215)
            elif f in (2, 3):
                # Explosive forward lunge using Kael's dynamic sprint-lunge pose!
                lunge_pose = sprint_r[1] if combo != 2 else sprint_r[3]
                dx = 12 if f == 2 else 16
                dy = -3 if f == 2 else 0
                fr = place_foot(cs, lunge_pose, foot_y, dx=dx, dy=dy, angle=s_ang * (0.7 if f == 2 else 1.0))
                draw_steel_blade(fr, *bs, width=3)
                draw_rich_slash(fr, 74 + combo * 3, 82 - combo * 4, radius=rad, dir_idx=6, progress=0.35 if f == 2 else 0.72, color=col, thickness=thick, sweep_deg=155)
                if combo == 2 and f == 3:
                    draw_shockwave(fr, 92, 114, 24, 7, col, alpha=210)
            elif f == 4:
                fr = place_foot(cs, sprint_r[2], foot_y, dx=10, dy=1, angle=s_ang * 0.45)
                draw_steel_blade(fr, bs[0] - 4, bs[1] + 2, bs[2] - 6, bs[3] + 4, width=3)
                draw_rich_slash(fr, 76, 82, radius=rad, dir_idx=6, progress=0.92, color=col, thickness=max(3, thick // 2), sweep_deg=130)
            else:
                fr = place_foot(cs, side_walk_r[1], foot_y, dx=4, dy=0, angle=0)
            actions.paste(fr, (f * 128, (combo + 1) * 128), fr)

    # Row 4: Dynamic Forward Dash / Evade (low sprint dive + translucent cyan-white motion ghost + speed streaks)
    for f in range(6):
        t = math.sin((f / 5.0) * math.pi)
        dive_pose = sprint_r[0 if f < 3 else 2]
        fr = place_foot(cs, dive_pose, foot_y, dx=int(round(16 * t)), dy=-int(round(4 * t)), angle=-14.0 * t, sx=1.10, sy=0.88)
        if 1 <= f <= 4:
            # Translucent afterimage ghost behind Kael
            ghost = place_foot(cs, dive_pose, foot_y, dx=int(round(16 * t)) - 14, dy=-int(round(4 * t)), angle=-14.0 * t)
            g_arr = np.array(ghost, dtype=np.uint8)
            g_arr[:, :, 3] = (g_arr[:, :, 3].astype(np.int16) * 35 // 100).astype(np.uint8)
            g_arr[:, :, 2] = np.clip(g_arr[:, :, 2].astype(np.int16) + 50, 0, 255).astype(np.uint8)
            bg_fr = Image.fromarray(g_arr, "RGBA")
            bg_fr.alpha_composite(fr)
            fr = bg_fr
            draw = ImageDraw.Draw(fr)
            for ly in (68, 84, 100):
                draw.line([(16, ly), (48 + int(10 * t), ly)], fill=(230, 245, 255, 195), width=2)
        actions.paste(fr, (f * 128, 4 * 128), fr)

    # Row 5: Guard & Parry (braced stance + raised broadsword across chest + golden parry burst!)
    for f in range(6):
        dx = -4 if f == 0 else (4 if f == 1 else (1 if f == 2 else -2))
        ang = 8.0 if f == 0 else (-6.0 if f == 1 else 4.0)
        fr = place_foot(cs, side_walk_r[0], foot_y, dx=dx, dy=2, angle=ang)
        draw_steel_blade(fr, 74 + dx, 98, 88 + dx, 58, width=3)
        if f in (1, 2):
            draw_star_burst(fr, 84 + dx, 76, radius=20 if f == 1 else 13, color=(255, 238, 155), alpha=245)
        actions.paste(fr, (f * 128, 5 * 128), fr)

    # --- 3. hd2d/kael_diag.png (6x12 of 128x128): 4 diag dirs (SW=1, NW=3, NE=5, SE=7) x 3 combos ---
    diag = Image.new("RGBA", (6 * 128, 12 * 128), (0, 0, 0, 0))
    diag_dirs = [1, 3, 5, 7]
    for di, d_code in enumerate(diag_dirs):
        vx = -0.7 if d_code in (1, 3) else 0.7
        vy = 0.7 if d_code in (1, 7) else -0.7
        is_left = d_code in (1, 3)
        is_back = d_code in (3, 5)
        base_d = back_walk[0] if is_back else (side_walk_l[0] if is_left else side_walk_r[0])
        if is_back and is_left:
            base_d = base_d.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        lunge_d = (sprint_r[0].transpose(Image.Transpose.FLIP_LEFT_RIGHT) if is_left else sprint_r[0]) if not is_back else base_d
        side_sign = -1 if is_left else 1

        for combo, (col, rad, thick, w_ang, s_ang, _, _) in enumerate(combo_cfg):
            row = di * 3 + combo
            for f in range(6):
                if f <= 1:
                    fr = place_foot(cs, base_d, foot_y, dx=int(-vx * 9), dy=int(-vy * 5) + 2, angle=side_sign * 14)
                elif f <= 4:
                    lunge = math.sin(((f - 1) / 3.0) * math.pi * 0.88)
                    fr = place_foot(cs, lunge_d, foot_y, dx=int(vx * 14 * lunge), dy=int(vy * 8 * lunge) - 2, angle=-side_sign * 14 * lunge)
                    bx0, by0 = 64 + int(vx * 14), 82 + int(vy * 8)
                    bx1, by1 = 64 + int(vx * 48), 82 + int(vy * 32)
                    draw_steel_blade(fr, bx0, by0, bx1, by1, width=3)
                    draw_rich_slash(fr, 64 + int(vx * 22), 82 + int(vy * 14), radius=rad, dir_idx=d_code, progress=(f - 1) / 3.2, color=col, thickness=thick, sweep_deg=150)
                else:
                    fr = place_foot(cs, base_d, foot_y, dx=int(vx * 4), dy=int(vy * 2))
                diag.paste(fr, (f * 128, row * 128), fr)

    return anim8, actions, diag


# ---------------------------------------------------------------------------
# 7. Standard anim8, Allies, Bosses & Prologue Combat Builders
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
        for f in range(cols):
            fr = build_idle_frame(b, cs, foot_y, f, cols, kind=kind)
            sheet.paste(fr, (f * cell_size, d * cell_size), fr)
        for f in range(cols):
            fr = build_walk_frame(b, cs, foot_y, d, f, cols, kind=kind)
            sheet.paste(fr, (f * cell_size, (d + 8) * cell_size), fr)
        if has_attack:
            for f in range(cols):
                fr = build_attack_frame(b, cs, foot_y, d, f, cols, accent=accent)
                sheet.paste(fr, (f * cell_size, (d + 16) * cell_size), fr)

    return sheet


def build_combat_6x3(cutout: Image.Image, target_h: int, max_w: int, accent: tuple[int, int, int]) -> Image.Image:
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
    w, h = size
    foot_y = h - 4
    fitted = fit_pixel_sprite(cutout, target_h=int(h * 0.84), max_w=int(w * 0.86))

    # idle_0..5: breathing + subtle hover/pulse
    for i in range(6):
        fr = build_idle_frame(fitted, size, foot_y, i * 2, 12, kind="humanoid")
        fr.save(os.path.join(out_dir, f"idle_{i}.png"))

    # cast_0..3: levitate high + tilt back + blazing rune rings + magic star orb
    cast_dy = [-2, -6, -8, -4]
    cast_ang = [4, 10, 12, 5]
    for i in range(4):
        fr = place_foot(size, fitted, foot_y, dx=0, dy=cast_dy[i], angle=cast_ang[i])
        rad_x = 14 + i * 7
        rad_y = 6 + i * 3
        draw_shockwave(fr, w // 2, h // 2 + 4, rad_x, rad_y, accent, alpha=220 - i * 20)
        if i in (1, 2):
            draw_star_burst(fr, w // 2, h // 3, radius=8 + i * 3, color=accent, alpha=235)
        fr.save(os.path.join(out_dir, f"cast_{i}.png"))

    # slam_0..3: dramatic leap windup -> violent downward smash + twin shockwave rings!
    slam_dy = [-6, -11, 2, 0]
    slam_ang = [10, 16, -12, -3]
    slam_sx = [0.96, 0.94, 1.14, 1.04]
    slam_sy = [1.04, 1.06, 0.86, 0.96]
    for i in range(4):
        fr = place_foot(size, fitted, foot_y, dx=0, dy=slam_dy[i], angle=slam_ang[i], sx=slam_sx[i], sy=slam_sy[i])
        if i == 1:
            draw_star_burst(fr, w // 2, h // 4, radius=10, color=(255, 245, 200), alpha=230)
        if i >= 2:
            rw = 22 + (i - 2) * 14
            draw_shockwave(fr, w // 2, foot_y - 3, min(w // 2 - 2, rw), 8, accent, alpha=235)
            draw_rich_slash(fr, w // 2, foot_y - 14, radius=min(w // 2 - 4, 26), dir_idx=0, progress=0.5 if i == 2 else 0.85, color=accent, thickness=7)
        fr.save(os.path.join(out_dir, f"slam_{i}.png"))


def build_malakor_hd(cutout: Image.Image, out_dir: str) -> None:
    """Build 24-file boss_hd/f01..f24.png (59x50) for Malakor with dramatic cleave & dark-slam frames."""
    size = (59, 50)
    foot_y = 48
    fitted = fit_pixel_sprite(cutout, target_h=43, max_w=52)
    for i in range(24):
        if i < 8:
            fr = build_idle_frame(fitted, size, foot_y, i, 8, kind="humanoid")
        elif i < 16:
            # Dramatic dark-greatsword cleave facing left
            fr = build_attack_frame(fitted, size, foot_y, 2, int((i - 8) * 1.5), 12, accent=(195, 85, 255))
        else:
            # Dark-void levitate + ground slam
            sub = i - 16
            if sub < 4:
                dy = -int(sub * 2)
                fr = place_foot(size, fitted, foot_y, dx=0, dy=dy, angle=sub * 4.0)
                draw_star_burst(fr, 29, 14, radius=5 + sub * 2, color=(205, 110, 255), alpha=220)
            else:
                fr = place_foot(size, fitted, foot_y, dx=-3, dy=1 if sub == 4 else 0, angle=-10.0 if sub == 4 else 0.0, sx=1.10 if sub == 4 else 1.0, sy=0.90 if sub == 4 else 1.0)
                draw_shockwave(fr, 29, 44, min(27, 14 + (sub - 4) * 5), 5, (195, 90, 255), alpha=230 - (sub - 4) * 35)
        fr.save(os.path.join(out_dir, f"f{i + 1:02d}.png"))


def build_allies_set(heroes: dict[str, Image.Image], out_dir: str) -> None:
    """Rebuild all 32 files in web3d/public/assets/allies/ (64x64, foot_y=60) with dramatic combat animations!"""
    cs = (64, 64)
    foot_y = 60

    # Aelion (idle_0..3, shoot_0..3: true draw -> blazing full-draw charge -> release recoil + golden light arrow!)
    ael = fit_pixel_sprite(heroes["aelion"], target_h=45, max_w=42)
    for i in range(4):
        build_idle_frame(ael, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"aelion_idle_{i}.png"))
    ael_cfg = [
        (-2, 0,  6.0),  # 0: brace & raise bow
        (-5, 1, 11.0),  # 1: full draw + glowing golden arrow charge
        ( 4, -1, -6.0), # 2: release! bright golden light arrow streak
        ( 1, 0, -2.0),  # 3: follow-through recovery
    ]
    for i, (dx, dy, ang) in enumerate(ael_cfg):
        fr = place_foot(cs, ael, foot_y, dx=dx, dy=dy, angle=ang)
        if i == 1:
            draw_star_burst(fr, 44, 34, radius=9, color=(255, 238, 130), alpha=245)
        elif i == 2:
            draw = ImageDraw.Draw(fr)
            draw.line([(36, 34), (62, 34)], fill=(255, 230, 110, 240), width=4)
            draw.line([(40, 34), (62, 34)], fill=(255, 255, 240, 255), width=2)
            draw_star_burst(fr, 56, 34, radius=7, color=(255, 245, 170), alpha=240)
        fr.save(os.path.join(out_dir, f"aelion_shoot_{i}.png"))

    # Thrain (idle_0..3, slam_0..3: crouch -> leap high overhead -> violent warhammer slam shockwave -> recover!)
    thr = fit_pixel_sprite(heroes["thrain"], target_h=37, max_w=44)
    for i in range(4):
        build_idle_frame(thr, cs, foot_y, i * 3, 12, kind="humanoid").save(os.path.join(out_dir, f"thrain_idle_{i}.png"))
    thr_cfg = [
        (-5,  2,  16.0, 1.05, 0.94), # 0: deep windup crouch
        (-2, -9,  22.0, 0.96, 1.06), # 1: leap up raising warhammer high!
        ( 9,  2, -18.0, 1.14, 0.86), # 2: heavy slam impact + golden shockwave!
        ( 4,  1,  -6.0, 1.04, 0.96), # 3: heavy follow-through
    ]
    for i, (dx, dy, ang, sx, sy) in enumerate(thr_cfg):
        fr = place_foot(cs, thr, foot_y, dx=dx, dy=dy, angle=ang, sx=sx, sy=sy)
        if i == 1:
            draw_star_burst(fr, 34, 16, radius=8, color=(255, 220, 120), alpha=230)
        elif i == 2:
            draw_rich_slash(fr, 44, 42, radius=20, dir_idx=6, progress=0.6, color=(255, 185, 80), thickness=7)
            draw_shockwave(fr, 44, 57, 18, 6, (255, 200, 95), alpha=235)
        fr.save(os.path.join(out_dir, f"thrain_slam_{i}.png"))

    # Lyra (idle_0..3, walk_0..3)
    lyr = fit_pixel_sprite(heroes["lyra"], target_h=44, max_w=40)
    for i in range(4):
        build_idle_frame(lyr, cs, foot_y, i * 3, 12, kind="robed").save(os.path.join(out_dir, f"lyra_idle_{i}.png"))
        build_walk_frame(lyr, cs, foot_y, 0, i * 3, 12, kind="robed").save(os.path.join(out_dir, f"lyra_walk_{i}.png"))

    # Lyra Dark (idle_0..3, cast_0..3: levitate + violet shadow rune rings + energy burst!)
    ld = fit_pixel_sprite(heroes["lyra_dark"], target_h=45, max_w=42)
    for i in range(4):
        build_idle_frame(ld, cs, foot_y, i * 3, 12, kind="robed").save(os.path.join(out_dir, f"lyra_dark_idle_{i}.png"))
        dy = [0, -5, -7, -2][i]
        ang = [0, 8, -6, 0][i]
        fr = place_foot(cs, ld, foot_y, dx=0, dy=dy, angle=ang)
        if i in (1, 2):
            draw_shockwave(fr, 32, 34, 16 + i * 4, 9 + i * 2, (195, 95, 255), alpha=230)
            draw_star_burst(fr, 32, 22, radius=7 + i * 2, color=(215, 130, 255), alpha=235)
        fr.save(os.path.join(out_dir, f"lyra_dark_cast_{i}.png"))


# ---------------------------------------------------------------------------
# 8. Main Pipeline
# ---------------------------------------------------------------------------
def main():
    print("Extracting all Octopath Traveler II master cutouts...")
    cutouts: dict[str, Image.Image] = {}

    cutouts.update(extract_grid(find_art("octo_heroes_allies"), 4, 2, [
        "kael", "lyra", "lyra_dark", "aelion",
        "thrain", "traitor", "maren", "garan",
    ]))
    bosses = extract_grid(find_art("octo_bosses_sheet"), 2, 2, [
        "malakor", "boss_lyra",
        "boss_guardian", "boss_clara",
    ])
    cutouts.update(extract_grid(find_art("octo_monsters_b1"), 3, 3, [
        "thrall", "iron_guard", "knight",
        "ghost", "slime", "coral",
        "goblin", "goblin_spear", "goblin_bow",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b2"), 3, 3, [
        "goblin_bomb", "goblin_shaman", "goblin_rider",
        "orc", "orc_axe", "orc_chief",
        "skeleton", "skeleton_bow", "troll",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b3"), 3, 3, [
        "bat", "boar", "golem",
        "harpy", "ice_wisp", "imp",
        "lizard", "mimic", "minotaur",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b4"), 4, 2, [
        "mushroom", "necromancer", "scorpion", "spider",
        "treant", "wolf", "wolf_grey", "wolf_silver",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b1"), 3, 3, [
        "aldous", "bard", "bram",
        "doran", "hanna", "lena",
        "orin", "toma", "vex",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b2"), 3, 3, [
        "guard", "guard1", "guard2",
        "hq_g1", "hq_g2", "pg1",
        "pg2", "ranger", "smith",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b3"), 3, 3, [
        "boy", "boy1", "boy2",
        "kid", "girl", "farmer",
        "porter", "shopper", "walker",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b4"), 3, 3, [
        "elder_f", "grandma", "oldwoman",
        "elder_m", "oldman", "oldman1",
        "oldman2", "sage", "mage",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b5"), 3, 2, [
        "lady", "lord", "noble",
        "merchant", "tide", "",
    ]))
    crit = extract_grid(find_art("octo_critters"), 4, 2, [
        "cat", "chick_b", "chick_w", "chick_y",
        "dog1", "dog2", "dog3", "gull1",
    ])
    cutouts.update(crit)
    cutouts["chick_w2"] = crit["chick_w"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    cutouts["gull2"] = crit["gull1"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    anim8_dir = os.path.join(ASSETS_DIR, "anim8")
    existing = sorted(os.path.splitext(f)[0] for f in os.listdir(anim8_dir) if f.endswith(".png"))

    # 1. Build KAEL from TRUE hand-drawn walk/sprint/back multi-pose sheet!
    kael_poses_path = find_art("kael_walk_sprint_poses")
    kael_anim8, kael_act, kael_diag = build_kael_true_sheets(cutouts["kael"], kael_poses_path)
    kael_anim8.save(os.path.join(anim8_dir, "kael.png"), optimize=True)
    kael_act.save(os.path.join(ASSETS_DIR, "hd2d/kael_actions.png"), optimize=True)
    kael_diag.save(os.path.join(ASSETS_DIR, "hd2d/kael_diag.png"), optimize=True)
    print("Rebuilt Kael anim8, kael_actions & kael_diag from TRUE multi-pose walk/sprint/back sheet!")

    # 2. Build all other 93 anim8/*.png sheets with expressive articulated walk & combat!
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

    for name in existing:
        if name == "kael":
            continue
        cut = cutouts[name]
        if name in MONSTERS_80:
            kind = "flier" if name in FLIERS else ("robed" if name in ROBED else ("non_humanoid" if name in NON_HUMANOID else "humanoid"))
            th = 64 if name in LARGE_MONSTERS else (46 if name in SMALL_MONSTERS else 54)
            mw = 68 if name in LARGE_MONSTERS else 60
            acc = ACCENTS.get(name, (255, 205, 125))
            sheet = build_anim8_sheet(cut, cell_size=80, foot_y=74, target_h=th, max_w=mw, has_attack=True, kind=kind, accent=acc)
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
        sheet.save(os.path.join(anim8_dir, f"{name}.png"), optimize=True)

    print("Rebuilt all remaining 93 anim8/*.png sheets with expressive walk & combat!")

    # 3. Rebuild Prologue enemies, Allies, and 4 Bosses
    build_combat_6x3(cutouts["thrall"], 44, 44, (195, 110, 255)).save(os.path.join(ASSETS_DIR, "hd2d/thrall_combat.png"), optimize=True)
    build_combat_6x3(cutouts["iron_guard"], 48, 48, (255, 145, 95)).save(os.path.join(ASSETS_DIR, "hd2d/guard_combat.png"), optimize=True)
    build_allies_set(cutouts, os.path.join(ASSETS_DIR, "allies"))
    build_malakor_hd(bosses["malakor"], os.path.join(ASSETS_DIR, "boss_hd"))
    build_boss_set(bosses["boss_lyra"], os.path.join(ASSETS_DIR, "boss_lyra"), (80, 64), (195, 95, 255))
    build_boss_set(bosses["boss_guardian"], os.path.join(ASSETS_DIR, "boss_guardian"), (72, 80), (110, 235, 140))
    build_boss_set(bosses["boss_clara"], os.path.join(ASSETS_DIR, "boss_clara"), (72, 64), (130, 225, 255))
    print("Rebuilt all Allies, Prologue Combat Enemies, and 4 Bosses!")

    # 4. Save Combat & Motion Audit Strip for visual verification
    kael_act_audit = Image.new("RGBA", (6 * 128, 6 * 128), (36, 42, 50, 255))
    kael_act_audit.alpha_composite(kael_act)
    kael_act_audit.save(os.path.join(SCRATCH_DIR, "kael_combat_audit.png"))

    # Allies + Bosses + Thrall combat strip
    strip = Image.new("RGBA", (6 * 80, 5 * 80), (36, 42, 50, 255))
    # Row 0: Aelion shoot 0..3
    for i in range(4):
        im = Image.open(os.path.join(ASSETS_DIR, f"allies/aelion_shoot_{i}.png")).convert("RGBA")
        strip.paste(im, (i * 80 + 8, 8), im)
    # Row 1: Thrain slam 0..3
    for i in range(4):
        im = Image.open(os.path.join(ASSETS_DIR, f"allies/thrain_slam_{i}.png")).convert("RGBA")
        strip.paste(im, (i * 80 + 8, 80 + 8), im)
    # Row 2: Malakor cleave f09..f14
    for i in range(6):
        im = Image.open(os.path.join(ASSETS_DIR, f"boss_hd/f{9 + i:02d}.png")).convert("RGBA")
        strip.paste(im, (i * 80 + 10, 160 + 15), im)
    # Row 3: Forest Guardian slam 0..3 + cast 1..2
    for i in range(4):
        im = Image.open(os.path.join(ASSETS_DIR, f"boss_guardian/slam_{i}.png")).convert("RGBA")
        strip.paste(im, (i * 80 + 4, 240), im)
    for i in range(2):
        im = Image.open(os.path.join(ASSETS_DIR, f"boss_guardian/cast_{i + 1}.png")).convert("RGBA")
        strip.paste(im, ((i + 4) * 80 + 4, 240), im)
    # Row 4: Thrall combat attack row (6 frames)
    tc = Image.open(os.path.join(ASSETS_DIR, "hd2d/thrall_combat.png")).convert("RGBA")
    for i in range(6):
        im = tc.crop((i * 64, 128, (i + 1) * 64, 192))
        strip.paste(im, (i * 80 + 8, 320 + 8), im)
    strip.save(os.path.join(SCRATCH_DIR, "allies_bosses_combat_audit.png"))
    print("Saved combat audit strips!")


if __name__ == "__main__":
    main()
