// Bản di động: cần điều khiển và nút bấm trên màn hình cảm ứng. Chỉ bật khi máy không có chuột (điện thoại, máy tính bảng); trên PC file này không dựng gì cả.
// Giống tay cầm (gamepad.js): mỗi nút gõ thay một phím, hướng đi đưa vào pad.move, hướng ngắm vào pad.aim, nên cảnh và bảng mới chạy luôn mà không phải sửa.
// Cảnh cần bộ nút riêng thì khai touchMode(); không khai thì dùng padMode() của tay cầm. Thử trên PC: thêm ?mobile vào địa chỉ; ?pc thì tắt hẳn.
import { BASE, shared } from '../materials.js';
import { pad } from './gamepad.js';
import { startLabels, stopLabels, touchLabels } from './padLabels.js';

const Q = new URLSearchParams(globalThis.location?.search ?? '');
/** Máy đang chơi là điện thoại hay máy tính bảng (ngón tay là cách bấm chính, không có chuột). */
export const MOBILE = Q.has('mobile') || (!Q.has('pc') && !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches);

const SLOP = 12, RIM = 1.3, ROW = 26;       // xê dịch quá chừng này điểm ảnh thì tính là kéo; đẩy cần quá vành chừng này lần thì chạy; vuốt bao xa thì sang dòng kế
// Bộ biểu tượng SVG vẽ riêng theo phong cách cổ điển HD-2D cho từng nút cảm ứng di động
const ICO = {
  sword: `<svg viewBox="0 0 32 32"><defs><linearGradient id="swb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#d5e2f2"/><stop offset="100%" stop-color="#7f96b4"/></linearGradient></defs><path d="M26 4l2 2-12 12-3-3L25 3z" fill="url(#swb)" stroke="#1b120d" stroke-width="1.4" stroke-linejoin="round"/><path d="M25 5L14 16" stroke="#fff" stroke-width="1.1" opacity=".85"/><path d="M9.5 14.5l8 8-2.2 2.2-2.6-2.6-4.2 4.2-2.8-2.8 4.2-4.2-2.6-2.6z" fill="#e6b44c" stroke="#1b120d" stroke-width="1.3" stroke-linejoin="round"/><circle cx="6.2" cy="25.8" r="2.1" fill="#f7d67e" stroke="#1b120d" stroke-width="1.2"/></svg>`,
  shield: `<svg viewBox="0 0 32 32"><defs><linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f5e3b0"/><stop offset="45%" stop-color="#b8c9dc"/><stop offset="100%" stop-color="#5a6d85"/></linearGradient></defs><path d="M16 3l11 4.2v7.8c0 6.8-4.7 11.7-11 14-6.3-2.3-11-7.2-11-14V7.2z" fill="url(#shg)" stroke="#1b120d" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 6l8 3v6c0 5.1-3.4 8.9-8 10.8-4.6-1.9-8-5.7-8-10.8V9z" fill="none" stroke="#ffe599" stroke-width="1.3"/><path d="M16 8.5v14.5M10.5 14.5h11" stroke="#fff6d4" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  dash: `<svg viewBox="0 0 32 32"><path d="M4 11h10M2 16h12M5 21h9" stroke="#8ff2e8" stroke-width="2.2" stroke-linecap="round"/><path d="M14 9l13 7-13 7 3.8-7z" fill="#e9fffc" stroke="#112426" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  wave: `<svg viewBox="0 0 32 32"><path d="M6 24c4-11 12-17 21-18-3 8-9 15-21 18z" fill="#ffd978" stroke="#22150a" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 21c4-7 10-12 16-13" fill="none" stroke="#fff9e0" stroke-width="1.6" stroke-linecap="round"/><circle cx="24" cy="8" r="2.2" fill="#fff"/></svg>`,
  seal: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="none" stroke="#d5a6ff" stroke-width="1.8"/><polygon points="16,5 25,21 7,21" fill="none" stroke="#f0d9ff" stroke-width="1.5" stroke-linejoin="round"/><polygon points="16,27 25,11 7,11" fill="none" stroke="#a66dff" stroke-width="1.4" stroke-linejoin="round"/><circle cx="16" cy="16" r="3" fill="#fff5ff"/></svg>`,
  hand: `<svg viewBox="0 0 32 32"><path d="M13 15V7.5a1.7 1.7 0 0 1 3.4 0V14h.8V6.5a1.7 1.7 0 0 1 3.4 0V14h.8V8.5a1.6 1.6 0 0 1 3.2 0v9.2c0 4.8-3.4 8.3-8.1 8.3-4.2 0-7.2-2.4-8.8-6.4l-1.9-4.6a1.7 1.7 0 0 1 3-1.4L12 17v-2z" fill="#ffe6b0" stroke="#24160b" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  horse: `<svg viewBox="0 0 32 32"><path d="M9 25v-7c0-5 3-9 8-11l2-3 2 3c3 1 5 4 5 7l-3 2-3-1c-2 2-2 5-1 10z" fill="#f0d29c" stroke="#22140a" stroke-width="1.4" stroke-linejoin="round"/><circle cx="20.5" cy="10.5" r="1.3" fill="#22140a"/></svg>`,
  horn: `<svg viewBox="0 0 32 32"><path d="M6 20c5-1 10-4 16-10l4 4c-6 6-11 9-18 10z" fill="#f2c45a" stroke="#22140a" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="24.5" cy="11.5" rx="2.5" ry="4.5" transform="rotate(-45 24.5 11.5)" fill="#ffe9a6" stroke="#22140a" stroke-width="1.3"/></svg>`,
  menu: `<svg viewBox="0 0 32 32"><path d="M7 10h18M7 16h18M7 22h18" stroke="#ffecc2" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  fire: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="9.5" fill="none" stroke="#ffcf78" stroke-width="2"/><path d="M16 4v5M16 23v5M4 16h5M23 16h5" stroke="#ffe8b0" stroke-width="2.2" stroke-linecap="round"/><circle cx="16" cy="16" r="3" fill="#ff7442"/></svg>`,
  surge: `<svg viewBox="0 0 32 32"><path d="M7 22l9-13 9 13h-5l-4-6-4 6z" fill="#9eeeff" stroke="#102530" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 26l6-8 6 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
  leap: `<svg viewBox="0 0 32 32"><path d="M7 23c4-11 11-14 18-12" fill="none" stroke="#ffe6a3" stroke-width="2.6" stroke-linecap="round"/><path d="M19 6l7 5-6 6" fill="none" stroke="#fff6d4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  cheer: `<svg viewBox="0 0 32 32"><path d="M16 4l2.8 7.5L26 14l-7.2 2.5L16 24l-2.8-7.5L6 14l7.2-2.5z" fill="#ffe07d" stroke="#24160a" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 32 32"><path d="M9 9l14 14M23 9L9 23" stroke="#ffe6c0" stroke-width="3" stroke-linecap="round"/></svg>`,
  left: `<svg viewBox="0 0 32 32"><path d="M20 7l-9 9 9 9" fill="none" stroke="#ffe6c0" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  right: `<svg viewBox="0 0 32 32"><path d="M12 7l9 9-9 9" fill="none" stroke="#ffe6c0" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  plus: `<svg viewBox="0 0 32 32"><path d="M16 8v16M8 16h16" stroke="#ffe6c0" stroke-width="3" stroke-linecap="round"/></svg>`,
  minus: `<svg viewBox="0 0 32 32"><path d="M8 16h16" stroke="#ffe6c0" stroke-width="3" stroke-linecap="round"/></svg>`,
};
/** Các nút: [phím gõ thay, hình SVG, chữ dưới hình, kéo để ngắm]. */
const KEYS = {
  hit: ['KeyJ', ICO.sword, 'Chém'], dash: ['Space', ICO.dash, 'Né'], wave: ['KeyQ', ICO.wave, 'Sóng', true], seal: ['KeyE', ICO.seal, 'Ấn', true], guard: ['KeyL', ICO.shield, 'Đỡ'],
  act: ['KeyF', ICO.hand, 'Dùng'], horse: ['KeyR', ICO.horse, 'Ngựa'], horn: ['KeyT', ICO.horn, 'Tù và', true], menu: ['KeyM', ICO.menu, ''],
  fire: ['Space', ICO.fire, 'Bắn', true], surge: ['ShiftLeft', ICO.surge, 'Tốc'], leap: ['Space', ICO.leap, 'Nhảy'], cheer: ['KeyE', ICO.cheer, 'Cổ vũ'],
  esc: ['Escape', ICO.close, ''], drop: ['KeyX', ICO.close, ''], ok: ['KeyF', ICO.hand, 'Chọn'], left: ['ArrowLeft', ICO.left, ''], right: ['ArrowRight', ICO.right, ''], more: ['Equal', ICO.plus, ''], less: ['Minus', ICO.minus, ''],
};
/** Mỗi việc đang làm thì hiện những nút nào; stick: có cần điều khiển; tap: chạm chỗ trống thay cho phím nào. */
const SETS = {
  play: { stick: 1, keys: ['hit', 'dash', 'wave', 'seal', 'guard', 'act', 'horse', 'menu'] },
  battle: { stick: 1, keys: ['hit', 'dash', 'wave', 'seal', 'guard', 'act', 'horn', 'menu'] },
  duel: { stick: 1, keys: ['hit', 'dash', 'guard'] },
  walk: { stick: 1, keys: ['dash', 'act', 'menu'] },
  town: { stick: 1, keys: ['act', 'menu'] },
  ride: { stick: 1, keys: ['leap', 'act', 'horse', 'menu'] },
  race: { stick: 1, keys: ['leap', 'cheer'] },
  tame: { stick: 1, keys: [] },
  sea: { stick: 1, keys: ['fire', 'surge', 'act', 'menu'] },
  fish: { keys: ['drop'], tap: 'KeyF' },
  paint: { keys: [], tap: 'Space' },
  talk: { keys: [], tap: 'KeyF' },
  film: { keys: ['esc'], tap: 'KeyF' },
  list: { keys: ['esc', 'ok', 'left', 'right'] },
  map: { keys: ['esc', 'more', 'less'] },
  pick: { keys: [] }, cancel: { keys: ['esc'] },
  none: { stick: 1, keys: [] }, off: { keys: [] },
};
const CSS = /* css */`
html.mob, html.mob body { position: fixed; inset: 0; width: 100%; overscroll-behavior: none; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
html.mob #ui *, html.mob #gal { touch-action: none; } html.mob #gal { touch-action: pan-y; } html.mob img { -webkit-user-drag: none; }
#mob { --b: clamp(62px, 21vmin, 98px); --m: calc(var(--b) * .54 + 14px); --r: env(safe-area-inset-right, 0px); position: fixed; inset: 0; z-index: 4; touch-action: none; }
#mobk { --b: clamp(62px, 21vmin, 98px); --m: calc(var(--b) * .54 + 14px); --r: env(safe-area-inset-right, 0px); position: fixed; inset: 0; z-index: 21; pointer-events: none; font-family: 'Segoe UI', 'Noto Sans', Roboto, sans-serif; }
html.pad #mob, html.pad #mobk, #mobk.hid { display: none; }
/* Huy hiệu phím bấm RPG viền đồng khắc nổi, có màu nhận diện theo chức năng */
#mobk .b { --s: .64; position: absolute; display: none; width: calc(var(--b) * var(--s)); height: calc(var(--b) * var(--s)); right: calc(var(--r) + var(--m) + var(--b) * (var(--x) - var(--s) / 2)); bottom: calc(var(--m) + var(--b) * (var(--y) - var(--s) / 2));
  box-sizing: border-box; border-radius: 50%; border: 2px solid #d4af5ae6;
  background: radial-gradient(circle at 32% 26%, rgba(68,52,36,.82) 0%, rgba(26,20,16,.88) 68%, rgba(14,10,8,.94) 100%);
  box-shadow: inset 0 1px 2px rgba(255,240,196,.35), inset 0 -3px 6px rgba(0,0,0,.6), 0 3px 10px rgba(0,0,0,.55);
  color: #fff2ce; pointer-events: auto; touch-action: none; align-items: center; justify-content: center; flex-direction: column; overflow: hidden; transition: transform .06s ease-out, box-shadow .12s ease-out, border-color .12s ease-out; }
#mobk .b::before { content: ''; position: absolute; inset: 3px; border-radius: 50%; border: 1px solid rgba(242,211,132,.28); pointer-events: none; }
#mobk .b.on { display: flex; }
#mobk .b.down { background: radial-gradient(circle at 50% 45%, rgba(235,190,94,.72), rgba(112,76,24,.88)); border-color: #fff4c8; transform: scale(.91); box-shadow: 0 0 16px rgba(255,222,120,.75), inset 0 2px 5px rgba(0,0,0,.45); }
#mobk .b.dim { opacity: .42; }
#mobk .b svg { width: 52%; height: 52%; pointer-events: none; filter: drop-shadow(0 1px 2px rgba(0,0,0,.85)); }
#mobk .b span { margin-top: -1px; font-size: calc(var(--b) * .125); font-weight: 700; letter-spacing: .02em; line-height: 1.05; text-align: center; text-shadow: 0 1px 2px #000, 0 0 4px #000; pointer-events: none; }
#mobk .b .cd { position: absolute; left: 0; right: 0; bottom: 0; height: 0; background: rgba(8,6,4,.68); pointer-events: none; }
#mobk .b .n { position: absolute; font-size: calc(var(--b) * .24); font-weight: 800; color: #ffe7a8; text-shadow: 0 1px 3px #000; pointer-events: none; }
/* Bố cục công thái học theo vòng cung ngón cái phải: Chém (lớn nhất) + Đỡ ngay cạnh dễ bấm parry */
#mobk .hit, #mobk .fire { --s: 1.06; --x: 0; --y: 0; border-color: #f0b858; background: radial-gradient(circle at 32% 24%, rgba(122,42,32,.86) 0%, rgba(44,18,16,.92) 72%, rgba(20,10,9,.96) 100%); }
#mobk .hit svg { width: 54%; height: 54%; }
#mobk .guard { --s: .78; --x: 1.06; --y: -.04; border-color: #9ec4e8; background: radial-gradient(circle at 32% 24%, rgba(46,72,102,.88) 0%, rgba(20,30,44,.92) 74%, rgba(12,18,28,.96) 100%); }
#mobk .guard.alert { border-color: #ffe97a; background: radial-gradient(circle at 35% 28%, rgba(212,126,32,.92), rgba(118,32,22,.94)); box-shadow: 0 0 18px rgba(255,214,84,.95), 0 0 6px rgba(255,80,48,.9), inset 0 0 10px rgba(255,244,176,.55); animation: mobAlert .36s ease-in-out infinite alternate; }
@keyframes mobAlert { from { transform: scale(1); } to { transform: scale(1.09); } }
#mobk .dash, #mobk .surge { --s: .68; --x: .86; --y: .82; border-color: #79d4cc; background: radial-gradient(circle at 32% 24%, rgba(30,86,86,.86) 0%, rgba(16,38,40,.92) 75%); }
#mobk .wave { --s: .64; --x: .04; --y: 1.08; border-color: #e8be60; }
#mobk .seal { --s: .64; --x: 1.62; --y: .68; border-color: #c28ef2; background: radial-gradient(circle at 32% 24%, rgba(74,40,104,.86) 0%, rgba(28,16,42,.92) 75%); }
#mobk .act { --s: .70; --x: 1.84; --y: -.08; border-color: #e4c06c; }
#mobk .act.hot { border-color: #fff0a4; background: radial-gradient(circle at 35% 25%, rgba(176,124,34,.92), rgba(84,54,14,.94)); box-shadow: 0 0 16px rgba(255,218,102,.9); }
#mobk .horse { --x: .86; --y: 1.50; --s: .52; } #mobk .horn { --x: .86; --y: 1.50; --s: .58; } #mobk .cheer { --x: .08; --y: 1.02; --s: .68; }
#mobk .leap { --x: 0; --y: 0; --s: 1.02; border-color: #f0c868; } #mobk .surge { --s: .74; --x: 1.08; --y: -.04; }
#mobk.walk .dash, #mobk.town .act { --x: 0; --y: 0; --s: .86; } #mobk.walk .act { --x: 1.02; --y: 0; --s: .78; } #mobk.ride .act { --x: 1.08; --y: -.04; --s: .76; }
#mobk .menu, #mobk .esc, #mobk .drop { --s: .54; bottom: auto; top: 8px; } #mobk .menu { right: calc(var(--r) + 8px + var(--clock, 70px)); } #mobk .esc, #mobk .drop { right: calc(var(--r) + 8px); }
#mobk .ok, #mobk .more { --x: -.06; --y: .34; } #mobk .right { --x: -.06; --y: 1.06; } #mobk .left { --x: .68; --y: 1.06; } #mobk .less { --x: .68; --y: .34; }
/* Cần điều khiển cảm ứng thiết kế la bàn cổ điển khắc đồng */
#mobk .ring { position: absolute; width: calc(var(--b) * 1.62); height: calc(var(--b) * 1.62); margin: calc(var(--b) * -.81) 0 0 calc(var(--b) * -.81); border-radius: 50%;
  border: 2px solid rgba(212,175,90,.65);
  background: radial-gradient(circle, rgba(20,15,11,.24) 0%, rgba(20,15,11,.48) 78%, rgba(212,175,90,.18) 100%);
  box-shadow: inset 0 0 12px rgba(0,0,0,.45), 0 2px 10px rgba(0,0,0,.35); box-sizing: border-box; display: none; }
#mobk .ring::before { content: ''; position: absolute; inset: 7px; border-radius: 50%; border: 1px dashed rgba(242,211,132,.32); }
#mobk .ring.on { display: block; } #mobk .ring.idle { opacity: .48; }
#mobk .ring.run { border-color: #ffe88a; box-shadow: 0 0 16px rgba(255,218,104,.75), inset 0 0 12px rgba(255,218,104,.28); }
#mobk .knob { position: absolute; left: 50%; top: 50%; width: 42%; height: 42%; margin: -21% 0 0 -21%; border-radius: 50%;
  background: radial-gradient(circle at 34% 30%, #fff4cf 0%, #dfc078 46%, #8f6b2e 100%);
  border: 2px solid #2b1d10; box-shadow: 0 3px 8px rgba(0,0,0,.6), inset 0 1px 2px rgba(255,255,255,.65); box-sizing: border-box; }
#mobk .aim { position: absolute; left: 0; top: 0; width: 0; height: 0; display: none; } #mobk .aim::after { content: ''; position: absolute; left: 34px; top: -9px; width: 100px; height: 18px; background: linear-gradient(90deg, #ffe69a22, #ffe69add); clip-path: polygon(0 32%, 78% 32%, 78% 0, 100% 50%, 78% 100%, 78% 68%, 0 68%); }
#mobr { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; flex-direction: column; gap: 22px; background: #0b0d12; color: #efe6d0; font: 18px 'Segoe UI', 'Noto Sans', Roboto, sans-serif; text-align: center; touch-action: none; } #mobr div { width: 54px; height: 92px; border: 4px solid #c9a24a; border-radius: 10px; animation: mobr 2.2s ease-in-out infinite; } @keyframes mobr { 0%, 25% { transform: none; } 60%, 100% { transform: rotate(-90deg); } }
@media (orientation: portrait) { html.mob #mobr { display: flex; } }
/* giao diện chung: bám góc thật của màn hình, chữ to hơn, chừa chỗ cho hai ngón cái */
html.mob #ui { --sl: calc(env(safe-area-inset-left, 0px) / var(--k)); --sr: calc(env(safe-area-inset-right, 0px) / var(--k)); --l: calc(4px + var(--sl) - var(--ox)); --e: calc(4px + var(--sr) - var(--ox)); --t: calc(3px - var(--oy)); }
html.mob #ui-vitals { left: var(--l); top: var(--t); transform: scale(.78); }
html.mob #c1-gold { left: var(--l); top: calc(var(--t) + 36px); font-size: 7px; }
html.mob #c1-map { left: var(--l); top: calc(var(--t) + 56px); pointer-events: auto; } html.mob #c1-map .t { font-size: 6.5px; }
html.mob #c1-clock, html.mob #ct-clock { left: auto; right: var(--e); top: var(--t); pointer-events: auto; }
html.mob #ui-obj { left: auto; right: var(--e); top: calc(var(--t) + 62px); width: 128px; font-size: 7.2px; pointer-events: auto; } html.mob #ui-obj .kind { font-size: 6.5px; }
html.mob #ui-toast { top: calc(var(--t) + 20px); } html.mob #ui-toast div { font-size: 8.5px; }
html.mob #ver, html.mob #c1-skills, html.mob #ui.boxed #c1-map, html.mob #seap .tip, html.mob #hs .tip, html.mob #ui .foot .h { display: none; }
html.mob #c1-items { left: 180px; top: calc(243px + var(--oy)); transform: scale(1.14); } html.mob #c1-items .slot { pointer-events: auto; } html.mob #c1-items .slot.off { pointer-events: none; }
html.mob #ui-dialog { left: 24px; width: 432px; } html.mob #ui-dialog .txt { font-size: 9.6px; } html.mob #ui-dialog .who { font-size: 10px; } html.mob #ui-dialog .hint { font-size: 7px; margin-top: 0; }
html.mob #ui-menu { left: 44px; width: 392px; top: 50px; } html.mob #ui-menu.bottom { top: auto; left: 34px; width: 412px; } html.mob #ui-menu .title { font-size: 10px; } html.mob #ui-menu .desc { font-size: 9px; } html.mob #ui-menu .opt { font-size: 9.4px; padding: 5px 8px; }
html.mob #ui-head { height: 15px; font-size: 8.5px; } html.mob #ui-head .k { width: 13px; height: 13px; font-size: 9px; }
html.mob #gm .foot .d { font-size: 9px; } html.mob #gm .row, html.mob #horses .row { font-size: 8.5px; }
html.mob #seap .map { left: var(--l); top: calc(var(--t) + 58px); } html.mob #seap .wind { left: calc(var(--l) + 72px); top: calc(var(--t) + 52px); } html.mob #seap .hull { top: calc(236px + var(--oy)); }
html.mob #hs .map { left: auto; right: var(--e); top: var(--t); } html.mob #hs .nm { top: calc(226px + var(--oy)); } html.mob #hs .st { top: calc(236px + var(--oy)); } html.mob #hs .ch { top: calc(234px + var(--oy)); } html.mob #ui:has(#hs .st:not([style*=none])) #c1-items { display: none; }
html.mob #brg .horn { right: auto; left: 198px; bottom: calc(32px - var(--oy)); text-align: center; } html.mob #brg .horn .bar { right: auto; left: 0; }
html.mob #ct-mini { left: var(--l); top: calc(var(--t) + 12px); bottom: auto; pointer-events: auto; } html.mob #ct-map .bar { padding-right: 90px; }
html.mob #gal { padding: 16px max(26px, env(safe-area-inset-right)) 16px max(26px, env(safe-area-inset-left)); } html.mob #gal button { padding: 8px 14px; } html.mob #gal-hint { display: none; }
`;
const fire = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }));
const finger = (e) => e.pointerType !== 'mouse' || Q.has('mobile');

export const touch = {
  on: false, held: new Map(), ring: null, run: false, fingers: new Map(), swipe: null, aimT: 0,

  init(game) {
    if (!MOBILE) return;
    this.g = game; pad.touch = true;
    document.documentElement.classList.add('mob');
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const zone = this.zone = document.createElement('div'), el = this.el = document.createElement('div'), turn = document.createElement('div');
    zone.id = 'mob'; el.id = 'mobk'; turn.id = 'mobr';
    turn.innerHTML = '<div></div>Xoay ngang điện thoại để chơi';
    el.innerHTML = '<div class="ring"><div class="knob"></div></div><div class="aim"></div>' + Object.entries(KEYS).map(([k, [, pic, name]]) => `<div class="b ${k}" data-k="${k}">${pic}${name ? `<span>${name}</span>` : ''}<div class="cd"></div><span class="n"></span></div>`).join('');
    document.body.append(zone, el, turn);
    this.pot = el.querySelector('.ring'); this.knob = el.querySelector('.knob'); this.arrow = el.querySelector('.aim');
    this.b = Object.fromEntries([...el.querySelectorAll('.b')].map((d) => [d.dataset.k, d]));
    for (const d of Object.values(this.b)) this.button(d);
    this.stick(zone); this.pinch(); this.shortcuts();
    for (const t of ['contextmenu', 'gesturestart', 'dragstart', 'selectstart']) addEventListener(t, (e) => e.preventDefault());
    addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release(); });
    // gắn bàn phím rời vào điện thoại thì cất nút đi; chạm màn hình là hiện lại
    addEventListener('keydown', (e) => { if (e.isTrusted && /^(Key|Digit|Arrow|Space|Shift|Escape)/.test(e.code)) this.show(false); }, true);
    addEventListener('pointerdown', (e) => { if (!finger(e)) return; if (pad.on) pad.leave(); this.show(true); }, true);
    addEventListener('pointerup', (e) => { if (finger(e)) this.full(); }, true);
    this.show(true);
    let last = performance.now();
    const loop = (now) => { this.frame(Math.min(0.1, (now - last) / 1000)); last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  },
  /** Cầm dọc thì game đứng yên chờ xoay ngang. */
  get blocked() { return MOBILE && innerHeight > innerWidth; },
  show(on) {
    if (this.on === on) return;
    this.on = on; this.el.classList.toggle('hid', !on);
    if (on) { stopLabels(); touchLabels(); startLabels(); } else { this.release(); stopLabels(); }
  },
  /** Lần chạm đầu tiên: ra toàn màn hình và khoá chiều ngang, nếu trình duyệt cho. Người chơi tự thoát ra thì thôi, còn mục bật tắt trong Tuỳ chọn. */
  full() {
    if (this.asked) return;
    this.asked = true;
    const r = document.documentElement;
    if (Q.has('shot') || document.fullscreenElement || !r.requestFullscreen) return;
    r.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  },

  // ------------------------------------------------------------ gõ phím thay
  press(id, code) { this.held.set(id, code); fire('keydown', code); },
  lift(id) { const code = this.held.get(id); if (!code) return; this.held.delete(id); if (![...this.held.values()].includes(code)) fire('keyup', code); },
  tap(code) { fire('keydown', code); fire('keyup', code); },
  release() {
    for (const code of new Set(this.held.values())) fire('keyup', code);
    this.held.clear(); this.ring = null; this.run = false; this.aimAt(null); pad.move.x = pad.move.z = 0;
    for (const d of Object.values(this.b)) { d.classList.remove('down'); d.__id = null; }
  },

  // ------------------------------------------------------------ nút bấm
  button(d) {
    const k = d.dataset.k, [code, , , aims] = KEYS[k], hold = k === 'fire';
    let at = null;
    d.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (d.__id != null) return;
      d.__id = e.pointerId; at = { x: e.clientX, y: e.clientY }; d.classList.add('down');
      if (k === 'hit' || k === 'guard' || k === 'dash') navigator.vibrate?.(10);
      try { d.setPointerCapture(e.pointerId); } catch { /* ngón tay đã nhấc */ }
      if (!aims || hold) this.press(k, code);          // nút ngắm được thì thả tay mới ra đòn
    });
    d.addEventListener('pointermove', (e) => {
      if (e.pointerId !== d.__id || !aims) return;
      const x = e.clientX - at.x, z = e.clientY - at.y, l = Math.hypot(x, z), R = d.offsetWidth * 0.9;
      this.aimAt(l > SLOP ? { x: (x / l) * Math.min(1, l / R), z: (z / l) * Math.min(1, l / R) } : null);
    });
    const up = (e) => {
      if (e.pointerId !== d.__id) return;
      d.__id = null; d.classList.remove('down');
      if (!aims || hold) { this.lift(k); if (hold) this.aimAt(null); return; }
      if (e.type === 'pointerup') this.tap(code);
      this.aimAt(null);
    };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
  },
  aimAt(a) { pad.aim = a; if (!this.arrow) return; this.arrow.style.display = a ? 'block' : 'none'; if (a) this.point(a); },
  /** Mũi tên ngắm mọc ra từ chỗ nhân vật đứng trên màn hình. */
  point(a) { const s = shared.uPlayerScr.value, r = this.g.renderer.getPixelRatio(), sea = this.mode === 'sea'; this.arrow.style.transform = `translate(${sea ? innerWidth / 2 : s.x / r}px, ${sea ? innerHeight * 0.55 : innerHeight - s.y / r}px) rotate(${Math.atan2(a.z, a.x)}rad)`; },

  // ------------------------------------------------------------ cần điều khiển: đặt ngón tay vào đâu ở nửa trái thì cần mọc ở đó
  stick(zone) {
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const s = SETS[this.mode] ?? SETS.off;
      if (s.tap) { this.press(`tap${e.pointerId}`, s.tap); try { zone.setPointerCapture(e.pointerId); } catch { /* đã nhấc */ } return; }
      if (!s.stick || this.ring || e.clientX > innerWidth * 0.5) return;
      const R = this.R = this.pot.offsetWidth / 2, c = { x: Math.max(R * 0.9, e.clientX), y: Math.min(innerHeight - R * 0.9, Math.max(R * 0.9, e.clientY)) };
      this.ring = { id: e.pointerId, ...c }; this.run = false;
      try { zone.setPointerCapture(e.pointerId); } catch { /* đã nhấc */ }
      this.push(e);
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.ring?.id) this.push(e); });
    const up = (e) => { this.lift(`tap${e.pointerId}`); if (e.pointerId !== this.ring?.id) return; this.ring = null; this.run = false; pad.move.x = pad.move.z = 0; };
    zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
  },
  push(e) {
    const { ring, R } = this, x = e.clientX - ring.x, z = e.clientY - ring.y, l = Math.hypot(x, z), k = Math.min(1, l / R);
    this.run = l > R * (this.run ? 1.12 : RIM);
    this.knob.style.transform = l ? `translate(${(x / l) * k * R * 0.8}px, ${(z / l) * k * R * 0.8}px)` : '';
    const live = k > 0.2;
    pad.move.x = live ? (x / l) * k : 0; pad.move.z = live ? (z / l) * k : 0;
  },

  // ------------------------------------------------------------ chụm hai ngón để phóng bản đồ (thay lăn chuột), vuốt dọc để lên xuống trong bảng
  pinch() {
    const F = this.fingers, far = () => { const [a, b] = [...F.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    let gap = 0, pin = false;
    const mine = (e) => finger(e) && (this.mode === 'map' || this.mode === 'list' || this.mode === 'town') && !e.target.closest?.('#mobk, #mob');
    addEventListener('pointerdown', (e) => {
      if (e.__mob || !mine(e)) return;
      F.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.swipe = F.size === 1 && this.mode === 'list' ? { y: e.clientY } : null;
      if (F.size !== 2) return;
      e.stopPropagation(); gap = far(); pin = true;
      const q = new PointerEvent('pointercancel', { pointerId: [...F.keys()][0], bubbles: true }); q.__mob = true; e.target.dispatchEvent(q);      // ngón thứ nhất thôi kéo bản đồ
    }, true);
    addEventListener('pointermove', (e) => {
      const p = F.get(e.pointerId);
      if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (this.swipe) { const n = Math.trunc((e.clientY - this.swipe.y) / ROW); if (n) { this.swipe.y += n * ROW; for (let i = 0; i < Math.abs(n); i++) this.tap(n < 0 ? 'ArrowDown' : 'ArrowUp'); } }
      if (!pin) return;
      e.stopPropagation();
      if (F.size < 2) return;
      const d = far(), k = d / gap;
      if (k < 1.18 && k > 1 / 1.18) return;
      gap = d; const [a, b] = [...F.values()];
      e.target.dispatchEvent(new WheelEvent('wheel', { deltaY: k > 1 ? -100 : 100, clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2, bubbles: true, cancelable: true }));
    }, true);
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.__mob || !F.delete(e.pointerId)) return; this.swipe = null; if (pin) { if (t === 'pointerup') e.stopPropagation(); pin = F.size > 0; } }, true);
  },
  /** Chạm thẳng vào đồ vật trên giao diện: ô thuốc, bản đồ tròn, dòng nhiệm vụ, đồng hồ. */
  shortcuts() {
    addEventListener('pointerdown', (e) => {
      const q = (s) => e.target.closest?.(s), slot = q('#c1-items .slot'), code = slot ? `Digit${[...slot.parentNode.children].indexOf(slot) + 1}` : q('#c1-map, #ct-mini') ? 'KeyM' : q('#ui-obj') ? 'KeyC' : q('#c1-clock') ? 'KeyN' : null;
      if (!code) return;
      e.preventDefault();
      if (SETS[this.mode]?.keys.includes('menu')) this.tap(code);
    });
  },

  // ------------------------------------------------------------ mỗi khung hình: đổi bộ nút theo việc đang làm
  want() {
    const { ui, cur } = this.g;
    if (this.blocked) return 'off';
    if (ui.menu) return ui.menu.cancelable ? 'cancel' : 'pick';
    if (ui.dialog) return 'talk';
    if (!cur || this.g.loading || this.g.frozen) return 'off';
    const m = cur.touchMode?.() ?? cur.padMode?.() ?? (cur.hud?.open ? 'off' : 'town');
    return SETS[m]?.stick && (ui.root.classList.contains('cine') || ui.root.classList.contains('finish')) ? 'none' : m;
  },
  frame() {
    const m = this.on && !pad.on ? this.want() : 'off', { g } = this;
    if (m !== this.mode) {
      const was = SETS[this.mode], s = SETS[m] ?? SETS.off; this.mode = m;
      this.el.className = `${m}${this.on ? '' : ' hid'}`;
      for (const [k, d] of Object.entries(this.b)) {
        const on = s.keys.includes(k); d.classList.toggle('on', on);
        if (!on) { this.lift(k); d.__id = null; d.classList.remove('down'); }
      }
      if (!s.stick) { this.ring = null; this.run = false; pad.move.x = pad.move.z = 0; }
      if (!s.stick || was?.stick) this.aimAt(null);
      if (!s.tap) for (const id of [...this.held.keys()]) if (id.startsWith('tap')) this.lift(id);
    }
    if (!this.on || pad.on) return;
    g.mouse.at = null;                 // chạm màn hình không phải là trỏ chuột, đừng để nó giành hướng ngắm
    const s = SETS[m] ?? SETS.off;
    if (this.run && s.stick && m !== 'sea') { if (!this.held.has('run')) this.press('run', 'ShiftLeft'); } else this.lift('run');
    for (const c of this.held.values()) if (c === 'KeyL' || c === 'ShiftLeft' || (c === 'Space' && m === 'sea')) g.keys.add(c);      // game vừa xoá phím (đổi cảnh) mà tay vẫn giữ
    const { ring, pot } = this;
    pot.classList.toggle('on', !!s.stick && (m !== 'none' || !!ring)); pot.classList.toggle('idle', !ring); pot.classList.toggle('run', this.run);
    const R = pot.offsetWidth / 2, x = Math.round(ring ? ring.x : R * 1.45), y = Math.round(ring ? ring.y : innerHeight - R * 1.3);
    if (!ring && this.was !== null) this.knob.style.transform = '';
    this.was = ring; pot.style.left = x + 'px'; pot.style.top = y + 'px';
    if (pad.aim) this.point(pad.aim);
    // nút bàn tay sáng lên khi có việc để làm; nút Đỡ nhấp nháy báo hiệu khi quái đang gồng đòn
    const ask = g.ui.el.head.style.display === 'flex'; this.b.act.classList.toggle('hot', ask); this.b.act.classList.toggle('dim', !ask && !['ride', 'sea'].includes(m));
    this.b.guard.classList.toggle('alert', !!g.cur?.touchDanger?.());
    const cd = g.cur?.touchWait?.();
    for (const k of ['wave', 'seal', 'dash']) {
      const [left, all] = cd?.[k] ?? [0, 1], d = this.b[k], h = `${Math.round((Math.max(0, left) / all) * 100)}%`, n = left > 0.95 ? String(Math.ceil(left)) : '';
      if (d.__h !== h) { d.__h = h; d.querySelector('.cd').style.height = h; }
      if (d.__n !== n) { d.__n = n; d.querySelector('.n').textContent = n; }
    }
    const k = `${Math.round((m === 'race' ? 84 : 52) * g.ui.scale)}px`; if (k !== this.clock) { this.clock = k; this.el.style.setProperty('--clock', k); }
  },
};
