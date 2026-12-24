// Cọ vẽ cây của chế độ xây dựng: kéo chuột để rải cây theo mật độ, hoặc xoá cây trong vòng cọ (cả cây có sẵn).
import * as THREE from 'three';
import { CATALOG } from './catalog.js';

const PLANTS = CATALOG.find(([n]) => n === 'Cây')[1];
const IDS = new Set(PLANTS.map(([, id]) => id));
const SMALL = /bush|fern|grass|flower|mushroom|thorns/;
const CELL = 3;
/** Loại cây của vật (đặt thêm hoặc có sẵn), null nếu không phải cây. */
const kindOf = (id) => (IDS.has(id) ? id : null);
/** Khoảng cách tới cây bên cạnh so với cây to. */
const room = (id) => (SMALL.test(id) ? 0.42 : 1);

const HARD = new Set([1, 2, 4, 5]);      // đường, đá lát, đá núi, sỏi: không rải cây lên
export class TreeBrush {
  constructor(ed) {
    this.ed = ed;
    this.mode = 'plant';
    this.kinds = new Set(PLANTS.slice(0, 4).map(([, id]) => id));
    this.thick = 5;
    this.size = 5;
  }
  tab(b) {
    const { ed } = this, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    b.appendChild(el('h4', '', 'Cọ cây'));
    const row = el('div', 'row'), modes = [['plant', 'Rải cây'], ['clear', 'Xoá cây']].map(([id, t]) => { const x = el('button', '', t); x.onclick = () => { this.mode = id; paint(); x.blur(); }; row.appendChild(x); return [id, x]; });
    b.appendChild(row);
    this.sizeUi = ed.slider(b, 'Cỡ cọ', 1, 30, 0.5, () => this.size, (v) => { this.size = v; }, ' m');
    ed.slider(b, 'Độ dày', 1, 10, 1, () => this.thick, (v) => { this.thick = v; });
    b.appendChild(el('h4', '', 'Loại cây (chọn được nhiều loại)'));
    const g = el('div', 'grid'), cards = [], jobs = [];
    for (const [name, id] of PLANTS) {
      const c = el('div', 'card'), im = el('img');
      im.alt = '';
      c.append(im, name);
      c.onclick = () => { if (!this.kinds.delete(id)) this.kinds.add(id); this.mode = 'plant'; paint(); };
      cards.push([id, c]); g.appendChild(c);
      jobs.push(() => { const url = ed.thumbUrl(id); if (url) im.src = url; else c.remove(); });
    }
    b.appendChild(g);
    b.appendChild(el('div', 'note', 'Tô lại chỗ cũ không làm cây chồng lên nhau. Muốn rừng dày hơn thì kéo "Độ dày" lên rồi tô tiếp. Cọ tự chừa mặt nước, vách đứng, đường đã tô và nhà cửa. "Xoá cây" xoá mọi cây cỏ trong vòng cọ, kể cả cây có sẵn.'));
    const paint = () => { for (const [id, x] of modes) x.classList.toggle('on', id === this.mode); for (const [id, c] of cards) c.classList.toggle('on', this.mode === 'plant' && this.kinds.has(id)); };
    paint();
    const step = () => { for (let i = 0; i < 3 && jobs.length; i++) jobs.shift()(); if (jobs.length && ed.tab === 'trees' && ed.on) setTimeout(step, 0); };
    step();
  }

  // ------------------------------------------------------------ một nét cọ
  start(g) {
    const { ed } = this, m = ed.map;
    if (this.mode === 'plant' && !this.kinds.size) { ed.say('Hãy chọn ít nhất một loại cây'); return; }
    ed.drag = { k: 'trees', h: g.y, last: g.clone(), added: [], removed: [], erased: [], near: new Map() };
    const put = (x, z, id) => this.mark(x, z, room(id));
    for (const o of m.objects) if (kindOf(o.p)) put(o.x, o.z, o.p);
    for (const e of m.prefabs.ents.values()) { const id = e.sprite && kindOf('spr:' + e.sprite.tex); if (id && !m.prefabs.gone(e)) put(e.at.x, e.at.z, id); }
    this.stroke(g);
  }
  mark(x, z, r) { const n = this.ed.drag.near, k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!n.has(k)) n.set(k, []); n.get(k).push([x, z, r]); }
  /** Có cây nào gần (x, z) hơn khoảng cách cho phép không. */
  crowded(x, z, r, gap) {
    const n = this.ed.drag.near, w = Math.ceil(gap / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) for (const [a, b, q] of n.get(`${cx + i},${cz + j}`) ?? []) if (Math.hypot(a - x, b - z) < (gap * (r + q)) / 2) return true;
    return false;
  }
  stroke(g) {
    const d = this.ed.drag, n = Math.min(24, Math.ceil(d.last.distanceTo(g) / Math.max(0.5, this.size * 0.4))) || 1, from = d.last;
    d.last = g.clone();
    for (let q = 1; q <= n; q++) {
      const x = from.x + ((g.x - from.x) * q) / n, z = from.z + ((g.z - from.z) * q) / n;
      if (this.mode === 'plant') this.plant(x, z, g.y); else this.clear(x, z);
    }
  }
  plant(X, Z, y) {
    const { ed } = this, d = ed.drag, m = ed.map, ids = [...this.kinds], gap = 5.5 / Math.sqrt(this.thick), R = this.size;
    const tries = Math.min(160, Math.ceil(((R * R * 3.2) / (gap * gap)) * 1.5) + 2);
    for (let i = 0; i < tries; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, id = ids[Math.floor(Math.random() * ids.length)];
      if (this.crowded(x, z, room(id), gap)) continue;
      const at = this.spot(x, z, y);
      if (at === null) continue;
      const o = m.add({ p: id, x, z, g: at, dy: 0, r: Math.random() < 0.5 ? 0 : 15, s: Math.round((0.8 + Math.random() * 0.45) * 100) / 100 });
      if (o) { d.added.push(o); this.mark(x, z, room(id)); }
    }
  }
  /** Độ cao đất gốc nếu trồng được ở (x, z): không phải nước, vách đứng, đường đã tô hay chỗ có nhà. Không được thì null. */
  spot(x, z, y) {
    const { ed } = this, m = ed.map, P = m.physics, T = m.terrain, s = T.sample(x, z), g = s?.b ?? T.land(x, z, y + 0.6);
    if (g === null || g === undefined || s?.wet || s?.slope > 0.9) return null;
    if (T.raw(x, z, 60).w !== null && !(s && !s.wet)) return null;
    const c = T.v.get(ed.cornerKey(x, z));
    if (c?.p.some((v, i) => v > 0.4 && HARD.has(i))) return null;
    // khối nhà rỗng ruột: nhìn từ trên xuống mà có mái, có vật cao thì bỏ qua
    const top = s?.y ?? g, ray = m.ray;
    ray.origin.set(x, top + 30, z); ray.direction.copy(m.down);
    if (Math.max(m.placedTop(x, z, top + 30) ?? -1e3, P.bvh.raycastFirst(ray, THREE.DoubleSide)?.point.y ?? -1e3) > top + 0.5) return null;
    this.ball ??= new THREE.Sphere(new THREE.Vector3(), 0.45);
    this.ball.center.set(x, (s?.y ?? g) + 0.9, z);
    return P.touches(this.ball) ? null : g;
  }
  clear(X, Z) {
    const { ed } = this, d = ed.drag, m = ed.map, R = this.size;
    for (const o of [...m.objects]) if (kindOf(o.p) && Math.hypot(o.x - X, o.z - Z) < R) { m.remove(o); d.removed.push(o); }
    for (const e of m.prefabs.ents.values()) if (e.sprite && kindOf('spr:' + e.sprite.tex) && Math.hypot(e.at.x - X, e.at.z - Z) < R && !m.prefabs.gone(e)) { m.erase(e.ref); d.erased.push(e.ref); }
  }
  /** Kết thúc nét: cả nét là một bước hoàn tác. */
  end(d) {
    const { ed } = this, m = ed.map, { added, removed, erased } = d;
    if (!added.length && !removed.length && !erased.length) return;
    const back = (list) => { for (const o of list) { m.objects.push(o); m.group.add(o.obj); m.place(o); } }, take = (list) => { const s = new Set(list); for (const o of list) m.group.remove(o.obj); m.objects = m.objects.filter((o) => !s.has(o)); };
    ed.run({
      do: () => { take(removed); back(added); for (const r of erased) m.erase(r); m.rebuild(); },
      undo: () => { take(added); back(removed); for (const r of erased) m.restore(r); if (erased.length) m.settle(); m.rebuild(); },
    }, true);
    m.rebuild();
  }
}
