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
INK = np.array([28, 17, 17, 255], np.uint8)
# Matched directly to anim8/kael.png: warm dark brown sleeve + beige linen band + dark leather bracer
LEATHER_UP = [np.array(c, np.uint8) for c in ([102, 66, 46, 255], [76, 47, 33, 255], [50, 30, 22, 255])]
LEATHER_LO = [np.array(c, np.uint8) for c in ([122, 78, 52, 255], [88, 54, 37, 255], [56, 33, 24, 255])]
GLOVE_PAL = [np.array(c, np.uint8) for c in ([98, 62, 42, 255], [68, 41, 29, 255], [44, 26, 20, 255])]
LINEN_WRAP = [np.array(c, np.uint8) for c in ([194, 166, 128, 255], [156, 128, 94, 255], [108, 86, 62, 255])]
SKIN = [np.array(c, np.uint8) for c in ([232, 176, 130, 255], [198, 138, 96, 255], [142, 86, 56, 255])]
# Weathered iron/steel crossguard & pommel with warm antique bronze rim (matches sword on Kael's back!)
GUARD_PAL = [np.array(c, np.uint8) for c in ([204, 206, 214, 255], [138, 136, 146, 255], [84, 80, 90, 255])]
BLADE_HI = np.array([246, 251, 255, 255], np.uint8)
BLADE_MID = np.array([186, 202, 224, 255], np.uint8)
BLADE_SH = np.array([118, 132, 158, 255], np.uint8)
BLADE_FULLER = np.array([92, 102, 124, 255], np.uint8)
GRIP_HI = np.array([138, 84, 52, 255], np.uint8)
GRIP_LO = np.array([86, 48, 30, 255], np.uint8)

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
        def is_blue_steel(px):
            r, g, b = int(px[0]), int(px[1]), int(px[2])
            return px[3] > 128 and (is_grey_metal(px) or (b >= r + 6 and max(r, g, b) >= 110))

        for y in range(58, 78):
            for x in range(66, 85):
                px = out[y, x]
                if px[3] < 20:
                    continue
                if is_blue_steel(px) and (y <= 74 or (y == 77 and x >= 70)):
                    # Erase stray steel crossguard glint pixels (including ones sticking into right hair edge)
                    out[y, x] = 0
                    continue
                # Keep head hair on left (x <= 70 for y <= 69)
                if x <= 70 and y <= 69 and not is_blue_steel(px):
                    continue
                # Keep green cloak and scabbard below y >= 74, x <= 74
                if y >= 74 and x <= 73 and not is_blue_steel(px):
                    continue
                # Erase pommel, grip, crossguard, shoulder spike, and blue speck completely
                if x >= 71 or is_blue_steel(px) or (y <= 73 and x >= 68):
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
        # Repair tiny hair notch if crossguard pixel at (68..70, 68..69) left a hole inside hair edge
        for y in (68, 69):
            for x in (68, 69, 70):
                if out[y, x, 3] == 0 and out[y, x - 1, 3] > 128 and not is_blue_steel(out[y, x - 1]):
                    if x <= 69 and work_d == 4 or x <= 68 and work_d == 5:
                        out[y, x] = np.array([56, 36, 26, 255], np.uint8)
        # Scrub any tiny isolated pixel above shoulder y=58..73, x=69..85
        for y in range(58, 74):
            for x in range(70, 85):
                if out[y, x, 3] > 0 and (is_blue_steel(out[y, x]) or x >= 71):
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
        for y in range(74, 81):
            for x in range(72, 83):
                if y == 74 and x in (72, 73) and not is_olive(out[y, x]):
                    out[y, x] = CLOAK_PAL[2]
                elif y in (77, 78) and x >= 74:
                    out[y, x] = 0
                elif y in (79, 80) and x >= 75:
                    out[y, x] = 0
        for y in range(79, 102):
            cloak_edge = int(round(73.0 + max(0.0, (y - 80) * 0.10)))
            for x in range(72, 83):
                if y <= 81 and x <= 74 and is_olive(out[y, x]):
                    continue
                if x <= cloak_edge:
                    if out[y, x, 3] > 0:
                        out[y, x] = CLOAK_PAL[2 if x >= cloak_edge - 1 else 1]
                else:
                    # Erase protruding hanging arm/sleeve/hand past cloak silhouette completely!
                    out[y, x] = 0
        clean_outer_ink(out, (73, 103, 70, 84))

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


def extract_shoulder_drape(sheared, sx, sy, work_d):
    """Preserve Kael's crisp steel pauldron (E/SE) or olive cloak edge (S/N/NE) over the shoulder socket."""
    cap = np.zeros((CELL, CELL, 4), np.uint8)
    sh_y, sh_x = int(round(sy)), int(round(sx))
    if work_d in (6, 7):
        y0, y1 = max(0, sh_y - 6), min(CELL, sh_y + 2)
        x0, x1 = max(0, sh_x - 6), min(CELL, sh_x + 7)
        patch = sheared[y0:y1, x0:x1]
        mask = is_grey_metal(patch) | is_olive(patch)
        cap[y0:y1, x0:x1][mask] = patch[mask]
        return cap
    if work_d in (4, 5):  # back N/NE: olive cloak drapes naturally over top of right shoulder
        y0, y1 = max(0, sh_y - 5), min(CELL, sh_y + 2)
        x0, x1 = max(0, sh_x - 4), min(CELL, sh_x + 3)
        patch = sheared[y0:y1, x0:x1]
        mask = is_olive(patch)
        cap[y0:y1, x0:x1][mask] = patch[mask]
        return cap
    if work_d == 0:  # front S: olive cloak edge drapes over right shoulder socket
        y0, y1 = max(0, sh_y - 5), min(CELL, sh_y + 2)
        x0, x1 = max(0, sh_x - 3), min(CELL, sh_x + 4)
        patch = sheared[y0:y1, x0:x1]
        mask = is_olive(patch)
        cap[y0:y1, x0:x1][mask] = patch[mask]
        return cap
    return None


def _seg_sdf(a, b, r0, r1):
    vx, vy = b[0] - a[0], b[1] - a[1]
    len2 = max(1e-6, vx * vx + vy * vy)
    t = np.clip(((X_GRID - a[0]) * vx + (Y_GRID - a[1]) * vy) / len2, 0.0, 1.0)
    px = X_GRID - (a[0] + vx * t)
    py = Y_GRID - (a[1] + vy * t)
    r = r0 + (r1 - r0) * t
    return np.hypot(px, py) - r, t, px, py, r


def draw_unified_arm(sx, sy, ex, ey, hx, hy, is_back=False):
    """Draw Kael's arm as ONE seamless organic pixel silhouette (no mechanical elbow ink ring).

    Layers along normalized arm progress:
      - Upper sleeve (dark brown cloth tucked into shoulder/cloak shadow)
      - Subtle linen bicep/elbow wrap (front/side views matching anim8/kael.png)
      - Dark leather forearm bracer tapering cleanly to the wrist
      - Only a tiny soft crease pixel at the inner elbow crook (never a hard ink cut line!)
    """
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    d_up, t_up, px_u, py_u, r_u = _seg_sdf((sx, sy), (ex, ey), 2.55, 2.20)
    d_lo, t_lo, px_l, py_l, r_l = _seg_sdf((ex, ey), (hx, hy), 2.25, 1.85)
    d_el = np.hypot(X_GRID - ex, Y_GRID - ey) - 2.15

    m_up = d_up <= 0.0
    m_lo = d_lo <= 0.0
    m_el = d_el <= 0.0
    m = m_up | m_lo | m_el

    # Choose local normal/lighting coordinates from whichever bone is closer
    use_lo = (d_lo < d_up)
    px = np.where(use_lo, px_l, px_u)
    py = np.where(use_lo, py_l, py_u)
    rr = np.maximum(0.6, np.where(use_lo, r_l, r_u))
    # Consistent top-left key light matching anim8/kael.png
    shade = (px * -0.45 + py * -0.85) / rr

    # Normalized position from shoulder (0.0) -> elbow (0.48) -> wrist (1.0)
    t_arm = np.where(use_lo, 0.48 + 0.52 * t_lo, 0.48 * t_up)

    # Darken slightly under cloak/pauldron shoulder overhang for natural grounding
    sh_ao = t_arm < 0.16

    if is_back:
        # Back view shows warm dark brown sleeve -> subtle leather wrist strap (no shiny grey steel!)
        is_strap = (t_arm >= 0.40) & (t_arm <= 0.50)
        is_bracer = t_arm > 0.50
        is_cuff_hi = t_arm >= 0.85
        for sub, pal in (
            (m & ~is_bracer & ~is_strap, LEATHER_UP),
            (m & is_strap, LINEN_WRAP),
            (m & is_bracer & ~is_cuff_hi, LEATHER_LO),
            (m & is_cuff_hi, GLOVE_PAL),
        ):
            layer[sub & (shade > 0.34)] = pal[0]
            layer[sub & (shade <= 0.34) & (shade > -0.32)] = pal[1]
            layer[sub & (shade <= -0.32)] = pal[2]
    else:
        # Front/Side view matches anim8/kael.png E(6)/S(0) exact sleeve anatomy:
        # dark sleeve -> narrow cream linen wrap above elbow -> dark leather bracer -> glove cuff
        is_linen = (t_arm >= 0.30) & (t_arm <= 0.43)
        is_bracer = t_arm > 0.43
        is_wrist = t_arm >= 0.85
        for sub, pal in (
            (m & ~is_bracer & ~is_linen, LEATHER_UP),
            (m & is_linen, LINEN_WRAP),
            (m & is_bracer & ~is_wrist, LEATHER_LO),
            (m & is_wrist, GLOVE_PAL),
        ):
            layer[sub & (shade > 0.34)] = pal[0]
            layer[sub & (shade <= 0.34) & (shade > -0.32)] = pal[1]
            layer[sub & (shade <= -0.32)] = pal[2]

    # Ambient occlusion under cloak/pauldron shoulder edge
    layer[m & sh_ao] = LEATHER_UP[2]

    draw_outline(layer)
    return layer


def draw_fist(hx, hy, blade_deg, is_back=False):
    """Tight fingerless leather-gloved fist wrapping snugly around Kael's sword grip."""
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    a = math.radians(blade_deg)
    ux, uy = math.cos(a), math.sin(a)
    px, py = X_GRID - hx, Y_GRID - hy
    f = px * ux + py * uy   # along hilt (- back to pommel, + toward crossguard)
    n = -px * uy + py * ux  # across grip

    # Compact clenched hand (smaller & more realistic than old floating peach oval!)
    m = (np.abs(f) <= 2.35) & (np.abs(n) <= 2.25) & (np.hypot(f * 0.92, n * 0.96) <= 2.65)
    # Dark brown leather glove cuff/back of hand
    layer[m] = GLOVE_PAL[1]
    layer[m & (n < -0.55)] = GLOVE_PAL[0]
    layer[m & (n > 0.85)] = GLOVE_PAL[2]

    # Exposed warm-skin curled fingers/knuckles (authentic fingerless adventurer glove!)
    if is_back:
        # From behind we mostly see leather back-of-hand + subtle curled fingertips/thumb ridge
        knuck = m & (f >= 0.35) & (f <= 2.0) & (n >= -0.8) & (n <= 1.5)
        layer[knuck] = SKIN[2]
        layer[knuck & (f >= 0.9) & (n < 0.6)] = SKIN[1]
        # Finger divider shadow tick
        div = m & (np.abs(f - 0.1) < 0.35) & (n > -0.3)
        layer[div] = GLOVE_PAL[2]
    else:
        fingers = m & (f >= -1.4) & (f <= 1.9) & (n >= -1.5) & (n <= 0.7)
        layer[fingers] = SKIN[1]
        layer[fingers & (n < -0.45)] = SKIN[0]
        layer[fingers & ((np.abs(f + 0.5) < 0.32) | (np.abs(f - 0.7) < 0.32))] = SKIN[2]
        # Thumb bracing just behind the crossguard
        thumb = m & (f >= 1.1) & (f <= 2.2) & (n >= 0.4)
        layer[thumb] = SKIN[1]

    draw_outline(layer)
    return layer


def draw_sword(hx, hy, blade_deg, length=36.0, exposed=1.0):
    """Draw Kael's longsword matching the iron guard, pommel & leather grip on his back scabbard."""
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    a = math.radians(blade_deg)
    ux, uy = math.cos(a), math.sin(a)
    px, py = X_GRID - hx, Y_GRID - hy
    f = px * ux + py * uy
    s = -px * uy + py * ux

    # Octagonal weathered-iron pommel
    pom = (f >= -8.2) & (f <= -5.6) & (np.abs(s) <= 2.0) & ((np.abs(s) + np.maximum(0.0, -6.5 - f) * 0.9) <= 2.3)
    layer[pom] = GUARD_PAL[1]
    layer[pom & (s < -0.2)] = GUARD_PAL[0]
    layer[pom & (s > 0.9)] = GUARD_PAL[2]

    # Dark wrapped leather hilt
    grip = (f > -5.6) & (f <= 3.0) & (np.abs(s) <= 1.45)
    wrap = (np.floor(f * 0.9).astype(int) % 2) == 0
    layer[grip & wrap] = GRIP_HI
    layer[grip & ~wrap] = GRIP_LO

    # Weathered iron crossguard with slightly tapered quillons (matching anim8/kael.png back sword!)
    guard_half = 5.8 - np.maximum(0.0, (f - 4.0) * 1.1)
    guard = (f >= 2.7) & (f <= 5.0) & (np.abs(s) <= guard_half)
    layer[guard] = GUARD_PAL[1]
    layer[guard & (s < -0.9)] = GUARD_PAL[0]
    layer[guard & ((f < 3.4) | (s > 1.8))] = GUARD_PAL[2]

    # Tapered double-edged steel blade with crisp central ridge/fuller
    vis_len = 5.0 + (length - 5.0) * max(0.0, min(1.0, exposed))
    if exposed > 0.03:
        base_w = 2.45 - 0.35 * np.clip((f - 5.0) / max(1.0, length - 12.0), 0.0, 1.0)
        tip_taper = (length - f) * 0.36
        if exposed < 0.99:
            blade = (f > 5.0) & (f <= vis_len) & (np.abs(s) <= base_w)
        else:
            blade = (f > 5.0) & (f <= length) & (np.abs(s) <= np.minimum(base_w, tip_taper))
        layer[blade] = BLADE_MID
        layer[blade & (s < -0.55)] = BLADE_HI
        layer[blade & (s > 0.95)] = BLADE_SH
        # Crisp fuller groove running ~62% up the blade
        fuller = blade & (f > 6.8) & (f < min(vis_len - 3.5, length * 0.66)) & (np.abs(s) <= 0.42)
        layer[fuller] = BLADE_FULLER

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


def shoulder_origin(work_d):
    if work_d in (6, 7):
        return 61.0, 80.5
    if work_d == 5:
        return 71.0, 81.5
    if work_d == 0:
        return 49.5, 80.5
    return 71.0, 81.5  # N (4)


def render_ik_pose(body, work_d, hdx, hdy, blade_deg, lean, bob, bend,
                   show_sword=True, exposed=1.0, sword_behind=False,
                   arm_behind=False, glint=None, arc=None, blade_len=32.5, reach=None):
    """Render one anatomically grounded, seamless 2-bone IK arm pose."""
    sx0, sy0 = shoulder_origin(work_d)

    sheared = shear_and_bob(body, lean, bob)
    k_sh = min(1.0, max(0.0, (112.0 - sy0) / 50.0))
    sx = sx0 + lean * k_sh
    sy = sy0 + bob * min(1.0, max(0.0, (112.0 - sy0) / 40.0))
    hx, hy = sx + hdx, sy + hdy

    # Proportional bone lengths matching anim8/kael.png (~15px total arm when relaxed).
    # Automatically scale both segments evenly on extended overhead draws & wide slashes.
    if reach is None:
        dist = math.hypot(hdx, hdy)
        reach = 1.0 if dist <= 14.6 else min(1.24, dist / 14.6)
    l1 = 7.4 * reach
    l2 = 7.6 * reach
    ex, ey = solve_ik(sx, sy, hx, hy, l1, l2, bend)

    is_back = work_d in (4, 5)
    arm = draw_unified_arm(sx, sy, ex, ey, hx, hy, is_back=is_back)
    fist = draw_fist(hx, hy, blade_deg, is_back=(work_d in (4, 5, 6, 7)))
    blade = draw_sword(hx, hy, blade_deg, length=blade_len, exposed=exposed) if show_sword else None

    canvas = np.zeros((CELL, CELL, 4), np.uint8)
    if arm_behind:
        if arc is not None:
            over(canvas, arc)
        if blade is not None:
            over(canvas, blade)
        over(canvas, arm)
        over(canvas, fist)
        over(canvas, sheared)
    else:
        over(canvas, sheared)
        if arc is not None:
            over(canvas, arc)
        if sword_behind and blade is not None:
            over(canvas, blade)
        over(canvas, arm)
        if not sword_behind and blade is not None:
            over(canvas, blade)
        over(canvas, fist)

    # Re-stamp steel pauldron (E/SE) or olive cloak shoulder drape (S/N/NE) over socket
    drape = extract_shoulder_drape(sheared, sx, sy, work_d)
    if drape is not None:
        over(canvas, drape)

    if glint is not None:
        gx, gy, gr = glint
        over(canvas, draw_glint(max(8, min(CELL - 8, gx)), max(8, min(CELL - 8, gy)), gr))

    return canvas, (sx, sy, hx, hy)


# ==============================================================================
# DRAW (8 frames, ~0.52s) & SHEATHE (8 frames, ~0.50s) CHOREOGRAPHY
# Tuple: (hdx, hdy, blade_deg, lean, bob, bend, empty_scab, show_sword, exposed, sword_behind, arm_behind, glint_mode)
# Proportional reach: shorter natural arm lengths (l1=7.8, l2=8.0, slightly extended up to ~1.22x on overhead pull)
# ==============================================================================
SIDE_DRAW = [
    (  0,  13,  90,  0.0,  0,  1, False, False, 0.00, False, False, None),      # 0: hand relaxed at side
    ( -4,   1,  45, -1.0,  0,  1, False, False, 0.00, False, False, None),      # 1: hand rises beside shoulder
    ( -9, -12, 128, -1.5, -1, -1, False, False, 0.00, True,  False, None),      # 2: hand reaches behind shoulder to hilt
    (-10, -15, -124,-1.0, -1, -1, True,  True,  0.34, True,  False, 'mouth'),   # 3: pull starts — steel leaves scabbard!
    ( -6, -18, -108,-0.5, -2, -1, True,  True,  0.76, True,  False, None),      # 4: blade 3/4 clear upward
    (  3, -15,  -62,  0.8, -1, -1, True,  True,  1.00, False, False, 'tip'),    # 5: clears mouth with glint!
    (  7,   2,   -6,  1.0,  1,  1, True,  True,  1.00, False, False, None),     # 6: greatsword settles down naturally
    (  4,  13,   22,  0.2,  0,  1, True,  True,  1.00, False, False, None),     # 7: relaxed realistic low carry
]

SIDE_SHEATHE = [
    (  4,  13,   22,  0.2,  0,  1, True,  True,  1.00, False, False, None),
    (  7,   2,   -6,  0.8,  0,  1, True,  True,  1.00, False, False, None),
    (  2, -16,  -84,  0.0, -1, -1, True,  True,  1.00, False, False, 'tip'),
    ( -7, -18, -114, -0.5, -1, -1, True,  True,  0.72, True,  False, None),
    (-10, -15, -126, -1.0, -1, -1, True,  True,  0.30, True,  False, 'mouth'),
    ( -9, -12, -128, -1.5,  0, -1, False, False, 0.00, True,  False, 'hilt'),
    ( -4,   2,   45, -1.0,  0,  1, False, False, 0.00, False, False, None),
    (  0,  13,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),
]

# Front S(0): viewer-LEFT arm hangs naturally beside right hip, sword angled down-left (+158°, chest stays clear!)
FRONT_DRAW = [
    ( -2,  13,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),
    ( -6,   1,  -68, -0.5,  0,  1, False, False, 0.00, False, False, None),
    ( -7, -12, -128, -1.0, -1,  1, False, False, 0.00, True,  False, None),
    ( -9, -15, -128, -1.0, -1,  1, True,  True,  0.36, True,  False, 'mouth'),
    (-11, -17, -118, -0.5, -2,  1, True,  True,  0.78, True,  False, None),
    (-11, -10, -108,  0.0, -1,  1, True,  True,  1.00, False, False, 'tip'),
    ( -8,   4, -172,  0.3,  1,  1, True,  True,  1.00, False, False, None),
    ( -5,  13,  158,  0.0,  0,  1, True,  True,  1.00, False, False, None),
]

FRONT_SHEATHE = [
    ( -5,  13,  158,  0.0,  0,  1, True,  True,  1.00, False, False, None),
    ( -8,   4, -172,  0.3,  0,  1, True,  True,  1.00, False, False, None),
    (-11, -10, -108,  0.0, -1,  1, True,  True,  1.00, False, False, 'tip'),
    (-11, -17, -118, -0.5, -1,  1, True,  True,  0.70, True,  False, None),
    ( -9, -15, -128, -1.0, -1,  1, True,  True,  0.28, True,  False, 'mouth'),
    ( -7, -12, -128, -1.0,  0,  1, False, False, 0.00, True,  False, 'hilt'),
    ( -6,   1,  -68, -0.5,  0,  1, False, False, 0.00, False, False, None),
    ( -2,  13,   90,  0.0,  0,  1, False, False, 0.00, False, False, None),
]

# Back N(4)/NE(5)/NW(3): arm drops naturally from beneath olive cloak beside hip with sword weight angled down (+22°)
BACK_DRAW = [
    (  2,  13,   90,  0.0,  0, -1, False, False, 0.00, False, False, None),
    (  6,   1,  -50,  0.5,  0,  1, False, False, 0.00, False, False, None),
    (  5, -12,  -46,  0.5, -1, -1, False, False, 0.00, True,  False, None),
    (  7, -15,  -48,  0.5, -1, -1, True,  True,  0.36, True,  False, 'mouth'),
    ( 10, -17,  -54,  0.5, -2, -1, True,  True,  0.78, True,  False, None),
    ( 11,  -8,  -56,  0.0, -1, -1, True,  True,  1.00, False, False, 'tip'),
    (  8,   4,  -10,  0.0,  1, -1, True,  True,  1.00, False, False, None),
    (  4,  13,   22,  0.0,  0, -1, True,  True,  1.00, False, False, None),
]

BACK_SHEATHE = [
    (  4,  13,   22,  0.0,  0, -1, True,  True,  1.00, False, False, None),
    (  8,   4,  -10,  0.0,  0, -1, True,  True,  1.00, False, False, None),
    ( 11,  -8,  -56,  0.0, -1, -1, True,  True,  1.00, False, False, 'tip'),
    ( 10, -17,  -54,  0.5, -1, -1, True,  True,  0.70, True,  False, None),
    (  7, -15,  -48,  0.5, -1, -1, True,  True,  0.28, True,  False, 'mouth'),
    (  5, -12,  -46,  0.5,  0, -1, False, False, 0.00, True,  False, 'hilt'),
    (  6,   1,  -50,  0.5,  0,  1, False, False, 0.00, False, False, None),
    (  2,  13,   90,  0.0,  0, -1, False, False, 0.00, False, False, None),
]

# Armed idle relaxed low carry — natural hanging shoulder & blade weight matching real sword ergonomics!
ARMED_IDLE_POSE = {
    'side':  ( 4, 13,  22, 0.2, 0,  1),
    'front': (-5, 13, 158, 0.0, 0,  1),
    'back':  ( 4, 13,  22, 0.0, 0, -1),
}

# ==============================================================================
# SLASH COMBOS (6 frames × 3 combos × 8 dirs) — clean single-arm IK!
# ==============================================================================
SIDE_COMBOS = [
    # Combo 1: high-to-low golden cleave
    [
        ( -8,  -9, -126, -1.5,  0, -1),
        (-12, -14, -148, -3.0, -1, -1),
        ( 15,  -2,  -26,  3.8,  2,  1),
        ( 18,   7,   12,  4.8,  3,  1),
        ( 13,  14,   46,  2.8,  2,  1),
        (  4,  13,   22,  0.2,  0,  1),
    ],
    # Combo 2: low-to-high cyan backhand cut
    [
        ( -9,   8,  152, -1.5,  1,  1),
        (-12,  12,  168, -3.0,  2,  1),
        ( 15,   4,   18,  3.8,  1,  1),
        ( 18,  -8,  -20,  4.8,  0, -1),
        ( 12, -13,  -56,  2.8, -1, -1),
        (  4,  13,   22,  0.2,  0,  1),
    ],
    # Combo 3: heavy overhead amber slam
    [
        ( -5, -14, -112, -1.0, -1, -1),
        ( -8, -17, -134, -2.5, -2, -1),
        ( 16,  -5,  -12,  4.2,  2,  1),
        ( 18,  10,   30,  5.0,  3,  1),
        ( 13,  15,   56,  3.2,  2,  1),
        (  4,  13,   22,  0.2,  0,  1),
    ],
]

FRONT_COMBOS = [
    [
        (-11, -10, -138, -1.5,  0,  1),
        (-14, -14, -158, -2.8, -1,  1),
        (  2,   6,   48,  1.5,  2,  1),
        ( 14,  10,   18,  2.8,  3, -1),
        ( 14,  13,   34,  1.8,  2, -1),
        ( -5,  13,  158,  0.0,  0,  1),
    ],
    [
        ( 12,   8,   24,  1.5,  1, -1),
        ( 16,  10,   10,  2.8,  2, -1),
        (  0,   9,  124, -1.0,  2,  1),
        (-14,  -5, -148, -2.5,  0,  1),
        (-12, -12, -126, -1.5, -1,  1),
        ( -5,  13,  158,  0.0,  0,  1),
    ],
    [
        ( -7, -15, -108, -1.0, -1,  1),
        ( -8, -17, -124, -1.8, -2,  1),
        (  5,  -2,   54,  1.5,  2, -1),
        (  8,  11,   78,  2.0,  3, -1),
        (  7,  15,   92,  1.5,  2, -1),
        ( -5,  13,  158,  0.0,  0,  1),
    ],
]

BACK_COMBOS = [
    [
        ( 12, -10,  -56,  1.5,  0, -1),
        ( 14, -14,  -36,  2.5, -1, -1),
        (  0, -15, -108, -1.0,  1,  1),
        (-14,  -6, -158, -2.5,  2,  1),
        (-13,   6,  166, -1.5,  1,  1),
        (  4,  13,   22,  0.0,  0, -1),
    ],
    [
        (-12,  -4, -152, -1.5,  1,  1),
        (-15,   4,  174, -2.5,  1,  1),
        ( -2, -14, -104,  1.0,  0, -1),
        ( 14, -12,  -32,  2.5, -1, -1),
        ( 14, -15,  -52,  2.0, -1, -1),
        (  4,  13,   22,  0.0,  0, -1),
    ],
    [
        (  7, -15,  -76,  1.0, -1, -1),
        (  9, -17,  -62,  2.0, -2, -1),
        ( -4, -15, -118, -1.0,  1,  1),
        (-11,  -8, -144, -2.0,  2,  1),
        (-12,   4,  168, -1.5,  2,  1),
        (  4,  13,   22,  0.0,  0, -1),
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
    a = math.radians(blade_deg)
    if mode == 'mouth':
        return (hx + math.cos(a) * 8.0, hy + math.sin(a) * 8.0, 4.2)
    if mode == 'hilt':
        if work_d == 0:
            return (44, 65, 4.0)
        if work_d in (6, 7):
            return (51, 66, 4.0)
        return (75, 67, 4.0)
    # 'tip'
    return (hx + math.cos(a) * (blade_len - 2.0), hy + math.sin(a) * (blade_len - 2.0), 5.6)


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
        blade_len = 35.0 if work_d == 6 else 32.5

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
                sx0, sy0 = shoulder_origin(work_d)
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
