// Ngựa sợ quái: quái càng đông, càng gần thì càng sợ, đi xa thì nguôi dần; thân với Kael thì sợ chậm hơn. Sợ quá thì hất Kael xuống, chạy mất.
import { horseSound } from '../engine/audio.js';
import { FEAR, nerve } from './data.js';
import { current } from './store.js';

export class Fear {
  constructor(H) { this.H = H; this.v = 0; this.id = null; this.near = 99; this.said = 0; this.fled = false; }
  /** Khoảng cách từ p tới từng con quái còn sống quanh đó: [mét, nặng vía]. */
  threats(p) {
    const { h, ch } = this.H, out = [], add = (g, w) => { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d < FEAR.reach) out.push([d, w]); };
    for (const { node: n } of h._side?._enemies ?? []) if (n && !n.dead && n.visible) add(n.global_position, n.scares ?? 1);
    for (const { foe } of ch.realm?.bosses?.list ?? []) if (foe && !foe.dead && foe.visible) add(foe.global_position, 2.5);
    for (const b of [h._lyra_boss, h._side?.boss]) if (b?.active && !b.dead) add(b.global_position, 2.5);
    if (h._cur_zone === 'woods') { const o = h.ZONE_OFFSETS.woods; for (const e of h._woods_enemies ?? []) if (!e.dead && !e.dying && e.node?.visible) add({ x: e.node.position.x + o.x, z: e.node.position.z + o.z }, 1); }
    return out;
  }
  /** Quái ở sát p: đang đánh nhau, không lên ngựa được. */
  fight(p) { return this.threats(p).some(([d]) => d < FEAR.fight); }
  get high() { return this.v > 0.55; }
  update(dt) {
    const { riding: R, race, taming } = this.H, rec = R.on ? R.rec : R.pet?.rec ?? current();
    if (!rec) { this.v = 0; return; }
    if (rec.id !== this.id) { this.id = rec.id; this.v = 0; this.fled = false; }
    const at = R.on ? R.pos : R.pet?.state === 'sợ' ? null : R.pet, l = at && !race && !taming ? this.threats(at) : [];
    this.near = l.reduce((m, [d]) => Math.min(m, d), 99);
    // từng con góp phần theo khoảng cách, cộng dồn cả đàn; chỉ còn quái ở xa thì phần nguôi thắng phần sợ
    const push = l.reduce((n, [d, w]) => n + w * (1 - d / FEAR.reach) ** 1.4, 0) * FEAR.up * nerve(rec), was = this.v;
    this.v = Math.max(0, Math.min(1, this.v + (push - (l.length ? FEAR.ease : FEAR.calm)) * dt));
    if (this.fled && this.v < FEAR.back) { this.fled = false; if (!R.on && !R.pet) this.H.hud.note(`${rec.name} đã hết sợ. Ấn R để gọi nó về.`, 4); }
    this.said -= dt;
    if (this.v > 0.55 && was <= 0.55 && this.said < 0) { this.said = 6; horseSound('neigh', 0.7, 1.15); this.H.hud.note(R.on ? `${rec.name} hoảng rồi! Tránh xa lũ quái ra!` : `${rec.name} đang hoảng vì lũ quái!`); }
    if (this.v >= 1 && at) { this.fled = true; R.bolt(l.length ? this.worst(at) : at); }
  }
  /** Hướng lũ quái đứng, tính từ p. */
  worst(p) {
    let best = null, m = 99; const { h, ch } = this.H, see = (g) => { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d < m) { m = d; best = { x: g.x, z: g.z }; } };
    for (const { node: n } of h._side?._enemies ?? []) if (n && !n.dead && n.visible) see(n.global_position);
    for (const { foe } of ch.realm?.bosses?.list ?? []) if (foe && !foe.dead) see(foe.global_position);
    return best ?? p;
  }
}
