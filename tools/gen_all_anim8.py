"""Sinh bộ sprite sheet pixel-art HD-2D 8 hướng x 12 frame (64x64, 768x1024) cho TOÀN BỘ
nhân vật, NPC, quái vật và thú trong game (TRỪ nhân vật chính Kael).

Nâng cấp chất lượng pixel-art đồng bộ hoàn toàn với Kael:
- Hình khối chuẩn RPG 16-bit/HD-2D: váy/áo choàng hình thang (cone_frustum, không phình tròn ở gấu),
  giáp/khiên/búa/hòm sắc cạnh (box3d), tóc có mái & lọn ôm má, mắt 2px có lông mày sắc nét.
- Tô bóng 4 tông dark-fantasy + vân vải/kim loại/lông (pixel grain) + viền sel-out 1px hòa màu.
- Tỷ lệ giải phẫu chính xác theo chủng tộc/độ tuổi so với Kael (37px x 22px):
    * Người Lùn (thrain): 28px cao x 29px rộng — thấp, cực đô con, vai giáp lớn, râu tết đôi, búa cổ ngữ vuông lớn
    * Tiên Tộc (aelion): 41px cao x 20px rộng — cao thanh thoát, tai nhọn, tóc vàng dài, cung ánh sáng vàng có tên
    * Trẻ em (kid, boy1, boy2, boy): 24-26px cao — đúng tỷ lệ trẻ nhỏ (đầu to đáng yêu, người nhỏ nhắn)
    * Người già (elder_*, grandma, oldman*, maren, tide, orin): 31-33px — lưng khom, chống gậy/trượng
    * Quỷ Khiên Sắt (iron_guard): 46px cao x 35px rộng — đồ sộ, khiên tháp chữ nhật lớn + đao
    * Quỷ Tro (thrall): 32px — khom người hung dữ, tay vuốt vươn trước, ngực nứt than lửa (khác hẳn ghost)
    * Quái San Hô (coral): 21px — mai san hô gai đỏ-ngọc + càng cua (khác hẳn slime)
    * Thú 4 chân & chim (wolf, cat, dog1-3, gull1-2, chick_*): đủ 8 hướng, vẫy đuôi/mổ thóc khi nhàn rỗi.
"""
import os
import sys
import math
import numpy as np
from PIL import Image

FW = FH = 64
COLS, ROWS = 12, 16
PIVOT_X, PIVOT_Y = 32, 60
# S, SW, W, NW, N, NE, E, SE
DIR_YAWS = [0.0, -45.0, -90.0, -135.0, 180.0, 135.0, 90.0, 45.0]
DIRS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "anim8")

LIGHT_DIR = np.array([-0.46, 0.70, 0.54], dtype=np.float32)
LIGHT_DIR /= np.linalg.norm(LIGHT_DIR)

BAYER2 = np.array([[0.0, 0.5], [0.75, 0.25]], dtype=np.float32) - 0.375
# Vân pixel tinh tế cố định theo tọa độ màn hình giúp vải/giáp có chiều sâu như vẽ tay
_Y_IDX, _X_IDX = np.mgrid[0:FH, 0:FW]
PIXEL_GRAIN = (((_X_IDX * 37 + _Y_IDX * 17) ^ (_X_IDX * 13 - _Y_IDX * 29)) & 7).astype(np.float32) / 7.0 - 0.5


def make_ramp(hex_mid: str, dark_shift=(0.48, 0.44, 0.54), mid_shift=(0.82, 0.80, 0.84),
              lit_shift=(1.15, 1.12, 1.07), hi_shift=(1.36, 1.32, 1.22)):
    """4 tông dark-fantasy có chiều sâu bóng tối rõ (giống bảng màu Kael)."""
    h = hex_mid.lstrip("#")
    base = np.array([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)], dtype=np.float32)
    c0 = np.clip(base * np.array(dark_shift), 16, 255)
    c1 = np.clip(base * np.array(mid_shift), 22, 255)
    c2 = np.clip(base * np.array(lit_shift), 28, 255)
    c3 = np.clip(base * np.array(hi_shift), 34, 255)
    return np.stack([c0, c1, c2, c3], axis=0).astype(np.uint8)


MAT = {
    "skin_warm":   make_ramp("#d4a07a", (0.58, 0.48, 0.48), (0.86, 0.80, 0.78), (1.10, 1.07, 1.03), (1.20, 1.16, 1.11)),
    "skin_pale":   make_ramp("#deb89c", (0.58, 0.50, 0.52), (0.86, 0.82, 0.82), (1.09, 1.07, 1.05), (1.17, 1.15, 1.12)),
    "skin_tan":    make_ramp("#b8825d", (0.55, 0.46, 0.46), (0.84, 0.78, 0.76), (1.12, 1.08, 1.04), (1.24, 1.18, 1.12)),
    "skin_old":    make_ramp("#c79b7e", (0.56, 0.48, 0.50), (0.85, 0.80, 0.80), (1.10, 1.06, 1.03), (1.18, 1.14, 1.10)),
    "skin_elf":    make_ramp("#e4c5ab", (0.62, 0.54, 0.56), (0.88, 0.84, 0.84), (1.08, 1.06, 1.04), (1.15, 1.13, 1.10)),
    "skin_void":   make_ramp("#524566", (0.42, 0.36, 0.50), (0.80, 0.76, 0.88), (1.18, 1.12, 1.28), (1.40, 1.30, 1.50)),
    "skin_ash":    make_ramp("#3b343d", (0.42, 0.38, 0.45), (0.80, 0.78, 0.82), (1.22, 1.16, 1.20), (1.42, 1.32, 1.36)),

    "hair_brown":  make_ramp("#63432d"),
    "hair_dark":   make_ramp("#332928"),
    "hair_blonde": make_ramp("#c79e4e"),
    "hair_copper": make_ramp("#9e4a27"),
    "hair_white":  make_ramp("#bfbde0", (0.56, 0.56, 0.64), (0.84, 0.84, 0.88), (1.10, 1.10, 1.12), (1.18, 1.18, 1.20)),
    "hair_grey":   make_ramp("#82828c"),
    "hair_auburn": make_ramp("#753826"),

    "steel":       make_ramp("#848d9c", (0.42, 0.44, 0.54), (0.78, 0.80, 0.86), (1.22, 1.24, 1.28), (1.48, 1.50, 1.55)),
    "iron_dark":   make_ramp("#4f5461", (0.40, 0.42, 0.50), (0.78, 0.80, 0.86), (1.24, 1.26, 1.32), (1.50, 1.52, 1.60)),
    "silver":      make_ramp("#aeb8c7", (0.48, 0.50, 0.60), (0.82, 0.84, 0.88), (1.18, 1.20, 1.22), (1.32, 1.33, 1.35)),
    "gold":        make_ramp("#c99838", (0.48, 0.38, 0.28), (0.82, 0.76, 0.66), (1.22, 1.18, 1.02), (1.38, 1.34, 1.16)),
    "bronze":      make_ramp("#8f673c"),
    "obsidian":    make_ramp("#2e2638", (0.40, 0.34, 0.48), (0.78, 0.74, 0.86), (1.28, 1.20, 1.40), (1.55, 1.42, 1.68)),

    "leather":     make_ramp("#66452e"),
    "leather_dk":  make_ramp("#422d21"),
    "leather_lt":  make_ramp("#8a6342"),
    "wood":        make_ramp("#734e30"),
    "wood_lt":     make_ramp("#9c7247"),
    "straw":       make_ramp("#bd9b52"),

    "cloth_cream": make_ramp("#c4b9a3", (0.56, 0.53, 0.56), (0.84, 0.82, 0.82), (1.10, 1.09, 1.06), (1.18, 1.17, 1.14)),
    "cloth_white": make_ramp("#d1cabf", (0.56, 0.54, 0.60), (0.85, 0.84, 0.86), (1.09, 1.09, 1.09), (1.16, 1.16, 1.16)),
    "cloth_olive": make_ramp("#4d5e3d"),
    "cloth_green": make_ramp("#386140"),
    "cloth_forest":make_ramp("#294a34"),
    "cloth_navy":  make_ramp("#304669"),
    "cloth_blue":  make_ramp("#44658f"),
    "cloth_sky":   make_ramp("#5a82a8"),
    "cloth_teal":  make_ramp("#346369"),
    "cloth_red":   make_ramp("#803230"),
    "cloth_burg":  make_ramp("#5e2632"),
    "cloth_terra": make_ramp("#99513b"),
    "cloth_ochre": make_ramp("#a87d3c"),
    "cloth_purple":make_ramp("#543d6b"),
    "cloth_plum":  make_ramp("#6b4969"),
    "cloth_char":  make_ramp("#36343e"),
    "cloth_grey":  make_ramp("#616069"),
    "cloth_brown": make_ramp("#5e4838"),
    "cloth_sand":  make_ramp("#9c8666"),

    "glow_gold":   make_ramp("#f2cf62", (0.82, 0.68, 0.36), (0.94, 0.88, 0.72), (1.08, 1.06, 0.94), (1.16, 1.16, 1.08)),
    "glow_violet": make_ramp("#9c5ce6", (0.58, 0.36, 0.82), (0.85, 0.76, 0.96), (1.18, 1.12, 1.24), (1.32, 1.28, 1.38)),
    "glow_ember":  make_ramp("#e86224", (0.68, 0.30, 0.20), (0.90, 0.72, 0.56), (1.18, 1.14, 0.82), (1.34, 1.28, 1.06)),
    "glow_cyan":   make_ramp("#58bdd9", (0.52, 0.68, 0.82), (0.84, 0.90, 0.94), (1.16, 1.20, 1.18), (1.28, 1.32, 1.30)),
    "slime_aqua":  make_ramp("#469fd4", (0.48, 0.58, 0.74), (0.82, 0.88, 0.94), (1.22, 1.24, 1.20), (1.40, 1.42, 1.36)),
    "coral_red":   make_ramp("#bf4557", (0.48, 0.32, 0.42), (0.82, 0.74, 0.78), (1.22, 1.14, 1.12), (1.38, 1.28, 1.24)),
    "coral_teal":  make_ramp("#367d7a", (0.44, 0.52, 0.58), (0.80, 0.86, 0.88), (1.20, 1.24, 1.22), (1.34, 1.40, 1.36)),

    "fur_gold":    make_ramp("#bd863c"),
    "fur_cream":   make_ramp("#cfb78e"),
    "fur_brown":   make_ramp("#704930"),
    "fur_ginger":  make_ramp("#b86833"),
    "fur_grey":    make_ramp("#787b82"),
    "fur_white":   make_ramp("#cfced4", (0.62, 0.62, 0.68), (0.86, 0.86, 0.88), (1.10, 1.10, 1.12), (1.18, 1.18, 1.20)),
    "fur_black":   make_ramp("#302e38"),
    "comb_red":    make_ramp("#b53333"),
    "beak_gold":   make_ramp("#cf9232"),
}

MAT_NAMES = list(MAT.keys())
MAT_ID = {k: i + 1 for i, k in enumerate(MAT_NAMES)}
MAT_TABLE = np.zeros((len(MAT_NAMES) + 1, 4, 3), dtype=np.uint8)
for k, idx in MAT_ID.items():
    MAT_TABLE[idx] = MAT[k]

EMISSIVE_IDS = {MAT_ID[k] for k in ("glow_gold", "glow_violet", "glow_ember", "glow_cyan")}


class PixelCanvas3D:
    """Bộ dựng pixel-art 3D-projected sắc nét với Z-buffer, khối nón cụt (váy/áo choàng), hộp góc cạnh (khiên/búa/hòm) và sel-out."""
    __slots__ = ("zbuf", "mbuf", "gbuf", "nbuf", "yaw", "cy", "sy", "ox", "oy", "pitch_s")

    def __init__(self, yaw_deg: float):
        self.zbuf = np.full((FH, FW), -1e6, dtype=np.float32)
        self.mbuf = np.zeros((FH, FW), dtype=np.int16)
        self.gbuf = np.zeros((FH, FW), dtype=np.int16)
        self.nbuf = np.zeros((FH, FW, 3), dtype=np.float32)
        self.yaw = math.radians(yaw_deg)
        self.cy = math.cos(self.yaw)
        self.sy = math.sin(self.yaw)
        self.ox = float(PIVOT_X)
        self.oy = float(PIVOT_Y)
        self.pitch_s = 0.22

    def xform(self, p):
        x, y, z = p
        return (x * self.cy + z * self.sy, y, -x * self.sy + z * self.cy)

    def proj(self, p):
        rx, y, rz = self.xform(p)
        return (self.ox + rx, self.oy - y + rz * self.pitch_s, rz + y * 0.10)

    def ellipsoid(self, center, radii, mat: str, group: int = 1, depth_bias: float = 0.0):
        mid = MAT_ID[mat]
        cx, cy_w, cz = self.xform(center)
        rx, ry, rz = radii
        rmax = max(rx, rz)
        sx0 = max(1, int(math.floor(self.ox + cx - rmax - 1)))
        sx1 = min(FW - 2, int(math.ceil(self.ox + cx + rmax + 1)))
        sy_c = self.oy - cy_w + cz * self.pitch_s
        sy0 = max(1, int(math.floor(sy_c - ry - rmax * self.pitch_s - 1)))
        sy1 = min(FH - 2, int(math.ceil(sy_c + ry + rmax * self.pitch_s + 1)))
        if sx0 > sx1 or sy0 > sy1:
            return
        xs = np.arange(sx0, sx1 + 1, dtype=np.float32) - self.ox - cx
        ys = -(np.arange(sy0, sy1 + 1, dtype=np.float32) - sy_c)
        gx, gy = np.meshgrid(xs, ys)
        inv_rx2 = 1.0 / (rx * rx + 1e-6)
        inv_ry2 = 1.0 / (ry * ry + 1e-6)
        inv_rz2 = 1.0 / (rz * rz + 1e-6)
        cy, sy = self.cy, self.sy
        A = sy * sy * inv_rx2 + cy * cy * inv_rz2
        B = 2.0 * gx * sy * cy * (inv_rz2 - inv_rx2)
        C = gx * gx * (cy * cy * inv_rx2 + sy * sy * inv_rz2) + (gy * gy) * inv_ry2 - 1.0
        disc = B * B - 4.0 * A * C
        mask = disc >= 0.0
        if not np.any(mask):
            return
        dz = (-B + np.sqrt(np.maximum(disc, 0.0))) / (2.0 * A + 1e-6)
        depth = (cz + dz) + (cy_w + gy) * 0.10 + depth_bias
        sub_z = self.zbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        hit = mask & (depth > sub_z)
        if not np.any(hit):
            return
        sub_z[hit] = depth[hit]
        self.mbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = mid
        self.gbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = group
        dx_loc = gx * cy - dz * sy
        dz_loc = gx * sy + dz * cy
        nx_l = dx_loc * inv_rx2
        ny_l = gy * inv_ry2
        nz_l = dz_loc * inv_rz2
        nx_c = nx_l * cy + nz_l * sy
        nz_c = -nx_l * sy + nz_l * cy
        nlen = np.sqrt(nx_c * nx_c + ny_l * ny_l + nz_c * nz_c) + 1e-6
        nb = self.nbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        nb[..., 0][hit] = (nx_c / nlen)[hit]
        nb[..., 1][hit] = (ny_l / nlen)[hit]
        nb[..., 2][hit] = (nz_c / nlen)[hit]

    def cone_frustum(self, base_center, y0: float, y1: float, rx0: float, rz0: float, rx1: float, rz1: float,
                     mat: str, group: int = 2, folds: float = 0.0, trim_mat: str = None, ragged: bool = False,
                     z_shift_top: float = 0.0, x_shift_bot: float = 0.0):
        """Khối hình nón cụt đáy phẳng cho váy, áo chùng, áo tunic, áo choàng (KHÔNG phình tròn ở gấu!)."""
        mid = MAT_ID[mat]
        trim_id = MAT_ID[trim_mat] if trim_mat else mid
        bx, _, bz = base_center
        rmax = max(rx0, rz0, rx1, rz1) + abs(x_shift_bot) + abs(z_shift_top) + 2.0
        cx0, _, cz0 = self.xform((bx, y0, bz))
        cx1, _, cz1 = self.xform((bx, y1, bz + z_shift_top))
        sx0 = max(1, int(math.floor(self.ox + min(cx0, cx1) - rmax)))
        sx1 = min(FW - 2, int(math.ceil(self.ox + max(cx0, cx1) + rmax)))
        sy_top = self.oy - y1 + min(cz0, cz1) * self.pitch_s - 2
        sy_bot = self.oy - y0 + max(cz0, cz1) * self.pitch_s + 2
        sy0 = max(1, int(math.floor(sy_top)))
        sy1 = min(FH - 2, int(math.ceil(sy_bot)))
        if sx0 > sx1 or sy0 > sy1:
            return
        xs = np.arange(sx0, sx1 + 1, dtype=np.float32)
        ys = np.arange(sy0, sy1 + 1, dtype=np.float32)
        gx, gy = np.meshgrid(xs, ys)
        # Xấp xỉ chiều cao y tại mỗi hàng màn hình
        cy_est = self.oy - gy + ((cz0 + cz1) * 0.5) * self.pitch_s
        t = (cy_est - y0) / max(0.5, (y1 - y0))
        ymask = (t >= 0.0) & (t <= 1.0)
        if not np.any(ymask):
            return
        tc = np.clip(t, 0.0, 1.0)
        # Tâm cục bộ nội suy từ đáy lên đỉnh
        lx = bx + x_shift_bot * (1.0 - tc)
        lz = bz + z_shift_top * tc
        rx = rx0 + (rx1 - rx0) * tc
        rz = rz0 + (rz1 - rz0) * tc
        # Tâm camera
        cx = lx * self.cy + lz * self.sy
        cz = -lx * self.sy + lz * self.cy
        dx_c = gx - self.ox - cx
        # Giải mặt cắt elip nằm ngang theo dz_cam
        inv_rx2 = 1.0 / (rx * rx + 1e-6)
        inv_rz2 = 1.0 / (rz * rz + 1e-6)
        cy, sy = self.cy, self.sy
        A = sy * sy * inv_rx2 + cy * cy * inv_rz2
        B = 2.0 * dx_c * sy * cy * (inv_rz2 - inv_rx2)
        C = dx_c * dx_c * (cy * cy * inv_rx2 + sy * sy * inv_rz2) - 1.0
        disc = B * B - 4.0 * A * C
        mask = ymask & (disc >= 0.0)
        if ragged:
            # Gấu áo rách cho bóng ma / lyra_dark / kẻ phản bội
            jag = np.sin(gx * 1.15) * 0.11 + np.cos(gx * 2.1) * 0.07
            mask &= (t >= np.maximum(0.0, jag))
        if not np.any(mask):
            return
        dz = (-B + np.sqrt(np.maximum(disc, 0.0))) / (2.0 * A + 1e-6)
        depth = (cz + dz) + cy_est * 0.10
        sub_z = self.zbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        hit = mask & (depth > sub_z)
        if not np.any(hit):
            return
        sub_z[hit] = depth[hit]
        # Viền gấu áo (1.5px phía trên gấu)
        mats = np.full(hit.shape, mid, dtype=np.int16)
        if trim_mat is not None:
            is_trim = (cy_est >= y0 + 0.6) & (cy_est <= y0 + 2.3)
            mats[is_trim] = trim_id
        self.mbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = mats[hit]
        self.gbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = group
        dx_loc = dx_c * cy - dz * sy
        dz_loc = dx_c * sy + dz * cy
        nx_l = dx_loc * inv_rx2
        nz_l = dz_loc * inv_rz2
        # Nếp gấp vải dọc theo chu vi váy/áo choàng
        if folds > 0.0:
            ang = np.arctan2(dz_loc, dx_loc)
            f_wave = np.sin(ang * 7.0) * folds
            nx_l = nx_l + np.cos(ang) * f_wave * 0.18
            nz_l = nz_l + np.sin(ang) * f_wave * 0.18
        ny_l = (rx0 - rx1) / max(1.0, (y1 - y0)) * 0.25
        nx_c = nx_l * cy + nz_l * sy
        nz_c = -nx_l * sy + nz_l * cy
        nlen = np.sqrt(nx_c * nx_c + ny_l * ny_l + nz_c * nz_c) + 1e-6
        nb = self.nbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        nb[..., 0][hit] = (nx_c / nlen)[hit]
        nb[..., 1][hit] = (ny_l / nlen)[hit]
        nb[..., 2][hit] = (nz_c / nlen)[hit]

    def box3d(self, center, half_ext, mat: str, group: int = 30, rim_mat: str = None, depth_bias: float = 0.0):
        """Khối hộp góc cạnh 3D (khiên tháp chữ nhật, đầu búa chiến vuông, hòm gỗ, sách)."""
        mid = MAT_ID[mat]
        rmid = MAT_ID[rim_mat] if rim_mat else mid
        hx, hy, hz = half_ext
        cx, cy_w, cz = self.xform(center)
        rmax = math.sqrt(hx * hx + hz * hz) + 1.5
        sx0 = max(1, int(math.floor(self.ox + cx - rmax)))
        sx1 = min(FW - 2, int(math.ceil(self.ox + cx + rmax)))
        sy_c = self.oy - cy_w + cz * self.pitch_s
        sy0 = max(1, int(math.floor(sy_c - hy - rmax * self.pitch_s - 1)))
        sy1 = min(FH - 2, int(math.ceil(sy_c + hy + rmax * self.pitch_s + 1)))
        if sx0 > sx1 or sy0 > sy1:
            return
        xs = np.arange(sx0, sx1 + 1, dtype=np.float32) - self.ox - cx
        ys = -(np.arange(sy0, sy1 + 1, dtype=np.float32) - sy_c)
        gx, gy = np.meshgrid(xs, ys)
        ymask = np.abs(gy) <= hy
        if not np.any(ymask):
            return
        # Raycast hộp trục cục bộ theo chiều camera (dz_cam từ gần đến xa)
        # dx_loc = gx*cy - dz*sy in [-hx, hx]; dz_loc = gx*sy + dz*cy in [-hz, hz]
        cy, sy = self.cy, self.sy
        t_lo = np.full(gx.shape, -1e6, dtype=np.float32)
        t_hi = np.full(gx.shape, 1e6, dtype=np.float32)
        hit_axis = np.zeros(gx.shape, dtype=np.int8)  # 1:+x, -1:-x, 2:+z, -2:-z

        for coeff, base_v, lim, ax_p, ax_n in [(-sy, gx * cy, hx, 1, -1), (cy, gx * sy, hz, 2, -2)]:
            if abs(coeff) < 1e-5:
                ymask &= (np.abs(base_v) <= lim)
            else:
                v1 = (lim - base_v) / coeff
                v2 = (-lim - base_v) / coeff
                lo = np.minimum(v1, v2)
                hi = np.maximum(v1, v2)
                # Mặt gần camera hơn là t_hi (dz lớn nhất)
                closer = hi < t_hi
                t_hi = np.minimum(t_hi, hi)
                t_lo = np.maximum(t_lo, lo)
                # Xác định mặt ứng với t_hi
                ax_face = ax_p if coeff > 0 else ax_n
                hit_axis[closer] = ax_face

        mask = ymask & (t_hi >= t_lo)
        if not np.any(mask):
            return
        dz = t_hi
        depth = (cz + dz) + (cy_w + gy) * 0.10 + depth_bias
        sub_z = self.zbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        hit = mask & (depth > sub_z)
        if not np.any(hit):
            return
        sub_z[hit] = depth[hit]
        mats = np.full(hit.shape, mid, dtype=np.int16)
        if rim_mat is not None:
            dx_loc = gx * cy - dz * sy
            dz_loc = gx * sy + dz * cy
            near_edge = (np.abs(gy) > hy - 1.2) | ((np.abs(dx_loc) > hx - 1.2) & (np.abs(dz_loc) > hz - 1.2))
            mats[near_edge] = rmid
        self.mbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = mats[hit]
        self.gbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = group
        # Pháp tuyến mặt hộp
        nx_l = np.where(hit_axis == 1, 1.0, np.where(hit_axis == -1, -1.0, 0.0)).astype(np.float32)
        nz_l = np.where(hit_axis == 2, 1.0, np.where(hit_axis == -2, -1.0, 0.0)).astype(np.float32)
        ny_l = np.where(gy > hy - 1.1, 0.55, 0.0).astype(np.float32)
        nx_c = nx_l * cy + nz_l * sy
        nz_c = -nx_l * sy + nz_l * cy
        nlen = np.sqrt(nx_c * nx_c + ny_l * ny_l + nz_c * nz_c) + 1e-6
        nb = self.nbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        nb[..., 0][hit] = (nx_c / nlen)[hit]
        nb[..., 1][hit] = (ny_l / nlen)[hit]
        nb[..., 2][hit] = (nz_c / nlen)[hit]

    def capsule(self, p0, p1, r0: float, r1: float, mat: str, group: int = 1, depth_bias: float = 0.0):
        mid = MAT_ID[mat]
        ax, ay, az = self.xform(p0)
        bx, by, bz = self.xform(p1)
        sa_x, sa_y = self.ox + ax, self.oy - ay + az * self.pitch_s
        sb_x, sb_y = self.ox + bx, self.oy - by + bz * self.pitch_s
        rmax = max(r0, r1) + 1.0
        sx0 = max(1, int(math.floor(min(sa_x, sb_x) - rmax)))
        sx1 = min(FW - 2, int(math.ceil(max(sa_x, sb_x) + rmax)))
        sy0 = max(1, int(math.floor(min(sa_y, sb_y) - rmax)))
        sy1 = min(FH - 2, int(math.ceil(max(sa_y, sb_y) + rmax)))
        if sx0 > sx1 or sy0 > sy1:
            return
        xs = np.arange(sx0, sx1 + 1, dtype=np.float32)
        ys = np.arange(sy0, sy1 + 1, dtype=np.float32)
        gx, gy = np.meshgrid(xs, ys)
        vx, vy = sb_x - sa_x, sb_y - sa_y
        v2 = vx * vx + vy * vy
        t = np.zeros_like(gx) if v2 < 1e-4 else np.clip(((gx - sa_x) * vx + (gy - sa_y) * vy) / v2, 0.0, 1.0)
        px = sa_x + vx * t
        py = sa_y + vy * t
        dx = gx - px
        dy = -(gy - py)
        rr = r0 + (r1 - r0) * t
        d2 = dx * dx + dy * dy
        rr2 = rr * rr
        mask = d2 <= rr2
        if not np.any(mask):
            return
        dz = np.sqrt(np.maximum(rr2 - d2, 0.0))
        cz = az + (bz - az) * t
        cy_w = ay + (by - ay) * t
        depth = (cz + dz) + cy_w * 0.10 + depth_bias
        sub_z = self.zbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        hit = mask & (depth > sub_z)
        if not np.any(hit):
            return
        sub_z[hit] = depth[hit]
        self.mbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = mid
        self.gbuf[sy0:sy1 + 1, sx0:sx1 + 1][hit] = group
        nlen = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6
        nb = self.nbuf[sy0:sy1 + 1, sx0:sx1 + 1]
        nb[..., 0][hit] = (dx / nlen)[hit]
        nb[..., 1][hit] = (dy / nlen)[hit]
        nb[..., 2][hit] = (dz / nlen)[hit]

    def dot3d(self, p, mat: str, radius: float = 0.85, group: int = 99, depth_bias: float = 1.0):
        self.ellipsoid(p, (radius, radius, radius), mat, group=group, depth_bias=depth_bias)

    def eye_px(self, p, color_rgb=(26, 20, 24), bright_glow=False, tall=True):
        sx, sy, depth = self.proj(p)
        ix, iy = int(round(sx)), int(round(sy))
        if 1 <= ix < FW - 1 and 2 <= iy < FH - 2:
            return (ix, iy, depth, color_rgb, bright_glow, tall)
        return None

    def render(self, eye_marks=None, ground_snap=True, hover_px=0) -> Image.Image:
        img = np.zeros((FH, FW, 4), dtype=np.uint8)
        filled = self.mbuf > 0
        if not np.any(filled):
            return Image.fromarray(img, "RGBA")

        ndotl = (
            self.nbuf[..., 0] * LIGHT_DIR[0]
            + self.nbuf[..., 1] * LIGHT_DIR[1]
            + self.nbuf[..., 2] * LIGHT_DIR[2]
        )
        by = np.arange(FH)[:, None] & 1
        bx = np.arange(FW)[None, :] & 1
        # Dither + vân pixel tạo chất liệu vẽ tay (khớp Kael)
        lit_val = ndotl + BAYER2[by, bx] * 0.14 + PIXEL_GRAIN * 0.12

        band = np.zeros((FH, FW), dtype=np.int8)
        band[lit_val > -0.16] = 1
        band[lit_val > 0.24] = 2
        band[lit_val > 0.66] = 3

        # AO khe giữa các bộ phận (giúp tay, đầu, áo choàng, vũ khí tách khối rõ rệt)
        g = self.gbuf
        z = self.zbuf
        crease = np.zeros((FH, FW), dtype=bool)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            g_n = np.roll(np.roll(g, dy, axis=0), dx, axis=1)
            z_n = np.roll(np.roll(z, dy, axis=0), dx, axis=1)
            f_n = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
            crease |= filled & f_n & (g != g_n) & (z_n - z > 1.1)
        band[crease] = np.maximum(0, band[crease] - 1)

        if EMISSIVE_IDS:
            em = np.isin(self.mbuf, list(EMISSIVE_IDS))
            band[em] = np.maximum(2, band[em])

        rgb = MAT_TABLE[self.mbuf, band]
        img[filled, :3] = rgb[filled]
        img[filled, 3] = 255

        # Vẽ mắt 2px sắc nét + bóng lông mày phía trên
        if eye_marks:
            for emk in eye_marks:
                if emk is None:
                    continue
                ix, iy, dp, col, glow, tall = emk
                if dp >= self.zbuf[iy, ix] - 1.8:
                    img[iy, ix, :3] = col
                    img[iy, ix, 3] = 255
                    if tall and iy + 1 < FH - 1 and filled[iy + 1, ix]:
                        if glow:
                            img[iy + 1, ix, :3] = col
                        else:
                            img[iy + 1, ix, :3] = (
                                int(col[0] * 0.7 + img[iy + 1, ix, 0] * 0.3),
                                int(col[1] * 0.7 + img[iy + 1, ix, 1] * 0.3),
                                int(col[2] * 0.7 + img[iy + 1, ix, 2] * 0.3),
                            )
                    # Lông mày mờ trên mắt (không vẽ cho mắt phát sáng)
                    if not glow and iy - 1 >= 1 and filled[iy - 1, ix]:
                        img[iy - 1, ix, :3] = (img[iy - 1, ix, :3].astype(np.float32) * 0.76).astype(np.uint8)

        # Viền ngoài sel-out 1px hòa sắc (tối ấm dựa trên pixel kề, đúng phong cách Kael)
        out_mask = np.zeros((FH, FW), dtype=bool)
        acc = np.zeros((FH, FW, 3), dtype=np.float32)
        cnt = np.zeros((FH, FW), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            f_n = np.roll(np.roll(filled, dy, axis=0), dx, axis=1)
            c_n = np.roll(np.roll(img[..., :3], dy, axis=0), dx, axis=1).astype(np.float32)
            out_mask |= f_n
            acc += np.where(f_n[..., None], c_n, 0.0)
            cnt += f_n.astype(np.float32)
        out_mask &= ~filled
        avg = acc / np.maximum(cnt[..., None], 1.0)
        sel = np.clip(avg * 0.24 + np.array([18.0, 14.0, 18.0]), 16, 62).astype(np.uint8)
        img[out_mask, :3] = sel[out_mask]
        img[out_mask, 3] = 255

        # Chuẩn hóa đáy chân chạm đúng PIVOT_Y (60) để không ai bị lơ lửng hay lún sàn
        if ground_snap:
            m = img[..., 3] > 0
            ys = np.where(m.any(1))[0]
            if len(ys) > 0:
                target_foot = PIVOT_Y - hover_px
                dy_s = int(target_foot - ys.max())
                if dy_s != 0 and abs(dy_s) <= 6:
                    shifted = np.zeros_like(img)
                    if dy_s > 0:
                        shifted[dy_s:] = img[:FH - dy_s]
                    else:
                        shifted[:FH + dy_s] = img[-dy_s:]
                    img = shifted

        return Image.fromarray(img, "RGBA")


# ==============================================================================
# KHUNG XƯƠNG NHÂN HÌNH CHUẨN HD-2D (ĐỒNG BỘ TỶ LỆ KAEL 37x22px)
# ==============================================================================
def render_humanoid(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    c = PixelCanvas3D(yaw_deg)
    s = math.sin(phase)
    cs = math.cos(phase)
    s2 = math.sin(phase * 2.0)

    h_tot = spec.get("height", 36.0)
    w_scale = spec.get("width", 1.0)        # 1.0 = chuẩn Kael (~20-22px rộng); dwarf = 1.44; elf = 0.88; child = 0.82
    head_r = spec.get("head_r", 5.2)        # đầu chuẩn RPG ~10-11px như Kael!
    hunch = spec.get("hunch", 0.0)
    leg_frac = spec.get("leg_frac", 0.30)
    torso_frac = spec.get("torso_frac", 0.36)
    hover = spec.get("hover", 0.0)
    idle_kind = spec.get("idle", "breath")

    leg_h = h_tot * leg_frac
    torso_h = h_tot * torso_frac
    hip_y = leg_h + hover
    sh_y = hip_y + torso_h
    head_y = sh_y + head_r * 0.88 - hunch * 0.25

    hip_w = 3.1 * w_scale
    sh_w = 5.9 * w_scale                    # vai rộng hơn, tay tách rõ khỏi thân như Kael!
    torso_rx = 5.1 * w_scale
    torso_rz = 3.5 * (0.88 + 0.22 * w_scale)

    bob = 0.0
    l_leg_z = r_leg_z = 0.0
    l_leg_lift = r_leg_lift = 0.0
    l_arm_swing = r_arm_swing = 0.0
    l_arm_raise = r_arm_raise = 0.0
    head_turn = 0.0
    head_nod = 0.0
    cloak_sway = 0.0
    prop_bob = 0.0

    if moving:
        stride = spec.get("stride", 4.2) * (h_tot / 36.0)
        lift = spec.get("lift", 2.3) * (h_tot / 36.0)
        l_leg_z = s * stride
        r_leg_z = -s * stride
        l_leg_lift = max(0.0, cs) * lift
        r_leg_lift = max(0.0, -cs) * lift
        bob = abs(s) * (1.3 if h_tot > 28 else 1.7)
        l_arm_swing = -s * 3.4 * (h_tot / 36.0)
        r_arm_swing = s * 3.4 * (h_tot / 36.0)
        cloak_sway = s * 1.8
        if hover > 0.0:
            bob = s * 1.8
            l_leg_z = r_leg_z = 0.0
            l_leg_lift = r_leg_lift = 0.0
    else:
        if idle_kind == "dwarf_heft":
            bob = s * 0.5
            r_arm_raise = max(0.0, s) * 2.8
            prop_bob = max(0.0, s) * 2.8
            cloak_sway = s * 0.7
        elif idle_kind == "elf_bow":
            bob = s * 0.35
            l_arm_raise = 1.8 + s * 0.8
            r_arm_raise = 1.6 + s * 1.2
            cloak_sway = s * 1.6
        elif idle_kind == "spear_menace":
            bob = s * 0.35
            cloak_sway = s * 1.8
            r_arm_raise = s * 0.7
        elif idle_kind == "smith":
            bob = s * 0.55
            r_arm_raise = max(0.0, s2) * 2.6
            prop_bob = max(0.0, s2) * 2.6
        elif idle_kind == "priest":
            bob = s * 0.4
            r_arm_raise = 1.0 + s * 1.1
            head_nod = s * 0.45
            cloak_sway = s * 1.0
        elif idle_kind == "dark_float":
            bob = s * 1.6
            l_arm_raise = 1.4 + cs * 0.9
            r_arm_raise = 1.4 + s * 0.9
            cloak_sway = s * 2.0
        elif idle_kind == "sentry":
            bob = s * 0.35
            head_turn = s * 0.45
            r_arm_raise = max(0.0, cs) * 0.8
        elif idle_kind == "child_play":
            bob = abs(s) * 1.25
            l_arm_swing = s * 2.0
            r_arm_swing = -s * 2.0
            head_turn = cs * 0.38
        elif idle_kind == "elder_cane":
            bob = s * 0.35
            head_nod = max(0.0, s) * 0.75
            r_arm_raise = max(0.0, s) * 1.0
        elif idle_kind == "bard_strum":
            bob = abs(s2) * 0.75
            r_arm_raise = 1.8 + s2 * 1.4
            l_arm_raise = 1.8
            head_nod = s2 * 0.6
        elif idle_kind == "crate_shift":
            bob = s * 0.65
            prop_bob = s * 1.0
            l_arm_raise = r_arm_raise = 1.4 + s * 0.7
        elif idle_kind == "lantern":
            bob = s * 0.4
            r_arm_raise = 2.0 + s * 0.9
            prop_bob = s * 0.9
        elif idle_kind == "rogue":
            bob = s * 0.55
            r_arm_swing = s * 1.8
            r_arm_raise = 0.8 + abs(s) * 1.4
            head_turn = cs * 0.35
        elif idle_kind == "thrall_twitch":
            bob = s2 * 0.95
            l_arm_raise = 1.8 + s * 1.8
            r_arm_raise = 1.8 - s * 1.6
            head_nod = s2 * 0.8
        elif idle_kind == "brute_guard":
            bob = s * 0.55
            l_arm_raise = 1.0 + max(0.0, s) * 1.3
            r_arm_raise = max(0.0, -s) * 1.8
        elif idle_kind == "ghost_hover":
            bob = s * 2.2
            l_arm_raise = 1.2 + s * 1.4
            r_arm_raise = 1.2 + cs * 1.4
            cloak_sway = s * 2.2
        else:
            bob = s * 0.45
            l_arm_swing = s * 0.65
            r_arm_swing = -s * 0.65
            cloak_sway = s * 0.7

    hip_y += bob
    sh_y += bob
    head_y += bob
    torso_z = hunch * 0.55
    head_z = hunch * 1.05

    m_skin = spec.get("skin", "skin_warm")
    m_hair = spec.get("hair", "hair_brown")
    m_tunic = spec.get("tunic", "cloth_brown")
    m_pants = spec.get("pants", "leather_dk")
    m_boots = spec.get("boots", "leather_dk")
    m_cloak = spec.get("cloak", None)
    m_armor = spec.get("armor", None)
    m_belt = spec.get("belt", "leather")
    m_buckle = spec.get("buckle", "gold")
    dress = spec.get("dress", False)
    skirt_w = spec.get("skirt_w", 1.0)
    ghost_tail = spec.get("ghost_tail", False)

    # 1. CHÂN / VÁY CHỮ A ĐÁY PHẲNG / ÁO CHOÀNG MA RÁCH
    if ghost_tail:
        c.cone_frustum((0.0, 0.0, 0.0), 3.0 + bob * 0.6, hip_y + 2.5,
                       torso_rx * 1.32, torso_rz * 1.2, torso_rx * 0.92, torso_rz * 0.92,
                       m_tunic, group=2, folds=1.4, ragged=True, x_shift_bot=cloak_sway * 0.6)
    else:
        leg_r = max(1.6, 2.15 * w_scale * (0.86 if h_tot < 28 else 1.0))
        foot_r = max(1.75, leg_r * 1.15)
        if not dress:
            l_knee = (-hip_w, hip_y * 0.54 + l_leg_lift * 0.5, l_leg_z * 0.55)
            l_foot = (-hip_w, 1.3 + l_leg_lift, l_leg_z)
            r_knee = (hip_w, hip_y * 0.54 + r_leg_lift * 0.5, r_leg_z * 0.55)
            r_foot = (hip_w, 1.3 + r_leg_lift, r_leg_z)
            c.capsule((-hip_w, hip_y, 0.0), l_knee, leg_r, leg_r * 0.94, m_pants, group=2)
            c.capsule(l_knee, l_foot, leg_r * 0.94, foot_r, m_boots, group=3)
            c.ellipsoid((l_foot[0], l_foot[1], l_foot[2] + 1.0), (foot_r * 0.95, 1.4, foot_r * 1.25), m_boots, group=3)

            c.capsule((hip_w, hip_y, 0.0), r_knee, leg_r, leg_r * 0.94, m_pants, group=4)
            c.capsule(r_knee, r_foot, leg_r * 0.94, foot_r, m_boots, group=5)
            c.ellipsoid((r_foot[0], r_foot[1], r_foot[2] + 1.0), (foot_r * 0.95, 1.4, foot_r * 1.25), m_boots, group=5)
            # Tà áo tunic ngắn phủ hông (kiểu Kael)
            if spec.get("tunic_skirt", True):
                c.cone_frustum((0.0, 0.0, torso_z * 0.5), max(hip_y - 3.6, 4.0), hip_y + 1.4,
                               torso_rx * 1.12, torso_rz * 1.10, torso_rx * 0.96, torso_rz * 0.96,
                               m_tunic, group=6, folds=0.8, trim_mat=spec.get("robe_trim"))
        else:
            # Váy / áo chùng chữ A đáy phẳng sắc nét có nếp gấp & đường viền gấu!
            c.cone_frustum((0.0, 0.0, torso_z * 0.3), 1.8 + bob * 0.35, hip_y + 2.0,
                           torso_rx * 1.32 * skirt_w, torso_rz * 1.25 * skirt_w,
                           torso_rx * 0.92, torso_rz * 0.95,
                           m_tunic, group=2, folds=1.2, trim_mat=spec.get("robe_trim"),
                           ragged=spec.get("ragged", False), x_shift_bot=cloak_sway * 0.25)
            # Mũi giày ló nhẹ dưới gấu váy khi bước
            c.ellipsoid((-hip_w * 0.72, 1.1 + l_leg_lift * 0.6, l_leg_z * 0.75 + 0.8), (1.6, 1.1, 1.9), m_boots, group=3)
            c.ellipsoid((hip_w * 0.72, 1.1 + r_leg_lift * 0.6, r_leg_z * 0.75 + 0.8), (1.6, 1.1, 1.9), m_boots, group=5)

    # 2. THÂN, GIÁP NGỰC, TẠP DỀ, ÁO GHI-LÊ & THẮT LƯNG
    t_mid_y = (hip_y + sh_y) * 0.5
    c.cone_frustum((0.0, 0.0, torso_z * 0.4), hip_y + 0.4, sh_y + 0.2,
                   torso_rx * 0.96, torso_rz * 0.96, torso_rx * 1.12, torso_rz * 1.06,
                   m_tunic, group=6, folds=0.5, z_shift_top=torso_z * 0.6)
    if m_armor:
        c.cone_frustum((0.0, 0.0, torso_z * 0.45 + 0.2), hip_y + 1.5, sh_y + 0.2,
                       torso_rx * 1.00, torso_rz * 1.02, torso_rx * 1.18, torso_rz * 1.12,
                       m_armor, group=7, z_shift_top=torso_z * 0.6)
    if spec.get("vest"):
        c.cone_frustum((0.0, 0.0, torso_z * 0.45 + 0.15), hip_y + 1.2, sh_y,
                       torso_rx * 1.00, torso_rz * 1.02, torso_rx * 1.14, torso_rz * 1.08,
                       spec["vest"], group=7, z_shift_top=torso_z * 0.6)
    if spec.get("apron"):
        # Tạp dề thợ rèn / người bán hàng ôm sát mặt trước + dây đeo vai
        c.box3d((0.0, hip_y + torso_h * 0.16, torso_z + torso_rz * 0.76),
                (torso_rx * 0.68, torso_h * 0.56, 1.2), spec["apron"], group=8)
        c.capsule((-torso_rx * 0.42, sh_y - 0.5, torso_z + torso_rz * 0.65),
                  (-torso_rx * 0.42, hip_y + torso_h * 0.5, torso_z + torso_rz * 0.75), 0.75, 0.75, "leather_dk", group=9)
        c.capsule((torso_rx * 0.42, sh_y - 0.5, torso_z + torso_rz * 0.65),
                  (torso_rx * 0.42, hip_y + torso_h * 0.5, torso_z + torso_rz * 0.75), 0.75, 0.75, "leather_dk", group=9)
    if spec.get("chest_cracks"):
        for ox_c, dy_c in [(-1.4, 1.5), (0.0, 0.0), (1.5, -1.2), (-0.5, -2.0)]:
            c.dot3d((ox_c, t_mid_y + dy_c, torso_z + torso_rz * 1.02), spec["chest_cracks"], radius=1.05, group=8, depth_bias=0.7)
    if m_belt and not ghost_tail:
        c.cone_frustum((0.0, 0.0, torso_z * 0.45), hip_y + 0.3, hip_y + 2.5,
                       torso_rx * 1.06, torso_rz * 1.10, torso_rx * 1.06, torso_rz * 1.10,
                       m_belt, group=9)
        if m_buckle:
            c.box3d((0.0, hip_y + 1.4, torso_z * 0.45 + torso_rz * 1.12), (1.3, 1.0, 0.6), m_buckle, group=10, depth_bias=0.5)
    if spec.get("belt_tag"):
        c.box3d((torso_rx * 0.76, hip_y + 0.2, torso_z * 0.45 + torso_rz * 0.92), (0.9, 1.5, 0.5), "silver", group=10, depth_bias=0.6)

    # 3. ÁO CHOÀNG RỘNG CÓ NẾP GẤP / BA LÔ / ỐNG TÊN / KHĂN CHOÀNG
    if m_cloak:
        c.cone_frustum((0.0, 0.0, torso_z * 0.2 - torso_rz * 0.95), max(3.2, hip_y - 4.2), sh_y + 0.4,
                       sh_w * 1.12, 2.2, sh_w * 0.88, 1.7,
                       m_cloak, group=11, folds=1.3, ragged=spec.get("ragged", False),
                       x_shift_bot=cloak_sway * 0.55)
    if spec.get("backpack"):
        c.box3d((0.0, t_mid_y + 1.2, torso_z - torso_rz - 2.6),
                (torso_rx * 0.88, torso_h * 0.48, 2.6), spec["backpack"], group=12, rim_mat="leather_dk")
        c.capsule((-torso_rx * 0.72, sh_y + 0.4, torso_z - torso_rz - 2.2),
                  (torso_rx * 0.72, sh_y + 0.4, torso_z - torso_rz - 2.2), 1.6, 1.6, "cloth_cream", group=12)
    if spec.get("quiver"):
        c.capsule((2.4, sh_y + 3.0, torso_z - torso_rz - 1.3), (-1.8, hip_y + 1.5, torso_z - torso_rz - 1.0),
                  1.4, 1.1, "leather", group=12)
        c.dot3d((2.6, sh_y + 3.8, torso_z - torso_rz - 1.3), "glow_gold", radius=1.15, group=12)
    if spec.get("scarf"):
        c.cone_frustum((0.0, 0.0, torso_z + 0.2), sh_y - 1.6, sh_y + 1.1,
                       torso_rx * 1.02, torso_rz * 1.06, torso_rx * 0.85, torso_rz * 0.92,
                       spec["scarf"], group=13, folds=0.9)

    # 4. VAI GIÁP & HAI CÁNH TAY CÓ KHUỶU TÁCH KHỐI
    arm_r = max(1.5, 1.88 * w_scale * (0.85 if h_tot < 28 else 1.0))
    arm_len = torso_h * 0.88
    m_sleeve = spec.get("sleeve", m_tunic)
    m_pauldron = spec.get("pauldron", m_armor)
    if m_pauldron:
        pr = arm_r * (1.65 if spec.get("big_pauldrons") else 1.32)
        c.ellipsoid((-sh_w - 0.3, sh_y - 0.3, torso_z), (pr, pr * 0.88, pr * 0.95), m_pauldron, group=14)
        c.ellipsoid((sh_w + 0.3, sh_y - 0.3, torso_z), (pr, pr * 0.88, pr * 0.95), m_pauldron, group=15)

    prop_r = spec.get("prop_r", None)
    prop_l = spec.get("prop_l", None)
    carry_crate = spec.get("carry_crate", False)
    feral = spec.get("feral_arms", False)

    if carry_crate:
        l_elbow = (-sh_w * 1.15, hip_y + torso_h * 0.56, torso_z + 1.6)
        r_elbow = (sh_w * 1.15, hip_y + torso_h * 0.56, torso_z + 1.6)
        l_hand = (-sh_w * 0.78, hip_y + torso_h * 0.52 + prop_bob, torso_z + torso_rz + 3.4)
        r_hand = (sh_w * 0.78, hip_y + torso_h * 0.52 + prop_bob, torso_z + torso_rz + 3.4)
    elif feral:
        # Quỷ Tro khom người vươn 2 tay vuốt sắc về phía trước
        l_elbow = (-sh_w * 1.25, sh_y - arm_len * 0.45, torso_z + 2.2 + l_arm_swing * 0.4)
        r_elbow = (sh_w * 1.25, sh_y - arm_len * 0.45, torso_z + 2.2 + r_arm_swing * 0.4)
        l_hand = (-sh_w * 1.10, sh_y - arm_len * 0.75 + l_arm_raise, torso_z + 5.6 + l_arm_swing * 0.6)
        r_hand = (sh_w * 1.10, sh_y - arm_len * 0.75 + r_arm_raise, torso_z + 5.6 + r_arm_swing * 0.6)
    else:
        l_elbow = (-sh_w * 1.16, sh_y - arm_len * 0.48, torso_z + l_arm_swing * 0.45)
        r_elbow = (sh_w * 1.16, sh_y - arm_len * 0.48, torso_z + r_arm_swing * 0.45)
        l_hand = (-sh_w * 1.12, sh_y - arm_len + l_arm_raise, torso_z + l_arm_swing + (2.4 if prop_l else 0.8))
        r_hand = (sh_w * 1.12, sh_y - arm_len + r_arm_raise, torso_z + r_arm_swing + (2.6 if prop_r else 0.8))

    if prop_l in ("shield_kite", "shield_tower", "buckler"):
        l_hand = (-sh_w * 1.22, hip_y + torso_h * 0.44 + l_arm_raise * 0.5, torso_z + 3.0 + l_arm_swing * 0.3)
    if prop_l == "bow_gold":
        l_hand = (-sh_w * 0.90, sh_y - arm_len * 0.32 + l_arm_raise * 0.4, torso_z + 4.8)
        r_hand = (sh_w * 0.55, sh_y - arm_len * 0.42 + r_arm_raise * 0.4, torso_z + 2.5)
    if prop_r == "lute":
        l_hand = (-sh_w * 0.65, hip_y + torso_h * 0.50, torso_z + torso_rz + 2.2)
        r_hand = (sh_w * 0.45, hip_y + torso_h * 0.38 + r_arm_raise * 0.35, torso_z + torso_rz + 2.6)

    m_hand = spec.get("gloves", m_skin)
    c.capsule((-sh_w, sh_y - 0.8, torso_z), l_elbow, arm_r, arm_r * 0.92, m_sleeve, group=16)
    c.capsule(l_elbow, l_hand, arm_r * 0.92, arm_r * 0.82, m_sleeve, group=16)
    c.ellipsoid(l_hand, (arm_r * 0.92, arm_r * 0.92, arm_r * 0.92), m_hand, group=17)

    c.capsule((sh_w, sh_y - 0.8, torso_z), r_elbow, arm_r, arm_r * 0.92, m_sleeve, group=18)
    c.capsule(r_elbow, r_hand, arm_r * 0.92, arm_r * 0.82, m_sleeve, group=18)
    c.ellipsoid(r_hand, (arm_r * 0.92, arm_r * 0.92, arm_r * 0.92), m_hand, group=19)

    if feral:
        # Vuốt sắc nhọn của Quỷ Tro
        c.capsule(l_hand, (l_hand[0] - 0.5, l_hand[1] - 2.2, l_hand[2] + 2.4), 1.0, 0.35, "glow_ember", group=17)
        c.capsule(r_hand, (r_hand[0] + 0.5, r_hand[1] - 2.2, r_hand[2] + 2.4), 1.0, 0.35, "glow_ember", group=19)

    # 5. ĐẦU, TÓC CÓ MÁI & LỌN ÔM MÁ, MŨ/GIÁP ĐẦU, RÂU & TAI TIÊN
    hx = head_turn * 1.1
    hy = head_y - head_nod
    hz = head_z
    faceless = spec.get("faceless", False)

    if faceless:
        c.ellipsoid((hx, hy, hz), (head_r, head_r * 1.04, head_r), "obsidian", group=20)
    else:
        c.ellipsoid((hx, hy, hz), (head_r, head_r * 1.02, head_r * 0.96), m_skin, group=20)

    if spec.get("elf_ears"):
        c.capsule((-head_r * 0.85, hy + 0.2, hz - 0.2), (-head_r * 1.65, hy + 1.6, hz - 0.8), 1.1, 0.45, m_skin, group=21)
        c.capsule((head_r * 0.85, hy + 0.2, hz - 0.2), (head_r * 1.65, hy + 1.6, hz - 0.8), 1.1, 0.45, m_skin, group=21)

    hat = spec.get("hat", "hair")
    if hat == "hair":
        # Đỉnh tóc bồng bềnh + che kín sau gáy (nhìn sau N/NW/NE không hở da) + mái & hai lọn ôm má
        c.ellipsoid((hx, hy + head_r * 0.36, hz - 0.7), (head_r * 1.12, head_r * 0.86, head_r * 1.10), m_hair, group=22)
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.90, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx - head_r * 0.42, hy + head_r * 0.62, hz + head_r * 0.52), (head_r * 0.55, head_r * 0.38, head_r * 0.45), m_hair, group=22)
        c.ellipsoid((hx + head_r * 0.42, hy + head_r * 0.62, hz + head_r * 0.52), (head_r * 0.55, head_r * 0.38, head_r * 0.45), m_hair, group=22)
        # Hai bên mai tóc ôm má
        c.capsule((hx - head_r * 0.92, hy + head_r * 0.25, hz + 0.2), (hx - head_r * 0.94, hy - head_r * 0.45, hz - 0.3), 1.35, 1.0, m_hair, group=22)
        c.capsule((hx + head_r * 0.92, hy + head_r * 0.25, hz + 0.2), (hx + head_r * 0.94, hy - head_r * 0.45, hz - 0.3), 1.35, 1.0, m_hair, group=22)
        if spec.get("long_hair"):
            c.cone_frustum((hx, 0.0, hz - head_r * 0.65), sh_y - 4.2, hy + 1.0,
                           head_r * 0.95, 1.8, head_r * 1.05, 2.2, m_hair, group=22, folds=1.0, x_shift_bot=cloak_sway * 0.3)
        if spec.get("bun"):
            c.ellipsoid((hx, hy + head_r * 0.55, hz - head_r * 0.96), (head_r * 0.58, head_r * 0.58, head_r * 0.58), m_hair, group=22)
        if spec.get("pigtails"):
            c.ellipsoid((hx - head_r * 1.05, hy - 0.8, hz - 0.3), (1.8, 2.6, 1.6), m_hair, group=22)
            c.ellipsoid((hx + head_r * 1.05, hy - 0.8, hz - 0.3), (1.8, 2.6, 1.6), m_hair, group=22)
    elif hat == "hood":
        m_hood = spec.get("hood_mat", m_cloak or m_tunic)
        c.ellipsoid((hx, hy + head_r * 0.16, hz - 0.55), (head_r * 1.24, head_r * 1.18, head_r * 1.20), m_hood, group=22)
        c.capsule((hx, hy + head_r * 0.65, hz - head_r * 0.8), (hx, hy + head_r * 0.1, hz - head_r * 1.65),
                  head_r * 0.70, 1.2, m_hood, group=22)
    elif hat == "dwarf_helm":
        c.ellipsoid((hx, hy + head_r * 0.32, hz - 0.1), (head_r * 1.20, head_r * 0.88, head_r * 1.16), "steel", group=22)
        c.ellipsoid((hx, hy - head_r * 0.25, hz - head_r * 0.40), (head_r * 1.05, head_r * 0.75, head_r * 0.72), m_hair, group=22)
        c.box3d((hx, hy + head_r * 0.42, hz + head_r * 0.96), (head_r * 0.92, 0.9, 0.8), "gold", group=23)
        c.capsule((hx - head_r * 1.0, hy + head_r * 0.52, hz), (hx - head_r * 1.65, hy + head_r * 1.35, hz - 0.2), 1.15, 0.5, "silver", group=23)
        c.capsule((hx + head_r * 1.0, hy + head_r * 0.52, hz), (hx + head_r * 1.65, hy + head_r * 1.35, hz - 0.2), 1.15, 0.5, "silver", group=23)
    elif hat in ("helm_plume", "knight_helm"):
        m_hm = spec.get("helm_mat", "steel")
        c.ellipsoid((hx, hy + head_r * 0.20, hz - 0.1), (head_r * 1.18, head_r * 1.06, head_r * 1.15), m_hm, group=22)
        if hat == "knight_helm":
            c.box3d((hx, hy - 0.3, hz + head_r * 0.72), (head_r * 0.86, head_r * 0.65, head_r * 0.55), m_hm, group=23)
            c.box3d((hx, hy + 0.1, hz + head_r * 1.18), (head_r * 0.62, 0.55, 0.3), "obsidian", group=24)
        pl_mat = spec.get("plume", "cloth_red")
        c.capsule((hx, hy + head_r * 1.15, hz + 0.5), (hx, hy + head_r * 0.85, hz - head_r * 1.45), 1.5, 2.0, pl_mat, group=24)
    elif hat == "demon_helm":
        # Mũ sừng Quỷ Khiên Sắt chừa khe mắt tối để đôi mắt đỏ rực bừng sáng
        c.ellipsoid((hx, hy + head_r * 0.22, hz - 0.1), (head_r * 1.24, head_r * 1.05, head_r * 1.18), "obsidian", group=22)
        c.box3d((hx, hy + head_r * 0.65, hz + head_r * 0.82), (head_r * 0.96, 1.3, 1.2), "iron_dark", group=23)
        c.box3d((hx, hy - head_r * 0.55, hz + head_r * 0.75), (head_r * 0.88, 1.4, 1.1), "iron_dark", group=23)
        c.capsule((hx - head_r * 0.75, hy + head_r * 0.72, hz), (hx - head_r * 1.85, hy + head_r * 2.05, hz + 0.6), 1.9, 0.65, "iron_dark", group=23)
        c.capsule((hx + head_r * 0.75, hy + head_r * 0.72, hz), (hx + head_r * 1.85, hy + head_r * 2.05, hz + 0.6), 1.9, 0.65, "iron_dark", group=23)
    elif hat == "wizard_hat":
        m_hm = spec.get("hat_mat", "cloth_navy")
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.88, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx, hy + head_r * 0.62, hz), (head_r * 1.72, 1.3, head_r * 1.72), m_hm, group=22)
        c.cone_frustum((hx, 0.0, hz), hy + head_r * 0.65, hy + head_r * 2.55,
                       head_r * 1.02, head_r * 1.02, 0.6, 0.6, m_hm, group=22, trim_mat="gold", z_shift_top=-1.4)
    elif hat == "straw_hat":
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.88, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx, hy + head_r * 0.62, hz), (head_r * 1.78, 1.2, head_r * 1.78), "straw", group=22)
        c.ellipsoid((hx, hy + head_r * 0.92, hz), (head_r * 1.02, head_r * 0.55, head_r * 1.02), "straw", group=22)
    elif hat == "bard_hat":
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.88, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx, hy + head_r * 0.62, hz), (head_r * 1.52, 1.25, head_r * 1.52), "cloth_green", group=22)
        c.ellipsoid((hx, hy + head_r * 0.95, hz - 0.2), (head_r * 0.98, head_r * 0.6, head_r * 0.98), "cloth_green", group=22)
        c.capsule((hx + head_r * 0.75, hy + head_r * 0.9, hz), (hx + head_r * 1.65, hy + head_r * 2.0 + s2 * 0.5, hz - 0.8),
                  0.95, 0.45, "glow_gold", group=23)
    elif hat == "cap":
        m_hm = spec.get("hat_mat", "cloth_navy")
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.88, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx, hy + head_r * 0.45, hz - 0.2), (head_r * 1.18, head_r * 0.76, head_r * 1.20), m_hm, group=22)
        c.box3d((hx, hy + head_r * 0.42, hz + head_r * 0.88), (head_r * 0.88, 0.7, 1.6), m_hm, group=23)
    elif hat == "turban":
        c.ellipsoid((hx, hy - head_r * 0.14, hz - head_r * 0.38), (head_r * 1.06, head_r * 0.88, head_r * 0.78), m_hair, group=22)
        c.ellipsoid((hx, hy + head_r * 0.55, hz - 0.1), (head_r * 1.26, head_r * 0.84, head_r * 1.22), "cloth_cream", group=22)
        c.dot3d((hx, hy + head_r * 0.72, hz + head_r * 1.10), "gold", radius=1.1, group=23)
    elif hat == "kerchief":
        m_hm = spec.get("hat_mat", "cloth_cream")
        c.ellipsoid((hx, hy + head_r * 0.25, hz - 0.45), (head_r * 1.18, head_r * 0.98, head_r * 1.15), m_hm, group=22)
    elif hat == "ash_horns":
        c.ellipsoid((hx, hy + 0.4, hz - 0.2), (head_r * 1.10, head_r * 1.02, head_r * 1.10), "skin_ash", group=22)
        c.capsule((hx - 2.6, hy + 3.0, hz), (hx - 5.2, hy + 6.8, hz - 0.6), 1.4, 0.5, "obsidian", group=23)
        c.capsule((hx + 2.6, hy + 3.0, hz), (hx + 5.2, hy + 6.8, hz - 0.6), 1.4, 0.5, "obsidian", group=23)
        c.capsule((hx, hy + 3.2, hz - 1.5), (hx, hy + 6.0, hz - 3.6), 1.3, 0.5, "obsidian", group=23)

    # Râu (râu tết đôi Người Lùn, râu dài, râu quai nón)
    beard = spec.get("beard", None)
    if beard == "dwarf_braid":
        b_sw = cloak_sway * 0.55
        c.ellipsoid((hx, hy - head_r * 0.58, hz + head_r * 0.68), (head_r * 1.08, 2.4, 2.3), m_hair, group=25)
        c.capsule((hx - 1.9, hy - head_r * 0.68, hz + head_r * 0.78), (hx - 2.0 + b_sw, hip_y + 0.8, torso_z + torso_rz * 0.98),
                  2.1, 1.3, m_hair, group=25)
        c.capsule((hx + 1.9, hy - head_r * 0.68, hz + head_r * 0.78), (hx + 2.0 + b_sw, hip_y + 0.8, torso_z + torso_rz * 0.98),
                  2.1, 1.3, m_hair, group=25)
        c.box3d((hx - 2.0 + b_sw, hip_y + 2.2, torso_z + torso_rz * 1.10), (1.1, 0.9, 0.9), "gold", group=26)
        c.box3d((hx + 2.0 + b_sw, hip_y + 2.2, torso_z + torso_rz * 1.10), (1.1, 0.9, 0.9), "gold", group=26)
    elif beard == "long":
        c.cone_frustum((hx, 0.0, hz + head_r * 0.72), sh_y - 4.0, hy - head_r * 0.45,
                       1.2, 1.1, head_r * 0.78, 1.8, m_hair, group=25, folds=0.8)
    elif beard == "short":
        c.ellipsoid((hx, hy - head_r * 0.62, hz + head_r * 0.68), (head_r * 0.84, 1.9, 1.8), m_hair, group=25)
    elif beard == "mask":
        c.ellipsoid((hx, hy - head_r * 0.42, hz + head_r * 0.62), (head_r * 0.92, 1.9, 1.9), "cloth_char", group=25)

    # 6. ĐẠO CỤ / VŨ KHÍ GÓC CẠNH SẮC NÉT
    if carry_crate:
        cx_b, cy_b, cz_b = 0.0, hip_y + torso_h * 0.56 + prop_bob, torso_z + torso_rz + 4.0
        c.box3d((cx_b, cy_b, cz_b), (5.0, 4.0, 3.8), "wood_lt", group=30, rim_mat="wood")
    if prop_r == "warhammer":
        w_top = (r_hand[0] + 2.0, r_hand[1] + 11.5 + prop_bob * 0.45, r_hand[2] + 1.8)
        w_bot = (r_hand[0] - 0.6, max(2.2, r_hand[1] - 4.0), r_hand[2] - 0.5)
        c.capsule(w_bot, w_top, 1.1, 1.15, "wood", group=30)
        c.box3d((w_top[0], w_top[1] + 1.4, w_top[2]), (4.6, 3.0, 2.8), "steel", group=31, rim_mat="gold")
        c.dot3d((w_top[0], w_top[1] + 1.4, w_top[2] + 2.8), "glow_gold", radius=1.35, group=32, depth_bias=0.6)
        c.dot3d((w_top[0], w_top[1] + 1.4, w_top[2] - 2.8), "glow_gold", radius=1.35, group=32, depth_bias=0.6)
    elif prop_r == "smith_hammer":
        w_top = (r_hand[0] + 1.2, r_hand[1] + 6.5 + prop_bob * 0.45, r_hand[2] + 1.8)
        c.capsule((r_hand[0], r_hand[1] - 2.0, r_hand[2]), w_top, 0.9, 0.9, "wood", group=30)
        c.box3d((w_top[0], w_top[1] + 0.8, w_top[2]), (3.0, 1.9, 1.8), "iron_dark", group=31, rim_mat="steel")
    elif prop_r in ("spear", "spear_silver", "halberd"):
        m_tip = "silver" if prop_r == "spear_silver" else "steel"
        top_y = min(56.0, sh_y + 17.5)
        c.capsule((r_hand[0] + 0.6, 2.5, r_hand[2] + 0.6), (r_hand[0] + 0.9, top_y - 4.2, r_hand[2] + 1.0), 0.82, 0.82, "wood", group=30)
        c.capsule((r_hand[0] + 0.9, top_y - 4.4, r_hand[2] + 1.0), (r_hand[0] + 0.9, top_y + 2.2, r_hand[2] + 1.0), 1.55, 0.45, m_tip, group=31)
        if prop_r == "halberd":
            c.box3d((r_hand[0] + 2.8, top_y - 2.2, r_hand[2] + 1.0), (2.2, 2.8, 0.8), "steel", group=31)
    elif prop_r in ("staff_crook", "staff_mage", "staff_elder", "cane"):
        top_y = sh_y + (9.5 if prop_r != "cane" else -1.5)
        c.capsule((r_hand[0] + 0.6, 1.5, r_hand[2] + 1.2), (r_hand[0] + 0.9, top_y, r_hand[2] + 1.2), 0.9, 0.9, "wood", group=30)
        if prop_r == "staff_crook":
            c.ellipsoid((r_hand[0] + 1.6, top_y + 1.5, r_hand[2] + 1.2), (2.4, 2.4, 1.2), "wood_lt", group=31)
            c.dot3d((r_hand[0] + 1.6, top_y + 1.5, r_hand[2] + 1.2), "glow_gold", radius=1.3 + 0.25 * s, group=32)
        elif prop_r == "staff_mage":
            c.dot3d((r_hand[0] + 0.9, top_y + 1.6, r_hand[2] + 1.2), "glow_cyan", radius=1.9 + 0.35 * s, group=32)
        elif prop_r == "cane":
            c.box3d((r_hand[0] + 1.3, top_y + 0.6, r_hand[2] + 1.2), (1.8, 0.9, 0.9), "wood_lt", group=31)
    elif prop_r == "sword":
        c.capsule(r_hand, (r_hand[0] + 2.8, r_hand[1] + 10.2, r_hand[2] + 5.0), 1.15, 0.5, "silver", group=30)
        c.box3d((r_hand[0] + 0.5, r_hand[1] + 1.6, r_hand[2] + 1.0), (2.2, 0.7, 0.9), "gold", group=31)
    elif prop_r == "cleaver":
        c.capsule(r_hand, (r_hand[0] + 3.2, r_hand[1] + 13.5, r_hand[2] + 6.2), 1.9, 1.2, "iron_dark", group=30)
        c.capsule((r_hand[0] + 0.8, r_hand[1] + 2.0, r_hand[2] + 1.5), (r_hand[0] + 3.6, r_hand[1] + 13.0, r_hand[2] + 6.8), 0.7, 0.5, "steel", group=31)
        c.dot3d((r_hand[0] + 1.9, r_hand[1] + 7.2, r_hand[2] + 4.0), "glow_ember", radius=1.15, group=32)
    elif prop_r == "dagger":
        c.capsule(r_hand, (r_hand[0] + 1.8, r_hand[1] + 3.8, r_hand[2] + 3.6), 0.85, 0.4, "silver", group=30)
    elif prop_r == "lantern":
        lp = (r_hand[0] + 0.6, r_hand[1] - 2.4 + prop_bob * 0.45, r_hand[2] + 2.0)
        c.box3d(lp, (1.8, 2.3, 1.8), "glow_gold", group=31, rim_mat="bronze")
        c.box3d((lp[0], lp[1] + 2.4, lp[2]), (2.1, 0.7, 2.1), "bronze", group=30)
    elif prop_r == "lute":
        c.ellipsoid((-0.8, hip_y + torso_h * 0.42, torso_z + torso_rz + 2.4), (3.4, 2.8, 1.9), "wood_lt", group=30)
        c.capsule((-0.8, hip_y + torso_h * 0.45, torso_z + torso_rz + 2.4), (-5.6, sh_y + 1.8, torso_z + torso_rz + 2.2), 1.0, 0.75, "wood", group=31)
    elif prop_r == "book":
        c.box3d((r_hand[0] - 0.5, r_hand[1] + 0.8, r_hand[2] + 1.6), (2.2, 2.7, 1.1), "cloth_burg", group=30, rim_mat="gold")
    elif prop_r == "basket":
        c.box3d((r_hand[0] + 0.6, r_hand[1] - 1.8, r_hand[2] + 0.8), (2.6, 2.1, 2.2), "straw", group=30, rim_mat="wood_lt")
        c.ellipsoid((r_hand[0] + 0.6, r_hand[1] + 0.2, r_hand[2] + 0.8), (2.3, 1.2, 1.9), "cloth_green", group=31)
    elif prop_r == "rod":
        c.capsule(r_hand, (r_hand[0] + 2.8, sh_y + 11.5 + s * 0.8, r_hand[2] + 5.5), 0.7, 0.45, "wood_lt", group=30)
    elif prop_r == "hoe":
        c.capsule((r_hand[0] + 0.4, 2.0, r_hand[2] + 1.0), (r_hand[0] + 1.2, sh_y + 9.5, r_hand[2] + 1.5), 0.8, 0.8, "wood", group=30)
        c.box3d((r_hand[0] + 2.6, sh_y + 8.8, r_hand[2] + 1.8), (2.2, 1.2, 0.7), "iron_dark", group=31)
    elif prop_r == "scroll":
        c.capsule((r_hand[0] - 1.4, r_hand[1] + 0.6, r_hand[2] + 1.6), (r_hand[0] + 2.0, r_hand[1] + 1.9, r_hand[2] + 1.6), 1.1, 1.1, "cloth_cream", group=30)

    if prop_l == "bow_gold":
        bx, by, bz = l_hand[0] - 0.8, l_hand[1], l_hand[2] + 1.8
        c.capsule((bx, by, bz + 1.2), (bx, by + 7.5, bz - 1.8), 0.95, 0.65, "glow_gold", group=33)
        c.capsule((bx, by, bz + 1.2), (bx, by - 7.5, bz - 1.8), 0.95, 0.65, "glow_gold", group=33)
        # Mũi tên ánh sáng sẵn trên cung
        c.capsule((bx + 0.8, by, bz - 2.2), (bx + 0.8, by, bz + 5.8), 0.55, 0.65, "glow_gold", group=34)
    elif prop_l == "shield_kite":
        c.box3d((l_hand[0] - 1.2, l_hand[1] + 1.0, l_hand[2] + 2.0), (3.4, 5.4, 1.1), "steel", group=33, rim_mat="gold")
    elif prop_l == "shield_tower":
        c.box3d((l_hand[0] - 1.8, l_hand[1] + 2.2, l_hand[2] + 2.8), (5.6, 10.2, 1.5), "iron_dark", group=33, rim_mat="steel")
        c.box3d((l_hand[0] - 1.8, l_hand[1] + 2.2, l_hand[2] + 3.8), (3.6, 6.8, 0.7), "obsidian", group=34)
        c.dot3d((l_hand[0] - 1.8, l_hand[1] + 2.8, l_hand[2] + 4.4), "glow_ember", radius=1.55, group=35)
    elif prop_l == "buckler":
        c.ellipsoid((l_hand[0] - 0.9, l_hand[1] + 0.6, l_hand[2] + 1.6), (3.0, 3.4, 1.0), "bronze", group=33)

    if spec.get("void_orbs"):
        for k in range(3):
            a = phase + k * (2.0 * math.pi / 3.0)
            c.dot3d((math.cos(a) * 9.5, hip_y + 5.5 + math.sin(a * 2.0) * 2.5, math.sin(a) * 7.0),
                    "glow_violet", radius=1.15, group=36)

    # 7. MẮT 2PX SẮC NÉT
    eye_marks = []
    if math.cos(math.radians(yaw_deg)) > -0.25 and not spec.get("no_eyes"):
        eye_col = spec.get("eye_color", (28, 20, 24))
        eye_glow = spec.get("eye_glow", False)
        ey = hy + 0.2
        ez = hz + head_r * 0.95
        esep = head_r * 0.42
        eye_marks.append(c.eye_px((hx - esep, ey, ez), eye_col, eye_glow, tall=not eye_glow))
        eye_marks.append(c.eye_px((hx + esep, ey, ez), eye_col, eye_glow, tall=not eye_glow))

    return c.render(eye_marks=eye_marks, ground_snap=not ghost_tail, hover_px=int(round(hover)))


# ==============================================================================
# KHUNG XƯƠNG 4 CHÂN (SÓI, CHÓ, MÈO)
# ==============================================================================
def render_quadruped(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    c = PixelCanvas3D(yaw_deg)
    s = math.sin(phase)
    cs = math.cos(phase)

    body_l = spec.get("body_l", 11.0)
    body_r = spec.get("body_r", 4.2)
    leg_h = spec.get("leg_h", 7.5)
    head_r = spec.get("head_r", 3.8)
    m_fur = spec.get("fur", "fur_gold")
    m_mane = spec.get("mane", m_fur)
    m_belly = spec.get("belly", "fur_cream")
    m_ear = spec.get("ear", m_fur)

    bob = abs(s) * 1.1 if moving else s * 0.35
    by = leg_h + bob
    hz_f = body_l * 0.48
    hz_b = -body_l * 0.46
    lw = body_r * 0.62
    leg_r = max(1.15, body_r * 0.35)

    stride = body_l * 0.30 if moving else 0.0
    lift = leg_h * 0.34 if moving else 0.0

    for lx, lz, dz, lf, grp in [
        (-lw, hz_f * 0.78, s * stride, max(0.0, cs) * lift, 2),
        (lw,  hz_f * 0.78, -s * stride, max(0.0, -cs) * lift, 3),
        (-lw, hz_b * 0.78, -s * stride, max(0.0, -cs) * lift, 4),
        (lw,  hz_b * 0.78, s * stride, max(0.0, cs) * lift, 5),
    ]:
        c.capsule((lx, by, lz), (lx, 1.0 + lf, lz + dz), leg_r, leg_r * 0.85, m_fur, group=grp)
        c.ellipsoid((lx, 1.0 + lf, lz + dz + 0.5), (leg_r * 0.95, 1.0, leg_r * 1.1), m_belly, group=grp)

    c.capsule((0.0, by, hz_b), (0.0, by + 0.6, hz_f), body_r * 0.88, body_r * 1.04, m_fur, group=6)
    c.ellipsoid((0.0, by - body_r * 0.35, 0.0), (body_r * 0.72, body_r * 0.65, body_l * 0.45), m_belly, group=6)
    if spec.get("has_mane"):
        c.ellipsoid((0.0, by + 1.8, hz_f * 0.75), (body_r * 1.20, body_r * 1.14, body_r * 1.18), m_mane, group=7)

    wag = math.sin(phase * (2.0 if not moving else 1.0)) * (2.8 if spec.get("wag_fast") else 1.8)
    c.capsule((0.0, by + 1.0, hz_b - 1.2), (wag, by + spec.get("tail_up", 4.5), hz_b - spec.get("tail_len", 6.5)),
              leg_r * 1.1, spec.get("tail_tip_r", 1.2), m_mane, group=8)

    head_y = by + body_r * 0.95 + (0.0 if moving else s * 0.35)
    head_z = hz_f + head_r * 0.75
    c.ellipsoid((0.0, head_y, head_z), (head_r, head_r * 0.92, head_r * 1.05), m_fur, group=9)
    snout_l = spec.get("snout", 2.4)
    c.ellipsoid((0.0, head_y - head_r * 0.22, head_z + head_r * 0.75),
                (head_r * 0.56, head_r * 0.48, snout_l), m_belly, group=10)
    c.dot3d((0.0, head_y - head_r * 0.12, head_z + head_r * 0.75 + snout_l * 0.85), "obsidian", radius=0.75, group=11)

    if spec.get("floppy_ears"):
        c.capsule((-head_r * 0.85, head_y + 1.2, head_z - 0.4), (-head_r * 1.15, head_y - 1.6, head_z - 0.2), 1.1, 0.9, m_ear, group=11)
        c.capsule((head_r * 0.85, head_y + 1.2, head_z - 0.4), (head_r * 1.15, head_y - 1.6, head_z - 0.2), 1.1, 0.9, m_ear, group=11)
    else:
        ear_tw = 0.0 if moving else max(0.0, s) * 0.6
        c.capsule((-head_r * 0.65, head_y + head_r * 0.55, head_z - 0.4),
                  (-head_r * 0.95, head_y + head_r * 1.45 + ear_tw, head_z - 0.5), 1.1, 0.45, m_ear, group=11)
        c.capsule((head_r * 0.65, head_y + head_r * 0.55, head_z - 0.4),
                  (head_r * 0.95, head_y + head_r * 1.45, head_z - 0.5), 1.1, 0.45, m_ear, group=11)

    eye_marks = []
    if math.cos(math.radians(yaw_deg)) > -0.35:
        ecol = spec.get("eye_color", (28, 20, 22))
        eglow = spec.get("eye_glow", False)
        eye_marks.append(c.eye_px((-head_r * 0.45, head_y + 0.4, head_z + head_r * 0.92), ecol, eglow, tall=False))
        eye_marks.append(c.eye_px((head_r * 0.45, head_y + 0.4, head_z + head_r * 0.92), ecol, eglow, tall=False))

    return c.render(eye_marks=eye_marks, ground_snap=True)


# ==============================================================================
# KHUNG XƯƠNG CHIM / GÀ
# ==============================================================================
def render_bird(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    c = PixelCanvas3D(yaw_deg)
    s = math.sin(phase)
    cs = math.cos(phase)

    sc = spec.get("scale", 1.0)
    m_body = spec.get("body", "fur_white")
    m_wing = spec.get("wing", "fur_grey")
    m_beak = spec.get("beak", "beak_gold")
    is_gull = spec.get("gull", False)

    bob = abs(s) * (1.2 if moving else 0.35) * sc
    peck = 0.0 if moving else max(0.0, s - 0.4) * 2.8 * sc
    leg_h = (3.8 if is_gull else 2.8) * sc
    by = leg_h + bob

    stride = 2.0 * sc if moving else 0.0
    c.capsule((-1.4 * sc, by, 0.0), (-1.4 * sc, 0.8 + (max(0.0, cs) * 1.2 if moving else 0.0), s * stride), 0.65 * sc, 0.65 * sc, m_beak, group=2)
    c.capsule((1.4 * sc, by, 0.0), (1.4 * sc, 0.8 + (max(0.0, -cs) * 1.2 if moving else 0.0), -s * stride), 0.65 * sc, 0.65 * sc, m_beak, group=3)

    c.ellipsoid((0.0, by + 2.2 * sc, 0.0), (3.6 * sc, 2.8 * sc, 4.6 * sc), m_body, group=4)
    fl = abs(s) * (2.0 if moving and is_gull else 0.6) * sc
    c.ellipsoid((-3.4 * sc, by + 2.4 * sc + fl * 0.5, -0.4 * sc), (1.3 * sc, 2.2 * sc, 3.8 * sc), m_wing, group=5)
    c.ellipsoid((3.4 * sc, by + 2.4 * sc + fl * 0.5, -0.4 * sc), (1.3 * sc, 2.2 * sc, 3.8 * sc), m_wing, group=6)
    c.capsule((0.0, by + 2.4 * sc, -3.6 * sc), (0.0, by + (3.2 if is_gull else 4.8) * sc, -6.4 * sc),
              1.6 * sc, 1.0 * sc, m_wing, group=7)

    hy = by + 4.8 * sc - peck
    hz = 3.2 * sc + peck * 0.6
    hr = 2.5 * sc
    c.ellipsoid((0.0, hy, hz), (hr, hr * 0.95, hr), m_body, group=8)
    c.capsule((0.0, hy - 0.2 * sc, hz + hr * 0.7), (0.0, hy - 0.5 * sc, hz + hr * 0.7 + (2.6 if is_gull else 1.7) * sc),
              0.9 * sc, 0.35 * sc, m_beak, group=9)
    if spec.get("comb"):
        c.ellipsoid((0.0, hy + hr * 0.95, hz + 0.3 * sc), (0.85 * sc, 1.3 * sc, 1.6 * sc), "comb_red", group=10)

    eye_marks = []
    if math.cos(math.radians(yaw_deg)) > -0.35:
        eye_marks.append(c.eye_px((-hr * 0.5, hy + 0.4 * sc, hz + hr * 0.85), (22, 18, 22), False, tall=False))
        eye_marks.append(c.eye_px((hr * 0.5, hy + 0.4 * sc, hz + hr * 0.85), (22, 18, 22), False, tall=False))
    return c.render(eye_marks=eye_marks, ground_snap=True)


# ==============================================================================
# SLIME & QUÁI SAN HÔ
# ==============================================================================
def render_slime(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    c = PixelCanvas3D(yaw_deg)
    s = math.sin(phase)
    hop = max(0.0, s) * (4.5 if moving else 0.0)
    squash = -0.14 * math.sin(phase * (1.0 if moving else 2.0))
    rx = 7.4 * (1.0 + squash)
    ry = 6.0 * (1.0 - squash * 1.2)
    rz = 7.2 * (1.0 + squash)
    cy = ry * 0.88 + hop

    c.ellipsoid((0.0, cy, 0.0), (rx, ry, rz), "slime_aqua", group=2)
    c.ellipsoid((0.0, cy - 1.5, 0.0), (rx * 1.05, ry * 0.52, rz * 1.05), "slime_aqua", group=2)
    c.dot3d((-2.4, cy + ry * 0.42, 3.6), "glow_cyan", radius=1.35, group=3)
    eye_marks = []
    if math.cos(math.radians(yaw_deg)) > -0.25:
        eye_marks.append(c.eye_px((-2.4, cy + 0.4, rz * 0.95), (20, 28, 42), False, tall=True))
        eye_marks.append(c.eye_px((2.4, cy + 0.4, rz * 0.95), (20, 28, 42), False, tall=True))
    return c.render(eye_marks=eye_marks, ground_snap=not moving)


def render_coral(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    c = PixelCanvas3D(yaw_deg)
    s = math.sin(phase)
    cs = math.cos(phase)
    bob = abs(s) * (1.5 if moving else 0.55)
    by = 5.5 + bob

    st = 2.6 if moving else 0.0
    for lx, lz, ph_m, grp in [(-5.8, 2.2, 1.0, 2), (5.8, 2.2, -1.0, 3), (-5.5, -2.5, -1.0, 4), (5.5, -2.5, 1.0, 5)]:
        lf = max(0.0, cs * ph_m) * (1.8 if moving else 0.0)
        c.capsule((lx * 0.7, by, lz), (lx * 1.25, 1.0 + lf, lz + s * ph_m * st), 1.5, 0.9, "coral_teal", group=grp)

    c.ellipsoid((0.0, by + 2.6, 0.0), (7.6, 5.6, 6.8), "coral_teal", group=6)
    c.ellipsoid((0.0, by + 4.4, -0.5), (6.8, 4.4, 6.0), "coral_red", group=7)
    for sx, sy, sz, h in [(-3.8, 8.2, -1.0, 5.2), (0.0, 9.0, -1.8, 6.4), (3.8, 8.0, -0.6, 4.8), (-1.8, 7.6, 2.2, 3.6), (2.2, 7.8, 2.0, 3.8)]:
        c.capsule((sx, by + 4.0, sz), (sx * 1.25, by + 4.0 + h + s * 0.4, sz - 0.6), 1.6, 0.7, "coral_red", group=8)
        c.dot3d((sx * 1.25, by + 4.0 + h + s * 0.4, sz - 0.6), "glow_cyan", radius=0.95, group=9)

    snap = abs(s) * 1.5
    c.capsule((-5.5, by + 1.5, 3.5), (-7.8, by + 1.2 + snap * 0.5, 7.6), 2.0, 2.3, "coral_red", group=10)
    c.capsule((5.5, by + 1.5, 3.5), (7.8, by + 1.2 + snap * 0.5, 7.6), 2.0, 2.3, "coral_red", group=11)

    eye_marks = []
    if math.cos(math.radians(yaw_deg)) > -0.25:
        eye_marks.append(c.eye_px((-2.6, by + 2.4, 6.6), (130, 250, 255), True, tall=False))
        eye_marks.append(c.eye_px((2.6, by + 2.4, 6.6), (130, 250, 255), True, tall=False))
    return c.render(eye_marks=eye_marks, ground_snap=True)


# ==============================================================================
# DANH SÁCH 67 NHÂN VẬT (TRỪ MAIN KAEL) VỚI TỶ LỆ & HÌNH DÁNG CHUẨN XÁC
# ==============================================================================
ROSTER = {
    # --- 1. ĐỒNG MINH PROLOGUE & NHÂN VẬT CỐT TRUYỆN ---
    "thrain": dict(
        kind="humanoid", height=27.5, width=1.46, head_r=5.1, leg_frac=0.25, torso_frac=0.39,
        skin="skin_warm", hair="hair_copper", tunic="cloth_brown", armor="steel", pants="leather_dk",
        boots="iron_dark", belt="leather", buckle="gold", pauldron="steel", big_pauldrons=True,
        hat="dwarf_helm", beard="dwarf_braid", prop_r="warhammer", idle="dwarf_heft", stride=3.0,
    ),
    "aelion": dict(
        kind="humanoid", height=40.5, width=0.90, head_r=4.8, leg_frac=0.35, torso_frac=0.35,
        skin="skin_elf", hair="hair_blonde", long_hair=True, elf_ears=True,
        tunic="cloth_forest", vest="leather", pants="cloth_char", boots="leather",
        cloak="cloth_green", quiver=True, belt="leather", buckle="gold",
        prop_l="bow_gold", idle="elf_bow", stride=4.4,
    ),
    "traitor": dict(
        kind="humanoid", height=38.0, width=1.06, head_r=5.0,
        skin="obsidian", faceless=True, no_eyes=True, ragged=True,
        tunic="obsidian", armor="iron_dark", pauldron="iron_dark", pants="obsidian", boots="obsidian",
        cloak="obsidian", belt="leather_dk", buckle="silver", belt_tag=True,
        hat="hood", hood_mat="obsidian", prop_r="spear_silver", idle="spear_menace",
    ),
    "garan": dict(
        kind="humanoid", height=38.5, width=1.24, head_r=5.3,
        skin="skin_tan", hair="hair_brown", beard="short",
        tunic="cloth_grey", sleeve="skin_tan", apron="leather", pants="leather_dk", boots="leather_dk",
        belt="leather_dk", buckle="bronze", prop_r="smith_hammer", idle="smith",
    ),
    "lyra": dict(
        kind="humanoid", height=34.0, width=0.90, head_r=4.9, dress=True, skirt_w=1.08,
        skin="skin_pale", hair="hair_brown", tunic="cloth_white", robe_trim="gold",
        cloak="cloth_cream", hat="hood", hood_mat="cloth_white", belt="gold", buckle="gold",
        prop_r="staff_crook", idle="priest",
    ),
    "lyra_dark": dict(
        kind="humanoid", height=34.0, width=0.94, head_r=4.9, dress=True, skirt_w=1.14, hover=2.0, ragged=True,
        skin="skin_void", hair="hair_dark", tunic="obsidian", robe_trim="cloth_purple",
        cloak="cloth_purple", hat="hood", hood_mat="obsidian", belt="cloth_purple",
        eye_color=(215, 130, 255), eye_glow=True, void_orbs=True, idle="dark_float",
    ),
    "maren": dict(
        kind="humanoid", height=32.0, width=0.98, head_r=5.0, hunch=1.9,
        skin="skin_old", hair="hair_white", beard="short",
        tunic="cloth_sand", vest="cloth_brown", scarf="cloth_ochre", pants="leather_dk", boots="leather_dk",
        prop_r="staff_elder", idle="elder_cane", stride=2.8,
    ),
    "toma": dict(
        kind="humanoid", height=36.0, width=0.98, head_r=5.0,
        skin="skin_warm", hair="hair_brown", tunic="cloth_grey", cloak="cloth_brown",
        backpack="leather", pants="leather_dk", boots="leather", hat="hood", hood_mat="cloth_brown",
        idle="breath",
    ),
    "bram": dict(
        kind="humanoid", height=38.0, width=1.18, head_r=5.2,
        skin="skin_tan", hair="hair_dark", beard="short",
        tunic="cloth_navy", vest="cloth_navy", belt="leather", buckle="gold",
        pants="cloth_char", boots="leather_dk", hat="cap", hat_mat="cloth_navy",
        prop_r="book", idle="sentry",
    ),
    "tide": dict(
        kind="humanoid", height=32.0, width=1.00, head_r=5.0, hunch=1.9,
        skin="skin_old", hair="hair_grey", beard="short",
        tunic="cloth_teal", vest="leather_lt", pants="cloth_char", boots="leather_dk",
        hat="straw_hat", prop_r="rod", idle="elder_cane", stride=2.8,
    ),
    "hanna": dict(
        kind="humanoid", height=34.0, width=0.90, head_r=4.9, dress=True,
        skin="skin_warm", hair="hair_auburn", bun=True,
        tunic="cloth_cream", apron="cloth_terra", belt="leather",
        prop_r="lantern", idle="lantern",
    ),
    "doran": dict(
        kind="humanoid", height=37.0, width=1.08, head_r=5.1,
        skin="skin_old", hair="hair_grey", beard="short",
        tunic="cloth_burg", cloak="cloth_char", pants="cloth_char", boots="leather_dk",
        belt="leather", buckle="bronze", prop_r="cane", idle="sentry",
    ),
    "lena": dict(
        kind="humanoid", height=33.5, width=0.88, head_r=4.8, dress=True,
        skin="skin_pale", hair="hair_dark", tunic="cloth_char", cloak="cloth_navy",
        scarf="cloth_char", hat="kerchief", hat_mat="cloth_char", idle="priest",
    ),
    "aldous": dict(
        kind="humanoid", height=36.0, width=0.95, head_r=5.0, dress=True, skirt_w=0.98,
        skin="skin_pale", hair="hair_grey", tunic="cloth_navy", robe_trim="silver",
        scarf="cloth_cream", belt="leather", prop_r="book", idle="priest",
    ),
    "orin": dict(
        kind="humanoid", height=33.0, width=0.98, head_r=5.0, hunch=1.6,
        skin="skin_old", hair="hair_white", beard="long",
        tunic="cloth_char", cloak="cloth_grey", hat="hood", hood_mat="cloth_char",
        prop_r="lantern", idle="lantern", stride=2.8,
    ),
    "vex": dict(
        kind="humanoid", height=36.0, width=0.96, head_r=5.0,
        skin="skin_tan", hair="hair_dark", beard="mask",
        tunic="cloth_char", vest="cloth_teal", cloak="cloth_char", pants="obsidian", boots="leather_dk",
        hat="hood", hood_mat="cloth_char", prop_r="dagger", idle="rogue",
    ),

    # --- 2. LÍNH GÁC & HIỆP SĨ ---
    "guard": dict(
        kind="humanoid", height=39.0, width=1.12, head_r=5.1,
        skin="skin_warm", hair="hair_brown", tunic="cloth_red", armor="steel", pauldron="steel",
        pants="cloth_char", boots="iron_dark", belt="leather", buckle="gold",
        hat="helm_plume", plume="cloth_red", prop_r="spear", idle="sentry",
    ),
    "knight": dict(
        kind="humanoid", height=40.0, width=1.18, head_r=5.2,
        skin="skin_warm", tunic="cloth_red", armor="silver", pauldron="silver", big_pauldrons=True,
        pants="steel", boots="steel", belt="leather", buckle="gold", cloak="cloth_red",
        hat="knight_helm", helm_mat="silver", plume="cloth_red", no_eyes=True,
        prop_r="sword", prop_l="shield_kite", idle="sentry",
    ),
    "pg1": dict(
        kind="humanoid", height=39.0, width=1.10, head_r=5.1,
        skin="skin_warm", tunic="cloth_navy", armor="steel", pauldron="steel",
        pants="cloth_char", boots="iron_dark", hat="helm_plume", plume="cloth_sky",
        prop_r="spear", idle="sentry",
    ),
    "pg2": dict(
        kind="humanoid", height=39.0, width=1.12, head_r=5.1,
        skin="skin_tan", tunic="cloth_navy", armor="steel", pauldron="steel",
        pants="cloth_char", boots="iron_dark", hat="helm_plume", plume="cloth_cream",
        prop_r="halberd", prop_l="buckler", idle="sentry",
    ),
    "hq_g1": dict(
        kind="humanoid", height=40.0, width=1.14, head_r=5.1,
        skin="skin_warm", tunic="cloth_burg", armor="silver", pauldron="gold",
        pants="cloth_char", boots="iron_dark", hat="helm_plume", helm_mat="silver", plume="gold",
        prop_r="spear", idle="sentry",
    ),
    "hq_g2": dict(
        kind="humanoid", height=40.0, width=1.14, head_r=5.1,
        skin="skin_warm", tunic="cloth_burg", armor="silver", pauldron="gold",
        pants="cloth_char", boots="iron_dark", hat="helm_plume", helm_mat="silver", plume="gold",
        prop_r="sword", prop_l="shield_kite", idle="sentry",
    ),
    "guard1": dict(
        kind="humanoid", height=38.5, width=1.10, head_r=5.1,
        skin="skin_warm", tunic="cloth_olive", armor="bronze", pauldron="bronze",
        pants="leather_dk", boots="leather_dk", hat="helm_plume", helm_mat="iron_dark", plume="cloth_ochre",
        prop_r="spear", idle="sentry",
    ),
    "guard2": dict(
        kind="humanoid", height=38.5, width=1.12, head_r=5.1,
        skin="skin_tan", tunic="cloth_olive", armor="bronze", pauldron="bronze",
        pants="leather_dk", boots="leather_dk", hat="helm_plume", helm_mat="iron_dark", plume="cloth_red",
        prop_r="halberd", prop_l="buckler", idle="sentry",
    ),

    # --- 3. TRẺ EM (24-26px, ĐẦU CHIBI ĐÁNG YÊU) ---
    "kid": dict(
        kind="humanoid", height=24.5, width=0.82, head_r=4.7, leg_frac=0.27, torso_frac=0.31, tunic_skirt=False,
        skin="skin_warm", hair="hair_brown", tunic="cloth_sky", pants="leather_lt", boots="skin_warm",
        belt="leather", idle="child_play", stride=3.2,
    ),
    "boy1": dict(
        kind="humanoid", height=25.5, width=0.84, head_r=4.7, leg_frac=0.28, torso_frac=0.32, tunic_skirt=False,
        skin="skin_warm", hair="hair_copper", tunic="cloth_cream", vest="cloth_green", pants="leather", boots="leather_dk",
        idle="child_play", stride=3.3,
    ),
    "boy2": dict(
        kind="humanoid", height=24.0, width=0.80, head_r=4.6, leg_frac=0.26, torso_frac=0.31, dress=True,
        skin="skin_pale", hair="hair_blonde", pigtails=True, tunic="cloth_terra", apron="cloth_cream",
        boots="leather", idle="child_play", stride=3.1,
    ),
    "boy": dict(
        kind="humanoid", height=25.0, width=0.82, head_r=4.7, leg_frac=0.27, torso_frac=0.31, tunic_skirt=False,
        skin="skin_tan", hair="hair_dark", tunic="cloth_ochre", pants="leather_dk", boots="leather",
        hat="cap", hat_mat="straw", idle="child_play", stride=3.2,
    ),

    # --- 4. NGƯỜI GIÀ (31-32px, KHOM LƯNG CHỐNG GẬY) ---
    "elder_m": dict(
        kind="humanoid", height=32.0, width=0.98, head_r=5.0, hunch=1.9,
        skin="skin_old", hair="hair_white", beard="long",
        tunic="cloth_brown", vest="leather", pants="leather_dk", boots="leather_dk",
        prop_r="cane", idle="elder_cane", stride=2.7,
    ),
    "elder_f": dict(
        kind="humanoid", height=31.0, width=0.92, head_r=4.9, hunch=1.8, dress=True,
        skin="skin_old", hair="hair_white", bun=True,
        tunic="cloth_purple", scarf="cloth_cream", prop_r="cane", idle="elder_cane", stride=2.6,
    ),
    "grandma": dict(
        kind="humanoid", height=31.5, width=0.92, head_r=4.9, hunch=1.6, dress=True,
        skin="skin_old", hair="hair_white", tunic="cloth_plum", apron="cloth_cream",
        hat="kerchief", hat_mat="cloth_cream", prop_r="cane", idle="elder_cane", stride=2.6,
    ),
    "oldman": dict(
        kind="humanoid", height=32.0, width=0.98, head_r=5.0, hunch=1.8,
        skin="skin_old", hair="hair_grey", beard="short",
        tunic="cloth_grey", scarf="cloth_navy", pants="cloth_char", boots="leather_dk",
        prop_r="cane", idle="elder_cane", stride=2.7,
    ),
    "oldman1": dict(
        kind="humanoid", height=31.5, width=0.96, head_r=5.0, hunch=2.0,
        skin="skin_old", hair="hair_white", beard="long",
        tunic="cloth_sand", pants="leather_dk", boots="leather_dk",
        hat="straw_hat", prop_r="cane", idle="elder_cane", stride=2.6,
    ),
    "oldman2": dict(
        kind="humanoid", height=32.0, width=1.00, head_r=5.0, hunch=1.7,
        skin="skin_old", hair="hair_white", beard="short",
        tunic="cloth_olive", vest="leather_dk", pants="cloth_char", boots="leather_dk",
        prop_r="cane", idle="elder_cane", stride=2.7,
    ),
    "oldwoman": dict(
        kind="humanoid", height=31.0, width=0.92, head_r=4.9, hunch=1.7, dress=True,
        skin="skin_old", hair="hair_grey", tunic="cloth_teal", apron="cloth_sand",
        hat="kerchief", hat_mat="cloth_ochre", prop_r="basket", idle="elder_cane", stride=2.6,
    ),

    # --- 5. THƯƠNG NHÂN, DÂN PHỐ & THỢ THỦ CÔNG ---
    "merchant": dict(
        kind="humanoid", height=36.0, width=1.18, head_r=5.2,
        skin="skin_warm", hair="hair_brown", beard="short",
        tunic="cloth_ochre", vest="leather", backpack="leather_lt", pants="leather_dk", boots="leather",
        hat="cap", hat_mat="cloth_brown", idle="breath",
    ),
    "bard": dict(
        kind="humanoid", height=36.0, width=0.98, head_r=5.0,
        skin="skin_warm", hair="hair_auburn", tunic="cloth_burg", cloak="cloth_green",
        pants="cloth_char", boots="leather", hat="bard_hat", prop_r="lute", idle="bard_strum",
    ),
    "sage": dict(
        kind="humanoid", height=36.0, width=1.00, head_r=5.0, dress=True, skirt_w=0.98,
        skin="skin_old", hair="hair_white", beard="long",
        tunic="cloth_olive", robe_trim="gold", cloak="cloth_sand", hat="turban",
        prop_r="scroll", idle="priest",
    ),
    "mage": dict(
        kind="humanoid", height=36.5, width=0.98, head_r=5.0, dress=True, skirt_w=1.08,
        skin="skin_pale", hair="hair_white", beard="long",
        tunic="cloth_navy", robe_trim="gold", cloak="cloth_purple", hat="wizard_hat", hat_mat="cloth_navy",
        prop_r="staff_mage", idle="priest",
    ),
    "lord": dict(
        kind="humanoid", height=38.0, width=1.10, head_r=5.1,
        skin="skin_pale", hair="hair_blonde", beard="short",
        tunic="cloth_burg", vest="cloth_red", scarf="cloth_white", cloak="cloth_burg",
        pants="cloth_char", boots="leather_dk", belt="gold", buckle="gold", idle="sentry",
    ),
    "lady": dict(
        kind="humanoid", height=34.5, width=0.90, head_r=4.9, dress=True, skirt_w=1.16,
        skin="skin_pale", hair="hair_blonde", bun=True,
        tunic="cloth_purple", robe_trim="silver", scarf="cloth_cream", idle="priest",
    ),
    "noble": dict(
        kind="humanoid", height=35.0, width=0.92, head_r=4.9, dress=True, skirt_w=1.14,
        skin="skin_pale", hair="hair_dark", bun=True,
        tunic="cloth_burg", robe_trim="gold", cloak="cloth_char", idle="priest",
    ),
    "porter": dict(
        kind="humanoid", height=37.0, width=1.18, head_r=5.1,
        skin="skin_tan", hair="hair_dark", tunic="cloth_cream", sleeve="skin_tan",
        pants="cloth_navy", boots="leather_dk", hat="kerchief", hat_mat="cloth_navy",
        carry_crate=True, idle="crate_shift", stride=3.2,
    ),
    "ranger": dict(
        kind="humanoid", height=36.5, width=0.98, head_r=5.0,
        skin="skin_tan", hair="hair_brown", tunic="cloth_forest", vest="leather",
        cloak="cloth_olive", quiver=True, pants="leather_dk", boots="leather",
        hat="hood", hood_mat="cloth_forest", prop_r="dagger", idle="rogue",
    ),
    "shopper": dict(
        kind="humanoid", height=34.0, width=0.92, head_r=4.9, dress=True,
        skin="skin_warm", hair="hair_brown", tunic="cloth_cream", apron="cloth_green",
        hat="kerchief", hat_mat="cloth_terra", prop_r="basket", idle="breath",
    ),
    "walker": dict(
        kind="humanoid", height=36.0, width=1.02, head_r=5.1,
        skin="skin_warm", hair="hair_brown", tunic="cloth_blue", vest="leather",
        pants="cloth_char", boots="leather_dk", idle="breath",
    ),
    "girl": dict(
        kind="humanoid", height=33.0, width=0.88, head_r=4.9, dress=True,
        skin="skin_warm", hair="hair_auburn", long_hair=True,
        tunic="cloth_ochre", apron="cloth_cream", prop_r="basket", idle="breath",
    ),
    "smith": dict(
        kind="humanoid", height=38.0, width=1.20, head_r=5.2,
        skin="skin_tan", hair="hair_dark", tunic="cloth_grey", sleeve="skin_tan",
        apron="leather_dk", pants="cloth_char", boots="leather_dk",
        prop_r="smith_hammer", idle="smith",
    ),
    "farmer": dict(
        kind="humanoid", height=36.5, width=1.08, head_r=5.1,
        skin="skin_tan", hair="hair_brown", tunic="cloth_sand", vest="cloth_olive",
        pants="leather", boots="leather_dk", hat="straw_hat", prop_r="hoe", idle="breath",
    ),

    # --- 6. QUÁI VẬT ĐỘC BẢN ---
    "thrall": dict(
        kind="humanoid", height=31.5, width=1.18, head_r=4.8, hunch=3.4, feral_arms=True, ragged=True,
        skin="skin_ash", tunic="obsidian", cloak="skin_ash", pants="skin_ash", boots="obsidian",
        chest_cracks="glow_ember", hat="ash_horns", belt=None,
        eye_color=(255, 130, 45), eye_glow=True, idle="thrall_twitch", stride=4.0,
    ),
    "iron_guard": dict(
        kind="humanoid", height=45.5, width=1.42, head_r=5.6, leg_frac=0.30, torso_frac=0.38,
        skin="obsidian", tunic="obsidian", armor="iron_dark", pauldron="iron_dark", big_pauldrons=True,
        pants="obsidian", boots="iron_dark", belt="iron_dark", buckle="glow_ember", cloak="obsidian", ragged=True,
        chest_cracks="glow_ember", hat="demon_helm",
        eye_color=(255, 65, 50), eye_glow=True,
        prop_l="shield_tower", prop_r="cleaver", idle="brute_guard", stride=3.4,
    ),
    "ghost": dict(
        kind="humanoid", height=33.0, width=1.04, head_r=5.0, hover=3.0, ghost_tail=True, ragged=True,
        faceless=True, tunic="cloth_purple", cloak="obsidian", hat="hood", hood_mat="obsidian",
        chest_cracks="glow_violet", eye_color=(190, 225, 255), eye_glow=True,
        void_orbs=True, idle="ghost_hover",
    ),
    "wolf": dict(
        kind="quadruped", body_l=14.0, body_r=4.5, leg_h=8.5, head_r=4.0,
        fur="fur_gold", mane="glow_gold", belly="fur_cream", ear="fur_brown",
        has_mane=True, tail_up=3.2, tail_len=8.5, snout=3.0,
        eye_color=(255, 210, 75), eye_glow=True,
    ),
    "slime": dict(kind="slime"),
    "coral": dict(kind="coral"),

    # --- 7. THÚ & CHIM ---
    "cat": dict(
        kind="quadruped", body_l=8.5, body_r=2.8, leg_h=4.6, head_r=2.8,
        fur="fur_ginger", mane="fur_ginger", belly="fur_cream", ear="fur_ginger",
        tail_up=6.2, tail_len=6.5, tail_tip_r=0.85, snout=1.2, wag_fast=True,
    ),
    "dog1": dict(
        kind="quadruped", body_l=10.5, body_r=3.6, leg_h=6.2, head_r=3.3,
        fur="fur_gold", mane="fur_gold", belly="fur_cream", ear="fur_brown",
        floppy_ears=True, tail_up=4.8, tail_len=5.5, snout=2.0, wag_fast=True,
    ),
    "dog2": dict(
        kind="quadruped", body_l=13.0, body_r=4.3, leg_h=7.6, head_r=3.8,
        fur="fur_brown", mane="fur_brown", belly="fur_gold", ear="fur_black",
        floppy_ears=True, tail_up=4.2, tail_len=6.2, snout=2.5,
    ),
    "dog3": dict(
        kind="quadruped", body_l=11.0, body_r=3.8, leg_h=6.6, head_r=3.4,
        fur="fur_grey", mane="fur_white", belly="fur_white", ear="fur_black",
        tail_up=5.4, tail_len=5.8, snout=2.1, wag_fast=True,
    ),
    "gull1": dict(kind="bird", scale=1.05, body="fur_white", wing="fur_grey", beak="beak_gold", gull=True),
    "gull2": dict(kind="bird", scale=1.00, body="fur_white", wing="cloth_char", beak="beak_gold", gull=True),
    "chick_w": dict(kind="bird", scale=0.85, body="fur_white", wing="cloth_cream", beak="beak_gold", comb=True),
    "chick_w2": dict(kind="bird", scale=0.82, body="cloth_cream", wing="fur_cream", beak="beak_gold", comb=True),
    "chick_y": dict(kind="bird", scale=0.66, body="glow_gold", wing="fur_gold", beak="beak_gold", comb=False),
    "chick_b": dict(kind="bird", scale=0.92, body="fur_ginger", wing="fur_brown", beak="beak_gold", comb=True),
}


def render_frame(spec: dict, yaw_deg: float, phase: float, moving: bool) -> Image.Image:
    k = spec["kind"]
    if k == "humanoid":
        return render_humanoid(spec, yaw_deg, phase, moving)
    if k == "quadruped":
        return render_quadruped(spec, yaw_deg, phase, moving)
    if k == "bird":
        return render_bird(spec, yaw_deg, phase, moving)
    if k == "slime":
        return render_slime(spec, yaw_deg, phase, moving)
    if k == "coral":
        return render_coral(spec, yaw_deg, phase, moving)
    raise ValueError(k)


def build_sheet(cid: str) -> str:
    if cid == "kael":
        raise ValueError("Khong sua sprite cua main Kael!")
    spec = ROSTER[cid]
    sheet = Image.new("RGBA", (COLS * FW, ROWS * FH), (0, 0, 0, 0))
    for d_idx, yaw in enumerate(DIR_YAWS):
        for col in range(COLS):
            phase = (col / float(COLS)) * 2.0 * math.pi
            im_idle = render_frame(spec, yaw, phase, False)
            im_walk = render_frame(spec, yaw, phase, True)
            sheet.alpha_composite(im_idle, (col * FW, d_idx * FH))
            sheet.alpha_composite(im_walk, (col * FW, (8 + d_idx) * FH))
    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, f"{cid}.png")
    sheet.save(out_path, optimize=True)
    return out_path


def _worker(cid: str):
    p = build_sheet(cid)
    return cid, os.path.getsize(p)


if __name__ == "__main__":
    from concurrent.futures import ProcessPoolExecutor
    targets = [t for t in (sys.argv[1:] if len(sys.argv) > 1 else list(ROSTER.keys())) if t != "kael"]
    if len(targets) <= 2:
        for cid in targets:
            _, sz = _worker(cid)
            print(f"[anim8] {cid:12s} -> {sz/1024:.1f} KB")
    else:
        with ProcessPoolExecutor() as ex:
            for cid, sz in ex.map(_worker, targets):
                print(f"[anim8] {cid:12s} -> {sz/1024:.1f} KB", flush=True)
