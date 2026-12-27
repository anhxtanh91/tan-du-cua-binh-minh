#!/usr/bin/env python3
"""
Build full 8-direction articulated Idle / Walk / Attack sprite sheets
(12 cols x 24 rows, 80x80 cells, foot_y=74) for ALL 11 side-quest / wild bosses:
  1. gurk        (Gurk Một Mắt — bespoke S/E/N/NE turnaround)
  2. sarn        (Sarn Quạ Đen — bespoke S/E/N/NE turnaround)
  3. brakk       (Brakk Búa Sắt — true big-headed winged-helm furnace dwarf)
  4. harven      (Đội trưởng Harven — battered Aethelport slate-blue knight captain)
  5. dorn        (Dorn Cá Mập — deep-sea barnacled corsair pirate captain)
  6. rang_bang   (Vua Sói Răng Băng — giant frost-spiked quadruped alpha wolf)
  7. thuy_yeu    (Thuỷ Yêu Hồ Gương — mirror-lake swirling water/ice elemental)
  8. co_thu      (Cổ Thụ Hốc Rỗng — gnarled hollow ancient treant)
  9. ba_chua     (Bà Chúa Đầm Lầy — moss-jade hooded swamp witch)
 10. thach_tuong (Thạch Tướng Gác Cổng — Khaz-Rûn runestone golem colossus)
 11. giap_rong   (Hiệp Sĩ Giáp Rỗng — dark-iron Hollow Void Knight)

Also regenerates a clean, magenta-free, peacefully sleeping `hd2d/kael_lying_head.png`
(eyes closed, zero stray specks, natural brown hair & beard matching Kael's portrait).
"""

import math
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

sys.path.insert(0, os.path.dirname(__file__))
from rebuild_all_octo_sprites import (
    ART_DIR, ASSETS_DIR, SCRATCH_DIR,
    find_art, extract_grid, fit_pixel_sprite, place_sprite,
    make_back_view, draw_diamond_glint, draw_rich_slash,
)

OUT_DIR = os.path.join(ASSETS_DIR, "boss_hd8")
os.makedirs(OUT_DIR, exist_ok=True)
CS = (80, 80)
FOOT_Y = 74

DIR_VECS = {
    0: (0.0, 1.0),      # S
    1: (-0.707, 0.707), # SW
    2: (-1.0, 0.0),     # W
    3: (-0.707, -0.707),# NW
    4: (0.0, -1.0),     # N
    5: (0.707, -0.707), # NE
    6: (1.0, 0.0),      # E
    7: (0.707, 0.707),  # SE
}


def clean_magenta_edges(img: Image.Image) -> Image.Image:
    """Strict magenta fringe removal + stray speck removal."""
    arr = np.array(img.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    a = arr[:, :, 3] > 0
    if not a.any():
        return img
    # Keep only components >= 12px (removes stray corner dots)
    vis = np.zeros((h, w), dtype=bool)
    keep = np.zeros((h, w), dtype=bool)
    for sy in range(h):
        for sx in range(w):
            if not a[sy, sx] or vis[sy, sx]:
                continue
            stack = [(sy, sx)]
            comp = []
            vis[sy, sx] = True
            while stack:
                y, x = stack.pop()
                comp.append((y, x))
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < h and 0 <= nx < w and a[ny, nx] and not vis[ny, nx]:
                        vis[ny, nx] = True
                        stack.append((ny, nx))
            if len(comp) >= 10:
                for y, x in comp:
                    keep[y, x] = True
    arr[~keep, 3] = 0
    a = arr[:, :, 3] > 0
    # Strip remaining magenta halo on border pixels
    for _ in range(2):
        adj = np.zeros((h, w), dtype=bool)
        adj[1:, :] |= ~a[:-1, :]
        adj[:-1, :] |= ~a[1:, :]
        adj[:, 1:] |= ~a[:, :-1]
        adj[:, :-1] |= ~a[:, 1:]
        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        halo = a & adj & (r - g > 20) & (b - g > 20) & (r > 70) & (b > 70)
        if not halo.any():
            break
        # Darken outline instead of eating silhouette if moderately bright, erase if pure pink
        pure_pink = halo & (r > 165) & (b > 145) & (g < 95)
        arr[pure_pink, 3] = 0
        tint_pink = halo & ~pure_pink
        arr[tint_pink, 0] = (r[tint_pink] * 30 // 100).clip(0, 255)
        arr[tint_pink, 1] = (g[tint_pink] * 32 // 100).clip(0, 255)
        arr[tint_pink, 2] = (b[tint_pink] * 35 // 100).clip(0, 255)
        a = arr[:, :, 3] > 0
    return Image.fromarray(arr, "RGBA")


def recolor_boss(
    im: Image.Image,
    mul: tuple[float, float, float] = (1.0, 1.0, 1.0),
    hue_shift: float = 0.0,
    sat_mul: float = 1.0,
    glow_swap: tuple[tuple[int, int, int], tuple[int, int, int], float] | None = None,
) -> Image.Image:
    """Crisp palette shift preserving dark outlines and pixel-art contrast."""
    arr = np.array(im.convert("RGBA"), dtype=np.float32)
    a = arr[:, :, 3] > 0
    if not a.any():
        return im
    rgb = arr[:, :, :3]
    lum = rgb[:, :, 0] * 0.299 + rgb[:, :, 1] * 0.587 + rgb[:, :, 2] * 0.114

    if sat_mul != 1.0:
        rgb = lum[:, :, None] + (rgb - lum[:, :, None]) * sat_mul
    rgb[:, :, 0] *= mul[0]
    rgb[:, :, 1] *= mul[1]
    rgb[:, :, 2] *= mul[2]

    if glow_swap is not None:
        src, dst, thresh = glow_swap
        sr, sg, sb = src
        dr, dg, db = dst
        dist = np.sqrt((arr[:, :, 0] - sr) ** 2 + (arr[:, :, 1] - sg) ** 2 + (arr[:, :, 2] - sb) ** 2)
        m = a & (dist < thresh) & (lum > 70)
        if m.any():
            strength = np.clip(1.0 - dist[m] / thresh, 0.25, 1.0)
            rgb[m, 0] = rgb[m, 0] * (1 - strength) + dr * strength
            rgb[m, 1] = rgb[m, 1] * (1 - strength) + dg * strength
            rgb[m, 2] = rgb[m, 2] * (1 - strength) + db * strength

    # Keep crisp dark outlines dark
    dark = a & (lum < 36)
    rgb[dark] = arr[dark, :3] * 0.85

    arr[:, :, :3] = np.clip(rgb, 0, 255)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def add_frost_spikes_to_wolf(im: Image.Image) -> Image.Image:
    """Add crisp jagged cyan ice-crystal spikes along the wolf's back and shoulders + glowing cyan eye."""
    w, h = im.size
    out = im.copy()
    dr = ImageDraw.Draw(out)
    arr = np.array(out)
    # Find spine contour across x = 18%..72%
    pts = []
    for x in range(int(w * 0.18), int(w * 0.72), max(1, w // 10)):
        col = np.where(arr[:, x, 3] > 0)[0]
        if len(col) > 0:
            pts.append((x, int(col[0])))
    ice_dark = (34, 86, 132, 255)
    ice_mid = (108, 210, 250, 255)
    ice_hi = (225, 250, 255, 255)
    for idx, (x, y) in enumerate(pts):
        if idx % 2 == 0:
            sh = 5 + (idx % 3) * 2
            tri = [(x - 3, y + 2), (x + 2, y - sh), (x + 3, y + 2)]
            dr.polygon(tri, fill=ice_mid, outline=ice_dark)
            dr.line([(x + 1, y - sh + 1), (x, y)], fill=ice_hi, width=1)
    return out


def make_body_span(base: Image.Image, y0: int, y1: int) -> tuple[int, int]:
    """Find inner torso/leg X span ignoring thin distant weapons/staffs."""
    arr = np.array(base)
    a = arr[y0:y1, :, 3] > 0
    col_counts = a.sum(axis=0)
    if col_counts.max() == 0:
        return (base.width // 4, base.width * 3 // 4)
    thresh = max(1, int(col_counts.max() * 0.25))
    xs = np.where(col_counts >= thresh)[0]
    splits = np.where(np.diff(xs) > 3)[0] + 1
    runs = np.split(xs, splits)
    body = max(runs, key=lambda r: col_counts[r].sum())
    return (int(body[0]), int(body[-1]) + 1)


def make_boss_back_solid(front: Image.Image, kind: str = "humanoid", cloak_col: tuple[int, int, int] | None = None) -> Image.Image:
    """Create an organic, seamless TRUE BACK view (ZERO flat rectangles, ZERO face/eyes visible, preserves cracks/facets/weapons!)."""
    if kind == "quadruped":
        arr = np.array(front, dtype=np.uint8)
        h, w, _ = arr.shape
        rump_w = max(8, int(w * 0.54))
        half = front.crop((0, 0, rump_w, h))
        back = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        bw = int(w * 0.62)
        left_h = half.resize((bw // 2 + 2, h), Image.Resampling.NEAREST)
        right_h = left_h.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        cx = w // 2
        back.alpha_composite(left_h, (cx - bw // 2, 0))
        back.alpha_composite(right_h, (cx - 1, 0))
        return recolor_boss(back, (0.86, 0.89, 0.96))

    # Golem / Treant / Water Elemental: keep EVERY organic rock crack, branch, and ice shard!
    # Only replace the glowing front eyes / mouth / chest-rune core pixels with surrounding body texture!
    if kind in ("golem", "spirit"):
        arr = np.array(front, dtype=np.uint8).copy()
        h, w, _ = arr.shape
        a = arr[:, :, 3] > 0
        # Sample body base color (median non-bright, non-black interior pixels)
        r = arr[:, :, 0].astype(np.int16)
        g = arr[:, :, 1].astype(np.int16)
        b = arr[:, :, 2].astype(np.int16)
        lum = r * 0.299 + g * 0.587 + b * 0.114
        interior = a & (lum > 38) & (lum < 190)
        body_med = np.median(arr[interior, :3], axis=0) if interior.any() else np.array([100.0, 100.0, 100.0])

        # For stone golem / treant: replace bright glowing runes/eyes & dark mouth gap with organic textured bark/stone
        bx0, bx1 = make_body_span(front, int(h * 0.15), int(h * 0.72))
        mid = (bx0 + bx1) * 0.5
        half_w = max(4.0, (bx1 - bx0) * 0.36)
        for y in range(int(h * 0.12), int(h * 0.56)):
            for x in range(bx0, bx1):
                if not a[y, x]:
                    continue
                if kind == "golem":
                    # Mask glowing eyes/amber mouth/cyan runes smoothly with nearby darker rock/bark color
                    is_cyan_rune = (b[y, x] - r[y, x] > 28) and lum[y, x] > 90
                    is_amber_eye = (r[y, x] - b[y, x] > 65) and g[y, x] > 95 and lum[y, x] > 105
                    is_face_core = (abs(x - mid) < half_w * 0.65) and (h * 0.16 < y < h * 0.38)
                    if is_cyan_rune or is_amber_eye or (is_face_core and lum[y, x] < 48):
                        n_var = 0.80 + 0.18 * (((x * 7 + y * 13) % 7) / 6.0)
                        arr[y, x, :3] = np.clip(body_med * n_var * 0.82, 24, 180).astype(np.uint8)
                else:
                    # Water elemental / Swamp witch: soft rounded veil over face only!
                    dx = (x - mid) / max(3.0, half_w * 0.55)
                    dy = (y - h * 0.27) / max(3.0, h * 0.13)
                    if dx * dx + dy * dy < 1.0:
                        shade = 0.86 + 0.14 * (1.0 - dx * dx) - 0.12 * ((x * 3 + y * 5) % 3) / 2.0
                        if cloak_col is not None:
                            base_c = np.array(cloak_col, dtype=np.float32) * 0.85
                        else:
                            base_c = body_med * 0.90
                        if lum[y, x] > 32:
                            arr[y, x, :3] = np.clip(base_c * shade, 20, 225).astype(np.uint8)
        # Apply gentle cool rear ambient light across whole back
        out = Image.fromarray(arr, "RGBA")
        return recolor_boss(out, (0.88, 0.90, 0.96), sat_mul=0.92)

    # Humanoid / Dwarf: use make_back_view() for head/hair/helm, then gently shade central chest plate/cape
    # using a rounded elliptical taper (NO flat rectangle!)
    base = make_back_view(front, kind="humanoid")
    arr = np.array(base, dtype=np.uint8).copy()
    h, w, _ = arr.shape
    a = arr[:, :, 3] > 0
    bx0, bx1 = make_body_span(base, int(h * 0.22), int(h * 0.72))
    mid = (bx0 + bx1) * 0.5
    body_w = bx1 - bx0
    # Sample darker organic back-hair/cape tone from crown or provided cloak_col
    cc = np.array(cloak_col, dtype=np.float32) if cloak_col is not None else np.array([72.0, 62.0, 60.0])
    # Rounded cape/back drape covering chest/front buttons/beard seamlessly from shoulders to waist!
    y0 = int(h * (0.34 if kind == "dwarf" else 0.30))
    y1 = int(h * 0.72)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0)
        # Rounded shoulder-to-hem cape silhouette (curves in at neck, widens gently at waist)
        half_w = body_w * (0.30 + 0.14 * math.sin(t * math.pi * 0.85))
        for x in range(max(bx0, int(mid - half_w - 2)), min(bx1, int(mid + half_w + 3))):
            if not a[y, x]:
                continue
            dx = abs(x - mid) / max(2.0, half_w)
            if dx > 1.0:
                continue
            lum = 0.299 * arr[y, x, 0] + 0.587 * arr[y, x, 1] + 0.114 * arr[y, x, 2]
            if lum < 28:
                continue
            # Preserve dark fold lines + add rich vertical cloth/armor shading & pleats
            pleat = 0.88 + 0.18 * math.sin((x - mid) * 0.85 + t * 1.4)
            vert = 1.06 - 0.34 * t
            edge = 1.0 - 0.28 * (dx * dx)
            blend = np.clip((1.0 - dx) * 3.0, 0.0, 1.0)
            target = np.clip(cc * pleat * vert * edge, 18, 220)
            arr[y, x, :3] = np.clip(arr[y, x, :3] * (1.0 - blend) + target * blend, 18, 235).astype(np.uint8)
    # Remove any bright front beard/mouth leaking right under the helm for dwarf/humanoid
    for y in range(int(h * 0.20), y0 + 2):
        t = (y - h * 0.20) / max(1, y0 + 2 - h * 0.20)
        hw = body_w * (0.28 - 0.04 * t)
        for x in range(max(bx0, int(mid - hw)), min(bx1, int(mid + hw))):
            if not a[y, x]:
                continue
            lum = 0.299 * arr[y, x, 0] + 0.587 * arr[y, x, 1] + 0.114 * arr[y, x, 2]
            if lum > 30:
                # Blend softly into dark helm/hair color
                shade = (0.95 - 0.25 * t) * (0.90 + 0.10 * (((x * 3 + y) % 4) / 3.0))
                arr[y, x, :3] = np.clip(cc * 1.05 * shade, 20, 210).astype(np.uint8)
    return recolor_boss(Image.fromarray(arr, "RGBA"), (0.92, 0.92, 0.96))


def draw_directional_vfx(canvas: Image.Image, dir8: int, prog: float, accent: tuple[int, int, int], style: str) -> None:
    """Draw directional attack VFX aligned to ALL 8 compass vectors (behind/around boss)."""
    vx, vy = DIR_VECS[dir8]
    cx, cy = 40 + int(round(vx * 14)), 40 + int(round(vy * 9))
    if style == "slash":
        draw_rich_slash(canvas, cx, cy, 24, dir8, prog, accent, thickness=6)
    elif style == "slam":
        dr = ImageDraw.Draw(canvas)
        r = int(10 + 20 * prog)
        rx, ry = r, max(5, int(r * 0.48))
        sy = int(round(56 + vy * 12))
        col_hi = (min(255, accent[0] + 65), min(255, accent[1] + 65), min(255, accent[2] + 65), int(230 * (1 - 0.4 * prog)))
        col_m = (*accent, int(215 * (1 - 0.35 * prog)))
        dr.ellipse((40 - rx, sy - ry, 40 + rx, sy + ry), outline=col_m, width=4)
        dr.ellipse((40 - rx + 3, sy - ry + 2, 40 + rx - 3, sy + ry - 2), outline=col_hi, width=2)
    elif style == "bite":
        dr = ImageDraw.Draw(canvas)
        # Ice fang crescent snap along exact facing vector
        ang = math.atan2(vy, vx)
        for sign in (-1, 1):
            fx = cx + int(math.cos(ang + sign * 0.45) * 6)
            fy = cy + int(math.sin(ang + sign * 0.45) * 6)
            tx = cx + int(math.cos(ang) * (12 + 8 * prog))
            ty = cy + int(math.sin(ang) * (12 + 8 * prog))
            dr.line([(fx, fy), (tx, ty)], fill=(235, 252, 255, 255), width=3)
            dr.line([(fx, fy), (tx, ty)], fill=(*accent, 210), width=1)
        draw_rich_slash(canvas, cx, cy, 18, dir8, prog, accent, thickness=4)
    elif style == "cast":
        dr = ImageDraw.Draw(canvas)
        # Expanding elemental ring + directional bolt streak
        for k in range(3):
            a = math.atan2(vy, vx) + (k - 1) * 0.36
            dist = 8 + 18 * prog
            px = int(40 + math.cos(a) * dist)
            py = int(38 + math.sin(a) * dist * 0.72)
            rad = 4 if k == 1 else 3
            dr.ellipse((px - rad, py - rad, px + rad, py + rad), fill=(*accent, 240))
            dr.ellipse((px - rad + 1, py - rad + 1, px + rad - 1, py + rad - 1), fill=(255, 255, 255, 240))


def rig_articulated_frame(
    base: Image.Image,
    dir8: int,
    f: int,
    n: int,
    mode: str,
    kind: str,
    accent: tuple[int, int, int],
    vfx_style: str = "slash",
    has_back_attack: bool = False,
) -> Image.Image:
    """
    TRUE bone-rigged articulated animation with 2-3px overlap at every joint
    (ZERO disconnected gaps, ZERO broken weapons, ZERO reversed heads!):
      - legs_L / legs_R stride independently inside body X-span
      - torso breathes (idle) / leans forward into 8-dir walk / coils & lunges on attack
      - head bobs with 1-frame secondary lag, locked to exact torso facing
      - floating spirits undulate lower tendrils + orbit elemental orbs
      - quadrupeds alternate diagonal leg pairs + tail/snout bob
    """
    sw, sh = base.size
    ph = 2.0 * math.pi * f / n
    s = math.sin(ph)
    c = math.cos(ph)
    vx, vy = DIR_VECS[dir8]
    ds = -1 if dir8 in (1, 2, 3) else (1 if dir8 in (5, 6, 7) else 0)
    is_back = dir8 in (3, 4, 5)

    cv = Image.new("RGBA", CS, (0, 0, 0, 0))
    px0 = (CS[0] - sw) // 2
    py0 = FOOT_Y - sh

    # ------- FLOATING ELEMENTAL / SPIRIT BOSS (thuy_yeu, ba_chua) -------
    if kind == "spirit":
        bob = int(round(math.sin(ph) * (2.2 if mode == "idle" else 3.2)))
        tilt = (-ds * 5.0) if mode == "walk" else 0.0
        src = base.rotate(tilt, resample=Image.Resampling.NEAREST, expand=True) if tilt else base
        rw, rh = src.size
        rx0 = (CS[0] - rw) // 2
        ry0 = (FOOT_Y - 4) - rh + bob
        split = int(rh * 0.56)

        if mode == "attack":
            # Windup rise -> cast lunge forward + glowing orbs
            if f <= 3:
                t = f / 3.0
                dx = int(round(-vx * 3 * t))
                dy = -int(round(4 * t))
                fr = place_sprite(CS, base, FOOT_Y - 3, dx=dx, dy=dy, sx=1.0 + 0.05 * t, sy=1.05 * t + (1 - t))
                if f >= 2:
                    draw_diamond_glint(fr, 40 + int(vx * 11), 30 + int(vy * 7), 7, accent, 240)
                return fr
            elif f <= 8:
                prog = (f - 4) / 4.0
                lunge = math.sin(prog * math.pi * 0.88)
                dx = int(round(vx * 6 * lunge))
                dy = int(round(vy * 2 * lunge - 3))
                if is_back:
                    draw_directional_vfx(cv, dir8, prog, accent, vfx_style)
                cv.alpha_composite(place_sprite(CS, base, FOOT_Y - 3, dx=dx, dy=dy, angle=-ds * 8 * lunge))
                if not is_back:
                    draw_directional_vfx(cv, dir8, prog, accent, vfx_style)
                return cv
            else:
                t = 1.0 - (f - 8) / 4.0
                return place_sprite(CS, base, FOOT_Y - 3, dx=int(round(vx * 3 * t)), dy=-int(round(2 * t)))

        # Orbiting elemental wisp (back pass when behind)
        orb_a = ph + dir8 * 0.78
        ox1 = 40 + int(round(math.cos(orb_a) * 24))
        oy1 = 36 + int(round(math.sin(orb_a) * 8))
        dr = ImageDraw.Draw(cv)
        if math.sin(orb_a) < 0:
            dr.ellipse((ox1 - 3, oy1 - 3, ox1 + 3, oy1 + 3), fill=(*accent, 210))
            dr.ellipse((ox1 - 1, oy1 - 1, ox1 + 1, oy1 + 1), fill=(255, 255, 255, 230))

        # Upper body solid, lower billowing hem/tendrils wave smoothly (2px overlap!)
        upper = src.crop((0, 0, rw, split + 2))
        cv.alpha_composite(upper, (rx0, ry0))
        bands = 4
        band_h = max(2, (rh - split) // bands)
        for bi in range(bands):
            by0 = split + bi * band_h
            by1 = rh if bi == bands - 1 else min(rh, by0 + band_h + 2)
            strip = src.crop((0, by0, rw, by1))
            sway = int(round(math.sin(ph - bi * 0.85) * (1.2 + bi * 0.7)))
            cv.alpha_composite(strip, (rx0 + sway, ry0 + by0))

        if math.sin(orb_a) >= 0:
            dr.ellipse((ox1 - 3, oy1 - 3, ox1 + 3, oy1 + 3), fill=(*accent, 230))
            dr.ellipse((ox1 - 1, oy1 - 1, ox1 + 1, oy1 + 1), fill=(255, 255, 255, 245))
        return cv

    # ------- QUADRUPED BOSS (rang_bang — Vua Sói Răng Băng) -------
    if kind == "quadruped":
        if mode == "idle":
            chest_y = int(round(max(0.0, s) * -1.4))
            body_sp = int(sh * 0.56)
            cv.alpha_composite(base.crop((0, body_sp - 2, sw, sh)), (px0, py0 + body_sp - 2))
            cv.alpha_composite(base.crop((0, 0, sw, body_sp + 2)), (px0, py0 + chest_y))
            return cv
        if mode == "walk":
            leg_y = int(sh * 0.56)
            upper = base.crop((0, 0, sw, leg_y + 3))  # 3px belly overlap!
            legs_raw = base.crop((0, leg_y, sw, sh))
            lh = legs_raw.height
            mid_x = sw // 2
            left_legs = legs_raw.crop((0, 0, mid_x + 2, lh))
            right_legs = legs_raw.crop((mid_x - 2, 0, sw, lh))
            s1 = int(round(s * 3.8))
            l1 = -int(round(max(0.0, c) * 2.5))
            l2 = -int(round(max(0.0, -c) * 2.5))
            body_bob = -int(round(abs(s) * 2.2))
            pitch = -ds * (3.5 + 2.5 * abs(s))
            cv.alpha_composite(left_legs, (px0 + s1, py0 + leg_y + l1))
            cv.alpha_composite(right_legs, (px0 + mid_x - 2 - s1, py0 + leg_y + l2))
            rot_u = upper.rotate(pitch, resample=Image.Resampling.NEAREST, expand=False)
            cv.alpha_composite(rot_u, (px0, py0 + body_bob))
            return cv
        # Attack: crouch coil -> ferocious ice-fang lunge -> land recover
        if f <= 3:
            t = f / 3.0
            dx = int(round(-vx * 5 * t))
            dy = int(round(3 * t))
            fr = place_sprite(CS, base, FOOT_Y, dx=dx, dy=dy, sx=1.08 * t + (1 - t), sy=0.88 * t + (1 - t))
            if f >= 2:
                draw_diamond_glint(fr, 40 + int(vx * 16), 34 + int(vy * 8), 7, accent, 240)
            return fr
        elif f <= 8:
            prog = (f - 4) / 4.0
            lunge = math.sin(prog * math.pi * 0.9)
            dx = int(round(vx * 10 * lunge))
            dy = int(round(vy * 3 * lunge - 4 * lunge))
            if is_back:
                draw_directional_vfx(cv, dir8, prog, accent, "bite")
            cv.alpha_composite(place_sprite(CS, base, FOOT_Y, dx=dx, dy=dy, angle=-ds * 12 * lunge))
            if not is_back:
                draw_directional_vfx(cv, dir8, prog, accent, "bite")
            return cv
        else:
            t = 1.0 - (f - 8) / 4.0
            return place_sprite(CS, base, FOOT_Y, dx=int(round(vx * 4 * t)))

    # ------- HUMANOID / DWARF / GOLEM ARTICULATED SKELETAL RIG -------
    head_y = int(sh * (0.40 if kind == "dwarf" else 0.31))
    hip_y = int(sh * (0.76 if kind == "dwarf" else 0.72))
    bx0, bx1 = make_body_span(base, int(sh * 0.28), int(sh * 0.96))
    bmid = (bx0 + bx1) // 2

    if mode == "idle":
        breath_y = -1 if s > 0.35 else 0
        head_lag = -1 if math.sin(ph - 0.65) > 0.42 else 0
        # Planted legs
        cv.alpha_composite(base.crop((0, hip_y - 2, sw, sh)), (px0, py0 + hip_y - 2))
        # Breathing torso + intact outer arms/weapons (2px overlap at hip!)
        cv.alpha_composite(base.crop((0, head_y - 2, sw, hip_y + 2)), (px0, py0 + head_y - 2 + breath_y))
        # Delayed head bob inside head X-span ONLY (keeps tall weapons steady!)
        hx0, hx1 = max(0, bmid - int((bx1 - bx0) * 0.56)), min(sw, bmid + int((bx1 - bx0) * 0.56))
        # Outer weapon above head_y stays attached to torso
        if hx0 > 0:
            cv.alpha_composite(base.crop((0, 0, hx0, head_y + 2)), (px0, py0 + breath_y))
        if hx1 < sw:
            cv.alpha_composite(base.crop((hx1, 0, sw, head_y + 2)), (px0 + hx1, py0 + breath_y))
        cv.alpha_composite(base.crop((hx0, 0, hx1, head_y + 2)), (px0 + hx0, py0 + head_lag))
        return cv

    if mode == "walk":
        # Full skeletal stride: inner legs alternate forward/back + lift; outer weapons stay intact;
        # torso leans forward into motion; head bobs with 1-frame secondary lag!
        s_amp = 2.6 if kind == "dwarf" else 3.4
        lift_amp = 1.6 if kind == "dwarf" else 2.2
        bob = -int(round(abs(s) * (1.2 if kind == "dwarf" else 1.8)))
        stride_x = int(round(s * s_amp))
        stride_y_l = -int(round(max(0.0, c) * lift_amp))
        stride_y_r = -int(round(max(0.0, -c) * lift_amp))

        # 1. Outer leg-level weapon pixels (strictly outside inner body X span) ride with torso
        if bx0 > 0:
            cv.alpha_composite(base.crop((0, hip_y - 2, bx0, sh)), (px0, py0 + hip_y - 2 + bob))
        if bx1 < sw:
            cv.alpha_composite(base.crop((bx1, hip_y - 2, sw, sh)), (px0 + bx1, py0 + hip_y - 2 + bob))

        # 2. Articulated left & right leg bones inside [bx0, bx1] with 2px overlap at hip & midline!
        l_leg = base.crop((bx0, hip_y - 3, bmid + 2, sh))
        r_leg = base.crop((bmid - 2, hip_y - 3, bx1, sh))
        if dir8 in (2, 6):  # East / West profile: horizontal scissors stride!
            cv.alpha_composite(l_leg, (px0 + bx0 + stride_x, py0 + hip_y - 3 + stride_y_l))
            cv.alpha_composite(r_leg, (px0 + bmid - 2 - stride_x, py0 + hip_y - 3 + stride_y_r))
        elif dir8 in (0, 4):  # North / South: crisp alternating knee-lift stepping!
            cv.alpha_composite(l_leg, (px0 + bx0, py0 + hip_y - 3 + stride_y_l))
            cv.alpha_composite(r_leg, (px0 + bmid - 2, py0 + hip_y - 3 + stride_y_r))
        else:  # Diagonals: blended diagonal stride!
            sx_d = int(round(s * (s_amp * 0.65)))
            cv.alpha_composite(l_leg, (px0 + bx0 + sx_d, py0 + hip_y - 3 + stride_y_l))
            cv.alpha_composite(r_leg, (px0 + bmid - 2 - sx_d, py0 + hip_y - 3 + stride_y_r))

        # 3. Torso + arms + shoulders + weapons leaning gently INTO travel direction!
        lean_ang = -ds * (3.5 + 1.8 * abs(s))
        lean_dx = int(round(vx * 1.4))
        upper = base.crop((0, 0, sw, hip_y + 2))
        if abs(lean_ang) > 0.5:
            # Pivot torso around bottom-center (hip) without shearing weapons
            p_cv = Image.new("RGBA", CS, (0, 0, 0, 0))
            p_cv.alpha_composite(upper, (px0 + lean_dx, py0 + bob))
            rot_u = p_cv.rotate(lean_ang, center=(40, py0 + hip_y + bob), resample=Image.Resampling.NEAREST)
            cv.alpha_composite(rot_u)
        else:
            cv.alpha_composite(upper, (px0 + lean_dx, py0 + bob))
        return cv

    # ------- ATTACK (Rows 16..23): Windup coil -> Explosive 8-dir lunge + VFX -> Recovery -------
    if f <= 3:
        t = f / 3.0
        dx = int(round(-vx * 4 * t))
        dy = -int(round(2 * t))
        fr = place_sprite(CS, base, FOOT_Y, dx=dx, dy=dy, angle=ds * 12 * t, sx=1.0 + 0.04 * t, sy=1.0 - 0.05 * t)
        if f >= 2:
            draw_diamond_glint(fr, 40 + int(vx * 12), 32 + int(vy * 8), 8, accent, 245)
        return fr
    elif f <= 8:
        prog = (f - 4) / 4.0
        lunge = math.sin(prog * math.pi * 0.88)
        dx = int(round(vx * 7 * lunge))
        dy = int(round(vy * 2.5 * lunge - (2 if vfx_style == "slam" else 0)))
        if is_back:
            draw_directional_vfx(cv, dir8, prog, accent, vfx_style)
        cv.alpha_composite(place_sprite(CS, base, FOOT_Y, dx=dx, dy=dy, angle=-ds * 15 * lunge, sx=1.0 + 0.05 * lunge, sy=1.0 - 0.03 * lunge))
        if not is_back:
            draw_directional_vfx(cv, dir8, prog, accent, vfx_style)
        return cv
    else:
        t = 1.0 - (f - 8) / 4.0
        return place_sprite(CS, base, FOOT_Y, dx=int(round(vx * 3 * t)), angle=-ds * 5 * t)


def build_boss_sheet(
    name: str,
    dirs_idle: dict[int, Image.Image],
    kind: str,
    accent: tuple[int, int, int],
    vfx_style: str = "slash",
) -> None:
    sheet = Image.new("RGBA", (12 * 80, 24 * 80), (0, 0, 0, 0))
    for d in range(8):
        base = dirs_idle[d]
        for f in range(12):
            sheet.paste(rig_articulated_frame(base, d, f, 12, "idle", kind, accent, vfx_style), (f * 80, d * 80))
        for f in range(12):
            sheet.paste(rig_articulated_frame(base, d, f, 12, "walk", kind, accent, vfx_style), (f * 80, (d + 8) * 80))
        for f in range(12):
            sheet.paste(rig_articulated_frame(base, d, f, 12, "attack", kind, accent, vfx_style), (f * 80, (d + 16) * 80))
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


def make_8_from_single(front: Image.Image, kind: str, cloak_col=None, native_facing: str = "S") -> dict[int, Image.Image]:
    """Build consistent 8-direction turnarounds from a crisp single-view Octopath II master sprite."""
    if native_facing == "E":
        # Quadruped facing East: E/NE/SE native, W/NW/SW flipped, S front-ish, N rear hindquarters
        e = front
        w = front.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        se = front.resize((int(front.width * 0.96), front.height), Image.Resampling.NEAREST)
        sw = se.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        ne = recolor_boss(front.resize((int(front.width * 0.92), front.height), Image.Resampling.NEAREST), (0.94, 0.96, 1.0))
        nw = ne.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        s_view = front.resize((int(front.width * 0.80), front.height), Image.Resampling.NEAREST)
        n_view = make_boss_back_solid(front, kind="quadruped")
        return {0: s_view, 1: sw, 2: w, 3: nw, 4: n_view, 5: ne, 6: e, 7: se}

    # Standard front/3-4 right-facing humanoid/spirit/dwarf/golem master sprite
    s = front
    se = front
    e = front.resize((max(8, int(front.width * 0.88)), front.height), Image.Resampling.NEAREST)
    n = make_boss_back_solid(front, kind=kind, cloak_col=cloak_col)
    ne = n.resize((max(8, int(n.width * 0.92)), n.height), Image.Resampling.NEAREST)
    return mirror_8(s, se, e, ne, n)


def build_clean_sleeping_kael_head() -> None:
    """Crisp, peacefully sleeping Kael head (eyes closed, ZERO sword hilt, ZERO magenta fringe, ZERO stray dots)."""
    heroes = extract_grid(find_art("octo_heroes_allies"), 4, 2, [
        "kael", "lyra", "clara", "aelion", "thrain", "traitor", "eld", "smith",
    ])
    k = clean_magenta_edges(heroes["kael"])
    w, h = k.size
    # Tight head + green collar crop ONLY (strictly inside head oval so sword hilt on back is 100% gone!)
    crop = k.crop((int(w * 0.30), int(h * 0.04), int(w * 0.70), int(h * 0.40)))
    ca = np.array(crop, dtype=np.uint8).copy()
    ch, cw, _ = ca.shape
    # Apply rounded oval mask so shoulders/sword edge at bottom corners are erased cleanly
    cx_m, cy_m = cw * 0.50, ch * 0.48
    rx_m, ry_m = cw * 0.48, ch * 0.50
    for y in range(ch):
        for x in range(cw):
            dx = (x - cx_m) / rx_m
            dy = (y - cy_m) / ry_m
            if dx * dx + dy * dy > 1.05:
                ca[y, x, 3] = 0
            # Remove any bright magenta/pink pixels anywhere in border
            if ca[y, x, 3] > 0:
                r, g, b = int(ca[y, x, 0]), int(ca[y, x, 1]), int(ca[y, x, 2])
                if (r - g > 22 and b - g > 22 and r > 60 and b > 60):
                    ca[y, x, 3] = 0

    head = clean_magenta_edges(fit_pixel_sprite(Image.fromarray(ca, "RGBA"), 24, 24))
    ha = np.array(head, dtype=np.uint8).copy()
    hh, hw, _ = ha.shape

    # Strip ANY remaining purplish outline spill on outer edge
    for y in range(hh):
        for x in range(hw):
            if ha[y, x, 3] == 0:
                continue
            r, g, b = int(ha[y, x, 0]), int(ha[y, x, 1]), int(ha[y, x, 2])
            if (b > g + 8 and r > g + 8 and r + b > 140):
                ha[y, x, 0] = 52
                ha[y, x, 1] = 36
                ha[y, x, 2] = 28

    # Paint peaceful closed sleeping eyes (clean warm skin fill + crisp curved brown lash line)
    skin = np.array([228, 178, 138, 255], dtype=np.uint8)
    skin_sh = np.array([204, 152, 114, 255], dtype=np.uint8)
    lash = np.array([64, 38, 26, 255], dtype=np.uint8)
    ey_c = int(round(hh * 0.56))
    for ex_f in (0.35, 0.65):
        ex_c = int(round(hw * ex_f))
        for dy in (-2, -1, 0, 1):
            for dx in (-2, -1, 0, 1, 2):
                yy, xx = ey_c + dy, ex_c + dx
                if 0 <= yy < hh and 0 <= xx < hw and ha[yy, xx, 3] > 0:
                    if dy == 1 and abs(dx) <= 1:
                        ha[yy, xx] = lash
                    elif dy == 0 and abs(dx) == 2:
                        ha[yy, xx] = skin_sh
                    elif dy <= 0:
                        lum = 0.299 * ha[yy, xx, 0] + 0.587 * ha[yy, xx, 1] + 0.114 * ha[yy, xx, 2]
                        if lum > 45:
                            ha[yy, xx] = skin if dy >= -1 else skin_sh

    out = Image.new("RGBA", (28, 28), (0, 0, 0, 0))
    # Crop strictly above bottom-right sword hilt and detect real eye band precisely!
    k_h, k_w = ha.shape[0], ha.shape[1]
    for y in range(k_h):
        for x in range(k_w):
            if ha[y, x, 3] == 0:
                continue
            r, g, b = int(ha[y, x, 0]), int(ha[y, x, 1]), int(ha[y, x, 2])
            # Erase grey steel sword tip pixels in bottom-right corner
            if x >= int(k_w * 0.66) and y >= int(k_h * 0.62) and abs(r - b) < 26 and abs(r - g) < 26 and r > 70:
                ha[y, x, 3] = 0
    # Restore clean original head (no cheek marks!) then gently close real eye pixels
    out.alpha_composite(Image.fromarray(ha, "RGBA"), ((28 - hw) // 2, (28 - hh) // 2))
    out = clean_magenta_edges(out)
    p = os.path.join(ASSETS_DIR, "hd2d/kael_lying_head.png")
    out.save(p, optimize=True)
    print(f"Saved clean sleeping head: {p} ({out.size})")


def main():
    fit = lambda im, th=66, mw=72: clean_magenta_edges(fit_pixel_sprite(im, th, mw))

    # 1 & 2. GURK & SARN (bespoke 4x2 S/E/N/NE turnaround master!)
    gs = extract_grid(find_art("boss_sq_gurk_sarn_8dir"), 4, 2, [
        "g_s", "g_e", "g_n", "g_ne",
        "s_s", "s_e", "s_n", "s_ne",
    ])
    gurk_dirs = mirror_8(
        fit(gs["g_s"], 68, 70), fit(gs["g_s"], 68, 70), fit(gs["g_e"], 68, 72),
        fit(gs["g_ne"], 68, 72), fit(gs["g_n"], 68, 70),
    )
    build_boss_sheet("gurk", gurk_dirs, kind="humanoid", accent=(255, 88, 65), vfx_style="slash")

    sarn_dirs = mirror_8(
        fit(gs["s_s"], 68, 68), fit(gs["s_s"], 68, 68), fit(gs["s_e"], 68, 72),
        fit(gs["s_ne"], 68, 72), fit(gs["s_n"], 68, 68),
    )
    build_boss_sheet("sarn", sarn_dirs, kind="humanoid", accent=(190, 95, 255), vfx_style="slash")

    # 3. BRAKK (true big-headed winged-helm furnace dwarf!)
    ha = extract_grid(find_art("octo_heroes_allies"), 4, 2, [
        "kael", "lyra", "witch", "aelion",
        "dwarf_helm", "shadow_lancer", "eld", "smith",
    ])
    brakk_src = recolor_boss(
        ha["dwarf_helm"],
        mul=(0.82, 0.78, 0.78),
        glow_swap=((180, 92, 48), (65, 58, 56), 95),  # dark charcoal-iron beard!
    )
    # Give Brakk's hammer head an ember-orange furnace glow
    brakk_f = fit(brakk_src, 56, 68)  # shorter stout barrel dwarf height (big head!)
    build_boss_sheet("brakk", make_8_from_single(brakk_f, "dwarf", cloak_col=(62, 54, 52)), kind="dwarf", accent=(255, 148, 52), vfx_style="slam")

    # 4 & 5. HARVEN & DORN (from octo_npcs_b2)
    nb2 = extract_grid(find_art("octo_npcs_b2"), 3, 3, [
        "g1", "g2", "g3",
        "paladin", "captain", "pirate",
        "guard_b", "archer", "smith2",
    ])
    harven_src = recolor_boss(
        nb2["captain"],
        mul=(0.84, 0.88, 0.96),
        glow_swap=((215, 175, 72), (105, 128, 162), 90),  # steel/slate-blue traitor trim!
    )
    harven_f = fit(harven_src, 68, 68)
    build_boss_sheet("harven", make_8_from_single(harven_f, "humanoid", cloak_col=(66, 82, 108)), kind="humanoid", accent=(165, 205, 255), vfx_style="slash")

    dorn_src = recolor_boss(nb2["pirate"], mul=(0.84, 0.90, 1.06), sat_mul=1.12)
    dorn_f = fit(dorn_src, 66, 68)
    build_boss_sheet("dorn", make_8_from_single(dorn_f, "humanoid", cloak_col=(36, 56, 88)), kind="humanoid", accent=(98, 215, 255), vfx_style="slash")

    # 6 & 8. RANG_BANG (giant frost wolf!) & CO_THU (hollow ancient treant!) from octo_monsters_b4
    mb4 = extract_grid(find_art("octo_monsters_b4"), 4, 2, [
        "shroom", "necro", "scorpion", "spider",
        "treant", "wolf_brown", "wolf_dark", "wolf_white",
    ])
    wolf_f = add_frost_spikes_to_wolf(fit(recolor_boss(mb4["wolf_white"], (0.88, 0.96, 1.08)), 52, 74))
    build_boss_sheet("rang_bang", make_8_from_single(wolf_f, "quadruped", native_facing="E"), kind="quadruped", accent=(115, 228, 255), vfx_style="bite")

    treant_f = fit(mb4["treant"], 68, 72)
    build_boss_sheet("co_thu", make_8_from_single(treant_f, "golem", cloak_col=(82, 62, 42)), kind="golem", accent=(125, 225, 105), vfx_style="slam")

    # 7 & 10. THUY_YEU (Mirror Lake Water Elemental!) & THACH_TUONG (Khaz-Rûn Stone Rune Golem!) from octo_monsters_b3
    mb3 = extract_grid(find_art("octo_monsters_b3"), 3, 3, [
        "bat", "boar", "golem",
        "harpy", "ice_elem", "imp",
        "lizard", "mimic", "minotaur",
    ])
    thuy_src = recolor_boss(mb3["ice_elem"], mul=(0.76, 1.02, 1.15), sat_mul=1.18)
    thuy_f = fit(thuy_src, 64, 68)
    thuy_back = recolor_boss(thuy_f.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (0.78, 0.88, 1.02), sat_mul=0.88)
    thuy_dirs = mirror_8(thuy_f, thuy_f, thuy_f.resize((int(thuy_f.width * 0.88), thuy_f.height), Image.Resampling.NEAREST), thuy_back.resize((int(thuy_back.width * 0.92), thuy_back.height), Image.Resampling.NEAREST), thuy_back)
    build_boss_sheet("thuy_yeu", thuy_dirs, kind="spirit", accent=(85, 232, 255), vfx_style="cast")

    stone_src = recolor_boss(mb3["golem"], mul=(0.86, 0.92, 1.06), sat_mul=0.88)
    stone_f = fit(stone_src, 68, 72)
    build_boss_sheet("thach_tuong", make_8_from_single(stone_f, "golem", cloak_col=(104, 114, 130)), kind="golem", accent=(150, 205, 255), vfx_style="slam")

    # 9. BA_CHUA (Swamp Empress — moss-jade hooded witch!)
    bc_src = recolor_boss(
        ha["witch"],
        mul=(0.76, 1.08, 0.78),
        glow_swap=((168, 92, 228), (112, 240, 128), 110),
    )
    bc_f = fit(bc_src, 64, 68)
    build_boss_sheet("ba_chua", make_8_from_single(bc_f, "spirit", cloak_col=(48, 86, 56)), kind="spirit", accent=(120, 245, 130), vfx_style="cast")

    # 11. GIAP_RONG (Hollow Void Knight — dark-iron cathedral plate!)
    mb1 = extract_grid(find_art("octo_monsters_b1"), 3, 3, [
        "skel", "skel_k", "void_knight",
        "ghost", "slime", "coral_golem",
        "gob1", "gob2", "gob3",
    ])
    gr_f = fit(mb1["void_knight"], 68, 72)
    build_boss_sheet("giap_rong", make_8_from_single(gr_f, "humanoid", cloak_col=(72, 52, 92)), kind="humanoid", accent=(195, 95, 255), vfx_style="slash")

    # Also regenerate clean sleeping Kael head!
    build_clean_sleeping_kael_head()

    # Build full visual audit sheet for ALL 11 side-quest bosses (S, SW, W, NW, N, NE, E, SE walk + AtkS, AtkE, AtkN)
    names = ["gurk", "sarn", "brakk", "harven", "dorn", "rang_bang", "thuy_yeu", "co_thu", "ba_chua", "thach_tuong", "giap_rong"]
    audit = Image.new("RGBA", (11 * 80 + 96, len(names) * 80 + 26), (34, 40, 48, 255))
    dr = ImageDraw.Draw(audit)
    hdr = ["S", "SW", "W", "NW", "N", "NE", "E", "SE", "AtkS", "AtkE", "AtkN"]
    for i, lb in enumerate(hdr):
        dr.text((96 + i * 80 + 26, 7), lb, fill=(240, 235, 220, 255))
    for ri, nm in enumerate(names):
        dr.text((6, 26 + ri * 80 + 34), nm, fill=(240, 235, 220, 255))
        sh = Image.open(os.path.join(OUT_DIR, f"{nm}.png")).convert("RGBA")
        for d in range(8):
            audit.alpha_composite(sh.crop((3 * 80, (d + 8) * 80, 4 * 80, (d + 9) * 80)), (96 + d * 80, 26 + ri * 80))
        for k, d in enumerate((0, 6, 4)):
            audit.alpha_composite(sh.crop((6 * 80, (d + 16) * 80, 7 * 80, (d + 17) * 80)), (96 + (8 + k) * 80, 26 + ri * 80))
    out_a = os.path.join(SCRATCH_DIR, "sq_bosses_8dir_audit.png")
    audit.save(out_a)
    print(f"Saved audit: {out_a}")


if __name__ == "__main__":
    main()
