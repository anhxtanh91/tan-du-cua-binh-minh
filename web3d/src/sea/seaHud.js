// Bảng của hải chiến: nhiệm vụ góc trái trên, thanh máu dưới giữa, nút tàu góc phải dưới, số sát thương và vàng bay lên, thanh đỏ trên đầu tàu cướp.
import * as THREE from 'three';

const CSS = /* css */`
#sea { position: fixed; inset: 0; z-index: 6; pointer-events: none; font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #f6ecd0; font-size: calc(var(--k) * 8px); }
#sea .box { position: absolute; background: rgba(9,20,34,.86); border: 1px solid #b8893c; border-radius: 5px; box-shadow: 0 2px 6px #0008; }
#sea .job { left: 1em; top: 1em; padding: .7em 1.1em .8em; min-width: 14em; }
#sea .job b { display: block; color: #ffd98a; font-size: 1.05em; } #sea .job i { font-style: normal; font-weight: 700; font-size: 1.25em; margin-right: .6em; } #sea .job span { color: #e9dcb8; }
#sea .hull { left: 50%; bottom: 1.2em; transform: translateX(-50%); width: 24em; background: none; border: 0; box-shadow: none; text-align: center; }
#sea .bar2 { height: .75em; background: #10190fcc; border: 1px solid #0a0f0a; border-radius: 3px; overflow: hidden; } #sea .bar2 div { height: 100%; }
#sea .hp div { background: linear-gradient(#b8f08a, #6fbf4a); } #sea .hp.low div { background: linear-gradient(#ffb08a, #d8432e); }
#sea .rl { height: .35em; margin-top: .25em; } #sea .rl div { background: #ffd26a; } #sea .rl.ok div { background: #fff3b8; }
#sea .hull small { display: block; margin-bottom: .2em; font-size: .85em; font-weight: 600; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#sea .port { right: 1.1em; bottom: 1.1em; width: 4.6em; height: 4.6em; border-radius: 50%; border-width: 2px; pointer-events: auto; cursor: pointer; display: flex; align-items: center; justify-content: center; } #sea .port:hover { border-color: #ffe6a0; }
#sea .port svg { width: 62%; } #sea .tip { position: absolute; right: 8.6em; bottom: 1.5em; text-align: right; line-height: 1.5; font-size: .82em; text-shadow: 0 1px 2px #000, 0 0 3px #000; }
#sea .num { position: absolute; left: 0; top: 0; font-weight: 800; white-space: nowrap; color: #ffe27a; -webkit-text-stroke: .22em #3a2408; paint-order: stroke fill; } #sea .num.me { color: #ff9a86; } #sea .num.heal { color: #b9f29a; }
#sea .foe { position: absolute; left: 0; top: 0; width: 5em; height: .42em; background: #2b0d0dcc; border: 1px solid #1a0707; } #sea .foe div { height: 100%; background: #e2383a; } #sea .foe.ally div { background: #6fcf5a; }
#sea .way { position: absolute; left: 0; top: 0; width: 0; height: 0; border: .55em solid transparent; border-left: 1.2em solid #e2483a; border-right: 0; transform-origin: 40% 50%; filter: drop-shadow(0 1px 1px #000); } #sea .way.loot { border-left-color: #ffd26a; } #sea .way.ally { border-left-color: #7fdc6a; }
#sea .big { position: absolute; left: 0; right: 0; top: 11%; text-align: center; font-size: 2em; font-weight: 800; color: #ffe8a8; text-shadow: 0 2px 0 #3a2408, 0 0 8px #000; opacity: 0; transition: opacity .5s; } #sea .big small { display: block; font-size: .5em; font-weight: 600; color: #f1e6c8; margin-top: .3em; }
#sea .boss { left: 50%; top: 1em; width: 30em; transform: translateX(-50%); padding: .35em .7em .5em; text-align: center; font-size: .95em; color: #ffcfc0; } #sea .boss .bar2 div { background: linear-gradient(#ff7a5a, #b0202c); }
`;
const SHIP = '<svg viewBox="0 0 32 32" fill="#f6ecd0"><path d="M4 22h24l-4 6H8z"/><path d="M15 3v17H6c1-7 4-13 9-17zM17 6c5 3 8 8 9 14h-9z"/></svg>';
export const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)} phút${s % 60 >= 1 ? ` ${Math.floor(s % 60)}` : ''}` : `${Math.max(0, Math.ceil(s))} giây`);

export class SeaHud {
  constructor(onPort) {
    if (!document.getElementById('sea-css')) { const st = document.createElement('style'); st.id = 'sea-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = this.el = document.createElement('div');
    el.id = 'sea';
    el.innerHTML = `<div class="box job"><b></b><i></i><span></span></div>
      <div class="box boss" style="display:none"><span></span><div class="bar2"><div></div></div></div>
      <div class="box hull"><small></small><div class="bar2 hp"><div></div></div><div class="bar2 rl"><div></div></div></div>
      <div class="tip">WASD: lái tàu &nbsp; Chuột trái / Space: bắn<br>Shift: căng buồm &nbsp; H: về cảng</div>
      <div class="box port" title="Về cảng (H)">${SHIP}</div><div class="big"></div><div class="fly"></div>`;
    document.body.appendChild(el);
    const $ = (q) => el.querySelector(q);
    this.q = { name: $('.job b'), n: $('.job i'), t: $('.job span'), ship: $('.hull small'), hp: $('.hp'), hpf: $('.hp div'), rl: $('.rl'), rlf: $('.rl div'), big: $('.big'), fly: $('.fly'), boss: $('.boss'), bossN: $('.boss span'), bossF: $('.boss .bar2 div'), tip: $('.tip') };
    $('.port').addEventListener('mousedown', (e) => { e.stopPropagation(); onPort(); });
    this.nums = []; this.v = new THREE.Vector3(); this.marks = new Map();
    this.fit = () => el.style.setProperty('--k', Math.max(0.9, Math.min(innerWidth / 480, innerHeight / 270) * 0.72));
    this.fit(); addEventListener('resize', this.fit);
  }
  set(k, v) { if (this.q[k].textContent !== v) this.q[k].textContent = v; }
  hull(name, hp, max, reload) { this.set('ship', `${name}  ${Math.ceil(hp)}/${max}`); this.q.hpf.style.width = `${Math.max(0, hp / max) * 100}%`; this.q.hp.classList.toggle('low', hp < max * 0.3); this.q.rlf.style.width = `${reload * 100}%`; this.q.rl.classList.toggle('ok', reload >= 1); }
  boss(f) { this.q.boss.style.display = f ? '' : 'none'; if (f) { this.set('bossN', f.k.name); this.q.bossF.style.width = `${Math.max(0, f.hp / f.max) * 100}%`; } }
  big(text, sub = '', s = 2.6) { this.q.big.innerHTML = ''; this.q.big.append(text); if (sub) { const d = document.createElement('small'); d.textContent = sub; this.q.big.append(d); } this.q.big.style.opacity = 1; clearTimeout(this.bigT); this.bigT = setTimeout(() => { this.q.big.style.opacity = 0; }, s * 1000); }
  /** Chữ số bay lên tại điểm p của thế giới. */
  num(text, p, cls = '', size = 1.5) { const d = document.createElement('div'); d.className = 'num ' + cls; d.textContent = text; d.style.fontSize = `${size}em`; this.q.fly.appendChild(d); const n = { d, p: p.clone(), t: 0, dx: (Math.random() - 0.5) * 24 }; this.nums.push(n); return n; }
  at(p, cam) { const v = this.v.copy(p).project(cam); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight, v.z]; }
  /** list: [{key, p: Vector3 trên đầu tàu, f: phần máu hoặc null, cls}] — thanh máu khi thấy, mũi tên chỉ hướng khi ở ngoài khung hình. */
  track(list, cam) {
    const seen = new Set();
    for (const { key, p, f, cls } of list) {
      seen.add(key);
      let m = this.marks.get(key);
      if (!m) { m = { bar: document.createElement('div'), way: document.createElement('div') }; m.bar.className = `foe ${cls}`; m.bar.innerHTML = '<div></div>'; m.way.className = `way ${cls}`; this.q.fly.append(m.bar, m.way); this.marks.set(key, m); }
      const [x, y] = this.at(p, cam), W = innerWidth, H = innerHeight, on = x > 0 && x < W && y > 0 && y < H;
      m.bar.style.display = on && f !== null ? '' : 'none'; m.way.style.display = on ? 'none' : '';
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
      if (n.t > 1.3) { n.d.remove(); this.nums.splice(i, 1); continue; }
      const [x, y] = this.at(n.p, cam), pop = n.t < 0.1 ? 0.5 + n.t * 8 : Math.max(1, 1.3 - (n.t - 0.1) * 2.4);
      n.d.style.transform = `translate(${(x + n.dx * n.t).toFixed(1)}px,${(y - n.t * 42).toFixed(1)}px) translate(-50%,-50%) scale(${pop.toFixed(2)})`; n.d.style.opacity = n.t > 0.9 ? (1.3 - n.t) / 0.4 : 1;
    }
  }
  free() { clearTimeout(this.bigT); removeEventListener('resize', this.fit); this.el.remove(); }
}
