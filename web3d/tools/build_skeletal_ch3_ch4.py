#!/usr/bin/env python3
"""
True 2D Articulated Skeletal Pixel-Art Renderer for Chapter 3 & Chapter 4 Characters
and Cutscene Skeletal Pose Sheets (ZERO squash/stretch).

Outputs:
  1. 16 bespoke portrait-matched 8-dir sheets (12x16, 64x64) in web3d/public/assets/anim8/:
       Ch3: seraphina, elf_king, elf_king_old, oriel, maelor, faelar
       Ch4: ambrose, halric, lorcan, nessa, garrod, hild, runa, colm, pia, fergus
  2. 32 skeletal cutscene pose sheets (12x6: kneel, lie, collapse, nod, tremble, kneel_nod)
     in web3d/public/assets/anim8/poses/<id>.png (64x64 for NPCs, 128x128 for kael):
       All 16 above + kael + aelion, thrain, farmer, hanna, kid, boy2, grandma, lady,
       porter, walker, maren, guard1, guard2, orc, orc_chief.
"""
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

ASSETS = os.path.join(os.path.dirname(__file__), "../public/assets")
ANIM8 = os.path.join(ASSETS, "anim8")
POSES = os.path.join(ANIM8, "poses")
os.makedirs(POSES, exist_ok=True)


def hx(s: str) -> tuple[int, int, int]:
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))


def shade(c: tuple[int, int, int], m: float) -> tuple[int, int, int, int]:
    return (
        max(0, min(255, int(round(c[0] * m)))),
        max(0, min(255, int(round(c[1] * m)))),
        max(0, min(255, int(round(c[2] * m)))),
        255,
    )


# ---------------------------------------------------------------------------
# Character visual specs — matched 1-to-1 to their portraits!
# ---------------------------------------------------------------------------
SPECS = {
    # --- Chapter 3 ---
    "seraphina": dict(
        skin="#f0c8a8", hair="#c45028", hair_style="elf_braids", eyes="#2c9a68",
        ears="elf", tunic="#3a7c74", trim="#c8d4dc", cloak="#3b6b4c", pants="#423a34",
        boots="#4d3626", shoulder="#7e8890", belt="#6e462a", strap="#7e5030",
        height=34, slim=True,
    ),
    "elf_king": dict(
        skin="#ecd0b8", hair="#e2e6ef", hair_style="long_straight", eyes="#6a90b8",
        ears="elf", crown="#d8e4f5", tunic="#dce2f0", trim="#8ea0c4", cloak="#b8c4de",
        pants="#8b98bc", boots="#687292", robe=True, height=35,
    ),
    "elf_king_old": dict(
        skin="#e6cab4", hair="#f2f4fa", hair_style="long_straight", eyes="#7a98b8",
        ears="elf", crown="#d8e4f5", tunic="#cfd6e6", trim="#7e8eb2", cloak="#a8b4ce",
        pants="#7d88a8", boots="#5e6884", robe=True, height=35,
    ),
    "oriel": dict(
        skin="#f0d4c2", hair="#d0cce0", hair_style="long_wavy", eyes="#7c6c9a",
        ears="elf", tunic="#664878", trim="#d2d0e2", cloak="#4e3460", pants="#563c68",
        boots="#42304e", robe=True, height=34, slim=True,
    ),
    "maelor": dict(
        skin="#e2be9e", hair="#e6e8ec", hair_style="long_straight", beard="#e4e6ea",
        eyes="#587058", ears="elf", tunic="#3a5e42", trim="#c6a654", cloak="#2c4a34",
        pants="#324e38", boots="#3f3224", robe=True, height=34,
    ),
    "faelar": dict(
        skin="#ecc8a6", hair="#d2a452", hair_style="short_shaggy", eyes="#687850",
        ears="elf", tunic="#7c7456", trim="#5e4c36", cloak="#6a5238", pants="#4e4638",
        boots="#443324", strap="#6e4b2e", height=34,
    ),
    # --- Chapter 4 ---
    "ambrose": dict(
        skin="#dfc0a4", hair="#4b423c", hair_style="parted_grey", eyes="#484440",
        tunic="#684448", trim="#e2dac8", cloak="#3e3838", pants="#343236",
        boots="#2c2420", collar="#e2dac8", height=34,
    ),
    "halric": dict(
        skin="#e2c4aa", hair="#c8ccd4", hair_style="receding_neat", beard="#c4c8d0",
        eyes="#546070", tunic="#2e3a4e", trim="#c8a64e", cloak="#3a322e", pants="#262e3c",
        boots="#2a2422", chain="#d4b252", height=35,
    ),
    "lorcan": dict(
        skin="#ecc4a0", hair="#7a4424", hair_style="tousled", eyes="#546840",
        tunic="#6e7c3e", trim="#e2d6b8", cloak="#9e482c", pants="#4a3e30",
        boots="#4e3422", strap="#7e4f2b", height=34,
    ),
    "nessa": dict(
        skin="#eec8aa", hair="#7b3d24", hair_style="bun", eyes="#6e5438",
        tunic="#6e2a34", trim="#e6d8c0", apron="#e4d8c2", pants="#542830",
        boots="#442c22", robe=True, height=33, slim=True,
    ),
    "garrod": dict(
        skin="#dfb490", hair="#3e2c22", hair_style="messy", beard="#3a281e",
        eyes="#443830", tunic="#3a3c44", trim="#6a4a30", apron="#5c3b24",
        pants="#343238", boots="#2e221c", broad=True, height=34,
    ),
    "hild": dict(
        skin="#e6c0a2", hair="#4e443e", hair_style="short_crop", eyes="#5a6878",
        tunic="#8c96a4", trim="#b8c2ce", cloak="#3c5878", shoulder="#9ca6b4",
        pants="#3a4252", boots="#323640", belt="#5a3e28", height=34,
    ),
    "runa": dict(
        skin="#e8cab4", hair="#4a3c36", hair_style="shawl", shawl="#687484",
        eyes="#584c48", tunic="#5a4f48", trim="#766a62", cloak="#687484",
        pants="#46403c", boots="#38302c", robe=True, height=33, slim=True,
    ),
    "colm": dict(
        skin="#ecc8ae", hair="#423024", hair_style="tousled", eyes="#483a30",
        tunic="#6b6e78", trim="#7a5e44", cloak="#7a5e44", pants="#484a52",
        boots="#3e3026", child=True, height=29,
    ),
    "pia": dict(
        skin="#f0ccb0", hair="#6a4228", hair_style="twin_braids", eyes="#5a4230",
        tunic="#c49438", trim="#eee4cf", apron="#eee4cf", pants="#9a7228",
        boots="#563c28", robe=True, child=True, height=29, slim=True,
    ),
    "fergus": dict(
        skin="#dfbda0", hair="#dcdce0", hair_style="thin_elder", beard="#dadce0",
        eyes="#54504c", tunic="#4f3e34", trim="#787880", cloak="#64646c",
        pants="#3c342e", boots="#322822", hunched=True, height=32,
    ),
    # --- Supporting cast (pose sheets only, keeping their existing anim8 walk sheets!) ---
    "kael": dict(
        head=4.4, limb=0.94,
        skin="#dfb490", hair="#4e3424", hair_style="spiky_hero", beard="#4a3020",
        eyes="#5e707a", tunic="#5e4a38", trim="#88909a", cloak="#445436",
        shoulder="#7c828a", pants="#3c3632", boots="#3a281e", strap="#6e4426",
        rift_arm=True, height=34, hi_res=True,
    ),
    "aelion": dict(
        head=4.4, limb=0.94,
        skin="#efd0b4", hair="#d8c88c", hair_style="elf_braids", eyes="#4e8a74",
        ears="elf", tunic="#446848", trim="#96a098", cloak="#3e563a",
        shoulder="#767e82", pants="#3e3a32", boots="#463222", strap="#6a462a", height=34,
    ),
    "thrain": dict(
        head=4.4, limb=0.94,
        skin="#e2b490", hair="#9e4424", hair_style="messy", beard="#a44824",
        eyes="#4c4038", tunic="#566270", trim="#c89e48", shoulder="#7c8692",
        pants="#3e3a38", boots="#443024", broad=True, dwarf=True, height=31,
    ),
    "farmer": dict(head=4.4, limb=0.94, skin="#dfb28c", hair="#c89a4c", hair_style="short_shaggy", tunic="#d8ceb8", trim="#5a4030", pants="#54483c", boots="#4a3424", height=34),
    "hanna": dict(head=4.4, limb=0.94, skin="#ecc4a4", hair="#94502c", hair_style="bun", tunic="#7c7c48", trim="#e4d8b8", apron="#e4d4a8", pants="#c8b488", boots="#4c3424", robe=True, height=33, slim=True),
    "kid": dict(head=4.1, limb=0.94, skin="#edc8ac", hair="#9c5c30", hair_style="tousled", tunic="#50783c", trim="#6a4a2c", pants="#46643a", boots="#5a3e28", child=True, height=29),
    "boy2": dict(head=4.1, limb=0.94, skin="#ecc6a8", hair="#8c8070", hair_style="tousled", tunic="#c08838", trim="#e0c890", pants="#a87434", boots="#4c3828", child=True, height=29),
    "grandma": dict(head=4.4, limb=0.86, skin="#e4bfa4", hair="#dcd8c8", hair_style="shawl", shawl="#d8d0b4", tunic="#7c3c50", trim="#c8a890", pants="#8c6850", boots="#4a3428", robe=True, hunched=True, height=32),
    "lady": dict(head=4.4, limb=0.94, skin="#f0ccb0", hair="#3c2c26", hair_style="bun", tunic="#2c5860", trim="#e4dcd0", apron="#9c6458", pants="#8c5c50", boots="#3a2a24", robe=True, height=33, slim=True),
    "porter": dict(head=4.4, limb=0.94, skin="#dfb28c", hair="#46342a", hair_style="short_crop", tunic="#dcd2bc", trim="#6a4a34", pants="#4c443e", boots="#6a4630", height=34),
    "walker": dict(head=4.4, limb=0.94, skin="#e2ba96", hair="#5c4c30", hair_style="short_shaggy", tunic="#5c4a30", trim="#7c6840", cloak="#544a2c", pants="#4a3c28", boots="#3c2c1c", height=34),
    "maren": dict(head=4.4, limb=0.94, skin="#dfb892", hair="#c8c8c8", hair_style="short_shaggy", beard="#d0d0d0", tunic="#4a3a2e", trim="#b08848", cloak="#8c6434", pants="#463a30", boots="#3c2c20", height=34),
    "guard1": dict(head=4.4, limb=0.94, skin="#e2ba98", hair="#8c9ca4", hair_style="short_crop", tunic="#2c5ca0", trim="#a8b4bc", shoulder="#8c9ca4", pants="#5c6870", boots="#485058", height=34),
    "guard2": dict(head=4.4, limb=0.94, skin="#e2ba98", hair="#98a4ac", hair_style="short_crop", tunic="#78848c", trim="#3c6ca0", shoulder="#98a4ac", pants="#5c6870", boots="#485058", height=34),
    # Chapter 4 side quests (pose sheets only)
    "oldman1": dict(head=4.4, limb=0.94, skin="#dfb28c", hair="#8c8880", hair_style="short_shaggy", beard="#98948c", tunic="#a89a7c", trim="#6a4e34", pants="#6a5638", boots="#3c2c20", height=34),
    "lord": dict(head=4.4, limb=0.94, skin="#dfb28c", hair="#46342a", hair_style="short_crop", beard="#46342a", tunic="#74242c", trim="#a8843c", pants="#3e3028", boots="#33251e", height=34),
    "shopper": dict(head=4.4, limb=0.94, skin="#ecc4a4", hair="#5c3826", hair_style="bun", tunic="#6c2c34", trim="#d8c4a0", apron="#d8c4a0", pants="#5a3438", boots="#3c2820", robe=True, height=33, slim=True),
    "elder_f": dict(head=4.4, limb=0.86, skin="#e4bfa4", hair="#c4c4c8", hair_style="bun", tunic="#70404c", trim="#8c6848", pants="#6a4a34", boots="#3c2c22", robe=True, hunched=True, height=32),
    "pg2": dict(head=4.4, limb=0.94, skin="#dfb492", hair="#8c969e", hair_style="short_crop", tunic="#2c5a6c", trim="#6a4c34", pants="#33434c", boots="#33281f", shoulder="#8c969e", height=34),
    "traitor": dict(head=4.4, limb=0.94, skin="#dfb28c", hair="#4c3626", hair_style="short_shaggy", tunic="#5c4230", trim="#8c7858", strap="#3a2a1e", pants="#463a2e", boots="#33251c", height=34),
    "girl": dict(head=4.1, limb=0.94, skin="#edc8ac", hair="#7c4c2e", hair_style="twin_braids", tunic="#5c88a8", trim="#e0d8c8", pants="#4c6c88", boots="#4c3424", robe=True, child=True, height=29, slim=True),
    "boy": dict(head=4.1, limb=0.9, skin="#e8c4a6", hair="#4a382a", hair_style="tousled", tunic="#7c5234", trim="#cfc0a0", pants="#4a3c34", boots="#4e5230", child=True, height=28),
    "smith": dict(head=4.4, limb=0.98, skin="#e2b894", hair="#7c3c22", hair_style="short_crop", tunic="#d8ccb4", trim="#5a3c28", apron="#7c4c2a", pants="#34383c", boots="#4a3024", height=36),
    "orc": dict(skin="#6e8c42", hair="#262424", hair_style="topknot", eyes="#e85828", tunic="#4e3e34", trim="#7c7a80", shoulder="#585860", pants="#3a322c", boots="#2c2420", orc=True, broad=True, height=35),
    "orc_chief": dict(skin="#6a8a3e", hair="#222020", hair_style="topknot", eyes="#ff5424", tunic="#3e3432", trim="#8c8c96", cloak="#5c5854", shoulder="#64646e", pants="#342c28", boots="#28221e", orc=True, broad=True, height=36),
}

NEW_WALK_SHEETS = [
    "seraphina", "elf_king", "elf_king_old", "oriel", "maelor", "faelar",
    "ambrose", "halric", "lorcan", "nessa", "garrod", "hild", "runa", "colm", "pia", "fergus",
]


# ---------------------------------------------------------------------------
# Low-level crisp pixel-art drawing primitives (with 3-tone shading)
# ---------------------------------------------------------------------------
def draw_capsule(d: ImageDraw.ImageDraw, x0, y0, x1, y1, r, col, outline=True):
    """Draw an articulated bone segment (capsule) with highlight/mid/shadow shading."""
    x0, y0, x1, y1 = float(x0), float(y0), float(x1), float(y1)
    r = max(1.0, float(r))
    if outline:
        dk = shade(col, 0.36)
        d.line([(x0, y0), (x1, y1)], fill=dk, width=int(round(r * 2 + 2)))
        d.ellipse([x0 - r - 0.8, y0 - r - 0.8, x0 + r + 0.8, y0 + r + 0.8], fill=dk)
        d.ellipse([x1 - r - 0.8, y1 - r - 0.8, x1 + r + 0.8, y1 + r + 0.8], fill=dk)
    mid = shade(col, 0.96)
    hi = shade(col, 1.18)
    d.line([(x0, y0), (x1, y1)], fill=mid, width=max(1, int(round(r * 2))))
    d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=mid)
    d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=mid)
    if r >= 1.5:
        d.line([(x0 - 0.5, y0 - 0.5), (x1 - 0.5, y1 - 0.5)], fill=hi, width=max(1, int(round(r * 0.8))))


def draw_poly_shaded(d: ImageDraw.ImageDraw, pts, col, outline_col=None):
    dk = outline_col or shade(col, 0.35)
    d.polygon(pts, fill=shade(col, 0.96), outline=dk)


def add_pixel_outline(im: Image.Image) -> Image.Image:
    """Clean 1px dark outline around non-transparent silhouette."""
    arr = np.array(im)
    a = arr[..., 3] > 128
    h, w = a.shape
    nbr = np.zeros_like(a)
    nbr[1:, :] |= a[:-1, :]
    nbr[:-1, :] |= a[1:, :]
    nbr[:, 1:] |= a[:, :-1]
    nbr[:, :-1] |= a[:, 1:]
    edge = nbr & (~a)
    arr[edge] = [26, 20, 24, 255]
    return Image.fromarray(arr)


# ---------------------------------------------------------------------------
# Hierarchical 2D Skeleton Pose Solver & Renderer
# ---------------------------------------------------------------------------
def rot_pt(ox, oy, dx, dy, ang):
    ca, sa = math.cos(ang), math.sin(ang)
    return (ox + dx * ca - dy * sa, oy + dx * sa + dy * ca)


def render_skeleton_frame(spec: dict, pose: dict, dir8: int, scale: int = 1) -> Image.Image:
    """
    Render a single 64x64 (or 128x128 if scale=2) skeletal frame from joint angles.
    dir8: 0=S, 1=SE, 2=E, 3=NE, 4=N, 5=NW, 6=W, 7=SW
    pose keys:
      hip_dx, hip_dy, torso_ang, head_ang,
      l_hip, l_knee, r_hip, r_knee,
      l_sh, l_el, r_sh, r_el,
      cloak_sway, body_tilt (for lying/collapsing via real spine/hip/leg bones!)
    """
    S = scale
    W = H = 64 * S
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    child = spec.get("child", False)
    dwarf = spec.get("dwarf", False)
    broad = spec.get("broad", False)
    slim = spec.get("slim", False)
    hunched = spec.get("hunched", False)

    # Proportions grounded cleanly at foot_y = 59*S (exact match to existing anim8!)
    foot_y = 59.0 * S
    # head: bán kính đầu đo theo hình đứng của nhân vật, để lúc quỳ đầu không to hơn lúc đứng
    head_r = spec.get("head", 6.2 if not child else 6.0) * S
    k_len = spec.get("limb", 1.0)
    torso_l = (9.2 if not (child or dwarf) else (7.0 if child else 8.2)) * S * k_len
    thigh_l = (5.4 if not (child or dwarf) else (3.6 if child else 4.2)) * S * k_len
    shin_l = (5.4 if not (child or dwarf) else (3.6 if child else 4.2)) * S * k_len
    uarm_l = (4.8 if not child else 3.5) * S * k_len
    farm_l = (4.4 if not child else 3.2) * S * k_len
    shoulder_w = (4.8 if broad else (3.4 if (slim or child) else 4.1)) * S
    hip_w = (3.0 if broad else (2.1 if (slim or child) else 2.5)) * S

    # Direction projection: facing_x in [-1..1] (right=+1), facing_z in [-1..1] (front/S=+1, back/N=-1)
    dir_vecs = [(0, 1), (0.7, 0.7), (1, 0), (0.7, -0.7), (0, -1), (-0.7, -0.7), (-1, 0), (-0.7, 0.7)]
    fx, fz = dir_vecs[dir8]
    side_view = abs(fx) > 0.85
    back_view = fz < -0.35
    flip = -1.0 if fx < -0.15 else 1.0  # profile direction for side/3/4 poses

    # Base pelvis position
    cx = 32.0 * S + pose.get("hip_dx", 0.0) * S
    base_pelvis_y = foot_y - (thigh_l + shin_l)
    py = base_pelvis_y + pose.get("hip_dy", 0.0) * S

    torso_ang = pose.get("torso_ang", 0.0) + (0.14 * flip if hunched else 0.0)
    head_ang = pose.get("head_ang", 0.0)
    # Spine -> chest -> neck -> head
    chest_x, chest_y = rot_pt(cx, py, 0, -torso_l, torso_ang)
    neck_x, neck_y = rot_pt(chest_x, chest_y, 0, -1.8 * S, torso_ang + head_ang * 0.4)
    head_x, head_y = rot_pt(neck_x, neck_y, 0, -head_r * 0.82, torso_ang + head_ang)

    # Hip & shoulder offsets foreshortened by viewing angle
    horz_k = max(0.28, abs(fz) * 0.92 + (1 - abs(fz)) * 0.28)
    l_hip_x, l_hip_y = rot_pt(cx, py, -hip_w * horz_k, 0, torso_ang)
    r_hip_x, r_hip_y = rot_pt(cx, py, +hip_w * horz_k, 0, torso_ang)
    l_sh_x, l_sh_y = rot_pt(chest_x, chest_y, -shoulder_w * horz_k, 0.8 * S, torso_ang)
    r_sh_x, r_sh_y = rot_pt(chest_x, chest_y, +shoulder_w * horz_k, 0.8 * S, torso_ang)

    # Compute leg joints
    def leg_chain(hx0, hy0, a_hip, a_knee):
        kx, ky = rot_pt(hx0, hy0, 0, thigh_l, a_hip)
        ax, ay = rot_pt(kx, ky, 0, shin_l, a_hip + a_knee)
        return (hx0, hy0), (kx, ky), (ax, ay)

    l_leg = leg_chain(l_hip_x, l_hip_y, pose.get("l_hip", 0.0), pose.get("l_knee", 0.0))
    r_leg = leg_chain(r_hip_x, r_hip_y, pose.get("r_hip", 0.0), pose.get("r_knee", 0.0))

    # Compute arm joints
    def arm_chain(sx0, sy0, a_sh, a_el):
        ex, ey = rot_pt(sx0, sy0, 0, uarm_l, a_sh)
        wx, wy = rot_pt(ex, ey, 0, farm_l, a_sh + a_el)
        return (sx0, sy0), (ex, ey), (wx, wy)

    l_arm = arm_chain(l_sh_x, l_sh_y, pose.get("l_sh", 0.0), pose.get("l_el", 0.0))
    r_arm = arm_chain(r_sh_x, r_sh_y, pose.get("r_sh", 0.0), pose.get("r_el", 0.0))

    # Colors
    skin = hx(spec["skin"])
    hair = hx(spec["hair"])
    tunic = hx(spec["tunic"])
    trim = hx(spec.get("trim", "#cccccc"))
    cloak = hx(spec["cloak"]) if "cloak" in spec else None
    pants = hx(spec.get("pants", "#3d3a3a"))
    boots = hx(spec.get("boots", "#3a2a20"))
    eyes = hx(spec.get("eyes", "#384858"))

    # Determine far vs near limbs for side/3/4 depth sorting
    left_is_far = fx > 0.15
    far_leg, near_leg = (l_leg, r_leg) if left_is_far else (r_leg, l_leg)
    far_arm, near_arm = (l_arm, r_arm) if left_is_far else (r_arm, l_arm)
    far_is_left = left_is_far

    def draw_leg_bones(chain, dark_m=1.0):
        (hx0, hy0), (kx, ky), (ax, ay) = chain
        pc = tuple(int(c * dark_m) for c in pants)
        bc = tuple(int(c * dark_m) for c in boots)
        draw_capsule(d, hx0, hy0, kx, ky, (2.1 if broad else 1.7) * S, pc)
        draw_capsule(d, kx, ky, ax, ay, (1.8 if broad else 1.5) * S, bc)
        # Boot foot pad
        fx_off = (1.6 * flip if side_view else 0.7 * fx) * S
        draw_capsule(d, ax, ay, ax + fx_off, ay + 0.4 * S, 1.45 * S, bc)

    def draw_arm_bones(chain, is_left, dark_m=1.0):
        (sx0, sy0), (ex, ey), (wx, wy) = chain
        ac = tuple(int(c * dark_m) for c in tunic)
        hc = hx("#b068f0") if (spec.get("rift_arm") and is_left) else tuple(int(c * dark_m) for c in skin)
        draw_capsule(d, sx0, sy0, ex, ey, (1.8 if broad else 1.45) * S, ac)
        draw_capsule(d, ex, ey, wx, wy, (1.5 if broad else 1.25) * S, hc if spec.get("rift_arm") and is_left else ac)
        d.ellipse([wx - 1.3 * S, wy - 1.3 * S, wx + 1.3 * S, wy + 1.3 * S], fill=shade(hc, 1.0), outline=shade(hc, 0.4))
        if "shoulder" in spec:
            sc = hx(spec["shoulder"])
            d.ellipse([sx0 - 2.2 * S, sy0 - 1.9 * S, sx0 + 2.2 * S, sy0 + 1.7 * S], fill=shade(sc, 1.0), outline=shade(sc, 0.35))

    def draw_cloak_back():
        if not cloak:
            return
        sway = pose.get("cloak_sway", 0.0) * S
        c_top_l = rot_pt(chest_x, chest_y, -shoulder_w * horz_k - 1.2 * S, -0.5 * S, torso_ang)
        c_top_r = rot_pt(chest_x, chest_y, +shoulder_w * horz_k + 1.2 * S, -0.5 * S, torso_ang)
        hem_len = torso_l + thigh_l * 1.15
        c_bot_l = rot_pt(chest_x, chest_y, -shoulder_w * horz_k - 2.4 * S + sway, hem_len, torso_ang * 0.65)
        c_bot_r = rot_pt(chest_x, chest_y, +shoulder_w * horz_k + 2.4 * S + sway, hem_len, torso_ang * 0.65)
        draw_poly_shaded(d, [c_top_l, c_top_r, c_bot_r, c_bot_l], cloak)

    def draw_torso_and_robe():
        w_top = (shoulder_w * horz_k + 0.6 * S)
        w_bot = (hip_w * horz_k + 1.0 * S)
        p_tl = rot_pt(chest_x, chest_y, -w_top, 0, torso_ang)
        p_tr = rot_pt(chest_x, chest_y, +w_top, 0, torso_ang)
        p_br = rot_pt(cx, py, +w_bot, 1.0 * S, torso_ang)
        p_bl = rot_pt(cx, py, -w_bot, 1.0 * S, torso_ang)
        draw_poly_shaded(d, [p_tl, p_tr, p_br, p_bl], tunic)
        # Center trim / collar / mayor chain / apron / strap
        if not back_view:
            m_top = rot_pt(chest_x, chest_y, fx * 1.2 * S, 0.8 * S, torso_ang)
            m_bot = rot_pt(cx, py, fx * 1.2 * S, 0.8 * S, torso_ang)
            d.line([m_top, m_bot], fill=shade(trim, 1.0), width=max(1, int(round(1.5 * S))))
            if "collar" in spec:
                cc = hx(spec["collar"])
                d.polygon([rot_pt(chest_x, chest_y, -2.2 * S, 0, torso_ang),
                           rot_pt(chest_x, chest_y, +2.2 * S, 0, torso_ang),
                           rot_pt(chest_x, chest_y, 0, 2.8 * S, torso_ang)], fill=shade(cc, 1.0))
            if "chain" in spec:
                ch = hx(spec["chain"])
                d.line([rot_pt(chest_x, chest_y, -2.6 * S, 1.0 * S, torso_ang),
                        rot_pt(chest_x, chest_y, 0, 4.2 * S, torso_ang),
                        rot_pt(chest_x, chest_y, +2.6 * S, 1.0 * S, torso_ang)], fill=shade(ch, 1.05), width=max(1, int(round(1.3 * S))))
            if "strap" in spec:
                st = hx(spec["strap"])
                d.line([p_tl, p_br], fill=shade(st, 0.95), width=max(1, int(round(1.4 * S))))
            if "apron" in spec:
                ap = hx(spec["apron"])
                a1 = rot_pt(chest_x, chest_y, -w_bot * 0.8, 3.0 * S, torso_ang)
                a2 = rot_pt(chest_x, chest_y, +w_bot * 0.8, 3.0 * S, torso_ang)
                a3 = rot_pt(cx, py, +w_bot * 0.95, 5.2 * S, torso_ang * 0.6)
                a4 = rot_pt(cx, py, -w_bot * 0.95, 5.2 * S, torso_ang * 0.6)
                draw_poly_shaded(d, [a1, a2, a3, a4], ap)
        # Belt
        if "belt" in spec:
            bt = hx(spec["belt"])
            d.line([p_bl, p_br], fill=shade(bt, 0.9), width=max(1, int(round(1.8 * S))))
        # Robe / skirt hem covering thighs naturally (follows leg swing!)
        if spec.get("robe"):
            leg_mid_ang = (pose.get("l_hip", 0.0) + pose.get("r_hip", 0.0)) * 0.5
            skirt_l = thigh_l + shin_l * 0.72
            s1 = p_bl
            s2 = p_br
            s3 = rot_pt(cx, py, +w_bot + 1.8 * S, skirt_l, leg_mid_ang * 0.7 + torso_ang * 0.25)
            s4 = rot_pt(cx, py, -w_bot - 1.8 * S, skirt_l, leg_mid_ang * 0.7 + torso_ang * 0.25)
            draw_poly_shaded(d, [s1, s2, s3, s4], tunic)
            d.line([s4, s3], fill=shade(trim, 0.95), width=max(1, int(round(1.2 * S))))

    def draw_head():
        hr = head_r
        # Neck
        draw_capsule(d, chest_x, chest_y, neck_x, neck_y, 1.6 * S, skin, outline=False)
        # Back hair layer (long styles)
        hs = spec.get("hair_style", "short_shaggy")
        if hs in ("long_straight", "long_wavy", "elf_braids", "twin_braids", "shawl"):
            hc_back = hx(spec["shawl"]) if hs == "shawl" else hair
            hl = (hr * 2.15 if hs in ("long_straight", "long_wavy") else hr * 1.7)
            p1 = rot_pt(head_x, head_y, -hr * 0.95, -hr * 0.2, torso_ang + head_ang)
            p2 = rot_pt(head_x, head_y, +hr * 0.95, -hr * 0.2, torso_ang + head_ang)
            p3 = rot_pt(head_x, head_y, +hr * 1.05, hl, torso_ang * 0.5)
            p4 = rot_pt(head_x, head_y, -hr * 1.05, hl, torso_ang * 0.5)
            draw_poly_shaded(d, [p1, p2, p3, p4], hc_back)

        # Face / cranium sphere
        d.ellipse([head_x - hr, head_y - hr, head_x + hr, head_y + hr], fill=shade(skin, 1.0), outline=shade(skin, 0.4))
        # Subtle cheek warm highlight
        d.ellipse([head_x - hr * 0.65, head_y - hr * 0.55, head_x + hr * 0.35, head_y + hr * 0.35], fill=shade(skin, 1.08))

        # Elf pointed ears
        if spec.get("ears") == "elf":
            for side_s in (-1, 1):
                if side_view and side_s == flip:
                    continue
                e0 = rot_pt(head_x, head_y, side_s * hr * 0.85, 0.2 * S, torso_ang + head_ang)
                e1 = rot_pt(head_x, head_y, side_s * (hr + 3.4 * S), -1.6 * S, torso_ang + head_ang)
                e2 = rot_pt(head_x, head_y, side_s * hr * 0.85, 1.8 * S, torso_ang + head_ang)
                draw_poly_shaded(d, [e0, e1, e2], skin)

        # Face features (eyes, mouth, beard, orc tusks) when not facing away
        if not back_view:
            ex_off = fx * hr * 0.36
            ey = head_y + 0.6 * S
            if side_view:
                eye_xs = [head_x + fx * hr * 0.48]
            else:
                eye_xs = [head_x + ex_off - 2.1 * S, head_x + ex_off + 2.1 * S]
            for ex in eye_xs:
                d.rectangle([ex - 0.8 * S, ey - 0.9 * S, ex + 0.8 * S, ey + 0.9 * S], fill=shade(eyes, 1.0))
                d.point((ex - 0.3 * S, ey - 0.4 * S), fill=(255, 255, 255, 255))
            # Beard
            if "beard" in spec:
                bd = hx(spec["beard"])
                b_len = (5.2 if spec.get("dwarf") else 3.4) * S
                b1 = rot_pt(head_x, head_y, -hr * 0.65 + ex_off * 0.5, hr * 0.35, torso_ang + head_ang)
                b2 = rot_pt(head_x, head_y, +hr * 0.65 + ex_off * 0.5, hr * 0.35, torso_ang + head_ang)
                b3 = rot_pt(head_x, head_y, ex_off * 0.7, hr * 0.55 + b_len, torso_ang + head_ang)
                draw_poly_shaded(d, [b1, b2, b3], bd)
            # Orc tusks
            if spec.get("orc"):
                for tx in (-1.8 * S, 1.6 * S):
                    t_h = 2.0 * S if tx < 0 else 1.1 * S  # right tusk broken!
                    d.polygon([(head_x + ex_off + tx - 0.7 * S, head_y + 3.2 * S),
                               (head_x + ex_off + tx + 0.7 * S, head_y + 3.2 * S),
                               (head_x + ex_off + tx, head_y + 3.2 * S - t_h)], fill=(235, 224, 188, 255))

        # Hair cap / bangs / braids / shawl
        if hs == "shawl":
            sh = hx(spec["shawl"])
            d.pieslice([head_x - hr - 0.8 * S, head_y - hr - 0.8 * S, head_x + hr + 0.8 * S, head_y + hr + 0.8 * S],
                       175, 365, fill=shade(sh, 1.0), outline=shade(sh, 0.35))
        else:
            ang_deg = math.degrees(torso_ang + head_ang)
            cap_start = int(175 + ang_deg) if not back_view else 0
            cap_end = int(365 + ang_deg) if not back_view else 360
            d.pieslice([head_x - hr - 0.7 * S, head_y - hr - 1.1 * S, head_x + hr + 0.7 * S, head_y + hr * 0.85],
                       cap_start, cap_end, fill=shade(hair, 1.0), outline=shade(hair, 0.38))
            if not back_view:
                # Organic forehead bangs / side locks
                for bx_o, bh_o in ((-0.55, 0.32), (-0.1, 0.22), (0.35, 0.28), (0.68, 0.36)):
                    p0 = rot_pt(head_x, head_y, bx_o * hr - 0.8 * S, -hr * 0.38, torso_ang + head_ang)
                    p1 = rot_pt(head_x, head_y, bx_o * hr + 0.8 * S, -hr * 0.38, torso_ang + head_ang)
                    p2 = rot_pt(head_x, head_y, bx_o * hr + 0.1 * S, -hr * (0.38 - bh_o), torso_ang + head_ang)
                    d.polygon([p0, p1, p2], fill=shade(hair, 1.04))
            if back_view:
                d.ellipse([head_x - hr - 0.4 * S, head_y - hr - 0.6 * S, head_x + hr + 0.4 * S, head_y + hr * 0.9],
                          fill=shade(hair, 0.94), outline=shade(hair, 0.36))
            if hs in ("elf_braids", "twin_braids") and not back_view:
                for bs in (-1, 1):
                    b0 = rot_pt(head_x, head_y, bs * hr * 0.72, 1.0 * S, torso_ang + head_ang)
                    b1 = rot_pt(head_x, head_y, bs * hr * 0.76, hr * 1.55, torso_ang * 0.7)
                    draw_capsule(d, b0[0], b0[1], b1[0], b1[1], 1.15 * S, hair)
            elif hs == "bun":
                b0 = rot_pt(head_x, head_y, -fx * hr * 0.55, -hr * 0.95, torso_ang + head_ang)
                d.ellipse([b0[0] - 2.5 * S, b0[1] - 2.2 * S, b0[0] + 2.5 * S, b0[1] + 2.2 * S],
                          fill=shade(hair, 0.95), outline=shade(hair, 0.38))
            elif hs == "topknot":
                b0 = rot_pt(head_x, head_y, 0, -hr * 1.15, torso_ang + head_ang)
                d.ellipse([b0[0] - 2.4 * S, b0[1] - 2.4 * S, b0[0] + 2.4 * S, b0[1] + 1.8 * S],
                          fill=shade(hair, 0.95), outline=shade(hair, 0.35))
        # Silver-leaf crown for King Caelor
        if "crown" in spec:
            cr = hx(spec["crown"])
            c0 = rot_pt(head_x, head_y, -hr * 0.85, -hr * 0.55, torso_ang + head_ang)
            c1 = rot_pt(head_x, head_y, +hr * 0.85, -hr * 0.55, torso_ang + head_ang)
            cm = rot_pt(head_x, head_y, 0, -hr * 0.55 - 3.0 * S, torso_ang + head_ang)
            cl = rot_pt(head_x, head_y, -1.6 * S, -hr * 0.55, torso_ang + head_ang)
            crp = rot_pt(head_x, head_y, +1.6 * S, -hr * 0.55, torso_ang + head_ang)
            d.line([c0, c1], fill=shade(cr, 1.05), width=max(1, int(round(1.5 * S))))
            d.polygon([cl, cm, crp], fill=shade(cr, 1.15), outline=shade(cr, 0.4))

    # --- Depth-ordered skeletal assembly ---
    if back_view:
        draw_arm_bones(far_arm, far_is_left, 0.84)
        draw_arm_bones(near_arm, not far_is_left, 0.94)
        draw_leg_bones(far_leg, 0.85)
        draw_leg_bones(near_leg, 1.0)
        draw_torso_and_robe()
        draw_cloak_back()
        draw_head()
    else:
        draw_cloak_back()
        draw_arm_bones(far_arm, far_is_left, 0.84)
        draw_leg_bones(far_leg, 0.85)
        draw_leg_bones(near_leg, 1.0)
        draw_torso_and_robe()
        draw_head()
        draw_arm_bones(near_arm, not far_is_left, 1.0)

    return add_pixel_outline(im)


# ---------------------------------------------------------------------------
# Animation Keyframe Generators (100% Skeletal Joint Angles — ZERO Scaling!)
# ---------------------------------------------------------------------------
def idle_pose(f: int, n: int, dir8: int) -> dict:
    u = 2 * math.pi * f / n
    b = math.sin(u)
    return dict(
        hip_dy=0.35 * b,
        torso_ang=0.02 * b,
        head_ang=-0.03 * b,
        l_sh=0.08 + 0.05 * b, l_el=-0.12,
        r_sh=-0.08 - 0.05 * b, r_el=0.12,
        cloak_sway=0.5 * math.sin(u + 0.8),
    )


def walk_pose(f: int, n: int, dir8: int) -> dict:
    u = 2 * math.pi * f / n
    s = math.sin(u)
    c = math.cos(u)
    # Profile stride amplitude larger in E/W/diagonals, vertical knee lift in N/S
    is_ns = dir8 in (0, 4)
    amp = 0.24 if is_ns else 0.52
    l_hip = s * amp
    r_hip = -s * amp
    l_knee = max(0.0, -c) * (0.45 if not is_ns else 0.30)
    r_knee = max(0.0, c) * (0.45 if not is_ns else 0.30)
    # Natural opposite arm swing
    a_amp = 0.18 if is_ns else 0.42
    return dict(
        hip_dy=-abs(s) * 1.15,
        torso_ang=0.06 * (1 if dir8 in (1, 2, 3) else -1 if dir8 in (5, 6, 7) else 0),
        head_ang=-0.04 * abs(s),
        l_hip=l_hip, l_knee=l_knee,
        r_hip=r_hip, r_knee=r_knee,
        l_sh=-s * a_amp, l_el=-0.22 - max(0, s) * 0.18,
        r_sh=s * a_amp, r_el=-0.22 - max(0, -s) * 0.18,
        cloak_sway=-1.2 * s,
    )


def cutscene_pose(row: int, f: int, n: int) -> tuple[dict, int]:
    """
    6 skeletal cutscene rows (rendered in crisp 3/4 right-facing dir8=1; Actor flips horizontally for left):
      0: kneel     (0..4 smooth descend to one knee, 5..11 gentle kneeling breathing)
      1: lie       (true horizontal lying-down skeletal pose on ground, 0..11 gentle rib breathing)
      2: collapse  (0..3 stagger, 4..7 knee buckle, 8..11 collapse horizontally onto ground)
      3: nod       (0..11 head & neck bow forward around neck joint, torso/legs upright)
      4: tremble   (0..11 hunched shoulders, hand to chest, shivering upper body)
      5: kneel_nod (0..11 kneeling pose with deep respectful head/torso bow)
    """
    t = f / max(1, n - 1)
    u = 2 * math.pi * f / n

    if row == 0:  # KNEEL
        k = min(1.0, f / 4.0)
        k = k * k * (3 - 2 * k)
        br = math.sin(2 * math.pi * max(0, f - 4) / 7.0) * 0.04 if f >= 4 else 0.0
        return dict(
            hip_dy=5.6 * k + br * 4,
            torso_ang=0.22 * k + br,
            head_ang=0.24 * k + br * 0.8,
            l_hip=-1.05 * k, l_knee=1.25 * k,   # front knee bent upright
            r_hip=0.55 * k, r_knee=1.15 * k,    # back knee resting on ground
            l_sh=-0.52 * k, l_el=-0.45 * k,     # hand resting on knee
            r_sh=0.28 * k, r_el=-0.65 * k,
            cloak_sway=1.2 * k,
        ), 1

    if row == 1:  # LIE (true horizontal skeletal pose: head left, legs extended right, gentle rib breathing)
        br = math.sin(u) * 0.035
        return dict(
            hip_dx=1.0,
            hip_dy=7.8,
            torso_ang=-1.48 + br,
            head_ang=0.14 - br * 0.4,
            l_hip=-1.46, l_knee=0.26,
            r_hip=-1.34, r_knee=0.38,
            l_sh=-1.32 + br, l_el=-0.38,
            r_sh=-1.58 - br, r_el=0.28,
            cloak_sway=-0.8,
        ), 2

    if row == 2:  # COLLAPSE (stagger -> buckle -> fall horizontally)
        if f <= 3:
            k = f / 3.0
            return dict(
                hip_dx=-1.2 * math.sin(k * math.pi),
                hip_dy=1.2 * k,
                torso_ang=-0.22 * math.sin(k * math.pi * 1.5),
                head_ang=0.18 * k,
                l_hip=-0.25 * k, l_knee=0.35 * k,
                r_hip=0.20 * k, r_knee=0.25 * k,
                l_sh=-0.65 * k, l_el=-0.5 * k,
                r_sh=0.55 * k, r_el=-0.4 * k,
            ), 2
        elif f <= 6:
            k = (f - 3) / 3.0
            return dict(
                hip_dx=0.3 * k,
                hip_dy=1.2 + 4.4 * k,
                torso_ang=-0.38 * k,
                head_ang=0.26,
                l_hip=-0.95 * k, l_knee=1.20 * k,
                r_hip=0.45 * k, r_knee=1.05 * k,
                l_sh=-0.85, l_el=-0.35,
                r_sh=0.45, r_el=-0.55,
            ), 2
        else:
            k = (f - 6) / 5.0
            k = k * k
            return dict(
                hip_dx=0.3 + 0.7 * k,
                hip_dy=5.6 + 2.2 * k,
                torso_ang=-0.38 + (-1.48 + 0.38) * k,
                head_ang=0.26 + (0.14 - 0.26) * k,
                l_hip=-0.95 + (-1.46 + 0.95) * k, l_knee=1.20 + (0.26 - 1.20) * k,
                r_hip=0.45 + (-1.34 - 0.45) * k, r_knee=1.05 + (0.38 - 1.05) * k,
                l_sh=-0.85 + (-1.32 + 0.85) * k, l_el=-0.38,
                r_sh=0.45 + (-1.58 - 0.45) * k, r_el=-0.55 + 0.83 * k,
            ), 2

    if row == 3:  # NOD (clean head & neck bow)
        k = math.sin(t * math.pi)
        return dict(
            hip_dy=0.4 * k,
            torso_ang=0.14 * k,
            head_ang=0.42 * k,
            l_sh=0.10 + 0.14 * k, l_el=-0.20 - 0.18 * k,
            r_sh=-0.10 + 0.12 * k, r_el=-0.20,
        ), 1

    if row == 4:  # TREMBLE (hunched, hand on chest, skeletal shiver)
        sh = math.sin(u * 3.0) * 0.09
        return dict(
            hip_dx=0.45 * math.sin(u * 3.0),
            hip_dy=1.1,
            torso_ang=0.22 + sh,
            head_ang=0.26 - sh * 0.8,
            l_hip=-0.16, l_knee=0.26,
            r_hip=0.14, r_knee=0.22,
            l_sh=-0.48 + sh, l_el=-1.05,
            r_sh=-0.28 - sh, r_el=-0.92,
            cloak_sway=0.8 * math.sin(u * 3.0),
        ), 1

    # row == 5: KNEEL_NOD
    k = math.sin(t * math.pi)
    return dict(
        hip_dy=5.6 + 0.4 * k,
        torso_ang=0.22 + 0.24 * k,
        head_ang=0.24 + 0.42 * k,
        l_hip=-1.05, l_knee=1.25,
        r_hip=0.55, r_knee=1.15,
        l_sh=-0.52 - 0.15 * k, l_el=-0.45 - 0.2 * k,
        r_sh=0.28, r_el=-0.65,
        cloak_sway=1.2 + 0.4 * k,
    ), 1


def build_character_worker(name: str) -> str:
    spec = SPECS[name]
    scale = 2 if spec.get("hi_res") else 1
    C = 64 * scale

    # 1. If in NEW_WALK_SHEETS, render full 12x16 8-dir idle + walk sheet
    if name in NEW_WALK_SHEETS:
        sheet = Image.new("RGBA", (12 * C, 16 * C), (0, 0, 0, 0))
        for d8 in range(8):
            for f in range(12):
                cell_i = render_skeleton_frame(spec, idle_pose(f, 12, d8), d8, scale)
                sheet.paste(cell_i, (f * C, d8 * C))
                cell_w = render_skeleton_frame(spec, walk_pose(f, 12, d8), d8, scale)
                sheet.paste(cell_w, (f * C, (8 + d8) * C))
        sheet.save(os.path.join(ANIM8, f"{name}.png"), optimize=True)

    # 2. Always render 12x6 skeletal cutscene pose sheet
    psheet = Image.new("RGBA", (12 * C, 6 * C), (0, 0, 0, 0))
    for row in range(6):
        for f in range(12):
            p, d8 = cutscene_pose(row, f, 12)
            cell = render_skeleton_frame(spec, p, d8, scale)
            psheet.paste(cell, (f * C, row * C))
    psheet.save(os.path.join(POSES, f"{name}.png"), optimize=True)
    return name


if __name__ == "__main__":
    names = sys.argv[1:] or list(SPECS.keys())
    print(f"Building {len(NEW_WALK_SHEETS)} bespoke 8-dir sheets + {len(names)} skeletal pose sheets...")
    with ProcessPoolExecutor() as ex:
        for done in ex.map(build_character_worker, names):
            tag = "walk+poses" if done in NEW_WALK_SHEETS else "poses"
            print(f"  ✓ {done:14s} ({tag})")
    print("All skeletal sheets built!")
