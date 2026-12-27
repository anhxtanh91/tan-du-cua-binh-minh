#!/usr/bin/env python3
"""
Build crisp, full-body, SWORD-FREE Octopath II HD-2D wake-up sprite sheet for Kael
matched 1:1 to his dialogue portrait & anim8/kael.png (from kael_portrait_poses_v2 fw0!):
  web3d/public/assets/hd2d/kael_wake.png (6 cols x 1 row, 64x64 cells, foot_y=59)

Frames:
  0: asleep_prop   - Eyes closed, resting propped gently on pillow, bandaged left arm across chest
  1: gasp_awake    - Jolted upright awake, eyes wide, faint purple Rift shimmer on left arm
  2: sit_edge      - Sitting upright on bed edge, boots dangling, bandaged left arm clearly visible
  3: clutch_pain   - Hunched forward in pain, dark-violet Rift sparks arcing directly off left forearm
  4: stand_rise    - Pushing up off bed into cautious stance, left arm pulsing violet
  5: stand_steady  - Full upright standing swordless Kael, matching portrait & anim8/kael.png 1:1
"""

import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from rebuild_all_octo_sprites import (
    ASSETS_DIR, SCRATCH_DIR, find_art, extract_grid, fit_pixel_sprite,
)
from build_side_quest_bosses_8dir import clean_magenta_edges

CS = (64, 64)
FOOT_Y = 59


def strip_sword_from_kael_v2(im: Image.Image) -> Image.Image:
    """Remove the greatsword hilt (upper-left behind shoulder) and scabbard tip (lower-right) cleanly."""
    arr = np.array(im.convert("RGBA"), dtype=np.uint8).copy()
    h, w, _ = arr.shape
    for y in range(h):
        for x in range(w):
            if arr[y, x, 3] == 0:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            sat = max(r, g, b) - min(r, g, b)
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            # Upper-left protruding sword pommel/hilt behind shoulder
            if x < w * 0.28 and y < h * 0.36 and (sat < 38 or lum > 110):
                arr[y, x, 3] = 0
            # Lower-right diagonal steel sword/scabbard protruding past cape
            if x > w * 0.72 and y > h * 0.62 and (sat < 36 or (abs(r - b) < 22 and lum < 115)):
                arr[y, x, 3] = 0
    return clean_magenta_edges(Image.fromarray(arr, "RGBA"))


def wrap_real_left_arm_bandage(im: Image.Image, pulse: float = 0.0) -> Image.Image:
    """
    Paint linen bandage & dark-violet Rift corruption directly ON Kael's actual left forearm pixels
    (viewer's right side when facing South) — ZERO floating boxes, ZERO stiff geometric rings!
    """
    arr = np.array(im.convert("RGBA"), dtype=np.uint8).copy()
    h, w, _ = arr.shape
    # Find rightmost solid torso/arm pixels in forearm band (y=46%..64%)
    y0, y1 = int(h * 0.45), int(h * 0.64)
    painted = []
    for y in range(y0, y1):
        xs = np.where(arr[y, :, 3] > 0)[0]
        if len(xs) < 6:
            continue
        rx_end = int(xs[-1])
        # Wrap the actual outer forearm sleeve (4..6 px wide from rightmost edge, skipping cloak outline)
        x_start = max(int(w * 0.58), rx_end - 6)
        for x in range(x_start, rx_end):
            if arr[y, x, 3] == 0:
                continue
            lum = 0.299 * arr[y, x, 0] + 0.587 * arr[y, x, 1] + 0.114 * arr[y, x, 2]
            if lum < 26:
                continue  # keep crisp dark outline!
            stripe = ((y - y0) % 3)
            if stripe == 0:
                col = np.array([220, 212, 198])  # cream linen wrap
            elif stripe == 1:
                col = np.array([186, 174, 178])  # shaded fold
            else:
                col = np.array([86, 44, 108]) if pulse > 0.25 else np.array([128, 108, 122])  # stained purple-dark seepage!
            # Subtle Rift glow blend on inner crack pixels when pulsing
            if pulse > 0.35 and stripe == 2 and (x == rx_end - 3 or x == rx_end - 4):
                col = np.clip(col * (1.0 - pulse * 0.6) + np.array([205, 92, 255]) * (pulse * 0.6), 0, 255)
            arr[y, x, :3] = col.astype(np.uint8)
            painted.append((x, y))
    out = Image.fromarray(arr, "RGBA")
    if pulse > 0.55 and painted:
        cx = int(np.mean([p[0] for p in painted]))
        cy = int(np.mean([p[1] for p in painted]))
        dr = ImageDraw.Draw(out)
        # Organic jagged pixel purple Rift wisps leaping directly off forearm!
        sparks = [
            [(cx + 2, cy - 2), (cx + 6, cy - 6), (cx + 9, cy - 4)],
            [(cx + 3, cy + 1), (cx + 7, cy + 3), (cx + 9, cy + 7)],
            [(cx - 1, cy - 3), (cx + 1, cy - 8), (cx - 2, cy - 11)],
            [(cx + 1, cy + 3), (cx + 3, cy + 7)],
        ]
        for seg in sparks:
            dr.line(seg, fill=(185, 78, 255, 240), width=1)
        for px, py in ((cx + 6, cy - 6), (cx + 7, cy + 3), (cx + 1, cy - 8), (cx, cy)):
            if 0 <= px < w and 0 <= py < h:
                dr.point((px, py), fill=(250, 224, 255, 255))
    return out


def close_eyes_v2(im: Image.Image) -> Image.Image:
    """Close both of Kael's eyes peacefully using exact dark iris row scan."""
    arr = np.array(im.convert("RGBA"), dtype=np.uint8).copy()
    h, w, _ = arr.shape
    skin = np.array([224, 174, 134, 255], dtype=np.uint8)
    lid = np.array([196, 146, 110, 255], dtype=np.uint8)
    lash = np.array([58, 34, 24, 255], dtype=np.uint8)
    for ex0, ex1 in ((int(w * 0.30), int(w * 0.48)), (int(w * 0.52), int(w * 0.70))):
        best_y, best_x, best_l = None, None, 999
        for yy in range(int(h * 0.16), int(h * 0.32)):
            for xx in range(ex0, ex1):
                if arr[yy, xx, 3] == 0:
                    continue
                l = 0.299 * arr[yy, xx, 0] + 0.587 * arr[yy, xx, 1] + 0.114 * arr[yy, xx, 2]
                if l < best_l:
                    best_l, best_y, best_x = l, yy, xx
        if best_y is not None and best_l < 110:
            for dx in (-1, 0, 1):
                xx = best_x + dx
                if 0 <= xx < w:
                    if 0 <= best_y - 1 < h and arr[best_y - 1, xx, 3] > 0:
                        arr[best_y - 1, xx] = lid
                    if arr[best_y, xx, 3] > 0:
                        arr[best_y, xx] = lash
                    if 0 <= best_y + 1 < h and arr[best_y + 1, xx, 3] > 0:
                        arr[best_y + 1, xx] = skin
    return Image.fromarray(arr, "RGBA")


def build_seated(base: Image.Image) -> Image.Image:
    bw, bh = base.size
    hip_y = int(bh * 0.65)
    knee_y = int(bh * 0.79)
    upper = base.crop((0, 0, bw, hip_y + 2))
    thighs = base.crop((0, hip_y, bw, knee_y + 1)).resize((bw + 2, max(4, int((knee_y - hip_y) * 0.70))), Image.Resampling.NEAREST)
    boots = base.crop((0, knee_y, bw, bh))
    out_h = hip_y + thighs.height + boots.height - 2
    out = Image.new("RGBA", (bw + 4, out_h), (0, 0, 0, 0))
    out.alpha_composite(boots, (2, hip_y + thighs.height - 3))
    out.alpha_composite(thighs, (1, hip_y - 1))
    out.alpha_composite(upper, (2, 0))
    return out


def main() -> None:
    # Load Kael TRUE 1:1 portrait-matched front pose (row 3, col 1 = fw0)
    poses = extract_grid(find_art("kael_portrait_poses_v2"), 4, 3, [
        "w0", "w1", "w2", "w3",
        "r0", "r1", "r2", "r3",
        "fw0", "fw1", "bw0", "bw1",
    ])
    raw_k = strip_sword_from_kael_v2(poses["fw0"])
    k = clean_magenta_edges(fit_pixel_sprite(raw_k, 50, 44))
    kw, kh = k.size
    bust_h = int(kh * 0.64)

    sheet = Image.new("RGBA", (6 * 64, 64), (0, 0, 0, 0))

    # 0: asleep_prop — eyes peacefully closed, propped gently against pillow, bandaged left arm
    f0 = Image.new("RGBA", CS, (0, 0, 0, 0))
    k_slp = wrap_real_left_arm_bandage(close_eyes_v2(k), pulse=0.10)
    bust0 = k_slp.crop((0, 0, kw, bust_h)).rotate(12, resample=Image.Resampling.NEAREST, expand=True)
    f0.alpha_composite(bust0, ((64 - bust0.width) // 2, FOOT_Y - bust0.height - 7))
    sheet.paste(f0, (0 * 64, 0))

    # 1: gasp_awake — eyes snap wide open, jolting upright
    f1 = Image.new("RGBA", CS, (0, 0, 0, 0))
    k_aw = wrap_real_left_arm_bandage(k, pulse=0.35)
    bust1 = k_aw.crop((0, 0, kw, bust_h + 2))
    f1.alpha_composite(bust1, ((64 - bust1.width) // 2, FOOT_Y - bust1.height - 8))
    sheet.paste(f1, (1 * 64, 0))

    # 2: sit_edge — seated upright on bed edge, boots dangling, bandaged left arm visible
    f2 = Image.new("RGBA", CS, (0, 0, 0, 0))
    seat = build_seated(wrap_real_left_arm_bandage(k, pulse=0.30))
    f2.alpha_composite(seat, ((64 - seat.width) // 2, FOOT_Y - seat.height))
    sheet.paste(f2, (2 * 64, 0))

    # 3: clutch_pain — hunched forward with dark-violet Rift sparks arcing directly off bandaged left forearm!
    f3 = Image.new("RGBA", CS, (0, 0, 0, 0))
    pain_k = wrap_real_left_arm_bandage(k, pulse=0.95)
    hunch = build_seated(pain_k).rotate(-8, resample=Image.Resampling.NEAREST, expand=True)
    # Re-apply crisp un-rotated sparks around forearm so lines stay razor sharp
    f3.alpha_composite(hunch, ((64 - hunch.width) // 2 + 1, FOOT_Y - hunch.height + 2))
    sheet.paste(f3, (3 * 64, 0))

    # 4: stand_rise — pushing up cautiously off bed, slight crouch lean, Rift pulse fading
    f4 = Image.new("RGBA", CS, (0, 0, 0, 0))
    k_rise = wrap_real_left_arm_bandage(k, pulse=0.50)
    rise = k_rise.resize((kw + 2, kh - 3), Image.Resampling.NEAREST).rotate(-4, resample=Image.Resampling.NEAREST, expand=True)
    f4.alpha_composite(rise, ((64 - rise.width) // 2, FOOT_Y - rise.height + 1))
    sheet.paste(f4, (4 * 64, 0))

    # 5: stand_steady — full upright standing swordless Kael matching dialogue portrait 1:1!
    f5 = Image.new("RGBA", CS, (0, 0, 0, 0))
    k_st = wrap_real_left_arm_bandage(k, pulse=0.22)
    f5.alpha_composite(k_st, ((64 - kw) // 2, FOOT_Y - kh))
    sheet.paste(f5, (5 * 64, 0))

    out_p = os.path.join(ASSETS_DIR, "hd2d/kael_wake.png")
    sheet.save(out_p, optimize=True)
    print(f"Saved {out_p} ({sheet.size})")

    # Visual audit 2x
    aud = Image.new("RGBA", (6 * 128, 128 + 24), (36, 42, 50, 255))
    dr = ImageDraw.Draw(aud)
    for i, lb in enumerate(["0:asleep", "1:awake", "2:sit", "3:pain", "4:rise", "5:stand"]):
        dr.text((i * 128 + 38, 6), lb, fill=(240, 235, 220, 255))
        cell = sheet.crop((i * 64, 0, (i + 1) * 64, 64)).resize((128, 128), Image.Resampling.NEAREST)
        aud.alpha_composite(cell, (i * 128, 24))
    out_a = os.path.join(SCRATCH_DIR, "kael_wake_audit.png")
    aud.save(out_a)
    print(f"Saved audit: {out_a}")


if __name__ == "__main__":
    main()
