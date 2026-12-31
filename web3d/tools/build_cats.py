#!/usr/bin/env python3
"""Build crisp Octopath Traveler II 2D pixel-art cat sprite sheets (cat_orange.png & cat_grey.png)
using real hand-drawn cat parts from octo_critters_1798320019492.jpg with clean 2D skeletal joint animation:
- 19 frames x 1 row (64x48 per cell -> 1216x48), matching dog_tan.png style & animals.js single-row flipping.
- Zero magenta residual, crisp 1px dark-ink outline, zero blocky S/N bricks.
- Animations:
    stand (0..1), walk (2..7), run (8..11), sit (12..13), groom (14..15), sleep (16..17), stretch (18).
"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
WEB3D = ROOT / "web3d"
OUT_DIR = WEB3D / "public/assets/hd2d/animals"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80"
)
SRC_IMG = ART_DIR / "octo_critters_1798320019492.jpg"
SCRATCH = ART_DIR / "scratch"

CW, CH = 64, 48
GROUND_Y = 44  # Bottom paw line inside 48px cell


def rgb_to_hsv(arr: np.ndarray):
    rgb = arr.astype(np.float32) / 255.0
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    df = mx - mn
    h = np.zeros_like(mx)
    m = df > 1e-5
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    rm = m & (mx == r)
    gm = m & (mx == g)
    bm = m & (mx == b)
    h[rm] = ((g[rm] - b[rm]) / df[rm]) % 6.0
    h[gm] = ((b[gm] - r[gm]) / df[gm]) + 2.0
    h[bm] = ((r[bm] - g[bm]) / df[bm]) + 4.0
    h = (h * 60.0) % 360.0
    s = np.divide(df, mx, out=np.zeros_like(mx), where=mx > 1e-5)
    return h, s, mx


def clean_magenta_cutout(im: Image.Image) -> Image.Image:
    """Remove solid magenta background + JPEG magenta halo cleanly with zero pink residual."""
    arr = np.array(im.convert("RGBA"))
    rgb = arr[..., :3]
    h, s, v = rgb_to_hsv(rgb)
    # 1. Pure & near-pure magenta background
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    bg = (
        ((h > 275) & (h < 345) & (s > 0.30) & (v > 0.30))
        | ((r > 135) & (b > 135) & (g < 95) & ((r - g) > 55) & ((b - g) > 55))
    )
    arr[bg, 3] = 0
    # 2. Despill any residual pinkish tint on edge pixels adjacent to transparency
    a = arr[..., 3] > 0
    pad = np.pad(a, 1, constant_values=False)
    edge = a & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    pink_edge = edge & (h > 275) & (h < 350) & (s > 0.22)
    arr[pink_edge, 3] = 0
    # Second pass: kill faint magenta tint left on remaining border pixels by clamping B <= G + 15 when warm
    a2 = arr[..., 3] > 0
    pad2 = np.pad(a2, 1, constant_values=False)
    edge2 = a2 & ~(pad2[:-2, 1:-1] & pad2[2:, 1:-1] & pad2[1:-1, :-2] & pad2[1:-1, 2:])
    tint = edge2 & (b > g + 18) & (r > g + 18)
    arr[tint, 2] = np.minimum(arr[tint, 2], arr[tint, 1])
    return Image.fromarray(arr, "RGBA")


def add_ink_outline(im: Image.Image, ink=(44, 22, 20, 255)) -> Image.Image:
    arr = np.array(im.convert("RGBA"))
    on = arr[..., 3] > 128
    arr[~on] = 0
    arr[on, 3] = 255
    pad = np.pad(on, 1, constant_values=False)
    ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~on
    arr[ring] = ink
    return Image.fromarray(arr, "RGBA")


def paste_part(canvas: Image.Image, part: Image.Image, pivot: tuple[float, float], dst: tuple[float, float], angle_deg: float = 0.0, sx: float = 1.0, sy: float = 1.0):
    """Rotate & scale a pixel-art part rigidly around its anatomical joint pivot and composite at dst."""
    p = part
    px, py = pivot
    if abs(sx - 1.0) > 1e-3 or abs(sy - 1.0) > 1e-3:
        nw = max(1, int(round(p.width * sx)))
        nh = max(1, int(round(p.height * sy)))
        p = p.resize((nw, nh), Image.NEAREST)
        px *= sx
        py *= sy
    if abs(angle_deg) > 0.5:
        # Rotate around center using padded canvas so pivot tracks accurately
        pad = max(p.width, p.height) + 6
        big = Image.new("RGBA", (pad * 2, pad * 2), (0, 0, 0, 0))
        big.alpha_composite(p, (pad - int(round(px)), pad - int(round(py))))
        rot = big.rotate(angle_deg, resample=Image.NEAREST, center=(pad, pad))
        ox = int(round(dst[0] - pad))
        oy = int(round(dst[1] - pad))
        canvas.alpha_composite(rot, (ox, oy)) if (ox >= 0 and oy >= 0) else canvas.paste(rot, (ox, oy), rot)
    else:
        ox = int(round(dst[0] - px))
        oy = int(round(dst[1] - py))
        canvas.alpha_composite(p, (ox, oy)) if (ox >= 0 and oy >= 0) else canvas.paste(p, (ox, oy), p)


def recolor_to_grey(im: Image.Image) -> Image.Image:
    """Convert warm ginger tabby cat pixels into crisp silver-grey tabby with emerald-green eyes & soft pink nose."""
    arr = np.array(im.convert("RGBA"))
    on = arr[..., 3] > 0
    rgb = arr[..., :3]
    h, s, v = rgb_to_hsv(rgb)
    lum = (0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]) / 255.0

    out = arr.copy()
    # Keep dark outlines & dark pupils crisp cool charcoal
    dark = on & (v < 0.28)
    out[dark, 0] = np.clip(rgb[dark, 0] * 0.65, 16, 60)
    out[dark, 1] = np.clip(rgb[dark, 1] * 0.72 + 4, 18, 66)
    out[dark, 2] = np.clip(rgb[dark, 2] * 0.85 + 10, 24, 78)

    # Keep cream/white paws, chest, muzzle, whiskers, tail tip bright cool ivory
    white = on & ~dark & (s < 0.24) & (lum > 0.68)
    out[white, 0] = np.clip(lum[white] * 246, 0, 255)
    out[white, 1] = np.clip(lum[white] * 246, 0, 255)
    out[white, 2] = np.clip(lum[white] * 252, 0, 255)

    # Keep soft pink nose & inner ear tint
    pink = on & ~dark & ~white & ((h < 18) | (h > 335)) & (s > 0.22) & (s < 0.55) & (lum > 0.42)
    out[pink, 0] = np.clip(lum[pink] * 248, 0, 255)
    out[pink, 1] = np.clip(lum[pink] * 172, 0, 255)
    out[pink, 2] = np.clip(lum[pink] * 178, 0, 255)

    # Convert orange/amber fur & tabby stripes to silver-blue grey tabby (higher contrast for stripes!)
    fur = on & ~dark & ~white & ~pink
    # Stretch mid-tones slightly so tabby stripes pop crisply in grey
    g_lum = np.clip((lum[fur] - 0.18) * 1.18 + 0.18, 0.16, 0.90)
    out[fur, 0] = np.clip(g_lum * 212, 0, 255)
    out[fur, 1] = np.clip(g_lum * 218, 0, 255)
    out[fur, 2] = np.clip(g_lum * 234, 0, 255)

    return Image.fromarray(out, "RGBA")


def extract_cat_parts():
    im = Image.open(SRC_IMG).convert("RGBA")
    W, H = im.size
    crop = clean_magenta_cutout(im.crop((0, 0, W // 4, H // 2)))
    arr = np.array(crop)
    ys, xs = np.where(arr[..., 3] > 0)
    cat_hd = Image.fromarray(arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1], "RGBA")
    # Downsample to crisp 42x36 pixel art master
    cat = cat_hd.resize((42, 36), Image.NEAREST)
    ca = np.array(cat)

    def grab(mask_fn):
        m = np.zeros((36, 42), dtype=bool)
        for y in range(36):
            for x in range(42):
                if ca[y, x, 3] > 0 and mask_fn(x, y):
                    m[y, x] = True
        part = np.where(m[..., None], ca, 0).astype(np.uint8)
        return Image.fromarray(part, "RGBA")

    # 1. Tail: x=0..8, y=0..17
    tail = grab(lambda x, y: x <= 8 and y <= 17)
    # 2. Head (including ears, cheeks, whiskers): x>=18, y<=18 (slightly rounded chin)
    head = grab(lambda x, y: (x >= 18 and y <= 16) or (x >= 20 and y <= 18))
    # Sleeping head with closed calm eyes
    ha = np.array(head)
    # Paint warm tabby fur over eyes (x=25..29, y=9..12 and x=33..36, y=9..11) + thin closed-eye line
    fur_col = (212, 134, 62, 255)
    lid_col = (74, 34, 24, 255)
    for y in range(10, 13):
        for x in range(25, 30):
            if ha[y, x, 3] > 0 and (int(ha[y, x, 0]) + int(ha[y, x, 1])) < 180:
                ha[y, x] = lid_col if y == 11 else fur_col
    for y in range(10, 12):
        for x in range(33, 37):
            if ha[y, x, 3] > 0 and (int(ha[y, x, 0]) + int(ha[y, x, 1])) < 180:
                ha[y, x] = lid_col if y == 11 else fur_col
    head_sleep = Image.fromarray(ha, "RGBA")

    # 3. Torso (clean oval tabby body with chest, NO tail, NO lower legs below y=27)
    torso = grab(lambda x, y: x >= 5 and x <= 35 and y >= 14 and y <= 27 and not (x <= 7 and y <= 16))
    # Fill lower belly gap smoothly so rotating legs never expose a hole
    ta = np.array(torso)
    belly_light = (232, 178, 120, 255)
    belly_mid = (206, 130, 62, 255)
    for y in range(25, 28):
        for x in range(9, 31):
            if ta[y, x, 3] == 0:
                ta[y, x] = belly_light if x >= 22 else belly_mid
    torso = Image.fromarray(ta, "RGBA")

    # 4. Four individual real pixel-art legs (with white paws!)
    leg_br = grab(lambda x, y: 4 <= x <= 11 and 23 <= y <= 34)   # near hind
    leg_bl = grab(lambda x, y: 13 <= x <= 19 and 24 <= y <= 34)  # far hind
    leg_fr = grab(lambda x, y: 19 <= x <= 26 and 23 <= y <= 35)  # near front
    leg_fl = grab(lambda x, y: 28 <= x <= 34 and 23 <= y <= 35)  # far front

    # Darken far legs very slightly (10%) for crisp depth separation
    def shade_far(im_leg):
        a = np.array(im_leg)
        m = a[..., 3] > 0
        a[m, :3] = np.clip(a[m, :3].astype(float) * 0.88, 0, 255).astype(np.uint8)
        return Image.fromarray(a, "RGBA")

    leg_bl = shade_far(leg_bl)
    leg_fl = shade_far(leg_fl)

    return {
        "tail": (tail, (7.0, 16.0)),
        "torso": (torso, (20.0, 21.0)),
        "head": (head, (25.0, 15.0)),
        "head_sleep": (head_sleep, (25.0, 15.0)),
        "br": (leg_br, (7.5, 24.5)),
        "bl": (leg_bl, (16.0, 25.0)),
        "fr": (leg_fr, (22.5, 24.5)),
        "fl": (leg_fl, (31.0, 24.5)),
    }


def draw_frame(parts, cfg: dict) -> Image.Image:
    cv = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    cx = cfg.get("cx", 32.0)
    cy = cfg.get("cy", 29.0)  # torso center
    body_ang = cfg.get("body_ang", 0.0)
    body_sx = cfg.get("body_sx", 1.0)
    body_sy = cfg.get("body_sy", 1.0)

    def jpos(ox, oy):
        # Transform local torso-relative offset by body_ang & scale
        rad = math.radians(-body_ang)
        lx, ly = ox * body_sx, oy * body_sy
        rx = lx * math.cos(rad) - ly * math.sin(rad)
        ry = lx * math.sin(rad) + ly * math.cos(rad)
        return (cx + rx, cy + ry)

    # Layer order: tail -> far legs (BL, FL) -> torso -> near legs (BR, FR) -> head (or paw over cheek when grooming!)
    tail_im, tail_piv = parts["tail"]
    tx, ty = jpos(*cfg.get("tail_off", (-13.0, -5.0)))
    paste_part(cv, tail_im, tail_piv, (tx, ty), angle_deg=cfg.get("tail_ang", 0.0), sx=cfg.get("tail_sx", 1.0), sy=cfg.get("tail_sy", 1.0))

    if not cfg.get("hide_legs"):
        for k, def_off in [("bl", (-6.0, 4.0)), ("fl", (9.0, 4.0))]:
            if cfg.get(f"hide_{k}"):
                continue
            lim, lpiv = parts[k]
            lx, ly = jpos(*cfg.get(f"{k}_off", def_off))
            paste_part(cv, lim, lpiv, (lx, ly), angle_deg=cfg.get(f"{k}_ang", 0.0), sx=cfg.get(f"{k}_sx", 1.0), sy=cfg.get(f"{k}_sy", 1.0))

    tor_im, tor_piv = parts["torso"]
    paste_part(cv, tor_im, tor_piv, (cx, cy), angle_deg=body_ang, sx=body_sx, sy=body_sy)

    if not cfg.get("hide_legs"):
        for k, def_off in [("br", (-11.0, 4.0)), ("fr", (3.5, 4.0))]:
            if cfg.get(f"hide_{k}") or (k == "fr" and cfg.get("fr_over_head")):
                continue
            lim, lpiv = parts[k]
            lx, ly = jpos(*cfg.get(f"{k}_off", def_off))
            paste_part(cv, lim, lpiv, (lx, ly), angle_deg=cfg.get(f"{k}_ang", 0.0), sx=cfg.get(f"{k}_sx", 1.0), sy=cfg.get(f"{k}_sy", 1.0))

    hk = "head_sleep" if cfg.get("sleep_eyes") else "head"
    him, hpiv = parts[hk]
    hx, hy = jpos(*cfg.get("head_off", (6.0, -6.0)))
    paste_part(cv, him, hpiv, (hx, hy), angle_deg=cfg.get("head_ang", 0.0))

    if cfg.get("fr_over_head"):
        lim, lpiv = parts["fr"]
        lx, ly = jpos(*cfg.get("fr_off", (3.5, 4.0)))
        paste_part(cv, lim, lpiv, (lx, ly), angle_deg=cfg.get("fr_ang", 0.0), sx=cfg.get("fr_sx", 1.0), sy=cfg.get("fr_sy", 1.0))

    # Align lowest pixel onto GROUND_Y (except airborne gallop frame which lifts +3px!)
    arr = np.array(cv)
    ys = np.where(arr[..., 3] > 0)[0]
    if len(ys):
        bot = int(ys.max())
        target_bot = GROUND_Y - cfg.get("air_lift", 0)
        dy = target_bot - bot
        if dy != 0:
            shifted = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            shifted.alpha_composite(cv, (0, dy)) if dy >= 0 else shifted.paste(cv, (0, dy), cv)
            cv = shifted

    return add_ink_outline(cv)


def build_all_19_frames(parts) -> list[Image.Image]:
    frames = []
    # 0..1: STAND (gentle breathing + soft tail sway)
    frames.append(draw_frame(parts, dict(cy=29, tail_ang=0, head_ang=0)))
    frames.append(draw_frame(parts, dict(cy=29, body_sy=1.03, tail_ang=12, head_off=(6.0, -5.5), head_ang=-2)))

    # 2..7: WALK (6-frame natural feline 4-beat stride, alternating diagonal pairs!)
    walk_specs = [
        dict(cy=29, fr_ang=22,  fl_ang=-18, br_ang=-20, bl_ang=18,  tail_ang=6,   head_ang=2,  head_off=(6.5, -6.0)),
        dict(cy=28.5, fr_ang=10, fl_ang=-6, br_ang=-8,  bl_ang=10,  tail_ang=14,  head_ang=0,  head_off=(6.2, -6.3)),
        dict(cy=29, fr_ang=-4,  fl_ang=10,  br_ang=8,   bl_ang=-6,  tail_ang=8,   head_ang=-2, head_off=(6.0, -6.0)),
        dict(cy=29, fr_ang=-20, fl_ang=22,  br_ang=20,  bl_ang=-18, tail_ang=-4,  head_ang=-1, head_off=(6.5, -6.0)),
        dict(cy=28.5, fr_ang=-8, fl_ang=10, br_ang=10,  bl_ang=-8,  tail_ang=-12, head_ang=1,  head_off=(6.2, -6.3)),
        dict(cy=29, fr_ang=8,   fl_ang=-6,  br_ang=-8,  bl_ang=8,   tail_ang=-2,  head_ang=2,  head_off=(6.0, -6.0)),
    ]
    for sp in walk_specs:
        frames.append(draw_frame(parts, sp))

    # 8..11: RUN (4-frame athletic cat gallop: gather -> push -> airborne stretch -> land!)
    run_specs = [
        # Gather: arched back, all 4 paws tucked under belly
        dict(cy=29, body_ang=6, body_sx=0.90, body_sy=1.08, fr_ang=-34, fl_ang=-26, br_ang=34, bl_ang=28, tail_ang=35, head_off=(5.5, -5.5), head_ang=-5),
        # Push-off: hind legs kicking back, front reaching forward
        dict(cy=28, body_ang=10, body_sx=1.04, fr_ang=34, fl_ang=26, br_ang=-36, bl_ang=-28, tail_ang=60, head_off=(7.5, -6.5), head_ang=-2, air_lift=2),
        # Full airborne stretch: sleek horizontal body, tail streaming straight back!
        dict(cy=27, body_ang=-4, body_sx=1.14, body_sy=0.92, fr_ang=48, fl_ang=38, br_ang=-48, bl_ang=-38, tail_ang=78, head_off=(8.5, -5.0), head_ang=3, air_lift=4),
        # Reach & land: front paws landing, hind tucking forward
        dict(cy=29, body_ang=-8, body_sx=0.98, fr_ang=26, fl_ang=14, br_ang=24, bl_ang=16, tail_ang=48, head_off=(6.8, -5.0), head_ang=4, air_lift=1),
    ]
    for sp in run_specs:
        frames.append(draw_frame(parts, sp))

    # 12..13: SIT (flat grounded hind haunch + straight front paws resting on ground + curled low tail)
    sit_base = dict(
        cx=31, cy=30, body_ang=24, body_sx=0.86, body_sy=1.04,
        hide_bl=True, br_off=(-9.5, 4.5), br_ang=82, br_sy=0.85,
        fr_off=(3.8, 3.8), fr_ang=-24, fl_off=(8.0, 2.5), fl_ang=-24,
        head_off=(7.0, -7.2), head_ang=-2,
        tail_off=(-11.5, 4.0), tail_ang=68, tail_sy=0.88,
    )
    frames.append(draw_frame(parts, sit_base))
    frames.append(draw_frame(parts, {**sit_base, "tail_ang": 56, "head_ang": -6, "head_off": (7.0, -6.8)}))

    # 14..15: GROOM (seated cat lifting near front paw to lick cheek/face while far front paw stays grounded!)
    frames.append(draw_frame(parts, {
        **sit_base,
        "fr_over_head": True, "fr_off": (8.5, -2.5), "fr_ang": 102, "fr_sy": 0.88,
        "head_off": (7.2, -6.5), "head_ang": -12, "tail_ang": 64,
    }))
    frames.append(draw_frame(parts, {
        **sit_base,
        "fr_over_head": True, "fr_off": (9.2, -3.6), "fr_ang": 118, "fr_sy": 0.88,
        "head_off": (7.5, -5.8), "head_ang": -18, "tail_ang": 56,
    }))

    # 16..17: SLEEP (cozy curled-up loaf cat, eyes closed, gentle breathing)
    sleep_base = dict(
        cx=31, cy=35, body_ang=0, body_sx=1.02, body_sy=0.92,
        hide_legs=True, sleep_eyes=True,
        head_off=(7.2, -1.5), head_ang=-8,
        tail_off=(-11.0, 1.5), tail_ang=68, tail_sy=0.85,
    )
    frames.append(draw_frame(parts, sleep_base))
    frames.append(draw_frame(parts, {**sleep_base, "body_sy": 0.98, "head_off": (7.2, -1.0)}))

    # 18: STRETCH (classic cat morning stretch: chest low, front paws stretched forward, rump & tail high!)
    frames.append(draw_frame(parts, dict(
        cx=31, cy=31, body_ang=-22, body_sx=1.12, body_sy=0.92,
        fr_off=(7.5, 4.0), fr_ang=56, fl_off=(11.0, 3.5), fl_ang=62,
        br_off=(-11.0, 3.5), br_ang=16, bl_off=(-7.0, 3.5), bl_ang=12,
        head_off=(8.0, -3.5), head_ang=14,
        tail_off=(-13.5, -5.0), tail_ang=18,
    )))

    assert len(frames) == 19
    return frames


def main():
    SCRATCH.mkdir(parents=True, exist_ok=True)
    parts = extract_cat_parts()
    orange_frames = build_all_19_frames(parts)

    sheet_orange = Image.new("RGBA", (CW * 19, CH), (0, 0, 0, 0))
    for i, fr in enumerate(orange_frames):
        sheet_orange.alpha_composite(fr, (i * CW, 0))

    sheet_grey = recolor_to_grey(sheet_orange)

    p_or = OUT_DIR / "cat_orange.png"
    p_gr = OUT_DIR / "cat_grey.png"
    sheet_orange.save(p_or)
    sheet_grey.save(p_gr)
    print(f"Saved {p_or} {sheet_orange.size} and {p_gr} {sheet_grey.size}")

    # Audit contact sheet (4x zoomed, 2 rows: orange + grey, labeled per anim)
    labels = ["st0", "st1", "wk0", "wk1", "wk2", "wk3", "wk4", "wk5", "rn0", "rn1", "rn2", "rn3", "sit0", "sit1", "grm0", "grm1", "slp0", "slp1", "str"]
    z = 3
    cw, ch = CW * z, CH * z
    # 10 cols x 2 half-rows per coat -> easy to inspect closely!
    cols = 10
    audit = Image.new("RGBA", (cols * cw, 4 * (ch + 18) + 20), (46, 58, 44, 255))
    dr = ImageDraw.Draw(audit)
    dr.text((8, 4), "CAT ANIMATION AUDIT (ORANGE & GREY — 19 FRAMES, 3x ZOOM)", fill=(255, 240, 190, 255))
    for ci_coat, (cname, sh) in enumerate([("ORANGE", sheet_orange), ("GREY", sheet_grey)]):
        for i in range(19):
            r = ci_coat * 2 + (i // cols)
            c = i % cols
            x0, y0 = c * cw, 20 + r * (ch + 18)
            dr.text((x0 + 4, y0 + 2), f"{cname[:2]} {i}:{labels[i]}", fill=(235, 235, 235, 255))
            dr.line([(x0, y0 + 16 + GROUND_Y * z), (x0 + cw, y0 + 16 + GROUND_Y * z)], fill=(90, 115, 78, 255))
            cell = sh.crop((i * CW, 0, (i + 1) * CW, CH)).resize((cw, ch), Image.NEAREST)
            audit.alpha_composite(cell, (x0, y0 + 16))
            dr.rectangle([(x0, y0 + 16), (x0 + cw - 1, y0 + 16 + ch - 1)], outline=(70, 88, 65, 180))
    out_audit = SCRATCH / "cat_anim_audit.png"
    audit.save(out_audit)
    print(f"Saved {out_audit} {audit.size}")


if __name__ == "__main__":
    main()
