// Bảng của hải chiến: nhiệm vụ góc trái trên, thanh máu dưới giữa, nút tàu góc phải dưới, số sát thương và vàng bay lên, thanh đỏ trên đầu tàu cướp.
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';
import { PARTS, region } from './data.js';
import { icon } from './partIcons.js';
import { HALF_MAP, MID, shoreAt } from './islands.js';

const CSS = /* css */`
#sea { position: fixed; inset: 0; z-index: 6; pointer-events: none; font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #f6ecd0; font-size: calc(var(--k) * 8px); }
#sea .num { position: absolute; left: 0; top: 0; font-weight: 800; white-space: nowrap; color: #ffe27a; -webkit-text-stroke: .22em #3a2408; paint-order: stroke fill; } #sea .num.me { color: #ff9a86; } #sea .num.item { color: #bfe6ff; } #sea .num.part { color: #ffd9a0; } #sea .num.rare { color: #e7b0ff; -webkit-text-stroke-color: #3a0f56; } #sea .num.heal { color: #b9f29a; }
#sea .foe { position: absolute; left: 0; top: 0; width: 5em; height: .42em; background: #2b0d0dcc; border: 1px solid #1a0707; } #sea .foe div { height: 100%; background: #e2383a; } #sea .foe.ally div { background: #6fcf5a; }
#sea .way { position: absolute; left: 0; top: 0; width: 0; height: 0; border: .55em solid transparent; border-left: 1.2em solid #e2483a; border-right: 0; transform-origin: 40% 50%; filter: drop-shadow(0 1px 1px #000); } #sea .way.loot { border-left-color: #ffd26a; } #sea .way.port { border-left-color: #f4ecd8; } #sea .way.ally { border-left-color: #7fdc6a; }
/* các bảng đứng yên nằm trong khung 480 x 270 của giao diện chung (engine/ui.js) */
#seap { position: absolute; inset: 0; } #seap img { image-rendering: pixelated; }
#seap .job { position: absolute; left: 3px; top: 45px; min-width: 84px; max-width: 124px; padding: 3px 7px 4px 6px; font-size: 7px; line-height: 10px; background: #1a120ad9; border: 1px solid #9e7538; box-shadow: 0 0 0 1px #0d0905; }
#seap .job b { display: block; font-weight: 400; font-size: 8px; color: #f2d48c; } #seap .job i { font-style: normal; font-size: 8px; color: #fff6dc; margin-right: 3px; } #seap .job span { font-size: 7px; color: #dbccad; }
#seap .hold { display: flex; flex-wrap: wrap; gap: 1px 5px; } #seap .hold:not(:empty) { margin-top: 3px; padding-top: 3px; border-top: 1px solid #9e753880; } #seap .hold div { display: flex; align-items: center; gap: 1px; font-size: 7px; color: #f2ebdb; } #seap .hold img { width: 11px; height: 11px; }
#seap .hull { position: absolute; left: 160px; top: 241px; width: 160px; } #seap .hull small { position: absolute; left: 0; right: 0; top: -1px; text-align: center; font-size: 7px; color: #ffe8a8; }
#seap .hp { left: 0; top: 9px; width: 160px; height: 10px; } #seap .hp .fill { background: linear-gradient(#7fd66a, #3f8f3a); } #seap .hp.low .fill { background: linear-gradient(#ef6a4a, #a3281a); }
#seap .rl { left: 20px; top: 20px; width: 120px; height: 4px; } #seap .rl .fill { background: #b8893c; } #seap .rl.ok .fill { background: #ffe08a; }
#seap .map { position: absolute; left: 4px; top: 200px; width: 66px; height: 66px; } #seap .map canvas { width: 66px; height: 66px; border-radius: 50%; border: 1px solid #c9a24a; box-shadow: 0 0 0 1px #2a1a10; display: block; } #seap .map .t { position: absolute; left: 1px; top: -7px; font-size: 5.5px; color: #fff6dc; white-space: nowrap; }
#seap .tip { position: absolute; right: 5px; bottom: 5px; text-align: right; font-size: 6.5px; line-height: 1.4; color: #f2ebdb; transition: opacity 1.5s; }
#seap .big { position: absolute; left: 0; width: 480px; top: 56px; text-align: center; font-size: 14px; color: #ffe8a8; text-shadow: 0 0 2px #221d2e, 1px 1px 0 #221d2e, -1px -1px 0 #221d2e, 1px -1px 0 #221d2e, -1px 1px 0 #221d2e; opacity: 0; transition: opacity .5s; } #seap .big small { display: block; font-size: 7.5px; color: #f2ebdb; margin-top: 1px; }
#seap .boss { position: absolute; left: 140px; top: 24px; width: 200px; text-align: center; font-size: 8px; color: #ffcfa0; } #seap .boss .bar { left: 0; top: 11px; width: 200px; height: 7px; } #seap .boss .fill { background: linear-gradient(#e2583a, #8c1f1c); }
`;
export class SeaHud {
  constructor(sea) {
    this.sea = sea;
    if (!document.getElementById('sea-css')) { const st = document.createElement('style'); st.id = 'sea-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = this.el = document.createElement('div');
    el.id = 'sea'; el.innerHTML = '<div class="fly"></div>'; document.body.appendChild(el);
    const pan = this.pan = document.createElement('div');
    pan.id = 'seap';
    pan.innerHTML = `<div class="job"><b class="ol"></b><i class="ol"></i><span class="ol"></span><div class="hold ol"></div></div>
      <div class="boss" style="display:none"><span class="ol"></span><div class="bar"><div class="fill"></div></div></div>
      <div class="hull"><small class="ol"></small><div class="bar hp"><div class="fill"></div><div class="tag ol">VỎ</div><div class="val ol"></div></div><div class="bar rl"><div class="fill"></div></div></div>
      <div class="tip ol">WASD: lái tàu · Shift: căng buồm<br>Chuột trái / Space: bắn · F: nhặt đồ, cập bến</div>
      <div class="map"><canvas width="264" height="264"></canvas><div class="t ol"></div></div><div class="big"></div>`;
    sea.ch.hud.ui.root.prepend(pan);
    const $ = (q) => pan.querySelector(q);
    this.q = { name: $('.job b'), n: $('.job i'), t: $('.job span'), ship: $('.hull small'), hp: $('.hp'), hpf: $('.hp .fill'), hpv: $('.hp .val'), rl: $('.rl'), rlf: $('.rl .fill'), big: $('.big'), fly: el.querySelector('.fly'), boss: $('.boss'), bossN: $('.boss span'), bossF: $('.boss .fill'), tip: $('.tip'), hold: $('.hold'), where: $('.map .t') };
    this.cx = $('canvas').getContext('2d'); this.wait = 0; this.tipT = setTimeout(() => { this.q.tip.style.opacity = 0; }, 16000);
    this.nums = []; this.v = new THREE.Vector3(); this.marks = new Map();
    this.fit = () => el.style.setProperty('--k', Math.max(0.9, Math.min(innerWidth / 480, innerHeight / 270) * 0.72));
    this.fit(); addEventListener('resize', this.fit);
  }
  set(k, v) { if (this.q[k].textContent !== v) this.q[k].textContent = v; }
  hull(name, hp, max, reload) { this.set('ship', name); this.set('hpv', `${Math.ceil(hp)}/${max}`); this.q.hpf.style.width = `calc(${Math.max(0, hp / max) * 100}% - ${hp > 0 ? 2 : 0}px)`; this.q.hp.classList.toggle('low', hp < max * 0.3); this.q.rlf.style.width = `calc(${reload * 100}% - ${reload * 2}px)`; this.q.rl.classList.toggle('ok', reload >= 1); }
  /** Linh kiện đang có trong khoang. */
  hold(n) { this.q.hold.innerHTML = Object.keys(PARTS).filter((k) => n[k]).map((k) => `<div title="${PARTS[k].name}">${icon(k)}${n[k]}</div>`).join(''); this.job = null; }
  boss(f) { this.q.boss.style.display = f ? '' : 'none'; if (f) { this.set('bossN', f.k.name); this.q.bossF.style.width = `calc(${Math.max(0, f.hp / f.max) * 100}% - 2px)`; } }
  big(text, sub = '', s = 2.6) { this.q.big.innerHTML = ''; this.q.big.append(text); if (sub) { const d = document.createElement('small'); d.textContent = sub; this.q.big.append(d); } this.q.big.style.opacity = 1; clearTimeout(this.bigT); this.bigT = setTimeout(() => { this.q.big.style.opacity = 0; }, s * 1000); }
  /** Chữ số bay lên tại điểm p của thế giới. */
  num(text, p, cls = '', size = 1.5, life = 1.3) { const d = document.createElement('div'); d.className = 'num ' + cls; d.textContent = text; d.style.fontSize = `${size}em`; this.q.fly.appendChild(d); const n = { d, p: p.clone(), t: 0, life, dx: (Math.random() - 0.5) * 24 }; this.nums.push(n); return n; }
  at(p, cam) { const v = this.sea.world(p, this.v).project(cam); return [(v.x * mirror.k * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, v.z]; }
  /** list: [{key, p: Vector3 trên đầu tàu, f: phần máu hoặc null, cls}] — thanh máu khi thấy, mũi tên chỉ hướng khi ở ngoài khung hình. */
  track(list, cam) {
    const seen = new Set();
    for (const { key, p, f, cls, way } of list) {
      seen.add(key);
      let m = this.marks.get(key);
      if (!m) { m = { bar: document.createElement('div'), way: document.createElement('div') }; m.bar.className = `foe ${cls}`; m.bar.innerHTML = '<div></div>'; m.way.className = `way ${cls}`; this.q.fly.append(m.bar, m.way); this.marks.set(key, m); }
      const [x, y] = this.at(p, cam), W = innerWidth, H = innerHeight, on = x > 0 && x < W && y > 0 && y < H;
      m.bar.style.display = on && f !== null ? '' : 'none'; m.way.style.display = on || !way ? 'none' : '';
      if (on) { m.bar.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; m.bar.firstChild.style.width = `${Math.max(0, f ?? 0) * 100}%`; } else {
        const a = Math.atan2(y - H / 2, x - W / 2), k = Math.min((W / 2 - 34) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - 34) / Math.abs(Math.sin(a) || 1e-3)), job = this.job ??= this.q.name.parentNode.getBoundingClientRect(), under = W / 2 + Math.cos(a) * k < job.right + 20 && H / 2 + Math.sin(a) * k < job.bottom + 20;
        m.way.style.transform = `translate(${(W / 2 + Math.cos(a) * k).toFixed(1)}px,${(under ? job.bottom + 22 : Math.min(H - 34 - (Math.abs(Math.cos(a) * k) < W * 0.2 ? 0.09 * H : 0), H / 2 + Math.sin(a) * k)).toFixed(1)}px) translate(-50%,-50%) rotate(${a.toFixed(3)}rad)`;
      }
    }
    for (const [k, m] of this.marks) if (!seen.has(k)) { m.bar.remove(); m.way.remove(); this.marks.delete(k); }
  }
  update(dt, cam) {
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.t += dt;
      if (n.t > n.life) { n.d.remove(); this.nums.splice(i, 1); continue; }
      const [x, y] = this.at(n.p, cam), pop = n.t < 0.1 ? 0.5 + n.t * 8 : Math.max(1, 1.3 - (n.t - 0.1) * 2.4);
      n.d.style.transform = `translate(${(x + n.dx * n.t).toFixed(1)}px,${(y - n.t * 42).toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`; n.d.style.opacity = n.t > n.life - 0.4 ? (n.life - n.t) / 0.4 : 1;
    }
  }
  hide() { this.el.style.display = 'none'; }
  /** Hải đồ tròn góc trái dưới, 640 m quanh tàu: đất, đảo, tàu cướp ở gần (chấm đỏ), tàu mình (mũi tên). Bến (vuông trắng), việc đang làm (thoi vàng), hang trùm (đầu lâu) ở xa thì nằm trên vành. */
  chart(dt, goal) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.12;
    const c = this.cx, S = 264, HALF = S / 2, D = 1.5, K = HALF / 320, { me, home, foes, loot, t } = this.sea, n = Math.round((2 * HALF_MAP) / D / 2);
    if (!this.base) {
      const b = this.base = document.createElement('canvas'); b.width = b.height = n; const g = b.getContext('2d'), im = g.createImageData(n, n), m = (2 * HALF_MAP) / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = shoreAt(MID.x - HALF_MAP + (i + 0.5) * m, MID.z - HALF_MAP + (j + 0.5) * m); im.data.set(q < -5 ? [104, 122, 62, 255] : q < 0 ? [214, 188, 128, 255] : q < 9 ? [70, 140, 138, 255] : [30, 74, 100, 255], (j * n + i) * 4); }
      g.putImageData(im, 0, 0);
    }
    const X = (x) => HALF + (x - me.pos.x) * K, Z = (z) => HALF + (z - me.pos.z) * K, rim = (p) => { const x = (p.x - me.pos.x) * K, z = (p.z - me.pos.z) * K, l = Math.hypot(x, z), k = l > HALF - 18 ? (HALF - 18) / l : 1; return [HALF + x * k, HALF + z * k]; };
    c.fillStyle = '#1e4a64'; c.fillRect(0, 0, S, S); { const w = X(MID.x - HALF_MAP), h = Z(130); if (w > 0 && h > 0) { c.fillStyle = 'rgb(104,122,62)'; c.fillRect(0, 0, w + 1, h); } } c.imageSmoothingEnabled = false;
    c.drawImage(this.base, X(MID.x - HALF_MAP), Z(MID.z - HALF_MAP), 2 * HALF_MAP * K, 2 * HALF_MAP * K);
    // ngoài mép là biển động, tàu không đi tiếp được
    c.strokeStyle = '#d9c08a'; c.lineWidth = 2; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(X(MID.x - HALF_MAP), Z(MID.z - HALF_MAP)); c.lineTo(X(MID.x + HALF_MAP), Z(MID.z - HALF_MAP)); c.lineTo(X(MID.x + HALF_MAP), Z(MID.z + HALF_MAP)); c.lineTo(X(MID.x - HALF_MAP), Z(MID.z + HALF_MAP)); c.stroke(); c.setLineDash([]);
    const dot = (p, r, col) => { c.fillStyle = '#2a120a'; c.beginPath(); c.arc(X(p.x), Z(p.z), r + 1.6, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(X(p.x), Z(p.z), r, 0, 7); c.fill(); };
    for (const l of loot) if (l.kind === 'chest') dot(l.m.position, 4, '#ffd26a');
    for (const f of foes) if (f.sunk === undefined && f.pos.distanceTo(me.pos) < 190) dot(f.pos, f.k.boss ? 8 : 5, '#e2432e');
    c.font = '700 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of this.sea.lairs) if (b.out && foes.some((f) => f.k.boss && f.band === b && f.sunk === undefined)) { const [x, z] = rim(b); c.lineWidth = 6; c.strokeStyle = '#2a120a'; c.fillStyle = '#ffb08a'; c.strokeText('☠', x, z); c.fillText('☠', x, z); }
    c.lineWidth = 3; c.strokeStyle = '#3a2408';
    if (goal) { c.save(); c.translate(...rim(goal.pos)); c.rotate(Math.PI / 4); const r = 8 + Math.sin(t * 5); c.fillStyle = '#ffd26a'; c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeRect(-r, -r, 2 * r, 2 * r); c.restore(); }
    { const [x, z] = rim(home); c.fillStyle = '#fff6dc'; c.fillRect(x - 7, z - 7, 14, 14); c.strokeRect(x - 7, z - 7, 14, 14); }
    c.save(); c.translate(HALF, HALF); c.rotate(me.h); c.fillStyle = '#fff6dc'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, 9); c.lineTo(-6, 0); c.lineTo(-10, -9); c.closePath(); c.fill(); c.stroke(); c.restore();
    this.set('where', region(me.pos));
  }
  free() { clearTimeout(this.bigT); clearTimeout(this.tipT); removeEventListener('resize', this.fit); this.el.remove(); this.pan.remove(); }
}
