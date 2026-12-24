"""Khung xương 3D dựng từ sprite gốc (voxel rig) — v0.95.

Ý tưởng: mỗi nhân vật có 4 hình đứng yên (S, W, N, E). Giao 4 bóng hình đó cho ra một khối voxel
(visual hull); mỗi mặt voxel mang đúng màu pixel của hình nhìn từ phía đó. Khối được chia thành
bộ phận (đầu, thân, tay trên/cẳng tay trái-phải, đùi/cẳng chân trái-phải, đồ cầm tay) và xoay theo
khớp (vai, khuỷu, hông, gối, cổ, eo). Mỗi frame được dựng lại bằng phép chiếu trực giao + z-buffer,
rồi kẻ viền 1px như sprite gốc. Nhờ vậy tay chân chuyển động thật, có cả 8 hướng thật (kể cả chéo),
mà màu sắc, khuôn mặt, quần áo vẫn là của hình gốc.
"""
import math
import numpy as np

FW = 64
NK = 40           # độ sâu lưới voxel (trục z), z = k - 20 + 0.5
KC = 20
DIR_YAW = {"S": 0, "SW": -40, "W": -90, "NW": -140, "N": 180, "NE": 140, "E": 90, "SE": 40}
# cách dựng từng hướng: (yaw, zscale, mặt ưu tiên)
DIR_VIEW = {"S": (0, 1.0, None), "W": (-90, 1.0, None), "N": (180, 1.0, None), "E": (90, 1.0, None),
            "SW": (-38, 0.5, 0), "SE": (38, 0.5, 0), "NW": (-142, 0.5, 1), "NE": (142, 0.5, 1)}


def luma(c):
    return 0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]


def strip_outline(img, ol):
    """Bỏ viền tối ngoài cùng (sẽ kẻ lại sau khi dựng)."""
    a = img.copy()
    m = a[..., 3] > 0
    edge = m.copy()
    edge[1:-1, 1:-1] = m[1:-1, 1:-1] & ~(m[:-2, 1:-1] & m[2:, 1:-1] & m[1:-1, :-2] & m[1:-1, 2:])
    dark = luma(a[..., :3].astype(np.float32)) < max(70.0, luma(np.array(ol, np.float32)) + 30.0)
    kill = edge & dark
    a[kill] = 0
    return a


def nearest_fill(img):
    """Ô trong suốt lấy màu ô có màu gần nhất (để mặt voxel ở rìa không bị trống)."""
    out = img.copy()
    m = out[..., 3] > 0
    if not m.any():
        return out
    for _ in range(6):
        if m.all():
            break
        nm = m.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            sh_m = np.roll(m, (dy, dx), (0, 1))
            sh_c = np.roll(out, (dy, dx), (0, 1))
            take = ~nm & sh_m
            out[take] = sh_c[take]
            nm |= take
        m = nm
    return out


def rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], np.float32)


def ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], np.float32)


def rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], np.float32)


D2R = math.pi / 180.0

# bộ phận
HEAD, TORSO, UARM_L, FARM_L, UARM_R, FARM_R, THIGH_L, SHIN_L, THIGH_R, SHIN_R = range(10)


def capsule_mask(m, sh, hand, rad):
    (sx, sy), (hx, hy) = sh, hand
    Ys, Xs = np.mgrid[0:FW, 0:FW]
    px, py = Xs + 0.5, Ys + 0.5
    vx, vy = hx - sx, hy - sy
    L2 = max(1e-6, vx * vx + vy * vy)
    t = np.clip(((px - sx) * vx + (py - sy) * vy) / L2, 0, 1)
    d = np.hypot(px - (sx + t * vx), py - (sy + t * vy))
    return (d <= rad) & m & (py >= sy - 1), t, d


def item_mask(img, spec):
    """spec: (x0, y0, x1, y1, side[, (sx, sy)]) — có điểm mồi thì loang theo màu trong khung."""
    m = img[..., 3] > 0
    x0, y0, x1, y1 = spec[:4]
    box = np.zeros_like(m)
    box[y0:y1 + 1, x0:x1 + 1] = True
    if len(spec) < 6:
        return box & m
    if spec[5] == "grey":
        c = img[..., :3].astype(np.float32) / 255.0
        mx, mn = c.max(-1), c.min(-1)
        sat = (mx - mn) / np.maximum(mx, 1e-6)
        out = box & m & (sat < 0.16) & (mx > 0.28) & (mx < 0.9)
        ring = np.zeros_like(out)
        ring[1:] |= out[:-1]; ring[:-1] |= out[1:]; ring[:, 1:] |= out[:, :-1]; ring[:, :-1] |= out[:, 1:]
        dark = luma(img[..., :3].astype(np.float32)) < 70
        return out | (ring & box & m & dark)
    sx, sy = spec[5]
    col = img[..., :3].astype(int)
    out = np.zeros_like(m)
    st = [(sy, sx)]
    out[sy, sx] = True
    while st:
        y, x = st.pop()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                ny, nx = y + dy, x + dx
                if 0 <= ny < FW and 0 <= nx < FW and box[ny, nx] and m[ny, nx] and not out[ny, nx]:
                    if np.abs(col[ny, nx] - col[y, x]).sum() < 60:
                        out[ny, nx] = True
                        st.append((ny, nx))
    # thêm viền tối sát đồ vật
    ring = np.zeros_like(out)
    ring[1:] |= out[:-1]; ring[:-1] |= out[1:]; ring[:, 1:] |= out[:, :-1]; ring[:, :-1] |= out[:, 1:]
    dark = luma(img[..., :3].astype(np.float32)) < 70
    return out | (ring & box & m & dark)


def fill_toward_center(img, rm, soft=None):
    """soft: ô (đồ cầm tay đè lên thân) chỉ cần có màu phía trong là vá được."""
    out = img.copy()
    m = img[..., 3] > 0
    keep = m & ~rm
    if soft is None:
        soft = np.zeros_like(rm)
    for y in range(FW):
        xs = np.where(rm[y])[0]
        if len(xs) == 0:
            continue
        kx = np.where(keep[y])[0]
        for x in xs:
            left, right = kx[kx < x], kx[kx > x]
            inner = right if x < 32 else left
            ok_soft = False
            if soft[y, x] and len(inner):
                j = inner.min() if x < 32 else inner.max()
                seg = m[y, min(x, j):max(x, j) + 1]
                ok_soft = bool(seg.all())
            if (len(left) and len(right)) or ok_soft:
                src = right.min() if x < 32 else left.max()
                if not len(inner):
                    src = left.max() if len(left) else right.min()
                out[y, x] = img[y, src]
            else:
                out[y, x] = 0
    # cắt gai mảnh 1px còn sót
    for _ in range(4):
        mm = out[..., 3] > 0
        p_ = np.pad(mm, 1)
        nb = p_[:-2, 1:-1].astype(int) + p_[2:, 1:-1] + p_[1:-1, :-2] + p_[1:-1, 2:]
        spur = mm & (nb <= 1) | (mm & (nb == 2) & ((p_[:-2, 1:-1] & p_[2:, 1:-1]) == 0) & ((p_[1:-1, :-2] & p_[1:-1, 2:]) == 0) & False)
        thin_h = mm & ~p_[:-2, 1:-1] & ~p_[2:, 1:-1] & rm
        kill = spur | thin_h
        if not kill.any():
            break
        out[kill] = 0
    return out


def front_removal(S, arms):
    m = S[..., 3] > 0
    rm = np.zeros((FW, FW), bool)
    for side in ("L", "R"):
        if side in arms:
            a = arms[side]
            rad = a[2] if len(a) > 2 else 2.4
            rm |= capsule_mask(m, a[0], a[1], rad + 0.7)[0]
            wide = capsule_mask(m, a[0], a[1], rad + 2.0)[0]
            Xs = np.arange(FW)[None, :] + 0.5
            outer = (Xs < a[0][0]) if side == "L" else (Xs > a[0][0])
            rm |= wide & outer
            # mảnh viền sót phía ngoài tay
            ylo, yhi = min(a[0][1], a[1][1]) - 1, max(a[0][1], a[1][1]) + 3
            lim = (min(a[0][0], a[1][0]) - rad - 0.5) if side == "L" else (max(a[0][0], a[1][0]) + rad + 0.5)
            Ys = np.arange(FW)[:, None] + 0.5
            band_y = (Ys >= ylo) & (Ys <= yhi)
            rm |= m & band_y & ((Xs < lim) if side == "L" else (Xs > lim))
    soft = np.zeros_like(rm)
    for it in arms.get("items", []):
        im_ = item_mask(S, it)
        soft |= im_ & ~rm
        rm |= im_
    return rm, soft


def clean_side(W, arm, items):
    """Xoá tay gần + đồ cầm tay đã vẽ sẵn trên hình nhìn ngang (W, mặt quay trái): vá bằng màu thân
    phía sau lưng; chỗ thò ra ngoài thân thì bỏ trống."""
    out = W.copy()
    rm = np.zeros((FW, FW), bool)
    if arm is not None:
        rm |= capsule_mask(W[..., 3] > 0, arm[0], arm[1], arm[2] if len(arm) > 2 else 2.2)[0]
    for it in items:
        rm |= item_mask(W, it)
    m = W[..., 3] > 0
    keep = m & ~rm
    for y in range(FW):
        xs = np.where(rm[y])[0]
        if len(xs) == 0:
            continue
        kx = np.where(keep[y])[0]
        for x in xs:
            left, right = kx[kx < x], kx[kx > x]
            col = keep[:, x]
            above = col[max(0, y - 6):y].any()
            below = col[y + 1:y + 7].any()
            if len(right) and (len(left) or (above and below)):
                src = right[right > x].min()
                # lấy màu phía lưng (bên phải), cách 1 px để tránh viền
                src2 = min(src + 1, right.max()) if (right > src).any() else src
                out[y, x] = W[y, src2] if keep[y, src2] else W[y, src]
            elif len(left) and above and below:
                out[y, x] = W[y, left.max()]
            else:
                out[y, x] = 0
    # bỏ mảnh vụn rời khỏi thân
    m2 = out[..., 3] > 0
    seen = np.zeros_like(m2)
    for sy, sx in zip(*np.where(m2)):
        if seen[sy, sx]:
            continue
        comp, st = [], [(sy, sx)]
        seen[sy, sx] = True
        while st:
            cy, cx = st.pop()
            comp.append((cy, cx))
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < FW and 0 <= nx < FW and m2[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    st.append((ny, nx))
        if len(comp) < 8:
            for cy, cx in comp:
                out[cy, cx] = 0
    return out, rm


class Model:
    def __init__(self, views, ol, skirt=False, seg_img=None, arms_override=None, side_arms=None, neck_add=0):
        self.neck_add = neck_add   # số hàng hạ cổ xuống cho nhân vật đầu to (cằm thấp hơn 34% chiều cao)
        """views: dict S/W/N/E -> ảnh RGBA 64x64 (frame đứng yên gốc)."""
        self.ol = tuple(int(c) for c in ol[:3])
        self.skirt = skirt
        self.side_arms = side_arms
        self.W_orig = views["W"].copy()
        self.arm_z = (0.0, 0.0)
        if side_arms and "arm" in side_arms:
            (wsx, _), (whx, _) = side_arms["arm"][:2]
            self.arm_z = (31.5 - wsx, 31.5 - whx)
        self.W_armmask = np.zeros((FW, FW), bool)
        if side_arms:
            Wc, rm = clean_side(views["W"], side_arms.get("arm"), side_arms.get("items", []))
            self.W_armmask = capsule_mask(views["W"][..., 3] > 0, side_arms["arm"][0], side_arms["arm"][1], 2.4)[0]
            views = dict(views)
            views["W"] = Wc
            views["E"] = Wc[:, ::-1].copy()
        self.S_orig, self.N_orig = views["S"].copy(), views["N"].copy()
        if arms_override:
            rmS, softS = front_removal(views["S"], arms_override)
            views = dict(views)
            views["S"] = fill_toward_center(views["S"], rmS, softS)
            views["N"] = fill_toward_center(views["N"], rmS[:, ::-1], softS[:, ::-1])
        st = {k: strip_outline(v, ol) for k, v in views.items()}
        self.st = st
        fill = {k: nearest_fill(v) for k, v in st.items()}
        self.fillS_orig = nearest_fill(strip_outline(self.S_orig, ol))
        self.fillN_orig = nearest_fill(strip_outline(self.N_orig, ol))
        mS = st["S"][..., 3] > 0
        mN = st["N"][..., 3] > 0
        mW = st["W"][..., 3] > 0
        mE = st["E"][..., 3] > 0
        ys, xs, ks = np.meshgrid(np.arange(FW), np.arange(FW), np.arange(NK), indexing="ij")
        colW = 51 - ks
        colE = ks + 12
        okW = (colW >= 0) & (colW < FW)
        okE = (colE >= 0) & (colE < FW)
        inside = mS[ys, xs] & mN[ys, FW - 1 - xs]
        inside &= okW & mW[ys, np.clip(colW, 0, FW - 1)]
        inside &= okE & mE[ys, np.clip(colE, 0, FW - 1)]
        # tay & đồ cầm tay: khối riêng theo độ sâu đo từ hình nhìn ngang (không phụ thuộc bóng hình ngang)
        self.segment(seg_img if seg_img is not None else self.S_orig, arms_override)
        pp = self.part_px
        armpx = np.isin(pp, [UARM_L, FARM_L, UARM_R, FARM_R]) & (self.S_orig[..., 3] > 0)
        zs, zh = self.arm_z
        zk = ks - KC + 0.5
        zc = zs + self.t_px[ys, xs] * (zh - zs)
        band = armpx[ys, xs] & ~self.item_px[ys, xs] & (np.abs(zk - zc) <= 2.6)
        band |= self.item_px[ys, xs] & (self.S_orig[..., 3] > 0)[ys, xs] & (np.abs(zk - zh) <= 1.2)
        if not arms_override:
            band &= False
        inside = inside | band
        self.band3 = band
        self.inside = inside
        # mặt lộ ra ngoài
        pad = np.pad(inside, 1)
        exp = {
            "+z": inside & ~pad[1:-1, 1:-1, 2:],
            "-z": inside & ~pad[1:-1, 1:-1, :-2],
            "+x": inside & ~pad[1:-1, 2:, 1:-1],
            "-x": inside & ~pad[1:-1, :-2, 1:-1],
            "-y": inside & ~pad[:-2, 1:-1, 1:-1],
            "+y": inside & ~pad[2:, 1:-1, 1:-1],
        }
        surf = np.zeros_like(inside)
        for v in exp.values():
            surf |= v
        # giữ cả lớp ngay dưới bề mặt để khi xoay không thủng
        core = inside & ~surf
        pad2 = np.pad(surf, 1)
        near = core & (pad2[1:-1, 1:-1, 2:] | pad2[1:-1, 1:-1, :-2] | pad2[1:-1, 2:, 1:-1] | pad2[1:-1, :-2, 1:-1])
        keep = surf | near
        Y, X, K = np.where(keep)
        self.vy, self.vx, self.vk = Y, X, K
        self.pos = np.stack([X + 0.5 - 32.0, Y + 0.5, K - KC + 0.5], 1).astype(np.float32)
        n = len(Y)
        # màu theo 4 hướng nhìn + cờ mặt lộ
        self.col = np.zeros((n, 6, 4), np.uint8)
        self.col[:, 0] = fill["S"][Y, X]                       # +z (trước)
        self.col[:, 1] = fill["N"][Y, FW - 1 - X]              # -z (sau)
        self.col[:, 2] = fill["W"][Y, np.clip(51 - K, 0, FW - 1)]   # +x (sườn trái nhân vật, thấy khi đi W)
        self.col[:, 3] = fill["E"][Y, np.clip(K + 12, 0, FW - 1)]   # -x
        self.col[:, 4] = fill["S"][Y, X]                       # -y (đỉnh)
        self.col[:, 5] = fill["S"][Y, X]                       # +y (đáy)
        if neck_add:
            # nửa lưng: mặt trên/dưới lấy màu hình sau, để cúi đầu không lộ vệt màu da ngang gáy
            back = K < KC
            self.col[back, 4] = self.col[back, 1]
            self.col[back, 5] = self.col[back, 1]
        self.exp = np.stack([exp["+z"][Y, X, K], exp["-z"][Y, X, K], exp["+x"][Y, X, K],
                             exp["-x"][Y, X, K], exp["-y"][Y, X, K], exp["+y"][Y, X, K]], 1)
        self.normals = np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 1, 0]], np.float32)
        self._finish_parts()
        self._joint_overlap()

    # ------------------------------------------------------------- chia bộ phận theo hình nhìn thẳng
    def segment(self, S, arms_override=None):
        a = S
        m = a[..., 3] > 0
        ys = np.where(m.any(1))[0]
        y0, y1 = int(ys.min()), int(ys.max())
        H = y1 - y0 + 1
        self.y0, self.y1, self.H = y0, y1, H
        neck = y0 + int(round(H * 0.34)) + self.neck_add
        hip = y1 - max(4, int(round(H * 0.30)))
        self.neck, self.hip = neck, hip
        lum = luma(a[..., :3].astype(np.float32))
        darkth = max(70.0, luma(np.array(self.ol, np.float32)) + 34.0)
        dark = m & (lum < darkth)
        # thân lõi theo hàng: lấy vệt liền chứa tâm
        chest = y0 + int(round(H * 0.52))
        xs = np.where(m[chest])[0]
        W = xs.max() - xs.min() + 1
        maxw = max(3, int(round(W * 0.34)))
        part_px = np.full((FW, FW), TORSO, np.int8)
        part_px[:neck] = HEAD
        self.item_px = np.zeros((FW, FW), bool)
        arm_rows = {"L": {}, "R": {}}
        for side in ("L", "R"):
            started, miss = False, 0
            ref = None
            for y in range(neck - 1, min(FW, y1 + 1)):
                row = np.where(m[y])[0]
                if len(row) == 0:
                    break
                outer = int(row.min()) if side == "L" else int(row.max())
                step = 1 if side == "L" else -1
                if ref is None:
                    rr = np.where(m[chest])[0]
                    ref = int(rr.min()) if side == "L" else int(rr.max())
                if not started:
                    if (side == "L" and outer <= ref + 2) or (side == "R" and outer >= ref - 2):
                        if y >= neck:
                            started = True
                    if not started:
                        continue
                if (side == "L" and outer > ref + 2) or (side == "R" and outer < ref - 2):
                    break
                sep = None
                for j in range(2, maxw + 1):
                    x = outer + step * j
                    if 0 <= x < FW and dark[y, x] and not dark[y, x - step]:
                        sep = x
                        break
                if sep is None:
                    miss += 1
                    if miss > 1:
                        break
                    continue
                miss = 0
                arm_rows[side][y] = (min(outer, sep), max(outer, sep))
        self.capsules = {}
        self.t_px = np.zeros((FW, FW), np.float32)
        if arms_override:
            arm_rows = {"L": {}, "R": {}}
            for side in ("L", "R"):
                if side not in arms_override:
                    continue
                (sx, sy), (hx, hy) = arms_override[side][:2]
                rad = arms_override[side][2] if len(arms_override[side]) > 2 else 2.4
                self.capsules[side] = ((sx, sy), (hx, hy), rad)
                Ys, Xs = np.mgrid[0:FW, 0:FW]
                px, py = Xs + 0.5, Ys + 0.5
                vx, vy = hx - sx, hy - sy
                L2 = vx * vx + vy * vy
                t = np.clip(((px - sx) * vx + (py - sy) * vy) / L2, 0, 1)
                d = np.hypot(px - (sx + t * vx), py - (sy + t * vy))
                cap = (d <= rad) & m & (py >= sy - 1)
                # gồm cả viền tối bên ngoài sát cánh tay
                ring = np.zeros_like(cap)
                ring[:, 1:] |= cap[:, :-1]
                ring[:, :-1] |= cap[:, 1:]
                ring[1:] |= cap[:-1]
                ring &= dark & ~cap & (d <= rad + 1.2)
                outer = (px < sx) if side == "L" else (px > sx)
                cap |= ring & outer
                ys_, xs_ = np.where(cap)
                tt = t[ys_, xs_]
                self.t_px[cap] = t[cap]
                for y_, x_, t_ in zip(ys_, xs_, tt):
                    part_px[y_, x_] = (UARM_L if side == "L" else UARM_R) if t_ < 0.5 else (FARM_L if side == "L" else FARM_R)
                    arm_rows[side][int(y_)] = (0, 0)
            for spec in arms_override.get("items", []):
                im_ = item_mask(a, spec)
                part_px[im_] = FARM_L if spec[4] == "L" else FARM_R
                self.item_px |= im_
        self.arm_rows = arm_rows
        self.joints = {}
        for side, U, F in (("L", UARM_L, FARM_L), ("R", UARM_R, FARM_R)):
            rows = arm_rows[side]
            if side in self.capsules:
                (sx, sy), (hx, hy), _ = self.capsules[side]
                zs, zh = self.arm_z
                self.joints["sh" + side] = np.array([sx - 32.0, sy, zs], np.float32)
                self.joints["el" + side] = np.array([(sx + hx) / 2 - 32.0, (sy + hy) / 2, (zs + zh) / 2], np.float32)
                self.joints["hand" + side] = np.array([hx - 32.0, hy, zh], np.float32)
                continue
            if not rows:
                continue
            ry0, ry1 = min(rows), max(rows)
            elbow = ry0 + int(round((ry1 - ry0) * 0.48))
            for y, (xa, xb) in rows.items():
                part_px[y, xa:xb + (0 if side == "L" else 1)] = U if y < elbow else F
                if side == "L":
                    part_px[y, xa:xb] = U if y < elbow else F
                else:
                    part_px[y, xa + 1:xb + 1] = U if y < elbow else F
            def cx(y):
                xa, xb = rows[min(rows, key=lambda r: abs(r - y))]
                return (xa + xb + 1) / 2.0 - 32.0
            self.joints["sh" + side] = np.array([cx(ry0 + 1), ry0 + 1.5, 0.0], np.float32)
            self.joints["el" + side] = np.array([cx(elbow), elbow + 0.5, 0.0], np.float32)
            self.joints["hand" + side] = np.array([cx(ry1 - 1), ry1 - 0.5, 0.0], np.float32)
        # đồ cầm tay / phần thò ra ngoài thân: vệt không nối với vệt giữa -> theo tay gần nhất
        for y in (range(FW) if not arms_override else []):
            row = m[y]
            if not row.any():
                continue
            runs, x = [], 0
            while x < FW:
                if row[x]:
                    s = x
                    while x < FW and row[x]:
                        x += 1
                    runs.append((s, x - 1))
                else:
                    x += 1
            center = [r for r in runs if r[0] <= 32 <= r[1] + 1]
            if not center and runs:
                center = [min(runs, key=lambda r: min(abs(r[0] - 32), abs(r[1] - 32)))]
            for r in runs:
                if r in center:
                    continue
                side = "L" if r[1] < 32 else "R"
                part_px[y, r[0]:r[1] + 1] = FARM_L if side == "L" else FARM_R
                self.item_px[y, r[0]:r[1] + 1] = True
        # chân
        ft = hip
        knee = ft + (y1 - ft) // 2
        self.knee = knee
        for y in range(ft, FW):
            for x in range(FW):
                if part_px[y, x] == TORSO and m[y, x]:
                    left = x < 32
                    if y < knee:
                        part_px[y, x] = THIGH_L if left else THIGH_R
                    else:
                        part_px[y, x] = SHIN_L if left else SHIN_R
        legL = np.where((part_px[ft:] == SHIN_L) | (part_px[ft:] == THIGH_L))
        legR = np.where((part_px[ft:] == SHIN_R) | (part_px[ft:] == THIGH_R))
        lcx = (legL[1].mean() + 0.5 - 32) if len(legL[1]) else -2.0
        rcx = (legR[1].mean() + 0.5 - 32) if len(legR[1]) else 2.0
        self.joints["hipL"] = np.array([lcx, ft + 0.5, 0], np.float32)
        self.joints["hipR"] = np.array([rcx, ft + 0.5, 0], np.float32)
        self.joints["kneeL"] = np.array([lcx, knee + 0.5, 0], np.float32)
        self.joints["kneeR"] = np.array([rcx, knee + 0.5, 0], np.float32)
        self.joints["neck"] = np.array([0, neck + 0.5, 0], np.float32)
        self.joints["waist"] = np.array([0, hip + 0.5, 0], np.float32)
        self.joints["footY"] = y1 + 0.5
        self.part_px = part_px

    def _joint_overlap(self):
        """Nhân đôi 2 hàng voxel ở mỗi khớp sang bộ phận con để khi gập không bị hở."""
        add = []
        y = self.vy
        for par, child, y0, y1 in ((THIGH_L, SHIN_L, self.knee - 2, self.knee), (THIGH_R, SHIN_R, self.knee - 2, self.knee),
                                   (TORSO, THIGH_L, self.hip - 2, self.hip), (TORSO, THIGH_R, self.hip - 2, self.hip)):
            sel = (self.part == par) & (y >= y0) & (y < y1)
            if child in (THIGH_L, THIGH_R):
                sel &= (self.vx < 32) if child == THIGH_L else (self.vx >= 32)
            add.append((np.where(sel)[0], child))
        for side, U, F in (("L", UARM_L, FARM_L), ("R", UARM_R, FARM_R)):
            if "el" + side in self.joints:
                ey = self.joints["el" + side][1]
                sel = (self.part == U) & (y >= ey - 2.5)
                add.append((np.where(sel)[0], F))
        if not add:
            return
        idx = np.concatenate([a for a, _ in add])
        parts = np.concatenate([np.full(len(a), c, np.int16) for a, c in add])
        for name in ("vy", "vx", "vk"):
            setattr(self, name, np.concatenate([getattr(self, name), getattr(self, name)[idx]]))
        self.pos = np.concatenate([self.pos, self.pos[idx]])
        self.col = np.concatenate([self.col, self.col[idx]])
        self.exp = np.concatenate([self.exp, self.exp[idx]])
        self.part = np.concatenate([self.part, parts])

    def _finish_parts(self):
        self.part = self.part_px[self.vy, self.vx].astype(np.int16)
        inband = self.band3[self.vy, self.vx, self.vk]
        limb = np.isin(self.part, [UARM_L, FARM_L, UARM_R, FARM_R])
        if self.capsules:
            nb = limb & ~inband
            vy_, vx_ = self.vy[nb], self.vx[nb]
            leg = np.where(vy_ >= self.knee, np.where(vx_ < 32, SHIN_L, SHIN_R),
                           np.where(vx_ < 32, THIGH_L, THIGH_R))
            self.part[nb] = np.where(vy_ >= self.hip, leg, TORSO)
            # tay/đồ cầm tay lấy màu hình gốc (trước khi xoá tay khỏi thân)
            lv = limb & inband
            self.col[lv, 0] = self.fillS_orig[self.vy[lv], self.vx[lv]]
            self.col[lv, 4] = self.col[lv, 0]
            self.col[lv, 5] = self.col[lv, 0]
            self.col[lv, 1] = self.fillN_orig[self.vy[lv], FW - 1 - self.vx[lv]]
        # tay và đồ cầm tay là khối mảnh: bỏ voxel quá sâu (hình nhìn ngang vẽ lệch so với hình nhìn thẳng)
        z = self.pos[:, 2]
        arm = np.isin(self.part, [UARM_L, FARM_L, UARM_R, FARM_R])
        item = self.item_px[self.vy, self.vx]
        w = 2.6
        zs, zh = self.arm_z
        tv = self.t_px[self.vy, self.vx]
        zc = zs + tv * (zh - zs)
        drop = (arm & ~item & (np.abs(z - zc) > w)) | (arm & item & (np.abs(z - zh) > 1.2))
        keep = ~drop
        for name in ("vy", "vx", "vk"):
            setattr(self, name, getattr(self, name)[keep])
        self.pos, self.col, self.exp, self.part = self.pos[keep], self.col[keep], self.exp[keep], self.part[keep]
        # mặt lộ của tay phải tính lại sau khi gọt
        self._reexpose()
        armv = np.isin(self.part, [UARM_L, FARM_L, UARM_R, FARM_R]) & ~self.item_px[self.vy, self.vx]
        itv = self.item_px[self.vy, self.vx]
        for f in (2, 3):
            self.col[armv | itv, f] = self.col[armv | itv, 0]
        self.col[itv, 1] = self.col[itv, 0]
        if self.side_arms and self.capsules:
            (wsx, wsy), (whx, why) = self.side_arms["arm"][:2]
            for side in self.capsules:
                (sx, sy), (hx, hy), _ = self.capsules[side]
                sel = np.where(armv & np.isin(self.part, [UARM_L, FARM_L] if side == "L" else [UARM_R, FARM_R]))[0]
                for vi in sel:
                    px, py = self.vx[vi] + 0.5, self.vy[vi] + 0.5
                    vx_, vy_ = hx - sx, hy - sy
                    t = np.clip(((px - sx) * vx_ + (py - sy) * vy_) / max(1e-6, vx_ * vx_ + vy_ * vy_), 0, 1)
                    z = self.pos[vi, 2] - (self.arm_z[0] + t * (self.arm_z[1] - self.arm_z[0]))
                    wx = int(math.floor(wsx + t * (whx - wsx) - z))
                    wy = int(math.floor(wsy + t * (why - wsy) + (py - (sy + t * vy_))))
                    if 0 <= wx < FW and 0 <= wy < FW and self.W_armmask[wy, wx]:
                        c = self.W_orig[wy, wx]
                        self.col[vi, 2] = c
                        self.col[vi, 3] = c

    def _reexpose(self):
        occ = np.zeros((FW, FW, NK), bool)
        occ[self.vy, self.vx, self.vk] = True
        pad = np.pad(occ, 1)
        Y, X, K = self.vy + 1, self.vx + 1, self.vk + 1
        self.exp = np.stack([~pad[Y, X, K + 1], ~pad[Y, X, K - 1], ~pad[Y, X + 1, K],
                             ~pad[Y, X - 1, K], ~pad[Y - 1, X, K], ~pad[Y + 1, X, K]], 1)

    # ------------------------------------------------------------- dựng 1 frame
    def transforms(self, pose):
        """pose: dict góc độ (deg). Trả về (R, t) cho mỗi bộ phận: p' = R @ p + t."""
        P = pose.get
        J = self.joints
        I = np.eye(3, dtype=np.float32)

        def about(R, piv):
            return R, piv - R @ piv

        def chain(A, B):  # áp B rồi A
            Ra, ta = A
            Rb, tb = B
            return Ra @ Rb, Ra @ tb + ta

        root = (I, np.array([P("x", 0.0), P("y", 0.0), P("z", 0.0)], np.float32))
        root = chain(root, about(ry(P("yaw", 0.0) * D2R), np.zeros(3, np.float32)))
        root_t = (I, np.array([0.0, P("ty", 0.0), 0.0], np.float32))
        torso = chain(chain(root, root_t), about(ry(P("twist", 0.0) * D2R) @ rz(P("roll", 0.0) * D2R) @ rx(-P("lean", 0.0) * D2R), J["waist"]))
        head = chain(torso, about(ry(P("head_yaw", 0.0) * D2R) @ rx(-P("head_pitch", 0.0) * D2R), J["neck"]))
        T = [None] * 10
        T[HEAD] = head
        T[TORSO] = torso
        for side, U, F, sgn in (("L", UARM_L, FARM_L, 1.0), ("R", UARM_R, FARM_R, -1.0)):
            if "sh" + side not in J:
                T[U] = T[F] = torso
                continue
            sh = about(rx(P("sh" + side, 0.0) * D2R) @ rz(sgn * P("ab" + side, 0.0) * D2R) @ ry(sgn * P("tw" + side, 0.0) * D2R), J["sh" + side])
            up = chain(torso, sh)
            el = about(rx(P("el" + side, 0.0) * D2R), J["el" + side])
            T[U] = up
            T[F] = chain(up, el)
        for side, Th, Sh in (("L", THIGH_L, SHIN_L), ("R", THIGH_R, SHIN_R)):
            hp = chain(root, about(rx(P("hip" + side, 0.0) * D2R), J["hip" + side]))
            T[Th] = hp
            T[Sh] = chain(hp, about(rx(-P("knee" + side, 0.0) * D2R), J["knee" + side]))
        return T

    def world_point(self, T, part, p):
        R, t = T[part]
        return R @ np.asarray(p, np.float32) + t

    def render(self, pose, yaw_deg, outline=True, extra=None, zscale=1.0, prefer=None, hide_items=False):
        """Trả về (ảnh RGBA 64x64, T, Ry). Hướng chéo: zscale < 1 (thân mỏng hơn bề ngang) và
        prefer = mặt ảnh ưu tiên (0 = trước, 1 = sau) để không bị 'hai khuôn mặt'."""
        T = self.transforms(pose)
        pos = self.pos
        if zscale != 1.0:
            pos = pos.copy()
            pos[:, 2] *= np.where(self.part == HEAD, zscale * 0.8, zscale)
        Ry = ry(yaw_deg * D2R)
        n = len(self.pos)
        wp = np.zeros((n, 3), np.float32)
        best_col = np.zeros((n, 4), np.uint8)
        best_dot = np.full(n, -2.0, np.float32)
        for pi in range(10):
            sel = self.part == pi
            if not sel.any():
                continue
            R, t = T[pi]
            R2 = Ry @ R
            wp[sel] = (pos[sel] @ R2.T) + Ry @ t
            nz = (self.normals @ R2.T)[:, 2]      # độ hướng về camera của 6 mặt
            for f in range(6):
                d = np.where(self.exp[sel, f], nz[f], -2.0)
                better = d > best_dot[sel]
                idx = np.where(sel)[0][better]
                best_dot[idx] = d[better]
                if prefer is None:
                    best_col[idx] = self.col[idx, f]
                    continue
                c = self.col[idx, prefer]
                if self.neck_add and pi == HEAD and f in (2, 3):
                    # hướng chéo: nửa sau bên đầu lấy màu hình ngang, không kéo dài mép tối của hình thẳng thành sọc
                    c = np.where((self.vk[idx] < KC + 2)[:, None], self.col[idx, f], c)
                best_col[idx] = c
        # rải 8 điểm con/voxel
        offs = np.array([[a, b, c] for a in (-0.25, 0.25) for b in (-0.25, 0.25) for c in (-0.25, 0.25)], np.float32)
        img = np.zeros((FW, FW, 4), np.uint8)
        depth = np.full((FW, FW), -1e9, np.float32)
        pidx = np.full((FW, FW), -1, np.int32)
        part_img = np.full((FW, FW), -1, np.int16)
        pts = (wp[:, None, :] + offs[None]).reshape(-1, 3)
        vid = np.repeat(np.arange(n), 8)
        sx = np.floor(pts[:, 0] + 32.0).astype(np.int32)
        sy = np.floor(pts[:, 1]).astype(np.int32)
        z = pts[:, 2]
        ok = (sx >= 0) & (sx < FW) & (sy >= 0) & (sy < FW) & (best_dot[vid] > -1.5)
        if hide_items:
            ok &= ~self.item_px[self.vy[vid], self.vx[vid]]
        sx, sy, z, vid = sx[ok], sy[ok], z[ok], vid[ok]
        order = np.argsort(z)          # vẽ xa trước, gần sau
        sx, sy, z, vid = sx[order], sy[order], z[order], vid[order]
        img[sy, sx] = best_col[vid]
        depth[sy, sx] = z
        part_img[sy, sx] = self.part[vid]
        if extra is not None:
            extra(img, depth, part_img, T, Ry)
        if outline:
            img = add_outline(img, depth, part_img, self.ol)
        self.last_depth, self.last_part = depth, part_img
        return img, T, Ry

    def project(self, T, Ry, part, p):
        w = Ry @ self.world_point(T, part, p)
        return w[0] + 32.0, w[1], w[2]


def drop_specks(img, min_size=6):
    m = img[..., 3] > 0
    seen = np.zeros_like(m)
    for sy, sx in zip(*np.where(m)):
        if seen[sy, sx]:
            continue
        comp, st = [], [(sy, sx)]
        seen[sy, sx] = True
        while st:
            cy, cx = st.pop()
            comp.append((cy, cx))
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < FW and 0 <= nx < FW and m[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    st.append((ny, nx))
        if len(comp) < min_size:
            for cy, cx in comp:
                img[cy, cx] = 0


def add_outline(img, depth, part_img, ol):
    drop_specks(img)
    out = img.copy()
    m = img[..., 3] > 0
    pad = np.pad(m, 1)
    nb_empty = ~pad[:-2, 1:-1] | ~pad[2:, 1:-1] | ~pad[1:-1, :-2] | ~pad[1:-1, 2:]
    # viền ngoài: ô trống cạnh ô có màu
    grow = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~m
    out[grow] = (*ol, 255)
    # viền trong: chỗ bộ phận gần đè lên bộ phận xa (chênh sâu > 2.5)
    dp = np.pad(depth, 1, constant_values=-1e9)
    pp = np.pad(part_img, 1, constant_values=-1)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        nd = dp[1 + dy:FW + 1 + dy, 1 + dx:FW + 1 + dx]
        npart = pp[1 + dy:FW + 1 + dy, 1 + dx:FW + 1 + dx]
        far = m & (nd > depth + 2.5) & (npart != part_img) & (npart >= 0)
        out[far] = (*ol, 255)
    return out
