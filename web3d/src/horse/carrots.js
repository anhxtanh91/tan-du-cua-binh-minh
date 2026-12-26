// Cà rốt dại mọc rải rác ngoài đồng và cà rốt sót quanh các ruộng rau: tới gần, F để nhổ. Mỗi cây mỗi ngày mọc lại một lần.
import * as THREE from 'three';
import { GS } from '../ch1/gameState.js';
import { SheetSprite } from '../engine/sprite.js';
import { dist } from '../map/actor.js';
import { within } from '../map/towns.js';
import { byStable, inYard } from './data.js';
import { addFeed, feed, g, s } from './store.js';

const CELL = 44, SEE = 46, ODDS = 0.4;
const rnd = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c + 11, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ART = ['....g...g.......', '.g..gG..gG..g...', '.gG..gG.gG.gG...', '..gG.gGgG.gGd...', '...gGgGgGgGd....', '....gGgGgGd.....', '.....gGGGd......', '......GGd.......', '....kooookk.....', '...koOOOoodk....', '...koOoooodk....', '..bbkooooddkbb..', '.bBBBkbbbkBBBBb.', '..bbbbBBBbbbb...'];
const INK = { g: '#9ed05a', G: '#5f9c3a', d: '#38652a', k: '#5a2a1a', o: '#ee8430', O: '#ffb860', b: '#6b4a30', B: '#8a6340' };
let art = null;
function picture() {
  if (art) return art;
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  ART.forEach((row, j) => [...row].forEach((p, i) => { if (p !== '.') { x.fillStyle = p === 'd' && j > 8 ? '#b4501e' : INK[p]; x.fillRect(i, j + 2, 1, 1); } }));
  art = new THREE.CanvasTexture(c); art.colorSpace = THREE.SRGBColorSpace; art.magFilter = art.minFilter = THREE.NearestFilter; art.generateMipmaps = false;
  return art;
}

export class Carrots {
  constructor(H) { this.H = H; this.live = new Map(); this.t = 0; }
  get dug() { const d = g('dug', null); return d?.day === GS.day ? d.list : []; }
  /** Chỗ này trồng được không: đất bằng, không phải thành phố, chuồng, trường đua, mặt đường. */
  soil(x, z) {
    const { map } = this.H.ch;
    if (map.towns.some((t) => within(t, x, z)) || byStable(x, z, 2) || inYard(x, z, 3) || map.terrain.get(Math.round(x * 2), Math.round(z * 2))?.p?.[1] > 0.2) return null;
    return this.H.stand(x, z, 0.2, 2);
  }
  /** Các cây trong tầm nhìn: [khoá, x, z]. */
  spots(p) {
    const out = [], r = Math.ceil(SEE / CELL), I = Math.floor(p.x / CELL), J = Math.floor(p.z / CELL);
    for (let i = I - r; i <= I + r; i++) for (let j = J - r; j <= J + r; j++) if (rnd(i, j, 0) < ODDS) { const x = (i + 0.15 + rnd(i, j, 1) * 0.7) * CELL, z = (j + 0.15 + rnd(i, j, 2) * 0.7) * CELL; for (let k = 0; k < 1 + Math.floor(rnd(i, j, 3) * 3); k++) out.push([`${i},${j},${k}`, x + k * 1.1 - 0.6, z + ((k * 7) % 3) * 0.5]); }
    for (const o of this.H.ch.map.objects) if (o.p.startsWith('xây:ruộng rau') && dist(o, p) < SEE) { const w = o.p.endsWith('rộng') ? 5 : 2.2, d = o.p.endsWith('rộng') ? 5.1 : 2.4; for (const e of [-1, 1]) out.push([`r${Math.round(o.x)},${Math.round(o.z)},${e}`, o.x + e * w * 0.6, o.z + d]); }
    return out.filter(([, x, z]) => Math.hypot(x - p.x, z - p.z) < SEE);
  }
  update(dt, pos, offer) {
    if ((this.t -= dt) < 0) {
      this.t = 0.8;
      const { dug } = this, want = new Map(this.spots(pos).filter(([k]) => !dug.includes(k)).map((q) => [q[0], q]));
      for (const [k, q] of this.live) if (!want.has(k)) { q.spr?.root.removeFromParent(); this.live.delete(k); }
      for (const [k, [, x, z]] of want) if (!this.live.has(k)) {
        const y = this.soil(x, z), q = { k, x, z, y };
        if (y !== null) { q.spr = new SheetSprite(picture(), { px: 0.044, offsetY: 6, shadow: true }); q.spr.root.position.set(x, y, z); this.H.root.add(q.spr.root); }
        this.live.set(k, q);
      }
    }
    if (!this.H.riding.on) for (const q of this.live.values()) if (q.spr) offer(q, 'Nhổ cà rốt', () => this.pull(q), 1.5, 1);
  }
  pull(q) {
    const { h } = this.H;
    q.spr.root.removeFromParent(); this.live.delete(q.k); s('dug', { day: GS.day, list: [...this.dug, q.k] }); addFeed('carrot', 1);
    h._play_sfx('clang', -14, 1.9); for (let i = 0; i < 7; i++) this.H.dust.puff(q.x, q.y, q.z, 0, 0, 0.8);
    h._toast(`Nhổ được một củ cà rốt. Trong túi có ${feed('carrot')}.`);
  }
  clear() { for (const q of this.live.values()) q.spr?.root.removeFromParent(); this.live.clear(); this.t = 0; }
}
