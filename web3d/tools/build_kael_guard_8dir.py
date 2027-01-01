#!/usr/bin/env python3
"""Build Kael's authentic 8-direction skeletal guard & parry animation sheet.

Reuses the exact Octopath II pixel-art body extractor, 2-bone IK arm solver,
weathered broadsword renderer, and shoulder pauldron/cloak layering from
build_kael_sword_8dir.py so Kael's guard/parry matches anim8/kael.png and
hd2d/kael_sword.png pixel-for-pixel with ZERO cartoon mismatch and ZERO
squash/stretch.

Output:
  - web3d/public/assets/hd2d/kael_guard.png (1024x1024, 8 cols x 8 rows, 128x128/cell)
      Rows 0..7 match exact _vec_to_dir8: 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE.
      Cols 0..2: Raise into diagonal cross-guard + parry glint on cols 1..2.
      Cols 3..7: Braced defensive guard hold loop with subtle skeletal breathing.
"""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import build_kael_sword_8dir as ks

ROOT = ks.ROOT
ASSETS = ks.ASSETS
OUT_GUARD = ASSETS / "hd2d" / "kael_guard.png"
CELL = ks.CELL


def draw_gold_glint(cx, cy, r=8.0):
    """Crisp warm-gold 4-point parry flash star along the sword blade."""
    layer = np.zeros((CELL, CELL, 4), np.uint8)
    dx = ks.X_GRID - cx
    dy = ks.Y_GRID - cy
    d = np.hypot(dx, dy)
    ax, ay = np.abs(dx), np.abs(dy)
    # 4-point star + bright core
    star = ((ax < 1.35) & (ay < r)) | ((ay < 1.35) & (ax < r)) | (d < r * 0.34)
    diag = (np.abs(ax - ay) < 1.1) & (d < r * 0.55)
    core = d < r * 0.24
    layer[star | diag] = np.array([255, 224, 108, 255], np.uint8)
    layer[core] = np.array([255, 253, 232, 255], np.uint8)
    # Thin outer rim for readability on bright backgrounds
    rim = (((ax < 2.2) & (ay < r + 0.8)) | ((ay < 2.2) & (ax < r + 0.8))) & ~(star | diag)
    layer[rim] = np.array([216, 146, 42, 185], np.uint8)
    return layer


# Guard / Parry keyframes per direction family (work_d in {0=S, 4=N, 5=NE, 6=E, 7=SE})
# Tuple: (hdx, hdy, blade_deg, lean, bob, bend, sword_behind, arm_behind, glint_r)
#   Col 0: snap arm up from low carry into guard
#   Col 1: parry impact lock — upright diagonal guard + bright gold parry star
#   Col 2: parry brace follow-through + fading gold star
#   Cols 3..7: steady braced guard hold loop (subtle skeletal breathing & wrist micro-shift)

SIDE_GUARD = [
    # E (6) & SE (7) — mirrored cleanly to W (2) & SW (1)
    ( 8.5,  5.0, -24, -0.4, 0.5,  1, False, False, 0.0),  # 0: raising blade forward
    (11.5, -2.5, -72, -1.3, 1.5,  1, False, False, 9.5),  # 1: parry lock! vertical-diagonal guard
    (10.5, -1.5, -68, -1.0, 1.5,  1, False, False, 6.2),  # 2: parry follow-through
    (10.0, -0.5, -64, -0.8, 1.0,  1, False, False, 0.0),  # 3: guard hold A
    (10.3, -1.2, -66, -0.9, 1.5,  1, False, False, 0.0),  # 4: guard hold B (brace inhale)
    (10.5, -1.5, -67, -1.0, 1.5,  1, False, False, 0.0),  # 5: guard hold C
    (10.2, -0.8, -65, -0.9, 1.2,  1, False, False, 0.0),  # 6: guard hold D
    ( 9.8, -0.2, -63, -0.7, 1.0,  1, False, False, 0.0),  # 7: guard hold E
]

FRONT_GUARD = [
    # S (0) — sword arm (viewer-left) sweeps across chest in classic diagonal cross-guard
    ( 2.0,  6.5, -22,  0.0, 0.5,  1, False, False, 0.0),  # 0: raising blade across torso
    ( 9.5, -0.5, -42, -0.6, 1.5,  1, False, False, 9.5),  # 1: parry lock! diagonal blade across chest
    ( 8.8,  0.2, -40, -0.4, 1.5,  1, False, False, 6.2),  # 2: parry follow-through
    ( 8.2,  0.8, -38, -0.2, 1.0,  1, False, False, 0.0),  # 3: guard hold A
    ( 8.6,  0.2, -40, -0.3, 1.5,  1, False, False, 0.0),  # 4: guard hold B
    ( 8.8,  0.0, -41, -0.4, 1.5,  1, False, False, 0.0),  # 5: guard hold C
    ( 8.5,  0.5, -39, -0.3, 1.2,  1, False, False, 0.0),  # 6: guard hold D
    ( 8.0,  1.0, -37, -0.2, 1.0,  1, False, False, 0.0),  # 7: guard hold E
]

BACK_GUARD = [
    # N (4) & NE (5) — mirrored to NW (3); arm lifts forward/upward with blade raised high
    ( 7.5,  4.0, -36,  0.3, 0.5, -1, False, False, 0.0),  # 0: raising blade
    ( 9.5, -4.5, -76,  0.8, 1.5, -1, False, False, 9.5),  # 1: parry lock! blade raised upright
    ( 9.0, -3.5, -72,  0.6, 1.5, -1, False, False, 6.2),  # 2: parry follow-through
    ( 8.5, -2.5, -68,  0.5, 1.0, -1, False, False, 0.0),  # 3: guard hold A
    ( 8.8, -3.2, -70,  0.6, 1.5, -1, False, False, 0.0),  # 4: guard hold B
    ( 9.0, -3.5, -71,  0.7, 1.5, -1, False, False, 0.0),  # 5: guard hold C
    ( 8.7, -2.8, -69,  0.6, 1.2, -1, False, False, 0.0),  # 6: guard hold D
    ( 8.4, -2.2, -67,  0.4, 1.0, -1, False, False, 0.0),  # 7: guard hold E
]


def main():
    walk = np.array(Image.open(ks.KAEL_WALK).convert("RGBA"))
    sheet = np.zeros((8 * CELL, 8 * CELL, 4), np.uint8)

    for d8 in range(8):
        body_empty, work_d, mir = ks.make_base_torso(walk, d8, empty_scabbard=True, remove_arm=True)
        kind = ks.dir_kind(work_d)
        tbl = {'side': SIDE_GUARD, 'front': FRONT_GUARD, 'back': BACK_GUARD}[kind]
        blade_len = 34.5 if work_d == 6 else 32.5

        for f, spec in enumerate(tbl):
            hdx, hdy, bdeg, lean, bob, bend, sw_bh, arm_bh, glint_r = spec
            frame, (sx, sy, hx, hy) = ks.render_ik_pose(
                body_empty, work_d, hdx, hdy, bdeg, lean, bob, bend,
                show_sword=True, exposed=1.0,
                sword_behind=sw_bh, arm_behind=arm_bh,
                blade_len=blade_len,
            )
            if glint_r > 0:
                rad = math.radians(bdeg)
                gx = hx + math.cos(rad) * (blade_len * 0.48)
                gy = hy + math.sin(rad) * (blade_len * 0.48)
                ks.over(frame, draw_gold_glint(max(8, min(CELL - 8, gx)), max(8, min(CELL - 8, gy)), glint_r))

            sheet[d8 * CELL:(d8 + 1) * CELL, f * CELL:(f + 1) * CELL] = frame[:, ::-1] if mir else frame

    OUT_GUARD.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sheet).save(OUT_GUARD)
    print(f"Saved authentic Octopath II Kael 8-dir skeletal guard sheet -> {OUT_GUARD} {sheet.shape[1]}x{sheet.shape[0]}")


if __name__ == "__main__":
    main()
