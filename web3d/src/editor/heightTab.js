// Tab "Cao độ" của F2: nâng, hạ, san bằng, dựng vách, làm thoải mặt đất (map/relief.js). Cọ sửa bản gốc F, E, U trên lưới 4 m; lối leo gần đó tự khoét lại cho vừa vách mới.
import { TALL, TIER, STEP, W, H, X0, Z0, height, keep, relief } from '../map/relief.js';
import { unkey } from '../map/gridkey.js';
import { carve } from '../map/climb.js';

const TOOLS = [['up', 'Nâng đất'], ['down', 'Hạ đất'], ['flat', 'San bằng'], ['wall', 'Dựng vách'], ['soft', 'Làm thoải']];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export class HeightTab {
  constructor(ed) { this.ed = ed; this.tool = 'up'; this.size = 16; this.n = 3; this.edge = 'wall'; }
  tab(b) {
    const { ed } = this, rows = [], row = (list, get, set) => {
      const r = el('div', 'row'), all = list.map(([id, t]) => { const x = el('button', '', t); x.onclick = () => { set(id); paint(); x.blur(); }; r.appendChild(x); return [id, x]; });
      b.appendChild(r); rows.push(() => { for (const [id, x] of all) x.classList.toggle('on', id === get()); });
    }, paint = () => rows.forEach((f) => f());
    b.appendChild(el('h4', '', 'Cọ cao độ'));
    row(TOOLS, () => this.tool, (v) => { this.tool = v; });
    this.sizeUi = ed.slider(b, 'Cỡ cọ', 6, 90, 1, () => this.size, (v) => { this.size = v; }, ' m');
    ed.slider(b, 'Mỗi nét', 1, 12, 1, () => this.n, (v) => { this.n = v; }, ' tầng');
    b.appendChild(el('h4', '', 'Mép của chỗ nâng, hạ'));
    row([['wall', 'Vách đá'], ['soft', 'Sườn thoải']], () => this.edge, (v) => { this.edge = v; });
    this.info = el('div', 'note'); b.appendChild(this.info);
    b.appendChild(el('div', 'note', `Một tầng cao ${String(TIER).replace('.', ',')} m, bằng đúng một tầng của cọ Đắp mảng đồi: đất nâng 3 tầng cao ngang đồi 3 tầng. Nâng và hạ tính từ độ cao chỗ bạn bắt đầu bấm, nên kéo cọ tới đâu mặt đất cũng bằng nhau tới đó. San bằng đưa đất về đúng độ cao chỗ bắt đầu bấm. Vách đá thì Kael không leo được: đặt "Bậc đá" hoặc "Đường dốc" (tab Đặt vật, nhóm Lối leo lên vách) vào mép vách, lối tự dài ra cho vừa. Nhà, cây, sông, đường trên đó tự lên xuống theo đất.`));
    paint();
  }
  /** Dòng cho biết độ cao dưới con trỏ. */
  tell(g) { if (!this.info?.isConnected) return; const y = relief.h(g.x, g.z), n = (v) => String(Math.round(v * 10) / 10).replace('.', ','); this.info.textContent = `Độ cao chỗ con trỏ: ${n(y / TIER)} tầng (${n(y)} m)`; }
  start(g) {
    const { ed } = this;
    if (!relief.F) { ed.say('Bản đồ này chưa có cao thấp'); return; }
    const k = this.cell(g.x, g.z), { F, E, U, V } = relief, y = relief.raw(g.x, g.z), n = Math.round(F[k]), dir = this.tool === 'up' ? 1 : -1;
    const to = Math.max(0, Math.round(y / TIER) + (this.tool === 'up' ? this.n : this.tool === 'down' ? -this.n : 0)) * TIER;
    // vách: trong cọ là bậc L (kề bậc n của đất quanh đó), chênh bao nhiêu tầng thì ghi vào phần bù của bậc ấy
    ed.drag = { k: 'height', h: g.y, last: g.clone(), y, to, L: n + dir, off: to - TALL * (n + dir), side: height(n, E[k], U[k], V[k]) - TALL * n, was: new Map(), n, p: new Map() };
    if (this.tool === 'wall') {      // dựng vách: nửa cao hơn trong cọ thành mặt trên, nửa thấp thành chân vách
      let lo = 1e9, hi = -1e9, at = k;
      const R = Math.ceil(this.size / STEP), i = k % W, j = Math.floor(k / W);
      for (let b = Math.max(0, j - R); b <= Math.min(H - 1, j + R); b++) for (let a = Math.max(0, i - R); a <= Math.min(W - 1, i + R); a++) { const q = b * W + a, h = height(F[q], E[q], U[q], V[q]); if (h < lo) { lo = h; at = q; } if (h > hi) hi = h; }
      if (hi - lo < TIER * 0.9) { ed.drag = null; ed.say('Chỗ này gần bằng phẳng nên không có gì để dựng vách. Dùng "Nâng đất" trước đã'); return; }
      Object.assign(ed.drag, { lo, hi: lo + Math.round((hi - lo) / TIER) * TIER, L: Math.round(F[at]) + 1 });
    }
    this.stroke(g);
  }
  /** Nút k khi dựng vách: bốn số mới của nó. */
  cliff(k, i, j) {
    const { F, E, U, V } = relief, d = this.ed.drag, y = (q) => height(...(d.was.get(q) ?? [F[q], E[q], U[q], V[q]])), top = (q) => y(q) > (d.lo + d.hi) / 2, up = top(k);
    let edge = false;
    for (let b = Math.max(0, j - 1); b <= Math.min(H - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(W - 1, i + 1); a++) if (top(b * W + a) !== up) edge = true;
    const own = up ? d.hi : d.lo, hi = (edge ? d.hi : own) - TALL * d.L, lo = (edge ? d.lo : own) - TALL * (d.L - 1);
    return [up ? d.L : d.L - 1, 0.07, ...(d.L & 1 ? [lo, hi] : [hi, lo])];
  }
  cell(x, z) { return clamp(Math.round((z - Z0) / STEP), 0, H - 1) * W + clamp(Math.round((x - X0) / STEP), 0, W - 1); }
  stroke(g) {
    const d = this.ed.drag, n = Math.min(24, Math.ceil(d.last.distanceTo(g) / Math.max(2, this.size * 0.3))) || 1, from = d.last, m = this.size + 80;
    if (d.done && from.distanceTo(g) < 1 && this.tool !== 'soft') return;
    d.last = g.clone(); d.done = true;
    for (let q = 1; q <= n; q++) this.dab(from.x + ((g.x - from.x) * q) / n, from.z + ((g.z - from.z) * q) / n);
    relief.bake([Math.min(from.x, g.x) - m, Math.min(from.z, g.z) - m, Math.max(from.x, g.x) + m, Math.max(from.z, g.z) + m]);
  }
  dab(x, z) {
    const { F, E, U, V } = relief, d = this.ed.drag, R = this.size, { tool } = this, moves = tool === 'up' || tool === 'down', slope = moves && this.edge === 'soft' || tool === 'flat';
    const out = R + (slope ? Math.min(70, Math.max(6, Math.abs(d.to - d.y) * 3.2)) : 3 * STEP), odd = d.L & 1, next = [];
    for (let j = Math.max(0, Math.ceil((z - out - Z0) / STEP)); j <= Math.min(H - 1, (z + out - Z0) / STEP); j++) for (let i = Math.max(0, Math.ceil((x - out - X0) / STEP)); i <= Math.min(W - 1, (x + out - X0) / STEP); i++) {
      const k = j * W + i, e = Math.hypot(X0 + i * STEP - x, Z0 + j * STEP - z);
      if (e > out) continue;
      if (!d.was.has(k)) d.was.set(k, [F[k], E[k], U[k], V[k]]);
      const y = height(F[k], E[k], U[k], V[k]);
      if (tool === 'wall') { if (e <= R) { const q = this.cliff(k, i, j); if (q) next.push([k, ...q]); } } else if (tool === 'soft') {
        if (e > R || !i || !j || i === W - 1 || j === H - 1) continue;
        const a = [k - 1, k + 1, k - W, k + W].reduce((s, q) => s + height(F[q], E[q], U[q], V[q]), 0) / 4;
        next.push([k, ...keep(F, E, k, W, y + (a - y) * 0.5 * (1 - soft(R * 0.6, R, e)))]);
      } else if (slope) {
        const y0 = height(...d.was.get(k)), v = y0 + (d.to - y0) * (1 - soft(R, out, e));
        if (e <= R || Math.abs(v - y0) > Math.abs(y - y0)) next.push([k, ...keep(F, E, k, W, v)]);
      } else if (e < R + STEP && (e <= R || Math.round(d.was.get(k)[0]) === d.n)) {
        // F đổi dần qua mép cọ nên vách lượn tròn theo cọ, không gãy góc theo ô lưới
        const p = clamp(0.5 + (R - e) / (2 * STEP), 0, 1), [f0, , u0, v0] = d.was.get(k), own = Math.round(f0) === d.n ? (odd ? u0 : v0) : d.side;
        if (p > (d.p.get(k) ?? 0)) { d.p.set(k, p); next.push([k, d.n + (d.L - d.n) * p, 0.07, ...(odd ? [own, d.off] : [d.off, own])]); }
      } else if (!d.p.has(k) && (Math.round(F[k]) & 1) !== odd) next.push([k, F[k], Math.min(E[k], 0.07), ...(odd ? [U[k], d.off] : [d.off, V[k]])]);
    }
    for (const [k, f, e, u, v] of next) { F[k] = f; E[k] = e; U[k] = u; V[k] = v; }
  }
  /** Hết nét: khoét lại lối leo, ghi một bước hoàn tác. */
  end(d) {
    const { ed } = this, { F, E, U, V } = relief, keys = [...d.was.keys()], old = [...d.was.values()], now = keys.map((k) => [F[k], E[k], U[k], V[k]]);
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const k of keys) { const x = X0 + (k % W) * STEP, z = Z0 + Math.floor(k / W) * STEP; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const box = [x0 - 4, z0 - 4, x1 + 4, z1 + 4], put = (l) => { keys.forEach((k, i) => { [F[k], E[k], U[k], V[k]] = l[i]; }); this.settle(box); };
    ed.run({ do: () => put(now), undo: () => put(old) });
  }
  settle(box) {
    const m = this.ed.map;
    relief.bake(box);
    for (const o of carve(m.objects)) m.place(o);
    const M = m.terrain.mesa, hit = [...M.v.keys()].some((k) => { const [i, j] = unkey(k); return i / 2 > box[0] && i / 2 < box[2] && j / 2 > box[1] && j / 2 < box[3]; });
    if (hit) { M.dirty = true; m.terrain.flush(); }      // mặt đồi đắp gập lại theo vách mới
    m.relaid = performance.now() + 300; m.flora.clear();
  }
}
