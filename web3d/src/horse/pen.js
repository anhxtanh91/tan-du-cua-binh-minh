// Bãi quây của khu chuồng ngựa: ngựa Kael gửi ở chuồng và vài con ngựa nhà đi lại, gặm cỏ. Chỉ dựng khi Kael ở gần.
import { dist } from '../map/actor.js';
import { MAX_OWN, STABLES } from './data.js';
import { HorseSprite } from './sprite.js';
import { current, stable } from './store.js';

const NEAR = 66, FAR = 84, rnd = (a, b) => a + Math.random() * (b - a);

export class Pens {
  constructor(H) { this.H = H; this.at = null; this.list = []; }
  /** Khu chuồng Kael đang đứng gần, null nếu không có. */
  update(dt, pos) {
    const t = STABLES.find((q) => dist(q, pos) < (this.at === q ? FAR : NEAR)) ?? null;
    if (t !== this.at) { this.clear(); this.at = t; }
    if (!t) return;
    const kept = stable().filter((h) => h !== current()).slice(0, MAX_OWN), want = [...kept.map((h) => [h.id, h.coat]), ...t.own.slice(0, Math.max(0, 3 - kept.length)).map((c, i) => [`nhà ${i}`, c])];
    for (const q of this.list.filter((o) => !want.some(([id]) => id === o.id))) { q.spr.free(); this.list.splice(this.list.indexOf(q), 1); }
    const [x0, z0, x1, z1] = t.pen, spot = () => ({ x: rnd(x0 + 1.5, x1 - 1.5), z: rnd(z0 + 2, z1 - 0.9) });
    for (const [id, coat] of want) if (!this.list.some((o) => o.id === id)) this.list.push({ id, spr: new HorseSprite(this.H.root, coat), ...spot(), y: 0, t: rnd(0, 5), goal: null, way: 'graze' });
    for (const q of this.list) {
      if ((q.t -= dt) < 0) { q.goal = q.goal || Math.random() < 0.55 ? null : spot(); q.way = Math.random() < 0.7 ? 'graze' : 'stand'; q.t = rnd(3, 9); }
      const d = q.goal ? dist(q.goal, q) : 0;
      if (d > 0.1) { const k = Math.min(1, (1.1 * dt) / d), dx = q.goal.x - q.x, dz = q.goal.z - q.z; q.spr.face(dx, dz); q.x += dx * k; q.z += dz * k; q.spr.play('walk'); } else { q.goal = null; q.spr.play(q.way); }
      q.y = this.H.ground(q.x, q.z, q.y, 2) ?? q.y;
      q.spr.draw(dt, q.x, q.y, q.z);
    }
  }
  clear() { for (const q of this.list) q.spr.free(); this.list = []; this.at = null; }
}
