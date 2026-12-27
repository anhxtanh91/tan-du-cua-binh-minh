#!/usr/bin/env python3
"""Build crisp Octopath Traveler II HD-2D fallen father corpse sprite + ground blood/shadow decal."""
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
MASTER = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/"
    "refugee_corpse_v1_1798383756827.jpg"
)
OUT_DIR = ROOT / "web3d/public/assets/hd2d"
OUT_CORPSE = OUT_DIR / "refugee_corpse.png"
OUT_POOL = OUT_DIR / "refugee_blood_pool.png"
AUDIT = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/"
    "jetski_remote_agents_3p_devbox/7758080e-d8ba-427a-b171-2cafa864fb80/"
    "scratch/refugee_corpse_audit.png"
)

CANVAS_W, CANVAS_H = 96, 56
TARGET_BODY_W = 88


def remove_magenta_bg(img_rgb: Image.Image) -> Image.Image:
    """Chroma-key pure #FF00FF via border flood-fill + anti-fringe despill."""
    arr = np.array(img_rgb.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    # Magenta score: high R & B, low G, close R & B
    mag_score = np.minimum(r, b) - g - 0.65 * np.abs(r - b)
    is_bg_cand = (mag_score > 60) & (r > 110) & (b > 110) & (g < 145)

    # Flood fill background from edges so interior dark outline/reds stay safe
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

    # Also catch enclosed magenta pockets (e.g. gap between legs or under arm)
    strict_mag = (r > 180) & (b > 180) & (g < 95) & (np.abs(r - b) < 60)
    bg = visited | strict_mag

    alpha = np.where(bg, 0, 255).astype(np.uint8)

    # Remove tiny JPEG specks outside main body
    out_rgba = np.dstack([arr.clip(0, 255).astype(np.uint8), alpha])

    # Keep only large connected components (>= 200 px at master res)
    fg = alpha > 0
    comp_id = np.zeros((h, w), dtype=np.int32)
    cid = 0
    keep = set()
    for y in range(h):
        for x in range(w):
            if fg[y, x] and comp_id[y, x] == 0:
                cid += 1
                stack = [(y, x)]
                comp_id[y, x] = cid
                count = 0
                while stack:
                    sy, sx = stack.pop()
                    count += 1
                    for ny, nx in ((sy - 1, sx), (sy + 1, sx), (sy, sx - 1), (sy, sx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and comp_id[ny, nx] == 0:
                            comp_id[ny, nx] = cid
                            stack.append((ny, nx))
                if count >= 200:
                    keep.add(cid)

    mask_keep = np.isin(comp_id, list(keep))
    out_rgba[..., 3] = np.where(mask_keep, 255, 0).astype(np.uint8)

    # Despill purple/magenta halo on boundary pixels (2px ring)
    bg_f = (out_rgba[..., 3] == 0)
    # Dilate background mask by 3px
    dil = bg_f.copy()
    for _ in range(3):
        p = np.pad(dil, 1, constant_values=True)
        dil = (
            p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
            | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
            | dil
        )
    edge = dil & (out_rgba[..., 3] > 0)
    rf = out_rgba[..., 0].astype(np.float32)
    gf = out_rgba[..., 1].astype(np.float32)
    bf = out_rgba[..., 2].astype(np.float32)
    purple_edge = edge & (bf > gf + 10) & (rf > gf + 10) & ((bf - gf) > 12)
    # Drop ultra-bright pink border fringe completely; darken mild purple fringe to dark brown outline
    bright_pink = purple_edge & (np.minimum(rf, bf) - gf > 55) & (rf > 125) & (bf > 125)
    out_rgba[bright_pink, 3] = 0
    mild_purple = purple_edge & ~bright_pink
    out_rgba[mild_purple, 0] = np.minimum(rf[mild_purple], gf[mild_purple] * 1.15 + 16).clip(0, 255)
    out_rgba[mild_purple, 2] = np.minimum(bf[mild_purple], gf[mild_purple] * 0.95 + 10).clip(0, 255)
    out_rgba[mild_purple, 1] = np.minimum(gf[mild_purple], 48).clip(0, 255)

    return Image.fromarray(out_rgba, "RGBA")


def post_despill_crisp(img_rgba: Image.Image) -> Image.Image:
    """Sharpen alpha to clean pixel cutout & ensure zero residual magenta fringe."""
    arr = np.array(img_rgba, dtype=np.uint8)
    a = arr[..., 3]
    # Hard pixel alpha matching Octopath II crisp edges
    arr[..., 3] = np.where(a >= 105, 255, 0).astype(np.uint8)
    arr[arr[..., 3] == 0] = 0

    # Check magenta bleed after Lanczos downscale
    r, g, b, a = (
        arr[..., 0].astype(np.int32),
        arr[..., 1].astype(np.int32),
        arr[..., 2].astype(np.int32),
        arr[..., 3].astype(np.int32),
    )
    fg = a > 0
    pink = fg & (r > 130) & (b > 120) & (g < 85) & (np.abs(r - b) < 55)
    arr[pink, 0] = 36
    arr[pink, 1] = 24
    arr[pink, 2] = 20

    # Slightly desaturate & cool skin/overall colors slightly for lifeless pallor?
    # Wait: master art already looks pale and tragic — keep rich pixel contrast, tiny cool tint (-3% sat, -4% R warmth)
    out = arr.copy()
    rgb = out[..., :3].astype(np.float32)
    lum = (rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114)[..., None]
    # Keep bloodstains vivid dark red!
    is_red = (r > g + 35) & (r > b + 30) & fg
    desat = rgb * 0.88 + lum * 0.12
    # Slightly darken very bright edges so he settles naturally into the dirt
    desat = desat * 0.94
    out[..., :3] = np.where(is_red[..., None], rgb * 0.95, desat).clip(0, 255).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    return Image.fromarray(out, "RGBA")


def build_blood_and_shadow_decal(corpse_img: Image.Image) -> Image.Image:
    """Create a hand-crafted pixel-art ground contact shadow + organic dark crimson blood pool."""
    w, h = corpse_img.size
    arr = np.array(corpse_img, dtype=np.uint8)
    fg = arr[..., 3] > 128

    # Soft grounded shadow silhouette compressed slightly downward beneath body
    sh = Image.new("L", (w, h), 0)
    sh_arr = np.zeros((h, w), dtype=np.uint8)
    sh_arr[fg] = 255
    sh = Image.fromarray(sh_arr, "L").filter(ImageFilter.GaussianBlur(radius=2.2))

    # Build pixel decal
    decal = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    da = np.zeros((h, w, 4), dtype=np.uint8)

    # Shift shadow +2px down to sit squarely underneath limbs/torso
    sh_np = np.array(sh, dtype=np.float32)
    sh_shift = np.zeros_like(sh_np)
    sh_shift[2:, :] = sh_np[:-2, :]
    # Subtle contact shadow under entire body
    shadow_alpha = np.clip((sh_shift * 0.42), 0, 115).astype(np.uint8)
    # Quantize to 2-step pixel feel
    shadow_alpha = np.where(shadow_alpha >= 75, 110, np.where(shadow_alpha >= 32, 62, 0)).astype(np.uint8)
    da[..., 0] = 20
    da[..., 1] = 16
    da[..., 2] = 14
    da[..., 3] = shadow_alpha

    # Organic dark crimson blood pool radiating under the chest wound (right-center torso ~ x=56..72, y=22..39)
    yy, xx = np.mgrid[0:h, 0:w]
    rng = np.random.default_rng(42)
    # Combine several overlapping irregular blobs for natural puddle silhouette
    blobs = [
        (60.0, 31.0, 14.5, 9.5, 1.02),
        (53.5, 36.5, 10.0, 6.2, 0.94),
        (67.5, 34.5, 9.5, 6.5, 0.96),
        (61.0, 24.5, 8.0, 5.2, 0.88),
        (46.0, 38.0, 5.5, 3.6, 0.78),
        (73.5, 30.0, 5.0, 3.5, 0.76),
    ]
    field = np.zeros((h, w), dtype=np.float32)
    for cx, cy, rx, ry, wt in blobs:
        d = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
        field = np.maximum(field, wt - d * 0.50)

    # Pixel noise breaks up vector ellipse edge
    noise = (
        np.sin(xx * 0.85 + yy * 0.45) * 0.09
        + np.cos(xx * 0.55 - yy * 1.15) * 0.07
        + rng.uniform(-0.06, 0.06, (h, w))
    )
    fval = field + noise

    # Three-tone Octopath pixel blood puddle: outer dried stain, mid crimson, dark coagulated core
    outer = fval > 0.40
    mid = fval > 0.58
    core = fval > 0.76

    da[outer] = (72, 13, 14, 178)
    da[mid] = (96, 17, 17, 222)
    da[core] = (54, 8, 9, 242)

    # Add a few tiny detached pixel droplets
    for dx, dy in [(42, 40), (45, 34), (76, 35), (71, 23), (51, 43), (64, 42)]:
        if 0 <= dy < h and 0 <= dx < w:
            da[dy, dx] = (86, 16, 16, 205)

    decal = Image.fromarray(da, "RGBA")
    return decal


def build_audit(corpse: Image.Image, decal: Image.Image) -> None:
    """Visual verification sheet: cutout checks, zoom detail, and 1:1 scale mockup next to standing NPCs."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    AUDIT.parent.mkdir(parents=True, exist_ok=True)

    # Load standing NPCs for real scale comparison (pixel_size=0.035 vs corpse pixel_size=0.0155 -> 2.26x upscale on NPCs)
    anim_dir = ROOT / "web3d/public/assets/anim8"
    boy = Image.open(anim_dir / "boy.png").convert("RGBA").crop((0, 0, 64, 64))
    hanna = Image.open(anim_dir / "hanna.png").convert("RGBA").crop((0, 0, 64, 64))
    elder = Image.open(anim_dir / "elder_f.png").convert("RGBA").crop((0, 0, 64, 64))
    porter = Image.open(anim_dir / "porter.png").convert("RGBA").crop((0, 0, 64, 64))

    W, H = 980, 560
    sheet = Image.new("RGBA", (W, H), (36, 39, 48, 255))
    draw = ImageDraw.Draw(sheet)

    # 1. Top-left: corpse alone on dark slate (4x)
    c4 = corpse.resize((corpse.width * 4, corpse.height * 4), Image.NEAREST)
    draw.rectangle((20, 32, 20 + c4.width + 16, 32 + c4.height + 16), fill=(48, 52, 66, 255))
    draw.text((20, 12), "1) Corpse cutout (4x) — check zero magenta fringe", fill=(235, 235, 240))
    sheet.paste(c4, (28, 40), c4)

    # 2. Top-right: ground decal + corpse combined on dirt color (4x)
    dirt = Image.new("RGBA", (c4.width + 16, c4.height + 16), (118, 102, 82, 255))
    d4 = decal.resize((decal.width * 4, decal.height * 4), Image.NEAREST)
    dirt.paste(d4, (8, 16), d4)
    dirt.paste(c4, (8, 8), c4)
    draw.text((460, 12), "2) On dirt with blood pool + contact shadow (4x)", fill=(235, 235, 240))
    sheet.paste(dirt, (460, 32))

    # 3. Bottom: true world-scale comparison (1 world meter = 150 px)
    # Standing sprites: 1 px = 0.035m -> 5.25 px per sprite px; corpse: 1 px = 0.0155m -> 2.325 px per sprite px
    draw.text((20, 290), "3) World-scale comparison (boy + hanna + elder_f + standing porter vs fallen corpse)", fill=(235, 235, 240))
    scene = Image.new("RGBA", (940, 240), (106, 94, 76, 255))
    sd = ImageDraw.Draw(scene)
    # Subtle dirt patches
    rng = np.random.default_rng(7)
    for _ in range(180):
        px = int(rng.integers(0, 940))
        py = int(rng.integers(0, 240))
        col = (94, 83, 66, 255) if rng.random() > 0.5 else (118, 105, 86, 255)
        sd.rectangle((px, py, px + 6, py + 3), fill=col)

    def place_npc(spr, cx, foot_y):
        scale = 0.035 * 150.0  # 5.25 px per texel
        ns = spr.resize((round(spr.width * scale), round(spr.height * scale)), Image.NEAREST)
        # feet are at row 59 inside 64x64 cell
        scene.paste(ns, (int(cx - ns.width / 2), int(foot_y - 59 * scale)), ns)

    # Standing porter reference on far left
    place_npc(porter, 130, 195)
    sd.text((88, 205), "porter (living)", fill=(240, 235, 215))

    # Mourning scene mockup on right
    place_npc(hanna, 560, 152)  # behind corpse
    # Corpse + decal slightly foreshortened (cos ~28 deg)
    cs = 0.0155 * 150.0  # 2.325 px/texel
    cw, ch = round(corpse.width * cs), round(corpse.height * cs * 0.88)
    dm = decal.resize((cw, round(decal.height * cs * 0.56)), Image.NEAREST)
    cm = corpse.resize((cw, ch), Image.NEAREST)
    scene.paste(dm, (int(565 - dm.width / 2), int(162 - dm.height / 2 + 12)), dm)
    scene.paste(cm, (int(565 - cm.width / 2), int(162 - cm.height / 2)), cm)

    place_npc(boy, 415, 190)
    place_npc(elder, 725, 188)
    sd.text((390, 205), "kid1", fill=(240, 235, 215))
    sd.text((525, 205), "fallen father (corpse)", fill=(240, 235, 215))
    sd.text((705, 205), "elder/wife", fill=(240, 235, 215))

    sheet.paste(scene, (20, 310))
    sheet.save(AUDIT)
    print(f"Saved audit: {AUDIT}")


def main() -> None:
    print(f"Loading master: {MASTER}")
    raw = Image.open(MASTER).convert("RGB")
    cut = remove_magenta_bg(raw)

    bbox = cut.getbbox()
    assert bbox, "Foreground extraction failed!"
    crop = cut.crop(bbox)
    cw, ch = crop.size
    print(f"Cropped master body: {cw}x{ch}")

    # Preserve aspect ratio while fitting inside 96x56 with generous margins
    scale = min(TARGET_BODY_W / cw, (CANVAS_H - 8) / ch)
    tw, th = max(1, round(cw * scale)), max(1, round(ch * scale))
    small = crop.resize((tw, th), Image.LANCZOS)
    small = post_despill_crisp(small)

    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    ox = (CANVAS_W - tw) // 2
    oy = (CANVAS_H - th) // 2
    canvas.paste(small, (ox, oy), small)

    # Check residual pure pink
    arr = np.array(canvas, dtype=np.int32)
    fg = arr[..., 3] > 20
    pink = fg & (arr[..., 0] > 165) & (arr[..., 2] > 165) & (arr[..., 1] < 95) & (np.abs(arr[..., 0] - arr[..., 2]) < 50)
    print(f"Final sprite: {canvas.size}, opaque={int(fg.sum())}, pink_residual={int(pink.sum())}")

    decal = build_blood_and_shadow_decal(canvas)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    canvas.save(OUT_CORPSE)
    decal.save(OUT_POOL)
    print(f"Saved {OUT_CORPSE} and {OUT_POOL}")

    build_audit(canvas, decal)


if __name__ == "__main__":
    main()
