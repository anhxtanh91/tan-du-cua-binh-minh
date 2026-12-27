#!/usr/bin/env python3
"""
Build full 8-direction Idle / Walk / Attack sprite sheets (12 cols x 24 rows, 80x80 cells, foot_y=74)
for ALL 4 major story/realm bosses:
  - web3d/public/assets/boss_hd8/malakor.png
  - web3d/public/assets/boss_hd8/boss_lyra.png
  - web3d/public/assets/boss_hd8/boss_guardian.png
  - web3d/public/assets/boss_hd8/boss_clara.png

Uses true hand-drawn S, SE, E, NE, N turnaround views (mirrored cleanly for SW, W, NW)
plus hand-drawn attack/cast/slam poses (including true BACK overhead attacks for N/NW/NE!).
"""

import glob
import math
import os
import numpy as np
from PIL import Image, ImageDraw
import sys

sys.path.insert(0, os.path.dirname(__file__))
from rebuild_all_octo_sprites import (
    ART_DIR, ASSETS_DIR, SCRATCH_DIR,
    find_art, extract_grid, fit_pixel_sprite, place_sprite,
    anim_humanoid_frame, draw_rich_slash, draw_diamond_glint,
)

OUT_DIR = os.path.join(ASSETS_DIR, "boss_hd8")
os.makedirs(OUT_DIR, exist_ok=True)
CS = (80, 80)
FOOT_Y = 74


def build_sheet(name: str, dirs_idle: dict[int, Image.Image], dirs_atk_wind: dict[int, Image.Image], dirs_atk_hit: dict[int, Image.Image], kind: str, accent: tuple[int, int, int], is_float: bool = False) -> None:
    sheet = Image.new("RGBA", (12 * 80, 24 * 80), (0, 0, 0, 0))
    dir_vecs = {0: (0, 1), 1: (-0.7, 0.7), 2: (-1, 0), 3: (-0.7, -0.7), 4: (0, -1), 5: (0.7, -0.7), 6: (1, 0), 7: (0.7, 0.7)}

    for d in range(8):
        base = dirs_idle[d]
        aw = dirs_atk_wind[d]
        ah = dirs_atk_hit[d]
        vx, vy = dir_vecs[d]

        # Rows 0..7: Idle (12 frames)
        for f in range(12):
            ph = 2.0 * math.pi * f / 12.0
            if is_float:
                fr = place_sprite(CS, base, FOOT_Y - 2, dy=int(round(math.sin(ph) * 2.5)))
            else:
                fr = anim_humanoid_frame(base, CS, FOOT_Y, d, f, 12, "idle", kind=kind)
            sheet.paste(fr, (f * 80, d * 80))

        # Rows 8..15: Move / Chase Walk (12 frames)
        for f in range(12):
            ph = 2.0 * math.pi * f / 12.0
            if is_float:
                ds = -1 if d in (1, 2, 3) else (1 if d in (5, 6, 7) else 0)
                fr = place_sprite(CS, base, FOOT_Y - 3, dy=int(round(math.sin(ph) * 3.0)), angle=-ds * 6.0)
            else:
                fr = anim_humanoid_frame(base, CS, FOOT_Y, d, f, 12, "walk", kind=kind)
            sheet.paste(fr, (f * 80, (d + 8) * 80))

        # Rows 16..23: Attack (0..4 windup -> 5..8 strike/cast -> 9..11 recover)
        for f in range(12):
            if f <= 4:
                t = f / 4.0
                dx = int(round(-vx * 3 * t))
                dy = -int(round(2 * t))
                fr = place_sprite(CS, aw if f >= 2 else base, FOOT_Y, dx=dx, dy=dy)
                if f == 4:
                    draw_diamond_glint(fr, 40 + int(vx * 12), 34 + int(vy * 8), 7, accent, 235)
            elif f <= 8:
                lunge = math.sin(((f - 4) / 4.0) * math.pi * 0.85)
                dx = int(round(vx * 6 * lunge))
                dy = int(round(vy * 2 * lunge)) - (2 if is_float else 0)
                fr = place_sprite(CS, ah, FOOT_Y, dx=dx, dy=dy)
                if name == "malakor" and d not in (2, 6):
                    # Extra subtle crescent shimmer on front/back/diag cleaves
                    draw_rich_slash(fr, 40 + int(vx * 14), 40 + int(vy * 8), 22, d, (f - 4) / 4.0, accent, thickness=5)
            else:
                t = 1.0 - (f - 8) / 4.0
                fr = place_sprite(CS, base, FOOT_Y, dx=int(round(vx * 3 * t)))
            sheet.paste(fr, (f * 80, (d + 16) * 80))

    out_path = os.path.join(OUT_DIR, f"{name}.png")
    sheet.save(out_path, optimize=True)
    print(f"Saved {out_path} ({sheet.size})")


def mirror_8(s, se, e, ne, n):
    return {
        0: s,
        1: se.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        2: e.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        3: ne.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        4: n,
        5: ne,
        6: e,
        7: se,
    }


def main():
    fit = lambda im, th=66, mw=72: fit_pixel_sprite(im, th, mw)

    # 1. Malakor (true S, E, N, NE, SE, E_windup, E_cleave, N_windup!)
    mk = extract_grid(find_art("malakor_8dir_v1"), 4, 2, [
        "s", "e", "n", "ne",
        "se", "e_wind", "e_hit", "n_wind",
    ])
    m_idle = mirror_8(fit(mk["s"], 68, 68), fit(mk["se"], 68, 68), fit(mk["e"], 68, 70), fit(mk["ne"], 68, 70), fit(mk["n"], 68, 68))
    m_wind = mirror_8(fit(mk["e_wind"], 68, 74), fit(mk["e_wind"], 68, 74), fit(mk["e_wind"], 68, 74), fit(mk["n_wind"], 68, 72), fit(mk["n_wind"], 68, 72))
    m_hit = mirror_8(fit(mk["e_hit"], 66, 76), fit(mk["e_hit"], 66, 76), fit(mk["e_hit"], 66, 76), fit(mk["n_wind"], 68, 72), fit(mk["n_wind"], 68, 72))
    build_sheet("malakor", m_idle, m_wind, m_hit, kind="humanoid", accent=(195, 95, 255), is_float=False)

    # 2. Boss Lyra (true S, E, N, NE, SE, E_cast, E_wave, N_cast!)
    bl = extract_grid(find_art("boss_lyra_8dir_v1"), 4, 2, [
        "s", "e", "n", "ne",
        "se", "e_cast", "e_wave", "n_cast",
    ])
    bl_idle = mirror_8(fit(bl["s"], 64, 62), fit(bl["se"], 64, 64), fit(bl["e"], 64, 68), fit(bl["ne"], 64, 64), fit(bl["n"], 64, 62))
    bl_wind = mirror_8(fit(bl["e_cast"], 64, 68), fit(bl["e_cast"], 64, 68), fit(bl["e_cast"], 64, 68), fit(bl["n_cast"], 64, 68), fit(bl["n_cast"], 64, 68))
    bl_hit = mirror_8(fit(bl["e_wave"], 64, 74), fit(bl["e_wave"], 64, 74), fit(bl["e_wave"], 64, 74), fit(bl["n_cast"], 64, 68), fit(bl["n_cast"], 64, 68))
    build_sheet("boss_lyra", bl_idle, bl_wind, bl_hit, kind="robed", accent=(185, 95, 255), is_float=True)

    # 3 & 4. Forest Guardian & Clara Wraith
    gc = extract_grid(find_art("boss_guardian_clara_8dir_v1"), 4, 2, [
        "g_s", "g_e", "g_n", "g_ne",
        "c_s", "c_e", "c_n", "c_ne",
    ])
    acts = extract_grid(find_art("bosses_true_actions_v2"), 4, 3, [
        "m_idle", "m_up", "m_cleave", "m_slam",
        "bl_cast", "bl_wave", "bg_up", "bg_slam",
        "bc_cast", "bc_lunge", "thr_atk", "grd_atk",
    ])
    g_idle = mirror_8(fit(gc["g_s"], 66, 68), fit(gc["g_s"], 66, 68), fit(gc["g_e"], 66, 68), fit(gc["g_ne"], 66, 68), fit(gc["g_n"], 66, 68))
    g_wind = mirror_8(fit(acts["bg_up"], 68, 72), fit(acts["bg_up"], 68, 72), fit(acts["bg_up"], 68, 72), fit(gc["g_ne"], 68, 70), fit(gc["g_n"], 68, 70))
    g_hit = mirror_8(fit(acts["bg_slam"], 66, 74), fit(acts["bg_slam"], 66, 74), fit(acts["bg_slam"], 66, 74), fit(gc["g_ne"], 66, 70), fit(gc["g_n"], 66, 70))
    build_sheet("boss_guardian", g_idle, g_wind, g_hit, kind="humanoid", accent=(110, 235, 140), is_float=False)

    c_idle = mirror_8(fit(gc["c_s"], 64, 68), fit(gc["c_s"], 64, 68), fit(gc["c_e"], 64, 72), fit(gc["c_ne"], 64, 70), fit(gc["c_n"], 64, 66))
    c_wind = mirror_8(fit(acts["bc_cast"], 64, 70), fit(acts["bc_cast"], 64, 70), fit(acts["bc_cast"], 64, 70), fit(gc["c_ne"], 64, 70), fit(gc["c_n"], 64, 68))
    c_hit = mirror_8(fit(acts["bc_lunge"], 64, 74), fit(acts["bc_lunge"], 64, 74), fit(acts["bc_lunge"], 64, 74), fit(gc["c_ne"], 64, 70), fit(gc["c_n"], 64, 68))
    build_sheet("boss_clara", c_idle, c_wind, c_hit, kind="robed", accent=(130, 225, 255), is_float=True)

    # Visual audit sheet showing ALL 4 bosses walking in all 8 directions + attacking S/E/N!
    audit = Image.new("RGBA", (11 * 80 + 90, 4 * 80 + 24), (38, 44, 52, 255))
    dr = ImageDraw.Draw(audit)
    hdr = ["S", "SW", "W", "NW", "N", "NE", "E", "SE", "AtkS", "AtkE", "AtkN"]
    for i, lb in enumerate(hdr):
        dr.text((90 + i * 80 + 26, 6), lb, fill=(240, 235, 220, 255))
    for ri, nm in enumerate(("malakor", "boss_lyra", "boss_guardian", "boss_clara")):
        dr.text((6, 24 + ri * 80 + 34), nm[:11], fill=(240, 235, 220, 255))
        sh = Image.open(os.path.join(OUT_DIR, f"{nm}.png")).convert("RGBA")
        for d in range(8):
            audit.alpha_composite(sh.crop((3 * 80, (d + 8) * 80, 4 * 80, (d + 9) * 80)), (90 + d * 80, 24 + ri * 80))
        for k, d in enumerate((0, 6, 4)):
            audit.alpha_composite(sh.crop((6 * 80, (d + 16) * 80, 7 * 80, (d + 17) * 80)), (90 + (8 + k) * 80, 24 + ri * 80))
    out_a = os.path.join(SCRATCH_DIR, "bosses_8dir_audit.png")
    audit.save(out_a)
    print(f"Saved audit: {out_a}")


if __name__ == "__main__":
    main()
