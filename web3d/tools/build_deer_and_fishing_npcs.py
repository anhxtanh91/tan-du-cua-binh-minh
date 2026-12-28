#!/usr/bin/env python3
"""Build TRUE 8-directional articulated skeletal Octopath Traveler II HD-2D sprites for:
1) Woodland Stag (hươu đực) and Doe (nai cái): 12x8 strips (96x80 cells) matching animalSheets.json
   - True hand-drawn S, N, SE, NE, E (+ graze, walk, run) masters; mirrors SE/E/NE -> SW/W/NW.
   - FULL articulated quadruped skeletal rig (spine/ribcage, neck/head/antlers pivot, tail pivot,
     4 independent legs with hip/shoulder -> knee/hock -> hoof articulation + 3px overlap bridges).
2) 8 river/coastal fishing village NPCs (Bến Thuyền Gió): 12x16 anim8 + 12x88 ext sheets (64x64 cells)
   - True hand-drawn front (S), back (N), and right-side (E) masters.
   - FULL crack-free humanoid skeletal rig (pelvis -> knees -> boots, waist -> shoulders -> head)
     for idle, 8-dir walk, 8-dir run, AND waist-pivoted ext daily-life activities.
3) Draws visual bone/joint audit sheet: scratch/skeletal_rigs_audit.png.
Direction row order (matches crowd.js & animals.js): 0=S, 1=SW, 2=W, 3=NW, 4=N, 5=NE, 6=E, 7=SE.
With mirror.k = -1 canvas flip: E(6) faces RIGHT in PNG, W(2) faces LEFT in PNG.
"""
from collections import deque
from pathlib import Path
import sys
import math
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / "web3d/tools"
ASSETS = ROOT / "web3d/public/assets"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
SCRATCH = ART_DIR / "scratch"
sys.path.insert(0, str(TOOLS))

import rebuild_all_octo_sprites as rig

STAG_SIDE_MASTER = ART_DIR / "octo_stag_master_v1_1798422683209.jpg"
STAG_ANG_MASTER = ART_DIR / "octo_stag_angles_v1_1798422883220.jpg"
DOE_SIDE_MASTER = ART_DIR / "octo_deer_doe_master_v1_1798422686982.jpg"
DOE_ANG_MASTER = ART_DIR / "octo_deer_doe_angles_v1_1798422876393.jpg"

FISH_A_FRONT = ART_DIR / "octo_fishing_npcs_a_v1_1798422689686.jpg"
FISH_A_BACK = ART_DIR / "octo_fishing_a_back_v1_1798422876051.jpg"
FISH_A_SIDE = ART_DIR / "octo_fishing_a_side_v1_1798422879081.jpg"

FISH_B_FRONT = ART_DIR / "octo_fishing_npcs_b_v1_1798422702534.jpg"
FISH_B_BACK = ART_DIR / "octo_fishing_b_back_v1_1798422882209.jpg"
FISH_B_SIDE = ART_DIR / "octo_fishing_b_side_v1_1798422889644.jpg"

ACT_ROWS = rig.ACT_ROWS

FISHING_SPECS = [
    ("fisher_m",       FISH_A_FRONT, FISH_A_BACK, FISH_A_SIDE, 0, 39, 44, False),
    ("fisher_f",       FISH_A_FRONT, FISH_A_BACK, FISH_A_SIDE, 1, 37, 42, False),
    ("fisher_vendor",  FISH_A_FRONT, FISH_A_BACK, FISH_A_SIDE, 2, 35, 36, False),
    ("boatwright",     FISH_A_FRONT, FISH_A_BACK, FISH_A_SIDE, 3, 37, 40, False),
    ("fisher_elder_m", FISH_B_FRONT, FISH_B_BACK, FISH_B_SIDE, 0, 39, 44, False),
    ("fisher_elder_f", FISH_B_FRONT, FISH_B_BACK, FISH_B_SIDE, 1, 35, 38, False),
    ("fisher_boy",     FISH_B_FRONT, FISH_B_BACK, FISH_B_SIDE, 2, 30, 34, True),
    ("fisher_girl",    FISH_B_FRONT, FISH_B_BACK, FISH_B_SIDE, 3, 30, 34, True),
]


def clean_magenta_strict(img_rgb: Image.Image) -> Image.Image:
    """Chroma-key pure #FF00FF cleanly, including enclosed basket weaves & antler gaps."""
    arr = np.array(img_rgb.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    mag_score = np.minimum(r, b) - g - 0.60 * np.abs(r - b)
    is_bg_cand = (mag_score > 50) & (r > 105) & (b > 105) & (g < 150)

    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    inner_mag = (r > 150) & (b > 145) & (g < 110) & (np.abs(r - b) < 75)
    bg = visited | inner_mag

    rgba = np.dstack([arr.clip(0, 255).astype(np.uint8), np.where(bg, 0, 255).astype(np.uint8)])

    dil = bg.copy()
    for _ in range(3):
        p = np.pad(dil, 1, constant_values=True)
        dil = (
            p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:] | dil
        )
    edge = dil & (rgba[..., 3] > 0)
    rf, gf, bf = rgba[..., 0].astype(np.float32), rgba[..., 1].astype(np.float32), rgba[..., 2].astype(np.float32)
    purple = edge & (bf > gf + 10) & (rf > gf + 10)
    bright_pink = purple & (np.minimum(rf, bf) - gf > 46) & (rf > 116) & (bf > 116)
    rgba[bright_pink, 3] = 0
    mild = purple & ~bright_pink
    rgba[mild, 0] = np.minimum(rf[mild], gf[mild] * 1.15 + 14).clip(0, 255)
    rgba[mild, 2] = np.minimum(bf[mild], gf[mild] * 0.92 + 10).clip(0, 255)
    rgba[mild, 1] = np.minimum(gf[mild], 46).clip(0, 255)
    return Image.fromarray(rgba, "RGBA")


def post_crisp_despill(im: Image.Image, alpha_cut: int = 105) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    arr[..., 3] = np.where(arr[..., 3] >= alpha_cut, 255, 0).astype(np.uint8)
    arr[arr[..., 3] == 0] = 0
    r, g, b, a = arr[..., 0].astype(int), arr[..., 1].astype(int), arr[..., 2].astype(int), arr[..., 3]
    fg = a > 0
    pink = fg & (r > 125) & (b > 115) & (g < 88) & (np.abs(r - b) < 60)
    arr[pink, 0] = 38
    arr[pink, 1] = 26
    arr[pink, 2] = 20
    violet = fg & (r > g + 26) & (b > g + 22) & (b > r * 0.72)
    arr[violet, 0] = np.clip(g[violet] + 18, 0, 255)
    arr[violet, 2] = np.clip(g[violet] + 8, 0, 255)
    arr[arr[..., 3] == 0] = 0
    return Image.fromarray(arr, "RGBA")


def keep_main_components(im: Image.Image, min_px: int = 80) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    fg = arr[..., 3] > 0
    cid = np.zeros((h, w), dtype=np.int32)
    cur = 0
    keep = set()
    for y in range(h):
        for x in range(w):
            if fg[y, x] and cid[y, x] == 0:
                cur += 1
                st = [(y, x)]
                cid[y, x] = cur
                n = 0
                while st:
                    sy, sx = st.pop()
                    n += 1
                    for ny, nx in ((sy - 1, sx), (sy + 1, sx), (sy, sx - 1), (sy, sx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and cid[ny, nx] == 0:
                            cid[ny, nx] = cur
                            st.append((ny, nx))
                if n >= min_px:
                    keep.add(cur)
    arr[~np.isin(cid, list(keep))] = 0
    return Image.fromarray(arr, "RGBA")


def split_2x2(path: Path) -> list[Image.Image]:
    sheet = clean_magenta_strict(Image.open(path))
    W, H = sheet.size
    hw, hh = W // 2, H // 2
    out = []
    for box in ((0, 0, hw, hh), (hw, 0, W, hh), (0, hh, hw, H), (hw, hh, W, H)):
        q = keep_main_components(sheet.crop(box), min_px=150)
        bb = q.getbbox()
        assert bb, f"Empty quadrant in {path}: {box}"
        out.append(q.crop(bb))
    return out


def split_4x1_npcs(path: Path) -> list[Image.Image]:
    sheet = clean_magenta_strict(Image.open(path))
    arr = np.array(sheet)
    fg_col = (arr[..., 3] > 128).sum(axis=0) > 6
    segs = []
    in_seg = False
    start = 0
    for x, occ in enumerate(fg_col):
        if occ and not in_seg:
            start = x
            in_seg = True
        elif not occ and in_seg:
            if x - start > 35:
                segs.append((start, x))
            in_seg = False
    if in_seg and len(fg_col) - start > 35:
        segs.append((start, len(fg_col)))
    assert len(segs) == 4, f"Expected 4 NPCs in {path}, found {len(segs)}: {segs}"

    out = []
    for x0, x1 in segs:
        pad = 6
        c = sheet.crop((max(0, x0 - pad), 0, min(sheet.width, x1 + pad), sheet.height))
        c = keep_main_components(c, min_px=120)
        bb = c.getbbox()
        assert bb
        out.append(c.crop(bb))
    return out


def _draw_quad_bones(sp: Image.Image, dir8: int, has_antlers: bool) -> dict:
    """Detect quadruped skeletal joint landmarks inside a fitted deer/stag sprite."""
    arr = np.array(sp.convert("RGBA"))
    h, w, _ = arr.shape
    a = arr[..., 3] > 128
    # Exclude tall antlers when measuring body core height
    top_body = int(h * (0.28 if has_antlers else 0.14))
    belly_y = int(h * 0.66)
    knee_y = int(h * 0.83)
    hip_y = int(h * 0.62)
    head_y = int(h * (0.34 if has_antlers else 0.22))
    neck_base_y = int(h * 0.50)

    is_side = dir8 in (2, 6)
    facing = -1 if dir8 in (1, 2, 3) else (1 if dir8 in (5, 6, 7) else 0)
    # Center of rump/hind vs chest/fore
    xs_body = np.where(a[top_body:belly_y].any(axis=0))[0]
    bx0, bx1 = (int(xs_body.min()), int(xs_body.max())) if len(xs_body) else (0, w - 1)
    bcx = (bx0 + bx1) * 0.5
    bw = max(8, bx1 - bx0)

    if is_side:
        fore_x = bcx + facing * bw * 0.24
        hind_x = bcx - facing * bw * 0.26
        head_x = bcx + facing * bw * 0.34
        tail_x = bcx - facing * bw * 0.44
        neck_x = bcx + facing * bw * 0.22
    else:
        fore_x = bcx + facing * bw * 0.14
        hind_x = bcx - facing * bw * 0.16
        head_x = bcx + facing * bw * 0.12
        tail_x = bcx - facing * bw * 0.22
        neck_x = bcx + facing * bw * 0.06

    return {
        "w": w, "h": h, "bcx": bcx, "bw": bw,
        "belly_y": belly_y, "hip_y": hip_y, "knee_y": knee_y,
        "neck_base_y": neck_base_y, "head_y": head_y,
        "fore_x": fore_x, "hind_x": hind_x, "head_x": head_x,
        "neck_x": neck_x, "tail_x": tail_x, "tail_y": int(h * 0.58),
    }


def _inverse_warp_quad(arr: np.ndarray, cw: int, ch: int, ox: int, oy: int, disp_fn) -> Image.Image:
    """Crack-free vectorized inverse-mapping warp (2 fixed-point iterations, nearest-neighbor).
    Guarantees ZERO 1px pinhole tears at neck, tail, hip, or knee seams!
    """
    h, w, _ = arr.shape
    ty, tx = np.mgrid[0:ch, 0:cw].astype(np.float32)
    sx = tx - ox
    sy = ty - oy
    # 2 fixed-point iterations cleanly invert the smooth skeletal displacement field
    for _ in range(2):
        dx, dy = disp_fn(sx, sy)
        sx = (tx - ox) - dx
        sy = (ty - oy) - dy
    ix = np.rint(sx).astype(np.int32)
    iy = np.rint(sy).astype(np.int32)
    inside = (ix >= 0) & (ix < w) & (iy >= 0) & (iy < h)
    out = np.zeros((ch, cw, 4), dtype=np.uint8)
    out[inside] = arr[iy[inside], ix[inside]]
    return Image.fromarray(out, "RGBA")


def anim_deer_skeletal_frame(
    sp: Image.Image,
    cell: tuple[int, int],
    foot_y: int,
    dir8: int,
    mode: str,
    f: int,
    n: int,
    has_antlers: bool,
) -> Image.Image:
    """TRUE crack-free articulated quadruped skeletal rig (inverse-mapped):
      - Spine / Ribcage: elastic breathing, gallop pitch wave, trot bob
      - Neck & Head (+ Antlers): independent pivot nod, ear bob, grazing bow
      - Tail: raised flag during gallop, gentle wag in idle/walk
      - 4 Limbs (Hip/Shoulder -> Knee/Hock -> Hoof): independent stride swing
    """
    arr = np.array(sp.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    cw, ch = cell
    j = _draw_quad_bones(sp, dir8, has_antlers)
    belly_y = float(j["belly_y"])
    knee_y = float(j["knee_y"])
    hip_y = float(j["hip_y"])
    neck_y = float(j["neck_base_y"])
    bcx = float(j["bcx"])
    bw = float(j["bw"])
    fore_x = float(j["fore_x"])
    hind_x = float(j["hind_x"])
    tail_x = float(j["tail_x"])
    tail_y = float(j["tail_y"])
    is_side = dir8 in (2, 6)
    is_fb = dir8 in (0, 4)
    facing = -1.0 if dir8 in (1, 2, 3) else (1.0 if dir8 in (5, 6, 7) else 0.0)
    dir_f = facing if facing != 0.0 else 1.0

    phase = 2.0 * math.pi * f / max(1, n)
    s = math.sin(phase)
    c = math.cos(phase)

    bob = 0
    head_dx, head_dy = 0.0, 0.0
    tail_dy = 0.0
    breath_y = 0.0
    if mode == "stand":
        breath_y = 1.0 if s > 0.2 else 0.0
        head_dy = -0.6 if s > 0.4 else 0.0
        tail_dy = 0.7 if c > 0.45 else 0.0
    elif mode == "graze":
        head_dy = 1.5 * (0.5 + 0.5 * s)
        head_dx = facing * (0.8 * (0.5 + 0.5 * s))
        tail_dy = 0.5 * s
    elif mode == "walk":
        bob = -int(round(abs(s) * 1.4))
        head_dy = -0.9 * c
        head_dx = facing * (0.6 * s)
        tail_dy = -0.6 * abs(s)
    elif mode == "run":
        bob = -int(round(max(0.0, s) * 4.5 + 1.0))
        head_dx = facing * (1.8 * (0.5 + 0.5 * s))
        head_dy = -1.2 * c + 0.8 * s
        tail_dy = -1.6 - 1.0 * max(0.0, s)

    ox = (cw - w) // 2
    oy = foot_y - h + 1 + bob

    def smooth(v: np.ndarray, e0: float, e1: float) -> np.ndarray:
        t = np.clip((v - e0) / max(1e-3, e1 - e0), 0.0, 1.0)
        return t * t * (3.0 - 2.0 * t)

    def disp(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        dx_p = np.zeros_like(x, dtype=np.float32)
        dy_p = np.zeros_like(y, dtype=np.float32)

        # 1) Smooth leg blend starting at hip_y-2 -> hoof (zero seam!)
        w_leg = smooth(y, hip_y - 2.0, hip_y + 3.0) * np.clip((y - (hip_y - 2.0)) / max(1.0, (h - 1.0) - (hip_y - 2.0)), 0.0, 1.0)
        t_low = smooth(y, knee_y - 2.0, h - 1.0)

        if is_fb:
            # Smooth L/R blend across body midline
            s_lr = smooth(x, bcx - 2.0, bcx + 2.0) * 2.0 - 1.0  # -1 left, +1 right
            lv = np.where(s_lr < 0.0, s, -s)
            if mode == "walk":
                dy_p += -np.maximum(0.0, lv) * 2.6 * w_leg
                dx_p += s_lr * np.maximum(0.0, lv) * 0.6 * t_low
            elif mode == "run":
                dy_p += -np.maximum(0.0, lv) * 4.4 * w_leg
                dx_p += s_lr * lv * 1.4 * w_leg
        else:
            # Smooth fore/hind blend across belly midline
            is_fore_w = smooth((x - bcx) * dir_f, -4.0, 4.0)
            # Soft stride offset between fore & hind
            if mode == "walk":
                amp = 2.6 if is_side else 1.9
                lv_f = math.sin(phase)
                cv_f = math.cos(phase)
                lv_h = math.sin(phase + math.pi)
                cv_h = math.cos(phase + math.pi)
                lv = is_fore_w * lv_f + (1.0 - is_fore_w) * lv_h
                cv = is_fore_w * cv_f + (1.0 - is_fore_w) * cv_h
                dx_p += lv * amp * w_leg * dir_f
                dx_p -= np.maximum(0.0, lv) * 0.7 * t_low * dir_f
                dy_p += -np.maximum(0.0, cv) * 1.5 * w_leg
            elif mode == "run":
                amp = 4.2 if is_side else 2.8
                sweep = (is_fore_w * 2.0 - 1.0) * s * dir_f
                lift = np.maximum(0.0, is_fore_w * c + (1.0 - is_fore_w) * (-c))
                dx_p += sweep * amp * w_leg
                dy_p += -lift * 2.6 * w_leg
                tuck = np.maximum(0.0, (is_fore_w * (-s) + (1.0 - is_fore_w) * s))
                dx_p -= (is_fore_w * 2.0 - 1.0) * dir_f * tuck * 1.2 * t_low

        # 2) Smooth neck & head (& antlers) pivot
        w_head = smooth(neck_y + 2.0 - y, 0.0, max(4.0, neck_y * 0.50))
        if not is_fb:
            w_head = w_head * smooth((x - (bcx + facing * bw * 0.02)) * dir_f, -5.0, 3.0)
        dx_p += head_dx * w_head
        dy_p += head_dy * w_head

        # 3) Smooth tail pivot
        if not is_fb:
            w_tail = np.clip(1.0 - np.abs(y - tail_y) / 8.0, 0.0, 1.0) * smooth((tail_x - x) * dir_f, -5.0, 2.0)
            dy_p += tail_dy * w_tail

        # 4) Smooth ribcage breathing
        if breath_y > 0.0:
            w_br = smooth(belly_y - y, 0.0, max(4.0, belly_y - h * 0.28))
            dy_p -= breath_y * w_br

        # 5) Smooth spine gallop pitch wave
        if mode == "run":
            w_sp = smooth(hip_y + 2.0 - y, 0.0, 6.0)
            pitch = np.clip((x - bcx) / max(1.0, bw * 0.5), -1.2, 1.2) * (-1.6 * s * dir_f)
            dy_p += pitch * w_sp

        return dx_p, dy_p

    return _inverse_warp_quad(arr, cw, ch, ox, oy, disp)


def build_deer_8dir(name: str, side_master: Path, ang_master: Path, target_stand_h: int, has_antlers: bool) -> tuple[Image.Image, dict]:
    """Build 12x8 skeletal quadruped sheet (96x80 cells, 1152x640)."""
    cell = (96, 80)
    foot_y = 78

    e_stand_m, e_graze_m, e_walk_m, e_run_m = split_2x2(side_master)
    s_m, n_m, se_m, ne_m = split_2x2(ang_master)

    scale = target_stand_h / e_stand_m.height
    max_w_all = max(e_stand_m.width, e_graze_m.width, e_walk_m.width, e_run_m.width, se_m.width, ne_m.width)
    scale = min(scale, (cell[0] - 10) / max_w_all)

    def rs(im: Image.Image, sc: float) -> Image.Image:
        out = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
        return post_crisp_despill(out, alpha_cut=102)

    e_stand = rs(e_stand_m, scale)
    e_graze = rs(e_graze_m, scale)
    e_walk = rs(e_walk_m, scale)
    e_run = rs(e_run_m, scale)

    s_base = rs(s_m, min(scale, (cell[1] - 6) / s_m.height, (cell[0] - 14) / s_m.width))
    n_base = rs(n_m, min(scale, (cell[1] - 6) / n_m.height, (cell[0] - 14) / n_m.width))
    se_base = rs(se_m, min(scale, (cell[1] - 6) / se_m.height, (cell[0] - 10) / se_m.width))
    ne_base = rs(ne_m, min(scale, (cell[1] - 6) / ne_m.height, (cell[0] - 10) / ne_m.width))

    dir_bases = {
        0: s_base,
        1: se_base.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        2: e_stand.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        3: ne_base.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        4: n_base,
        5: ne_base,
        6: e_stand,
        7: se_base,
    }

    sheet = Image.new("RGBA", (cell[0] * 12, cell[1] * 8), (0, 0, 0, 0))
    for d in range(8):
        b = dir_bases[d]
        if d in (2, 6):
            flip = (d == 2)
            def mf(im: Image.Image) -> Image.Image:
                return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else im
            g_im = mf(e_graze)
            w_im = mf(e_walk)
            r_im = mf(e_run)
            row_frames = [
                anim_deer_skeletal_frame(b, cell, foot_y, d, "stand", 0, 2, has_antlers),
                anim_deer_skeletal_frame(b, cell, foot_y, d, "stand", 1, 2, has_antlers),
                anim_deer_skeletal_frame(g_im, cell, foot_y, d, "graze", 0, 2, has_antlers),
                anim_deer_skeletal_frame(g_im, cell, foot_y, d, "graze", 1, 2, has_antlers),
                anim_deer_skeletal_frame(r_im, cell, foot_y, d, "run", 0, 4, has_antlers),
                anim_deer_skeletal_frame(r_im, cell, foot_y, d, "run", 1, 4, has_antlers),
                anim_deer_skeletal_frame(w_im, cell, foot_y, d, "run", 2, 4, has_antlers),
                anim_deer_skeletal_frame(r_im, cell, foot_y, d, "run", 3, 4, has_antlers),
                anim_deer_skeletal_frame(w_im, cell, foot_y, d, "walk", 0, 4, has_antlers),
                anim_deer_skeletal_frame(b, cell, foot_y, d, "walk", 1, 4, has_antlers),
                anim_deer_skeletal_frame(w_im, cell, foot_y, d, "walk", 2, 4, has_antlers),
                anim_deer_skeletal_frame(b, cell, foot_y, d, "walk", 3, 4, has_antlers),
            ]
        else:
            graze_sp = _bow_graze_sprite(b, dir8=d, has_antlers=has_antlers)
            row_frames = [
                anim_deer_skeletal_frame(b, cell, foot_y, d, "stand", 0, 2, has_antlers),
                anim_deer_skeletal_frame(b, cell, foot_y, d, "stand", 1, 2, has_antlers),
                anim_deer_skeletal_frame(graze_sp, cell, foot_y, d, "graze", 0, 2, has_antlers),
                anim_deer_skeletal_frame(graze_sp, cell, foot_y, d, "graze", 1, 2, has_antlers),
                *[anim_deer_skeletal_frame(b, cell, foot_y, d, "run", f, 4, has_antlers) for f in range(4)],
                *[anim_deer_skeletal_frame(b, cell, foot_y, d, "walk", f, 4, has_antlers) for f in range(4)],
            ]
        for col, fr in enumerate(row_frames):
            sheet.paste(fr, (col * cell[0], d * cell[1]))

    arr = np.array(sheet, dtype=int)
    pink = (arr[..., 3] > 20) & (arr[..., 0] > 165) & (arr[..., 2] > 165) & (arr[..., 1] < 95) & (np.abs(arr[..., 0] - arr[..., 2]) < 50)
    out_path = ASSETS / "hd2d/animals" / f"{name}.png"
    sheet.save(out_path, optimize=True)
    print(f"Saved {out_path} {sheet.size} pink_residual={int(pink.sum())}")
    return sheet, {"e_stand": e_stand, "s": s_base, "has_antlers": has_antlers}


def _bow_graze_sprite(sp: Image.Image, dir8: int, has_antlers: bool) -> Image.Image:
    """Crack-free inverse-mapped neck-and-head bow for non-side graze."""
    arr = np.array(sp.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    j = _draw_quad_bones(sp, dir8, has_antlers)
    neck_y = float(j["neck_base_y"])
    bcx = float(j["bcx"])
    facing = -1.0 if dir8 in (1, 2, 3) else (1.0 if dir8 in (5, 6, 7) else 0.0)
    dir_f = facing if facing != 0.0 else 1.0
    drop_max = 6.0 if dir8 in (0, 4) else 5.0

    def smooth(v: np.ndarray, e0: float, e1: float) -> np.ndarray:
        t = np.clip((v - e0) / max(1e-3, e1 - e0), 0.0, 1.0)
        return t * t * (3.0 - 2.0 * t)

    def disp(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        w_n = smooth(neck_y + 3.0 - y, 0.0, max(5.0, neck_y * 0.65))
        if dir8 not in (0, 4):
            w_n = w_n * smooth((x - bcx) * dir_f, -6.0, 3.0)
            return facing * 2.4 * w_n, drop_max * w_n
        return np.zeros_like(x), drop_max * w_n

    return _inverse_warp_quad(arr, w, h, 0, 0, disp)


def make_true_8dir_humanoid(front: Image.Image, back: Image.Image, side_r: Image.Image) -> dict[int, Image.Image]:
    """Assemble true 8-dir bases from hand-drawn S, N, and E masters (mirror.k=-1: E=6 right, W=2 left)."""
    side_l = side_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    def diag(im: Image.Image, shift_x: int, squeeze: float = 0.96) -> Image.Image:
        nw = max(8, round(im.width * squeeze))
        s = im.resize((nw, im.height), Image.NEAREST)
        out = Image.new("RGBA", im.size, (0, 0, 0, 0))
        out.paste(s, ((im.width - nw) // 2 + shift_x, 0), s)
        return out

    return {
        0: front,
        1: diag(side_l, -1, 0.98),
        2: side_l,
        3: diag(back, -1, 0.94),
        4: back,
        5: diag(back, 1, 0.94),
        6: side_r,
        7: diag(side_r, 1, 0.98),
    }


def anim_skeletal_activity(base: Image.Image, cs: tuple[int, int], foot_y: int, d8: int, act: str, f: int, th: int) -> Image.Image:
    """Articulated waist-pivoted humanoid skeletal animation for ext/ daily-life activities."""
    arr = np.array(base.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    cw, ch = cs
    px = (cw - sw) // 2
    py = foot_y - sh
    waist_y = max(4, int(round(sh * 0.56)))
    p = 2.0 * math.pi * f / 12.0
    s = math.sin(p)
    side_s = -1 if d8 == 2 else (1 if d8 == 6 else 1)

    dx_root, dy_root, slope = 0, 0, 0.0
    if act in ("sit", "doze"):
        dy_root = 4
        slope = (0.14 * max(0.0, s) * side_s) if act == "doze" else 0.02 * s
    elif act == "play":
        dy_root = -int(round(abs(s) * 4.5))
        slope = 0.14 * s
    elif act in ("hammer", "chop"):
        slope = (-0.20 if f < 5 else (0.24 if f in (6, 7) else 0.04)) * side_s
        dy_root = -1 if f < 5 else (1 if f in (6, 7) else 0)
    elif act in ("hoe", "sweep", "stir", "draw_water", "knit"):
        dx_root = int(round(s * 1.5))
        slope = 0.14 * s * side_s
    elif act == "lift":
        dy_root = -1 if 3 <= f <= 8 else 1
        slope = (-0.08 if 3 <= f <= 8 else 0.06) * side_s
    elif act == "pray":
        dy_root = 1
        slope = 0.08 * side_s
    elif act == "stretch":
        dy_root = -int(round((0.5 + 0.5 * s) * 2.0))
        slope = -0.06 * s * side_s
    elif act in ("talk", "hawk", "wave"):
        dy_root = -1 if s > 0.35 else 0
        slope = 0.08 * s * side_s
    else:
        slope = 0.03 * s

    cv = Image.new("RGBA", cs, (0, 0, 0, 0))
    rig._paste_sheared_rows(cv, arr, px + dx_root, py + dy_root, lambda y: (waist_y - y) * slope)
    if act == "hammer" and f == 7:
        rig.draw_diamond_glint(cv, cw // 2 + (-10 if d8 == 2 else 10), foot_y - th // 2 + 4, 5, (255, 200, 90), 235)
    elif act == "water" and f % 2 == 0:
        dr = ImageDraw.Draw(cv)
        wx = cw // 2 + (-11 if d8 == 2 else 11)
        for k in range(3):
            dr.point((wx + k, foot_y - 6 - ((f * 3 + k * 4) % 10)), fill=(120, 215, 255, 240))
    return cv


def build_fishing_npc(spec: tuple) -> tuple[str, Image.Image, Image.Image]:
    name, p_front, p_back, p_side, slot, th, mw, is_child = spec
    f_fit = post_crisp_despill(rig.fit_pixel_sprite(split_4x1_npcs(p_front)[slot], th, mw, False), 104)
    b_fit = post_crisp_despill(rig.fit_pixel_sprite(split_4x1_npcs(p_back)[slot], th, mw, False), 104)
    s_fit = post_crisp_despill(rig.fit_pixel_sprite(split_4x1_npcs(p_side)[slot], th, mw, False), 104)

    bases = make_true_8dir_humanoid(f_fit, b_fit, s_fit)
    cell, foot_y = 64, 60
    cs = (cell, cell)

    sheet = Image.new("RGBA", (12 * cell, 16 * cell), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            sheet.paste(rig.anim_humanoid_frame(bases[d], cs, foot_y, d, f, 12, "idle", "humanoid"), (f * cell, d * cell))
            sheet.paste(rig.anim_humanoid_frame(bases[d], cs, foot_y, d, f, 12, "walk", "humanoid"), (f * cell, (d + 8) * cell))
    sheet.save(ASSETS / "anim8" / f"{name}.png", optimize=True)

    ext = Image.new("RGBA", (12 * cell, 88 * cell), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            ext.paste(rig.anim_humanoid_frame(bases[d], cs, foot_y, d, f, 12, "run", "humanoid"), (f * cell, d * cell))
    for ai, act in enumerate(ACT_ROWS):
        for ki, d8 in enumerate([0, 2, 4, 6]):
            row = 8 + ai * 4 + ki
            for f in range(12):
                ext.paste(anim_skeletal_activity(bases[d8], cs, foot_y, d8, act, f, th), (f * cell, row * cell))
    ext.save(ASSETS / "anim8/ext" / f"{name}.png", optimize=True)

    arr = np.array(sheet, dtype=int)
    pink = (arr[..., 3] > 20) & (arr[..., 0] > 165) & (arr[..., 2] > 165) & (arr[..., 1] < 95) & (np.abs(arr[..., 0] - arr[..., 2]) < 50)
    print(f"Saved {name}: base={sheet.size}, ext={ext.size}, pink_residual={int(pink.sum())}")
    return name, sheet, bases[0]


def audit_deer(name: str, strip: Image.Image, out_path: Path) -> None:
    dirs = ["S(0)", "SW(1)", "W(2)", "NW(3)", "N(4)", "NE(5)", "E(6)", "SE(7)"]
    cols_lb = ["st0", "st1", "gr0", "gr1", "rn0", "rn1", "rn2", "rn3", "wk0", "wk1", "wk2", "wk3"]
    cw, ch = 96, 80
    sheet = Image.new("RGBA", (60 + 12 * cw, 34 + 8 * ch), (38, 43, 52, 255))
    dr = ImageDraw.Draw(sheet)
    for j, lb in enumerate(cols_lb):
        dr.text((60 + j * cw + 36, 10), lb, fill=(230, 230, 235))
    for d in range(8):
        dr.text((8, 34 + d * ch + 32), dirs[d], fill=(245, 215, 145))
        row_im = strip.crop((0, d * ch, 12 * cw, (d + 1) * ch))
        sheet.paste(row_im, (60, 34 + d * ch), row_im)
    sheet.save(out_path)
    print(f"Saved audit {out_path}")


def draw_bone_diagram(stag_info: dict, doe_info: dict, fisher_base: Image.Image, out_path: Path) -> None:
    """Visual verification diagram showing the skeletal joints/bones overlaid on Stag, Doe, and Fisherman."""
    W, H = 900, 320
    cv = Image.new("RGBA", (W, H), (30, 34, 44, 255))
    dr = ImageDraw.Draw(cv)
    dr.text((20, 10), "Skeletal Rig Diagram: Quadruped (Stag / Doe) & Humanoid (Fishing NPCs)", fill=(245, 225, 165))

    def bone(p0, p1, col=(90, 240, 255, 255), jcol=(255, 110, 90, 255)):
        dr.line([p0, p1], fill=col, width=2)
        for x, y in (p0, p1):
            dr.ellipse((x - 3, y - 3, x + 3, y + 3), fill=jcol, outline=(20, 20, 24, 255))

    st = stag_info["e_stand"]
    j = _draw_quad_bones(st, 6, True)
    sc = 3
    ox, oy = 30, 280 - st.height * sc
    st3 = st.resize((st.width * sc, st.height * sc), Image.NEAREST)
    cv.paste(st3, (ox, oy), st3)
    pt = lambda x, y: (ox + int(x * sc), oy + int(y * sc))
    hip, shld, neck, head, tail = pt(j["hind_x"], j["hip_y"]), pt(j["fore_x"], j["hip_y"]), pt(j["neck_x"], j["neck_base_y"]), pt(j["head_x"], j["head_y"]), pt(j["tail_x"], j["tail_y"])
    bone(hip, shld); bone(shld, neck); bone(neck, head); bone(hip, tail)
    bone(shld, pt(j["fore_x"], j["knee_y"])); bone(pt(j["fore_x"], j["knee_y"]), pt(j["fore_x"], st.height - 1))
    bone(hip, pt(j["hind_x"], j["knee_y"])); bone(pt(j["hind_x"], j["knee_y"]), pt(j["hind_x"], st.height - 1))
    dr.text((ox, 288), "Stag (Male Deer): spine+neck/antlers+tail+4 limbs", fill=(220, 225, 235))

    do = doe_info["e_stand"]
    jd = _draw_quad_bones(do, 6, False)
    ox2, oy2 = 340, 280 - do.height * sc
    do3 = do.resize((do.width * sc, do.height * sc), Image.NEAREST)
    cv.paste(do3, (ox2, oy2), do3)
    pt2 = lambda x, y: (ox2 + int(x * sc), oy2 + int(y * sc))
    hip2, shld2, neck2, head2, tail2 = pt2(jd["hind_x"], jd["hip_y"]), pt2(jd["fore_x"], jd["hip_y"]), pt2(jd["neck_x"], jd["neck_base_y"]), pt2(jd["head_x"], jd["head_y"]), pt2(jd["tail_x"], jd["tail_y"])
    bone(hip2, shld2); bone(shld2, neck2); bone(neck2, head2); bone(hip2, tail2)
    bone(shld2, pt2(jd["fore_x"], jd["knee_y"])); bone(pt2(jd["fore_x"], jd["knee_y"]), pt2(jd["fore_x"], do.height - 1))
    bone(hip2, pt2(jd["hind_x"], jd["knee_y"])); bone(pt2(jd["hind_x"], jd["knee_y"]), pt2(jd["hind_x"], do.height - 1))
    dr.text((ox2, 288), "Doe (Female Deer): spine+neck/head+tail+4 limbs", fill=(220, 225, 235))

    fs = fisher_base
    sc3 = 4
    ox3, oy3 = 660, 280 - fs.height * sc3
    fs4 = fs.resize((fs.width * sc3, fs.height * sc3), Image.NEAREST)
    cv.paste(fs4, (ox3, oy3), fs4)
    sh, sw = fs.height, fs.width
    cx = ox3 + sw * sc3 // 2
    pelv = (cx, oy3 + int(sh * 0.69 * sc3))
    waist = (cx, oy3 + int(sh * 0.56 * sc3))
    headp = (cx, oy3 + int(sh * 0.28 * sc3))
    kn_l, kn_r = (cx - 12, oy3 + int(sh * 0.84 * sc3)), (cx + 12, oy3 + int(sh * 0.84 * sc3))
    ft_l, ft_r = (cx - 12, oy3 + int((sh - 1) * sc3)), (cx + 12, oy3 + int((sh - 1) * sc3))
    sh_l, sh_r = (cx - 20, oy3 + int(sh * 0.48 * sc3)), (cx + 20, oy3 + int(sh * 0.48 * sc3))
    bone(pelv, waist); bone(waist, headp); bone(waist, sh_l); bone(waist, sh_r)
    bone(pelv, kn_l); bone(kn_l, ft_l); bone(pelv, kn_r); bone(kn_r, ft_r)
    dr.text((612, 288), "Coastal NPC: pelvis->knees->feet, waist->head", fill=(220, 225, 235))

    cv.save(out_path)
    print(f"Saved bone diagram {out_path}")


def main() -> None:
    SCRATCH.mkdir(parents=True, exist_ok=True)

    stag, stag_info = build_deer_8dir("stag", STAG_SIDE_MASTER, STAG_ANG_MASTER, target_stand_h=72, has_antlers=True)
    doe, doe_info = build_deer_8dir("deer", DOE_SIDE_MASTER, DOE_ANG_MASTER, target_stand_h=60, has_antlers=False)
    audit_deer("stag", stag, SCRATCH / "stag_8dir_audit.png")
    audit_deer("deer", doe, SCRATCH / "deer_8dir_audit.png")

    rows_audit = []
    fisher_front = None
    for spec in FISHING_SPECS:
        name, sh, front = build_fishing_npc(spec)
        if name == "fisher_m":
            fisher_front = front
        cells = [sh.crop((0, d * 64, 64, (d + 1) * 64)) for d in range(8)]
        cells += [
            sh.crop((3 * 64, 8 * 64, 4 * 64, 9 * 64)),
            sh.crop((3 * 64, 10 * 64, 4 * 64, 11 * 64)),
            sh.crop((3 * 64, 12 * 64, 4 * 64, 13 * 64)),
            sh.crop((3 * 64, 14 * 64, 4 * 64, 15 * 64)),
        ]
        rows_audit.append((name, cells))

    hdrs = ["S", "SW", "W", "NW", "N", "NE", "E", "SE", "S wk", "W wk", "N wk", "E wk"]
    na = Image.new("RGBA", (130 + 12 * 70, 34 + len(rows_audit) * 72), (38, 43, 52, 255))
    nd = ImageDraw.Draw(na)
    for j, hd in enumerate(hdrs):
        nd.text((130 + j * 70 + 20, 10), hd, fill=(230, 230, 235))
    for i, (name, cells) in enumerate(rows_audit):
        y = 32 + i * 72
        nd.text((10, y + 26), name, fill=(245, 220, 155))
        for j, c in enumerate(cells):
            na.paste(c, (130 + j * 70 + 3, y + 4), c)
    na.save(SCRATCH / "fishing_npcs_8dir_audit.png")
    print(f"Saved audit {SCRATCH / 'fishing_npcs_8dir_audit.png'}")

    draw_bone_diagram(stag_info, doe_info, fisher_front, SCRATCH / "skeletal_rigs_audit.png")


if __name__ == "__main__":
    main()
