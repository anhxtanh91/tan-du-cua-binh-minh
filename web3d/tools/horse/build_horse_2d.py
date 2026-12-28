#!/usr/bin/env python3
"""Build TRUE 2D Octopath Traveler II HD-2D pixel-art horse sprite sheets with:
- All 5 hand-drawn 2D pixel-art master sheets (bare & saddled side/angles/actions)
- Clean zone segmentation into src/horse/sprite.js exact ID-code format:
  0 = transparent, else 1 + zone_idx * 12 + shade(0..5) * 2 + front(0/1)
  Preserves ALL 15 coats, 4 rare glowing patterns, 6 cloth colors, and every rider!
- Full 8 directions (S, SW, W, NW, N, NE, E, SE; mirrors SE/E/NE -> SW/W/NW)
- Complete articulated 2D quadruped animations (stand, flick, shake, dip, graze, swat,
  walk, trot, canter, run, rear, leap, buck) with crisp pixel clusters and ZERO 3D spheres.

Outputs:
  public/assets/hd2d/animals/horse_{bare,gear,ride,wild}.png
  src/horse/sheet.json
"""
from collections import deque
import json
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
WEB3D = HERE.parents[1]
TOOLS = WEB3D / "tools"
OUT_ANIM = WEB3D / "public/assets/hd2d/animals"
OUT_JSON = WEB3D / "src/horse/sheet.json"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
SCRATCH = ART_DIR / "scratch"
sys.path.insert(0, str(TOOLS))

import build_deer_and_fishing_npcs as dnpc

K = 2
ZONES = [
    "coat", "low", "mane", "hoof", "sock", "muzzle", "blaze", "saddle", "cloth", "strap",
    "pants", "boot", "eye", "ear", "ink", "star", "tail", "shine", "trim", "steel",
]
Z = {k: i for i, k in enumerate(ZONES)}
TAU = 2.0 * math.pi

# Hand-drawn 2x2 Octopath II pixel-art masters
P_SIDE = ART_DIR / "octo_horse_side_poses_v1_1798440833873.jpg"       # E_stand, E_gallop, E_graze, E_rear
P_ANG = ART_DIR / "octo_horse_angles_v1_1798440817243.jpg"            # S_stand, N_stand, SE_stand, NE_stand
P_ACT = ART_DIR / "octo_horse_walk_buck_v1_1798440881819.jpg"         # E_walk, E_trot, E_buck, E_leap
P_TACK = ART_DIR / "octo_horse_tack_v1_1798440817407.jpg"             # E_stand, S_stand, SE_stand, NE_stand
P_TACK_ACT = ART_DIR / "octo_horse_tack_action_v1_1798440879110.jpg"  # N_stand, E_gallop, E_graze, E_rear

SET_META = {
    "bare": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "gear": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "ride": {"w": 152, "h": 157, "foot": 152, "lines": 3},
    "wild": {"w": 138, "h": 155, "foot": 152, "lines": 1},
}


def clean_horse_magenta(img_rgb: Image.Image) -> Image.Image:
    """Strict pure-#FF00FF chroma key preserving crisp dark ink outlines and white socks."""
    arr = np.array(img_rgb.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    mag = np.minimum(r, b) - g - 0.55 * np.abs(r - b)
    cand = (mag > 62) & (r > 125) & (b > 125) & (g < 120)

    vis = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if cand[y, x] and not vis[y, x]:
                vis[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if cand[y, x] and not vis[y, x]:
                vis[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not vis[ny, nx] and cand[ny, nx]:
                vis[ny, nx] = True
                q.append((ny, nx))

    inner = (r > 175) & (b > 165) & (g < 88) & (np.abs(r - b) < 70)
    bg = vis | inner
    rgba = np.dstack([arr.clip(0, 255).astype(np.uint8), np.where(bg, 0, 255).astype(np.uint8)])

    dil = bg.copy()
    for _ in range(2):
        p = np.pad(dil, 1, constant_values=True)
        dil = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:] | dil
    edge = dil & (rgba[..., 3] > 0)
    rf, gf, bf = rgba[..., 0].astype(np.float32), rgba[..., 1].astype(np.float32), rgba[..., 2].astype(np.float32)
    kill = edge & (np.minimum(rf, bf) - gf > 52) & (rf > 120) & (bf > 120)
    rgba[kill, 3] = 0
    mild = edge & ~kill & (rf > gf + 16) & (bf > gf + 12)
    rgba[mild, 0] = np.minimum(rf[mild], gf[mild] * 1.15 + 14).clip(0, 255)
    rgba[mild, 2] = np.minimum(bf[mild], gf[mild] * 0.90 + 10).clip(0, 255)
    rgba[rgba[..., 3] == 0] = 0
    return Image.fromarray(rgba, "RGBA")


def split4(path: Path) -> list[Image.Image]:
    sh = clean_horse_magenta(Image.open(path))
    W, H = sh.size
    hw, hh = W // 2, H // 2
    out = []
    for box in ((0, 0, hw, hh), (hw, 0, W, hh), (0, hh, hw, H), (hw, hh, W, H)):
        q = dnpc.keep_main_components(sh.crop(box), min_px=250)
        bb = q.getbbox()
        assert bb, f"Empty quadrant {box} in {path}"
        out.append(q.crop(bb))
    return out


def rgb_to_hsv(rgb_u8: np.ndarray):
    rgb = rgb_u8.astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    df = mx - mn
    sat = np.where(mx > 0, df / np.maximum(mx, 1e-6), 0.0)
    h = np.zeros_like(mx)
    m_r = (mx == r) & (df > 0)
    m_g = (mx == g) & (df > 0)
    m_b = (mx == b) & (df > 0)
    h[m_r] = ((g[m_r] - b[m_r]) / df[m_r]) % 6.0
    h[m_g] = ((b[m_g] - r[m_g]) / df[m_g]) + 2.0
    h[m_b] = ((r[m_b] - g[m_b]) / df[m_b]) + 4.0
    h *= 60.0
    return h, sat, mx


def fit_down(im: Image.Image, target_h: int, max_w: int = 128) -> Image.Image:
    s = min(target_h / im.height, max_w / im.width)
    nw, nh = max(8, round(im.width * s)), max(8, round(im.height * s))
    out = im.resize((nw, nh), Image.NEAREST)
    arr = np.array(out, dtype=np.uint8)
    arr[..., 3] = np.where(arr[..., 3] >= 128, 255, 0).astype(np.uint8)
    arr[arr[..., 3] == 0] = 0
    return Image.fromarray(arr, "RGBA")


def encode_zones(rgba_im: Image.Image, view: str, pose: str, geared: bool) -> np.ndarray:
    """Convert a crisp 2D RGBA bay horse sprite into single-channel zone/shade code array.
    view: 'E', 'S', 'N', 'SE', 'NE'
    pose: 'stand', 'walk', 'trot', 'gallop', 'graze', 'rear', 'buck', 'leap'
    """
    arr = np.array(rgba_im.convert("RGBA"), dtype=np.uint8)
    h_px, w_px, _ = arr.shape
    fg = arr[..., 3] > 128
    hue, sat, val = rgb_to_hsv(arr[..., :3])
    r, g, b = arr[..., 0].astype(np.float32), arr[..., 1].astype(np.float32), arr[..., 2].astype(np.float32)

    yy, xx = np.mgrid[0:h_px, 0:w_px]
    xr = xx / max(1.0, w_px - 1.0)
    yr = yy / max(1.0, h_px - 1.0)

    zone = np.full((h_px, w_px), Z["coat"], dtype=np.int32)
    shade = np.zeros((h_px, w_px), dtype=np.int32)

    # 1. Dark ink outlines & deepest creases
    is_ink = fg & (val < 58)
    zone[is_ink] = Z["ink"]

    # 2. Tack masks (only when geared!) — spatially bounded so shadowed chestnut legs never leak into cloth/trim!
    is_cloth = np.zeros_like(fg)
    is_trim = np.zeros_like(fg)
    is_steel = np.zeros_like(fg)
    if geared:
        if view == "S":
            tack_band = (yr > 0.16) & (yr < 0.56) & (xr > 0.08) & (xr < 0.92)
            cloth_band = (yr > 0.24) & (yr < 0.52) & ((xr < 0.34) | (xr > 0.66))
        elif view == "N":
            tack_band = (yr > 0.16) & (yr < 0.56) & (xr > 0.08) & (xr < 0.92)
            cloth_band = (yr > 0.20) & (yr < 0.50) & (xr > 0.12) & (xr < 0.88)
        elif pose == "graze":
            tack_band = (yr > 0.12) & (yr < 0.72) & (xr > 0.16) & (xr < 0.92)
            cloth_band = (yr > 0.18) & (yr < 0.56) & (xr > 0.18) & (xr < 0.54)
        elif pose == "rear":
            tack_band = (yr > 0.16) & (yr < 0.74) & (xr > 0.18) & (xr < 0.82)
            cloth_band = (yr > 0.36) & (yr < 0.72) & (xr > 0.20) & (xr < 0.58)
        elif pose == "gallop":
            tack_band = (yr > 0.12) & (yr < 0.64) & (xr > 0.24) & (xr < 0.88)
            cloth_band = (yr > 0.18) & (yr < 0.56) & (xr > 0.26) & (xr < 0.60)
        else:
            tack_band = (yr > 0.14) & (yr < 0.64) & (xr > 0.20) & (xr < 0.88)
            cloth_band = (yr > 0.18) & (yr < 0.56) & (xr > 0.22) & (xr < 0.60)
        is_cloth = fg & ~is_ink & cloth_band & ((hue <= 8) | (hue >= 335)) & (sat > 0.48) & (r > 95) & (r > g * 2.15)
        is_trim = fg & ~is_ink & tack_band & (hue >= 36) & (hue <= 58) & (sat > 0.46) & (val > 135)
        is_steel = fg & ~is_ink & ~is_cloth & ~is_trim & (sat < 0.25) & (val >= 88) & (val <= 238) & (b >= r - 12) & (yr > 0.34) & (yr < 0.88)
        zone[is_cloth] = Z["cloth"]
        zone[is_trim] = Z["trim"]
        zone[is_steel] = Z["steel"]

    locked = is_ink | is_cloth | is_trim | is_steel

    # 3. White blaze / star / socks (bright low-sat warm cream)
    is_white = fg & ~locked & (sat < 0.30) & (val > 148)
    if view == "S":
        is_blaze = is_white & (yr < 0.44) & (xr > 0.32) & (xr < 0.68)
        is_sock = is_white & (yr > 0.64)
    elif view == "N":
        is_blaze = np.zeros_like(fg)
        is_sock = is_white & (yr > 0.64)
    else:
        if pose == "graze":
            is_blaze = is_white & (xr > 0.72) & (yr > 0.48)
            is_sock = is_white & (yr > 0.72) & (xr < 0.76)
        elif pose == "rear":
            is_blaze = is_white & (xr > 0.68) & (yr < 0.38)
            is_sock = is_white & (((yr > 0.62) & (xr < 0.55)) | ((yr > 0.28) & (yr < 0.68) & (xr > 0.68)))
        elif pose == "buck":
            is_blaze = is_white & (xr > 0.76) & (yr > 0.48)
            is_sock = is_white & (((yr > 0.34) & (yr < 0.72) & (xr < 0.28)) | (yr > 0.70))
        elif pose in ("gallop", "leap"):
            is_blaze = is_white & (xr > 0.72) & (yr < 0.42)
            is_sock = is_white & (yr > 0.52) & (xr < 0.85)
        else:
            is_blaze = is_white & (xr > 0.68) & (yr < 0.44)
            is_sock = is_white & (yr > 0.60)
    zone[is_blaze] = Z["blaze"]
    zone[is_sock] = Z["sock"]
    locked |= is_blaze | is_sock

    # 4. Hooves (dark low-sat gray-brown near bottom / kicked tips)
    if pose in ("gallop", "leap", "buck"):
        is_hoof = fg & ~locked & (sat < 0.36) & (val >= 48) & (val <= 128) & ((yr > 0.80) | ((xr < 0.24) & (yr > 0.44)))
    else:
        is_hoof = fg & ~locked & (yr > 0.86) & (sat < 0.42) & (val <= 145)
    zone[is_hoof] = Z["hoof"]
    locked |= is_hoof

    # 5. Soft pink-gray muzzle tip
    if view == "S":
        in_muzzle = (yr > 0.26) & (yr < 0.44) & (xr > 0.32) & (xr < 0.68)
    elif view == "N":
        in_muzzle = np.zeros_like(fg)
    elif pose == "graze":
        in_muzzle = (xr > 0.78) & (yr > 0.74)
    elif pose == "buck":
        in_muzzle = (xr > 0.78) & (yr > 0.72)
    else:
        in_muzzle = (xr > 0.82) & (yr > 0.16) & (yr < 0.48)
    is_muzzle = fg & ~locked & in_muzzle & (sat < 0.38) & (val >= 82) & (val <= 185)
    zone[is_muzzle] = Z["muzzle"]
    locked |= is_muzzle

    # 6. Dark brown / espresso hair & tack separation (mane, tail, saddle, strap)
    # Use relative darkness & low saturation compared to bright warm chestnut coat
    coat_cand = fg & ~locked & (hue >= 10) & (hue <= 38) & (sat >= 0.38) & (val >= 118)
    if coat_cand.any():
        coat_val_med = float(np.median(val[coat_cand]))
    else:
        coat_val_med = 155.0

    is_dark = fg & ~locked & ((val < min(110.0, coat_val_med * 0.72)) | ((sat < 0.36) & (val < 132)))

    # Spatial regions for tail / saddle / strap / mane
    if view == "N":
        in_tail = (xr > 0.28) & (xr < 0.72) & (yr > 0.30) & (yr < 0.86)
        in_mane = (xr > 0.28) & (xr < 0.72) & (yr < 0.34)
        in_saddle = (yr > 0.18) & (yr < 0.56) & (xr > 0.14) & (xr < 0.86) & ~in_tail & ~in_mane
        in_strap = np.zeros_like(fg)
    elif view == "S":
        in_tail = (xr > 0.36) & (xr < 0.64) & (yr > 0.56) & (yr < 0.86)
        in_mane = (xr > 0.22) & (xr < 0.78) & (yr < 0.30)
        in_saddle = np.zeros_like(fg)
        in_strap = (yr >= 0.12) & (yr < 0.62) & ~in_mane
    else:
        if pose == "graze":
            in_tail = xr < 0.20
            in_mane = (xr > 0.52) & (xr < 0.96) & (yr < 0.68)
        elif pose == "rear":
            in_tail = xr < 0.28
            in_mane = (xr > 0.42) & (xr < 0.74) & (yr < 0.46)
        elif pose == "buck":
            in_tail = xr < 0.30
            in_mane = (xr > 0.52) & (xr < 0.92) & (yr < 0.58)
        elif pose in ("gallop", "leap"):
            in_tail = xr < 0.26
            in_mane = (xr > 0.44) & (xr < 0.82) & (yr < 0.44)
        elif view == "NE":
            in_tail = xr < 0.25
            in_mane = (xr > 0.46) & (xr < 0.82) & (yr < 0.44)
        else:
            in_tail = xr < 0.23
            in_mane = (xr > 0.46) & (xr < 0.82) & (yr < 0.42)

        in_saddle = np.zeros_like(fg)
        in_strap = np.zeros_like(fg)
        if geared and is_cloth.any():
            cy, cx = np.where(is_cloth)
            sx0, sx1 = max(0, cx.min() - 4), min(w_px, cx.max() + 5)
            sy0, sy1 = max(0, cy.min() - 16), min(h_px, cy.max() + 3)
            in_saddle[sy0:sy1, sx0:sx1] = True
            # Saddle itself excludes crimson cloth, gold trim, steel, tail & outer mane
            in_saddle &= ~in_tail & ~in_mane
            # Bridle/reins/breastplate band (front half right of saddle)
            in_strap = (xx >= sx1 - 2) & ~in_mane & ~in_tail

    if geared:
        # Saddle leather captures dark & mid-dark leather tones inside saddle bounding box above blanket
        is_saddle = fg & ~locked & in_saddle & (val < min(148.0, coat_val_med * 0.92)) & (hue < 36)
        # Keep cloth/trim already locked; mark strap lines cleanly
        is_strap = fg & ~locked & ~is_saddle & in_strap & (val < min(116.0, coat_val_med * 0.76))
        zone[is_saddle] = Z["saddle"]
        zone[is_strap] = Z["strap"]
        locked |= is_saddle | is_strap

    is_tail = is_dark & ~locked & in_tail
    is_mane = is_dark & ~locked & ~is_tail & in_mane
    zone[is_tail] = Z["tail"]
    zone[is_mane] = Z["mane"]
    locked |= is_tail | is_mane

    # Any remaining super-dark stray pixel near neck/rump becomes tail/mane or coat shadow (never white/pink!)
    if is_dark.any():
        rem_dark = is_dark & ~locked
        # Keep dark muscle crevices on body/legs as deepest coat shade (k=5) so limbs keep crisp definition!
        shade[rem_dark] = 5

    # 7. Crisp pixel-art shade quantization (0=brightest .. 5=darkest) per zone!
    for zi in range(len(ZONES)):
        if zi in (Z["ink"], Z["eye"], Z["shine"]):
            shade[fg & (zone == zi)] = 0
            continue
        m = fg & (zone == zi) & (shade == 0)
        if not m.any():
            continue
        vals = val[m]
        if len(vals) < 6 or (vals.max() - vals.min()) < 10:
            shade[m] = 1
            continue
        p_lo, p_hi = np.percentile(vals, [8, 92])
        span = max(12.0, p_hi - p_lo)
        # Map brighter -> 0, darker -> 4 (save 5 for deepest ink-adjacent muscle creases)
        t = np.clip((p_hi - vals) / span, 0.0, 1.0)
        q_sh = np.rint(t * 4.0).astype(np.int32)
        shade[m] = q_sh

    # Preserve tiny dark eye sparkle in head front
    if view in ("E", "SE", "NE", "S"):
        is_eye_px = fg & (zone == Z["ink"]) & (yr > 0.08) & (yr < 0.44)
        # Leave eye as ink (already dark #2b1418); sprite looks sharp & cohesive!

    # Encode single-channel ID: 0 transparent, else 1 + zone*12 + shade*2 (front bit = 0 by default)
    code = np.where(fg, 1 + zone * 12 + shade * 2, 0).astype(np.uint8)
    # Crisp 1px dark outer ink border around silhouette
    on = code > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    # Expand canvas by 1px? Better: only ink inner-border? Wait — fit_down already leaves room inside cell!
    # We'll add the 1px outer ink ring inside place_in_cell() so edges never clip.
    return code


def paint_code_rgb(code: np.ndarray) -> Image.Image:
    """Quick bay-horse RGB preview of a code matrix for audit sheets."""
    pal = {
        "coat": ["c98a52", "a5673a", "7d4a2c", "572f22"],
        "low": ["b57a48", "93592f", "6f4028", "4e2a20"],
        "mane": ["5a4038", "3a2826", "2a1c1e", "1e1418"],
        "tail": ["5a4038", "3a2826", "2a1c1e", "1e1418"],
        "hoof": ["6d6058", "4c413e", "352c2c", "261f20"],
        "sock": ["f0e6d2", "d6c6ae", "a8967f", "7c6a5c"],
        "muzzle": ["8a5a44", "6c4334", "4e2f28", "382020"],
        "blaze": ["fbf3e2", "eadcc4", "c4b298", "96836f"],
        "star": ["fbf3e2", "eadcc4", "c4b298", "96836f"],
        "saddle": ["9a5a34", "74402a", "532c20", "3a1e1a"],
        "cloth": ["c8483c", "9c2f30", "702026", "4c161e"],
        "strap": ["6e4630", "50301f", "3a2218", "2a1814"],
        "pants": ["6e5840", "54412f", "3e2f24", "2c211c"],
        "boot": ["5e3e2c", "452c20", "312018", "241612"],
        "eye": ["1c1014"] * 4,
        "ear": ["8a5a44", "6c4334", "4e2f28", "382020"],
        "ink": ["2b1418"] * 4,
        "shine": ["ffffff"] * 4,
        "trim": ["f4cc5c", "cc9a34", "98701f", "684a16"],
        "steel": ["f0f0f4", "b8bcc8", "80848f", "565a66"],
    }
    lut = np.zeros((256, 4), np.uint8)
    for zi, zn in enumerate(ZONES):
        p = [tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) for h in pal[zn]]
        for k in range(6):
            t = (k / 5.0) * 3.0
            i = min(2, int(t))
            f = t - i
            c = [round(p[i][ch] + (p[i+1][ch] - p[i][ch]) * f) for ch in range(3)] + [255]
            lut[1 + zi * 12 + k * 2] = c
            lut[2 + zi * 12 + k * 2] = c
    return Image.fromarray(lut[code], "RGBA")


def warp_code(code: np.ndarray, cw: int, ch: int, ox: int, oy: int, disp_fn) -> np.ndarray:
    """Crack-free nearest-neighbor inverse warp on single-channel ID-code sprite."""
    sh, sw = code.shape
    ty, tx = np.mgrid[0:ch, 0:cw].astype(np.float32)
    sx = tx - ox
    sy = ty - oy
    for _ in range(2):
        dx, dy = disp_fn(sx, sy)
        sx = (tx - ox) - dx
        sy = (ty - oy) - dy
    ix = np.rint(sx).astype(np.int32)
    iy = np.rint(sy).astype(np.int32)
    inside = (ix >= 0) & (ix < sw) & (iy >= 0) & (iy < sh)
    out = np.zeros((ch, cw), dtype=np.uint8)
    out[inside] = code[iy[inside], ix[inside]]
    return out


def add_rider_leg_2d(cell: np.ndarray, d: int, sx: int, sy: int, lean_k: float = 0.0) -> None:
    """Paint crisp 2D rider thigh + leather boot + steel spur onto horse flank (matches anim8/kael.png)."""
    if d in (0, 4):
        return  # front/back: rider legs hug flanks unobtrusively
    facing = -1 if d in (1, 2, 3) else 1
    H, W = cell.shape
    p_code = 1 + Z["pants"] * 12 + 2 * 2
    b_code = 1 + Z["boot"] * 12 + 2 * 2
    b_hi = 1 + Z["boot"] * 12 + 0 * 2
    ink = 1 + Z["ink"] * 12
    st_code = 1 + Z["steel"] * 12 + 1 * 2

    pts = []
    # Thigh angles forward toward knee, calf drops down to heel
    for t in np.linspace(0, 1, 9):
        x = sx + facing * (t * (6 + lean_k * 2))
        y = sy + t * 14
        pts.append((round(x), round(y), p_code, 4))
    kx, ky = sx + facing * (6 + lean_k * 2), sy + 14
    for t in np.linspace(0, 1, 9):
        x = kx - facing * (t * 4)
        y = ky + t * 14
        pts.append((round(x), round(y), b_code, 3))
    hx, hy = round(kx - facing * 4), round(ky + 14)

    mask = np.zeros((H, W), dtype=np.uint8)
    for px, py, val, rad in pts:
        for dy in range(-rad, rad + 1):
            for dx in range(-rad, rad + 1):
                if dx * dx + dy * dy <= rad * rad:
                    yy, xx = py + dy, px + dx
                    if 0 <= yy < H and 0 <= xx < W:
                        mask[yy, xx] = b_hi if (val == b_code and dy < 0 and dx * facing > 0) else val
    # Foot toe pointing forward
    for dy in range(-2, 3):
        for dx in range(0, 7):
            yy, xx = hy + dy, hx + facing * dx
            if 0 <= yy < H and 0 <= xx < W:
                mask[yy, xx] = b_code
    # Crisp 1px ink outline around rider leg
    on = mask > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    cell[ring] = ink
    cell[on] = mask[on]
    # Small steel spur glint at heel
    sy_sp, sx_sp = hy + 1, hx - facing * 2
    if 0 <= sy_sp < H and 0 <= sx_sp < W:
        cell[sy_sp, sx_sp] = st_code


def apply_front_neck_mask(cell: np.ndarray, d: int, seat_x: int, seat_y: int) -> None:
    """For S, SW, SE (facing camera), mark horse head/neck/ears/forelock as EVEN (over rider!)."""
    if d not in (0, 1, 7):
        return
    H, W = cell.shape
    yy, xx = np.mgrid[0:H, 0:W]
    if d == 0:
        # Center head/neck vertical column above chest blocks rider torso
        front = (cell > 0) & (yy < seat_y + 10) & (np.abs(xx - seat_x) <= 13)
    elif d == 7:
        # SE: head/neck extends toward right (+x) ahead of saddle
        front = (cell > 0) & (yy < seat_y + 6) & (xx > seat_x + 4)
    else:
        # SW: mirrored head/neck extends toward left (-x) ahead of saddle
        front = (cell > 0) & (yy < seat_y + 6) & (xx < seat_x - 4)
    # Even code = !(n & 1) draws on top of rider in sprite.js
    cell[front] = np.where((cell[front] & 1) == 1, cell[front] + 1, cell[front])


def build_frame(
    base_code: np.ndarray,
    w: int, h: int, foot: int,
    d: int, anim: str, f: int, n: int,
    is_side_pose: bool,
    with_rider: bool,
    pose_kind: str = "stand",
) -> tuple[np.ndarray, tuple[int, int]]:
    """Articulate a crisp 2D horse frame and return (cell_code, [seat_x, seat_y])."""
    sh, sw = base_code.shape
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
    is_side = d in (1, 2, 3, 5, 6, 7)
    phase = TAU * f / max(1, n)
    s = math.sin(phase)
    c = math.cos(phase)

    # Base seat anchor on each 2D pose (tuned to exact saddle dip / withers!)
    ox = (w - sw) // 2
    oy = foot - sh

    bob = 0.0
    pitch = 0.0
    tail_sway = 0.0
    head_nod = 0.0
    mane_toss = 0.0
    leg_amp = 0.0
    leg_lift = 0.0
    extra_dy = 0

    if anim == "stand":
        bob = 0.8 * s
        tail_sway = 1.6 * s
    elif anim == "flick":
        e = math.sin(math.pi * f / max(1, n - 1))
        tail_sway = 6.5 * e * math.sin(phase * 2)
        head_nod = 1.8 * e
    elif anim == "shake":
        e = math.sin(math.pi * min(1.0, (f / max(1, n - 1)) / 0.85))
        head_nod = 3.2 * e * math.sin(phase * 3)
        mane_toss = -4.5 * e * abs(math.sin(phase * 3))
        tail_sway = 2.0 * s
    elif anim == "dip":
        q = (f + 1) / (n + 1)
        head_nod = 12.0 * q
    elif anim == "graze":
        bob = 0.6 * s
        head_nod = 1.8 * s
        tail_sway = 2.0 * c
    elif anim == "swat":
        e = math.sin(math.pi * f / max(1, n - 1))
        tail_sway = 6.0 * e * math.sin(phase * 2)
        head_nod = 1.2 * s
    elif anim == "walk":
        bob = -1.6 * abs(s)
        head_nod = 1.8 * s
        tail_sway = 2.2 * c
        leg_amp = 3.4 if not is_side_pose else 2.2
        leg_lift = 2.4
    elif anim == "trot":
        bob = -3.0 * abs(s)
        head_nod = 1.6 * c
        tail_sway = 3.0 * s
        leg_amp = 4.6 if not is_side_pose else 2.8
        leg_lift = 3.8
    elif anim == "canter":
        bob = -3.2 * (0.5 - 0.5 * c)
        pitch = 0.055 * s * facing
        head_nod = 2.6 * s
        tail_sway = 4.0 * c
        leg_amp = 3.6
        leg_lift = 3.2
    elif anim == "run":
        bob = -4.0 * (0.5 - 0.5 * c)
        pitch = 0.075 * s * facing
        head_nod = 3.0 * s
        tail_sway = 4.5 * c
        leg_amp = 3.2
        leg_lift = 3.4
    elif anim == "rear":
        e = math.sin(math.pi * (f + 0.5) / n)
        bob = -3.5 * e
        extra_dy = -round(3 * e)
        head_nod = -2.2 * s
        tail_sway = 3.2 * c
    elif anim == "buck":
        if f < 6:
            bob = -2.5 * math.sin(phase)
            tail_sway = 3.5 * s
        else:
            bob = -3.5 * abs(math.sin(phase * 1.5))
            tail_sway = 5.0 * c
    elif anim == "leap":
        arc = math.sin(math.pi * f / max(1, n - 1))
        extra_dy = -round(10 * arc)
        pitch = (0.08 - 0.16 * (f / max(1, n - 1))) * facing
        tail_sway = 3.0 * arc

    # Airy ground lift for gallop/leap keyframes already elevated above hoof line
    if pose_kind == "leap":
        extra_dy -= 2
    if pose_kind == "gallop" and anim == "run":
        extra_dy += round(-2 * abs(s))

    def disp(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        xr = x / max(1.0, sw - 1.0)
        yr = y / max(1.0, sh - 1.0)
        dx = np.zeros_like(x)
        dy = np.zeros_like(y)

        # Gentle torso pitch + bob (keeps hooves near ground on stand/graze/walk!)
        body_w = np.clip((0.76 - yr) / 0.25, 0.0, 1.0)
        dy += bob * body_w
        if pitch != 0.0:
            dy += (x - sw * 0.5) * pitch

        # Head/neck nod & mane toss (front crest)
        if is_side:
            if facing > 0:
                hn_w = np.clip((xr - 0.56) / 0.22, 0.0, 1.0) * np.clip((0.68 - yr) / 0.28, 0.0, 1.0)
                tl_w = np.clip((0.28 - xr) / 0.18, 0.0, 1.0)
            else:
                hn_w = np.clip((0.44 - xr) / 0.22, 0.0, 1.0) * np.clip((0.68 - yr) / 0.28, 0.0, 1.0)
                tl_w = np.clip((xr - 0.72) / 0.18, 0.0, 1.0)
        else:
            hn_w = np.clip((0.46 - yr) / 0.28, 0.0, 1.0) if d == 0 else np.zeros_like(x)
            tl_w = np.clip((yr - 0.34) / 0.30, 0.0, 1.0) * np.clip((0.24 - np.abs(xr - 0.5)) / 0.14, 0.0, 1.0) if d == 4 else np.zeros_like(x)

        dy += (head_nod + mane_toss) * hn_w
        if is_side:
            dy += tail_sway * 0.55 * tl_w
            dx += tail_sway * 0.35 * tl_w * (-facing)
        else:
            dx += tail_sway * tl_w

        # Articulated quadruped leg swing (below belly!)
        if leg_amp > 0.0:
            leg_w = np.clip((yr - 0.62) / 0.22, 0.0, 1.0)
            if is_side:
                # Diagonal gait phase: fore-left + hind-right alternate!
                half = np.tanh((x - sw * 0.5) / 8.0)
                dx += half * s * leg_amp * leg_w
                dy -= np.maximum(0.0, half * c) * leg_lift * leg_w
            else:
                half = np.tanh((x - sw * 0.5) / 5.0)
                dy -= np.maximum(0.0, half * s) * leg_lift * leg_w
        return dx, dy

    cell = warp_code(base_code, w, h, ox, oy + extra_dy, disp)

    # Seat coordinates tuned to each pose so Kael sits right inside the leather saddle!
    if d == 0:
        seat_x = w // 2
        seat_y = oy + extra_dy + round(sh * 0.28)
    elif d == 4:
        seat_x = w // 2
        seat_y = oy + extra_dy + round(sh * 0.32)
    elif pose_kind == "rear":
        seat_x = ox + round(sw * (0.45 if facing > 0 else 0.55))
        seat_y = oy + extra_dy + round(sh * 0.44 + bob * 0.6)
    elif pose_kind == "buck":
        seat_x = ox + round(sw * (0.50 if facing > 0 else 0.50))
        seat_y = oy + extra_dy + round(sh * 0.32 + bob * 0.6)
    elif pose_kind == "gallop":
        seat_x = ox + round(sw * (0.47 if facing > 0 else 0.53))
        seat_y = oy + extra_dy + round(sh * 0.31 + bob * 0.6)
    elif pose_kind == "leap":
        seat_x = ox + round(sw * (0.48 if facing > 0 else 0.52))
        seat_y = oy + extra_dy + round(sh * 0.38 + bob * 0.6)
    else:
        seat_x = ox + round(sw * (0.45 if facing > 0 else 0.55))
        seat_y = oy + extra_dy + round(sh * 0.30 + bob * 0.6)

    if with_rider:
        add_rider_leg_2d(cell, d, seat_x, seat_y, lean_k=1.0 if anim in ("run", "leap") else (0.5 if anim == "canter" else 0.0))
        apply_front_neck_mask(cell, d, seat_x, seat_y)

    # Ensure crisp 1px outer dark ink outline everywhere (zero raw edges)
    on = cell > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    # If border touches an 'over' pixel (even code), ink pixel also uses even code so outline stays clean
    cell_ev = (cell > 0) & ((cell & 1) == 0)
    pe = np.pad(cell_ev, 1, constant_values=False)
    ring_ev = (pe[:-2, 1:-1] | pe[2:, 1:-1] | pe[1:-1, :-2] | pe[1:-1, 2:]) & ring
    cell[ring] = 1 + Z["ink"] * 12
    cell[ring_ev] = 2 + Z["ink"] * 12
    return cell, (int(seat_x), int(seat_y))


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    # 1. Load & split all 5 hand-drawn 2x2 master sheets
    b_e_st, b_e_ga, b_e_gr, b_e_re = split4(P_SIDE)
    b_s_st, b_n_st, b_se_st, b_ne_st = split4(P_ANG)
    b_e_wk, b_e_tr, b_e_bu, b_e_le = split4(P_ACT)
    g_e_st, g_s_st, g_se_st, g_ne_st = split4(P_TACK)
    g_n_st, g_e_ga, g_e_gr, g_e_re = split4(P_TACK_ACT)

    # 2. Resize to crisp native 2D HD-2D sprite scale (matching Kael & previous horse bounds!)
    def prep(im, th, mw, view, pose, geared):
        fitted = fit_down(im, th, mw)
        return encode_zones(fitted, view, pose, geared)

    bare = {
        "E_stand":  prep(b_e_st, 90, 118, "E", "stand", False),
        "E_walk":   prep(b_e_wk, 90, 118, "E", "walk", False),
        "E_trot":   prep(b_e_tr, 88, 126, "E", "trot", False),
        "E_gallop": prep(b_e_ga, 86, 130, "E", "gallop", False),
        "E_graze":  prep(b_e_gr, 74, 122, "E", "graze", False),
        "E_rear":   prep(b_e_re, 108, 116, "E", "rear", False),
        "E_buck":   prep(b_e_bu, 98, 126, "E", "buck", False),
        "E_leap":   prep(b_e_le, 102, 120, "E", "leap", False),
        "S_stand":  prep(b_s_st, 86, 62, "S", "stand", False),
        "N_stand":  prep(b_n_st, 86, 62, "N", "stand", False),
        "SE_stand": prep(b_se_st, 90, 96, "SE", "stand", False),
        "NE_stand": prep(b_ne_st, 90, 96, "NE", "stand", False),
    }
    gear = {
        "E_stand":  prep(g_e_st, 90, 118, "E", "stand", True),
        "E_walk":   prep(b_e_wk, 90, 118, "E", "walk", False),   # fallback unused if replaced below
        "E_gallop": prep(g_e_ga, 86, 130, "E", "gallop", True),
        "E_graze":  prep(g_e_gr, 74, 122, "E", "graze", True),
        "E_rear":   prep(g_e_re, 108, 116, "E", "rear", True),
        "S_stand":  prep(g_s_st, 86, 62, "S", "stand", True),
        "N_stand":  prep(g_n_st, 86, 62, "N", "stand", True),
        "SE_stand": prep(g_se_st, 90, 96, "SE", "stand", True),
        "NE_stand": prep(g_ne_st, 90, 96, "NE", "stand", True),
        # Also prepare leap from bare scaled gently for smooth rider jump
        "E_leap":   prep(g_e_ga, 88, 126, "E", "leap", True),
    }

    def pick_pose(bank, d: int, anim: str):
        """Pick best hand-drawn 2D keyframe + mirror flag for direction d (0..7) and anim."""
        flip = d in (1, 2, 3)  # SW, W, NW mirror SE, E, NE
        side_e = d in (2, 6)
        diag_f = d in (1, 7)
        diag_b = d in (3, 5)
        if d == 0:
            code, pk, is_sp = bank["S_stand"], "stand", False
        elif d == 4:
            code, pk, is_sp = bank["N_stand"], "stand", False
        elif diag_f and anim in ("stand", "flick", "shake", "dip", "graze", "swat", "walk", "trot"):
            code, pk, is_sp = bank["SE_stand"], "stand", False
        elif diag_b and anim in ("stand", "flick", "shake", "dip", "graze", "swat", "walk", "trot"):
            code, pk, is_sp = bank["NE_stand"], "stand", False
        elif anim == "graze":
            code, pk, is_sp = bank["E_graze"], "graze", True
        elif anim == "rear":
            code, pk, is_sp = bank["E_rear"], "rear", True
        elif anim == "buck":
            code, pk, is_sp = bank.get("E_buck", bank["E_rear"]), "buck", True
        elif anim == "leap":
            code, pk, is_sp = bank.get("E_leap", bank["E_gallop"]), "leap", True
        elif anim in ("canter", "run"):
            code, pk, is_sp = bank["E_gallop"], "gallop", True
        elif anim == "walk" and "E_walk" in bank and side_e:
            code, pk, is_sp = bank["E_walk"], "walk", True
        elif anim == "trot" and "E_trot" in bank and side_e:
            code, pk, is_sp = bank["E_trot"], "trot", True
        else:
            code, pk, is_sp = (bank["SE_stand"] if diag_f else bank["NE_stand"] if diag_b else bank["E_stand"]), "stand", False
        return (np.ascontiguousarray(code[:, ::-1]) if flip else code), pk, is_sp

    # 3. Exact same animation table structure & frame counts as previous sheet.json!
    SETS = {
        "bare": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("dip", 9, 3), ("graze", 3.2, 5), ("swat", 11, 10), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("rear", 9, 5)],
        "gear": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("dip", 9, 3), ("graze", 3.2, 5), ("swat", 11, 10), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("rear", 9, 5)],
        "ride": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("leap", 1, 5)],
        "wild": [("buck", 12, 10), ("rear", 9, 6)],
    }

    info = {"k": K, "dirs": 8, "lines": 4, "zones": ZONES, "shades": 6, "sets": {}}
    OUT_ANIM.mkdir(parents=True, exist_ok=True)
    for set_name, anims in SETS.items():
        meta = SET_META[set_name]
        w, h, foot, lines = meta["w"], meta["h"], meta["foot"], meta["lines"]
        bank = gear if set_name in ("gear", "ride") else bare
        with_rider = set_name in ("ride", "wild")
        table = {}
        seq = []
        for an, fps, cnt in anims:
            table[an] = [len(seq), cnt, fps]
            for f in range(cnt):
                seq.append((an, f, cnt))
        n = len(seq)
        cols = math.ceil(n / lines)
        sheet = np.zeros((8 * lines * h, cols * w), dtype=np.uint8)
        seats = []
        for d in range(8):
            d_seats = []
            for idx, (an, f, cnt) in enumerate(seq):
                if set_name == "wild" and an == "buck":
                    use_an = "rear" if f < 6 else "buck"
                    code_src, pk, is_sp = pick_pose(bank, d, use_an)
                else:
                    code_src, pk, is_sp = pick_pose(bank, d, an)
                    if set_name == "gear" and an == "walk":
                        # Use geared stand (keeps saddle/bridle!) with articulated walk stride!
                        code_src, pk, is_sp = pick_pose(bank, d, "stand")
                cell, seat_uv = build_frame(code_src, w, h, foot, d, an, f, cnt, is_sp, with_rider, pk)
                r = d * lines + idx // cols
                c = idx % cols
                sheet[r * h:(r + 1) * h, c * w:(c + 1) * w] = cell
                d_seats.append([seat_uv[0], seat_uv[1]])
            seats.append(d_seats)

        out_p = OUT_ANIM / f"horse_{set_name}.png"
        Image.fromarray(sheet).save(out_p, optimize=True)
        info["sets"][set_name] = {"w": w, "h": h, "lines": lines, "foot": foot, "count": n, "cols": cols, "anims": table}
        if with_rider:
            info["sets"][set_name]["seat"] = seats
        print(f"Saved {out_p} {sheet.shape} cell={w}x{h} cols={cols} lines={lines}", flush=True)

    with open(OUT_JSON, "w") as f:
        json.dump(info, f, separators=(",", ":"))
    print("Saved", OUT_JSON)


if __name__ == "__main__":
    main()
