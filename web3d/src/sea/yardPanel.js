// Bảng ở xưởng đóng tàu: chọn, mua, sửa tàu và lắp linh kiện nâng cấp. Dùng chuột, hoặc phím mũi tên / WASD, F để chọn, Esc để đóng.
import { tree } from '../ch1/gd.js';
import { SaveManager } from '../ch1/saveManager.js';
import { PARTS, SHIPS, UPGRADES, fitted, partsFor, repairCost, shipOf, upgradeCost } from './data.js';
import { icon } from './partIcons.js';
import { g } from './quest.js';

const CSS = /* css */`
#yard { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; background: rgba(6,10,18,.55); font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #f3e8cc; font-size: calc(var(--k) * 7px); }
#yard .win { width: 64em; background: linear-gradient(#1d2836f5, #111927f5); border: .14em solid #b8893c; border-radius: .7em; box-shadow: 0 .6em 2.4em #000a, inset 0 0 0 .14em #0006; padding: 1.1em 1.3em 1em; }
#yard h2 { margin: 0; font-size: 1.5em; color: #ffd98a; display: flex; align-items: center; } #yard h2 span { margin-left: auto; font-size: .74em; color: #ffe27a; } #yard h2 em { font-style: normal; font-size: .62em; font-weight: 400; color: #b9c4cf; margin-left: 1em; }
#yard .btn { cursor: pointer; border: .1em solid #6d5a36; border-radius: .4em; background: #2b3747; color: #f3e8cc; font: inherit; padding: .38em .8em; text-align: center; }
#yard .btn:not(.off):hover, #yard .btn.at { border-color: #ffd26a; box-shadow: 0 0 0 .14em #ffd26a66; } #yard .btn.go { background: linear-gradient(#c98f35, #94601c); border-color: #f0c266; color: #fff8e2; font-weight: 700; } #yard .btn.off { background: #232a35; color: #8b93a0; border-color: #3d4654; font-weight: 400; }
#yard .ships { display: flex; gap: .7em; margin: .8em 0; } #yard .ships .btn { flex: 1; text-align: left; padding: .5em .8em; } #yard .ships b { display: block; font-size: 1.12em; } #yard .ships small { color: #b9c4cf; font-size: .86em; } #yard .ships .on { background: #3a4a35; border-color: #a8c46a; }
#yard .stat { display: flex; gap: 1.6em; align-items: center; padding: .5em .8em; background: #0b121cbb; border-radius: .4em; min-height: 2.9em; } #yard .stat div b { font-size: 1.2em; color: #fff3cf; margin-left: .35em; } #yard .stat .btn { margin-left: auto; } #yard .stat .btn + .btn { margin-left: 0; }
#yard .ups { display: grid; grid-template-columns: repeat(4, 1fr); gap: .7em; margin: .8em 0; }
#yard .up { background: #0b121cbb; border: .1em solid #3f4d5e; border-radius: .5em; padding: .6em .7em .7em; display: flex; flex-direction: column; } #yard .up.rare { border-color: #8a5cc0; background: #1c1230cc; }
#yard .up h3 { margin: 0; font-size: 1.1em; color: #ffd98a; display: flex; align-items: center; } #yard .up h3 i { margin-left: auto; font-style: normal; letter-spacing: .08em; font-size: .8em; color: #ffcf5a; } #yard .up h3 i u { text-decoration: none; color: #4a5768; }
#yard .up .next { font-weight: 700; margin-top: .3em; } #yard .up .gain { color: #a9e29a; font-size: .92em; min-height: 2.6em; } #yard .up .need { flex: 1; display: flex; flex-direction: column; gap: .15em; margin: .2em 0 .5em; }
#yard .row { display: flex; align-items: center; gap: .4em; font-size: .92em; } #yard .row svg { width: 2em; height: 2em; flex: none; } #yard .row b { margin-left: auto; color: #a9e29a; } #yard .row.miss b { color: #ff9a86; } #yard .row small { color: #cda8f0; display: block; font-size: .84em; }
#yard .bag { display: flex; flex-wrap: wrap; gap: .3em 1.2em; padding: .5em .8em; background: #0b121cbb; border-radius: .4em; } #yard .bag div { display: flex; align-items: center; gap: .3em; font-size: .9em; } #yard .bag svg { width: 1.9em; height: 1.9em; } #yard .bag .no { opacity: .38; } #yard .bag .rare { color: #dcb8ff; }
#yard .flash { animation: yardfit .7s; } @keyframes yardfit { 0% { background: #ffe9a8; } 100% { background: #0b121cbb; } }
`;
export class YardPanel {
  constructor(yard, id) {
    this.y = yard; this.id = id; this.sel = 0; tree.paused = true;
    if (!document.getElementById('yard-css')) { const st = document.createElement('style'); st.id = 'yard-css'; st.textContent = CSS; document.head.appendChild(st); }
    this.el = document.createElement('div'); this.el.id = 'yard'; document.body.appendChild(this.el);
    this.fit = () => this.el.style.setProperty('--k', Math.min(innerWidth / 480, innerHeight / 270));
    this.fit(); addEventListener('resize', this.fit);
    // đứng trước mọi phím của game cho tới khi đóng bảng
    addEventListener('keydown', this.onKey = (e) => { e.stopImmediatePropagation(); if (e.code !== 'F5' && e.code !== 'F12') e.preventDefault(); this.key(e); }, true);
    this.draw();
  }
  draw(flash) {
    const { y } = this, q = shipOf(this.id), own = y.own(q.id), cur = g('ship', ''), gold = SaveManager.gold(), up = y.up(q.id), f = fitted(q, up), have = y.parts(), left = y.hp(q.id), fix = repairCost(q, 1 - left);
    this.acts = [];
    const btn = (text, on, act, cls = '') => { this.acts.push(on ? act : null); return `<button class="btn ${cls} ${on ? '' : 'off'}" data-i="${this.acts.length - 1}">${text}</button>`; };
    const ships = SHIPS.map((k) => btn(`<b>${k.name}</b><small>${y.own(k.id) ? (k.id === cur ? 'đang dùng' : 'đã có') : `${k.price} vàng`} · ${k.guns} pháo mỗi mạn</small>`, true, () => { this.id = k.id; this.draw(); }, k.id === q.id ? 'on' : '')).join('');
    const stat = [['Máu tàu', own ? `${Math.round(f.hp * left)}/${f.hp}` : f.hp], ['Sát thương', f.dmg.toFixed(1).replace('.0', '')], ['Số đạn', `${f.guns} viên`], ['Tốc độ', f.speed.toFixed(1)]].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
    const side = !own ? btn(gold >= q.price ? `Mua · ${q.price} vàng` : `Mua · còn thiếu ${q.price - gold} vàng`, gold >= q.price, () => { this.close(); y.buy(q); }, 'go')
      : (left < 0.995 ? btn(`Sửa tàu · ${fix} vàng`, gold >= fix, () => { y.mend(q); this.draw(); }, 'go') : '') + (q.id === cur ? '' : btn('Dùng tàu này', true, () => { y.use(q); this.draw(); }, 'go'));
    const row = (k, n) => `<div class="row ${have[k] < n ? 'miss' : ''}">${icon(k)}<span>${PARTS[k].name}${PARTS[k].rare ? `<small>từ ${PARTS[k].from}</small>` : ''}</span><b>${have[k]}/${n}</b></div>`;
    const ups = UPGRADES.map((u) => {
      const lv = up[u.id], top = u.tiers.length, pips = `<i>${'◆'.repeat(lv)}<u>${'◆'.repeat(top - lv)}</u></i>`, cls = (lv + 1 >= u.from ? 'rare ' : '') + (flash === u.id ? 'flash' : '');
      if (lv >= top) return `<div class="up ${cls}"><h3>${u.name}${pips}</h3><div class="next">${u.tiers[top - 1]}</div><div class="gain">Đã tới bậc cao nhất.</div></div>`;
      const need = partsFor(u, lv + 1), c = upgradeCost(q, lv + 1), ok = need.every(([k, n]) => have[k] >= n);
      return `<div class="up ${cls}"><h3>${u.name}${pips}</h3><div class="next">${u.tiers[lv]}</div><div class="gain">${u.gain}</div><div class="need">${need.map(([k, n]) => row(k, n)).join('')}</div>${btn(!own ? 'Chưa có tàu này' : !ok ? 'Thiếu linh kiện' : gold < c ? `Thiếu ${c - gold} vàng` : `Lắp · ${c} vàng`, own && ok && gold >= c, () => { if (y.fit(q, u)) this.draw(u.id); }, 'go')}</div>`;
    }).join('');
    const bag = Object.keys(PARTS).map((k) => `<div class="${have[k] ? '' : 'no'} ${PARTS[k].rare ? 'rare' : ''}">${icon(k)}${PARTS[k].name} <b>${have[k]}</b></div>`).join('');
    this.el.innerHTML = `<div class="win"><h2>Xưởng Đóng Tàu<em>Đánh chìm tàu cướp để vớt linh kiện</em><span>${gold} vàng</span></h2><div class="ships">${ships}</div><div class="stat">${stat}${side}</div><div class="ups">${ups}</div><div class="bag">${bag}</div><div style="text-align:right;margin-top:.8em">${btn('Đóng (Esc)', true, () => this.close())}</div></div>`;
    for (const b of this.el.querySelectorAll('.btn')) b.onclick = () => { this.sel = +b.dataset.i; this.acts[this.sel]?.(); };
    this.sel = Math.min(this.sel, this.acts.length - 1); this.mark();
  }
  mark() { for (const b of this.el.querySelectorAll('.btn')) b.classList.toggle('at', +b.dataset.i === this.sel); }
  key(e) {
    const n = this.acts.length, step = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, KeyS: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1, KeyW: -1 }[e.code];
    if (step) { do this.sel = (this.sel + step + n) % n; while (!this.acts[this.sel]); this.mark(); } else if (e.repeat) return;
    else if (e.code === 'Escape') this.close();
    else if (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'Space') this.acts[this.sel]?.();
  }
  close() { removeEventListener('keydown', this.onKey, true); removeEventListener('resize', this.fit); this.el.remove(); tree.paused = false; }
}
