// Bảng nhỏ khi cưỡi, thuần và đua ngựa, nằm trong khung 480 x 270 của giao diện chung (engine/ui.js).
import { mirror } from '../engine/mirror.js';

const CSS = /* css */`
#hs { position: absolute; inset: 0; } #hs > div { position: absolute; }
#hs .st { left: 192px; top: 236px; width: 96px; height: 8px; } #hs .st .fill { background: linear-gradient(#f0c95a, #b9791f); } #hs .st.low .fill { background: linear-gradient(#ef6a4a, #a3281a); } #hs .st.go .fill { background: linear-gradient(#fff2b0, #f0a030); }
#hs .nm { left: 160px; width: 160px; top: 226px; text-align: center; font-size: 7px; color: #ffe8a8; }
#hs .fr { left: 192px; top: 217px; width: 96px; } #hs .fr .bar { position: absolute; left: 0; top: 0; width: 96px; height: 6px; } #hs .fr .fill { background: linear-gradient(#c79be8, #6f3f9c); } #hs .fr.hot .fill { background: linear-gradient(#ff8a6a, #b3261c); } #hs .fr b { position: absolute; right: 100%; margin-right: 5px; top: -3px; font-size: 7px; font-weight: 600; color: #e6ccff; white-space: nowrap; } #hs .fr.hot b { color: #ff9a80; } #hs .fr.hot { animation: hsfr .16s infinite alternate; } @keyframes hsfr { to { margin-left: 1.5px; } }
#hs .fr.far, #hs .fr.far .bar { width: 40px; } #hs .fr.far { margin-left: -20px; } #hs .fr.far b { right: auto; left: 0; width: 40px; text-align: center; top: -10px; }
#hs .ch { left: 292px; top: 234px; display: flex; gap: 2px; } #hs .ch i { width: 9px; height: 9px; } #hs .ch svg { width: 9px; height: 9px; display: block; } #hs .ch .no { opacity: .25; }
#hs .note { left: 90px; width: 300px; top: 74px; text-align: center; font-size: 9px; color: #ffe8a8; transition: opacity .4s; opacity: 0; }
#hs .eye { width: 34px; margin-left: -17px; } #hs .eye .bar { left: 0; top: 0; width: 34px; height: 5px; } #hs .eye .fill { background: #e8b84a; } #hs .eye.hot .fill { background: #e2483a; }
#hs .eye b { position: absolute; left: 0; width: 34px; top: -11px; text-align: center; font-size: 9px; color: #fff6dc; font-weight: 700; } #hs .eye.look b { color: #ff7a5a; }
#hs .bal { left: 165px; top: 196px; width: 150px; height: 26px; }
#hs .bal .run { position: absolute; left: 0; top: 0; width: 150px; height: 9px; background: linear-gradient(90deg, #a3281a 0 14%, #b9791f 14% 34%, #4c8a3f 34% 66%, #b9791f 66% 86%, #a3281a 86%); border: 1px solid #c9a24a; box-shadow: 0 0 0 1px #2a1a10; box-sizing: border-box; }
#hs .bal .pin { position: absolute; top: -3px; width: 4px; height: 15px; margin-left: -2px; background: #fff6dc; box-shadow: 0 0 0 1px #2a1a10; } #hs .bal .bar { left: 0; top: 15px; width: 150px; height: 8px; } #hs .bal .bar .fill { background: linear-gradient(#9fe07a, #4a963a); }
#hs .pos { left: 8px; top: 48px; font-size: 26px; color: #ffe08a; line-height: 1; } #hs .pos small { font-size: 11px; color: #fff6dc; } #hs .lap { left: 9px; top: 77px; font-size: 8px; color: #fff6dc; line-height: 1.35; white-space: pre; }
#hs .map { left: 6px; top: 188px; width: 76px; height: 76px; } #hs .map canvas { width: 76px; height: 76px; }
#hs .big { left: 0; width: 480px; top: 92px; text-align: center; font-size: 34px; color: #ffe08a; text-shadow: 0 0 2px #221d2e, 2px 2px 0 #221d2e, -1px -1px 0 #221d2e, 1px -1px 0 #221d2e, -1px 1px 0 #221d2e; opacity: 0; transition: opacity .25s; }
#hs .tip { right: 6px; bottom: 34px; text-align: right; font-size: 6.5px; line-height: 1.45; color: #f2ebdb; transition: opacity 1s; }
#hs .tag { font-size: 6px; color: #fff6dc; transform: translate(-50%, -100%); white-space: nowrap; }
`;
const HEART = '<svg viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="#221d2e" d="M1 1h3v1h1V1h3v1h1v3H8v1H7v1H6v1H5v1H4V8H3V7H2V6H1V5H0V2h1z"/><path fill="#e2483a" d="M1 2h3v1h1V2h3v3H7v1H6v1H5v1H4V7H3V6H2V5H1z"/><path fill="#ffb3a0" d="M2 2h1v1H2z"/></svg>';

export class HorseHud {
  constructor(H) {
    this.H = H; this.ui = H.ch.g.ui;
    if (!document.getElementById('hs-css')) { const st = document.createElement('style'); st.id = 'hs-css'; st.textContent = CSS; document.head.appendChild(st); }
    const el = this.el = document.createElement('div'); el.id = 'hs';
    el.innerHTML = `<div class="nm ol"></div><div class="bar st"><div class="fill"></div></div><div class="fr" style="display:none"><b class="ol">Sợ hãi</b><div class="bar"><div class="fill"></div></div></div><div class="ch"></div><div class="eye" style="display:none"><b class="ol"></b><div class="bar"><div class="fill"></div></div></div>
      <div class="bal" style="display:none"><div class="run"></div><div class="pin"></div><div class="bar"><div class="fill"></div><div class="tag ol" style="position:static;transform:none"></div></div></div>
      <div class="pos ol"></div><div class="lap ol"></div><div class="map" style="display:none"><canvas width="304" height="304"></canvas></div><div class="big"></div><div class="note ol"></div><div class="tip ol"></div><div class="tags" style="inset:0"></div>`;
    H.ch.hud.ui.root.prepend(el);
    const $ = (q) => el.querySelector(q);
    this.q = { nm: $('.nm'), st: $('.st'), stf: $('.st .fill'), fr: $('.fr'), frF: $('.fr .fill'), ch: $('.ch'), eye: $('.eye'), eyeB: $('.eye b'), eyeF: $('.eye .fill'), bal: $('.bal'), pin: $('.pin'), balF: $('.bal .fill'), pos: $('.pos'), lap: $('.lap'), map: $('.map'), big: $('.big'), note: $('.note'), tip: $('.tip'), tags: $('.tags') };
    this.cx = $('canvas').getContext('2d'); this.tags = [];
    this.ride(null);
  }
  put(k, v) { if (this.q[k]._v !== v) { this.q[k]._v = v; this.q[k].innerHTML = v; } }
  show(k, on) { const d = on ? '' : 'none'; if (this.q[k].style.display !== d) this.q[k].style.display = d; }
  /** Thanh thể lực của ngựa đang cưỡi. */
  ride(r) {
    for (const k of ['nm', 'st']) this.show(k, !!r);
    if (!r) { this.put('tip', ''); return; }
    this.put('nm', r.name); this.q.stf.style.width = `calc(${r.k * 100}% - ${r.k > 0 ? 2 : 0}px)`; this.q.st.classList.toggle('low', r.tired); this.q.st.classList.toggle('go', r.boost);
  }
  /** Thanh sợ hãi: dưới màn khi đang cưỡi, trên đầu ngựa (at) khi nó đứng chờ; null để cất. */
  fear(v, at) {
    this.show('fr', v !== null);
    if (v === null) return;
    const { fr, frF } = this.q; fr.classList.toggle('far', !!at); fr.classList.toggle('hot', v > 0.55);
    fr.style.left = at ? `${at.x}px` : ''; fr.style.top = at ? `${at.y}px` : ''; frF.style.width = `calc(${v * 100}% - ${v > 0.03 ? 2 : 0}px)`;
  }
  tip(html, secs = 14) { this.put('tip', html); this.q.tip.style.opacity = 1; clearTimeout(this.tipT); this.tipT = setTimeout(() => { this.q.tip.style.opacity = 0; }, secs * 1000); }
  cheer(left, all) { this.put('ch', all ? Array.from({ length: all }, (_, i) => `<i class="${i < left ? '' : 'no'}">${HEART}</i>`).join('') : ''); }
  note(t, secs = 2.6) { this.q.note.textContent = t; this.q.note.style.opacity = 1; clearTimeout(this.noteT); this.noteT = setTimeout(() => { this.q.note.style.opacity = 0; }, secs * 1000); }
  /** Thanh cảnh giác trên đầu con ngựa hoang gần nhất. */
  wary(w, at) {
    this.show('eye', !!w);
    if (!w) return;
    this.q.eye.style.left = `${at.x}px`; this.q.eye.style.top = `${at.y}px`;
    const look = w.state === 'nhìn', love = w.state === 'lại';
    this.put('eyeB', love ? '♥' : look ? '!' : w.alarm > 0.05 ? '…' : ''); this.q.eye.classList.toggle('look', look || love); this.q.eye.classList.toggle('hot', w.alarm > 0.6);
    this.q.eyeF.style.width = `calc(${w.alarm * 100}% - ${w.alarm > 0.02 ? 2 : 0}px)`;
  }
  balance(lean, done) { this.show('bal', lean !== null); if (lean === null) return; this.q.pin.style.left = `${75 + Math.max(-1, Math.min(1, lean)) * 74}px`; this.q.balF.style.width = `calc(${done * 100}% - ${done > 0.02 ? 2 : 0}px)`; }
  big(t, secs = 0.8) { this.q.big.textContent = t; this.q.big.style.opacity = 1; clearTimeout(this.bigT); this.bigT = setTimeout(() => { this.q.big.style.opacity = 0; }, secs * 1000); }
  /** Bảng lúc đua: {place, of, lap, laps, time, warn} hoặc null để cất. */
  race(r) {
    this.show('map', !!r);
    if (!r) { this.put('pos', ''); this.put('lap', ''); this.cheer(0, 0); for (const t of this.tags) t.remove(); this.tags = []; this.base = null; return; }
    this.put('pos', `${r.place}<small>/${r.of}</small>`); this.put('lap', `${r.laps > 1 ? `Vòng ${r.lap}/${r.laps}\n` : ''}${r.time}`);
  }
  /** Sơ đồ đường đua; dots: [{x, z, c, me}]. */
  chart(course, dots) {
    const c = this.cx, S = 304;
    if (!this.base) {
      const X = course.pts.map((p) => p.x * mirror.k), Z = course.pts.map((p) => p.z), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), k = (S - 44) / Math.max(x1 - x0, z1 - z0);
      this.base = { X: (x) => S / 2 + (x * mirror.k - (x0 + x1) / 2) * k, Z: (z) => S / 2 + (z - (z0 + z1) / 2) * k };
    }
    const { X, Z } = this.base;
    c.clearRect(0, 0, S, S); c.lineJoin = 'round';
    for (const [w, col] of [[24, '#2a1a10'], [18, '#c9a24a'], [13, '#6b4d30']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); course.pts.forEach((p, i) => (i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z)))); c.closePath(); c.stroke(); }
    const q = course.pts[0]; c.fillStyle = '#fff6dc'; c.save(); c.translate(X(q.x), Z(q.z)); c.rotate(Math.atan2(q.tz, q.tx * mirror.k)); c.fillRect(-3, -10, 6, 20); c.restore();
    for (const d of dots) { c.fillStyle = '#1c120a'; c.beginPath(); c.arc(X(d.x), Z(d.z), d.me ? 13 : 9, 0, 7); c.fill(); c.fillStyle = d.c; c.beginPath(); c.arc(X(d.x), Z(d.z), d.me ? 10 : 6.5, 0, 7); c.fill(); }
  }
  /** Tên trên đầu đối thủ: [{name, at: {x, y}}]. */
  names(list) {
    while (this.tags.length < list.length) { const d = document.createElement('div'); d.className = 'tag ol'; d.style.position = 'absolute'; this.q.tags.append(d); this.tags.push(d); }
    list.forEach((l, i) => { const d = this.tags[i]; d.style.display = l.at.x > 0 && l.at.x < 480 && l.at.y > 10 && l.at.y < 262 ? '' : 'none'; if (d.textContent !== l.name) d.textContent = l.name; d.style.left = `${l.at.x}px`; d.style.top = `${l.at.y}px`; });
  }
  dispose() { for (const k of ['tipT', 'noteT', 'bigT']) clearTimeout(this[k]); this.el.remove(); }
}
