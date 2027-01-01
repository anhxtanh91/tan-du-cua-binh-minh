// Tay cầm (Gamepad API, thứ tự nút chuẩn): mỗi nút gõ thay một phím, nên mọi bảng, mọi cảnh đang nghe phím đều chạy mà không phải sửa.
// Riêng cần gạt thì đưa thẳng hướng đi (pad.move) và hướng ngắm (pad.aim). Cảnh nào cần bộ nút khác thì khai padMode().
import { startLabels, stopLabels, setLabels } from './padLabels.js';

const DEAD = 0.28, FULL = 0.5, FIRST = 0.36, NEXT = 0.12, HOLD = 0.55;      // vùng chết của cần, gạt tới đâu thì tính là một bước, chờ mấy giây thì bước tiếp
const PLAY = { 0: 'KeyF', 1: 'Space', 2: 'KeyJ', 3: 'KeyR', 4: 'KeyL', 5: 'KeyQ', 6: 'ShiftLeft', 7: 'KeyE', 9: 'KeyM', 11: 'KeyG', 12: 'Digit1', 13: 'Digit3', 14: 'Digit4', 15: 'Digit2' };
const LIST = { 0: 'KeyF', 1: 'Escape', 9: 'Escape' };
const MAPS = {
  play: PLAY,
  battle: { ...PLAY, 3: 'KeyT' },                                                    // giữ cầu ở Chương 3: thổi tù và
  sea: { 0: 'KeyF', 2: 'Space', 6: 'ShiftLeft', 7: 'Space', 9: 'KeyM' },              // lái tàu
  fish: { 0: 'KeyF', 1: 'KeyX' },
  paint: { 0: 'Space', 9: 'Space' },                                                 // tranh mở đầu
  talk: { 0: 'KeyF', 1: 'KeyF' },
  list: LIST, map: { ...LIST, 0: 'KeyM' },
  walk: { 0: 'KeyF', 6: 'ShiftLeft', 9: 'KeyM' },                                    // trang xem riêng từng thành phố
  off: {},
};
const LISTS = ['list', 'map'], ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));

export const pad = {
  touch: false,                    // bản di động (touch.js) cũng đưa hướng vào move, aim
  /** Hướng đang lấy từ cần gạt, thật hay trên màn hình, chứ không từ phím và chuột. */
  get analog() { return this.on || this.touch; },
  on: false,                       // đang chơi bằng tay cầm (người chơi chạm phím hay chuột thì thôi)
  move: { x: 0, z: 0 },            // cần trái theo màn hình: x sang phải, z xuống dưới; đã bỏ vùng chết
  aim: null,                       // cần phải {x, z}, null khi để yên
  shake: true,
  held: new Map(), was: [], run: false, dir: null, wait: 0, tab: 0,

  init(game) {
    this.g = game;
    const off = () => { if (this.on) this.leave(); };
    addEventListener('keydown', (e) => { if (e.isTrusted) off(); }, true);
    addEventListener('mousedown', (e) => { if (e.isTrusted) off(); }, true);
    addEventListener('mousemove', (e) => { if (e.isTrusted && Math.hypot(e.movementX, e.movementY) > 3) off(); }, true);
    addEventListener('blur', () => this.release());
    addEventListener('gamepaddisconnected', (e) => { if (e.gamepad?.index !== this.index) return; const was = this.on; this.leave(); if (was) game.ui.toast('Tay cầm đã ngắt kết nối.'); });
    const st = document.createElement('style'); st.textContent = 'html.pad, html.pad * { cursor: none !important; }'; document.head.appendChild(st);
    let last = performance.now();
    const loop = (now) => { this.poll(Math.min(0.1, (now - last) / 1000)); last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },

  enter(gp) {
    this.on = true; this.index = gp.index;
    document.documentElement.classList.add('pad');
    setLabels(gp.id); startLabels();
  },
  leave() {
    this.on = false; this.release(); this.was = [];
    document.documentElement.classList.remove('pad'); stopLabels();
  },
  release() {
    for (const code of new Set(this.held.values())) key('keyup', code);
    this.held.clear(); this.run = false; this.dir = null; this.tab = 0; this.aim = null; this.move.x = this.move.z = 0;
  },

  mode() {
    const { ui, cur } = this.g;
    if (ui.menu) return 'list';
    if (ui.dialog) return 'talk';
    return cur?.padMode?.() ?? (cur?.hud?.open ? 'list' : 'play');
  },
  press(id, code) { if (!code) return; this.held.set(id, code); key('keydown', code); },
  lift(id) { const code = this.held.get(id); if (!code) return; this.held.delete(id); if (![...this.held.values()].includes(code)) key('keyup', code); },
  tap(code) { key('keydown', code); key('keyup', code); },

  poll(dt) {
    let gp = null, busy = null;
    for (const p of navigator.getGamepads?.() ?? []) {
      if (!p?.connected) continue;
      if (p.index === this.index) gp = p;
      if (p.buttons.some((b) => b.pressed) || Math.hypot(p.axes[0], p.axes[1]) > FULL || (p.mapping === 'standard' && Math.hypot(p.axes[2], p.axes[3]) > FULL)) busy ??= p;
    }
    if (busy && !(this.on && gp)) { this.enter(busy); gp = busy; }
    if (!this.on || !gp) return;
    this.g.mouse.at = null;                                                          // con chuột đứng yên một chỗ không được giành hướng ngắm
    const now = gp.buttons.map((b) => b.pressed || b.value > 0.35), { was } = this, stick = (a, b) => { const x = gp.axes[a] ?? 0, z = gp.axes[b] ?? 0, l = Math.hypot(x, z); if (l < DEAD) return null; const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)) / l; return { x: x * k, z: z * k }; };
    if (gp.mapping !== 'standard' && gp.axes.length > 9 && Math.abs(gp.axes[9]) <= 1.01) {      // tay cầm lạ: phím mũi tên nằm ở trục 9, tám hướng từ -1 tới 1
      const h = Math.round((gp.axes[9] + 1) * 3.5); now[12] ||= [7, 0, 1].includes(h); now[15] ||= [1, 2, 3].includes(h); now[13] ||= [3, 4, 5].includes(h); now[14] ||= [5, 6, 7].includes(h);
    }
    const left = stick(0, 1), right = gp.mapping === 'standard' ? stick(2, 3) : null;
    let mode = this.mode();
    for (let i = 0; i < 16; i++) {
      if (!!now[i] === !!was[i]) continue;
      if (!now[i]) { this.lift(i); if (i === 8 && this.tab > 0 && this.tab < HOLD && mode === 'play') this.tap('KeyC'); if (i === 8) this.tab = 0; continue; }
      if (LISTS.includes(mode) && i >= 12) continue;                                  // đi bằng step() bên dưới
      if (mode === 'play' && i === 8) this.tab = 1e-4; else if (i === 10) this.run = mode !== 'off'; else if (LISTS.includes(mode) && (i === 4 || i === 5)) this.page(i === 4 ? -1 : 1); else this.press(i, MAPS[mode][i]);
      mode = this.mode();                                                             // vừa mở hay đóng bảng nào đó
    }
    this.was = now;
    const play = !LISTS.includes(mode) && mode !== 'talk' && mode !== 'off';
    this.move.x = play && left ? left.x : 0; this.move.z = play && left ? left.z : 0; this.aim = play ? right : null;
    // giữ nút xem nhật ký: thay phím N (chờ tới đêm)
    if (this.tab > 0 && this.tab < HOLD && (this.tab += dt) >= HOLD && mode === 'play') this.tap('KeyN');
    // bấm cần trái: chạy cho tới khi thả cần
    if (this.run && !left) this.run = false;
    if (this.run && play && !this.held.has('run')) this.press('run', 'ShiftLeft'); else if (!(this.run && play)) this.lift('run');
    if (play) for (const c of this.held.values()) if (c === 'KeyL' || c === 'ShiftLeft') this.g.keys.add(c);      // game vừa xoá phím (đổi cảnh) mà tay vẫn giữ
    if (LISTS.includes(mode)) this.step(dt, now, left, right, mode); else this.dir = null;
  },
  /** Đi trong bảng: giữ hướng thì bước đều. Bản đồ đã phóng to thì trượt theo cần. */
  step(dt, now, left, right, mode) {
    const m = this.g.cur?.hud?.menu, slide = mode === 'map' && m?.zoom, l = left && Math.hypot(left.x, left.z) > 0.4 ? left : null;
    const drift = slide ? right ?? left : null; if (drift) m.pan(drift.x * m.view.sw * 0.9 * dt, drift.z * m.view.sw * 0.9 * dt);
    const i = [12, 13, 14, 15].findIndex((b) => now[b]), at = i >= 0 ? ARROWS[i] : now[6] ? 'Minus' : now[7] ? 'Equal' : l && !slide ? (Math.abs(l.x) > Math.abs(l.z) ? (l.x < 0 ? 'ArrowLeft' : 'ArrowRight') : l.z < 0 ? 'ArrowUp' : 'ArrowDown') : null;
    if (at !== this.dir) { this.dir = at; this.wait = FIRST; if (at) this.tap(at); } else if (at && (this.wait -= dt) <= 0) { this.wait = NEXT; this.tap(at); }
  },
  /** LB, RB: sang mục bên cạnh. */
  page(d) {
    const m = this.g.cur?.hud?.menu;
    if (this.g.ui.menu) return;
    if (!m?.visible) { this.tap(d < 0 ? 'ArrowLeft' : 'ArrowRight'); return; }
    if (m.confirm) return;
    if (m.zoom) m.toggleZoom();
    m.focus = 'tabs'; m.move(d);
  },
  rumble(amp, secs) {
    if (this.touch && !this.on && this.shake && amp > 0.05 && navigator.userActivation?.hasBeenActive) { navigator.vibrate?.(Math.min(90, Math.max(15, secs * 180))); return; }
    if (!this.on || !this.shake) return;
    const k = Math.min(1, amp * 1.7);
    navigator.getGamepads()[this.index]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: Math.min(450, Math.max(70, secs * 700)), strongMagnitude: k, weakMagnitude: k * 0.7 })?.catch?.(() => {});
  },
};
