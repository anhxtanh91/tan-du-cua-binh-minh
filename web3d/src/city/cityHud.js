// Giao diện riêng của thành phố: đồng hồ, bản đồ tròn ở góc, bản đồ lớn (M) có tên công trình và thanh chỉnh giờ, bong bóng lời dân.
import { BASE } from '../materials.js';
import { drawDial } from '../ch1/hud.js';
import { CELL, G } from './kit.js';
import { NX, NZ, WORLD, site } from './site.js';

const css = /* css */`
#ct { position: absolute; inset: 0; }
#ct-clock { position: absolute; left: 422px; top: 2px; width: 56px; height: 72px; text-align: center; transform: scale(0.8); transform-origin: 100% 0; }
#ct-clock canvas { position: absolute; left: 0; top: 0; width: 56px; height: 61px; image-rendering: pixelated; }
#ct-clock .t { position: absolute; left: 0; width: 56px; top: 38px; font-size: 9px; line-height: 12px; color: #fff6dc; } #ct-clock .d { position: absolute; left: -10px; width: 76px; top: 61px; font-size: 7px; color: #ffe8a8; }
#ct-mini { position: absolute; left: 5px; bottom: 5px; width: 62px; height: 62px; }
#ct-mini canvas { width: 62px; height: 62px; border-radius: 50%; border: 1.5px solid #c9a24a; box-shadow: 0 0 0 1px #2a1a10; display: block; }
#ct-mini .n { position: absolute; left: 0; top: -10px; white-space: nowrap; font-size: 6.5px; color: #ffe8a8; }
.ct-say { position: absolute; max-width: 96px; transform: translate(-50%, -100%); background: #f6efdc; color: #2b2118; border: 1px solid #5a4530; border-radius: 4px; padding: 2px 4px; font-size: 6.5px; line-height: 1.25; text-align: center; transition: opacity .25s; }
#ct.talk #ct-mini, #ct.talk .ct-say { visibility: hidden; }
.ct-say::after { content: ''; position: absolute; left: 50%; bottom: -3.5px; width: 5px; height: 5px; margin-left: -3px; background: #f6efdc; border: solid #5a4530; border-width: 0 1px 1px 0; transform: rotate(45deg); }
#ct-map { position: fixed; inset: 0; z-index: 20; display: none; background: rgba(8,8,14,0.9); font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #f4ead0; }
#ct-map .w { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); border: 2px solid #c9a24a; border-radius: 6px; overflow: hidden; cursor: crosshair; }
#ct-map canvas { display: block; }
#ct-map .bar { position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 14px; background: rgba(18,16,24,0.9); display: flex; gap: 12px; align-items: center; font-size: 14px; }
#ct-map input { flex: 1; accent-color: #c9a24a; }
#ct-map button { font: inherit; color: #ffe8b0; background: #3a2a1c; border: 1px solid #c9a24a; border-radius: 4px; padding: 3px 12px; cursor: pointer; }
`;
const COL = { [G.nước]: [52, 104, 132], [G.cỏ]: [126, 146, 84], [G.đất]: [158, 132, 92], [G.bùn]: [112, 110, 102], [G.cuộiCũ]: [150, 138, 120], [G.cuội]: [178, 172, 160], [G.đáLát]: [198, 188, 166], [G.đáTrắng]: [230, 222, 202], [G.vườn]: [104, 148, 84], [G.cát]: [218, 198, 144], [G.ruộng]: [196, 176, 88], [G.lát]: [160, 160, 162], [G.đáRêu]: [186, 192, 160], [G.rừng]: [82, 116, 66], [G.sàn]: [186, 150, 98] };
const PHASE = (h) => (h < 5 ? 'Đêm khuya' : h < 7 ? 'Bình minh' : h < 11 ? 'Buổi sáng' : h < 13.5 ? 'Giữa trưa' : h < 17 ? 'Buổi chiều' : h < 19.5 ? 'Hoàng hôn' : h < 22 ? 'Buổi tối' : 'Đêm khuya');

/** Lớp phủ có bong bóng lời dân. */
export class Bubbles {
  constructor(ui) {
    this.ui = ui; this.says = [];
    if (!document.getElementById('ct-css')) { const st = document.createElement('style'); st.id = 'ct-css'; st.textContent = css; document.head.appendChild(st); }
    this.el = document.createElement('div'); this.el.id = 'ct';
    ui.root.appendChild(this.el);
  }
  /** Bong bóng lời nói trên đầu một người, sống secs giây. */
  say(p, text, secs = 3.6) {
    const old = this.says.find((s) => s.p === p);
    if (old) { old.el.remove(); this.says.splice(this.says.indexOf(old), 1); }
    const el = document.createElement('div'); el.className = 'ct-say'; el.textContent = text; el.style.width = 'max-content';
    this.el.appendChild(el); this.says.push({ p, el, left: secs });
  }
  bubbles(dt, project) {
    this.says = this.says.filter((s) => { if ((s.left -= dt) <= 0 || s.p.hidden) { s.el.remove(); return false; } const q = project(s.p.x, s.p.y + 2 * (/girl|boy/.test(s.p.sheet) ? 0.72 : 1), s.p.z); s.el.style.left = q.x + 'px'; s.el.style.top = q.y + 'px'; s.el.style.opacity = Math.min(1, s.left * 4); return true; });
  }
  dispose() { this.el.remove(); }
}
export class CityHud extends Bubbles {
  constructor(ui, plan, { travel, setTime }) {
    super(ui);
    this.plan = plan; this.travel = travel;
    const el = this.el;
    el.innerHTML = '<div id="ct-clock"><canvas width="224" height="244"></canvas><div class="t ol"></div><div class="d ol"></div></div><div id="ct-mini"><div class="n ol"></div><canvas width="186" height="186"></canvas></div>';
    this.t = el.querySelector('.t'); this.d = el.querySelector('.d'); this.n = el.querySelector('.n'); this.mini = el.querySelector('#ct-mini canvas'); this.dialCx = el.querySelector('#ct-clock canvas').getContext('2d'); this.dial = new Image(); this.dial.src = BASE + 'ui/ref/clock_dial.png';
    this.base = this.paint();
    const big = this.big = document.createElement('div');
    big.id = 'ct-map';
    big.innerHTML = '<div class="w"><canvas></canvas><div class="bar"><span class="h"></span><input type="range" min="0" max="1439" step="5"><button>Đóng</button></div></div>';
    document.body.appendChild(big);
    this.cv = big.querySelector('canvas'); this.range = big.querySelector('input'); this.hour = big.querySelector('.h');
    big.querySelector('button').onclick = () => this.toggle(false);
    this.range.oninput = () => { setTime(Number(this.range.value)); this.hour.textContent = 'Giờ: ' + this.label(Number(this.range.value)); };
    this.cv.onclick = (e) => { const r = this.cv.getBoundingClientRect(), k = (WORLD.x1 - WORLD.x0) / r.width; if (this.travel(WORLD.x0 + (e.clientX - r.left) * k, WORLD.z0 + (e.clientY - r.top) * k)) this.toggle(false); };
  }
  label(m) { m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor((m % 60) / 10) * 10).padStart(2, '0')}`; }
  /** Bản đồ nền: màu mặt đất, mái nhà, tường thành; 2 điểm một mét. */
  paint() {
    const P = this.plan, c = document.createElement('canvas'); c.width = NX; c.height = NZ;
    const g = c.getContext('2d'), d = g.createImageData(NX, NZ), k = 1 / CELL;
    for (let i = 0; i < NX * NZ; i++) { const q = COL[P.ground[i]], n = 0.96 + ((i * 7919) % 13) / 160; d.data[i * 4] = q[0] * n; d.data[i * 4 + 1] = q[1] * n; d.data[i * 4 + 2] = q[2] * n; d.data[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0);
    const X = (x) => (x - WORLD.x0) * k, Z = (z) => (z - WORLD.z0) * k;
    for (const it of P.items) if (it.ship) { g.save(); g.translate(X(it.x), Z(it.z)); g.rotate(-it.ry); g.fillStyle = '#5c4028'; const L = /chiến|buôn|khơi/.test(it.id) ? 21 : /lớn/.test(it.id) ? 16 : 8; g.beginPath(); g.ellipse(0, 0, L, L * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#e8dcc0'; if (L > 12) for (const q of [-0.4, 0.1, 0.5]) g.fillRect(L * q, -L * 0.25, 2, L * 0.5); g.restore(); }
    for (const h of P.houses) { const w = h.w * k, e = h.d * k, x = -w / 2, z = -e / 2; g.save(); g.translate(X(h.x), Z(h.z)); g.rotate(-h.ry); g.fillStyle = 'rgba(30,20,10,0.35)'; g.fillRect(x + 1, z + 2, w, e); g.fillStyle = h.it.roof ?? '#7a6248'; g.fillRect(x, z, w, e); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, z, w, e * 0.45); g.strokeStyle = 'rgba(30,18,10,0.7)'; g.strokeRect(x + 0.5, z + 0.5, w - 1, e - 1); g.restore(); }
    for (const it of P.items) if (it.id.startsWith('rào lụp xụp')) { const w = 2.6 * it.sx * k + 1; g.save(); g.translate(X(it.x), Z(it.z)); g.rotate(-it.ry); g.fillStyle = '#2c2118'; g.fillRect(-w / 2, -1.5, w, 3); g.fillStyle = '#a08a68'; g.fillRect(-w / 2, -0.75, w, 1.5); g.restore(); }
    for (const it of P.items) if (it.wall !== undefined) { g.save(); g.translate(X(it.x), Z(it.z)); g.rotate(-it.ry); const wood = it.wall >= 3, T = [4, 3, 2.6, 2.2, 3.4][it.wall] * k; if (it.id.startsWith('tường')) { const w = 8 * it.sx * k + 1; g.fillStyle = '#4c4844'; g.fillRect(-w / 2, -T / 2 - 1, w, T + 2); g.fillStyle = ['#a49a8a', '#b0a898', '#cfc6b2', '#8f6a42', '#4f7a3e'][it.wall]; g.fillRect(-w / 2, -T / 2, w, T); } else if (/^(tháp|cây canh)/.test(it.id)) { g.fillStyle = '#4c4844'; g.beginPath(); g.arc(0, 0, T, 0, 7); g.fill(); g.fillStyle = it.wall === 4 ? '#6f9a50' : wood ? '#6a4e34' : '#5f7390'; g.beginPath(); g.arc(0, 0, T - 1.5, 0, 7); g.fill(); } else { if (wood) g.scale(0.72, 0.62); g.fillStyle = '#4c4844'; g.fillRect(-9 * k, -3.6 * k, 18 * k, 7.2 * k); g.fillStyle = wood ? '#9c7448' : '#c0b49c'; g.fillRect(-8.6 * k, -3.2 * k, 17.2 * k, 6.4 * k); g.fillStyle = '#8a5a34'; g.fillRect(-3 * k, -3.6 * k, 6 * k, 7.2 * k); } g.restore(); }
    // thành phố trong rừng: tán cây trải trên bản đồ, Đại Thụ to nhất
    if (site.forest) for (const it of P.items) { const r = it.id === 'đại thụ' ? 11 : it.id.startsWith('cổ thụ già') ? 5.2 : it.id.startsWith('cổ thụ') ? 2.6 : it.id.startsWith('cây rừng') ? 2.4 : it.id.startsWith('cây non') ? 1.4 : 0; if (r) { g.fillStyle = 'rgba(20,34,16,0.4)'; g.beginPath(); g.arc(X(it.x) + 1, Z(it.z) + 1.5, r * k, 0, 7); g.fill(); g.fillStyle = it.roof ?? '#6b9650'; g.beginPath(); g.arc(X(it.x), Z(it.z), r * k * 0.92, 0, 7); g.fill(); } }
    return c;
  }
  get open() { return this.big.style.display === 'block'; }
  toggle(on, pos, min, people) {
    this.big.style.display = on ? 'block' : 'none';
    if (!on) return;
    this.range.value = ((min % 1440) + 1440) % 1440; this.hour.textContent = 'Giờ: ' + this.label(min);
    const c = this.cv, w = Math.min(innerWidth * 0.96, ((innerHeight * 0.94) * NX) / NZ), h = (w * NZ) / NX, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
    const g = c.getContext('2d'), k = c.width / (WORLD.x1 - WORLD.x0), f = (h / 700) * dpr;
    g.imageSmoothingQuality = 'high'; g.drawImage(this.base, 0, 0, c.width, c.height);
    g.fillStyle = 'rgba(96,60,20,0.10)'; g.fillRect(0, 0, c.width, c.height);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = (t, x, z, size, col, halo = '#1c120a') => { g.font = `600 ${size * f}px "Segoe UI","Noto Sans",sans-serif`; g.lineWidth = size * f * 0.28; g.lineJoin = 'round'; g.strokeStyle = halo; g.strokeText(t, (x - WORLD.x0) * k, (z - WORLD.z0) * k); g.fillStyle = col; g.fillText(t, (x - WORLD.x0) * k, (z - WORLD.z0) * k); };
    for (const p of people ?? []) if (p.guard && !p.hidden) { g.fillStyle = '#2c4f8c'; g.beginPath(); g.arc((p.x - WORLD.x0) * k, (p.z - WORLD.z0) * k, 1.8 * f, 0, 7); g.fill(); }
    const used = [], put = (t, x, z, size, col) => { const hw = t.length * size * 0.29 * f / k, hh = size * 0.62 * f / k; for (const dz of [0, 2 * hh, -2 * hh, 4 * hh, -4 * hh]) if (!used.some((u) => Math.abs(u[0] - x) < u[2] + hw && Math.abs(u[1] - z - dz) < u[3] + hh)) { used.push([x, z + dz, hw, hh]); text(t, x, z + dz, size, col); return; } };
    for (const [t, x, z] of site.LABELS) put(t, x, z, 14, '#ffe6a0');
    for (const q of this.plan.gates) put(q.name, q.x + (q.g === 'E' ? 4 : q.g === 'W' ? -4 : 0), q.z + (q.g === 'N' ? -5 : 5), 10.5, '#ffd0a0');
    const seen = {}; for (const m of this.plan.marks) if (site.NAMES[m.id]) { if (seen[m.id] && !/rượu|trọ|vệ/.test(m.id)) continue; seen[m.id] = 1; put(site.NAMES[m.id], m.x, m.z, 10, '#fffaf0'); }
    if (pos) { const x = (pos.x - WORLD.x0) * k, z = (pos.z - WORLD.z0) * k; g.fillStyle = '#e8402c'; g.strokeStyle = '#fff'; g.lineWidth = 2 * f; g.beginPath(); g.arc(x, z, 5 * f, 0, 7); g.fill(); g.stroke(); }
    text('Bấm vào bản đồ để tới chỗ đó', WORLD.x1 - 77.5, WORLD.z0 + 15, 11, '#fff2c8');
  }
  update(min, pos) {
    this.el.classList.toggle('talk', this.ui.busy);      // khung hội thoại nằm sát đáy màn hình: ẩn bản đồ tròn và bong bóng để không đè lên chữ
    const l = this.label(min), q = Math.floor(min / 4);
    if (q !== this.lastQ && this.dial.width) { this.lastQ = q; drawDial(this.dialCx, this.dial, min / 60); }
    if (l !== this.last) { this.last = l; this.t.textContent = l; this.d.textContent = PHASE((((min / 60) % 24) + 24) % 24); }
    const z = site.district(pos.x, pos.z);
    if (z !== this.zone) { this.zone = z; this.n.textContent = z; this.ui.showRegion(z); }
    if (!this.at || Math.hypot(this.at.x - pos.x, this.at.z - pos.z) > 0.4) {
      this.at = { x: pos.x, z: pos.z };
      const g = this.mini.getContext('2d'), R = 60, k = 1 / CELL;
      g.fillStyle = '#7e9254'; g.fillRect(0, 0, 186, 186); if (site.sea) { g.fillStyle = '#34688a'; g.fillRect(0, 0, ((-183 - pos.x + R) / (2 * R)) * 186, 186); } g.imageSmoothingEnabled = true;
      g.drawImage(this.base, (pos.x - R - WORLD.x0) * k, (pos.z - R - WORLD.z0) * k, 2 * R * k, 2 * R * k, 0, 0, 186, 186);
      g.fillStyle = '#e8402c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(93, 93, 5, 0, 7); g.fill(); g.stroke();
    }
  }
  dispose() { super.dispose(); this.big.remove(); }
}
