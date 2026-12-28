#!/usr/bin/env python3
"""Rebuild Kael's 8-direction x 3-combo sword slash sheets using a true 2-bone IK skeleton.

Outputs:
  - web3d/public/assets/hd2d/kael_diag.png    (768x3072, 6 cols x 24 rows: d8*3 + combo-1)
  - web3d/public/assets/hd2d/kael_actions.png (768x768, updates rows 1,2,3 from E (d8=6) combos; preserves rows 0,4,5)

Every frame keeps Kael's exact anim8/kael.png facing direction, proportions, olive cloak,
leather armor, steel pauldron, and grounded foot_y = 117 baseline with zero empty-row cracks.
"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "assets"
KAEL_WALK = ASSETS / "anim8" / "kael.png"
OUT_DIAG = ASSETS / "hd2d" / "kael_diag.png"
OUT_ACT = ASSETS / "hd2d" / "kael_actions.png"

CELL = 128
INK = np.array([34, 21, 21, 255], dtype=np.uint8)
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

ARC_COLORS = {
    0: ([255, 252, 214], [255, 218, 102], [208, 132, 36]),  # Combo 1: gold cleave
    1: ([246, 253, 255], [132, 218, 252], [58, 132, 204]),  # Combo 2: cyan backhand
    2: ([255, 244, 202], [255, 164, 64], [198, 72, 28]),    # Combo 3: ember overhead slam
}

# Canonical right-facing (facing +X) 6-frame kinematics per combo:
# (hand_dx, hand_dy, blade_deg, lean_px, bob_px, elbow_bend)
# Angle in screen coords: 0 = RIGHT (+X), 90 = DOWN (+Y), -90 = UP (-Y)
SIDE_COMBOS = [
    # Combo 1: high-to-low diagonal golden cleave
    [
        (-10, -10, -126, -1.5, 0, -1),
        (-16, -17, -150, -3.5, -1, -1),
        (19, -2, -26, 4.5, 2, 1),
        (24, 8, 12, 6.0, 3, 1),
        (17, 17, 46, 4.0, 2, 1),
        (11, 10, -24, 1.0, 0, 1),
    ],
    # Combo 2: low-to-high cyan reverse backhand cut
    [
        (-11, 9, 152, -1.5, 1, 1),
        (-16, 15, 168, -3.5, 2, 1),
        (20, 4, 18, 4.5, 1, 1),
        (24, -10, -20, 6.0, 0, -1),
        (15, -18, -56, 3.5, -1, -1),
        (12, 8, -20, 1.0, 0, 1),
    ],
    # Combo 3: heavy overhead amber slam
    [
        (-6, -18, -112, -1.0, -1, -1),
        (-10, -26, -134, -3.0, -2, -1),
        (20, -6, -12, 5.0, 2, 1),
        (24, 12, 30, 6.5, 4, 1),
        (16, 20, 56, 4.5, 3, 1),
        (11, 10, -18, 1.0, 0, 1),
    ],
]

# Front-facing (d8=0, S) sweeping horizontal/diagonal slashes across chest
FRONT_COMBOS = [
    [
        (-14, -12, -138, -2.0, 0, 1),
        (-19, -18, -158, -3.5, -1, 1),
        (2, 6, 48, 2.0, 2, 1),
        (18, 11, 18, 3.5, 3, -1),
        (19, 16, 34, 2.0, 2, -1),
        (12, 10, -32, 0.5, 0, -1),
    ],
    [
        (16, 8, 24, 2.0, 1, -1),
        (21, 12, 10, 3.5, 2, -1),
        (0, 10, 124, -1.0, 2, 1),
        (-18, -6, -148, -3.0, 0, 1),
        (-16, -16, -126, -2.0, -1, 1),
        (11, 10, -28, 0.5, 0, -1),
    ],
    [
        (-8, -20, -108, -1.0, -1, 1),
        (-10, -26, -124, -2.0, -2, 1),
        (6, -2, 54, 1.5, 2, -1),
        (10, 14, 78, 2.5, 3, -1),
        (8, 19, 92, 1.5, 3, -1),
        (11, 10, -24, 0.5, 0, -1),
    ],
]

# Back-facing (d8=4, N) clear arcs sweeping above/around head & shoulders
BACK_COMBOS = [
    [
        (15, -14, -56, 1.5, 0, -1),
        (19, -20, -36, 3.0, -1, -1),
        (0, -21, -108, -1.0, 1, 1),
        (-19, -8, -158, -3.0, 2, 1),
        (-18, 6, 166, -2.0, 1, 1),
        (12, -8, -38, 0.5, 0, -1),
    ],
    [
        (-15, -4, -152, -1.5, 1, 1),
        (-20, 4, 174, -3.0, 1, 1),
        (-2, -18, -104, 1.0, 0, -1),
        (19, -16, -32, 3.0, -1, -1),
        (18, -22, -52, 2.0, -1, -1),
        (12, -8, -38, 0.5, 0, -1),
    ],
    [
        (8, -20, -76, 1.0, -1, -1),
        (12, -26, -62, 2.0, -2, -1),
        (-4, -20, -118, -1.0, 1, 1),
        (-14, -10, -144, -2.5, 2, 1),
        (-16, 4, 168, -2.0, 2, 1),
        (11, -8, -36, 0.5, 0, -1),
    ],
]

Y_GRID, X_GRID = np.mgrid[:CELL, :CELL] + 0.5


def solve_ik(sx, sy, wx, wy, l1, l2, bend):
    dx, dy = wx - sx, wy - sy
    raw = math.hypot(dx, dy) or 1e-4
    d = min(l1 + l2 - 0.15, max(abs(l1 - l2) + 0.15, raw))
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
    edge = (up | dn | lt | rt) & ~a
    layer[edge] = INK


def over(dst, src):
    m = src[..., 3] > 0
    dst[m] = src[m]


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
    # Subtle knuckle ridges crossing hilt
    layer[m & ((np.abs(f + 1.0) < 0.35) | (np.abs(f - 0.8) < 0.35)) & (n > -0.2)] = SKIN[2]
    draw_outline(layer)
    return layer


def draw_sword(hx, hy, blade_deg, length=38.0):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    a = math.radians(blade_deg)
    ux, uy = math.cos(a), math.sin(a)
    px, py = X_GRID - hx, Y_GRID - hy
    f = px * ux + py * uy
    s = -px * uy + py * ux

    # Pommel & leather-wrapped hilt
    pom = (f >= -9.0) & (f <= -6.2) & (np.abs(s) <= 2.2)
    layer[pom] = GOLD[1]
    layer[pom & (s < 0)] = GOLD[0]

    grip = (f > -6.2) & (f <= 3.8) & (np.abs(s) <= 1.6)
    wrap = (np.floor(f * 0.8).astype(int) % 2) == 0
    layer[grip & wrap] = GRIP_HI
    layer[grip & ~wrap] = GRIP_LO

    # Golden crossguard
    guard = (f >= 3.2) & (f <= 5.8) & (np.abs(s) <= 6.2)
    layer[guard] = GOLD[1]
    layer[guard & (s < -1.0)] = GOLD[0]
    layer[guard & (f < 4.0)] = GOLD[2]

    # Steel blade tapering cleanly to a sharp tip
    taper = np.minimum(2.75, (length - f) * 0.42)
    blade = (f > 5.8) & (f <= length) & (np.abs(s) <= taper)
    layer[blade] = BLADE_MID
    layer[blade & (s < -0.7)] = BLADE_HI
    layer[blade & (s > 1.2)] = BLADE_SH
    # Fuller glint down center
    layer[blade & (np.abs(s) < 0.7) & (f < length - 5.0)] = BLADE_HI

    draw_outline(layer)
    return layer


def draw_glint(cx, cy, r=7.0):
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    dx, dy = np.abs(X_GRID - cx), np.abs(Y_GRID - cy)
    m = ((dx <= 1.2) & (dy <= r)) | ((dy <= 1.2) & (dx <= r)) | ((dx <= 2.2) & (dy <= 2.2))
    layer[m] = np.array([255, 250, 210, 255], np.uint8)
    core = (dx <= 1.4) & (dy <= 1.4)
    layer[core] = np.array([255, 255, 255, 255], np.uint8)
    return layer


def draw_arc(pivot, a_start, a_end, radius, thickness, combo_idx, fade=1.0):
    """Crisp multi-tone tapered Octopath II pixel slash crescent between blade angles."""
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

    # Pixel-snap dither feel at tail
    inner_col, mid_col, outer_col = ARC_COLORS[combo_idx]
    alpha_main = int(round(235 * fade))
    alpha_edge = int(round(170 * fade))
    layer[m] = [*outer_col, alpha_edge]
    layer[m & (r >= radius - w * 0.78) & (r <= radius - w * 0.14)] = [*mid_col, alpha_main]
    if fade >= 0.75:
        layer[m & (r >= radius - w * 0.56) & (r <= radius - w * 0.22) & (t > 0.28)] = [*inner_col, 250]
        # Leading crisp bright spark pixels along outer curve
        sparks = m & (t > 0.78) & (r >= radius - 1.5)
        layer[sparks] = [255, 255, 245, 255]
    return layer


def shear_and_bob(body, lean, bob):
    """Articulated waist/torso lean & knee bob keeping foot_y=117 grounded with zero empty-row cracks."""
    out = np.zeros_like(body)
    # Foot region y >= 108 stays glued to ground X so character never skates!
    for y in range(CELL):
        src_y = int(round(y - bob * max(0.0, min(1.0, (112.0 - y) / 40.0))))
        src_y = max(0, min(CELL - 1, src_y))
        if y >= 112:
            shift_x = 0
        else:
            # smooth linear shear from ankles (112) up to head/shoulders (58)
            k = min(1.0, max(0.0, (112.0 - y) / 50.0))
            shift_x = int(round(lean * k))
        row = body[src_y]
        if shift_x == 0:
            out[y] = row
        elif shift_x > 0:
            out[y, shift_x:] = row[:-shift_x]
        else:
            out[y, :shift_x] = row[-shift_x:]
    # Guarantee strict row continuity on bottom foot baseline
    out[118:] = 0
    return out


def remove_old_sword_arm(body, d8):
    """Cleanly cover ONLY the hanging sword arm/hand using adjacent cloak/tunic rows (zero holes!)."""
    out = body.copy()
    if d8 in (6, 7):  # E / SE: facing right, foreground arm on LEFT/CENTER of torso (x=54..66, y=79..100)
        # Replace hanging hand/forearm seam with tunic brown sampled from slightly left/right inside torso
        out[84:102, 57:67] = body[84:102, 67:77]
        # Clean stray lower arm pixels on left edge if any
        for y in range(86, 102):
            if np.any(out[y, 60:64, 3] > 128):
                out[y, 58:62] = body[y, 64:68]
    elif d8 in (1, 2):  # SW / W: mirror of E / SE
        tmp = remove_old_sword_arm(body[:, ::-1], 6 if d8 == 2 else 7)
        return tmp[:, ::-1]
    elif d8 == 0:  # S (front): cover viewer-left hanging arm/hand (x=48..54, y=86..101) with cloak fold
        out[86:101, 48:54] = body[86:101, 55:61]
        out[86:102, 46:48] = body[86:102, 46:48]
    elif d8 == 4:  # N (back): cover viewer-right arm edge slightly so shoulder swings cleanly
        out[86:101, 72:77] = body[86:101, 66:71]
    elif d8 == 5:  # NE: back-right
        out[86:101, 66:73] = body[86:101, 59:66]
    elif d8 == 3:  # NW: mirror of NE
        tmp = remove_old_sword_arm(body[:, ::-1], 5)
        return tmp[:, ::-1]
    return out


def render_frame(base_body, d8, combo_idx, frame_idx):
    """Render one articulated 128x128 frame with continuous 2-bone IK arm + fist + sword + slash arc."""
    mirror_left = d8 in (1, 2, 3)
    work_d = {1: 7, 2: 6, 3: 5}.get(d8, d8)
    body = base_body[:, ::-1].copy() if mirror_left else base_body.copy()
    body = remove_old_sword_arm(body, work_d)

    if work_d in (6, 7, 5):  # side/3-4 right-facing
        table = SIDE_COMBOS
        sx0, sy0 = (62.0, 80.0) if work_d != 5 else (66.0, 79.0)
        behind = work_d == 5
        arc_r = 46.0 if work_d == 6 else 42.0
    elif work_d == 0:  # front S
        table = FRONT_COMBOS
        sx0, sy0 = 53.0, 79.0
        behind = False
        arc_r = 42.0
    else:  # back N (4)
        table = BACK_COMBOS
        sx0, sy0 = 73.0, 79.0
        behind = True
        arc_r = 42.0

    hdx, hdy, blade_deg, lean, bob, bend = table[combo_idx][frame_idx]
    prev_deg = table[combo_idx][max(0, frame_idx - 1)][2]

    # Transform body via articulated waist shear + knee bend (foot_y=117 stays pinned!)
    sheared = shear_and_bob(body, lean, bob)

    # Shoulder socket tracks torso shear/bob exactly so arm never detaches!
    k_sh = min(1.0, max(0.0, (112.0 - sy0) / 50.0))
    sx = sx0 + lean * k_sh
    sy = sy0 + bob * min(1.0, max(0.0, (112.0 - sy0) / 40.0))

    hx = sx + hdx
    hy = sy + hdy
    # Exact 2-bone IK matching Kael's 128x128 arm length (~20px total)
    l1, l2 = 10.5, 11.2
    ex, ey = solve_ik(sx, sy, hx, hy, l1, l2, bend)

    # Keep steel pauldron armor tint on foreground steel-shoulder side
    use_steel = work_d in (6, 7) or (work_d == 4)
    up_pal = STEEL_UP if use_steel else LEATHER_UP
    lo_pal = STEEL_LO if use_steel else LEATHER_LO

    blade_len = 37.0 if work_d == 6 else 34.0
    upper = capsule((sx, sy), (ex, ey), 3.1, 2.7, up_pal, cuff=False)
    lower = capsule((ex, ey), (hx, hy), 2.8, 2.3, lo_pal, cuff=True)
    blade = draw_sword(hx, hy, blade_deg, length=blade_len)
    fist = draw_fist(hx, hy, blade_deg)

    # Slash crescent trail on active swing frames (2, 3, 4), hugging real blade tip
    arc = np.zeros((CELL, CELL, 4), np.uint8)
    if frame_idx in (2, 3, 4):
        pivot = (sx, sy)
        b_rad = math.radians(blade_deg)
        tip_x = hx + math.cos(b_rad) * (blade_len - 2.0)
        tip_y = hy + math.sin(b_rad) * (blade_len - 2.0)
        tip_deg = math.degrees(math.atan2(tip_y - sy, tip_x - sx))
        tip_r = max(32.0, min(54.0, math.hypot(tip_x - sx, tip_y - sy)))
        if frame_idx == 2:
            a0 = prev_deg
            a1 = tip_deg
            arc = draw_arc(pivot, a0, a1, tip_r, 10.0, combo_idx, fade=0.95)
        elif frame_idx == 3:
            p_rad = math.radians(table[combo_idx][2][2])
            a0 = table[combo_idx][1][2] * 0.25 + math.degrees(p_rad) * 0.75
            a1 = tip_deg
            arc = draw_arc(pivot, a0, a1, tip_r, 11.5, combo_idx, fade=1.0)
        else:
            a0 = table[combo_idx][2][2]
            a1 = tip_deg
            arc = draw_arc(pivot, a0, a1, tip_r, 5.5, combo_idx, fade=0.45)

    # Layer composition respecting true depth order
    canvas = np.zeros((CELL, CELL, 4), np.uint8)
    if behind:
        over(canvas, arc)
        over(canvas, blade)
        over(canvas, upper)
        over(canvas, lower)
        over(canvas, fist)
        over(canvas, sheared)
    else:
        over(canvas, sheared)
        over(canvas, arc)
        over(canvas, upper)
        # On tight strike extension, tuck hilt behind fist cleanly
        over(canvas, blade)
        over(canvas, lower)
        over(canvas, fist)

    # Re-stamp glint sparkle on full wind-up tip (frame 1)
    if frame_idx == 1:
        a_rad = math.radians(blade_deg)
        tip_x = hx + math.cos(a_rad) * 32.0
        tip_y = hy + math.sin(a_rad) * 32.0
        over(canvas, draw_glint(max(8, min(CELL - 8, tip_x)), max(8, min(CELL - 8, tip_y)), 6.5))

    # Re-stamp steel pauldron cap on E/SE so armor overlaps shoulder socket seamlessly
    if work_d in (6, 7):
        p_cap = np.zeros((CELL, CELL, 4), np.uint8)
        sh_y = int(round(sy))
        sh_x = int(round(sx))
        y0, y1 = max(0, sh_y - 5), min(CELL, sh_y + 2)
        x0, x1 = max(0, sh_x - 5), min(CELL, sh_x + 5)
        patch = sheared[y0:y1, x0:x1]
        is_steel = (patch[..., 3] > 200) & (patch[..., :3].max(-1) > 105) & ((patch[..., :3].max(-1) - patch[..., :3].min(-1)) < 32)
        p_cap[y0:y1, x0:x1][is_steel] = patch[is_steel]
        over(canvas, p_cap)

    return canvas[:, ::-1].copy() if mirror_left else canvas


def main():
    walk = np.array(Image.open(KAEL_WALK).convert("RGBA"))
    diag = np.zeros((24 * CELL, 6 * CELL, 4), np.uint8)

    for d8 in range(8):
        base = walk[d8 * CELL:(d8 + 1) * CELL, 0:CELL]
        for combo in range(3):
            r = d8 * 3 + combo
            for f in range(6):
                frame = render_frame(base, d8, combo, f)
                diag[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL] = frame

    Image.fromarray(diag).save(OUT_DIAG)
    print(f"Saved {OUT_DIAG} ({diag.shape[1]}x{diag.shape[0]})")

    # Update kael_actions.png rows 1, 2, 3 (right-facing E combos 0, 1, 2) preserving rows 0, 4, 5!
    act = np.array(Image.open(OUT_ACT).convert("RGBA"))
    for combo in range(3):
        src_r = 6 * 3 + combo
        act[(combo + 1) * CELL:(combo + 2) * CELL, :] = diag[src_r * CELL:(src_r + 1) * CELL, :]
    Image.fromarray(act).save(OUT_ACT)
    print(f"Updated {OUT_ACT} rows 1..3 ({act.shape[1]}x{act.shape[0]})")

    # Quick structural audit: cracks, magenta, foot baseline
    pink = int(((diag[..., 0] > 180) & (diag[..., 1] < 90) & (diag[..., 2] > 170) & (diag[..., 3] > 20)).sum())
    cracks = 0
    for r in range(24):
        for f in range(6):
            cell = diag[r * CELL:(r + 1) * CELL, f * CELL:(f + 1) * CELL, 3] > 20
            ys = np.where(cell.any(axis=1))[0]
            if len(ys) > 1:
                inner = cell[ys[0]:ys[-1] + 1].any(axis=1)
                cracks += int((~inner).sum())
    print(f"Audit: pink_residual={pink}, empty_row_cracks={cracks}")

    # Save visual audit contact sheet (8 dirs combo 1 + E all 3 combos)
    audit_rows = [(d * 3, f"DIR {d} ({['S','SW','W','NW','N','NE','E','SE'][d]}) C1") for d in range(8)]
    audit_rows += [(6 * 3 + 1, "E (6) C2 CYAN"), (6 * 3 + 2, "E (6) C3 EMBER")]
    sheet = Image.new("RGBA", (6 * CELL, len(audit_rows) * (CELL + 18)), (22, 26, 34, 255))
    ds = ImageDraw.Draw(sheet)
    for i, (r, lbl) in enumerate(audit_rows):
        ds.text((6, i * (CELL + 18) + 2), lbl, fill=(255, 224, 136, 255))
        sheet.alpha_composite(Image.fromarray(diag[r * CELL:(r + 1) * CELL]), (0, i * (CELL + 18) + 16))
    out_audit = Path("/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/scratch/kael_slash_audit_v2.png")
    sheet.save(out_audit)
    print(f"Saved audit sheet {out_audit}")


if __name__ == "__main__":
    main()
