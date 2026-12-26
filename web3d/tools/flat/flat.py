"""Chuyển hình nhân vật có sẵn sang nét pixel tay phẳng: gom màu cả tấm về ít tông, bỏ chuyển màu li ti, tương phản gắt, viền mảnh màu sẫm.
Bảng màu chung cho cả tấm nên các khung hình không nhấp nháy. Đọc hình gốc từ git (bản SRC), nên chạy lại bao nhiêu lần cũng ra như nhau."""
import io, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

SRC = '2ae3bd3'
ROOT = os.path.join(os.path.dirname(__file__), '../../public/assets')
SIDES = ((1, 0), (-1, 0), (0, 1), (0, -1))
LUM = np.array((.3, .59, .11), np.float32)


def source(path):
    data = subprocess.run(['git', 'show', f'{SRC}:web3d/public/assets/{path}'], cwd=ROOT, capture_output=True, check=True).stdout
    return np.array(Image.open(io.BytesIO(data)).convert('RGBA'))


def far(a, b):
    """Khoảng cách màu (bình phương) giữa mọi cặp a, b: sắc độ nặng hơn độ sáng, để màu áo không lẫn vào màu da."""
    a, b = ((np.c_[m @ LUM, m[:, 0] - m @ LUM, m[:, 2] - m @ LUM]) for m in (a.astype(np.float32), b.astype(np.float32)))
    return ((a[:, None] - b[None]) ** 2 * (1, 3, 3)).sum(2)


def shift(a, dy, dx, fill=0):
    """Dời ảnh (…, H, W) đi dy, dx; chỗ trống điền fill."""
    out = np.full_like(a, fill); h, w = a.shape[-2:]
    out[..., max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = a[..., max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def palette(px, n):
    """k-means trong không gian YUV; màu hiếm nhưng khác hẳn (mắt, đá quý) vẫn có ô riêng nhờ đếm theo căn bậc ba."""
    cols, num = np.unique(px // 6 * 6 + 3, axis=0, return_counts=True); w = np.cbrt(num.astype(np.float32)); c = cols.astype(np.float32)
    mid = [c[np.argmax(w)]]
    for _ in range(n - 1): mid.append(c[np.argmax(far(c, np.array(mid)).min(1) * w)])
    mid = np.array(mid)
    for _ in range(14):
        near = far(c, mid).argmin(1)
        for i in range(n):
            if (near == i).any(): mid[i] = np.average(c[near == i], axis=0, weights=w[near == i])
    return mid


def grade(mid, sat, lift):
    """Sáng tối gắt và rõ mảng hơn, nhưng vẫn gần màu gốc."""
    y = mid @ LUM; lo, hi = np.percentile(y, 4), np.percentile(y, 97); t = np.clip((y - lo) / max(hi - lo, 1), 0, 1)
    s = t * t * (3 - 2 * t); want = lift * (40 + 172 * (0.2 * s + 0.8 * t)); want = 0.35 * want + 0.62 * y
    out = (mid + (y[:, None] - mid) * (1 - sat)) * (want / np.maximum(y, 1))[:, None]
    out = np.clip(out, 0, 255)
    return out.astype(np.uint8)


def flat(im, cell, n=22, sat=1.0, lift=1.0, mid=None):
    """im: ảnh RGBA (H, W, 4); cell: (cao, rộng) một ô. Trả ảnh cùng cỡ."""
    H, W = im.shape[:2]; ch, cw = cell; solid = im[..., 3] > 110
    if not solid.any(): return im
    if mid is None: mid = palette(im[solid][:, :3], n)
    col = grade(mid, sat, lift)
    lab = np.full((H, W), -1, np.int16); flatpx = im[solid][:, :3].astype(np.float32)
    lab[solid] = np.concatenate([far(p, mid).argmin(1) for p in np.array_split(flatpx, len(flatpx) // 60000 + 1)])
    lab = lab.reshape(H // ch, ch, W // cw, cw).swapaxes(1, 2); gap = np.sqrt(far(mid, mid))
    # điểm lẻ gần màu hàng xóm thì nhập vào mảng đông nhất quanh nó; điểm khác hẳn (mắt, nút áo) giữ nguyên
    for _ in range(2):
        votes = np.stack([sum((shift(lab, dy, dx, -1) == i).astype(np.int8) * (2 if dy * dx == 0 else 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx) for i in range(len(mid))])
        best = votes.argmax(0); own = np.take_along_axis(votes, np.maximum(lab, 0)[None], 0)[0]
        lab = np.where((lab >= 0) & (own <= 2) & (votes.max(0) >= 5) & (gap[np.maximum(lab, 0), best] < 62), best, lab).astype(np.int16)
    full = lab >= 0; out = np.zeros((*lab.shape, 4), np.uint8); out[..., :3] = col[np.maximum(lab, 0)]; out[..., 3] = full * 255
    # viền một điểm, nằm trong hình, lấy màu sẫm của chính chỗ đó chứ không đen tuyền
    edge = full & ~np.logical_and.reduce([shift(full, *d, False) for d in SIDES]); y = out[..., :3] @ LUM; k = np.minimum(1, 46 / np.maximum(y, 1)); out[edge, :3] = (out[edge][:, :3] * k[edge][:, None]).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    return out.swapaxes(1, 2).reshape(H, W, 4)


def save(path, im): Image.fromarray(im).save(os.path.join(ROOT, path), optimize=True)


def one(path):
    """Tấm anim8: 12 cột ô vuông. Hình thú rời: cả tấm là một ô."""
    im = source(path); c = im.shape[1] // 12; mid = None
    if 'kael' in path: base = source('anim8/kael.png'); mid = palette(base[base[..., 3] > 110][:, :3], 22)      # mọi tờ của Kael chung một bảng màu, vung kiếm không đổi màu
    save(path, flat(im, (c, c) if path.startswith('anim8/') else (128, 128) if 'hd2d/kael' in path and c > 60 else (64, 64) if '_combat' in path else im.shape[:2], mid=mid)); return path


def group(paths):
    """Các khung rời của một nhân vật: chung bảng màu nên ghép lại rồi mới gom màu."""
    ims = [source(p) for p in paths]; h, w = ims[0].shape[:2]; out = flat(np.concatenate(ims, 1), (h, w))
    for i, p in enumerate(paths): save(p, out[:, i * w:(i + 1) * w])
    return paths[0]


def own():
    """Hình đã được vẽ lại hẳn ở tools/monsters (people, critters, bosses): không lấy hình gốc đè lên nữa."""
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../monsters'))
    import people, critters
    sheets = {*people.PEOPLE, *critters.ANIM8}; wild = {'deer', 'stag', 'rabbit'}; fights = {'hd2d/thrall_combat.png', 'hd2d/guard_combat.png'}
    return lambda n: n.startswith('anim8/') and os.path.basename(n)[:-4] in sheets or n.startswith('hd2d/animals/') and os.path.basename(n)[:-4] in wild or n in fights or n.startswith(('boss_hd/', 'boss_clara/'))


def jobs():
    """Mọi hình người, thú, trùm có từ trước; quái của tools/monsters vẽ riêng, ngựa tô màu trong game nên không đụng."""
    names = subprocess.run(['git', 'ls-tree', '-r', '--name-only', SRC, '.'], cwd=ROOT, capture_output=True, check=True, text=True).stdout.split()
    names = [n for n in names if n.endswith('.png')]; sets = {}; mobs = {'bat', 'boar', 'goblin', 'golem', 'harpy', 'ice_wisp', 'imp', 'lizard', 'mimic', 'minotaur', 'mushroom', 'necromancer', 'orc', 'scorpion', 'skeleton', 'spider', 'treant', 'troll'}
    single = [n for n in names if n.startswith('anim8/') and not (n.count('/') == 1 and any(n[6:-4] == m or n[6:-4].startswith((m + '_',)) for m in mobs)) or n.startswith('hd2d/animals/') and 'horse' not in n or n.startswith('hd2d/kael') or n.endswith('_combat.png')]
    drawn = own(); names = [n for n in names if not drawn(n)]; single = [n for n in single if not drawn(n)]
    for n in names:
        d, f = os.path.split(n)
        if d == 'allies': sets.setdefault(d + '/' + f.rsplit('_', 2)[0], []).append(n)
        elif d.startswith('boss_'): sets.setdefault(d, []).append(n)
    return single, list(sets.values())


if __name__ == '__main__':
    single, sets = jobs(); want = sys.argv[1:]
    if want: single, sets = [n for n in single if any(w in n for w in want)], [s for s in sets if any(w in s[0] for w in want)]
    with ProcessPoolExecutor(4) as pool:
        for p in [*pool.map(group, sets), *pool.map(one, single)]: print(p)
