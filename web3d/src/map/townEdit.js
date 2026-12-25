// Phá nhóm một thành phố trong F2: từng căn nhà, cái cây, khúc tường chọn, dời, xoay, đổi cỡ, nhân đôi, xoá được.
// Mặt bằng gốc vẫn do makePlan của thành phố đó vẽ ra; ở đây chỉ ghi những món đã khác đi, vào khoá `edits` của nó trong JSON bản đồ:
//   {k: món nào (mẫu|x|z lúc gốc), x, z, r, s, dy}, xoá thì {k, off: 1}, bản nhân đôi thì thêm n: 1. Toạ độ tính theo tâm thành phố nên dời cả thành phố thì vẫn đúng.
import * as THREE from 'three';
import { height, open } from '../city/site.js';

const { cos, sin, hypot, round } = Math;
const deg = THREE.MathUtils.radToDeg, rad = THREE.MathUtils.degToRad;
const R = 8;                               // cạnh ô băm lúc tìm chủ của khối chắn, đèn
const r3 = (v) => round(v * 1000) / 1000;

export class Loose {
  /** side: -1 nếu thành phố đang lật trái phải so với bản đồ. */
  constructor(town, side) { this.t = town; this.side = side; this.changed = new Set(); this.copies = []; this.holders = new Map(); this.meshes = new Map(); }

  // ------------------------------------------------------------ món nào có gì đi kèm
  /** Lần đầu đụng tới: ghi chỗ gốc của mọi món, và chia khối chắn, đèn, nhà cho món nằm dưới nó. */
  index() {
    if (this.keys) return;
    const { batch, plan } = this.t, keys = this.keys = new Map(), cells = new Map(), all = [...batch.kinds.values()].flatMap((K) => K.items), by = new Map(all.map((it) => [it.src, it]));
    for (const it of all) {
      const base = `${it.id}|${it.x.toFixed(1)}|${it.z.toFixed(1)}`; let k = base;
      for (let n = 2; keys.has(k); n++) k = `${base}#${n}`;
      keys.set(k, it);
      it.rec = { k, x: it.x, z: it.z, y: it.y, ry: it.ry, s: it.s, kids: [], walls: [], lamps: [], over: by.get(it.src.on) ?? null };
      if (it.rec.over) continue;
      const c = `${Math.floor(it.x / R)},${Math.floor(it.z / R)}`;
      if (cells.has(c)) cells.get(c).push(it); else cells.set(c, [it]);
    }
    for (const it of all) it.rec.over?.rec.kids.push(it);
    for (const b of batch.blocks) { b.it.rec.block = b; b.base = { hw: b.hw, hd: b.hd, low: b.low, top: b.top }; }
    for (const h of plan.houses) { const it = by.get(h.it); if (it) { it.rec.house = h; h.it = it; } }
    for (const h of plan.marks) { const it = by.get(h.it); if (it) { it.rec.house = h; h.it = it; } }
    /** Món nhỏ gần nhất có chân đế (nới thêm pad) phủ lên điểm này. */
    const owner = (x, z, pad) => {
      let best = null, bd = 1e9;
      const ci = Math.floor(x / R), cj = Math.floor(z / R);
      for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) for (const it of cells.get(`${i},${j}`) ?? []) {
        const d = hypot(it.x - x, it.z - z);
        if (d >= bd || d > it.r + pad) continue;
        const { box } = it.K.mod, c = cos(it.ry), s = sin(it.ry), dx = x - it.x, dz = z - it.z, u = (dx * c - dz * s) / (it.s * it.sx), v = (dx * s + dz * c) / it.s, p = pad / it.s;
        if (u > box.min.x - p && u < box.max.x + p && v > box.min.z - p && v < box.max.z + p) { bd = d; best = it; }
      }
      return best;
    };
    for (const q of [...plan.solids]) {
      const long = q.r ? 0 : Math.max(q.hw, q.hd), it = owner(q.x, q.z, 0.3);
      if (long < 5 || (it && it.r > long * 0.6)) { if (it) it.rec.walls.push(q); continue; }
      // một khối dài chắn cho cả dãy tường: cắt ra từng khúc cho từng món, để xoá một nhịp tường là đi qua được
      const n = Math.ceil(long), w = q.hw >= q.hd, l = long / n;
      this.t.world.wall(q, false); plan.solids.splice(plan.solids.indexOf(q), 1);
      for (let i = 0; i < n; i++) {
        const o = -long + (2 * i + 1) * l, p = { ...q, x: q.x + (w ? q.c : q.s) * o, z: q.z + (w ? -q.s : q.c) * o, hw: w ? l : q.hw, hd: w ? q.hd : l };
        plan.solids.push(p); this.t.world.wall(p, true);
        owner(p.x, p.z, 0.3)?.rec.walls.push(p);
      }
    }
    plan.lamps.forEach((l, i) => { const it = owner(l[0], l[1], 1.6); if (it) it.rec.lamps.push({ i, at: [...l] }); });
    for (const it of all) it.rec.walls = it.rec.walls.map((q) => ({ q, at: { ...q } }));
  }

  // ------------------------------------------------------------ đặt chỗ
  /** Đứng ở v = {x, z, ry, s, dy, off} (toạ độ riêng của thành phố); mọi thứ đi kèm tính lại từ chỗ gốc nên gọi bao nhiêu lần cũng được. */
  move(it, v) {
    if (it.K.mod.face) v = { ...v, ry: it.rec.ry };      // cây là hình đứng quay về máy quay, không xoay
    const { t } = this, { world, batch } = t, o = it.rec, d = v.ry - o.ry, k = v.s / o.s, c = cos(d), s = sin(d), off = !!v.off, touched = [];
    const turn = (x, z) => [v.x + ((x - o.x) * c + (z - o.z) * s) * k, v.z + ((z - o.z) * c - (x - o.x) * s) * k];
    o.now = v;
    const y = height(v.x, v.z) + o.y - height(o.x, o.z) + v.dy;
    Object.assign(it, { x: v.x, z: v.z, y, ry: v.ry, s: v.s, off }); batch.stand(it);
    for (const q of o.kids) { const [x, z] = turn(q.rec.x, q.rec.z); Object.assign(q, { x, z, y: y + (q.rec.y - o.y) * k, ry: q.rec.ry + d, s: q.rec.s * k, off }); batch.stand(q); }
    for (const { q, at } of o.walls) {
      const rad = (w) => w.r ?? hypot(w.hw, w.hd);
      world.wall(q, false); touched.push([q.x, q.z, rad(q)]);
      [q.x, q.z] = turn(at.x, at.z);
      if (at.r) q.r = at.r * k; else Object.assign(q, { hw: at.hw * k, hd: at.hd * k, c: at.c * c - at.s * s, s: at.s * c + at.c * s });
      if (!off) { world.wall(q, true); touched.push([q.x, q.z, rad(q)]); }
    }
    for (const [x, z, w] of touched) world.around(x, z, w + 1);
    for (const { i, at } of o.lamps) { const l = t.plan.lamps[i], [x, z] = turn(at[0], at[1]); l[0] = off ? 1e5 : x; l[1] = z; l[2] = y + (at[2] - o.y) * k; t.glow?.(i); }
    const b = o.block, h = o.house;
    if (b) {
      const C = Math.abs(cos(d)), S = Math.abs(sin(d));
      Object.assign(b, { x: v.x, z: v.z, hw: (b.base.hw * C + b.base.hd * S) * k, hd: (b.base.hw * S + b.base.hd * C) * k, top: y + it.h, low: y + (b.base.low - o.y) * k, q: 0 }); batch.raise(b);
    }
    if (h) { h.x = v.x; h.z = v.z; h.ry = v.ry; h.front = v.z + h.d / 2; t.puff?.(); if (t.ch && t.doors) t.hang(); }
    t.seen = null;
  }
  /** Thêm một món y hệt món it. */
  twin(it, v) {
    const { batch, plan, world } = this.t, { rec: o } = it, K = it.K, { block, on, ...src } = it.src;
    const c = batch.add(it.id, o.x, o.z, { ...src, y: o.y, ry: o.ry, s: o.s, sx: it.sx, seed: it.seed });
    c.rec = { ...o, kids: [], lamps: [], house: null, block: null, copy: true, walls: o.walls.map(({ at }) => { const q = { ...at }; plan.solids.push(q); world.wall(q, true); return { q, at }; }) };
    batch.mesh(it.id, K);
    if (o.block) { const b = c.rec.block = { ...o.block, ...o.block.base, it: c, with: [], q: 0 }; batch.blocks.push(b); }
    this.copies.push(c);
    this.move(c, v);
    return c;
  }
  home(it) { const { x, z, ry, s } = it.rec; return { x, z, ry, s, dy: 0, off: !!it.rec.copy }; }
  /** Bản đồ vừa nạp: mọi món về đúng như danh sách edits. */
  apply(edits = []) {
    if (!edits.length && !this.changed.size) return;
    open(this.t.site); this.index();
    for (const it of this.changed) this.move(it, this.home(it));
    this.changed.clear();
    const spare = [...this.copies];
    for (const e of edits) {
      let it = this.keys.get(e.k);
      if (!it) continue;                   // mặt bằng gốc đã vẽ lại khác đi
      const v = e.off ? { ...this.home(it), off: true } : { x: e.x, z: e.z, ry: e.r, s: e.s, dy: e.dy ?? 0, off: false };
      if (e.n) { const i = spare.findIndex((c) => c.rec.k === e.k); if (i < 0) it = this.twin(it, v); else this.move(it = spare.splice(i, 1)[0], v); } else this.move(it, v);
      this.changed.add(it);
    }
    for (const [it, o] of this.holders) this.read(it, o);
  }
  /** Danh sách edits để ghi vào bản đồ. */
  save() {
    const l = [];
    for (const it of this.changed) {
      const { rec: o } = it, v = o.now, was = this.home(it);
      if (v.off) { if (!o.copy) l.push({ k: o.k, off: 1 }); continue; }
      if (!o.copy && hypot(v.x - was.x, v.z - was.z, v.s - was.s, v.dy, v.ry - was.ry) < 1e-3) continue;
      l.push({ k: o.k, x: r3(v.x), z: r3(v.z), r: r3(v.ry), s: r3(v.s), ...(v.dy ? { dy: r3(v.dy) } : {}), ...(o.copy ? { n: 1 } : {}) });
    }
    const e = this.t.ch.map.towns.find((q) => q.id === this.t.id);
    if (l.length) e.edits = l; else delete e.edits;
  }

  // ------------------------------------------------------------ trình sửa bản đồ (editor.js) coi mỗi món như một vật đã đặt
  /** Vật giả đứng thay cho món it: đủ những gì editor.js dùng để chọn, kéo, xoay. */
  hold(it) {
    if (it.rec.over) it = it.rec.over;
    let o = this.holders.get(it);
    if (!o) { o = { town: this, it, p: 'phố:' + it.id, name: this.nameOf(it), pre: { box: it.K.mod.box }, obj: { matrixWorld: new THREE.Matrix4(), children: [] }, g: 0 }; this.holders.set(it, o); this.read(it, o); }
    return o;
  }
  nameOf(it) { const n = it.id.replace(/^ảnh:/, '').replace(/[\s\d.]+$/, '').trim(); return n ? n[0].toUpperCase() + n.slice(1) : 'Món trong phố'; }
  read(it, o) {
    const g = this.t.group.position, v = it.rec.now ?? this.home(it);
    Object.assign(o, { x: g.x + this.side * it.x, z: g.z + it.z, r: ((round(deg(this.side * it.ry)) % 360) + 360) % 360, s: it.s, dy: v.dy, off: it.off });
    this.frame(it, o);
  }
  frame(it, o) { o.obj.matrixWorld.fromArray(it.K.M, it.i * 16).premultiply(this.t.group.matrixWorld); }
  /** editor.js vừa đổi x, z, r, s, dy, off của vật giả. */
  place(o) {
    const { it } = o, g = this.t.group.position;
    open(this.t.site);
    this.move(it, { x: this.side * (o.x - g.x), z: o.z - g.z, ry: this.side * rad(o.r), s: o.s, dy: o.dy, off: o.off });
    this.changed.add(it); this.frame(it, o); this.save();
  }
  copy(o, at) { open(this.t.site); const c = this.twin(o.it, { ...o.it.rec.now ?? this.home(o.it) }), h = this.hold(c); Object.assign(h, { r: o.r, s: o.s, dy: o.dy, off: false }, at); this.place(h); return h; }
  /** Món đang vẽ gần nhất trên tia ray (toạ độ bản đồ): {o, distance} hoặc null. */
  pick(ray, max) {
    open(this.t.site); this.index();
    const I = this.t.group.matrixWorld.clone().invert(), r = ray.clone().applyMatrix4(I), box = new THREE.Box3(), M = new THREE.Matrix4(), v = new THREE.Vector3(), near = [], q = new THREE.Ray();
    for (const K of this.t.batch.kinds.values()) for (const it of K.items) {
      if (it.slot < 0 || it.off) continue;
      M.fromArray(K.M, it.i * 16).invert(); q.copy(r).applyMatrix4(M);
      if (!q.intersectBox(box.copy(K.mod.box).expandByScalar(0.02), v)) continue;
      const d = v.applyMatrix4(M.invert()).distanceTo(r.origin);
      if (d < max) near.push([d, it]);
    }
    near.sort((a, b) => a[0] - b[0]);
    // khung hộp chỉ để lọc: phải chạm đúng hình thì mới tính, để bấm được món nằm sau mái hiên, tán cây
    let best = null;
    const rc = this.rc ??= new THREE.Raycaster(), mat = this.mat ??= new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    rc.ray.copy(r);
    for (const [d, it] of near.slice(0, 24)) {
      if (best && d > best.distance) break;
      let m = this.meshes.get(it.K); if (!m) this.meshes.set(it.K, (m = new THREE.Mesh(it.K.mod.geo, mat)));
      m.matrixWorld.fromArray(it.K.M, it.i * 16);
      const hit = rc.intersectObject(m, false)[0];
      if (hit && hit.distance < (best?.distance ?? max)) best = { it, distance: hit.distance };
    }
    return best && { o: this.hold(best.it), distance: best.distance };
  }
}
