#!/usr/bin/env python3
"""
Unified 100%-Authentic Pixel-Art Skeletal Attack Builder for ALL 47 Enemies & Duelists.

NEVER draws cartoon round-head figures! Every single enemy's attack animation is built
strictly from its OWN original pixel-art sprite in `web3d/public/assets/anim8/<sheet>.png`,
segmented into real anatomical bone parts and articulated around joint pivots with ZERO
squash/stretch (`co keo`):

  1) All 26 24-row monsters (`80x80` cells): preserves rows 0..15 untouched and rebuilds
     rows 16..23 (`biped`, `heavy`, `ranged`, `caster`, `beast`, `arachnid`, `flier`, `mimic`).
  2) All 21 16-row enemies & duelists (`64x64` cells): writes `anim8/atk/<sheet>.png`
     (768x512 = 12 cols x 8 rows) directly from their original pixel-art rows 0..7
     (`wolf_bite`, `double_claw`, `biped`, `heavy`, `slime_leap`).

Exact _vec_to_dir8 row order:
  0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE

Synced 100% with sideEnemy.js:
  Cols 0..5 : Distinct windup (raise arm/weapon high overhead, raise both claws high,
              wolf crouch + lift front paw + bare fangs, spider rear-up, mimic lid wide open)
              + gleaming glint on cols 4..5.
  Cols 6..9 : Explosive forward strike (overhead cleave, 3-claw rake, wolf pounce fang-bite,
              boar gore thrust, mimic jaw snap).
  Cols 10..11: Smooth recovery to ready stance.
"""
import math
import os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

ANIM8 = os.path.join(os.path.dirname(__file__), "../public/assets/anim8")
ATK_DIR = os.path.join(ANIM8, "atk")
os.makedirs(ATK_DIR, exist_ok=True)

# Exact _vec_to_dir8 convention from peacehaven.js:
# 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
DIR_VECS = [
    (0.0, 1.0),     # 0: S
    (-0.7, 0.7),    # 1: SW (left)
    (-1.0, 0.0),    # 2: W  (left)
    (-0.7, -0.7),   # 3: NW (left)
    (0.0, -1.0),    # 4: N
    (0.7, -0.7),    # 5: NE (right)
    (1.0, 0.0),     # 6: E  (right)
    (0.7, 0.7),     # 7: SE (right)
]

# 26 existing 24-row monsters (80x80 cells, rows 16..23 rebuilt in-place)
MONSTERS_24 = {
    "goblin":        ("biped",    (255, 232, 165)),
    "goblin_bow":    ("ranged",   (255, 238, 175)),
    "goblin_spear":  ("biped",    (235, 245, 255)),
    "goblin_bomb":   ("biped",    (255, 160, 75)),
    "goblin_shaman": ("caster",   (135, 255, 130)),
    "orc":           ("biped",    (255, 215, 150)),
    "orc_axe":       ("biped",    (255, 185, 120)),
    "orc_chief":     ("heavy",    (255, 150, 75)),
    "skeleton":      ("biped",    (210, 230, 255)),
    "skeleton_bow":  ("ranged",   (210, 235, 255)),
    "lizard":        ("biped",    (130, 245, 215)),
    "troll":         ("heavy",    (210, 220, 235)),
    "golem":         ("heavy",    (255, 200, 110)),
    "necromancer":   ("caster",   (200, 120, 255)),
    "treant":        ("heavy",    (150, 240, 120)),
    "minotaur":      ("heavy",    (255, 140, 85)),
    "boar":          ("beast",    (255, 225, 185)),
    "goblin_rider":  ("beast",    (240, 250, 170)),
    "spider":        ("arachnid", (205, 125, 255)),
    "scorpion":      ("arachnid", (255, 185, 95)),
    "bat":           ("flier",    (205, 135, 255)),
    "harpy":         ("flier",    (255, 215, 125)),
    "imp":           ("flier",    (255, 130, 65)),
    "mimic":         ("mimic",    (255, 215, 95)),
    "mushroom":      ("caster",   (175, 235, 95)),
    "ice_wisp":      ("caster",   (140, 225, 255)),
}

# 21 16-row enemies & duelists (64x64 cells -> anim8/atk/<name>.png from original pixel art!)
ENEMIES_16 = {
    "wolf_grey":   ("wolf_bite",   (235, 245, 255)),
    "wolf_silver": ("wolf_bite",   (190, 235, 255)),
    "wolf":        ("wolf_bite",   (245, 225, 195)),
    "thrall":      ("double_claw", (205, 125, 255)),
    "ghost":       ("double_claw", (145, 232, 255)),
    "slime":       ("slime_leap",  (145, 242, 255)),
    "coral":       ("slime_leap",  (255, 165, 140)),
    "knight":      ("heavy",       (205, 165, 255)),
    "iron_guard":  ("heavy",       (195, 150, 255)),
    "smith":       ("heavy",       (255, 195, 120)),
    "thrain":      ("heavy",       (255, 190, 110)),
    "porter":      ("heavy",       (245, 220, 165)),
    "ranger":      ("biped",       (255, 236, 195)),
    "vex":         ("biped",       (255, 165, 140)),
    "guard":       ("biped",       (225, 238, 255)),
    "guard1":      ("biped",       (225, 238, 255)),
    "guard2":      ("biped",       (225, 238, 255)),
    "traitor":     ("biped",       (195, 225, 255)),
    "hild":        ("biped",       (215, 235, 255)),
    "aelion":      ("biped",       (175, 255, 220)),
    "seraphina":   ("biped",       (165, 248, 225)),
}


def rot_paste(dst: Image.Image, part: Image.Image, pivot: tuple[float, float],
              deg: float, dx: float = 0.0, dy: float = 0.0) -> None:
    """Rotate `part` strictly around `pivot` by `deg` (CCW) with ZERO scaling, then shift (dx, dy)."""
    if abs(deg) < 0.01 and abs(dx) < 0.01 and abs(dy) < 0.01:
        dst.alpha_composite(part)
        return
    px, py = pivot
    rad = math.radians(-deg)
    c, s = math.cos(rad), math.sin(rad)
    tx, ty = px + dx, py + dy
    a, b = c, s
    cc = px - a * tx - b * ty
    dd, e = -s, c
    ff = py - dd * tx - e * ty
    warped = part.transform(part.size, Image.Transform.AFFINE, (a, b, cc, dd, e, ff), resample=Image.Resampling.NEAREST)
    dst.alpha_composite(warped)


def extract_part(arr: np.ndarray, mask: np.ndarray) -> Image.Image:
    out = np.zeros_like(arr)
    out[mask] = arr[mask]
    return Image.fromarray(out)


def draw_glint(d: ImageDraw.ImageDraw, x: float, y: float, r: float, col: tuple[int, int, int]) -> None:
    x, y, r = int(round(x)), int(round(y)), max(3, int(round(r)))
    d.polygon([
        (x, y - r), (x + 2, y - 2), (x + r, y), (x + 2, y + 2),
        (x, y + r), (x - 2, y + 2), (x - r, y), (x - 2, y - 2),
    ], fill=(*col, 235))
    r2 = max(2, r // 2)
    d.polygon([
        (x, y - r2), (x + 1, y - 1), (x + r2, y), (x + 1, y + 1),
        (x, y + r2), (x - 1, y + 1), (x - r2, y), (x - 1, y - 1),
    ], fill=(255, 255, 245, 255))


def draw_bold_slash(d: ImageDraw.ImageDraw, cx: float, cy: float, rad: float,
                    a0: float, a1: float, col: tuple[int, int, int], width: int = 5) -> None:
    steps = 14
    pts_outer, pts_inner = [], []
    for i in range(steps + 1):
        u = i / steps
        ang = a0 + (a1 - a0) * u
        taper = math.sin(u * math.pi)
        pts_outer.append((cx + math.cos(ang) * (rad + taper * 2.0), cy + math.sin(ang) * (rad + taper * 2.0)))
        pts_inner.append((cx + math.cos(ang) * (rad - max(1.0, width * taper)), cy + math.sin(ang) * (rad - max(1.0, width * taper))))
    d.polygon(pts_outer + list(reversed(pts_inner)), fill=(*col, 225))
    core = [(cx + math.cos(a0 + (a1 - a0) * (i / steps)) * (rad + 0.6),
             cy + math.sin(a0 + (a1 - a0) * (i / steps)) * (rad + 0.6)) for i in range(1, steps)]
    if len(core) >= 2:
        d.line(core, fill=(255, 253, 240, 250), width=max(1, width // 2), joint="curve")


def draw_claw_streaks(d: ImageDraw.ImageDraw, cx: float, cy: float, rad: float,
                      a0: float, a1: float, col: tuple[int, int, int], spread: float = 3.5) -> None:
    """3 crisp parallel razor-claw scratch arcs."""
    for off in (-spread, 0.0, spread):
        pts = [(cx + math.cos(a0 + (a1 - a0) * i / 10) * (rad + off),
                cy + math.sin(a0 + (a1 - a0) * i / 10) * (rad + off)) for i in range(11)]
        d.line(pts, fill=(*col, 235), width=2, joint="curve")
        d.line(pts[2:-2], fill=(255, 252, 245, 250), width=1, joint="curve")


def draw_fang_bite(d: ImageDraw.ImageDraw, cx: float, cy: float, fx: float, fz: float,
                   open_amt: float, col: tuple[int, int, int], sc: float = 1.0) -> None:
    """Crisp upper + lower white fang-chomp arc right in front of snapping jaws!"""
    ang = math.atan2(fz, fx)
    perp_x, perp_y = -math.sin(ang), math.cos(ang)
    fwd_x, fwd_y = math.cos(ang), math.sin(ang)
    gap = (2.2 + 4.8 * open_amt) * sc
    for sgn in (-1, 1):
        bx = cx + perp_x * gap * sgn
        by = cy + perp_y * gap * sgn
        p0 = (bx - fwd_x * 5.2 * sc, by - fwd_y * 5.2 * sc)
        p1 = (bx + fwd_x * 6.8 * sc, by + fwd_y * 6.8 * sc)
        d.line([p0, p1], fill=(*col, 235), width=2)
        for t in (-2.6, 1.0, 4.4):
            fx0 = bx + fwd_x * t * sc
            fy0 = by + fwd_y * t * sc
            tip_x = fx0 - perp_x * (3.6 * sc * sgn)
            tip_y = fy0 - perp_y * (3.6 * sc * sgn)
            d.polygon([
                (fx0 - fwd_x * 1.5 * sc, fy0 - fwd_y * 1.5 * sc),
                (fx0 + fwd_x * 1.5 * sc, fy0 + fwd_y * 1.5 * sc),
                (tip_x, tip_y),
            ], fill=(255, 254, 245, 255), outline=(38, 20, 26, 255))


def render_articulated_attack(base: Image.Image, cat: str, arc_col: tuple[int, int, int], d8: int, f: int) -> Image.Image:
    """
    Build frame `f` (0..11) of direction `d8` (0..7) strictly from the enemy's OWN original
    pixel-art `base` (64x64 or 80x80), segmented into anatomical bone parts. ZERO scaling!
    """
    arr = np.array(base)
    H, W = arr.shape[:2]
    sc = W / 80.0
    alpha = arr[..., 3] > 64
    if not alpha.any():
        return base.copy()

    ys, xs = np.nonzero(alpha)
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())
    bh = max(12, y1 - y0 + 1)
    bw = max(12, x1 - x0 + 1)
    cx = float(np.median(xs))

    fx, fz = DIR_VECS[d8]
    face_s = -1.0 if d8 in (1, 2, 3) else 1.0

    yy, xx = np.mgrid[0:H, 0:W]
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    if f <= 5:
        u = f / 5.0
        k = u * u * (3 - 2 * u)
        phase = "windup"
    elif f <= 9:
        u = (f - 5) / 4.0
        k = 1 - (1 - u) ** 2.2
        phase = "strike"
    else:
        u = (f - 9) / 2.0
        k = 1.0 - u * 0.72
        phase = "recover"

    # ------------------------------------------------------------
    # 1. BIPED / HEAVY / RANGED / CASTER (Real pixel-art arm raise + weapon cleave!)
    # ------------------------------------------------------------
    if cat in ("biped", "heavy", "ranged", "caster"):
        hip_y = y0 + int(bh * 0.64)
        sh_y = y0 + int(bh * 0.34)
        head_y = y0 + int(bh * 0.25)

        if face_s < 0:
            w_arm_m = alpha & (yy < hip_y + 5) & (xx < cx - bw * 0.05)
            o_arm_m = alpha & (yy < hip_y + 3) & (xx > cx + bw * 0.12)
        else:
            w_arm_m = alpha & (yy < hip_y + 5) & (xx > cx + bw * 0.05)
            o_arm_m = alpha & (yy < hip_y + 3) & (xx < cx - bw * 0.12)

        head_m = alpha & (yy <= head_y + 2) & (~w_arm_m) & (~o_arm_m)
        torso_m = alpha & (yy >= head_y - 2) & (yy <= hip_y + 3) & (~w_arm_m) & (~o_arm_m)
        legs_m = alpha & (yy >= hip_y - 2)
        f_leg_m = legs_m & ((xx <= cx + 1) if face_s < 0 else (xx >= cx - 1))
        b_leg_m = legs_m & (~f_leg_m)

        hip_piv = (cx, float(hip_y))
        sh_w_piv = (cx + face_s * bw * 0.12, float(sh_y))
        sh_o_piv = (cx - face_s * bw * 0.12, float(sh_y))
        neck_piv = (cx, float(head_y))

        heavy_k = 1.15 if cat == "heavy" else (0.92 if cat in ("ranged", "caster") else 1.0)

        if phase == "windup":
            lunge_x = -face_s * 3.5 * sc * k
            lunge_y = 1.4 * sc * k
            torso_deg = face_s * 15.0 * k * heavy_k
            head_deg = face_s * 8.0 * k
            w_arm_deg = face_s * (105.0 if cat != "ranged" else 56.0) * k * heavy_k
            o_arm_deg = -face_s * 26.0 * k
            f_leg_deg = -face_s * 18.0 * k
            b_leg_deg = face_s * 16.0 * k
        elif phase == "strike":
            lunge_x = (-face_s * 3.5 + face_s * 12.0 * k) * sc
            lunge_y = (1.4 - 2.0 * math.sin(u * math.pi)) * sc
            torso_deg = face_s * (15.0 - 34.0 * k) * heavy_k
            head_deg = face_s * (8.0 - 18.0 * k)
            w_arm_deg = face_s * ((105.0 - 172.0 * k) if cat != "ranged" else (56.0 - 78.0 * k)) * heavy_k
            o_arm_deg = face_s * (-26.0 + 48.0 * k)
            f_leg_deg = face_s * (-18.0 + 46.0 * k)
            b_leg_deg = face_s * (16.0 - 38.0 * k)
        else:
            lunge_x = face_s * 8.5 * sc * k
            lunge_y = 0.5 * sc * k
            torso_deg = -face_s * 19.0 * k * heavy_k
            head_deg = -face_s * 10.0 * k
            w_arm_deg = -face_s * (67.0 if cat != "ranged" else 22.0) * k * heavy_k
            o_arm_deg = face_s * 22.0 * k
            f_leg_deg = face_s * 28.0 * k
            b_leg_deg = -face_s * 22.0 * k

        rot_paste(out, extract_part(arr, o_arm_m), sh_o_piv, o_arm_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, b_leg_m), hip_piv, b_leg_deg, lunge_x, 0.0)
        rot_paste(out, extract_part(arr, f_leg_m), hip_piv, f_leg_deg, lunge_x, 0.0)
        rot_paste(out, extract_part(arr, torso_m), hip_piv, torso_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, head_m), neck_piv, head_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, w_arm_m), sh_w_piv, w_arm_deg, lunge_x, lunge_y)

        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            gx = sh_w_piv[0] + lunge_x + face_s * 4 * sc
            gy = max(5, y0 - 2)
            draw_glint(draw, gx, gy, (5 if f == 4 else 7) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            span = 1.75 if cat == "heavy" else 1.45
            rad = (25.0 if cat == "heavy" else 20.5) * sc
            draw_bold_slash(draw, cx + lunge_x * 0.7 + fx * 6 * sc, sh_y + 4 * sc + fz * 4 * sc, rad,
                            base_a - span * 0.65, base_a + span * 0.65, arc_col, width=max(3, int(round((6 if cat == "heavy" else 4) * sc))))

    # ------------------------------------------------------------
    # 2. DOUBLE CLAW (Thrall, Ghost — raise BOTH real pixel-art arms HIGH -> 3-claw rake!)
    # ------------------------------------------------------------
    elif cat == "double_claw":
        hip_y = y0 + int(bh * 0.62)
        sh_y = y0 + int(bh * 0.34)
        head_y = y0 + int(bh * 0.25)

        l_arm_m = alpha & (yy < hip_y + 4) & (xx < cx - bw * 0.06)
        r_arm_m = alpha & (yy < hip_y + 4) & (xx > cx + bw * 0.06)
        head_m = alpha & (yy <= head_y + 2) & (~l_arm_m) & (~r_arm_m)
        torso_m = alpha & (yy >= head_y - 2) & (yy <= hip_y + 3) & (~l_arm_m) & (~r_arm_m)
        legs_m = alpha & (yy >= hip_y - 2)

        hip_piv = (cx, float(hip_y))
        l_piv = (cx - bw * 0.14, float(sh_y))
        r_piv = (cx + bw * 0.14, float(sh_y))
        neck_piv = (cx, float(head_y))

        if phase == "windup":
            lx = -face_s * 3.5 * sc * k
            ly = -1.5 * sc * k
            torso_deg = face_s * 14.0 * k
            arm_raise = 100.0 * k  # Raise BOTH real arms high overhead!
            l_deg = -arm_raise
            r_deg = +arm_raise
        elif phase == "strike":
            lx = (-face_s * 3.5 + face_s * 12.5 * k) * sc
            ly = (-1.5 + 2.5 * k) * sc
            torso_deg = face_s * (14.0 - 34.0 * k)
            arm_raise = 100.0 - 150.0 * k
            l_deg = -arm_raise
            r_deg = +arm_raise
        else:
            lx = face_s * 9.0 * sc * k
            ly = 1.0 * sc * k
            torso_deg = -face_s * 20.0 * k
            l_deg = 50.0 * k
            r_deg = -50.0 * k

        rot_paste(out, extract_part(arr, legs_m), hip_piv, -torso_deg * 0.4, lx, 0.0)
        rot_paste(out, extract_part(arr, torso_m), hip_piv, torso_deg, lx, ly)
        rot_paste(out, extract_part(arr, head_m), neck_piv, torso_deg * 0.6, lx, ly)
        rot_paste(out, extract_part(arr, l_arm_m), l_piv, l_deg, lx, ly)
        rot_paste(out, extract_part(arr, r_arm_m), r_piv, r_deg, lx, ly)

        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * 5 * sc + lx, max(5, y0 - 2), (5 if f == 4 else 7) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_claw_streaks(draw, cx + lx * 0.6 + fx * 7 * sc, sh_y + 4 * sc + fz * 3 * sc,
                              19.5 * sc, base_a - 1.05, base_a + 1.05, arc_col, spread=3.2 * sc)

    # ------------------------------------------------------------
    # 3. WOLF POUNCE & FANG BITE (Real pixel-art wolf crouch -> leap -> snap fangs!)
    # ------------------------------------------------------------
    elif cat == "wolf_bite":
        mid_x = cx
        mid_y = y0 + int(bh * 0.54)
        front_m = alpha & ((xx <= mid_x + 4) if face_s < 0 else (xx >= mid_x - 4))
        back_m = alpha & ((xx >= mid_x - 4) if face_s < 0 else (xx <= mid_x + 4))
        piv = (mid_x, float(mid_y))

        if phase == "windup":
            lx = -face_s * 5.0 * sc * k
            ly = 3.0 * sc * k             # Deep predator crouch!
            f_deg = face_s * 26.0 * k     # Lift front paws & snarl!
            b_deg = -face_s * 18.0 * k    # Coil hind legs!
        elif phase == "strike":
            lx = (-face_s * 5.0 + face_s * 14.5 * k) * sc
            ly = (3.0 - 7.5 * math.sin(u * math.pi)) * sc  # Explosive mid-air pounce!
            f_deg = face_s * (26.0 - 44.0 * k)             # Reach paws & jaws forward!
            b_deg = face_s * (-18.0 + 46.0 * k)            # Kick hind legs back!
        else:
            lx = face_s * 9.5 * sc * k
            ly = 0.8 * sc * k
            f_deg = -face_s * 18.0 * k
            b_deg = face_s * 28.0 * k

        rot_paste(out, extract_part(arr, back_m), piv, b_deg, lx, ly)
        rot_paste(out, extract_part(arr, front_m), piv, f_deg, lx, ly)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * bw * 0.40 + lx, y0 + 4 * sc + ly, (5 if f == 4 else 7) * sc, (255, 224, 120))
        elif f in (6, 7, 8):
            open_amt = 1.0 if f == 6 else (0.35 if f == 7 else 0.05)
            draw_fang_bite(draw, cx + lx * 0.75 + fx * (bw * 0.42 + 4 * sc), mid_y - 2 * sc + ly + fz * 3 * sc,
                           fx, fz, open_amt, arc_col, sc=sc * 1.15)

    # ------------------------------------------------------------
    # 4. SLIME / CORAL LEAP SLAM (Real pixel-art upper crest/pincers coil -> whip slam!)
    # ------------------------------------------------------------
    elif cat == "slime_leap":
        mid_y = y0 + int(bh * 0.56)
        top_m = alpha & (yy <= mid_y + 3)
        bot_m = alpha & (yy >= mid_y - 2)
        piv = (cx, float(mid_y))

        if phase == "windup":
            lx = -face_s * 4.0 * sc * k
            ly = 1.5 * sc * k
            top_deg = face_s * 34.0 * k
        elif phase == "strike":
            lx = (-face_s * 4.0 + face_s * 13.0 * k) * sc
            ly = (1.5 - 6.0 * math.sin(u * math.pi)) * sc
            top_deg = face_s * (34.0 - 66.0 * k)
        else:
            lx = face_s * 9.0 * sc * k
            ly = 0.5 * sc * k
            top_deg = -face_s * 32.0 * k

        rot_paste(out, extract_part(arr, bot_m), piv, 0.0, lx, ly)
        rot_paste(out, extract_part(arr, top_m), piv, top_deg, lx, ly)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * 4 * sc + lx, max(5, y0 - 2 + ly), (5 if f == 4 else 7) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.7 + fx * 8 * sc, mid_y + ly, 18.0 * sc, base_a - 1.2, base_a + 1.2, arc_col, width=max(3, int(round(5 * sc))))

    # ------------------------------------------------------------
    # 5. BEAST / QUADRUPED CHARGERS (Boar, Goblin Rider — dip tusks -> gore thrust!)
    # ------------------------------------------------------------
    elif cat == "beast":
        mid_x = cx
        mid_y = y0 + int(bh * 0.52)
        front_m = alpha & ((xx <= mid_x + 4) if face_s < 0 else (xx >= mid_x - 4))
        back_m = alpha & ((xx >= mid_x - 4) if face_s < 0 else (xx <= mid_x + 4))
        piv = (mid_x, float(mid_y))

        if phase == "windup":
            lx = -face_s * 5.0 * sc * k
            f_deg = -face_s * 24.0 * k
            b_deg = face_s * 14.0 * k
        elif phase == "strike":
            lx = (-face_s * 5.0 + face_s * 14.0 * k) * sc
            f_deg = face_s * (-24.0 + 54.0 * k)
            b_deg = face_s * (14.0 - 30.0 * k)
        else:
            lx = face_s * 9.0 * sc * k
            f_deg = face_s * 30.0 * k
            b_deg = -face_s * 16.0 * k

        rot_paste(out, extract_part(arr, back_m), piv, b_deg, lx, 0.0)
        rot_paste(out, extract_part(arr, front_m), piv, f_deg, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * bw * 0.38 + lx, mid_y + 4 * sc, (6 if f == 4 else 8) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.7 + fx * 11 * sc, mid_y + 2 * sc, 20.0 * sc, base_a - 1.15, base_a + 1.15, arc_col, width=5)

    # ------------------------------------------------------------
    # 6. ARACHNID / STINGER (Spider rear-up & 3-claw slam; Scorpion sting)
    # ------------------------------------------------------------
    elif cat == "arachnid":
        mid_x = cx
        mid_y = y0 + int(bh * 0.55)
        front_m = alpha & ((xx <= mid_x + 4) if face_s < 0 else (xx >= mid_x - 4))
        back_m = alpha & ((xx >= mid_x - 4) if face_s < 0 else (xx <= mid_x + 4))
        piv = (mid_x, float(mid_y))

        if phase == "windup":
            lx = -face_s * 4.0 * sc * k
            f_deg = face_s * 46.0 * k
            b_deg = -face_s * 28.0 * k
        elif phase == "strike":
            lx = (-face_s * 4.0 + face_s * 12.5 * k) * sc
            f_deg = face_s * (46.0 - 68.0 * k)
            b_deg = face_s * (-28.0 + 58.0 * k)
        else:
            lx = face_s * 8.5 * sc * k
            f_deg = -face_s * 22.0 * k
            b_deg = face_s * 30.0 * k

        rot_paste(out, extract_part(arr, back_m), piv, b_deg, lx, 0.0)
        rot_paste(out, extract_part(arr, front_m), piv, f_deg, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * bw * 0.36 + lx, max(6, y0 - 2), (6 if f == 4 else 8) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_claw_streaks(draw, cx + lx * 0.6 + fx * 8 * sc, mid_y, 19.0 * sc, base_a - 1.1, base_a + 1.1, arc_col, spread=4.0 * sc)

    # ------------------------------------------------------------
    # 7. WINGED FLIERS (Bat, Harpy, Imp — wings spread high -> dive claw!)
    # ------------------------------------------------------------
    elif cat == "flier":
        mid_y = y0 + int(bh * 0.45)
        lw_m = alpha & (xx < cx - bw * 0.14)
        rw_m = alpha & (xx > cx + bw * 0.14)
        body_m = alpha & (~lw_m) & (~rw_m)
        lpiv = (cx - bw * 0.14, float(mid_y))
        rpiv = (cx + bw * 0.14, float(mid_y))

        if phase == "windup":
            lx = -face_s * 4.5 * sc * k; ly = -5.5 * sc * k
            w_deg = 58.0 * k
        elif phase == "strike":
            lx = (-face_s * 4.5 + face_s * 13.0 * k) * sc; ly = (-5.5 + 9.5 * k) * sc
            w_deg = 58.0 - 108.0 * k
        else:
            lx = face_s * 8.5 * sc * k; ly = 4.0 * sc * k
            w_deg = -50.0 * k

        rot_paste(out, extract_part(arr, lw_m), lpiv, -w_deg, lx, ly)
        rot_paste(out, extract_part(arr, rw_m), rpiv, +w_deg, lx, ly)
        rot_paste(out, extract_part(arr, body_m), (cx, float(mid_y)), -face_s * 16.0 * (1 if phase == "strike" else -0.5) * k, lx, ly)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + lx, max(6, y0 + ly), (6 if f == 4 else 8) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.6 + fx * 9 * sc, mid_y + ly, 22.0 * sc, base_a - 1.25, base_a + 1.25, arc_col, width=5)

    # ------------------------------------------------------------
    # 8. MIMIC (Hinged jaw lid wide open showing white fangs -> snapping bite!)
    # ------------------------------------------------------------
    elif cat == "mimic":
        hinge_y = y0 + int(bh * 0.50)
        lid_m = alpha & (yy < hinge_y)
        box_m = alpha & (yy >= hinge_y)
        hinge_piv = (cx - face_s * bw * 0.28, float(hinge_y))

        if phase == "windup":
            lx = -face_s * 4.0 * sc * k; lid_deg = face_s * 66.0 * k
        elif phase == "strike":
            lx = (-face_s * 4.0 + face_s * 13.0 * k) * sc; lid_deg = face_s * (66.0 - 74.0 * k)
        else:
            lx = face_s * 9.0 * sc * k; lid_deg = -face_s * 8.0 * k

        rot_paste(out, extract_part(arr, box_m), (cx, float(hinge_y)), 0.0, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if (phase == "windup" and f >= 2) or f == 6:
            mx = cx + lx + face_s * 4
            draw.polygon([(mx - 7, hinge_y + 1), (mx + 7, hinge_y + 1), (mx + face_s * 5, hinge_y - 9), (mx - 6, hinge_y - 6)], fill=(140, 22, 34, 255))
            for tx in (-5, -1, 3):
                draw.polygon([(mx + tx - 1.5, hinge_y + 1), (mx + tx + 1.5, hinge_y + 1), (mx + tx, hinge_y - 4)], fill=(255, 254, 244, 255))
        rot_paste(out, extract_part(arr, lid_m), hinge_piv, lid_deg, lx, 0.0)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * 7 + lx, hinge_y - 7, (6 if f == 4 else 8) * sc, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.6 + fx * 10, hinge_y, 20.0, base_a - 1.15, base_a + 1.15, arc_col, width=5)

    return out


def rebuild_24(name: str) -> str:
    cat, arc_col = MONSTERS_24[name]
    path = os.path.join(ANIM8, f"{name}.png")
    sheet = Image.open(path).convert("RGBA")
    W, H = sheet.size
    cw, ch = W // 12, H // 24
    new_sheet = sheet.copy()
    blank = Image.new("RGBA", (W, 8 * ch), (0, 0, 0, 0))
    new_sheet.paste(blank, (0, 16 * ch))
    for d8 in range(8):
        base = sheet.crop((0, d8 * ch, cw, (d8 + 1) * ch))
        for f in range(12):
            cell = render_articulated_attack(base, cat, arc_col, d8, f)
            new_sheet.alpha_composite(cell, (f * cw, (16 + d8) * ch))
    new_sheet.save(path)
    return f"anim8/{name}.png (rows 16..23)"


def build_16(name: str) -> str:
    cat, arc_col = ENEMIES_16[name]
    src_path = os.path.join(ANIM8, f"{name}.png")
    src = Image.open(src_path).convert("RGBA")
    cw, ch = src.width // 12, src.height // 16
    out = Image.new("RGBA", (12 * cw, 8 * ch), (0, 0, 0, 0))
    for d8 in range(8):
        base = src.crop((0, d8 * ch, cw, (d8 + 1) * ch))
        for f in range(12):
            cell = render_articulated_attack(base, cat, arc_col, d8, f)
            out.alpha_composite(cell, (f * cw, d8 * ch))
    out.save(os.path.join(ATK_DIR, f"{name}.png"))
    return f"anim8/atk/{name}.png"


def main():
    print("Rebuilding 100%-authentic pixel-art skeletal attacks for ALL enemies...")
    m24 = [n for n in MONSTERS_24 if os.path.exists(os.path.join(ANIM8, f"{n}.png"))]
    e16 = [n for n in ENEMIES_16 if os.path.exists(os.path.join(ANIM8, f"{n}.png"))]
    with ProcessPoolExecutor() as ex:
        for res in ex.map(rebuild_24, m24):
            print(f"  ✓ {res}")
        for res in ex.map(build_16, e16):
            print(f"  ✓ {res}")
    print(f"Done! ({len(m24)} 24-row + {len(e16)} 16-row = {len(m24)+len(e16)} enemies)")


if __name__ == "__main__":
    main()
