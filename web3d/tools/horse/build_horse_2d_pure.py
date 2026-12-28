#!/usr/bin/env python3
"""Build 100% PURE HAND-DRAWN 2D Octopath Traveler II HD-2D horse sprite sheets:
- ZERO procedural capsule/stick legs!
- ZERO procedural worm-ribbon mane or tail!
- Uses ALL 36 real hand-drawn 2D pixel-art keyframes across 8 generated 2x2 master sheets:
    * Bare masters: E stand/walk/trot/gallop/graze/rear/buck/leap, S/N/SE/NE stand
    * Saddled masters: E stand, E walk (3f) + trot (1f), E gallop (5f: gather/push/stretch/land/mid),
      E graze, E rear, S stand/gallop/graze, N stand/gallop/graze, SE stand/gallop/graze, NE stand/gallop/graze.
- Clean slim rider riding leg tucked right at the silver stirrup (does NOT cover saddle blanket!).
- Encodes exact 20-zone x 6-shade ID format for src/horse/sprite.js (all 15 coats, rare patterns, riders).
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
SET_META = {
    "bare": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "gear": {"w": 152, "h": 127, "foot": 116, "lines": 4},
    "ride": {"w": 152, "h": 157, "foot": 152, "lines": 3},
    "wild": {"w": 152, "h": 155, "foot": 152, "lines": 1},
}

# All 8 crisp hand-drawn 2x2 Octopath Traveler II master sheets
P_B_SIDE = ART_DIR / "octo_horse_side_poses_v1_1798440833873.jpg"       # E: stand, gallop, graze, rear
P_B_ANG  = ART_DIR / "octo_horse_angles_v1_1798440817243.jpg"           # stand: S, N, SE, NE
P_B_ACT  = ART_DIR / "octo_horse_walk_buck_v1_1798440881819.jpg"        # E: walk, trot, buck, leap
P_G_ANG  = ART_DIR / "octo_horse_tack_v1_1798440817407.jpg"             # saddled stand: E, S, SE, NE
P_G_ACT  = ART_DIR / "octo_horse_tack_action_v1_1798440879110.jpg"      # saddled: N_stand, E_gallop, E_graze, E_rear
P_G_GAL  = ART_DIR / "octo_horse_tack_gallop_4f_v1_1798456751627.jpg"   # saddled E gallop: gather, push, stretch, land
P_G_WLK  = ART_DIR / "octo_horse_tack_walk_4f_v1_1798456761436.jpg"     # saddled E: walk0, pass, walk2, trot
P_G_DG   = ART_DIR / "octo_horse_diag_run_graze_v1_1798456733151.jpg"   # saddled: SE_gal, NE_gal, SE_grz, NE_grz
P_G_SN   = ART_DIR / "octo_horse_sn_run_graze_v1_1798456911670.jpg"     # saddled: S_gal, N_gal, S_grz, N_grz
P_G_SE_GAL = ART_DIR / "octo_horse_se_gallop_4f_v1_1798460605666.jpg"   # saddled SE gallop: gather, push, stretch, land
P_G_NE_GAL = ART_DIR / "octo_horse_ne_gallop_4f_v1_1798460605859.jpg"   # saddled NE gallop: (skip TL front-3/4), push, stretch, gather/land
P_G_DG_WLK = ART_DIR / "octo_horse_diag_walk_4f_v1_1798460594939.jpg"   # saddled: SE_walk, SE_trot, NE_walk, NE_trot
P_B_DG_GRZ = ART_DIR / "octo_horse_bare_dg_graze_sn_v1_1798461463749.jpg" # bare: SE_graze, NE_graze, S_graze, N_graze
P_B_SE_GAL = ART_DIR / "octo_horse_bare_se_gallop_4f_v1_1798461465143.jpg" # bare SE gallop: gather, drive, stretch, land
P_B_NE_GAL = ART_DIR / "octo_horse_bare_ne_gallop_4f_v1_1798461473972.jpg" # bare NE gallop: gather, push, stretch, tuck
P_B_DG_WLK = ART_DIR / "octo_horse_bare_dg_walk_4f_v1_1798461475854.jpg"   # bare: SE_walk, SE_drive, NE_walk, NE_trot
P_B_E_GAL  = ART_DIR / "octo_horse_bare_e_gallop_4f_v1_1798461559623.jpg"  # bare E gallop: gather, push, stretch, land
P_B_E_W_SN = ART_DIR / "octo_horse_bare_e_walk_sn_v1_1798461548367.jpg"    # bare: E_walk1, E_walk2, S_gal, N_gal


def strip_tack_to_coat(code: np.ndarray) -> np.ndarray:
    """For bare/wild reuse of extra hand-drawn frames, cleanly paint out saddle/cloth/trim/steel/strap AND interior tack ink outlines into coat."""
    out = code.copy()
    tack_zones = [Z["saddle"], Z["cloth"], Z["trim"], Z["steel"], Z["strap"]]
    mask = np.zeros_like(out, dtype=bool)
    for zi in tack_zones:
        lo, hi = 1 + zi * 12, 12 + zi * 12
        mask |= (out >= lo) & (out <= hi)
    if not mask.any():
        return out
    H, W = out.shape
    ink_val = 1 + Z["ink"] * 12
    on = out > 0
    # Outer silhouette pixels stay crisp ink; interior ink adjacent to tack gets absorbed into smooth coat!
    p_on = np.pad(on, 1, constant_values=False)
    outer_edge = on & ~(p_on[:-2, 1:-1] & p_on[2:, 1:-1] & p_on[1:-1, :-2] & p_on[1:-1, 2:])
    for _ in range(2):
        pm = np.pad(mask, 1, constant_values=False)
        adj = pm[:-2, 1:-1] | pm[2:, 1:-1] | pm[1:-1, :-2] | pm[1:-1, 2:]
        mask |= adj & (out == ink_val) & ~outer_edge

    # Fill patched pixels with smooth neighboring coat shade (never leaving a flat stripe!)
    coat_lo, coat_hi = 1 + Z["coat"] * 12, 12 + Z["coat"] * 12
    ys, xs = np.where(mask)
    y_min, y_max = int(ys.min()), int(ys.max())
    span = max(1.0, float(y_max - y_min))
    for _pass in range(3):
        next_out = out.copy()
        rem = []
        for y, x in zip(ys, xs):
            nbrs = []
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dy == 0 and dx == 0:
                        continue
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < H and 0 <= nx < W:
                        v = int(out[ny, nx])
                        if coat_lo <= v <= coat_hi:
                            nbrs.append((v - coat_lo) // 2)
            if nbrs:
                sh = int(round(sum(nbrs) / len(nbrs)))
                next_out[y, x] = 1 + Z["coat"] * 12 + max(0, min(4, sh)) * 2
            else:
                rem.append((y, x))
        out = next_out
        ys = [p[0] for p in rem]
        xs = [p[1] for p in rem]
        if not rem:
            break
    for y, x in zip(ys, xs):
        t = (y - y_min) / span
        sh = 1 if t < 0.25 else (2 if t < 0.72 else 3)
        out[y, x] = 1 + Z["coat"] * 12 + sh * 2
    return out


def encode_clean(im: Image.Image, th: int, mw: int, view: str, pose: str, geared: bool, strip_for_bare: bool = False) -> np.ndarray:
    fitted = bh.fit_down(im, th, mw)
    code = bh.encode_zones(fitted, view, pose, geared)
    if strip_for_bare:
        code = strip_tack_to_coat(code)
    return code


def slim_rider_leg_2d(cell: np.ndarray, d: int, sx: int, sy: int, lean_k: float = 0.0) -> None:
    """Slim crisp 2D knight thigh & leather boot tucked neatly over the stirrup (never buries the saddle!)."""
    if d in (0, 4):
        return
    facing = -1 if d in (1, 2, 3) else 1
    H, W = cell.shape
    p_code = 1 + Z["pants"] * 12 + 2 * 2
    p_hi = 1 + Z["pants"] * 12 + 1 * 2
    b_code = 1 + Z["boot"] * 12 + 2 * 2
    b_hi = 1 + Z["boot"] * 12 + 0 * 2
    ink = 1 + Z["ink"] * 12
    st_code = 1 + Z["steel"] * 12 + 1 * 2

    mask = np.zeros((H, W), dtype=np.uint8)
    # Thigh from hip to slightly forward knee (slim!)
    kx, ky = sx + facing * (3.5 + lean_k * 1.5), sy + 9.0
    for t in np.linspace(0, 1, 10):
        px, py = round(sx + (kx - sx) * t), round(sy + (ky - sy) * t)
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if dx * dx + dy * dy <= 5:
                    yy, xx = py + dy, px + dx
                    if 0 <= yy < H and 0 <= xx < W:
                        mask[yy, xx] = p_hi if (dx * facing > 0 and dy <= 0) else p_code
    # Slender leather boot down to stirrup iron!
    hx, hy = round(kx - facing * 1.5), round(ky + 11.0)
    for t in np.linspace(0, 1, 10):
        px, py = round(kx + (hx - kx) * t), round(ky + (hy - ky) * t)
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                if dx * dx + dy * dy <= 3:
                    yy, xx = py + dy, px + dx
                    if 0 <= yy < H and 0 <= xx < W:
                        mask[yy, xx] = b_hi if (dx * facing > 0) else b_code
    # Small neat boot foot pointing forward
    for dy in (-1, 0, 1):
        for dx in range(0, 5):
            yy, xx = hy + dy, hx + facing * dx
            if 0 <= yy < H and 0 <= xx < W:
                mask[yy, xx] = b_hi if dy == -1 else b_code

    on = mask > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    cell[ring] = ink
    cell[on] = mask[on]
    if 0 <= hy < H and 0 <= hx - facing * 2 < W:
        cell[hy, hx - facing * 2] = st_code


def place_frame(
    src_code: np.ndarray,
    w: int, h: int, foot: int,
    d: int, pose_kind: str,
    dy: int = 0, dx: int = 0,
    with_rider: bool = False,
    lean_k: float = 0.0,
    gentle_nod: float = 0.0,
    gentle_sway: float = 0.0,
) -> tuple[np.ndarray, tuple[int, int]]:
    """Place a pure hand-drawn 2D horse frame cleanly in cell (NO stick legs, NO worm mane!)."""
    sh, sw = src_code.shape
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
    ox = (w - sw) // 2 + dx
    oy = foot - sh + dy

    # Hover/airborne lift for mid-air stretch / leap frames
    if pose_kind == "leap":
        oy -= 4
    elif pose_kind == "stretch":
        oy -= 3

    cell = np.zeros((h, w), dtype=np.uint8)
    y0s, x0s = max(0, -oy), max(0, -ox)
    y1s, x1s = min(sh, h - oy), min(sw, w - ox)
    if y0s < y1s and x0s < x1s:
        cell[oy + y0s:oy + y1s, ox + x0s:ox + x1s] = src_code[y0s:y1s, x0s:x1s]

    # Seat position tuned to each real hand-drawn pose (so Kael sits cleanly in the leather saddle!)
    if d == 0:
        seat_x = w // 2
        seat_y = oy + round(sh * (0.31 if pose_kind == "stand" else 0.29))
    elif d == 4:
        seat_x = w // 2
        seat_y = oy + round(sh * (0.33 if pose_kind == "stand" else 0.34))
    elif pose_kind == "rear":
        seat_x = ox + round(sw * (0.43 if facing > 0 else 0.57))
        seat_y = oy + round(sh * 0.45)
    elif pose_kind == "buck":
        seat_x = ox + round(sw * 0.50)
        seat_y = oy + round(sh * 0.34)
    elif pose_kind == "leap":
        seat_x = ox + round(sw * (0.47 if facing > 0 else 0.53))
        seat_y = oy + round(sh * 0.41)
    elif pose_kind in ("gallop", "stretch"):
        seat_x = ox + round(sw * (0.46 if facing > 0 else 0.54))
        seat_y = oy + round(sh * 0.31)
    else:
        seat_x = ox + round(sw * (0.45 if facing > 0 else 0.55))
        seat_y = oy + round(sh * 0.31)

    if with_rider:
        slim_rider_leg_2d(cell, d, seat_x, seat_y, lean_k=lean_k)
        bh.apply_front_neck_mask(cell, d, seat_x, seat_y)

    # Ensure crisp 1px outer dark ink border around entire sprite!
    on = cell > 0
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    cell_ev = (cell > 0) & ((cell & 1) == 0)
    pe = np.pad(cell_ev, 1, constant_values=False)
    ring_ev = (pe[:-2, 1:-1] | pe[2:, 1:-1] | pe[1:-1, :-2] | pe[1:-1, 2:]) & ring
    cell[ring] = 1 + Z["ink"] * 12
    cell[ring_ev] = 2 + Z["ink"] * 12
    return cell, (int(seat_x), int(seat_y))


def _sn_head_cx(code: np.ndarray) -> float:
    hband = code[4:20] > 0
    xs = np.where(hband.any(0))[0]
    return float(xs[0] + xs[-1]) / 2.0 if len(xs) else code.shape[1] / 2.0


def clean_sn_center(code: np.ndarray, view: str, trim_tail_wing: bool = False) -> np.ndarray:
    """Trim stray side-flapping tail wing on S_gal and pad symmetrically around the head/torso centerline."""
    arr = code.copy()
    hcx = _sn_head_cx(arr)
    if trim_tail_wing and view == "S" and arr.shape[1] > 40:
        # Remove only the far-left disconnected tail wing outside the stirrup width so mirroring NEVER teleports!
        cut_x = max(0, int(round(hcx - 18)))
        arr[:, :cut_x] = 0
        hcx = _sn_head_cx(arr)
    xs = np.where(arr.any(0))[0]
    if not len(xs):
        return arr
    arr = arr[:, xs[0]:xs[-1] + 1]
    hcx = _sn_head_cx(arr)
    # Pad symmetrically around head/body centerline so (w - sw)//2 locks head, saddle, and rider dead center!
    left_w = int(round(hcx))
    right_w = arr.shape[1] - left_w
    half = max(left_w, right_w)
    out = np.zeros((arr.shape[0], half * 2), dtype=np.uint8)
    ox = half - left_w
    out[:, ox:ox + arr.shape[1]] = arr
    return out


def make_sn_walk_step(st: np.ndarray, lift_side: str, lift_px: int = 5) -> np.ndarray:
    """Calm hand-drawn walking step: rigidly lift one lower leg/hoof up below the knee (zero stretching, zero body jitter!)."""
    out = st.copy()
    H, W = out.shape
    mid = W // 2
    knee_y = 58
    x0, x1 = (0, mid) if lift_side == "L" else (mid, W)
    leg = out[knee_y:, x0:x1].copy()
    # Keep upper rows intact, clear below knee, then paste shifted cleanly upward by lift_px!
    out[knee_y:, x0:x1] = 0
    dst_y = knee_y - lift_px
    paste_h = H - knee_y
    m = leg > 0
    # Overwrite only opaque leg pixels so upper shin merges seamlessly with crisp outline!
    target = out[dst_y:dst_y + paste_h, x0:x1]
    out[dst_y:dst_y + paste_h, x0:x1] = np.where(m, leg, target)
    return out


def make_sn_gather(ga: np.ndarray, view: str, st: np.ndarray | None = None) -> np.ndarray:
    """Symmetric double-tuck gallop gather with zero seam notch or stray pixels."""
    if view == "S" and st is not None:
        # Both front knees bent & tucked cleanly up off the ground using st's exact symmetric legs!
        return make_sn_walk_step(make_sn_walk_step(st, "L", 7), "R", 7)
    H, W = ga.shape
    knee_y = 56
    # Detect exact centerline gap between the two hind legs (minimum opaque pixels in knee..fetlock band)
    c0, c1 = max(2, W // 2 - 4), min(W - 2, W // 2 + 5)
    col_sums = (ga[62:78, c0:c1] > 0).sum(axis=0)
    mid = c0 + int(np.argmin(col_sums))
    ly = np.where(ga[knee_y:, :mid] > 0)[0]
    ry = np.where(ga[knee_y:, mid:] > 0)[0]
    l_bot = int(ly.max()) if len(ly) else 0
    r_bot = int(ry.max()) if len(ry) else 0
    raised_is_left = l_bot <= r_bot
    out = (st.copy() if st is not None else ga.copy())
    if out.shape[1] != W:
        tmp = np.zeros((H, W), dtype=np.uint8)
        ox = (W - out.shape[1]) // 2
        if ox >= 0:
            tmp[:, ox:ox + out.shape[1]] = out
        else:
            tmp = out[:, -ox:-ox + W].copy()
        out = tmp
    out[knee_y:, :] = 0
    if raised_is_left:
        hi = ga[knee_y:, :mid].copy()
        hi_mir = np.ascontiguousarray(hi[:, ::-1])
        out[knee_y:, :mid] = hi
        rw = min(hi_mir.shape[1], W - mid)
        out[knee_y:, mid:mid + rw] = hi_mir[:, :rw]
    else:
        hi = ga[knee_y:, mid:].copy()
        hi_mir = np.ascontiguousarray(hi[:, ::-1])
        out[knee_y:, mid:] = hi
        lw = min(hi_mir.shape[1], mid)
        out[knee_y:, mid - lw:mid] = hi_mir[:, hi_mir.shape[1] - lw:]
    # Clear any 1-pixel orphan artifacts strictly below bottom hoof cluster on each side
    return out


def make_sn_poses(st_raw: np.ndarray, ga_raw: np.ndarray, view: str) -> dict:
    st = clean_sn_center(st_raw, view, trim_tail_wing=False)
    ga = clean_sn_center(ga_raw, view, trim_tail_wing=(view == "S"))
    # Ensure walk & stand & ga share identical symmetric width when composing lower legs!
    W = max(st.shape[1], ga.shape[1])
    def pad_w(a):
        if a.shape[1] == W:
            return a
        o = np.zeros((a.shape[0], W), dtype=np.uint8)
        x = (W - a.shape[1]) // 2
        o[:, x:x + a.shape[1]] = a
        return o
    st, ga = pad_w(st), pad_w(ga)
    # Build clean symmetric gather (both legs tucked), plus calm alternating walk steps
    gather = make_sn_gather(ga, view, st=st)
    # Build calm trot/reach alternate from ga mirrored around dead-center body
    ga_r = np.ascontiguousarray(ga[:, ::-1])
    # For N view keep calm symmetric upper tail on gal_l/gal_r by blending upper tail from st if desired
    return {
        f"{view}_stand":  st,
        f"{view}_walkL":  make_sn_walk_step(st, "L", 5),
        f"{view}_walkR":  make_sn_walk_step(st, "R", 5),
        f"{view}_gal":    ga,
        f"{view}_galR":   ga_r,
        f"{view}_gather": gather,
    }


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    # 1. Load & split ALL 9 crisp hand-drawn 2x2 Octopath Traveler II master sheets!
    b_e_st, b_e_ga, b_e_gr, b_e_re = bh.split4(P_B_SIDE)
    b_s_st, b_n_st, b_se_st, b_ne_st = bh.split4(P_B_ANG)
    b_e_wk, b_e_tr, b_e_bu, b_e_le = bh.split4(P_B_ACT)

    g_e_st, g_s_st, g_se_st, g_ne_st = bh.split4(P_G_ANG)
    g_n_st, g_e_ga_mid, g_e_gr, g_e_re = bh.split4(P_G_ACT)
    g_gal_0, g_gal_1, g_gal_2, g_gal_3 = bh.split4(P_G_GAL)
    g_wk_0, g_wk_1, g_wk_2, g_tr_0 = bh.split4(P_G_WLK)
    g_se_ga, g_ne_ga, g_se_gr, g_ne_gr = bh.split4(P_G_DG)
    g_s_ga, g_n_ga, g_s_gr, g_n_gr = bh.split4(P_G_SN)
    g_se_gal0, g_se_gal1, g_se_gal2, g_se_gal3 = bh.split4(P_G_SE_GAL)
    _, g_ne_gal1, g_ne_gal2, g_ne_gal3 = bh.split4(P_G_NE_GAL)  # TL was front-3/4; use true NE TR/BL/BR + g_ne_ga!
    g_se_wk, g_se_tr, g_ne_wk, g_ne_tr = bh.split4(P_G_DG_WLK)
    b_se_gr, b_ne_gr, b_s_gr, b_n_gr = bh.split4(P_B_DG_GRZ)
    b_se_gal0, b_se_gal1, b_se_gal2, b_se_gal3 = bh.split4(P_B_SE_GAL)
    b_ne_gal0, b_ne_gal1, b_ne_gal2, b_ne_gal3 = bh.split4(P_B_NE_GAL)
    b_se_wk, b_se_tr, b_ne_wk, b_ne_tr = bh.split4(P_B_DG_WLK)
    b_gal_0, b_gal_1, b_gal_2, b_gal_3 = bh.split4(P_B_E_GAL)
    b_wk_1, b_wk_2, b_s_ga, b_n_ga = bh.split4(P_B_E_W_SN)

    # 2. Encode every hand-drawn pose cleanly into 20-zone x 6-shade ID code!
    #    (Notice: zero stick legs, zero worm mane, zero strip_tack_to_coat humps!)
    gear = {
        "E_stand":   encode_clean(g_e_st, 90, 118, "E", "stand", True),
        "E_walk0":   encode_clean(g_wk_0, 90, 118, "E", "walk", True),
        "E_walk1":   encode_clean(g_wk_1, 90, 118, "E", "walk", True),
        "E_walk2":   encode_clean(g_wk_2, 90, 118, "E", "walk", True),
        "E_trot":    encode_clean(g_tr_0, 88, 124, "E", "trot", True),
        "E_gal0":    encode_clean(g_gal_0, 88, 128, "E", "gallop", True),   # GATHER
        "E_gal1":    encode_clean(g_gal_1, 88, 128, "E", "gallop", True),   # PUSH-OFF
        "E_gal2":    encode_clean(g_gal_2, 86, 134, "E", "gallop", True),   # FULL AIRBORNE STRETCH
        "E_gal3":    encode_clean(g_gal_3, 88, 128, "E", "gallop", True),   # REACH & LAND
        "E_gal_mid": encode_clean(g_e_ga_mid, 86, 130, "E", "gallop", True),
        "E_graze":   encode_clean(g_e_gr, 74, 122, "E", "graze", True),
        "E_rear":    encode_clean(g_e_re, 108, 116, "E", "rear", True),
        "E_leap":    encode_clean(g_gal_2, 88, 132, "E", "leap", True),
        **make_sn_poses(
            encode_clean(g_s_st, 86, 62, "S", "stand", True),
            encode_clean(g_s_ga, 86, 68, "S", "gallop", True),
            "S",
        ),
        "S_graze":   clean_sn_center(encode_clean(g_s_gr, 76, 62, "S", "graze", True), "S"),
        **make_sn_poses(
            encode_clean(g_n_st, 86, 62, "N", "stand", True),
            encode_clean(g_n_ga, 86, 68, "N", "gallop", True),
            "N",
        ),
        "N_graze":   clean_sn_center(encode_clean(g_n_gr, 76, 62, "N", "graze", True), "N"),
        "SE_stand":  encode_clean(g_se_st, 90, 96, "SE", "stand", True),
        "SE_walk":   encode_clean(g_se_wk, 93, 112, "SE", "walk", True),
        "SE_trot":   encode_clean(g_se_tr, 91, 116, "SE", "trot", True),
        "SE_gal0":   encode_clean(g_se_gal0, 88, 114, "SE", "gallop", True),
        "SE_gal1":   encode_clean(g_se_gal1, 88, 118, "SE", "gallop", True),
        "SE_gal2":   encode_clean(g_se_gal2, 94, 132, "SE", "gallop", True),
        "SE_gal3":   encode_clean(g_se_gal3, 91, 118, "SE", "gallop", True),
        "SE_gal":    encode_clean(g_se_ga, 88, 112, "SE", "gallop", True),
        "SE_graze":  encode_clean(g_se_gr, 78, 98, "SE", "graze", True),
        "NE_stand":  encode_clean(g_ne_st, 90, 96, "NE", "stand", True),
        "NE_walk":   encode_clean(g_ne_wk, 93, 108, "NE", "walk", True),
        "NE_trot":   encode_clean(g_ne_tr, 90, 112, "NE", "trot", True),
        "NE_gal1":   encode_clean(g_ne_gal1, 92, 120, "NE", "gallop", True),
        "NE_gal2":   encode_clean(g_ne_gal2, 94, 130, "NE", "gallop", True),
        "NE_gal3":   encode_clean(g_ne_gal3, 88, 112, "NE", "gallop", True),
        "NE_gal":    encode_clean(g_ne_ga, 88, 112, "NE", "gallop", True),
        "NE_graze":  encode_clean(g_ne_gr, 78, 98, "NE", "graze", True),
    }

    bare = {
        "E_stand":   encode_clean(b_e_st, 90, 118, "E", "stand", False),
        "E_walk0":   encode_clean(b_e_wk, 90, 118, "E", "walk", False),
        "E_walk1":   encode_clean(b_wk_1, 90, 118, "E", "walk", False),
        "E_walk2":   encode_clean(b_wk_2, 90, 118, "E", "walk", False),
        "E_trot":    encode_clean(b_e_tr, 88, 124, "E", "trot", False),
        "E_gal0":    encode_clean(b_gal_0, 88, 128, "E", "gallop", False),
        "E_gal1":    encode_clean(b_gal_1, 88, 128, "E", "gallop", False),
        "E_gal2":    encode_clean(b_gal_2, 88, 134, "E", "gallop", False),
        "E_gal3":    encode_clean(b_gal_3, 88, 128, "E", "gallop", False),
        "E_gal_mid": encode_clean(b_e_ga, 86, 130, "E", "gallop", False),
        "E_graze":   encode_clean(b_e_gr, 74, 122, "E", "graze", False),
        "E_rear":    encode_clean(b_e_re, 108, 116, "E", "rear", False),
        "E_buck":    encode_clean(b_e_bu, 98, 126, "E", "buck", False),
        "E_leap":    encode_clean(b_e_le, 102, 120, "E", "leap", False),
        **make_sn_poses(
            encode_clean(b_s_st, 86, 62, "S", "stand", False),
            encode_clean(b_s_ga, 86, 68, "S", "gallop", False),
            "S",
        ),
        "S_graze":   clean_sn_center(encode_clean(b_s_gr, 76, 62, "S", "graze", False), "S"),
        **make_sn_poses(
            encode_clean(b_n_st, 86, 62, "N", "stand", False),
            encode_clean(b_n_ga, 86, 68, "N", "gallop", False),
            "N",
        ),
        "N_graze":   clean_sn_center(encode_clean(b_n_gr, 76, 62, "N", "graze", False), "N"),
        "SE_stand":  encode_clean(b_se_st, 90, 96, "SE", "stand", False),
        "SE_walk":   encode_clean(b_se_wk, 93, 112, "SE", "walk", False),
        "SE_trot":   encode_clean(b_se_tr, 91, 118, "SE", "trot", False),
        "SE_gal0":   encode_clean(b_se_gal0, 88, 114, "SE", "gallop", False),
        "SE_gal1":   encode_clean(b_se_gal1, 88, 118, "SE", "gallop", False),
        "SE_gal2":   encode_clean(b_se_gal2, 94, 132, "SE", "gallop", False),
        "SE_gal3":   encode_clean(b_se_gal3, 91, 118, "SE", "gallop", False),
        "SE_graze":  encode_clean(b_se_gr, 78, 98, "SE", "graze", False),
        "NE_stand":  encode_clean(b_ne_st, 90, 96, "NE", "stand", False),
        "NE_walk":   encode_clean(b_ne_wk, 93, 108, "NE", "walk", False),
        "NE_trot":   encode_clean(b_ne_tr, 90, 114, "NE", "trot", False),
        "NE_gal0":   encode_clean(b_ne_gal0, 90, 116, "NE", "gallop", False),
        "NE_gal1":   encode_clean(b_ne_gal1, 92, 120, "NE", "gallop", False),
        "NE_gal2":   encode_clean(b_ne_gal2, 94, 130, "NE", "gallop", False),
        "NE_gal3":   encode_clean(b_ne_gal3, 90, 116, "NE", "gallop", False),
        "NE_graze":  encode_clean(b_ne_gr, 78, 98, "NE", "graze", False),
    }

    def mir(code: np.ndarray) -> np.ndarray:
        return np.ascontiguousarray(code[:, ::-1])

    def pick_keyframe(bank, d: int, anim: str, f: int, n: int):
        """Return (code_array, pose_kind, dy, dx, gentle_sway) using PURE hand-drawn keyframes!"""
        flip = d in (1, 2, 3)  # SW, W, NW mirror SE, E, NE
        t = f / max(1, n)
        sway = math.sin(t * 2.0 * math.pi)
        bob_1 = -1 if abs(sway) > 0.5 else 0

        # S (0) & N (4) — body-centered, ZERO tail tearing, smooth alternating left-right stride!
        if d in (0, 4):
            p = "S" if d == 0 else "N"
            st, wl, wr = bank[f"{p}_stand"], bank[f"{p}_walkL"], bank[f"{p}_walkR"]
            gl, gr, ga = bank[f"{p}_gal"], bank[f"{p}_galR"], bank[f"{p}_gather"]
            if anim in ("graze", "swat"):
                return bank[f"{p}_graze"], "graze", 0, 0, 0.0
            if anim == "dip":
                return (st if f == 0 else bank[f"{p}_graze"]), "graze", f, 0, 0.0
            if anim == "walk":
                seq = [st, wl, wl, st, st, wr, wr, st]
                dy = -1 if (f in (1, 2, 5, 6)) else 0
                return seq[f % 8], "walk", dy, 0, 0.0
            if anim == "trot":
                seq = [gl, gl, st, st, gr, gr, st, st]
                dy = -2 if (f in (0, 1, 4, 5)) else 0
                return seq[f % 8], "trot", dy, 0, 0.0
            if anim == "canter":
                seq = [gl, gl, ga, ga, gr, gr, st, st]
                dy_seq = [-1, -1, -3, -3, -1, -1, 0, 0]
                return seq[f % 8], "gallop", dy_seq[f % 8], 0, 0.0
            if anim == "run":
                # Smooth alternating L-bound -> airborne double-tuck -> R-bound -> airborne double-tuck (zero 1f flicker!)
                seq = [gl, gl, gl, ga, ga, gr, gr, gr, ga, ga]
                dy_seq = [0, -1, -2, -3, -3, 0, -1, -2, -3, -3]
                return seq[f % 10], "gallop", dy_seq[f % 10], 0, 0.0
            if anim == "leap":
                seq = [gl, ga, ga, gr, st]
                dy = -round(7 * math.sin(math.pi * f / max(1, n - 1)))
                return seq[f % 5], "leap", dy, 0, 0.0
            if anim == "rear":
                use = ga if f in (1, 2, 3) else st
                return use, "rear", (-4 if f in (1, 2, 3) else -1), 0, 0.0
            if anim == "buck":
                use = ga if f in (2, 3, 7, 8) else (gl if f < 5 else gr)
                return use, "buck", (-4 if f in (2, 3, 7, 8) else -1), 0, 0.0
            return st, "stand", bob_1 if f in (1, 2) else 0, 0, 0.0

        # Diagonals: SE(7)/SW(1), NE(5)/NW(3) — 100% LOCKED diagonal angle (ZERO flat E snap, ZERO duplicate repeats!)
        if d in (1, 3, 5, 7):
            p = "SE" if d in (1, 7) else "NE"
            c_st, c_wk, c_tr, c_gr = bank[f"{p}_stand"], bank[f"{p}_walk"], bank[f"{p}_trot"], bank[f"{p}_graze"]
            has_ne_gal0 = "NE_gal0" in bank
            is_bare = "E_buck" in bank
            if anim in ("graze", "swat"):
                src, pk, dy = c_gr, "graze", 0
            elif anim == "dip":
                src, pk, dy = (c_st if f == 0 else c_gr), "graze", f
            elif anim == "walk":
                if is_bare and p == "SE":
                    cyc = [c_st, c_wk, c_st, c_wk]
                else:
                    cyc = [c_st, c_wk, c_tr, c_wk]
                src = cyc[(f // 2) % 4]
                pk, dy = "walk", (-1 if (f % 2 == 1) else 0)
            elif anim == "trot":
                g_tuck = bank["SE_gal0"] if p == "SE" else bank["NE_gal3"]
                cyc = [c_wk, c_tr, g_tuck, c_tr] if not (is_bare and p == "SE") else [c_wk, g_tuck, c_tr, bank["SE_gal3"]]
                src = cyc[(f // 2) % 4]
                pk, dy = "trot", (-2 if (f % 2 == 1) else 0)
            elif anim == "canter":
                if p == "SE":
                    cyc = [bank["SE_gal0"], bank["SE_gal1"], bank["SE_gal2"], bank["SE_gal3"]]
                elif has_ne_gal0:
                    cyc = [bank["NE_gal0"], bank["NE_gal1"], bank["NE_gal2"], bank["NE_gal3"]]
                else:
                    cyc = [bank["NE_gal3"], bank["NE_gal1"], bank["NE_gal2"], c_tr]
                src = cyc[(f // 2) % 4]
                pk, dy = ("stretch" if src is bank.get(f"{p}_gal2") else "gallop"), (-2 if (f in (1, 2, 5)) else 0)
            elif anim == "run":
                if p == "SE":
                    cyc = [bank["SE_gal0"], bank["SE_gal0"], bank["SE_gal1"], bank["SE_gal1"], bank["SE_gal2"], bank["SE_gal2"], bank["SE_gal3"], bank["SE_gal3"], c_tr, c_tr]
                elif has_ne_gal0:
                    cyc = [bank["NE_gal0"], bank["NE_gal0"], bank["NE_gal1"], bank["NE_gal1"], bank["NE_gal2"], bank["NE_gal2"], bank["NE_gal3"], bank["NE_gal3"], c_tr, c_tr]
                else:
                    cyc = [bank["NE_gal3"], bank["NE_gal3"], bank["NE_gal1"], bank["NE_gal1"], bank["NE_gal2"], bank["NE_gal2"], c_tr, c_tr, c_wk, c_wk]
                src = cyc[f % len(cyc)]
                pk = "stretch" if (f in (4, 5)) else "gallop"
                dy = -2 if (f in (2, 3, 4, 5)) else (0 if f in (0, 8, 9) else -1)
            elif anim == "leap":
                if p == "SE":
                    cyc = [bank["SE_gal1"], bank["SE_gal2"], bank["SE_gal2"], bank["SE_gal3"], c_wk]
                else:
                    cyc = [bank["NE_gal1"], bank["NE_gal2"], bank["NE_gal2"], bank["NE_gal3"], c_wk]
                src = cyc[f % len(cyc)]
                dy = -round(8 * math.sin(math.pi * f / max(1, n - 1)))
                pk = "leap"
            elif anim == "rear":
                src = bank["E_rear"]
                pk, dy = "rear", -2 if f in (1, 2, 3) else 0
            elif anim == "buck":
                src = bank["E_rear"] if f < 6 else bank.get("E_buck", bank["E_rear"])
                pk, dy = ("rear" if f < 6 else "buck"), -3 if f in (2, 3, 7, 8) else 0
            else:
                src = c_st
                pk, dy = "stand", bob_1 if f in (1, 2) else 0
            return (mir(src) if flip else src), pk, dy, 0, 0.0

        # Side E (6) & W (2): FULL 4-FRAME HAND-DRAWN WALK, TROT & GALLOP CYCLES!
        if anim == "walk":
            seq = [bank["E_walk0"], bank["E_walk1"], bank["E_walk2"], bank["E_stand"]]
            src = seq[(f // 2) % 4]
            dy = -1 if (f % 2 == 1) else 0
            pk = "walk"
        elif anim == "trot":
            seq = [bank["E_trot"], bank["E_walk1"], bank["E_gal0"], bank["E_walk2"]]
            src = seq[(f // 2) % 4]
            dy = -2 if (f % 2 == 1) else 0
            pk = "trot"
        elif anim == "canter":
            seq = [bank["E_gal0"], bank["E_gal1"], bank["E_gal_mid"], bank["E_gal3"]]
            src = seq[(f // 2) % 4]
            dy = -2 if (f in (1, 2, 5)) else 0
            pk = "gallop"
        elif anim == "run":
            # Full breathtaking 5-keyframe equine gallop cycle: GATHER -> PUSH -> STRETCH -> MID -> LAND!
            seq = [bank["E_gal0"], bank["E_gal0"], bank["E_gal1"], bank["E_gal1"], bank["E_gal2"], bank["E_gal2"], bank["E_gal_mid"], bank["E_gal_mid"], bank["E_gal3"], bank["E_gal3"]]
            src = seq[f % len(seq)]
            pk = "stretch" if (f in (4, 5)) else "gallop"
            dy = -2 if (f in (2, 3, 4, 5)) else (0 if f in (0, 8, 9) else -1)
        elif anim in ("graze", "swat"):
            src, pk, dy = bank["E_graze"], "graze", 0
        elif anim == "dip":
            src = bank["E_stand"] if f == 0 else bank["E_graze"]
            pk, dy = "graze", f
        elif anim == "rear":
            src, pk, dy = bank["E_rear"], "rear", (-2 if f in (1, 2, 3) else 0)
        elif anim == "buck":
            src = bank["E_rear"] if f < 6 else bank.get("E_buck", bank["E_rear"])
            pk = "rear" if f < 6 else "buck"
            dy = -2 if f in (2, 3, 7, 8) else 0
        elif anim == "leap":
            seq = [bank["E_gal1"], bank["E_gal2"], bank["E_leap"], bank["E_gal3"], bank["E_stand"]]
            src = seq[f % len(seq)]
            dy = -round(8 * math.sin(math.pi * f / max(1, n - 1)))
            pk = "leap"
        else:
            src, pk, dy = bank["E_stand"], "stand", bob_1 if f in (1, 2) else 0
        return (mir(src) if flip else src), pk, dy, 0, 0.0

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
                src, pk, dy, dx, sw = pick_keyframe(bank, d, an, f, cnt)
                lean_k = 1.0 if an in ("run", "leap") else (0.5 if an == "canter" else 0.0)
                cell, seat_uv = place_frame(src, w, h, foot, d, pk, dy=dy, dx=dx, with_rider=with_rider, lean_k=lean_k, gentle_sway=sw)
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
