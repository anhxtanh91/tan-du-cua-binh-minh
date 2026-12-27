#!/usr/bin/env python3
"""
Build full articulated 8-direction Idle / Walk / Attack sprite sheet for the River Crab Boss
("Sinh Vật Rìa Suối" / river_crab):
  web3d/public/assets/boss_hd8/river_crab.png (12 cols x 24 rows, 80x80 cells, foot_y=74)

Derived from bespoke Octopath Traveler II master sheet: boss_river_crab_v1_*.jpg (4x2 grid):
  Row 0: front_r (S/SE), side_r (E), back (N), diag_ne (NE)
  Row 1: windup (overhead glowing pincer raise), lunge (roaring pincer snap), slam (dual-claw ground smash), recoil (staggered back)

Animation layout (matches sideEnemy.js rows=24 exactly!):
  Rows  0..7 : Idle (8 dirs, 12 frames) - continuous shell breathing above planted legs + subtle pincer sway + crimson eye pulse
  Rows  8..15: Walk (8 dirs, 12 frames) - articulated alternating 6-leg crab scuttle gait + rolling shell bob (zero cracks!)
  Rows 16..23: Attack (8 dirs, 12 frames):
      0..2 : crouch coil -> raise pincers
      3..6 : intimidating overhead windup holding glowing crimson-violet claws + telegraph glint (matches sideEnemy windup!)
      7..8 : explosive forward roaring pincer snap lunge + sweeping slash arc
      9..10: crushing dual-claw ground slam + aqua-violet splash burst
      11   : recoil/ease back into combat stance

Also writes a clean standalone recoil/daze sprite: hd2d/river_crab_recoil.png (80x80)
and a full visual audit sheet: scratch/river_crab_8dir_audit.png
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from rebuild_all_octo_sprites import (
    ASSETS_DIR, SCRATCH_DIR,
    find_art, remove_magenta_bg, fit_pixel_sprite, place_sprite,
    draw_diamond_glint, draw_rich_slash,
)

OUT_DIR = os.path.join(ASSETS_DIR, "boss_hd8")
os.makedirs(OUT_DIR, exist_ok=True)
CS = (80, 80)
FOOT_Y = 74

DIR_VECS = {
    0: (0.0, 1.0),       # S
    1: (-0.707, 0.707),  # SW
    2: (-1.0, 0.0),      # W
    3: (-0.707, -0.707), # NW
    4: (0.0, -1.0),      # N
    5: (0.707, -0.707),  # NE
    6: (1.0, 0.0),       # E
    7: (0.707, 0.707),   # SE
}


def extract_crab_grid(sheet_path: str) -> dict[str, Image.Image]:
    """Extract all 8 poses carefully with violet-Rift-safe chroma key (preserves purple veins & glow!)."""
    im = Image.open(sheet_path).convert("RGBA")
    w, h = im.size
    cw, ch = w / 4, h / 2
    names = ["front_r", "side_r", "back", "diag_ne", "windup", "lunge", "slam", "recoil"]
    out = {}
    for idx, name in enumerate(names):
        r, c = idx // 4, idx % 4
        x0 = int(round(c * cw + cw * 0.008))
        y0 = int(round(r * ch + ch * 0.008))
        x1 = int(round((c + 1) * cw - cw * 0.008))
        y1 = int(round((r + 1) * ch - ch * 0.008))
        # allow_purple_fx=True protects the glowing Rift cracks & purple-crimson shell mist!
        cut = remove_magenta_bg(im.crop((x0, y0, x1, y1)), allow_purple_fx=True)
        # Second gentle pure-magenta halo killer (R & B > 165, G < 95, |R-B| < 42) right on outer borders
        arr = np.array(cut, dtype=np.uint8)
        ch_i, cw_i, _ = arr.shape
        for _ in range(2):
            a = arr[:, :, 3] > 0
            adj = np.zeros((ch_i, cw_i), dtype=bool)
            adj[1:, :] |= ~a[:-1, :]
            adj[:-1, :] |= ~a[1:, :]
            adj[:, 1:] |= ~a[:, :-1]
            adj[:, :-1] |= ~a[:, 1:]
            rr, gg, bb = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)
            pure_m = a & adj & (rr > 155) & (bb > 150) & (gg < 105) & (np.abs(rr - bb) < 46)
            arr[pure_m, 3] = 0
            soft_m = (arr[:, :, 3] > 0) & adj & (rr - gg > 30) & (bb - gg > 28) & (np.abs(rr - bb) < 44) & (rr > 110)
            arr[soft_m, 0] = (rr[soft_m] * 35 // 100).clip(20, 90).astype(np.uint8)
            arr[soft_m, 1] = (gg[soft_m] * 38 // 100).clip(20, 90).astype(np.uint8)
            arr[soft_m, 2] = (bb[soft_m] * 45 // 100).clip(25, 110).astype(np.uint8)
        out[name] = Image.fromarray(arr, "RGBA")
    return out


def crab_idle_frame(base: Image.Image, f: int, n: int) -> Image.Image:
    """
    Continuous articulated breathing shell bob (NO sliced gap!):
      - Upper carapace + eyes + raised claws breathe gently up/down (-1px)
      - Lower leg tips stay planted solidly at foot_y=74!
    """
    phase = 2.0 * math.pi * f / n
    s = math.sin(phase)
    breath = 1 if s > 0.25 else 0
    arr = np.array(base.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    cw, ch = CS
    px = (cw - sw) // 2
    py = FOOT_Y - sh
    leg_root_y = int(round(sh * 0.68))

    out = np.zeros((ch, cw, 4), dtype=np.uint8)
    for dy_loc in range(-breath, sh):
        if dy_loc >= leg_root_y:
            sy = dy_loc
        elif breath > 0:
            sy = int(round((dy_loc + breath) * (leg_root_y - 1) / max(1, leg_root_y - 1 + breath)))
        else:
            sy = dy_loc
        sy = max(0, min(sh - 1, sy))
        dst_y = py + dy_loc
        if 0 <= dst_y < ch:
            xs = np.where(arr[sy, :, 3] > 0)[0]
            if len(xs) > 0:
                dx = xs + px
                ok = (dx >= 0) & (dx < cw)
                out[dst_y, dx[ok]] = arr[sy, xs[ok]]
    # Subtle pulsing crimson glint shimmer across carapace/eyes on inhale peak
    if s > 0.65:
        out_im = Image.fromarray(out, "RGBA")
        rr = out[:, :, 0].astype(int)
        gg = out[:, :, 1].astype(int)
        bb = out[:, :, 2].astype(int)
        eyes = (out[:, :, 3] > 0) & (rr > 180) & (gg < 80) & (bb < 90)
        if eyes.any():
            out[eyes, 0] = 255
            out[eyes, 1] = np.minimum(255, out[eyes, 1].astype(int) + 60)
            out[eyes, 2] = np.minimum(255, out[eyes, 2].astype(int) + 45)
        return Image.fromarray(out, "RGBA")
    return Image.fromarray(out, "RGBA")


def crab_walk_frame(base: Image.Image, dir8: int, f: int, n: int) -> Image.Image:
    """
    Articulated 6-leg alternating crab-scuttle gait (ZERO horizontal cracks!):
      - Carapace + claws stay 100% intact, rolling subtly side-to-side with rhythmic bob
      - Lower leg region (below hip_y = 66%) splits smoothly into alternating left/right leg columns
        (stride shear 0 at hip_y -> ±2.4px at leg tips, 4-row overlap into carapace socket!)
      - Alternating tripod wave lifts opposite leg tips cleanly off the ground!
    """
    phase = 2.0 * math.pi * f / n
    s = math.sin(phase)
    c = math.cos(phase)
    arr = np.array(base.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    cw, ch = CS
    px = (cw - sw) // 2
    py = FOOT_Y - sh

    hip_y = int(round(sh * 0.66))
    socket_top = max(2, hip_y - 4)  # 4 full rows overlapping underside of carapace -> ZERO cracks!
    bob = -1 if abs(s) > 0.45 else 0
    dir_sign = -1 if dir8 in (1, 2, 3) else (1 if dir8 in (5, 6, 7) else 0)
    roll_dx = int(round(s * 0.9 + dir_sign * 0.4))

    # Build alternating left/right tripod leg layers (3 bands across crab width: outer legs step together!)
    leg_a = np.zeros_like(arr)
    leg_b = np.zeros_like(arr)
    upper = arr.copy()
    third = max(6, sw // 4)
    for y in range(socket_top, sh):
        for x in range(sw):
            if arr[y, x, 3] == 0:
                continue
            # Segment alternating leg groups across horizontal span (simulates 6 crab legs stepping!)
            band = (x // third) % 2
            if y < hip_y + 2:
                # Overlap socket band keeps carapace attached solidly to BOTH leg groups
                leg_a[y, x] = arr[y, x]
                leg_b[y, x] = arr[y, x]
            else:
                if band == 0:
                    leg_a[y, x] = arr[y, x]
                else:
                    leg_b[y, x] = arr[y, x]
                upper[y, x, 3] = 0

    out = np.zeros((ch, cw, 4), dtype=np.uint8)

    def draw_legs(l_arr: np.ndarray, ls: float) -> None:
        stride = 2.6 if dir8 in (2, 6, 1, 3, 5, 7) else 1.5
        lift = max(0.0, ls) * 2.0
        shade = 0.85 if ls < -0.2 else 1.0
        for y in range(socket_top, sh):
            xs = np.where(l_arr[y, :, 3] > 0)[0]
            if len(xs) == 0:
                continue
            t = max(0.0, (y - hip_y) / max(1.0, sh - 1 - hip_y))
            ox = int(round(ls * stride * (t ** 1.1)))
            dy = int(round(bob * (1.0 - t) - lift * t))
            dst_y = py + y + dy
            if 0 <= dst_y < ch:
                for x in xs:
                    dx = x + px + ox
                    if 0 <= dx < cw:
                        if shade < 0.999:
                            out[dst_y, dx, 0] = int(l_arr[y, x, 0] * shade)
                            out[dst_y, dx, 1] = int(l_arr[y, x, 1] * shade)
                            out[dst_y, dx, 2] = int(l_arr[y, x, 2] * shade)
                            out[dst_y, dx, 3] = 255
                        else:
                            out[dst_y, dx] = l_arr[y, x]
            # Bridge 1px vertical step if lifting leg tip leaves socket seam open
            if y >= hip_y and y < sh - 2 and dst_y + 1 < ch and dy < 0:
                for x in xs:
                    dx = x + px + ox
                    if 0 <= dx < cw and out[dst_y + 1, dx, 3] == 0:
                        out[dst_y + 1, dx] = l_arr[y, x]

    if s < 0:
        draw_legs(leg_a, s)
        draw_legs(leg_b, -s)
    else:
        draw_legs(leg_b, -s)
        draw_legs(leg_a, s)

    # Composite intact carapace & giant pincers on top with subtle rocking sway!
    for y in range(sh):
        xs = np.where(upper[y, :, 3] > 0)[0]
        if len(xs) == 0:
            continue
        dst_y = py + y + bob
        ox = roll_dx if y < hip_y else int(round(roll_dx * 0.4))
        if 0 <= dst_y < ch:
            for x in xs:
                dx = x + px + ox
                if 0 <= dx < cw:
                    out[dst_y, dx] = upper[y, x]
        # Solidify seam directly beneath carapace bottom during bob peak
        if bob < 0 and hip_y - 2 <= y <= hip_y + 2 and dst_y + 1 < ch:
            for x in xs:
                dx = x + px + ox
                if 0 <= dx < cw and out[dst_y + 1, dx, 3] == 0:
                    out[dst_y + 1, dx] = upper[y, x]

    return Image.fromarray(out, "RGBA")


def draw_water_splash_arc(canvas: Image.Image, cx: int, cy: int, prog: float) -> None:
    """Crisp 32-bit pixel aqua-violet water/mud slam burst right under the crab's crushing pincers!"""
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(ov)
    p = max(0.0, min(1.0, prog))
    fade = int(240 * (1.0 - p * 0.55))
    r_x = 12 + 22 * p
    r_y = 3.5 + 4.5 * p
    # Broken pixel shockwave foam ring (organic HD-2D look, not a thin vector oval!)
    for i in range(28):
        if i % 5 == 2:
            continue
        ang = (i / 28.0) * math.pi * 2.0
        px = int(round(cx + math.cos(ang) * r_x))
        py = int(round(cy + math.sin(ang) * r_y))
        col = (232, 250, 255, fade) if i % 2 == 0 else (120, 218, 248, int(fade * 0.9))
        dr.rectangle([px - 1, py, px + 1, py + 1], fill=col)
    # Bursting upward water plumes & Rift violet sparks
    for i in range(12):
        ang = -math.pi + (i / 11.0) * math.pi
        rad = 9 + (18 + (i % 3) * 6) * p
        px = int(round(cx + math.cos(ang) * rad))
        py = int(round(cy + math.sin(ang) * rad * 0.72 - 7 * math.sin(p * math.pi)))
        col = (230, 250, 255, fade) if i % 3 == 0 else ((130, 224, 255, fade) if i % 3 == 1 else (196, 98, 255, int(fade * 0.92)))
        sz = 2 if i % 2 == 0 else 1
        dr.rectangle([px - sz // 2, py - sz // 2, px + sz, py + sz], fill=col)
    canvas.alpha_composite(ov)


def build_crab_sheet(poses: dict[str, Image.Image]) -> None:
    # Fit every hand-drawn pose consistently on 80x80 (crabs are wide & imposing: ~68-74px wide, ~46-60px tall!)
    f_r = fit_pixel_sprite(poses["front_r"], 50, 72, allow_purple_fx=True)
    s_r = fit_pixel_sprite(poses["side_r"], 50, 72, allow_purple_fx=True)
    s_l = s_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    bk = fit_pixel_sprite(poses["back"], 50, 72, allow_purple_fx=True)
    ne = fit_pixel_sprite(poses["diag_ne"], 50, 72, allow_purple_fx=True)
    nw = ne.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    f_l = f_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    bases = {0: f_r, 1: f_l, 2: s_l, 3: nw, 4: bk, 5: ne, 6: s_r, 7: f_r}

    wind_r = fit_pixel_sprite(poses["windup"], 62, 72, allow_purple_fx=True)
    wind_l = wind_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    lunge_r = fit_pixel_sprite(poses["lunge"], 54, 76, allow_purple_fx=True)
    lunge_l = lunge_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    slam_r = fit_pixel_sprite(poses["slam"], 52, 76, allow_purple_fx=True)
    slam_l = slam_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    recoil = fit_pixel_sprite(poses["recoil"], 58, 72, allow_purple_fx=True)

    # Save standalone recoil/stagger sprite too (useful for daze/death FX)
    place_sprite(CS, recoil, FOOT_Y).save(os.path.join(ASSETS_DIR, "hd2d/river_crab_recoil.png"), optimize=True)

    sheet = Image.new("RGBA", (12 * 80, 24 * 80), (0, 0, 0, 0))
    for d in range(8):
        is_left = d in (1, 2, 3)
        is_back = d in (3, 4, 5)
        vx, vy = DIR_VECS[d]
        w_sp = wind_l if is_left else wind_r
        l_sp = lunge_l if is_left else lunge_r
        sm_sp = slam_l if is_left else slam_r

        for f in range(12):
            # Rows 0..7: Idle
            fr_idle = crab_idle_frame(bases[d], f, 12)
            sheet.paste(fr_idle, (f * 80, d * 80))

            # Rows 8..15: Articulated 6-leg crab scuttle Walk
            fr_walk = crab_walk_frame(bases[d], d, f, 12)
            sheet.paste(fr_walk, (f * 80, (d + 8) * 80))

            # Rows 16..23: Full multi-pose Combat Attack! (matches sideEnemy.js: f=0..6 windup, f=7..11 strike)
            if f <= 1:
                # Crouch anticipation
                t = (f + 1) / 2.0
                fr_atk = place_sprite(CS, bases[d], FOOT_Y, dx=int(-vx * 2 * t), dy=int(2 * t), sx=1.05, sy=0.92)
            elif f <= 6:
                # Overhead glowing pincer raise windup!
                t = (f - 2) / 4.0
                dy_u = -int(round(math.sin(t * math.pi) * 2.5))
                if is_back:
                    fr_atk = place_sprite(CS, bases[d], FOOT_Y, dy=dy_u - 2, sx=1.08, sy=1.08)
                else:
                    fr_atk = place_sprite(CS, w_sp, FOOT_Y, dy=dy_u, sx=1.0 + 0.04 * t, sy=1.0 + 0.05 * t)
                if f in (5, 6):
                    # Crimson-violet telegraph claw glint on both raised pincers!
                    draw_diamond_glint(fr_atk, 24, 24, 7 if f == 6 else 5, (255, 110, 145), 240)
                    draw_diamond_glint(fr_atk, 56, 24, 7 if f == 6 else 5, (205, 110, 255), 240)
            elif f <= 8:
                # Explosive forward roaring pincer snap lunge + sweeping crimson-violet slash!
                dx = int(round(vx * (6 if f == 7 else 9)))
                dy = int(round(vy * 3)) - (2 if f == 7 else 0)
                fr_atk = place_sprite(CS, bases[d] if is_back else l_sp, FOOT_Y, dx=dx, dy=dy, sx=1.06, sy=0.96)
                draw_rich_slash(fr_atk, 40 + int(vx * 18), 46 + int(vy * 12), 22, d, (f - 6) / 2.6, (215, 72, 175), thickness=7, sweep_deg=155)
            elif f <= 10:
                # Massive dual-claw ground slam smashing water/mud upward!
                fr_atk = place_sprite(CS, bases[d] if is_back else sm_sp, FOOT_Y, dx=int(vx * 4), dy=1 if f == 9 else 0, sx=1.06, sy=0.94)
                draw_water_splash_arc(fr_atk, 40 + int(vx * 8), FOOT_Y - 2, (f - 8.5) / 2.2)
            else:
                # Recover smoothly back into combat stance
                fr_atk = place_sprite(CS, bases[d], FOOT_Y, dx=int(vx * 2))

            sheet.paste(fr_atk, (f * 80, (d + 16) * 80))

    out_p = os.path.join(OUT_DIR, "river_crab.png")
    sheet.save(out_p, optimize=True)
    print(f"Saved {out_p} ({sheet.size})")

    # Visual audit PNG: 8-dir walk + attack keyframes + idle cycle!
    aud = Image.new("RGBA", (12 * 80 + 110, 6 * 80 + 20), (30, 34, 44, 255))
    dr = ImageDraw.Draw(aud)
    rows_show = [
        ("8-dir Idle", [0, 1, 2, 3, 4, 5, 6, 7], 0),
        ("Walk S(8)", None, 8),
        ("Walk E(14)", None, 14),
        ("Walk W(10)", None, 10),
        ("Atk E(22)", None, 22),
        ("Atk S(16)", None, 16),
    ]
    for ri, (lbl, dirs, r_idx) in enumerate(rows_show):
        y0 = ri * 80 + 10
        dr.text((6, y0 + 34), lbl, fill=(245, 236, 210, 255))
        if dirs is not None:
            for ci, d8 in enumerate(dirs):
                aud.alpha_composite(sheet.crop((0, d8 * 80, 80, (d8 + 1) * 80)), (110 + ci * 80, y0))
                dr.text((110 + ci * 80 + 28, y0 + 2), ["S", "SW", "W", "NW", "N", "NE", "E", "SE"][d8], fill=(195, 220, 245, 255))
        else:
            for f in range(12):
                aud.alpha_composite(sheet.crop((f * 80, r_idx * 80, (f + 1) * 80, (r_idx + 1) * 80)), (110 + f * 80, y0))
    out_a = os.path.join(SCRATCH_DIR, "river_crab_8dir_audit.png")
    aud.save(out_a)
    print(f"Saved audit: {out_a}")


def main() -> None:
    src = find_art("boss_river_crab_v1")
    print(f"Loading bespoke river crab master art: {src}")
    poses = extract_crab_grid(src)
    build_crab_sheet(poses)
    print("River Crab Boss 8-dir build complete!")


if __name__ == "__main__":
    main()
