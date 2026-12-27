// Bấm F ở biển gỗ: mở bản đồ để chọn nơi dịch chuyển. Chỉ hiện những biển đã mở khoá; bấm chuột vào biển, hoặc WASD chọn rồi F.
import { tree } from '../ch1/gd.js';
import { menuCss } from '../ch1/gameMenu.js';
import { BASE } from '../materials.js';
import { CHART, chartAt } from './chart.js';

const W = 480, H = 252, MIN = 300, REACH = 13;        // khung bản đồ theo đơn vị giao diện; phóng gần nhất còn thấy chừng này điểm; bấm lệch bao xa vẫn trúng biển
const CSS = menuCss.replaceAll('#gm', '#tmap') + /* css */`
#tmap { display: block; cursor: grab; touch-action: none; user-select: none; } #tmap.on { cursor: pointer; } #tmap.drag { cursor: grabbing; }
#tmap .head { left: 0; top: 0; width: 480px; height: 18px; background: linear-gradient(#050403e0, #05040300); pointer-events: none; }
#tmap .stop { position: absolute; width: 0; height: 0; pointer-events: none; } #tmap .stop canvas { left: -5px; top: -12px; width: 11px; height: 13px; image-rendering: pixelated; transform-origin: 5px 12px; }
#tmap .stop span { position: absolute; top: 0; left: 0; transform: translateX(-50%); white-space: nowrap; font-size: 7px; color: #ffebcc; }
#tmap .stop.sel { z-index: 3; } #tmap .stop.sel canvas { transform: scale(1.5); filter: drop-shadow(0 0 1.5px #ffd76a) brightness(1.25); } #tmap .stop.sel span { font-size: 9px; color: #ffd76a; }
#tmap .stop.here { z-index: 2; } #tmap .stop.here img { left: -4px; top: -12px; } #tmap .stop.here span { color: #9fe0ff; }
`;
/** Hình biển gỗ nhỏ, mỗi ký tự một điểm ảnh. */
const ART = ['...###.....', '...#w#.....', '.########..', '.#yyyyyy##.', '.#yyyyyyy##', '.#oooooo##.', '.########..', '...#w#.....', '.#######...', '##yyyyy#...', '.#######...', '...#w#.....', '...###.....'];
const TINT = { '#': '#2a1a0c', w: '#8a5a2c', y: '#e0a850', o: '#b97a34' };
function sign() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 11; c.height = 13;
  ART.forEach((r, y) => [...r].forEach((k, x) => { if (TINT[k]) { g.fillStyle = TINT[k]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class TravelMap {
  /** stops: [{name, far, x, z, go}] là các nơi tới được; here: {name, x, z} là biển đang đứng. */
  constructor(ui, here, stops) {
    if (!document.getElementById('tmap-css')) { const st = document.createElement('style'); st.id = 'tmap-css'; st.textContent = CSS; document.head.appendChild(st); }
    tree.paused = true;
    const el = this.el = document.createElement('div'); el.id = 'tmap';
    el.innerHTML = `<canvas width="${W * 4}" height="${H * 4}" style="left:0;top:0;width:${W}px;height:${H}px"></canvas><div class="r pins" style="inset:0"></div>
      <div class="r head"><div class="r ol" style="left:8px;top:2px;font-size:10px;color:#f2d48c">Dịch chuyển tới đâu?</div></div>
      <div class="r foot"><div class="d ol"></div><div class="h ol">WASD: Chọn&ensp;F: Dịch chuyển&ensp;Lăn chuột: Phóng&ensp;Esc: Đóng</div></div>`;
    ui.root.insertBefore(el, ui.el.fade);
    this.cv = el.querySelector('canvas'); this.info = el.querySelector('.foot .d');
    const pins = el.querySelector('.pins'), pin = (s, mine) => {
      const d = document.createElement('div'), t = document.createElement('span'); d.className = `stop${mine ? ' here' : ''}`; t.className = 'ol'; t.textContent = s.name;
      d.append(mine ? Object.assign(new Image(), { src: `${BASE}ui/menu/pin.png` }) : sign(), t); pins.append(d);
      return { ...s, at: chartAt(s.x, s.z), d, t };
    };
    this.here = pin(here, true); this.stops = stops.map((s) => pin(s)); this.sel = null;      // chưa chọn sẵn nơi nào, kẻo bấm F hai lần là đi luôn
    this.fit();
    el.oncontextmenu = (e) => { e.preventDefault(); this.close(); };
    for (const ev of ['mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation());
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, this.unit(e)); }, { passive: false });
    el.addEventListener('pointerdown', (e) => { if (e.button) return; this.grab = { ...this.unit(e), cx: this.cx, cy: this.cy, moved: false }; try { el.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ } });
    el.addEventListener('pointermove', (e) => this.point(this.unit(e)));
    el.addEventListener('pointerup', (e) => { const g = this.grab, p = this.unit(e), s = this.under(p); this.grab = null; el.classList.remove('drag'); if (g && !g.moved && s) { this.pick(s); this.go(); } });
    el.addEventListener('pointercancel', () => { this.grab = null; el.classList.remove('drag'); });
    // đứng trước mọi phím của game cho tới khi đóng bản đồ
    addEventListener('keydown', this.onKey = (e) => { e.stopImmediatePropagation(); if (e.code !== 'F5' && e.code !== 'F12') e.preventDefault(); this.key(e); }, true);
    // bản đồ đang chụp dở (chart.js) thì chụp tới đâu hiện tới đó
    const watch = () => { if (!el.isConnected) return; if (this.seen !== CHART.version) this.draw(); requestAnimationFrame(watch); };
    watch();
  }
  // ------------------------------------------------------------ khung nhìn: tâm (cx, cy), rộng sw điểm của tấm bản đồ
  get widest() { return Math.min(CHART.w, (CHART.h * W) / H); }
  /** Lúc mở thì thấy đủ mọi nơi đã mở khoá. */
  fit() {
    const l = [this.here, ...this.stops].map((s) => s.at), xs = l.map((p) => p.x), ys = l.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    this.cx = (x0 + x1) / 2; this.cy = (y0 + y1) / 2; this.sw = Math.max(520, (x1 - x0) * 1.35, ((y1 - y0) * 1.4 * W) / H);
    this.draw();
  }
  zoom(f, p) {
    const was = this.sw, k = clamp(was * f, MIN, this.widest);
    this.cx += ((p.x - W / 2) * (was - k)) / W; this.cy += ((p.y - H / 2) * (was - k)) / W; this.sw = k;
    this.draw();
  }
  unit(e) { const r = this.el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.width) * W }; }
  /** Biển nằm dưới con trỏ (tính ở giữa tấm biển), hoặc null. */
  under(p) { let best = null, m = REACH; for (const s of this.stops) { const d = Math.hypot(s.u - p.x, s.v - 6 - p.y); if (d < m) { m = d; best = s; } } return best; }
  point(p) {
    const g = this.grab;
    if (g && (g.moved || Math.hypot(p.x - g.x, p.y - g.y) > 4)) { g.moved = true; this.el.classList.add('drag'); this.cx = g.cx - ((p.x - g.x) * this.sw) / W; this.cy = g.cy - ((p.y - g.y) * this.sw) / W; this.draw(); return; }
    const s = this.under(p);
    this.el.classList.toggle('on', !!s);
    if (s && s !== this.sel) this.pick(s);
  }
  draw() {
    this.sw = clamp(this.sw, MIN, this.widest);
    const { cv, sw } = this, g = cv.getContext('2d'), sh = (sw * H) / W;
    this.cx = clamp(this.cx, sw / 2, CHART.w - sw / 2); this.cy = clamp(this.cy, sh / 2, CHART.h - sh / 2); this.seen = CHART.version;
    const x = this.cx - sw / 2, y = this.cy - sh / 2, k = cv.width / sw;
    g.fillStyle = '#c9b184'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high';
    if (CHART.img) g.drawImage(CHART.img, x, y, sw, sh, 0, 0, cv.width, cv.height);
    // chỉ ghi tên núi, sông, biển, rừng để định hướng: tên nơi chốn thì để cho biển gỗ, kẻo tưởng tới được nơi chưa mở
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.globalAlpha = 0.6;
    for (const [t, a, b, s, close] of CHART.labels) {
      if (close || !/^(Dãy|Biển|Sông|Rừng) /.test(t)) continue;
      g.font = `600 ${26 * s}px "Segoe UI","Noto Sans",sans-serif`; g.lineWidth = 6; g.strokeStyle = '#1c120a'; g.fillStyle = '#ffe9b0';
      g.strokeText(t, (a - x) * k, (b - y) * k); g.fillText(t, (a - x) * k, (b - y) * k);
    }
    g.globalAlpha = 1;
    for (const s of [this.here, ...this.stops]) { s.u = ((s.at.x - x) * W) / sw; s.v = ((s.at.y - y) * W) / sw; s.d.style.left = `${s.u}px`; s.d.style.top = `${s.v}px`; s.d.style.display = s.u < -20 || s.v < -4 || s.u > W + 20 || s.v > H + 12 ? 'none' : ''; }
    this.names();
  }
  /** Tên nào đè lên tên khác thì giấu; nơi đang chọn và chỗ Kael luôn có tên. */
  names() {
    const put = [];
    for (const s of [this.sel, this.here, ...this.stops.filter((q) => q !== this.sel)]) {
      if (!s) continue;
      const big = s === this.sel, w = s.name.length * (big ? 2.5 : 2) + 1, h = big ? 11 : 9, u = clamp(s.u, w + 2, W - w - 2);
      const hit = put.some((q) => Math.abs(q.u - u) < q.w + w && Math.abs(q.v - s.v) < (q.h + h) / 2);
      s.d.classList.toggle('sel', big); s.t.style.left = `${u - s.u}px`; s.t.style.display = hit && s !== this.here ? 'none' : '';
      if (!hit) put.push({ u, v: s.v, w, h });
    }
    this.info.textContent = this.sel ? `${this.sel.name} · ${this.sel.far}` : this.stops.length ? 'Bấm vào một biển gỗ để tới đó.' : 'Chưa mở nơi nào khác. Tới gần các biển gỗ khác để mở khoá.';
  }
  // ------------------------------------------------------------ chọn
  pick(s) { this.sel = s; this.names(); }
  /** Sang biển gần nhất về hướng (dx, dy). */
  step(dx, dy) {
    const o = (this.sel ?? this.here).at; let best = null, m = 1e9;
    for (const s of this.stops) { const x = s.at.x - o.x, y = s.at.y - o.y, along = x * dx + y * dy, side = Math.abs(x * dy - y * dx); if (s === this.sel || along <= 0 || side > along * 2.5) continue; const c = along + side * 1.5; if (c < m) { m = c; best = s; } }
    if (!best) return;
    this.sel = best;
    if (best.u < 30 || best.u > W - 30 || best.v < 30 || best.v > H - 20) { this.cx = best.at.x; this.cy = best.at.y; this.draw(); } else this.names();
  }
  key(e) {
    const c = e.code, d = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }[c];
    if (d) this.step(...d);
    else if (c === 'Equal' || c === 'NumpadAdd') this.zoom(1 / 1.2, { x: W / 2, y: H / 2 }); else if (c === 'Minus' || c === 'NumpadSubtract') this.zoom(1.2, { x: W / 2, y: H / 2 });
    else if (e.repeat) return;
    else if (['Escape', 'KeyM', 'Backspace'].includes(c)) this.close();
    else if (['KeyF', 'Enter', 'NumpadEnter', 'Space'].includes(c)) this.go();
  }
  go() { const s = this.sel; if (!s) return; this.close(); s.go(); }
  close() { if (!this.el.isConnected) return; removeEventListener('keydown', this.onKey, true); this.el.remove(); tree.paused = false; }
}
