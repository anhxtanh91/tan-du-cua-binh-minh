// Bảng ở xưởng đóng tàu, cùng khung với menu game (ch1/gameMenu.js): thẻ gỗ bên trái chọn tàu, tờ giấy da giữa màn là việc làm được, cột phải là chỉ số tàu và linh kiện.
import { MOBILE } from '../engine/touch.js';
import { tree } from '../ch1/gd.js';
import { menuCss } from '../ch1/gameMenu.js';
import { SaveManager } from '../ch1/saveManager.js';
import { BASE } from '../materials.js';
import { PARTS, SHIPS, UPGRADES, fitted, partsFor, repairCost, upgradeCost } from './data.js';
import { icon } from './partIcons.js';
import { g } from './quest.js';

const U = `${BASE}ui/menu/`, CSS = menuCss.replaceAll('#gm', '#yard') + /* css */`
#yard { display: block; background: linear-gradient(90deg, #0d0905c0, #0d090590); box-shadow: 0 0 0 600px #0d0905a8; }
#yard .rows { height: 124px; } #yard .row { height: 17px; line-height: 17px; align-items: center; padding-left: 12px; } #yard .row .part { position: static; width: 13px; height: 13px; margin-right: 4px; }
#yard .row .pips { display: flex; gap: 2px; margin-right: 6px; } #yard .pips i { width: 5px; height: 5px; border: .7px solid #6b4a2b; transform: rotate(45deg); } #yard .pips i.on { background: #c0711c; border-color: #80331a; } #yard .pips i.gem { border-color: #7a3fae; } #yard .pips i.gem.on { background: #9a5ad0; }
#yard .row .b { width: 47px; text-align: right; } #yard .row.can .b { color: #3f6a1c; font-weight: 600; } #yard .cut { height: 1px; margin: 3px 6px 3px 10px; background: #9e753880; }
#yard .detail { white-space: normal; } #yard .detail b { color: #452914; } #yard .detail em { font-style: normal; color: #3f6a1c; font-weight: 600; } #yard .detail p { margin: 0 0 1px; }
#yard .need { display: flex; gap: 10px; margin-top: 3px; } #yard .need div { display: flex; align-items: center; gap: 3px; } #yard .need .part { position: static; width: 18px; height: 18px; } #yard .need span { line-height: 1.15; font-size: 7px; } #yard .need u { text-decoration: none; display: block; color: #3f6a1c; font-weight: 600; } #yard .need .miss u { color: #a3281a; } #yard .need small { font-size: 6px; color: #6c3a98; }
#yard .kv { position: absolute; left: 8px; right: 6px; display: flex; font-size: 7.5px; color: #dbccad; } #yard .kv b { margin-left: auto; font-weight: 400; color: #f2ebdb; } #yard .kv em { font-style: normal; color: #8fdc7a; margin-left: 3px; }
#yard .bag { left: 6px; top: 121px; width: 112px; } #yard .bag div { position: relative; display: flex; align-items: center; height: 15.5px; font-size: 7px; color: #dbccad; } #yard .bag .part { position: static; width: 13px; height: 13px; margin-right: 4px; } #yard .bag b { margin-left: auto; font-weight: 400; color: #f2ebdb; } #yard .bag .no { opacity: .42; } #yard .bag .rare { color: #d9b4f5; }
#yard .tab .own { position: absolute; left: auto; right: 14px; top: 4px; font-size: 6.5px; color: #b39a6c; }
`;
const num = (x) => String(Math.round(x * 10) / 10);
export class YardPanel {
  constructor(yard, id) {
    this.y = yard; this.ship = SHIPS.findIndex((q) => q.id === id); this.row = 0; this.said = ''; tree.paused = true;
    if (!document.getElementById('yard-css')) { const st = document.createElement('style'); st.id = 'yard-css'; st.textContent = CSS; document.head.appendChild(st); }
    const ui = yard.ch.hud.ui, el = this.el = document.createElement('div'); el.id = 'yard';
    el.innerHTML = `<div class="r left"><div class="r ol" style="left:10px;top:3px;font-size:11px;color:#f2d48c">Xưởng tàu</div><div class="line" style="left:6px;top:19px;width:110px;height:1px"></div>
        ${[...SHIPS.map((q) => q.name), 'Rời xưởng'].map((n, i) => `<div class="tab" data-i="${i}" style="top:${26 + i * 21}px"><img src="${U}tab.png"><span class="ol">${n}</span><span class="own ol"></span></div>`).join('')}</div>
      <div class="r right"><img src="${U}coin.png" style="left:9px;top:12px"><div class="r s9 ol gold" style="left:22px;top:9px;white-space:nowrap"></div><div class="line" style="left:6px;top:27px;width:110px;height:1px"></div><div class="r card" style="top:33px;height:76px"></div><div class="stat"></div><div class="r bag"></div></div>
      <div class="pane">${[[0, 0, 1, 1], [224, 0, -1, 1], [0, 224, 1, -1], [224, 224, -1, -1]].map(([x, y, a, b]) => `<img src="${U}corner.png" style="left:${x}px;top:${y}px;transform-origin:0 0;transform:scale(${a},${b})">`).join('')}
        <div class="title"></div><div class="line" style="left:12px;top:21px;width:200px;height:1px;opacity:.7"></div><div class="rows"></div><img class="rhand" src="${U}hand.png"><div class="line" style="left:12px;top:150px;width:200px;height:1px;opacity:.6"></div><div class="detail"></div></div>
      <div class="r foot"><div class="d ol"></div><div class="h ol">W/S: Chọn&ensp;A/D: Đổi tàu&ensp;F: Làm&ensp;Esc: Đóng</div></div>`;
    ui.root.insertBefore(el, ui.el.fade);
    this.$ = (s) => el.querySelector(s); this.tabs = [...el.querySelectorAll('.tab')];
    this.tabs.forEach((d, i) => { d.onclick = () => (i === SHIPS.length ? this.close() : this.pick(i)); });
    el.oncontextmenu = (e) => { e.preventDefault(); this.close(); };
    for (const ev of ['mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation());
    // đứng trước mọi phím của game cho tới khi đóng bảng
    addEventListener('keydown', this.onKey = (e) => { e.stopImmediatePropagation(); if (e.code !== 'F5' && e.code !== 'F12') e.preventDefault(); this.key(e); }, true);
    const wave = () => { if (!this.el.isConnected) return; const b = Math.sin(performance.now() / 160); const r = this.$('.row.sel'); if (r) this.$('.rhand').style.transform = `translate(${3 + b}px, ${26 + r.offsetTop + 4}px)`; requestAnimationFrame(wave); };
    this.draw(); wave();
  }
  pick(i) { this.ship = i; this.row = 0; this.said = ''; this.draw(); }
  /** Các việc làm được với tàu đang xem: [{html, on, act, up: hạng mục nâng cấp, note}]. */
  list(q) {
    const { y } = this, own = y.own(q.id), gold = SaveManager.gold(), up = y.up(q.id), have = y.parts(), left = y.hp(q.id), out = [];
    const line = (name, price, on, act, note) => out.push({ html: `<div class="a">${name}</div><div class="b">${price}</div>`, on, act, note });
    if (!own) line(`Mua tàu ${q.name}`, `${q.price} vàng`, gold >= q.price, () => { this.close(); y.buy(q); }, gold >= q.price ? q.note ?? (SaveManager.g('crew/stage', 0) < 2 ? 'Đóng xong còn phải tìm đủ thủy thủ mới ra khơi được.' : 'Đóng xong là có thể ra khơi ngay.') : `Còn thiếu ${q.price - gold} vàng.`);
    for (const u of own ? UPGRADES : []) {
      const lv = up[u.id], top = u.tiers.length, full = lv >= top, need = full ? [] : partsFor(u, lv + 1), c = full ? 0 : upgradeCost(q, lv + 1), has = need.every(([k, n]) => have[k] >= n);
      const pips = u.tiers.map((_, i) => `<i class="${i < lv ? 'on' : ''} ${i + 1 >= u.from ? 'gem' : ''}"></i>`).join('');
      out.push({ up: u, on: !full && has && gold >= c, act: () => { if (y.fit(q, u)) { this.said = `Đã lắp ${u.tiers[lv]}.`; this.draw(); } }, html: `${icon(u.part)}<div class="a">${u.name}</div><div class="pips">${pips}</div><div class="b">${full ? 'tối đa' : `${c} vàng`}</div>`,
        note: full ? `<p><b>${u.tiers[top - 1]}</b></p><p>Đã tới bậc cao nhất.</p>` : `<p><b>${u.tiers[lv]}</b> · <em>${u.gain}</em></p><div class="need">${need.map(([k, n]) => `<div class="${have[k] < n ? 'miss' : ''}">${icon(k)}<span>${PARTS[k].name}<u>${have[k]}/${n}${PARTS[k].rare ? ` <small>${PARTS[k].from} rơi</small>` : ''}</u></span></div>`).join('')}</div>`, say: full ? '' : !has ? 'Thiếu linh kiện, đánh chìm tàu cướp để vớt.' : gold < c ? `Còn thiếu ${c - gold} vàng.` : '' });
    }
    if (own && left < 0.995) { const c = repairCost(q, 1 - left); line('Sửa thân tàu', `${c} vàng`, gold >= c, () => { y.mend(q); this.said = 'Tàu đã lành lặn.'; this.draw(); }, gold >= c ? `Thân tàu còn ${Math.round(left * 100)}%. Vá lại cho kín.` : `Còn thiếu ${c - gold} vàng.`); }
    if (own && g('ship', '') !== q.id) line('Đưa ra bãi đậu', '', true, () => { y.use(q); this.said = `${q.name} đã ra bãi đậu.`; this.draw(); }, 'Ra khơi bằng tàu này.');
    return out;
  }
  draw() {
    const { y } = this, q = SHIPS[this.ship], own = y.own(q.id), up = y.up(q.id), f = fitted(q, up), have = y.parts(), cur = g('ship', ''), list = this.items = this.list(q);
    this.row = Math.min(this.row, list.length - 1);
    this.tabs.forEach((d, i) => { d.classList.toggle('sel', i === this.ship); d.firstChild.src = `${U}tab${i === this.ship ? '_sel' : ''}.png`; const k = SHIPS[i]; if (k) d.querySelector('.own').textContent = k.id === cur ? 'đang dùng' : y.own(k.id) ? 'đã có' : `${k.price} v`; });
    this.$('.gold').textContent = `${SaveManager.gold()} Vàng`; this.$('.title').textContent = `Tàu ${q.name}`;
    this.$('.rows').innerHTML = list.map((l, i) => `${i && l.up === undefined && list[i - 1].up ? '<div class="cut"></div>' : ''}<div class="row ${i === this.row ? 'sel' : ''} ${l.on ? 'can' : 'off'}" data-i="${i}">${l.html}</div>`).join('');
    for (const d of this.el.querySelectorAll('.row')) { const look = () => { if (this.row !== +d.dataset.i) { this.row = +d.dataset.i; this.said = ''; this.draw(); } }; if (!MOBILE) d.onmouseenter = look; d.onclick = () => { if (MOBILE && this.row !== +d.dataset.i) look(); else this.act(); }; }
    const l = list[this.row], next = l?.up && up[l.up.id] < l.up.tiers.length ? fitted(q, { ...up, [l.up.id]: up[l.up.id] + 1 }) : f, left = own ? y.hp(q.id) : 1;
    this.$('.detail').innerHTML = l?.note ?? ''; this.$('.foot .d').textContent = this.said || (l?.say || (l?.on ? (l.up ? 'F: Lắp vào tàu' : '') : ''));
    const kv = [['Máu tàu', `${Math.round(f.hp * left)}/${f.hp}`, next.hp - f.hp], ['Sát thương', num(f.dmg), next.dmg - f.dmg], ['Số đạn', `${f.guns} viên`, next.guns - f.guns], ['Tốc độ', num(f.speed), next.speed - f.speed]];
    this.$('.stat').innerHTML = `<div class="r ol" style="left:8px;top:36px;font-size:9px;color:#f2d48c">Chỉ số</div>` + kv.map(([a, b, d], i) => `<div class="kv ol" style="top:${50 + i * 14}px">${a}<b>${b}</b>${d > 0.01 ? `<em>+${num(d)}</em>` : ''}</div>`).join('');
    this.$('.bag').innerHTML = Object.keys(PARTS).map((k) => `<div class="ol ${have[k] ? '' : 'no'} ${PARTS[k].rare ? 'rare' : ''}">${icon(k)}${PARTS[k].name}<b>${have[k]}</b></div>`).join('');
  }
  act() { const l = this.items[this.row]; if (l?.on) l.act(); }
  key(e) {
    const n = this.items.length, c = e.code, dy = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[c], dx = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c];
    if (dy) { this.row = (this.row + dy + n) % n; this.said = ''; this.draw(); } else if (e.repeat) return;
    else if (dx) this.pick((this.ship + dx + SHIPS.length) % SHIPS.length);
    else if (c === 'Escape') this.close();
    else if (c === 'KeyF' || c === 'Enter' || c === 'Space') this.act();
  }
  close() { removeEventListener('keydown', this.onKey, true); this.el.remove(); tree.paused = false; }
}
