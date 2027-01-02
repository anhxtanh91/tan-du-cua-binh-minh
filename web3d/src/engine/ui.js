// Giao diện (chuyển từ scripts/hud.gd): mọi thứ dựng trên khung ảo 480 x 270 như bản Godot rồi phóng to vừa màn hình.
// Gồm: cụm máu/thể lực góc trái, thông báo, tên vùng, mục tiêu, thanh máu boss, hộp thoại có ảnh bán thân,
// menu lựa chọn, lớp mờ dần / chớp sáng / thanh điện ảnh.
import { BASE } from '../materials.js';

const TYPE_STEP = 0.01;    // giây giữa hai ký tự hiện ra (khoảng 100 ký tự mỗi giây)
const CLOSE_HOLD = 0.35;   // bấm F ở trang cuối: bảng thoại nán lại chừng này giây
const CLOSE_FADE = 0.25;   // rồi mờ dần trong chừng này giây

const css = /* css */`
#ui { position: fixed; left: 0; top: 0; width: 480px; height: 270px; transform-origin: 0 0; pointer-events: none;
  font-family: 'Segoe UI', 'Noto Sans', Tahoma, sans-serif; color: #fff; z-index: 5; }
#ui * { box-sizing: border-box; }
.ol { text-shadow: 0 0 1px #000, 0.6px 0.6px 0 #000, -0.6px -0.6px 0 #000, 0.6px -0.6px 0 #000, -0.6px 0.6px 0 #000; }
#ui-vitals { position: absolute; left: 2px; top: 2px; transform: scale(0.68); transform-origin: 0 0; }
#ui-vitals .port { position: absolute; left: 3px; top: 3px; width: 32px; height: 32px; image-rendering: pixelated; }
#ui-vitals .name { position: absolute; left: 1px; top: 30px; width: 36px; text-align: center; font-size: 7px; color: #ffe8b0; }
.bar { position: absolute; background: #29190f; border: 1px solid #b8893c; border-radius: 2px; box-shadow: 0 1px 1px #0008; }
.bar .fill { position: absolute; left: 1px; top: 1px; bottom: 1px; }
.bar .fill::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 1px; background: #fff3; }
.bar .tag { position: absolute; left: 4px; top: 50%; transform: translateY(-52%); font-size: 7px; color: #fff6dc; font-weight: 600; }
.bar .val { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-52%); text-align: center; font-size: 7px; color: #fff6dc; }
#ui-toast { position: absolute; left: 126px; top: 22px; width: 222px; display: flex; flex-direction: column; align-items: center; gap: 1px; }
#ui-toast div { font-size: 8px; color: #fff2c0; text-align: center; transition: opacity .5s; }
#ui-region { position: absolute; left: 0; width: 480px; top: 206px; text-align: center; font-size: 12px; color: #ffe8a8;
  text-shadow: 0 0 2px #221d2e, 1px 1px 0 #221d2e, -1px -1px 0 #221d2e, 1px -1px 0 #221d2e, -1px 1px 0 #221d2e; opacity: 0; transition: opacity .8s; }
#ui-obj { position: absolute; left: 352px; top: 66px; width: 122px; text-align: right; font-size: 6px; color: #e0e6ff; white-space: pre-line; }
#ui-obj .kind { font-size: 5.5px; color: #ffd27a; margin-bottom: 1px; } #ui-obj .kind.sub { color: #a5e6b0; }
#ui-boss { position: absolute; left: 140px; top: 24px; width: 200px; display: none; }
#ui-boss .lbl { font-size: 8px; color: #c9b8ff; text-align: center; }
#ui-boss .bg { margin-top: 1px; height: 5px; background: #000b; padding: 1px; }
#ui-boss .fill { height: 3px; background: #7a4bff; }
#ui-bust { position: absolute; display: none; image-rendering: auto; }
#ui-dialog { position: absolute; left: 40px; top: 196px; width: 400px; min-height: 64px; display: none; padding: 5px 9px;
  background: rgba(13,13,23,0.95); border: 1px solid #c9a24a; border-radius: 3px; box-shadow: 0 0 0 1px #0008; }
#ui-dialog .who { font-size: 9px; color: #ffd27a; font-weight: 600; min-height: 11px; }
#ui-dialog .txt { font-size: 8px; line-height: 1.32; min-height: 32px; margin-top: 2px; }
/* chữ hiện dần từ trái qua phải: mỗi ký tự một span, trễ theo thứ tự; cả câu đã nằm sẵn chỗ nên dòng không nhảy */
#ui-dialog .txt span { visibility: hidden; animation: ui-type 1ms forwards; }
#ui-dialog .txt.done span { visibility: visible; animation: none; }
@keyframes ui-type { to { visibility: visible; } }
#ui-dialog.closing, #ui-bust.closing { opacity: 0; transition: opacity ${CLOSE_FADE}s; }
#ui-dialog .hint { font-size: 6.5px; color: #b3b3cc; text-align: right; margin-top: 2px; }
#ui-menu { position: absolute; left: 64px; top: 70px; width: 352px; display: none; padding: 6px 10px;
  background: rgba(15,15,26,0.92); border: 1px solid #c9a24a; border-radius: 3px; }
#ui-menu.bottom { top: auto; bottom: 8px; left: 40px; width: 400px; }
#ui-menu .title { font-size: 9px; color: #ffd27a; font-weight: 600; }
#ui-menu .desc { font-size: 8px; color: #ccd9ff; margin: 2px 0; }
#ui-menu .opt { font-size: 8px; padding: 2px 6px; margin-top: 2px; border: 1px solid transparent; border-radius: 2px; }
#ui-menu .opt.sel { background: rgba(201,162,74,0.22); border-color: #c9a24a; color: #fff4cf; }
#ui-menu .opt.off { color: #777; }
#ui-head { position: absolute; display: none; height: 13px; padding: 0 4px 0 1px; align-items: center; gap: 3px;
  background: rgba(26,26,31,0.86); border: 1px solid rgba(217,184,102,0.75); border-radius: 3px; font-size: 7px; font-weight: 600; white-space: nowrap; }
#ui-head .k { width: 11px; height: 11px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid #ffe69a;
  border-radius: 2px; color: #ffe69a; background: rgba(46,41,31,0.9); font-size: 7px; }
/* --ox, --oy: phần cửa sổ thừa ra ngoài khung 480x270 (fit()), để lớp phủ và dải đen ôm sát mép màn hình */
.fxl { position: absolute; left: calc(-1 * var(--ox)); top: calc(-1 * var(--oy)); right: calc(-1 * var(--ox)); bottom: calc(-1 * var(--oy)); overflow: hidden; }
#ui.cine #ui-vitals, #ui.cine #ui-obj { visibility: hidden !important; }
/* đòn kết liễu trùm: cất hết bảng biểu, chỉ còn cảnh diễn */
#ui.finish > :not(#ui-bar-top, #ui-bar-bot, .fxl) { visibility: hidden !important; }
#ui-bar-top, #ui-bar-bot { position: absolute; left: calc(-1 * var(--ox)); right: calc(-1 * var(--ox)); height: 26px; z-index: -1; background: #050208; transition: transform .35s; }
#ui-bar-top { top: calc(-26px - var(--oy)); } #ui-bar-bot { bottom: calc(-26px - var(--oy)); }
#ui-fade { background: #050208; opacity: 1; }
#ui-flash { background: #fff; opacity: 0; }
`;

const PORTRAITS = [
  ['Halvard', 'garan', 'grayscale(0.75) brightness(0.95)'], ['Petra', 'refugee_woman', 'saturate(1.25) brightness(0.88) hue-rotate(-12deg)'], ['Bodin', 'porter', 'sepia(0.3) brightness(0.92)'], ['Inga', 'lady', 'saturate(0.45) brightness(0.86) hue-rotate(160deg)'], ['Leif', 'village_boy', 'sepia(0.2)'], ['Skarn', 'ranger', 'brightness(0.6)'], ['Marit', 'refugee_woman', 'grayscale(0.6) brightness(0.85)'], ['Hask', 'porter', 'hue-rotate(170deg) saturate(0.5)'], ['Đứa nhỏ', 'mira', 'saturate(0.6) brightness(0.9)'],
  ['Wilmot', 'elder', 'sepia(0.35) brightness(0.9)'], ['Sơ Elspeth', 'elder_f', 'saturate(0.5) brightness(1.05)'], ['Sabine', 'elder_f', 'hue-rotate(-16deg) saturate(0.9) brightness(1.06)'], ['Lũ trẻ', 'village_boy'], ['Bastian', 'lord'], ['Người ở Xóm Nam', 'refugee_woman'], ['Perrin', 'guard', 'brightness(0.85)'], ['Emmon', 'guard', 'grayscale(0.5) brightness(0.8)'], ['Cậu bé', 'village_boy', 'sepia(0.25)'], ['Gunnild', 'elder_f', 'sepia(0.4) brightness(0.9)'], ['Đám người', 'porter', 'grayscale(0.4)'],
  ['Hadric', 'orin_bees', 'saturate(0.7)'], ['Người hàng xóm', 'refugee_woman', 'saturate(0.7)'], ['Người đàn bà', 'refugee_woman', 'hue-rotate(20deg)'], ['Corbin', 'elder', 'saturate(0.7) brightness(0.92)'], ['Người mang tên Joric', 'ranger', 'saturate(0.7)'], ['Em trai Merle', 'village_boy', 'hue-rotate(20deg)'], ['Merle', 'lady', 'sepia(0.35) brightness(0.94)'], ['Linnet', 'mira', 'saturate(0.75)'], ['Wick', 'village_boy', 'hue-rotate(-15deg)'], ['Posy', 'mira', 'brightness(1.08)'], ['Người phụ nữ', 'refugee_woman', 'saturate(0.8)'],
  ['Ambrose', 'ambrose'], ['Halric', 'halric'], ['Lorcan', 'lorcan'], ['Nessa', 'nessa'], ['Garrod', 'garrod'], ['Hild', 'hild'], ['Runa', 'runa'], ['Colm', 'colm'], ['Pia', 'pia'], ['Fergus', 'fergus'], ['Người ngoài rào', 'refugee_woman', 'grayscale(0.6) brightness(0.75)'], ['Chủ quán', 'porter', 'saturate(0.8)'], ['Dân trấn', 'porter', 'grayscale(0.3)'],
  ['Vua Caelor', 'caelor'], ['Oriel', 'oriel'], ['Trưởng lão Maelor', 'maelor'], ['Ghazrak', 'ghazrak'], ['Seraphina', 'seraphina'], ['Lính tuần rừng', 'aelion', 'saturate(0.7) brightness(0.9)'], ['Thư lại', 'aelion', 'hue-rotate(150deg) saturate(0.5)'], ['Dân Xóm Rêu', 'aelion', 'sepia(0.35) brightness(0.95)'], ['Đứa bé', 'village_boy'], ['Taniel', 'aelion', 'saturate(0.55) brightness(1.12)'], ['Lioren', 'aelion', 'hue-rotate(18deg) brightness(0.82)'],
  ['Ithil', 'elder', 'sepia(0.3) brightness(0.95)'], ['Lirael', 'oriel', 'sepia(0.35) brightness(1.05)'], ['Aldwin', 'ranger', 'saturate(0.7) brightness(0.95)'], ['Thalion', 'aelion', 'hue-rotate(40deg) brightness(1.05)'], ['Haleth', 'aelion', 'hue-rotate(40deg) brightness(0.72)'], ['Oswald', 'noble', 'sepia(0.35) brightness(1.02)'], ['Hedda', 'elder_f'],
  ['Thợ xay Joss', 'porter', 'sepia(0.2)'], ['Chị Greta', 'refugee_woman', 'saturate(0.75) brightness(0.92)'], ['Mog', 'ghazrak', 'saturate(0.7) brightness(0.95)'], ['Miriel', 'seraphina', 'sepia(0.5) brightness(1.1)'], ['Faron', 'faelar', 'sepia(0.3)'], ['Nimriel', 'oriel', 'saturate(0.6) hue-rotate(-20deg)'], ['Maud', 'refugee_woman', 'saturate(0.5) brightness(0.78)'], ['Nerwen', 'oriel', 'grayscale(0.55) brightness(1.1)'], ['Đứa nhỏ', 'village_boy'],
  ['Ilvaine', 'oriel', 'saturate(0.55) brightness(0.86) hue-rotate(20deg)'], ['Faelar', 'faelar'], ['Berta', 'refugee_woman'], ['Bé Wren', 'mira', 'hue-rotate(40deg)'], ['Đội trưởng Theron', 'aelion', 'grayscale(0.55) brightness(0.72)'], ['Người Elf', 'aelion', 'saturate(0.6)'],
  ['Eiran', 'ranger', 'hue-rotate(-52deg) saturate(0.8) brightness(1.08)'], ['Trưởng làng Hobart', 'elder', 'sepia(0.35)'], ['Thợ gặt Wim', 'porter'], ['Bé Nan', 'mira'], ['Bertram', 'porter', 'grayscale(0.35) brightness(0.86)'], ['Người mẹ Elf', 'oriel', 'hue-rotate(60deg) brightness(0.92)'], ['Con gái Oriel', 'oriel', 'saturate(1.5) brightness(1.12)'], ['Người đốn củi', 'porter', 'brightness(0.75)'], ['Vợ Bertram', 'refugee_woman', 'saturate(0.6)'],
  ['Thuyền trưởng Hắc Kình', 'ranger', 'brightness(0.55) hue-rotate(40deg)'], ['Rowan', 'ranger', 'saturate(0.7) brightness(0.92)'], ['Móc Sắt', 'porter', 'brightness(0.6)'],
  ['Haldor', 'haldor'], ['Bóng Ma Non', 'village_boy', 'grayscale(1) sepia(0.5) hue-rotate(165deg) saturate(2.4) brightness(1.15) opacity(0.82)'], ['Lão gác tháp Wystan', 'elder', 'grayscale(0.6) brightness(0.9)'], ['Người bán cá', 'elder_f'], ['Trưởng bến cảng Corwin', 'lord', 'brightness(0.85)'], ['Đội trưởng tuần tra', 'guard'], ['Lính trẻ', 'guard', 'brightness(1.15)'], ['Người tị nạn nữ', 'refugee_woman'], ['Hành khách', 'ranger', 'brightness(0.75)'], ['Người nhà nạn nhân', 'refugee_woman', 'brightness(0.85)'], ['Orin', 'orin_bees'], ['Eron', 'eron'], ['Mira', 'mira'],
  ['Kael', 'kael'], ['???', 'kael'],
  ['Vệ Thần', 'guardian'], ['Clara', 'clara'], ['Julian', 'noble'], ['Soren', 'mage'], ['Mort', 'elder', 'brightness(0.82)'],
  ['Người Đàn Ông Tị Nạn', 'porter', 'brightness(0.8)'],
  ['Cung thủ Tiên Tộc', 'aelion'], ['Aelion', 'aelion'], ['Chiến binh Người Lùn', 'thrain'], ['Thrain', 'thrain'],
  ['Lyra (Biến dị)', 'lyra_dark'], ['Nữ tu Lyra', 'lyra'], ['Lyra', 'lyra_dark'],
  ['Maren', 'elder'], ['Ông lão', 'elder'], ['Ông cụ', 'elder'], ['Cụ già', 'elder'], ['Bà cụ', 'elder_f'], ['Garan', 'garan'],
  ['Lính gác', 'guard'], ['Bram', 'merchant'], ['Toma', 'merchant'], ['Thương nhân', 'merchant'],
  ['Malakor', 'malakor'], ['Tide', 'elder'], ['Hanna', 'lady'], ['Isolde', 'lady'], ['Doran', 'lord'], ['Lena', 'refugee_woman', 'grayscale(0.7) brightness(0.7)'],
  ['Aldous', 'mage'], ['Vex', 'ranger', 'brightness(0.65)'], ['Fenn', 'porter'], ['Rolf', 'guard'], ['Lính canh', 'guard'],
  ['Người phụ nữ tị nạn', 'refugee_woman'], ['Đứa trẻ', 'village_boy'],
  ['Người phụ nữ', 'refugee_woman'], ['Quý bà', 'lady'], ['Quý ông', 'lord'], ['Quốc vương', 'lord'], ['Ca nữ', 'lady', 'saturate(1.25)'], ['Cậu bé', 'village_boy'], ['Học giả', 'mage'], ['Thuỷ thủ', 'ranger'], ['Thợ thủ công', 'porter'],
  ['khuân vác', 'porter'], ['Dân chài', 'porter'], ['tị nạn', 'ranger', 'brightness(0.75)'], ['Người bệnh', 'ranger', 'brightness(0.65)'],
];

/** Vị trí mặt trong ảnh bán thân (theo chiều cao 456): [y mắt, khoảng mắt tới miệng, x giữa mặt]. Nhờ đó mọi nhân vật hiện mặt to bằng nhau. */
const FACES = {
  haldor: [145, 80, 292], aelion: [80, 44, 200], seraphina: [118, 60, 224], clara: [147, 60, 225], elder: [110, 58, 272], elder_f: [142, 65, 155],
  eron: [137, 68, 290], garan: [87, 51, 225], guard: [133, 54, 202], kael: [121, 55, 201], kael_prologue: [123, 56, 213],
  lady: [139, 68, 242], lord: [143, 68, 170], lyra: [108, 51, 285], lyra_dark: [80, 42, 307], mage: [121, 59, 145],
  malakor: [73, 44, 377], merchant: [145, 67, 270], mira: [129, 66, 280], noble: [105, 61, 255], orin_bees: [164, 70, 230],
  porter: [112, 59, 267], ranger: [125, 59, 270], refugee_woman: [179, 69, 295], thrain: [151, 47, 287], village_boy: [180, 76, 220],
  wraith: [100, 58, 260], caelor: [118, 58, 198], oriel: [122, 60, 212], maelor: [120, 58, 196], faelar: [118, 58, 218], ghazrak: [128, 58, 228], guardian: [162, 50, 294],
  ambrose: [118, 62, 224], halric: [118, 60, 202], lorcan: [125, 59, 270], nessa: [139, 68, 242], garrod: [87, 51, 225],
  hild: [133, 54, 202], runa: [179, 69, 295], colm: [180, 76, 220], pia: [129, 66, 280], fergus: [110, 58, 272],
};
const FACE = 19;          // khoảng mắt tới miệng trên khung hình 480x270

/** Bỏ mọi đoạn trong ( ) (ghi chú kịch bản cho người làm game) và dọn khoảng trắng thừa. */
export function stripNotes(t) {
  let prev = '';
  t = String(t);
  while (prev !== t) { prev = t; t = t.replace(/\([^()]*\)/g, ''); }
  return t.replace(/[ \t]{2,}/g, ' ').replace(/ ([.,!?…])/g, '$1').trim();
}

export class UI {
  constructor() {
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    const root = document.createElement('div');
    root.id = 'ui';
    root.innerHTML = `
      <div id="ui-vitals">
        <img class="port" src="${BASE}ui/ref/portrait.png">
        <div class="bar" id="ui-hp" style="left:36px;top:7px;width:104px;height:11px"><div class="fill" style="background:#c8323a"></div><span class="tag ol">HP</span><span class="val ol"></span></div>
        <div class="bar" id="ui-st" style="left:36px;top:20px;width:88px;height:10px"><div class="fill" style="background:#d6c63c"></div><span class="tag ol">ST</span><span class="val ol"></span></div>
        <div class="bar" id="ui-rot" style="left:36px;top:32px;width:72px;height:9px"><div class="fill" style="background:#7a3cc8"></div><span class="tag ol">MR</span><span class="val ol"></span></div>
        <div class="name ol">???</div>
      </div>
      <div id="ui-obj" class="ol"></div>
      <div id="ui-boss"><div class="lbl ol"></div><div class="bg"><div class="fill"></div></div></div>
      <div id="ui-toast"></div>
      <div id="ui-region"></div>
      <div id="ui-head"><span class="k">F</span><span class="t ol"></span></div>
      <img id="ui-bust">
      <div id="ui-dialog"><div class="who ol"></div><div class="txt ol"></div><div class="hint">[F / Enter / Chuột trái] tiếp tục</div></div>
      <div id="ui-menu"><div class="title ol"></div><div class="desc ol"></div><div class="list"></div></div>
      <div id="ui-paint" class="fxl"></div>
      <div id="ui-bar-top"></div><div id="ui-bar-bot"></div>
      <div id="ui-fade" class="fxl"></div>
      <div id="ui-flash" class="fxl"></div>`;
    document.body.appendChild(root);
    this.root = root;
    const $ = (s) => root.querySelector(s);
    this.el = {
      vitals: $('#ui-vitals'), hp: $('#ui-hp'), st: $('#ui-st'), rot: $('#ui-rot'), name: $('#ui-vitals .name'),
      obj: $('#ui-obj'), boss: $('#ui-boss'), toast: $('#ui-toast'), region: $('#ui-region'), head: $('#ui-head'),
      bust: $('#ui-bust'), dialog: $('#ui-dialog'), who: $('#ui-dialog .who'), txt: $('#ui-dialog .txt'),
      menu: $('#ui-menu'), paint: $('#ui-paint'), barTop: $('#ui-bar-top'), barBot: $('#ui-bar-bot'), fade: $('#ui-fade'), flash: $('#ui-flash'),
    };
    this.dialog = null;
    this.menu = null;
    this.fit();
    addEventListener('resize', () => this.fit());
    addEventListener('keydown', (e) => this.onKey(e));
    addEventListener('mousedown', (e) => { if (e.button === 0 && this.dialog) { this.advance(); e.stopImmediatePropagation(); } }, true);
  }

  /** Phóng khung 480x270 cho vừa cửa sổ, giữ tỉ lệ, căn giữa. */
  fit() {
    const k = Math.min(innerWidth / 480, innerHeight / 270);
    this.scale = k;
    this.root.style.setProperty('--k', k);
    // dư 0.5 đơn vị để làm tròn điểm ảnh không hở mép
    this.root.style.setProperty('--ox', `${(innerWidth / k - 480) / 2 + 0.5}px`);
    this.root.style.setProperty('--oy', `${(innerHeight / k - 270) / 2 + 0.5}px`);
    this.root.style.transform = `translate(${(innerWidth - 480 * k) / 2}px, ${(innerHeight - 270 * k) / 2}px) scale(${k})`;
  }

  get busy() { return !!(this.dialog || this.menu); }

  // ------------------------------------------------------------ cụm máu
  setFlashback(on) { this.el.rot.style.display = on ? 'none' : ''; }
  setVitalsVisible(on) { this.el.vitals.style.display = on ? '' : 'none'; }
  setName(n) { this.el.name.textContent = n; }
  setBar(which, v, max) {
    const b = this.el[which];
    const w = parseFloat(b.style.width) - 2;
    b.querySelector('.fill').style.width = `${Math.max(0, Math.min(1, v / max)) * w}px`;
    b.querySelector('.val').textContent = `${Math.ceil(v)}/${Math.round(max)}`;
  }
  setObjective(t) { this.el.obj.textContent = t || ''; }
  setBoss(name, v, max) {
    if (name == null) { this.el.boss.style.display = 'none'; this.el.toast.style.top = ''; return; }
    this.el.boss.style.display = 'block';
    this.el.toast.style.top = '44px';
    this.el.boss.querySelector('.lbl').textContent = name;
    this.el.boss.querySelector('.fill').style.width = `${Math.max(0, Math.min(1, v / max)) * 100}%`;
  }
  setVisible(on) { for (const k of ['vitals', 'obj', 'boss', 'toast']) this.el[k].style.visibility = on ? 'visible' : 'hidden'; }

  toast(text) {
    const d = document.createElement('div');
    d.className = 'ol';
    d.textContent = text;
    this.el.toast.appendChild(d);
    while (this.el.toast.children.length > 4) this.el.toast.firstChild.remove();
    setTimeout(() => { d.style.opacity = 0; }, 4000);
    setTimeout(() => d.remove(), 4600);
  }

  showRegion(name) {
    const r = this.el.region;
    r.textContent = '— ' + name + ' —';
    r.style.opacity = 1;
    clearTimeout(this._regT);
    this._regT = setTimeout(() => { r.style.opacity = 0; }, 3000);
  }

  /** Nhãn [F] trên đầu vật tương tác, toạ độ theo khung 480x270 (null để ẩn). */
  setHeadPrompt(pt, text) {
    const h = this.el.head;
    if (!pt) { h.style.display = 'none'; return; }
    h.style.display = 'flex';
    h.querySelector('.t').textContent = text;
    h.style.left = `${pt.x - h.offsetWidth / 2}px`;
    h.style.top = `${pt.y - 16}px`;
  }

  // ------------------------------------------------------------ hội thoại
  /** lines: mảng [người nói, nội dung]. Trả về Promise xong khi người chơi đọc hết. */
  say(lines) {
    const ls = lines.map(([w, t]) => [stripNotes(w), stripNotes(t)]).filter(([, t]) => t !== '');
    if (!ls.length) return Promise.resolve();
    return new Promise((res) => {
      // trang dài quá thì tự chia (như say() bản Godot: ~150 ký tự)
      const pages = [];
      for (const [w, t] of ls) {
        if (t.length <= 170) { pages.push([w, t]); continue; }
        let cur = '';
        for (const s of t.split(/(?<=[.!?…])\s+/)) {
          if ((cur + ' ' + s).trim().length > 150 && cur) { pages.push([w, cur.trim()]); cur = s; } else cur += ' ' + s;
        }
        if (cur.trim()) pages.push([w, cur.trim()]);
      }
      this.hideDialog();   // bảng trước còn đang mờ dần thì dứt luôn
      this.dialog = { pages, i: 0, res, opened: performance.now() };
      this.el.dialog.style.display = 'block';
      this.showPage();
    });
  }
  showPage() {
    const [w, t] = this.dialog.pages[this.dialog.i];
    this.el.who.textContent = w;
    this.typeText(t);
    this.setBust(w);
  }
  typeText(t) {
    const chars = [...t.normalize('NFC')], box = this.el.txt;
    box.classList.remove('done');
    box.replaceChildren(...chars.map((c, i) => {
      const s = document.createElement('span');
      s.textContent = c;
      s.style.animationDelay = `${(i * TYPE_STEP).toFixed(3)}s`;
      return s;
    }));
    this.dialog.typedAt = performance.now() + chars.length * TYPE_STEP * 1000;
  }
  /** Cất hẳn bảng thoại, kể cả khi đang mờ dần. */
  hideDialog() {
    clearTimeout(this._closeT);
    for (const el of [this.el.dialog, this.el.bust]) { el.style.display = 'none'; el.classList.remove('closing'); }
  }
  setBust(speaker) {
    let hit = null;
    for (const e of PORTRAITS) if (speaker === e[0] || (e[0] !== 'Lyra' && speaker.includes(e[0]))) { hit = e; break; }
    const b = this.el.bust;
    if (!hit) { b.style.display = 'none'; return; }
    let id = hit[1];
    if (id === 'kael' && this.prologue) id = 'kael_prologue';
    b.onload = () => {
      if (!this.dialog) return;   // ảnh tải xong sau khi đã đóng hội thoại thì không hiện nữa
      const hd = b.naturalHeight > 220, f = hd && FACES[id], k = f ? FACE / f[1] : hd ? 152 / 456 : 1;
      const bh = (hd ? 456 : b.naturalHeight) * k, bw = (bh * b.naturalWidth) / b.naturalHeight;
      // chân ảnh khuất sau khung thoại; ảnh dài thì chỉ hiện tới ngực, bụng cho mắt mọi người gần ngang nhau
      const top = f ? Math.max(196 + 12 - bh, 196 - 88 - f[0] * k) : 196 + 20 - bh;
      b.style.height = `${bh}px`;
      b.style.width = `${bw}px`;
      b.style.left = `${f ? Math.max(8, 135 - f[2] * k) : 46}px`;
      b.style.top = `${top}px`;
      b.style.clipPath = `inset(0 0 ${Math.max(0, top + bh - 212)}px 0)`;
      b.style.imageRendering = hd ? 'auto' : 'pixelated';
      b.style.display = 'block';
    };
    b.style.filter = hit[2] || '';
    b.src = `${BASE}portraits/${id}.png`;
  }
  /** Chữ còn đang chạy thì hiện hết câu; hiện hết rồi thì sang trang; trang cuối thì nán lại một chút rồi mờ đi. */
  advance() {
    const d = this.dialog, now = performance.now();
    if (!d || d.closing || now - d.opened < 180) return;
    d.opened = now;
    if (now < d.typedAt) { d.typedAt = 0; this.el.txt.classList.add('done'); return; }
    if (++d.i < d.pages.length) { this.showPage(); return; }
    d.closing = true;   // this.dialog vẫn còn: game chưa chạy tiếp và phím F không lọt sang việc khác
    this._closeT = setTimeout(() => {
      this.dialog = null;
      for (const el of [this.el.dialog, this.el.bust]) el.classList.add('closing');
      this._closeT = setTimeout(() => this.hideDialog(), CLOSE_FADE * 1000);
      d.res();   // câu tiếp hoặc menu mở ngay thì tự dứt phần mờ dần
    }, CLOSE_HOLD * 1000);
  }

  // ------------------------------------------------------------ menu lựa chọn
  /** options: [{text, enabled=true}] — trả về chỉ số được chọn (hoặc -1 nếu huỷ). */
  /** Khung thoại hay bảng lựa chọn còn hiện trên màn hình, tính cả lúc khung đang mờ dần. */
  get boxed() { return ['dialog', 'menu'].some((k) => this.el[k].style.display === 'block'); }
  choose(title, desc, options, { cancelable = false, bottom = false } = {}) {
    return new Promise((res) => {
      if (!this.dialog) this.hideDialog();
      const m = this.el.menu;
      m.classList.toggle('bottom', bottom);
      m.querySelector('.title').textContent = stripNotes(title || '');
      m.querySelector('.desc').textContent = stripNotes(desc || '');
      m.querySelector('.title').style.display = title ? '' : 'none';
      m.querySelector('.desc').style.display = desc ? '' : 'none';
      const list = m.querySelector('.list');
      list.innerHTML = '';
      const opts = options.map((o) => (typeof o === 'string' ? { text: o } : o));
      opts.forEach((o, i) => {
        const d = document.createElement('div');
        d.className = 'opt ol' + (o.enabled === false ? ' off' : '');
        d.textContent = stripNotes(o.text).replace(/\[[^\]]*\]\s*/g, '');
        d.style.pointerEvents = 'auto';
        d.onmouseenter = () => { this.menu.sel = i; this.paintMenu(); };
        d.onclick = () => { this.menu.sel = i; this.pick(); };
        list.appendChild(d);
      });
      this.menu = { opts, sel: opts.findIndex((o) => o.enabled !== false), res, cancelable, opened: performance.now() };
      m.style.display = 'block';
      this.paintMenu();
    });
  }
  paintMenu() {
    [...this.el.menu.querySelectorAll('.opt')].forEach((d, i) => d.classList.toggle('sel', i === this.menu.sel));
  }
  pick(cancel = false) {
    const m = this.menu;
    if (!m || performance.now() - m.opened < 200) return;
    if (!cancel && m.opts[m.sel]?.enabled === false) return;
    this.menu = null;
    this.el.menu.style.display = 'none';
    m.res(cancel ? -1 : m.sel);
  }

  onKey(e) {
    if (e.repeat) return;
    if (this.menu) {
      const n = this.menu.opts.length;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') { do { this.menu.sel = (this.menu.sel - 1 + n) % n; } while (this.menu.opts[this.menu.sel].enabled === false); this.paintMenu(); }
      else if (e.code === 'KeyS' || e.code === 'ArrowDown') { do { this.menu.sel = (this.menu.sel + 1) % n; } while (this.menu.opts[this.menu.sel].enabled === false); this.paintMenu(); }
      else if (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'Space') this.pick();
      else if (e.code === 'Escape' && this.menu.cancelable) this.pick(true);
      e.stopImmediatePropagation();
      return;
    }
    if (this.dialog && (e.code === 'KeyF' || e.code === 'Enter' || e.code === 'Space')) { this.advance(); e.stopImmediatePropagation(); }
  }

  // ------------------------------------------------------------ hiệu ứng màn hình
  cinemaBars(on, dur = 0.35) {
    this.root.classList.toggle('cine', on);
    for (const [el, dy] of [[this.el.barTop, 26], [this.el.barBot, -26]]) {
      el.style.transition = `transform ${dur}s`;
      el.style.transform = on ? `translateY(${dy}px)` : 'none';
    }
    return this.sleep(dur);
  }
  fadeTo(alpha, dur = 0.8, color = '#050208') {
    const f = this.el.fade;
    f.style.background = color;
    f.style.transition = `opacity ${dur}s`;
    f.style.opacity = alpha;
    return this.sleep(dur);
  }
  flash(color, alpha = 0.5, dur = 0.45) {
    const f = this.el.flash;
    f.style.transition = 'none';
    f.style.background = color;
    f.style.opacity = alpha;
    void f.offsetWidth;
    f.style.transition = `opacity ${dur}s`;
    f.style.opacity = 0;
  }
  whiteOut(dur) {
    const f = this.el.flash;
    f.style.background = '#fff';
    f.style.transition = `opacity ${dur}s cubic-bezier(.55,0,1,.45)`;
    f.style.opacity = 1;
    return this.sleep(dur);
  }
  clearFlash() { const f = this.el.flash; f.style.transition = 'none'; f.style.opacity = 0; }
}

export const sleepReal = (s) => new Promise((r) => setTimeout(r, s * 1000));
UI.prototype.sleep = sleepReal;
