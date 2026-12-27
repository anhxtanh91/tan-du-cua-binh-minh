#!/usr/bin/env python3
"""
Build exact 1:1 matched, 8-frame wake-up + dangling-leg bed-edge sit + jump-off sprite sheet for Kael!
Uses Kael's REAL pixel-art thighs, knees, and leather boots extracted DIRECTLY from anim8/kael.png cell (0,0)!
  web3d/public/assets/hd2d/kael_wake.png (8 cols x 1 row, 128x128 cells, foot_y=118)

Rendered in peacehaven.js with EXACT _player_spr settings:
  pixel_size = 0.0175, offset = (0, 54), shaded = true -> 68px = 1.19m

Bed geometry measured from web3d/public/bake/world.json + world.bin.gz:
  floor = 0.00m (player stand = 0.05m)
  bed frame = z[-2.43, -1.07], y[0.01, 0.31]
  mattress top = z[-2.40, -1.10], y = 0.41m

Frames:
  0: asleep_prop    - Eyes closed peacefully, propped against pillow
  1: gasp_awake     - Eyes wide open, jolted upright against pillow
  2: sit_dangle     - Sitting RIGHT on front bed edge, REAL pixel-art thighs bent over rail, 2 legs dangling straight down
  3: sit_pain       - Same dangling-leg bed-edge sit, hunched with violet Rift sparks shooting off bandaged left arm
  4: sit_push_prep  - Coiled slightly forward pushing off mattress edge, both real boots tucked under to jump
  5: jump_air       - Mid-air parabolic leap off bed (both real boots tucked UP 7px, cape flaring outward!)
  6: land_squash    - Two-foot landing crouch flat on floor (y=118, wide grounded real boots, knees bent!)
  7: stand_steady   - Exact 1:1 upright standing Kael matching anim8/kael.png row 0 col 0!
"""

import os
import numpy as np
from PIL import Image, ImageDraw

ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/scratch"
os.makedirs(SCRATCH_DIR, exist_ok=True)

CELL = 128
FOOT_Y = 118


def strip_sword_hilt(cell: Image.Image) -> Image.Image:
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8).copy()
    for y in range(56, 78):
        max_x = 54 if y <= 71 else (50 if y <= 73 else 49)
        for x in range(40, max_x + 1):
            if arr[y, x, 3] == 0:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            if y >= 72 and x >= 48 and g > r + 4:
                continue
            arr[y, x, 3] = 0
    rr, gg, bb = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)
    mag = (arr[:, :, 3] > 0) & ((rr - gg) > 26) & ((bb - gg) > 22) & (np.abs(rr - bb) < 72)
    if mag.any():
        slum = ((rr[mag] * 3 + gg[mag] * 6 + bb[mag]) // 10).clip(20, 68)
        arr[mag, 0] = slum.astype(np.uint8)
        arr[mag, 1] = (slum * 92 // 100).astype(np.uint8)
        arr[mag, 2] = (slum * 84 // 100).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def wrap_left_arm_bandage(cell: Image.Image, pulse: float = 0.0) -> Image.Image:
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8).copy()
    for y in range(78, 97):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) < 10:
            continue
        rx_end = int(xs[-1])
        x_start = max(int(rx_end - 7), 70)
        for x in range(x_start, rx_end):
            if arr[y, x, 3] == 0:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            if 0.299 * r + 0.587 * g + 0.114 * b < 28:
                continue
            stripe = (y - 78) % 3
            if stripe == 0:
                col = np.array([218, 210, 194])
            elif stripe == 1:
                col = np.array([182, 170, 174])
            else:
                col = np.array([92, 48, 114]) if pulse > 0.25 else np.array([132, 112, 126])
            if pulse > 0.35 and stripe == 2 and (rx_end - 5 <= x <= rx_end - 2):
                col = np.clip(col * (1.0 - pulse * 0.58) + np.array([205, 92, 255]) * (pulse * 0.58), 0, 255)
            arr[y, x, :3] = col.astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def close_eyes_kael(cell: Image.Image) -> Image.Image:
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8).copy()
    skin = np.array([218, 168, 128, 255], dtype=np.uint8)
    lid = np.array([186, 136, 102, 255], dtype=np.uint8)
    lash = np.array([52, 30, 20, 255], dtype=np.uint8)
    for ex0, ex1 in ((58, 60), (63, 66)):
        for xx in range(ex0, ex1):
            arr[62, xx] = lid
            arr[63, xx] = skin
            arr[64, xx] = lash
    return Image.fromarray(arr, "RGBA")


def shear_waist(cell: Image.Image, slope: float, waist_y: int = 88, dy_off: int = 0) -> Image.Image:
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    out = np.zeros_like(arr)
    for y in range(CELL):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) == 0:
            continue
        ox = int(round((waist_y - y) * slope))
        ny = y + dy_off
        if 0 <= ny < CELL:
            nx = xs + ox
            ok = (nx >= 0) & (nx < CELL)
            out[ny, nx[ok]] = arr[y, xs[ok]]
    return Image.fromarray(out, "RGBA")


def make_bust_128(cell: Image.Image, tilt_slope: float = -0.08, crop_bot: int = 89) -> Image.Image:
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    sub = np.zeros_like(arr)
    sub[:crop_bot] = arr[:crop_bot]
    tilted = shear_waist(Image.fromarray(sub, "RGBA"), slope=tilt_slope, waist_y=crop_bot - 4)
    t_arr = np.array(tilted, dtype=np.uint8)
    ys = np.where(t_arr[:, :, 3] > 0)[0]
    shift = (FOOT_Y - 1) - int(ys[-1]) if len(ys) else 0
    out = np.zeros_like(t_arr)
    for y in range(CELL):
        ny = y + shift
        if 0 <= ny < CELL:
            out[ny] = t_arr[y]
    return Image.fromarray(out, "RGBA")


def extract_real_leg_crops(raw_base: Image.Image) -> tuple[Image.Image, Image.Image]:
    """Extract Kael's REAL left leg (x=52..62) and right leg (x=67..78) pixel art directly from anim8/kael.png!"""
    arr = np.array(raw_base.convert("RGBA"), dtype=np.uint8)
    # Left leg (viewer left): x=52..62, y=99..118 (exclude distant cape tip left of x=52!)
    ll = arr[99:118, 52:63].copy()
    # Right leg (viewer right): x=66..78, y=99..118 (exclude distant cape tip right of x=78!)
    rl = arr[99:118, 66:79].copy()
    # Clean stray 1px cape green flecks at outer lower corners of the leg crop
    for leg in (ll, rl):
        for y in range(leg.shape[0]):
            for x in range(leg.shape[1]):
                if leg[y, x, 3] > 0:
                    r, g, b = int(leg[y, x, 0]), int(leg[y, x, 1]), int(leg[y, x, 2])
                    if g > r + 5 and y >= 7:
                        leg[y, x, 3] = 0
    return Image.fromarray(ll, "RGBA"), Image.fromarray(rl, "RGBA")


def add_knee_lap_highlight(canvas: Image.Image, x0: int, x1: int, y_knee: int) -> None:
    """Paint a crisp 2-row foreshortened bent-knee fold across the top of a real trouser leg so it reads clearly as SITTING."""
    arr = np.array(canvas, dtype=np.uint8)
    for x in range(x0, x1 + 1):
        # Dark crease under bent knee, subtle warm leather-brown highlight on top of knee!
        if arr[y_knee + 1, x, 3] > 0:
            arr[y_knee + 1, x, :3] = np.clip(arr[y_knee + 1, x, :3].astype(int) * 0.58, 16, 255).astype(np.uint8)
        if arr[y_knee, x, 3] > 0 and x0 < x < x1:
            arr[y_knee, x, :3] = np.clip(arr[y_knee, x, :3].astype(int) * 1.38 + 12, 0, 220).astype(np.uint8)
    canvas.paste(Image.fromarray(arr, "RGBA"), (0, 0))


def build_sit_dangle_real(cell: Image.Image, raw_base: Image.Image, hunch_dy: int = 0, lean_slope: float = 0.0, tucked: bool = False) -> Image.Image:
    """
    TRUE seated pose using Kael's REAL pixel-art thighs, knees, and leather boots from anim8/kael.png!
      - Butt/hips sit right at y = 100..102 (0.41..0.43m right on the mattress edge!)
      - TWO real separated boots dangle cleanly straight down over the wooden bed rail!
    """
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    upper = np.zeros_like(arr)
    # Keep upper torso down to belt/tunic hem (y=48..98 -> shifted down +3px to y=51..101!)
    shift_y = 3 + hunch_dy
    for y in range(48, 99):
        ny = y + shift_y
        if 0 <= ny < CELL:
            upper[ny] = arr[y]
    # Keep side green cape drape hugging thighs cleanly (stop above dangling calves at y=104)
    for y in range(99, 105):
        ny = y + 2 + hunch_dy
        if not (0 <= ny < CELL):
            continue
        for x in range(44, 86):
            if (x <= 53 or x >= 76) and arr[y, x, 3] > 0:
                upper[ny, x] = arr[y, x]

    upper_im = shear_waist(Image.fromarray(upper, "RGBA"), slope=lean_slope, waist_y=94 + hunch_dy) if abs(lean_slope) > 0.001 else Image.fromarray(upper, "RGBA")

    ll_im, rl_im = extract_real_leg_crops(raw_base)
    if tucked:
        # Push-prep: compress both real calves slightly upward (14px tall) & shift up 3px coiled to jump!
        ll_use = ll_im.resize((ll_im.width, 14), Image.Resampling.NEAREST)
        rl_use = rl_im.resize((rl_im.width, 14), Image.Resampling.NEAREST)
        ly = 100
        lx, rx = 51, 67
    else:
        # Dangling straight down off mattress edge: full real boots (17px tall) separated cleanly by a crisp 5px gap!
        ll_use = ll_im.resize((ll_im.width, 17), Image.Resampling.NEAREST)
        rl_use = rl_im.resize((rl_im.width, 17), Image.Resampling.NEAREST)
        ly = 100
        lx, rx = 50, 68

    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    # Back hip shadow backing so waist-to-thighs NEVER show any crack!
    dr = ImageDraw.Draw(out)
    dr.rectangle([52, 98 + hunch_dy, 76, 103 + hunch_dy], fill=(38, 28, 20, 255))
    # Upper body first, then real bent legs slightly in front over the mattress edge!
    out.alpha_composite(upper_im)
    out.alpha_composite(ll_use, (lx, ly))
    out.alpha_composite(rl_use, (rx, ly))
    # Crisp knee-top highlight + under-knee crease sell the 90-degree bent sitting lap immediately!
    add_knee_lap_highlight(out, lx + 1, lx + ll_use.width - 2, y_knee=ly + 1)
    add_knee_lap_highlight(out, rx + 1, rx + rl_use.width - 2, y_knee=ly + 1)
    return out


def build_jump_air_real(cell: Image.Image, raw_base: Image.Image) -> Image.Image:
    """Mid-air leap using Kael's REAL boots tucked UP 7px off floor baseline with flaring cape edges!"""
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    upper = np.zeros_like(arr)
    for y in range(48, 100):
        mask = arr[y, :, 3] > 0
        upper[y - 2, mask] = arr[y, mask]
    # Flare green cloak edges outward/upward for juicy airborne motion!
    for y in range(88, 106):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) >= 8:
            ny = y - 3
            for sx, dx in ((xs[0], -2), (xs[1], -1), (xs[-2], 1), (xs[-1], 2)):
                nx = sx + dx
                if 0 <= nx < CELL:
                    upper[ny, nx] = arr[y, sx]
    out = shear_waist(Image.fromarray(upper, "RGBA"), slope=0.05, waist_y=88)
    ll_im, rl_im = extract_real_leg_crops(raw_base)
    ll_air = ll_im.resize((ll_im.width, 15), Image.Resampling.NEAREST)
    rl_air = rl_im.resize((rl_im.width, 15), Image.Resampling.NEAREST)
    # Tucked upward: bottom of both real boots lands cleanly at y=111 (7px above floor!)
    out.alpha_composite(ll_air, (50, 96))
    out.alpha_composite(rl_air, (68, 96))
    return out


def build_land_squash_real(cell: Image.Image, raw_base: Image.Image) -> Image.Image:
    """Two-foot grounded landing squash using Kael's REAL boots planted FLAT & WIDE at exact foot_y=118!"""
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    upper = np.zeros_like(arr)
    for y in range(48, 100):
        mask = arr[y, :, 3] > 0
        upper[y + 5, mask] = arr[y, mask]
    for y in range(90, 106):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) >= 8:
            ny = min(113, y + 4)
            for sx, dx in ((xs[0], -2), (xs[1], -1), (xs[-2], 1), (xs[-1], 2)):
                nx = sx + dx
                if 0 <= nx < CELL:
                    upper[ny, nx] = arr[y, sx]
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    ll_im, rl_im = extract_real_leg_crops(raw_base)
    ll_sq = ll_im.resize((ll_im.width + 1, 15), Image.Resampling.NEAREST)
    rl_sq = rl_im.resize((rl_im.width + 1, 15), Image.Resampling.NEAREST)
    # Plant BOTH real boots flat on floor row 117 (y = 103..118) slightly wider stance!
    out.alpha_composite(ll_sq, (49, FOOT_Y - 15))
    out.alpha_composite(rl_sq, (68, FOOT_Y - 15))
    out.alpha_composite(shear_waist(Image.fromarray(upper, "RGBA"), slope=0.04, waist_y=96))
    return out


def main() -> None:
    kael_sheet = Image.open(os.path.join(ASSETS_DIR, "anim8/kael.png")).convert("RGBA")
    raw_c0 = kael_sheet.crop((0, 0, CELL, CELL))
    base = strip_sword_hilt(raw_c0)

    f0 = make_bust_128(wrap_left_arm_bandage(close_eyes_kael(base), pulse=0.10), tilt_slope=-0.09, crop_bot=88)
    f1 = make_bust_128(wrap_left_arm_bandage(base, pulse=0.32), tilt_slope=0.0, crop_bot=90)
    f2 = build_sit_dangle_real(wrap_left_arm_bandage(base, pulse=0.25), base, hunch_dy=0, lean_slope=0.0, tucked=False)
    f3 = build_sit_dangle_real(wrap_left_arm_bandage(base, pulse=0.95), base, hunch_dy=1, lean_slope=0.055, tucked=False)
    d3 = ImageDraw.Draw(f3)
    for seg in (
        [(80, 86), (85, 81), (89, 83)],
        [(81, 90), (86, 93), (89, 98)],
        [(78, 84), (80, 78), (76, 74)],
        [(79, 94), (82, 99)],
    ):
        d3.line(seg, fill=(186, 78, 255, 245), width=2)
        d3.line(seg, fill=(246, 218, 255, 255), width=1)
    f4 = build_sit_dangle_real(wrap_left_arm_bandage(base, pulse=0.45), base, hunch_dy=2, lean_slope=0.065, tucked=True)
    f5 = build_jump_air_real(wrap_left_arm_bandage(base, pulse=0.30), base)
    f6 = build_land_squash_real(wrap_left_arm_bandage(base, pulse=0.22), base)
    f7 = wrap_left_arm_bandage(base, pulse=0.18)

    frames = (f0, f1, f2, f3, f4, f5, f6, f7)
    sheet = Image.new("RGBA", (len(frames) * CELL, CELL), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        sheet.paste(fr, (i * CELL, 0))
        bb = fr.getbbox()
        print(f"frame {i}: bbox={bb} h={(bb[3]-bb[1]) if bb else 0} foot={bb[3] if bb else 0}")

    out_p = os.path.join(ASSETS_DIR, "hd2d/kael_wake.png")
    sheet.save(out_p, optimize=True)
    print(f"Saved {out_p} ({sheet.size})")

    labels = ["0:asleep", "1:awake", "2:sit_dangle", "3:sit_pain", "4:push_prep", "5:jump_air", "6:land_2ft", "7:stand_1:1"]
    aud = Image.new("RGBA", (len(frames) * 140, 175), (32, 36, 46, 255))
    dr = ImageDraw.Draw(aud)
    for i, fr in enumerate(frames):
        x0 = i * 140
        if i in (2, 3, 4):
            dr.rectangle([x0 + 8, 12 + (100 - 40) * 2, x0 + 132, 12 + (106 - 40) * 2], fill=(158, 134, 96, 255))
            dr.rectangle([x0 + 8, 12 + (106 - 40) * 2, x0 + 132, 12 + (122 - 40) * 2], fill=(78, 52, 34, 255))
        crop = fr.crop((36, 40, 96, 120)).resize((120, 160), Image.Resampling.NEAREST)
        aud.alpha_composite(crop, (x0 + 10, 12))
        dr.line([(x0, 12 + (FOOT_Y - 40) * 2), (x0 + 140, 12 + (FOOT_Y - 40) * 2)], fill=(90, 180, 120, 140))
        dr.text((x0 + 26, 2), labels[i], fill=(245, 236, 210, 255))
    out_a = os.path.join(SCRATCH_DIR, "kael_sit_jump_real_audit.png")
    aud.save(out_a)
    print(f"Saved audit: {out_a}")


if __name__ == "__main__":
    main()
