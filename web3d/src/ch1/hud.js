// HUD Chương 1: nối logic chuyển từ Godot (gọi kiểu hud.gd) vào giao diện HTML dùng chung (engine/ui.js),
// thêm phần chỉ Chương 1 mới có: đồng hồ, bản đồ nhỏ, ô vật phẩm 1-4, ô kỹ năng, vàng, menu game.
import { BASE } from '../materials.js';
import { tree, Vector2 } from './gd.js';
import { GS } from './gameState.js';
import { SaveManager } from './saveManager.js';
import { tracked } from './questLog.js';
import { E_COOLDOWN, Q_COOLDOWN } from './skills.js';
import { GameMenu, mapCoord, mapSpot } from './gameMenu.js';
import { CHART, nearAt } from '../map/chart.js';
import { DASH_CD } from '../engine/stamina.js';

const css = /* css */`
#c1 { position: absolute; inset: 0; }
#ui.boxed #c1-map, #ui.boxed #c1-items, #ui.boxed #c1-skills, #ui.boxed #seap .map, #ui.boxed #seap .hull, #ui.boxed #seap .tip, #ui.boxed #hs .fr, #ui.boxed #hs .map { visibility: hidden; }
#c1.sail #c1-map, #c1.sail #c1-items, #c1.sail #c1-skills { display: none; }
#c1 img { image-rendering: pixelated; }
#c1-clock { position: absolute; left: 422px; top: 2px; width: 56px; height: 72px; text-align: center; transform: scale(0.8); transform-origin: 100% 0; }
#c1-clock canvas { position: absolute; left: 0; top: 0; width: 56px; height: 61px; }
#c1-clock .t { position: absolute; left: 0; width: 56px; top: 38px; font-size: 9px; line-height: 12px; color: #fff6dc; }
#c1-clock .d { position: absolute; left: -10px; width: 76px; top: 61px; font-size: 7px; color: #ffe8a8; }
#c1-gold { position: absolute; left: 3px; top: 33px; display: flex; align-items: center; gap: 2px; font-size: 6px; color: #fff6dc; }
#c1-gold img { width: 9px; height: 9px; }
#c1-items { position: absolute; left: 202px; top: 249px; transform: scale(0.74); transform-origin: 0 0; }
#c1-items .slot { position: absolute; top: 0; width: 22px; height: 22px; background: #0d0d1ad9; border: 1px solid #c9a24a; }
#c1-items .slot.off { opacity: 0.45; }
#c1-items img { position: absolute; left: 1px; top: 1px; }
#c1-items .k { position: absolute; left: 1px; top: -4px; font-size: 7px; color: #ffe08a; }
#c1-items .n { position: absolute; right: 1px; bottom: -1px; font-size: 7px; }
#c1-skills { position: absolute; left: 402px; top: 245px; transform: scale(0.72); transform-origin: 0 0; }
#c1-skills .sk { position: absolute; top: 0; width: 22px; height: 20px; background: #1f140d; }
#c1-skills .sk img { position: absolute; left: 1px; top: 1px; }
#c1-skills .cd { position: absolute; left: 1px; top: 1px; width: 20px; height: 0; background: #000a; }
#c1-skills .n { position: absolute; left: 0; width: 22px; top: 4px; text-align: center; font-size: 8px; }
#c1-skills .k { position: absolute; left: 50%; top: 17px; transform: translateX(-50%); height: 8px; padding: 0 2.5px; font-size: 5.5px; line-height: 6.5px;
  background: #33383f; border: 1px solid #bfbfb8; border-radius: 2px; color: #f2f2ee; }
#c1-map { position: absolute; left: 4px; top: 216px; width: 50px; height: 50px; }
#c1-map canvas { position: absolute; inset: 0; width: 50px; height: 50px; border-radius: 50%; border: 1px solid #c9a24a; box-shadow: 0 0 0 1px #2a1a10; }
#c1-map .t { position: absolute; left: 0; width: 90px; top: -10px; font-size: 5.5px; color: #fff6dc; white-space: nowrap; }
`;

const img = (src) => { const i = new Image(); i.src = BASE + src; return i; };

/** Thanh máu: logic đặt size.x theo điểm ảnh, ta đổi sang chiều rộng khối màu. */
class Bar {
  constructor(el, w) { this.el = el; this.w = w; this.size = new Vector2(w, 0); this.last = -1; }
  get_meta(k, def) { return k === 'w' ? this.w : def; }
  sync() { if (this.size.x !== this.last) { this.last = this.size.x; this.el.style.width = Math.max(0, (this.size.x / this.w) * 100) + '%'; } }
}
class Text {
  constructor(el) { this.el = el; this._t = null; }
  get text() { return this._t ?? ''; }
  set text(v) { if (v !== this._t) { this._t = v; this.el.textContent = v; } }
}

/** Mặt đồng hồ bỏ túi lúc h giờ lên canvas 224 x 244 (dùng chung với thành phố). */
export function drawDial(c, dial, h) {
  const hx = 27.5, hy = 36.5;
  const dk = h < 5 || h >= 21 ? 1 : h < 7 ? (7 - h) / 2 : h > 18 ? (h - 18) / 3 : 0;
  c.setTransform(4, 0, 0, 4, 0, 0);
  c.clearRect(0, 0, 56, 61);
  c.imageSmoothingEnabled = false;
  c.drawImage(dial, 0, 0);
  if (dk > 0.02) {
    c.fillStyle = `rgba(15,18,51,${0.75 * dk})`; c.beginPath(); c.arc(hx, hy, 20.5, Math.PI, 2 * Math.PI); c.fill();
    c.fillStyle = `rgba(242,237,204,${dk})`; c.beginPath(); c.arc(hx + 6, hy - 13, 3, 0, 7); c.fill();
  }
  const a = Math.PI + ((h - 6) / 12) * Math.PI;
  for (const [w, col] of [[3, '#2e1f14'], [1.2, '#e8c46a']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a) * 15, hy + Math.sin(a) * 15); c.stroke(); }
  c.fillStyle = '#e8c46a'; c.beginPath(); c.arc(hx, hy, 1.8, 0, 7); c.fill();
}

export class Hud {
  constructor(ui, host, actions) {
    this.ui = ui;
    this.host = host;
    if (!document.getElementById('c1-css')) { const st = document.createElement('style'); st.id = 'c1-css'; st.textContent = css; document.head.appendChild(st); }
    const el = this.el = document.createElement('div');
    el.id = 'c1';
    const sk = [['Q', 'sk_slash'], ['E', 'sk_burst'], ['SPACE', 'sk_run'], ['L', 'sk_shield']];
    el.innerHTML = `
      <div id="c1-clock"><canvas width="224" height="244"></canvas><div class="t ol"></div><div class="d ol"></div></div>
      <div id="c1-gold"><img src="${BASE}ui/ref/coin.png"><span class="ol"></span></div>
      <div id="c1-map"><canvas width="200" height="200"></canvas><div class="t ol"></div></div>
      <div id="c1-items">${['potion', 'holy', 'stamina', 'potion'].map((id, i) => `<div class="slot" style="left:${i * 26}px"><img src="${BASE}icons/item_${id}.png"><span class="k ol">${i + 1}</span><span class="n ol"></span></div>`).join('')}</div>
      <div id="c1-skills">${sk.map(([k, f], i) => `<div class="sk" style="left:${i * 26}px"><img src="${BASE}ui/ref/${f}.png"><div class="cd"></div><div class="n ol"></div><div class="k">${k}</div></div>`).join('')}</div>`;
    ui.root.insertBefore(el, ui.el.bust);
    const $ = (s) => el.querySelector(s), u = ui.el;
    this.name_label = new Text(u.name);
    u.obj.innerHTML = '<div class="kind"></div><div class="what"></div>';
    this.quest_kind = new Text(u.obj.firstChild);
    this.obj_label = new Text(u.obj.lastChild);
    this.clock_label = new Text($('#c1-clock .t'));
    this.day_label = new Text($('#c1-clock .d'));
    for (const [k, w] of [['hp', 104], ['st', 88], ['rot', 72]]) {
      u[k].querySelector('.fill').style.maxWidth = 'calc(100% - 2px)';
      this[k + '_bar'] = new Bar(u[k].querySelector('.fill'), w);
      this[k + '_val'] = new Text(u[k].querySelector('.val'));
    }
    u.rot.style.display = '';
    this.boss_root = { visible: false, set_meta() {} };
    this.boss_label = { text: '' };
    this.boss_bar = { size: new Vector2(198, 3) };
    this.head_prompt = { visible: false };
    this.minimap = { el: $('#c1-map'), set visible(v) { this.el.style.display = v ? '' : 'none'; } };
    this.gold = new Text($('#c1-gold span'));
    this.slots = [...el.querySelectorAll('.slot')];
    this.skills = [...el.querySelectorAll('.sk')].map((d) => ({ cd: d.querySelector('.cd'), n: new Text(d.querySelector('.n')) }));
    this.dial = img('ui/ref/clock_dial.png');
    this.clockCx = $('#c1-clock canvas').getContext('2d');
    this.mapCx = $('#c1-map canvas').getContext('2d');
    this.mapTitle = new Text($('#c1-map .t'));
    this.head = null;
    this.blink = 0;
    this.vitals = true;
    this.t = 0;
    this.menu = new GameMenu(this, actions);
    GS.hud = this;
    this._refresh_objectives();
  }

  has_method(n) { return typeof this[n] === 'function'; }
  is_busy() { return this.ui.busy || this.menu.visible; }

  // Khi mở hội thoại / menu thì thế giới dừng lại, như get_tree().paused của bản Godot.
  show_dialog(lines, cb) {
    this.host?._sheathe_sword?.(false);
    tree.paused = true;
    this.ui.say(lines).then(() => { tree.paused = false; cb?.(); });
  }
  show_menu(title, desc, opts, cancelable = false, bottom = false) {
    tree.paused = true;
    this.ui.choose(title, desc, opts.map((o) => ({ text: o.text, enabled: o.enabled !== false })), { cancelable, bottom })
      .then((i) => { tree.paused = false; if (i >= 0) (opts[i].cb)?.(); });
  }
  open_game_menu(tab) { tree.paused = true; this.menu.open(tab); }
  menu_closed() { tree.paused = false; }

  toast(t) { this.ui.toast(t); }
  show_region(n) { this.ui.showRegion(n); }
  set_vitals(on) { for (const k of ['hp', 'st']) this.ui.el[k].style.display = on ? '' : 'none'; }
  show_rot(on) { this.ui.el.rot.style.display = on ? '' : 'none'; }
  blink_rot(t = 2.4) { this.show_rot(true); this.blink = t; }
  /** Nhãn [F]: bám theo `node` (NPC đang đi) hoặc đứng ở điểm cố định `at`. */
  set_head_prompt_3d(node, at, label) { this.head = { node, at, label }; this.head_prompt.visible = true; }
  _head() {
    const h = this.head_prompt.visible && !this.host._side?.river?.fishing?.visible ? this.head : null;
    if (!h) { this.ui.setHeadPrompt(null); return; }
    let p = h.at;
    if (h.node) { const g = h.node.global_position; p = { x: g.x, y: g.y + 2.35, z: g.z }; }
    this.ui.setHeadPrompt(this.host._cam.unproject_position(p), h.label);
  }

  /** Vàng và số vật phẩm (phím 1: bình máu, 2: thuốc mỡ, 3: mật đen, 4: bình máu vừa). */
  _refresh_objectives() {
    const side = (k) => Number(SaveManager.g('ch01_side/' + k, 0)) || 0;
    const n = [Number(GS.items.potion) || 0, side('salve'), side('honey'), side('medium')], key = n.join();
    if (key !== this._items) { this._items = key; this.slots.forEach((s, i) => { s.classList.toggle('off', !n[i]); s.lastChild.textContent = n[i]; }); }
    this.gold.text = `${SaveManager.gold()} Vàng`;
  }

  /** Nhiệm vụ đang theo dõi ở góc phải: dòng ghi chính hay phụ kèm tên, dưới là việc cần làm. */
  show_quest() {
    const q = tracked(this.host);
    this.quest_kind.text = (q.main ? 'Nhiệm vụ chính' : 'Nhiệm vụ phụ') + (q.name ? ` · ${q.name}` : '');
    this.quest_kind.el.classList.toggle('sub', !q.main);
    this.obj_label.text = q.text;
  }

  update(dt) {
    this.t += dt;
    if ((this._quest_t = (this._quest_t ?? 0) - dt) <= 0) { this._quest_t = 0.4; this.show_quest(); }
    const ui = this.ui;
    this.hp_bar.sync(); this.st_bar.sync(); this.rot_bar.sync();
    this._refresh_objectives();
    if (this.blink > 0) { this.blink -= dt; ui.el.rot.style.filter = this.blink > 0 && Math.sin(this.t * 14) > 0 ? 'brightness(1.9)' : ''; }
    const b = this.boss_root.visible ? `${this.boss_label.text}|${this.boss_bar.size.x.toFixed(1)}` : '';
    if (b !== this._boss) { this._boss = b; if (b) ui.setBoss(this.boss_label.text, this.boss_bar.size.x, 198); else ui.setBoss(null); }
    this._head();
    const s = this.host.skills, set = (k, v, max) => { const o = this.skills[k]; o.cd.style.height = `${(Math.max(0, v) / max) * 18}px`; o.n.text = v > 0.95 ? String(Math.ceil(v)) : ''; };
    set(0, s.q_cd, Q_COOLDOWN); set(1, s.e_cd, E_COOLDOWN); set(2, this.host._p_dash_cd, DASH_CD); set(3, 0, 1);
    // khung thoại, bảng lựa chọn nằm sát đáy: giấu bản đồ tròn và các ô phím; nán lại một chút để không nháy giữa lời thoại và lựa chọn
    this._box_t = ui.boxed ? 0.2 : Math.max(0, (this._box_t ?? 0) - dt);
    ui.root.classList.toggle('boxed', this._box_t > 0);
    this._clock();
    this._map();
    this.menu.update(dt);
  }

  // Đồng hồ bỏ túi (ui_clock.gd): kim giờ, ban đêm mặt số tối và có trăng.
  _clock() {
    const m = Math.floor(this.host._minutes / 4);
    if (m === this._m || !this.dial.width) return;
    this._m = m;
    drawDial(this.clockCx, this.dial, this.host._minutes / 60);
  }

  // Bản đồ tròn: cắt từ bản đồ thế giới quanh chỗ Kael đứng.
  _map() {
    const p = mapCoord(this.host), q = mapSpot(this.host), near = nearAt(q.x, q.z, 84), k = near ? `${near.x.toFixed(0)},${near.y.toFixed(0)},gần ${near.n}` : `${p.x.toFixed(0)},${p.y.toFixed(0)},${CHART.version}`, marks = this.host.marks, sign = k + marks?.key;
    this.mapTitle.text = this.host.menu_region().toUpperCase();
    if (sign === this._mk || !CHART.img) return;
    this._mk = sign;
    const c = this.mapCx, R = 84;
    c.fillStyle = '#3d6e9e'; c.fillRect(0, 0, 200, 200);
    const { img, x, y, r } = near ? { ...near, r: R } : { img: CHART.img, ...p, r: R * CHART.k };
    c.drawImage(img, x - r, y - r, 2 * r, 2 * r, 0, 0, 200, 200);
    marks?.draw(c, (m) => { const u = (q.x - m.x) * 2 * (100 / R), v = (m.z - q.z) * 2 * (100 / R); return Math.hypot(u, v) > 92 ? null : [100 + u, 100 + v]; }, 1.5);
    c.fillStyle = '#33598c'; c.beginPath(); c.arc(100, 100, 11, 0, 7); c.fill();
    c.fillStyle = '#d9f2ff'; c.beginPath(); c.arc(100, 100, 7, 0, 7); c.fill();
  }

  dispose() { this.menu.dispose(); this.ui.root.classList.remove('boxed'); this.el.remove(); GS.hud = null; this.ui.setHeadPrompt(null); this.ui.setBoss(null); }
}
