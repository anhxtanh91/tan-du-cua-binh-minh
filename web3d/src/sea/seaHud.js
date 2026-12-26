// Bảng của hải chiến: nhiệm vụ góc trái trên, thanh máu dưới giữa, nút tàu góc phải dưới, số sát thương và vàng bay lên, thanh đỏ trên đầu tàu cướp.
import * as THREE from 'three';
import { mirror } from '../engine/mirror.js';
import { PARTS } from './data.js';
import { icon } from './partIcons.js';
import { HALF_MAP, MID, shoreAt } from './islands.js';

const CSS = /* css */`
#sea { position: fixed; inset: 0; z-index: 6; pointer-events: none; font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #f6ecd0; font-size: calc(var(--k) * 8px); }
#sea .box { position: absolute; background: rgba(9,20,34,.86); border: 1px solid #b8893c; border-radius: 5px; box-shadow: 0 2px 6px #0008; }
#sea .job { left: 1em; top: 10.2em; padding: .7em 1.1em .8em; min-width: 14em; }
#sea .job b { display: block; color: #ffd98a; font-size: 1.05em; } #sea .job i { font-style: normal; font-weight: 700; font-size: 1.25em; margin-right: .6em; } #sea .job span { color: #e9dcb8; }
#sea .hold { display: flex; flex-wrap: wrap; gap: .25em .7em; max-width: 15em; margin-top: .5em; font-size: .9em; } #sea .hold:empty { display: none; } #sea .hold div { display: flex; align-items: center; gap: .2em; font-weight: 700; } #sea .hold svg { width: 1.7em; height: 1.7em; }
#sea .hull { left: 50%; bottom: 1.2em; transform: translateX(-50%); width: 24em; background: none; border: 0; box-shadow: none; text-align: center; }
#sea .bar2 { height: .75em; background: #10190fcc; border: 1px solid #0a0f0a; border-radius: 3px; overflow: hidden; } #sea .bar2 div { height: 100%; }
#sea .hp div { background: linear-gradient(#b8f08a, #6fbf4a); } #sea .hp.low div { background: linear-gradient(#ffb08a, #d8432e); }
#sea .rl { height: .35em; margin-top: .25em; } #sea .rl div { background: #ffd26a; } #sea .rl.ok div { background: #fff3b8; }
#sea .hull small { display: block; margin-bottom: .2em; font-size: .85em; font-weight: 600; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#sea .map { left: 1em; bottom: 1em; width: 13em; height: 13em; padding: 0; overflow: hidden; } #sea .map canvas { width: 100%; height: 100%; display: block; }
#sea .tip { position: absolute; right: 1.5em; bottom: 1.5em; text-align: right; line-height: 1.5; font-size: .82em; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#sea .num { position: absolute; left: 0; top: 0; font-weight: 800; white-space: nowrap; color: #ffe27a; -webkit-text-stroke: .22em #3a2408; paint-order: stroke fill; } #sea .num.me { color: #ff9a86; } #sea .num.item { color: #bfe6ff; } #sea .num.part { color: #ffd9a0; } #sea .num.rare { color: #e7b0ff; -webkit-text-stroke-color: #3a0f56; } #sea .num.heal { color: #b9f29a; }
#sea .foe { position: absolute; left: 0; top: 0; width: 5em; height: .42em; background: #2b0d0dcc; border: 1px solid #1a0707; } #sea .foe div { height: 100%; background: #e2383a; } #sea .foe.ally div { background: #6fcf5a; }
#sea .way { position: absolute; left: 0; top: 0; width: 0; height: 0; border: .55em solid transparent; border-left: 1.2em solid #e2483a; border-right: 0; transform-origin: 40% 50%; filter: drop-shadow(0 1px 1px #000); } #sea .way.loot { border-left-color: #ffd26a; } #sea .way.port { border-left-color: #f4ecd8; } #sea .way.ally { border-left-color: #7fdc6a; }
#sea .big { position: absolute; left: 0; right: 0; top: 21%; text-align: center; font-size: 2em; font-weight: 800; color: #ffe8a8; text-shadow: 0 2px 0 #3a2408, 0 0 8px #000; opacity: 0; transition: opacity .5s; } #sea .big small { display: block; font-size: .5em; font-weight: 600; color: #f1e6c8; margin-top: .3em; }
#sea .boss { left: 50%; top: 1em; width: 30em; transform: translateX(-50%); padding: .35em .7em .5em; text-align: center; font-size: .95em; color: #ffcfc0; } #sea .boss .bar2 div { background: linear-gradient(#ff7a5a, #b0202c); }
`;
export class SeaHud {
  constructor(sea) {
    this.sea = sea;
    if (!document.getElementById('sea-css')) { const st = document.createElement('style'); st.id = 'sea-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = this.el = document.createElement('div');
    el.id = 'sea';
    el.innerHTML = `<div class="box job"><b></b><i></i><span></span><div class="hold"></div></div>
      <div class="box boss" style="display:none"><span></span><div class="bar2"><div></div></div></div>
      <div class="box hull"><small></small><div class="bar2 hp"><div></div></div><div class="bar2 rl"><div></div></div></div>
      <div class="tip">WASD: lái tàu &nbsp; Chuột trái / Space: bắn<br>Shift: căng buồm &nbsp; F: nhặt đồ, cập bến</div>
      <div class="box map"><canvas width="260" height="260"></canvas></div><div class="big"></div><div class="fly"></div>`;
    document.body.appendChild(el);
    const $ = (q) => el.querySelector(q);
    this.q = { name: $('.job b'), n: $('.job i'), t: $('.job span'), ship: $('.hull small'), hp: $('.hp'), hpf: $('.hp div'), rl: $('.rl'), rlf: $('.rl div'), big: $('.big'), fly: $('.fly'), boss: $('.boss'), bossN: $('.boss span'), bossF: $('.boss .bar2 div'), tip: $('.tip'), hold: $('.hold') };
    this.cx = $('canvas').getContext('2d'); this.wait = 0;
    this.nums = []; this.v = new THREE.Vector3(); this.marks = new Map();
    this.fit = () => el.style.setProperty('--k', Math.max(0.9, Math.min(innerWidth / 480, innerHeight / 270) * 0.72));
    this.fit(); addEventListener('resize', this.fit);
  }
  set(k, v) { if (this.q[k].textContent !== v) this.q[k].textContent = v; }
  hull(name, hp, max, reload) { this.set('ship', `${name}  ${Math.ceil(hp)}/${max}`); this.q.hpf.style.width = `${Math.max(0, hp / max) * 100}%`; this.q.hp.classList.toggle('low', hp < max * 0.3); this.q.rlf.style.width = `${reload * 100}%`; this.q.rl.classList.toggle('ok', reload >= 1); }
  /** Linh kiện đang có trong khoang. */
  hold(n) { this.q.hold.innerHTML = Object.keys(PARTS).filter((k) => n[k]).map((k) => `<div title="${PARTS[k].name}">${icon(k)}${n[k]}</div>`).join(''); this.job = null; }
  boss(f) { this.q.boss.style.display = f ? '' : 'none'; if (f) { this.set('bossN', f.k.name); this.q.bossF.style.width = `${Math.max(0, f.hp / f.max) * 100}%`; } }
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
  /** Hải đồ góc trái dưới: đất, đảo, bến (vuông trắng), việc đang làm (thoi vàng), tàu cướp ở gần (chấm đỏ), tàu mình (mũi tên). */
  chart(dt, goal) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.12;
    const c = this.cx, S = 260, { me, home, foes, loot, t } = this.sea, X = (x) => ((x - MID.x) / HALF_MAP + 1) * S / 2, Z = (z) => ((z - MID.z) / HALF_MAP + 1) * S / 2;
    if (!this.base) {
      const b = this.base = document.createElement('canvas'); b.width = b.height = S; const g = b.getContext('2d'), im = g.createImageData(S, S);
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = shoreAt(MID.x + ((i + 0.5) / S * 2 - 1) * HALF_MAP, MID.z + ((j + 0.5) / S * 2 - 1) * HALF_MAP); im.data.set(q < -5 ? [122, 150, 74, 255] : q < 0 ? [222, 198, 138, 255] : q < 9 ? [62, 160, 158, 255] : [22, 62, 104, 255], (j * S + i) * 4); }
      g.putImageData(im, 0, 0);
    }
    c.drawImage(this.base, 0, 0);
    const dot = (p, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(X(p.x), Z(p.z), r, 0, 7); c.fill(); };
    for (const l of loot) if (l.kind === 'chest') dot(l.m.position, 3, '#ffd26a');
    for (const f of foes) if (f.sunk === undefined && f.pos.distanceTo(me.pos) < 170) dot(f.pos, f.k.boss ? 6 : 4, '#f0453a');
    c.font = '700 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of this.sea.lairs) if (b.out && foes.some((f) => f.k.boss && f.band === b && f.sunk === undefined)) { c.lineWidth = 5; c.strokeStyle = '#1a0508'; c.fillStyle = '#ff8a6a'; c.strokeText('☠', X(b.x), Z(b.z)); c.fillText('☠', X(b.x), Z(b.z)); }
    if (goal) { c.save(); c.translate(X(goal.pos.x), Z(goal.pos.z)); c.rotate(Math.PI / 4); const r = 6 + Math.sin(t * 5); c.fillStyle = '#ffd26a'; c.strokeStyle = '#4a2c08'; c.lineWidth = 2; c.fillRect(-r, -r, 2 * r, 2 * r); c.strokeRect(-r, -r, 2 * r, 2 * r); c.restore(); }
    c.fillStyle = '#fff6dc'; c.strokeStyle = '#3a2408'; c.lineWidth = 2; c.fillRect(X(home.x) - 5, Z(home.z) - 5, 10, 10); c.strokeRect(X(home.x) - 5, Z(home.z) - 5, 10, 10);
    c.save(); c.translate(X(me.pos.x), Z(me.pos.z)); c.rotate(me.h); c.fillStyle = '#e8fbff'; c.strokeStyle = '#0b2438'; c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, 6.5); c.lineTo(-4, 0); c.lineTo(-7, -6.5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  free() { clearTimeout(this.bigT); removeEventListener('resize', this.fit); this.el.remove(); }
}
