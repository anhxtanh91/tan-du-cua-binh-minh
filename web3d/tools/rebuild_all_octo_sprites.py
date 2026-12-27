#!/usr/bin/env python3
"""
High-Resolution Hierarchical 2D Skeletal Rigging Engine for 'Tan Du Cua Binh Minh' (web3d).

Segments each Octopath Traveler II master cutout (~260-360 px tall) into real anatomical
joints (head/neck, torso, left/right upper arms + elbows + forearms, left/right thighs +
knees + shins, wings, quadruped 4-legs + tail) BEFORE pixel-art downsampling:
  - True 8-direction skeletal projection (S, SW, W, NW, N, NE, E, SE) with front/side/back
    depth ordering and articulated limb swings (no flat cardboard body-wobble!).
  - Exact unified world proportions matched to Kael (1.19 m):
      * Kael (128x128, px=0.0175): 68 px -> 1.19 m
      * Adult women (64x64, px=0.035): 33 px -> 1.155 m
      * Adult men   (64x64, px=0.035): 34-35 px -> 1.19-1.225 m
      * Dwarf Thrain (64x64, px=0.035): 28 px -> 0.98 m
      * Children (64x64, px=0.035): 25 px -> 0.875 m
      * 26 new monsters (80x80): calibrated to mobs.js px & tall
  - Kael full 8-dir walk (anim8/kael.png), full 8-dir sprint + 20 activities (anim8/ext/kael.png),
    and FULL 8-DIRECTION 3-HIT SWORD COMBOS (hd2d/kael_diag.png, 6x24 = 8 dirs x 3 combos!).
  - ALL 66 anim8/ext/*.png rebuilt (10 village NPCs + Kael get full 88-row 8-dir run +
    20 articulated daily-life activities with animated props; 55 others get 8-dir run).
  - ALL Bosses get genuine articulated attack animations:
      * Malakor (boss_hd/f01..f24.png): exact 24-frame state mapping for prologue.js
      * Boss Lyra, Forest Guardian, Clara Wraith (boss_lyra, boss_guardian, boss_clara)
      * All 7 Wild Bosses (boss_atk/<sheet>.png, 12x8 8-dir attack sheets for wildBoss.js)
"""

import glob
import math
import os
from collections import deque
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = os.path.join(ART_DIR, "scratch")
os.makedirs(SCRATCH_DIR, exist_ok=True)
os.makedirs(os.path.join(ASSETS_DIR, "boss_atk"), exist_ok=True)

ACT_ROWS = [
    "hammer", "sweep", "water", "hoe", "pray", "sit", "eat", "read", "talk", "hawk",
    "stretch", "knit", "play", "draw_water", "lamp", "lift", "doze", "stir", "chop", "wave",
]

FULL_EXT_NPCS = {
    "boy1", "bram", "elder_f", "farmer", "garan", "girl", "guard", "hanna", "lyra", "maren",
}

WILD_BOSS_SHEETS = {
    "smith": (255, 175, 85),
    "vex": (185, 95, 255),
    "thrain": (255, 155, 70),
    "traitor": (180, 215, 255),
    "porter": (125, 210, 255),
    "wolf_silver": (160, 230, 255),
    "iron_guard": (190, 95, 255),
}


def find_art(prefix: str) -> str:
    matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.jpg")))
    if not matches:
        matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.png")))
    if not matches:
        raise FileNotFoundError(f"Master sheet not found: {prefix}")
    return matches[-1]


# ---------------------------------------------------------------------------
# 1. Border-BFS Magenta Chroma Key + Fringe Cleanup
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
        hard = alpha & adj_bg & (rr > 140) & (bb > 140) & ((rr - gg) > 45) & ((bb - gg) > 45)
        out[hard, 3] = 0
        soft = (out[:, :, 3] > 0) & adj_bg & ((rr - gg) > 22) & ((bb - gg) > 22)
        out[soft, 0], out[soft, 1], out[soft, 2] = 44, 28, 22

    # Remove tiny stray dust specs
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
    return res.crop(bbox) if bbox else res


def extract_grid(sheet_path: str, cols: int, rows: int, names: list[str]) -> dict[str, Image.Image]:
    im = Image.open(sheet_path).convert("RGBA")
    w, h = im.size
    cw, ch = w / cols, h / rows
    out = {}
    for idx, name in enumerate(names):
        if not name:
            continue
        r, c = idx // cols, idx % cols
        x0 = int(round(c * cw + cw * 0.01))
        y0 = int(round(r * ch + ch * 0.01))
        x1 = int(round((c + 1) * cw - cw * 0.01))
        y1 = int(round((r + 1) * ch - ch * 0.01))
        out[name] = remove_magenta_bg(im.crop((x0, y0, x1, y1)))
    return out


# ---------------------------------------------------------------------------
# 2. High-Res Anatomical Back View & Crisp Pixel-Art Downscaler
# ---------------------------------------------------------------------------
def make_back_view_hires(front: Image.Image, kind: str = "humanoid") -> Image.Image:
    """Create a rich, cohesive back-facing high-res master before skeletal segmentation."""
    arr = np.array(front, dtype=np.uint8).copy()
    h, w, _ = arr.shape
    alpha = arr[:, :, 3] > 0

    if kind in ("humanoid", "robed"):
        # Sample hair/helmet/hood tone from crown (6%..22%)
        ty0, ty1 = max(1, int(h * 0.06)), max(4, int(h * 0.22))
        top_pix = arr[ty0:ty1, :, :3][alpha[ty0:ty1, :]]
        if len(top_pix) > 0:
            non_dark = top_pix[top_pix.mean(axis=1) > 45]
            hair_col = np.median(non_dark if len(non_dark) > 8 else top_pix, axis=0)
        else:
            hair_col = np.array([92.0, 62.0, 44.0])

        # Sample back garment tone from mid-chest (46%..66%)
        my0, my1 = int(h * 0.46), int(h * 0.66)
        mid_pix = arr[my0:my1, :, :3][alpha[my0:my1, :]]
        if len(mid_pix) > 0:
            non_dark = mid_pix[mid_pix.mean(axis=1) > 45]
            back_col = np.median(non_dark if len(non_dark) > 8 else mid_pix, axis=0)
        else:
            back_col = np.array([82.0, 68.0, 56.0])

        # Cover inner facial oval (14%..42%) with shaded back-of-hair/hood texture
        fy0, fy1 = int(h * 0.14), int(h * 0.42)
        cx_all = w * 0.5
        # Measure actual head width at y=22%
        hx = np.where(alpha[min(h - 1, int(h * 0.22))])[0]
        if len(hx) >= 4:
            head_cx = (hx[0] + hx[-1]) * 0.5
            max_hr = (hx[-1] - hx[0]) * 0.49
        else:
            head_cx, max_hr = cx_all, w * 0.28

        for y in range(fy0, min(fy1, h)):
            xs = np.where(alpha[y])[0]
            if len(xs) < 4:
                continue
            x_min = max(int(xs[0] + 2), int(head_cx - max_hr))
            x_max = min(int(xs[-1] - 2), int(head_cx + max_hr))
            if x_max <= x_min:
                continue
            t = (y - fy0) / max(1, fy1 - fy0)
            shade = 1.08 - 0.34 * t
            cx = (x_min + x_max) * 0.5
            hw = max(1.0, (x_max - x_min) * 0.5)
            for x in range(x_min, x_max + 1):
                if not alpha[y, x]:
                    continue
                dx = abs(x - cx) / hw
                cyl = 1.0 - 0.24 * (dx * dx)
                strand = 0.92 + 0.16 * (0.5 + 0.5 * math.sin(x * 0.45 + y * 0.08))
                if t > 0.86 and arr[y, x, :3].mean() < 55:
                    continue
                arr[y, x, :3] = np.clip(hair_col * shade * cyl * strand, 22, 244).astype(np.uint8)

        # Unify back-of-cloak/tunic over torso (45%..72%)
        cy0, cy1 = int(h * 0.45), int(h * 0.72)
        for y in range(cy0, min(cy1, h)):
            xs = np.where(alpha[y])[0]
            if len(xs) < 6:
                continue
            x_min, x_max = xs[0] + 3, xs[-1] - 3
            cx = (x_min + x_max) * 0.5
            hw = max(1.0, (x_max - x_min) * 0.5)
            for x in range(max(0, x_min), min(w, x_max + 1)):
                if not alpha[y, x]:
                    continue
                dx = abs(x - cx) / hw
                if dx < 0.70 and arr[y, x, :3].mean() > 48:
                    fold = 0.86 + 0.16 * math.cos(dx * math.pi * 2.0)
                    target = np.clip(back_col * fold * 0.90, 20, 235)
                    arr[y, x, :3] = np.clip(arr[y, x, :3] * 0.42 + target * 0.58, 18, 240).astype(np.uint8)
    else:
        arr[:, :, :3] = np.clip(arr[:, :, :3].astype(np.float32) * 0.84, 0, 255).astype(np.uint8)
        for x in range(w):
            ys = np.where(alpha[:, x])[0]
            if len(ys) > 3:
                yt = ys[0] + 2
                if yt < h and alpha[yt, x]:
                    arr[yt, x, :3] = np.clip(arr[yt, x, :3].astype(np.int16) + 28, 0, 255).astype(np.uint8)

    return Image.fromarray(arr, "RGBA")


def downsample_crisp(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Crisp Octopath II pixel-art downscaler with hard alpha cutoff & warm-brown outline."""
    nw, nh = max(2, target_w), max(2, target_h)
    rgb = img.convert("RGB").resize((nw, nh), Image.Resampling.LANCZOS)
    a = img.split()[3].resize((nw, nh), Image.Resampling.LANCZOS)
    rgb_arr = np.array(rgb, dtype=np.uint8)
    a_arr = np.array(a, dtype=np.uint8)

    solid = a_arr >= 115
    out = np.zeros((nh, nw, 4), dtype=np.uint8)
    out[:, :, :3] = rgb_arr
    out[:, :, 3] = np.where(solid, 255, 0)

    res = Image.fromarray(out, "RGBA")
    r_c, g_c, b_c, a_c = res.split()
    rgb_enh = ImageEnhance.Sharpness(Image.merge("RGB", (r_c, g_c, b_c))).enhance(1.22)
    rgb_enh = ImageEnhance.Contrast(rgb_enh).enhance(1.06)
    res = Image.merge("RGBA", (*rgb_enh.split(), a_c))

    arr = np.array(res, dtype=np.uint8)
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
    arr[spill, 0], arr[spill, 1], arr[spill, 2] = 42, 26, 20

    lum = (rr * 3 + gg * 6 + bb) // 10
    bright_edge = alpha & adj_bg & (lum > 148)
    arr[bright_edge, 0] = (arr[bright_edge, 0].astype(np.int16) * 46 // 100).clip(0, 255)
    arr[bright_edge, 1] = (arr[bright_edge, 1].astype(np.int16) * 40 // 100).clip(0, 255)
    arr[bright_edge, 2] = (arr[bright_edge, 2].astype(np.int16) * 38 // 100).clip(0, 255)
    return Image.fromarray(arr, "RGBA")


def shade_img(img: Image.Image, factor: float) -> Image.Image:
    if abs(factor - 1.0) < 0.02:
        return img
    arr = np.array(img, dtype=np.uint8)
    arr[:, :, :3] = np.clip(arr[:, :, :3].astype(np.float32) * factor, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


# ---------------------------------------------------------------------------
# 3. High-Res Hierarchical 2D Skeletal Rig Segmentation & FK Renderer
# ---------------------------------------------------------------------------
def crop_part(arr: np.ndarray, mask: np.ndarray, pivot_x: float, pivot_y: float):
    """Extract an RGBA sub-image from arr using boolean mask and return (img, rel_pivot_x, rel_pivot_y)."""
    ys, xs = np.where(mask & (arr[:, :, 3] > 0))
    if len(xs) == 0:
        return Image.new("RGBA", (2, 2), (0, 0, 0, 0)), 1.0, 1.0
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    sub = arr[y0:y1, x0:x1].copy()
    sub[~mask[y0:y1, x0:x1], 3] = 0
    return Image.fromarray(sub, "RGBA"), pivot_x - x0, pivot_y - y0


def paste_pivoted(canvas: Image.Image, part: Image.Image, piv_x: float, piv_y: float, dest_x: float, dest_y: float, angle_deg: float = 0.0, sx: float = 1.0, sy: float = 1.0) -> None:
    """Scale, rotate around exact anatomical joint pivot, and alpha-composite onto high-res canvas."""
    pw, ph = part.size
    if pw <= 2 and ph <= 2:
        return
    sp = part
    px, py = piv_x, piv_y
    if abs(sx - 1.0) > 0.01 or abs(sy - 1.0) > 0.01:
        nw = max(2, int(round(pw * sx)))
        nh = max(2, int(round(ph * sy)))
        sp = sp.resize((nw, nh), Image.Resampling.BILINEAR)
        px *= sx
        py *= sy
        pw, ph = nw, nh

    if abs(angle_deg) >= 0.4:
        # Rotate around center, then compute new offset of pivot point
        rad = math.radians(-angle_deg)  # PIL rotate is CCW
        rot = sp.rotate(angle_deg, resample=Image.Resampling.BILINEAR, expand=True)
        rw, rh = rot.size
        dx0 = px - pw * 0.5
        dy0 = py - ph * 0.5
        rx = dx0 * math.cos(rad) - dy0 * math.sin(rad) + rw * 0.5
        ry = dx0 * math.sin(rad) + dy0 * math.cos(rad) + rh * 0.5
        sp = rot
        px, py = rx, ry

    ix = int(round(dest_x - px))
    iy = int(round(dest_y - py))
    # Safe bounded alpha composite
    cw, ch = canvas.size
    sw, sh = sp.size
    x0 = max(0, ix)
    y0 = max(0, iy)
    x1 = min(cw, ix + sw)
    y1 = min(ch, iy + sh)
    if x1 <= x0 or y1 <= y0:
        return
    crop = sp.crop((x0 - ix, y0 - iy, x1 - ix, y1 - iy))
    canvas.alpha_composite(crop, (x0, y0))


def fk_rot(x: float, y: float, angle_deg: float) -> tuple[float, float]:
    """Rotate 2D offset vector (x, y) by PIL CCW angle_deg."""
    rad = math.radians(-angle_deg)
    return (x * math.cos(rad) - y * math.sin(rad), x * math.sin(rad) + y * math.cos(rad))


class BipedRig:
    """True 9-bone articulated humanoid/robed skeleton segmented at full master resolution."""

    def __init__(self, front_img: Image.Image, kind: str = "humanoid"):
        self.kind = kind
        # Normalize working master height to ~160 px (fast AND ultra-detailed!)
        sw, sh = front_img.size
        work_h = 160
        scale = work_h / max(1, sh)
        work_w = max(24, int(round(sw * scale)))
        self.front = front_img.resize((work_w, work_h), Image.Resampling.LANCZOS)
        self.back = make_back_view_hires(self.front, kind)
        self.w, self.h = work_w, work_h

        arr_f = np.array(self.front, dtype=np.uint8)
        arr_b = np.array(self.back, dtype=np.uint8)
        alpha = arr_f[:, :, 3] > 20

        # Find body centerline from torso rows (45%..72%)
        torso_xs = np.where(alpha[int(work_h * 0.45):int(work_h * 0.72)])[1]
        cx = float(np.median(torso_xs)) if len(torso_xs) > 10 else work_w * 0.5
        self.cx = cx

        # Detect neck Y (narrowest width between 34%..48% height, clamped cleanly)
        best_y, best_w = int(work_h * 0.42), 9999
        for y in range(int(work_h * 0.34), int(work_h * 0.49)):
            xs = np.where(alpha[y])[0]
            if len(xs) > 4:
                span = int(xs[-1] - xs[0])
                if span < best_w:
                    best_w = span
                    best_y = y
        y_neck = int(np.clip(best_y, work_h * 0.36, work_h * 0.47))
        y_sh = min(work_h - 20, y_neck + int(work_h * 0.05))
        y_hip = int(work_h * (0.72 if kind == "humanoid" else 0.70))
        y_knee = int((y_hip + work_h) * 0.50)

        # Estimate torso half-width at chest/waist (exclude outstretched weapons/arms!)
        chest_row = np.where(alpha[int(work_h * 0.56)])[0]
        if len(chest_row) > 6:
            body_hw = min(work_w * 0.24, max(work_h * 0.11, (chest_row[-1] - chest_row[0]) * 0.28))
        else:
            body_hw = work_h * 0.14

        self.y_neck = y_neck
        self.y_sh = y_sh
        self.y_hip = y_hip
        self.y_knee = y_knee
        self.sh_dx = body_hw * 0.96
        self.hip_dx = body_hw * 0.55

        yy, xx = np.mgrid[0:work_h, 0:work_w]

        # 1. Head mask (0 .. y_neck + 3)
        head_m = yy <= (y_neck + 3)
        self.head_f = crop_part(arr_f, head_m, cx, y_neck)
        self.head_b = crop_part(arr_b, head_m, cx, y_neck)

        # 2. Left & Right Arm masks (outside core trunk, from shoulder to wrist/weapon!)
        arm_y_end = int(work_h * 0.76)
        # Slightly angled inward boundary from shoulder down to waist
        left_arm_m = (yy >= y_sh - 5) & (yy <= arm_y_end) & (xx <= (cx - body_hw * 0.85))
        right_arm_m = (yy >= y_sh - 5) & (yy <= arm_y_end) & (xx >= (cx + body_hw * 0.85))

        # Split each arm into Upper Arm + Forearm at Elbow joint!
        y_elb = int(y_sh + (arm_y_end - y_sh) * 0.48)
        self.y_elb = y_elb
        self.uarm_l = crop_part(arr_f, left_arm_m & (yy <= y_elb + 3), cx - self.sh_dx, y_sh)
        self.farm_l = crop_part(arr_f, left_arm_m & (yy >= y_elb - 2), cx - self.sh_dx - 3, y_elb)
        self.uarm_r = crop_part(arr_f, right_arm_m & (yy <= y_elb + 3), cx + self.sh_dx, y_sh)
        self.farm_r = crop_part(arr_f, right_arm_m & (yy >= y_elb - 2), cx + self.sh_dx + 3, y_elb)

        # 3. Torso core mask (with small shoulder overlap so no armpit seam opens!)
        torso_m = (yy >= y_neck - 2) & (yy <= y_hip + 4) & (xx >= (cx - body_hw * 1.06)) & (xx <= (cx + body_hw * 1.06))
        self.torso_f = crop_part(arr_f, torso_m, cx, y_hip)
        self.torso_b = crop_part(arr_b, torso_m, cx, y_hip)

        # 4. Legs / Skirt + Boots
        if kind == "robed":
            # Keep dress/robe unified down to 89% + separate stepping left/right boots underneath!
            y_hem = int(work_h * 0.89)
            self.skirt_f = crop_part(arr_f, (yy >= y_hip - 3) & (yy <= y_hem + 2), cx, y_hip)
            self.skirt_b = crop_part(arr_b, (yy >= y_hip - 3) & (yy <= y_hem + 2), cx, y_hip)
            self.foot_l = crop_part(arr_f, (yy >= y_hem - 3) & (xx <= cx + 2), cx - self.hip_dx, y_hem)
            self.foot_r = crop_part(arr_f, (yy >= y_hem - 3) & (xx >= cx - 2), cx + self.hip_dx, y_hem)
            self.y_hem = y_hem
        else:
            # Separate Left & Right Thighs + Knees + Shins/Boots!
            ll_m = (yy >= y_hip - 3) & (xx <= cx + 2)
            rl_m = (yy >= y_hip - 3) & (xx >= cx - 2)
            self.thigh_l = crop_part(arr_f, ll_m & (yy <= y_knee + 3), cx - self.hip_dx, y_hip)
            self.shin_l = crop_part(arr_f, ll_m & (yy >= y_knee - 2), cx - self.hip_dx, y_knee)
            self.thigh_r = crop_part(arr_f, rl_m & (yy <= y_knee + 3), cx + self.hip_dx, y_hip)
            self.shin_r = crop_part(arr_f, rl_m & (yy >= y_knee - 2), cx + self.hip_dx, y_knee)

    def render(self, dir8: int, pose: dict, prop_fn=None) -> Image.Image:
        """
        Render the hierarchical 9-bone skeleton projected into dir8 (0:S..7:SE)
        on a generous high-res canvas (260x260, feet anchored at y=224).
        """
        CW, CH = 260, 260
        FOOT_Y = 224
        canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))

        # Direction projection parameters
        # 0:S, 1:SW, 2:W, 3:NW, 4:N, 5:NE, 6:E, 7:SE
        is_back = dir8 in (3, 4, 5)
        is_left = dir8 in (1, 2, 3)
        is_side = dir8 in (2, 6)
        is_diag = dir8 in (1, 3, 5, 7)

        # Facing sign (+1 right, -1 left, 0 front/back)
        fsign = -1 if is_left else (1 if dir8 in (5, 6, 7) else 0)
        # Torso width foreshortening for authentic 8-dir silhouette turning!
        torso_sx = 0.78 if is_side else (0.90 if is_diag else 1.0)
        # Shoulder/Hip X spacing shrinks smoothly as character turns to side profile
        sh_spread = 0.22 if is_side else (0.64 if is_diag else 1.0)
        hip_spread = 0.18 if is_side else (0.60 if is_diag else 1.0)
        # Limb swing visibility: side=full horizontal swing, diag=75%, front/back=vertical depth foreshortening
        swing_gain = 1.05 if is_side else (0.76 if is_diag else 0.24)
        depth_lift = 0.15 if is_side else (0.55 if is_diag else 1.0)

        # Root pelvis placement
        pelvis_x = CW * 0.5 + pose.get("pelvis_dx", 0.0) * (fsign if fsign != 0 else 1)
        pelvis_y = FOOT_Y - (self.h - self.y_hip) + pose.get("pelvis_dy", 0.0)
        torso_lean = pose.get("torso_lean", 0.0) * (fsign if fsign != 0 else 0.25)
        head_nod = pose.get("head_nod", 0.0)

        # Compute Spine -> Neck & Shoulders via FK
        neck_ox, neck_oy = fk_rot(0, self.y_neck - self.y_hip, torso_lean)
        neck_x, neck_y = pelvis_x + neck_ox, pelvis_y + neck_oy

        sh_y_rel = self.y_sh - self.y_hip
        shl_ox, shl_oy = fk_rot(-self.sh_dx * sh_spread, sh_y_rel, torso_lean)
        shr_ox, shr_oy = fk_rot(self.sh_dx * sh_spread, sh_y_rel, torso_lean)
        shl_x, shl_y = pelvis_x + shl_ox, pelvis_y + shl_oy
        shr_x, shr_y = pelvis_x + shr_ox, pelvis_y + shr_oy

        hipl_x, hipl_y = pelvis_x - self.hip_dx * hip_spread, pelvis_y
        hipr_x, hipr_y = pelvis_x + self.hip_dx * hip_spread, pelvis_y

        # Joint angles from pose (in character's forward plane; sign flips for left vs right facing)
        dir_flip = -1 if is_left else 1
        sh_l_ang = pose.get("sh_l", 0.0) * swing_gain * dir_flip
        elb_l_ang = pose.get("elb_l", 0.0) * (1.0 if (is_side or is_diag) else 0.55) * dir_flip
        sh_r_ang = pose.get("sh_r", 0.0) * swing_gain * dir_flip
        elb_r_ang = pose.get("elb_r", 0.0) * (1.0 if (is_side or is_diag) else 0.55) * dir_flip

        hip_l_ang = pose.get("hip_l", 0.0) * swing_gain * dir_flip
        knee_l_ang = pose.get("knee_l", 0.0) * swing_gain * dir_flip
        hip_r_ang = pose.get("hip_r", 0.0) * swing_gain * dir_flip
        knee_r_ang = pose.get("knee_r", 0.0) * swing_gain * dir_flip

        # Front/Back depth foot lift (so S & N walking clearly lifts alternating feet!)
        fl_dy = -max(0.0, pose.get("hip_l", 0.0)) * 0.24 * depth_lift
        fr_dy = -max(0.0, pose.get("hip_r", 0.0)) * 0.24 * depth_lift
        al_dy = -pose.get("sh_l", 0.0) * 0.14 * depth_lift
        ar_dy = -pose.get("sh_r", 0.0) * 0.14 * depth_lift

        # Helper to draw an articulated 2-bone arm (Upper Arm + Elbow + Forearm)
        arm_len = max(8.0, self.y_elb - self.y_sh)
        hand_positions = {}

        def draw_arm(side: str, shade_f: float):
            if side == "l":
                sx0, sy0 = shl_x, shl_y + al_dy
                a1, a2 = sh_l_ang + torso_lean * 0.4, elb_l_ang
                ua, fa = self.uarm_l, self.farm_l
            else:
                sx0, sy0 = shr_x, shr_y + ar_dy
                a1, a2 = sh_r_ang + torso_lean * 0.4, elb_r_ang
                ua, fa = self.uarm_r, self.farm_r
            ua_img = shade_img(ua[0], shade_f)
            fa_img = shade_img(fa[0], shade_f)
            # Upper arm rotated around shoulder
            paste_pivoted(canvas, ua_img, ua[1], ua[2], sx0, sy0, angle_deg=a1)
            # Compute elbow position via FK
            ex, ey = fk_rot(0, arm_len, a1)
            elb_x, elb_y = sx0 + ex, sy0 + ey
            # Forearm rotated around elbow!
            paste_pivoted(canvas, fa_img, fa[1], fa[2], elb_x, elb_y, angle_deg=a1 + a2)
            # Compute hand tip position via FK for props/weapons!
            hx, hy = fk_rot(0, arm_len * 0.95, a1 + a2)
            hand_positions[side] = (elb_x + hx, elb_y + hy, a1 + a2)

        # Helper to draw an articulated 2-bone leg (Thigh + Knee + Shin/Boot)
        thigh_len = max(8.0, self.y_knee - self.y_hip)

        def draw_leg(side: str, shade_f: float):
            if self.kind == "robed":
                ft = self.foot_l if side == "l" else self.foot_r
                ang = hip_l_ang if side == "l" else hip_r_ang
                dy = fl_dy if side == "l" else fr_dy
                fx = (hipl_x if side == "l" else hipr_x) + math.sin(math.radians(ang)) * 12.0
                fy = pelvis_y + (self.y_hem - self.y_hip) + dy
                paste_pivoted(canvas, shade_img(ft[0], shade_f), ft[1], ft[2], fx, fy, angle_deg=ang * 0.35)
                return
            if side == "l":
                hx0, hy0 = hipl_x, hipl_y + fl_dy
                a1, a2 = hip_l_ang, knee_l_ang
                th, sn = self.thigh_l, self.shin_l
            else:
                hx0, hy0 = hipr_x, hipr_y + fr_dy
                a1, a2 = hip_r_ang, knee_r_ang
                th, sn = self.thigh_r, self.shin_r
            paste_pivoted(canvas, shade_img(th[0], shade_f), th[1], th[2], hx0, hy0, angle_deg=a1)
            kx, ky = fk_rot(0, thigh_len, a1)
            paste_pivoted(canvas, shade_img(sn[0], shade_f), sn[1], sn[2], hx0 + kx, hy0 + ky, angle_deg=a1 + a2)

        # Determine true depth order (far side behind torso, near side in front!)
        # When facing Right (E/SE/NE): Left side is FAR, Right side is NEAR
        # When facing Left (W/SW/NW): Right side is FAR, Left side is NEAR
        if is_left:
            far_side, near_side = "r", "l"
        elif dir8 in (5, 6, 7):
            far_side, near_side = "l", "r"
        else:
            far_side, near_side = "l", "r"

        far_shade = 0.86 if (is_side or is_diag) else 1.0
        torso_part = self.torso_b if is_back else self.torso_f
        head_part = self.head_b if is_back else self.head_f

        # --- LAYER 1: Far Arm & Far Leg (behind torso for genuine 3D depth!) ---
        if is_side or is_diag:
            draw_arm(far_side, far_shade)
            draw_leg(far_side, far_shade)
        else:
            draw_leg("l", 1.0)
            draw_leg("r", 1.0)

        # --- LAYER 2: Skirt (if robed) + Torso Core ---
        if self.kind == "robed":
            sk = self.skirt_b if is_back else self.skirt_f
            hem_sway = (pose.get("hip_l", 0.0) - pose.get("hip_r", 0.0)) * 0.09
            paste_pivoted(canvas, sk[0], sk[1], sk[2], pelvis_x, pelvis_y, angle_deg=hem_sway, sx=torso_sx)

        paste_pivoted(canvas, torso_part[0], torso_part[1], torso_part[2], pelvis_x, pelvis_y, angle_deg=torso_lean, sx=torso_sx)

        # --- LAYER 3: Near Leg & Front/Back Arms ---
        if is_side or is_diag:
            draw_leg(near_side, 1.0)
        else:
            draw_arm("l", 1.0)
            draw_arm("r", 1.0)

        # --- LAYER 4: Head (independently nodding/bobbing on neck joint!) ---
        head_sx = 0.94 if is_side else 1.0
        head_img = head_part[0]
        if is_left and not is_back:
            head_img = head_img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            hpix = head_img.size[0] - head_part[1]
        else:
            hpix = head_part[1]
        paste_pivoted(canvas, head_img, hpix, head_part[2], neck_x, neck_y + head_nod * 0.4, angle_deg=torso_lean * 0.35 + head_nod, sx=head_sx)

        # --- LAYER 5: Near Arm (drawn in front of torso & shoulder!) ---
        if is_side or is_diag:
            draw_arm(near_side, 1.0)

        # --- LAYER 6: Attached Animated Prop / Weapon at Hand Joint! ---
        if prop_fn is not None:
            dom = near_side if (is_side or is_diag) else "r"
            hx, hy, hang = hand_positions.get(dom, (shr_x, shr_y + 20, 0.0))
            lx, ly, lang = hand_positions.get("l" if dom == "r" else "r", (shl_x, shl_y + 20, 0.0))
            prop_fn(canvas, dir8, (hx, hy, hang), (lx, ly, lang), (pelvis_x, pelvis_y))

        return canvas


class QuadrupedRig:
    """Articulated 4-legged creature rig (wolves, boar, dogs, cat) with head, 4 legs & wagging tail."""

    def __init__(self, front_img: Image.Image):
        sw, sh = front_img.size
        work_h = 128
        scale = work_h / max(1, sh)
        work_w = max(32, int(round(sw * scale)))
        self.front = front_img.resize((work_w, work_h), Image.Resampling.LANCZOS)
        self.back = make_back_view_hires(self.front, "non_humanoid")
        self.w, self.h = work_w, work_h

        arr = np.array(self.front, dtype=np.uint8)
        yy, xx = np.mgrid[0:work_h, 0:work_w]
        y_leg = int(work_h * 0.56)
        self.y_leg = y_leg

        # Master quadrupeds face RIGHT (head on right ~62%..100%, tail on left ~0%..26%)
        self.tail = crop_part(arr, (xx <= work_w * 0.25) & (yy <= work_h * 0.68), work_w * 0.23, work_h * 0.44)
        self.head = crop_part(arr, (xx >= work_w * 0.62) & (yy <= work_h * 0.62), work_w * 0.66, work_h * 0.42)
        self.body = crop_part(arr, (xx >= work_w * 0.20) & (xx <= work_w * 0.74) & (yy <= y_leg + 6), work_w * 0.48, y_leg)
        self.leg_b1 = crop_part(arr, (yy >= y_leg - 3) & (xx < work_w * 0.34), work_w * 0.26, y_leg)
        self.leg_b2 = crop_part(arr, (yy >= y_leg - 3) & (xx >= work_w * 0.30) & (xx < work_w * 0.50), work_w * 0.40, y_leg)
        self.leg_f1 = crop_part(arr, (yy >= y_leg - 3) & (xx >= work_w * 0.50) & (xx < work_w * 0.72), work_w * 0.62, y_leg)
        self.leg_f2 = crop_part(arr, (yy >= y_leg - 3) & (xx >= work_w * 0.68), work_w * 0.76, y_leg)

    def render(self, dir8: int, phase: float, mode: str = "walk") -> Image.Image:
        CW, CH, FOOT_Y = 260, 260, 224
        canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        s = math.sin(phase)
        c = math.cos(phase)

        if mode == "idle":
            b1, b2, f1, f2 = 0, 0, 0, 0
            dy = -2.0 * max(0, s)
            head_a = 4.0 * s
            tail_a = 14.0 * math.sin(phase * 2.0)
            body_a = 0.0
        elif mode == "attack":
            # Pounce windup -> bite lunge!
            p = phase / (2.0 * math.pi)
            if p < 0.38:
                t = p / 0.38
                b1, b2, f1, f2 = -20 * t, -15 * t, 22 * t, 18 * t
                dy, body_a, head_a, tail_a = 5 * t, 14 * t, -12 * t, -20 * t
            elif p < 0.72:
                t = (p - 0.38) / 0.34
                lunge = math.sin(t * math.pi)
                b1, b2, f1, f2 = 34 * lunge, 28 * lunge, -34 * lunge, -28 * lunge
                dy, body_a, head_a, tail_a = -14 * lunge, -16 * lunge, 18 * lunge, 22 * lunge
            else:
                t = 1.0 - (p - 0.72) / 0.28
                b1, b2, f1, f2 = 12 * t, 10 * t, -12 * t, -10 * t
                dy, body_a, head_a, tail_a = -4 * t, -6 * t, 6 * t, 10 * t
        else:
            amp = 32.0 if mode == "run" else 22.0
            b1, b2 = amp * s, -amp * s
            f1, f2 = -amp * c, amp * c
            dy = -abs(s) * (9.0 if mode == "run" else 5.0)
            body_a = c * (7.0 if mode == "run" else 3.5)
            head_a = -c * 5.0
            tail_a = 16.0 * s

        bx = CW * 0.5
        by = FOOT_Y - (self.h - self.y_leg) + dy
        w = self.w
        # Draw far legs, tail, body, near legs, head
        paste_pivoted(canvas, shade_img(self.leg_b2[0], 0.85), self.leg_b2[1], self.leg_b2[2], bx - w * 0.08, by, angle_deg=b2)
        paste_pivoted(canvas, shade_img(self.leg_f2[0], 0.85), self.leg_f2[1], self.leg_f2[2], bx + w * 0.26, by, angle_deg=f2)
        paste_pivoted(canvas, self.tail[0], self.tail[1], self.tail[2], bx - w * 0.25, by - self.h * 0.12, angle_deg=tail_a)
        paste_pivoted(canvas, self.body[0], self.body[1], self.body[2], bx, by, angle_deg=body_a)
        paste_pivoted(canvas, self.leg_b1[0], self.leg_b1[1], self.leg_b1[2], bx - w * 0.22, by, angle_deg=b1)
        paste_pivoted(canvas, self.leg_f1[0], self.leg_f1[1], self.leg_f1[2], bx + w * 0.14, by, angle_deg=f1)
        paste_pivoted(canvas, self.head[0], self.head[1], self.head[2], bx + w * 0.18, by - self.h * 0.14, angle_deg=head_a)

        # Project to dir8
        if dir8 in (1, 2, 3):
            canvas = canvas.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if dir8 in (3, 4, 5):
            canvas = shade_img(canvas, 0.86)
        if dir8 in (0, 4):
            # Foreshorten horizontally for front/back facing
            nw = int(CW * 0.78)
            sq = canvas.resize((nw, CH), Image.Resampling.BILINEAR)
            out = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            out.paste(sq, ((CW - nw) // 2, 0), sq)
            canvas = out
        return canvas


class WingedRig:
    """Articulated Winged Flier rig (bat, harpy, imp, gulls) with independent left/right wing pivots!"""

    def __init__(self, front_img: Image.Image):
        sw, sh = front_img.size
        work_h = 148
        scale = work_h / max(1, sh)
        work_w = max(32, int(round(sw * scale)))
        self.front = front_img.resize((work_w, work_h), Image.Resampling.LANCZOS)
        self.w, self.h = work_w, work_h
        arr = np.array(self.front, dtype=np.uint8)
        yy, xx = np.mgrid[0:work_h, 0:work_w]
        cx = work_w * 0.5
        body_hw = work_w * 0.19
        y_wing = work_h * 0.42
        self.wing_l = crop_part(arr, xx <= cx - body_hw * 0.75, cx - body_hw, y_wing)
        self.wing_r = crop_part(arr, xx >= cx + body_hw * 0.75, cx + body_hw, y_wing)
        self.body = crop_part(arr, (xx >= cx - body_hw * 1.15) & (xx <= cx + body_hw * 1.15), cx, work_h * 0.5)
        self.body_hw = body_hw
        self.y_wing = y_wing

    def render(self, dir8: int, phase: float, mode: str = "walk") -> Image.Image:
        CW, CH, FOOT_Y = 260, 260, 212
        canvas = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
        flap = math.sin(phase * (2.0 if mode != "idle" else 1.0))
        wing_ang = flap * (34.0 if mode != "idle" else 20.0)
        hover_y = -math.cos(phase * (2.0 if mode != "idle" else 1.0)) * (12.0 if mode != "idle" else 7.0)
        cx = CW * 0.5
        cy = FOOT_Y - self.h * 0.5 + hover_y
        wy = cy - (self.h * 0.5 - self.y_wing)
        lean = (-10.0 if dir8 in (5, 6, 7) else (10.0 if dir8 in (1, 2, 3) else 0.0)) if mode != "idle" else 0.0

        paste_pivoted(canvas, self.wing_l[0], self.wing_l[1], self.wing_l[2], cx - self.body_hw, wy, angle_deg=wing_ang)
        paste_pivoted(canvas, self.wing_r[0], self.wing_r[1], self.wing_r[2], cx + self.body_hw, wy, angle_deg=-wing_ang)
        paste_pivoted(canvas, self.body[0], self.body[1], self.body[2], cx, cy, angle_deg=lean)

        if dir8 in (1, 2, 3):
            canvas = canvas.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if dir8 in (3, 4, 5):
            canvas = shade_img(canvas, 0.85)
        return canvas


# ---------------------------------------------------------------------------
# 4. Expressive Skeletal Pose Generators (Idle, Walk, Run, Attack, 20 Activities)
# ---------------------------------------------------------------------------
def pose_idle(f: int, n: int) -> dict:
    p = 2.0 * math.pi * f / n
    s = math.sin(p)
    return {
        "pelvis_dy": -1.5 * max(0.0, s),
        "torso_lean": 1.2 * s,
        "head_nod": 2.2 * math.sin(p - 0.6),
        "sh_l": 4.5 * s, "elb_l": -5.0 * s,
        "sh_r": -4.5 * s, "elb_r": 5.0 * s,
        "hip_l": 0.0, "knee_l": 0.0, "hip_r": 0.0, "knee_r": 0.0,
    }


def pose_walk(f: int, n: int, running: bool = False) -> dict:
    p = 2.0 * math.pi * f / n
    s = math.sin(p)
    c = math.cos(p)
    leg_amp = 36.0 if running else 25.0
    arm_amp = 42.0 if running else 26.0
    bounce = 9.0 if running else 5.5
    # Knee bends naturally on the back/lifting phase of each leg!
    knee_l = max(0.0, -s) * (34.0 if running else 22.0) + max(0.0, c) * 10.0
    knee_r = max(0.0, s) * (34.0 if running else 22.0) + max(0.0, -c) * 10.0
    return {
        "pelvis_dy": -abs(s) * bounce + (3.0 if running else 0.0),
        "torso_lean": -(15.0 if running else 6.0) + c * 2.5,
        "head_nod": c * (4.0 if running else 2.2),
        # Arms swing strictly OPPOSITE to legs with bent elbows!
        "sh_l": -arm_amp * s,
        "elb_l": -(28.0 if running else 14.0) - max(0.0, -s) * 18.0,
        "sh_r": arm_amp * s,
        "elb_r": -(28.0 if running else 14.0) - max(0.0, s) * 18.0,
        "hip_l": leg_amp * s,
        "knee_l": knee_l,
        "hip_r": -leg_amp * s,
        "knee_r": knee_r,
    }


def pose_attack(f: int, n: int) -> dict:
    """True 12-frame skeletal combat attack: Windup raise (0..4) -> Explosive Lunge & Cleave (5..8) -> Recover (9..11)."""
    if f <= 4:
        t = f / 4.0
        return {
            "pelvis_dx": -14.0 * t, "pelvis_dy": 5.0 * t,
            "torso_lean": 18.0 * t, "head_nod": -8.0 * t,
            "sh_r": 115.0 * t, "elb_r": -32.0 * t,
            "sh_l": -35.0 * t, "elb_l": -25.0 * t,
            "hip_l": 22.0 * t, "knee_l": 18.0 * t,
            "hip_r": -26.0 * t, "knee_r": 22.0 * t,
        }
    elif f <= 8:
        t = (f - 4) / 4.0
        lunge = math.sin(t * math.pi * 0.86)
        swing = -68.0 * lunge + 22.0 * (1.0 - lunge)
        return {
            "pelvis_dx": 22.0 * lunge, "pelvis_dy": -5.0 * lunge,
            "torso_lean": -22.0 * lunge, "head_nod": 8.0 * lunge,
            "sh_r": swing, "elb_r": -12.0 * lunge,
            "sh_l": 45.0 * lunge, "elb_l": -22.0 * lunge,
            "hip_l": -34.0 * lunge, "knee_l": 12.0 * lunge,
            "hip_r": 36.0 * lunge, "knee_r": 28.0 * lunge,
        }
    else:
        t = 1.0 - (f - 8) / 4.0
        return {
            "pelvis_dx": 10.0 * t, "pelvis_dy": 0.0,
            "torso_lean": -10.0 * t, "head_nod": 3.0 * t,
            "sh_r": -25.0 * t, "elb_r": -8.0 * t,
            "sh_l": 15.0 * t, "elb_l": -8.0 * t,
            "hip_l": -14.0 * t, "knee_l": 6.0 * t,
            "hip_r": 14.0 * t, "knee_r": 10.0 * t,
        }


# --- Animated High-Res Pixel Props Attached Directly to Hand Joints for All 20 NPC Activities ---
def make_activity_pose_and_prop(act: str, f: int, n: int):
    p = 2.0 * math.pi * f / n
    s = math.sin(p)
    c = math.cos(p)
    t = f / float(n)

    def draw_tool_line(cv, x0, y0, x1, y1, col_handle=(122, 82, 46, 255), head_fn=None):
        d = ImageDraw.Draw(cv)
        d.line([(x0, y0), (x1, y1)], fill=(38, 24, 18, 255), width=7)
        d.line([(x0, y0), (x1, y1)], fill=col_handle, width=4)
        if head_fn:
            head_fn(d, x1, y1)

    if act == "hammer":
        # Overhead blacksmith hammer strike! (peak strike at f=7 matching peacehaven.js!)
        if f <= 5:
            u = f / 5.0
            pose = {"torso_lean": 16 * u, "sh_r": 125 * u, "elb_r": -35 * u, "sh_l": -18, "elb_l": -30, "pelvis_dy": -3 * u}
        elif f <= 8:
            u = (f - 5) / 3.0
            pose = {"torso_lean": 16 - 34 * u, "sh_r": 125 - 175 * u, "elb_r": -35 + 25 * u, "sh_l": -18, "elb_l": -30, "pelvis_dy": 4 * u}
        else:
            u = (f - 8) / 4.0
            pose = {"torso_lean": -18 * (1 - u), "sh_r": -50 * (1 - u), "elb_r": -10, "sh_l": -18, "elb_l": -30, "pelvis_dy": 4 * (1 - u)}

        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, hang = rhand
            ang = math.radians(-hang - 40) if d8 != 2 else math.radians(-hang + 220)
            tx, ty = hx + math.cos(ang) * 34, hy + math.sin(ang) * 34
            def head(d, x, y):
                d.rectangle([x - 10, y - 7, x + 10, y + 7], fill=(105, 112, 125, 255), outline=(38, 24, 18, 255), width=2)
                if f == 7:
                    d.ellipse([x - 12, y - 12, x + 12, y + 12], outline=(255, 210, 90, 230), width=3)
            draw_tool_line(cv, hx, hy, tx, ty, head_fn=head)
        return pose, prop

    if act == "chop":
        if f <= 5:
            u = f / 5.0
            pose = {"torso_lean": 18 * u, "sh_r": 130 * u, "elb_r": -25 * u, "sh_l": 100 * u, "elb_l": -25 * u, "pelvis_dy": -4 * u}
        elif f <= 8:
            u = (f - 5) / 3.0
            pose = {"torso_lean": 18 - 38 * u, "sh_r": 130 - 185 * u, "elb_r": -25 + 20 * u, "sh_l": 100 - 145 * u, "elb_l": -20, "pelvis_dy": 5 * u}
        else:
            u = (f - 8) / 4.0
            pose = {"torso_lean": -20 * (1 - u), "sh_r": -55 * (1 - u), "sh_l": -45 * (1 - u), "pelvis_dy": 5 * (1 - u)}

        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, hang = rhand
            ang = math.radians(-hang - 35) if d8 != 2 else math.radians(-hang + 215)
            tx, ty = hx + math.cos(ang) * 38, hy + math.sin(ang) * 38
            def axe_head(d, x, y):
                d.polygon([(x - 4, y - 10), (x + 12, y - 6), (x + 10, y + 10), (x - 4, y + 4)], fill=(175, 185, 198, 255), outline=(38, 24, 18, 255))
            draw_tool_line(cv, hx, hy, tx, ty, head_fn=axe_head)
        return pose, prop

    if act == "sweep":
        pose = {"torso_lean": -10 + 4 * s, "sh_r": -25 + 32 * s, "elb_r": -18, "sh_l": -15 + 28 * s, "elb_l": -22, "pelvis_dy": 2 * abs(s)}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            bx, by = hx + s * 24, pelv[1] + 46
            def bristles(d, x, y):
                d.polygon([(x - 10, y - 2), (x + 10, y - 2), (x + 15, y + 14), (x - 15, y + 14)], fill=(198, 165, 92, 255), outline=(42, 28, 18, 255))
            draw_tool_line(cv, hx - s * 8, hy - 22, bx, by, head_fn=bristles)
        return pose, prop

    if act == "water":
        pose = {"torso_lean": -14 - 4 * max(0, s), "sh_r": -42 - 14 * s, "elb_r": -25, "sh_l": 12, "pelvis_dy": 2}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            d = ImageDraw.Draw(cv)
            dir_x = -1 if d8 == 2 else 1
            d.rectangle([hx - 9, hy - 6, hx + 9, hy + 10], fill=(125, 148, 162, 255), outline=(38, 24, 18, 255), width=2)
            d.line([(hx + dir_x * 8, hy), (hx + dir_x * 20, hy - 5)], fill=(115, 138, 152, 255), width=4)
            # Sparkling water droplets pouring down!
            for k in range(4):
                dy_drop = ((f * 7 + k * 9) % 28)
                dx_drop = dir_x * (22 + k * 3)
                d.ellipse([hx + dx_drop - 2, hy + dy_drop - 2, hx + dx_drop + 2, hy + dy_drop + 2], fill=(115, 215, 255, 230))
        return pose, prop

    if act == "hoe":
        pose = {"torso_lean": -14 + 14 * s, "sh_r": 35 * s - 25, "elb_r": -22, "sh_l": 25 * s - 15, "elb_l": -18, "pelvis_dy": 3 - 3 * s}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            dir_x = -1 if d8 == 2 else 1
            tx, ty = hx + dir_x * (18 + 10 * s), pelv[1] + 42 - 16 * max(0, s)
            def blade(d, x, y):
                d.rectangle([x - 4, y - 3, x + 10, y + 5], fill=(135, 142, 152, 255), outline=(38, 24, 18, 255), width=2)
            draw_tool_line(cv, hx - dir_x * 10, hy - 18, tx, ty, head_fn=blade)
        return pose, prop

    if act == "pray":
        pose = {"torso_lean": -8 - 2 * s, "head_nod": 14 + 3 * s, "sh_r": -42, "elb_r": -65, "sh_l": -42, "elb_l": -65, "pelvis_dy": 4}
        def prop(cv, d8, rhand, lhand, pelv):
            if abs(s) > 0.2:
                ov = Image.new("RGBA", cv.size, (0, 0, 0, 0))
                d = ImageDraw.Draw(ov)
                cx = (rhand[0] + lhand[0]) * 0.5
                cy = (rhand[1] + lhand[1]) * 0.5 - 6
                r = 14 + int(6 * abs(s))
                d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 236, 155, int(65 * abs(s))))
                cv.alpha_composite(ov)
        return pose, prop

    if act == "sit":
        pose = {"pelvis_dy": 16, "torso_lean": 3 * s, "head_nod": 3 * c, "sh_r": -18, "elb_r": -30, "sh_l": -18, "elb_l": -30, "hip_l": -52, "knee_l": 56, "hip_r": -52, "knee_r": 56}
        return pose, None

    if act == "doze":
        nod = 16 + 10 * max(0, s)
        pose = {"pelvis_dy": 12, "torso_lean": -6 - 4 * max(0, s), "head_nod": nod, "sh_r": -14, "elb_r": -28, "sh_l": -14, "elb_l": -28, "hip_l": -45, "knee_l": 48, "hip_r": -45, "knee_r": 48}
        return pose, None

    if act == "eat":
        lift = max(0.0, s)
        pose = {"head_nod": 5 * lift, "sh_r": -55 - 35 * lift, "elb_r": -55 - 30 * lift, "sh_l": -24, "elb_l": -32}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            d = ImageDraw.Draw(cv)
            d.ellipse([hx - 7, hy - 6, hx + 7, hy + 6], fill=(218, 164, 88, 255), outline=(42, 28, 18, 255), width=2)
        return pose, prop

    if act == "read":
        pose = {"head_nod": 10 + 3 * s, "sh_r": -46, "elb_r": -44, "sh_l": -46, "elb_l": -44}
        def prop(cv, d8, rhand, lhand, pelv):
            cx = (rhand[0] + lhand[0]) * 0.5
            cy = (rhand[1] + lhand[1]) * 0.5 - 4
            d = ImageDraw.Draw(cv)
            d.rectangle([cx - 16, cy - 10, cx + 16, cy + 10], fill=(120, 74, 42, 255), outline=(38, 24, 18, 255), width=2)
            d.rectangle([cx - 13, cy - 8, cx - 1, cy + 8], fill=(242, 228, 195, 255))
            d.rectangle([cx + 1, cy - 8, cx + 13, cy + 8], fill=(235, 218, 182, 255))
        return pose, prop

    if act == "talk":
        pose = {"head_nod": 6 * math.sin(p * 2), "torso_lean": 3 * s, "sh_r": -30 - 24 * max(0, s), "elb_r": -42 - 18 * s, "sh_l": -22 - 18 * max(0, -s), "elb_l": -35}
        return pose, None

    if act == "hawk":
        pose = {"torso_lean": 5 * s, "head_nod": -6 + 4 * s, "sh_r": -105 - 24 * s, "elb_r": -25, "sh_l": -36, "elb_l": -45, "pelvis_dy": -3 * abs(s)}
        return pose, None

    if act == "stretch":
        up = 0.5 + 0.5 * s
        pose = {"pelvis_dy": -6 * up, "torso_lean": 10 * up, "head_nod": -12 * up, "sh_r": -135 * up, "elb_r": -18 * up, "sh_l": -135 * up, "elb_l": -18 * up}
        return pose, None

    if act == "knit":
        pose = {"pelvis_dy": 10, "head_nod": 10 + 3 * s, "sh_r": -38 + 8 * s, "elb_r": -52 - 10 * s, "sh_l": -38 - 8 * s, "elb_l": -52 + 10 * s, "hip_l": -36, "knee_l": 40, "hip_r": -36, "knee_r": 40}
        def prop(cv, d8, rhand, lhand, pelv):
            cx = (rhand[0] + lhand[0]) * 0.5
            cy = (rhand[1] + lhand[1]) * 0.5
            d = ImageDraw.Draw(cv)
            d.ellipse([cx - 8, cy - 6, cx + 8, cy + 8], fill=(185, 76, 84, 255), outline=(42, 24, 18, 255), width=2)
            d.line([(cx - 14, cy - 8 + s * 3), (cx + 14, cy + 6 - s * 3)], fill=(215, 200, 175, 255), width=2)
        return pose, prop

    if act == "play":
        hop = abs(s)
        pose = {"pelvis_dy": -16 * hop, "torso_lean": 10 * c, "sh_r": -95 * hop - 15, "elb_r": -20, "sh_l": -95 * hop - 15, "elb_l": -20, "hip_l": 28 * s, "knee_l": 26 * hop, "hip_r": -28 * s, "knee_r": 26 * hop}
        return pose, None

    if act == "draw_water":
        pull = 0.5 + 0.5 * s
        pose = {"torso_lean": -12 + 16 * pull, "sh_r": -55 - 35 * pull, "elb_r": -30 - 30 * pull, "sh_l": -45 - 35 * pull, "elb_l": -30 - 30 * pull, "pelvis_dy": 4 * (1 - pull)}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            d = ImageDraw.Draw(cv)
            by = hy + int(24 * (1 - pull))
            d.line([(hx, hy), (hx, by)], fill=(168, 138, 92, 255), width=3)
            d.rectangle([hx - 10, by, hx + 10, by + 16], fill=(138, 94, 52, 255), outline=(38, 24, 18, 255), width=2)
        return pose, prop

    if act == "lamp":
        pose = {"sh_r": -75 - 12 * s, "elb_r": -30, "sh_l": 8, "head_nod": -4}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            ov = Image.new("RGBA", cv.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            r = 22 + int(4 * s)
            d.ellipse([hx - r, hy - r, hx + r, hy + r], fill=(255, 205, 85, 85))
            d.rectangle([hx - 7, hy - 8, hx + 7, hy + 10], fill=(255, 224, 110, 255), outline=(62, 42, 22, 255), width=2)
            cv.alpha_composite(ov)
        return pose, prop

    if act == "lift":
        up = 0.5 + 0.5 * s
        pose = {"pelvis_dy": 10 * (1 - up), "torso_lean": -12 * (1 - up), "sh_r": -55 - 35 * up, "elb_r": -45, "sh_l": -55 - 35 * up, "elb_l": -45, "hip_l": 18 * (1 - up), "knee_l": 24 * (1 - up), "hip_r": 18 * (1 - up), "knee_r": 24 * (1 - up)}
        def prop(cv, d8, rhand, lhand, pelv):
            cx = (rhand[0] + lhand[0]) * 0.5
            cy = (rhand[1] + lhand[1]) * 0.5 - 8
            d = ImageDraw.Draw(cv)
            d.rectangle([cx - 18, cy - 16, cx + 18, cy + 14], fill=(166, 118, 66, 255), outline=(42, 26, 16, 255), width=3)
            d.line([(cx - 16, cy - 14), (cx + 16, cy + 12)], fill=(122, 82, 44, 255), width=2)
        return pose, prop

    if act == "stir":
        pose = {"torso_lean": -10, "sh_r": -48 + 18 * s, "elb_r": -32 + 16 * c, "sh_l": -25, "elb_l": -35}
        def prop(cv, d8, rhand, lhand, pelv):
            hx, hy, _ = rhand
            draw_tool_line(cv, hx, hy, hx + 14 * s, hy + 30 + 6 * c)
        return pose, prop

    # default: "wave"
    pose = {"head_nod": 4 * s, "sh_r": -125 + 22 * math.sin(p * 2), "elb_r": -25 + 18 * math.cos(p * 2), "sh_l": 6}
    return pose, None


# ---------------------------------------------------------------------------
# 5. Crisp HD-2D Combat VFX Overlays (at target cell resolution)
# ---------------------------------------------------------------------------
def draw_rich_slash(canvas: Image.Image, cx: int, cy: int, radius: int, dir_idx: int, progress: float, color: tuple[int, int, int], thickness: int = 6, sweep_deg: int = 150) -> None:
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
    outer_pts, inner_pts, c_out_pts, c_in_pts = [], [], [], []
    for i in range(steps + 1):
        t = i / steps
        ang = math.radians(start_deg + (end_deg - start_deg) * t)
        w_prof = math.sin(t * math.pi) * (0.45 + 0.75 * t)
        thick = max(1.0, thickness * w_prof * (0.7 + 0.3 * fade))
        outer_pts.append((cx + math.cos(ang) * (radius + thick * 0.45), cy + math.sin(ang) * (radius + thick * 0.45)))
        inner_pts.append((cx + math.cos(ang) * max(2.0, radius - thick * 0.75), cy + math.sin(ang) * max(2.0, radius - thick * 0.75)))
        c_out_pts.append((cx + math.cos(ang) * (radius + thick * 0.2), cy + math.sin(ang) * (radius + thick * 0.2)))
        c_in_pts.append((cx + math.cos(ang) * max(2.0, radius - thick * 0.25), cy + math.sin(ang) * max(2.0, radius - thick * 0.25)))
    draw.polygon(outer_pts + list(reversed(inner_pts)), fill=(r, g, b, int(215 * fade)))
    draw.polygon(c_out_pts + list(reversed(c_in_pts)), fill=(255, 252, 235, int(245 * fade)))
    canvas.alpha_composite(overlay)


def draw_steel_blade(canvas: Image.Image, x0: int, y0: int, x1: int, y1: int, width: int = 3) -> None:
    draw = ImageDraw.Draw(canvas)
    draw.line([(x0, y0), (x1, y1)], fill=(42, 28, 22, 255), width=width + 2)
    draw.line([(x0, y0), (x1, y1)], fill=(198, 214, 228, 255), width=width)
    draw.line([(x0, y0), (x1, y1)], fill=(252, 254, 255, 255), width=1)
    ang = math.atan2(y1 - y0, x1 - x0) + math.pi / 2
    gx, gy = int(round(x0 + (x1 - x0) * 0.16)), int(round(y0 + (y1 - y0) * 0.16))
    dx, dy = int(round(math.cos(ang) * 4)), int(round(math.sin(ang) * 4))
    draw.line([(gx - dx, gy - dy), (gx + dx, gy + dy)], fill=(205, 162, 68, 255), width=2)


def draw_diamond_glint(canvas: Image.Image, cx: int, cy: int, radius: int, color: tuple[int, int, int], alpha: int = 235) -> None:
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    r, g, b = color
    gr = max(3, int(radius * 0.68))
    draw.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(r, g, b, int(alpha * 0.28)))
    draw.polygon([(cx - radius, cy), (cx, cy - 2), (cx + radius, cy), (cx, cy + 2)], fill=(r, g, b, alpha))
    draw.polygon([(cx, cy - radius), (cx + 2, cy), (cx, cy + radius), (cx - 2, cy)], fill=(r, g, b, alpha))
    draw.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(255, 255, 248, 255))
    canvas.alpha_composite(overlay)


def draw_shockwave(canvas: Image.Image, cx: int, cy: int, rx: int, ry: int, color: tuple[int, int, int], alpha: int = 225) -> None:
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    r, g, b = color
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(r, g, b, alpha), width=3)
    draw.ellipse([cx - rx + 2, cy - ry + 1, cx + rx - 2, cy + ry - 1], outline=(255, 250, 232, min(255, alpha)), width=1)
    canvas.alpha_composite(overlay)


# ---------------------------------------------------------------------------
# 6. Downsample High-Res Posed Frame to Exact Game Cell with Foot Lock
# ---------------------------------------------------------------------------
def bake_hires_to_cell(hires: Image.Image, cell_size: tuple[int, int], foot_y: int, scale_ratio: float, dx: int = 0, dy: int = 0) -> Image.Image:
    """
    Scale the 260x260 high-res posed rig canvas (where feet sit at y=224 and center x=130)
    by exact fixed `scale_ratio = target_h / rig_h` so character height NEVER jitters
    across frames, and lock y=224 directly onto `foot_y`!
    """
    cw, ch = cell_size
    hw, hh = hires.size
    nw = max(4, int(round(hw * scale_ratio)))
    nh = max(4, int(round(hh * scale_ratio)))
    small = downsample_crisp(hires, nw, nh)
    out = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = cw // 2 - int(round(130 * scale_ratio)) + dx
    py = foot_y - int(round(224 * scale_ratio)) + dy
    out.paste(small, (px, py), small)
    return out


# ---------------------------------------------------------------------------
# 7. Per-Character Worker (Runs in Parallel Across All CPU Cores!)
# ---------------------------------------------------------------------------
def build_one_character(job: tuple):
    name, cut_bytes, cut_size, cfg = job
    cutout = Image.frombytes("RGBA", cut_size, cut_bytes)

    cell = cfg["cell"]
    foot_y = cfg["foot_y"]
    target_h = cfg["target_h"]
    kind = cfg["kind"]
    has_attack = cfg["has_attack"]
    accent = cfg["accent"]
    build_ext = cfg["build_ext"]
    full_ext = cfg["full_ext"]
    build_boss_atk = cfg["build_boss_atk"]

    # Choose appropriate true skeletal rig class
    if kind == "quadruped":
        rig = QuadrupedRig(cutout)
        scale_ratio = target_h / float(rig.h)
    elif kind == "flier":
        rig = WingedRig(cutout)
        scale_ratio = target_h / float(rig.h)
    else:
        rig_kind = "robed" if kind == "robed" else "humanoid"
        rig = BipedRig(cutout, kind=rig_kind)
        scale_ratio = target_h / float(rig.h)

    cs = (cell, cell)
    rows = 24 if has_attack else 16
    sheet = Image.new("RGBA", (12 * cell, rows * cell), (0, 0, 0, 0))
    dir_vecs = {0: (0, 1), 1: (-0.7, 0.7), 2: (-1, 0), 3: (-0.7, -0.7), 4: (0, -1), 5: (0.7, -0.7), 6: (1, 0), 7: (0.7, 0.7)}

    def render_frame(d8: int, mode: str, f: int, n: int = 12):
        phase = 2.0 * math.pi * f / n
        if isinstance(rig, QuadrupedRig):
            hr = rig.render(d8, phase, mode=mode)
        elif isinstance(rig, WingedRig):
            hr = rig.render(d8, phase, mode=mode)
        else:
            if mode == "idle":
                hr = rig.render(d8, pose_idle(f, n))
            elif mode == "walk":
                hr = rig.render(d8, pose_walk(f, n, running=False))
            elif mode == "run":
                hr = rig.render(d8, pose_walk(f, n, running=True))
            else:
                hr = rig.render(d8, pose_attack(f, n))
        fr = bake_hires_to_cell(hr, cs, foot_y, scale_ratio)
        if mode == "attack":
            vx, vy = dir_vecs[d8]
            if f == 4:
                draw_diamond_glint(fr, cell // 2 + int(vx * 12), foot_y - target_h // 2 + int(vy * 8), 6, (255, 244, 185), 220)
            elif 5 <= f <= 8:
                draw_rich_slash(fr, cell // 2 + int(vx * 14), foot_y - target_h // 2 + int(vy * 9), max(12, target_h // 2), d8, (f - 4) / 4.0, accent, thickness=max(4, cell // 12))
        return fr

    # Build anim8/<name>.png (Idle 0..7, Walk 8..15, optional Attack 16..23)
    for d in range(8):
        for f in range(12):
            sheet.paste(render_frame(d, "idle", f), (f * cell, d * cell))
            sheet.paste(render_frame(d, "walk", f), (f * cell, (d + 8) * cell))
            if has_attack:
                sheet.paste(render_frame(d, "attack", f), (f * cell, (d + 16) * cell))

    sheet.save(os.path.join(ASSETS_DIR, "anim8", f"{name}.png"), optimize=True)

    # Build anim8/ext/<name>.png (8 rows run, or 88 rows run + 20 articulated daily-life activities!)
    if build_ext:
        ext_rows = 88 if full_ext else 8
        ext_sheet = Image.new("RGBA", (12 * cell, ext_rows * cell), (0, 0, 0, 0))
        for d in range(8):
            for f in range(12):
                ext_sheet.paste(render_frame(d, "run", f), (f * cell, d * cell))
        if full_ext and isinstance(rig, BipedRig):
            dir4 = [0, 2, 4, 6]  # S, W, N, E
            for ai, act in enumerate(ACT_ROWS):
                for ki, d8 in enumerate(dir4):
                    row = 8 + ai * 4 + ki
                    for f in range(12):
                        pose, prop_fn = make_activity_pose_and_prop(act, f, 12)
                        hr = rig.render(d8, pose, prop_fn=prop_fn)
                        fr = bake_hires_to_cell(hr, cs, foot_y, scale_ratio)
                        ext_sheet.paste(fr, (f * cell, row * cell))
        ext_sheet.save(os.path.join(ASSETS_DIR, "anim8", "ext", f"{name}.png"), optimize=True)

    # Build dedicated 8-direction attack strip assets/boss_atk/<name>.png (12x8 of 64x64) for Wild Bosses!
    if build_boss_atk:
        atk_acc = WILD_BOSS_SHEETS[name]
        batk = Image.new("RGBA", (12 * 64, 8 * 64), (0, 0, 0, 0))
        for d in range(8):
            vx, vy = dir_vecs[d]
            for f in range(12):
                fr = render_frame(d, "attack", f)
                if 5 <= f <= 8:
                    draw_rich_slash(fr, 32 + int(vx * 12), 42 + int(vy * 8), 18, d, (f - 4) / 4.0, atk_acc, thickness=6)
                if f == 6:
                    draw_shockwave(fr, 32 + int(vx * 10), 58, 16, 5, atk_acc, 210)
                batk.paste(fr, (f * 64, d * 64))
        batk.save(os.path.join(ASSETS_DIR, "boss_atk", f"{name}.png"), optimize=True)

    return name


# ---------------------------------------------------------------------------
# 8. Kael Full 8-Direction Walk + 8-Direction Sprint + 8-Direction Slash + Ext
# ---------------------------------------------------------------------------
def build_kael_everything(kael_cutout: Image.Image, kael_poses_path: str) -> None:
    """
    Build ALL Kael sprite assets with EXACT 68px height (1.19 m @ px=0.0175, foot_y=118):
      - anim8/kael.png        (1536x2048, 12x16): True 8-direction Idle & Walk!
      - anim8/ext/kael.png    (1536x11264, 12x88): True 8-direction Sprint + all 20 activities!
      - hd2d/kael_actions.png (768x768, 6x6): Sprint, 3-hit combos, Dash, Guard/Parry!
      - hd2d/kael_diag.png    (768x3072, 6x24): ALL 8 DIRECTIONS (0..7) x 3 SWORD COMBOS!
      - hd2d/kael_lying_head.png (24x28): Kael head for bed wake-up scene!
    """
    poses_raw = extract_grid(kael_poses_path, 4, 3, [
        "sw0", "sw1", "sw2", "sw3",
        "sp0", "sp1", "sp2", "sp3",
        "fw0", "fw1", "bw0", "bw1",
    ])
    cs = (128, 128)
    foot_y = 118
    TARGET_H = 68

    def fit_k(src: Image.Image, th: int = TARGET_H, mw: int = 86) -> Image.Image:
        sw, sh = src.size
        sc = min(th / sh, mw / sw)
        return downsample_crisp(src, max(4, int(round(sw * sc))), max(4, int(round(sh * sc))))

    def place_k(sp: Image.Image, dx: int = 0, dy: int = 0, ang: float = 0.0, sx: float = 1.0, sy: float = 1.0) -> Image.Image:
        im = sp
        if abs(sx - 1.0) > 0.01 or abs(sy - 1.0) > 0.01:
            im = im.resize((max(4, int(round(im.size[0] * sx))), max(4, int(round(im.size[1] * sy)))), Image.Resampling.NEAREST)
        if abs(ang) >= 0.5:
            im = im.rotate(ang, resample=Image.Resampling.NEAREST, expand=True)
            bb = im.getbbox()
            if bb:
                im = im.crop(bb)
        cv = Image.new("RGBA", cs, (0, 0, 0, 0))
        cv.paste(im, ((128 - im.size[0]) // 2 + dx, foot_y - im.size[1] + dy), im)
        return cv

    # Also build a true BipedRig for Kael (used for 20 activities & crisp 3/4 diagonal articulations!)
    kael_rig = BipedRig(kael_cutout, kind="humanoid")
    rig_scale = TARGET_H / float(kael_rig.h)

    idle_front = fit_k(kael_cutout)
    side_r = [fit_k(poses_raw[f"sw{i}"]) for i in range(4)]
    side_l = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in side_r]
    sprint_r = [fit_k(poses_raw[f"sp{i}"], th=66, mw=92) for i in range(4)]
    sprint_l = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in sprint_r]
    fw = [fit_k(poses_raw["fw0"]), fit_k(poses_raw["fw1"])]
    bw = [fit_k(poses_raw["bw0"]), fit_k(poses_raw["bw1"])]

    # Distinct 3/4 diagonal sprites (SE/SW = skeletal 3/4 front; NE/NW = slightly angled true hand-drawn back!)
    def make_bw_diag(im: Image.Image, flip_l: bool) -> Image.Image:
        nw = max(4, int(round(im.size[0] * 0.90)))
        sq = im.resize((nw, im.size[1]), Image.Resampling.NEAREST)
        return sq.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip_l else sq

    # --- 1. anim8/kael.png (12x16 of 128x128) — TRUE 8 DISTINCT DIRECTIONS ---
    anim8 = Image.new("RGBA", (12 * 128, 16 * 128), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            phase = 2.0 * math.pi * f / 12.0
            bob = -int(round(abs(math.sin(phase)) * 2.5))
            # Idle
            if d == 0:
                idle_fr = place_k(idle_front, dy=-1 if math.sin(phase) > 0.35 else 0)
            elif d == 4:
                idle_fr = place_k(bw[0], dy=-1 if math.sin(phase) > 0.35 else 0)
            elif d == 6:
                idle_fr = place_k(side_r[1], dy=-1 if math.sin(phase) > 0.35 else 0)
            elif d == 2:
                idle_fr = place_k(side_l[1], dy=-1 if math.sin(phase) > 0.35 else 0)
            elif d in (1, 7):
                idle_fr = bake_hires_to_cell(kael_rig.render(d, pose_idle(f, 12)), cs, foot_y, rig_scale)
            else:  # 3:NW, 5:NE (true hand-drawn back-view angled!)
                idle_fr = place_k(make_bw_diag(bw[0], d == 3), dy=-1 if math.sin(phase) > 0.35 else 0)
            anim8.paste(idle_fr, (f * 128, d * 128))

            # Walk (all 8 directions visually distinct!)
            if d == 0:  # S: hand-drawn front walk cycle
                seq = [fw[0], fw[0], idle_front, fw[1], fw[1], idle_front]
                w_fr = place_k(seq[(f // 2) % 6], dy=bob)
            elif d == 4:  # N: hand-drawn true back walk cycle
                w_fr = place_k(bw[(f // 3) % 2], dy=bob)
            elif d == 6:  # E: 4-frame hand-drawn side walk right
                w_fr = place_k(side_r[(f * 4 // 12) % 4], dy=bob)
            elif d == 2:  # W: 4-frame hand-drawn side walk left
                w_fr = place_k(side_l[(f * 4 // 12) % 4], dy=bob)
            elif d in (1, 7):  # SW, SE: true articulated 3/4 front walk!
                w_fr = bake_hires_to_cell(kael_rig.render(d, pose_walk(f, 12, running=False)), cs, foot_y, rig_scale)
            else:  # 3:NW, 5:NE: angled hand-drawn back walk with clear leg alternation!
                bpose = make_bw_diag(bw[(f // 3) % 2], d == 3)
                w_fr = place_k(bpose, dx=(-2 if d == 3 else 2) * (1 if f % 6 < 3 else 0), dy=bob, ang=(4.0 if d == 3 else -4.0))
            anim8.paste(w_fr, (f * 128, (d + 8) * 128))
    anim8.save(os.path.join(ASSETS_DIR, "anim8/kael.png"), optimize=True)

    # --- 2. anim8/ext/kael.png (12x88 of 128x128) — TRUE 8-DIR SPRINT + 20 ACTIVITIES! ---
    ext = Image.new("RGBA", (12 * 128, 88 * 128), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            phase = 2.0 * math.pi * f / 12.0
            bob = -int(round(abs(math.sin(phase)) * 4.0))
            if d in (6, 7):  # E, SE: hand-drawn forward-leaning heroic sprint right!
                sp = sprint_r[(f * 4 // 12) % 4]
                fr = place_k(sp, dx=3, dy=bob + (2 if d == 7 else 0))
            elif d in (1, 2):  # W, SW: hand-drawn forward-leaning heroic sprint left!
                sp = sprint_l[(f * 4 // 12) % 4]
                fr = place_k(sp, dx=-3, dy=bob + (2 if d == 1 else 0))
            elif d == 0:  # S: front sprint leaning toward camera
                fr = bake_hires_to_cell(kael_rig.render(0, pose_walk(f, 12, running=True)), cs, foot_y, rig_scale)
            else:  # N, NW, NE: fast leaning back sprint with flying cloak!
                bpose = bw[(f // 2) % 2]
                if d == 3:
                    bpose = make_bw_diag(bpose, True)
                elif d == 5:
                    bpose = make_bw_diag(bpose, False)
                fr = place_k(bpose, dy=bob - 2, ang=(6.0 if d == 3 else (-6.0 if d == 5 else 0.0)), sx=1.04, sy=0.94)
            ext.paste(fr, (f * 128, d * 128))

    # Rows 8..87: 20 articulated daily activities for Kael (sit, etc.)
    for ai, act in enumerate(ACT_ROWS):
        for ki, d8 in enumerate([0, 2, 4, 6]):
            row = 8 + ai * 4 + ki
            for f in range(12):
                pose, prop_fn = make_activity_pose_and_prop(act, f, 12)
                hr = kael_rig.render(d8, pose, prop_fn=prop_fn)
                ext.paste(bake_hires_to_cell(hr, cs, foot_y, rig_scale), (f * 128, row * 128))
    ext.save(os.path.join(ASSETS_DIR, "anim8/ext/kael.png"), optimize=True)

    # --- 3. hd2d/kael_diag.png (6x24 of 128x128) — TRUE ALL-8-DIRECTION 3-HIT SWORD COMBOS! ---
    # Row = dir8 * 3 + (combo - 1), for ALL dir8 in 0..7 (0:S, 1:SW, 2:W, 3:NW, 4:N, 5:NE, 6:E, 7:SE)!
    diag8 = Image.new("RGBA", (6 * 128, 24 * 128), (0, 0, 0, 0))
    dir_vecs = {
        0: (0.0, 1.0), 1: (-0.72, 0.72), 2: (-1.0, 0.0), 3: (-0.72, -0.72),
        4: (0.0, -1.0), 5: (0.72, -0.72), 6: (1.0, 0.0), 7: (0.72, 0.72),
    }
    combo_styles = [
        ((255, 228, 132), 34, 8),   # Combo 1: Swift gold horizontal cleave
        ((155, 228, 255), 36, 9),   # Combo 2: Rising sky-cyan cross-slash
        ((255, 148, 78),  41, 11),  # Combo 3: Heavy dawn-flame overhead finisher!
    ]
    for d8 in range(8):
        vx, vy = dir_vecs[d8]
        is_left = d8 in (1, 2, 3)
        is_back = d8 in (3, 4, 5)
        is_front = d8 == 0
        side_sign = -1 if is_left else (1 if d8 in (5, 6, 7) else 1)

        if is_front:
            wind_sp, lunge_sp, rec_sp = fw[0], fw[1], idle_front
        elif is_back:
            b0 = make_bw_diag(bw[0], is_left) if d8 != 4 else bw[0]
            b1 = make_bw_diag(bw[1], is_left) if d8 != 4 else bw[1]
            wind_sp, lunge_sp, rec_sp = b0, b1, b0
        elif is_left:
            wind_sp, lunge_sp, rec_sp = side_l[0], sprint_l[0], side_l[1]
        else:
            wind_sp, lunge_sp, rec_sp = side_r[0], sprint_r[0], side_r[1]

        for combo, (col, rad, thick) in enumerate(combo_styles):
            row = d8 * 3 + combo
            for f in range(6):
                if f <= 1:
                    # Deep coil windup pulling steel sword back
                    t = (f + 1) / 2.0
                    dx = int(round(-vx * 10 * t))
                    dy = int(round(-vy * 6 * t)) + (3 if combo < 2 else -4)
                    ang = side_sign * (14 * t) if d8 not in (0, 4) else (6 if combo == 1 else -6)
                    fr = place_k(wind_sp, dx=dx, dy=dy, ang=ang)
                    # Drawn blade pulled back behind Kael
                    bx0 = 64 + dx - int(vx * 8)
                    by0 = 84 + dy - int(vy * 6)
                    bx1 = bx0 - int(vx * 26) + (18 if d8 in (0, 4) else 0)
                    by1 = by0 - int(vy * 22) - (26 if combo == 2 else 10)
                    draw_steel_blade(fr, bx0, by0, bx1, by1, width=3)
                    if f == 1:
                        draw_diamond_glint(fr, bx1, by1, 7, (255, 248, 198), 225)
                elif f <= 4:
                    # Explosive lunge forward + sweeping sword blade + layered crescent arc!
                    lunge = math.sin(((f - 1) / 3.2) * math.pi * 0.90)
                    dx = int(round(vx * 16 * lunge))
                    dy = int(round(vy * 10 * lunge)) - int(round(3 * lunge))
                    ang = -side_sign * (15 * lunge) if d8 not in (0, 4) else 0.0
                    fr = place_k(lunge_sp, dx=dx, dy=dy, ang=ang)
                    # Sword sweeps across the attack arc
                    prog = (f - 1.5) / 2.8
                    dir_angles = {0: 90, 1: 135, 2: 180, 3: 225, 4: 270, 5: 315, 6: 0, 7: 45}
                    sweep_ang = math.radians(dir_angles[d8] + (-55 + 115 * prog) * (1 if combo != 1 else -1))
                    hx = 64 + dx + int(vx * 10)
                    hy = 84 + dy + int(vy * 8)
                    tx = hx + int(round(math.cos(sweep_ang) * (36 + combo * 3)))
                    ty = hy + int(round(math.sin(sweep_ang) * (32 + combo * 3)))
                    # Draw blade behind Kael when slashing North (d8==4), in front otherwise!
                    if d8 == 4:
                        back_blade = Image.new("RGBA", cs, (0, 0, 0, 0))
                        draw_steel_blade(back_blade, hx, hy - 14, tx, ty - 14, width=3)
                        draw_rich_slash(back_blade, 64 + int(vx * 18), 66 + int(vy * 14), rad, d8, (f - 1) / 3.2, col, thickness=thick)
                        back_blade.alpha_composite(fr)
                        fr = back_blade
                    else:
                        draw_steel_blade(fr, hx, hy, tx, ty, width=3)
                        draw_rich_slash(fr, 64 + int(vx * 18), 84 + int(vy * 14), rad, d8, (f - 1) / 3.2, col, thickness=thick)
                    if combo == 2 and f == 3:
                        draw_shockwave(fr, 64 + int(vx * 24), 112 + int(vy * 8), 24, 7, col, 215)
                else:
                    fr = place_k(rec_sp, dx=int(round(vx * 4)), dy=int(round(vy * 2)))
                diag8.paste(fr, (f * 128, row * 128))
    diag8.save(os.path.join(ASSETS_DIR, "hd2d/kael_diag.png"), optimize=True)

    # --- 4. hd2d/kael_actions.png (6x6 of 128x128) — Sprint, E-Combos, Dash, Guard/Parry ---
    actions = Image.new("RGBA", (6 * 128, 6 * 128), (0, 0, 0, 0))
    sprint_seq = [sprint_r[0], sprint_r[1], sprint_r[1], sprint_r[2], sprint_r[3], sprint_r[3]]
    sprint_bob = [-1, -4, -3, -1, -4, -2]
    for f in range(6):
        actions.paste(place_k(sprint_seq[f], dx=3, dy=sprint_bob[f]), (f * 128, 0))
    # Copy East (dir=6) 3 combos cleanly into rows 1..3 for any fallback code!
    for combo in range(3):
        strip = diag8.crop((0, (6 * 3 + combo) * 128, 6 * 128, (6 * 3 + combo + 1) * 128))
        actions.paste(strip, (0, (combo + 1) * 128))
    # Row 4: Forward Dash + translucent afterimage
    for f in range(6):
        t = math.sin((f / 5.0) * math.pi)
        dive = sprint_r[0 if f < 3 else 2]
        fr = place_k(dive, dx=int(round(16 * t)), dy=-int(round(4 * t)), ang=-13.0 * t, sx=1.10, sy=0.88)
        if 1 <= f <= 4:
            gh = place_k(dive, dx=int(round(16 * t)) - 14, dy=-int(round(4 * t)), ang=-13.0 * t)
            ga = np.array(gh, dtype=np.uint8)
            ga[:, :, 3] = (ga[:, :, 3].astype(np.int16) * 35 // 100).astype(np.uint8)
            ga[:, :, 2] = np.clip(ga[:, :, 2].astype(np.int16) + 55, 0, 255).astype(np.uint8)
            bg = Image.fromarray(ga, "RGBA")
            bg.alpha_composite(fr)
            fr = bg
            dr = ImageDraw.Draw(fr)
            for ly in (68, 84, 100):
                dr.line([(16, ly), (48 + int(10 * t), ly)], fill=(230, 245, 255, 195), width=2)
        actions.paste(fr, (f * 128, 4 * 128))
    # Row 5: Guard & Parry
    for f in range(6):
        dx = -4 if f == 0 else (4 if f == 1 else (1 if f == 2 else -2))
        fr = place_k(side_r[0], dx=dx, dy=2, ang=8.0 if f == 0 else (-5.0 if f == 1 else 4.0))
        draw_steel_blade(fr, 74 + dx, 98, 88 + dx, 58, width=3)
        if f in (1, 2):
            draw_diamond_glint(fr, 84 + dx, 76, 18 if f == 1 else 12, (255, 240, 155), 245)
        actions.paste(fr, (f * 128, 5 * 128))
    actions.save(os.path.join(ASSETS_DIR, "hd2d/kael_actions.png"), optimize=True)

    # --- 5. hd2d/kael_lying_head.png (24x28) from new Kael head ---
    kh = kael_rig.head_f[0]
    kh_s = downsample_crisp(kh, 22, 24)
    lh = Image.new("RGBA", (24, 28), (0, 0, 0, 0))
    lh.paste(kh_s, (1, 2), kh_s)
    lh.save(os.path.join(ASSETS_DIR, "hd2d/kael_lying_head.png"), optimize=True)


# ---------------------------------------------------------------------------
# 9. Bosses, Allies & Prologue Combat Sheets (All True Skeletal Articulation!)
# ---------------------------------------------------------------------------
def build_malakor_hd_exact(cutout: Image.Image, out_dir: str) -> None:
    """
    EXACT 24-frame mapping matching web3d/src/scenes/prologue.js:
      0..1   (f01..f02): Idle menacing breath
      2..4   (f03..f05): Heavy marching chase stride!
      5..7   (f06..f08): Windup Slash & Windup Slam (rearing greatsword HIGH overhead + violet flash!)
      8..11  (f09..f12): Explosive Slash Cleave (huge lunge + dark-violet greatsword slash!)
      12     (f13)     : Windup Charge (deep armored charging crouch!)
      13..15 (f14..f16): High-speed Charge Rush (low forward lance lunge + speed streaks!)
      16..17 (f17..f18): Ground Slam (smashing greatsword into floor + massive dark shockwave!)
      18..23 (f19..f24): Hurt / Stagger recoil (f19 shown on hurt!) + dark burst!
    """
    rig = BipedRig(cutout, kind="humanoid")
    size = (59, 50)
    foot_y = 48
    sc = 43.0 / float(rig.h)

    def make_f(pose: dict, d8: int = 2) -> Image.Image:
        return bake_hires_to_cell(rig.render(d8, pose), size, foot_y, sc)

    frames = []
    # 0..1: Idle
    frames.append(make_f(pose_idle(0, 4), 2))
    frames.append(make_f(pose_idle(2, 4), 2))
    # 2..4: Heavy marching chase stride
    for ci in (1, 5, 9):
        frames.append(make_f(pose_walk(ci, 12, running=False), 2))
    # 5..7: Windup Slash / Windup Slam (f07=idx 6, f08=idx 7!)
    for wi, u in enumerate((0.55, 0.85, 1.0)):
        fr = make_f({
            "pelvis_dx": -10 * u, "pelvis_dy": 4 * u, "torso_lean": 20 * u, "head_nod": -8 * u,
            "sh_r": 135 * u, "elb_r": -30 * u, "sh_l": 95 * u, "elb_l": -25 * u,
            "hip_l": 20 * u, "knee_l": 18 * u, "hip_r": -24 * u, "knee_r": 20 * u,
        }, 2)
        draw_diamond_glint(fr, 34, 10, 6 + wi * 2, (210, 105, 255), 235)
        frames.append(fr)
    # 8..11: Explosive Slash Cleave (f09=idx 8, f10=idx 9!)
    for si, prog in enumerate((0.35, 0.68, 0.88, 0.96)):
        lunge = math.sin(prog * math.pi * 0.9)
        fr = make_f({
            "pelvis_dx": 18 * lunge, "pelvis_dy": -3 * lunge, "torso_lean": -24 * lunge,
            "sh_r": -75 * lunge, "elb_r": -10, "sh_l": 40 * lunge, "elb_l": -20,
            "hip_l": -34 * lunge, "knee_l": 14, "hip_r": 36 * lunge, "knee_r": 24,
        }, 2)
        draw_rich_slash(fr, 22, 26, 20, 2, prog, (195, 80, 255), thickness=6, sweep_deg=165)
        frames.append(fr)
    # 12: Windup Charge (f13)
    fr12 = make_f({
        "pelvis_dx": -12, "pelvis_dy": 10, "torso_lean": -18,
        "sh_r": 75, "elb_r": -45, "sh_l": -55, "elb_l": -35,
        "hip_l": 32, "knee_l": 36, "hip_r": -28, "knee_r": 32,
    }, 2)
    draw_shockwave(fr12, 30, 44, 18, 5, (185, 80, 255), 220)
    frames.append(fr12)
    # 13..15: High-speed Charge Rush (f14, f15, f16)
    for ci in range(3):
        fr = make_f({
            "pelvis_dx": 16 + ci * 2, "pelvis_dy": -4, "torso_lean": -28,
            "sh_r": -80, "elb_r": -10, "sh_l": 55, "elb_l": -25,
            "hip_l": 34 if ci % 2 == 0 else -34, "knee_l": 26,
            "hip_r": -34 if ci % 2 == 0 else 34, "knee_r": 26,
        }, 2)
        dr = ImageDraw.Draw(fr)
        for ly in (18, 28, 38):
            dr.line([(36, ly), (57, ly)], fill=(205, 115, 255, 200), width=2)
        frames.append(fr)
    # 16..17: Ground Slam Impact (f17=idx 16!)
    for gi in range(2):
        fr = make_f({
            "pelvis_dx": 8, "pelvis_dy": 8 if gi == 0 else 3, "torso_lean": -26 if gi == 0 else -12,
            "sh_r": -70, "elb_r": -15, "sh_l": -65, "elb_l": -15,
            "hip_l": 26, "knee_l": 30, "hip_r": -26, "knee_r": 28,
        }, 2)
        draw_shockwave(fr, 29, 45, 24 if gi == 0 else 27, 6, (205, 85, 255), 240 - gi * 40)
        draw_rich_slash(fr, 29, 32, 20, 0, 0.55 if gi == 0 else 0.85, (205, 95, 255), thickness=6)
        frames.append(fr)
    # 18..23: Hurt / Stagger recoil (f19=idx 18)
    for hi in range(6):
        rec = 1.0 - hi / 6.0
        fr = make_f({
            "pelvis_dx": -14 * rec, "pelvis_dy": -2 * rec, "torso_lean": 22 * rec, "head_nod": -14 * rec,
            "sh_r": 45 * rec, "sh_l": 45 * rec, "hip_l": 16 * rec, "hip_r": -16 * rec,
        }, 2)
        frames.append(fr)

    for idx, fr in enumerate(frames):
        fr.save(os.path.join(out_dir, f"f{idx + 1:02d}.png"), optimize=True)


def build_boss_set_rigged(cutout: Image.Image, out_dir: str, size: tuple[int, int], accent: tuple[int, int, int], kind: str = "humanoid") -> None:
    """Build articulated 14-file boss set: idle_0..5, cast_0..3, slam_0..3."""
    rig = BipedRig(cutout, kind=kind)
    w, h = size
    foot_y = h - 4
    sc = (h * 0.84) / float(rig.h)

    # idle_0..5
    for i in range(6):
        fr = bake_hires_to_cell(rig.render(0, pose_idle(i, 6)), size, foot_y, sc)
        fr.save(os.path.join(out_dir, f"idle_{i}.png"), optimize=True)

    # cast_0..3: arms spreading wide & high, levitating, arcane rune circle + orb burst!
    cast_poses = [
        {"pelvis_dy": -4, "torso_lean": 4, "sh_l": -70, "elb_l": -25, "sh_r": -70, "elb_r": -25},
        {"pelvis_dy": -12, "torso_lean": 10, "sh_l": -125, "elb_l": -15, "sh_r": -125, "elb_r": -15},
        {"pelvis_dy": -14, "torso_lean": -8, "sh_l": -95, "elb_l": -10, "sh_r": -95, "elb_r": -10},
        {"pelvis_dy": -6, "torso_lean": -4, "sh_l": -55, "elb_l": -15, "sh_r": -55, "elb_r": -15},
    ]
    for i, p in enumerate(cast_poses):
        fr = bake_hires_to_cell(rig.render(0, p), size, foot_y, sc)
        draw_shockwave(fr, w // 2, h // 2 + 4, min(w // 2 - 2, 14 + i * 6), 7 + i * 2, accent, 225 - i * 20)
        if i in (1, 2):
            draw_diamond_glint(fr, w // 2, h // 3 - 4, 10 + i * 2, accent, 245)
        fr.save(os.path.join(out_dir, f"cast_{i}.png"), optimize=True)

    # slam_0..3: arms raising HIGH overhead -> violent two-handed ground smash + shockwave!
    slam_poses = [
        {"pelvis_dy": -6, "torso_lean": 14, "sh_l": -110, "elb_l": -20, "sh_r": -110, "elb_r": -20, "hip_l": 18, "knee_l": 20},
        {"pelvis_dy": -16, "torso_lean": 22, "sh_l": -148, "elb_l": -15, "sh_r": -148, "elb_r": -15, "hip_l": 28, "knee_l": 30},
        {"pelvis_dy": 10, "torso_lean": -26, "sh_l": -40, "elb_l": -10, "sh_r": -40, "elb_r": -10, "hip_l": 24, "knee_l": 32, "hip_r": -24, "knee_r": 28},
        {"pelvis_dy": 4, "torso_lean": -10, "sh_l": -22, "elb_l": -12, "sh_r": -22, "elb_r": -12},
    ]
    for i, p in enumerate(slam_poses):
        fr = bake_hires_to_cell(rig.render(0, p), size, foot_y, sc)
        if i == 1:
            draw_diamond_glint(fr, w // 2, h // 5, 10, (255, 246, 200), 240)
        if i >= 2:
            draw_shockwave(fr, w // 2, foot_y - 3, min(w // 2 - 2, 22 + (i - 2) * 12), 7, accent, 240)
            draw_rich_slash(fr, w // 2, foot_y - 14, min(w // 2 - 4, 26), 0, 0.55 if i == 2 else 0.88, accent, thickness=7)
        fr.save(os.path.join(out_dir, f"slam_{i}.png"), optimize=True)


def build_allies_and_prologue_combat(cutouts: dict[str, Image.Image]) -> None:
    """Rebuild all 32 allies/*.png (proportional to Kael!) + Prologue thrall_combat & guard_combat."""
    out_dir = os.path.join(ASSETS_DIR, "allies")
    cs, foot_y = (64, 64), 60

    # Aelion (33px -> 0.924m @ px=0.028, exact match with Prologue Kael 0.918m!)
    ael_rig = BipedRig(cutouts["aelion"], kind="humanoid")
    ael_sc = 33.0 / float(ael_rig.h)
    for i in range(4):
        bake_hires_to_cell(ael_rig.render(6, pose_idle(i, 4)), cs, foot_y, ael_sc).save(os.path.join(out_dir, f"aelion_idle_{i}.png"), optimize=True)
    ael_shoot = [
        {"torso_lean": 6, "sh_l": -70, "elb_l": -10, "sh_r": -55, "elb_r": -45},
        {"pelvis_dx": -6, "torso_lean": 12, "sh_l": -88, "elb_l": -5, "sh_r": -88, "elb_r": -85},
        {"pelvis_dx": 5, "torso_lean": -6, "sh_l": -88, "elb_l": -5, "sh_r": 45, "elb_r": -25},
        {"pelvis_dx": 2, "torso_lean": 0, "sh_l": -55, "elb_l": -15, "sh_r": 12, "elb_r": -15},
    ]
    for i, p in enumerate(ael_shoot):
        fr = bake_hires_to_cell(ael_rig.render(6, p), cs, foot_y, ael_sc)
        if i == 1:
            draw_diamond_glint(fr, 44, 41, 8, (255, 240, 130), 245)
        elif i == 2:
            dr = ImageDraw.Draw(fr)
            dr.line([(36, 41), (62, 41)], fill=(255, 232, 110, 245), width=3)
            dr.line([(40, 41), (62, 41)], fill=(255, 255, 242, 255), width=1)
            draw_diamond_glint(fr, 56, 41, 7, (255, 248, 175), 240)
        fr.save(os.path.join(out_dir, f"aelion_shoot_{i}.png"), optimize=True)

    # Thrain (27px stout dwarf -> 0.729m @ px=0.027)
    thr_rig = BipedRig(cutouts["thrain"], kind="humanoid")
    thr_sc = 27.0 / float(thr_rig.h)
    for i in range(4):
        bake_hires_to_cell(thr_rig.render(6, pose_idle(i, 4)), cs, foot_y, thr_sc).save(os.path.join(out_dir, f"thrain_idle_{i}.png"), optimize=True)
    thr_slam = [
        {"pelvis_dx": -8, "pelvis_dy": 6, "torso_lean": 16, "sh_r": 100, "elb_r": -30, "sh_l": 85, "elb_l": -30},
        {"pelvis_dx": -2, "pelvis_dy": -16, "torso_lean": 22, "sh_r": 140, "elb_r": -20, "sh_l": 120, "elb_l": -20, "hip_l": 26, "knee_l": 30},
        {"pelvis_dx": 14, "pelvis_dy": 6, "torso_lean": -24, "sh_r": -65, "elb_r": -10, "sh_l": -55, "elb_l": -15, "hip_r": 30, "knee_r": 25},
        {"pelvis_dx": 6, "pelvis_dy": 2, "torso_lean": -8, "sh_r": -25, "elb_r": -15},
    ]
    for i, p in enumerate(thr_slam):
        fr = bake_hires_to_cell(thr_rig.render(6, p), cs, foot_y, thr_sc)
        if i == 1:
            draw_diamond_glint(fr, 34, 24, 7, (255, 224, 120), 235)
        elif i == 2:
            draw_rich_slash(fr, 44, 45, 17, 6, 0.6, (255, 185, 80), thickness=6)
            draw_shockwave(fr, 44, 58, 16, 5, (255, 200, 95), 235)
        fr.save(os.path.join(out_dir, f"thrain_slam_{i}.png"), optimize=True)

    # Lyra (33px -> 1.155m @ px=0.035)
    lyr_rig = BipedRig(cutouts["lyra"], kind="robed")
    lyr_sc = 33.0 / float(lyr_rig.h)
    for i in range(4):
        bake_hires_to_cell(lyr_rig.render(0, pose_idle(i, 4)), cs, foot_y, lyr_sc).save(os.path.join(out_dir, f"lyra_idle_{i}.png"), optimize=True)
        bake_hires_to_cell(lyr_rig.render(0, pose_walk(i * 3, 12)), cs, foot_y, lyr_sc).save(os.path.join(out_dir, f"lyra_walk_{i}.png"), optimize=True)

    # Lyra Dark (34px -> 1.19m @ px=0.035)
    ld_rig = BipedRig(cutouts["lyra_dark"], kind="robed")
    ld_sc = 34.0 / float(ld_rig.h)
    for i in range(4):
        bake_hires_to_cell(ld_rig.render(0, pose_idle(i, 4)), cs, foot_y, ld_sc).save(os.path.join(out_dir, f"lyra_dark_idle_{i}.png"), optimize=True)
        p = {"pelvis_dy": [0, -8, -12, -4][i], "sh_l": [-20, -90, -110, -45][i], "sh_r": [-20, -90, -110, -45][i], "elb_l": -20, "elb_r": -20}
        fr = bake_hires_to_cell(ld_rig.render(0, p), cs, foot_y, ld_sc)
        if i in (1, 2):
            draw_shockwave(fr, 32, 42, 15 + i * 4, 7 + i * 2, (195, 95, 255), 230)
            draw_diamond_glint(fr, 32, 30, 7 + i * 2, (215, 130, 255), 240)
        fr.save(os.path.join(out_dir, f"lyra_dark_cast_{i}.png"), optimize=True)

    # Prologue Thrall Combat (36px -> 0.936m @ px=0.026) & Guard Combat (39px -> 1.17m @ px=0.030)
    for fname, cut_key, th, acc in [
        ("hd2d/thrall_combat.png", "thrall", 36, (195, 110, 255)),
        ("hd2d/guard_combat.png", "iron_guard", 39, (255, 145, 95)),
    ]:
        rig = BipedRig(cutouts[cut_key], kind="humanoid")
        sc = th / float(rig.h)
        sh = Image.new("RGBA", (6 * 64, 3 * 64), (0, 0, 0, 0))
        for f in range(6):
            # Row 0: Walk/Chase (prologue.js plays row 0 for walk & idle!)
            sh.paste(bake_hires_to_cell(rig.render(6, pose_walk(f * 2, 12)), cs, foot_y, sc), (f * 64, 0))
            # Row 1: Attack (cols 0..1 windup, cols 2..5 strike! Matches prologue.js lines 767 & 770!)
            af = [2, 4, 5, 6, 8, 10][f]
            fr1 = bake_hires_to_cell(rig.render(6, pose_attack(af, 12)), cs, foot_y, sc)
            if f == 1:
                draw_diamond_glint(fr1, 42, 36, 6, (255, 240, 180), 225)
            elif 2 <= f <= 4:
                draw_rich_slash(fr1, 46, 42, 16, 6, (f - 1) / 3.5, acc, thickness=5)
            sh.paste(fr1, (f * 64, 64))
            # Row 2: Stagger / Death recoil
            rec = 1.0 - f / 5.5
            fr2 = bake_hires_to_cell(rig.render(6, {"pelvis_dx": -10 * rec, "torso_lean": 22 * rec, "sh_l": 40 * rec, "sh_r": 40 * rec}), cs, foot_y, sc)
            sh.paste(fr2, (f * 64, 128))
        sh.save(os.path.join(ASSETS_DIR, fname), optimize=True)


# ---------------------------------------------------------------------------
# 10. Main Orchestrator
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

    # Override with 1:1 Dialogue-Portrait-Matched Octopath II Masters!
    portrait_heroes = extract_grid(find_art("octo_portrait_heroes_v2"), 4, 2, [
        "kael", "lyra", "lyra_dark", "aelion",
        "thrain", "maren", "garan", "traitor",
    ])
    portrait_npcs = extract_grid(find_art("octo_portrait_npcs_v2"), 4, 3, [
        "guard", "elder_f", "lady", "lord",
        "mage", "merchant", "noble", "porter",
        "ranger", "boy1", "orin", "doran",
    ])
    cutouts.update(portrait_heroes)
    cutouts.update(portrait_npcs)
    # Village boy matches 'boy' too; 'elder_m' matches Maren-style elder
    cutouts["boy"] = portrait_npcs["boy1"]
    portrait_keys = set(portrait_heroes.keys()) | set(portrait_npcs.keys()) | {"boy"}

    import sys
    portrait_only = "--portrait-only" in sys.argv

    # 1. Build ALL Kael assets from portrait-matched bearded Kael multi-pose sheet!
    print("Building portrait-matched Kael full 8-direction walk, sprint, 20 activities & 8-direction sword slash sheets...")
    build_kael_everything(cutouts["kael"], find_art("kael_portrait_poses_v2"))

    # 2. Build anim8 + anim8/ext + wild boss_atk sheets in parallel!
    ext_existing = {os.path.splitext(f)[0] for f in os.listdir(os.path.join(ASSETS_DIR, "anim8/ext")) if f.endswith(".png")}
    anim8_existing = sorted(os.path.splitext(f)[0] for f in os.listdir(os.path.join(ASSETS_DIR, "anim8")) if f.endswith(".png"))

    MONSTERS_80_HEIGHTS = {
        "bat": 42, "boar": 38, "goblin": 42, "goblin_bomb": 42, "goblin_bow": 42,
        "goblin_rider": 52, "goblin_shaman": 45, "goblin_spear": 44, "golem": 60,
        "harpy": 52, "ice_wisp": 50, "imp": 42, "lizard": 48, "mimic": 42,
        "minotaur": 60, "mushroom": 40, "necromancer": 50, "orc": 46,
        "orc_axe": 52, "orc_chief": 52, "scorpion": 44, "skeleton": 48,
        "skeleton_bow": 48, "spider": 40, "treant": 62, "troll": 56,
    }
    WOMEN = {"lyra", "lyra_dark", "hanna", "lena", "shopper", "elder_f", "grandma", "oldwoman", "lady"}
    TALL_MEN = {"garan", "bram", "smith", "porter", "guard", "guard1", "guard2", "hq_g1", "hq_g2", "pg1", "pg2", "lord", "traitor", "knight", "iron_guard"}
    CHILDREN = {"boy", "boy1", "boy2", "kid", "girl"}
    QUADRUPEDS = {"wolf", "wolf_grey", "wolf_silver", "boar", "dog1", "dog2", "dog3", "cat"}
    FLIERS = {"bat", "harpy", "imp", "gull1", "gull2"}
    CHICKS = {"chick_b", "chick_w", "chick_w2", "chick_y"}
    ROBED = {"lyra", "lyra_dark", "maren", "lady", "grandma", "elder_f", "oldwoman", "hanna", "lena", "girl", "shopper", "sage", "mage", "aldous", "necromancer"}
    ACCENTS = {
        "ice_wisp": (120, 230, 255), "imp": (255, 130, 60), "necromancer": (190, 100, 255),
        "goblin_shaman": (120, 255, 140), "mushroom": (210, 110, 235), "golem": (110, 235, 210),
        "treant": (175, 215, 95), "scorpion": (180, 235, 80), "spider": (215, 90, 140),
    }

    jobs = []
    for name in anim8_existing:
        if name == "kael":
            continue
        if portrait_only and name not in portrait_keys:
            continue
        cut = cutouts[name]
        if name in MONSTERS_80_HEIGHTS:
            cell, foot_y = 80, 74
            th = MONSTERS_80_HEIGHTS[name]
            has_atk = True
        else:
            cell, foot_y = 64, 60
            has_atk = False
            if name == "thrain":
                th = 28
            elif name in CHILDREN:
                th = 25
            elif name in CHICKS:
                th = 17
            elif name in ("cat", "gull1", "gull2"):
                th = 19
            elif name in ("dog1", "dog2", "dog3"):
                th = 21
            elif name in ("wolf", "wolf_grey", "wolf_silver"):
                th = 25
            elif name in ("slime", "coral"):
                th = 26
            elif name in WOMEN:
                th = 33
            elif name in TALL_MEN:
                th = 35
            else:
                th = 34

        kind = "quadruped" if name in QUADRUPEDS else ("flier" if name in FLIERS else ("robed" if name in ROBED else "humanoid"))
        cfg = {
            "cell": cell, "foot_y": foot_y, "target_h": th, "kind": kind,
            "has_attack": has_atk, "accent": ACCENTS.get(name, (255, 205, 125)),
            "build_ext": (name in ext_existing),
            "full_ext": (name in FULL_EXT_NPCS),
            "build_boss_atk": (name in WILD_BOSS_SHEETS),
        }
        jobs.append((name, cut.tobytes(), cut.size, cfg))

    print(f"Rigging & rendering {len(jobs)} characters/NPCs/monsters (+ 65 anim8/ext + 7 wild boss_atk) across CPU cores...")
    with ProcessPoolExecutor() as pool:
        done = list(pool.map(build_one_character, jobs))
    print(f"Completed {len(done)} skeletal sheets!")

    # 3. Build Allies, Prologue Combat, Malakor & 3 Chapter-1/Realm Bosses
    print("Building Allies, Prologue Combat & all 4 Major Bosses...")
    build_allies_and_prologue_combat(cutouts)
    build_malakor_hd_exact(bosses["malakor"], os.path.join(ASSETS_DIR, "boss_hd"))
    build_boss_set_rigged(bosses["boss_lyra"], os.path.join(ASSETS_DIR, "boss_lyra"), (80, 64), (195, 95, 255), kind="robed")
    build_boss_set_rigged(bosses["boss_guardian"], os.path.join(ASSETS_DIR, "boss_guardian"), (72, 80), (110, 235, 140), kind="humanoid")
    build_boss_set_rigged(bosses["boss_clara"], os.path.join(ASSETS_DIR, "boss_clara"), (72, 64), (130, 225, 255), kind="robed")

    # 4. Generate Visual Verification Audits!
    # Audit A: Exact world-scale side-by-side lineup (Kael @0.0175 vs Lyra, Maren, Garan, Thrain, Boy1, Hanna @0.035)
    lineup = Image.new("RGBA", (7 * 80, 96), (42, 48, 58, 255))
    dr = ImageDraw.Draw(lineup)
    dr.line([(0, 76), (560, 76)], fill=(120, 140, 160, 255), width=1)  # Ground line!
    # Kael scaled by 0.5x (= 0.0175 / 0.035) to match 64x64 world scale!
    kael_c = Image.open(os.path.join(ASSETS_DIR, "anim8/kael.png")).crop((0, 0, 128, 128)).resize((64, 64), Image.Resampling.NEAREST)
    samples = [("kael", kael_c)]
    for nm in ("lyra", "maren", "garan", "thrain", "boy1", "hanna"):
        samples.append((nm, Image.open(os.path.join(ASSETS_DIR, f"anim8/{nm}.png")).crop((0, 0, 64, 64))))
    for idx, (nm, im) in enumerate(samples):
        lineup.paste(im, (idx * 80 + 8, 16), im)
        dr.text((idx * 80 + 18, 80), nm, fill=(240, 235, 220, 255))
    lineup.save(os.path.join(SCRATCH_DIR, "proportion_lineup_audit.png"))

    # Audit B: Kael 8-direction Sword Slash (all 8 dirs, combo 1 frames 1, 2, 3, 4)
    kd = Image.open(os.path.join(ASSETS_DIR, "hd2d/kael_diag.png")).convert("RGBA")
    slash8 = Image.new("RGBA", (6 * 96, 8 * 96), (36, 42, 52, 255))
    for d in range(8):
        for f in range(6):
            cell_im = kd.crop((f * 128, (d * 3) * 128, (f + 1) * 128, (d * 3 + 1) * 128)).resize((96, 96), Image.Resampling.NEAREST)
            slash8.paste(cell_im, (f * 96, d * 96), cell_im)
    slash8.save(os.path.join(SCRATCH_DIR, "kael_8dir_slash_audit.png"))

    # Audit C: NPC Skeletal Walk (Garan E-walk 6 frames) + Activities (Garan hammer, Hanna water, Lyra pray, Bram lift) + Malakor exact states
    npc_audit = Image.new("RGBA", (6 * 64, 6 * 64), (36, 42, 52, 255))
    gar_walk = Image.open(os.path.join(ASSETS_DIR, "anim8/garan.png")).convert("RGBA")
    gar_ext = Image.open(os.path.join(ASSETS_DIR, "anim8/ext/garan.png")).convert("RGBA")
    han_ext = Image.open(os.path.join(ASSETS_DIR, "anim8/ext/hanna.png")).convert("RGBA")
    lyr_ext = Image.open(os.path.join(ASSETS_DIR, "anim8/ext/lyra.png")).convert("RGBA")
    brm_ext = Image.open(os.path.join(ASSETS_DIR, "anim8/ext/bram.png")).convert("RGBA")
    for i in range(6):
        c_idx = i * 2
        # Row 0: Garan 8-dir skeletal walk (East)
        npc_audit.paste(gar_walk.crop((c_idx * 64, 14 * 64, (c_idx + 1) * 64, 15 * 64)), (i * 64, 0))
        # Row 1: Garan hammer (East = 8 + 0*4 + 3 = row 11)
        npc_audit.paste(gar_ext.crop((c_idx * 64, 11 * 64, (c_idx + 1) * 64, 12 * 64)), (i * 64, 64))
        # Row 2: Hanna water (East = 8 + 2*4 + 3 = row 19)
        npc_audit.paste(han_ext.crop((c_idx * 64, 19 * 64, (c_idx + 1) * 64, 20 * 64)), (i * 64, 128))
        # Row 3: Lyra pray (South = 8 + 4*4 + 0 = row 24)
        npc_audit.paste(lyr_ext.crop((c_idx * 64, 24 * 64, (c_idx + 1) * 64, 25 * 64)), (i * 64, 192))
        # Row 4: Bram lift (South = 8 + 15*4 + 0 = row 68)
        npc_audit.paste(brm_ext.crop((c_idx * 64, 68 * 64, (c_idx + 1) * 64, 69 * 64)), (i * 64, 256))
    # Row 5: Malakor exact prologue states (chase f03, windup f07, slash f09, charge f14, slam f17, hurt f19)
    for i, mf in enumerate((3, 7, 9, 14, 17, 19)):
        im = Image.open(os.path.join(ASSETS_DIR, f"boss_hd/f{mf:02d}.png")).convert("RGBA")
        npc_audit.paste(im, (i * 64 + 2, 320 + 10), im)
    npc_audit.save(os.path.join(SCRATCH_DIR, "npc_skel_and_malakor_audit.png"))
    print("All skeletal audits saved successfully!")


if __name__ == "__main__":
    main()
