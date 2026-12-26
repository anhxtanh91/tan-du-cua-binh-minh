// Nghĩa trang làng dời được trong F2, nên mọi thứ của nhiệm vụ gắn với nó phải đi theo: Lão Mort, chìa khoá hầm mộ, đường bóng người trùm áo.
// Ngôi mộ mới đắp là một vật riêng trên bản đồ (kéo, xoay, xoá được); Soren đào ở ngay cạnh nó.
import { Builders } from '../ch1/builders.js';
import { MainQuest } from '../ch1/mainQuest.js';

const YARD = 'village|22|0|43|61', GRAVE = 'xây:mộ mới', HOME = { x: 15, z: 43 };      // chỗ nghĩa trang đứng sẵn trong làng
const SLOT = { x: 1.85, z: 1.8 };                                                      // ô mộ còn trống trong rào, tính từ tâm nghĩa trang
const near = (o, x, z, r = 0, s = 1) => { const a = (r * Math.PI) / 180, c = Math.cos(a) * s, n = Math.sin(a) * s; return { x: o.x + x * c + z * n, z: o.z - x * n + z * c }; };
const yardOf = (objects) => objects.find((o) => o.p === YARD) ?? { ...HOME, r: 0, s: 1 };

/** Đặt ngôi mộ mới thành vật trên bản đồ, một lần cho mỗi bản đồ (khoá JSON `grave`). */
export function freshGrave(d) {
  const objects = d.objects ?? [], y = yardOf(objects), at = near(y, SLOT.x, SLOT.z, y.r, y.s);
  return objects.some((o) => o.p === GRAVE) ? d : { ...d, objects: [...objects, { p: GRAVE, ...at, g: 0, dy: 0, r: y.r ?? 0, s: 1 }] };
}

export class Graveyard {
  constructor(host, map) {
    this.map = map; this.wait = 0;
    const { village_side: side, village_main: main } = host._zone_refs, path = MainQuest.HOOD_PATH;
    side.fresh_grave.visible = false;
    this.soren = host._npc_dict('soren_grave').node;
    const pick = host._interactables.find((q) => q.id === 'mq_crypt_key');
    // [điểm phải dời, chỗ gốc]
    this.follow = [host._npc_dict('mort').node.position, main.key.position, pick?.pos, Builders.GRAVEYARD, ...path.slice(-3)].filter(Boolean).map((p) => [p, { x: p.x - HOME.x, z: p.z - HOME.z }]);
  }
  update(dt) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.5;
    const { objects } = this.map, y = yardOf(objects), g = objects.find((o) => o.p === GRAVE) ?? near(y, SLOT.x, SLOT.z, y.r, y.s), k = [y.x, y.z, y.r, y.s, g.x, g.z, g.r].join();
    if (k === this.was) return;
    this.was = k;
    for (const [p, o] of this.follow) Object.assign(p, near(y, o.x, o.z, y.r, y.s));
    Object.assign(this.soren.position, near(g, 1, 0, g.r));
  }
}
