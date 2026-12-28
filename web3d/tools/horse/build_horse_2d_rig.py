#!/usr/bin/env python3
"""Build TRUE 2D Octopath Traveler II HD-2D pixel-art horse sheets with FULL articulated
2D skeletal rigging (legs, neck/head, flowing multi-strand mane & tail) across ALL 8 directions!

Keeps the crisp hand-drawn 2D Octopath II painted torso/head/saddle/crimson-blanket/bridle
(ZERO 3D plastic spheres!) while replacing static frozen legs/tail/mane with:
  - 4 articulated 2-bone IK flat-cel-shaded 2D legs (hip/shoulder -> knee/hock -> fetlock -> hoof)
    with full walk (4-beat), trot (diagonal), canter (3-beat), gallop/run (full gather/stretch!),
    rear, buck, and leap cycles across ALL 8 directions (S, SW, W, NW, N, NE, E, SE).
  - Real hinged neck+head grazing animation (dip -> graze -> chew) in ALL 8 directions.
  - Multi-ribbon wave-physics flowing 2D tail & multi-lock wind/gravity-driven 2D mane in
    EVERY single animation (stand, flick, shake, dip, graze, swat, walk, trot, canter, run, rear, leap, buck).
  - Exact 20-zone x 6-shade ID-code encoding for src/horse/sprite.js (preserves all 15 coats,
    4 rare glowing patterns, 6 cloth colors, and every rider).
"""
import json
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
WEB3D = HERE.parents[1]
OUT_ANIM = WEB3D / "public/assets/hd2d/animals"
OUT_JSON = WEB3D / "src/horse/sheet.json"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
SCRATCH = ART_DIR / "scratch"
sys.path.insert(0, str(HERE))
import build_horse_2d as bh

K = 2
ZONES = bh.ZONES
Z = bh.Z
TAU = 2.0 * math.pi
SET_META = {
    "bare": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "gear": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "ride": {"w": 152, "h": 157, "foot": 152, "lines": 3},
    "wild": {"w": 152, "h": 155, "foot": 152, "lines": 1},
}

# Exact hand-measured pixel anchors from scratch/horse_2d_grid.png (facing RIGHT for E/SE/NE)
SPEC = {
    "E": {
        "th": 90, "mw": 118,
        "belly_y": 50, "leg_cut": [(0, 48), (34, 49), (38, 52), (57, 52), (61, 49), (99, 46)],
        "hip": [(25, 45), (32, 43)],       # near, far (far shifted slightly up-forward)
        "shld": [(65, 45), (71, 43)],      # near, far
        "tail": (15, 34),
        "neck_piv": (61, 35),
        "neck_box": (58, 0, 110, 45),      # neck+head cutout region for hinging
        "poll": (84, 12),
        "seat": (46, 27),
        "tail_erase": lambda x, y: (x < 19) & (y > 28),
        "mane_erase": lambda x, y: (x >= 50) & (x <= 84) & (y < 36),
        "l1h": 17.5, "l2h": 17.5, "l1f": 16.5, "l2f": 16.5,
    },
    "SE": {
        "th": 90, "mw": 96,
        "belly_y": 52, "leg_cut": [(0, 50), (30, 52), (36, 56), (48, 56), (54, 52), (96, 48)],
        "hip": [(22, 45), (32, 43)],
        "shld": [(52, 48), (62, 45)],
        "tail": (14, 33),
        "neck_piv": (54, 31),
        "neck_box": (50, 0, 96, 46),
        "poll": (73, 11),
        "seat": (42, 27),
        "tail_erase": lambda x, y: (x < 16) & (y > 28),
        "mane_erase": lambda x, y: (x >= 44) & (x <= 72) & (y < 34),
        "l1h": 17.0, "l2h": 17.0, "l1f": 16.0, "l2f": 16.0,
    },
    "NE": {
        "th": 90, "mw": 96,
        "belly_y": 52, "leg_cut": [(0, 52), (24, 54), (32, 54), (48, 51), (56, 49), (96, 46)],
        "hip": [(19, 49), (30, 44)],
        "shld": [(48, 46), (57, 44)],
        "tail": (12, 38),
        "neck_piv": (48, 30),
        "neck_box": (44, 0, 96, 45),
        "poll": (64, 11),
        "seat": (37, 29),
        "tail_erase": lambda x, y: (x < 16) & (y > 32),
        "mane_erase": lambda x, y: (x >= 40) & (x <= 63) & (y < 32),
        "l1h": 16.5, "l2h": 16.5, "l1f": 15.5, "l2f": 15.5,
    },
    "S": {
        "th": 86, "mw": 62,
        "belly_y": 52,
        "hip": [(12, 49), (20, 49)],       # hind peeks inside
        "shld": [(10, 48), (22, 48)],      # fore outer
        "tail": (16, 52),
        "neck_piv": (16, 36),
        "poll": (16, 10),
        "seat": (16, 24),
        "l1h": 16.0, "l2h": 16.0, "l1f": 16.5, "l2f": 16.5,
    },
    "N": {
        "th": 86, "mw": 62,
        "belly_y": 52,
        "hip": [(9, 48), (23, 48)],
        "shld": [(11, 48), (21, 48)],
        "tail": (16, 34),
        "neck_piv": (16, 30),
        "poll": (16, 10),
        "seat": (16, 27),
        "l1h": 16.5, "l2h": 16.5, "l1f": 15.5, "l2f": 15.5,
    },
}


def ease(q: float) -> float:
    q = max(0.0, min(1.0, q))
    return q * q * (3.0 - 2.0 * q)


def code_val(zone_name: str, shade: int = 2, front: int = 0) -> int:
    s = max(0, min(5, shade))
    return 1 + Z[zone_name] * 12 + s * 2 + front


def ik2(a, b, l1, l2, bend: float):
    """2-bone IK joint in 2D sprite space (y points DOWN!):
    bend = -1 bends hock/elbow backward (-x when facing +x), +1 bends knee forward (+x).
    """
    dx, dy = b[0] - a[0], b[1] - a[1]
    d = max(1e-3, min(math.hypot(dx, dy), (l1 + l2) * 0.995))
    k = (l1 * l1 - l2 * l2 + d * d) / (2.0 * d)
    h = math.sqrt(max(0.0, l1 * l1 - k * k))
    ux, uy = dx / d, dy / d
    # Perpendicular pointing "forward-right" when limb points DOWN (ux=0, uy=1 -> px=1, py=0)
    px, py = uy * bend, -ux * bend
    return (a[0] + ux * k + px * h, a[1] + uy * k + py * h)


def draw_tapered_seg(
    buf_z: np.ndarray, buf_s: np.ndarray, buf_m: np.ndarray,
    p0, p1, r0: float, r1: float,
    zone_fn, shade_bias: int = 0, facing: int = 1,
    draw_outline: bool = True,
):
    """Crisp flat 2D cel-shaded tapered capsule segment (NO 3D sphere shading!)."""
    H, W = buf_z.shape
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    ln2 = max(1e-4, dx * dx + dy * dy)
    ln = math.sqrt(ln2)
    rmax = max(r0, r1) + 1.5
    x0 = max(0, int(min(p0[0], p1[0]) - rmax))
    x1 = min(W, int(max(p0[0], p1[0]) + rmax + 1))
    y0 = max(0, int(min(p0[1], p1[1]) - rmax))
    y1 = min(H, int(max(p0[1], p1[1]) + rmax + 1))
    if x0 >= x1 or y0 >= y1:
        return
    # Perpendicular normal toward the "front/lit" side of limb
    nx, ny = (dy / ln) * facing, (-dx / ln) * facing
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    px, py = xx - p0[0], yy - p0[1]
    t = np.clip((px * dx + py * dy) / ln2, 0.0, 1.0)
    cx = p0[0] + dx * t
    cy = p0[1] + dy * t
    dist = np.hypot(xx - cx, yy - cy)
    rad = r0 + (r1 - r0) * t
    hit = dist <= rad
    if not hit.any():
        return
    # Crisp directional 2D cel shading: front edge bright, mid flat, back edge shadow
    side = ((xx - cx) * nx + (yy - cy) * ny) / np.maximum(rad, 0.5)
    # Top-left light bias subtly shifts tone
    sh = np.where(side > 0.32, 0, np.where(side > -0.30, 1, 3)) + shade_bias
    sh = np.clip(sh, 0, 5)
    zv = np.full(hit.shape, Z[zone_fn] if isinstance(zone_fn, str) else 0, dtype=np.int32)
    if callable(zone_fn):
        zv = np.where(t < 0.42, Z[zone_fn(0.0)], Z[zone_fn(1.0)]).astype(np.int32)
    buf_z[y0:y1, x0:x1][hit] = zv[hit]
    buf_s[y0:y1, x0:x1][hit] = sh[hit]
    buf_m[y0:y1, x0:x1][hit] = True


def rasterize_leg_2d(
    canvas: np.ndarray,
    hip, foot, l1: float, l2: float,
    hind: bool, facing: int, shade_bias: int,
    curl: float = 0.0, front_view: bool = False, scale_w: float = 1.0,
    seamless_top: bool = False,
):
    """Draw one crisp flat 2D Octopath II pixel-art equine leg with 1px dark ink outline."""
    H, W = canvas.shape
    bz = np.zeros((H, W), dtype=np.int32)
    bs = np.zeros((H, W), dtype=np.int32)
    bm = np.zeros((H, W), dtype=bool)

    if front_view:
        # Frontal / rear foreshortened elegant equine leg with knee/hock lift
        knee = (hip[0] * 0.45 + foot[0] * 0.55, hip[1] * 0.48 + foot[1] * 0.52)
        fet = (foot[0], foot[1] - 4.0)
        draw_tapered_seg(bz, bs, bm, hip, knee, (3.8 if hind else 3.4) * scale_w, 2.05 * scale_w, "coat", shade_bias, 1)
        draw_tapered_seg(bz, bs, bm, knee, fet, 1.85 * scale_w, 1.75 * scale_w, lambda t: "coat" if t < 0.35 else "sock", shade_bias, 1)
        draw_tapered_seg(bz, bs, bm, (fet[0], fet[1] + 1.5), (foot[0], foot[1]), 1.95 * scale_w, 2.25 * scale_w, "hoof", shade_bias, 1)
    else:
        bend = -1.0 * facing if hind else 1.0 * facing
        ax = facing * (2.6 - 5.2 * curl)
        ay = 4.2 - 1.2 * curl
        fet = (foot[0] - ax, foot[1] - ay)
        d = math.dist(hip, fet)
        if d > (l1 + l2) * 0.995:
            k = ((l1 + l2) * 0.995) / d
            fet = (hip[0] + (fet[0] - hip[0]) * k, hip[1] + (fet[1] - hip[1]) * k)
            foot = (fet[0] + ax, fet[1] + ay)
        mid = ik2(hip, fet, l1, l2, bend)
        # Upper thigh / muscular shoulder -> hock / knee
        draw_tapered_seg(bz, bs, bm, hip, mid, (5.6 if hind else 4.3) * scale_w, (2.45 if hind else 2.2) * scale_w, "coat", shade_bias, facing)
        # Lower cannon -> sock -> fetlock
        cut = (mid[0] * 0.56 + fet[0] * 0.44, mid[1] * 0.56 + fet[1] * 0.44)
        draw_tapered_seg(bz, bs, bm, mid, cut, 2.15 * scale_w, 1.75 * scale_w, "coat", shade_bias, facing)
        draw_tapered_seg(bz, bs, bm, cut, fet, 1.75 * scale_w, 2.15 * scale_w, "sock", shade_bias, facing)
        draw_tapered_seg(bz, bs, bm, fet, (foot[0], foot[1] - 1.5), 1.9 * scale_w, 2.0 * scale_w, "sock", shade_bias, facing)
        tip_f = 2.1 * (1.0 - 1.3 * curl) * facing
        h0 = (foot[0] - tip_f * 0.4, foot[1] - 2.0)
        h1 = (foot[0] + tip_f * 0.7, foot[1] - 0.1)
        draw_tapered_seg(bz, bs, bm, h0, h1, 2.15 * scale_w, 2.35 * scale_w, "hoof", max(0, shade_bias - 1), facing)

    # Outer 1px crisp dark ink outline; suppress inside upper hip/shoulder socket so near legs blend seamlessly!
    pad = np.pad(bm, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~bm
    if seamless_top:
        yy_grid = np.arange(H)[:, None]
        # Allow outline only on transparent background OR well below hip/belly seam (no puppet hinge circle!)
        ring &= ((canvas == 0) | (yy_grid > int(hip[1] + 7)))
    ink = code_val("ink", 0)
    canvas[ring] = ink
    canvas[bm] = (1 + bz[bm] * 12 + bs[bm] * 2).astype(np.uint8)


def draw_ribbon_chain(
    canvas: np.ndarray,
    pts: list[tuple[float, float, float]],
    zone: str,
    shade_map: list[int],
    outline: bool = True,
):
    """Draw a lush tapered curved 2D hair ribbon (tail or mane lock) with flat cel shades + ink outline."""
    H, W = canvas.shape
    bz = np.zeros((H, W), dtype=np.int32)
    bs = np.zeros((H, W), dtype=np.int32)
    bm = np.zeros((H, W), dtype=bool)
    zi = Z[zone]
    for i in range(len(pts) - 1):
        p0, p1 = pts[i], pts[i + 1]
        n = max(2, int(math.dist(p0[:2], p1[:2]) * 1.4))
        for j in range(n + 1):
            t = j / n
            x = p0[0] + (p1[0] - p0[0]) * t
            y = p0[1] + (p1[1] - p0[1]) * t
            r = p0[2] + (p1[2] - p0[2]) * t
            ri = max(0.45, r)
            x0, x1 = max(0, int(x - ri - 1)), min(W, int(x + ri + 2))
            y0, y1 = max(0, int(y - ri - 1)), min(H, int(y + ri + 2))
            if x0 >= x1 or y0 >= y1:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            d2 = (xx - x) ** 2 + (yy - y) ** 2
            hit = d2 <= ri * ri
            if not hit.any():
                continue
            sh_i = shade_map[min(len(shade_map) - 1, i)]
            # Bright highlight along upper edge of lock, deep shade underneath
            sh = np.where(yy < y - ri * 0.25, max(0, sh_i - 1), np.where(yy > y + ri * 0.35, min(5, sh_i + 1), sh_i))
            bz[y0:y1, x0:x1][hit] = zi
            bs[y0:y1, x0:x1][hit] = sh[hit]
            bm[y0:y1, x0:x1][hit] = True
    if outline:
        pad = np.pad(bm, 1, constant_values=False)
        ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~bm
        canvas[ring] = code_val("ink", 0)
    canvas[bm] = (1 + bz[bm] * 12 + bs[bm] * 2).astype(np.uint8)


def draw_flowing_tail(canvas: np.ndarray, root, d: int, anim: str, phase: float, wind: float, flare: float = 0.0, lash: float = 0.0):
    """5-strand lush flowing 2D pixel-art horse tail with traveling wave physics."""
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
    is_front = d == 0
    is_back = d == 4
    rx, ry = root

    # Base droop vs wind-streamed flag direction
    if is_front or is_back:
        base_ang = math.pi * 0.5  # straight down
        sway_base = lash * 13.0 + math.sin(phase) * (2.6 + wind * 3.5)
        n_strands = 3 if is_front else 5
        length = 22.0 if is_front else 32.0
        for s_i in range(n_strands):
            off = (s_i - (n_strands - 1) / 2.0) * (2.1 if is_front else 2.2)
            pts = []
            for k in range(5):
                t = k / 4.0
                wave = math.sin(phase - t * 2.5 + s_i * 0.45) * (1.8 + wind * 2.8) * t
                x = rx + off * (0.5 + 0.8 * t) + sway_base * (t ** 1.3) + wave
                y = ry + length * t - abs(sway_base) * 0.16 * t - flare * 12.0 * t
                rad = (3.4 if is_back else 2.6) * (1.0 - 0.65 * (t ** 1.25)) + (1.0 if 0.25 < t < 0.72 else 0.0)
                pts.append((x, y, rad))
            sh = [1 if s_i == 0 else (2 if s_i < n_strands - 1 else 3)] * 4
            draw_ribbon_chain(canvas, pts, "tail", sh, outline=True)
        return

    # Side / diagonal tail streaming AWAY from facing direction (-facing)
    dir_b = -facing
    # 0 = hanging straight down, 1 = streaming nearly horizontal behind rump!
    up_f = min(1.15, wind * 0.88 + flare)
    length = 27.0 + wind * 6.0
    ang_base = math.pi * 0.5 + dir_b * (0.28 + up_f * 1.12)
    # 5 layered curved locks for rich feathered Octopath silhouette
    for s_i, (r_mul, a_off, sh_val, l_mul) in enumerate([
        (0.75, -0.14, 4, 0.90),
        (0.95, 0.16, 3, 0.98),
        (1.15, 0.02, 2, 1.06),
        (0.85, -0.07, 1, 1.00),
        (0.68, -0.18, 0, 0.84),
    ]):
        pts = []
        for k in range(5):
            t = k / 4.0
            lag = math.sin(phase - t * 2.6 - s_i * 0.35) * (2.6 + wind * 5.2 + abs(lash) * 2.0) * (t ** 1.1)
            a = ang_base + a_off * t + lash * 0.45 * t - (0.35 - 0.35 * up_f) * (t ** 1.4) * dir_b
            x = rx + dir_b * (3.0 * t + abs(math.cos(a)) * length * l_mul * t) * 0.92 + lag * 0.35 * dir_b
            y = ry + (-3.0 * up_f * math.sin(t * math.pi * 0.7)) + (math.sin(a) * length * l_mul * t) + lag * 0.75 - abs(lash) * 4.0 * t
            rad = (3.3 * r_mul) * (1.0 - 0.72 * (t ** 1.35)) + (1.2 if 0.2 < t < 0.65 else 0.0)
            pts.append((x, y, rad))
        draw_ribbon_chain(canvas, pts, "tail", [sh_val, sh_val, min(5, sh_val + 1), min(5, sh_val + 1)], outline=True)


def draw_flowing_mane(canvas: np.ndarray, neck_base, poll, d: int, anim: str, phase: float, wind: float, toss: float = 0.0, graze_k: float = 0.0):
    """Multi-lock flowing 2D pixel-art horse mane along actual animated neck crest curve."""
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
    if d == 4:
        # Back view: short crest mane cascading down center-top behind ears
        mx, my = (neck_base[0] + poll[0]) * 0.5, min(neck_base[1], poll[1])
        if graze_k > 0.65:
            return
        for s_i in range(4):
            off = (s_i - 1.5) * 2.2
            pts = []
            for k in range(3):
                t = k / 2.0
                wv = math.sin(phase - t * 2.0 + s_i * 0.7) * (1.2 + wind * 2.4 + abs(toss) * 2.5) * t
                pts.append((mx + off + wv, my + 2 + t * 14.0 - toss * 5.0 * t, 2.5 * (1.0 - 0.65 * t)))
            draw_ribbon_chain(canvas, pts, "mane", [1 + (s_i % 2), 2 + (s_i % 2)], outline=True)
        return
    if d == 0:
        # Front view: forelock + crest mane draping beside neck
        px, py = poll
        for s_i in range(3):
            off = (s_i - 1.0) * 3.0
            wv = math.sin(phase + s_i * 0.6) * (1.4 + wind * 2.2 + abs(toss) * 2.5)
            pts = [(px + off, py + 1, 2.4), (px + off + wv * 0.6, py + 7 - toss * 4.0, 2.0), (px + off * 1.15 + wv, py + 12 - toss * 6.0, 1.0)]
            draw_ribbon_chain(canvas, pts, "mane", [1 + (s_i == 2), 2 + (s_i == 2)], outline=True)
        return

    # Side / diagonal: 9 cascading tapered flame-like locks anchored to the animated crest!
    dir_b = -facing
    bx, by = neck_base
    px, py = poll
    vx, vy = px - bx, py - by
    vl = max(1e-3, math.hypot(vx, vy))
    nx, ny = (vy / vl) * facing, (-vx / vl) * facing
    if ny > 0:
        nx, ny = -nx, -ny

    N = 9
    for i in range(N):
        t = 0.08 + 0.88 * (i / (N - 1))
        arch = math.sin(t * math.pi) * 2.2
        rx = bx + vx * t + nx * (4.2 + arch)
        ry = by + vy * t + ny * (4.2 + arch)
        ln = 10.5 + 3.5 * math.sin(i * 1.7) + wind * 6.0
        sh = (0, 2, 1, 3)[i % 4]

        gx = dir_b * (0.25 + wind * 1.05 - graze_k * 0.35)
        gy = (0.85 - wind * 0.82 + graze_k * 0.25) - toss * 1.35
        gl = max(1e-3, math.hypot(gx, gy))
        gx, gy = gx / gl, gy / gl

        pts = []
        for k in range(4):
            q = k / 3.0
            wv = math.sin(phase - i * 0.62 - q * 2.2) * (1.5 + wind * 3.4 + abs(toss) * 3.0) * q
            x = rx + gx * ln * q + dir_b * wv * 0.55
            y = ry + gy * ln * q + wv * 0.65 - toss * 4.5 * q
            rad = (2.8 - 0.5 * (i % 2)) * (1.0 - 0.78 * (q ** 1.2))
            pts.append((x, y, rad))
        draw_ribbon_chain(canvas, pts, "mane", [sh, min(5, sh + 1), min(5, sh + 1)], outline=True)

    fl_x = px + facing * 1.5
    fl_y = py - 1.5
    wv = math.sin(phase - 1.2) * (1.2 + wind * 2.5 + abs(toss) * 2.2)
    pts = [
        (fl_x, fl_y, 2.2),
        (fl_x + (facing * (2.5 - wind * 3.0) + dir_b * wv * 0.4), fl_y + 4.5 - wind * 2.0 - toss * 3.0, 1.7),
        (fl_x + (facing * (4.0 - wind * 5.0) + dir_b * wv * 0.8), fl_y + 9.0 - wind * 4.0 - toss * 5.0, 0.8),
    ]
    draw_ribbon_chain(canvas, pts, "mane", [1, 2], outline=True)


def drop_small_islands(code: np.ndarray, min_px: int = 18) -> np.ndarray:
    """Keep only connected sprite components >= min_px so erased mane/tail leaves zero floating specks."""
    H, W = code.shape
    fg = code > 0
    cid = np.zeros((H, W), dtype=np.int32)
    cur = 0
    keep = []
    for y in range(H):
        for x in range(W):
            if fg[y, x] and cid[y, x] == 0:
                cur += 1
                st = [(y, x)]
                cid[y, x] = cur
                n = 0
                while st:
                    sy, sx = st.pop()
                    n += 1
                    for ny, nx in ((sy - 1, sx), (sy + 1, sx), (sy, sx - 1), (sy, sx + 1)):
                        if 0 <= ny < H and 0 <= nx < W and fg[ny, nx] and cid[ny, nx] == 0:
                            cid[ny, nx] = cur
                            st.append((ny, nx))
                if n >= min_px:
                    keep.append(cur)
    if not keep:
        return code
    return np.where(np.isin(cid, keep), code, 0).astype(np.uint8)


def extract_clean_body(code: np.ndarray, view: str) -> tuple[np.ndarray, np.ndarray | None]:
    """Strip static frozen legs, old tail (preserving rounded rump!), and old mane from 2D master."""
    sp = SPEC[view]
    H, W = code.shape
    body = code.copy()
    yy, xx = np.mgrid[0:H, 0:W]

    if view in ("E", "SE", "NE"):
        pts = sp["leg_cut"]
        xs_c = [p[0] for p in pts]
        ys_c = [p[1] for p in pts]
        cut_y = np.interp(xx, xs_c, ys_c)
        body[yy > cut_y] = 0
        # Erase ONLY dark tail/ink pixels in tail box so rounded chestnut rump muscle stays untouched!
        tail_codes = [code_val("tail", k) for k in range(6)] + [code_val("ink", 0)]
        old_tail = sp["tail_erase"](xx, yy) & np.isin(body, tail_codes)
        # Also remove detached tail tips hanging further left than rump edge
        old_tail |= (xx < (11 if view == "SE" else (10 if view == "NE" else 13))) & (yy > 30)
        body[old_tail] = 0
        # Erase old dark mane crest pixels above neck
        me = sp["mane_erase"](xx, yy)
        is_m_px = me & np.isin(body, [code_val("mane", k) for k in range(6)] + [code_val("ink", 0)])
        body[is_m_px] = 0
        body = drop_small_islands(body, min_px=24)
    elif view == "S":
        body[yy > 52] = 0
    elif view == "N":
        body[yy > 52] = 0
        for y in range(31, 53):
            left_px = body[y, 10] if 10 < W else 0
            right_px = body[y, 22] if 22 < W else 0
            for x in range(11, 22):
                if body[y, x] > 0:
                    dist_c = abs(x - 16)
                    if Z["tail"] * 12 + 1 <= body[y, x] <= Z["tail"] * 12 + 12 or body[y, x] == code_val("ink", 0):
                        body[y, x] = code_val("coat", 3 if dist_c <= 1 else (2 if dist_c <= 3 else 1))
        is_m_n = (yy < 28) & np.isin(body, [code_val("mane", k) for k in range(6)])
        body[is_m_n] = 0
        body = drop_small_islands(body, min_px=20)
    return body, None


def rotate_neck_head_2d(body: np.ndarray, piv, deg: float, view: str) -> np.ndarray:
    """Smoothly hinge the neck+head pixels around `piv` (clockwise positive when facing RIGHT)."""
    if abs(deg) < 0.8:
        return body
    H, W = body.shape
    out = np.zeros((H + 28, W + 32), dtype=np.uint8)
    ox, oy = 10, 4
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    if view == "S":
        # Clamp drop >= 0 so head never detaches upward on rear/trot (ZERO horizontal cracks!)
        drop = max(0, round((deg / 68.0) * 24.0))
        if drop == 0:
            out[oy:oy + H, ox:ox + W] = body
            return out
        head_m = (body > 0) & (yy < 41)
        out[oy:oy + H, ox:ox + W] = np.where(~head_m, body, 0)
        # Bridge neck column between chest (y=36) and lowered head so zero gap!
        for y in range(max(0, 32), min(out.shape[0], oy + 36 + drop)):
            for x in range(ox + 11, ox + 22):
                if out[y, x] == 0:
                    out[y, x] = code_val("coat", 2 if abs(x - (ox + 16)) < 3 else 3)
        ys, xs = np.where(head_m)
        for y, x in zip(ys, xs):
            ny = min(out.shape[0] - 1, max(0, oy + y + drop))
            out[ny, ox + x] = body[y, x]
        return out
    if view == "N":
        drop = max(0, round((deg / 68.0) * 22.0))
        if drop == 0:
            out[oy:oy + H, ox:ox + W] = body
            return out
        head_m = (body > 0) & (yy < 30)
        ys, xs = np.where(head_m)
        for y, x in zip(ys, xs):
            ny = min(out.shape[0] - 1, max(0, oy + y + drop))
            out[ny, ox + x] = body[y, x]
        torso_m = (body > 0) & ~head_m
        out[oy:oy + H, ox:ox + W] = np.where(torso_m, body, out[oy:oy + H, ox:ox + W])
        # Bridge top of neck behind rump so ears/back stay connected!
        for y in range(oy + 22, min(out.shape[0], oy + 32)):
            for x in range(ox + 12, ox + 21):
                if out[y, x] == 0:
                    out[y, x] = code_val("coat", 3)
        return out

    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    px, py = piv
    seam = (xx - px) + (py - yy) * 0.65
    is_nh = (body > 0) & (seam > -2.5)
    out[oy:oy + H, ox:ox + W] = np.where(~is_nh, body, 0)
    nh_src = np.where(is_nh, body, 0)
    oh, ow = out.shape
    ty, tx = np.mgrid[0:oh, 0:ow].astype(np.float32)
    dx = tx - (ox + px)
    dy = ty - (oy + py)
    sx = px + dx * c + dy * s
    sy = py - dx * s + dy * c
    ix = np.rint(sx).astype(np.int32)
    iy = np.rint(sy).astype(np.int32)
    inside = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
    rot_val = np.zeros_like(out)
    rot_val[inside] = nh_src[iy[inside], ix[inside]]
    out = np.where(rot_val > 0, rot_val, out)
    bridge_r = 7.0
    d2 = (tx - (ox + px)) ** 2 + (ty - (oy + py)) ** 2
    fill_b = (d2 <= bridge_r * bridge_r) & (out == 0)
    out[fill_b] = code_val("coat", 2)
    return drop_small_islands(out, min_px=18)


def step_fn(p: float, duty: float, a: float, b: float, lift: float) -> tuple[float, float]:
    """One hoof cycle: ground contact sweep (a -> b) during `duty`, lifted ease arc (b -> a) after."""
    p %= 1.0
    if p < duty:
        return (a + (b - a) * (p / duty), 0.0)
    q = (p - duty) / (1.0 - duty)
    return (b + (a - b) * ease(q), (math.sin(q * math.pi) ** 0.8) * lift)


def gait_pose(anim: str, f: int, n: int, scale_x: float = 1.0) -> dict:
    """Return full skeletal kinematics for one animation frame (y-down sprite coordinates!)."""
    t = f / max(1, n)
    w = math.sin(t * TAU)
    c = math.cos(t * TAU)
    P = dict(
        bob=0.0, pitch=0.0, neck_deg=0.0,
        wind=0.0, tail_flare=0.0, tail_lash=0.0, mane_toss=0.0, graze_k=0.0,
        wave=t * TAU, feet=[(0.0, 0.0)] * 4, abs_feet={},
    )
    if anim == "stand":
        P["bob"] = 0.7 * w
        P["neck_deg"] = 1.5 * w
        P["feet"] = [(0.0, 0.0), (0.0, 0.0), (2.5 * scale_x, 0.8), (0.0, 0.0)]
    elif anim == "flick":
        e = math.sin(t * math.pi)
        hoof = max(0.0, math.sin((t - 0.42) / 0.42 * math.pi)) if 0.42 < t < 0.84 else 0.0
        P["tail_lash"] = 1.0 * e * math.sin(t * 2.0 * TAU)
        P["tail_flare"] = 0.35 * e
        P["neck_deg"] = 3.5 * e
        P["feet"] = [(0.0, 0.0), (0.0, 0.0), (3.0 * hoof * scale_x, 6.5 * hoof), (0.0, 0.0)]
    elif anim == "shake":
        e = math.sin(min(1.0, t / 0.85) * math.pi)
        q = math.sin(t * 3.0 * TAU)
        P["neck_deg"] = 18.0 * e + 8.0 * q * e
        P["mane_toss"] = e * (0.65 + 0.45 * abs(q))
        P["tail_lash"] = 0.55 * q * e
        P["tail_flare"] = 0.3 * e
        P["wind"] = 0.25 * e
    elif anim == "dip":
        q = ease((f + 1) / (n + 1))
        P["neck_deg"] = 68.0 * q
        P["graze_k"] = q
    elif anim == "graze":
        P["bob"] = 0.5 * w
        P["neck_deg"] = 68.0 + 4.0 * w
        P["graze_k"] = 1.0
        P["tail_lash"] = 0.22 * math.sin(t * TAU)
        P["feet"] = [(-2.0 * scale_x, 0.0), (3.5 * scale_x, 0.0), (1.0 * scale_x, 0.0), (-3.0 * scale_x, 0.0)]
    elif anim == "swat":
        e = math.sin(t * math.pi)
        P["neck_deg"] = 68.0 + 2.5 * w
        P["graze_k"] = 1.0
        P["tail_lash"] = 1.15 * e * math.sin(t * 2.0 * TAU)
        P["tail_flare"] = 0.42 * e
        P["feet"] = [(-2.0 * scale_x, 0.0), (3.5 * scale_x, 0.0), (1.0 * scale_x, 0.0), (-3.0 * scale_x, 0.0)]
    elif anim == "walk":
        phs = [0.5, 0.75, 0.0, 0.25]
        P["feet"] = [step_fn(t + ph, 0.62, 10.5 * scale_x, -10.5 * scale_x, 7.5) for ph in phs]
        P["bob"] = -1.6 * abs(math.sin(t * 2.0 * TAU))
        P["neck_deg"] = 4.5 * math.sin(t * 2.0 * TAU - 0.5)
        P["wind"] = 0.14
    elif anim == "trot":
        phs = [0.0, 0.5, 0.5, 0.0]
        P["feet"] = [step_fn(t + ph, 0.44, 14.5 * scale_x, -14.0 * scale_x, 11.5) for ph in phs]
        P["bob"] = -2.8 * (0.5 - 0.5 * math.cos(t * 2.0 * TAU))
        P["pitch"] = 1.8 * math.sin(t * 2.0 * TAU)
        P["neck_deg"] = 2.0 + 3.0 * math.sin(t * 2.0 * TAU)
        P["wind"] = 0.42
        P["tail_flare"] = 0.25
    elif anim == "canter":
        spec_c = [(0.0, 17.5, -16.5, 12.5), (0.31, 18.0, -16.0, 14.0), (0.28, 17.5, -16.5, 13.0), (0.56, 18.5, -16.5, 15.0)]
        P["feet"] = [step_fn(t - ph, 0.36, a * scale_x, b * scale_x, lf) for ph, a, b, lf in spec_c]
        P["bob"] = -3.4 * (0.5 - 0.5 * c)
        P["pitch"] = 5.5 * w
        P["neck_deg"] = 7.0 + 6.5 * w
        P["wind"] = 0.72 + 0.12 * w
        P["tail_flare"] = 0.52
    elif anim == "run":
        spec_g = [(0.0, 22.5, -21.5, 15.5), (0.40, 24.0, -21.0, 18.0), (0.12, 22.5, -21.5, 15.5), (0.52, 24.0, -21.0, 18.5)]
        P["feet"] = [step_fn(t - ph, 0.26, a * scale_x, b * scale_x, lf) for ph, a, b, lf in spec_g]
        P["bob"] = -4.2 * (0.5 - 0.5 * c)
        P["pitch"] = 7.5 * w
        P["neck_deg"] = 14.0 + 9.0 * w
        P["wind"] = 1.02 + 0.12 * w
        P["tail_flare"] = 0.72
    elif anim == "rear":
        e = math.sin(math.pi * (f + 0.45) / n)
        kick = math.sin(t * 2.0 * TAU)
        P["pitch"] = -34.0 * e
        P["bob"] = -4.5 * e
        P["neck_deg"] = -8.0 * e
        P["wind"] = 0.48 * e
        P["tail_flare"] = 0.18
        P["feet"] = [
            (2.0 * scale_x, 0.0),
            (18.0 * scale_x + 4.0 * kick, 26.0 * e + 5.0 * kick),
            (-1.0 * scale_x, 0.0),
            (14.0 * scale_x - 4.0 * kick, 22.0 * e - 5.0 * kick),
        ]
    elif anim == "buck":
        if f < 6:
            e = math.sin(math.pi * (f + 0.5) / 6.0)
            P["pitch"] = -32.0 * e
            P["bob"] = -4.0 * e
            P["neck_deg"] = -6.0 * e
            P["wind"] = 0.5
            P["feet"] = [
                (2.0 * scale_x, 0.0),
                (17.0 * scale_x, 24.0 * e),
                (0.0, 0.0),
                (13.0 * scale_x, 19.0 * e),
            ]
        else:
            e = math.sin(math.pi * (f - 5.5) / 4.5)
            P["pitch"] = 25.0 * e
            P["bob"] = -2.0 * e
            P["neck_deg"] = 36.0 * e
            P["wind"] = 0.85
            P["tail_flare"] = 1.05 * e
            P["feet"] = [
                (-22.0 * scale_x, 28.0 * e),
                (2.0 * scale_x, 0.0),
                (-18.0 * scale_x, 24.0 * e),
                (-2.0 * scale_x, 0.0),
            ]
    elif anim == "leap":
        arc = math.sin(t * math.pi)
        P["bob"] = -14.0 * arc
        P["pitch"] = (-16.0 + 32.0 * t)
        P["neck_deg"] = 10.0 + 6.0 * arc
        P["wind"] = 0.90
        P["tail_flare"] = 0.68
        P["feet"] = [
            (-16.0 * scale_x, 12.0 * arc),
            (18.0 * scale_x, 14.0 * arc),
            (-13.0 * scale_x, 11.0 * arc),
            (20.0 * scale_x, 12.0 * arc),
        ]
    return P


def rotate_layer(src: np.ndarray, piv, deg: float) -> np.ndarray:
    if abs(deg) < 0.8:
        return src
    H, W = src.shape
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    px, py = piv
    ty, tx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = tx - px, ty - py
    sx = px + dx * c + dy * s
    sy = py - dx * s + dy * c
    ix = np.rint(sx).astype(np.int32)
    iy = np.rint(sy).astype(np.int32)
    inside = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
    out = np.zeros_like(src)
    out[inside] = src[iy[inside], ix[inside]]
    return out


def rot_pt(pt, piv, deg: float):
    rad = math.radians(deg)
    c, s = math.cos(rad), math.sin(rad)
    dx, dy = pt[0] - piv[0], pt[1] - piv[1]
    return (piv[0] + dx * c - dy * s, piv[1] + dx * s + dy * c)


def render_frame(
    clean_body: np.ndarray,
    view: str, d: int,
    w: int, h: int, foot: int,
    anim: str, f: int, n: int,
    with_rider: bool,
) -> tuple[np.ndarray, tuple[int, int]]:
    sp = SPEC[view]
    sh, sw = clean_body.shape
    flip = d in (1, 2, 3)  # SW, W, NW mirror SE, E, NE
    # ALWAYS draw in facing-RIGHT canonical space (`d_right`), then mirror ONCE at the end!
    d_right = {1: 7, 2: 6, 3: 5}.get(d, d)
    is_front = view == "S"
    is_back = view == "N"
    scale_x = 0.0 if (is_front or is_back) else (0.72 if view in ("SE", "NE") else 1.0)
    P = gait_pose(anim, f, n, scale_x=scale_x)

    x_shift = 8 if (anim in ("run", "canter", "leap") and view in ("E", "SE", "NE")) else 0
    ox = (w - sw) // 2 + x_shift
    oy = foot - 90 + round(P["bob"]) if view in ("E", "SE", "NE") else foot - 86 + round(P["bob"])
    ground_y = float(foot)

    # 1. Hinge neck/head on clean_body for nod / dip / graze!
    body_nod = rotate_neck_head_2d(clean_body, sp["neck_piv"], P["neck_deg"], view)
    bx_off = ox - (10 if abs(P["neck_deg"]) >= 0.8 else 0)
    by_off = oy - (4 if abs(P["neck_deg"]) >= 0.8 else 0)

    piv_body = (ox + sp["seat"][0], oy + 45)
    pitch_deg = P["pitch"] if not (is_front or is_back) else 0.0

    def to_cv(pt):
        return rot_pt((ox + pt[0], oy + pt[1]), piv_body, pitch_deg)

    nbase_l = sp["neck_piv"]
    if view in ("S", "N"):
        drop_px = max(0, round((P["neck_deg"] / 68.0) * (24.0 if is_front else 22.0)))
        poll_l = (sp["poll"][0], sp["poll"][1] + drop_px)
    else:
        poll_l = rot_pt(sp["poll"], sp["neck_piv"], P["neck_deg"])
    nb_cv = to_cv(nbase_l)
    pl_cv = to_cv(poll_l)
    tl_cv = to_cv(sp["tail"])

    canvas = np.zeros((h, w), dtype=np.uint8)

    body_full = np.zeros((h, w), dtype=np.uint8)
    y0s = max(0, -by_off); x0s = max(0, -bx_off)
    y1s = min(body_nod.shape[0], h - by_off); x1s = min(body_nod.shape[1], w - bx_off)
    if y0s < y1s and x0s < x1s:
        body_full[by_off + y0s:by_off + y1s, bx_off + x0s:bx_off + x1s] = body_nod[y0s:y1s, x0s:x1s]
    if abs(pitch_deg) >= 0.8:
        body_full = rotate_layer(body_full, piv_body, pitch_deg)

    def leg_endpoints(i: int):
        is_hind = i in (0, 2)
        is_far = i in (0, 1)
        hip_local = sp["hip"][1 if is_far else 0] if is_hind else sp["shld"][1 if is_far else 0]
        hip_cv = to_cv(hip_local)
        dx_f, lift_f = P["feet"][i]
        if is_front or is_back:
            fx = ox + hip_local[0]
            fy = ground_y - lift_f * 0.85
            if anim == "buck" and is_back and is_hind:
                fy -= 6.0 * (lift_f / 28.0 if lift_f else 0)
        else:
            base_x = ox + hip_local[0] + (-2 if is_hind else 1)
            fx = base_x + dx_f
            fy = ground_y - lift_f
        curl = min(1.0, max(0.0, lift_f / 14.0))
        l1 = sp["l1h"] if is_hind else sp["l1f"]
        l2 = sp["l2h"] if is_hind else sp["l2f"]
        return hip_cv, (fx, fy), is_hind, is_far, curl, l1, l2

    # 2. LAYER ORDER (canonical RIGHT-facing `d_right`):
    if is_front:
        draw_flowing_tail(canvas, tl_cv, d_right, anim, P["wave"], P["wind"], P["tail_flare"], P["tail_lash"])

    for i in (0, 1):
        hp, ft, is_hind, _, curl, l1, l2 = leg_endpoints(i)
        rasterize_leg_2d(canvas, hp, ft, l1, l2, is_hind, 1, shade_bias=2, curl=curl, front_view=(is_front or is_back), scale_w=0.90 if (is_front or is_back) else 0.96, seamless_top=False)

    if not is_front and not is_back:
        draw_flowing_tail(canvas, tl_cv, d_right, anim, P["wave"], P["wind"], P["tail_flare"], P["tail_lash"])

    canvas = np.where(body_full > 0, body_full, canvas)

    for i in (2, 3):
        hp, ft, is_hind, _, curl, l1, l2 = leg_endpoints(i)
        rasterize_leg_2d(canvas, hp, ft, l1, l2, is_hind, 1, shade_bias=0, curl=curl, front_view=(is_front or is_back), scale_w=0.94 if (is_front or is_back) else 1.0, seamless_top=(not is_front and not is_back))

    draw_flowing_mane(canvas, nb_cv, pl_cv, d_right, anim, P["wave"], P["wind"], P["mane_toss"], P["graze_k"])

    if is_back:
        draw_flowing_tail(canvas, tl_cv, d_right, anim, P["wave"], P["wind"], P["tail_flare"], P["tail_lash"])

    seat_l = to_cv(sp["seat"])
    seat_x, seat_y = round(seat_l[0]), round(seat_l[1])

    # Mirror ONCE for SW (1), W (2), NW (3)!
    if flip:
        canvas = np.ascontiguousarray(canvas[:, ::-1])
        seat_x = (w - 1) - seat_x

    if with_rider:
        lean_k = 1.0 if anim in ("run", "leap") else (0.5 if anim == "canter" else 0.0)
        bh.add_rider_leg_2d(canvas, d, seat_x, seat_y, lean_k=lean_k)
        bh.apply_front_neck_mask(canvas, d, seat_x, seat_y)

    # Clean outer 1px dark ink outline wrapping entire silhouette!
    on = canvas > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    canvas_ev = (canvas > 0) & ((canvas & 1) == 0)
    pe = np.pad(canvas_ev, 1, constant_values=False)
    ring_ev = (pe[:-2, 1:-1] | pe[2:, 1:-1] | pe[1:-1, :-2] | pe[1:-1, 2:]) & ring
    canvas[ring] = code_val("ink", 0)
    canvas[ring_ev] = code_val("ink", 0, front=1)
    return canvas, (int(seat_x), int(seat_y))


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    # 1. Load our gorgeous crisp hand-drawn 2D Octopath II standing masters (bare & saddled!)
    b_e_st, _, _, _ = bh.split4(bh.P_SIDE)
    b_s_st, b_n_st, b_se_st, b_ne_st = bh.split4(bh.P_ANG)
    g_e_st, g_s_st, g_se_st, g_ne_st = bh.split4(bh.P_TACK)
    g_n_st, _, _, _ = bh.split4(bh.P_TACK_ACT)

    def make_clean(im, view, geared):
        sp = SPEC[view]
        fitted = bh.fit_down(im, sp["th"], sp["mw"])
        enc = bh.encode_zones(fitted, view, "stand", geared)
        clean, _ = extract_clean_body(enc, view)
        return clean

    clean_bare = {
        "E": make_clean(b_e_st, "E", False),
        "SE": make_clean(b_se_st, "SE", False),
        "NE": make_clean(b_ne_st, "NE", False),
        "S": make_clean(b_s_st, "S", False),
        "N": make_clean(b_n_st, "N", False),
    }
    clean_gear = {
        "E": make_clean(g_e_st, "E", True),
        "SE": make_clean(g_se_st, "SE", True),
        "NE": make_clean(g_ne_st, "NE", True),
        "S": make_clean(g_s_st, "S", True),
        "N": make_clean(g_n_st, "N", True),
    }

    # Exact animation tables matching sprite.js & previous sheet.json
    SETS = {
        "bare": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("dip", 9, 3), ("graze", 3.2, 5), ("swat", 11, 10), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("rear", 9, 5)],
        "gear": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("dip", 9, 3), ("graze", 3.2, 5), ("swat", 11, 10), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("rear", 9, 5)],
        "ride": [("stand", 2.2, 4), ("flick", 11, 12), ("shake", 13, 15), ("walk", 10.6, 8), ("trot", 14, 8), ("canter", 13.5, 8), ("run", 19, 10), ("leap", 1, 5)],
        "wild": [("buck", 12, 10), ("rear", 9, 6)],
    }
    DIR_VIEW = ["S", "SE", "E", "NE", "N", "NE", "E", "SE"]

    info = {"k": K, "dirs": 8, "lines": 4, "zones": ZONES, "shades": 6, "sets": {}}
    OUT_ANIM.mkdir(parents=True, exist_ok=True)
    for set_name, anims in SETS.items():
        meta = SET_META[set_name]
        w, h, foot, lines = meta["w"], meta["h"], meta["foot"], meta["lines"]
        bank = clean_gear if set_name in ("gear", "ride") else clean_bare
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
            view = DIR_VIEW[d]
            d_seats = []
            for idx, (an, f, cnt) in enumerate(seq):
                cell, seat_uv = render_frame(bank[view], view, d, w, h, foot, an, f, cnt, with_rider)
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
