#!/usr/bin/env python3
"""
True Articulated Skeletal Attack Rebuilder for ALL 26 24-row Monsters (web3d/public/assets/anim8/<mob>.png).

Preserves rows 0..15 (idle + walk) 100% untouched.
Rebuilds rows 16..23 (8 directions x 12 frames, 80x80 cells) by segmenting each monster's
actual 80x80 base pixel art into real anatomical bone parts and rotating/articulating each
part around its true joint pivot (shoulder, hip, spine, wing root, lid hinge) — ZERO rigid
whole-sprite tilting and ZERO squash/stretch co keo!
"""
import math
import os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

ANIM8 = os.path.join(os.path.dirname(__file__), "../public/assets/anim8")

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

# Monster categories + signature strike arc colors
MONSTERS = {
    "goblin":        ("biped",   (255, 232, 165)),
    "goblin_bow":    ("ranged",  (255, 238, 175)),
    "goblin_spear":  ("biped",   (235, 245, 255)),
    "goblin_bomb":   ("biped",   (255, 160, 75)),
    "goblin_shaman": ("caster",  (135, 255, 130)),
    "orc":           ("biped",   (255, 215, 150)),
    "orc_axe":       ("biped",   (255, 185, 120)),
    "orc_chief":     ("heavy",   (255, 150, 75)),
    "skeleton":      ("biped",   (210, 230, 255)),
    "skeleton_bow":  ("ranged",  (210, 235, 255)),
    "lizard":        ("biped",   (130, 245, 215)),
    "troll":         ("heavy",   (210, 220, 235)),
    "golem":         ("heavy",   (255, 200, 110)),
    "necromancer":   ("caster",  (200, 120, 255)),
    "treant":        ("heavy",   (150, 240, 120)),
    "minotaur":      ("heavy",   (255, 140, 85)),
    "boar":          ("beast",   (255, 225, 185)),
    "goblin_rider":  ("beast",   (240, 250, 170)),
    "spider":        ("arachnid",(205, 125, 255)),
    "scorpion":      ("arachnid",(255, 185, 95)),
    "bat":           ("flier",   (205, 135, 255)),
    "harpy":         ("flier",   (255, 215, 125)),
    "imp":           ("flier",   (255, 130, 65)),
    "mimic":         ("mimic",   (255, 215, 95)),
    "mushroom":      ("caster",  (175, 235, 95)),
    "ice_wisp":      ("caster",  (140, 225, 255)),
}


def rot_paste(dst: Image.Image, part: Image.Image, pivot: tuple[float, float],
              deg: float, dx: float = 0.0, dy: float = 0.0) -> None:
    """Rotate `part` (same 80x80 size) strictly around `pivot` by `deg` (CCW) with ZERO scaling, then shift by (dx, dy)."""
    if abs(deg) < 0.01 and abs(dx) < 0.01 and abs(dy) < 0.01:
        dst.alpha_composite(part)
        return
    px, py = pivot
    rad = math.radians(-deg)  # PIL rotate is CCW; affine uses inverse transform
    c, s = math.cos(rad), math.sin(rad)
    # Inverse mapping: src = R^-1 * (dst - (pivot + (dx, dy))) + pivot
    tx = px + dx
    ty = py + dy
    a = c
    b = s
    cc = px - a * tx - b * ty
    dd = -s
    e = c
    ff = py - dd * tx - e * ty
    warped = part.transform(part.size, Image.Transform.AFFINE, (a, b, cc, dd, e, ff), resample=Image.Resampling.NEAREST)
    dst.alpha_composite(warped)


def draw_glint(d: ImageDraw.ImageDraw, x: float, y: float, r: float, col: tuple[int, int, int]) -> None:
    """Bright 4-point star glint telegraphing peak windup at the weapon/claw tip."""
    x, y, r = int(round(x)), int(round(y)), max(3, int(round(r)))
    c_out = (*col, 230)
    c_in = (255, 255, 245, 255)
    d.polygon([(x, y - r), (x + 2, y - 2), (x + r, y), (x + 2, y + 2), (x, y + r), (x - 2, y + 2), (x - r, y), (x - 2, y - 2)], fill=c_out)
    r2 = max(2, r // 2)
    d.polygon([(x, y - r2), (x + 1, y - 1), (x + r2, y), (x + 1, y + 1), (x, y + r2), (x - 1, y + 1), (x - r2, y), (x - 1, y - 1)], fill=c_in)


def draw_bold_slash(d: ImageDraw.ImageDraw, cx: float, cy: float, rad: float,
                    a0: float, a1: float, col: tuple[int, int, int], width: int = 5) -> None:
    """Crisp multi-layered crescent slash arc clearly visible from elevated 3/4 camera."""
    steps = 14
    pts_outer = []
    pts_inner = []
    for i in range(steps + 1):
        u = i / steps
        ang = a0 + (a1 - a0) * u
        taper = math.sin(u * math.pi)
        r_out = rad + taper * 2.0
        r_in = rad - max(1.0, width * taper)
        pts_outer.append((cx + math.cos(ang) * r_out, cy + math.sin(ang) * r_out))
        pts_inner.append((cx + math.cos(ang) * r_in, cy + math.sin(ang) * r_in))
    poly = pts_outer + list(reversed(pts_inner))
    d.polygon(poly, fill=(*col, 215))
    # Hot white core streak along leading edge
    core = [(cx + math.cos(a0 + (a1 - a0) * (i / steps)) * (rad + 0.6),
             cy + math.sin(a0 + (a1 - a0) * (i / steps)) * (rad + 0.6)) for i in range(1, steps)]
    if len(core) >= 2:
        d.line(core, fill=(255, 253, 240, 245), width=max(1, width // 2), joint="curve")


def extract_part(arr: np.ndarray, mask: np.ndarray) -> Image.Image:
    out = np.zeros_like(arr)
    out[mask] = arr[mask]
    return Image.fromarray(out)


def render_articulated_attack(base: Image.Image, cat: str, arc_col: tuple[int, int, int], d8: int, f: int) -> Image.Image:
    """
    Build frame `f` (0..11) of direction `d8` (0..7) by segmenting `base` (80x80) into real
    anatomical parts and articulating them cleanly around joint pivots. ZERO scaling!
    """
    arr = np.array(base)
    H, W = arr.shape[:2]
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
    # In anim8 8-dir convention: d8 in {1, 2, 3} faces LEFT (-1), d8 in {0, 4, 5, 6, 7} faces RIGHT (+1)
    face_s = -1.0 if d8 in (1, 2, 3) else 1.0

    yy, xx = np.mgrid[0:H, 0:W]
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    # Timing curve: f=0..5 windup, f=6..9 explosive strike, f=10..11 recovery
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
    # 1. BIPED / HEAVY / RANGED / CASTER (Goblin, Orc, Skeleton, Troll, Golem, Minotaur, Treant, etc.)
    # ------------------------------------------------------------
    if cat in ("biped", "heavy", "ranged", "caster"):
        hip_y = y0 + int(bh * 0.64)
        sh_y = y0 + int(bh * 0.34)
        head_y = y0 + int(bh * 0.25)

        # Overlap joints by 3px so bone rotation around pivot never leaves a gap!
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

        # Joint pivots
        hip_piv = (cx, float(hip_y))
        sh_w_piv = (cx + face_s * bw * 0.12, float(sh_y))
        sh_o_piv = (cx - face_s * bw * 0.12, float(sh_y))
        neck_piv = (cx, float(head_y))

        heavy_k = 1.15 if cat == "heavy" else (0.92 if cat in ("ranged", "caster") else 1.0)

        if phase == "windup":
            lunge_x = -face_s * 3.0 * k
            lunge_y = 1.2 * k
            torso_deg = face_s * 12.0 * k * heavy_k
            head_deg = face_s * 7.0 * k
            w_arm_deg = face_s * (88.0 if cat != "ranged" else 52.0) * k * heavy_k
            o_arm_deg = -face_s * 22.0 * k
            f_leg_deg = -face_s * 16.0 * k
            b_leg_deg = face_s * 14.0 * k
        elif phase == "strike":
            lunge_x = -face_s * 3.0 + face_s * 10.5 * k
            lunge_y = 1.2 - 1.8 * math.sin(u * math.pi)
            torso_deg = face_s * (12.0 - 28.0 * k) * heavy_k
            head_deg = face_s * (7.0 - 16.0 * k)
            w_arm_deg = face_s * ((88.0 - 148.0 * k) if cat != "ranged" else (52.0 - 72.0 * k)) * heavy_k
            o_arm_deg = face_s * (-22.0 + 44.0 * k)
            f_leg_deg = face_s * (-16.0 + 42.0 * k)
            b_leg_deg = face_s * (14.0 - 34.0 * k)
        else:
            lunge_x = face_s * 7.5 * k
            lunge_y = 0.5 * k
            torso_deg = -face_s * 16.0 * k * heavy_k
            head_deg = -face_s * 9.0 * k
            w_arm_deg = -face_s * (60.0 if cat != "ranged" else 20.0) * k * heavy_k
            o_arm_deg = face_s * 22.0 * k
            f_leg_deg = face_s * 26.0 * k
            b_leg_deg = -face_s * 20.0 * k

        # Unified lunge_x across connected joints -> ZERO splitting seams!
        rot_paste(out, extract_part(arr, o_arm_m), sh_o_piv, o_arm_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, b_leg_m), hip_piv, b_leg_deg, lunge_x, 0.0)
        rot_paste(out, extract_part(arr, f_leg_m), hip_piv, f_leg_deg, lunge_x, 0.0)
        rot_paste(out, extract_part(arr, torso_m), hip_piv, torso_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, head_m), neck_piv, head_deg, lunge_x, lunge_y)
        rot_paste(out, extract_part(arr, w_arm_m), sh_w_piv, w_arm_deg, lunge_x, lunge_y)

        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            gx = sh_w_piv[0] + lunge_x + face_s * 4
            gy = max(6, y0 - 2)
            draw_glint(draw, gx, gy, 5 if f == 4 else 7, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            span = 1.65 if cat == "heavy" else 1.35
            rad = 25.0 if cat == "heavy" else 20.0
            draw_bold_slash(draw, cx + lunge_x * 0.7 + fx * 6, sh_y + 4 + fz * 4, rad,
                            base_a - span * 0.65, base_a + span * 0.65, arc_col, width=6 if cat == "heavy" else 4)

    # ------------------------------------------------------------
    # 2. BEAST / QUADRUPED CHARGERS (Boar, Goblin Rider)
    # ------------------------------------------------------------
    elif cat == "beast":
        mid_x = cx
        mid_y = y0 + int(bh * 0.52)
        # Overlap mid-spine by 4px and share exact lx so body never splits!
        front_m = alpha & ((xx <= mid_x + 3) if face_s < 0 else (xx >= mid_x - 3))
        back_m = alpha & ((xx >= mid_x - 3) if face_s < 0 else (xx <= mid_x + 3))
        piv = (mid_x, float(mid_y))

        if phase == "windup":
            lx = -face_s * 4.0 * k
            f_deg = face_s * 26.0 * k
            b_deg = -face_s * 10.0 * k
        elif phase == "strike":
            lx = -face_s * 4.0 + face_s * 12.0 * k
            f_deg = face_s * (26.0 - 40.0 * k)
            b_deg = face_s * (-10.0 + 24.0 * k)
        else:
            lx = face_s * 8.0 * k
            f_deg = -face_s * 14.0 * k
            b_deg = face_s * 14.0 * k

        rot_paste(out, extract_part(arr, back_m), piv, b_deg, lx, 0.0)
        rot_paste(out, extract_part(arr, front_m), piv, f_deg, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * bw * 0.35 + lx, y0 + 4, 6, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.7 + fx * 10, mid_y + 2, 18.0, base_a - 1.1, base_a + 1.1, arc_col, width=5)

    # ------------------------------------------------------------
    # 3. ARACHNID / STINGER (Spider, Scorpion)
    # ------------------------------------------------------------
    elif cat == "arachnid":
        mid_x = cx
        mid_y = y0 + int(bh * 0.55)
        front_m = alpha & ((xx <= mid_x + 3) if face_s < 0 else (xx >= mid_x - 3))
        back_m = alpha & ((xx >= mid_x - 3) if face_s < 0 else (xx <= mid_x + 3))
        piv = (mid_x, float(mid_y))

        if phase == "windup":
            lx = -face_s * 3.0 * k
            f_deg = face_s * 34.0 * k
            b_deg = -face_s * 26.0 * k
        elif phase == "strike":
            lx = -face_s * 3.0 + face_s * 10.5 * k
            f_deg = face_s * (34.0 - 52.0 * k)
            b_deg = face_s * (-26.0 + 56.0 * k)
        else:
            lx = face_s * 7.5 * k
            f_deg = -face_s * 18.0 * k
            b_deg = face_s * 30.0 * k

        rot_paste(out, extract_part(arr, back_m), piv, b_deg, lx, 0.0)
        rot_paste(out, extract_part(arr, front_m), piv, f_deg, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * bw * 0.35 + lx, y0 + 2, 6, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.7 + fx * 9, mid_y, 20.0, base_a - 1.2, base_a + 1.2, arc_col, width=5)

    # ------------------------------------------------------------
    # 4. WINGED FLIERS (Bat, Harpy, Imp)
    # ------------------------------------------------------------
    elif cat == "flier":
        mid_y = y0 + int(bh * 0.45)
        lw_m = alpha & (xx < cx - bw * 0.14)
        rw_m = alpha & (xx > cx + bw * 0.14)
        body_m = alpha & (~lw_m) & (~rw_m)
        lpiv = (cx - bw * 0.14, float(mid_y))
        rpiv = (cx + bw * 0.14, float(mid_y))

        if phase == "windup":
            lx = -face_s * 3.5 * k; ly = -4.5 * k
            w_deg = 52.0 * k
        elif phase == "strike":
            lx = -face_s * 3.5 + face_s * 11.5 * k; ly = -4.5 + 8.5 * k
            w_deg = 52.0 - 98.0 * k
        else:
            lx = face_s * 8.0 * k; ly = 4.0 * k
            w_deg = -46.0 * k

        rot_paste(out, extract_part(arr, lw_m), lpiv, -w_deg, lx, ly)
        rot_paste(out, extract_part(arr, rw_m), rpiv, +w_deg, lx, ly)
        rot_paste(out, extract_part(arr, body_m), (cx, float(mid_y)), -face_s * 14.0 * (1 if phase == "strike" else -0.5) * k, lx, ly)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + lx, y0 + ly, 6, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.6 + fx * 8, mid_y + ly, 21.0, base_a - 1.25, base_a + 1.25, arc_col, width=5)

    # ------------------------------------------------------------
    # 5. MIMIC (Hinged jaw lid!)
    # ------------------------------------------------------------
    elif cat == "mimic":
        hinge_y = y0 + int(bh * 0.50)
        lid_m = alpha & (yy < hinge_y)
        box_m = alpha & (yy >= hinge_y)
        hinge_piv = (cx - face_s * bw * 0.28, float(hinge_y))

        if phase == "windup":
            lx = -face_s * 3.0 * k; lid_deg = face_s * 58.0 * k
        elif phase == "strike":
            lx = -face_s * 3.0 + face_s * 11.0 * k; lid_deg = face_s * (58.0 - 68.0 * k)
        else:
            lx = face_s * 8.0 * k; lid_deg = -face_s * 10.0 * k

        rot_paste(out, extract_part(arr, box_m), (cx, float(hinge_y)), 0.0, lx, 0.0)
        rot_paste(out, extract_part(arr, lid_m), hinge_piv, lid_deg, lx, 0.0)
        draw = ImageDraw.Draw(out)
        if f in (4, 5):
            draw_glint(draw, cx + face_s * 6 + lx, hinge_y - 6, 6, arc_col)
        elif f in (6, 7, 8):
            base_a = math.atan2(fz, fx)
            draw_bold_slash(draw, cx + lx * 0.6 + fx * 9, hinge_y, 19.0, base_a - 1.15, base_a + 1.15, arc_col, width=5)

    return out


def rebuild_one(mob: str) -> str:
    cat, arc_col = MONSTERS[mob]
    path = os.path.join(ANIM8, f"{mob}.png")
    sheet = Image.open(path).convert("RGBA")
    cw = sheet.width // 12
    assert sheet.height == 24 * cw, f"{mob} expected 24 rows, got {sheet.size}"

    for d8 in range(8):
        # Clean standing base sprite for direction d8 (row d8, frame 0)
        base = sheet.crop((0, d8 * cw, cw, (d8 + 1) * cw))
        for f in range(12):
            atk_cell = render_articulated_attack(base, cat, arc_col, d8, f)
            # Clear cell first, then paste
            sheet.paste(atk_cell, (f * cw, (16 + d8) * cw))

    sheet.save(path, optimize=True)
    return mob


if __name__ == "__main__":
    mobs = list(MONSTERS.keys())
    print(f"Rebuilding articulated skeletal attack rows (16..23) for all {len(mobs)} 24-row monsters...")
    with ProcessPoolExecutor() as ex:
        for done in ex.map(rebuild_one, mobs):
            print(f"  ✓ anim8/{done}.png (rows 16..23)")
    print("Done!")
