#!/usr/bin/env python3
"""Build Kael's unified 8-direction skeletal sword animations and fix the double-arm slash bug.

Outputs:
  - web3d/public/assets/hd2d/kael_sword.png   (1024x4096, 8 cols x 32 rows):
      rows  0..7 : draw sword (8 frames, ~0.52s)
      rows  8..15: sheathe sword (8 frames, ~0.50s)
      rows 16..23: armed idle / ready guard (8 frames)
      rows 24..31: armed walk (8 frames from anim8/kael.png lower legs + clean armed torso)
  - web3d/public/assets/hd2d/kael_diag.png    (768x3072, 6 cols x 24 rows, d8*3 + combo-1)
  - web3d/public/assets/hd2d/kael_actions.png (768x768, updates rows 1..3 from E combos)

Fixes:
  - Removes the hanging sword arm COMPLETELY and repaints leather tunic/belt/cloak seamlessly
    (eliminating the "2 arms" bug in every direction and frame).
  - Removes the sword hilt/crossguard from the back scabbard whenever the sword is out of the
    scabbard (preserving an empty leather scabbard on back views N/NE/NW).
  - Adds deliberate, weighty 2-bone IK draw & sheathe choreography synchronized to the scabbard axis.
"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "assets"
KAEL_WALK = ASSETS / "anim8" / "kael.png"
OUT_SWORD = ASSETS / "hd2d" / "kael_sword.png"
OUT_DIAG = ASSETS / "hd2d" / "kael_diag.png"
OUT_ACT = ASSETS / "hd2d" / "kael_actions.png"

AUDIT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/scratch"
)

CELL = 128
INK = np.array([34, 21, 21, 255], np.uint8)
LEATHER_UP = [np.array(c, np.uint8) for c in ([116, 77, 56, 255], [86, 55, 39, 255], [58, 36, 26, 255])]
LEATHER_LO = [np.array(c, np.uint8) for c in ([139, 90, 61, 255], [104, 65, 43, 255], [68, 40, 27, 255])]
STEEL_UP = [np.array(c, np.uint8) for c in ([114, 108, 106, 255], [82, 76, 76, 255], [52, 46, 48, 255])]
STEEL_LO = [np.array(c, np.uint8) for c in ([176, 174, 172, 255], [126, 122, 122, 255], [78, 72, 74, 255])]
CUFF = [np.array(c, np.uint8) for c in ([220, 194, 148, 255], [184, 152, 108, 255], [126, 100, 68, 255])]
SKIN = [np.array(c, np.uint8) for c in ([242, 188, 142, 255], [212, 150, 106, 255], [156, 94, 62, 255])]
GOLD = [np.array(c, np.uint8) for c in ([248, 214, 118, 255], [208, 156, 62, 255], [136, 92, 36, 255])]
BLADE_HI = np.array([250, 253, 255, 255], np.uint8)
BLADE_MID = np.array([190, 206, 228, 255], np.uint8)
BLADE_SH = np.array([124, 138, 166, 255], np.uint8)
GRIP_HI = np.array([154, 100, 62, 255], np.uint8)
GRIP_LO = np.array([96, 58, 36, 255], np.uint8)

CLOAK_PAL = [
    np.array([104, 110, 56, 255], np.uint8),
    np.array([86, 92, 46, 255], np.uint8),
    np.array([66, 72, 36, 255], np.uint8),
    np.array([48, 54, 28, 255], np.uint8),
]
TUNIC_PAL = [
    np.array([106, 68, 48, 255], np.uint8),
    np.array([92, 58, 42, 255], np.uint8),
    np.array([76, 46, 34, 255], np.uint8),
    np.array([58, 35, 28, 255], np.uint8),
]
BELT_DARK = np.array([48, 30, 25, 255], np.uint8)
BELT_MID = np.array([72, 46, 36, 255], np.uint8)
SCAB_EDGE = np.array([148, 146, 144, 255], np.uint8)
SCAB_SH = np.array([96, 90, 92, 255], np.uint8)

ARC_COLORS = {
    0: ([255, 252, 214], [255, 218, 102], [208, 132, 36]),  # Combo 1: gold cleave
    1: ([246, 253, 255], [132, 218, 252], [58, 132, 204]),  # Combo 2: cyan backhand
    2: ([255, 244, 202], [255, 164, 64], [198, 72, 28]),    # Combo 3: ember overhead slam
}

Y_GRID, X_GRID = np.mgrid[:CELL, :CELL] + 0.5


def solve_ik(sx, sy, wx, wy, l1, l2, bend):
    dx, dy = wx - sx, wy - sy
    raw = math.hypot(dx, dy) or 1e-4
    d = min(l1 + l2 - 0.12, max(abs(l1 - l2) + 0.12, raw))
    ux, uy = dx / raw, dy / raw
    cos_a = max(-1.0, min(1.0, (l1 * l1 + d * d - l2 * l2) / (2.0 * l1 * d)))
    along = l1 * cos_a
    perp = l1 * math.sqrt(max(0.0, 1.0 - cos_a * cos_a)) * bend
    return sx + ux * along - uy * perp, sy + uy * along + ux * perp


def draw_outline(layer):
    a = layer[..., 3] > 128
    up = np.zeros_like(a); up[:-1] = a[1:]
    dn = np.zeros_like(a); dn[1:] = a[:-1]
    lt = np.zeros_like(a); lt[:, :-1] = a[:, 1:]
    rt = np.zeros_like(a); rt[:, 1:] = a[:, :-1]
    layer[(up | dn | lt | rt) & ~a] = INK


def clean_outer_ink(body, region):
    """Add crisp ink outline only around non-transparent silhouette edges inside region (y0,y1,x0,x1)."""
    y0, y1, x0, x1 = region
    a = body[..., 3] > 128
    up = np.zeros_like(a); up[:-1] = a[1:]
    dn = np.zeros_like(a); dn[1:] = a[:-1]
    lt = np.zeros_like(a); lt[:, :-1] = a[:, 1:]
    rt = np.zeros_like(a); rt[:, 1:] = a[:, :-1]
    edge = (up | dn | lt | rt) & ~a
    mask = np.zeros_like(a)
    mask[y0:y1, x0:x1] = True
    body[edge & mask] = INK


def over(dst, src):
    m = src[..., 3] > 0
    dst[m] = src[m]


def is_olive(px):
    r, g, b = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
    return (px[..., 3] > 128) & (g >= r - 2) & (g > b + 6)


def is_grey_metal(px):
    r, g, b = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    return (px[..., 3] > 128) & (mx - mn <= 26) & (mx >= 80)


def is_warm_hair(px):
    r, g, b = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
    return (px[..., 3] > 128) & (r > b + 14) & (r > g + 4) & (r < 185)


def is_grip_redbrown(px):
    r, g, b = px[..., 0].astype(int), px[..., 1].astype(int), px[..., 2].astype(int)
    return (px[..., 3] > 128) & (r > b + 18) & (r > g + 10) & (r >= 95)


def erase_back_hilt(body, work_d):
    """Erase the sword pommel, grip, and crossguard above Kael's shoulder cleanly.

    Keeps hair, olive cloak, steel pauldron, and (on back views N/NE/NW) the empty leather scabbard.
    """
    out = body.copy()

    if work_d == 0:  # S (front): hilt sticks up over viewer-LEFT shoulder x=41..55, y=59..75
        for y in range(58, 76):
            for x in range(38, 56):
                px = out[y, x]
                if px[3] < 20:
                    continue
                if is_olive(px) and y >= 71 and x >= 47:
                    continue
                # Preserve dark brown hair on the head side (x >= 52, or x >= 50 above y=66)
                if (x >= 52 and y <= 73 and not is_grey_metal(px)) or (x >= 51 and y <= 65 and is_warm_hair(px)):
                    continue
                # Remove crossguard/grip/pommel + its ink outline + stray green fleck above shoulder
                if y <= 71 or x <= 51 or is_grey_metal(px):
                    out[y, x] = 0
        # Repair small gap on green cloak shoulder where crossguard crossed y=71..76, x=48..55
        for y in range(72, 76):
            for x in range(48, 55):
                if out[y, x, 3] == 0:
                    if y < 75 and np.any(is_olive(out[y + 1:78, max(47, x - 1):min(56, x + 2)])):
                        out[y, x] = CLOAK_PAL[1 if (x + y) % 3 else 0]
        # Clean stray isolated floating pixels near erased hilt
        for y in range(56, 76):
            for x in range(38, 54):
                if out[y, x, 3] > 0 and x <= 49 and y <= 69:
                    out[y, x] = 0
                elif out[y, x, 3] > 0 and out[y, x, :3].max() < 55:
                    nb = out[max(0, y - 1):y + 2, max(0, x - 1):x + 2, 3] > 128
                    if nb.sum() <= 2:
                        out[y, x] = 0
        clean_outer_ink(out, (58, 77, 38, 56))

    elif work_d in (6, 7):  # E / SE (facing right): hilt pokes behind shoulder x=47..56, y=58..78
        hx = 56 if work_d == 6 else 57
        for y in range(57, 79):
            for x in range(45, hx + 1):
                px = out[y, x]
                if px[3] < 20:
                    continue
                if is_olive(px) and y >= 74:
                    continue
                # Keep warm hair silhouette on the right border
                if x >= hx - 1 and y >= 61 and y <= 72 and is_warm_hair(px) and not is_grey_metal(px):
                    continue
                # Keep dark steel pauldron at y >= 75, x >= hx - 1
                if y >= 75 and x >= hx - 1:
                    continue
                # Erase pommel, grip, crossguard, and outer outline unconditionally
                if x < hx or is_grey_metal(px) or (y <= 73 and x <= hx):
                    out[y, x] = 0
        # Repair tiny cloak shoulder dip where crossguard sat at y=74..78
        for y in range(74, 78):
            for x in range(hx - 4, hx):
                if out[y, x, 3] == 0 and np.any(is_olive(out[y + 1:81, x:min(hx + 2, x + 2)])):
                    out[y, x] = CLOAK_PAL[2 if y == 74 else 1]
        # Scrub stray floating pixels behind head/neck
        for y in range(57, 74):
            for x in range(45, hx - 1):
                out[y, x] = 0
        clean_outer_ink(out, (57, 80, 45, hx + 1))

    elif work_d in (4, 5):  # N / NE (back): hilt above viewer-RIGHT shoulder x=69..82, y=60..76
        for y in range(58, 77):
            for x in range(66, 85):
                px = out[y, x]
                if px[3] < 20:
                    continue
                # Keep head hair on left (x <= 70 for y <= 69)
                if x <= 70 and y <= 69 and not is_grey_metal(px):
                    continue
                # Keep green cloak and scabbard below y >= 74, x <= 74
                if y >= 74 and x <= 73 and not is_grey_metal(px):
                    continue
                # Erase pommel, grip, crossguard, shoulder spike, and blue speck completely
                if x >= 71 or is_grey_metal(px) or (y <= 73 and x >= 68):
                    out[y, x] = 0
        # Remove any leftover floating pixel right of cloak at y=73..79, x=76..84
        for y in range(73, 79):
            for x in range(75, 85):
                out[y, x] = 0
        # Paint clean olive cloak back over erased crossguard region y=72..76, x=67..74
        for y in range(72, 76):
            for x in range(67, 74):
                if out[y, x, 3] == 0:
                    out[y, x] = CLOAK_PAL[1 if (x + y) % 2 else 0]
        # Draw a crisp empty steel-rimmed scabbard mouth right at (68..71, 74..77)
        for dy, dx in ((0, -1), (0, 0), (0, 1), (1, -2), (1, -1), (1, 0), (2, -2), (2, -1)):
            yy, xx = 75 + dy, 70 + dx
            out[yy, xx] = SCAB_EDGE if dy == 0 else SCAB_SH
        out[74, 69] = BELT_DARK
        out[74, 70] = BELT_DARK
        out[75, 71] = INK
        # Scrub any tiny isolated pixel above shoulder y=58..73, x=69..85
        for y in range(58, 74):
            for x in range(70, 85):
                if out[y, x, 3] > 0 and (is_grey_metal(out[y, x]) or x >= 71):
                    out[y, x] = 0
        clean_outer_ink(out, (58, 79, 66, 85))

    return out


def erase_sword_arm(body, work_d):
    """Completely remove Kael's hanging sword arm and rebuild clean tunic/belt/cloak underneath.

    Eliminates every trace of the old arm so no frame ever shows two arms on the sword side.
    """
    out = body.copy()

    if work_d in (6, 7):  # E / SE (facing right): near hanging arm x=54..67, y=82..101
        for y in range(82, 102):
            for x in range(55, 68):
                if y == 82 and 59 <= x <= 66 and is_grey_metal(out[y, x]):
                    continue
                if out[y, x, 3] == 0:
                    continue
                if x <= 57:
                    if y >= 99:
                        out[y, x] = CLOAK_PAL[3]
                    elif y >= 95:
                        out[y, x] = CLOAK_PAL[2]
                    else:
                        shade = (x + (y // 4)) % 3
                        out[y, x] = CLOAK_PAL[shade if x == 55 else min(3, shade + 1)]
                else:
                    if 92 <= y <= 94:
                        out[y, x] = BELT_DARK if y == 94 else BELT_MID
                    elif y == 91 or y == 95:
                        out[y, x] = TUNIC_PAL[3]
                    elif y >= 99:
                        out[y, x] = TUNIC_PAL[3] if x >= 60 else CLOAK_PAL[3]
                    else:
                        fold = (x + (y // 5)) % 4
                        if x >= 65 and fold < 2:
                            out[y, x] = TUNIC_PAL[0]
                        elif x <= 59:
                            out[y, x] = TUNIC_PAL[2 if fold % 2 else 3]
                        else:
                            out[y, x] = TUNIC_PAL[1 if fold < 2 else 2]
        for y in range(88, 102):
            for x in range(52, 56):
                r, g, b = int(out[y, x, 0]), int(out[y, x, 1]), int(out[y, x, 2])
                if out[y, x, 3] > 128 and r > g + 16 and r > 120:
                    out[y, x] = CLOAK_PAL[2 if y > 95 else 1]
        for y in range(83, 101):
            out[y, 58] = TUNIC_PAL[3] if y <= 96 else CLOAK_PAL[3]
        clean_outer_ink(out, (80, 103, 52, 69))

    elif work_d == 0:  # S (front): viewer-LEFT hanging arm (anatomical RIGHT) x=43..55, y=80..101
        for y in range(80, 102):
            for x in range(50, 56):
                if out[y, x, 3] == 0:
                    continue
                if 92 <= y <= 94:
                    out[y, x] = BELT_DARK if y == 94 else BELT_MID
                elif y == 91 or y == 95:
                    out[y, x] = TUNIC_PAL[3]
                elif y >= 99:
                    out[y, x] = TUNIC_PAL[3]
                else:
                    mx = 127 - x
                    if 0 <= mx < CELL and out[y, mx, 3] > 128 and not is_olive(out[y, mx]):
                        out[y, x] = out[y, mx]
                    else:
                        out[y, x] = TUNIC_PAL[1 if (x + y // 4) % 2 else 2]
            for x in range(44, 50):
                if y >= 100 and x <= 45:
                    continue
                # Smooth natural flare matching right cloak side
                left_edge = int(round(46.5 - max(0.0, (y - 80) * 0.16)))
                if x < left_edge:
                    if out[y, x, 3] > 128 and not is_olive(out[y, x]):
                        out[y, x] = 0
                else:
                    if y >= 97 and x >= 47:
                        out[y, x] = CLOAK_PAL[3]
                    else:
                        fold = (x + (y // 5)) % 3
                        out[y, x] = CLOAK_PAL[0 if (x == left_edge + 1 and fold == 0) else (1 if fold < 2 else 2)]
        clean_outer_ink(out, (78, 103, 42, 56))

    elif work_d in (4, 5):  # N / NE (back): viewer-RIGHT hanging arm x=72..82, y=79..101
        for y in range(79, 102):
            cloak_edge = int(round(73.0 + max(0.0, (y - 80) * 0.10)))
            for x in range(72, 83):
                if y <= 81 and x <= 75 and is_olive(out[y, x]):
                    continue
                if x <= cloak_edge:
                    if out[y, x, 3] > 0:
                        out[y, x] = CLOAK_PAL[2 if x >= cloak_edge - 1 else 1]
                else:
                    # Erase protruding hanging arm/sleeve/hand past cloak silhouette completely!
                    out[y, x] = 0
        clean_outer_ink(out, (77, 103, 70, 84))

    return out


def make_base_torso(raw_walk, d8, empty_scabbard=True, remove_arm=True):
    """Prepare a clean canonical right-facing (or front/back) torso for skeletal animation."""
    mirror_left = d8 in (1, 2, 3)
    work_d = {1: 7, 2: 6, 3: 5}.get(d8, d8)
    body = raw_walk[d8 * CELL:(d8 + 1) * CELL, 0:CELL].copy()
    if mirror_left:
        body = body[:, ::-1].copy()
    if empty_scabbard:
        body = erase_back_hilt(body, work_d)
    if remove_arm:
        body = erase_sword_arm(body, work_d)
    return body, work_d, mirror_left


def extract_pauldron_cap(sheared, sx, sy, work_d):
    """Preserve Kael's crisp steel pauldron cap over the shoulder socket on E/SE."""
    if work_d not in (6, 7):
        return None
    p_cap = np.zeros((CELL, CELL, 4), np.uint8)
    sh_y, sh_x = int(round(sy)), int(round(sx))
    y0, y1 = max(0, sh_y - 6), min(CELL, sh_y + 2)
    x0, x1 = max(0, sh_x - 5), min(CELL, sh_x + 6)
    patch = sheared[y0:y1, x0:x1]
    steel = is_grey_metal(patch)
    p_cap[y0:y1, x0:x1][steel] = patch[steel]
    return p_cap


def capsule(a, b, r0, r1, pal, cuff=False):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    vx, vy = b[0] - a[0], b[1] - a[1]
    len2 = max(1e-6, vx * vx + vy * vy)
    t = np.clip(((X_GRID - a[0]) * vx + (Y_GRID - a[1]) * vy) / len2, 0.0, 1.0)
    ox = X_GRID - (a[0] + vx * t)
    oy = Y_GRID - (a[1] + vy * t)
    r = r0 + (r1 - r0) * t
    m = np.hypot(ox, oy) <= r
    s = (ox * -0.45 + oy * -0.85) / np.maximum(0.5, r)
    is_cuff = cuff & (t > 0.70) & (t < 0.88)
    for mask_pal, col_set in ((~is_cuff, pal), (is_cuff, CUFF)):
        sub = m & mask_pal
        layer[sub & (s > 0.36)] = col_set[0]
        layer[sub & (s <= 0.36) & (s > -0.34)] = col_set[1]
        layer[sub & (s <= -0.34)] = col_set[2]
    draw_outline(layer)
    return layer


def draw_fist(hx, hy, blade_deg):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    a = math.radians(blade_deg)
    ux, uy = math.cos(a), math.sin(a)
    px, py = X_GRID - hx, Y_GRID - hy
    f = px * ux + py * uy
    n = -px * uy + py * ux
    m = (np.abs(f) <= 2.9) & (np.abs(n) <= 2.8) & (np.hypot(f * 0.9, n) <= 3.1)
    layer[m] = SKIN[1]
    layer[m & (n < -0.6)] = SKIN[0]
    layer[m & (n > 1.0)] = SKIN[2]
    layer[m & ((np.abs(f + 1.0) < 0.35) | (np.abs(f - 0.8) < 0.35)) & (n > -0.2)] = SKIN[2]
    draw_outline(layer)
    return layer


def draw_sword(hx, hy, blade_deg, length=37.0, exposed=1.0):
    """Draw Kael's chipped greatsword. exposed in [0..1] clips blade length inside scabbard."""
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    a = math.radians(blade_deg)
    ux, uy = math.cos(a), math.sin(a)
    px, py = X_GRID - hx, Y_GRID - hy
    f = px * ux + py * uy
    s = -px * uy + py * ux

    pom = (f >= -9.0) & (f <= -6.2) & (np.abs(s) <= 2.2)
    layer[pom] = GOLD[1]
    layer[pom & (s < 0)] = GOLD[0]

    grip = (f > -6.2) & (f <= 3.8) & (np.abs(s) <= 1.6)
    wrap = (np.floor(f * 0.8).astype(int) % 2) == 0
    layer[grip & wrap] = GRIP_HI
    layer[grip & ~wrap] = GRIP_LO

    guard = (f >= 3.2) & (f <= 5.8) & (np.abs(s) <= 6.2)
    layer[guard] = GOLD[1]
    layer[guard & (s < -1.0)] = GOLD[0]
    layer[guard & (f < 4.0)] = GOLD[2]

    vis_len = 5.8 + (length - 5.8) * max(0.0, min(1.0, exposed))
    if exposed > 0.03:
        taper = np.minimum(2.75, (length - f) * 0.42)
        if exposed < 0.99:
            # Flat clip right where the blade emerges from the scabbard mouth
            blade = (f > 5.8) & (f <= vis_len) & (np.abs(s) <= 2.75)
        else:
            blade = (f > 5.8) & (f <= length) & (np.abs(s) <= taper)
        layer[blade] = BLADE_MID
        layer[blade & (s < -0.7)] = BLADE_HI
        layer[blade & (s > 1.2)] = BLADE_SH
        layer[blade & (np.abs(s) < 0.7) & (f < vis_len - 4.0)] = BLADE_HI

    draw_outline(layer)
    return layer


def draw_glint(cx, cy, r=6.5):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    dx, dy = np.abs(X_GRID - cx), np.abs(Y_GRID - cy)
    m = ((dx <= 1.1) & (dy <= r)) | ((dy <= 1.1) & (dx <= r)) | ((dx <= 2.0) & (dy <= 2.0))
    layer[m] = np.array([255, 250, 210, 255], np.uint8)
    core = (dx <= 1.2) & (dy <= 1.2)
    layer[core] = np.array([255, 255, 255, 255], np.uint8)
    return layer


def draw_arc(pivot, a_start, a_end, radius, thickness, combo_idx, fade=1.0):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    px, py = X_GRID - pivot[0], Y_GRID - pivot[1]
    r = np.hypot(px, py)
    ang = np.degrees(np.arctan2(py, px))
    span = ((a_end - a_start) + 180.0) % 360.0 - 180.0
    if abs(span) < 1e-2:
        return layer
    diff = ((ang - a_start) + 180.0) % 360.0 - 180.0
    if span > 0:
        diff = np.where(diff < -12.0, diff + 360.0, diff)
    else:
        diff = np.where(diff > 12.0, diff - 360.0, diff)
    t = diff / span
    w = thickness * np.clip(t, 0.0, 1.0) ** 0.72 * np.clip((1.0 - t) * 7.0, 0.0, 1.0) ** 0.45
    if fade < 0.7:
        w *= np.clip((t - 0.25) * 3.0, 0.0, 1.0)
    m = (t > 0.0) & (t < 1.0) & (r <= radius) & (r >= radius - w)
    inner_col, mid_col, outer_col = ARC_COLORS[combo_idx]
    layer[m] = [*outer_col, int(round(170 * fade))]
    layer[m & (r >= radius - w * 0.78) & (r <= radius - w * 0.14)] = [*mid_col, int(round(235 * fade))]
    if fade >= 0.75:
        layer[m & (r >= radius - w * 0.56) & (r <= radius - w * 0.22) & (t > 0.28)] = [*inner_col, 250]
        layer[m & (t > 0.78) & (r >= radius - 1.5)] = [255, 255, 245, 255]
    return layer


def shear_and_bob(body, lean, bob):
    out = np.zeros_like(body)
    for y in range(CELL):
        src_y = int(round(y - bob * max(0.0, min(1.0, (112.0 - y) / 40.0))))
        src_y = max(0, min(CELL - 1, src_y))
        if y >= 112:
            shift_x = 0
        else:
            k = min(1.0, max(0.0, (112.0 - y) / 50.0))
            shift_x = int(round(lean * k))
        row = body[src_y]
        if shift_x == 0:
            out[y] = row
        elif shift_x > 0:
            out[y, shift_x:] = row[:-shift_x]
        else:
            out[y, :shift_x] = row[-shift_x:]
    out[118:] = 0
    return out


def render_ik_pose(body, work_d, hdx, hdy, blade_deg, lean, bob, bend,
                   show_sword=True, exposed=1.0, sword_behind=False,
                   arm_behind=False, glint=None, arc=None, blade_len=36.0):
    """Render one articulated 2-bone IK arm pose on top of a clean armless torso."""
    if work_d in (6, 7):
        sx0, sy0 = 62.0, 80.0
    elif work_d == 5:
        sx0, sy0 = 73.0, 79.0
    elif work_d == 0:
        sx0, sy0 = 51.0, 79.0
    else:  # N (4)
        sx0, sy0 = 73.0, 79.0

    sheared = shear_and_bob(body, lean, bob)
    k_sh = min(1.0, max(0.0, (112.0 - sy0) / 50.0))
    sx = sx0 + lean * k_sh
    sy = sy0 + bob * min(1.0, max(0.0, (112.0 - sy0) / 40.0))
    hx, hy = sx + hdx, sy + hdy
    ex, ey = solve_ik(sx, sy, hx, hy, 10.5, 11.2, bend)

    use_steel = work_d in (6, 7) or work_d == 4
    up_pal = STEEL_UP if use_steel else LEATHER_UP
    lo_pal = STEEL_LO if use_steel else LEATHER_LO

    upper = capsule((sx, sy), (ex, ey), 3.0, 2.6, up_pal, cuff=False)
    lower = capsule((ex, ey), (hx, hy), 2.7, 2.2, lo_pal, cuff=True)
    fist = draw_fist(hx, hy, blade_deg)
    blade = draw_sword(hx, hy, blade_deg, length=blade_len, exposed=exposed) if show_sword else None

    canvas = np.zeros((CELL, CELL, 4), np.uint8)
    if arm_behind:
        if arc is not None:
            over(canvas, arc)
        if blade is not None:
            over(canvas, blade)
        over(canvas, upper)
        over(canvas, lower)
        over(canvas, fist)
        over(canvas, sheared)
    else:
        over(canvas, sheared)
        if arc is not None:
            over(canvas, arc)
        if sword_behind and blade is not None:
            over(canvas, blade)
        over(canvas, upper)
        if not sword_behind and blade is not None:
            over(canvas, blade)
        over(canvas, lower)
        over(canvas, fist)

    # Re-stamp crisp steel pauldron cap over the shoulder socket on E/SE
    p_cap = extract_pauldron_cap(sheared, sx, sy, work_d)
    if p_cap is not None:
        over(canvas, p_cap)

    if glint is not None:
        gx, gy, gr = glint
        over(canvas, draw_glint(max(8, min(CELL - 8, gx)), max(8, min(CELL - 8, gy)), gr))

    return canvas, (sx, sy, hx, hy)


# ==============================================================================
# DRAW (8 frames, ~0.52s) & SHEATHE (8 frames, ~0.50s) CHOREOGRAPHY
# Tuple: (hdx, hdy, blade_deg, lean, bob, bend, empty_scab, show_sword, exposed, sword_behind, arm_behind, glint_mode)
# glint_mode: None | 'mouth' | 'tip'
# ==============================================================================
SIDE_DRAW = [
    (  0,  15,  90,  0.0,  0,  1, False, False, 0.00, False, False, None),      # 0: hand relaxed at side, sword on back
    ( -7,   1,  45, -1.0,  0,  1, False, False, 0.00, False, False, None),      # 1: reach rises past shoulder
    (-11, -15, 128, -2.0, -1, -1, False, False, 0.00, True,  False, None),      # 2: hand grips pommel behind shoulder
    (-13, -19, -124,-1.5, -1, -1, True,  True,  0.34, True,  False, 'mouth'),   # 3: pull starts — steel leaves scabbard!
    ( -9, -24, -108,-0.5, -2, -1, True,  True,  0.76, True,  False, None),      # 4: blade 3/4 clear upward
    (  2, -21,  -66,  1.0, -1, -1, True,  True,  1.00, False, False, 'tip'),    # 5: clears mouth with bright tip glint!
    ( 11,  -2,  -28,  2.0,  1,  1, True,  True,  1.00, False, False, None),     # 6: heavy greatsword arcs down to front
    ( 12,   9,  -22,  0.5,  0,  1, True,  True,  1.00, False, False, None),     # 7: settled in armed ready guard
]

SIDE_SHEATHE = [
    ( 12,   9,  -22,  0.5,  0,  1, True,  True,  1.00, False, False, None),     # 0: armed ready guard
    ( 10,  -4,  -44,  1.0,  0,  1, True,  True,  1.00, False, False, None),     # 1: lift sword up
    (  0, -22,  -88,  0.0, -1, -1, True,  True,  1.00, False, False, 'tip'),    # 2: high arc over shoulder, lining up tip
    (-10, -23, -116, -1.0, -1, -1, True,  True,  0.72, True,  False, None),     # 3: tip enters scabbard mouth
    (-13, -18, -126, -1.5, -1, -1, True,  True,  0.30, True,  False, 'mouth'),  # 4: sliding into scabbard
    (-11, -14, -128, -2.0,  0, -1, False, False, 0.00, True,  False, 'hilt'),   # 5: seated click back in scabbard!
    ( -6,   2,   45, -1.0,  0,  1, False, False, 0.00, False, False, None),     # 6: hand releases hilt, drops down
    (  0,  15,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),     # 7: resting cleanly at side
]

# Front S(0): viewer-LEFT arm reaches UP across left shoulder (hilt at x=43..50, y=62..72)
FRONT_DRAW = [
    ( -3,  16,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),
    ( -9,   2,  -68, -0.5,  0,  1, False, False, 0.00, False, False, None),
    (-10, -14, -128, -1.0, -1,  1, False, False, 0.00, True,  False, None),
    (-12, -19, -128, -1.0, -1,  1, True,  True,  0.36, True,  False, 'mouth'),
    (-16, -21, -118, -0.5, -2,  1, True,  True,  0.78, True,  False, None),
    (-15, -14,  -90,  0.5, -1,  1, True,  True,  1.00, False, False, 'tip'),
    ( -6,   5,  -42,  1.0,  1, -1, True,  True,  1.00, False, False, None),
    ( -2,  12,  -26,  0.5,  0, -1, True,  True,  1.00, False, False, None),
]

FRONT_SHEATHE = [
    ( -2,  12,  -26,  0.5,  0, -1, True,  True,  1.00, False, False, None),
    ( -7,   1,  -50,  0.5,  0,  1, True,  True,  1.00, False, False, None),
    (-15, -15,  -96,  0.0, -1,  1, True,  True,  1.00, False, False, 'tip'),
    (-15, -21, -120, -0.5, -1,  1, True,  True,  0.70, True,  False, None),
    (-12, -19, -128, -1.0, -1,  1, True,  True,  0.28, True,  False, 'mouth'),
    (-10, -14, -128, -1.0,  0,  1, False, False, 0.00, True,  False, 'hilt'),
    ( -8,   2,  -68, -0.5,  0,  1, False, False, 0.00, False, False, None),
    ( -3,  16,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),
]

# Back N(4)/NE(5)/NW(3): viewer-RIGHT arm reaches directly onto visible back hilt (x=73..80, y=63..74)
# bend=+1 when hdy>=0 keeps elbow tucked naturally DOWN beside hip (no flaring wing!)
BACK_DRAW = [
    (  3,  16,   90,  0.0,  0, -1, False, False, 0.00, False, False, None),
    (  8,   2,  -50,  0.5,  0,  1, False, False, 0.00, False, False, None),
    (  5, -14,  -46,  1.0, -1, -1, False, False, 0.00, True,  False, None),
    (  8, -19,  -48,  1.0, -1, -1, True,  True,  0.36, True,  False, 'mouth'),
    ( 14, -22,  -54,  0.5, -2, -1, True,  True,  0.78, True,  False, None),
    ( 18, -12,  -64,  0.5, -1, -1, True,  True,  1.00, False, False, 'tip'),
    ( 14,   4,  -44,  0.0,  1,  1, True,  True,  1.00, False, False, None),
    (  9,  11,  -30,  0.0,  0,  1, True,  True,  1.00, False, False, None),
]

BACK_SHEATHE = [
    (  9,  11,  -30,  0.0,  0,  1, True,  True,  1.00, False, False, None),
    ( 14,   2,  -48,  0.0,  0,  1, True,  True,  1.00, False, False, None),
    ( 18, -13,  -66,  0.5, -1, -1, True,  True,  1.00, False, False, 'tip'),
    ( 13, -21,  -54,  0.5, -1, -1, True,  True,  0.70, True,  False, None),
    (  8, -18,  -48,  1.0, -1, -1, True,  True,  0.28, True,  False, 'mouth'),
    (  5, -14,  -46,  1.0,  0, -1, False, False, 0.00, True,  False, 'hilt'),
    (  8,   2,  -50,  0.5,  0,  1, False, False, 0.00, False, False, None),
    (  3,  16,   90,  0.0,  0, -1, False, False, 0.00, False, False, None),
]

# Armed idle ready guard (matches final frame of draw & start frame of sheathe!)
ARMED_IDLE_POSE = {
    'side':  (12,  9, -22, 0.5, 0,  1),
    'front': (-2, 12, -26, 0.5, 0, -1),
    'back':  ( 9, 11, -30, 0.0, 0,  1),
}

# ==============================================================================
# SLASH COMBOS (6 frames × 3 combos × 8 dirs) — clean single-arm IK!
# ==============================================================================
SIDE_COMBOS = [
    # Combo 1: high-to-low golden cleave
    [
        (-10, -10, -126, -1.5,  0, -1),
        (-16, -17, -150, -3.5, -1, -1),
        ( 19,  -2,  -26,  4.5,  2,  1),
        ( 24,   8,   12,  6.0,  3,  1),
        ( 17,  17,   46,  4.0,  2,  1),
        ( 12,   9,  -22,  0.5,  0,  1),
    ],
    # Combo 2: low-to-high cyan backhand cut
    [
        (-11,   9,  152, -1.5,  1,  1),
        (-16,  15,  168, -3.5,  2,  1),
        ( 20,   4,   18,  4.5,  1,  1),
        ( 24, -10,  -20,  6.0,  0, -1),
        ( 15, -18,  -56,  3.5, -1, -1),
        ( 12,   9,  -22,  0.5,  0,  1),
    ],
    # Combo 3: heavy overhead amber slam
    [
        ( -6, -18, -112, -1.0, -1, -1),
        (-10, -26, -134, -3.0, -2, -1),
        ( 20,  -6,  -12,  5.0,  2,  1),
        ( 24,  12,   30,  6.5,  4,  1),
        ( 16,  20,   56,  4.5,  3,  1),
        ( 12,   9,  -22,  0.5,  0,  1),
    ],
]

FRONT_COMBOS = [
    [
        (-14, -12, -138, -2.0,  0,  1),
        (-19, -18, -158, -3.5, -1,  1),
        (  2,   6,   48,  2.0,  2,  1),
        ( 18,  11,   18,  3.5,  3, -1),
        ( 19,  16,   34,  2.0,  2, -1),
        ( -2,  12,  -26,  0.5,  0, -1),
    ],
    [
        ( 16,   8,   24,  2.0,  1, -1),
        ( 21,  12,   10,  3.5,  2, -1),
        (  0,  10,  124, -1.0,  2,  1),
        (-18,  -6, -148, -3.0,  0,  1),
        (-16, -16, -126, -2.0, -1,  1),
        ( -2,  12,  -26,  0.5,  0, -1),
    ],
    [
        ( -8, -20, -108, -1.0, -1,  1),
        (-10, -26, -124, -2.0, -2,  1),
        (  6,  -2,   54,  1.5,  2, -1),
        ( 10,  14,   78,  2.5,  3, -1),
        (  8,  19,   92,  1.5,  3, -1),
        ( -2,  12,  -26,  0.5,  0, -1),
    ],
]

BACK_COMBOS = [
    [
        ( 15, -14,  -56,  1.5,  0, -1),
        ( 19, -20,  -36,  3.0, -1, -1),
        (  0, -21, -108, -1.0,  1,  1),
        (-19,  -8, -158, -3.0,  2,  1),
        (-18,   6,  166, -2.0,  1,  1),
        (  9,  11,  -30,  0.0,  0,  1),
    ],
    [
        (-15,  -4, -152, -1.5,  1,  1),
        (-20,   4,  174, -3.0,  1,  1),
        ( -2, -18, -104,  1.0,  0, -1),
        ( 19, -16,  -32,  3.0, -1, -1),
        ( 18, -22,  -52,  2.0, -1, -1),
        (  9,  11,  -30,  0.0,  0,  1),
    ],
    [
        (  8, -20,  -76,  1.0, -1, -1),
        ( 12, -26,  -62,  2.0, -2, -1),
        ( -4, -20, -118, -1.0,  1,  1),
        (-14, -10, -144, -2.5,  2,  1),
        (-16,   4,  168, -2.0,  2,  1),
        (  9,  11,  -30,  0.0,  0,  1),
    ],
]


def dir_kind(work_d):
    if work_d in (6, 7):
        return 'side'
    if work_d == 0:
        return 'front'
    return 'back'


def graft_walk_legs(clean_upper, walk_frame):
    """Combine clean armless + empty-scabbard upper torso with animated walk lower legs/cloak.

    Guarantees ZERO stray swinging walk arm on the sword side and continuous grounded boots!
    """
    out = walk_frame.copy()
    # Keep animated legs & swaying lower cloak bottom (y >= 98), replace upper body completely
    # Track vertical walk bob of the original walk frame's hair top relative to idle col 0 (y=50)
    ys_w = np.where(walk_frame[:, :, 3] > 128)[0]
    w_top = int(ys_w.min()) if len(ys_w) else 50
    dy = max(-2, min(2, w_top - 50))

    # Wipe upper region above waist/legs (y < 100) so NO swinging walk arm survives
    out[:99, :] = 0
    # Composite shifted clean upper torso (rows 0..99) over the animated lower body
    upper_crop = clean_upper[:101, :]
    for y in range(101):
        ty = y + dy
        if 0 <= ty < 101:
            m = upper_crop[y, :, 3] > 0
            out[ty, m] = upper_crop[y, m]
    # Bridge any single-row waist crack between ty=99..102 using dark tunic/cloak from walk_frame
    for y in range(96, 103):
        prev_ok = out[y - 1, :, 3] > 128
        next_ok = out[y + 1, :, 3] > 128
        cur_bad = out[y, :, 3] < 20
        gap = prev_ok & next_ok & cur_bad
        if gap.any():
            out[y, gap] = out[y - 1, gap]
    out[118:] = 0
    return out, dy


def render_glint_for_mode(mode, work_d, hx, hy, blade_deg, blade_len):
    if mode is None:
        return None
    if mode == 'mouth':
        if work_d == 0:
            return (49, 73, 5.0)
        if work_d in (6, 7):
            return (54, 73, 5.0)
        return (70, 74, 5.0)
    if mode == 'hilt':
        if work_d == 0:
            return (46, 67, 4.8)
        if work_d in (6, 7):
            return (52, 67, 4.8)
        return (74, 68, 4.8)
    # 'tip'
    a = math.radians(blade_deg)
    return (hx + math.cos(a) * (blade_len - 2.0), hy + math.sin(a) * (blade_len - 2.0), 6.0)


def main():
    walk = np.array(Image.open(KAEL_WALK).convert("RGBA"))
    sword_sheet = np.zeros((32 * CELL, 8 * CELL, 4), np.uint8)
    diag = np.zeros((24 * CELL, 6 * CELL, 4), np.uint8)

    # 1. Pre-audit: clean armless + empty-scabbard templates
    erased_tiles = []
    for d in (0, 7, 6, 5, 4, 3):
        b_full, wd, mir = make_base_torso(walk, d, empty_scabbard=False, remove_arm=True)
        b_empty, _, _ = make_base_torso(walk, d, empty_scabbard=True, remove_arm=True)
        raw = walk[d * CELL:(d + 1) * CELL, :CELL]
        erased_tiles.append((f"d{d} raw/full/empty", raw, b_full[:, ::-1] if mir else b_full, b_empty[:, ::-1] if mir else b_empty))

    er_img = Image.new("RGBA", (3 * 56 * 4, len(erased_tiles) * (68 * 4 + 18)), (28, 32, 42, 255))
    dr = ImageDraw.Draw(er_img)
    for i, (lbl, c0, c1, c2) in enumerate(erased_tiles):
        oy = i * (68 * 4 + 18)
        dr.text((6, oy + 2), lbl, fill=(255, 224, 130, 255))
        for j, im in enumerate((c0, c1, c2)):
            crop = Image.fromarray(im[52:120, 36:92]).resize((56 * 4, 68 * 4), Image.NEAREST)
            er_img.alpha_composite(crop, (j * 56 * 4, oy + 16))
    er_path = AUDIT_DIR / "kael_erased_audit.png"
    er_img.save(er_path)
    print(f"Saved {er_path}")

    # 2. Build kael_sword.png (8 cols x 32 rows)
    walk_cols = [0, 1, 3, 4, 6, 7, 9, 10]
    for d8 in range(8):
        body_full, work_d, mir = make_base_torso(walk, d8, empty_scabbard=False, remove_arm=True)
        body_empty, _, _ = make_base_torso(walk, d8, empty_scabbard=True, remove_arm=True)
        kind = dir_kind(work_d)
        draw_tbl = {'side': SIDE_DRAW, 'front': FRONT_DRAW, 'back': BACK_DRAW}[kind]
        sheathe_tbl = {'side': SIDE_SHEATHE, 'front': FRONT_SHEATHE, 'back': BACK_SHEATHE}[kind]
        idle_pose = ARMED_IDLE_POSE[kind]
        blade_len = 36.0 if work_d == 6 else 33.5

        # Rows 0..7: DRAW (8 frames)
        for f, spec in enumerate(draw_tbl):
            hdx, hdy, bdeg, lean, bob, bend, empty_sc, sh_sw, exp, sw_bh, arm_bh, gmode = spec
            base = body_empty if empty_sc else body_full
            gl = None
            frame, (sx, sy, hx, hy) = render_ik_pose(
                base, work_d, hdx, hdy, bdeg, lean, bob, bend,
                show_sword=sh_sw, exposed=exp, sword_behind=sw_bh, arm_behind=arm_bh, blade_len=blade_len,
            )
            gl = render_glint_for_mode(gmode, work_d, hx, hy, bdeg, blade_len)
            if gl is not None:
                over(frame, draw_glint(max(8, min(CELL - 8, gl[0])), max(8, min(CELL - 8, gl[1])), gl[2]))
            sword_sheet[d8 * CELL:(d8 + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

        # Rows 8..15: SHEATHE (8 frames)
        for f, spec in enumerate(sheathe_tbl):
            hdx, hdy, bdeg, lean, bob, bend, empty_sc, sh_sw, exp, sw_bh, arm_bh, gmode = spec
            base = body_empty if empty_sc else body_full
            frame, (sx, sy, hx, hy) = render_ik_pose(
                base, work_d, hdx, hdy, bdeg, lean, bob, bend,
                show_sword=sh_sw, exposed=exp, sword_behind=sw_bh, arm_behind=arm_bh, blade_len=blade_len,
            )
            gl = render_glint_for_mode(gmode, work_d, hx, hy, bdeg, blade_len)
            if gl is not None:
                over(frame, draw_glint(max(8, min(CELL - 8, gl[0])), max(8, min(CELL - 8, gl[1])), gl[2]))
            r = 8 + d8
            sword_sheet[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

        # Rows 16..23: ARMED IDLE (8 frames gentle breathing)
        bob_seq = (0, 0, -1, -1, 0, 0, 0, 0)
        ang_seq = (0, 1, 2, 1, 0, -1, -2, -1)
        for f in range(8):
            hdx, hdy, bdeg, lean, bob, bend = idle_pose
            frame, _ = render_ik_pose(
                body_empty, work_d, hdx, hdy + bob_seq[f], bdeg + ang_seq[f], lean, bob + bob_seq[f], bend,
                show_sword=True, exposed=1.0, sword_behind=False, arm_behind=False, blade_len=blade_len,
            )
            r = 16 + d8
            sword_sheet[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

        # Rows 24..31: ARMED WALK (8 stride frames, clean torso grafted onto animated legs!)
        walk_row = (8 + d8) * CELL
        sway_hdx = (0, 1, 1, 0, 0, -1, -1, 0)
        sway_ang = (0, 2, 4, 2, 0, -2, -4, -2)
        for f, wc in enumerate(walk_cols):
            wf = walk[walk_row:walk_row + CELL, wc * CELL:(wc + 1) * CELL]
            if mir:
                wf = wf[:, ::-1]
            grafted, dy = graft_walk_legs(body_empty, wf)
            hdx, hdy, bdeg, lean, bob, bend = idle_pose
            frame, _ = render_ik_pose(
                grafted, work_d, hdx + sway_hdx[f], hdy + dy, bdeg + sway_ang[f],
                lean + (0.6 if kind == 'side' else 0.0), 0, bend,
                show_sword=True, exposed=1.0, sword_behind=False, arm_behind=False, blade_len=blade_len,
            )
            r = 24 + d8
            sword_sheet[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

        # 3. Rebuild kael_diag.png SLASH combos (clean armless + empty-scabbard torso!)
        combo_tbl = {'side': SIDE_COMBOS, 'front': FRONT_COMBOS, 'back': BACK_COMBOS}[kind]
        slash_blade_len = 37.0 if work_d == 6 else 34.0
        for combo_idx in range(3):
            r = d8 * 3 + combo_idx
            for f in range(6):
                hdx, hdy, bdeg, lean, bob, bend = combo_tbl[combo_idx][f]
                prev_deg = combo_tbl[combo_idx][max(0, f - 1)][2]
                # Pre-compute tip position for exact slash arc alignment
                sx0, sy0 = (62.0, 80.0) if work_d in (6, 7) else ((51.0, 79.0) if work_d == 0 else (73.0, 79.0))
                k_sh = min(1.0, max(0.0, (112.0 - sy0) / 50.0))
                sx_e = sx0 + lean * k_sh
                sy_e = sy0 + bob * min(1.0, max(0.0, (112.0 - sy0) / 40.0))
                hx_e, hy_e = sx_e + hdx, sy_e + hdy
                arc = None
                if f in (2, 3, 4):
                    br = math.radians(bdeg)
                    tx = hx_e + math.cos(br) * (slash_blade_len - 2.0)
                    ty = hy_e + math.sin(br) * (slash_blade_len - 2.0)
                    t_deg = math.degrees(math.atan2(ty - sy_e, tx - sx_e))
                    t_r = max(32.0, min(54.0, math.hypot(tx - sx_e, ty - sy_e)))
                    if f == 2:
                        arc = draw_arc((sx_e, sy_e), prev_deg, t_deg, t_r, 10.0, combo_idx, fade=0.95)
                    elif f == 3:
                        a0 = combo_tbl[combo_idx][1][2] * 0.25 + combo_tbl[combo_idx][2][2] * 0.75
                        arc = draw_arc((sx_e, sy_e), a0, t_deg, t_r, 11.5, combo_idx, fade=1.0)
                    else:
                        arc = draw_arc((sx_e, sy_e), combo_tbl[combo_idx][2][2], t_deg, t_r, 5.5, combo_idx, fade=0.45)

                gl = render_glint_for_mode('tip', work_d, hx_e, hy_e, bdeg, 32.0) if f == 1 else None
                frame, _ = render_ik_pose(
                    body_empty, work_d, hdx, hdy, bdeg, lean, bob, bend,
                    show_sword=True, exposed=1.0, sword_behind=False, arm_behind=False,
                    glint=gl, arc=arc, blade_len=slash_blade_len,
                )
                diag[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

    Image.fromarray(sword_sheet).save(OUT_SWORD)
    print(f"Saved {OUT_SWORD} ({sword_sheet.shape[1]}x{sword_sheet.shape[0]})")

    Image.fromarray(diag).save(OUT_DIAG)
    print(f"Saved {OUT_DIAG} ({diag.shape[1]}x{diag.shape[0]})")

    # Update kael_actions.png rows 1, 2, 3 (E combos) preserving rows 0, 4, 5
    act = np.array(Image.open(OUT_ACT).convert("RGBA"))
    for combo_idx in range(3):
        src_r = 6 * 3 + combo_idx
        act[(combo_idx + 1) * CELL:(combo_idx + 2) * CELL, :] = diag[src_r * CELL:(src_r + 1) * CELL, :]
    Image.fromarray(act).save(OUT_ACT)
    print(f"Updated {OUT_ACT} rows 1..3 ({act.shape[1]}x{act.shape[0]})")

    # Structural audit
    for name, arr in (("kael_sword", sword_sheet), ("kael_diag", diag)):
        pink = int(((arr[..., 0] > 180) & (arr[..., 1] < 90) & (arr[..., 2] > 170) & (arr[..., 3] > 20)).sum())
        rows = arr.shape[0] // CELL
        cols = arr.shape[1] // CELL
        cracks = 0
        for r in range(rows):
            for c in range(cols):
                a = arr[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL, 3] > 20
                ys = np.where(a.any(axis=1))[0]
                if len(ys) > 1:
                    inner = a[ys[0]:ys[-1] + 1].any(axis=1)
                    cracks += int((~inner).sum())
        print(f"Audit {name}: pink={pink}, empty_row_cracks={cracks}")

    # Visual audit sheets
    dir_names = ['S(0)', 'SW(1)', 'W(2)', 'NW(3)', 'N(4)', 'NE(5)', 'E(6)', 'SE(7)']

    # Draw & Sheathe audit across S, E, SE, N, NE, W
    sw_rows = [(0, 'DRAW S(0)'), (6, 'DRAW E(6)'), (7, 'DRAW SE(7)'), (4, 'DRAW N(4)'), (5, 'DRAW NE(5)'), (2, 'DRAW W(2)'),
               (8, 'SHEATHE S(0)'), (14, 'SHEATHE E(6)'), (12, 'SHEATHE N(4)'),
               (24 + 0, 'WALK S(0)'), (24 + 6, 'WALK E(6)'), (24 + 4, 'WALK N(4)')]
    img_sw = Image.new("RGBA", (8 * CELL, len(sw_rows) * (CELL + 18)), (22, 26, 34, 255))
    ds = ImageDraw.Draw(img_sw)
    for i, (r, lbl) in enumerate(sw_rows):
        ds.text((6, i * (CELL + 18) + 2), lbl, fill=(255, 224, 136, 255))
        img_sw.alpha_composite(Image.fromarray(sword_sheet[r * CELL:(r + 1) * CELL]), (0, i * (CELL + 18) + 16))
    img_sw.save(AUDIT_DIR / "kael_sword_audit.png")
    print(f"Saved {AUDIT_DIR / 'kael_sword_audit.png'}")

    # Fixed Slash audit (all 8 dirs C1 + E C2/C3)
    sl_rows = [(d * 3, f"SLASH {dir_names[d]} C1") for d in range(8)]
    sl_rows += [(6 * 3 + 1, "SLASH E(6) C2 CYAN"), (6 * 3 + 2, "SLASH E(6) C3 EMBER")]
    img_sl = Image.new("RGBA", (6 * CELL, len(sl_rows) * (CELL + 18)), (22, 26, 34, 255))
    dsl = ImageDraw.Draw(img_sl)
    for i, (r, lbl) in enumerate(sl_rows):
        dsl.text((6, i * (CELL + 18) + 2), lbl, fill=(255, 224, 136, 255))
        img_sl.alpha_composite(Image.fromarray(diag[r * CELL:(r + 1) * CELL]), (0, i * (CELL + 18) + 16))
    img_sl.save(AUDIT_DIR / "kael_slash_audit_v3.png")
    print(f"Saved {AUDIT_DIR / 'kael_slash_audit_v3.png'}")


if __name__ == "__main__":
    main()
