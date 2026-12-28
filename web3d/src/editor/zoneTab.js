// Tab "Vùng" của chế độ xây dựng: các đường ranh chặn đường theo cốt truyện (map/zones.js). Kéo điểm, thêm điểm, bớt điểm, và cho từng vùng đi lại tự do.
import * as THREE from 'three';
import { BORDERS, ZONES, freed } from '../map/zones.js';
import { label } from './label.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/** Chỗ ghi tên từng vùng. */
const NAMED = [null, [18, 0], [-70, -230], [300, -220], [60, -800], [880, -560], [2050, -700], [3100, -1250]];
const LINE = 0xffd257, HOT = 0xffffff, NEAR = 15;      // NEAR: bắt điểm cách con trỏ chừng này điểm ảnh

export class ZoneTab {
  constructor(ed) { this.ed = ed; this.pull = 0; this.sel = null; this.root = new THREE.Group(); this.root.visible = false; }
  get on() { return this.root.visible; }
  tab(b) {
    this.box = b; this.sel = null;
    b.append(h('h4', '', 'Đường ranh giữa các vùng'),
      h('div', 'note', 'Kael không bước qua được vạch vàng khi vùng bên kia chưa mở, dù ở đó không có rào. Giữ chuột vào một chấm rồi kéo để dời ranh; giữ vào giữa đoạn thẳng để thêm chấm mới; bấm vào chấm rồi Delete để bớt.'));
    this.ed.slider(b, 'Kéo theo', 0, 200, 5, () => this.pull, (v) => { this.pull = v; }, ' m');
    b.append(h('div', 'note', 'Kéo theo: các chấm quanh đó đi cùng, để dời cả một khúc sông cho mượt.'));
    const r0 = h('div', 'row'), back = h('button', '', 'Trả mọi ranh về ban đầu'); back.onclick = () => { back.blur(); this.reset(); }; r0.append(back); b.append(r0);
    b.append(h('h4', '', 'Vùng nào bị chặn')); this.list = h('div'); b.append(this.list); this.zones();
    b.append(h('div', 'note', 'Rào, đá lở, cầu gãy, sương và lính canh là vật thường: sang tab Chọn để dời, xoay, xoá. Muốn tự chặn thêm một chỗ: đặt vật chắn, rồi ở tab Chọn chỉnh ô "Có mặt" thành "Khi chưa mở vùng…". Thử đi qua ngay thì đánh dấu ô "Mở mọi vùng" ở dưới.'));
    this.draw();
  }
  zones() {
    this.list.replaceChildren();
    for (let n = 2; n <= 7; n++) {
      const row = h('div', 'row'), x = h('button', freed.has(n) ? '' : 'on', `${n}. ${ZONES[n]}: ${freed.has(n) ? 'đi tự do' : 'chặn tới khi mở'}`); x.style.flex = '1 1 100%'; x.style.textAlign = 'left';
      x.onclick = () => { x.blur(); const was = freed.has(n), put = (v) => { if (v) freed.add(n); else freed.delete(n); if (this.list.isConnected) this.zones(); }; this.ed.run({ do: () => put(!was), undo: () => put(was) }); };
      row.append(x); this.list.append(row);
    }
  }
  reset() {
    const was = Object.values(BORDERS).map((b) => [b, b.line]), put = (f) => { for (const [b, l] of was) b.line = f(b, l); this.sel = null; this.draw(); };
    this.ed.run({ do: () => put((b) => b.first), undo: () => put((_, l) => l) });
  }

  // ------------------------------------------------------------ hình
  show(on) { this.root.visible = on; this.ed.spots.dim = on; if (!on) this.sel = this.hot = null; else this.draw(); }
  /** Bề rộng nét theo độ cao máy quay, để bay cao vẫn thấy. */
  get wide() { return Math.max(0.35, this.ed.pos.y * 0.008); }
  draw() {
    const { root, ed } = this;
    if (!root.visible) return;
    for (const m of root.children) { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }
    root.clear(); this.at = this.wide;
    const mat = (o) => ({ color: LINE, depthTest: false, transparent: true, toneMapped: false, fog: false, ...o }), dots = [], pos = [], w = this.at / 2, y = (p) => ed.map.surface(p[0], p[1], 0) + 0.3;
    for (const b of Object.values(BORDERS)) b.line.forEach((p, i) => {
      dots.push(p[0], y(p), p[1]);
      const q = b.line[i + 1] ?? (b.by ? null : b.line[0]); if (!q) return;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / L) * w, nz = ((q[0] - p[0]) / L) * w, a = [p[0] + nx, y(p), p[1] + nz], c = [p[0] - nx, y(p), p[1] - nz], d = [q[0] + nx, y(q), q[1] + nz], e = [q[0] - nx, y(q), q[1] - nz];
      pos.push(...a, ...c, ...d, ...d, ...c, ...e);
    });
    const geo = (a) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    const band = new THREE.Mesh(geo(pos), new THREE.MeshBasicMaterial(mat({ opacity: 0.75, side: THREE.DoubleSide }))), pts = new THREE.Points(geo(dots), new THREE.PointsMaterial(mat({ size: 9, sizeAttenuation: false })));
    band.renderOrder = 996; pts.renderOrder = 997; band.frustumCulled = pts.frustumCulled = false;
    root.add(band, pts);
    this.dot = new THREE.Points(geo([0, 0, 0]), new THREE.PointsMaterial(mat({ size: 16, sizeAttenuation: false, color: HOT }))); this.dot.renderOrder = 998; this.dot.frustumCulled = false; this.dot.visible = false; root.add(this.dot);
    this.tags = NAMED.map((p, n) => { if (!p) return null; const s = label(`${n}. ${ZONES[n]}`, '#ffe9b4'); s.position.set(p[0], 6, p[1]); root.add(s); return s; });
    this.tick();
  }
  tick() {
    const k = Math.max(1, this.ed.pos.y * 0.05);
    for (const s of this.tags ?? []) s?.size(k);
    if (this.at && Math.abs(Math.log2(this.wide / this.at)) > 0.6 && !this.drag) { this.draw(); return; }
    const q = this.drag ?? this.hot ?? this.sel, p = q && (q.i === undefined ? q.p : BORDERS[q.k].line[q.i]);
    if (this.dot) { this.dot.visible = !!p; if (p) this.dot.position.set(p[0], this.ed.map.surface(p[0], p[1], 0) + 0.3, p[1]); }
  }

  // ------------------------------------------------------------ chuột
  /** Chấm hay đoạn dưới con trỏ: {k: đường, i: chấm thứ i} hoặc {k, after: chèn sau chấm này, p: chỗ chèn}. */
  under() {
    const { ed } = this, c = ed.ch.camera, m = ed.mouse, v = new THREE.Vector3(), W = innerWidth / 2, H = innerHeight / 2;
    const px = (p) => { v.set(p[0], ed.map.surface(p[0], p[1], 0) + 0.3, p[1]).project(c); return v.z > 1 ? null : [(v.x - m.x) * W, (v.y - m.y) * H]; };
    let best = null, bd = NEAR, seg = null, sd = NEAR * 0.7;
    for (const [k, { line, by }] of Object.entries(BORDERS)) {
      const s = line.map(px);
      s.forEach((a, i) => {
        if (a && Math.hypot(...a) < bd) { bd = Math.hypot(...a); best = { k, i }; }
        const j = i + 1 < line.length ? i + 1 : by ? -1 : 0, b = s[j]; if (!a || !b) return;
        const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.min(1, Math.max(0, -(a[0] * ex + a[1] * ey) / (ex * ex + ey * ey || 1))), d = Math.hypot(a[0] + ex * t, a[1] + ey * t);
        if (d < sd) { sd = d; const [p, q] = [line[i], line[j]]; seg = { k, after: i, p: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] }; }
      });
    }
    return best ?? seg;
  }
  hover() { if (this.drag) { const g = this.ed.ground(this.ed.mouse); if (g) this.move(g); } else this.hot = this.under(); }
  down() {
    const q = this.under(); this.sel = null; if (!q) return;
    const b = BORDERS[q.k], was = b.line; let i = q.i;
    if (i === undefined) { i = q.after + 1; b.line = [...was.slice(0, i), q.p, ...was.slice(i)]; }
    this.drag = { k: q.k, i, was, base: b.line, moved: q.i === undefined }; this.sel = { k: q.k, i };
  }
  move(g) {
    const { k, i, base } = this.drag, b = BORDERS[k], dx = g.x - base[i][0], dz = g.z - base[i][1], r = (v) => Math.round(v * 10) / 10;
    if (!this.drag.moved && Math.hypot(dx, dz) < this.ed.pos.y * 0.01) return;
    this.drag.moved = true;
    const l = base.map((p, j) => { const d = Math.hypot(p[0] - base[i][0], p[1] - base[i][1]), t = j === i ? 1 : this.pull ? THREE.MathUtils.smoothstep(this.pull - d, 0, this.pull) : 0; return t ? [r(p[0] + dx * t), r(p[1] + dz * t)] : p; });
    if (b.by === 'x') {      // đường ngang phải luôn đi tới theo một chiều, nếu không thì hai bên lẫn vào nhau; đường dọc theo sông thì uốn lượn được
      const c = 0, set = (j, v) => { l[j] = [...l[j]]; l[j][c] = r(v); };
      if (!this.pull) set(i, Math.min((l[i + 1]?.[c] ?? 1e9) - 0.5, Math.max((l[i - 1]?.[c] ?? -1e9) + 0.5, l[i][c])));
      for (let j = i + 1; j < l.length; j++) if (l[j][c] < l[j - 1][c] + 0.4) set(j, l[j - 1][c] + 0.5);
      for (let j = i - 1; j >= 0; j--) if (l[j][c] > l[j + 1][c] - 0.4) set(j, l[j + 1][c] - 0.5);
    }
    b.line = l; this.draw();
  }
  up() {
    const d = this.drag; this.drag = null; if (!d?.moved) return;
    const b = BORDERS[d.k], now = b.line, put = (l) => { b.line = l; this.sel = null; this.draw(); };
    this.ed.run({ do: () => put(now), undo: () => put(d.was) }, true); this.draw();
  }
  del() {
    const q = this.sel; if (!q) { this.ed.say('Bấm vào một chấm trên đường ranh trước đã'); return; }
    const b = BORDERS[q.k], was = b.line; if (was.length <= (b.by ? 2 : 4)) { this.ed.say('Đường ranh này không bớt chấm được nữa'); return; }
    const put = (l) => { b.line = l; this.sel = null; this.draw(); }, now = was.filter((_, i) => i !== q.i);
    this.ed.run({ do: () => put(now), undo: () => put(was) });
  }
}
