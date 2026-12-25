// Bản nháp lưu hồi bản đồ còn rộng 6,4 km (`big: 1`): cắt về khung bây giờ, thành phố và mọi thứ người chơi đặt giữ nguyên chỗ.
// Hình thế theo nét người chơi vẽ: núi mới (ranges.js), cảng Aethelport đứng khớp vào bờ biển tây mới, Aurelia nhích lên bắc. Đường thì người chơi tự nối bằng F2.
import { COAST, LAND, SHORE } from './frontier.js';
import { inPhotonic, ranges } from './ranges.js';
import { CELL, key } from './terrain.js';
import { TOWNS, dig, fitTowns, within } from './towns.js';

const WAS = { shore: -3344, foot: -2900, aurelia: [949, -268] };
export const wide = (d) => d.big === 1;
export function shrink(d) {
  const inside = (o) => o.x > LAND.x0 && o.x < LAND.x1 && o.z > LAND.z0 && o.z < LAND.z1, at = (id) => ({ ...TOWNS.find((t) => t.id === id) });
  const towns = (d.towns ?? []).map((t) => (t.id === 'aethelport' || (t.id === 'aurelia' && Math.hypot(t.x - WAS.aurelia[0], t.z - WAS.aurelia[1]) < 30) ? at(t.id) : { ...t, x: Math.min(LAND.x1 - 300, t.x) }));
  const near = (id) => (towns.find((t) => t.id === id)?.z ?? -1e4) > -1000;
  // Thành phố đã kéo về nam: những đoạn đường do máy tự nối hồi trước không dẫn tới đâu nữa
  const lost = near('dawnlight') && near('sylvalen') ? (x, z) => z < -780 || (x > 486 && (z < -200 || x > 700)) || (x < -130 && z < -450) : () => false;
  const v = new Map(), a = d.terrain?.a ?? [];
  for (let i = 0; i + 5 < a.length; i += 6) {
    const x = a[i] * CELL, z = a[i + 1] * CELL, e = a.slice(i, i + 6);
    // quanh cảng là bờ biển mới, vũng nước tô dở quanh chỗ cũ bỏ đi. Sông bắt nguồn từ chân núi Photonic
    if (z < LAND.z0 || x > 2200) continue;
    if (z < -1000 && inPhotonic(x, z) > 40) continue;
    if (e[4] < 0 && !e[2] && Math.floor(e[5] / 32) % 32 && lost(x, z)) { if (x > -188) continue; e[5] = 0; }
    v.set(key(e[0], e[1]), e);
  }
  // chỗ đã lấp biển thành đất mà bờ cũ còn kẹt bên trong thành vệt nước: lấp nốt
  const land = (ix, iz) => { const e = v.get(key(ix, iz)); return e && e[4] < 0; }, B = COAST / CELL;
  for (let iz = LAND.z0 / CELL; iz * CELL < LAND.z1; iz++) if (land(B - 10, iz) && land(B - 14, iz)) for (let ix = B - 13; ix < B + 24; ix++) { const e = v.get(key(ix, iz)); if (ix <= B) { if (!e || e[4] >= 0 || !e[5]) v.set(key(ix, iz), [ix, iz, 0, 0, -1, 0]); } else if (e?.[4] >= 999) v.delete(key(ix, iz)); }
  // sông phía bắc làng từng bị thành phố kéo ngang qua xoá mất một khúc: đào lại
  const T = towns; dig(v, (x, z) => z < -20 && z > -400 && !T.some((t) => within(t, x, z)));
  const rim = [], was = []; for (let i = 0, r = d.terrain?.rim ?? []; i < r.length; i += 2) for (let n = 0; n < r[i]; n++) was.push(r[i + 1]);
  for (let z = SHORE[0]; z <= SHORE[1]; z += CELL) { const q = was[(z - WAS.shore) / CELL] ?? -1; if (rim.length && rim.at(-1) === q) rim[rim.length - 2]++; else rim.push(1, q); }
  const river = []; for (const [ix, iz, , , w] of v.values()) if (w >= 0 && w < 999 && iz * CELL < -1000 && iz % 16 === 0 && ix % 4 === 0) river.push([ix * CELL, iz * CELL]);
  const peaks = [], p = d.peaks ?? [];
  for (let i = 0; i + 5 <= p.length; i += 5) if (p[i + 1] > WAS.foot) peaks.push(...p.slice(i, i + 5));
  const out = {
    ...d, big: 2, towns, peaks: [...peaks, ...ranges(river)], terrain: { ...d.terrain, rim, a: [...v.values()].flat() },
    objects: (d.objects ?? []).filter((o) => inside(o) && !(o.p === 'xây:cầu đá 7' && lost(o.x, o.z))), spawns: (d.spawns ?? []).filter(inside),
  };
  return fitTowns(out, towns.filter((t) => t.id === 'aurelia'));
}
