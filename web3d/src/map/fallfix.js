// Thác nước không còn khớp địa hình (đồi đắp đè lên, mực sông đổi): sửa một lần cho mỗi bản đồ lưu từ trước (chưa có khoá `falls`).
import { fallReach } from './falls.js';
import { TREE } from './prefabs.js';

const WOODS = { ref: 'woods|-64.6|-3.6|-44|7', x: -64.8, z: -46, w: 4.6 };       // thác có sẵn ở đầu suối trong rừng

/** Nước hai bên miệng thác o đã bằng nhau: thác đứng trơ giữa sông. */
function flat(map, o) {
  const a = (o.r * Math.PI) / 180, y = (t) => map.skyline(o.x + Math.sin(a) * t, o.z + Math.cos(a) * t);
  return Math.max(y(-2), y(-1), y(-0.4)) - y(fallReach(o.p) * o.s + 0.6) < 0.4;
}

/** Trả về true nếu có đổi gì. */
export function fixFalls(map) {
  const stray = map.objects.filter((o) => o.pre.fall && flat(map, o));
  for (const o of stray) map.remove(o);
  const { ref, x, z, w } = WOODS;
  if (map.removed.has(ref) || map.skyline(x, z + 2) < 2) return stray.length > 0;      // người chơi đã bỏ thác, hoặc không có đồi nào đè lên
  const f = map.fall(x, z, w);
  if (!f || !map.terrain.sample(f.x, f.z + fallReach(f.p) + 0.6)?.wet && map.terrain.raw(f.x, f.z + fallReach(f.p) + 0.6, 60).w === null) return stray.length > 0;
  map.erase(ref);
  map.add({ ...f, dy: 0, s: 1 });
  // bụi cỏ mọc giữa dòng thác
  const on = (px, pz) => Math.abs(px - f.x) < w / 2 + 0.5 && pz > f.z - 1.6 && pz < f.z + fallReach(f.p) + 0.5;
  for (const o of map.objects.filter((q) => q.pre.sprite && !TREE.test(q.pre.sprite.tex ?? '') && on(q.x, q.z))) map.remove(o);
  for (const e of [...map.prefabs.ents.values()]) if (e.sprite && !TREE.test(e.sprite.tex) && !map.removed.has(e.ref) && on(e.at.x, e.at.z)) map.erase(e.ref);
  return true;
}
