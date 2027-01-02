#!/usr/bin/env python3
"""
8-Direction Articulated Skeletal Attack Animation Generator for ALL 16-row Enemies & Duel Opponents.

Generates 768x512 (12 cols x 8 rows, 64x64 per frame) skeletal attack sheets in:
  web3d/public/assets/anim8/atk/<sheet>.png

Frames 0..6: skeletal windup (draw weapon / coil legs / raise claws / crouch to pounce)
Frames 7..11: explosive strike (lunge forward, swing weapon/claws/jaws + crisp motion arc + follow-through)
"""
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

ASSETS = os.path.join(os.path.dirname(__file__), "../public/assets")
ATK_DIR = os.path.join(ASSETS, "anim8/atk")
os.makedirs(ATK_DIR, exist_ok=True)


def hx(s: str) -> tuple[int, int, int]:
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))


def shade(c: tuple[int, int, int], m: float, a: int = 255) -> tuple[int, int, int, int]:
    return (
        max(0, min(255, int(round(c[0] * m)))),
        max(0, min(255, int(round(c[1] * m)))),
        max(0, min(255, int(round(c[2] * m)))),
        a,
    )


def rot_pt(ox, oy, dx, dy, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    return (ox + dx * ca - dy * sa, oy + dx * sa + dy * ca)


def draw_capsule(d: ImageDraw.ImageDraw, x0, y0, x1, y1, r, col, outline=True):
    x0, y0, x1, y1 = float(x0), float(y0), float(x1), float(y1)
    r = max(1.0, float(r))
    if outline:
        dk = shade(col, 0.34)
        d.line([(x0, y0), (x1, y1)], fill=dk, width=int(round(r * 2 + 2)))
        d.ellipse([x0 - r - 0.8, y0 - r - 0.8, x0 + r + 0.8, y0 + r + 0.8], fill=dk)
        d.ellipse([x1 - r - 0.8, y1 - r - 0.8, x1 + r + 0.8, y1 + r + 0.8], fill=dk)
    mid = shade(col, 0.96)
    hi = shade(col, 1.18)
    d.line([(x0, y0), (x1, y1)], fill=mid, width=max(1, int(round(r * 2))))
    d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=mid)
    d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=mid)
    if r >= 1.4:
        d.line([(x0 - 0.5, y0 - 0.5), (x1 - 0.5, y1 - 0.5)], fill=hi, width=max(1, int(round(r * 0.8))))


def add_pixel_outline(im: Image.Image) -> Image.Image:
    arr = np.array(im)
    a = arr[..., 3] > 128
    nbr = np.zeros_like(a)
    nbr[1:, :] |= a[:-1, :]
    nbr[:-1, :] |= a[1:, :]
    nbr[:, 1:] |= a[:, :-1]
    nbr[:, :-1] |= a[:, 1:]
    edge = nbr & (~a)
    arr[edge] = [24, 18, 22, 255]
    return Image.fromarray(arr)


def draw_slash_arc(d: ImageDraw.ImageDraw, cx, cy, rad, a0, a1, col, width=4):
    pts_o, pts_i = [], []
    steps = 12
    for i in range(steps + 1):
        u = i / steps
        ang = a0 + (a1 - a0) * u
        taper = math.sin(u * math.pi)
        pts_o.append((cx + math.cos(ang) * (rad + taper * 2.0), cy + math.sin(ang) * (rad + taper * 2.0)))
        pts_i.append((cx + math.cos(ang) * (rad - max(1.0, width * taper)), cy + math.sin(ang) * (rad - max(1.0, width * taper))))
    d.polygon(pts_o + list(reversed(pts_i)), fill=shade(col, 1.15, 230))
    core = [(cx + math.cos(a0 + (a1 - a0) * (i / steps)) * (rad + 0.5),
             cy + math.sin(a0 + (a1 - a0) * (i / steps)) * (rad + 0.5)) for i in range(1, steps)]
    if len(core) >= 2:
        d.line(core, fill=(255, 253, 240, 245), width=max(1, width // 2), joint="curve")


# ---------------------------------------------------------------------------
# Enemy Archetype Specs (matched to each enemy's idle/walk sheet!)
# ---------------------------------------------------------------------------
ENEMY_SPECS = {
    # Quadruped wolves
    "wolf_grey":   dict(rig="wolf", fur="#72767e", belly="#b4b8be", ear="#565a62", eye="#e8a434", arc="#e0e8f4"),
    "wolf_silver": dict(rig="wolf", fur="#a8b4c8", belly="#e0e8f4", ear="#78849a", eye="#74d8ff", arc="#b8e4ff"),
    "wolf":        dict(rig="wolf", fur="#6e6458", belly="#a89e90", ear="#4c443c", eye="#e89430", arc="#e8d8c4"),
    # Ethereal ghost
    "ghost":       dict(rig="ghost", robe="#78a4d4", inner="#c4e6ff", eye="#e8f8ff", arc="#8ce0ff"),
    # Slime & Coral
    "slime":       dict(rig="slime", body="#48b8d4", core="#1c6480", hi="#b8f4ff", arc="#90f0ff"),
    "coral":       dict(rig="coral", body="#c85c60", spike="#e88a78", core="#582834", arc="#ff9c88"),
    # Undead thrall (hunched double-claw)
    "thrall":      dict(rig="humanoid", style="claw", skin="#8c9a84", hair="#383c34", tunic="#4c4856", pants="#34323c", boots="#2c282e", eye="#c864ff", arc="#b868ff", hunched=True),
    # Grave Knight (heavy greatsword cleave)
    "knight":      dict(rig="humanoid", style="heavy_sword", skin="#40384c", hair="#565c6c", tunic="#5c6276", cloak="#44325a", shoulder="#788098", pants="#3c4050", boots="#323644", weapon="#b8c4dc", arc="#c098ff", helm=True, broad=True),
    # Humanoid bandits, raiders, pirates, guards, duelists
    "ranger":      dict(rig="humanoid", style="sword", skin="#e0b692", hair="#4a382a", tunic="#526444", cloak="#3e4c36", pants="#3c3832", boots="#3a281e", weapon="#c8d0dc", arc="#f0e4cc"),
    "vex":         dict(rig="humanoid", style="sword", skin="#dfb490", hair="#3a2c28", tunic="#6c3a3a", cloak="#46282a", pants="#343034", boots="#2c2220", weapon="#d4c8b8", arc="#ff9884"),
    "smith":       dict(rig="humanoid", style="heavy_axe", skin="#dfb28c", hair="#3e2c22", beard="#3a281e", tunic="#444248", apron="#664028", pants="#343238", boots="#2c221c", weapon="#aeb6c4", arc="#ffb874", broad=True),
    "guard2":      dict(rig="humanoid", style="sword", skin="#e2ba98", hair="#3c342e", tunic="#6c788a", cloak="#3e526e", shoulder="#8892a4", pants="#383e4a", boots="#2e323c", weapon="#ccd6e4", arc="#dce8ff"),
    "guard":       dict(rig="humanoid", style="sword", skin="#e2ba98", hair="#443830", tunic="#748090", cloak="#465c78", shoulder="#8e98a6", pants="#3c424e", boots="#30343e", weapon="#ccd6e4", arc="#dce8ff"),
    "guard1":      dict(rig="humanoid", style="sword", skin="#e2ba98", hair="#443830", tunic="#748090", cloak="#465c78", shoulder="#8e98a6", pants="#3c424e", boots="#30343e", weapon="#ccd6e4", arc="#dce8ff"),
    "iron_guard":  dict(rig="humanoid", style="heavy_sword", skin="#545864", hair="#444854", tunic="#565e6e", cloak="#3a324c", shoulder="#767e90", pants="#3a3e4a", boots="#2e323c", weapon="#b8c2d4", arc="#c088ff", helm=True, broad=True),
    "porter":      dict(rig="humanoid", style="heavy_axe", skin="#dfb28c", hair="#382c26", tunic="#6e5a44", pants="#423c36", boots="#382a20", weapon="#b8c0cc", arc="#f0d8a8"),
    "traitor":     dict(rig="humanoid", style="sword", skin="#e2bc9a", hair="#2e2a30", tunic="#4c4256", cloak="#322a3c", pants="#322e38", boots="#2a242c", weapon="#c8d4e8", arc="#b8d8ff"),
    "hild":        dict(rig="humanoid", style="sword", skin="#e6c0a2", hair="#4e443e", tunic="#8c96a4", cloak="#3c5878", shoulder="#9ca6b4", pants="#3a4252", boots="#323640", weapon="#d4dce8", arc="#cfe4ff"),
    "thrain":      dict(rig="humanoid", style="heavy_axe", skin="#e2b490", hair="#9e4424", beard="#a44824", tunic="#566270", shoulder="#7c8692", pants="#3e3a38", boots="#443024", weapon="#c8ccd4", arc="#ffb868", broad=True, dwarf=True),
    "aelion":      dict(rig="humanoid", style="sword", skin="#efd0b4", hair="#d8c88c", tunic="#446848", cloak="#3e563a", shoulder="#767e82", pants="#3e3a32", boots="#463222", weapon="#d0e8dc", arc="#a8ffdc", ears="elf"),
    "seraphina":   dict(rig="humanoid", style="sword", skin="#f0c8a8", hair="#c45028", tunic="#3a7c74", cloak="#3b6b4c", shoulder="#7e8890", pants="#423a34", boots="#4d3626", weapon="#d4e4e8", arc="#9cf4dc", ears="elf"),
    # Chapter 4 side quest duelists: store keeper Wilmot, gentleman Bastian, seal cutter Merle
    "oldman1":     dict(rig="humanoid", head=4.4, style="heavy_axe", skin="#dfb28c", hair="#8c8880", beard="#98948c", tunic="#a89a7c", apron="#6a4e34", pants="#6a5638", boots="#3c2c20", weapon="#b0b4b8", arc="#ecdcb8"),
    "lord":        dict(rig="humanoid", head=4.4, style="sword", skin="#dfb28c", hair="#46342a", beard="#46342a", tunic="#74242c", cloak="#521c24", pants="#3e3028", boots="#33251e", weapon="#dce4f0", arc="#ffe0a8"),
    # Chapter 3 side quest duelist: elder Maelor
    "maelor":      dict(rig="humanoid", head=4.4, style="sword", skin="#ecd0b6", hair="#dcd8cc", tunic="#5a4a72", cloak="#3e3454", shoulder="#a8a088", pants="#3e3850", boots="#3a3030", weapon="#d4e4e8", arc="#c8e8ff", ears="elf"),
    "shopper":     dict(rig="humanoid", head=4.4, style="sword", skin="#ecc4a4", hair="#5c3826", tunic="#6c2c34", apron="#d8c4a0", pants="#5a3438", boots="#3c2820", weapon="#c8d0dc", arc="#dce8ff"),
}

# Exact _vec_to_dir8 convention from peacehaven.js: 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE
DIR_VECS = [(0, 1), (-0.7, 0.7), (-1, 0), (-0.7, -0.7), (0, -1), (0.7, -0.7), (1, 0), (0.7, 0.7)]


# ---------------------------------------------------------------------------
# 1. Humanoid Skeletal Attack Renderer (all 8 directions, 12 frames)
# ---------------------------------------------------------------------------
def render_humanoid_atk(spec: dict, dir8: int, f: int) -> Image.Image:
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fx, fz = DIR_VECS[dir8]
    flip = -1.0 if fx < -0.15 else 1.0
    back_view = fz < -0.35
    side_view = abs(fx) > 0.85

    dwarf = spec.get("dwarf", False)
    broad = spec.get("broad", False)
    hunched = spec.get("hunched", False)
    style = spec.get("style", "sword")

    # Attack phase curves (rot_pt: ang=0 down, ang=-pi/2 forward/+X for flip=+1, ang=+2.2 up-back):
    # f=0..6 -> windup (coil back, raise weapon/claws up-back); f=7..9 -> explosive forward strike; f=10..11 -> recovery
    if f <= 6:
        u = f / 6.0
        k = u * u * (3 - 2 * u)
        lunge = -2.2 * k
        torso_a = (-0.24 if style != "claw" else -0.18) * k * flip
        r_sh = (2.45 if "heavy" in style else 1.95) * k * flip
        r_el = (0.65 if "heavy" in style else 0.50) * k * flip
        l_sh = (1.75 if style == "claw" else -0.35) * k * flip
        l_el = (0.55 if style == "claw" else 0.35) * k * flip
        l_hip = -0.32 * k * flip
        r_hip = 0.28 * k * flip
        hip_dy = 1.4 * k
        strike_p = 0.0
    elif f <= 9:
        u = (f - 6) / 3.0
        k = 1 - (1 - u) ** 2
        lunge = -2.2 + 7.4 * k
        torso_a = ((-0.24 + 0.58 * k) if style != "claw" else (-0.18 + 0.56 * k)) * flip
        r_sh = ((2.45 - 3.65 * k) if "heavy" in style else (1.95 - 3.25 * k)) * flip
        r_el = ((0.65 - 0.85 * k) if "heavy" in style else (0.50 - 0.70 * k)) * flip
        l_sh = ((1.75 - 2.95 * k) if style == "claw" else (-0.35 + 0.85 * k)) * flip
        l_el = ((0.55 - 0.75 * k) if style == "claw" else 0.35) * flip
        l_hip = (-0.32 + 0.82 * k) * flip
        r_hip = (0.28 - 0.72 * k) * flip
        hip_dy = 1.4 + 0.6 * math.sin(u * math.pi)
        strike_p = u
    else:
        u = (f - 9) / 2.0
        lunge = 5.2 * (1 - u * 0.65)
        torso_a = 0.34 * (1 - u * 0.7) * flip
        r_sh = -1.20 * (1 - u * 0.75) * flip
        r_el = -0.20 * (1 - u * 0.6) * flip
        l_sh = (-1.20 if style == "claw" else 0.50) * (1 - u * 0.7) * flip
        l_el = -0.15 * flip
        l_hip = 0.50 * (1 - u * 0.7) * flip
        r_hip = -0.44 * (1 - u * 0.7) * flip
        hip_dy = 1.2 * (1 - u * 0.7)
        strike_p = 0.0

    if hunched:
        torso_a += 0.22 * flip

    foot_y = 59.0
    head_r = spec.get("head", 6.1)
    torso_l = 8.2 if dwarf else 9.2
    thigh_l = 4.2 if dwarf else 5.4
    shin_l = 4.2 if dwarf else 5.4
    uarm_l, farm_l = 4.8, 4.4
    sh_w = 4.7 if broad else 4.0
    hip_w = 2.9 if broad else 2.4

    cx = 32.0 + fx * lunge
    py = foot_y - (thigh_l + shin_l) + hip_dy + fz * (lunge * 0.28)
    chest_x, chest_y = rot_pt(cx, py, 0, -torso_l, torso_a)
    neck_x, neck_y = rot_pt(chest_x, chest_y, 0, -1.8, torso_a)
    head_x, head_y = rot_pt(neck_x, neck_y, 0, -head_r * 0.82, torso_a * 0.7)

    horz_k = max(0.32, abs(fz) * 0.92 + (1 - abs(fz)) * 0.32)
    l_hx, l_hy = rot_pt(cx, py, -hip_w * horz_k, 0, torso_a)
    r_hx, r_hy = rot_pt(cx, py, +hip_w * horz_k, 0, torso_a)
    l_sx, l_sy = rot_pt(chest_x, chest_y, -sh_w * horz_k, 0.8, torso_a)
    r_sx, r_sy = rot_pt(chest_x, chest_y, +sh_w * horz_k, 0.8, torso_a)

    def chain2(x0, y0, l1, l2, a1, a2):
        x1, y1 = rot_pt(x0, y0, 0, l1, a1)
        x2, y2 = rot_pt(x1, y1, 0, l2, a1 + a2)
        return (x0, y0), (x1, y1), (x2, y2)

    l_leg = chain2(l_hx, l_hy, thigh_l, shin_l, l_hip, max(0.15, abs(l_hip) * 0.6))
    r_leg = chain2(r_hx, r_hy, thigh_l, shin_l, r_hip, max(0.15, abs(r_hip) * 0.6))
    l_arm = chain2(l_sx, l_sy, uarm_l, farm_l, l_sh, l_el)
    r_arm = chain2(r_sx, r_sy, uarm_l, farm_l, r_sh, r_el)

    skin = hx(spec["skin"]); hair = hx(spec["hair"]); tunic = hx(spec["tunic"])
    pants = hx(spec["pants"]); boots = hx(spec["boots"]); arc = hx(spec["arc"])
    cloak = hx(spec["cloak"]) if "cloak" in spec else None

    def draw_leg(ch, m=1.0):
        (x0, y0), (x1, y1), (x2, y2) = ch
        draw_capsule(d, x0, y0, x1, y1, 2.0 if broad else 1.7, tuple(int(c * m) for c in pants))
        draw_capsule(d, x1, y1, x2, y2, 1.8 if broad else 1.5, tuple(int(c * m) for c in boots))

    def draw_weapon(hand_pt, arm_ang):
        if style == "claw":
            return
        wx, wy = hand_pt
        wcol = hx(spec.get("weapon", "#ccd4e0"))
        w_ang = arm_ang + (0.45 if f >= 7 else -0.35) * flip
        length = 13.5 if "heavy" in style else 10.5
        tx, ty = rot_pt(wx, wy, 0, length, w_ang)
        if style == "heavy_axe":
            draw_capsule(d, wx, wy, tx, ty, 1.1, hx("#6a4628"))
            ax1 = rot_pt(tx, ty, 3.6 * flip, -2.5, w_ang)
            ax2 = rot_pt(tx, ty, 4.2 * flip, 2.2, w_ang)
            d.polygon([(tx, ty), ax1, ax2], fill=shade(wcol, 1.05), outline=shade(wcol, 0.35))
        else:
            draw_capsule(d, wx, wy, tx, ty, 1.4 if "heavy" in style else 1.05, wcol)
            # Crossguard
            g1 = rot_pt(wx, wy, -2.4, 1.5, w_ang)
            g2 = rot_pt(wx, wy, +2.4, 1.5, w_ang)
            d.line([g1, g2], fill=shade(hx("#b89448"), 1.0), width=2)

    def draw_arm(ch, is_weapon_hand, m=1.0):
        (x0, y0), (x1, y1), (x2, y2) = ch
        draw_capsule(d, x0, y0, x1, y1, 1.8 if broad else 1.45, tuple(int(c * m) for c in tunic))
        draw_capsule(d, x1, y1, x2, y2, 1.5 if broad else 1.25, tuple(int(c * m) for c in (skin if style == "claw" else tunic)))
        d.ellipse([x2 - 1.4, y2 - 1.4, x2 + 1.4, y2 + 1.4], fill=shade(skin, m))
        if "shoulder" in spec:
            sc = hx(spec["shoulder"])
            d.ellipse([x0 - 2.2, y0 - 1.9, x0 + 2.2, y0 + 1.7], fill=shade(sc, 1.0), outline=shade(sc, 0.35))
        if is_weapon_hand:
            draw_weapon((x2, y2), r_sh + r_el)

    # Cloak
    if cloak and not back_view:
        c1 = rot_pt(chest_x, chest_y, -sh_w * horz_k - 1, 0, torso_a)
        c2 = rot_pt(chest_x, chest_y, +sh_w * horz_k + 1, 0, torso_a)
        c3 = rot_pt(cx, py, +sh_w * horz_k + 2 - lunge * 0.4, 6, torso_a * 0.5)
        c4 = rot_pt(cx, py, -sh_w * horz_k - 2 - lunge * 0.4, 6, torso_a * 0.5)
        d.polygon([c1, c2, c3, c4], fill=shade(cloak, 0.95), outline=shade(cloak, 0.35))

    # Back-to-front depth order
    draw_arm(l_arm, False, 0.86)
    draw_leg(l_leg, 0.86)
    draw_leg(r_leg, 1.0)
    # Torso
    t1 = rot_pt(chest_x, chest_y, -sh_w * horz_k - 0.5, 0, torso_a)
    t2 = rot_pt(chest_x, chest_y, +sh_w * horz_k + 0.5, 0, torso_a)
    t3 = rot_pt(cx, py, +hip_w * horz_k + 1.0, 1.0, torso_a)
    t4 = rot_pt(cx, py, -hip_w * horz_k - 1.0, 1.0, torso_a)
    d.polygon([t1, t2, t3, t4], fill=shade(tunic, 0.96), outline=shade(tunic, 0.35))
    if "apron" in spec and not back_view:
        ap = hx(spec["apron"])
        d.polygon([rot_pt(chest_x, chest_y, -2.5, 3, torso_a), rot_pt(chest_x, chest_y, 2.5, 3, torso_a),
                   rot_pt(cx, py, 3.0, 5, torso_a), rot_pt(cx, py, -3.0, 5, torso_a)], fill=shade(ap, 0.96), outline=shade(ap, 0.35))
    # Head
    if spec.get("helm"):
        d.ellipse([head_x - head_r, head_y - head_r, head_x + head_r, head_y + head_r], fill=shade(tunic, 1.05), outline=shade(tunic, 0.35))
        if not back_view:
            d.line([(head_x - 3 + fx * 2, head_y), (head_x + 3 + fx * 2, head_y)], fill=(195, 130, 255, 255), width=2)
    else:
        d.ellipse([head_x - head_r, head_y - head_r, head_x + head_r, head_y + head_r], fill=shade(skin, 1.0), outline=shade(skin, 0.4))
        d.pieslice([head_x - head_r - 0.6, head_y - head_r - 0.9, head_x + head_r + 0.6, head_y + head_r * 0.75],
                   0 if back_view else 175, 360 if back_view else 365, fill=shade(hair, 1.0), outline=shade(hair, 0.36))
        if not back_view:
            ex = head_x + fx * 2.2
            ec = hx(spec.get("eye", "#384452"))
            d.rectangle([ex - 2.3, head_y - 0.5, ex - 1.1, head_y + 0.9], fill=shade(ec, 1.0))
            d.rectangle([ex + 1.1, head_y - 0.5, ex + 2.3, head_y + 0.9], fill=shade(ec, 1.0))
            if "beard" in spec:
                bd = hx(spec["beard"])
                d.polygon([(head_x - 3.6, head_y + 2.2), (head_x + 3.6, head_y + 2.2), (head_x + fx, head_y + 6.8)], fill=shade(bd, 0.95), outline=shade(bd, 0.35))
    draw_arm(r_arm, True, 1.0)

    # Crisp motion slash arc on active strike frames (7..9)
    if strike_p > 0:
        base_a = math.atan2(fz, fx)
        span = 1.45 if "heavy" in style else 1.15
        draw_slash_arc(d, chest_x + fx * 3, chest_y + fz * 2, 13.5 if "heavy" in style else 11.0,
                       base_a - span * 0.6, base_a + span * 0.6, arc, width=3 if "heavy" in style else 2)

    return add_pixel_outline(im)


# ---------------------------------------------------------------------------
# 2. Quadruped Wolf Skeletal Pounce & Bite Renderer (all 8 directions, 12 frames)
# ---------------------------------------------------------------------------
def render_wolf_atk(spec: dict, dir8: int, f: int) -> Image.Image:
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fx, fz = DIR_VECS[dir8]
    flip = -1.0 if fx < -0.15 else 1.0
    back_view = fz < -0.35
    fur = hx(spec["fur"]); belly = hx(spec["belly"]); ear = hx(spec["ear"]); eye = hx(spec["eye"]); arc = hx(spec["arc"])

    if f <= 6:  # Crouch & coil hind legs
        u = f / 6.0; k = u * u * (3 - 2 * u)
        lunge = -3.0 * k; body_dy = 3.2 * k; pitch = -0.22 * k * flip; jaw = 0.25 * k
        f_leg_a = -0.55 * k * flip; b_leg_a = 0.65 * k * flip; strike_p = 0.0
    elif f <= 9:  # Explosive pounce & snap bite!
        u = (f - 6) / 3.0; k = 1 - (1 - u) ** 2
        lunge = -3.0 + 9.0 * k; body_dy = 3.2 - 5.2 * math.sin(u * math.pi); pitch = (-0.22 + 0.48 * k) * flip; jaw = 0.85 * math.sin(u * math.pi)
        f_leg_a = (-0.55 + 1.35 * k) * flip; b_leg_a = (0.65 - 1.35 * k) * flip; strike_p = u
    else:
        u = (f - 9) / 2.0
        lunge = 6.0 * (1 - u * 0.7); body_dy = 0.8 * (1 - u); pitch = 0.20 * (1 - u) * flip; jaw = 0.1
        f_leg_a = 0.5 * (1 - u) * flip; b_leg_a = -0.4 * (1 - u) * flip; strike_p = 0.0

    cx = 32.0 + fx * lunge
    cy = 46.0 + body_dy + fz * (lunge * 0.25)
    body_len = 13.0 * max(0.45, abs(fx) * 0.95 + (1 - abs(fx)) * 0.45)
    sh_x, sh_y = rot_pt(cx, cy, +body_len * 0.5 * flip, -1.0, pitch)
    hp_x, hp_y = rot_pt(cx, cy, -body_len * 0.5 * flip, 0.5, pitch)
    hd_x, hd_y = rot_pt(sh_x, sh_y, +5.2 * flip, -4.5, pitch)

    # Tail
    t1 = rot_pt(hp_x, hp_y, -5.5 * flip, -2.5, pitch)
    draw_capsule(d, hp_x, hp_y, t1[0], t1[1], 1.8, fur)

    # Far legs
    def wolf_leg(ox, oy, ang, m=1.0):
        kx, ky = rot_pt(ox, oy, 0, 5.5, ang)
        px, py = rot_pt(kx, ky, 0, 5.5, ang - 0.35 * flip)
        draw_capsule(d, ox, oy, kx, ky, 1.8, tuple(int(c * m) for c in fur))
        draw_capsule(d, kx, ky, px, py, 1.4, tuple(int(c * m) for c in belly))

    wolf_leg(hp_x, hp_y + 1.5, b_leg_a * 0.85, 0.82)
    wolf_leg(sh_x, sh_y + 1.5, f_leg_a * 0.85, 0.82)

    # Spine/ribcage torso
    draw_capsule(d, hp_x, hp_y, sh_x, sh_y, 4.4, fur)
    draw_capsule(d, hp_x, hp_y + 1.8, sh_x, sh_y + 1.8, 2.6, belly, outline=False)

    # Near legs
    wolf_leg(hp_x, hp_y + 1.5, b_leg_a, 1.0)
    wolf_leg(sh_x, sh_y + 1.5, f_leg_a, 1.0)

    # Head + snapping jaws + ears
    d.ellipse([hd_x - 4.8, hd_y - 4.2, hd_x + 4.8, hd_y + 4.2], fill=shade(fur, 1.02), outline=shade(fur, 0.35))
    # Pointed wolf ears
    for es in (-2.2, 2.0):
        d.polygon([(hd_x + es - 1.2, hd_y - 3.2), (hd_x + es, hd_y - 7.0), (hd_x + es + 1.4, hd_y - 3.2)], fill=shade(ear, 1.0), outline=shade(ear, 0.35))
    if not back_view:
        sn_x, sn_y = hd_x + fx * 5.2, hd_y + 0.5 + fz * 1.2
        draw_capsule(d, hd_x + fx * 2, hd_y, sn_x, sn_y - jaw * 1.6, 2.0, fur)
        draw_capsule(d, hd_x + fx * 1.8, hd_y + 1.4, sn_x, sn_y + 1.4 + jaw * 2.2, 1.5, belly)
        # Glowing wolf eye
        d.rectangle([hd_x + fx * 2 - 1.0, hd_y - 1.6, hd_x + fx * 2 + 1.0, hd_y - 0.2], fill=shade(eye, 1.1))

    if strike_p > 0:
        base_a = math.atan2(fz, fx)
        draw_slash_arc(d, hd_x + fx * 4, hd_y + fz * 2, 9.5, base_a - 0.9, base_a + 0.9, arc, width=2)

    return add_pixel_outline(im)


# ---------------------------------------------------------------------------
# 3. Ghost, Slime, Coral Articulated Attack Renderers
# ---------------------------------------------------------------------------
def render_ghost_atk(spec: dict, dir8: int, f: int) -> Image.Image:
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fx, fz = DIR_VECS[dir8]
    flip = -1.0 if fx < -0.15 else 1.0
    robe = hx(spec["robe"]); inner = hx(spec["inner"]); eye = hx(spec["eye"]); arc = hx(spec["arc"])

    if f <= 6:
        u = f / 6.0; k = u * u * (3 - 2 * u)
        lunge = -2.0 * k; arm_a = 1.9 * k * flip; strike_p = 0.0
    elif f <= 9:
        u = (f - 6) / 3.0; k = 1 - (1 - u) ** 2
        lunge = -2.0 + 7.5 * k; arm_a = (1.9 - 3.2 * k) * flip; strike_p = u
    else:
        u = (f - 9) / 2.0
        lunge = 5.5 * (1 - u * 0.7); arm_a = -1.3 * (1 - u * 0.7) * flip; strike_p = 0.0

    cx = 32.0 + fx * lunge
    cy = 37.0 + math.sin(f * 0.6) * 1.4 + fz * (lunge * 0.25)
    # Spectral cloak tail
    pts = [(cx - 6, cy - 4), (cx + 6, cy - 4), (cx + 8 - lunge * 0.5, cy + 16), (cx + 2 - lunge * 0.4, cy + 13), (cx - 4 - lunge * 0.5, cy + 17), (cx - 8 - lunge * 0.4, cy + 13)]
    d.polygon(pts, fill=shade(robe, 0.92, 230), outline=shade(robe, 0.45, 240))
    # Hood & glowing eyes
    d.ellipse([cx - 6.2, cy - 11.5, cx + 6.2, cy + 0.5], fill=shade(robe, 1.05), outline=shade(robe, 0.38))
    if fz >= -0.35:
        d.ellipse([cx - 3.8 + fx * 1.5, cy - 8.5, cx + 3.8 + fx * 1.5, cy - 2.0], fill=(22, 32, 54, 255))
        d.rectangle([cx - 2.2 + fx * 1.8, cy - 6.2, cx - 0.8 + fx * 1.8, cy - 4.8], fill=shade(eye, 1.15))
        d.rectangle([cx + 0.8 + fx * 1.8, cy - 6.2, cx + 2.2 + fx * 1.8, cy - 4.8], fill=shade(eye, 1.15))
    # Articulated spectral claw arms
    for side in (-1, 1):
        sx, sy = cx + side * 4.5, cy - 1.5
        ex, ey = rot_pt(sx, sy, 0, 5.5, arm_a + side * 0.25)
        wx, wy = rot_pt(ex, ey, 0, 5.8, arm_a * 1.15)
        draw_capsule(d, sx, sy, ex, ey, 1.6, robe)
        draw_capsule(d, ex, ey, wx, wy, 1.3, inner)
    if strike_p > 0:
        base_a = math.atan2(fz, fx)
        draw_slash_arc(d, cx + fx * 4, cy + fz * 2, 12.0, base_a - 1.1, base_a + 1.1, arc, width=3)
    return add_pixel_outline(im)


def render_blob_or_coral_atk(spec: dict, dir8: int, f: int) -> Image.Image:
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fx, fz = DIR_VECS[dir8]
    flip = -1.0 if fx < -0.15 else 1.0
    is_coral = spec["rig"] == "coral"
    body = hx(spec["body"]); core = hx(spec["core"]); arc = hx(spec["arc"])

    if f <= 6:
        u = f / 6.0; k = u * u * (3 - 2 * u)
        lunge = -2.2 * k; jump = 0.0; arm_a = 1.8 * k * flip; strike_p = 0.0
    elif f <= 9:
        u = (f - 6) / 3.0; k = 1 - (1 - u) ** 2
        lunge = -2.2 + 8.0 * k; jump = -5.5 * math.sin(u * math.pi); arm_a = (1.8 - 3.0 * k) * flip; strike_p = u
    else:
        u = (f - 9) / 2.0
        lunge = 5.8 * (1 - u * 0.7); jump = 0.0; arm_a = -1.2 * (1 - u * 0.7) * flip; strike_p = 0.0

    cx = 32.0 + fx * lunge
    cy = 48.0 + jump + fz * (lunge * 0.25)
    # Articulated arms/pseudopods
    for side in (-1, 1):
        sx, sy = cx + side * 6.0, cy - 2.0
        ex, ey = rot_pt(sx, sy, 0, 6.2, arm_a + side * 0.35)
        wx, wy = rot_pt(ex, ey, 0, 5.8, arm_a * 1.1)
        draw_capsule(d, sx, sy, ex, ey, 2.2 if is_coral else 1.9, body)
        draw_capsule(d, ex, ey, wx, wy, 1.8 if is_coral else 1.5, hx(spec.get("spike", spec.get("hi", "#ffffff"))))
    # Core body
    d.ellipse([cx - 8.5, cy - 8.5, cx + 8.5, cy + 7.5], fill=shade(body, 1.0), outline=shade(body, 0.35))
    d.ellipse([cx - 4.5, cy - 4.5, cx + 4.5, cy + 3.5], fill=shade(core, 1.0))
    if fz >= -0.35:
        d.rectangle([cx - 3 + fx * 2, cy - 3.5, cx - 1 + fx * 2, cy - 1.5], fill=(255, 250, 220, 255))
        d.rectangle([cx + 1 + fx * 2, cy - 3.5, cx + 3 + fx * 2, cy - 1.5], fill=(255, 250, 220, 255))
    if strike_p > 0:
        base_a = math.atan2(fz, fx)
        draw_slash_arc(d, cx + fx * 4, cy - 2 + fz * 2, 11.5, base_a - 1.0, base_a + 1.0, arc, width=3)
    return add_pixel_outline(im)


def build_one(name: str) -> str:
    spec = ENEMY_SPECS[name]
    rig = spec["rig"]
    sheet = Image.new("RGBA", (12 * 64, 8 * 64), (0, 0, 0, 0))
    for d8 in range(8):
        for f in range(12):
            if rig == "wolf":
                cell = render_wolf_atk(spec, d8, f)
            elif rig == "ghost":
                cell = render_ghost_atk(spec, d8, f)
            elif rig in ("slime", "coral"):
                cell = render_blob_or_coral_atk(spec, d8, f)
            else:
                cell = render_humanoid_atk(spec, d8, f)
            sheet.paste(cell, (f * 64, d8 * 64))
    sheet.save(os.path.join(ATK_DIR, f"{name}.png"), optimize=True)
    return name


if __name__ == "__main__":
    names = sys.argv[1:] or list(ENEMY_SPECS.keys())
    print(f"Building {len(names)} 8-direction skeletal enemy attack sheets...")
    with ProcessPoolExecutor() as ex:
        for done in ex.map(build_one, names):
            print(f"  ✓ anim8/atk/{done}.png")
    print("Done!")
