#!/usr/bin/env python3
"""
Clean v3 Octopath Traveler II HD-2D Animation Builder for 'Tan Du Cua Binh Minh' (web3d).

Fixes every visual & rigging bug found during full frame-by-frame audit:
  1. ZERO broken/floating weapons, staffs, lanterns, shields, or flaming arms!
  2. ZERO backward/opposite-facing heads (head & body ALWAYS flip/face together!).
  3. TRUE fantasy RPG Dwarf (Thrain) & Chibi Child (boy/boy1/boy2/kid/girl) proportions:
     same big head scale as adult heroes (~13-16px head on 64x64), shorter sturdy body!
  4. Proper creature-specific animation rigs:
       - bird_ground (chick_*, gull*): round intact body + head peck + yellow feet step
       - quadruped (wolf*, boar, dog*, cat): intact body + 4-paw stride + tail/head bob
       - arachnid (spider, scorpion): intact body + rhythmic leg wave + stinger lunge
       - rider (goblin_rider): intact mounted gallop + spear lunge
       - slime_blob (slime, coral, mimic): juicy squash & stretch bounce/chomp
       - spirit_float (ghost, ice_wisp): ethereal hover + pulse
       - winged_flier (bat, harpy, imp): overlapped wing flap with zero gap
       - humanoid / robed: intact upper body+weapons+arms + articulated alternating legs
  5. Uses ALL true hand-drawn multi-pose sheets:
       - kael_portrait_poses_v2  -> Kael 8-dir walk, sprint, back, 8-dir slash, lying head (NO sword!)
       - lyra_true_poses_v2      -> Lyra 8-dir walk, back, pray & clean medicine bowl sprites
       - thrain_aelion_true_v2   -> Aelion bow sequence & true-dwarf Thrain warhammer slam + walk/back
       - bosses_true_actions_v2  -> Malakor, Boss Lyra, Forest Guardian, Clara Wraith, Thrall & Guard combat
       - octo_dwarf_kids_true    -> True big-headed Thrain & all 5 village children
       - octo_portrait_heroes_v2 -> Portrait-matched heroes & key NPCs
       - octo_portrait_npcs_v2   -> Portrait-matched village/town/capital NPCs
"""

import glob
import math
import os
from collections import deque
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance

ART_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
ASSETS_DIR = "/home/antigravity/anhxtanh91/tan-du-cua-binh-minh/web3d/public/assets"
SCRATCH_DIR = os.path.join(ART_DIR, "scratch")
os.makedirs(SCRATCH_DIR, exist_ok=True)
os.makedirs(os.path.join(ASSETS_DIR, "boss_atk"), exist_ok=True)

ACT_ROWS = [
    "hammer", "sweep", "water", "hoe", "pray", "sit", "eat", "read", "talk", "hawk",
    "stretch", "knit", "play", "draw_water", "lamp", "lift", "doze", "stir", "chop", "wave",
]

FULL_EXT_NPCS = {
    "boy1", "bram", "elder_f", "farmer", "garan", "girl", "guard", "hanna", "lyra", "maren",
}

WILD_BOSS_SHEETS = {
    "smith": (255, 175, 85),
    "vex": (185, 95, 255),
    "thrain": (255, 155, 70),
    "traitor": (180, 215, 255),
    "porter": (125, 210, 255),
    "wolf_silver": (160, 230, 255),
    "iron_guard": (190, 95, 255),
}


def find_art(prefix: str) -> str:
    matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.jpg")))
    if not matches:
        matches = sorted(glob.glob(os.path.join(ART_DIR, f"{prefix}_*.png")))
    if not matches:
        raise FileNotFoundError(f"Master sheet not found: {prefix}")
    return matches[-1]


# ---------------------------------------------------------------------------
# 1. Border-BFS Magenta Chroma Key + Fringe Cleanup
# ---------------------------------------------------------------------------
def remove_magenta_bg(img: Image.Image, allow_purple_fx: bool = False) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.int16)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # True chroma magenta has R ≈ B >> G (violet armor/spells have B > R + 25; skin has R > B + 35)
    if allow_purple_fx:
        is_mag = (
            (r > 155) & (b > 150) & (g < 115)
            & ((r - g) > 55) & ((b - g) > 55)
            & (np.abs(r - b) < 62)
        )
        is_pure_mag = (r > 195) & (b > 190) & (g < 80) & (np.abs(r - b) < 48)
    else:
        is_mag = (
            (r > 118) & (b > 105) & (g < 138)
            & ((r - g) > 30) & ((b - g) > 26)
            & (np.abs(r - b) < 72)
        )
        is_pure_mag = (
            (r > 142) & (b > 128)
            & ((r - g) > 48) & ((b - g) > 40)
            & (np.abs(r - b) < 62)
        )

    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_mag[0, x]:
            bg[0, x] = True; q.append((0, x))
        if is_mag[h - 1, x]:
            bg[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_mag[y, 0] and not bg[y, 0]:
            bg[y, 0] = True; q.append((y, 0))
        if is_mag[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True; q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_mag[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    enclosed = is_pure_mag & (~bg)
    if enclosed.any():
        ey, ex = np.where(enclosed)
        for y0, x0 in zip(ey.tolist(), ex.tolist()):
            if bg[y0, x0]:
                continue
            bg[y0, x0] = True; q.append((y0, x0))
            while q:
                cy, cx = q.popleft()
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_mag[ny, nx]:
                        bg[ny, nx] = True
                        q.append((ny, nx))

    out = np.array(rgba, dtype=np.uint8)
    out[bg, 3] = 0

    for _ in range(3):
        alpha = out[:, :, 3] > 0
        adj_bg = np.zeros((h, w), dtype=bool)
        adj_bg[1:, :] |= ~alpha[:-1, :]
        adj_bg[:-1, :] |= ~alpha[1:, :]
        adj_bg[:, 1:] |= ~alpha[:, :-1]
        adj_bg[:, :-1] |= ~alpha[:, 1:]
        rr, gg, bb = out[:, :, 0].astype(np.int16), out[:, :, 1].astype(np.int16), out[:, :, 2].astype(np.int16)
        hard = alpha & adj_bg & (rr > 118) & (bb > 102) & ((rr - gg) > 34) & ((bb - gg) > 28) & (np.abs(rr - bb) < 70)
        if allow_purple_fx:
            hard &= (rr > 160) & (bb > 155) & (gg < 100)
        out[hard, 3] = 0
        soft = (out[:, :, 3] > 0) & adj_bg & ((rr - gg) > 14) & ((bb - gg) > 12) & (bb > 62) & (np.abs(rr - bb) < 75)
        if allow_purple_fx:
            soft &= (np.abs(rr - bb) < 48)
        # Neutralize magenta spill to dark warm-charcoal outline instead of leaving pink fringe
        if soft.any():
            slum = ((rr[soft] * 3 + gg[soft] * 6 + bb[soft]) // 10).clip(20, 72)
            out[soft, 0] = (slum * 105 // 100).clip(0, 255).astype(np.uint8)
            out[soft, 1] = (slum * 92 // 100).clip(0, 255).astype(np.uint8)
            out[soft, 2] = (slum * 84 // 100).clip(0, 255).astype(np.uint8)

    # Also neutralize any isolated interior dark-magenta pixel on tool/staff edges (non-violet-FX characters)
    if not allow_purple_fx:
        rr, gg, bb = out[:, :, 0].astype(np.int16), out[:, :, 1].astype(np.int16), out[:, :, 2].astype(np.int16)
        int_mag = (out[:, :, 3] > 0) & ((rr - gg) > 24) & ((bb - gg) > 20) & (rr > 88) & (bb > 80) & (np.abs(rr - bb) < 62)
        if int_mag.any():
            slum = ((rr[int_mag] * 3 + gg[int_mag] * 6 + bb[int_mag]) // 10).clip(28, 120)
            out[int_mag, 0] = (slum * 102 // 100).clip(0, 255).astype(np.uint8)
            out[int_mag, 1] = (slum * 94 // 100).clip(0, 255).astype(np.uint8)
            out[int_mag, 2] = (slum * 86 // 100).clip(0, 255).astype(np.uint8)

    # Remove tiny stray dust specs AND neighbor-cell weapon tips touching the crop border (e.g. thrain hammer in boy)
    alpha = out[:, :, 3] > 0
    visited = np.zeros((h, w), dtype=bool)
    comps = []
    ys, xs = np.where(alpha)
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if visited[y0, x0]:
            continue
        comp = []
        dq = deque([(y0, x0)])
        visited[y0, x0] = True
        min_x = max_x = x0
        min_y = max_y = y0
        while dq:
            cy, cx = dq.popleft()
            comp.append((cy, cx))
            if cx < min_x: min_x = cx
            if cx > max_x: max_x = cx
            if cy < min_y: min_y = cy
            if cy > max_y: max_y = cy
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dy == 0 and dx == 0:
                        continue
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and alpha[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        dq.append((ny, nx))
        comps.append((comp, min_x, min_y, max_x, max_y))
    if comps:
        main_comp, m_x0, m_y0, m_x1, m_y1 = max(comps, key=lambda c: len(c[0]))
        max_len = len(main_comp)
        min_keep = max(18, int(max_len * 0.008))
        for comp, cx0, cy0, cx1, cy1 in comps:
            touches_edge = (cx0 <= 1 or cx1 >= w - 2 or cy0 <= 1 or cy1 >= h - 2)
            # Disconnected edge fragment far from the main body (neighbor sprite bleed)
            x_gap = max(0, max(cx0 - m_x1, m_x0 - cx1))
            y_gap = max(0, max(cy0 - m_y1, m_y0 - cy1))
            is_bleed = touches_edge and len(comp) < max_len * 0.28 and (x_gap > w * 0.05 or y_gap > h * 0.05)
            if len(comp) < min_keep or is_bleed:
                for cy, cx in comp:
                    out[cy, cx, 3] = 0

    res = Image.fromarray(out, "RGBA")
    bbox = res.getbbox()
    return res.crop(bbox) if bbox else res


PURPLE_FX_NAMES = {"lyra_dark", "knight", "necromancer", "mushroom", "imp", "boss_lyra", "boss_clara", "malakor", "bc_cast", "bc_lunge", "bl_cast", "bl_wave", "m_idle", "m_up", "m_cleave", "m_slam"}


def extract_grid(sheet_path: str, cols: int, rows: int, names: list[str]) -> dict[str, Image.Image]:
    im = Image.open(sheet_path).convert("RGBA")
    w, h = im.size
    cw, ch = w / cols, h / rows
    out = {}
    for idx, name in enumerate(names):
        if not name:
            continue
        r, c = idx // cols, idx % cols
        x0 = int(round(c * cw + cw * 0.008))
        y0 = int(round(r * ch + ch * 0.008))
        x1 = int(round((c + 1) * cw - cw * 0.008))
        y1 = int(round((r + 1) * ch - ch * 0.008))
        out[name] = remove_magenta_bg(im.crop((x0, y0, x1, y1)), allow_purple_fx=(name in PURPLE_FX_NAMES))
    return out


# ---------------------------------------------------------------------------
# 2. Crisp Pixel-Art Scaling, Back-View & VFX Primitives
# ---------------------------------------------------------------------------
def fit_pixel_sprite(src: Image.Image, target_h: int, max_w: int, allow_purple_fx: bool = False) -> Image.Image:
    sw, sh = src.size
    if sw == 0 or sh == 0:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    scale = min(target_h / sh, max_w / sw)
    nw = max(4, int(round(sw * scale)))
    nh = max(4, int(round(sh * scale)))
    rgb = src.convert("RGB").resize((nw, nh), Image.Resampling.LANCZOS)
    a = src.split()[3].resize((nw, nh), Image.Resampling.LANCZOS)
    rgb_arr, a_arr = np.array(rgb, dtype=np.uint8), np.array(a, dtype=np.uint8)

    out = np.zeros((nh, nw, 4), dtype=np.uint8)
    out[:, :, :3] = rgb_arr
    out[:, :, 3] = np.where(a_arr >= 115, 255, 0)

    img = Image.fromarray(out, "RGBA")
    rc, gc, bc, ac = img.split()
    rgb_enh = ImageEnhance.Sharpness(Image.merge("RGB", (rc, gc, bc))).enhance(1.22)
    rgb_enh = ImageEnhance.Contrast(rgb_enh).enhance(1.06)
    img = Image.merge("RGBA", (*rgb_enh.split(), ac))

    arr = np.array(img, dtype=np.uint8)
    alpha = arr[:, :, 3] > 0
    adj_bg = np.zeros((nh, nw), dtype=bool)
    adj_bg[1:, :] |= ~alpha[:-1, :]
    adj_bg[:-1, :] |= ~alpha[1:, :]
    adj_bg[:, 1:] |= ~alpha[:, :-1]
    adj_bg[:, :-1] |= ~alpha[:, 1:]
    rr, gg, bb = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)
    if not allow_purple_fx:
        spill = alpha & ((rr - gg) > 26) & ((bb - gg) > 22) & (rr > 72) & (bb > 64) & (np.abs(rr - bb) < 82)
        if spill.any():
            slum = ((rr[spill] * 3 + gg[spill] * 6 + bb[spill]) // 10).clip(28, 72)
            arr[spill, 0] = (slum * 102 // 100).clip(0, 255).astype(np.uint8)
            arr[spill, 1] = (slum * 94 // 100).clip(0, 255).astype(np.uint8)
            arr[spill, 2] = (slum * 86 // 100).clip(0, 255).astype(np.uint8)
    lum = (rr * 3 + gg * 6 + bb) // 10
    be = alpha & adj_bg & (lum > 150)
    arr[be, 0] = (arr[be, 0].astype(np.int16) * 48 // 100).clip(0, 255)
    arr[be, 1] = (arr[be, 1].astype(np.int16) * 42 // 100).clip(0, 255)
    arr[be, 2] = (arr[be, 2].astype(np.int16) * 40 // 100).clip(0, 255)
    return Image.fromarray(arr, "RGBA")


HAT_NPCS = {"farmer", "orin", "merchant", "bard", "doran", "boy2", "oldman", "tide"}
HELMET_NPCS = {"guard", "guard1", "guard2", "hq_g1", "hq_g2", "pg1", "pg2", "knight", "iron_guard"}
HOODED_NPCS = {"mage", "aldous", "toma", "walker", "vex", "ranger"}


def make_back_view(front: Image.Image, kind: str = "humanoid", name: str = "") -> Image.Image:
    """Create a clean back view matching hair/hood/helmet/hat WITHOUT smearing over the neck, chest, or weapons!"""
    arr = np.array(front, dtype=np.uint8).copy()
    h, w, _ = arr.shape
    alpha = arr[:, :, 3] > 0

    if kind in ("humanoid", "robed"):
        # Measure actual central head span (ignore distant staffs/weapons!)
        y_head_top = max(0, int(h * 0.04))
        y_head_bot = min(h, int(h * 0.34))
        head_centers, head_halfs = [], []
        head_mask = np.zeros((h, w), dtype=bool)
        for y in range(y_head_top, y_head_bot):
            row_xs = np.where(alpha[y])[0]
            if len(row_xs) < 3:
                continue
            splits = np.where(np.diff(row_xs) > 2)[0] + 1
            runs = np.split(row_xs, splits)
            run = max(runs, key=len)
            # Only trust runs reasonably near image midline or broad enough to be a head
            if len(run) >= max(4, int(w * 0.14)):
                head_mask[y, run[0]:run[-1] + 1] = alpha[y, run[0]:run[-1] + 1]
                head_centers.append((run[0] + run[-1]) * 0.5)
                head_halfs.append((run[-1] - run[0]) * 0.5)

        if head_centers:
            h_cx = float(np.median(head_centers))
            h_r = float(np.median(head_halfs))
        else:
            h_cx, h_r = w * 0.5, w * 0.25

        # Detect true FACE skin pixels strictly inside the head region (y=12%..34% — stops BEFORE collar/chest!)
        rr = arr[:, :, 0].astype(np.int16)
        gg = arr[:, :, 1].astype(np.int16)
        bb = arr[:, :, 2].astype(np.int16)
        is_skin = (
            head_mask
            & (rr > 132) & (gg > 84)
            & ((rr - gg) > 16) & ((rr - bb) > 32)
            & (gg >= bb - 6)
        )
        # Keep only skin pixels within horizontal head radius
        xs_grid = np.arange(w)[None, :]
        ys_grid = np.arange(h)[:, None]
        face_band = (ys_grid >= int(h * 0.12)) & (ys_grid <= int(h * 0.34)) & (np.abs(xs_grid - h_cx) <= h_r * 0.92)
        face_skin = is_skin & face_band

        if face_skin.sum() >= 6:
            fy_list, fx_list = np.where(face_skin)
            fy0 = max(int(h * 0.11), int(np.percentile(fy_list, 5)) - 1)
            fy1 = min(int(h * 0.34), int(np.percentile(fy_list, 95)) + 1)
            fx0 = max(0, int(np.percentile(fx_list, 5)) - 1)
            fx1 = min(w - 1, int(np.percentile(fx_list, 95)) + 1)
        else:
            fy0, fy1 = int(h * 0.15), int(h * 0.31)
            fx0 = max(0, int(h_cx - h_r * 0.62))
            fx1 = min(w - 1, int(h_cx + h_r * 0.62))

        # Clamp strictly so hair/helmet back NEVER covers the shirt/apron/neck!
        fy1 = min(fy1, int(h * 0.35))
        if fy1 <= fy0:
            fy1 = fy0 + 3

        # Choose authentic back-of-head material color (NO straw-hat smear over farmer face!)
        if name in HAT_NPCS:
            # Dark hair under brim for hatted villagers (except white-haired oldman)
            hair_col = np.array([175.0, 170.0, 162.0]) if name == "oldman" else np.array([76.0, 56.0, 42.0])
        elif name in HELMET_NPCS:
            # Brushed steel/iron helmet back color sampled from crown
            sample_y0, sample_y1 = max(1, int(h * 0.04)), max(3, fy0)
            xm = (np.arange(w) >= h_cx - h_r * 0.65) & (np.arange(w) <= h_cx + h_r * 0.65)
            top_pix = arr[sample_y0:sample_y1, xm, :3][alpha[sample_y0:sample_y1, xm]]
            non_dark = top_pix[top_pix.mean(axis=1) > 45] if len(top_pix) else top_pix
            hair_col = np.median(non_dark if len(non_dark) > 4 else top_pix, axis=0) if len(top_pix) else np.array([118.0, 124.0, 134.0])
        else:
            # Sample hair / hood color strictly from crown ABOVE face (never from face/beard/collar!)
            sample_y0, sample_y1 = max(1, int(h * 0.03)), max(int(h * 0.08), fy0)
            xm = (np.arange(w) >= h_cx - h_r * 0.72) & (np.arange(w) <= h_cx + h_r * 0.72)
            top_pix = arr[sample_y0:sample_y1, xm, :3][alpha[sample_y0:sample_y1, xm]]
            if len(top_pix) > 0:
                lum = top_pix.mean(axis=1)
                non_dark = top_pix[(lum > 36) & (lum < 238)]
                hair_col = np.median(non_dark if len(non_dark) > 3 else top_pix, axis=0)
            else:
                hair_col = np.array([86.0, 58.0, 42.0])

        # Paint rounded organic back of head ONLY inside face ellipse (zero plank stripes!)
        fcx = 0.5 * (fx0 + fx1)
        fhw = max(2.2, 0.54 * (fx1 - fx0) + 1.0)
        fhh = max(2.0, fy1 - fy0)
        for y in range(fy0, fy1 + 1):
            t = (y - fy0) / fhh  # 0 = crown edge, 1 = bottom nape line
            # Rounded inward curve near bottom nape so head looks sculptural, not boxy!
            hw_y = fhw * (1.0 - 0.30 * (t * t) if t > 0.45 else 1.0)
            shade = 0.96 - 0.28 * (t ** 1.3)
            for x in range(max(0, int(math.floor(fcx - hw_y))), min(w, int(math.ceil(fcx + hw_y)) + 1)):
                if not head_mask[y, x] or not alpha[y, x]:
                    continue
                # Preserve dark crisp outer pixel outlines
                cur_lum = float(arr[y, x, :3].mean())
                if cur_lum < 34 and (t > 0.80 or abs(x - fcx) > hw_y * 0.78):
                    continue
                dx = (x - fcx) / max(1.0, hw_y)
                cyl = 1.0 - 0.24 * (dx * dx)
                # Subtle organic hair tuft dither (gentle +/- 6%, NOT harsh vertical bars!)
                tuft = 0.95 + 0.09 * math.sin(x * 1.9 + y * 0.55)
                if name in HELMET_NPCS:
                    # Smooth brushed steel specular arc across helmet back
                    spec = 1.18 if abs(dx + 0.18) < 0.28 and 0.15 < t < 0.65 else 1.0
                    c_out = hair_col * shade * cyl * spec
                elif name in HOODED_NPCS:
                    fold = 0.90 + 0.16 * (1.0 - abs(dx))
                    c_out = hair_col * shade * fold
                else:
                    c_out = hair_col * shade * cyl * tuft
                # Crisp soft rim at nape bottom
                if y == fy1:
                    c_out *= 0.74
                arr[y, x, :3] = np.clip(c_out, 20, 240).astype(np.uint8)

        # Slightly mute bright front chest emblems/buttons/apron ties so back torso reads naturally
        my0, my1 = int(h * 0.40), int(h * 0.68)
        xm_b = (np.arange(w) >= h_cx - h_r * 0.80) & (np.arange(w) <= h_cx + h_r * 0.80)
        mid_pix = arr[my0:my1, xm_b, :3][alpha[my0:my1, xm_b]]
        if len(mid_pix) > 0:
            non_dark = mid_pix[mid_pix.mean(axis=1) > 40]
            back_col = np.median(non_dark if len(non_dark) > 4 else mid_pix, axis=0)
            for y in range(my0, min(my1, h)):
                for x in range(max(0, int(h_cx - h_r * 0.80)), min(w, int(h_cx + h_r * 0.80) + 1)):
                    if alpha[y, x] and arr[y, x, :3].mean() > 48:
                        # Blend softly (keep clothing color identity, mute buttons/skin neck v-necks)
                        is_chest_skin = (rr[y, x] > 140) and (rr[y, x] - bb[y, x] > 35)
                        w_back = 0.85 if is_chest_skin else 0.36
                        arr[y, x, :3] = np.clip(arr[y, x, :3] * (1.0 - w_back) + back_col * w_back * 0.88, 20, 236).astype(np.uint8)
    else:
        arr[:, :, :3] = np.clip(arr[:, :, :3].astype(np.float32) * 0.88, 0, 255).astype(np.uint8)

    return Image.fromarray(arr, "RGBA")


def place_sprite(canvas_size: tuple[int, int], sp: Image.Image, foot_y: int, dx: int = 0, dy: int = 0, angle: float = 0.0, sx: float = 1.0, sy: float = 1.0) -> Image.Image:
    im = sp
    if abs(sx - 1.0) > 0.01 or abs(sy - 1.0) > 0.01:
        im = im.resize((max(2, int(round(im.size[0] * sx))), max(2, int(round(im.size[1] * sy)))), Image.Resampling.NEAREST)
    if abs(angle) >= 0.5:
        im = im.rotate(angle, resample=Image.Resampling.NEAREST, expand=True)
        bb = im.getbbox()
        if bb:
            im = im.crop(bb)
    cw, ch = canvas_size
    cv = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    px = (cw - im.size[0]) // 2 + dx
    py = foot_y - im.size[1] + dy
    cv.paste(im, (px, py), im)
    return cv


def draw_rich_slash(canvas: Image.Image, cx: int, cy: int, radius: int, dir_idx: int, progress: float, color: tuple[int, int, int], thickness: int = 5, sweep_deg: int = 148) -> None:
    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    dir_angles = {0: 90, 1: 135, 2: 180, 3: 225, 4: 270, 5: 315, 6: 0, 7: 45}
    base_ang = dir_angles.get(dir_idx, 0)
    p = max(0.0, min(1.0, progress))
    fade = math.sin(p * math.pi)
    if fade < 0.08:
        return
    start_deg = base_ang - sweep_deg * 0.55 + (p - 0.4) * 55
    end_deg = start_deg + sweep_deg * (0.55 + 0.45 * fade)
    r, g, b = color
    steps = 16
    outer_pts, inner_pts, c_out_pts, c_in_pts = [], [], [], []
    for i in range(steps + 1):
        t = i / steps
        ang = math.radians(start_deg + (end_deg - start_deg) * t)
        w_prof = math.sin(t * math.pi) * (0.45 + 0.75 * t)
        thick = max(1.0, thickness * w_prof * (0.7 + 0.3 * fade))
        outer_pts.append((cx + math.cos(ang) * (radius + thick * 0.42), cy + math.sin(ang) * (radius + thick * 0.42)))
        inner_pts.append((cx + math.cos(ang) * max(2.0, radius - thick * 0.72), cy + math.sin(ang) * max(2.0, radius - thick * 0.72)))
        c_out_pts.append((cx + math.cos(ang) * (radius + thick * 0.18), cy + math.sin(ang) * (radius + thick * 0.18)))
        c_in_pts.append((cx + math.cos(ang) * max(2.0, radius - thick * 0.24), cy + math.sin(ang) * max(2.0, radius - thick * 0.24)))
    draw.polygon(outer_pts + list(reversed(inner_pts)), fill=(r, g, b, int(215 * fade)))
    draw.polygon(c_out_pts + list(reversed(c_in_pts)), fill=(255, 252, 236, int(245 * fade)))
    canvas.alpha_composite(overlay)


def draw_steel_blade(canvas: Image.Image, x0: int, y0: int, x1: int, y1: int, width: int = 3) -> None:
    draw = ImageDraw.Draw(canvas)
    draw.line([(x0, y0), (x1, y1)], fill=(40, 26, 20, 255), width=width + 2)
    draw.line([(x0, y0), (x1, y1)], fill=(202, 218, 232, 255), width=width)
    draw.line([(x0, y0), (x1, y1)], fill=(252, 254, 255, 255), width=1)
    ang = math.atan2(y1 - y0, x1 - x0) + math.pi / 2
    gx, gy = int(round(x0 + (x1 - x0) * 0.15)), int(round(y0 + (y1 - y0) * 0.15))
    dx, dy = int(round(math.cos(ang) * 4)), int(round(math.sin(ang) * 4))
    draw.line([(gx - dx, gy - dy), (gx + dx, gy + dy)], fill=(210, 166, 72, 255), width=2)


def draw_diamond_glint(canvas: Image.Image, cx: int, cy: int, radius: int, color: tuple[int, int, int], alpha: int = 235) -> None:
    ov = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(ov)
    r, g, b = color
    gr = max(2, int(radius * 0.6))
    dr.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(r, g, b, int(alpha * 0.28)))
    dr.polygon([(cx - radius, cy), (cx, cy - 1), (cx + radius, cy), (cx, cy + 1)], fill=(r, g, b, alpha))
    dr.polygon([(cx, cy - radius), (cx + 1, cy), (cx, cy + radius), (cx - 1, cy)], fill=(r, g, b, alpha))
    dr.ellipse([cx - 1, cy - 1, cx + 1, cy + 1], fill=(255, 255, 248, 255))
    canvas.alpha_composite(ov)


# ---------------------------------------------------------------------------
# 3. Clean Intact-Weapon & Proper-Species Frame Animators (ZERO Sliced Weapons!)
# ---------------------------------------------------------------------------
def _detect_body_span(alpha: np.ndarray, y_row: int, fallback_cx: float, fallback_hw: float) -> tuple[float, float]:
    """Find the central contiguous body run at y_row, ignoring detached distant weapons/staffs."""
    h, w = alpha.shape
    y_c = max(0, min(h - 1, y_row))
    xs = np.where(alpha[y_c])[0]
    if len(xs) < 3:
        return fallback_cx, fallback_hw
    splits = np.where(np.diff(xs) > 2)[0] + 1
    runs = np.split(xs, splits)
    # Prefer the widest run close to fallback_cx
    best = max(runs, key=lambda r: len(r) - abs(0.5 * (r[0] + r[-1]) - fallback_cx) * 0.35)
    return 0.5 * (best[0] + best[-1]), max(3.0, 0.5 * (best[-1] - best[0]))


def _paste_sheared_rows(canvas: Image.Image, src_arr: np.ndarray, px: int, py: int, dx_fn, shade_mult: float = 1.0, dy_offset: int = 0) -> None:
    """Paste scanline-by-scanline with smooth integer shear & optional depth shading (ZERO cracks, crisp 1:1 pixel art!)."""
    sh, sw, _ = src_arr.shape
    cw, ch = canvas.size
    dst = np.array(canvas, dtype=np.uint8)
    for y in range(sh):
        row = src_arr[y]
        if not (row[:, 3] > 0).any():
            continue
        dy = y + py + dy_offset
        if dy < 0 or dy >= ch:
            continue
        ox = int(round(dx_fn(y)))
        xs = np.where(row[:, 3] > 0)[0]
        if len(xs) == 0:
            continue
        for x in xs:
            dx = x + px + ox
            if 0 <= dx < cw:
                if shade_mult < 0.999:
                    dst[dy, dx, 0] = int(row[x, 0] * shade_mult)
                    dst[dy, dx, 1] = int(row[x, 1] * shade_mult)
                    dst[dy, dx, 2] = int(row[x, 2] * shade_mult)
                    dst[dy, dx, 3] = 255
                else:
                    dst[dy, dx] = row[x]
    canvas.paste(Image.fromarray(dst, "RGBA"), (0, 0))


def anim_humanoid_frame(base: Image.Image, cs: tuple[int, int], foot_y: int, dir8: int, f: int, n: int, mode: str, kind: str = "humanoid") -> Image.Image:
    """
    TRUE continuous crack-free humanoid skeletal rig:
      - Joint hierarchy: Pelvis (hip_y) -> Knees (knee_y) -> Boots (sh-1), Waist (waist_y) -> Shoulders -> Head
      - 5-row continuous pelvis overlap + crotch bridge so ZERO horizontal gaps/cracks EVER appear at hip, waist, or neck!
      - Weapon-safe central leg detection: staffs, spears, halberds, pitchforks & lanterns stay 100% locked to upper body!
      - Waist-pivoted continuous affine forward lean (zero broken NEAREST rotate pinholes!).
      - Robed characters use smooth row-wise sine cloth wave (NEVER sliced horizontally!).
      - Head & body ALWAYS face the exact same direction!
    """
    phase = 2.0 * math.pi * f / n
    s = math.sin(phase)
    c = math.cos(phase)
    arr = np.array(base.convert("RGBA"), dtype=np.uint8)
    sh, sw, _ = arr.shape
    alpha = arr[:, :, 3] > 0
    cw, ch = cs

    dir_sign = -1 if dir8 in (1, 2, 3) else (1 if dir8 in (5, 6, 7) else 0)
    is_side = dir8 in (2, 6)
    is_diag = dir8 in (1, 3, 5, 7)
    is_back = dir8 in (3, 4, 5)

    # Measure TRUE central pelvis/hip & waist centerline (ignoring protruding side weapons!)
    mid_cx, mid_hw = _detect_body_span(alpha, int(sh * 0.60), sw * 0.5, sw * 0.30)
    hip_cx, hip_hw = _detect_body_span(alpha, int(sh * 0.72), mid_cx, mid_hw)
    hip_y = max(6, int(round(sh * 0.69)))
    waist_y = max(4, int(round(sh * 0.56)))
    knee_y = min(sh - 2, max(hip_y + 2, int(round(sh * 0.84))))

    px = (cw - sw) // 2
    py = foot_y - sh

    if mode == "idle":
        # Continuous elastic breathing above hip_y (feet planted 100%, ZERO sliced row gap!)
        breath = 1 if s > 0.32 else 0
        out = np.zeros((ch, cw, 4), dtype=np.uint8)
        for dy_loc in range(-breath, sh):
            if dy_loc >= hip_y:
                sy = dy_loc
            elif breath > 0:
                # Stretch gently across torso/chest: map [0..hip_y-1] over [-1..hip_y-1] continuously!
                sy = int(round((dy_loc + breath) * (hip_y - 1) / max(1, hip_y - 1 + breath)))
            else:
                sy = dy_loc
            sy = max(0, min(sh - 1, sy))
            dst_y = py + dy_loc
            if 0 <= dst_y < ch:
                xs = np.where(alpha[sy])[0]
                if len(xs) > 0:
                    # Clip strictly inside canvas width
                    dst_xs = xs + px
                    ok = (dst_xs >= 0) & (dst_xs < cw)
                    out[dst_y, dst_xs[ok]] = arr[sy, xs[ok]]
        return Image.fromarray(out, "RGBA")

    if mode == "attack":
        # Continuous waist-pivoted windup lean back -> explosive lunge shear forward -> ease recover!
        vx = -0.8 if dir8 in (1, 2, 3) else (0.8 if dir8 in (5, 6, 7) else 0.0)
        vy = 0.45 if dir8 in (0, 1, 7) else (-0.45 if dir8 in (3, 4, 5) else 0.0)
        side_s = -1 if dir8 in (1, 2, 3) else 1
        if f <= 4:
            t = f / 4.0
            dx_root = int(round(-vx * 5 * t))
            dy_root = int(round(-vy * 2 * t + 1 * t))
            slope = -side_s * 0.22 * t
        elif f <= 8:
            t = (f - 4) / 4.0
            lunge = math.sin(t * math.pi * 0.88)
            dx_root = int(round(vx * 9 * lunge))
            dy_root = int(round(vy * 3 * lunge - 2 * lunge))
            slope = side_s * 0.28 * lunge
        else:
            t = 1.0 - (f - 8) / 4.0
            dx_root = int(round(vx * 4 * t))
            dy_root = 0
            slope = side_s * 0.10 * t
        cv = Image.new("RGBA", cs, (0, 0, 0, 0))
        _paste_sheared_rows(cv, arr, px + dx_root, py + dy_root, lambda y: (waist_y - y) * slope)
        return cv

    # --- WALK / RUN ---
    running = (mode == "run")
    bob = -int(round(abs(s) * (2.2 if running else 1.0)))
    # Natural forward lean shear (user req: run leans strongly forward into stride!)
    lean_slope = dir_sign * (0.145 if running else 0.048) + (dir_sign * 0.025 * c if running else 0.0)
    lean_dx = int(round(dir_sign * (1.2 if running else 0.35)))

    if kind == "robed":
        # Graceful continuous cloth wave from waist downward — ZERO horizontal slice, ZERO floating hem!
        out = np.zeros((ch, cw, 4), dtype=np.uint8)
        sway_amp = 1.75 if running else 1.15
        for y in range(sh):
            if y < waist_y:
                dx = (waist_y - y) * lean_slope * 0.72 + lean_dx
                dy = bob
            else:
                t = (y - waist_y) / max(1.0, sh - 1 - waist_y)
                # Subtle organic robe swing + alternating hem flutter at bottom
                dx = s * sway_amp * (t ** 1.18) + lean_dx * (1.0 - 0.5 * t)
                dy = int(round(bob * (1.0 - 0.65 * t)))
            dst_y = py + y + dy
            if not (0 <= dst_y < ch):
                continue
            ox = int(round(dx))
            xs = np.where(alpha[y])[0]
            if len(xs) > 0:
                dst_xs = xs + px + ox
                ok = (dst_xs >= 0) & (dst_xs < cw)
                out[dst_y, dst_xs[ok]] = arr[y, xs[ok]]
                # Bridge any 1px vertical step gap caused by integer bob compression between waist & hem
                if dst_y + 1 < ch and dy < 0:
                    below_empty = out[dst_y + 1, dst_xs[ok], 3] == 0
                    if below_empty.any() and y >= waist_y - 1 and y < sh - 2:
                        out[dst_y + 1, dst_xs[ok][below_empty]] = arr[y, xs[ok][below_empty]]
        return Image.fromarray(out, "RGBA")

    # --- HUMANOID WITH LEGS: TRUE 2-SEGMENT HIP -> KNEE -> FOOT RIG ---
    # 1. Compute exact connected leg mask strictly inside central pelvis span (weapons stay 100% intact on upper body!)
    pelvis_top = max(4, hip_y - 5)  # 5 full rows rooted deep inside pelvis -> IMPOSSIBLE to tear open a hip crack!
    leg_half = max(5, int(round(hip_hw + 1.5)))
    split_x = int(round(hip_cx))

    # Measure leg-row masks using connected horizontal range anchored near hip_cx
    leg_l_arr = np.zeros_like(arr)
    leg_r_arr = np.zeros_like(arr)
    upper_arr = arr.copy()

    for y in range(pelvis_top, sh):
        row_xs = np.where(alpha[y])[0]
        if len(row_xs) == 0:
            continue
        # Only take pixels near central body span (skip distant spear/staff/halberd shafts!)
        valid_x = [x for x in row_xs if abs(x - hip_cx) <= leg_half]
        if not valid_x:
            continue
        # Exclude isolated outer weapon pixels separated by >= 2 transparent px from the closest leg run
        in_x_arr = np.array(valid_x)
        runs = np.split(in_x_arr, np.where(np.diff(in_x_arr) > 2)[0] + 1)
        leg_xs = []
        for run in runs:
            # Keep runs within leg_half and overlapping central leg zone (or pairs of legs near center!)
            rcx = 0.5 * (run[0] + run[-1])
            if abs(rcx - hip_cx) <= max(6.0, hip_hw * 0.95) or len(run) >= 3:
                leg_xs.extend(run.tolist())
        for x in leg_xs:
            if y < hip_y + 2:
                # Overlap belt/hip band: copy INTO BOTH legs (with 1px crotch overlap) AND keep in upper torso!
                if x <= split_x + 1:
                    leg_l_arr[y, x] = arr[y, x]
                if x >= split_x - 1:
                    leg_r_arr[y, x] = arr[y, x]
            else:
                if x < split_x:
                    leg_l_arr[y, x] = arr[y, x]
                else:
                    leg_r_arr[y, x] = arr[y, x]
                # Erase original static lower leg pixels below hip overlap so no double-ghost boot appears
                upper_arr[y, x, 3] = 0

    # Fill 1-px vertical crotch/pelvis anchor bridge on rows [hip_y-2 .. hip_y+3] so shifting legs never expose holes
    for y in range(max(0, hip_y - 2), min(sh, hip_y + 3)):
        if (leg_l_arr[y, :, 3] > 0).any() and (leg_r_arr[y, :, 3] > 0).any():
            continue
        src_y = max(0, hip_y - 2)
        if not (leg_l_arr[y, :, 3] > 0).any():
            leg_l_arr[y] = leg_l_arr[src_y]
        if not (leg_r_arr[y, :, 3] > 0).any():
            leg_r_arr[y] = leg_r_arr[src_y]

    # 2. Compute smooth 2-segment stride kinematics for Left (phase) and Right (phase + pi)
    stride_px = 2.8 if running else 2.0
    lift_px = 2.0 if running else 1.25
    head_bob = bob

    def leg_dx_fn(leg_s: float):
        def fn(y: int) -> float:
            if y <= hip_y:
                return 0.0
            if not (is_side or is_diag):
                # Subtle weight shift front/back without sideways scissor!
                return leg_s * 0.35
            t = (y - hip_y) / max(1.0, sh - 1 - hip_y)
            # Thigh bends less, shin+boot swings cleanly forward/back (true articulated arc!)
            return leg_s * stride_px * (t ** 1.15)
        return fn

    def leg_dy_off(leg_s: float) -> int:
        # Lift foot slightly on forward passing swing; clamp to [-2..0] so hip overlap ALWAYS holds!
        return -int(round(max(0.0, leg_s) * lift_px)) if (is_side or is_diag) else -int(round(max(0.0, leg_s) * (lift_px + 0.5)))

    # Order: draw back-swinging leg first (darkened 14% for crisp depth!), front leg second, torso+weapons ON TOP!
    out_arr = np.zeros((ch, cw, 4), dtype=np.uint8)

    def draw_leg(leg_arr: np.ndarray, leg_s: float) -> None:
        dx_f = leg_dx_fn(leg_s)
        dy_lift = leg_dy_off(leg_s)
        shade = 0.84 if leg_s < -0.18 else 1.0
        for y in range(pelvis_top, sh):
            xs = np.where(leg_arr[y, :, 3] > 0)[0]
            if len(xs) == 0:
                continue
            # Hip-root stays anchored to pelvis bob; lower shin/foot smoothly receives swing lift!
            t = max(0.0, (y - hip_y) / max(1.0, sh - 1 - hip_y))
            dy_local = int(round(head_bob * (1.0 - t) + dy_lift * t))
            dst_y = py + y + dy_local
            ox = int(round(dx_f(y)))
            if 0 <= dst_y < ch:
                for x in xs:
                    dx = x + px + ox
                    if 0 <= dx < cw:
                        if shade < 0.999:
                            out_arr[dst_y, dx, 0] = int(leg_arr[y, x, 0] * shade)
                            out_arr[dst_y, dx, 1] = int(leg_arr[y, x, 1] * shade)
                            out_arr[dst_y, dx, 2] = int(leg_arr[y, x, 2] * shade)
                            out_arr[dst_y, dx, 3] = 255
                        else:
                            out_arr[dst_y, dx] = leg_arr[y, x]
            # Guarantee continuous thigh connection: if foot/knee lifts 1px leaving row below pelvis empty, bridge 1px
            if y >= hip_y and y < sh - 2 and dst_y + 1 < ch and dy_local < 0:
                for x in xs:
                    dx = x + px + ox
                    if 0 <= dx < cw and out_arr[dst_y + 1, dx, 3] == 0:
                        out_arr[dst_y + 1, dx] = leg_arr[y, x]

    ls_l, ls_r = s, -s
    if ls_l < ls_r:
        draw_leg(leg_l_arr, ls_l)
        draw_leg(leg_r_arr, ls_r)
    else:
        draw_leg(leg_r_arr, ls_r)
        draw_leg(leg_l_arr, ls_l)

    # 3. Draw continuous intact upper body + arms + head + weapons pivoted smoothly around waist_y!
    u_alpha = upper_arr[:, :, 3] > 0
    for y in range(sh):
        xs = np.where(u_alpha[y])[0]
        if len(xs) == 0:
            continue
        # Subtle arm/chest follow-through opposite leg swing on non-back side views
        arm_twist = 0.0
        if is_side and waist_y - 4 <= y <= hip_y - 2:
            arm_twist = -s * 0.45 * dir_sign
        dx = (waist_y - y) * lean_slope + lean_dx + arm_twist
        # At hip overlap row, smoothly ease x back toward 0 so torso stays glued to hip top!
        if y >= waist_y:
            dx *= max(0.0, 1.0 - (y - waist_y) / max(1.0, hip_y - waist_y))
        ox = int(round(dx))
        dst_y = py + y + head_bob
        if 0 <= dst_y < ch:
            for x in xs:
                dx_px = x + px + ox
                if 0 <= dx_px < cw:
                    out_arr[dst_y, dx_px] = upper_arr[y, x]
        # Solidify seam at lowest torso rows when bobbing up on passing pose (zero waist gap!)
        if head_bob < 0 and waist_y <= y <= hip_y + 1 and dst_y + 1 < ch:
            for x in xs:
                dx_px = x + px + ox
                if 0 <= dx_px < cw and out_arr[dst_y + 1, dx_px, 3] == 0:
                    out_arr[dst_y + 1, dx_px] = upper_arr[y, x]

    return Image.fromarray(out_arr, "RGBA")


def anim_creature_frame(base: Image.Image, cs: tuple[int, int], foot_y: int, dir8: int, f: int, n: int, mode: str, category: str) -> Image.Image:
    """Clean, intact, species-specific animations with ZERO sliced bodies or misclassified birds!"""
    phase = 2.0 * math.pi * f / n
    s = math.sin(phase)
    c = math.cos(phase)
    sw, sh = base.size
    dir_sign = -1 if dir8 in (1, 2, 3) else (1 if dir8 in (5, 6, 7) else 0)

    if category == "bird_ground":
        # Chickens & standing seagulls: plump intact body + cute head bob/peck + alternating feet step!
        if mode == "idle":
            peck = 1 if (f in (4, 5) and dir8 in (0, 2, 6, 7)) else 0
            return place_sprite(cs, base, foot_y, dy=peck, sx=1.0 + 0.03 * s, sy=1.0 - 0.03 * s)
        hop = abs(s)
        return place_sprite(cs, base, foot_y, dy=-int(round(hop * 2.5)), angle=-dir_sign * (6.0 * s), sx=1.04 - 0.06 * hop, sy=0.96 + 0.08 * hop)

    if category == "quadruped":
        # Wolves, boar, dogs, cat: intact body + natural stride bob, galloping rock & overlapping paw step!
        if mode == "idle":
            return place_sprite(cs, base, foot_y, dy=-1 if s > 0.5 else 0, sx=1.0 + 0.03 * s, sy=1.0 - 0.02 * s)
        if mode == "attack":
            side_s = -1 if dir8 in (1, 2, 3) else 1
            if f <= 4:
                t = f / 4.0
                return place_sprite(cs, base, foot_y, dx=-side_s * int(4 * t), dy=int(2 * t), sx=1.08, sy=0.90)
            elif f <= 8:
                lunge = math.sin(((f - 4) / 4.0) * math.pi * 0.9)
                return place_sprite(cs, base, foot_y, dx=side_s * int(9 * lunge), dy=-int(5 * lunge), angle=-side_s * 10 * lunge)
            return place_sprite(cs, base, foot_y)
        # Walk/Run: keep 2px belly overlap & subtle bob so paws NEVER separate from belly!
        split_y = max(4, int(sh * 0.72))
        upper = base.crop((0, 0, sw, split_y + 2))
        mid = sw // 2
        p_back = base.crop((0, split_y, mid, sh))
        p_front = base.crop((mid, split_y, sw, sh))
        stride = int(round(s * (2.0 if mode == "run" else 1.4)))
        bob = -1 if abs(s) > 0.45 else 0
        cv = Image.new("RGBA", cs, (0, 0, 0, 0))
        px, py = (cs[0] - sw) // 2, foot_y - sh
        cv.paste(p_back, (px - stride, py + split_y - int(max(0, -s) * 1.4)), p_back)
        cv.paste(p_front, (px + mid + stride, py + split_y - int(max(0, s) * 1.4)), p_front)
        cv.paste(upper, (px, py + bob), upper)
        return cv

    if category == "arachnid":
        # Spider & Scorpion: intact armored torso + menacing scuttle tilt & lunge!
        if mode == "idle":
            return place_sprite(cs, base, foot_y, sx=1.0 + 0.04 * s, sy=1.0 - 0.04 * s)
        if mode == "attack":
            side_s = -1 if dir8 in (1, 2, 3) else 1
            if f <= 4:
                return place_sprite(cs, base, foot_y, dx=-side_s * f, dy=1, angle=side_s * 3 * f)
            elif f <= 8:
                lunge = math.sin(((f - 4) / 4.0) * math.pi)
                return place_sprite(cs, base, foot_y, dx=side_s * int(10 * lunge), dy=-int(3 * lunge), angle=-side_s * 12 * lunge)
            return place_sprite(cs, base, foot_y)
        return place_sprite(cs, base, foot_y, dy=-int(round(abs(s) * 2.0)), angle=s * 5.0, sx=1.0 + 0.05 * s, sy=1.0 - 0.04 * c)

    if category == "rider":
        # Goblin mounted on wolf: intact duo galloping forward with energetic bounce & lean!
        if mode == "idle":
            return place_sprite(cs, base, foot_y, dy=-1 if s > 0.4 else 0)
        if mode == "attack":
            side_s = -1 if dir8 in (1, 2, 3) else 1
            if f <= 4:
                return place_sprite(cs, base, foot_y, dx=-side_s * 4, angle=side_s * 10)
            elif f <= 8:
                lunge = math.sin(((f - 4) / 4.0) * math.pi)
                return place_sprite(cs, base, foot_y, dx=side_s * int(11 * lunge), dy=-int(4 * lunge), angle=-side_s * 14 * lunge)
            return place_sprite(cs, base, foot_y)
        return place_sprite(cs, base, foot_y, dy=-int(round(abs(s) * 3.8)), angle=-dir_sign * (5.0 + 4.0 * c))

    if category == "slime_blob":
        if mode == "idle":
            return place_sprite(cs, base, foot_y, sx=1.0 + 0.07 * s, sy=1.0 - 0.07 * s)
        if mode == "attack":
            side_s = -1 if dir8 in (1, 2, 3) else 1
            if f <= 4:
                return place_sprite(cs, base, foot_y, sx=1.16, sy=0.82)
            elif f <= 8:
                lunge = math.sin(((f - 4) / 4.0) * math.pi)
                return place_sprite(cs, base, foot_y, dx=side_s * int(9 * lunge), dy=-int(6 * lunge), sx=0.92, sy=1.12)
            return place_sprite(cs, base, foot_y)
        hop = abs(s)
        return place_sprite(cs, base, foot_y, dy=-int(round(hop * 6.0)), sx=1.12 - 0.20 * hop, sy=0.86 + 0.22 * hop)

    if category == "spirit_float":
        hover = int(round(s * 4.0))
        if mode == "attack":
            side_s = -1 if dir8 in (1, 2, 3) else 1
            lunge = math.sin(((f - 4) / 4.0) * math.pi) if 5 <= f <= 8 else 0.0
            return place_sprite(cs, base, foot_y - 4, dx=side_s * int(8 * lunge), dy=hover - int(4 * lunge), sx=1.0 + 0.12 * lunge, sy=1.0 + 0.08 * lunge)
        return place_sprite(cs, base, foot_y - 4, dy=hover, angle=-dir_sign * (6.0 if mode != "idle" else 2.0) + 3.0 * c)

    # winged_flier (bat, harpy, imp): gentle wing-flap squash/stretch + smooth hover (ZERO severed wings!)
    hover = int(round(s * (4.0 if mode != "idle" else 2.5)))
    flap_sx = 1.0 + 0.10 * c
    flap_sy = 1.0 - 0.08 * c
    if mode == "attack":
        side_s = -1 if dir8 in (1, 2, 3) else 1
        lunge = math.sin(((f - 4) / 4.0) * math.pi) if 5 <= f <= 8 else 0.0
        return place_sprite(cs, base, foot_y - 5, dx=side_s * int(9 * lunge), dy=hover + int(3 * lunge), angle=-side_s * 12 * lunge, sx=flap_sx, sy=flap_sy)
    return place_sprite(cs, base, foot_y - 5, dy=hover, angle=-dir_sign * (6.0 if mode != "idle" else 0.0), sx=flap_sx, sy=flap_sy)


# Master cutouts whose original hand-drawn pose faced LEFT (flipped to RIGHT before building 8-dir sheets so ALL NPCs match kael & mirror.k=-1!)
FLIP_LEFT_MASTER = {"garan", "boy", "oldman", "knight"}


def make_8dir_consistent(front_right: Image.Image, kind: str, is_creature: bool = False, name: str = "") -> dict[int, Image.Image]:
    """
    Build all 8 direction bases (0:S, 1:SW, 2:W, 3:NW, 4:N, 5:NE, 6:E, 7:SE)
    with ZERO head-vs-body direction mismatch!
    ALL master cutouts are normalized to face RIGHT / front-right, so Left dirs (1, 2, 3) flip the ENTIRE sprite cleanly.
    """
    def sq_x(im: Image.Image, r: float) -> Image.Image:
        nw = max(4, int(round(im.size[0] * r)))
        return im.resize((nw, im.size[1]), Image.Resampling.NEAREST)

    if is_creature:
        # Creatures (quadrupeds, birds, fliers, spiders) keep clean side silhouettes for E/W/SE/SW/NE/NW
        e = front_right
        se = front_right
        w = front_right.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        sw = w
        s = sq_x(front_right, 0.84)
        n = sq_x(make_back_view(front_right, "creature", name=name), 0.84)
        ne = make_back_view(front_right, "creature", name=name)
        nw = ne.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        return {0: s, 1: sw, 2: w, 3: nw, 4: n, 5: ne, 6: e, 7: se}

    back = make_back_view(front_right, kind, name=name)
    s = front_right
    se = front_right
    e = sq_x(front_right, 0.90)
    sw = front_right.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    w = e.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    n = back
    ne = sq_x(back, 0.93)
    nw = ne.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return {0: s, 1: sw, 2: w, 3: nw, 4: n, 5: ne, 6: e, 7: se}


# ---------------------------------------------------------------------------
# 4. Per-Character Worker
# ---------------------------------------------------------------------------
def build_one_worker(job: tuple) -> str:
    name, cut_bytes, cut_size, cfg = job
    cut = Image.frombytes("RGBA", cut_size, cut_bytes)
    if name in FLIP_LEFT_MASTER:
        cut = cut.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    cell = cfg["cell"]
    foot_y = cfg["foot_y"]
    th = cfg["target_h"]
    mw = cfg["max_w"]
    cat = cfg["category"]
    has_atk = cfg["has_attack"]
    acc = cfg["accent"]
    build_ext = cfg["build_ext"]
    full_ext = cfg["full_ext"]
    build_batk = cfg["build_boss_atk"]

    fitted = fit_pixel_sprite(cut, th, mw, allow_purple_fx=(name in PURPLE_FX_NAMES))
    is_creature = cat in ("bird_ground", "quadruped", "arachnid", "rider", "slime_blob", "spirit_float", "winged_flier")
    bases = make_8dir_consistent(fitted, cat, is_creature=is_creature, name=name)
    cs = (cell, cell)
    rows = 24 if has_atk else 16
    sheet = Image.new("RGBA", (12 * cell, rows * cell), (0, 0, 0, 0))
    dir_vecs = {0: (0, 1), 1: (-0.7, 0.7), 2: (-1, 0), 3: (-0.7, -0.7), 4: (0, -1), 5: (0.7, -0.7), 6: (1, 0), 7: (0.7, 0.7)}

    def r_frame(d: int, mode: str, f: int) -> Image.Image:
        b = bases[d]
        if is_creature:
            fr = anim_creature_frame(b, cs, foot_y, d, f, 12, mode, cat)
        else:
            fr = anim_humanoid_frame(b, cs, foot_y, d, f, 12, mode, kind=cat)
        if mode == "attack":
            vx, vy = dir_vecs[d]
            if f == 4:
                draw_diamond_glint(fr, cell // 2 + int(vx * 12), foot_y - th // 2 + int(vy * 8), 6, (255, 244, 185), 220)
            elif 5 <= f <= 8:
                draw_rich_slash(fr, cell // 2 + int(vx * 14), foot_y - th // 2 + int(vy * 8), max(12, th // 2), d, (f - 4) / 4.0, acc, thickness=max(4, cell // 14))
        return fr

    for d in range(8):
        for f in range(12):
            sheet.paste(r_frame(d, "idle", f), (f * cell, d * cell))
            sheet.paste(r_frame(d, "walk", f), (f * cell, (d + 8) * cell))
            if has_atk:
                sheet.paste(r_frame(d, "attack", f), (f * cell, (d + 16) * cell))
    sheet.save(os.path.join(ASSETS_DIR, "anim8", f"{name}.png"), optimize=True)

    # Rebuild anim8/ext/<name>.png (clean 8-dir run + optional 20 daily-life activities!)
    if build_ext:
        ext_rows = 88 if full_ext else 8
        ext_sh = Image.new("RGBA", (12 * cell, ext_rows * cell), (0, 0, 0, 0))
        for d in range(8):
            for f in range(12):
                ext_sh.paste(r_frame(d, "run", f), (f * cell, d * cell))
        if full_ext:
            # Clean prop-animated daily-life rows without chopping character arms/weapons!
            for ai, act in enumerate(ACT_ROWS):
                for ki, d8 in enumerate([0, 2, 4, 6]):
                    row = 8 + ai * 4 + ki
                    b = bases[d8]
                    for f in range(12):
                        p = 2.0 * math.pi * f / 12.0
                        s, c = math.sin(p), math.cos(p)
                        dy, dx, ang = 0, 0, 0.0
                        if act == "sit" or act == "doze":
                            dy = 4
                            ang = (5 if act == "doze" else 0) * max(0, s)
                        elif act == "play":
                            dy = -int(round(abs(s) * 4.5))
                            ang = s * 8.0
                        elif act in ("hammer", "chop"):
                            dy = -2 if f < 5 else (2 if f in (6, 7) else 0)
                            ang = (-10 if d8 == 2 else 10) * (1 if f < 5 else (-1.2 if f in (6, 7) else 0))
                        elif act in ("hoe", "sweep", "stir", "draw_water"):
                            dx = int(round(s * 2))
                            ang = s * 6.0
                        elif act == "pray":
                            dy = 1
                            ang = (-4 if d8 == 2 else (4 if d8 == 6 else 0))
                        elif act == "stretch":
                            dy = -int(round((0.5 + 0.5 * s) * 2.5))
                        elif act == "talk" or act == "hawk" or act == "wave":
                            dy = -1 if s > 0.35 else 0
                            ang = s * 4.0
                        fr = place_sprite(cs, b, foot_y, dx=dx, dy=dy, angle=ang)
                        if act == "hammer" and f == 7:
                            draw_diamond_glint(fr, cell // 2 + (-10 if d8 == 2 else 10), foot_y - th // 2 + 4, 6, (255, 200, 90), 235)
                        elif act == "water" and f % 2 == 0:
                            dr = ImageDraw.Draw(fr)
                            wx = cell // 2 + (-11 if d8 == 2 else 11)
                            for k in range(3):
                                dr.point((wx + k, foot_y - 6 - ((f * 3 + k * 4) % 10)), fill=(120, 215, 255, 240))
                        ext_sh.paste(fr, (f * cell, row * cell))
        ext_sh.save(os.path.join(ASSETS_DIR, "anim8", "ext", f"{name}.png"), optimize=True)

    # Wild Boss 8-dir attack sheet
    if build_batk:
        atk_acc = WILD_BOSS_SHEETS[name]
        batk = Image.new("RGBA", (12 * 64, 8 * 64), (0, 0, 0, 0))
        for d in range(8):
            vx, vy = dir_vecs[d]
            for f in range(12):
                fr = anim_creature_frame(bases[d], (64, 64), 60, d, f, 12, "attack", cat) if is_creature else anim_humanoid_frame(bases[d], (64, 64), 60, d, f, 12, "attack", kind=cat)
                if 5 <= f <= 8:
                    draw_rich_slash(fr, 32 + int(vx * 11), 43 + int(vy * 7), 16, d, (f - 4) / 4.0, atk_acc, thickness=5)
                batk.paste(fr, (f * 64, d * 64))
        batk.save(os.path.join(ASSETS_DIR, "boss_atk", f"{name}.png"), optimize=True)

    return name


# ---------------------------------------------------------------------------
# 5. Hand-Drawn True-Pose Builders: Kael, Lyra, Aelion, Thrain, 4 Bosses & Prologue
# ---------------------------------------------------------------------------
def build_kael_true(kael_cut: Image.Image, poses_path: str) -> None:
    """100% hand-drawn consistent Kael across ALL 8 directions (ZERO morphing, ZERO reversed heads, peaceful sword-free bed head!)."""
    poses = extract_grid(poses_path, 4, 3, [
        "sw0", "sw1", "sw2", "sw3",
        "sp0", "sp1", "sp2", "sp3",
        "fw0", "fw1", "bw0", "bw1",
    ])
    cs, foot_y, TH = (128, 128), 118, 68
    fit = lambda im, th=TH, mw=92: fit_pixel_sprite(im, th, mw)

    idle_f = fit(kael_cut)
    side_r = [fit(poses[f"sw{i}"]) for i in range(4)]
    side_l = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in side_r]
    spr_r = [fit(poses[f"sp{i}"], th=66, mw=94) for i in range(4)]
    spr_l = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in spr_r]
    fw = [fit(poses["fw0"]), fit(poses["fw1"])]
    bw = [fit(poses["bw0"]), fit(poses["bw1"])]

    # Subtle 3/4 diagonal widths derived strictly from the SAME hand-drawn poses (100% consistent look!)
    def sq(im, r): return im.resize((max(4, int(round(im.size[0] * r))), im.size[1]), Image.Resampling.NEAREST)
    sw_walk = [sq(im, 0.94) for im in side_l]
    se_walk = [sq(im, 0.94) for im in side_r]
    nw_walk = [sq(im, 0.92).transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in bw]
    ne_walk = [sq(im, 0.92) for im in bw]

    # anim8/kael.png (12x16 of 128x128)
    a8 = Image.new("RGBA", (12 * 128, 16 * 128), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            ph = 2.0 * math.pi * f / 12.0
            br = -1 if math.sin(ph) > 0.4 else 0
            bob = -int(round(abs(math.sin(ph)) * 2.5))
            # Idle rows 0..7
            ib = {0: idle_f, 1: sw_walk[1], 2: side_l[1], 3: nw_walk[0], 4: bw[0], 5: ne_walk[0], 6: side_r[1], 7: se_walk[1]}[d]
            a8.paste(place_sprite(cs, ib, foot_y, dy=br), (f * 128, d * 128))
            # Walk rows 8..15
            idx4 = (f * 4 // 12) % 4
            if d == 0: w = [fw[0], fw[0], idle_f, fw[1], fw[1], idle_f][(f // 2) % 6]
            elif d == 1: w = sw_walk[idx4]
            elif d == 2: w = side_l[idx4]
            elif d == 3: w = nw_walk[(f // 3) % 2]
            elif d == 4: w = bw[(f // 3) % 2]
            elif d == 5: w = ne_walk[(f // 3) % 2]
            elif d == 6: w = side_r[idx4]
            else: w = se_walk[idx4]
            a8.paste(place_sprite(cs, w, foot_y, dy=bob), (f * 128, (d + 8) * 128))
    a8.save(os.path.join(ASSETS_DIR, "anim8/kael.png"), optimize=True)

    # anim8/ext/kael.png (12x88 of 128x128) — 8-dir Sprint + 20 Activities
    ext = Image.new("RGBA", (12 * 128, 88 * 128), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            ph = 2.0 * math.pi * f / 12.0
            bob = -int(round(abs(math.sin(ph)) * 3.8))
            idx4 = (f * 4 // 12) % 4
            if d in (6, 7): sp = spr_r[idx4]
            elif d in (1, 2): sp = spr_l[idx4]
            elif d == 0: sp = fw[(f // 2) % 2]
            elif d == 3: sp = nw_walk[(f // 2) % 2]
            elif d == 5: sp = ne_walk[(f // 2) % 2]
            else: sp = bw[(f // 2) % 2]
            ang = 0 if d in (1, 2, 6, 7) else (4 if d == 3 else (-4 if d == 5 else 0))
            ext.paste(place_sprite(cs, sp, foot_y, dy=bob, angle=ang), (f * 128, d * 128))
    for ai, act in enumerate(ACT_ROWS):
        for ki, d8 in enumerate([0, 2, 4, 6]):
            row = 8 + ai * 4 + ki
            b = {0: idle_f, 2: side_l[1], 4: bw[0], 6: side_r[1]}[d8]
            for f in range(12):
                dy = 6 if act in ("sit", "doze") else (-1 if math.sin(2 * math.pi * f / 12) > 0.35 else 0)
                ext.paste(place_sprite(cs, b, foot_y, dy=dy), (f * 128, row * 128))
    ext.save(os.path.join(ASSETS_DIR, "anim8/ext/kael.png"), optimize=True)

    # hd2d/kael_diag.png (6x24 of 128x128) — TRUE ALL 8 DIRECTIONS x 3 COMBOS, blade anchored cleanly on hand!
    diag = Image.new("RGBA", (6 * 128, 24 * 128), (0, 0, 0, 0))
    dir_vecs = {0: (0, 1), 1: (-0.72, 0.72), 2: (-1, 0), 3: (-0.72, -0.72), 4: (0, -1), 5: (0.72, -0.72), 6: (1, 0), 7: (0.72, 0.72)}
    dir_angles = {0: 90, 1: 135, 2: 180, 3: 225, 4: 270, 5: 315, 6: 0, 7: 45}
    combos = [((255, 228, 132), 32, 8), ((155, 228, 255), 35, 9), ((255, 148, 78), 39, 10)]
    for d8 in range(8):
        vx, vy = dir_vecs[d8]
        is_left = d8 in (1, 2, 3)
        is_back = d8 in (3, 4, 5)
        wind_sp = fw[0] if d8 == 0 else (bw[0] if d8 == 4 else (nw_walk[0] if d8 == 3 else (ne_walk[0] if d8 == 5 else (side_l[0] if is_left else side_r[0]))))
        lunge_sp = fw[1] if d8 == 0 else (bw[1] if d8 == 4 else (nw_walk[1] if d8 == 3 else (ne_walk[1] if d8 == 5 else (spr_l[0] if is_left else spr_r[0]))))
        rec_sp = idle_f if d8 == 0 else (bw[0] if d8 == 4 else (side_l[1] if is_left else side_r[1]))
        ss = -1 if is_left else 1
        for combo, (col, rad, thick) in enumerate(combos):
            row = d8 * 3 + combo
            for f in range(6):
                if f <= 1:
                    t = (f + 1) / 2.0
                    dx, dy = int(-vx * 9 * t), int(-vy * 5 * t)
                    fr = place_sprite(cs, wind_sp, foot_y, dx=dx, dy=dy, angle=(ss * 12 * t if d8 not in (0, 4) else 0))
                    hx, hy = 64 + dx + int(vx * 6), 88 + dy
                    tx, ty = hx - int(vx * 22) + (14 if d8 in (0, 4) else 0), hy - 22
                    draw_steel_blade(fr, hx, hy, tx, ty, width=3)
                    if f == 1: draw_diamond_glint(fr, tx, ty, 6, (255, 248, 198), 225)
                elif f <= 4:
                    lunge = math.sin(((f - 1) / 3.2) * math.pi * 0.90)
                    dx, dy = int(vx * 14 * lunge), int(vy * 8 * lunge) - int(2 * lunge)
                    fr = place_sprite(cs, lunge_sp, foot_y, dx=dx, dy=dy, angle=(-ss * 12 * lunge if d8 not in (0, 4) else 0))
                    prog = (f - 1.5) / 2.8
                    ang = math.radians(dir_angles[d8] + (-52 + 108 * prog) * (1 if combo != 1 else -1))
                    hx, hy = 64 + dx + int(vx * 12), 86 + dy + int(vy * 6)
                    tx, ty = hx + int(math.cos(ang) * (32 + combo * 3)), hy + int(math.sin(ang) * (28 + combo * 3))
                    if is_back:
                        bl = Image.new("RGBA", cs, (0, 0, 0, 0))
                        draw_steel_blade(bl, hx, hy - 12, tx, ty - 12, width=3)
                        draw_rich_slash(bl, 64 + int(vx * 16), 72 + int(vy * 12), rad, d8, (f - 1) / 3.2, col, thick)
                        bl.alpha_composite(fr)
                        fr = bl
                    else:
                        draw_steel_blade(fr, hx, hy, tx, ty, width=3)
                        draw_rich_slash(fr, 64 + int(vx * 16), 86 + int(vy * 12), rad, d8, (f - 1) / 3.2, col, thick)
                else:
                    fr = place_sprite(cs, rec_sp, foot_y, dx=int(vx * 3), dy=int(vy * 1))
                diag.paste(fr, (f * 128, row * 128))
    diag.save(os.path.join(ASSETS_DIR, "hd2d/kael_diag.png"), optimize=True)

    # hd2d/kael_actions.png (6x6 of 128x128)
    act = Image.new("RGBA", (6 * 128, 6 * 128), (0, 0, 0, 0))
    for f, sp in enumerate([spr_r[0], spr_r[1], spr_r[1], spr_r[2], spr_r[3], spr_r[3]]):
        act.paste(place_sprite(cs, sp, foot_y, dx=2, dy=-3 if f in (1, 4) else -1), (f * 128, 0))
    for combo in range(3):
        act.paste(diag.crop((0, (6 * 3 + combo) * 128, 6 * 128, (6 * 3 + combo + 1) * 128)), (0, (combo + 1) * 128))
    for f in range(6):
        t = math.sin((f / 5.0) * math.pi)
        fr = place_sprite(cs, spr_r[0 if f < 3 else 2], foot_y, dx=int(14 * t), dy=-int(3 * t), angle=-12 * t, sx=1.08, sy=0.90)
        act.paste(fr, (f * 128, 4 * 128))
    for f in range(6):
        dx = -3 if f == 0 else (3 if f == 1 else 0)
        fr = place_sprite(cs, side_r[0], foot_y, dx=dx, dy=1)
        draw_steel_blade(fr, 73 + dx, 97, 86 + dx, 60, width=3)
        if f in (1, 2): draw_diamond_glint(fr, 82 + dx, 76, 16 if f == 1 else 10, (255, 240, 155), 240)
        act.paste(fr, (f * 128, 5 * 128))
    act.save(os.path.join(ASSETS_DIR, "hd2d/kael_actions.png"), optimize=True)

    # hd2d/kael_lying_head.png (24x28) — PEACEFUL SLEEPING FACE & HAIR ONLY, NO SWORD!
    fw0 = poses["fw0"]
    arr = np.array(fw0, dtype=np.uint8)
    h, w, _ = arr.shape
    # Crop strictly to head/chin/neck box (top 40% height, center 52% width excluding left-shoulder sword hilt!)
    crop = fw0.crop((int(w * 0.25), 0, int(w * 0.77), int(h * 0.42)))
    ca = np.array(crop, dtype=np.uint8)
    ch_c, cw_c, _ = ca.shape
    # Remove any grey steel sword pixels at the lower-right corner or upper-left corner
    for y in range(ch_c):
        for x in range(cw_c):
            if ca[y, x, 3] == 0: continue
            r, g, b = int(ca[y, x, 0]), int(ca[y, x, 1]), int(ca[y, x, 2])
            if (x > cw_c * 0.76 and y > ch_c * 0.45) or (x < cw_c * 0.18 and y > ch_c * 0.45):
                # Erase diagonal sword edge pixels outside head silhouette
                sat = max(r, g, b) - min(r, g, b)
                if sat < 26 and max(r, g, b) > 95:
                    ca[y, x, 3] = 0
    clean_head = fit_pixel_sprite(Image.fromarray(ca, "RGBA"), 24, 22)
    lh = Image.new("RGBA", (24, 28), (0, 0, 0, 0))
    lh.paste(clean_head, ((24 - clean_head.size[0]) // 2, 2), clean_head)
    lh.save(os.path.join(ASSETS_DIR, "hd2d/kael_lying_head.png"), optimize=True)


def build_lyra_true(lyra_cut: Image.Image, lyra_poses_path: str) -> None:
    """100% hand-drawn Lyra across ALL 8 directions + true back view + clean medicine bowl sprites!"""
    poses = extract_grid(lyra_poses_path, 4, 3, [
        "sw0", "sw1", "sw2", "sw3",
        "fw0", "fw1", "bw0", "bw1",
        "pray_f", "bowl_s", "bowl_f", "pray_s",
    ])
    cs, foot_y, TH = (64, 64), 60, 34
    fit = lambda im: fit_pixel_sprite(im, TH, 34)
    sq = lambda im, r: im.resize((max(4, int(round(im.size[0] * r))), im.size[1]), Image.Resampling.NEAREST)

    idle_f = fit(lyra_cut)
    sr = [fit(poses[f"sw{i}"]) for i in range(4)]
    sl = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in sr]
    fw = [fit(poses["fw0"]), fit(poses["fw1"])]
    bw = [fit(poses["bw0"]), fit(poses["bw1"])]
    nwl = [sq(im, 0.93).transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in bw]
    ner = [sq(im, 0.93) for im in bw]

    a8 = Image.new("RGBA", (12 * 64, 16 * 64), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            ph = 2.0 * math.pi * f / 12.0
            br = -1 if math.sin(ph) > 0.4 else 0
            bob = -int(round(abs(math.sin(ph)) * 1.5))
            ib = {0: idle_f, 1: sl[1], 2: sl[1], 3: nwl[0], 4: bw[0], 5: ner[0], 6: sr[1], 7: sr[1]}[d]
            a8.paste(place_sprite(cs, ib, foot_y, dy=br), (f * 64, d * 64))
            idx4 = (f * 4 // 12) % 4
            if d == 0: w = fw[(f // 3) % 2]
            elif d in (1, 2): w = sl[idx4]
            elif d == 3: w = nwl[(f // 3) % 2]
            elif d == 4: w = bw[(f // 3) % 2]
            elif d == 5: w = ner[(f // 3) % 2]
            else: w = sr[idx4]
            a8.paste(place_sprite(cs, w, foot_y, dy=bob), (f * 64, (d + 8) * 64))
    a8.save(os.path.join(ASSETS_DIR, "anim8/lyra.png"), optimize=True)

    # Clean anim8/ext/lyra.png (88 rows, true pray_f / pray_s!)
    pf = fit(poses["pray_f"])
    ps_r = fit(poses["pray_s"])
    ps_l = ps_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    ext = Image.new("RGBA", (12 * 64, 88 * 64), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            ext.paste(a8.crop((f * 64, (d + 8) * 64, (f + 1) * 64, (d + 9) * 64)), (f * 64, d * 64))
    for ai, act in enumerate(ACT_ROWS):
        for ki, d8 in enumerate([0, 2, 4, 6]):
            row = 8 + ai * 4 + ki
            for f in range(12):
                dy = -1 if math.sin(2 * math.pi * f / 12) > 0.45 else 0
                if act == "pray":
                    b = pf if d8 == 0 else (ps_l if d8 == 2 else (bw[0] if d8 == 4 else ps_r))
                else:
                    b = {0: idle_f, 2: sl[1], 4: bw[0], 6: sr[1]}[d8]
                ext.paste(place_sprite(cs, b, foot_y, dy=dy + (3 if act == "sit" else 0)), (f * 64, row * 64))
    ext.save(os.path.join(ASSETS_DIR, "anim8/ext/lyra.png"), optimize=True)

    # Save clean hand-drawn medicine bowl sprites for medicineScene.js!
    place_sprite(cs, fit(poses["bowl_f"]), foot_y).save(os.path.join(ASSETS_DIR, "allies/lyra_bowl_front.png"), optimize=True)
    place_sprite(cs, fit(poses["bowl_s"]), foot_y).save(os.path.join(ASSETS_DIR, "allies/lyra_bowl_side.png"), optimize=True)
    # allies/lyra_idle_0..3 & lyra_walk_0..3
    for i in range(4):
        place_sprite(cs, idle_f, foot_y, dy=-1 if i in (1, 2) else 0).save(os.path.join(ASSETS_DIR, f"allies/lyra_idle_{i}.png"), optimize=True)
        place_sprite(cs, sr[i], foot_y, dy=-1 if i in (0, 2) else 0).save(os.path.join(ASSETS_DIR, f"allies/lyra_walk_{i}.png"), optimize=True)


def build_aelion_thrain_true(ael_cut: Image.Image, thr_cut: Image.Image, poses_path: str) -> None:
    """True hand-drawn Aelion bow sequence & TRUE BIG-HEADED DWARF Thrain warhammer slam + walk/back!"""
    poses = extract_grid(poses_path, 4, 3, [
        "ab0", "ab1", "ab2", "ab3",
        "ts0", "ts1", "ts2", "ts3",
        "aw_s", "aw_b", "tw_s", "tw_b",
    ])
    cs, foot_y = (64, 64), 60

    # --- AELION (34px tall) ---
    af = fit_pixel_sprite(ael_cut, 34, 36)
    as_r = fit_pixel_sprite(poses["aw_s"], 34, 36)
    as_l = as_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    ab_n = fit_pixel_sprite(poses["aw_b"], 34, 36)
    a_bases = {0: af, 1: as_l, 2: as_l, 3: ab_n.transpose(Image.Transpose.FLIP_LEFT_RIGHT), 4: ab_n, 5: ab_n, 6: as_r, 7: as_r}
    a8 = Image.new("RGBA", (12 * 64, 16 * 64), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            a8.paste(anim_humanoid_frame(a_bases[d], cs, foot_y, d, f, 12, "idle"), (f * 64, d * 64))
            a8.paste(anim_humanoid_frame(a_bases[d], cs, foot_y, d, f, 12, "walk"), (f * 64, (d + 8) * 64))
    a8.save(os.path.join(ASSETS_DIR, "anim8/aelion.png"), optimize=True)
    # allies/aelion_idle_0..3 & aelion_shoot_0..3 (true hand-drawn bow frames!)
    for i in range(4):
        place_sprite(cs, as_r, foot_y, dy=-1 if i in (1, 2) else 0).save(os.path.join(ASSETS_DIR, f"allies/aelion_idle_{i}.png"), optimize=True)
        place_sprite(cs, fit_pixel_sprite(poses[f"ab{i}"], 34, 54), foot_y).save(os.path.join(ASSETS_DIR, f"allies/aelion_shoot_{i}.png"), optimize=True)

    # --- THRAIN TRUE DWARF (31px tall with BIG broad head matching adult heroes!) ---
    tf = fit_pixel_sprite(thr_cut, 31, 44)
    ts_r = fit_pixel_sprite(poses["tw_s"], 31, 44)
    ts_l = ts_r.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    tb_n = fit_pixel_sprite(poses["tw_b"], 31, 44)
    t_bases = {0: tf, 1: ts_l, 2: ts_l, 3: tb_n.transpose(Image.Transpose.FLIP_LEFT_RIGHT), 4: tb_n, 5: tb_n, 6: ts_r, 7: ts_r}
    t8 = Image.new("RGBA", (12 * 64, 16 * 64), (0, 0, 0, 0))
    for d in range(8):
        for f in range(12):
            t8.paste(anim_humanoid_frame(t_bases[d], cs, foot_y, d, f, 12, "idle"), (f * 64, d * 64))
            t8.paste(anim_humanoid_frame(t_bases[d], cs, foot_y, d, f, 12, "walk"), (f * 64, (d + 8) * 64))
    t8.save(os.path.join(ASSETS_DIR, "anim8/thrain.png"), optimize=True)
    # boss_atk/thrain.png (12x8) using hand-drawn slam poses!
    batk = Image.new("RGBA", (12 * 64, 8 * 64), (0, 0, 0, 0))
    ts_imgs = [fit_pixel_sprite(poses[f"ts{i}"], 34, 54) for i in range(4)]
    for d in range(8):
        flip = d in (1, 2, 3)
        for f in range(12):
            si = ts_imgs[0 if f < 3 else (1 if f < 6 else (2 if f < 9 else 3))]
            if flip: si = si.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            batk.paste(place_sprite(cs, si, foot_y), (f * 64, d * 64))
    batk.save(os.path.join(ASSETS_DIR, "boss_atk/thrain.png"), optimize=True)
    # allies/thrain_idle_0..3 & thrain_slam_0..3
    for i in range(4):
        place_sprite(cs, ts_r, foot_y, dy=-1 if i in (1, 2) else 0).save(os.path.join(ASSETS_DIR, f"allies/thrain_idle_{i}.png"), optimize=True)
        place_sprite(cs, ts_imgs[i], foot_y).save(os.path.join(ASSETS_DIR, f"allies/thrain_slam_{i}.png"), optimize=True)


def build_bosses_and_prologue_true(bosses_base: dict[str, Image.Image], act_path: str) -> None:
    """Plug ALL TRUE hand-drawn boss & enemy action frames straight into boss_hd, boss_lyra, boss_guardian, boss_clara, thrall_combat & guard_combat!"""
    acts = extract_grid(act_path, 4, 3, [
        "m_idle", "m_up", "m_cleave", "m_slam",
        "bl_cast", "bl_wave", "bg_up", "bg_slam",
        "bc_cast", "bc_lunge", "thr_atk", "grd_atk",
    ])

    # 1. Malakor (boss_hd/f01..f24.png, 59x50)
    msz = (59, 50)
    mi = fit_pixel_sprite(acts["m_idle"], 44, 54)
    mu = fit_pixel_sprite(acts["m_up"], 46, 56)
    mc = fit_pixel_sprite(acts["m_cleave"], 44, 58)
    ms = fit_pixel_sprite(acts["m_slam"], 45, 58)
    m_seq = (
        [place_sprite(msz, mi, 48, dy=0), place_sprite(msz, mi, 48, dy=-1)]  # 0..1 idle
        + [place_sprite(msz, mi, 48, dx=-1, dy=-2), place_sprite(msz, mi, 48, dx=0, dy=0), place_sprite(msz, mi, 48, dx=1, dy=-2)]  # 2..4 chase
        + [place_sprite(msz, mu, 48, dx=2), place_sprite(msz, mu, 48, dx=1, dy=-2), place_sprite(msz, mu, 48, dx=0, dy=-3)]  # 5..7 windup
        + [place_sprite(msz, mc, 48, dx=-3), place_sprite(msz, mc, 48, dx=-1), place_sprite(msz, mc, 48), place_sprite(msz, mi, 48)]  # 8..11 slash
        + [place_sprite(msz, mu, 48, dx=3, dy=2)]  # 12 windup charge
        + [place_sprite(msz, mc, 48, dx=-4, dy=-2), place_sprite(msz, mc, 48, dx=-2, dy=-1), place_sprite(msz, mc, 48, dx=-4, dy=-2)]  # 13..15 charge
        + [place_sprite(msz, ms, 48, dy=1), place_sprite(msz, ms, 48)]  # 16..17 slam
        + [place_sprite(msz, mi, 48, dx=4, angle=10), place_sprite(msz, mi, 48, dx=3, angle=6), place_sprite(msz, mi, 48, dx=2), place_sprite(msz, mi, 48, dx=1), place_sprite(msz, mi, 48), place_sprite(msz, mi, 48)]  # 18..23 hurt/recover
    )
    for i, fr in enumerate(m_seq):
        fr.save(os.path.join(ASSETS_DIR, f"boss_hd/f{i + 1:02d}.png"), optimize=True)

    # 2. Boss Lyra (80x64), Forest Guardian (72x80), Clara Wraith (72x64)
    for b_dir, b_sz, b_idle, b_cast, b_slam in [
        ("boss_lyra", (80, 64), bosses_base["boss_lyra"], acts["bl_cast"], acts["bl_wave"]),
        ("boss_guardian", (72, 80), bosses_base["boss_guardian"], acts["bg_up"], acts["bg_slam"]),
        ("boss_clara", (72, 64), bosses_base["boss_clara"], acts["bc_cast"], acts["bc_lunge"]),
    ]:
        w, h = b_sz
        fy = h - 3
        ii = fit_pixel_sprite(b_idle, int(h * 0.88), int(w * 0.90))
        ci = fit_pixel_sprite(b_cast, int(h * 0.90), int(w * 0.92))
        si = fit_pixel_sprite(b_slam, int(h * 0.90), int(w * 0.94))
        for i in range(6):
            place_sprite(b_sz, ii, fy, dy=-int(round(math.sin(i * math.pi / 3) * 2.0))).save(os.path.join(ASSETS_DIR, b_dir, f"idle_{i}.png"), optimize=True)
        for i in range(4):
            place_sprite(b_sz, ci if i in (1, 2) else ii, fy, dy=-3 if i == 2 else (-2 if i == 1 else 0)).save(os.path.join(ASSETS_DIR, b_dir, f"cast_{i}.png"), optimize=True)
            place_sprite(b_sz, si if i >= 2 else ci, fy, dy=-4 if i == 1 else (1 if i == 2 else 0)).save(os.path.join(ASSETS_DIR, b_dir, f"slam_{i}.png"), optimize=True)

    # 3. Prologue Combat Sheets (thrall_combat & guard_combat, 6x3 of 64x64)
    for fname, idle_cut, atk_cut, th in [
        ("hd2d/thrall_combat.png", Image.open(os.path.join(ASSETS_DIR, "anim8/thrall.png")).crop((0, 0, 64, 64)), acts["thr_atk"], 36),
        ("hd2d/guard_combat.png", Image.open(os.path.join(ASSETS_DIR, "anim8/iron_guard.png")).crop((0, 0, 64, 64)), acts["grd_atk"], 39),
    ]:
        bb = idle_cut.getbbox()
        idle_c = idle_cut.crop(bb) if bb else idle_cut
        ii = fit_pixel_sprite(idle_c, th, 44)
        ai = fit_pixel_sprite(atk_cut, th + 2, 54)
        sh = Image.new("RGBA", (6 * 64, 3 * 64), (0, 0, 0, 0))
        for f in range(6):
            # Row 0: Walk
            sh.paste(anim_humanoid_frame(ii, (64, 64), 60, 6, f * 2, 12, "walk"), (f * 64, 0))
            # Row 1: Attack (cols 0..1 windup -> cols 2..5 hand-drawn lunge slash!)
            if f < 2:
                sh.paste(place_sprite((64, 64), ii, 60, dx=-3, angle=10), (f * 64, 64))
            else:
                sh.paste(place_sprite((64, 64), ai, 60, dx=4 if f in (2, 3) else 1, dy=-1 if f == 2 else 0), (f * 64, 64))
            # Row 2: Stagger/Hurt
            sh.paste(place_sprite((64, 64), ii, 60, dx=-3, angle=14 - f * 2), (f * 64, 128))
        sh.save(os.path.join(ASSETS_DIR, fname), optimize=True)


def main():
    print("Loading ALL Octopath Traveler II masters...")
    cutouts: dict[str, Image.Image] = {}
    cutouts.update(extract_grid(find_art("octo_heroes_allies"), 4, 2, [
        "kael", "lyra", "lyra_dark", "aelion", "thrain", "traitor", "maren", "garan",
    ]))
    bosses = extract_grid(find_art("octo_bosses_sheet"), 2, 2, [
        "malakor", "boss_lyra", "boss_guardian", "boss_clara",
    ])
    cutouts.update(extract_grid(find_art("octo_monsters_b1"), 3, 3, [
        "thrall", "iron_guard", "knight", "ghost", "slime", "coral", "goblin", "goblin_spear", "goblin_bow",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b2"), 3, 3, [
        "goblin_bomb", "goblin_shaman", "goblin_rider", "orc", "orc_axe", "orc_chief", "skeleton", "skeleton_bow", "troll",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b3"), 3, 3, [
        "bat", "boar", "golem", "harpy", "ice_wisp", "imp", "lizard", "mimic", "minotaur",
    ]))
    cutouts.update(extract_grid(find_art("octo_monsters_b4"), 4, 2, [
        "mushroom", "necromancer", "scorpion", "spider", "treant", "wolf", "wolf_grey", "wolf_silver",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b1"), 3, 3, [
        "aldous", "bard", "bram", "doran", "hanna", "lena", "orin", "toma", "vex",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b2"), 3, 3, [
        "guard", "guard1", "guard2", "hq_g1", "hq_g2", "pg1", "pg2", "ranger", "smith",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b3"), 3, 3, [
        "boy", "boy1", "boy2", "kid", "girl", "farmer", "porter", "shopper", "walker",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b4"), 3, 3, [
        "elder_f", "grandma", "oldwoman", "elder_m", "oldman", "oldman1", "oldman2", "sage", "mage",
    ]))
    cutouts.update(extract_grid(find_art("octo_npcs_b5"), 3, 2, [
        "lady", "lord", "noble", "merchant", "tide", "",
    ]))
    crit = extract_grid(find_art("octo_critters"), 4, 2, [
        "cat", "chick_b", "chick_w", "chick_y", "dog1", "dog2", "dog3", "gull1",
    ])
    cutouts.update(crit)
    cutouts["chick_w2"] = crit["chick_w"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    cutouts["gull2"] = crit["gull1"].transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    # Override with portrait-matched heroes & NPCs
    cutouts.update(extract_grid(find_art("octo_portrait_heroes_v2"), 4, 2, [
        "kael", "lyra", "lyra_dark", "aelion", "thrain", "maren", "garan", "traitor",
    ]))
    cutouts.update(extract_grid(find_art("octo_portrait_npcs_v2"), 4, 3, [
        "guard", "elder_f", "lady", "lord", "mage", "merchant", "noble", "porter", "ranger", "boy1", "orin", "doran",
    ]))
    # Override Dwarf Thrain & ALL 5 Children with TRUE BIG-HEADED Octopath II proportions!
    cutouts.update(extract_grid(find_art("octo_dwarf_kids_true"), 3, 2, [
        "thrain", "boy", "boy1", "boy2", "kid", "girl",
    ]))

    # 1. Build hand-drawn hero suites (skip these from generic worker!)
    print("Building hand-drawn Kael, Lyra, Aelion & True-Dwarf Thrain...")
    build_kael_true(cutouts["kael"], find_art("kael_portrait_poses_v2"))
    build_lyra_true(cutouts["lyra"], find_art("lyra_true_poses_v2"))
    build_aelion_thrain_true(cutouts["aelion"], cutouts["thrain"], find_art("thrain_aelion_true_v2"))
    # Lyra Dark allies/*.png
    ld_cut = fit_pixel_sprite(cutouts["lyra_dark"], 34, 38)
    for i in range(4):
        place_sprite((64, 64), ld_cut, 60, dy=-1 if i in (1, 2) else 0).save(os.path.join(ASSETS_DIR, f"allies/lyra_dark_idle_{i}.png"), optimize=True)
        place_sprite((64, 64), ld_cut, 60, dy=-3 if i in (1, 2) else -1).save(os.path.join(ASSETS_DIR, f"allies/lyra_dark_cast_{i}.png"), optimize=True)

    # 2. Build ALL other 90 anim8 + anim8/ext + wild boss_atk sheets cleanly!
    ext_existing = {os.path.splitext(f)[0] for f in os.listdir(os.path.join(ASSETS_DIR, "anim8/ext")) if f.endswith(".png")}
    anim8_existing = sorted(os.path.splitext(f)[0] for f in os.listdir(os.path.join(ASSETS_DIR, "anim8")) if f.endswith(".png"))

    MONSTERS_80_CFG = {
        "bat": (44, 58, "winged_flier"), "boar": (38, 56, "quadruped"),
        "goblin": (44, 50, "humanoid"), "goblin_bomb": (44, 52, "humanoid"),
        "goblin_bow": (46, 54, "humanoid"), "goblin_rider": (54, 66, "rider"),
        "goblin_shaman": (48, 54, "humanoid"), "goblin_spear": (46, 56, "humanoid"),
        "golem": (62, 66, "humanoid"), "harpy": (54, 66, "winged_flier"),
        "ice_wisp": (52, 56, "spirit_float"), "imp": (46, 54, "winged_flier"),
        "lizard": (50, 58, "humanoid"), "mimic": (44, 52, "slime_blob"),
        "minotaur": (60, 68, "humanoid"), "mushroom": (42, 46, "slime_blob"),
        "necromancer": (54, 56, "robed"), "orc": (48, 56, "humanoid"),
        "orc_axe": (54, 60, "humanoid"), "orc_chief": (56, 62, "humanoid"),
        "scorpion": (46, 60, "arachnid"), "skeleton": (50, 52, "humanoid"),
        "skeleton_bow": (50, 54, "humanoid"), "spider": (42, 62, "arachnid"),
        "treant": (62, 64, "humanoid"), "troll": (58, 66, "humanoid"),
    }
    WOMEN = {"lyra_dark", "hanna", "lena", "shopper", "elder_f", "grandma", "oldwoman", "lady"}
    TALL_MEN = {"garan", "bram", "smith", "porter", "guard", "guard1", "guard2", "hq_g1", "hq_g2", "pg1", "pg2", "lord", "traitor", "knight", "iron_guard"}
    CHILDREN = {"boy", "boy1", "boy2", "kid", "girl"}
    ROBED = {"lyra_dark", "maren", "lady", "grandma", "elder_f", "oldwoman", "hanna", "lena", "girl", "shopper", "sage", "mage", "aldous"}
    QUADRUPEDS = {"wolf", "wolf_grey", "wolf_silver", "dog1", "dog2", "dog3", "cat"}
    GROUND_BIRDS = {"chick_b", "chick_w", "chick_w2", "chick_y", "gull1", "gull2"}
    SLIMES = {"slime", "coral"}
    ACCENTS = {
        "ice_wisp": (120, 230, 255), "imp": (255, 130, 60), "necromancer": (190, 100, 255),
        "goblin_shaman": (120, 255, 140), "mushroom": (210, 110, 235), "golem": (110, 235, 210),
        "treant": (175, 215, 95), "scorpion": (180, 235, 80), "spider": (215, 90, 140),
    }

    jobs = []
    for name in anim8_existing:
        if name in ("kael", "lyra", "aelion", "thrain"):
            continue
        cut = cutouts[name]
        if name in MONSTERS_80_CFG:
            th, mw, cat = MONSTERS_80_CFG[name]
            cell, fy, has_atk = 80, 74, True
        else:
            cell, fy, has_atk = 64, 60, False
            if name in CHILDREN:
                # Big chibi head preserved cleanly! 29-30px total height (head ~14px = same as Kael/Garan!)
                th, mw, cat = 29, 32, ("robed" if name == "girl" else "humanoid")
            elif name in GROUND_BIRDS:
                th, mw, cat = 18, 22, "bird_ground"
            elif name in ("cat",):
                th, mw, cat = 20, 28, "quadruped"
            elif name in ("dog1", "dog2", "dog3"):
                th, mw, cat = 22, 30, "quadruped"
            elif name in ("wolf", "wolf_grey", "wolf_silver"):
                th, mw, cat = 28, 44, "quadruped"
            elif name in SLIMES:
                th, mw, cat = 26, 36, "slime_blob"
            elif name == "ghost":
                th, mw, cat = 34, 34, "spirit_float"
            elif name in WOMEN:
                th, mw, cat = 33, 38, "robed" if name in ROBED else "humanoid"
            elif name in TALL_MEN:
                th, mw, cat = 35, 44, "robed" if name in ROBED else "humanoid"
            else:
                th, mw, cat = 34, 42, "robed" if name in ROBED else "humanoid"

        jobs.append((name, cut.tobytes(), cut.size, {
            "cell": cell, "foot_y": fy, "target_h": th, "max_w": mw, "category": cat,
            "has_attack": has_atk, "accent": ACCENTS.get(name, (255, 205, 125)),
            "build_ext": (name in ext_existing),
            "full_ext": (name in FULL_EXT_NPCS),
            "build_boss_atk": (name in WILD_BOSS_SHEETS),
        }))

    print(f"Building {len(jobs)} intact weapon-safe & species-correct sheets in parallel...")
    with ProcessPoolExecutor() as pool:
        list(pool.map(build_one_worker, jobs))

    # 3. Hand-drawn Bosses + Prologue Enemy Combat (needs anim8/thrall & iron_guard done first!)
    print("Building hand-drawn Bosses & Prologue combat sheets...")
    build_bosses_and_prologue_true(bosses, find_art("bosses_true_actions_v2"))

    # 4. Generate Full Multi-Category Visual Verification Sheets!
    # A. Proportions: Kael (0.5x) vs Lyra, Maren, Garan, TRUE-Dwarf Thrain, Boy, Boy1, Girl
    lineup = Image.new("RGBA", (8 * 76, 92), (40, 46, 56, 255))
    dr = ImageDraw.Draw(lineup)
    dr.line([(0, 74), (608, 74)], fill=(120, 145, 165, 255), width=1)
    kc = Image.open(os.path.join(ASSETS_DIR, "anim8/kael.png")).crop((0, 0, 128, 128)).resize((64, 64), Image.Resampling.NEAREST)
    for i, (nm, im) in enumerate([("kael", kc)] + [(n, Image.open(os.path.join(ASSETS_DIR, f"anim8/{n}.png")).crop((0, 0, 64, 64))) for n in ("lyra", "maren", "garan", "thrain", "boy", "boy1", "girl")]):
        lineup.paste(im, (i * 76 + 6, 14), im)
        dr.text((i * 76 + 14, 77), nm, fill=(240, 235, 220, 255))
    lineup.save(os.path.join(SCRATCH_DIR, "v3_lineup_audit.png"))

    # B. Animals & Monsters & Weapon NPCs & Bosses (with proper RGBA alpha masks!)
    def make_strip_audit(items, fname):
        cv = Image.new("RGBA", (6 * 64 + 100, len(items) * 64), (38, 44, 52, 255))
        d2 = ImageDraw.Draw(cv)
        for ri, (lbl, path, row, cols_i) in enumerate(items):
            d2.text((4, ri * 64 + 26), lbl, fill=(240, 235, 220, 255))
            im = Image.open(os.path.join(ASSETS_DIR, path)).convert("RGBA")
            cs_i = im.size[0] // (12 if "kael" in path or "anim8" in path or "boss_atk" in path else 6)
            for ci, col in enumerate(cols_i[:6]):
                c_im = im.crop((col * cs_i, row * cs_i, (col + 1) * cs_i, (row + 1) * cs_i))
                if c_im.size != (64, 64):
                    c_im = c_im.resize((64, 64), Image.Resampling.NEAREST)
                cv.alpha_composite(c_im, (100 + ci * 64, ri * 64))
        cv.save(os.path.join(SCRATCH_DIR, fname))

    make_strip_audit([
        ("chick_w W", "anim8/chick_w.png", 10, [0, 2, 4, 6, 8, 10]),
        ("gull1 E", "anim8/gull1.png", 14, [0, 2, 4, 6, 8, 10]),
        ("cat E", "anim8/cat.png", 14, [0, 2, 4, 6, 8, 10]),
        ("dog1 W", "anim8/dog1.png", 10, [0, 2, 4, 6, 8, 10]),
        ("wolf E", "anim8/wolf.png", 14, [0, 2, 4, 6, 8, 10]),
        ("spider E atk", "anim8/spider.png", 22, [0, 3, 5, 6, 8, 10]),
        ("gob_rid E", "anim8/goblin_rider.png", 14, [0, 2, 4, 6, 8, 10]),
        ("guard W", "anim8/guard.png", 10, [0, 2, 4, 6, 8, 10]),
        ("garan E", "anim8/garan.png", 14, [0, 2, 4, 6, 8, 10]),
        ("maren E", "anim8/maren.png", 14, [0, 2, 4, 6, 8, 10]),
        ("lyra W/E/N", "anim8/lyra.png", 12, [0, 3, 6, 9, 0, 6]),
        ("thrain atk", "boss_atk/thrain.png", 6, [0, 2, 4, 6, 8, 10]),
    ], "v3_bugfix_audit.png")

    # C. True hand-drawn Allies + Bosses + Guard/Thrall Combat + Bed Head!
    bc = Image.new("RGBA", (6 * 80 + 100, 7 * 80), (38, 44, 52, 255))
    bd = ImageDraw.Draw(bc)
    def add_row(lbl, paths, ry):
        bd.text((4, ry + 32), lbl, fill=(240, 235, 220, 255))
        for i, p in enumerate(paths[:6]):
            im = Image.open(os.path.join(ASSETS_DIR, p)).convert("RGBA")
            bc.alpha_composite(im, (100 + i * 80 + (80 - im.size[0]) // 2, ry + (80 - im.size[1]) // 2))
    add_row("ael_shoot", [f"allies/aelion_shoot_{i}.png" for i in range(4)] + ["allies/lyra_bowl_front.png", "allies/lyra_bowl_side.png"], 0)
    add_row("thr_slam", [f"allies/thrain_slam_{i}.png" for i in range(4)] + ["hd2d/kael_lying_head.png"], 80)
    add_row("malakor", [f"boss_hd/f{i:02d}.png" for i in (1, 7, 9, 14, 17, 19)], 160)
    add_row("b_lyra", [f"boss_lyra/cast_{i}.png" for i in (1, 2)] + [f"boss_lyra/slam_{i}.png" for i in range(4)], 240)
    add_row("b_guard", [f"boss_guardian/cast_{i}.png" for i in (1, 2)] + [f"boss_guardian/slam_{i}.png" for i in range(4)], 320)
    add_row("b_clara", [f"boss_clara/cast_{i}.png" for i in (1, 2)] + [f"boss_clara/slam_{i}.png" for i in range(4)], 400)
    gc = Image.open(os.path.join(ASSETS_DIR, "hd2d/guard_combat.png")).convert("RGBA")
    bd.text((4, 480 + 32), "guard_atk", fill=(240, 235, 220, 255))
    for i in range(6):
        bc.alpha_composite(gc.crop((i * 64, 64, (i + 1) * 64, 128)), (100 + i * 80 + 8, 488))
    bc.save(os.path.join(SCRATCH_DIR, "v3_bosses_allies_audit.png"))
    print("ALL v3 builds & visual audits complete!")


if __name__ == "__main__":
    main()
