// Chỗ đứng khai trong mã (người, trùm, ngựa hoang, đồ nhiệm vụ, cướp biển) mà F2 dời được. Bản đồ chỉ ghi mỗi chỗ đã dời đi bao nhiêu mét (khoá JSON `spots`: {mã: [dx, dz]}),
// nên chỗ gốc trong mã đổi, hay thành phố bị dời, thì chỗ đã sửa vẫn đi theo.
// Mỗi hệ thống tự cộng độ dời lúc dùng (spot), và kể ra các chỗ của mình cho F2 (hàm spots() của nó, gom ở chapter1.js).
const moved = new Map(), ZERO = [0, 0];
/** Tăng mỗi khi có chỗ nào bị dời, để các hệ thống biết mà đặt lại. */
export const spots = { version: 0 };

export function loadSpots(d) { moved.clear(); for (const [k, v] of Object.entries(d ?? {})) if (Array.isArray(v) && v.every(Number.isFinite)) moved.set(k, [v[0], v[1]]); spots.version++; }
export const saveSpots = () => (moved.size ? { spots: Object.fromEntries(moved) } : {});
export const shiftOf = (id) => moved.get(id) ?? ZERO;
/** Chỗ (x, z) của mã id sau khi tính cả phần đã dời trong F2. */
export function spot(id, x, z) { const [a, b] = shiftOf(id); return { x: x + a, z: z + b }; }
/** Như spot, cho toạ độ biển (x đổi dấu so với bản đồ). */
export function seaSpot(id, x, z) { const [a, b] = shiftOf(id); return { x: x - a, z: z + b }; }
export function moveSpot(id, dx, dz) {
  const r = (v) => Math.round(v * 100) / 100;
  if (r(dx) || r(dz)) moved.set(id, [r(dx), r(dz)]); else moved.delete(id);
  spots.version++;
}
