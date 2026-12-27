#!/usr/bin/env python3
"""
Build exact 1:1 matched, sword-free wake-up sprite sheet for Kael derived DIRECTLY from anim8/kael.png cell (0,0)!
  web3d/public/assets/hd2d/kael_wake.png (6 cols x 1 row, 128x128 cells, foot_y=118)

Rendered in peacehaven.js with the EXACT same Sprite3D settings as _player_spr:
  pixel_size = 0.0175, offset = (0, 54), shaded = true  -> world_h = 68 * 0.0175 = 1.19m (ZERO shrink/jump!)

Frames:
  0: asleep_prop   - Eyes closed peacefully, propped against pillow, bandaged left arm across chest
  1: gasp_awake    - Eyes wide open, jolted upright awake, faint violet Rift shimmer on bandaged forearm
  2: sit_edge      - Sitting upright on front bed edge (continuous hip/thigh fold, zero cracks!), boots dangling
  3: clutch_pain   - Hunched forward in pain (continuous waist shear!), dark-violet Rift sparks off left forearm
  4: stand_rise    - Pushing up cautiously into crouch step-down off bed onto floor
  5: stand_steady  - Exact 1:1 upright Kael matching anim8/kael.png row 0 col 0 (42x68, foot_y=118)!
"""

import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/scratch"
os.makedirs(SCRATCH_DIR, exist_ok=True)

CELL = 128
CS = (CELL, CELL)
FOOT_Y = 118  # Exact foot baseline of anim8/kael.png (rows 0..15)!


def strip_sword_hilt(cell: Image.Image) -> Image.Image:
    """Remove the entire upper-left protruding greatsword pommel/hilt/crossguard behind Kael's right shoulder."""
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8).copy()
    for y in range(56, 78):
        max_x = 54 if y <= 71 else (50 if y <= 73 else 49)
        for x in range(40, max_x + 1):
            if arr[y, x, 3] == 0:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            if y >= 72 and x >= 48 and g > r + 4:
                continue
            # Clear protruding steel crossguard & hilt outline completely (never touch hair/face at x>=55!)
            arr[y, x, 3] = 0
    # Neutralize any tiny dark magenta outline pixels on cape left edge from LANCZOS downscale
    rr, gg, bb = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)
    mag = (arr[:, :, 3] > 0) & ((rr - gg) > 26) & ((bb - gg) > 22) & (np.abs(rr - bb) < 72)
    if mag.any():
        slum = ((rr[mag] * 3 + gg[mag] * 6 + bb[mag]) // 10).clip(20, 68)
        arr[mag, 0] = slum.astype(np.uint8)
        arr[mag, 1] = (slum * 92 // 100).astype(np.uint8)
        arr[mag, 2] = (slum * 84 // 100).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def wrap_left_arm_bandage(cell: Image.Image, pulse: float = 0.0, sparks: bool = False) -> Image.Image:
    """
    Wrap Kael's real leather left forearm (y=78..96, viewer's right side) in neat linen bandage + subtle Rift seepage.
    Leaves steel pauldron (y<=75) and bare hand (y>=97) cleanly intact!
    """
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8).copy()
    painted = []
    for y in range(78, 97):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) < 10:
            continue
        rx_end = int(xs[-1])
        # Wrap the actual outer forearm sleeve (5..7 px inside right edge, keeping crisp 1px dark outline!)
        x_start = max(int(rx_end - 7), 70)
        for x in range(x_start, rx_end):
            if arr[y, x, 3] == 0:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            if lum < 28:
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
            painted.append((x, y))
    out = Image.fromarray(arr, "RGBA")
    if sparks and painted:
        cx = int(np.mean([p[0] for p in painted]))
        cy = int(np.mean([p[1] for p in painted]))
        dr = ImageDraw.Draw(out)
        bolts = [
            [(cx + 3, cy - 2), (cx + 8, cy - 7), (cx + 12, cy - 5)],
            [(cx + 4, cy + 1), (cx + 9, cy + 4), (cx + 12, cy + 9)],
            [(cx + 1, cy - 4), (cx + 3, cy - 10), (cx - 1, cy - 14)],
            [(cx + 2, cy + 4), (cx + 5, cy + 9)],
        ]
        for seg in bolts:
            dr.line(seg, fill=(186, 78, 255, 245), width=2)
            dr.line(seg, fill=(246, 218, 255, 255), width=1)
    return out


def close_eyes_kael(cell: Image.Image) -> Image.Image:
    """Close both eyes peacefully at exact anim8/kael.png eye iris coordinates (y=63..64, x=58..59 & x=63..64)."""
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
    """Smooth waist-pivoted continuous affine lean (zero rotation cracks, 1:1 crisp pixels!)."""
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


def build_seated_128(cell: Image.Image) -> Image.Image:
    """
    Continuous crack-free seated bed-edge pose on 128x128:
      - Upper body stays full 1:1 scale (head, chest, arms intact!)
      - Thigh rows (96..106) compact cleanly with continuous overlap into boots (106..118)
      - Feet planted at foot_y = 118 (dangling right above floor when seated on bed edge!)
    """
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    out = np.zeros_like(arr)
    # Copy boots/shins (107..117 -> 107..117, anchored at foot_y=118!)
    out[107:118] = arr[107:118]
    # Compacted thighs (94..107 -> 100..108, 2px overlap into boots & 2px into waist!)
    thigh_strip = Image.fromarray(arr[94:108], "RGBA").resize((CELL, 9), Image.Resampling.NEAREST)
    t_arr = np.array(thigh_strip, dtype=np.uint8)
    for y in range(9):
        mask = t_arr[y, :, 3] > 0
        out[100 + y, mask] = t_arr[y, mask]
    # Shift upper body down by +6px so waist sits solidly on folded thighs (y=56..101!)
    for y in range(48, 96):
        mask = arr[y, :, 3] > 0
        out[y + 6, mask] = arr[y, mask]
    return Image.fromarray(out, "RGBA")


def build_crouch_rise_128(cell: Image.Image) -> Image.Image:
    """Slight cautious crouch step-down (foot_y=118, continuous 64px height transitioning smoothly to 68px!)."""
    arr = np.array(cell.convert("RGBA"), dtype=np.uint8)
    out = np.zeros_like(arr)
    # Keep legs & boots anchored solidly at foot_y=118, shift torso down 3px with thigh overlap, slight forward lean
    out[102:118] = arr[102:118]
    for y in range(48, 102):
        mask = arr[y, :, 3] > 0
        out[y + 3, mask] = arr[y, mask]
    return shear_waist(Image.fromarray(out, "RGBA"), slope=0.04, waist_y=94)


def make_bust_128(cell: Image.Image, tilt_slope: float = -0.08, crop_bot: int = 89) -> Image.Image:
    """Crop cleanly to Kael's propped upper body resting on pillow (bottom aligned at FOOT_Y=118 for exact bed seating!)."""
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


def main() -> None:
    kael_sheet = Image.open(os.path.join(ASSETS_DIR, "anim8/kael.png")).convert("RGBA")
    # Extract EXACT anim8/kael.png row 0 col 0 cell!
    raw_c0 = kael_sheet.crop((0, 0, CELL, CELL))
    base = strip_sword_hilt(raw_c0)

    sheet = Image.new("RGBA", (6 * CELL, CELL), (0, 0, 0, 0))

    # 0: asleep_prop — eyes peacefully closed, propped slightly back against pillow
    f0 = make_bust_128(wrap_left_arm_bandage(close_eyes_kael(base), pulse=0.10), tilt_slope=-0.09, crop_bot=88)
    # 1: gasp_awake — eyes snapped open, jolting upright against pillow
    f1 = make_bust_128(wrap_left_arm_bandage(base, pulse=0.32), tilt_slope=0.0, crop_bot=90)
    # 2: sit_edge — seated upright on bed front edge, boots dangling
    f2 = build_seated_128(wrap_left_arm_bandage(base, pulse=0.28))
    # 3: clutch_pain — hunched forward with crisp violet Rift sparks shooting off bandaged left forearm!
    f3_base = shear_waist(build_seated_128(wrap_left_arm_bandage(base, pulse=0.95, sparks=False)), slope=0.075, waist_y=94)
    # Draw crisp un-sheared pixel sparks directly on bandaged left forearm
    f3 = ImageDraw.Draw(f3_base)
    for seg in (
        [(80, 86), (85, 81), (89, 83)],
        [(81, 90), (86, 93), (89, 98)],
        [(78, 84), (80, 78), (76, 74)],
        [(79, 94), (82, 99)],
    ):
        f3.line(seg, fill=(186, 78, 255, 245), width=2)
        f3.line(seg, fill=(246, 218, 255, 255), width=1)
    # 4: stand_rise — pushing up cautiously off bed onto wooden floor
    f4 = build_crouch_rise_128(wrap_left_arm_bandage(base, pulse=0.45))
    # 5: stand_steady — EXACT 1:1 height (68px), width (42px), palette & foot_y=118 matching anim8/kael.png!
    f5 = wrap_left_arm_bandage(base, pulse=0.18)

    for i, fr in enumerate((f0, f1, f2, f3_base, f4, f5)):
        sheet.paste(fr, (i * CELL, 0))
        bb = fr.getbbox()
        print(f"frame {i}: bbox={bb} h={(bb[3]-bb[1]) if bb else 0} foot={bb[3] if bb else 0}")

    out_p = os.path.join(ASSETS_DIR, "hd2d/kael_wake.png")
    sheet.save(out_p, optimize=True)
    print(f"Saved {out_p} ({sheet.size})")

    # Visual comparison: Row 0 = anim8/kael.png (col 0 S, W, N, E, S, S), Row 1 = kael_wake.png frames 0..5 at 1:1 scale!
    cmp = Image.new("RGBA", (6 * CELL, 2 * CELL + 28), (34, 40, 48, 255))
    dr = ImageDraw.Draw(cmp)
    dr.line([(0, 14 + FOOT_Y), (6 * CELL, 14 + FOOT_Y)], fill=(90, 120, 150, 180))
    dr.line([(0, 28 + CELL + FOOT_Y), (6 * CELL, 28 + CELL + FOOT_Y)], fill=(90, 120, 150, 180))
    for i, r in enumerate((0, 2, 4, 6, 0, 0)):
        c = kael_sheet.crop((0, r * CELL, CELL, (r + 1) * CELL))
        cmp.alpha_composite(c, (i * CELL, 14))
        dr.text((i * CELL + 28, 2), f"anim8 r{r}", fill=(215, 225, 240, 255))
    for i, lb in enumerate(["0:asleep", "1:awake", "2:sit", "3:pain", "4:rise", "5:stand"]):
        cmp.alpha_composite(sheet.crop((i * CELL, 0, (i + 1) * CELL, CELL)), (i * CELL, 28 + CELL))
        dr.text((i * CELL + 34, 16 + CELL), lb, fill=(245, 232, 200, 255))
    out_c = os.path.join(SCRATCH_DIR, "kael_wake_vs_anim8_after.png")
    cmp.save(out_c)
    print(f"Saved comparison: {out_c}")


if __name__ == "__main__":
    main()
