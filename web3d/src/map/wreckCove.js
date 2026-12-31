// Bãi Xác Tàu lúc đầu nằm tận bờ nam xa, cách xưởng tàu gần một cây số và sau một chốt còn khoá, trong khi việc lấy pháo lại thuộc Chương 2.
// Bản đồ nào còn giữ bãi ở chỗ cũ thì bê cả đồ lẫn quân canh sang chỗ mới (realm.js); món nào người chơi đã dời trong F2 thì để yên.
import { LAIRS } from './realm.js';

/** Chỗ cũ. */
export const OLD = { x: 750, z: 104 };
/** Cây thông của bản đồ gốc mọc ngay giữa bãi mới. */
const PINE = '|-158.2|0|21.5|1';
const LITTER = /^spr:env\/(rock2?|stone|log|crates)\.png$/, r3 = (v) => Math.round(v * 1000) / 1000;

export function settleCove(d) {
  const l = LAIRS.find((q) => q.id === 'xac_tau'), from = (o) => [o.x - OLD.x, o.z - OLD.z], to = (o, [x, z]) => ({ ...o, x: r3(l.x + x), z: r3(l.z + z) });
  const thing = (o) => {
    const [u, v] = from(o), p = l.put.find(([id, x, z]) => o.p === `xây:${id}` && Math.hypot(u - x, v - z) < 3.5);
    return p ? to(o, [p[1], p[2]]) : LITTER.test(o.p) && Math.hypot(u, v) < 14 && v > -7.5 ? to(o, [u, v]) : o;
  };
  return { ...d, cove: 1, removed: [...new Set([...(d.removed ?? []), PINE])], objects: (d.objects ?? []).map(thing), spawns: (d.spawns ?? []).map((o) => (o.l === l.id && Math.hypot(...from(o)) < 40 ? to(o, from(o)) : o)) };
}
