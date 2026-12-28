#!/usr/bin/env python3
"""Build crisp 2D Octopath Traveler II HD-2D sprites for:
1) Mutant Queen Bee Boss (boss_hd8/queen.png: 960x1920, 12x24 of 80x80 matching river_crab.png)
2) Corrupted 2D Beehive prop (hd2d/beehive_2d.png: 160x160)
3) Blacksmiths Garan & Smith (anim8/garan.png, ext/garan.png, anim8/smith.png, ext/smith.png)
   with true hand-drawn S, N, E turnaround masters, real walk/run skeletal stride, and real hammer swing!
"""
from collections import deque
from pathlib import Path
import math
import sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / "web3d/tools"
ASSETS = ROOT / "web3d/public/assets"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
SCRATCH = ART_DIR / "scratch"
sys.path.insert(0, str(TOOLS))

import rebuild_all_octo_sprites as rig
import build_deer_and_fishing_npcs as dnpc

QUEEN_MASTER = ART_DIR / "octo_bee_queen_angles_v1_1798441531185.jpg"
HIVE_MASTER = ART_DIR / "octo_beehive_2d_v1_1798441533364.jpg"
GARAN_MASTER = ART_DIR / "octo_garan_turnaround_v1_1798441658439.jpg"
SMITH_MASTER = ART_DIR / "octo_smith_turnaround_v1_1798441668703.jpg"

ACT_ROWS = rig.ACT_ROWS


def clean_magenta_wingsafe(img_rgb: Image.Image) -> Image.Image:
    """Chroma-key pure #FF00FF cleanly while preserving translucent pale-lavender insect wings."""
    arr = np.array(img_rgb.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    # Strict pure magenta detector (excludes pale lavender/iridescent wings where G is high!)
    mag_score = np.minimum(r, b) - g - 0.55 * np.abs(r - b)
    is_bg_cand = (mag_score > 70) & (r > 135) & (b > 135) & (g < 105)

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    # Enclosed pure-magenta gaps between legs / wing-roots / honeycombs
    inner_mag = (r > 195) & (b > 185) & (g < 70) & (np.abs(r - b) < 60)
    bg = visited | inner_mag

    rgba = np.dstack([arr.clip(0, 255).astype(np.uint8), np.where(bg, 0, 255).astype(np.uint8)])

    # Gentle edge despill (keep glowing eyes & iridescent wing veins untouched!)
    dil = bg.copy()
    for _ in range(2):
        p = np.pad(dil, 1, constant_values=True)
        dil = (
            p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:] | dil
        )
    edge = dil & (rgba[..., 3] > 0)
    rf, gf, bf = rgba[..., 0].astype(np.float32), rgba[..., 1].astype(np.float32), rgba[..., 2].astype(np.float32)
    bright_pink = edge & (np.minimum(rf, bf) - gf > 65) & (rf > 140) & (bf > 135) & (gf < 105)
    rgba[bright_pink, 3] = 0
    mild_pink = edge & ~bright_pink & (np.minimum(rf, bf) - gf > 28) & (gf < 120)
    rgba[mild_pink, 0] = np.minimum(rf[mild_pink], gf[mild_pink] * 1.12 + 22).clip(0, 255)
    rgba[mild_pink, 2] = np.minimum(bf[mild_pink], gf[mild_pink] * 1.05 + 18).clip(0, 255)
    rgba[rgba[..., 3] == 0] = 0
    return Image.fromarray(rgba, "RGBA")


def split_2x2_safe(path: Path, wingsafe: bool = False) -> list[Image.Image]:
    fn = clean_magenta_wingsafe if wingsafe else dnpc.clean_magenta_strict
    sheet = fn(Image.open(path))
    W, H = sheet.size
    hw, hh = W // 2, H // 2
    out = []
    for box in ((0, 0, hw, hh), (hw, 0, W, hh), (0, hh, hw, H), (hw, hh, W, H)):
        q = dnpc.keep_main_components(sheet.crop(box), min_px=120)
        bb = q.getbbox()
        assert bb, f"Empty quadrant in {path}: {box}"
        out.append(q.crop(bb))
    return out


def crisp_alpha(im: Image.Image, cut: int = 110) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    arr[..., 3] = np.where(arr[..., 3] >= cut, 255, 0).astype(np.uint8)
    arr[arr[..., 3] == 0] = 0
    return Image.fromarray(arr, "RGBA")


def fit_box(im: Image.Image, max_w: int, max_h: int) -> Image.Image:
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    s = min(max_w / im.width, max_h / im.height)
    nw, nh = max(8, round(im.width * s)), max(8, round(im.height * s))
    return crisp_alpha(im.resize((nw, nh), Image.NEAREST), 120)


def anim_bee_frame(base: Image.Image, atk_base: Image.Image, d: int, mode: str, f: int, n: int) -> Image.Image:
    """80x80 cell, hovering mutant queen bee with fluttering wing shear, bob, stinger throb & lunge."""
    cell = 80
    use = atk_base if mode == "atk" and 4 <= f <= 8 else base
    arr = np.array(use.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    phase = 2.0 * math.pi * f / n
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)

    # Smooth hover bob (higher on wing downstroke!)
    bob = int(round(math.sin(phase) * (2.5 if mode == "idle" else 3.5)))
    dx = 0
    dy = bob
    flap = math.sin(phase * (3 if mode == "atk" else 2))
    tilt = 0.0

    if mode == "walk":
        tilt = 0.14 * facing
        dx = int(round(math.sin(phase) * 1.2 * (facing if facing else 1)))
    elif mode == "atk":
        if f < 4:
            # Windup: pull back & lift up slightly
            dx = -facing * int(round(f * 1.5))
            dy -= f
            tilt = -0.14 * facing
        elif 4 <= f <= 8:
            # Strike lunge forward!
            punch = math.sin(((f - 4) / 4.0) * math.pi)
            dx = facing * int(round(2 + punch * 7))
            dy += int(round(punch * 3))
            tilt = 0.16 * facing
        else:
            dx = facing * max(0, 11 - f)

    cv = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
    # Wing zone sits in upper 44% of sprite; flutter scale vertically + mild body shear!
    wing_y = int(sh * 0.44)
    ox = (cell - sw) // 2 + dx
    oy = 72 - sh - 6 + dy  # hover cleanly ~6px above ground line (74)

    def disp(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        w_wing = np.clip((wing_y - y) / max(4.0, wing_y), 0.0, 1.0)
        # Wing buzz oscillation + slight torso tilt
        wx = (x - sw * 0.5) * 0.04 * flap * w_wing + (y - sh * 0.55) * tilt
        wy = (wing_y - y) * 0.16 * flap * w_wing
        return wx, wy

    warped = dnpc._inverse_warp_quad(arr, cell, cell, ox, oy, disp)
    cv.alpha_composite(warped)

    # Toxic amber-violet stinger burst on attack impact frames (5, 6)
    if mode == "atk" and f in (5, 6):
        sx = cell // 2 + facing * 22
        sy = oy + int(sh * 0.58)
        rig.draw_diamond_glint(cv, sx, sy, 8 if f == 6 else 5, (255, 195, 70), 240)
        rig.draw_diamond_glint(cv, sx, sy, 4, (220, 95, 255), 210)
    return cv


def build_queen_and_hive():
    q_s, q_n, q_e, q_e_atk = split_2x2_safe(QUEEN_MASTER, wingsafe=True)
    # Fit nicely inside 80x80 cells with generous wing headroom (matching river_crab visual presence!)
    s_b = fit_box(q_s, 72, 62)
    n_b = fit_box(q_n, 72, 62)
    e_b = fit_box(q_e, 72, 62)
    e_atk = fit_box(q_e_atk, 74, 64)
    w_b = e_b.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    w_atk = e_atk.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    def diag(im: Image.Image, sx: float = 0.94, sy: float = 0.98) -> Image.Image:
        return crisp_alpha(im.resize((max(8, round(im.width * sx)), max(8, round(im.height * sy))), Image.NEAREST), 120)

    bases = {
        0: s_b, 1: diag(w_b, 0.94), 2: w_b, 3: diag(n_b, 0.92),
        4: n_b, 5: diag(n_b, 0.92), 6: e_b, 7: diag(e_b, 0.94),
    }
    atks = {
        0: diag(s_b, 1.06, 1.04), 1: diag(w_atk, 0.94), 2: w_atk, 3: diag(w_atk, 0.90),
        4: diag(n_b, 1.05, 1.04), 5: diag(e_atk, 0.90), 6: e_atk, 7: diag(e_atk, 0.94),
    }

    sheet = Image.new("RGBA", (12 * 80, 24 * 80), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            sheet.paste(anim_bee_frame(bases[d], atks[d], d, "idle", f, 12), (f * 80, d * 80))
            sheet.paste(anim_bee_frame(bases[d], atks[d], d, "walk", f, 12), (f * 80, (d + 8) * 80))
            sheet.paste(anim_bee_frame(bases[d], atks[d], d, "atk", f, 12), (f * 80, (d + 16) * 80))

    out_q = ASSETS / "boss_hd8/queen.png"
    sheet.save(out_q, optimize=True)
    arr = np.array(sheet, dtype=int)
    pink = (arr[..., 3] > 20) & (arr[..., 0] > 180) & (arr[..., 2] > 180) & (arr[..., 1] < 80)
    print(f"Saved {out_q} {sheet.size} pink_residual={int(pink.sum())}")

    # Beehive 2D prop (160x160 crisp HD-2D sprite)
    hive_raw = clean_magenta_wingsafe(Image.open(HIVE_MASTER))
    hive_raw = dnpc.keep_main_components(hive_raw, min_px=400)
    hive_fit = fit_box(hive_raw, 148, 148)
    hive_canvas = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    hive_canvas.paste(hive_fit, ((160 - hive_fit.width) // 2, 156 - hive_fit.height), hive_fit)
    out_h = ASSETS / "hd2d/beehive_2d.png"
    hive_canvas.save(out_h, optimize=True)
    ha = np.array(hive_canvas, dtype=int)
    hpink = (ha[..., 3] > 20) & (ha[..., 0] > 180) & (ha[..., 2] > 180) & (ha[..., 1] < 80)
    print(f"Saved {out_h} {hive_canvas.size} pink_residual={int(hpink.sum())}")

    # Visual audit PNG for Queen + Hive
    aud = Image.new("RGBA", (8 * 80 + 180, 3 * 80 + 40), (42, 46, 54, 255))
    dr = ImageDraw.Draw(aud)
    dr.text((8, 6), "QUEEN BEE 2D BOSS (S/W/N/E/SE IDLE, WALK, ATK) + CORRUPTED BEEHIVE", fill=(255, 235, 165, 255))
    for ri, (lbl, rbase) in enumerate([("IDLE", 0), ("FLY", 8), ("ATK", 16)]):
        dr.text((8, 30 + ri * 80 + 30), lbl, fill=(235, 235, 235, 255))
        for ci, (d, f) in enumerate([(0, 0), (1, 3), (2, 3), (3, 3), (4, 3), (5, 6), (6, 6), (7, 6)]):
            cell_im = sheet.crop((f * 80, (rbase + d) * 80, (f + 1) * 80, (rbase + d + 1) * 80))
            aud.alpha_composite(cell_im, (44 + ci * 80, 26 + ri * 80))
    aud.alpha_composite(hive_canvas.resize((160, 160), Image.NEAREST), (8 * 80 + 10, 48))
    ap = SCRATCH / "queen_and_hive_audit.png"
    aud.save(ap)
    print("Saved audit", ap)


def anim_human_walk_run(base: Image.Image, cs: tuple[int, int], foot_y: int, d: int, f: int, n: int, mode: str) -> Image.Image:
    """Crisp crack-free rigid-segment humanoid skeletal walk/run/idle (zero boot stretching/squashing)."""
    arr = np.array(base.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    cw, ch = cs
    phase = 2.0 * math.pi * f / n
    s = math.sin(phase)
    c = math.cos(phase)
    is_side = d in (1, 2, 3, 5, 6, 7)
    facing = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
    ox0 = (cw - sw) // 2
    oy0 = foot_y - sh
    hip_y = int(round(sh * 0.68))
    waist_y = int(round(sh * 0.56))
    mid_x = sw // 2

    cv = Image.new("RGBA", cs, (0, 0, 0, 0))
    if mode == "idle":
        bob = 1 if s > 0.55 else 0
        # Keep legs planted flat; breathing gently moves torso/head up-down 1px
        lower = Image.fromarray(arr[waist_y:, :, :], "RGBA")
        upper = Image.fromarray(arr[:waist_y + 2, :, :], "RGBA")
        cv.alpha_composite(lower, (ox0, oy0 + waist_y))
        cv.alpha_composite(upper, (ox0, oy0 + bob))
        return crisp_alpha(cv, 120)

    stride = 3.0 if mode == "walk" else 4.5
    lift = 2.2 if mode == "walk" else 3.5
    bob = -int(round(abs(s) * (1.2 if mode == "walk" else 2.2)))
    lean = (0.04 if mode == "walk" else 0.11) * facing

    # Split into TWO rigid legs at the true gap/centerline below hip_y (no horizontal stretch!)
    fg_low = arr[hip_y:, :, 3] > 128
    # Find narrowest vertical column near mid_x to split left/right boots accurately
    col_cnt = fg_low.sum(axis=0)
    lo = max(2, mid_x - 7)
    hi = min(sw - 3, mid_x + 7)
    split_x = lo + int(np.argmin(col_cnt[lo:hi])) if hi > lo else mid_x

    leg_l = np.zeros_like(arr[hip_y:])
    leg_r = np.zeros_like(arr[hip_y:])
    leg_l[:, :split_x + 1] = arr[hip_y:, :split_x + 1]
    leg_r[:, split_x:] = arr[hip_y:, split_x:]

    if is_side:
        dx_l = int(round(s * stride))
        dx_r = -dx_l
        dy_l = -int(round(max(0.0, c) * lift))
        dy_r = -int(round(max(0.0, -c) * lift))
    else:
        dx_l = 0
        dx_r = 0
        dy_l = -int(round(max(0.0, s) * lift))
        dy_r = -int(round(max(0.0, -s) * lift))

    # Draw back leg first, then front leg (each keeps exact pixel width!)
    legs = [(leg_l, dx_l, dy_l, dy_l < dy_r), (leg_r, dx_r, dy_r, dy_r <= dy_l)]
    legs.sort(key=lambda t: t[3])  # non-lifted / further leg behind
    for lg, dx, dy, _ in legs:
        lim = Image.fromarray(lg, "RGBA")
        cv.alpha_composite(lim, (ox0 + dx, oy0 + hip_y + dy)) if (ox0 + dx >= 0 and oy0 + hip_y + dy >= 0) else cv.paste(lim, (ox0 + dx, oy0 + hip_y + dy), lim)

    # Small waist bridge band (2px overlap) + slightly leaned upper torso/head/arms (crack-free!)
    bridge = arr[hip_y - 3:hip_y + 3, :, :].copy()
    cv.alpha_composite(Image.fromarray(bridge, "RGBA"), (ox0, oy0 + hip_y - 3 + bob))

    upper_arr = arr[:hip_y + 1, :, :]
    def u_disp(x, y):
        w = np.clip((waist_y + 2.0 - y) / max(5.0, waist_y), 0.0, 1.0)
        return (waist_y - y) * lean * w, np.zeros_like(y)
    upper_w = crisp_alpha(dnpc._inverse_warp_quad(upper_arr, cw, ch, ox0, oy0 + bob, u_disp), 120)
    cv.alpha_composite(upper_w)
    return crisp_alpha(cv, 120)


def anim_hammer_swing(base: Image.Image, action_pose: Image.Image, cs: tuple[int, int], foot_y: int, d8: int, f: int, th: int, is_raise_pose: bool) -> Image.Image:
    """Real articulated blacksmith hammer strike cycle (wind-up -> impact -> spark -> recover)."""
    cw, ch = cs
    side_s = -1 if d8 == 2 else (1 if d8 == 6 else 1)
    # Use true hand-drawn action pose on the matching peak frames!
    if d8 in (2, 6):
        if is_raise_pose:
            # Smith: action_pose is overhead raise -> show during wind-up (f=2..5)
            use = action_pose if 2 <= f <= 5 else base
        else:
            # Garan: action_pose is forward downward strike -> show during strike (f=6..9)
            use = action_pose if 6 <= f <= 9 else base
    else:
        use = base

    arr = np.array(use.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    waist_y = sh * 0.56
    if f < 5:
        slope = -0.18 * (f / 4.0) * side_s
        dy = -1 if f >= 3 else 0
    elif f <= 7:
        slope = (0.24 if f in (6, 7) else 0.08) * side_s
        dy = 1 if f in (6, 7) else 0
    else:
        t = (f - 7) / 4.0
        slope = 0.24 * (1.0 - t) * side_s
        dy = 0

    def disp(x, y):
        w = np.clip((waist_y + 3.0 - y) / max(5.0, waist_y), 0.0, 1.0)
        return (waist_y - y) * slope * w, np.full_like(y, dy)

    cv = crisp_alpha(dnpc._inverse_warp_quad(arr, cw, ch, (cw - sw) // 2, foot_y - sh, disp), 120)
    if f in (6, 7):
        sx = cw // 2 + (-15 if d8 == 2 else (15 if d8 == 6 else 6))
        sy = foot_y - 14
        rig.draw_diamond_glint(cv, sx, sy, 6 if f == 7 else 4, (255, 215, 95), 245)
        rig.draw_diamond_glint(cv, sx + side_s * 3, sy - 3, 3, (255, 130, 50), 220)
    return cv


def build_blacksmith(name: str, master_path: Path, th: int, mw: int, is_raise_pose: bool, build_full_ext: bool):
    m_s, m_n, m_e, m_act = split_2x2_safe(master_path, wingsafe=False)
    f_fit = dnpc.post_crisp_despill(rig.fit_pixel_sprite(m_s, th, mw, False), 112)
    b_fit = dnpc.post_crisp_despill(rig.fit_pixel_sprite(m_n, th, mw, False), 112)
    e_fit = dnpc.post_crisp_despill(rig.fit_pixel_sprite(m_e, th, mw, False), 112)
    a_fit = dnpc.post_crisp_despill(rig.fit_pixel_sprite(m_act, th, mw + 6, False), 112)

    bases = dnpc.make_true_8dir_humanoid(f_fit, b_fit, e_fit)
    acts = {
        0: f_fit, 2: a_fit.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        4: b_fit, 6: a_fit,
    }
    cell, foot_y = 64, 60
    cs = (cell, cell)

    # Base anim8: 12x16 (rows 0..7 = idle, rows 8..15 = walk)
    sheet = Image.new("RGBA", (12 * cell, 16 * cell), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            sheet.paste(anim_human_walk_run(bases[d], cs, foot_y, d, f, 12, "idle"), (f * cell, d * cell))
            sheet.paste(anim_human_walk_run(bases[d], cs, foot_y, d, f, 12, "walk"), (f * cell, (d + 8) * cell))
    out_base = ASSETS / "anim8" / f"{name}.png"
    sheet.save(out_base, optimize=True)

    # Ext sheet
    if build_full_ext:
        ext = Image.new("RGBA", (12 * cell, 88 * cell), (0, 0, 0, 0))
        for d in range(8):
            for f in range(12):
                ext.paste(anim_human_walk_run(bases[d], cs, foot_y, d, f, 12, "run"), (f * cell, d * cell))
        for ai, act in enumerate(ACT_ROWS):
            for ki, d8 in enumerate([0, 2, 4, 6]):
                row = 8 + ai * 4 + ki
                for f in range(12):
                    if act == "hammer":
                        fr = anim_hammer_swing(bases[d8], acts[d8], cs, foot_y, d8, f, th, is_raise_pose)
                    else:
                        fr = dnpc.anim_skeletal_activity(bases[d8], cs, foot_y, d8, act, f, th)
                    ext.paste(fr, (f * cell, row * cell))
    else:
        ext = Image.new("RGBA", (12 * cell, 8 * cell), (0, 0, 0, 0))
        for d in range(8):
            for f in range(12):
                ext.paste(anim_human_walk_run(bases[d], cs, foot_y, d, f, 12, "run"), (f * cell, d * cell))
    out_ext = ASSETS / "anim8/ext" / f"{name}.png"
    ext.save(out_ext, optimize=True)

    arr = np.array(sheet, dtype=int)
    pink = (arr[..., 3] > 20) & (arr[..., 0] > 165) & (arr[..., 2] > 165) & (arr[..., 1] < 95) & (np.abs(arr[..., 0] - arr[..., 2]) < 50)
    print(f"Saved {name}: base={sheet.size}, ext={ext.size}, pink_residual={int(pink.sum())}")
    return sheet, ext


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    build_queen_and_hive()
    gs, ge = build_blacksmith("garan", GARAN_MASTER, th=42, mw=44, is_raise_pose=False, build_full_ext=True)
    ss, se = build_blacksmith("smith", SMITH_MASTER, th=41, mw=42, is_raise_pose=True, build_full_ext=False)

    # Audit PNG for Garan & Smith (true S, W, N, E idle + walk + run + hammer!)
    cv = Image.new("RGBA", (12 * 64 + 80, 9 * 64 + 32), (46, 54, 48, 255))
    dr = ImageDraw.Draw(cv)
    dr.text((8, 6), "GARAN & SMITH — TRUE 8-DIR SKELETAL REBUILD (WALK / RUN / HAMMER)", fill=(255, 240, 165, 255))
    rows = [
        ("garan idle S", gs, 0), ("garan walk E", gs, 14), ("garan walk W", gs, 10), ("garan walk N", gs, 12),
        ("garan run E", ge, 6), ("garan HAMMER E", ge, 11),
        ("smith walk E", ss, 14), ("smith walk N", ss, 12), ("smith run E", se, 6),
    ]
    for ri, (lbl, im, r) in enumerate(rows):
        dr.text((4, 24 + ri * 64 + 24), lbl, fill=(235, 235, 235, 255))
        strip = im.crop((0, r * 64, 12 * 64, (r + 1) * 64))
        cv.alpha_composite(strip, (80, 24 + ri * 64))
    ap = SCRATCH / "blacksmiths_v2_audit.png"
    cv.save(ap)
    print("Saved audit", ap)


if __name__ == "__main__":
    main()
